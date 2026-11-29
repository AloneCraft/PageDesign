// 検査と、図の共通処理が、壊れた入力をちゃんと見つけるかを確かめる。
// 使い方: node --test scripts/test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkGenerated, checkParity, checkUsage, scanSecrets } from './lib/checks.mjs';
import { flatten, parseColor, parseCss, resolveVars } from './lib/css.mjs';
import { listVariables, loadTokens, renderCss } from './lib/tokens.mjs';

const fresh = () => structuredClone(loadTokens());

test('今の tokens.json は、形の検査を通る', () => {
	assert.deepEqual(checkParity(fresh()), []);
});

test('tokens.css を手で直すと、検査が見つける', () => {
	const tokens = fresh();
	const css = renderCss(tokens);
	assert.deepEqual(checkGenerated(tokens, css), []);
	assert.deepEqual(checkGenerated(tokens, css.replace(/\n/g, '\r\n')), [], '改行の種類の違いは、手直しと見なさない');
	assert.equal(checkGenerated(tokens, css.replace('#1b6c99', '#1b6c98')).length, 1);
	assert.equal(checkGenerated(tokens, null).length, 1);
});

test('暗い表示の値が欠けると、検査が見つける', () => {
	const tokens = fresh();
	delete tokens.sets.docs.color.accent.dark;
	assert.ok(checkParity(tokens).some((e) => e.includes('sets.docs.color.accent') && e.includes('dark')));
});

test('明るい表示の値が欠けると、検査が見つける', () => {
	const tokens = fresh();
	delete tokens.sets.interactive.color.ink.light;
	assert.ok(checkParity(tokens).some((e) => e.includes('sets.interactive.color.ink') && e.includes('light')));
});

test('表示が 1 つだけの組は、理由が無いと通らない。持たない表示の値があっても通らない', () => {
	const noReason = fresh();
	delete noReason.sets.omni.reason;
	assert.ok(checkParity(noReason).some((e) => e.includes('sets.omni') && e.includes('reason')));
	const extra = fresh();
	extra.sets.omni.color.bg.light = '#ffffff';
	assert.ok(checkParity(extra).some((e) => e.includes('sets.omni.color.bg')));
});

test('出どころの無い値、根拠の形が正しくない値は通らない', () => {
	const noFrom = fresh();
	delete noFrom.sets.site.color.bg.from;
	assert.ok(checkParity(noFrom).some((e) => e.includes('sets.site.color.bg') && e.includes('from')));
	const badBasis = fresh();
	badBasis.sets.interactive.color.ink.basis = { dark: ['guess', ''] };
	assert.ok(checkParity(badBasis).some((e) => e.includes('basis.dark')));
});

test('tokens.json に無い名前を CSS が使うと、検査が見つける', () => {
	const tokens = fresh();
	const ok = [{ path: 'themes/x.css', text: 'a { color: var(--ac-docs-light-accent); border-color: var(--sl-color-gray-5); }' }];
	assert.deepEqual(checkUsage(tokens, ok), []);
	const bad = [{ path: 'themes/x.css', text: 'a { color: var(--ac-docs-light-accentt); }' }];
	assert.deepEqual(checkUsage(tokens, bad), ['themes/x.css: --ac-docs-light-accentt は tokens.json に無い']);
	const commented = [{ path: 'themes/x.css', text: '/* --ac-nothing */ a { color: red; }' }];
	assert.deepEqual(checkUsage(tokens, commented), [], '注釈の中は調べない');
});

test('秘密らしい文字列を見つける', () => {
	// 見本の文字列は、このファイル自身が検査に掛からないように、つなげて作る。
	const samples = {
		'GitHub のトークン': 'gh' + 'p_' + 'a'.repeat(36),
		'API の鍵': 'AK' + 'IA' + 'A'.repeat(16),
		'秘密鍵': '-----BEGIN ' + 'PRIVATE KEY-----',
		'メールアドレス': 'someone' + '@' + 'example.com',
		'ID らしい 16 進の並び(32 桁以上)': 'ab12'.repeat(8),
		'ID らしい数字の並び(12 桁以上)': '1234'.repeat(3),
		'個人のフォルダーの場所': 'C:' + '\\Users' + '\\someone\\file',
		'アカウント名を含む住所': 'app.someone' + '.workers' + '.dev',
		'鍵らしい長い並び': 'Ab1'.repeat(14),
	};
	for (const [label, sample] of Object.entries(samples)) {
		assert.ok(scanSecrets('x.md', `前 ${sample} 後`).some((e) => e.includes(label)), label);
	}
});

