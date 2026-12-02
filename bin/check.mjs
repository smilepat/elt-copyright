#!/usr/bin/env node
/*
 * Project Gutenberg 책의 나라별 저작권 판정과 판단 기록 만들기.
 *
 *   node bin/check.mjs 61085 --sell KR,JP --year 2027 --out rights
 *   node bin/check.mjs --search "austen pride"
 *   node bin/check.mjs --help
 *
 * 종료 코드: 0 = 판매국 모두 가능(추정 포함) / 1 = 판매 불가 나라 있음 / 2 = 확인 필요 / 3 = 사용법 오류·책 없음
 */
import { run } from '../lib/cli.mjs';

const r = run(process.argv.slice(2));
if (r.out) console.log(r.out);
if (r.err) console.error(r.err);
process.exitCode = r.code;
