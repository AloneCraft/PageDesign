# PageDesign

AloneCraft のページのデザインを、1 か所にまとめたリポジトリです。`alonecraft.com` のブランドページ、Omni の文書、操作できる図、これから作る別のプロジェクトが、ここを参照して、見た目と作り方をそろえます。

「デザイン」は、CSS だけではありません。**考え方を先に書き、CSS はそこから作ります。** CSS だけを共有すると、色は同じでも、作り方がばらばらになるからです。

## いまの状態(v0.1.0)

- 考え方([PRINCIPLES.md](PRINCIPLES.md))は**草案**です。決めるのは、リポジトリの持ち主です。未決の問いは、同じファイルの末尾にあります。
- 値は、今ある実物から写しました。**今のサイトの見た目を変えない値**です(確かめ方は「確かめる」の節)。
- まだ、どのプロジェクトも、このリポジトリを参照していません。参照する側の変更は、別の作業です。
- 操作できる図の暗い表示は、土台だけです。暗い表示の値 14 個のうち、7 個は仮の値です。図そのものは、まだ書き換えていません。

## 中身

| 場所 | 中身 | 手で直すか |
| --- | --- | --- |
| [PRINCIPLES.md](PRINCIPLES.md) | 考え方(草案)と、未決の問い | 直す |
| [docs/inventory.md](docs/inventory.md) | 元にした実物の値の一覧(出どころのファイルと行)、ばらばらな値の一覧 | 直す |
| `tokens/tokens.json` | 色、書体、角丸などの値の正本。明るい表示と暗い表示の両方を持つ | 直す |
| `tokens/tokens.css` | `tokens.json` から作った CSS の変数 | **直さない**(生成物) |
| `themes/docs.css` | 文書(Starlight)用のテーマ | 直す |
| `themes/site.css` | ブランドページ用のテーマ | 直す |
| `interactive/base.css` | 操作できる図の、共通の見た目 | 直す |
| `interactive/frame.js` | 操作できる図の、共通の処理(言語、枠の高さ、明るい表示・暗い表示) | 直す |
| `scripts/` | 生成、検査、試験、比較の道具(Node.js の標準だけで書く) | 直す |

### 値の持ち方

`tokens.json` は、値を「組」に分けて持ちます。

| 組 | 使う場所 | 表示 |
| --- | --- | --- |
| `docs` | 文書(Starlight) | 明るい・暗い |
| `site` | ブランドページ(トップ、サポート) | 明るい・暗い |
| `omni` | Omni の製品紹介 | 暗いだけ(常に暗い画面と決まっているため) |
| `interactive` | 操作できる図 | 明るい・暗い |

CSS の変数の名前は、次の形です。

- 色: `--ac-<組>-<light か dark>-<名前>`(例: `--ac-docs-dark-accent`)
- 表示に依らない値: `--ac-<組>-<名前>`(例: `--ac-site-radius-card`)
- 全体: `--ac-font-sans`、`--ac-font-mono`

`tokens.css` は、明るい表示と暗い表示を**切り替えません**。両方の値を、別の名前で並べるだけです。切り替えは、使う側(`themes/`、`interactive/`)が行います。文書、ブランドページ、図で、切り替え方が違うためです。

値には、根拠の区別があります(`tokens.json` の `basis`)。

| 区別 | 意味 | 個数 |
| --- | --- | --- |
| 実物(`basis` なし) | 元の CSS や図の値を、そのまま写した | 79 |
| 導いた値(`derived`) | 実物に無いが、実物の役目の対応から導いた | 8 |
| 仮の値(`provisional`) | 実物から決められなかった。持ち主が決める | 7 |

導いた値と仮の値は、すべて暗い表示の値です(文書の `gray-7` が 1 個、操作できる図が 14 個)。

## 参照のしかた

**版を固定して**取り込みます。上げるときは、意図して上げます。

### 文書サイト(Astro など、Node.js で組み立てる物)

`package.json` に、タグを固定して書きます。

```json
{
	"dependencies": {
		"@alonecraft/page-design": "github:AloneCraft/PageDesign#v0.1.0"
	}
}
```

Starlight では、`astro.config.mjs` の `customCss` に書きます。`themes/docs.css` は、今の `starlight.css` と `omni-docs.css` の 2 つを置き換えます。数式の CSS(`katex/dist/katex.min.css`)は、今までどおり、使う側で読みます。

```js
customCss: ['@alonecraft/page-design/themes/docs.css', 'katex/dist/katex.min.css'],
```

ブランドページでは、レイアウトの中で読みます。`themes/site.css` は、今の `site.css` を置き換えます。

```js
import '@alonecraft/page-design/themes/site.css';
```

テーマと `interactive/base.css` は、自分で `tokens/tokens.css` を読みます(`@import`)。使う側は、テーマだけを読めば足ります。

### HTML だけのページ

配信の側で、版つきの住所(例: `/design/v0.1.0/`)に、このリポジトリの `tokens/`、`themes/`、`interactive/` を、フォルダーの形のまま置いて参照します。置き場は、まだ決まっていません(配信元の移行が終わってから決めます)。

```html
<link rel="stylesheet" href="/design/v0.1.0/themes/site.css">
```

### 操作できる図

`interactive/base.css` と `interactive/frame.js` を使います。今の図は「外部のファイルを読まない 1 つの HTML」という決まりで作られているので、取り込み方(組み立てのときに埋め込むか、決まりを変えるか)は、まだ決まっていません。

