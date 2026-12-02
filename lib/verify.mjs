/*
 * 책 전체 검증 분류기.
 * 책에 들어가는 자료(지문·그림·음원 등)를 적은 "출처 대장"을 읽어, 자료마다 나라별로
 * 가능(ok) / 가능·추정(likely) / 확인 필요(check) / 불가(no) 로 분류하고 판매국 종합 판정을 낸다.
 *
 * 출처 대장 형식: "elt-copyright.sources/1"   (적는 법: docs/08-book-verify.md)
 * 검증 결과 형식: "elt-copyright.report/1"    (elt-book-pipeline 9단계 검사 rights_verified 가 읽는다)
 *
 * 원칙: 모르면 "확인 필요". 증빙이 없으면 "가능"으로 올리지 않는다. 법률 자문이 아니다.
 * 의존성 없음 (Node 18+).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import R from '../app/rules.js';
import { makeRecord } from './cli.mjs';

export const SOURCES_SCHEMA = 'elt-copyright.sources/1';
export const REPORT_SCHEMA = 'elt-copyright.report/1';
export const REPORT_FILE = 'rights_report.json';
export const REPORT_MD = 'RIGHTS.md';

const CODES = R.COUNTRIES.map((c) => c.code);
const NAME = Object.fromEntries(R.COUNTRIES.map((c) => [c.code, c.name]));
const rank = (s) => R.STATUS[s].rank;
const worse = (a, b) => (rank(b) > rank(a) ? b : a);

export const ORIGINS = {
  own: '직접 만든 것',
  gutenberg: 'Project Gutenberg 원문',
  public_domain: '저작권이 끝난 저작물',
  licensed: '허락·구매한 것',
  cc: '크리에이티브 커먼즈',
  ai: 'AI 로 만든 것',
  quote: '인용',
};
export const KINDS = { text: '글', image: '그림·사진', audio: '음원', font: '글꼴', other: '기타' };

// 줄바꿈과 BOM 차이로 다른 PC에서 지문이 달라지지 않게, 고르게 만든 글로 센다.
export const normalizeText = (t) => String(t).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
export const sha256Text = (t) => crypto.createHash('sha256').update(normalizeText(t), 'utf8').digest('hex');

const every = (status, reason, extra = {}) => Object.fromEntries(CODES.map((c) => [c, { status, reason, free_from: null, ...extra }]));
const has = (v) => v !== undefined && v !== null && String(v).trim() !== '';

// 미국: 사망 연도가 아니라 출판 연도로 센다 (Gutenberg 밖의 저작물에 쓴다).
export function usByPubYear(pub, creators, Y) {
  if (!has(pub)) return { status: 'check', reason: '미국은 출판 연도로 판단한다. first_pub_year 를 적는다', free_from: null };
  const p = Number(pub);
  // 숫자가 아닌 글("unknown" 등)을 적으면 어느 규칙도 고를 수 없다. 가능으로 흘러가지 않게 여기서 막는다.
  if (!Number.isInteger(p)) return { status: 'check', reason: `first_pub_year 가 연도(숫자)가 아님: ${pub}`, free_from: null };
  if (p <= Y - 96) return { status: 'ok', reason: `${p}년 출판, 출판 후 95년이 지남`, free_from: null };
  if (p <= 1963) return { status: 'check', reason: `${p}년 출판. 저작권을 갱신하지 않았으면 끝났고, 갱신했으면 ${p + 96}년부터 가능. 갱신 기록을 확인한다`, free_from: null };
  if (p <= 1977) return { status: 'no', reason: `${p}년 출판, ${p + 95}년 말까지 보호 (${p + 96}년부터 가능)`, free_from: p + 96 };
  const deaths = (creators || []).map((c) => c.death).filter(has).map(Number).filter(Number.isInteger);
  if (!creators || !creators.length || deaths.length !== creators.length) return { status: 'check', reason: `${p}년 출판(1978년 이후)은 사후 70년으로 센다. 창작자의 사망 연도를 적는다`, free_from: null };
  const last = Math.max(...deaths);
  if (last <= Y - 71) return { status: 'ok', reason: `${p}년 출판, 창작자 ${last}년 사망, 사후 70년이 지남`, free_from: null };
  return { status: 'no', reason: `${p}년 출판, 창작자 ${last}년 사망, ${last + 71}년부터 가능`, free_from: last + 71 };
}

function classifyPublicDomain(src, Y) {
  const creators = Array.isArray(src.creators) ? src.creators : [];
  if (!creators.length && !src.anonymous) return every('check', '창작자(creators)와 사망 연도를 적는다. 작자 미상이면 anonymous: true 와 first_pub_year');
  const people = src.anonymous
    ? [{ name: 'Anonymous', role: '(author)', roleKo: '작자 미상', group: 'core', anonymous: true, use: true, death: null, birth: null, active: null }]
    : creators.map((c) => ({
      name: c.name || '(이름 없음)', role: c.role || '(author)', roleKo: c.role_ko || c.role || '창작자', group: 'core', use: true,
      death: has(c.death) ? Number(c.death) : null, birth: has(c.birth) ? Number(c.birth) : null, active: null, anonymous: false,
    }));
  const js = R.judgeBook(people, Y, { pubYear: has(src.first_pub_year) ? Number(src.first_pub_year) : null });
  const out = {};
  for (const j of js) out[j.code] = { status: j.status, reason: j.reason, free_from: j.freeFrom || null };
  out.US = usByPubYear(src.first_pub_year, src.anonymous ? [] : creators, Y);
  return out;
}

function classifyGutenberg(src, Y, opt) {
  if (!Number.isInteger(Number(src.pg_id)) || Number(src.pg_id) <= 0) return every('check', 'Gutenberg 번호(pg_id)를 적는다');
  try {
    const rec = makeRecord(Number(src.pg_id), {
      sell: CODES.join(','), year: Y, use: (src.use || []).join(','),
      death: Object.entries(src.death || {}).map(([k, v]) => `${k}=${v}`),
      pub: has(src.first_pub_year) ? src.first_pub_year : null,
      us: ({ public_domain: 'pd', pd: 'pd', copyrighted: 'copyrighted' })[src.us_copyright] || undefined, catalog: opt.catalog,
    });
    const out = {};
    for (const c of CODES) out[c] = { status: rec.countries[c].status, reason: rec.countries[c].reason, free_from: rec.countries[c].free_from };
    return { countries: out, label: `Gutenberg #${rec.source.id} "${rec.source.title}"` };
  } catch (e) {
    return every('check', `Gutenberg 판정 실패: ${e.message}`);
  }
}

function classifyLicensed(src, Y) {
  if (src.commercial === false) return every('no', '상업 이용이 허락되지 않은 라이선스');
  const missing = [];
  if (!has(src.licensor)) missing.push('licensor(누구에게서)');
  if (!has(src.license)) missing.push('license(어떤 조건)');
  if (src.commercial !== true) missing.push('commercial(상업 이용 가능 여부)');
  if (!has(src.territories)) missing.push('territories(쓸 수 있는 나라)');
  if (missing.length) return every('check', `적어야 할 것: ${missing.join(', ')}`);
  if (has(src.expires)) {
    const ey = Number(String(src.expires).slice(0, 4));
    if (!Number.isInteger(ey)) return every('check', `expires 를 읽지 못함: ${src.expires} (예: 2030-12-31)`);
    if (ey < Y) return every('no', `라이선스가 ${src.expires} 에 끝남 (기준 연도 ${Y})`);
  }
  const world = typeof src.territories === 'string' && /^(worldwide|world|전 세계|전세계)$/i.test(src.territories.trim());
  const list = Array.isArray(src.territories) ? src.territories.map((t) => String(t).toUpperCase()) : [];
  if (!world && !list.length) return every('check', 'territories 는 "worldwide" 또는 나라 코드 목록으로 적는다');
  const out = {};
  for (const c of CODES) {
    out[c] = (world || list.includes(c))
      ? { status: 'ok', reason: `${src.licensor} ${src.license}, 상업 이용 가능${has(src.expires) ? `, ${src.expires} 까지` : ''}`, free_from: null }
      : { status: 'no', reason: `라이선스 지역에 이 나라가 없음 (${list.join(', ')})`, free_from: null };
  }
  return out;
}

function classifyCC(src) {
  const lic = String(src.license || '').toUpperCase().replace(/[\s_]+/g, '-');
  if (!lic) return every('check', 'license 를 적는다 (예: CC BY 4.0, CC0)');
  if (/^(CC-?0|CC0-.*|PUBLIC-DOMAIN-MARK.*|PDM.*|CC-PDM.*)$/.test(lic)) return every('ok', `${src.license}: 조건 없이 쓸 수 있음`);
  // 낱말 단위로 읽는다. "CC" 만 적거나 모르는 낱말이 섞이면 어떤 조건인지 알 수 없으므로 확인 필요.
  const words = lic.split('-').filter(Boolean);
  const known = new Set(['CC', 'BY', 'NC', 'ND', 'SA', 'INTERNATIONAL', 'INT', 'UNPORTED', 'GENERIC', 'IGO', 'KR', 'JP', 'US', 'UK', 'DE', 'FR']);
  const odd = words.filter((w) => !known.has(w) && !/^\d+(\.\d+)?$/.test(w));
  if (!words.includes('BY') || odd.length) return every('check', `라이선스를 알아보지 못함: ${src.license} (예: CC BY 4.0, CC BY-SA 4.0, CC BY-NC 4.0, CC0)`);
  const hasW = (w) => words.includes(w);
  if (hasW('NC')) return every('no', `${src.license}: 비영리 전용이라 판매하는 책에 쓸 수 없음`);
  if (hasW('ND')) {
    if (src.modified === true) return every('no', `${src.license}: 변경 금지인데 고쳐 씀`);
    if (src.modified !== false) return every('check', `${src.license}: 변경 금지. 고치지 않고 그대로 쓰는지 modified: false 로 적는다`);
  }
  if (!has(src.attribution)) return every('check', `${src.license}: 출처 표시가 조건. 책에 넣을 표시 글(attribution)을 적는다`);
  if (hasW('SA')) return every('likely', `${src.license}: 쓸 수 있음. 이 자료를 고쳐 쓰면 같은 조건으로 공개해야 하므로 고쳤는지 확인`);
  return every('ok', `${src.license}: 출처를 표시하면 판매하는 책에 쓸 수 있음`);
}

function classifyAI(src) {
  if (src.commercial_use === false) return every('no', '만든 도구의 약관이 상업 이용을 허락하지 않음');
  const missing = [];
  if (!has(src.tool)) missing.push('tool(만든 도구)');
  if (src.commercial_use !== true) missing.push('commercial_use(도구 약관의 상업 이용 가능 여부)');
  if (missing.length) return every('check', `적어야 할 것: ${missing.join(', ')}`);
  return every('ok', `${src.tool} 로 생성, 도구 약관상 상업 이용 가능. AI 생성물 표시 의무는 나라별로 따로 확인`);
}

function classifyOwn(src) {
  if (!has(src.creator)) return every('check', '누가 만들었는지(creator) 적는다. 외주라면 권리를 넘겨받은 계약도 evidence 에 적는다');
  return every('ok', `${src.creator} 이(가) 새로 만듦`);
}

function classifyQuote(src) {
  if (!has(src.from)) return every('check', '어디서 인용했는지(from) 적는다');
  if (src.reviewed === true) return every('likely', `인용: ${src.from}. 사람이 인용 요건(출처 표시, 필요한 만큼만, 본문이 주가 됨)을 확인함. 나라마다 기준이 다름`);
  return every('check', `인용: ${src.from}. 인용 요건(출처 표시, 필요한 만큼만, 본문이 주가 됨)을 사람이 확인하고 reviewed: true 로 적는다`);
}

// 증빙이 있어야 "가능"으로 인정하는 출처
const NEEDS_EVIDENCE = new Set(['public_domain', 'licensed', 'cc', 'ai']);

export function classifySource(src, Y, opt = {}) {
  let res; let label = null;
  switch (src.origin) {
    case 'own': res = classifyOwn(src); break;
    case 'gutenberg': res = classifyGutenberg(src, Y, opt); break;
    case 'public_domain': res = classifyPublicDomain(src, Y); break;
    case 'licensed': res = classifyLicensed(src, Y); break;
    case 'cc': res = classifyCC(src); break;
    case 'ai': res = classifyAI(src); break;
    case 'quote': res = classifyQuote(src); break;
    default: res = every('check', `origin 을 알 수 없음: ${src.origin ?? '(비어 있음)'} (쓸 수 있는 값: ${Object.keys(ORIGINS).join(', ')})`);
  }
  if (res.countries) { label = res.label; res = res.countries; }
  const needs = [];
  if (!has(src.where)) needs.push('where(책의 어디에 쓰는지)');
  if (NEEDS_EVIDENCE.has(src.origin) && !has(src.evidence)) {
    needs.push('evidence(증빙: 주소나 파일 위치)');
    for (const c of CODES) {
      if (res[c].status === 'ok' || res[c].status === 'likely') res[c] = { ...res[c], status: 'check', reason: `${res[c].reason}. 다만 증빙(evidence)이 없음` };
    }
  }
  return { countries: res, needs, label };
}

/*
 * manifest: 출처 대장 객체. opt: { year, sell, catalog, sourcesText(대장 파일의 글, 지문 계산용), sourcesFile, created }
 */
