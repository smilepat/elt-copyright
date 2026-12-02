/*
 * elt-copyright / 판단 기록 만들기 (v0.2)
 * 화면(app.js)과 터미널 명령(bin/check.mjs)이 같은 기록을 내도록 한 곳에 둔다.
 *
 * 기록 형식 이름: "elt-copyright.record/1"
 *  - JSON: 기계가 읽는 판단 기록 (elt-book-pipeline 같은 다른 도구가 읽는다)
 *  - Markdown: 사람이 읽는 판단 기록
 *  - 점검표 한 줄: elt-book-pipeline 7단계 GAPS.md 의 "권리 / 지문 저작권" 행 근거 칸에 붙여 넣는 글
 */
(function (global) {
  'use strict';
  const inNode = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const R = inNode ? require('./rules.js') : global.EltRules;
  const G = inNode ? require('./guidance.js') : global.EltGuidance;

  const SCHEMA = 'elt-copyright.record/1';

  function today() { return new Date().toISOString().slice(0, 10); }

  function safeName(title) {
    return String(title || 'book').replace(/[^\w가-힣]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'book';
  }

  /*
   * input = {
   *   book: { id, title, lang, issued },
   *   people: [parsePerson 결과 + use, deathOverride],
   *   year, pubYear, pgCopyright (true/false/null),
   *   sell: ['KR','US'], processes: ['annotated'],
   *   clean: cleanGutenberg 결과 또는 null, catalogBuilt, created
   * }
   */
  function buildRecord(input) {
    const b = input.book;
    // 판매국을 아예 주지 않았을 때만 기본값을 쓴다. 빈 배열(모두 해제)은 그대로 두어 '확인 필요'가 되게 한다.
    const sell = Array.isArray(input.sell) ? input.sell : ['KR'];
    const js = R.judgeBook(input.people, input.year, { pubYear: input.pubYear, pgCopyright: input.pgCopyright });
    const ov = R.overall(js, sell);
    const countries = {};
    for (const j of js) {
      countries[j.code] = {
        name: j.name, sell: sell.includes(j.code), status: j.status, status_ko: R.STATUS[j.status].ko,
        cutoff_death_year: j.cutoff, free_from: j.freeFrom || null, reason: j.reason
      };
    }
    return {
      schema: SCHEMA,
      tool: { name: 'elt-copyright', version: R.VERSION, catalog_built: input.catalogBuilt || null },
      created: input.created || today(),
      judge_year: input.year,
      source: {
        type: 'gutenberg', id: b.id, title: b.title, language: b.lang || null, pg_issued: b.issued || null,
        url: `https://www.gutenberg.org/ebooks/${b.id}`
      },
      first_pub_year: input.pubYear || null,
      us_copyright: input.pgCopyright === true ? 'copyrighted' : input.pgCopyright === false ? 'public_domain' : 'unknown',
      people: input.people.map(p => ({
        name: p.name, role: p.role, role_ko: p.roleKo, group: p.group, use: !!p.use,
        years_raw: p.yearsRaw || null, birth: p.birth, death: p.death,
        death_input: p.deathOverride != null ? Number(p.deathOverride) : null
      })),
      processes: (input.processes || []).slice(),
      sell_countries: ov.sell,
      countries,
      verdict: {
        status: ov.status, status_ko: R.STATUS[ov.status].ko,
        ok: ov.ok, likely: ov.likely, check: ov.check, blocked: ov.no
      },
      cleaning: input.clean ? {
        removed_header: !!input.clean.removedHeader, removed_footer: !!input.clean.removedFooter,
        remaining_mentions: input.clean.remaining
      } : null,
      disclaimer: '일반 기준에 따른 1차 판단이며 법률 자문이 아닙니다.'
    };
  }

  function fileBase(rec) { return `PG${rec.source.id}_${safeName(rec.source.title)}`; }

  function names(rec, codes) { return codes.map(c => rec.countries[c] ? rec.countries[c].name : c).join('·'); }

  function verdictLine(rec) {
    const v = rec.verdict;
    if (!rec.sell_countries.length) return '판매할 나라를 고르지 않음';
    const sell = names(rec, rec.sell_countries);
    if (v.status === 'ok') return `판매국(${sell}) 모두 가능`;
    if (v.status === 'likely') return `판매국(${sell}) 가능. 다만 ${names(rec, v.likely)}은(는) 추정이라 판매 전 한 번 더 확인`;
    const parts = [];
    if (v.blocked.length) parts.push(`불가: ${v.blocked.map(c => rec.countries[c].name + (rec.countries[c].free_from ? `(${rec.countries[c].free_from}년부터)` : '')).join(', ')}`);
    if (v.check.length) parts.push(`확인 필요: ${names(rec, v.check)}`);
    return `판매국(${sell}) 중 ${parts.join(' / ')}`;
  }

  function toMarkdown(rec) {
    const L = [];
    const s = rec.source;
    L.push(`# 저작권 판단 기록: ${s.title} (Gutenberg #${s.id})`, '');
    L.push(`- 작성일: ${rec.created}`, `- 판단 기준 연도(출간 예정): ${rec.judge_year}`, `- 출처: ${s.url}`,
      `- 언어: ${s.language || ''}`, `- PG 공개일: ${s.pg_issued || ''}`, `- 최초 출판 연도(입력): ${rec.first_pub_year || '미입력'}`,
      `- 미국 저작권 상태: ${rec.us_copyright === 'copyrighted' ? 'Copyrighted' : rec.us_copyright === 'public_domain' ? 'Public domain in the USA' : '미확인'}`,
      `- 판매할 나라: ${names(rec, rec.sell_countries) || '(고르지 않음)'}`,
      `- **종합 판정: ${rec.verdict.status_ko}** (${verdictLine(rec)})`,
      `- 도구: elt-copyright v${rec.tool.version} (도서 목록 ${rec.tool.catalog_built || '?'} 기준), 기록 형식 ${rec.schema}`, '');
    L.push('## 관련 인물', '', '| 사용 | 이름 | 역할 | 생몰(목록) | 사망 연도 직접 입력 |', '| --- | --- | --- | --- | --- |');
    for (const p of rec.people) L.push(`| ${p.use ? 'O' : '-'} | ${p.name} | ${p.role_ko} | ${p.years_raw || '없음'} | ${p.death_input != null ? p.death_input : ''} |`);
    L.push('', '## 나라별 판정', '', '| 판매 | 나라 | 판정 | 이유 |', '| --- | --- | --- | --- |');
    const codes = Object.keys(rec.countries).sort((a, b) => (rec.countries[b].sell - rec.countries[a].sell));
    for (const c of codes) {
      const j = rec.countries[c];
      L.push(`| ${j.sell ? 'O' : ''} | ${j.name} | ${j.status_ko}${j.free_from ? ` (${j.free_from}년부터)` : ''} | ${String(j.reason).replace(/\|/g, '/')} |`);
    }
    L.push('', '## 가공 방식', '');
    const procs = G.PROCESS.filter(p => rec.processes.includes(p.id));
    for (const p of procs) L.push(`- ${p.label}`);
    if (!procs.length) L.push('- (고르지 않음)');
    L.push('', '## 출판 전 체크', '');
    for (const p of procs) for (const i of p.items) L.push(`- [ ] ${i}`);
    for (const i of G.COMMON.items) L.push(`- [ ] ${i}`);
    if (rec.cleaning) {
      L.push('', '## PG 표기 정리 결과', '', `- 머리말 제거: ${rec.cleaning.removed_header ? '예' : '아니오'}`,
        `- 꼬리말 제거: ${rec.cleaning.removed_footer ? '예' : '아니오'}`, `- 남은 "Gutenberg" 언급: ${rec.cleaning.remaining_mentions}회`);
    }
    L.push('', `> ${rec.disclaimer}`);
    return L.join('\n');
  }

  // elt-book-pipeline 7단계 GAPS.md "권리 / 지문 저작권" 행의 "내용·근거 파일" 칸에 넣을 글 (표 칸이라 | 를 쓰지 않는다)
  function gapsCell(rec, dir) {
    const used = rec.people.filter(p => p.use).map(p => {
      const d = p.death_input != null ? p.death_input : p.death;
      return `${p.name}(${p.role_ko}${d != null ? ` ${d}년 사망` : ' 사망 연도 미상'})`;
    }).join(', ');
    const base = `${dir ? dir.replace(/\/+$/, '') + '/' : ''}${fileBase(rec)}`;
    return `원문: Project Gutenberg #${rec.source.id} "${rec.source.title}". 사용: ${used || '없음'}. ${rec.judge_year}년 기준 ${verdictLine(rec)}. 판단 기록: ${base}.md, ${base}.json (elt-copyright v${rec.tool.version})`.replace(/\|/g, '/');
  }

  // 점검표 상태 칸에 무엇을 적을지: 가능이면 정함, 아니면 정하지 말 것
  function gapsAdvice(rec) {
    const v = rec.verdict.status;
    if (!rec.sell_countries.length) return { state: '(아직 정하지 않음)', note: '판매할 나라를 먼저 고르세요. 나라를 고르지 않으면 판정할 수 없습니다.' };
    if (v === 'ok') return { state: '정함', note: '판매국 모두 가능. 상태 칸에 "정함"을 적고 아래 글을 근거 칸에 붙여 넣으세요.' };
    if (v === 'likely') return { state: '정함', note: '추정이 섞여 있습니다. 추정인 나라를 한 번 더 확인한 뒤 "정함"으로 적으세요.' };
    if (v === 'check') return { state: '(아직 정하지 않음)', note: '확인이 필요한 나라가 있습니다. 사망 연도 등을 보충해 다시 판정한 뒤 적으세요. ★ 항목이라 미룰 수 없습니다.' };
    return { state: '(정함으로 적지 말 것)', note: '판매할 수 없는 나라가 있습니다. 그 나라를 판매국에서 빼거나, 원문을 바꾸거나, 권리자 허락을 받아야 합니다.' };
  }

  const api = { SCHEMA, buildRecord, toMarkdown, gapsCell, gapsAdvice, verdictLine, fileBase, safeName };
  if (inNode) module.exports = api;
  global.EltReport = api;
})(typeof window !== 'undefined' ? window : globalThis);
