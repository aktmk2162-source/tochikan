// 単一HTML版をそのまま配信する確認用のサーバーです。ビルド結果ではなく、
// 配布するファイルそのものを開いて確かめるために使います。
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = join(root, 'TOCHIKAN_単一HTML版.html');
const port = Number(process.env.PORT ?? 5188);

createServer((req, res) => {
  try {
    const html = readFileSync(file, 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(html);
  } catch (e) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(String(e));
  }
}).listen(port, () => console.log(`単一HTML版を配信しています: http://localhost:${port}/`));