export function verifyManifest(manifest, opt = {}) {
  const problems = [];
  const m = manifest && typeof manifest === 'object' ? manifest : {};
  if (m.schema !== SOURCES_SCHEMA) problems.push(`schema 가 "${SOURCES_SCHEMA}" 가 아님: ${m.schema ?? '(없음)'}`);
  const Y = Number(opt.year ?? m.judge_year ?? new Date().getFullYear());
  if (!Number.isInteger(Y) || Y < 1900 || Y > 2200) problems.push(`기준 연도가 이상함: ${opt.year ?? m.judge_year}`);
  const rawSell = opt.sell ?? m.sell_countries ?? [];
  const sellIn = (Array.isArray(rawSell) ? rawSell : String(rawSell).split(',')).map((s) => String(s).trim().toUpperCase()).filter(Boolean);
  const badSell = sellIn.filter((c) => !CODES.includes(c));
  if (badSell.length) problems.push(`모르는 나라 코드: ${badSell.join(', ')} (쓸 수 있는 코드: ${CODES.join(' ')})`);
  const sell = CODES.filter((c) => sellIn.includes(c));
  if (!sell.length) problems.push('판매할 나라(sell_countries)가 비어 있음');
  const list = Array.isArray(m.sources) ? m.sources : [];
  if (!list.length) problems.push('자료(sources)가 하나도 없음');

  const seen = new Set();
  const sources = list.map((src, i) => {
    const s = src && typeof src === 'object' ? src : {};
    const id = has(s.id) ? String(s.id) : `(이름 없음 ${i + 1})`;
    if (!has(s.id)) problems.push(`${i + 1}번째 자료에 id 가 없음`);
    else if (seen.has(id)) problems.push(`id 가 겹침: ${id}`);
    seen.add(id);
    const { countries, needs, label } = classifySource(s, Y, { catalog: opt.catalog });
    let w = 'ok';
    for (const c of sell) w = worse(w, countries[c].status);
    return {
      id, kind: s.kind || 'other', origin: s.origin || null, origin_ko: ORIGINS[s.origin] || '알 수 없음',
      where: s.where || null, label: label || s.title || s.label || null,
      status: sell.length ? w : 'check', status_ko: R.STATUS[sell.length ? w : 'check'].ko,
      countries, needs,
    };
  });

  const countries = {};
  for (const c of CODES) {
    let st = 'ok';
    const blocked = []; const check = [];
    for (const s of sources) {
      st = worse(st, s.countries[c].status);
      if (s.countries[c].status === 'no') blocked.push(s.id);
      if (s.countries[c].status === 'check') check.push(s.id);
    }
    if (!sources.length) st = 'check';
    countries[c] = { name: NAME[c], sell: sell.includes(c), status: st, status_ko: R.STATUS[st].ko, blocked_sources: blocked, check_sources: check };
  }

  const by = { ok: [], likely: [], check: [], no: [] };
  for (const c of sell) by[countries[c].status].push(c);
  let status = 'ok';
  if (problems.length || !sell.length || !sources.length) status = 'check';
  if (by.likely.length) status = worse(status, 'likely');
  if (by.check.length) status = worse(status, 'check');
  if (by.no.length) status = 'no';

  const byOrigin = {};
  for (const s of sources) byOrigin[s.origin || 'unknown'] = (byOrigin[s.origin || 'unknown'] || 0) + 1;

  return {
    schema: REPORT_SCHEMA,
    tool: { name: 'elt-copyright', version: R.VERSION },
    created: opt.created || new Date().toISOString().slice(0, 10),
    book: m.book || null,
    judge_year: Y,
    sell_countries: sell,
    sources_file: opt.sourcesFile || null,
    sources_sha256: opt.sourcesText !== undefined ? sha256Text(opt.sourcesText) : null,
    counts: { sources: sources.length, by_origin: byOrigin },
    problems,
    verdict: { status, status_ko: R.STATUS[status].ko, ok: by.ok, likely: by.likely, check: by.check, blocked: by.no },
    countries,
    sources,
    disclaimer: '일반 기준에 따른 1차 판단이며 법률 자문이 아닙니다.',
  };
}

