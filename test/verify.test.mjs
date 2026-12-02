// 책 전체 검증 분류기(lib/verify.mjs) 테스트. 실행: node --test  (또는 node test/verify.test.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  verifyManifest, verifyFile, classifySource, usByPubYear, toMarkdown, run, exitCodeOf, sha256Text,
  SOURCES_SCHEMA, REPORT_SCHEMA, REPORT_FILE, REPORT_MD,
} from '../lib/verify.mjs';

const EXAMPLE = fileURLToPath(new URL('../examples/sources.example.json', import.meta.url));
const mk = (sources, extra = {}) => ({ schema: SOURCES_SCHEMA, book: 'demo', judge_year: 2026, sell_countries: ['KR', 'CN'], sources, ...extra });
const st = (src, code = 'KR', Y = 2026) => classifySource(src, Y).countries[code].status;

test('직접 만든 것: 만든 사람을 적으면 가능, 안 적으면 확인 필요', () => {
  assert.equal(st({ origin: 'own', creator: '커넥트에듀', where: 'U1' }), 'ok');
  assert.equal(st({ origin: 'own', where: 'U1' }), 'check');
});

test('Gutenberg 원문: 나라마다 다르게 분류한다', () => {
  const hem = { origin: 'gutenberg', pg_id: 61085, where: 'U1' };   // 헤밍웨이 1961년 사망
  assert.equal(st(hem, 'KR'), 'ok');
  assert.equal(st(hem, 'CN'), 'ok');
  assert.equal(st(hem, 'UK'), 'no');
  assert.equal(classifySource(hem, 2026).countries.UK.free_from, 2032);
  assert.equal(st({ origin: 'gutenberg', pg_id: 863 }, 'KR'), 'no');   // 크리스티 1976년 사망
  assert.equal(st({ origin: 'gutenberg', pg_id: 863 }, 'CN', 2027), 'ok');
  assert.equal(st({ origin: 'gutenberg' }), 'check');
  assert.equal(st({ origin: 'gutenberg', pg_id: 999999999 }), 'check');
  assert.equal(st({ origin: 'gutenberg', pg_id: 1342, us_copyright: 'pd' }, 'US'), 'ok');
  assert.equal(st({ origin: 'gutenberg', pg_id: 1342 }, 'US'), 'likely');
});

test('Gutenberg 원문: 편집자 글까지 쓰면 그 사람 권리도 본다', () => {
  assert.equal(st({ origin: 'gutenberg', pg_id: 61085, use: ['editorial'] }, 'KR'), 'no');   // 에즈라 파운드 1972
});

test('저작권이 끝난 저작물: 사망 연도와 증빙으로 판단', () => {
  const art = { origin: 'public_domain', creators: [{ name: 'Hokusai', death: 1849 }], first_pub_year: 1831, evidence: 'https://example.org' };
  assert.equal(st(art, 'KR'), 'ok');
  assert.equal(st(art, 'US'), 'ok');
  assert.equal(st({ ...art, evidence: undefined }, 'KR'), 'check');   // 증빙이 없으면 가능으로 올리지 않는다
  assert.equal(st({ origin: 'public_domain', evidence: 'x' }, 'KR'), 'check');   // 창작자 없음
  const recent = { origin: 'public_domain', creators: [{ name: 'X', death: 1970 }], first_pub_year: 1950, evidence: 'x' };
  assert.equal(st(recent, 'KR'), 'no');
  assert.equal(st(recent, 'CN'), 'ok');
  assert.equal(st(recent, 'US'), 'check');   // 1931~1963년 출판: 갱신 여부 확인
  const anon = { origin: 'public_domain', anonymous: true, first_pub_year: 1900, evidence: 'x' };
  assert.equal(st(anon, 'KR'), 'ok');
  assert.equal(st({ ...anon, first_pub_year: undefined }, 'KR'), 'check');
});

test('미국은 출판 연도로 센다', () => {
  assert.equal(usByPubYear(1930, [], 2026).status, 'ok');
  assert.equal(usByPubYear(1931, [], 2026).status, 'check');
  assert.equal(usByPubYear(1931, [], 2027).status, 'ok');
  assert.equal(usByPubYear(1970, [], 2026).status, 'no');
  assert.equal(usByPubYear(1970, [], 2026).free_from, 2066);
  assert.equal(usByPubYear(1980, [{ death: 1950 }], 2026).status, 'ok');
  assert.equal(usByPubYear(1980, [{ death: 1990 }], 2026).status, 'no');
  assert.equal(usByPubYear(1980, [{}], 2026).status, 'check');
  assert.equal(usByPubYear(null, [], 2026).status, 'check');
  // 숫자가 아닌 값은 가능으로 흘러가지 않는다
  assert.equal(usByPubYear('unknown', [{ death: 1900 }], 2026).status, 'check');
  assert.doesNotMatch(usByPubYear('unknown', [{ death: 1900 }], 2026).reason, /NaN/);
  assert.equal(usByPubYear(1980, [{ death: 'unknown' }], 2026).status, 'check');
  assert.equal(usByPubYear(1899.5, [], 2026).status, 'check');
  const odd = { origin: 'public_domain', creators: [{ name: 'X', death: 1900 }], first_pub_year: 'unknown', evidence: 'x' };
  assert.equal(st(odd, 'US'), 'check');
  assert.equal(st(odd, 'KR'), 'ok');   // 한국은 사망 연도로 판단
});

