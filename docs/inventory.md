# 今の値の一覧(v0.1.0 の元にした実物)

`tokens/tokens.json` を作るために、実物から読み取った値の一覧です。値は、次の時点の実物です。実物が変わったら、この一覧と `tokens.json` を、同じ作業で直します。

| 略号 | リポジトリ | ブランチ | コミット |
| --- | --- | --- | --- |
| `site:` | `AloneCraft/AloneCraft.github.io` | `main` | `eb8c17713e1f` |
| `omni:` | `AloneCraft/Omni` | `0.1.0` | `88c453e334f1` |

出どころは `ファイル#L行` の形で書きます。

確かめたこと(2026-11-29):

- `omni:Documentation/Tools/Site/src/styles/docs.css` と `site:src/styles/omni-docs.css` は、同じ中身です(Git の中身の識別値が同じ)。
- 操作できる図 11 個の `:root` の色の指定 77 個は、`tokens.json` の `interactive` の明るい値と、すべて同じです。

## 1. 書体

| 役目 | 値 | 出どころ |
| --- | --- | --- |
| 本文 | `system-ui, -apple-system, 'Segoe UI', 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', sans-serif` | `site:src/styles/starlight.css#L15`、`site:src/styles/site.css#L5`、`omni:Documentation/Tools/Site/src/styles/docs.css#L4`、図 11 個の `body` |
| 等幅 | `ui-monospace, 'Cascadia Code', 'SFMono-Regular', Consolas, monospace` | `site:src/styles/site.css#L6` |

書体のファイルは、配っていません。本文の指定は、14 か所に同じ文字列で書かれています。

## 2. 文書(Starlight)の色

出どころは `site:src/styles/starlight.css`。Starlight は、番号の向きが表示で逆になります(`white` は「いちばん強い文字の色」で、明るい表示では黒に近い色です)。

| 名前 | 明るい表示 | 行 | 暗い表示 | 行 |
| --- | --- | --- | --- | --- |
| `accent-low` | `#d4ecf8` | L19 | `#0c2a3a` | L4 |
| `accent` | `#1b6c99` | L20 | `#3aa3d6` | L5 |
| `accent-high` | `#0e3a54` | L21 | `#bfe6f8` | L6 |
| `white` | `#10151b` | L22 | `#ffffff` | L7 |
| `gray-1` | `#1d252e` | L23 | `#e8edf3` | L8 |
| `gray-2` | `#333d49` | L24 | `#c3ccd7` | L9 |
| `gray-3` | `#55606d` | L25 | `#8b98a8` | L10 |
| `gray-4` | `#8a95a1` | L26 | `#556170` | L11 |
| `gray-5` | `#c5ccd4` | L27 | `#2a3340` | L12 |
| `gray-6` | `#eef1f4` | L28 | `#141b24` | L13 |
| `gray-7` | `#f7f8fa` | L29 | (無い) | — |
| `black` | `#ffffff` | L30 | `#070a0e` | L14 |

- 暗い表示に `gray-7` が無いのは、Starlight の作りです。公開中の CSS で確かめました(2026-11-29)。明るい表示で `gray-7` が受け持つ役目(上部バーの地)は、暗い表示では `gray-6` が受け持ちます。
- アクセントの 3 色と書体は、`omni:Documentation/Tools/Site/src/styles/docs.css#L4-L14` にも、同じ値で書かれています(二重の指定)。

文書の中の形(出どころは `omni:Documentation/Tools/Site/src/styles/docs.css`):

| 役目 | 値 | 行 |
| --- | --- | --- |
| 操作できる図の枠の、仮の高さ | `480px` | L37 |
| 操作できる図の枠の線 | `1px`、色は `gray-5` | L38 |
| 図の枠と SVG の画像の角丸 | `0.5rem` | L39、L46 |
| 図の枠と SVG の画像の地(明るい表示でも暗い表示でも) | `#ffffff` | L40、L45 |
| SVG の画像の余白 | `0.5rem` | L47 |

## 3. ブランドページの色

出どころは `site:src/styles/site.css`。

| 名前 | トップ(明るい) | 行 | トップ(暗い) | 行 | Omni の製品紹介(常に暗い) | 行 |
| --- | --- | --- | --- | --- | --- | --- |
| `bg` | `#f6f6f4` | L9 | `#111214` | L20 | `#05070a` | L32 |
| `surface` | `#ffffff` | L10 | `#191b1e` | L21 | `#0c1016` | L33 |
| `border` | `#dcdcd8` | L11 | `#2c2f34` | L22 | `#1d2530` | L34 |
| `text` | `#1b1c1e` | L12 | `#e9eaec` | L23 | `#e8edf3` | L35 |
| `muted` | `#5e6166` | L13 | `#a0a4ab` | L24 | `#98a4b3` | L36 |
| `accent` | `#2b5c8a` | L14 | `#8db8e0` | L25 | `#7cd0f5` | L37 |
| `accent-text` | `#ffffff` | L15 | `#0d1117` | L26 | `#04121b` | L38 |
| `warm` | (無い) | — | (無い) | — | `#f0c27a` | L39 |