export function verdictLine(rep) {
  const v = rep.verdict;
  if (!rep.sell_countries.length) return '판매할 나라를 적지 않음';
  const nm = (codes) => codes.map((c) => NAME[c]).join('·');
  const sell = nm(rep.sell_countries);
  if (v.status === 'ok') return `판매국(${sell}) 모두에서 자료 ${rep.counts.sources}개가 가능`;
  const parts = [];
  if (v.blocked.length) parts.push(`불가: ${v.blocked.map((c) => `${NAME[c]}(자료 ${rep.countries[c].blocked_sources.join(', ')})`).join(' / ')}`);
  if (v.check.length) parts.push(`확인 필요: ${v.check.map((c) => `${NAME[c]}(자료 ${rep.countries[c].check_sources.join(', ')})`).join(' / ')}`);
  if (v.likely.length && !parts.length) parts.push(`추정이 섞임: ${nm(v.likely)}`);
  if (rep.problems.length) parts.push(`대장 문제 ${rep.problems.length}건`);
  return `판매국(${sell}) 중 ${parts.join(' · ')}`;
}

const MARK = { ok: '가능', likely: '추정', check: '확인', no: '불가' };

export function toMarkdown(rep) {
  const L = [];
  const cols = rep.sell_countries;
  L.push(`# 나라별 저작권 검증: ${rep.book || '(교재 이름 없음)'}`, '');
  L.push(`- 검증일: ${rep.created}`, `- 기준 연도(출간 예정): ${rep.judge_year}`,
    `- 판매할 나라: ${cols.map((c) => NAME[c]).join('·') || '(적지 않음)'}`,
    `- **종합 판정: ${rep.verdict.status_ko}** (${verdictLine(rep)})`,
    `- 자료 ${rep.counts.sources}개 (${Object.entries(rep.counts.by_origin).map(([k, n]) => `${ORIGINS[k] || k} ${n}`).join(', ') || '없음'})`,
    `- 도구: elt-copyright v${rep.tool.version}, 결과 형식 ${rep.schema}`,
    `- 출처 대장 지문(sha256): ${rep.sources_sha256 || '(없음)'}`, '');
  if (rep.problems.length) { L.push('## 출처 대장 문제', ''); for (const p of rep.problems) L.push(`- ${p}`); L.push(''); }
  L.push('## 자료 × 판매국', '');
  L.push(`| 자료 | 종류 | 출처 | 쓰는 곳 | ${cols.map((c) => NAME[c]).join(' | ') || '(판매국 없음)'} |`);
  L.push(`| --- | --- | --- | --- | ${cols.map(() => '---').join(' | ') || '---'} |`);
  for (const s of rep.sources) {
    const cell = (t) => String(t ?? '').replace(/\|/g, '/');
    L.push(`| ${cell(s.id)}${s.label ? ` ${cell(s.label)}` : ''} | ${KINDS[s.kind] || cell(s.kind)} | ${s.origin_ko} | ${cell(s.where)} | ${cols.map((c) => MARK[s.countries[c].status] + (s.countries[c].free_from ? ` (${s.countries[c].free_from}~)` : '')).join(' | ') || ''} |`);
  }
  const todo = rep.sources.filter((s) => cols.some((c) => ['no', 'check'].includes(s.countries[c].status)));
  if (todo.length) {
    L.push('', '## 고칠 것', '');
    for (const s of todo) {
      for (const c of cols) {
        const j = s.countries[c];
        if (j.status === 'no' || j.status === 'check') L.push(`- **${R.STATUS[j.status].ko}** [${s.id}] ${NAME[c]}: ${j.reason}`);
      }
    }
  }
  const lk = rep.sources.filter((s) => cols.some((c) => s.countries[c].status === 'likely'));
  if (lk.length) { L.push('', '## 한 번 더 볼 것 (추정)', ''); for (const s of lk) for (const c of cols) if (s.countries[c].status === 'likely') L.push(`- [${s.id}] ${NAME[c]}: ${s.countries[c].reason}`); }
  const needs = rep.sources.filter((s) => s.needs.length);
  if (needs.length) { L.push('', '## 대장에 더 적을 것', ''); for (const s of needs) L.push(`- [${s.id}] ${s.needs.join(', ')}`); }
  L.push('', '## 판매국 밖 나라 (참고)', '');
  const rest = CODES.filter((c) => !cols.includes(c));
  L.push(rest.map((c) => `${NAME[c]} ${rep.countries[c].status_ko}`).join(' · ') || '(없음)');
  L.push('', `> ${rep.disclaimer}`);
  return L.join('\n');
}

