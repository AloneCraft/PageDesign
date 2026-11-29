// tokens/tokens.json から tokens/tokens.css を作る。
// 使い方: node scripts/build-tokens.mjs
import { writeFileSync } from 'node:fs';
import { listVariables, loadTokens, renderCss, tokensCssPath, validateTokens } from './lib/tokens.mjs';

const tokens = loadTokens();
const errors = validateTokens(tokens);
if (errors.length > 0) {
	console.error('tokens.json に問題があります。tokens.css は作りませんでした。');
	for (const error of errors) console.error(`  - ${error}`);
	process.exit(1);
}
writeFileSync(tokensCssPath, renderCss(tokens), 'utf8');
console.log(`tokens/tokens.css を作りました(変数 ${listVariables(tokens).length} 個)。`);
