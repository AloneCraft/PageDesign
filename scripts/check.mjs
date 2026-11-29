// このリポジトリの検査。コミットの前と、版を付ける前に通す。
// 使い方: node scripts/check.mjs
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkExports, checkGenerated, checkParity, checkUsage, readTextFiles, scanSecrets } from './lib/checks.mjs';
import { listVariables, loadTokens, repoRoot, tokensCssPath } from './lib/tokens.mjs';

const tokens = loadTokens();
const files = readTextFiles(repoRoot);
const styleFiles = files.filter((f) => /^(themes|interactive)\/.+\.(css|js)$/.test(f.path));
const packageJson = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8'));
const variables = listVariables(tokens);

const results = [
	['tokens.css が tokens.json と一致している', checkGenerated(tokens, existsSync(tokensCssPath) ? readFileSync(tokensCssPath, 'utf8') : null), `変数 ${variables.length} 個`],
	['明るい表示と暗い表示に、同じ名前が全部ある', checkParity(tokens), `組 ${Object.keys(tokens.sets).length} 個`],
	['themes/ と interactive/ が使う名前が、tokens.json に全部ある', checkUsage(tokens, styleFiles), `ファイル ${styleFiles.length} 個`],
	['秘密(トークン、メール、ID らしい文字列)が含まれていない', files.flatMap((f) => scanSecrets(f.path, f.text)), `ファイル ${files.length} 個`],
	['package.json の exports が指すファイルが全部ある', checkExports(repoRoot, packageJson), `${Object.keys(packageJson.exports ?? {}).length} 個`],
	['package.json と tokens.json の版が同じ', packageJson.version === tokens.version ? [] : [`package.json は ${packageJson.version}、tokens.json は ${tokens.version}`], packageJson.version],
];

// 調べる相手が 0 個なら、合格にしない(何も調べていないのに通った、を防ぐ)。
if (styleFiles.length === 0) results[2][1].push('themes/ と interactive/ に、調べるファイルが 1 つも無い');
if (variables.length === 0) results[0][1].push('tokens.json に、変数が 1 つも無い');

let failed = 0;
for (const [title, errors, scope] of results) {
	if (errors.length === 0) {
		console.log(`合格  ${title}(${scope})`);
	} else {
		failed += 1;
		console.log(`不合格 ${title}`);
		for (const error of errors) console.log(`        - ${error}`);
	}
}

const byStatus = (status) => variables.filter((v) => v.status === status).length;
console.log(`\n値の内訳: 実物 ${byStatus('actual')} 個、導いた値 ${byStatus('derived')} 個、仮の値 ${byStatus('provisional')} 個`);
if (failed > 0) {
	console.log(`\n検査 ${results.length} 個のうち、${failed} 個が不合格です。`);
	process.exit(1);
}
console.log(`\n検査 ${results.length} 個が、すべて合格です。`);
