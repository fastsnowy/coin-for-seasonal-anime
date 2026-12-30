# UI 設計仕様

Apple Human Interface Guidelines（Apple HIG）を主軸とし、Microsoft Fluent 2 のトークン構造・モジュラーグリッド・フォーカス規律を統合した UI 設計ルールを定義します。全ページ（`src/app/**`）および全コンポーネント（`src/components/**`）はこの仕様に準拠します。

---

## 1. 設計方針と優先順位

1. **主軸（Apple HIG）**: 操作の分かりやすさ、可読性、アクセシビリティを最優先とする。最小 `44×44px` のヒット領域、`rem` ベースの文字スケーリング（Dynamic Type 相当）、セーフエリア保護、`prefers-reduced-motion` 対応、WCAG 2.1 AA コントラストを必須とする。
2. **構造補完（Microsoft Fluent 2）**: 2層デザイントークン（プリミティブ値とセマンティック用途の分離）、4px 基底の空間・角丸システム、レスポンシブグリッド、キーボード操作時のみ強調される `:focus-visible` リングを採用する。
3. **競合時の解決原則**: 両ガイドラインの基準値が異なる場合は、操作性とアクセシビリティが高い方を採用する。
   - 最小ヒット領域: `44×44px`（Apple HIG `44pt` を採用、Fluent 2 の `40px` を包含）
   - 最小文字サイズ: `12px` / `0.75rem`（Apple HIG 最小 `11pt` を満たしつつ、日本語漢字の判読性と Fluent 2 `Caption 1` `12px` に整合）
   - コントラスト比: 通常テキスト `4.5:1` 以上、大文字テキストおよびアイコン・フォーカスリング `3.0:1` 以上（WCAG 2.1 Level AA）

---

## 2. 余白スケール（単一スケール・混在禁止）

`padding`、`margin`、`gap`、`space-x/y`、および要素配置オフセット（`top` / `right` / `bottom` / `left`）には、**8px グリッド＋4px 補助の単一スケール**のみを使用します。複数スケールの混在を禁止します。

### 許可される余白トークン

| トークン | Tailwind 値 | `rem` | `px` | 用途 |
| :--- | :--- | :--- | :--- | :--- |
| `space-0` | `0` | `0rem` | `0px` | 余白なし |
| `space-1` | `1` | `0.25rem` | `4px` | 最小単位（バッジ上下余白、アイコンと直結する短いラベル） |
| `space-2` | `2` | `0.5rem` | `8px` | タッチターゲット間の最小間隔、コンパクト要素の内余白 |
| `space-3` | `3` | `0.75rem` | `12px` | 入力欄の水平余白、カード内の関連要素間、リスト行の最小上下余白 |
| `space-4` | `4` | `1rem` | `16px` | カード標準内余白、カードグリッド間隔、モバイル画面端ガター |
| `space-6` | `6` | `1.5rem` | `24px` | ダイアログ内余白、タブレット画面端ガター、ページ上端標準余白、見出し下余白 |
| `space-8` | `8` | `2rem` | `32px` | デスクトップ画面端ガター、同一セクション内のブロック間隔 |
| `space-12` | `12` | `3rem` | `48px` | セクション間の標準余白、空状態・エラー状態の上下余白 |
| `space-16` | `16` | `4rem` | `64px` | 主要セクション区切り余白、通常ページの下端余白 |
| `space-24` | `24` | `6rem` | `96px` | ヒーロー上下余白（デスクトップ）、下端固定バー表示ページの退避下余白 |

### 禁止事項

- `2px` 系のハーフステップ（`0.5`=2px, `1.5`=6px, `2.5`=10px, `3.5`=14px, `4.5`=18px）を使用しない。
- 8px リズムから外れる中間ステップ（`5`=20px, `7`=28px, `9`=36px, `10`=40px, `14`=56px, `20`=80px, `28`=112px, `40`=160px）を余白に使用しない。
- `p-[3px]`、`mt-[13px]` などの任意ピクセル余白を使用しない。

### セーフエリア規則

`viewportFit: "cover"` 環境において、画面端に固定・吸着する UI は端末のノッチやホームインジケーター領域を保護します。

- 上端スティッキーヘッダー（`SiteHeader`）: `.pt-safe` および左右セーフエリア（`.px-safe`）を適用する。
- 下端固定バー（`AnimeSelector`）およびボトムシート（`SheetContent side="bottom"`）: `.pb-safe` を適用する。

