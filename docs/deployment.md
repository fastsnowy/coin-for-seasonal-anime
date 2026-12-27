# デプロイ

`https://anicoy.party` は Cloudflare Workers で配信します。`main` へ push すると、Cloudflare の Workers Builds が `cf` CLI でビルドとデプロイを行います。GitHub Actions の CI の結果は待たないため、CI が成功した PR だけをマージします。Vercel は `vercel.json` に従い、旧 URL を同じパスの `https://anicoy.party` へ転送するだけです。

Worker 名、独自ドメイン、環境変数、R2、Durable Objects は `cloudflare.config.ts` で管理します。DNS レコード、証明書、R2 バケットは初回デプロイ時に作成されます。

## 必要なプラン

Workers Paid（月額 5 ドル〜）を使います。

## Workers Builds の設定

Cloudflare ダッシュボードの Workers & Pages → `anicoy` → Settings → Build で、このリポジトリを接続します。

| 項目 | 値 |
| --- | --- |
| Git branch | `main` |
| Build command | `pnpm build` |
| Deploy command | `pnpm exec cf deploy --prebuilt` |
| Preview builds | 有効 |
| Preview command | `pnpm exec cf previews deploy` |

Build variables and secrets に次を設定します。

| 名前 | 内容 |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | 本番 Supabase の URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 本番 Supabase の公開キー |
| `NODE_VERSION` | `22` |

`ANNICT_TOKEN` と `OG_IMAGE_PROXY_SECRET`（十分に長いランダム文字列）は Worker の Settings → Variables and Secrets で管理します。`--secrets-file` なしのデプロイでは、登録済みの値が引き継がれます。

アクセス解析には Cloudflare Web Analytics を使います。ダッシュボードで `anicoy.party` を対象に有効にします。

## プレビュー環境

`main` 以外のブランチへ push すると、Worker Previews がブランチごとの環境を作り、`workers.dev` の URL を PR にコメントします。表示と匿名投票の確認に使います。

シークレットは本番から引き継がれません。Worker の Settings → Variables and Secrets で **Previews Base** を選び、`ANNICT_TOKEN` と `OG_IMAGE_PROXY_SECRET` を登録します。変更は、その後に作られるプレビューにだけ反映されます。`OG_IMAGE_PROXY_SECRET` は本番と別の値にします。

本番との違いは次のとおりです。

- 投票の読み書きには `coins_dev` を使う。Supabase のプロジェクトは本番と共通のため、匿名ユーザーは本番の利用者一覧に追加される。
- 応答キャッシュ（R2 と Durable Object）を使わない。
- `APP_URL` は本番のまま。ログインすると `https://anicoy.party` へ移動するため、ログインは `pnpm dev` で確認する。
- URL は公開される。閲覧者を限定する場合は Cloudflare Access を設定する。

## Supabase Auth の設定

| 項目 | 値 |
| --- | --- |
| Site URL | `https://anicoy.party` |
| リダイレクト許可リスト | `https://anicoy.party/auth/callback` |
| `annict` プロバイダーの userinfo URL | `https://anicoy.party/api/annict-userinfo` |

DB スキーマの適用手順は[Supabase マイグレーション](../SUPABASE_MIGRATION.md)を参照してください。

## 手動デプロイ

```bash
pnpm exec cf auth login
export NEXT_PUBLIC_SUPABASE_URL=... NEXT_PUBLIC_SUPABASE_ANON_KEY=...
pnpm run deploy --secrets-file <ANNICT_TOKEN と OG_IMAGE_PROXY_SECRET を書いたファイル>
```

## セッションの引き継ぎ

旧 URL を開いた利用者のセッションを新ドメインへ渡します。匿名の利用者も、同じユーザーのまま投票履歴の表示と削除ができます。

1. Vercel は、セッション Cookie がなければ 308 で転送し、あれば `legacy-domain/handoff.html` を返す。
2. `handoff.html` が Cookie の値を `https://anicoy.party/auth/handoff` へ POST する。旧 Cookie は 10 分後に失効する。
3. `/auth/handoff` は旧ドメインからの POST を受けると、同一オリジンで送信し直させる。旧ドメインと自サイト以外からの POST は拒否する。
4. 新ドメインにセッションがなければ保存し、元のパスへ移動させる。すでにあれば上書きしない。

トークンは URL に含めません。旧 URL を同じブラウザで開かなかった場合、Cookie を消した場合、新ドメインで先に投票やログインをした場合は引き継がれません。引き継ぎを続ける間は Vercel のプロジェクトを残します。

## ロールバック

戻したいバージョン ID を調べ、そのバージョンへ全トラフィックを向けます。

```bash
pnpm exec cf workers versions list --worker anicoy
pnpm exec cf workers deployments create --worker anicoy --strategy percentage \
  --versions '[{"version_id":"<バージョン ID>","percentage":100}]'
```