export const exitCodeOf = (rep) => (rep.verdict.status === 'no' ? 1 : rep.verdict.status === 'check' ? 2 : 0);

// 출처 대장 파일을 읽어 검증하고, outDir 를 주면 결과 두 파일을 쓴다. 다른 도구(elt-book-pipeline)가 불러 쓴다.
export function verifyFile(sourcesFile, { outDir = null, year, sell, catalog } = {}) {
  const text = fs.readFileSync(sourcesFile, 'utf8');
  let manifest;
  try { manifest = JSON.parse(normalizeText(text)); } catch (e) { throw new Error(`출처 대장이 JSON 이 아님: ${sourcesFile} (${e.message})`); }
  const report = verifyManifest(manifest, { year, sell, catalog, sourcesText: text, sourcesFile: path.basename(sourcesFile) });
  const written = [];
  if (outDir) {
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, REPORT_FILE), JSON.stringify(report, null, 2) + '\n');
    fs.writeFileSync(path.join(outDir, REPORT_MD), toMarkdown(report) + '\n');
    written.push(path.join(outDir, REPORT_FILE), path.join(outDir, REPORT_MD));
  }
  return { report, written };
}

export const HELP = `사용법:
  node bin/verify.mjs <출처 대장.json> [옵션]

출처 대장에 적힌 자료마다 나라별 저작권을 분류하고 판매국 종합 판정을 낸다.

옵션:
  --out <폴더>     검증 결과 ${REPORT_FILE} 와 ${REPORT_MD} 를 이 폴더에 저장
  --year 2027      기준 연도 (대장의 judge_year 보다 앞선다)
  --sell KR,CN     판매할 나라 (대장의 sell_countries 보다 앞선다). 코드: ${CODES.join(' ')}
  --json           결과 JSON 만 출력
  --catalog <파일> Gutenberg 도서 목록 파일

종료 코드: 0 모두 가능(추정 포함) / 1 불가 있음 / 2 확인 필요 / 3 사용법 오류·파일 없음
대장 적는 법: docs/08-book-verify.md`;

