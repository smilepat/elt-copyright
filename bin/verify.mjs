#!/usr/bin/env node
/*
 * 책 전체 검증 분류기. 출처 대장에 적힌 자료(지문·그림·음원)마다 나라별 저작권을 분류한다.
 *
 *   node bin/verify.mjs examples/sources.example.json
 *   node bin/verify.mjs <교재>/09-start/rights_sources.json --out <교재>/09-start
 *   node bin/verify.mjs --help
 *
 * 종료 코드: 0 = 판매국 모두 가능(추정 포함) / 1 = 불가 있음 / 2 = 확인 필요 / 3 = 사용법 오류·파일 없음
 */
import { run } from '../lib/verify.mjs';

const r = run(process.argv.slice(2));
if (r.out) console.log(r.out);
if (r.err) console.error(r.err);
process.exitCode = r.code;