---

## 3. グリッド・コンテナ・レイアウト仕様

### ページ外枠フレーム（Outer Frame）

全ルートでヘッダーのロゴ左端、パンくずリスト左端、コンテンツ起点の左端を一致させます。

- 外枠クラス: `mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8`（最大幅 `1024px`）
- 水平ガター: Mobile `16px` (`px-4`) / `sm` `24px` (`sm:px-6`) / `lg` `32px` (`lg:px-8`)
- ページ上下余白:
  - 標準ページ: `pt-6 pb-16`（上 `24px` / 下 `64px`）
  - 下端固定バー（`AnimeSelector`）を伴うページ（`seasons/[id]`）: `pt-6 pb-24`（上 `24px` / 下 `96px`）。子グリッド側で重複する下余白を持たない。

### コンテンツ最大幅（Content Measure）の3階層

外枠フレーム（`max-w-5xl`）の内部で、情報密度と可読性に応じて次の3階層のみを使用します。

| 階層 | クラス | 最大幅 | 適用対象 |
| :--- | :--- | :--- | :--- |
| **Wide** | `max-w-5xl` | `1024px` | シーズン作品一覧・ランキング、投票結果詳細、投票履歴、マイページ |
| **Readable** | `max-w-3xl` | `768px` | プライバシーポリシー（1行あたり約40〜45文字）、トップページの各解説セクション |
| **Focused** | `max-w-md` | `448px` | ログイン、アカウント連携、エラー案内、404、投票結果未検出の中央タスクブロック |

### モジュラーグリッド規則

- 作品カード一覧: `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4`
- ランキング TOP 3: `grid grid-cols-1 sm:grid-cols-3`
- 統計サマリー（4指標）: `grid grid-cols-2 sm:grid-cols-4`
- 2カラム比較・履歴明細: `grid grid-cols-1 md:grid-cols-2 gap-4`（統計セクション間は `lg:grid-cols-2 gap-8`）

---

## 4. レスポンシブ仕様

モバイルファーストで設計し、以下の4段階のブレークポイントのみを使用します（`xl`、`2xl`、独自メディアクエリの追加を禁止）。

| ブレークポイント | 条件 | 最小検証幅 | レイアウト挙動 |
| :--- | :--- | :--- | :--- |
| **Base (Compact)** | `< 640px` | `320px` | 1カラム基本配置、フィルターはボトムシート集約、主要CTAは縦積みまたはフル幅 |
| **`sm` (Medium)** | `>= 640px` | `640px` | カード2カラム、サマリー4カラム、ダイアログフッター・CTAボタンの横並び化、ガター `24px` |
| **`md` (Regular)** | `>= 768px` | `768px` | インラインフィルターツールバー展開、見出しタイポグラフィ（Display / Title 1）の拡大、入力文字サイズ `14px` 化 |
| **`lg` (Expanded)** | `>= 1024px` | `1024px` / `1440px` | カード3カラム、マイページ統計2カラム並列、ガター `32px` |

### アダプティブ原則

- `320px` 幅で横スクロール（意図的な水平タブバーを除く）やテキストの切り欠き・重なりが発生しないこと。
- 全画面高さには `100vh` ではなく `min-h-dvh` を使用する。`min-h-dvh` は `<body>` にのみ指定し、`<main>` は `flex-1` で残りの高さを埋める。
- ボトムシートのフッター操作ボタンやカード内のアクション行は、ラベル長の変化に対して折り返しまたは伸縮可能なレイアウトにする。

---

## 5. タイポグラフィ・文字サイズ仕様

すべての文字サイズは `rem` 単位の Tailwind 標準クラスで指定し、OS・ブラウザの文字拡大（最大 200%）に追従させます。

### 統一タイプランプ（全7段階）

