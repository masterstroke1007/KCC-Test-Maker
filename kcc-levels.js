/* KCC Teacher Pro · module “levels” — KCC 5-level chapter tests made into ready papers in one tap (My papers → Level tests)
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v63.
   The level-test questions come from the “KCC Level Tests” file (ids like lvl12c3L1q01 = Class 12, Chapter 3, Level 1, Q1; lvl11… = Class 11, lvl10… = Class 10).
   A paper is made with exactly those questions in their written order — nothing random, no extra OR questions added. */
const KLT = {
  re:/^lvl(10|11|12)c(\d+)L([1-5])q/,
  name:{1:'Concepts & Facts', 2:'Beginner', 3:'Intermediate', 4:'Board-Ready', 5:'Pro / Competency'},
  time:{1:'30 Minutes', 2:'40 Minutes', 3:'1 Hour 15 Minutes', 4:'1 Hour 30 Minutes', 5:'1 Hour'},
  need:{1:20, 2:17, 3:20, 4:20, 5:13},
  marks:{A:1, B:2, C:3, D:5, E:4},
  // Class XI differs: Level 1 has 50 one-mark questions (20 MCQ + 30 blanks / very short), Level 4 is a Full Level Test
  xi:{name:{4:'Full Level Test'}, time:{1:'1 Hour'}, need:{1:50}, marks1:{B:1}}
};
const kltV = (cls, what, lv) => (cls === 'XI' && KLT.xi[what][lv]) || KLT[what][lv];
const kltMark = (cls, lv, k) => (cls === 'XI' && +lv === 1 && KLT.xi.marks1[k]) || KLT.marks[k];
// {X:{chapterNo:{ch, lv:{1:[questions…]}}}, XI:{…}, XII:{…}}
function kltIndex(){
  const ix = {X:{}, XI:{}, XII:{}}; let fixed = 0;
  bank.forEach(q => {
    const m = KLT.re.exec(q && q.id || ''); if (!m) return;
    if (!q.ar && q.options && /^\s*Assertion\s*\(A\)/i.test(q.q || '')){ q.ar = true; fixed++; }   // A–R: the four codes are printed once per group
    const cls = {10:'X', 11:'XI', 12:'XII'}[m[1]], n = +m[2], c = ix[cls][n] || (ix[cls][n] = {ch:q.ch, lv:{}});
    (c.lv[m[3]] || (c.lv[m[3]] = [])).push(q);
  });
  if (fixed) saveBank();
  for (const cls in ix) for (const n in ix[cls]) for (const l in ix[cls][n].lv) ix[cls][n].lv[l].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return ix;
}
// put the paper settings for one level (the paper then saves these settings with itself)
function kltApply(cls, n, c, lv){
  const qs = c.lv[lv] || [];
  S.mode = 'test'; S.cls = cls; S.pick = 'choose'; S.chosen = qs.map(q => q.id); S.sets = 1; S.setMode = 'shuffle';
  S.secs = {}; for (const k in TYPES){ const cnt = qs.filter(q => q.sec === k).length; S.secs[k] = {on:cnt > 0, count:Math.max(1, cnt), marks:kltMark(cls, lv, k), or:0}; }
  S.chapters = [c.ch]; S.style = 'kcc'; S.cols = 2; S.arCodes = true; S.testName = `Level ${lv} · ${kltV(cls, 'name', lv)}`; S.testNo = ''; S.chNo = String(n); S.chName = c.ch;
  S.time = kltV(cls, 'time', lv); S.title = `${c.ch} – Level ${lv} (${kltV(cls, 'name', lv)})`; S.weights = Object.assign({}, S.weights, {on:false}); S.mix = Object.assign({}, S.mix, {on:false});
  saveS();
  const need = kltV(cls, 'need', lv);
  return qs.length < need ? `Level ${lv}: only ${qs.length} of ${need} questions are in your bank` : '';
}
function kltBuild(){ paper = null; builtSig = null; buildPaper(); }
// one level → open it ready to preview / download
function kltMakeOne(cls, n, lv){
  const c = kltIndex()[cls][n]; if (!c || !c.lv[lv]) return `Level ${lv} of this chapter is not in your bank.`;
  const warn = kltApply(cls, n, c, lv);
  mkNextStep = 3; go('make'); kltBuild();
  if (warn) setTimeout(() => status(warn + '. Import the KCC Level Tests file again (Settings → Backup → Add missing items).', true), 400);
  return '';
}
// all 5 levels → five papers saved in My papers (made again = the old one is replaced, its older version kept)
function kltMakeAll(cls, n){
  const c = kltIndex()[cls][n]; if (!c) return {err:'This chapter is not in your bank.'};
  const keepS = clone(S), warns = [], made = [];
  try {
    for (let lv = 1; lv <= 5; lv++){
      if (!c.lv[lv]) { warns.push(`Level ${lv} missing`); continue; }
      const w = kltApply(cls, n, c, lv); if (w) warns.push(w);
      kltBuild(); if (!paper) continue;
      const nm = paperName(), old = papers.find(x => x.name === nm && x.cls === cls && !x.arch); if (old) paper.pid = old.id;
      savePaper('done'); made.push(lv);
    }
  } finally { S = keepS; saveS(); paper = null; builtSig = null; try { fillMake(); } catch(e) {} }
  return {made, warns, ch:c.ch};
}
/* ---------- the card at the top of My papers ---------- */
(function(){
  const sec = $('p-papers') && $('p-papers').querySelector('section'); if (!sec) return;
  const card = el('div', null, 'card'); card.id = 'lvCard';
  card.append(el('h2', '📘 Level tests — ready papers'),
    el('p', 'Choose a chapter and a level. The paper is made exactly as written (same questions, same order, KCC design). Then download / print it with answers. “All 5 levels” saves five separate papers in My papers below, so you can print any one or all of them.', 'hint'));
  const cs = el('select'), chs = el('select'), ls = el('select');
  cs.setAttribute('aria-label', 'Class'); chs.setAttribute('aria-label', 'Chapter'); ls.setAttribute('aria-label', 'Level');
  [['X', 'Class X'], ['XI', 'Class XI'], ['XII', 'Class XII']].forEach(([v, t]) => { const o = el('option', t); o.value = v; cs.append(o); });
  for (let l = 1; l <= 5; l++){ const o = el('option', `Level ${l} · ${KLT.name[l]}`); o.value = String(l); ls.append(o); }
  const lvNames = () => { for (let l = 1; l <= 5; l++) ls.options[l - 1].textContent = `Level ${l} · ${kltV(cs.value, 'name', l)}`; };
  { const o = el('option', 'All 5 levels (save 5 papers)'); o.value = 'all'; ls.append(o); }
  const row = el('div', null, 'bar'); row.append(cs, chs, ls);
  const mk = el('button', 'Make paper', 'main'), st = el('p', '', 'status');
  const row2 = el('div', null, 'bar'); row2.append(mk);
  card.append(row, row2, st); sec.prepend(card);
  function fill(){
    const ix = kltIndex(), keep = chs.value, list = Object.keys(ix[cs.value]).map(Number).sort((a, b) => a - b);
    chs.textContent = '';
    if (!list.length){ const o = el('option', 'No level tests in your bank yet'); o.value = ''; chs.append(o); }
    list.forEach(n => { const c = ix[cs.value][n], have = Object.keys(c.lv).length; const o = el('option', `Ch ${n} · ${c.ch}${have < 5 ? ` (${have} of 5 levels)` : ''}`); o.value = String(n); chs.append(o); });
    if ([...chs.options].some(o => o.value === keep)) chs.value = keep;
    mk.disabled = !list.length;
    UI.msg(st, list.length ? '' : 'Import the “KCC Level Tests” file first: Settings → Backup → Restore or check a backup file → Add missing items.');
  }
  cs.onchange = () => { lvNames(); fill(); };
  mk.onclick = () => {
    const n = +chs.value; if (!n) return;
    if (ls.value === 'all'){
      mk.disabled = true; UI.msg(st, 'Making 5 papers…');
      setTimeout(() => {
        let r; try { r = kltMakeAll(cs.value, n); } catch(e) { r = {err:Err.show('level papers', e)}; }
        mk.disabled = false; renderPapers();
        if (r.err) return UI.msg(st, '❌ ' + r.err, true);
        UI.msg(st, `✅ ${r.ch}: ${r.made.length} level paper${r.made.length === 1 ? '' : 's'} saved below in My papers. Tap “Open” on any one to download / print it.` + (r.warns.length ? ' ⚠️ ' + r.warns.join('; ') + '.' : ''), r.warns.length > 0);
        const pl = $('pList'); if (pl) hubReveal(pl).scrollIntoView({behavior:'smooth', block:'start'});
      }, 30);
      return;
    }
    const e = kltMakeOne(cs.value, n, +ls.value); if (e) UI.msg(st, '❌ ' + e, true);
  };
  const rp = renderPapers; renderPapers = function(){ rp.apply(this, arguments); try { fill(); } catch(e) {} };
  fill();
})();
KCCAPP.mods.push("levels");