test('허락·구매한 것: 지역, 상업 이용, 기한, 증빙', () => {
  const ok = { origin: 'licensed', licensor: 'Adobe Stock', license: 'Standard', commercial: true, territories: 'worldwide', evidence: 'x' };
  assert.equal(st(ok), 'ok');
  assert.equal(st({ ...ok, commercial: false }), 'no');
  assert.equal(st({ ...ok, commercial: undefined }), 'check');
  assert.equal(st({ ...ok, territories: ['KR'] }, 'KR'), 'ok');
  assert.equal(st({ ...ok, territories: ['KR'] }, 'CN'), 'no');
  assert.equal(st({ ...ok, expires: '2025-12-31' }), 'no');
  assert.equal(st({ ...ok, expires: '2030-12-31' }), 'ok');
  assert.equal(st({ ...ok, expires: 'soon' }), 'check');
  assert.equal(st({ ...ok, evidence: '' }), 'check');
});

test('크리에이티브 커먼즈: 비영리·변경 금지·출처 표시', () => {
  const base = { origin: 'cc', evidence: 'https://example.org' };
  assert.equal(st({ ...base, license: 'CC0' }), 'ok');
  assert.equal(st({ ...base, license: 'CC BY 4.0', attribution: 'by A' }), 'ok');
  assert.equal(st({ ...base, license: 'CC BY 4.0' }), 'check');
  assert.equal(st({ ...base, license: 'CC BY-NC 4.0', attribution: 'by A' }), 'no');
  assert.equal(st({ ...base, license: 'CC BY-ND 4.0', attribution: 'by A', modified: true }), 'no');
  assert.equal(st({ ...base, license: 'CC BY-ND 4.0', attribution: 'by A' }), 'check');
  assert.equal(st({ ...base, license: 'CC BY-ND 4.0', attribution: 'by A', modified: false }), 'ok');
  assert.equal(st({ ...base, license: 'CC BY-SA 4.0', attribution: 'by A' }), 'likely');
  assert.equal(st({ ...base, license: 'some license' }), 'check');
  // "CC" 만 적거나 모르는 낱말이 섞이면 출처 표시가 있어도 가능으로 올리지 않는다
  assert.equal(st({ ...base, license: 'CC', attribution: 'by A' }), 'check');
  assert.equal(st({ ...base, license: 'CC BY-XX 4.0', attribution: 'by A' }), 'check');
  assert.equal(st({ ...base, license: 'Standard license by vendor', attribution: 'by A' }), 'check');
  assert.equal(st({ ...base, license: 'CC BY', attribution: 'by A' }), 'ok');
  assert.equal(st({ ...base, license: 'cc by-sa 3.0 unported', attribution: 'by A' }), 'likely');
  assert.equal(st({ ...base, license: 'CC BY 4.0 International', attribution: 'by A' }), 'ok');
  assert.equal(st({ ...base, license: 'CC0 1.0' }), 'ok');
  assert.equal(st({ ...base, license: 'Public Domain Mark 1.0' }), 'ok');
  assert.equal(st({ ...base, license: 'CC BY-NC-SA 4.0', attribution: 'by A' }), 'no');
  assert.equal(st({ ...base }), 'check');
});

test('AI 로 만든 것, 인용, 알 수 없는 출처', () => {
  assert.equal(st({ origin: 'ai', tool: 'T', commercial_use: true, evidence: 'log' }), 'ok');
  assert.equal(st({ origin: 'ai', tool: 'T', commercial_use: true }), 'check');
  assert.equal(st({ origin: 'ai', tool: 'T' }), 'check');
  assert.equal(st({ origin: 'ai', tool: 'T', commercial_use: false }), 'no');
  assert.equal(st({ origin: 'quote', from: '어떤 책 12쪽', reviewed: true }), 'likely');
  assert.equal(st({ origin: 'quote', from: '어떤 책 12쪽' }), 'check');
  assert.equal(st({ origin: 'quote' }), 'check');
  assert.equal(st({ origin: 'borrowed' }), 'check');
  assert.equal(st({}), 'check');
});

