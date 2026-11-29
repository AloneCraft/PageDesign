// CSS を、比べられる形へ読み下す小さな道具(Node.js の標準だけで書く)。
// 対応するのは、このリポジトリと、比べる相手の CSS で使う範囲:
// ふつうの規則、@media や @layer などの入れ子、@import のような 1 行の指定。

/** 注釈を取り除く。 */
export function stripComments(css) {
	return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

/**
 * CSS を規則の一覧にする。
 * 返す形: [{ context: ['@media (…)'], selectors: ['a', 'b'], declarations: [['color', 'red'], …] }]
 * context は、外側から順に並んだ @ の指定。
 */
export function parseCss(css) {
	const rules = [];
	walk(stripComments(css), [], rules);
	return rules;
}

function walk(text, context, rules) {
	let i = 0;
	while (i < text.length) {
		const open = text.indexOf('{', i);
		const semi = text.indexOf(';', i);
		if (open === -1) break;
		if (semi !== -1 && semi < open && text.slice(i, semi).trim().startsWith('@')) {
			// @import や @charset など、中身を持たない指定
			i = semi + 1;
			continue;
		}
		const close = matchBrace(text, open);
		const prelude = squeeze(text.slice(i, open));
		const body = text.slice(open + 1, close);
		if (prelude.startsWith('@') && !/^@(font-face|page|property|counter-style)\b/.test(prelude)) {
			walk(body, [...context, prelude], rules);
		} else {
			rules.push({ context, selectors: splitTop(prelude, ',').map(normalizeSelector).sort(), declarations: parseDeclarations(body) });
		}
		i = close + 1;
	}
}

function matchBrace(text, open) {
	let depth = 0;
	for (let i = open; i < text.length; i += 1) {
		if (text[i] === '{') depth += 1;
		else if (text[i] === '}') {
			depth -= 1;
			if (depth === 0) return i;
		}
	}
	throw new Error('CSS の波かっこが閉じていない');
}

function parseDeclarations(body) {
	const out = [];
	for (const part of splitTop(body, ';')) {
		const colon = part.indexOf(':');
		if (colon === -1) continue;
		out.push([part.slice(0, colon).trim(), normalizeValue(part.slice(colon + 1))]);
	}
	return out;
}

/** かっこと引用符の外にある区切りだけで分ける。 */
function splitTop(text, separator) {
	const out = [];
	let depth = 0;
	let quote = null;
	let start = 0;
	for (let i = 0; i < text.length; i += 1) {
		const c = text[i];
		if (quote) {
			if (c === quote) quote = null;
		} else if (c === '"' || c === "'") quote = c;
		else if (c === '(') depth += 1;
		else if (c === ')') depth -= 1;
		else if (c === separator && depth === 0) {
			out.push(text.slice(start, i));
			start = i + 1;
		}
	}
	out.push(text.slice(start));
	return out.map((s) => s.trim()).filter((s) => s !== '');
}

function squeeze(text) {
	return text.replace(/\s+/g, ' ').trim();
}

/** 書き方の違い(空白、引用符、::before と :before)をそろえる。 */
export function normalizeSelector(selector) {
	return squeeze(selector)
		.replace(/\s*([>+~])\s*/g, '$1')
		.replace(/::(before|after)/g, ':$1')
		.replace(/\[([^\]=]+)=(['"])([^'"\]]*)\2\]/g, '[$1=$3]');
}

/** 書き方の違い(空白、引用符の種類、色の大文字と省略形)をそろえる。値の意味は変えない。 */
export function normalizeValue(value) {
	return squeeze(value)
		.replace(/"/g, "'")
		.replace(/\s*,\s*/g, ', ')
		.replace(/\s*\/\s*/g, ' / ')
		.replace(/\(\s+/g, '(')
		.replace(/\s+\)/g, ')')
		.replace(/#[0-9a-fA-F]{3,8}\b/g, (hex) => expandHex(hex));
}

function expandHex(hex) {
	const digits = hex.slice(1).toLowerCase();
	if (digits.length === 3 || digits.length === 4) return `#${[...digits].map((d) => d + d).join('')}`;
	return `#${digits}`;
}

/**
 * 色を数値にする。[赤, 緑, 青, 不透明度](赤・緑・青は 0〜255、不透明度は 0〜1)。色でなければ null。
 * 対応: #rgb、#rrggbb、#rrggbbaa、rgb()、rgba()。
 */
export function parseColor(value) {
	const text = String(value).trim().toLowerCase();
	const hex = /^#([0-9a-f]{3,8})$/.exec(text);
	if (hex) {
		const d = expandHex(text).slice(1);
		if (d.length !== 6 && d.length !== 8) return null;
		const n = (at) => parseInt(d.slice(at, at + 2), 16);
		return [n(0), n(2), n(4), d.length === 8 ? n(6) / 255 : 1];
	}
	const rgb = /^rgba?\(([^)]+)\)$/.exec(text);
	if (rgb) {
		const parts = rgb[1].split(/[\s,/]+/).filter(Boolean).map(Number);
		if (parts.length < 3 || parts.some(Number.isNaN)) return null;
		return [parts[0], parts[1], parts[2], parts[3] ?? 1];
	}
	return null;
}

/**
 * 規則の一覧を、「どの場所の、どの対象の、どの項目が、何の値か」の対応表にする。
 * 同じ場所に同じ項目が 2 回あれば、後の値が残る(CSS の決まりと同じ)。
 * 鍵は "context | selector | property"。
 */
export function flatten(rules) {
	const map = new Map();
	for (const rule of rules) {
		for (const selector of rule.selectors) {
			for (const [property, value] of rule.declarations) {
				map.set(`${rule.context.map(normalizeContext).join(' ')} | ${selector} | ${property}`, value);
			}
		}
	}
	return map;
}

function normalizeContext(context) {
	return squeeze(context).replace(/\s*:\s*/g, ':').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');
}

/** var(--名前) を、表の値に置き換える。表に無い名前は、そのまま残す。 */
export function resolveVars(value, table) {
	return value.replace(/var\(\s*(--[a-z0-9-]+)\s*\)/g, (whole, name) => (table.has(name) ? table.get(name) : whole));
}