test('ふつうの文、短いコミットの番号、パッケージの名前は、秘密と見なさない', () => {
	const text = [
		'コミット eb8c17713e1f と 88c453e334f1 から写した。',
		'"@alonecraft/page-design": "github:AloneCraft/PageDesign#v0.1.0"',
		'omni:Documentation/Shared/Interactive/radial-mapping-explorer/index.html#L13',
		'@media (prefers-color-scheme: dark) { :root { --bg: #111214; } }',
		'2026-11-29',
	].join('\n');
	assert.deepEqual(scanSecrets('x.md', text), []);
});

test('CSS の読み下し: 書き方が違っても、同じ指定なら同じになる', () => {
	const a = flatten(parseCss(`@import 'x.css';\n:root[data-theme='light'] { --c: #FFF; font-family: "A", 'B'; }\n@media (prefers-color-scheme: dark) { a::before, b { color: rgb(1 2 3) } }`));
	const b = flatten(parseCss(':root[data-theme=light]{--c:#ffffff;font-family:"A","B"}@media (prefers-color-scheme:dark){b,a:before{color:rgb(1 2 3)}}'));
	assert.deepEqual([...a], [...b]);
	assert.equal(a.size, 4);
});

test('色を数値にする。var() をトークンの値へ置き換える', () => {
	assert.deepEqual(parseColor('#fff'), [255, 255, 255, 1]);
	assert.deepEqual(parseColor('#1b6c99'), [27, 108, 153, 1]);
	assert.deepEqual(parseColor('rgba(14, 20, 32, 0.72)'), [14, 20, 32, 0.72]);
	assert.deepEqual(parseColor('rgb(5 7 10 / 0.6)'), [5, 7, 10, 0.6]);
	assert.equal(parseColor('1px solid'), null);
	const table = new Map(listVariables(fresh()).map((v) => [v.name, v.value]));
	assert.equal(resolveVars('1px solid var(--ac-docs-light-accent)', table), '1px solid #1b6c99');
	assert.equal(resolveVars('var(--sl-color-gray-5)', table), 'var(--sl-color-gray-5)');
});

// ---- 図の共通処理(interactive/frame.js)。ブラウザーの代わりに、最小の作り物を置いて動かす。

function fakeBrowser({ embedded = true, crossOrigin = false, parentLang = '', parentTheme, browserLang = 'en-US', bodyHeight = () => 500 } = {}) {
	const listeners = {};
	const frame = { style: { height: '' } };
	const parentRoot = { lang: parentLang, dataset: parentTheme ? { theme: parentTheme } : {} };
	const root = { lang: '', dataset: {}, clientWidth: 800 };
	const win = {
		addEventListener: (type, fn) => (listeners[type] ??= []).push(fn),
		removeEventListener: (type, fn) => (listeners[type] = (listeners[type] ?? []).filter((f) => f !== fn)),
	};
	win.parent = embedded
		? {
				get document() {
					if (crossOrigin) throw new Error('別の出どころ');
					return { documentElement: parentRoot };
				},
			}
		: win;
	Object.defineProperty(win, 'frameElement', {
		get() {
			if (crossOrigin) throw new Error('別の出どころ');
			return embedded ? frame : null;
		},
	});
	const observers = [];
	globalThis.window = win;
	globalThis.document = { documentElement: root, body: { getBoundingClientRect: () => ({ height: bodyHeight(frame) }) } };
	Object.defineProperty(globalThis, 'navigator', { value: { language: browserLang }, configurable: true });
	globalThis.getComputedStyle = () => ({ marginTop: '0px', marginBottom: '0px', getPropertyValue: (name) => (name === '--ink' ? ' #10151b ' : '') });
	globalThis.MutationObserver = class {
		constructor(fn) {
			this.fn = fn;
		}
		observe() {
			observers.push(this.fn);
		}
		disconnect() {}
	};
	return { frame, root, parentRoot, fire: (type) => (listeners[type] ?? []).forEach((fn) => fn()), mutate: () => observers.forEach((fn) => fn()) };
}

const frameJs = await import('../interactive/frame.js');

