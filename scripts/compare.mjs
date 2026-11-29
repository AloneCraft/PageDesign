// 「今の見た目を変えずに再現できているか」を確かめる。
//
// 使い方 1(元の CSS と比べる):
//   node scripts/compare.mjs source --docs <starlight.css> <omni-docs.css> --site <site.css>
//   テーマの var(--ac-…) をトークンの値に置き換え、元の CSS と、宣言を 1 つずつ比べる。
//   色は数値(赤・緑・青・不透明度)で比べる。
//
// 使い方 2(公開中のページと比べる):
//   node scripts/compare.mjs live <文書のページの住所> [<ブランドページの住所> …]
//   ページが読み込む CSS を取得し、主な色の指定を、トークンの値と数値で比べる。
//   比べるのは CSS の指定で、ブラウザーが実際に描いた色ではない。
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { flatten, parseColor, parseCss, resolveVars } from './lib/css.mjs';
import { listVariables, loadTokens, modesOf, repoRoot } from './lib/tokens.mjs';

const tokens = loadTokens();
const table = new Map(listVariables(tokens).map((v) => [v.name, v.value]));

/** 2 つの値が同じか。色なら数値で比べる。 */
function sameValue(a, b) {
	const ca = parseColor(a);
	const cb = parseColor(b);
	if (ca && cb) return ca.every((n, i) => Math.abs(n - cb[i]) < 1e-9);
	return a === b;
}

function describe(value) {
	const color = parseColor(value);
	return color ? `${value} = (${color.join(', ')})` : value;
}

function compareSource(label, themePath, sourcePaths) {
	const themeRules = parseCss(readFileSync(themePath, 'utf8'));
	for (const rule of themeRules) rule.declarations = rule.declarations.map(([p, v]) => [p, resolveVars(v, table)]);
	const theme = flatten(themeRules);
	const source = flatten(sourcePaths.flatMap((path) => parseCss(readFileSync(path, 'utf8'))));
	const problems = [];
	let colors = 0;
	for (const [key, value] of source) {
		if (!theme.has(key)) problems.push(`元にあって、テーマに無い: ${key} = ${value}`);
		else if (!sameValue(theme.get(key), value)) problems.push(`値が違う: ${key}\n      元: ${describe(value)}\n      テーマ: ${describe(theme.get(key))}`);
		else if (parseColor(value)) colors += 1;
	}
	for (const key of theme.keys()) {
		if (!source.has(key)) problems.push(`テーマにあって、元に無い: ${key} = ${theme.get(key)}`);
	}
	report(label, problems, `宣言 ${source.size} 個(うち、色を数値で比べた物 ${colors} 個)`);
	return problems.length;
}

function report(label, problems, scope) {
	if (problems.length === 0) {
		console.log(`一致  ${label}: ${scope}`);
	} else {
		console.log(`不一致 ${label}: ${problems.length} 件`);
		for (const problem of problems) console.log(`    - ${problem}`);
	}
}

