/* Gutenberg 저작권 판단기 화면 로직 (v0.2) */
(function () {
  'use strict';
  const R = window.EltRules, G = window.EltGuidance, Rep = window.EltReport;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const params = new URLSearchParams(location.search);
  const CODES = R.COUNTRIES.map(c => c.code);
  const SELL_KEY = 'elt-copyright.sell';

  function initialSell() {
    const fromUrl = (params.get('sell') || '').toUpperCase().split(',').filter(c => CODES.includes(c));
    if (fromUrl.length) return new Set(fromUrl);
    try {
      const saved = JSON.parse(localStorage.getItem(SELL_KEY) || 'null');
      if (Array.isArray(saved) && saved.some(c => CODES.includes(c))) return new Set(saved.filter(c => CODES.includes(c)));
    } catch (e) { /* 저장소를 못 쓰면 기본값 */ }
    return new Set(['KR', 'US']);
  }

  const state = {
    catalog: null, index: null, built: null,
    book: null, people: [], year: Number(params.get('year')) || new Date().getFullYear(), pubYear: null,
    pgCopyright: null, processes: new Set(['annotated']), clean: null, sell: initialSell(), record: null
  };

  // ---------- 도서 목록 불러오기 ----------
  async function loadCatalog() {
    const st = $('#catalog-status');
    try {
      const res = await fetch('data/pg-catalog.json.gz');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      await useCatalogBuffer(new Uint8Array(await res.arrayBuffer()));
    } catch (e) {
      st.innerHTML = `도서 목록을 자동으로 불러오지 못했습니다 (${esc(e.message)}). 파일로 바로 열었다면 아래에서 <code>app/data/pg-catalog.json.gz</code>를 직접 고르세요.`;
      $('#catalog-pick').classList.remove('hidden');
    }
  }

  async function useCatalogBuffer(buf) {
    let text;
    if (buf[0] === 0x1f && buf[1] === 0x8b) {
      const ds = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
      text = await new Response(ds).text();
    } else {
      text = new TextDecoder().decode(buf); // 서버가 이미 풀어 준 경우
    }
    const data = JSON.parse(text);
    state.catalog = data.books;
    state.built = data.built;
    state.index = data.books.map(b => (b[1] + ' ' + b[4]).toLowerCase());
    $('#catalog-status').textContent = `도서 ${data.count.toLocaleString()}권 목록 준비됨 (${data.built} 기준). 번호나 제목·저자로 찾으세요.`;
    $('#catalog-built').textContent = data.built;
    $('#catalog-pick').classList.add('hidden');
    const qp = params.get('id');
    if (qp) { $('#q').value = qp; search(); }
  }

  // ---------- 검색 ----------
  function search() {
    const q = $('#q').value.trim();
    const ol = $('#results');
    ol.innerHTML = '';
    if (!q || !state.catalog) return;
    let hits = [];
    if (/^\d+$/.test(q)) {
      const b = state.catalog.find(x => x[0] === Number(q));
      if (b) hits = [b];
    } else {
      const toks = q.toLowerCase().split(/\s+/).filter(Boolean);
      for (let i = 0; i < state.catalog.length && hits.length < 200; i++) {
        if (toks.every(t => state.index[i].includes(t))) hits.push(state.catalog[i]);
      }
      const ql = q.toLowerCase();
      hits.sort((a, b) => (b[1].toLowerCase() === ql) - (a[1].toLowerCase() === ql) || a[0] - b[0]);
      hits = hits.slice(0, 40);
    }
    if (!hits.length) { ol.innerHTML = '<li class="muted">찾은 책이 없습니다.</li>'; return; }
    for (const b of hits) {
      const li = document.createElement('li');
      li.innerHTML = `<b>${esc(b[1])}</b><div class="meta">#${b[0]} · ${esc(b[2])} · ${esc(b[4] || '저자 정보 없음')}</div>`;
      li.addEventListener('click', () => selectBook(b));
      ol.appendChild(li);
    }
    if (hits.length === 1 && /^\d+$/.test(q)) selectBook(hits[0]);
  }

  // ---------- 책 선택 ----------
  function selectBook(b) {
    state.book = { id: b[0], title: b[1], lang: b[2], issued: b[3], authorsRaw: b[4] };
    state.people = R.parseAuthors(b[4]).map(p => ({ ...p, use: p.group === 'core', deathOverride: null }));
    state.pubYear = null; $('#pubyear').value = '';
    state.pgCopyright = null; $('#uscopy').value = '';
    $('#use-editorial').checked = false; $('#use-art').checked = false;
    // 앞 책의 표기 정리 결과가 새 책 기록에 섞이지 않게 초기화
    state.clean = null;
    $('#rawtext').value = ''; $('#txtfile').value = ''; $('#clean-result').innerHTML = '';
    ['#s-book', '#s-judge', '#s-process', '#s-clean', '#s-report'].forEach(s => $(s).classList.remove('hidden'));
    const bk = state.book;
    const translated = state.people.some(p => p.role === 'Translator');
    $('#book-head').innerHTML = `
      <div class="book-title">${esc(bk.title)}</div>
      <div class="muted small">Gutenberg #${bk.id} · 언어 ${esc(bk.lang)} · PG 공개일 ${esc(bk.issued)} (원작 출판 연도 아님)
       · <a href="https://www.gutenberg.org/ebooks/${bk.id}" target="_blank" rel="noopener">PG 책 페이지</a></div>
      ${translated ? '<div class="callout info">이 텍스트는 <b>번역본</b>입니다. 원저자와 번역자 모두의 권리가 끝나야 이 텍스트를 쓸 수 있습니다.</div>' : ''}
      ${state.people.length ? '' : '<div class="callout">저자 정보가 없습니다. PG 책 페이지에서 저자와 생몰 연도를 확인하세요.</div>'}`;
    renderPeople();
    renderAll();
    checkGutendex(bk.id);
    $('#s-book').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function checkGutendex(id) {
    const st = $('#gutendex-status');
    st.textContent = 'Gutendex에서 미국 저작권 상태 확인 중...';
    try {
      const res = await Promise.race([
        fetch(`https://gutendex.com/books/${id}`).then(r => r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))),
        new Promise((_, rej) => setTimeout(() => rej(new Error('시간 초과')), 8000))
      ]);
      if (!state.book || state.book.id !== id) return;
      if (res.copyright === true || res.copyright === false) {
        state.pgCopyright = res.copyright;
        $('#uscopy').value = String(res.copyright);
        st.textContent = `Gutendex 확인: ${res.copyright ? '저작권 책' : '미국 저작권 제한 없음'}`;
        renderAll();
      } else st.textContent = 'Gutendex에 정보 없음. PG 책 페이지에서 확인 후 선택하세요.';
    } catch (e) {
      if (state.book && state.book.id === id) st.textContent = `자동 확인 실패(${e.message}). PG 책 페이지의 Copyright Status를 보고 선택하세요.`;
    }
  }

  function renderSell() {
    const groups = [['주요 시장', c => !c.region], ['아시아', c => c.region === 'asia']];
    $('#sell').innerHTML = groups.map(([label, f]) => `<div class="sell-group"><span class="muted small">${label}</span> ` +
      R.COUNTRIES.filter(f).map(c => `<label><input type="checkbox" value="${c.code}" ${state.sell.has(c.code) ? 'checked' : ''}> ${esc(c.name)}</label>`).join(' ') + '</div>').join('');
  }

  function renderPeople() {
    const tb = $('#people tbody');
    tb.innerHTML = '';
    state.people.forEach((p, i) => {
      const tr = document.createElement('tr');
      const dis = p.group === 'ignore';
      tr.innerHTML = `
        <td><input type="checkbox" data-i="${i}" class="use" ${p.use ? 'checked' : ''} ${dis ? 'disabled' : ''}></td>
        <td>${esc(p.name)}${p.anonymous ? ' <span class="muted">(무명)</span>' : ''}</td>
        <td>${esc(p.roleKo)}<div class="muted small">${esc(R.GROUP_KO[p.group])}</div></td>
        <td>${esc(p.yearsRaw || '없음')}</td>
        <td><input type="number" data-i="${i}" class="dover" placeholder="${p.death != null ? p.death : '예: 1940'}" value="${p.deathOverride != null ? p.deathOverride : ''}"></td>`;
      tb.appendChild(tr);
    });
    tb.querySelectorAll('.use').forEach(el => el.addEventListener('change', e => { state.people[+e.target.dataset.i].use = e.target.checked; renderAll(); }));
    tb.querySelectorAll('.dover').forEach(el => el.addEventListener('input', e => {
      const v = e.target.value.trim();
      state.people[+e.target.dataset.i].deathOverride = v === '' ? null : Number(v);
      renderAll();
    }));
  }

  function groupToggle(group, on) {
    state.people.forEach(p => { if (p.group === group) p.use = on; });
    renderPeople(); renderAll();
  }

  // ---------- 판정 ----------
  function currentRecord() {
    return Rep.buildRecord({
      book: state.book, people: state.people, year: state.year, pubYear: state.pubYear, pgCopyright: state.pgCopyright,
      sell: CODES.filter(c => state.sell.has(c)), processes: G.PROCESS.filter(p => state.processes.has(p.id)).map(p => p.id),
      clean: state.clean, catalogBuilt: state.built
    });
  }

  function renderJudge(rec) {
    const v = rec.verdict;
    const cls = R.STATUS[v.status].cls;
    $('#verdict').innerHTML = state.sell.size
      ? `<div class="verdict ${cls}"><span class="badge ${cls}">${esc(v.status_ko)}</span> ${esc(Rep.verdictLine(rec))}</div>`
      : '<div class="verdict check">판매할 나라를 2단계에서 하나 이상 고르세요.</div>';
    const codes = CODES.slice().sort((a, b) => (rec.countries[b].sell - rec.countries[a].sell));
    $('#judge tbody').innerHTML = codes.map(c => {
      const j = rec.countries[c];
      return `<tr class="${j.sell ? 'row-sell' : 'row-nosell'}"><td><b>${esc(j.name)}</b>${j.sell ? ' <span class="tag">판매</span>' : ''}${j.cutoff_death_year != null ? `<div class="muted small">기준: ${j.cutoff_death_year}년까지 사망</div>` : ''}</td>
      <td><span class="badge ${R.STATUS[j.status].cls}">${esc(j.status_ko)}</span>${j.free_from ? `<div class="muted small">${j.free_from}년 1월 1일부터 가능</div>` : ''}</td>
      <td class="small">${esc(j.reason)}</td></tr>`;
    }).join('');
  }

  function renderGuidance(rec) {
    const v = rec.verdict;
    const nm = codes => codes.map(c => rec.countries[c].name).join(', ');
    let html = '';
    if (v.blocked.length) html += `<div class="callout"><b>판매 불가:</b> ${esc(nm(v.blocked))}. 이 나라들에는 팔지 말거나, 권리자 허락을 받아야 합니다.</div>`;
    if (v.check.length) html += `<div class="callout"><b>확인 필요:</b> ${esc(nm(v.check))}. 2단계에서 사망 연도 등을 보충하세요.</div>`;
    const good = v.ok.concat(v.likely);
    if (good.length) html += `<div class="callout info"><b>판매 가능(추정 포함):</b> ${esc(nm(good))}. "추정"은 판매 전 한 번 더 확인하세요.</div>`;
    for (const p of G.PROCESS) {
      if (!state.processes.has(p.id)) continue;
      html += `<div class="guide"><h3>${esc(p.label)}</h3><ul>${p.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`;
    }
    html += `<div class="guide"><h3>${esc(G.COMMON.title)}</h3><ul>${G.COMMON.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`;
    $('#guidance').innerHTML = html;
  }

  function renderPipeline(rec) {
    const adv = Rep.gapsAdvice(rec);
    $('#gaps-advice').innerHTML = `상태 칸: <b>${esc(adv.state)}</b>. ${esc(adv.note)}`;
    $('#gaps-cell').value = Rep.gapsCell(rec, $('#rights-dir').value.trim());
  }

  function renderAll() {
    if (!state.book) return;
    const rec = currentRecord();
    state.record = rec;
    renderJudge(rec);
    renderGuidance(rec);
    $('#report').value = Rep.toMarkdown(rec);
    renderPipeline(rec);
  }

  // ---------- 정리 도구 ----------
  function runClean() {
    const text = $('#rawtext').value;
    if (!text.trim()) { $('#clean-result').textContent = '텍스트를 붙여 넣거나 파일을 고르세요.'; return; }
    const r = R.cleanGutenberg(text, { dropFlagged: $('#drop-flagged').checked });
    state.clean = r;
    const name = state.book ? `PG${state.book.id}_clean.txt` : 'clean.txt';
    const url = URL.createObjectURL(new Blob([r.clean], { type: 'text/plain;charset=utf-8' }));
    $('#clean-result').innerHTML = `
      <p>머리말 ${r.removedHeader ? '제거함' : '<b>못 찾음</b>'} · 꼬리말 ${r.removedFooter ? '제거함' : '<b>못 찾음</b>'} · 남은 "Gutenberg" 언급 <b>${r.remaining}</b>회</p>
      ${r.flagged.length ? `<details><summary>검토할 줄 ${r.flagged.length}개</summary><ul>${r.flagged.slice(0, 50).map(f => `<li>${f.line}행: ${esc(f.text)}</li>`).join('')}</ul></details>` : ''}
      <p><a href="${url}" download="${esc(name)}">정리된 텍스트 내려받기 (${name})</a></p>`;
    renderAll();
  }

  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    a.click();
  }

  async function copyFrom(sel, btn, label) {
    await navigator.clipboard.writeText($(sel).value);
    $(btn).textContent = '복사됨';
    setTimeout(() => { $(btn).textContent = label; }, 1500);
  }

  // ---------- 이벤트 ----------
  function init() {
    $('#year').value = state.year;
    renderSell();
    $('#rules-list').innerHTML = R.COUNTRIES.map(c => `<li><b>${esc(c.name)}</b>: ${esc(c.rule)}</li>`).join('');
    $('#process-opts').innerHTML = G.PROCESS.map(p => `<label><input type="checkbox" value="${p.id}" ${state.processes.has(p.id) ? 'checked' : ''}> ${esc(p.label)}</label>`).join('');
    $('#process-opts').addEventListener('change', e => { if (e.target.checked) state.processes.add(e.target.value); else state.processes.delete(e.target.value); renderAll(); });
    $('#sell').addEventListener('change', e => {
      if (e.target.checked) state.sell.add(e.target.value); else state.sell.delete(e.target.value);
      try { localStorage.setItem(SELL_KEY, JSON.stringify([...state.sell])); } catch (err) { /* 무시 */ }
      renderAll();
    });
    $('#btn-search').addEventListener('click', search);
    $('#q').addEventListener('keydown', e => { if (e.key === 'Enter') search(); });
    $('#year').addEventListener('input', e => { state.year = Number(e.target.value) || new Date().getFullYear(); renderAll(); });
    $('#pubyear').addEventListener('input', e => { state.pubYear = e.target.value ? Number(e.target.value) : null; renderAll(); });
    $('#uscopy').addEventListener('change', e => { const v = e.target.value; state.pgCopyright = v === '' ? null : v === 'true'; renderAll(); });
    $('#use-editorial').addEventListener('change', e => groupToggle('editorial', e.target.checked));
    $('#use-art').addEventListener('change', e => groupToggle('art', e.target.checked));
    $('#btn-clean').addEventListener('click', runClean);
    $('#catalog-file').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try { await useCatalogBuffer(new Uint8Array(await f.arrayBuffer())); }
      catch (err) { $('#catalog-status').textContent = '목록 파일을 읽지 못했습니다: ' + err.message; }
    });
    $('#txtfile').addEventListener('change', async e => { const f = e.target.files[0]; if (f) { $('#rawtext').value = await f.text(); runClean(); } });
    $('#btn-copy').addEventListener('click', () => copyFrom('#report', '#btn-copy', '복사'));
    $('#btn-download').addEventListener('click', () => { if (state.record) download(Rep.fileBase(state.record) + '.md', $('#report').value, 'text/markdown;charset=utf-8'); });
    $('#btn-json').addEventListener('click', () => { if (state.record) download(Rep.fileBase(state.record) + '.json', JSON.stringify(state.record, null, 2) + '\n', 'application/json;charset=utf-8'); });
    $('#btn-copy-gaps').addEventListener('click', () => copyFrom('#gaps-cell', '#btn-copy-gaps', '복사'));
    $('#rights-dir').addEventListener('input', () => { if (state.record) renderPipeline(state.record); });
    loadCatalog();
  }
  init();
})();
