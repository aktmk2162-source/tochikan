// dist/ のビルド結果を、1枚の HTML にまとめます。
// ★ダブルクリック（file://）で遊べるようにするための工程です。
//   dist/index.html は <script type="module" src="..."> で外部 JS を読むため、
//   file:// ではブラウザが CORS で拒否して何も起きません。
//   そこで JS を本文へ埋め込み、type="module" を外し、</body> の直前へ置きます。
//   （module は既定で defer されるので、普通の <script> を head に置くと
//     canvas が生成される前に走ってしまいます。置く場所が要点です。）
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const distDir = join(root, 'dist');
const distIndex = join(distDir, 'index.html');
const dest = join(root, 'TOCHIKAN_単一HTML版.html');

if (!existsSync(distIndex)) {
  console.error('dist/index.html がありません。先に npm run build を実行してください。');
  process.exit(1);
}

const html = readFileSync(distIndex, 'utf8');
const tag = html.match(/<script\b[^>]*\bsrc="\.?\/?(assets\/[^"]+\.js)"[^>]*><\/script>/);
if (!tag) {
  console.error('dist/index.html に assets の script タグが見つかりません。');
  process.exit(1);
}
const jsFile = join(distDir, tag[1]);
if (!existsSync(jsFile)) {
  console.error(`${tag[1]} がありません。`);
  process.exit(1);
}
const js = readFileSync(jsFile, 'utf8');

// ---- 埋め込める形かを検査します（通らなければ書き出しません）----
const bad = [];
if (/(^|[;\s])import\s*[({'"*A-Za-z_$]/.test(js)) bad.push('JS に import が残っています（普通の script では動きません）');
if (/(^|[;\s])export\s/.test(js)) bad.push('JS に export が残っています');
if (/\bimport\.meta\b/.test(js)) bad.push('JS に import.meta が残っています');
if (/<\/script/i.test(js)) bad.push('JS に </script が含まれています（そのまま埋め込めません）');
if (/\bfetch\s*\(|XMLHttpRequest|document\.cookie/.test(js)) bad.push('外部送信またはクッキーの痕跡があります');
if (bad.length) {
  for (const b of bad) console.error('★' + b);
  process.exit(1);
}

let out = html.replace(tag[0], '');
out = out.replace('</body>', '<script>\n' + js + '\n</script>\n</body>');

// ---- 書き出す前に、出来上がりを検査します ----
const errs = [];
const iCanvas = out.indexOf('<canvas');
const iScript = out.indexOf('<script>');
if (iCanvas < 0) errs.push('canvas がありません');
if (iScript < 0) errs.push('埋め込んだ script がありません');
if (iCanvas >= 0 && iScript >= 0 && iScript < iCanvas) errs.push('script が canvas より前にあります（canvas を取得できません）');
if (/\bsrc\s*=\s*"(?!data:)/i.test(out)) errs.push('外部ファイルを読む src が残っています（file:// で開けません）');
if (/<link\b/i.test(out)) errs.push('外部ファイルを読む link が残っています');
if (/type\s*=\s*"module"/i.test(out)) errs.push('type="module" が残っています（file:// で拒否されます）');
if (!out.includes('不動産情報ライブラリ')) errs.push('出典の表記が見当たりません');
if (!out.includes('最新性、正確性、完全性等が保証されたものではありません')) errs.push('免責の文言が見当たりません');
if (!out.includes('重要事項説明や査定・投資判断に用いることはできません')) errs.push('用途の制限の記載が見当たりません');
if (out.includes('成約')) errs.push('「成約」の語が含まれています（収録しているのは取引価格情報です）');
if (errs.length) {
  for (const e of errs) console.error('★' + e);
  process.exit(1);
}

writeFileSync(dest, out, 'utf8');
console.log(`OK: ${dest} (${Buffer.byteLength(out, 'utf8')} バイト／外部ファイル参照なし)`);