export function run(argv) {
  const o = { _: [] };
  const takes = new Set(['out', 'year', 'sell', 'catalog']);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const k = a.slice(2);
    if (takes.has(k)) { if (argv[i + 1] === undefined) return { code: 3, out: '', err: `--${k} 뒤에 값이 필요합니다` }; o[k] = argv[++i]; }
    else if (k === 'json' || k === 'help') o[k] = true;
    else return { code: 3, out: '', err: `모르는 옵션: ${a}\n\n${HELP}` };
  }
  if (o.help) return { code: 0, out: HELP, err: '' };
  if (!o._.length) return { code: 3, out: '', err: HELP };
  let res;
  try {
    res = verifyFile(o._[0], { outDir: o.out || null, year: o.year !== undefined ? Number(o.year) : undefined, sell: o.sell, catalog: o.catalog });
  } catch (e) {
    return { code: 3, out: '', err: e.code === 'ENOENT' ? `파일을 읽지 못했습니다: ${e.path}` : e.message };
  }
  const rep = res.report;
  if (o.json) return { code: exitCodeOf(rep), out: JSON.stringify(rep, null, 2), err: '' };
  const L = [];
  L.push(`${rep.book || '(교재 이름 없음)'} · 기준 연도 ${rep.judge_year} · 자료 ${rep.counts.sources}개`, '');
  L.push(`종합 판정: ${rep.verdict.status_ko} - ${verdictLine(rep)}`, '');
  for (const p of rep.problems) L.push(`대장 문제: ${p}`);
  for (const s of rep.sources) {
    L.push(`[${s.id}] ${KINDS[s.kind] || s.kind} · ${s.origin_ko}${s.label ? ` · ${s.label}` : ''}${s.where ? ` · ${s.where}` : ''}`);
    for (const c of rep.sell_countries) L.push(`    ${NAME[c]}\t${R.STATUS[s.countries[c].status].ko}${s.countries[c].free_from ? ` (${s.countries[c].free_from}년부터)` : ''}\t${s.countries[c].reason}`);
    if (s.needs.length) L.push(`    더 적을 것: ${s.needs.join(', ')}`);
  }
  if (res.written.length) L.push('', `저장: ${res.written.join(' , ')}`);
  L.push('', rep.disclaimer);
  return { code: exitCodeOf(rep), out: L.join('\n'), err: '' };
}
