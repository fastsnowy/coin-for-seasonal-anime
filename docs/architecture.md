# 技術構成

| 技術 | 用途 |
| --- | --- |
| Next.js 16（App Router）、React 19、TypeScript | 画面表示、サーバー処理 |
| vinext（Vite） | Next.js アプリを Cloudflare Workers 向けにビルド |
| Tailwind CSS 4、Radix UI、Jotai | スタイル、UI コンポーネント、投票入力の状態管理 |
| Supabase（PostgreSQL / Auth） | 投票の保存・集計、匿名ログイン、Annict アカウント連携 |
| Annict GraphQL API | シーズン別の作品情報の取得 |
| Cloudflare Workers、R2、Durable Objects | Web アプリのホスティング、ISR キャッシュ |
| Vercel | 旧 URL から `https://anicoy.party` への転送とセッションの引き継ぎ |

## 匿名ログイン

匿名ユーザーは、初回の投票時にブラウザから Supabase Auth を直接呼び出して作成します。Supabase の匿名ログインの回数制限は IP アドレスごとのため、サーバーから呼び出すと Workers の IP アドレスに集約され、全利用者で上限を共有してしまうためです。

通信障害などで既存のセッションを確認できない場合は、投票履歴を失わないよう新しい匿名ユーザーを作成せず、投票をエラーにします。
