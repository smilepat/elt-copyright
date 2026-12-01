/*
 * Project Gutenberg 도서 목록(pg_catalog.csv)을 앱용 압축 파일로 만든다.
 *
 * 1) 목록 받기 (둘 중 되는 곳):
 *    https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv
 *    https://gutenberg.pglaf.org/cache/epub/feeds/pg_catalog.csv
 * 2) 실행:
 *    node scripts/build-catalog.js pg_catalog.csv app/data/pg-catalog.json.gz
 *    (PowerShell에서 파일 실행이 막히면)  Get-Content scripts/build-catalog.js -Raw | node - pg_catalog.csv app/data/pg-catalog.json.gz
 *
 * 결과: { built, source, count, books: [[id, title, language, issued, authors], ...] }  (Type=Text만)
 */
const fs = require('fs');
const zlib = require('zlib');

const args = process.argv.slice(2).filter(a => a !== '-');
const [inPath, outPath] = args;
if (!inPath || !outPath) {
  console.error('사용법: node scripts/build-catalog.js <pg_catalog.csv> <out.json.gz>');
  process.exit(1);
}

function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
      else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}

const text = fs.readFileSync(inPath, 'utf8');
const rows = parseCSV(text);
const head = rows[0];
const idx = name => head.indexOf(name);
const iId = idx('Text#'), iType = idx('Type'), iIssued = idx('Issued'), iTitle = idx('Title'), iLang = idx('Language'), iAuthors = idx('Authors');
const books = [];
for (const r of rows.slice(1)) {
  if (r[iType] !== 'Text') continue;
  const id = parseInt(r[iId], 10);
  if (!id) continue;
  books.push([id, (r[iTitle] || '').replace(/\s+/g, ' ').trim(), r[iLang] || '', r[iIssued] || '', r[iAuthors] || '']);
}
const out = { built: new Date().toISOString().slice(0, 10), source: 'Project Gutenberg pg_catalog.csv', count: books.length, books };
const gz = zlib.gzipSync(Buffer.from(JSON.stringify(out), 'utf8'), { level: 9 });
fs.writeFileSync(outPath, gz);
console.log(`books=${books.length} bytes=${gz.length} -> ${outPath}`);