```html
<link rel="stylesheet" href="/design/v0.1.0/interactive/base.css">
<script type="module">
	import { langSwitch, syncTheme, watchFrame, readColors } from '/design/v0.1.0/interactive/frame.js';

	function render(lang) {
		// 文言を入れ替えて、絵を描く。絵の色は readColors(['ink', 'accent']) で読む。
	}
	const lang = langSwitch({ button: document.getElementById('lang'), onChange: render });
	syncTheme({ onChange: () => render(lang.get()) });
	watchFrame({ onResize: () => render(lang.get()) });
</script>
```

| 関数 | すること |
| --- | --- |
| `detectLang()` | 図の言語を決める(埋め込み先のページの言語。単体ならブラウザーの言語) |
| `langSwitch({ button, onChange })` | 言語の切替ボタンをつなぐ |
| `fitFrame()` | 枠の高さを、中身に合わせる。中身が変わったとき(欄の開閉など)に呼ぶ |
| `watchFrame({ onResize })` | 幅が変わったときだけ、描き直して高さを合わせる(高さが伸び続けない書き方) |
| `syncTheme({ onChange })` | 明るい表示・暗い表示を、埋め込み先のページに合わせる |
| `readColors(names)` | いまの表示の色を読む(絵を自分で描く図のため) |

図の中身の高さを、窓の高さ(`vh` や `%`)で決めないでください。枠の高さを中身に合わせるので、堂々めぐりになります。

## 版の決まり

- タグは `vMAJOR.MINOR.PATCH` の形です。`package.json` と `tokens.json` の `version` を、同じ数字にします。
- **見た目が変わるとき、CSS の変数の名前が変わるとき、クラスの名前が変わるときは、MAJOR を上げます。**
- 見た目を変えずに、値や部品を足すときは、MINOR を上げます。
- 見た目も名前も変えない直し(文書、検査、注釈)は、PATCH を上げます。
- 仮の値を、持ち主が決めた値へ替えるのは、見た目が変わるので MAJOR です。ただし、まだ誰も使っていない値(今は、操作できる図の暗い表示)を替えるだけなら、MINOR にします。
- 変更は [CHANGELOG.md](CHANGELOG.md) に書きます。

## 道具の使い方

Node.js(20 以上)が要ります。依存する物は、ありません(`npm install` は要りません)。

| 命令 | すること |
| --- | --- |
| `node scripts/build-tokens.mjs` | `tokens.json` から `tokens.css` を作る |
| `node scripts/check.mjs` | 検査する(下の表) |
| `node --test scripts/test.mjs` | 検査と `frame.js` が、壊れた入力をちゃんと見つけるかを試す |
| `node scripts/compare.mjs source --docs <css…> --site <css…>` | テーマを、元の CSS と、宣言を 1 つずつ比べる |
| `node scripts/compare.mjs live <住所…>` | 公開中のページの CSS の色を、トークンの値と数値で比べる |

値を直すときは、`tokens.json` を直して `build-tokens.mjs` を実行し、`check.mjs` と `test.mjs` を通してから、コミットします。

`check.mjs` が調べること:

| 検査 | 中身 |
| --- | --- |
| 生成物 | `tokens.css` が、`tokens.json` から作った物と一致している(手で直されていない) |
| 明るい・暗い | 明るい表示と暗い表示の両方に、同じ名前の値が全部ある。表示が 1 つだけの組には、理由が書いてある |
| 名前 | `themes/` と `interactive/` が使う `--ac-…` の名前が、`tokens.json` に全部ある |
| 秘密 | トークン、メール、ID らしい文字列、個人のフォルダーの場所が、含まれていない |
| 公開する物 | `package.json` の `exports` が指すファイルが、全部ある |
| 版 | `package.json` と `tokens.json` の版が同じ |

Visual Studio Code では、「実行とデバッグ」から、道具を名前で選んで F5 で動かせます(`.vscode/launch.json`)。

## 確かめる(今の見た目を変えていないか)

v0.1.0 では、次の 2 つを確かめました(2026-11-29)。

1. **元の CSS と比べる。** テーマの `var(--ac-…)` をトークンの値に置き換えると、元の CSS(`starlight.css` + `omni-docs.css`、`site.css`)と、宣言が 1 つ残らず同じになる。文書 44 個、ブランドページ 119 個。色は、数値(赤・緑・青・不透明度)で比べる。
2. **公開中のページと比べる。** `https://alonecraft.com/ja/omni/docs/user-guide/fog/`(文書)、`https://alonecraft.com/`(トップ)、`https://alonecraft.com/Omni/`(製品紹介)が読み込む CSS の色が、トークンの値と数値で一致する。23 個、22 個、22 個。

比べる道具が、違いを見つけることも確かめました(色を 1 段だけ変えた写しで、不一致になる)。

確かめていないこと:

- ブラウザーが実際に描いた色と、画面の見た目(比べたのは CSS の指定です)。使う側が取り込むときに、画面を撮って前回と比べて確かめます。
- `themes/` を、実際に Astro と Starlight で組み立てること。
- `interactive/` を、実際の図とブラウザーで動かすこと(`frame.js` は、ブラウザーの代わりの作り物で試しただけです)。
- 操作できる図の、暗い表示の見た目(暗い表示の図が、まだ無いため)。

## 公開してよい内容だけを書く

このリポジトリは公開です。アカウントの ID、メール、パスワード、トークン、個人の名前を、書きません。`check.mjs` が、それらしい文字列を調べます。
