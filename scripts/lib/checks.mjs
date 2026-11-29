// 検査の中身。check.mjs が呼ぶ。test.mjs が、わざと壊した入力で確かめる。
// どの関数も、問題を文の配列で返す(空なら問題なし)。
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { stripComments } from './css.mjs';
import { listVariables, renderCss, validateTokens } from './tokens.mjs';

const lf = (text) => text.replace(/\r\n/g, '\n');

/** 1. tokens.css が、tokens.json から作った物と一致しているか(手で直されていないか)。 */
export function checkGenerated(tokens, cssText) {
	if (cssText === null) return ['tokens/tokens.css が無い。node scripts/build-tokens.mjs を実行する'];
	if (lf(cssText) === renderCss(tokens)) return [];
	return ['tokens/tokens.css が、tokens.json から作った物と違う。手で直さず、node scripts/build-tokens.mjs で作り直す'];
}

/** 2. 明るい表示と暗い表示の両方に、同じ名前が全部あるか(tokens.json の形の検査も含む)。 */
export function checkParity(tokens) {
	return validateTokens(tokens);
}

/**
 * 3. CSS が使う変数の名前が、tokens.json に全部あるか。
 * files は [{ path, text }]。接頭辞(--ac-)の付いた名前だけを調べる。
 */
export function checkUsage(tokens, files) {
	const known = new Set(listVariables(tokens).map((v) => v.name));
	const prefix = `--${tokens.prefix}-`;
	const errors = [];
	for (const { path, text } of files) {
		const used = new Set([...stripComments(text).matchAll(/--[a-z0-9-]+/g)].map((m) => m[0]).filter((name) => name.startsWith(prefix)));
		for (const name of used) {
			if (!known.has(name)) errors.push(`${path}: ${name} は tokens.json に無い`);
		}
	}
	return errors;
}

const SECRET_PATTERNS = [
	['GitHub のトークン', /\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/],
	['API の鍵', /\b(sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,})/],
	['秘密鍵', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
	['署名つきトークン(JWT)', /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\./],
	['メールアドレス', /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+/],
	['ID らしい 16 進の並び(32 桁以上)', /\b[0-9a-fA-F]{32,}\b/],
	['ID らしい並び(UUID)', /\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b/],
	['ID らしい数字の並び(12 桁以上)', /\b\d{12,}\b/],
	['個人のフォルダーの場所', /[A-Za-z]:\\+Users\\+[^\\\s]+|\/(home|Users)\/[A-Za-z0-9._-]+/],
	['アカウント名を含む住所', /\b[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev\b/],
];

/** 4. 秘密(トークン、メール、ID らしい文字列)が含まれていないか。見つけた文字列そのものは、出さない。 */
export function scanSecrets(path, text) {
	const errors = [];
	text.split(/\r?\n/).forEach((line, index) => {
		for (const [label, pattern] of SECRET_PATTERNS) {
			if (pattern.test(line)) errors.push(`${path}:${index + 1}: ${label}`);
		}
		// 大文字・小文字・数字が混じった、長い切れ目のない並び(鍵らしい物)
		for (const word of line.match(/[A-Za-z0-9+_=-]{40,}/g) ?? []) {
			if (/[A-Z]/.test(word) && /[a-z]/.test(word) && /[0-9]/.test(word)) errors.push(`${path}:${index + 1}: 鍵らしい長い並び`);
		}
	});
	return errors;
}

/** 5. package.json の exports が指すファイルが、全部あるか。 */
export function checkExports(root, packageJson) {
	const errors = [];
	for (const [name, target] of Object.entries(packageJson.exports ?? {})) {
		if (typeof target !== 'string' || !existsSync(join(root, target))) errors.push(`package.json の exports "${name}" が指すファイルが無い: ${target}`);
	}
	return errors;
}

const SKIP_DIRS = new Set(['.git', 'node_modules']);
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|pdf|zip)$/i;

/** リポジトリの中の、文字のファイルを全部読む。[{ path, text }](path は / 区切りの相対パス)。 */
export function readTextFiles(root, dir = root) {
	const out = [];
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const full = join(dir, entry.name);
		if (entry.isDirectory()) {
			if (!SKIP_DIRS.has(entry.name)) out.push(...readTextFiles(root, full));
		} else if (!BINARY.test(entry.name)) {
			out.push({ path: relative(root, full).replaceAll('\\', '/'), text: readFileSync(full, 'utf8') });
		}
	}
	return out;
}
