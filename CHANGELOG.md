# 変更の記録

版の決まりは [README.md](README.md) の「版の決まり」にあります。

## v0.1.0(2026-11-29)

最初の版です。今ある実物から、考え方の草案と、値を抜き出しました。**今のサイトの見た目を変えない値**です。

元にした実物:

- `AloneCraft/AloneCraft.github.io`(`main`、コミット `eb8c17713e1f`)
- `AloneCraft/Omni`(`0.1.0`、コミット `88c453e334f1`)

入れた物:

- `PRINCIPLES.md`: 考え方の草案(柱 10 個)と、未決の問い 12 個。
- `docs/inventory.md`: 元にした値の一覧(出どころのファイルと行)と、ばらばらな値 15 件。
- `tokens/tokens.json`、`tokens/tokens.css`: 色、書体、角丸などの値。4 組(`docs`、`site`、`omni`、`interactive`)、変数 94 個。
- `themes/docs.css`: 文書(Starlight)用のテーマ。元の `starlight.css` と `omni-docs.css` と同じ指定になる。
- `themes/site.css`: ブランドページ用のテーマ。元の `site.css` と同じ指定になる。
- `interactive/base.css`: 操作できる図 11 個に共通する見た目。明るい表示と暗い表示の両方に従う。
- `interactive/frame.js`: 図の言語の決め方、言語の切替ボタン、枠の高さの調整(高さが伸び続けない書き方)、明るい表示・暗い表示の合わせ方。
- `scripts/`: 生成(`build-tokens.mjs`)、検査(`check.mjs`)、試験(`test.mjs`)、比較(`compare.mjs`)。

知っておくこと:

- まだ、どのプロジェクトも、このリポジトリを参照していません。
- 操作できる図の暗い表示の値は、7 個が導いた値、7 個が仮の値です。図そのものは、書き換えていません。
- 文書の `gray-7` の暗い値は、Starlight に無い値を、役目の対応から導いた物です。テーマは、この値を使いません。
