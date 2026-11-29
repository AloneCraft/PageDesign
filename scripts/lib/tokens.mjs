// tokens.json を読み、CSS の変数の一覧と tokens.css の中身を作る。
// build-tokens.mjs、check.mjs、compare.mjs が共通で使う。
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const tokensJsonPath = join(repoRoot, 'tokens', 'tokens.json');
export const tokensCssPath = join(repoRoot, 'tokens', 'tokens.css');

const MODES = ['light', 'dark'];
const SCHEMES = { both: ['light', 'dark'], 'dark-only': ['dark'], 'light-only': ['light'] };
const STATUSES = ['derived', 'provisional'];
const NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

export function loadTokens(path = tokensJsonPath) {
	return JSON.parse(readFileSync(path, 'utf8'));
}

/** その組が持つ表示(light、dark)の一覧。知らない scheme なら空。 */
export function modesOf(set) {
	return SCHEMES[set.scheme] ?? [];
}

/**
 * tokens.json の形と、「明るい表示と暗い表示に、同じ名前が全部ある」ことを調べる。
 * 問題を文の配列で返す(空なら問題なし)。
 */
export function validateTokens(tokens) {
	const errors = [];
	if (!NAME.test(tokens.prefix ?? '')) errors.push(`prefix が正しくない: ${tokens.prefix}`);
	for (const [name, token] of Object.entries(tokens.global ?? {})) {
		if (!NAME.test(name)) errors.push(`global.${name}: 名前が正しくない`);
		if (!isValue(token.value)) errors.push(`global.${name}: value が無い`);
		if (!token.from) errors.push(`global.${name}: 出どころ(from)が無い`);
	}
	for (const [setName, set] of Object.entries(tokens.sets ?? {})) {
		if (!NAME.test(setName)) errors.push(`sets.${setName}: 名前が正しくない`);
		const modes = modesOf(set);
		if (modes.length === 0) errors.push(`sets.${setName}: scheme が正しくない: ${set.scheme}`);
		if (modes.length === 1 && !set.reason) errors.push(`sets.${setName}: 表示が 1 つだけの組には、理由(reason)が要る`);
		for (const [name, token] of Object.entries(set.color ?? {})) {
			const where = `sets.${setName}.color.${name}`;
			if (!NAME.test(name)) errors.push(`${where}: 名前が正しくない`);
			if (!token.from) errors.push(`${where}: 出どころ(from)が無い`);
			for (const mode of modes) {
				if (!isValue(token[mode])) errors.push(`${where}: ${mode} の値が無い`);
			}
			for (const mode of MODES) {
				if (!modes.includes(mode) && token[mode] !== undefined) errors.push(`${where}: この組は ${mode} を持たないのに、値がある`);
			}
			for (const [mode, basis] of Object.entries(token.basis ?? {})) {
				if (!modes.includes(mode)) errors.push(`${where}: basis の ${mode} は、この組に無い表示`);
				if (!Array.isArray(basis) || !STATUSES.includes(basis[0]) || !basis[1]) errors.push(`${where}: basis.${mode} は [derived か provisional, 理由] の形にする`);
			}
		}
		for (const [name, token] of Object.entries(set.fixed ?? {})) {
			const where = `sets.${setName}.fixed.${name}`;
			if (!NAME.test(name)) errors.push(`${where}: 名前が正しくない`);
			if (!isValue(token.value)) errors.push(`${where}: value が無い`);
			if (!token.from) errors.push(`${where}: 出どころ(from)が無い`);
			if (MODES.some((mode) => name.startsWith(`${mode}-`))) errors.push(`${where}: 名前を light- や dark- で始めない(色の変数と紛れる)`);
		}
	}
	const seen = new Set();
	for (const variable of listVariables(tokens)) {
		if (seen.has(variable.name)) errors.push(`変数の名前が重なっている: ${variable.name}`);
		seen.add(variable.name);
	}
	return errors;
}

function isValue(value) {
	return typeof value === 'string' && value.trim() !== '' && !/[;{}]/.test(value);
}

/**
 * CSS の変数の一覧。並びは tokens.json の並び。
 * status は actual(実物)、derived(導いた)、provisional(仮)。
 */
export function listVariables(tokens) {
	const prefix = tokens.prefix;
	const out = [];
	for (const [name, token] of Object.entries(tokens.global ?? {})) {
		out.push({ name: `--${prefix}-${name}`, value: token.value, set: null, mode: null, key: name, status: 'actual' });
	}
	for (const [setName, set] of Object.entries(tokens.sets ?? {})) {
		for (const [name, token] of Object.entries(set.color ?? {})) {
			for (const mode of modesOf(set)) {
				if (token[mode] === undefined) continue;
				const basis = token.basis?.[mode];
				out.push({ name: `--${prefix}-${setName}-${mode}-${name}`, value: token[mode], set: setName, mode, key: name, status: basis ? basis[0] : 'actual' });
			}
		}
		for (const [name, token] of Object.entries(set.fixed ?? {})) {
			out.push({ name: `--${prefix}-${setName}-${name}`, value: token.value, set: setName, mode: null, key: name, status: 'actual' });
		}
	}
	return out;
}

/** tokens.css の中身(文字列)。改行は LF。 */
export function renderCss(tokens) {
	const lines = [
		'/* 生成物。手で直さない。',
		'   正本は tokens/tokens.json。直すときは tokens.json を直して、node scripts/build-tokens.mjs を実行する。',
		`   版 ${tokens.version}。`,
		'   名前の形: --<接頭辞>-<組>-<light か dark>-<名前> が色、--<接頭辞>-<組>-<名前> が表示に依らない値。',
		'   ここでは、明るい表示と暗い表示を切り替えない。切り替えは、使う側(themes/、interactive/)が行う。 */',
		'',
		':root {',
	];
	let current;
	for (const variable of listVariables(tokens)) {
		const group = variable.set ?? '';
		if (group !== current) {
			if (current !== undefined) lines.push('');
			lines.push(group === '' ? '\t/* 全体 */' : `\t/* ${group}: ${tokens.sets[group].title} */`);
			current = group;
		}
		const mark = variable.status === 'actual' ? '' : ` /* ${variable.status === 'derived' ? '導いた値' : '仮の値'} */`;
		lines.push(`\t${variable.name}: ${variable.value};${mark}`);
	}
	lines.push('}', '');
	return lines.join('\n');
}