test('종합 판정: 판매국 가운데 가장 나쁜 것을 따른다', () => {
  const own = { id: 'T1', kind: 'text', origin: 'own', creator: 'us', where: 'U1' };
  const hem = { id: 'T2', kind: 'text', origin: 'gutenberg', pg_id: 61085, us_copyright: 'pd', where: 'U2' };
  const r1 = verifyManifest(mk([own, hem]));
  assert.equal(r1.schema, REPORT_SCHEMA);
  assert.equal(r1.verdict.status, 'ok');
  assert.deepEqual(r1.sell_countries, ['KR', 'CN']);
  const r2 = verifyManifest(mk([own, hem], { sell_countries: ['KR', 'UK'] }));
  assert.equal(r2.verdict.status, 'no');
  assert.deepEqual(r2.verdict.blocked, ['UK']);
  assert.deepEqual(r2.countries.UK.blocked_sources, ['T2']);
  assert.equal(r2.sources.find((s) => s.id === 'T2').status, 'no');
  assert.equal(r2.sources.find((s) => s.id === 'T1').status, 'ok');
  assert.equal(exitCodeOf(r2), 1);
  const r3 = verifyManifest(mk([own, { id: 'P1', kind: 'image', origin: 'ai', tool: 'T' }]));
  assert.equal(r3.verdict.status, 'check');
  assert.equal(exitCodeOf(r3), 2);
  // 옵션이 대장보다 앞선다
  assert.deepEqual(verifyManifest(mk([own]), { sell: 'JP', year: 2030 }).sell_countries, ['JP']);
  assert.equal(verifyManifest(mk([own]), { year: 2030 }).judge_year, 2030);
});

test('대장 자체의 문제는 확인 필요로 막는다', () => {
  const own = { id: 'T1', origin: 'own', creator: 'us', where: 'U1' };
  assert.equal(verifyManifest(mk([])).verdict.status, 'check');
  assert.equal(verifyManifest(mk([own], { sell_countries: [] })).verdict.status, 'check');
  assert.equal(verifyManifest(mk([own], { sell_countries: ['KR', 'XX'] })).verdict.status, 'check');
  assert.equal(verifyManifest(mk([own, own])).verdict.status, 'check');   // id 겹침
  assert.equal(verifyManifest(mk([{ origin: 'own', creator: 'us' }])).verdict.status, 'check');   // id 없음
  assert.equal(verifyManifest({ sources: [own], sell_countries: ['KR'] }).verdict.status, 'check');   // schema 없음
  assert.equal(verifyManifest(null).verdict.status, 'check');
});

test('예시 대장: 2027년 한국·중국에서 모두 가능', () => {
  const { report } = verifyFile(EXAMPLE);
  assert.equal(report.counts.sources, 7);
  assert.equal(report.verdict.status, 'ok', JSON.stringify(report.sources.filter((s) => s.status !== 'ok').map((s) => [s.id, s.countries.KR, s.countries.CN])));
  assert.equal(report.sources_sha256, sha256Text(fs.readFileSync(EXAMPLE, 'utf8')));
  assert.match(report.sources.find((s) => s.id === 'T01').label, /Pride and Prejudice/);
});

test('지문은 줄바꿈 방식이 달라도 같다', () => {
  assert.equal(sha256Text('a\r\nb\r\n'), sha256Text('a\nb\n'));
  assert.equal(sha256Text('\uFEFFa\n'), sha256Text('a\n'));
  assert.notEqual(sha256Text('a\n'), sha256Text('b\n'));
});

test('파일로 저장하고 사람이 읽는 보고서도 낸다', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'elt-verify-'));
  try {
    const src = path.join(dir, 'rights_sources.json');
    fs.writeFileSync(src, JSON.stringify(mk([
      { id: 'T1', kind: 'text', origin: 'own', creator: 'us', where: 'U1' },
      { id: 'T2', kind: 'text', origin: 'gutenberg', pg_id: 863, where: 'U2' },
    ])));
    const r = run([src, '--out', dir]);
    assert.equal(r.code, 1, r.err);
    assert.match(r.out, /종합 판정: 불가/);
    assert.match(r.out, /한국\t불가 \(2047년부터\)/);
    assert.doesNotMatch(r.out, /undefined/);
    assert.deepEqual(fs.readdirSync(dir).sort(), [REPORT_MD, REPORT_FILE, 'rights_sources.json'].sort());
    const rep = JSON.parse(fs.readFileSync(path.join(dir, REPORT_FILE), 'utf8'));
    assert.equal(rep.sources_sha256, sha256Text(fs.readFileSync(src, 'utf8')));
    const md = fs.readFileSync(path.join(dir, REPORT_MD), 'utf8');
    assert.match(md, /종합 판정: 불가/);
    assert.match(md, /\*\*불가\*\* \[T2\] 한국/);
    assert.match(toMarkdown(rep), /자료 × 판매국/);
    // 판매국을 중국으로만 바꾸고 2027년 기준이면 통과
    assert.equal(run([src, '--sell', 'CN', '--year', '2027']).code, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('명령: 잘못된 입력은 종료 코드 3', () => {
  assert.equal(run([]).code, 3);
  assert.equal(run(['no-such-file.json']).code, 3);
  assert.equal(run([EXAMPLE, '--nope']).code, 3);
  assert.equal(run(['--help']).code, 0);
  const j = run([EXAMPLE, '--json']);
  assert.equal(j.code, 0);
  assert.equal(JSON.parse(j.out).schema, REPORT_SCHEMA);
});