async function fetchCss(url) {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`${url} を取得できない(${response.status})`);
	const html = await response.text();
	const parts = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
	const links = [...html.matchAll(/<link\b[^>]*>/g)].map((m) => m[0]).filter((tag) => /rel=["']?stylesheet/.test(tag) && !/media=["']?print/.test(tag));
	for (const tag of links) {
		const href = /href=["']?([^"'\s>]+)/.exec(tag)?.[1];
		if (!href) continue;
		const cssResponse = await fetch(new URL(href, url));
		if (!cssResponse.ok) throw new Error(`${href} を取得できない(${cssResponse.status})`);
		parts.push(await cssResponse.text());
	}
	return parts.join('\n');
}

/** 公開中の CSS で、その対象のその項目に、最後に効く指定(@layer の中より、外の指定が優先)。 */
function lastDeclared(rules, selector, property, mediaDark) {
	let found;
	for (const layered of [true, false]) {
		for (const rule of rules) {
			const inLayer = rule.context.some((c) => c.startsWith('@layer'));
			const inDark = rule.context.some((c) => /prefers-color-scheme:\s*dark/.test(c));
			if (inLayer !== layered || inDark !== mediaDark || !rule.selectors.includes(selector)) continue;
			for (const [p, v] of rule.declarations) if (p === property) found = v;
		}
	}
	return found;
}

async function compareLive(urls) {
	let failures = 0;
	for (const url of urls) {
		const rules = parseCss(await fetchCss(url));
		const has = (property) => rules.some((rule) => rule.declarations.some(([p]) => p === property));
		const targets = [];
		if (has('--sl-color-accent')) {
			// 文書(Starlight): 暗い表示は :root、明るい表示は :root[data-theme=light]
			for (const [name, token] of Object.entries(tokens.sets.docs.color)) {
				if (name === 'figure-ground') continue;
				targets.push([`docs ${name}(暗い表示)`, ':root', `--sl-color-${name}`, false, token.dark, token.basis?.dark]);
				targets.push([`docs ${name}(明るい表示)`, ':root[data-theme=light]', `--sl-color-${name}`, false, token.light, token.basis?.light]);
			}
		} else {
			// ブランドページ: 明るい表示は :root、暗い表示は @media (prefers-color-scheme: dark) の :root、Omni は .theme-omni
			for (const [name, token] of Object.entries(tokens.sets.site.color)) {
				targets.push([`site ${name}(明るい表示)`, ':root', `--${name}`, false, token.light]);
				targets.push([`site ${name}(暗い表示)`, ':root', `--${name}`, true, token.dark]);
			}
			for (const [name, token] of Object.entries(tokens.sets.omni.color)) {
				for (const mode of modesOf(tokens.sets.omni)) targets.push([`omni ${name}`, '.theme-omni', `--${name}`, false, token[mode]]);
			}
		}
		const problems = [];
		let compared = 0;
		let skipped = 0;
		for (const [label, selector, property, mediaDark, expected, basis] of targets) {
			const actual = lastDeclared(rules, selector, property, mediaDark);
			if (basis && actual === undefined) {
				skipped += 1; // 実物に無い値(導いた値)は、公開中のページに無くて正しい
				continue;
			}
			if (actual === undefined) problems.push(`${label}: 公開中の CSS に ${selector} { ${property} } が無い`);
			else if (!sameValue(actual, expected)) problems.push(`${label}: 公開中 ${describe(actual)}、トークン ${describe(expected)}`);
			else compared += 1;
		}
		if (compared === 0) problems.push('比べられた色が 1 つも無い');
		report(url, problems, `色 ${compared} 個が数値で一致(実物に無いので比べなかった物 ${skipped} 個)`);
		failures += problems.length;
	}
	return failures;
}

function option(args, name) {
	const at = args.indexOf(name);
	if (at === -1) return [];
	const out = [];
	for (let i = at + 1; i < args.length && !args[i].startsWith('--'); i += 1) out.push(args[i]);
	return out;
}

const [mode, ...args] = process.argv.slice(2);
let failures = 0;
if (mode === 'source') {
	const docs = option(args, '--docs');
	const site = option(args, '--site');
	if (docs.length === 0 && site.length === 0) {
		console.error('--docs か --site で、元の CSS を指定してください。');
		process.exit(2);
	}
	if (docs.length > 0) failures += compareSource('themes/docs.css と、元の文書の CSS', join(repoRoot, 'themes', 'docs.css'), docs);
	if (site.length > 0) failures += compareSource('themes/site.css と、元のブランドページの CSS', join(repoRoot, 'themes', 'site.css'), site);
} else if (mode === 'live' && args.length > 0) {
	failures += await compareLive(args);
} else {
	console.error('使い方: node scripts/compare.mjs source --docs <css…> --site <css…>\n        node scripts/compare.mjs live <住所…>');
	process.exit(2);
}
process.exit(failures > 0 ? 1 : 0);
