# セキュリティ

## DB のアクセス権限

一般クライアント（`anon` / `authenticated`）の権限は次のとおりです。

| 対象 | 権限 |
| --- | --- |
| `coins_prod` / `coins_dev` | ログイン済みユーザー（匿名ユーザーを含む）が、本人の行だけを操作できる。UPDATE できる列は `deleted_at` のみ。INSERT できる列は `annict_id`、`coin_value`、`season`、`created_id`、`delete_id`、`user_id` |
| `public_coins_*` | 全員が参照できる。未削除の投票の `created_id`、`annict_id`、`coin_value`、`season` だけを含む |
| `coin_value_view_*` | 全員が参照できる。未削除の投票の集計 |
| `save_vote_*` | ログイン済みユーザーが実行できる。本人の投票だけを保存する |
| `pseudo_users`、`bet_coins`、`dev_coins` | アクセス不可 |

- `user_id` が `NULL` の投票は、一般クライアントから更新できません。
- 投票の INSERT 時に、トリガー `check_vote_group` が `created_id` の所有者、シーズン、削除状態、作品の重複を検証します。同じ `created_id` への INSERT は直列に処理します。

## 認証

- リダイレクト先のオリジンは `APP_URL` から組み立てます。リクエストの Host、Origin、転送ヘッダーは使いません。本番では `https:` の `APP_URL` が必須です。
- リダイレクト先のパスは、サイト内のパスだけを受け付けます。
- `/auth/confirm` は、許可リストにある OTP 種別だけを受け付けます。
- OAuth プロバイダーのエラー文言は画面と URL に出さず、固定のエラーコードに置き換えます。
- `/api/annict-userinfo` が Supabase Auth に渡すのは、ID、ユーザー名、表示名、アバター、メールアドレスと、固定値の `email_verified` です。応答はキャッシュしません。
- `/auth/handoff` は、旧ドメインと自サイトからの POST だけを受け付けます。

## 入力と外部データ

- Server Actions の入力は Zod で検証します。コイン数は 1〜100、作品数は 1〜500 で、作品の重複は受け付けません。
- Annict への通信にはタイムアウトを設定し、リダイレクトには従いません。
- Annict から受け取る URL は http(s) に限定し、X のユーザー名は形式を検証します。
- 画像プロキシ `/api/og-image` は、`OG_IMAGE_PROXY_SECRET` による署名が付いた URL にだけ応答します。

## レスポンスヘッダー

全ページに `X-Content-Type-Options`、`X-Frame-Options`、`Referrer-Policy`、`Content-Security-Policy` を付けます。値は `next.config.ts` で管理します。

## 依存関係

- CI で `pnpm audit --prod --audit-level moderate` を実行します。
- `pnpm-workspace.yaml` で、公開から1日未満のバージョンの除外、インストールスクリプトの許可リスト、間接依存のバージョン固定を設定します。