| トークン | サイズ (`rem` / `px`) | 行高 | ウェイト | 標準クラス | 主な用途 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display** | `1.875rem` (`30px`) → `md:` `2.25rem` (`36px`) | `leading-tight` (`1.25`) | `font-bold` (`700`) | `text-3xl md:text-4xl font-bold tracking-tight leading-tight` | トップページの主タイトル、ランキング順位番号 |
| **Title 1 (`h1`)** | `1.5rem` (`24px`) → `md:` `1.875rem` (`30px`) | `leading-tight` (`1.25`) | `font-bold` (`700`) | `text-2xl md:text-3xl font-bold tracking-tight leading-tight` | 各ページの主見出し（1画面に必ず1つ） |
| **Title 2 (`h2`)** | `1.25rem` (`20px`) | `leading-snug` (`1.375`) | `font-semibold` (`600`) | `text-xl font-semibold tracking-tight leading-snug` | 主要セクション見出し、サマリー主要数値 |
| **Title 3 (`h3` / Modal)** | `1rem` (`16px`) / モーダル `1.125rem` (`18px`) | `leading-snug` (`1.375`) | `font-semibold` (`600`) | `text-base font-semibold leading-snug`（Modal: `text-lg`） | サブセクション見出し、カード見出し、Dialog/Sheet 見出し |
| **Body** | 長文 `1rem` (`16px`) / UI `0.875rem` (`14px`) | 長文 `leading-relaxed` / UI `leading-normal` | `font-normal` (`400`) / `font-medium` (`500`) | `text-base leading-relaxed` / `text-sm leading-normal` | 本文、説明文、ボタン・メニューラベル |
| **Subheadline** | `0.875rem` (`14px`) | `leading-snug` (`1.375`) | `font-semibold` (`600`) | `text-sm font-semibold leading-snug` | 作品カードタイトル、リスト項目の主ラベル |
| **Caption** | `0.75rem` (`12px`) | `leading-normal` (`1.5`) | `font-normal` (`400`) / `font-medium` (`500`) | `text-xs leading-normal` | 補足情報、パンくず、バッジ、日時、件数、テーブル列見出し |

### 組版ルール

- **最小サイズ厳守**: `12px` (`text-xs`) 未満のサイズ、および `text-[9px]`・`text-[10px]`・`text-[11px]` 等の任意ピクセル指定を禁止する。
- **ウェイト制限**: `font-normal (400)`、`font-medium (500)`、`font-semibold (600)`、`font-bold (700)` の4段階とし、日本語漢字の潰れを招く `font-extrabold (800)`・`font-black (900)` は使用しない。
- **数値の等幅表示**: コイン枚数、作品数、視聴者数、割合（`%`）、順位、日付には必ず `tabular-nums` を付与する。
- **日本語組版**: 日本語テキストに `uppercase` や `tracking-widest` を適用しない。
- **モバイル入力欄の自動ズーム防止**: `<input>` 要素はモバイルで `16px` 以上になるよう `text-base md:text-sm` を維持する。
- **見出し階層**: すべてのページに `<h1>` を1つ配置し、`<h1>` → `<h2>` → `<h3>` の階層を飛ばさない。

---

## 6. カラー・サーフェス・角丸仕様

### セマンティックカラーとコントラスト（WCAG 2.1 AA）