ブランドページの形:

| 役目 | 値 | 行 |
| --- | --- | --- |
| 本文の行の高さ | `1.75` | L59 |
| 中身の幅 | `min(72rem, 100% - 2rem)` | L79 |
| 言語の切替の角丸 | `999px` | L140 |
| ボタンの角丸 | `0.4rem` | L178 |
| カードの角丸 | `0.6rem` | L212 |
| カードの余白 | `1.5rem` | L213 |
| カードどうしの間 | `1.25rem` | L205 |
| 節の上の余白 | `4rem` | L194 |

Omni の製品紹介のページだけが持つ指定(`site:src/components/OmniProduct.astro`)は、`themes/site.css` に入れていません。そこには、地の色を数値で直に書いた箇所(`rgb(5 7 10 / …)`、L142、L156、L157)と、画像の地の `#000`(L230)があります。

## 4. 操作できる図の色

出どころは `omni:Documentation/Shared/Interactive/<名前>/index.html`。図は 11 個で、どれも明るい表示だけです(`color-scheme: light`)。

| 名前 | 値 | 使っている図 | 見本の行 |
| --- | --- | --- | --- |
| `ink`(文字) | `#10151b` | 11 個 | `radial-mapping-explorer#L13` |
| `muted`(控えめな文字) | `#55606d` | 11 個 | 同上 |
| `line`(線) | `#d5dbe3` | 11 個 | 同上 |
| `accent` | `#1b6c99` | 11 個 | 同上 |
| `bg`(地) | `#ffffff` | 11 個 | 同上 |
| `panel`(操作の欄の地) | `#f4f6f9` | 11 個 | 同上 |
| `warm`(注意、比べる相手) | `#c2410c` | 9 個(`long-triangle` と `radial-world-explorer` には無い) | 同上 |
| `good`(良い) | `#15803d` | 2 個(`camera-relative#L16`、`far-small-object#L18`) | — |
| 選んだボタンの文字 | `#fff` | 3 個(`camera-relative#L24`、`far-small-object#L26`、`fog-space#L35`) | — |
| グラフの細い目盛り線 | `#eef1f5` | 5 個 | `radial-mapping-explorer#L189` |
| 絵を描く面の地 | `#fbfcfd` | 3 個(`camera-relative#L37`、`far-small-object#L37`、`view-scale-explorer#L36`) | — |
| 3D の場面の地 | `#0e1420` | 3 個(`lighting-space#L31`、`long-triangle#L33`、`radial-world-explorer#L29`) | — |
| 3D の場面の上の文字 | `#e8edf3` | 3 個(同上) | `radial-world-explorer#L32` |
| 3D の場面の上の札の地 | `rgba(14, 20, 32, 0.72)` | 2 個(`lighting-space#L33`、`radial-world-explorer#L32`) | — |

図の形(見本は `radial-mapping-explorer`):

| 役目 | 多い値 | 違う図 |
| --- | --- | --- |
| 文字の大きさ / 行の高さ | `14px` / `1.5`(10 個) | `fog-space` は `13px` / `1.45` |
| 題 / 説明 / 注 | `16px` / `13px` / `12px`(10 個) | `fog-space` は `15px` / `12px` / `11px` |
| 全体の余白 | `14px 16px 18px`(8 個) | `lighting-space` と `radial-world-explorer` は `14px 16px 16px`、`fog-space` は `10px 14px 12px` |
| 操作の欄の余白 | `12px 14px`(7 個) | `10px 14px`(2 個)、`8px 12px`、`6px 12px` |
| ボタンの余白 | `3px 10px`(8 個) | `2px 9px`(`float-precision`、`fog-space`)、`3px 8px`(`long-triangle`) |
| ボタンと、絵を描く面の角丸 | `6px` | — |
| 操作の欄と、3D の場面の角丸 | `8px` | — |
| 表の升の余白 | `3px 6px`(5 個) | `4px 6px`(2 個)、`5px 6px`(1 個)。表の無い図が 3 個 |

共通の処理(11 個とも、図ごとに同じ物を持っている):

| 処理 | 中身 | 見本の行 |
| --- | --- | --- |
| 言語の決め方 | 埋め込み先のページの言語。単体ならブラウザーの言語。どちらでもなければ英語 | `radial-mapping-explorer#L133-L136` |
| 言語の切替ボタン | 切り替えた先の言語の名前を出す。押すと、日本語と英語を入れ替えて描き直す | `radial-mapping-explorer#L161`、`#L235` |
| 枠の高さの調整(`fitFrame`) | 枠の高さを、中身の高さ + 上下の余白 + 2px にする | `radial-mapping-explorer#L227-L231` |

