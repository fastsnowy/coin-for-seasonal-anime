# Supabase マイグレーション

DB スキーマは `supabase/migrations/` の SQL で管理します。コマンドはプロジェクト直下で実行します。ローカルでの検証には Docker 互換のコンテナ環境が必要です。

## マイグレーションを追加する

1. SQL ファイルを作成し、変更内容を書く。

   ```bash
   pnpm exec supabase migration new <名前>
   ```

2. ローカル DB を作り直し、すべてのマイグレーションを先頭から適用する。

   ```bash
   pnpm exec supabase start
   pnpm exec supabase db reset
   ```

   `db reset` は DB の既存データをすべて削除します。ローカルの検証環境でだけ実行してください。

3. `src/lib/schema.ts` の型定義を再生成する。

   ```bash
   mise run gen-schema-local
   ```

4. テストを実行する。PGlite 上の PostgreSQL で、マイグレーションの適用と権限を検証します。

   ```bash
   pnpm test
   ```

## 本番へ適用する

アプリが新しいスキーマを使う場合は、`main` へマージする前に適用します。`main` へマージするとアプリが本番にデプロイされます。

1. 本番のプロジェクトに接続する。

   ```bash
   pnpm exec supabase login
   pnpm exec supabase link --project-ref <プロジェクトID>
   ```

2. 適用状況と適用予定のファイルを確認する。

   ```bash
   pnpm exec supabase migration list --remote
   pnpm exec supabase db push --remote --dry-run
   ```

   意図しないファイルが適用予定に含まれる場合は、適用を中止してください。`db push` は未適用のファイルをすべて適用します。`20260328000002_fix_coin_value_constraint.sql` は、コイン数が 1〜100 の範囲外の行を削除します。

3. 適用する。

   ```bash
   pnpm exec supabase db push --remote
   ```

`migration list` と `db push` は、`--remote` を付けないとローカルの DB が対象になります。

### GitHub Actions から適用する

CD ワークフローを手動で実行します。`supabase-dry-run` は適用予定の確認だけを行い、`supabase-deploy` はマイグレーションの適用と Edge Function `delete-user` のデプロイを行います。

リポジトリの Secrets に `SUPABASE_ACCESS_TOKEN`、`SUPABASE_DB_PASSWORD`、`SUPABASE_PROJECT_REF` を登録しておきます。

## DB の構成

末尾が `_prod` のものは本番、`_dev` のものは開発とプレビューで使います。

| 名前 | 種類 | 内容 |
| --- | --- | --- |
| `coins_prod` / `coins_dev` | テーブル | 投票。1行が1作品分で、同じ投票の行は `created_id` が共通 |
| `pseudo_users` | テーブル | 退会者の匿名 ID |
| `public_coins_prod` / `public_coins_dev` | ビュー | 結果ページに公開する投票内容 |
| `coin_value_view_prod` / `coin_value_view_dev` | ビュー | 作品・シーズン別のコイン数と投票数の集計 |
| `save_vote_prod` / `save_vote_dev` | 関数 | 投票の作成と更新 |

アクセス権限は[セキュリティ](./docs/security.md)を参照してください。

退会すると、Edge Function `delete-user` が `pseudo_users` に行を作り、本人の投票の `pseudo_user_id` に設定してからユーザーを削除します。投票の `user_id` は `NULL` になり、投票内容は集計に残ります。
