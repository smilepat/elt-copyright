/*
 * elt-copyright / Gutenberg 저작권 판단 규칙 (v0.2)
 * 순수 함수만 둔다. 화면(app.js), 테스트(tests.html), 터미널 명령(bin/check.mjs)이 함께 쓴다.
 * 법률 자문이 아니라 일반 기준에 따른 1차 판단이다.
 */
(function (global) {
  'use strict';

  // 나라별 기준. base = 보호기간 연장 때 이미 만료돼 다시 살아나지 않는 마지막 사망 연도.
  // 일반 규칙은 사후 N년 (사망 다음 해 1월 1일부터 계산) => 기준 연도 Y에 사망 연도 <= Y-(N+1) 이면 만료.
  // term = N (없으면 70). region = 화면에서 묶어 보여 주는 갈래.
  const COUNTRIES = [
    { code: 'KR', name: '한국', base: 1962,
      rule: '사후 70년. 2013-07-01 연장 전에 끝난 권리는 되살아나지 않아 1962년까지 사망한 저자는 만료.' },
    { code: 'US', name: '미국', special: 'US',
      rule: '출판 연도 기준(1978년 이전 출판물은 95년). Project Gutenberg는 미국에서 저작권 제한이 없는 책만 공개(허락받은 일부 저작권 책 제외).' },
    { code: 'UK', name: '영국', base: null, rule: '사후 70년.' },
    { code: 'EU', name: 'EU', base: null,
      rule: '대부분 사후 70년. 프랑스 전시 연장 등 나라별 예외가 있어 판매국별 재확인 권장.' },
    { code: 'JP', name: '일본', base: 1967,
      rule: '사후 70년(2018-12-30 연장). 1967년까지 사망한 저자는 만료.' },
    { code: 'CA', name: '캐나다', base: 1971,
      rule: '사후 70년(2022-12-30 연장). 연장 전에 끝난 권리는 되살아나지 않음.' },
    { code: 'AU', name: '호주', base: 1954,
      rule: '사후 70년(2005 연장). 1955년 1월 1일 이전 사망 저자는 만료.' },
    { code: 'CN', name: '중국', term: 50, region: 'asia',
      rule: '사후 50년 (저작권법 제23조, 사망 후 50년째 해 12월 31일까지).' },
    { code: 'TW', name: '대만', term: 50, region: 'asia',
      rule: '사후 50년 (저작권법 제30조). 사후 40~50년 사이 처음 공표된 작품은 공표 후 10년.' },
    { code: 'HK', name: '홍콩', term: 50, region: 'asia',
      rule: '사후 50년 (Copyright Ordinance 제17조).' },
    { code: 'VN', name: '베트남', term: 50, anonTerm: 75, region: 'asia',
      rule: '사후 50년. 무명 저작물은 공표 후 75년.' },
    { code: 'SG', name: '싱가포르', term: 70, region: 'asia',
      rule: '사후 70년. 사후에 처음 출판된 작품은 출판 후 70년.' },
    { code: 'IN', name: '인도', term: 60, region: 'asia',
      rule: '사후 60년 (Copyright Act 제22조, 사망 다음 해부터 계산).' },
    { code: 'TH', name: '태국', term: 50, region: 'asia',
      rule: '사후 50년 (Copyright Act 제19조). 저자 사망 뒤 처음 출판된 작품은 출판 후 50년.' },
    { code: 'PH', name: '필리핀', term: 50, region: 'asia',
      rule: '사후 50년 (IP Code 제213조).' }
  ];

  function termOf(code) {
    const c = COUNTRIES.find(x => x.code === code);
    return c && c.term ? c.term : 70;
  }

  const ROLE_GROUP = {
    '(author)': 'core', 'Dubious author': 'core', 'Translator': 'core', 'Adapter': 'core',
    'pseud.': 'core', 'pseudonym': 'core', 'Librettist': 'core', 'Collaborator': 'core',
    'Editor': 'editorial', 'Contributor': 'editorial', 'Author of introduction, etc.': 'editorial',
    'Compiler': 'editorial', 'Commentator': 'editorial', 'Annotator': 'editorial',
    'Author of afterword, colophon, etc.': 'editorial', 'Other': 'editorial', 'Unknown role': 'editorial',
    'Transcriber': 'editorial', 'Researcher': 'editorial',
    'Illustrator': 'art', 'Engraver': 'art', 'Photographer': 'art', 'Artist': 'art',
    'Composer': 'art', 'Arranger': 'art', 'Conductor': 'art',
    'Publisher': 'ignore', 'Printer': 'ignore', 'Forger': 'core'
  };

  const ROLE_KO = {
    '(author)': '저자', 'Dubious author': '저자(불확실)', 'Translator': '번역자', 'Adapter': '개작자',
    'Editor': '편집자', 'Contributor': '기여자', 'Author of introduction, etc.': '서문 저자',
    'Compiler': '편찬자', 'Commentator': '해설자', 'Annotator': '주석자', 'Illustrator': '삽화가',
    'Engraver': '판화가', 'Photographer': '사진가', 'Artist': '화가', 'Composer': '작곡가',
    'Arranger': '편곡자', 'Librettist': '대본 작가', 'Publisher': '출판사', 'Printer': '인쇄소',
    'Other': '기타', 'Unknown role': '역할 불명', 'Transcriber': '전사자', 'Collaborator': '공동 작업자',
    'Author of afterword, colophon, etc.': '후기 저자', 'Researcher': '연구자', 'Conductor': '지휘자',
    'pseud.': '필명', 'pseudonym': '필명', 'Forger': '위작자'
  };

  const GROUP_KO = { core: '본문(저자·번역자)', editorial: '서문·주석·편집', art: '삽화·사진·악보', ignore: '해당 없음' };

  const STATUS = {
    ok: { rank: 0, ko: '가능', cls: 'ok' },
    likely: { rank: 1, ko: '가능(추정)', cls: 'likely' },
    check: { rank: 2, ko: '확인 필요', cls: 'check' },
    no: { rank: 3, ko: '불가', cls: 'no' }
  };

  const ANON = /^(anonymous|unknown|various|anon\.?)$/i;

  function parseYearToken(tok) {
    if (!tok) return null;
    let t = tok.trim();
    if (!t) return null;
    const approx = /\?|approximately|ca\.|circa/i.test(t);
    const bce = /\b(BCE|B\.C\.)/i.test(t);
    const m = t.match(/(\d{1,4})/);
    if (!m) return null;
    let y = parseInt(m[1], 10);
    if (/century/i.test(t)) y = y * 100; // 세기의 끝 연도로 근사
    if (bce) y = -y;
    return { year: y, approx: approx || /century/i.test(t) };
  }

  function parsePerson(raw) {
    const s = (raw || '').trim();
    let role = '(author)';
    let rest = s;
    const rm = s.match(/\s*\[([^\]]+)\]\s*$/);
    if (rm) { role = rm[1].trim(); rest = s.slice(0, rm.index).trim(); }
    let name = rest, birth = null, death = null, active = null, yearsRaw = '';
    const ym = rest.match(/,\s*((?:active\s+)?[^,]*\d[^,]*)$/i);
    if (ym) {
      yearsRaw = ym[1].trim();
      name = rest.slice(0, ym.index).trim();
      if (/^active/i.test(yearsRaw)) {
        const body = yearsRaw.replace(/^active\s+/i, '');
        const parts = body.split('-');
        active = parseYearToken(parts[parts.length - 1]);
      } else {
        const dash = yearsRaw.match(/^(.*?)-(.*)$/);
        if (dash) {
          birth = parseYearToken(dash[1]);
          death = parseYearToken(dash[2]);
          // "751? BCE-651? BCE" 처럼 앞쪽만 BCE 표기가 빠진 경우는 없다고 보고, 뒤쪽 BCE가 있으면 앞쪽도 BCE
          if (birth && death && death.year < 0 && birth.year > 0 && !/BCE|B\.C\./i.test(dash[1])) birth.year = -birth.year;
        } else {
          birth = parseYearToken(yearsRaw);
        }
      }
    }
    const group = ROLE_GROUP[role] || 'editorial';
    return {
      raw: s, name, role, roleKo: ROLE_KO[role] || role, group,
      birth: birth ? birth.year : null, death: death ? death.year : null,
      deathApprox: !!(death && death.approx), active: active ? active.year : null,
      yearsRaw, anonymous: ANON.test(name)
    };
  }

  function parseAuthors(field) {
    if (!field) return [];
    return field.split(/;\s+/).map(parsePerson).filter(p => p.name || p.raw);
  }

  function cutoffYear(code, Y) {
    const c = COUNTRIES.find(x => x.code === code);
    if (!c || c.special) return null;
    const lifeN = Y - (termOf(code) + 1);
    return c.base != null ? Math.max(c.base, lifeN) : lifeN;
  }

  // 한 사람에 대한 한 나라 판정
  function personStatus(p, code, Y, opts) {
    opts = opts || {};
    if (code === 'US') return usStatus(opts.pgCopyright);
    const cut = cutoffYear(code, Y);
    const term = termOf(code);
    const death = (p.deathOverride != null && p.deathOverride !== '') ? Number(p.deathOverride) : p.death;
    if (death != null && !Number.isNaN(death)) {
      if (p.deathApprox && p.deathOverride == null && Math.abs(death - cut) <= 2) {
        return { status: 'check', reason: `사망 연도가 추정(${death}?)이고 기준(${cut})과 가까움` };
      }
      if (death <= cut) return { status: 'ok', reason: `${death}년 사망, 기준 ${cut}년 이전` };
      return { status: 'no', reason: `${death}년 사망, ${death + term}년 말까지 보호 (${death + term + 1}년부터 가능)`, freeFrom: death + term + 1 };
    }
    if (p.anonymous) {
      const pub = opts.pubYear ? Number(opts.pubYear) : null;
      if (pub) {
        // 무명 저작물은 공표 연도로 센다. 나라에 따라 연수가 다르다(anonTerm). 연장 전 고정 연도(base)도 같이 본다.
        const c = COUNTRIES.find(x => x.code === code);
        const aTerm = c.anonTerm || term;
        const lifeN = Y - (aTerm + 1);
        const aCut = c.base != null ? Math.max(c.base, lifeN) : lifeN;
        if (pub <= aCut) return { status: 'ok', reason: `무명 저작물, ${pub}년 공표, 기준 ${aCut}년 이전` };
        return { status: 'no', reason: `무명 저작물, ${pub}년 공표, ${pub + aTerm + 1}년부터 가능`, freeFrom: pub + aTerm + 1 };
      }
      return { status: 'check', reason: '무명·미상 저작물: 최초 출판 연도를 입력하세요' };
    }
    if (p.active != null) {
      if (p.active <= cut - 60) return { status: 'likely', reason: `사망 연도 없음, 활동 연도 ${p.active}년으로 보아 만료로 추정` };
      return { status: 'check', reason: `사망 연도 없음(활동 ${p.active}년). 사망 연도를 확인하세요` };
    }
    if (p.birth != null) {
      if (p.birth + 110 <= cut) return { status: 'likely', reason: `사망 연도 없음, ${p.birth}년 출생으로 보아 만료로 추정` };
      return { status: 'check', reason: `사망 연도 없음(${p.birth}년 출생). 생존 또는 미상일 수 있음` };
    }
    return { status: 'check', reason: '생몰 연도 정보 없음. 직접 확인하세요' };
  }

  function usStatus(pgCopyright) {
    if (pgCopyright === true) return { status: 'no', reason: 'PG가 저작권자 허락을 받아 배포하는 저작권 책(상업 이용·2차 저작 제한)' };
    if (pgCopyright === false) return { status: 'ok', reason: 'PG 기준 미국 저작권 제한 없음' };
    return { status: 'likely', reason: 'PG 책은 대부분 미국 저작권 제한 없음. 책 페이지의 Copyright Status 확인 필요' };
  }

  function worst(list) {
    return list.reduce((a, b) => (STATUS[b.status].rank > STATUS[a.status].rank ? b : a), { status: 'ok', reason: '' });
  }

  // people: parsePerson 결과 배열(+ use, deathOverride), groups: { core:true, editorial:false, art:false }
  function judgeBook(people, Y, opts) {
    opts = opts || {};
    const groups = opts.groups || { core: true, editorial: false, art: false };
    const used = people.filter(p => p.group !== 'ignore' && (p.use != null ? p.use : groups[p.group]));
    return COUNTRIES.map(c => {
      if (c.code === 'US') {
        const r = usStatus(opts.pgCopyright);
        return { code: c.code, name: c.name, cutoff: null, ...r, details: [] };
      }
      if (!used.length) {
        return { code: c.code, name: c.name, cutoff: cutoffYear(c.code, Y), status: 'check', reason: '판단할 저자 정보가 없음', details: [] };
      }
      const details = used.map(p => ({ person: p, ...personStatus(p, c.code, Y, opts) }));
      const w = worst(details);
      // 불가·확인 필요는 모두 이유에 남긴다 (불가가 있어도 확인 필요한 사람을 숨기지 않음)
      const blockers = details.filter(d => d.status === 'no' || d.status === 'check')
        .sort((a, b) => STATUS[b.status].rank - STATUS[a.status].rank);
      let reason;
      if (w.status === 'ok') reason = `사용하는 모든 사람의 권리 만료 (기준: ${cutoffYear(c.code, Y)}년까지 사망)`;
      else if (!blockers.length) reason = details.filter(d => d.status === 'likely').map(d => `${d.person.name}(${d.person.roleKo}): ${d.reason}`).join(' / ');
      else reason = blockers.map(d => `${d.person.name}(${d.person.roleKo}): ${d.reason}`).join(' / ');
      // 확인이 필요한 사람이 있으면 '몇 년부터 가능'을 단정하지 않는다
      const hasUnknown = details.some(d => d.status === 'check');
      const freeFrom = hasUnknown ? null : (details.reduce((m, d) => (d.freeFrom && d.freeFrom > m ? d.freeFrom : m), 0) || null);
      return { code: c.code, name: c.name, cutoff: cutoffYear(c.code, Y), status: w.status, reason, details, freeFrom };
    });
  }

  // 판매할 나라들만 모아 종합 판정. js = judgeBook 결과, sell = 나라 코드 배열
  function overall(js, sell) {
    const picked = js.filter(j => sell.includes(j.code));
    const by = { ok: [], likely: [], check: [], no: [] };
    picked.forEach(j => by[j.status].push(j.code));
    let status = 'ok';
    if (!picked.length) status = 'check';
    else if (by.no.length) status = 'no';
    else if (by.check.length) status = 'check';
    else if (by.likely.length) status = 'likely';
    return { status, ...by, sell: picked.map(j => j.code) };
  }

  // Project Gutenberg 머리말·꼬리말과 상표 표기 정리
  function cleanGutenberg(text, opts) {
    opts = opts || {};
    const src = (text || '').replace(/\r\n/g, '\n');
    const startRe = /^\s*\*{3}\s*START OF (?:THE|THIS) PROJECT GUTENBERG E-?BOOK[^\n]*$/im;
    const endRe = /^\s*\*{3}\s*END OF (?:THE|THIS) PROJECT GUTENBERG E-?BOOK[^\n]*$/im;
    let body = src, removedHeader = false, removedFooter = false;
    const sm = body.match(startRe);
    if (sm) { body = body.slice(sm.index + sm[0].length); removedHeader = true; }
    const em = body.match(endRe);
    if (em) { body = body.slice(0, em.index); removedFooter = true; }
    let lines = body.split('\n');
    const flagged = [];
    lines.forEach((l, i) => { if (/gutenberg|pgdp\.net|distributed proofread/i.test(l)) flagged.push({ line: i + 1, text: l.trim() }); });
    if (opts.dropFlagged) {
      const drop = new Set(flagged.map(f => f.line - 1));
      lines = lines.filter((_, i) => !drop.has(i));
    }
    const clean = lines.join('\n').replace(/^\n+/, '').replace(/\n{3,}$/,'\n');
    const remaining = (clean.match(/gutenberg/gi) || []).length;
    return { clean, removedHeader, removedFooter, flagged, remaining };
  }

  const VERSION = '0.3';
  const api = { VERSION, COUNTRIES, ROLE_GROUP, ROLE_KO, GROUP_KO, STATUS, parsePerson, parseAuthors, termOf, cutoffYear, personStatus, usStatus, judgeBook, overall, cleanGutenberg };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.EltRules = api;
})(typeof window !== 'undefined' ? window : globalThis);