`fitFrame` を呼ぶ場面は、図で違います。窓の大きさが変わるたびに呼ぶ図が 7 個、描き直してから呼ぶ図が 4 個です。今の図で、高さが伸び続ける不具合が起きているかは、確かめていません。

## 5. ばらばらな値(同じ役目で、値が違う物)

| # | 役目 | 今の値 | v0.1.0 での扱い |
| --- | --- | --- | --- |
| 1 | アクセント(明るい表示) | 文書と図 `#1b6c99`、トップ `#2b5c8a` | そろえない。別の組(`docs`、`site`)として、そのまま持つ |
| 2 | アクセント(暗い表示) | 文書 `#3aa3d6`、トップ `#8db8e0`、Omni の製品紹介 `#7cd0f5` | 同上(`docs`、`site`、`omni`) |
| 3 | 暗い地の上の文字 | 文書 `#e8edf3`(`gray-1`)、Omni の製品紹介 `#e8edf3`、トップ `#e9eaec` | そのまま持つ |
| 4 | 暗い地の上の、控えめな文字 | 文書 `#8b98a8`(`gray-3`)、Omni の製品紹介 `#98a4b3`、トップ `#a0a4ab` | そのまま持つ |
| 5 | 明るい表示と暗い表示の切り替え方 | 文書は `data-theme`(既定は暗い値)、ブランドページは `prefers-color-scheme`(既定は明るい値)、Omni の製品紹介は常に暗い、図は明るいだけ | 文書とブランドページは、今のまま。図にだけ、両方に従う書き方を用意した(`interactive/base.css`) |
| 6 | 図の線 と 文書の線 | 図 `#d5dbe3`、文書の `gray-5` `#c5ccd4` | 図の値を `interactive.line` として持つ |
| 7 | 図の操作の欄の地 と 文書の薄い地 | 図 `#f4f6f9`、文書の `gray-6` `#eef1f4`、`gray-7` `#f7f8fa` | 図の値を `interactive.panel` として持つ |
| 8 | 図のグラフの細い線 | `#eef1f5`(5 個)、`#e3e8ee`(2 個)。文書の `gray-6` は `#eef1f4`(1 段だけ違う) | 多い値 `#eef1f5` を `interactive.line-faint` にした。`#e3e8ee` は入れていない |
| 9 | 図の「良い」 | `--good` `#15803d`(2 個)、`--green` `#2f7d32`(`float-precision`)、直書き `#1e8449`(`long-triangle#L42`) | `#15803d` を `interactive.good` にした。ほかは入れていない |
| 10 | 図の「悪い・注意」 | `--warm` `#c2410c`(9 個)、直書き `#c0392b`(`long-triangle#L41`)、直書き `#b91c1c`(`view-scale-explorer#L222`) | `#c2410c` を `interactive.warm` にした。ほかは入れていない |
| 11 | 図の中の灰色(比べる相手の線など) | `#9aa5b1`(2 個)、`#8b97a5`(`fog-space`)、`#8b95a1`(`radial-ruler`)。文書の `gray-4` は `#8a95a1` | 入れていない(図ごとの絵の色として残る) |
| 12 | 図の文字と余白の大きさ | 上の「図の形」の表のとおり。`fog-space` だけ、ひと回り小さい | 多い値を `interactive` の値にした |
| 13 | 角丸 | ブランドページ `0.4rem`・`0.6rem`・`999px`、文書 `0.5rem`、図 `6px`・`8px` | 場所ごとに、そのまま持つ。単位もそろえない |
| 14 | 白の書き方 | `#ffffff` と `#fff` | 同じ色。値は `#ffffff` で持つ |
| 15 | 書体の指定の重複 | 同じ文字列が 14 か所 | 値は同じ。`font-sans` の 1 つにまとめた |

図の絵(SVG と canvas)の色は、多くが、変数ではなく、`<style>` の外(絵を描く処理や HTML)に直に書かれています(`#1b6c99` と `#c2410c` を、8 個の図が `<style>` の外に書いている)。暗い表示に合わせるには、図の処理も書き換える必要があります。3D の場面の中の色(`long-triangle` の 9 色など)は、図ごとの内容なので、共通の値に入れていません。

## 6. 入れなかった物

- `float-precision` だけが持つ `--green` `#2f7d32` と `--purple` `#6d28d9`。
- Omni の製品紹介のページだけの指定(`site:src/components/OmniProduct.astro` の `<style>`)。
- Starlight が自分で持つ値(このサイトが上書きしていない色、文字の大きさ、余白)。
- KaTeX(数式)の CSS。
