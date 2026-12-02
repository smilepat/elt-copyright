// 터미널 명령 본체(lib/cli.mjs)와 기록 모듈 테스트. 실행: node --test  (또는 node test/check.test.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import R from '../app/rules.js';
import Rep from '../app/report.js';
import { run, makeRecord, exitCodeOf } from '../lib/cli.mjs';

test('규칙: 사후 50년·60년 나라의 기준 연도', () => {
  assert.equal(R.cutoffYear('CN', 2026), 1975);
  assert.equal(R.cutoffYear('IN', 2026), 1965);
  assert.equal(R.cutoffYear('KR', 2026), 1962);
});

test('명령: 오스틴은 한국·미국 가능 (종료 코드 0)', () => {
  const r = run(['1342', '--sell', 'KR,US', '--us', 'pd', '--year', '2026']);
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /종합 판정: 가능 /);
});

test('명령: 미국 상태를 모르면 추정으로 남는다 (종료 코드 0)', () => {
  const r = run(['1342', '--sell', 'KR,US', '--year', '2026']);
  assert.equal(r.code, 0);
  assert.match(r.out, /종합 판정: 가능\(추정\)/);
});

test('명령: 크리스티는 한국 불가 (종료 코드 1)', () => {
  const r = run(['863', '--sell', 'KR', '--year', '2026']);
  assert.equal(r.code, 1, r.err);
  assert.match(r.out, /2047년부터/);
});

test('명령: 헤밍웨이는 중국 가능, 영국 불가', () => {
  assert.equal(run(['61085', '--sell', 'KR,JP,CN', '--us', 'pd', '--year', '2026']).code, 0);
  assert.equal(run(['61085', '--sell', 'KR,UK', '--us', 'pd', '--year', '2026']).code, 1);
});

test('명령: 편집자 서문까지 쓰면 한국도 불가', () => {
  const r = run(['61085', '--sell', 'KR', '--use', 'editorial', '--year', '2026']);
  assert.equal(r.code, 1);
  assert.match(r.out, /Pound, Ezra/);
});

test('명령: 사망 연도 직접 입력', () => {
  const r = run(['61085', '--sell', 'UK', '--death', 'Hemingway=1950', '--year', '2026', '--json']);
  assert.equal(r.code, 0, r.err);
  const rec = JSON.parse(r.out);
  assert.equal(rec.people[0].death_input, 1950);
  assert.equal(rec.countries.UK.status, 'ok');
});

test('명령: --json 은 기록 형식을 지킨다', () => {
  const rec = JSON.parse(run(['61085', '--sell', 'KR,UK', '--year', '2026', '--json']).out);
  assert.equal(rec.schema, 'elt-copyright.record/1');
  assert.equal(rec.source.id, 61085);
  assert.deepEqual(rec.sell_countries, ['KR', 'UK']);
  assert.deepEqual(rec.verdict.blocked, ['UK']);
  assert.equal(rec.countries.UK.free_from, 2032);
  assert.equal(rec.tool.version, R.VERSION);
});

test('명령: --out 은 .md 와 .json 을 저장한다', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'elt-copyright-'));
  try {
    const r = run(['1342', '--sell', 'KR', '--us', 'pd', '--out', dir]);
    assert.equal(r.code, 0, r.err);
    const files = fs.readdirSync(dir).sort();
    assert.deepEqual(files, ['PG1342_Pride_and_Prejudice.json', 'PG1342_Pride_and_Prejudice.md']);
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, files[0]), 'utf8')).verdict.status, 'ok');
    assert.match(fs.readFileSync(path.join(dir, files[1]), 'utf8'), /종합 판정: 가능/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('명령: 잘못된 입력은 종료 코드 3', () => {
  assert.equal(run(['999999999']).code, 3);
  assert.equal(run(['1342', '--sell', 'XX']).code, 3);
  assert.equal(run(['1342', '--nope']).code, 3);
  assert.equal(run(['1342', '--death', 'Nobody=1900']).code, 3);
  assert.equal(run([]).code, 3);
  assert.equal(run(['--help']).code, 0);
});

test('명령: 검색', () => {
  const r = run(['--search', 'christie styles']);
  assert.equal(r.code, 0);
  assert.match(r.out, /#863/);
});

test('불러 쓰기: makeRecord 와 exitCodeOf', () => {
  const rec = makeRecord(863, { sell: 'CN', year: 2027 });
  assert.equal(rec.countries.CN.status, 'ok'); // 1976년 사망 + 50년 = 2026년 말까지
  assert.equal(exitCodeOf(rec), 0);
  assert.equal(exitCodeOf(makeRecord(863, { sell: 'CN', year: 2026 })), 1);
});

test('기록: 점검표 한 줄에는 세로선이 없다', () => {
  const people = R.parseAuthors('Hemingway, Ernest, 1899-1961').map(p => ({ ...p, use: true, deathOverride: null }));
  const rec = Rep.buildRecord({ book: { id: 1, title: 'A | B', lang: 'en', issued: '' }, people, year: 2026, pgCopyright: false, sell: ['KR'], processes: [], clean: null });
  assert.equal(Rep.gapsCell(rec, 'rights').includes('|'), false);
  assert.equal(Rep.gapsAdvice(rec).state, '정함');
});
