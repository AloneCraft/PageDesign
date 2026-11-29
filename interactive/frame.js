// 操作できる図の、共通の処理。
// 元にした実物: Omni の Documentation/Shared/Interactive/ の図 11 個が、それぞれ自分で持っている処理
// (言語の決め方、言語の切替ボタン、枠の高さの調整 fitFrame)。見本は radial-mapping-explorer。
// 明るい表示・暗い表示の合わせ方(syncTheme、readColors)だけは、今の図に無い新しい処理。
//
// 図は、単体で開いても、ページへ枠(iframe)で埋め込んでも動く。
// 埋め込み先が別の出どころ(オリジン)のときは、埋め込み先を読めない。そのときは、何もせずに既定のまま動く。

/** ページへ埋め込まれているか。 */
function isEmbedded() {
	return window.parent !== window;
}

/** 埋め込み先の html 要素。単体で開いたとき、または別の出どころのときは null。 */
function parentRoot() {
	if (!isEmbedded()) return null;
	try {
		return window.parent.document.documentElement;
	} catch {
		return null;
	}
}

function pick(code, supported) {
	const lower = String(code || '').toLowerCase();
	return supported.find((lang) => lower === lang || lower.startsWith(`${lang}-`)) ?? null;
}

/**
 * 図の言語を決める。
 * 埋め込まれているときは、埋め込み先のページの言語。単体で開いたときは、ブラウザーの言語。
 * どちらも対応する言語でなければ fallback。
 */
export function detectLang({ supported = ['ja', 'en'], fallback = 'en' } = {}) {
	if (isEmbedded()) return pick(parentRoot()?.lang, supported) ?? fallback;
	return pick(navigator.language, supported) ?? fallback;
}

/**
 * 言語の切替ボタンをつなぐ。
 * ボタンには「切り替えた先の言語の名前」を出す(日本語の表示なら English)。
 * onChange(lang) は、最初に 1 回と、切り替えるたびに呼ぶ。図は、その中で文言を入れ替えて描き直す。
 * 描き直したあと、枠の高さを合わせ直す。
 */
export function langSwitch({ button, onChange, supported = ['ja', 'en'], labels = { ja: '日本語', en: 'English' }, initial } = {}) {
	let lang = supported.includes(initial) ? initial : detectLang({ supported });
	const next = () => supported[(supported.indexOf(lang) + 1) % supported.length];
	const apply = () => {
		document.documentElement.lang = lang;
		button.textContent = labels[next()];
		button.lang = next();
		onChange?.(lang);
		fitFrame();
	};
	button.addEventListener('click', () => {
		lang = next();
		apply();
	});
	apply();
	return { get: () => lang };
}

/**
 * 枠(iframe)の高さを、図の中身に合わせる(埋め込み先の CSS が高さの指定を上書きするため)。
 * 高さを変えたら true。単体で開いたとき、別の出どころのとき、高さが同じときは、何もせず false。
 */
export function fitFrame() {
	let frame;
	try {
		frame = window.frameElement;
	} catch {
		return false;
	}
	if (!frame) return false;
	const body = document.body;
	const style = getComputedStyle(body);
	const height = Math.ceil(body.getBoundingClientRect().height + (parseFloat(style.marginTop) || 0) + (parseFloat(style.marginBottom) || 0)) + 2;
	const value = `${height}px`;
	if (frame.style.height === value) return false;
	frame.style.height = value;
	return true;
}

/**
 * 図の幅が変わったときだけ、描き直して、枠の高さを合わせ直す。
 *
 * 伸び続けないための決まり:
 * 枠の高さを変えると、図の窓の大きさが変わり、resize が届く。そこでまた高さを測ると、
 * 中身の高さが窓の高さに左右される図(高さを vh や % で決めている図)では、測るたびに高さが増える。
 * ここでは、幅が前と同じ resize(自分で高さを変えた結果の resize)を捨てるので、繰り返しにならない。
 * 中身が変わったとき(言語の切替、欄の開閉)は、図の側で fitFrame() を呼ぶ。
 */
export function watchFrame({ onResize } = {}) {
	let lastWidth = -1;
	const check = () => {
		const width = document.documentElement.clientWidth;
		if (width === lastWidth) return;
		lastWidth = width;
		onResize?.();
		fitFrame();
	};
	window.addEventListener('resize', check);
	check();
	return () => window.removeEventListener('resize', check);
}

/**
 * 明るい表示・暗い表示を、埋め込み先のページに合わせる。
 * 埋め込み先の html の data-theme(Starlight の切替)を、図の html の data-theme へ写し、切り替わるたびに写し直す。
 * 埋め込み先に data-theme が無いとき、単体で開いたとき、別の出どころのときは、data-theme を付けない
 * (base.css が、利用者の機器の設定に従う)。
 * onChange(theme) は、表示が切り替わるたびに呼ぶ。絵を自分で描く図は、その中で描き直す。
 */
export function syncTheme({ onChange } = {}) {
	const root = document.documentElement;
	const parent = parentRoot();
	const apply = () => {
		const theme = parent?.dataset.theme;
		const before = root.dataset.theme;
		if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
		else delete root.dataset.theme;
		if (root.dataset.theme !== before) onChange?.(root.dataset.theme ?? null);
	};
	apply();
	if (!parent) return () => {};
	const observer = new MutationObserver(apply);
	observer.observe(parent, { attributes: true, attributeFilter: ['data-theme'] });
	return () => observer.disconnect();
}

/**
 * いまの表示の色を読む。絵(SVG、canvas)を自分で描く図が、色を直に書かずに済むようにする。
 * 例: const { ink, accent } = readColors(['ink', 'accent']);
 */
export function readColors(names) {
	const style = getComputedStyle(document.documentElement);
	return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(`--${name}`).trim()]));
}
