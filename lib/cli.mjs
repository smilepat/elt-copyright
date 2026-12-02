/*
 * elt-copyright 터미널 명령의 본체. bin/check.mjs 가 부른다.
 * 웹 앱(app/)과 같은 규칙(app/rules.js)과 같은 기록 형식(app/report.js)을 쓴다. 의존성 없음(Node 18+).
 * run(argv) 는 화면에 쓰지 않고 { code, out, err } 를 돌려준다 (테스트하기 쉽게).
 *
 * 종료 코드: 0 = 판매국 모두 가능(추정 포함) / 1 = 판매 불가 나라 있음 / 2 = 확인 필요 / 3 = 사용법 오류·책 없음
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import R from '../app/rules.js';
import Rep from '../app/report.js';

const CODES = R.COUNTRIES.map(c => c.code);
const PROCESS_IDS = ['reprint', 'annotated', 'translation', 'adaptation', 'illustrated', 'excerpt', 'audio'];
const DEFAULT_CATALOG = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app', 'data', 'pg-catalog.json.gz');

export const HELP = `사용법:
  node bin/check.mjs <Gutenberg 번호> [옵션]
  node bin/check.mjs --search "제목 저자 낱말"

옵션:
  --sell KR,US          판매할 나라 (기본 KR,US). 쓸 수 있는 코드: ${CODES.join(' ')}
  --year 2027           출간 예정 연도 (기본 올해)
  --use editorial,art   PG판의 서문·주석·편집(editorial), 원본 삽화(art)도 함께 씀
  --death "이름=연도"    사망 연도 직접 입력. 이름은 일부만 써도 됨. 여러 번 쓸 수 있음
  --pub 1924            최초 출판 연도 (무명 저작물일 때)
  --us pd|copyrighted   미국 저작권 상태 (PG 책 페이지의 Copyright Status)
  --process a,b         가공 방식: ${PROCESS_IDS.join(' ')} (기본 annotated)
  --out <폴더>          판단 기록 .md 와 .json 을 이 폴더에 저장
  --rights-dir rights   점검표 한 줄에 적을 폴더 이름 (기본 rights)
  --json                JSON 기록만 출력
  --catalog <파일>      도서 목록 파일 (기본 app/data/pg-catalog.json.gz)

종료 코드: 0 가능(추정 포함) / 1 판매 불가 나라 있음 / 2 확인 필요 / 3 사용법 오류·책 없음`;

class UsageError extends Error {}

function parseArgs(argv) {
  const o = { _: [], death: [] };
  const takesValue = new Set(['sell', 'year', 'use', 'death', 'pub', 'us', 'process', 'out', 'rights-dir', 'catalog', 'search']);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const key = a.slice(2);
    if (takesValue.has(key)) {
      const v = argv[++i];
      if (v === undefined) throw new UsageError(`--${key} 뒤에 값이 필요합니다`);
      if (key === 'death') o.death.push(v); else o[key] = v;
    } else if (key === 'json' || key === 'help') o[key] = true;
    else throw new UsageError(`모르는 옵션: ${a}`);
  }
  return o;
}

let cache = null;
function loadCatalog(file) {
  if (cache && cache.file === file) return cache.data;
  const buf = fs.readFileSync(file);
  const text = (buf[0] === 0x1f && buf[1] === 0x8b) ? zlib.gunzipSync(buf).toString('utf8') : buf.toString('utf8');
  const data = JSON.parse(text);
  cache = { file, data };
  return data;
}

const list = s => (s || '').split(',').map(x => x.trim()).filter(Boolean);

// 책 번호와 옵션으로 판단 기록을 만든다. 다른 도구가 불러 써도 된다.
export function makeRecord(id, o = {}) {
  const data = loadCatalog(o.catalog || DEFAULT_CATALOG);
  if (!Number.isInteger(id) || id <= 0) throw new UsageError(`Gutenberg 번호가 아닙니다: ${id}`);
  const b = data.books.find(x => x[0] === id);
  if (!b) throw new UsageError(`도서 목록(${data.built})에 #${id} 이(가) 없습니다.`);

  const sell = list(o.sell || 'KR,US').map(s => s.toUpperCase());
  const bad = sell.filter(c => !CODES.includes(c));
  if (bad.length) throw new UsageError(`모르는 나라 코드: ${bad.join(', ')} (쓸 수 있는 코드: ${CODES.join(' ')})`);

  const year = o.year != null ? Number(o.year) : new Date().getFullYear();
  if (!Number.isInteger(year) || year < 1900 || year > 2200) throw new UsageError(`연도가 이상합니다: ${o.year}`);

  const use = new Set(list(o.use));
  const badUse = [...use].filter(u => !['editorial', 'art'].includes(u));
  if (badUse.length) throw new UsageError(`--use 에는 editorial, art 만 쓸 수 있습니다: ${badUse.join(', ')}`);

  const people = R.parseAuthors(b[4]).map(p => ({ ...p, use: p.group === 'core' || use.has(p.group), deathOverride: null }));
  for (const d of (o.death || [])) {
    const m = String(d).match(/^(.*)=(-?\d+)$/);
    if (!m) throw new UsageError(`--death 는 "이름=연도" 꼴이어야 합니다: ${d}`);
    const key = m[1].trim().toLowerCase();
    const found = people.filter(p => p.name.toLowerCase().includes(key));
    if (found.length !== 1) throw new UsageError(`--death "${d}": 이름이 ${found.length}명과 맞습니다. 목록: ${people.map(p => p.name).join(' / ')}`);
    found[0].deathOverride = Number(m[2]);
  }

  let pgCopyright = null;
  if (o.us) {
    if (o.us === 'pd') pgCopyright = false;
    else if (o.us === 'copyrighted') pgCopyright = true;
    else throw new UsageError(`--us 에는 pd 또는 copyrighted 를 씁니다: ${o.us}`);
  }

  const processes = list(o.process || 'annotated');
  const badProc = processes.filter(p => !PROCESS_IDS.includes(p));
  if (badProc.length) throw new UsageError(`모르는 가공 방식: ${badProc.join(', ')} (쓸 수 있는 것: ${PROCESS_IDS.join(' ')})`);

  return Rep.buildRecord({
    book: { id: b[0], title: b[1].replace(/\s+/g, ' ').trim(), lang: b[2], issued: b[3] },
    people, year, pubYear: o.pub ? Number(o.pub) : null, pgCopyright, sell, processes, clean: null,
    catalogBuilt: data.built, created: o.created
  });
}

export function exitCodeOf(rec) {
  const v = rec.verdict.status;
  return v === 'no' ? 1 : v === 'check' ? 2 : 0;
}

function summary(rec, o) {
  const L = [];
  const adv = Rep.gapsAdvice(rec);
  L.push(`${rec.source.title} (Gutenberg #${rec.source.id})`);
  L.push(`기준 연도 ${rec.judge_year} · 미국 저작권 상태 ${rec.us_copyright}`, '');
  L.push(`종합 판정: ${rec.verdict.status_ko} - ${Rep.verdictLine(rec)}`, '');
  for (const c of Object.keys(rec.countries).sort((x, y) => rec.countries[y].sell - rec.countries[x].sell)) {
    const j = rec.countries[c];
    L.push(`${j.sell ? '[판매]' : '      '} ${c} ${j.name}\t${j.status_ko}${j.free_from ? ` (${j.free_from}년부터)` : ''}\t${j.reason}`);
  }
  L.push('', '사용한 사람:');
  for (const p of rec.people) L.push(`  ${p.use ? 'O' : '-'} ${p.name} (${p.role_ko}) ${p.years_raw || '생몰 연도 없음'}${p.death_input != null ? ` → 직접 입력 ${p.death_input}` : ''}`);
  L.push('', '교재 파이프라인 7단계 점검표(07-gaps/GAPS.md) "권리 / 지문 저작권" 줄:');
  L.push(`  상태 칸: ${adv.state}  (${adv.note})`);
  L.push(`  근거 칸: ${Rep.gapsCell(rec, o['rights-dir'] || 'rights')}`);
  if (o.out) L.push('', `저장: ${path.join(o.out, Rep.fileBase(rec))}.md / .json`);
  L.push('', rec.disclaimer);
  return L.join('\n');
}

export function run(argv) {
  try {
    const o = parseArgs(argv);
    if (o.help) return { code: 0, out: HELP, err: '' };
    if (!o._.length && !o.search) return { code: 3, out: '', err: HELP };

    if (o.search) {
      const data = loadCatalog(o.catalog || DEFAULT_CATALOG);
      const toks = o.search.toLowerCase().split(/\s+/).filter(Boolean);
      const hits = data.books.filter(b => toks.every(t => (b[1] + ' ' + b[4]).toLowerCase().includes(t))).slice(0, 30);
      if (!hits.length) return { code: 3, out: '', err: '찾은 책이 없습니다.' };
      return { code: 0, out: hits.map(b => `#${b[0]}\t${b[1].replace(/\s+/g, ' ')}\t${b[2]}\t${b[4]}`).join('\n'), err: '' };
    }

    const rec = makeRecord(Number(o._[0]), o);
    if (o.out) {
      fs.mkdirSync(o.out, { recursive: true });
      const base = path.join(o.out, Rep.fileBase(rec));
      fs.writeFileSync(base + '.md', Rep.toMarkdown(rec) + '\n');
      fs.writeFileSync(base + '.json', JSON.stringify(rec, null, 2) + '\n');
    }
    return { code: exitCodeOf(rec), out: o.json ? JSON.stringify(rec, null, 2) : summary(rec, o), err: '' };
  } catch (e) {
    if (e instanceof UsageError) return { code: 3, out: '', err: e.message };
    if (e && e.code === 'ENOENT') return { code: 3, out: '', err: `파일을 읽지 못했습니다: ${e.path}` };
    throw e;
  }
}