- 生のカラーコード（`bg-[#000000]` 等）の直書きを禁止し、`globals.css` のセマンティックトークン（`background`, `foreground`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent`, `destructive`, `coin`, `border`, `input`, `ring`）を使用する。
- Light / Dark 両モードで以下のコントラスト比を満たす:
  - 通常テキスト（`foreground`, `muted-foreground`, `primary` テキスト, `coin` テキスト, `primary-foreground` on `primary`）: **`4.5:1` 以上**
  - 大きいテキスト、フォーカスリング（`ring`）、アクティブ状態インジケーター: **`3.0:1` 以上**
- `text-muted-foreground` に `opacity-70` や `opacity-35` を重ねてコントラストを低下させない。
- 枠線は目立たせない。`border` / `input` は背景に近い淡い色とし、入力欄やボタンはラベル・アイコン・プレースホルダーでも識別できるようにする。
- 枠線トークンは原則として `border-border`（フォーム要素は `border-input`、コイン強調枠は `border-coin/30`）に統一し、`border-border/50` や `border-border/80` などの場当たり的な透過指定を混在させない。

### 同心円角丸スケール（4px 基準）

外側のコンテナほど角丸を大きく、内側の要素ほど角丸を小さく保ち、階層と仰角（Elevation）に整合させます。

| トークン | 値 | Tailwind クラス | 適用対象 |
| :--- | :--- | :--- | :--- |
| `--radius-xs` | `2px` (`0.125rem`) | `rounded-xs` | 微小インジケーター |
| `--radius-sm` | `4px` (`0.25rem`) | `rounded-sm` | ドロップダウン/セレクト項目、メディア区分タグ、小型サムネイル |
| `--radius-md` | `8px` (`0.5rem`) | `rounded-md` | ボタン、入力欄、セレクト、バッジ、セグメントタブ項目、カード内部ブロック |
| `--radius-lg` | `12px` (`0.75rem`) | `rounded-lg` | カード（`Card` / `AnimeCard`）、情報タイル、アラート、メニューポップオーバー、タブ枠 |
| `--radius-xl` | `16px` (`1rem`) | `rounded-xl` | モーダルダイアログ（`DialogContent`）、ボトムシート上角（`rounded-t-xl`）、ヒーローアイコン枠 |
| `full` | `9999px` | `rounded-full` | アバター、ステッパー増減ボタン、ピル型カウンター、進捗バー |

### サーフェス構造の使い分け

- **カードサーフェス（`rounded-lg border border-border bg-card`）**: アニメ選択・投票結果の作品カードにのみ使用する。お知らせ、機能案内、注意事項、補足案内はカードにせず、余白と見出しで区切る。
- **リスト・データサーフェス（`divide-y divide-border`）**: 行が連続するマイページの集計と投票履歴一覧に使用し、上下の外枠線は付けない。ランキングと統計サマリーは罫線なしのグリッドとする。
- **セクション区切り**: 罫線ではなく余白を使用する。

---

## 7. インタラクション・アクセシビリティ仕様

### タッチターゲット（最小 `44×44px`）

- すべてのインタラクティブ要素（ボタン、アイコンボタン、コイン増減ステッパー、入力欄、セレクト、タブ、モーダル閉じるボタン、ソート切替、カード内アクション）は、**最小 `44×44px`** のヒット領域を持つ。
  - 標準コントロール高さ: `h-11` (`44px`) / アイコンボタン `size-11` (`44×44px`) / 大型 CTA `h-12` (`48px`)
  - コンパクト表示（ヘッダー内セレクト、カード補助リンク等、見た目 `h-9`=`36px`）を用いる場合は、必ず `.touch-target` ユーティリティでヒット領域を `44×44px` に拡張し、隣接する操作要素との間に **`gap-2` (`8px`) 以上**の間隔を確保する。
- 散文（段落テキスト）中のインラインリンクのみ行高に従うが、単独配置のテキストリンクには `min-h-11 inline-flex items-center` を適用する。

### ランドマークとセマンティック HTML

- トップレベル構造は `<SiteHeader />`（`<header>` = `banner`）、`<main id="main-content">`、`<footer>`（存在する場合）を兄弟要素として配置する。`<header>` を `<main>` の子要素にしない。
- キーボード操作向けに、フォーカス時に可視化される「本文へスキップ」リンク（`<a href="#main-content">`）をヘッダー先頭に備える。
- 表形式のデータ（結果ページのテーブル表示など）には `<table>`、`<thead>`、`<th scope="col">`、`<tbody>` を使用する。

### キーボード操作とフォーカス表示

- すべての操作要素で `:focus-visible` 時に統一されたフォーカスインジケーター（`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background`）を表示する。
- タブ切替には `Tabs`（`role="tablist"` / `role="tab"`、矢印キー移動対応）、テーマ選択メニューには `DropdownMenuRadioGroup`（`role="menuitemradio"` / `aria-checked`）を使用する。

### スクリーンリーダーと状態通知

- アイコンのみのボタンや複数カードで反復される操作には、対象を含む日本語ラベルを付与する（例: `「{作品名}」のコインを増やす`、`{シーズン名}の投票メニュー`、`閉じる`）。
- 装飾用アイコンには `aria-hidden="true"` を付与し、隣接テキストと同名の冗長な画像 `alt` は空文字（`alt=""`）とする。
- パンくずの現在ページには `aria-current="page"` を付与する。
- 検索件数・合計コイン枚数・ローディング表示には `role="status"` / `aria-live="polite"` を設定し、ローディング文言は日本語（`読み込み中...`）に統一する。非同期送信ボタンには `aria-busy` を付与する。

### モーションと視覚効果

- `prefers-reduced-motion: reduce` 環境では、`scroll-behavior: auto` とし、スライド・バウンス・フェード・パルス・スピナー回転・押下時の縮小アニメーション（`active:scale-*`）を無効化する。