test('言語: 埋め込み先の言語、単体ならブラウザーの言語、どちらでもなければ英語', () => {
	fakeBrowser({ parentLang: 'ja' });
	assert.equal(frameJs.detectLang(), 'ja');
	fakeBrowser({ parentLang: 'en', browserLang: 'ja-JP' });
	assert.equal(frameJs.detectLang(), 'en', '埋め込まれているときは、ブラウザーの言語を見ない');
	fakeBrowser({ embedded: false, browserLang: 'ja-JP' });
	assert.equal(frameJs.detectLang(), 'ja');
	fakeBrowser({ embedded: false, browserLang: 'fr-FR' });
	assert.equal(frameJs.detectLang(), 'en');
	fakeBrowser({ crossOrigin: true, browserLang: 'ja-JP' });
	assert.equal(frameJs.detectLang(), 'en', '別の出どころへ埋め込まれたときは、既定の言語');
});

test('言語の切替ボタン: 切り替えた先の名前を出し、押すたびに入れ替わる', () => {
	const { root } = fakeBrowser({ parentLang: 'ja' });
	let click;
	const button = { textContent: '', lang: '', addEventListener: (type, fn) => (click = fn) };
	const seen = [];
	const control = frameJs.langSwitch({ button, onChange: (lang) => seen.push(lang) });
	assert.deepEqual([control.get(), root.lang, button.textContent], ['ja', 'ja', 'English']);
	click();
	assert.deepEqual([control.get(), root.lang, button.textContent], ['en', 'en', '日本語']);
	assert.deepEqual(seen, ['ja', 'en']);
});

test('枠の高さ: 中身の高さ + 2px にする。同じ高さなら何もしない', () => {
	const { frame } = fakeBrowser({ bodyHeight: () => 500.2 });
	assert.equal(frameJs.fitFrame(), true);
	assert.equal(frame.style.height, '503px');
	assert.equal(frameJs.fitFrame(), false);
	fakeBrowser({ embedded: false });
	assert.equal(frameJs.fitFrame(), false, '単体で開いたときは何もしない');
	fakeBrowser({ crossOrigin: true });
	assert.equal(frameJs.fitFrame(), false, '別の出どころのときは何もしない');
});

test('枠の高さ: 中身が窓の高さに左右される図でも、伸び続けない', () => {
	// 中身の高さが「枠の高さ + 10px」になる、意地の悪い図。
	const height = (frame) => (parseFloat(frame.style.height) || 400) + 10;

	// 対照: 高さを変えるたびに測り直す書き方では、伸び続ける(この試験が、伸びる図を作れていることの確認)。
	const naive = fakeBrowser({ bodyHeight: height });
	for (let i = 0; i < 5; i += 1) frameJs.fitFrame();
	assert.equal(naive.frame.style.height, '460px');

	// watchFrame: 自分で高さを変えた結果の resize(幅は同じ)では、測り直さない。
	const guarded = fakeBrowser({ bodyHeight: height });
	let renders = 0;
	frameJs.watchFrame({ onResize: () => (renders += 1) });
	assert.equal(guarded.frame.style.height, '412px');
	for (let i = 0; i < 5; i += 1) guarded.fire('resize');
	assert.equal(guarded.frame.style.height, '412px');
	assert.equal(renders, 1);

	// 幅が変わったときは、1 回だけ測り直す。
	guarded.root.clientWidth = 600;
	guarded.fire('resize');
	guarded.fire('resize');
	assert.equal(guarded.frame.style.height, '424px');
	assert.equal(renders, 2);
});

test('明るい表示・暗い表示: 埋め込み先の切替に合わせる。無ければ何も付けない', () => {
	const dark = fakeBrowser({ parentTheme: 'dark' });
	const seen = [];
	frameJs.syncTheme({ onChange: (theme) => seen.push(theme) });
	assert.equal(dark.root.dataset.theme, 'dark');
	dark.parentRoot.dataset.theme = 'light';
	dark.mutate();
	assert.equal(dark.root.dataset.theme, 'light');
	delete dark.parentRoot.dataset.theme;
	dark.mutate();
	assert.equal('theme' in dark.root.dataset, false);
	assert.deepEqual(seen, ['dark', 'light', null]);

	for (const options of [{ embedded: false }, { crossOrigin: true }, {}]) {
		const plain = fakeBrowser(options);
		frameJs.syncTheme();
		assert.equal('theme' in plain.root.dataset, false);
	}
});

test('いまの表示の色を読む', () => {
	fakeBrowser();
	assert.deepEqual(frameJs.readColors(['ink']), { ink: '#10151b' });
});
