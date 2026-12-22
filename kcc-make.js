/* KCC Teacher Pro · module “make” — Make paper wizard, My papers
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v79. */
/* ---------- MAKE ---------- */
let fbFresh = null, fbClsPick = null;   // v75 full board paper (see fullBoard)
const status = (t, err) => { for (const id of ['status','status2']){ $(id).textContent = t; $(id).classList.toggle('err', !!err); } if (t) UI.toast(t, {err}); };   // also shown at the bottom, on every screen
function eligible(key){ return bank.filter(q => q.cls === S.cls && q.sec === key && usable(q) && (key !== 'A' || S.preset !== 'board' || !!q.options) &&   /* v77: board pattern Section A = MCQ and A–R only */ (!S.chapters.length || S.chapters.includes(q.ch))); }
function chaptersInUse(){ const all = [...new Set(bank.filter(q => q.cls === S.cls && usable(q)).map(q => q.ch))].sort(); return S.chapters.length ? S.chapters.filter(c => all.includes(c)) : all; }
function fillPresetSelect(){
  const g = $('myPats'); g.textContent = '';
  (S.myPats || []).forEach(x => { const o = el('option', x.name); o.value = 'my:' + x.id; g.append(o); });
  $('preset').value = S.preset; if ($('preset').value !== S.preset) $('preset').value = 'class20';
  $('patDel').classList.toggle('hide', !S.preset.startsWith('my:'));
}
function fillMake(){
  $('cls').value = S.cls; $('pbSel').value = S.pb || ''; $('pbBox').classList.toggle('hide', S.cls !== 'X' || isBook()); $('time').value = S.time; $('title').value = S.style === 'kcc' ? (S.testName || S.title) : S.title; $('date').value = S.date;
  fillPresetSelect(); $('showMarks').checked = S.showMarks; $('setMode').value = S.setMode;
  for (const b of $('modeSeg').children) b.classList.toggle('on', b.dataset.v === S.mode);
  { const bk = isBook(); $('bookCard').classList.toggle('hide', !bk); for (const id of ['selCard','timeBox','mmBox','patCard','setsCard','numCard']) $(id).classList.toggle('hide', bk);
    $('notesBox').classList.toggle('hide', S.mode !== 'rev'); $('build').textContent = bk ? `Preview ${BOOK_NAME[S.mode].toLowerCase()} →` : 'Preview paper →';
    $('bkGroup').value = S.bkGroup || 'type'; $('bkMax').value = String(S.bkMax || 0); $('bkAns').value = bookAnsMode(); $('bkSol').checked = !!S.bkSol; $('bkTags').checked = !!S.bkTags;
    $('font').value = S.font || 'Cambria'; $('mathSame').checked = S.mathSame !== false; $('fsz').value = String(S.fsz || 11); $('margin').value = S.margin || 'normal';
    for (const id of ['dlKey','dlOmr','dlSol','dlMs','dlBp','shKey','shOmr','shSol','shMs']) $(id).classList.toggle('hide', bk);
    $('dlPaper').textContent = bk ? 'Download booklet' : 'Download paper'; $('shPaper').textContent = bk ? 'Share booklet' : 'Share paper';
    if (S.mode === 'rev') fillNotesCh(); }
  for (const b of $('setsSeg').children) b.classList.toggle('on', +b.dataset.v === S.sets);
  for (const b of $('colsSeg').children) b.classList.toggle('on', +b.dataset.v === S.cols);
  for (const b of $('bwSeg').children) b.classList.toggle('on', +b.dataset.v === (S.bw ? 1 : 0));
  for (const b of $('spSeg').children) b.classList.toggle('on', b.dataset.v === (S.space || 'none'));
  for (const b of $('spStyle').children) b.classList.toggle('on', b.dataset.v === (S.spStyle || 'lines'));
  $('spStyle').classList.toggle('hide', (S.space || 'none') === 'none');
  $('wsBox').classList.toggle('hide', S.mode !== 'worksheet'); $('wsType').value = S.wsType || 'Practice';
  for (const b of $('wsSize').children) b.classList.toggle('on', S.mode === 'worksheet' && S.pick === 'random' && +b.dataset.v === Object.keys(TYPES).reduce((t, k) => t + (S.secs[k].on ? S.secs[k].count : 0), 0));
  for (const b of $('fmtSeg').children) b.classList.toggle('on', b.dataset.v === S.fmt);
  $('shBar').classList.toggle('hide', !canShareFiles || S.fmt !== 'docx');
  $('avoid').checked = S.avoid; $('onlyChk').checked = !!S.onlyChk; fillMix();
  for (const b of $('mkSeg').children) b.classList.toggle('on', b.dataset.v === (!S.showMarks ? 'none' : S.mkSkip1 ? 'skip1' : 'all'));
  for (const b of $('bdSeg').children) b.classList.toggle('on', b.dataset.v === (S.border || 'none'));
  $('wmOn').checked = S.wmOn !== false; $('wmBox').classList.toggle('hide', S.style !== 'kcc'); $('lvIcon').checked = !!S.lvIcon;
  $('instrOn').checked = S.instrOn; $('instr').classList.toggle('hide', !S.instrOn); $('instr').value = S.instr;
  $('style').value = S.style; $('kccBox').classList.toggle('hide', S.style !== 'kcc'); $('boardBox').classList.toggle('hide', S.style !== 'board'); $('subCode').value = S.subCode || ''; $('rollBox').checked = S.rollBox !== false;
  for (const id of ['testName','testNo','chNo','chName','topics']) $(id).value = S[id] || '';
  $('arOnce').checked = S.arCodes !== false; $('keepQ').checked = !!S.keepQ; $('coverOn').checked = S.coverOn; $('coverHint').textContent = cover ? '' : 'No cover page added yet. Add it in Settings → Cover page.';
  S.fdSel = (S.fdSel || []).filter(f => f === '' ? bank.some(q => !q.fd) : folderList().includes(f));
  const fp = $('fdPick'); fp.textContent = '';
  [...folderList(), ...(bank.some(q => !q.fd) ? [''] : [])].forEach(f => { const n = bank.filter(q => q.cls === S.cls && (q.fd || '') === f).length; if (!n && !S.fdSel.includes(f)) return; const l = el('label'); const i = el('input'); i.type = 'checkbox'; i.checked = S.fdSel.includes(f); i.onchange = () => { S.fdSel = i.checked ? [...S.fdSel, f] : S.fdSel.filter(x => x !== f); saveS(); fillMake(); }; l.append(i, document.createTextNode(`${f || 'Unsorted'} (${n})`)); fp.append(l); });
  if (!fp.children.length) fp.append(el('span', 'No questions for this class yet.', 'hint'));
  const chs = [...new Set(bank.filter(q => q.cls === S.cls && okSt(q) && inFd(q)).map(q => q.ch))].sort();
  S.chapters = S.chapters.filter(c => chs.includes(c));
  const cc = $('chapChips'); cc.textContent = '';
  if (!chs.length) cc.append(el('span','No questions for this class yet. Add some in the Question bank.','hint'));
  chs.forEach(c => { const l = el('label'); const i = el('input'); i.type = 'checkbox'; i.checked = S.chapters.includes(c); i.onchange = () => { S.chapters = i.checked ? [...S.chapters, c] : S.chapters.filter(x => x !== c); saveS(); fillMake(); }; l.append(i, document.createTextNode(`${c} (${bank.filter(q => q.cls === S.cls && okSt(q) && inFd(q) && q.ch === c).length})`)); cc.append(l); });
  { const base = bank.filter(q => q.cls === S.cls && okSt(q) && inFd(q) && (!S.chapters.length || S.chapters.includes(q.ch)));
    const tps = [...new Set(base.map(q => q.tp).filter(Boolean))].sort(); S.tpSel = (S.tpSel || []).filter(t => tps.includes(t));
    const tc = $('tpChips'); tc.textContent = ''; $('tpBox').classList.toggle('hide', !tps.length);
    tps.forEach(t => { const l = el('label'), i = el('input'); i.type = 'checkbox'; i.checked = S.tpSel.includes(t); i.onchange = () => { S.tpSel = i.checked ? [...S.tpSel, t] : S.tpSel.filter(x => x !== t); saveS(); fillMake(); }; l.append(i, document.createTextNode(`${t} (${base.filter(q => q.tp === t).length})`)); tc.append(l); });
    const tgs = [...new Set(base.flatMap(q => q.tags || []))].sort(); S.tagSel = (S.tagSel || []).filter(t => tgs.includes(t));
    const gc = $('tagChips'); gc.textContent = ''; $('tagBox').classList.toggle('hide', !tgs.length);
    tgs.forEach(t => { const l = el('label'), i = el('input'); i.type = 'checkbox'; i.checked = S.tagSel.includes(t); i.onchange = () => { S.tagSel = i.checked ? [...S.tagSel, t] : S.tagSel.filter(x => x !== t); saveS(); fillMake(); }; l.append(i, document.createTextNode(`${t} (${base.filter(q => (q.tags || []).includes(t)).length})`)); gc.append(l); });
    const nd = bank.filter(q => q.cls === S.cls && !okSt(q)).length; $('draftNote').textContent = nd ? `${nd} draft / rejected question(s) of Class ${S.cls} are not used in papers. Approve them in the Question bank.` : ''; }
  renderSecBody(); fillStepExtras();
  for (const b of $('pickSeg').children) b.classList.toggle('on', b.dataset.v === S.pick);
  $('pickHint').textContent = {random:'The app picks questions at random from the chapters and filters you chose. Section counts and marks are set in step 3.', choose:'Tick the exact questions below, book by book. Marks per question come from the pattern (step 3).', blueprint:'Type below how many questions you want from each chapter in each section.'}[S.pick] || '';
  $('chooseCard').classList.toggle('hide', isBook() || S.pick !== 'choose'); $('bpCard').classList.toggle('hide', isBook() || S.pick !== 'blueprint');
  $('smartCard').classList.toggle('hide', isBook() || S.pick === 'choose'); $('wOn').parentElement.classList.toggle('hide', S.pick !== 'random');
  if (S.pick === 'choose') renderChoose(); if (S.pick === 'blueprint') renderBp();
  $('wOn').checked = S.weights.on; $('wBox').classList.toggle('hide', !S.weights.on || S.pick !== 'random');
  const wt = $('wTable'); wt.textContent = '';
  const hr = el('tr'); hr.append(el('th', 'Chapter'), el('th', 'Marks')); wt.append(hr);
  chaptersInUse().forEach(c => {
    const tr = el('tr'), i = el('input'); i.type = 'number'; i.min = 0; i.max = 100; i.value = S.weights.map[c] ?? ''; i.setAttribute('aria-label', 'Marks for ' + c);
    i.oninput = () => { S.weights.map[c] = i.value === '' ? '' : Math.max(0, +i.value); saveS(); weightTotal(); };
    const t1 = el('td', c), t2 = el('td'); t2.append(i); tr.append(t1, t2); wt.append(tr);
  });
  total(); weightTotal(); renderPaper();
}
function chosenQs(){ const m = new Map(bank.map(q => [q.id, q])); return (S.chosen || []).map(id => m.get(id)).filter(q => q && q.cls === S.cls); }
function effCount(k){
  if (S.pick === 'choose') return chosenQs().filter(q => q.sec === k).length;
  if (S.pick === 'blueprint') return chaptersInUse().reduce((t, c) => t + (+((S.bp[c] || {})[k]) || 0), 0);
  return S.secs[k].on ? S.secs[k].count : 0;
}
function total(){ let t = 0, n = 0; for (const k in S.secs){ const c = effCount(k); t += c * S.secs[k].marks; n += c; } $('total').textContent = `${n} questions · ${t} marks`; mkBarUpd(); return t; }
function renderSecBody(){
  const tb = $('secBody'); tb.textContent = ''; const fixed = S.pick !== 'random';
  for (const k in TYPES){
    const s = S.secs[k], tr = el('tr'), td = x => { const t = el('td'); t.append(x); return t; };
    const on = el('input'); on.type = 'checkbox'; on.checked = fixed ? effCount(k) > 0 : s.on; on.disabled = fixed; on.setAttribute('aria-label', 'Use section ' + k);
    const c = fixed ? el('b', String(effCount(k))) : el('input');
    if (!fixed){ c.type = 'number'; c.min = 1; c.max = 40; c.value = s.count; c.setAttribute('aria-label', 'Questions in ' + k); }
    const m = el('input'); m.type = 'number'; m.min = 1; m.max = 10; m.value = s.marks; m.setAttribute('aria-label', 'Marks each in ' + k);
    const orI = el('input'); orI.type = 'number'; orI.min = 0; orI.max = 10; orI.value = s.or || 0; orI.disabled = k === 'A'; orI.setAttribute('aria-label', 'Questions with OR choice in ' + k);
    const upd = () => { S.secs[k] = {on:fixed ? s.on : on.checked, count:fixed ? s.count : Math.max(1, +c.value || 1), marks:Math.max(1, +m.value || 1), or:k === 'A' ? 0 : Math.max(0, +orI.value || 0)}; saveS(); total(); weightTotal(); if (S.pick === 'blueprint') bpTotal(); renderPaper(); };
    on.onchange = upd; if (!fixed) c.oninput = upd; m.oninput = upd; orI.oninput = upd;
    const have = eligible(k).length, hv = el('span', String(have)); if (!fixed && s.on && have < s.count) hv.style.color = 'var(--red)';
    tr.append(td(on), td(document.createTextNode(`${k} · ${TYPES[k][1]}`)), td(c), td(m), td(orI), td(hv)); tb.append(tr);
  }
  total();
}
$('pickSeg').onclick = e => { const b = e.target.closest('button'), v = b && b.dataset.v; if (!v) return;
  if (v === 'lib'){ go('papers'); const c = $('lbCls'); if (c && !c.value) { c.value = S.cls; renderLib(); } setTimeout(() => hubReveal($('lbCard')).scrollIntoView({behavior:'smooth', block:'start'}), 80); return; }
  S.pick = v; saveS(); fillMake(); };
/* tick all / untick all for folders and chapters */
$('fdAll').onclick = () => { S.fdSel = [...folderList(), ...(bank.some(q => !q.fd) ? [''] : [])].filter(f => bank.some(q => q.cls === S.cls && (q.fd || '') === f)); saveS(); fillMake(); };
$('fdNone').onclick = () => { S.fdSel = []; saveS(); fillMake(); };
$('chAll').onclick = () => { S.chapters = [...new Set(bank.filter(q => q.cls === S.cls && okSt(q) && inFd(q)).map(q => q.ch))]; saveS(); fillMake(); };
$('chNone').onclick = () => { S.chapters = []; saveS(); fillMake(); };
/* ---------- 4-step extras: subject, max marks, difficulty / competency filters, numbering ---------- */
const DIFFS = ['Easy','Medium','Hard'];
function fillStepExtras(){
  const sj = $('mkSubj'); if (!sj.options.length && typeof SUBJ_NAMES !== 'undefined') SUBJ_NAMES.forEach(n => { const o = el('option', n); o.value = n; sj.append(o); });
  if (typeof subjNow === 'function') sj.value = subjNow();
  const pn = $('preset').selectedOptions[0]; $('patName2').textContent = pn ? pn.textContent : '';
  const base = bank.filter(q => q.cls === S.cls && okSt(q) && inFd(q) && inTp(q) && inTag(q) && inPb(q) && inChk(q) && (!S.chapters.length || S.chapters.includes(q.ch)));
  S.dfSel = (S.dfSel || []).filter(d => DIFFS.includes(d));
  const dc = $('dfChips'); dc.textContent = '';
  DIFFS.forEach(d => { const l = el('label'), i = el('input'); i.type = 'checkbox'; i.checked = S.dfSel.includes(d); i.onchange = () => { S.dfSel = i.checked ? [...S.dfSel, d] : S.dfSel.filter(x => x !== d); saveS(); fillMake(); if (mkStep === 2 && S.pick === 'choose') renderChoose(); };
    l.append(i, document.createTextNode(`${LV_STAR[d]} ${lvName(d)} (${base.filter(q => (q.diff || 'Medium') === d).length})`)); dc.append(l); });
  for (const b of $('cpSeg').children) b.classList.toggle('on', b.dataset.v === (S.cpSel || ''));
  for (const b of $('qnSeg').children) b.classList.toggle('on', b.dataset.v === (S.qnFmt || 'n'));
  const left = base.filter(q => inDf(q) && inCp(q)).length; $('fltNote').textContent = `${left} question${left === 1 ? '' : 's'} match the chapters and filters.`;
  mmUpd();
}
function mmUpd(){ if (!$('mmNote')) return; const t = patTarget(), n = Object.keys(TYPES).reduce((a, k) => a + (S.secs[k].on ? S.secs[k].count : 0), 0); $('mmNote').textContent = t ? `${t} marks · ${n} questions (change sections in step 3)` : ''; }
$('cpSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.cpSel = b.dataset.v; saveS(); fillMake(); if (mkStep === 2 && S.pick === 'choose') renderChoose(); };
$('qnSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.qnFmt = b.dataset.v; saveS(); fillStepExtras(); renderPaper(); };
$('mkSubj').onchange = () => { if (typeof setSubject === 'function') setSubject($('mkSubj').value); fillMake(); };
$('brandSet').onclick = () => { go('setup'); setTimeout(() => hubReveal($('inst')).scrollIntoView({block:'start'}), 60); };
/* type-wise count of a list of questions: MCQ 12 · A-R 3 · VSA 5 … */
function typeMix(qs, set){ const TY_LBL = {A:'MCQ', B:'2m', C:'3m', D:'5m', E:'Case'}, n = {}, t = {}; qs.forEach(q => { const k = q.ar ? 'AR' : q.sec; n[k] = (n[k] || 0) + 1; if (set && set.has(q.id)) t[k] = (t[k] || 0) + 1; }); return ['A','AR','B','C','D','E'].filter(k => n[k]).map(k => `${k === 'AR' ? 'A-R' : TY_LBL[k] || k} ${t[k] ? t[k] + '/' : ''}${n[k]}`).join(' · '); }
/* live marks bar at the bottom of Make paper */
function patTarget(){ let t = 0; for (const k in S.secs) if (S.secs[k].on) t += S.secs[k].count * S.secs[k].marks; return t; }
function mkBarUpd(){
  const show = !$('p-make').classList.contains('hide') && !isBook() && (mkStep >= 1 && mkStep <= 3);
  $('mkBar').classList.toggle('hide', !show); document.body.classList.toggle('mkOn', show); if (!show) return;
  let t = 0, n = 0; for (const k in S.secs){ const c = effCount(k); t += c * S.secs[k].marks; n += c; }
  const tg = patTarget(), m = $('mkMarks'), fixed = S.pick !== 'random';
  m.textContent = fixed && tg ? `${t} / ${tg} marks` : `${t} marks`; m.className = !fixed || !tg ? '' : t === tg ? 'ok' : t > tg ? 'over' : '';
  $('mkGo').textContent = mkStep === 3 ? 'Preview →' : 'Next →'; mmUpd();
  $('mkSel').classList.toggle('hide', S.pick !== 'choose'); $('mkSel').textContent = `Selected ${n} ▲`;
  $('mkSub').textContent = `${n} question${n === 1 ? '' : 's'} · ${({random:'Random', choose:'Chosen by you', blueprint:'Blueprint'})[S.pick] || ''}` + (fixed && tg && t !== tg ? (t > tg ? ` · ${t - tg} marks over` : ` · ${tg - t} marks to go`) : '');
}
$('mkGo').onclick = () => { if (mkStep < 3) return mkGoStep(mkStep + 1); $('build').click(); };
/* ---------- MAKE PAPER in 4 steps: Start · 1 Test details · 2 Question selection · 3 Customisation · 4 Preview & export ---------- */
function mkGoStep(n){
  if (n === 4 && !paper){ n = 3; status('Tap “Preview paper” to make the paper first.', true); }
  mkStep = n; $('p-make').dataset.mk = n;
  [...$('mkSteps').children].forEach(b => { const s = +b.dataset.s; b.classList.toggle('on', s === n); b.classList.toggle('done', s > 0 && s < n); b.disabled = s === 4 && !paper; });
  const hd = document.querySelector('header.top'); document.documentElement.style.setProperty('--topH', hd && getComputedStyle(hd).position === 'sticky' ? hd.offsetHeight + 'px' : '0px');
  if (n === 0) renderHub();
  if (n === 2 && S.pick === 'choose' && !isBook()) renderChoose();
  if (n === 3) fillStepExtras();
  if (n === 4){ renderPaper(); fbAgainUpd(); }
  if (n === 0) fbFill();
  window.scrollTo(0, 0); mkBarUpd();
}
$('mkSteps').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) mkGoStep(+b.dataset.s); };
$('p-make').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) mkGoStep(+b.dataset.go); });
$('mkNext1').onclick = () => mkGoStep(2);
$('mkNext2').onclick = () => mkGoStep(3);
/* a new paper always starts clean: no old ticks, no old paper */
function mkNew(mode){
  if (paperUnsaved()) return askExit(() => { paper = null; mkNew(mode); });
  paper = null; cur = 0; Object.assign(S, {chosen:[], bp:{}, chapters:[], fdSel:[], tpSel:[], tagSel:[], cOpen:{}, date:''});
  chooseOnly = false; swIdx = 0; swHist = [];
  if (mode === 'worksheet'){ if (S.preset !== 'ws' && !String(S.preset).startsWith('my:')) applyPreset('ws'); S.title = 'Worksheet'; }
  else if (mode === 'test'){ if (S.preset === 'ws') applyPreset('class20'); S.title = 'Practice Test'; }
  else S.title = 'Question Bank';
  S.mode = mode; if (S.style === 'kcc') S.testName = S.title;
  $('savedNote').textContent = ''; status(''); saveS();
  mkNextStep = 1; go('make');
}
$('mkNewTest').onclick = () => mkNew('test'); $('mkNewWs').onclick = () => mkNew('worksheet'); $('mkNewBook').onclick = () => mkNew('qb');
$('mkAllP').onclick = () => go('papers');
$('mkLib').onclick = () => { go('papers'); const c = $('lbCls'); if (c && !c.value){ c.value = S.cls; renderLib(); } setTimeout(() => hubReveal($('lbCard')).scrollIntoView({behavior:'smooth', block:'start'}), 80); };
function renderHub(){
  const c = $('mkCont'); c.textContent = ''; c.className = '';
  if (paper){
    const rec = paper.pid && papers.find(x => x.id === paper.pid), n = paper.booklet ? paper.n : paper.sets[0].sections.reduce((t, x) => t + x.qs.length, 0);
    c.className = 'mkCont'; c.append(el('div', paperUnsaved() ? '⏳ Paper not saved yet' : '📄 Open paper', 'tag'), el('b', rec ? rec.name : paperName()), el('div', `Class ${S.cls} · ${n} questions${paper.booklet ? '' : ' · ' + paperMarks() + ' marks'}`, 'hint'));
    const bar = el('div', null, 'bar'); bar.append(btnS('Continue →', () => mkGoStep(4), 'main'), ...(paper.booklet ? [] : [btnS('Change questions', () => mkGoStep(2))])); c.append(bar);
  } else if (S.pick === 'choose' && chosenQs().length){
    c.className = 'mkCont'; c.append(el('div', '⏳ Not finished', 'tag'), el('b', `${chosenQs().length} questions ticked`), el('div', `Class ${S.cls}${S.title ? ' · ' + S.title : ''}`, 'hint'));
    const bar = el('div', null, 'bar'); bar.append(btnS('Continue →', () => mkGoStep(2), 'main'), btnS('Discard', () => { S.chosen = []; saveS(); renderHub(); mkBarUpd(); })); c.append(bar);
  }
  const r = $('mkRecent'); r.textContent = ''; const ps = papers.filter(x => !x.arch).slice(0, 6);
  if (!ps.length) r.append(el('p', 'No saved papers yet.', 'hint'));
  ps.forEach(x => { const it = el('div', null, 'item'), top = el('div'); top.append(el('span', x.status === 'draft' ? 'Draft' : 'Generated', 'badge' + (x.status === 'draft' ? ' d' : '')), el('b', x.name));
    it.append(top, el('div', `${new Date(x.date).toLocaleDateString('en-IN', {day:'numeric', month:'short'})} · Class ${x.cls} · ${x.marks} marks · ${x.nq} questions`, 'tag'));
    const b = el('div', null, 'b'); b.append(...(x.paper && x.paper.booklet ? [] : [btnS('✏️ Edit questions', () => openPaper(x, false, 2), 'main')]), btnS('Open', () => openPaper(x, false)), btnS('Copy', () => openPaper(x, true))); it.append(b); r.append(it); });
}
/* "Selected" sheet: every ticked question, section-wise, with ✕ to remove */
let selDirty = false;
function renderSel(){
  const cq = chosenQs(), body = $('selBody'); body.textContent = ''; let t = 0, n = 0;
  cq.forEach(q => t += S.secs[q.sec] ? S.secs[q.sec].marks : 0);
  $('selTitle').textContent = `Selected: ${cq.length} question${cq.length === 1 ? '' : 's'} · ${t} marks`;
  if (!cq.length) body.append(el('p', 'Nothing ticked yet. Open a chapter in step 2 and tick questions.', 'hint'));
  Object.keys(TYPES).forEach(k => { const qs = cq.filter(q => q.sec === k); if (!qs.length) return; const m = S.secs[k].marks;
    body.append(el('h3', `Section ${k} · ${TYPES[k][1]} — ${qs.length} × ${m} = ${qs.length * m} marks`));
    qs.forEach(q => { const r = el('div', null, 'sq'), w = el('div', null, 'tx'); w.append(el('div', `📁 ${q.fd || 'No folder'} · ${q.ch}${q.yr ? ' · ' + q.yr : ''}`, 'src'), elM('div', q.q));
      const x = el('button', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Remove this question'); x.title = 'Remove this question'; x.classList.add('danger');
      x.onclick = () => { setChosen(q, false); saveS(); selDirty = true; renderSel(); chooseCount(); renderSecBody(); };
      r.append(el('span', ++n + '.', 'n'), w, x); body.append(r); }); });
  $('selClear').classList.toggle('hide', !cq.length);
}
function closeSel(){ $('selSheet').classList.add('hide'); if (selDirty && mkStep === 2) renderChoose(); selDirty = false; if (mkStep === 0) renderHub(); }
$('mkSel').onclick = () => { selDirty = false; renderSel(); $('selSheet').classList.remove('hide'); };
$('selClose').onclick = closeSel; $('selDone').onclick = closeSel; $('selSheet').onclick = e => { if (e.target === $('selSheet')) closeSel(); };
$('selClear').onclick = () => { const b = $('selClear'); if (!UI.sure(b, 'Tap again to remove all')) return; const ids = new Set(chosenQs().map(q => q.id)); S.chosen = (S.chosen || []).filter(id => !ids.has(id)); saveS(); selDirty = true; renderSel(); chooseCount(); renderSecBody(); };
/* warn before closing the app with a paper that is not saved */
function paperUnsaved(){ return !!(paper && paper.sets && paper.sets.some(s => s.sections && s.sections.some(x => x.qs && x.qs.length))) && !/^Saved/.test($('savedNote').textContent); }
let exitGo = null;
function askExit(onLeave){ exitGo = onLeave; $('exText').textContent = 'The paper you made has not been saved. If you leave now it will be lost. Save it as a draft in My papers?'; $('exitSheet').classList.remove('hide'); }
$('exStay').onclick = () => { exitGo = null; $('exitSheet').classList.add('hide'); };
$('exLeave').onclick = () => { $('exitSheet').classList.add('hide'); const f = exitGo; exitGo = null; if (f) f(); };
$('exSave').onclick = () => { $('exitSheet').classList.add('hide'); exitGo = null; $('saveDraft').click(); };
window.addEventListener('beforeunload', e => { if (paperUnsaved()){ e.preventDefault(); e.returnValue = ''; } });
let chooseOnly = false, swIdx = 0, swHist = [];
const chOrder = c => { const i = (CHAPTERS[S.cls] || []).indexOf(c); return i < 0 ? 99 : i; };
const fdOrder = f => { const i = folderList().indexOf(f); return i < 0 ? 98 : i; };
function chooseRows(){
  const f = {fd:$('cFd').value, ch:$('cCh').value, sec:$('cSec').value, find:$('cFind').value.trim().toLowerCase()}, set = new Set(S.chosen);
  const fl = folderList(), fo = new Map(fl.map((x, i) => [x, i])), co = new Map((CHAPTERS[S.cls] || []).map((x, i) => [x, i]));
  const F = x => fo.has(x) ? fo.get(x) : 98, Cc = x => co.has(x) ? co.get(x) : 99;
  return bank.filter(q => q.cls === S.cls && usable(q) && (!S.chapters.length || S.chapters.includes(q.ch)) && (!f.fd || (q.fd || '—') === f.fd) && (!f.ch || q.ch === f.ch) && (!f.sec || q.sec === f.sec) && (!f.find || q.q.toLowerCase().includes(f.find)) && (!chooseOnly || set.has(q.id)))
    .sort((x, y) => F(x.fd || '—') - F(y.fd || '—') || Cc(x.ch) - Cc(y.ch) || x.ch.localeCompare(y.ch) || x.sec.localeCompare(y.sec));
}
function setChosen(q, on){ const has = (S.chosen || []).includes(q.id); if (on && !has) S.chosen = (S.chosen || []).concat(q.id); if (!on && has) S.chosen = S.chosen.filter(x => x !== q.id); }
function pickRow(q, set){
  const it = el('label', null, 'item pick' + (set.has(q.id) ? ' picked' : '')), cb = el('input'); cb.type = 'checkbox'; cb.checked = set.has(q.id);
  const box = el('div'), tg = el('div', `Section ${q.sec} · ${LV_STAR[q.diff || 'Medium']} ${lvName(q.diff)}${q.yr ? ' · ' + q.yr : ''}${q.tp ? ' · ' + q.tp : ''}${q.used ? ` · used ${q.used}×` : ''}`, 'tag'), ic = issueIcons(q);
  if (ic){ tg.append(' ', ic); it.classList.add('qbadrow'); } box.append(tg, elM('div', q.q, 'tx'));
  if (q.options){ const o = el('div', null, 'tag'); o.append(...q.options.map((x, i) => { const sp = el('span'); sp.append(`(${'abcd'[i]}) `, mx(x), '   '); return sp; })); box.append(o); }
  if (q.img){ const im = new Image(); im.src = q.img.data; im.alt = 'Figure'; box.append(im); }
  cb.onchange = () => { setChosen(q, cb.checked); it.classList.toggle('picked', cb.checked); saveS(); chooseCount(); renderSecBody(); it.dispatchEvent(new CustomEvent('picked', {bubbles:true})); };
  it.append(cb, box); return it;
}
function renderGroups(rows){
  // folders → chapters; questions are drawn only when a chapter is opened (fast even with thousands of questions)
  const list = $('cList'), byFd = new Map(), narrow = !!($('cFind').value.trim() || $('cCh').value || chooseOnly);
  rows.forEach(q => { const k = q.fd || '—'; if (!byFd.has(k)) byFd.set(k, new Map()); const m = byFd.get(k); if (!m.has(q.ch)) m.set(q.ch, []); m.get(q.ch).push(q); });
  S.cOpen = S.cOpen || {};
  const nTick = qs => { const set = new Set(S.chosen || []); return qs.filter(q => set.has(q.id)).length; };
  byFd.forEach((chs, fd) => {
    const all = [...chs.values()].flat(), d = el('details', null, 'fdgrp'); d.style.cssText = 'border-radius:12px;margin:8px 0;background:var(--panel)';
    const sm = el('summary'); sm.style.cssText = 'padding:12px;cursor:pointer;font-weight:700;font-size:17px';
    const cnt = () => { const t = nTick(all); sm.textContent = `📁 ${fd === '—' ? 'No folder' : fd} · ${all.length} questions${t ? ` · ${t} ticked ✓` : ''}`; };
    cnt(); d.append(sm);
    const body = el('div'); body.style.padding = '0 8px 8px'; d.append(body);
    const fill = () => {
      if (d.dataset.done) return; d.dataset.done = 1;
      chs.forEach((cq, ch) => {
        const key = fd + '|' + ch, cd = el('details'); cd.style.cssText = 'border-top:1px solid var(--line)';
        const cs = el('summary'); cs.style.cssText = 'display:flex;align-items:center;gap:8px;padding:10px 4px;cursor:pointer;list-style:none';
        const lw = el('div', null, 'grow'), lab = el('div', ''), mix = el('div', '', 'tymix'), tb = el('button', 'Tick all', 'small'); lab.style.fontWeight = '600'; lw.append(lab, mix);
        const upd = () => { const t = nTick(cq), set = new Set(S.chosen || []); lab.textContent = `▸ ${ch} (${cq.length})${t ? ` · ${t} ✓` : ''}`; mix.textContent = typeMix(cq, t ? set : null); tb.textContent = t === cq.length ? 'Untick all' : 'Tick all'; };
        upd(); cs.append(lw, tb); cd.append(cs);
        const box = el('div'); cd.append(box); let shown = 0, items = [];
        const more = () => { const set = new Set(S.chosen || []); const part = cq.slice(shown, shown + 60); part.forEach(q => { const it = pickRow(q, set); items.push(it); box.insertBefore(it, mb); }); shown += part.length; mb.classList.toggle('hide', shown >= cq.length); mb.textContent = `Show more (${cq.length - shown} left)`; };
        const mb = el('button', '', 'small full'); box.append(mb); mb.type = 'button'; mb.onclick = more;
        cd.ontoggle = () => { S.cOpen[key] = cd.open; saveS(); if (cd.open && !shown) more(); };
        tb.onclick = e => { e.preventDefault(); e.stopPropagation(); const on = nTick(cq) !== cq.length; cq.forEach(q => setChosen(q, on)); saveS(); items.forEach(it => { it.querySelector('input').checked = on; it.classList.toggle('picked', on); }); upd(); cnt(); chooseCount(); renderSecBody(); };
        cd.addEventListener('picked', () => { upd(); cnt(); });
        if (S.cOpen[key] || (narrow && cq.length <= 60)){ cd.open = true; }
        body.append(cd);
      });
    };
    d.ontoggle = () => { S.cOpen[fd] = d.open; saveS(); if (d.open) fill(); };
    if (S.cOpen[fd] || byFd.size === 1 || narrow){ d.open = true; fill(); }
    list.append(d);
  });
}
/* swipe cards: right = add, left = skip */
function renderSwipe(rows){
  const list = $('cList'), set = new Set(S.chosen);
  if (swIdx >= rows.length){ const d = el('div', null, 'card'); d.style.textAlign = 'center'; d.append(el('h2', '🎉 All cards seen'), el('p', `${rows.filter(q => set.has(q.id)).length} of ${rows.length} added.`, 'hint'), btnS('Start again', () => { swIdx = 0; swHist = []; renderChoose(); }, 'main'), btnS('↶ Undo last', swUndo)); list.append(d); return; }
  const q = rows[swIdx], wrap = el('div'); wrap.style.cssText = 'position:relative;touch-action:pan-y;user-select:none';
  const card = el('div', null, 'card'); card.style.cssText = 'margin:8px 0;min-height:260px;transition:transform .25s,opacity .25s;border-width:2px;' + (set.has(q.id) ? 'border-color:var(--blue)' : '');
  card.append(el('div', `${swIdx + 1} / ${rows.length} · 📁 ${q.fd || 'No folder'} · ${q.ch} · Section ${q.sec} · ${LV_STAR[q.diff || 'Medium']} ${lvName(q.diff)}${q.yr ? ' · ' + q.yr : ''}${q.used ? ` · used ${q.used}×` : ''}${set.has(q.id) ? ' · ✓ added' : ''}`, 'tag'));
  { const ic = issueIcons(q); if (ic){ const r = qIssues(q), w = el('div', [...r.bad.map(x => '⚠ ' + x), ...r.ans.map(x => '✗ ' + x)].join(' · '), 'qissline'); card.append(w); } }
  const tx = elM('div', q.q, 'tx'); tx.style.cssText = 'font-size:17px;margin-top:8px;white-space:pre-wrap'; card.append(tx);
  if (q.img){ const im = new Image(); im.src = q.img.data; im.alt = 'Figure'; im.style.cssText = 'max-width:100%;margin-top:8px'; card.append(im); }
  if (q.options){ const o = el('div'); o.style.cssText = 'display:grid;gap:4px;margin-top:8px'; q.options.forEach((x, i) => { const r = el('div'); r.append(`(${'abcd'[i]}) `, mx(x)); o.append(r); }); card.append(o); }
  const badge = el('div'); badge.style.cssText = 'position:absolute;top:18px;padding:4px 12px;border-radius:8px;font:800 22px "Barlow Condensed",sans-serif;opacity:0;pointer-events:none';
  wrap.append(card, badge); list.append(wrap);
  const bar = el('div', null, 'bar'); bar.style.justifyContent = 'center';
  bar.append(btnS('✗ Skip', () => swGo(rows, -1, card)), btnS('↶ Undo', swUndo), btnS(set.has(q.id) ? '✓ Keep (added)' : '✓ Add', () => swGo(rows, 1, card), 'main'));
  list.append(bar, el('p', 'Swipe right to add, left to skip. Or use the buttons.', 'hint'));
  let x0 = null, dx = 0;
  card.addEventListener('pointerdown', e => { x0 = e.clientX; dx = 0; card.style.transition = 'none'; card.setPointerCapture(e.pointerId); });
  card.addEventListener('pointermove', e => { if (x0 == null) return; dx = e.clientX - x0; card.style.transform = `translateX(${dx}px) rotate(${dx / 25}deg)`; badge.style.opacity = Math.min(1, Math.abs(dx) / 80); badge.textContent = dx > 0 ? '✓ ADD' : '✗ SKIP'; badge.style.background = dx > 0 ? '#2e9e4f' : '#d7263d'; badge.style.color = '#fff'; badge.style.left = dx > 0 ? '18px' : ''; badge.style.right = dx > 0 ? '' : '18px'; });
  const end = () => { if (x0 == null) return; x0 = null; card.style.transition = ''; badge.style.opacity = 0; if (Math.abs(dx) > 80) swGo(rows, dx > 0 ? 1 : -1, card); else card.style.transform = ''; };
  card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);
}
function btnS(t, f, c){ const b = el('button', t, 'small' + (c ? ' ' + c : '')); b.type = 'button'; b.onclick = f; return b; }
function swGo(rows, dir, card){
  const q = rows[swIdx], was = (S.chosen || []).includes(q.id); swHist.push({id:q.id, was});
  if (dir > 0) setChosen(q, true); saveS();
  if (card){ card.style.transform = `translateX(${dir * 120}%) rotate(${dir * 12}deg)`; card.style.opacity = 0; }
  setTimeout(() => { swIdx++; chooseCount(); renderSecBody(); renderChoose(); }, card ? 220 : 0);
}
function swUndo(){ const h = swHist.pop(); if (!h) return; const q = bank.find(x => x.id === h.id); if (q) setChosen(q, h.was); saveS(); swIdx = Math.max(0, swIdx - 1); chooseCount(); renderSecBody(); renderChoose(); }
$('cView').onclick = e => { const v = e.target.dataset.v; if (!v) return; S.cView = v; swIdx = 0; swHist = []; saveS(); renderChoose(); };
$('cFd').onchange = () => { swIdx = 0; renderChoose(); };
function renderChoose(){
  const chs = [...new Set(bank.filter(q => q.cls === S.cls && (!S.chapters.length || S.chapters.includes(q.ch))).map(q => q.ch))].sort(), cc = $('cCh'), keep = cc.value;
  cc.textContent = ''; const a0 = el('option', 'All chapters'); a0.value = ''; cc.append(a0); chs.forEach(c => { const o = el('option', c); o.value = c; cc.append(o); }); cc.value = chs.includes(keep) ? keep : '';
  { const fds = [...new Set(bank.filter(q => q.cls === S.cls && usable(q)).map(q => q.fd || '—'))].sort((a, b) => fdOrder(a) - fdOrder(b)), fc = $('cFd'), kf = fc.value; fc.textContent = ''; const o0 = el('option', 'All folders / books'); o0.value = ''; fc.append(o0); fds.forEach(f => { const o = el('option', f === '—' ? 'No folder' : f); o.value = f; fc.append(o); }); fc.value = fds.includes(kf) ? kf : ''; }
  for (const b of $('cView').children) b.classList.toggle('on', b.dataset.v === (S.cView || 'list'));
  { const tb = $('cTabs'), fc = $('cFd'), base = bank.filter(q => q.cls === S.cls && usable(q)); tb.textContent = '';
    [...fc.options].forEach(o => { const n = o.value ? base.filter(q => (q.fd || '—') === o.value).length : base.length, b = el('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', fc.value === o.value ? 'true' : 'false');
      b.append(o.value ? o.textContent : 'All books', ' ', el('small', `(${n})`)); b.classList.toggle('on', fc.value === o.value);
      b.onclick = () => { fc.value = o.value; swIdx = 0; renderChoose(); b.scrollIntoView({block:'nearest', inline:'center'}); }; tb.append(b); });
    tb.classList.toggle('hide', fc.options.length <= 2); }
  const rows = chooseRows(), list = $('cList'); list.textContent = '';
  if (!rows.length) list.append(el('p', 'No questions here. Change the filters, or add questions in the Question bank.', 'hint'));
  else if (S.cView === 'swipe') renderSwipe(rows); else renderGroups(rows);
  chooseCount();
}
function chooseCount(){ const cq = chosenQs(), cc = $('cCount'); cc.textContent = ''; cc.append(`${cq.length} ticked`); if (cq.length) cc.append(el('div', typeMix(cq), 'tymix')); $('cOnly').textContent = chooseOnly ? 'Show all' : 'Show ticked only'; }
for (const id of ['cCh','cSec']) $(id).onchange = () => { swIdx = 0; renderChoose(); };
$('cFind').oninput = () => { swIdx = 0; renderChoose(); };
$('cOnly').onclick = () => { chooseOnly = !chooseOnly; renderChoose(); };
$('cClear').onclick = () => { const b = $('cClear'); if (!UI.sure(b, 'Tap again')) return; S.chosen = []; saveS(); renderChoose(); renderSecBody(); };
function renderBp(){
  const t = $('bpTable'); t.textContent = ''; const keys = Object.keys(TYPES);
  const hr = el('tr'); hr.append(el('th', 'Chapter')); keys.forEach(k => hr.append(el('th', `${k} (${S.secs[k].marks}m)`))); t.append(hr);
  chaptersInUse().forEach(c => {
    const tr = el('tr'); tr.append(el('td', c)); S.bp[c] = S.bp[c] || {};
    keys.forEach(k => {
      const td = el('td'), i = el('input'), have = bank.filter(q => q.cls === S.cls && usable(q) && q.ch === c && q.sec === k).length;
      i.type = 'number'; i.min = 0; i.max = 40; i.value = S.bp[c][k] || ''; i.placeholder = '0'; i.setAttribute('aria-label', `${c}, section ${k}`);
      const hv = el('span', `(${have})`, 'have');
      i.oninput = () => { S.bp[c][k] = Math.max(0, +i.value || 0); saveS(); hv.style.color = S.bp[c][k] > have ? 'var(--red)' : ''; bpTotal(); renderSecBody(); };
      if ((+S.bp[c][k] || 0) > have) hv.style.color = 'var(--red)';
      td.append(i, hv); tr.append(td);
    });
    t.append(tr);
  });
  if (!chaptersInUse().length){ const tr = el('tr'); tr.append(el('td', 'No chapters with questions for this class yet.')); t.append(tr); }
  bpTotal();
}
function bpTotal(){ const keys = Object.keys(TYPES), n = keys.reduce((a, k) => a + effCount(k), 0), m = keys.reduce((a, k) => a + effCount(k) * S.secs[k].marks, 0); $('bpTotal').textContent = `${n} questions · ${m} marks`; }
$('bpClear').onclick = () => { const b = $('bpClear'); if (!UI.sure(b, 'Tap again')) return; S.bp = {}; saveS(); renderBp(); renderSecBody(); };
function weightTotal(){ const sum = chaptersInUse().reduce((t, c) => t + (+S.weights.map[c] || 0), 0), tot = total(); $('wTotal').textContent = `Chapters add up to ${sum} of ${tot} marks` + (sum === tot ? ' ✓' : ''); $('wTotal').style.color = sum === tot ? '' : 'var(--red)'; }
for (const id of ['time','title','date']) $(id).addEventListener('input', () => { S[id] = $(id).value; if (id === 'title' && S.style === 'kcc'){ S.testName = S.title; $('testName').value = S.title; } saveS(); renderPaper(); });
$('cls').onchange = () => { S.cls = $('cls').value; S.chapters = []; saveS(); fillMake(); };
$('pbSel').onchange = () => { S.pb = $('pbSel').value; saveS(); fillMake(); };
$('showMarks').onchange = () => { S.showMarks = $('showMarks').checked; saveS(); renderPaper(); };
$('setMode').onchange = () => { S.setMode = $('setMode').value; saveS(); };
$('preset').onchange = () => { applyPreset($('preset').value); S.wAutoOff = false; cbseAutoOn(); saveS(); fillMake(); };
$('modeSeg').onclick = e => { if (!e.target.dataset.v) return; const was = isBook(); S.mode = e.target.dataset.v; if (was !== isBook()){ paper = null; renderPaper(); } if (isBook()){ const auto = t => !t || /^(Class Test|Test|Question Bank|Revision Booklet|Practice|Homework|Revision|Classwork|Remedial)\b/i.test(t) || /Worksheet/i.test(t); if (auto(S.title)) S.title = `${BOOK_NAME[S.mode]} – Class ${S.cls}`; if (auto(S.testName)) S.testName = BOOK_NAME[S.mode]; } if (S.mode === 'worksheet' && (S.space || 'none') === 'none') S.space = 'medium'; if (S.mode === 'test' && S.space === 'medium' && !S.spaceSetByUser) S.space = 'none'; saveS(); fillMake(); };
$('setsSeg').onclick = e => { if (!e.target.dataset.v) return; S.sets = +e.target.dataset.v; saveS(); fillMake(); };
$('colsSeg').onclick = e => { if (!e.target.dataset.v) return; S.cols = +e.target.dataset.v; saveS(); fillMake(); };
for (const id of ['bkGroup','bkMax','bkAns']) $(id).onchange = () => { S[id] = id === 'bkMax' ? +$(id).value : $(id).value; saveS(); if (paper && paper.booklet) status('Press the Make button again to apply.'); };
for (const id of ['bkSol','bkTags']) $(id).onchange = () => { S[id] = $(id).checked; saveS(); if (paper && paper.booklet) renderPaper(); };
$('font').onchange = () => { S.font = $('font').value; saveS(); };
$('mathSame').onchange = () => { S.mathSame = $('mathSame').checked; saveS(); renderPaper(); };
$('fsz').onchange = () => { S.fsz = +$('fsz').value; saveS(); };
$('margin').onchange = () => { S.margin = $('margin').value; saveS(); };
function fillNotesCh(){ const sel = $('ntCh'), keep = sel.value, chs = [...new Set([...(S.chapters.length ? S.chapters : []), ...(CHAPTERS[S.cls] || []), ...bank.filter(q => q.cls === S.cls).map(q => q.ch)])]; sel.textContent = ''; chs.forEach(c => { const o = el('option', c + (notes[`${S.cls}|${c}`] ? ' ✓' : '')); o.value = c; sel.append(o); }); sel.value = chs.includes(keep) ? keep : (S.chapters[0] || chs[0] || ''); $('ntText').value = notes[`${S.cls}|${sel.value}`] || ''; }
$('ntCh').onchange = () => { $('ntText').value = notes[`${S.cls}|${$('ntCh').value}`] || ''; $('ntStatus').textContent = ''; };
$('ntText').addEventListener('input', () => { const k = `${S.cls}|${$('ntCh').value}`; if ($('ntText').value.trim()) notes[k] = $('ntText').value; else delete notes[k]; saveNotes(); $('ntStatus').textContent = 'Saved ✓'; });
$('spSeg').onclick = e => { if (!e.target.dataset.v) return; S.space = e.target.dataset.v; S.spaceSetByUser = true; saveS(); fillMake(); };
$('spStyle').onclick = e => { if (!e.target.dataset.v) return; S.spStyle = e.target.dataset.v; saveS(); fillMake(); };
$('wsType').onchange = () => {
  const old = S.wsType || 'Practice'; S.wsType = $('wsType').value;
  const auto = t => !t || /^(Class Test|Test|Practice|Homework|Revision|Classwork|Remedial)\b/i.test(t) || /Worksheet/i.test(t);
  if (auto(S.title)) S.title = `${S.wsType} Worksheet – ${chapterName()}`;
  if (auto(S.testName)) S.testName = `${S.wsType} Worksheet`;
  saveS(); fillMake();
};
$('wsSize').onclick = e => {
  const n = +e.target.dataset.v; if (!n) return;
  if (S.pick !== 'random'){ S.pick = 'random'; }
  const W8 = {A:4, B:2, C:2, D:1, E:1}, keys = Object.keys(TYPES).filter(k => S.secs[k].on);
  if (!keys.length) keys.push('A','B','C');
  const tw = keys.reduce((t, k) => t + W8[k], 0); let left = n;
  keys.forEach((k, i) => { const c = i === keys.length - 1 ? left : Math.max(1, Math.round(n * W8[k] / tw)); S.secs[k] = {...S.secs[k], on:true, count:Math.max(1, Math.min(c, left - (keys.length - 1 - i)))}; left -= S.secs[k].count; });
  if (S.space === 'none' || !S.space) S.space = 'medium';
  saveS(); fillMake(); status(`Worksheet set to ${n} questions: ` + keys.map(k => `${k} ${S.secs[k].count}`).join(', ') + '. Tap “Next” to go on.');
};
$('bwSeg').onclick = e => { if (!e.target.dataset.v) return; S.bw = e.target.dataset.v === '1'; saveS(); fillMake(); };
$('fmtSeg').onclick = e => { if (!e.target.dataset.v) return; S.fmt = e.target.dataset.v; saveS(); fillMake(); status(S.fmt === 'pdf' ? 'PDF: the Download buttons open the print screen. Choose “Save as PDF” there.' : S.fmt === 'png' ? 'Image: every A4 page becomes a PNG picture. Download one page, or share all on WhatsApp.' : 'Word: the Download buttons save a .docx file.'); };
$('avoid').onchange = () => { S.avoid = $('avoid').checked; saveS(); };
$('onlyChk').onchange = () => { S.onlyChk = $('onlyChk').checked; saveS(); fillMake(); status(S.onlyChk ? `Only checked ✓ questions will be used (${bank.filter(q => q.cls === S.cls && q.chk && okSt(q)).length} in Class ${S.cls}).` : 'All approved questions will be used.'); };
/* difficulty mix: one tap presets (Balanced / Easy-heavy / Tough) or your own % */
function MIXP(){ return {'30-50-20':[30, 50, 20], '50-40-10':[50, 40, 10], '20-50-30':[20, 50, 30]}; }
function mixMode(){ if (!S.mix.on) return 'off'; const k = `${S.mix.e}-${S.mix.m}-${S.mix.h}`; return MIXP()[k] && !S.mix.custom ? k : 'custom'; }
function fillMix(){
  const md = mixMode(); for (const b of $('mixSeg').children) b.classList.toggle('on', b.dataset.v === md);
  $('mixRow').classList.toggle('hide', md !== 'custom'); $('mixE').value = S.mix.e; $('mixM').value = S.mix.m; $('mixH').value = S.mix.h;
  const pool = bank.filter(q => q.cls === S.cls && usable(q)), c = {Easy:0, Medium:0, Hard:0}; pool.forEach(q => c[q.diff || 'Medium'] = (c[q.diff || 'Medium'] || 0) + 1);
  const tot = (S.mix.e + S.mix.m + S.mix.h) || 1, sum = S.mix.e + S.mix.m + S.mix.h;
  $('mixNote').textContent = (S.mix.on ? `Paper will have about ${Math.round(S.mix.e * 100 / tot)}% easy, ${Math.round(S.mix.m * 100 / tot)}% moderate, ${Math.round(S.mix.h * 100 / tot)}% difficult questions${md === 'custom' && sum !== 100 ? ` (your numbers add up to ${sum}, so they are scaled to 100%)` : ''}. ` : 'Questions of any level. ')
    + `Bank has ★ ${c.Easy} easy · ★★ ${c.Medium} moderate · ★★★ ${c.Hard} difficult.`;
}
$('mixSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; const v = b.dataset.v;
  if (v === 'off') S.mix.on = false; else if (v === 'custom'){ S.mix.on = true; S.mix.custom = true; } else { const [a, m, h] = MIXP()[v]; Object.assign(S.mix, {on:true, e:a, m, h, custom:false}); }
  saveS(); fillMix(); if (v === 'custom') $('mixE').focus(); };
for (const [id, k] of [['mixE','e'],['mixM','m'],['mixH','h']]) $(id).oninput = () => { S.mix[k] = Math.max(0, Math.min(100, +$(id).value || 0)); S.mix.custom = true; saveS(); fillMix(); };
$('mkSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.showMarks = b.dataset.v !== 'none'; S.mkSkip1 = b.dataset.v === 'skip1'; saveS(); fillMake(); renderPaper(); };
$('bdSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.border = b.dataset.v; saveS(); fillMake(); renderPaper(); };
$('wmOn').onchange = () => { S.wmOn = $('wmOn').checked; saveS(); };
$('lvIcon').onchange = () => { S.lvIcon = $('lvIcon').checked; saveS(); renderPaper(); };
$('wOn').onchange = () => { S.weights.on = $('wOn').checked; if (!S.weights.on && S.preset === 'board') S.wAutoOff = true; if (S.weights.on) S.wAutoOff = false; saveS(); fillMake(); };
// CBSE unit-wise weightage (80-mark board paper). Unit marks are shared equally by the chapters in use, then scaled to the paper total.
const CBSE_UNITS = {
  IX:[[10,['Number Systems']],[20,['Polynomials','Linear Equations in Two Variables']],[4,['Coordinate Geometry']],[27,["Introduction to Euclid's Geometry",'Lines and Angles','Triangles','Quadrilaterals','Circles']],[13,["Heron's Formula",'Surface Areas and Volumes']],[6,['Statistics']]],
  X:[[6,['Real Numbers']],[20,['Polynomials','Pair of Linear Equations in Two Variables','Quadratic Equations','Arithmetic Progressions']],[6,['Coordinate Geometry']],[15,['Triangles','Circles']],[12,['Introduction to Trigonometry','Some Applications of Trigonometry']],[10,['Areas Related to Circles','Surface Areas and Volumes']],[11,['Statistics','Probability']]],
  XI:[[23,['Sets','Relations and Functions','Trigonometric Functions']],[25,['Complex Numbers and Quadratic Equations','Linear Inequalities','Permutations and Combinations','Binomial Theorem','Sequences and Series']],[12,['Straight Lines','Conic Sections','Introduction to Three Dimensional Geometry']],[8,['Limits and Derivatives']],[12,['Statistics','Probability']]],
  XII:[[8,['Relations and Functions','Inverse Trigonometric Functions']],[10,['Matrices','Determinants']],[35,['Continuity and Differentiability','Application of Derivatives','Integrals','Application of Integrals','Differential Equations']],[14,['Vector Algebra','Three Dimensional Geometry']],[5,['Linear Programming']],[8,['Probability']]]
};
// CBSE weightage as marks per chapter for the chapters in use (scaled to the paper total). null when it cannot be worked out.
function cbseWeightMap(){
  const units = CBSE_UNITS[S.cls], chs = chaptersInUse(), tot = total();
  if (!units || !chs.length || !tot) return null;
  const norm = t => (t || '').toLowerCase().replace(/[^a-z]/g, ''), raw = {}; let sum = 0;
  units.forEach(([m, list]) => { const mine = chs.filter(c => list.some(x => norm(x) === norm(c))); mine.forEach(c => { raw[c] = m / mine.length; sum += m / mine.length; }); });
  if (!sum) return {map:null, miss:chs, tot};
  const parts = chs.map(c => { const v = (raw[c] || 0) * tot / sum; return {c, v, f:Math.floor(v)}; });
  let left = tot - parts.reduce((t, x) => t + x.f, 0);
  parts.slice().sort((x, y) => (y.v - y.f) - (x.v - x.f)).forEach(x => { if (left > 0 && x.v > 0){ x.f++; left--; } });
  const map = {}; parts.forEach(x => map[x.c] = x.f);
  return {map, miss:chs.filter(c => !raw[c]), tot};
}
$('wCbse').onclick = () => {
  if (!CBSE_UNITS[S.cls]) return status('CBSE weightage is set for Classes IX–XII only.', true);
  const r = cbseWeightMap(); if (!r) return;
  if (!r.map) return status('None of the chosen chapters match the CBSE chapter names.', true);
  Object.assign(S.weights.map, r.map); saveS(); fillMake();
  status('Chapter marks filled as per CBSE unit weightage' + (r.tot !== 80 ? `, scaled to ${r.tot} marks` : '') + '.' + (r.miss.length ? ' Not in CBSE list (0 marks): ' + r.miss.join(', ') + '.' : ''), r.miss.length > 0);
};
/* v72: a Board-pattern paper uses CBSE chapter weightage by itself, so no chapter is left out or over-used.
   The teacher can still change the marks per chapter, or untick “Chapter weightage” (then it stays off for this pattern). */
function cbseAutoOn(){
  if (S.preset !== 'board' || S.pick !== 'random' || isBook() || !CBSE_UNITS[S.cls] || S.wAutoOff) return false;
  const r = cbseWeightMap(); if (!r || !r.map) return false;
  const sum = chaptersInUse().reduce((t, c) => t + (+S.weights.map[c] || 0), 0);
  if (S.weights.on && sum === r.tot) return false;   // already set (by the teacher or earlier)
  S.weights.on = true; Object.assign(S.weights.map, r.map); saveS(); return true;
}
function wAutoNote(){ const n = $('wAutoNote'); if (!n) return; const on = S.preset === 'board' && S.pick === 'random' && !S.wAutoOff && !!CBSE_UNITS[S.cls];
  n.classList.toggle('hide', !on); n.textContent = on ? 'Board pattern: CBSE chapter weightage is used automatically (marks per chapter as CBSE gives them).' : ''; }
$('wEqual').onclick = () => {
  const chs = chaptersInUse(), tot = total(); if (!chs.length) return;
  const base = Math.floor(tot / chs.length); let extra = tot - base * chs.length;
  chs.forEach(c => { S.weights.map[c] = base + (extra-- > 0 ? 1 : 0); }); saveS(); fillMake();
};
$('instrOn').onchange = () => { S.instrOn = $('instrOn').checked; saveS(); fillMake(); };
$('instr').oninput = () => { S.instr = $('instr').value; saveS(); renderPaper(); };
$('style').onchange = () => { S.style = $('style').value; if (S.style === 'kcc'){ S.cols = 2; S.instrOn = true; } if (S.style === 'board'){ S.cols = 1; S.instrOn = true; S.arCodes = true; S.margin = 'narrow'; } saveS(); fillMake(); };
$('subCode').addEventListener('input', () => { S.subCode = $('subCode').value.trim(); saveS(); });
$('rollBox').onchange = () => { S.rollBox = $('rollBox').checked; saveS(); };
for (const id of ['testName','testNo','chNo','chName','topics']) $(id).addEventListener('input', () => { S[id] = $(id).value; if (id === 'testName'){ S.title = S.testName; $('title').value = S.title; } saveS(); renderPaper(); });
$('coverOn').onchange = () => { S.coverOn = $('coverOn').checked; saveS(); renderPaper(); };
$('arOnce').onchange = () => { S.arCodes = $('arOnce').checked; saveS(); renderPaper(); };
$('keepQ').onchange = () => { S.keepQ = $('keepQ').checked; saveS(); };
$('patSave').onclick = () => { $('patNameRow').classList.toggle('hide'); $('patName').value = S.title || ''; $('patName').focus(); };
$('patOk').onclick = () => {
  const name = $('patName').value.trim(); if (!name) return $('patName').focus();
  const id = uid(); S.myPats = (S.myPats || []).concat({id, name, mode:S.mode, time:S.time, secs:clone(S.secs), cols:S.cols, instrOn:S.instrOn, instr:S.instr, mix:clone(S.mix), showMarks:S.showMarks, title:S.title});
  S.preset = 'my:' + id; saveS(); $('patNameRow').classList.add('hide'); fillMake(); status(`Pattern “${name}” saved. Pick it any time from the pattern list.`);
};
$('patDel').onclick = () => {
  const b = $('patDel'); if (!UI.sure(b, 'Tap again to delete')) return;
  S.myPats = (S.myPats || []).filter(x => 'my:' + x.id !== S.preset); S.preset = 'class20'; saveS(); fillMake();
};
function autoInstr(){
  const list = paper ? paper.sets[0].sections.map(x => ({k:x.key, c:x.qs.length, m:x.marks})) : Object.keys(TYPES).filter(k => S.secs[k].on && S.secs[k].count).map(k => ({k, c:S.secs[k].count, m:S.secs[k].marks}));
  const secs = list.map(x => x.k), n = list.reduce((t, x) => t + x.c, 0);
  const lines = [`This question paper contains ${n} questions in ${secs.length} section${secs.length > 1 ? 's' : ''}${secs.length > 1 ? ' (' + secs.join(', ') + ')' : ''}. All questions are compulsory.`];
  list.forEach(x => lines.push(`Section ${x.k} has ${x.c} ${x.c === 1 ? TYPES[x.k][0].replace(/Questions$/, 'Question') : TYPES[x.k][0]} of ${x.m} mark${x.m > 1 ? 's' : ''} each.`));
  if (secs.some(k => k !== 'A')) lines.push('Internal choice is given in some questions.');
  lines.push('Draw neat figures wherever required. Use of calculator is not allowed.');
  return lines.map((l, i) => `${i + 1}. ${l}`).join('\n');
}
const instrText = () => S.instrOn ? (S.instr.trim() || (S.style === 'kcc' ? 'All questions are compulsory.\n' + (S.showMarks && S.mode === 'test' ? (S.mkSkip1 ? (paper && paper.sets && paper.sets[0] && paper.sets[0].sections.length && paper.sets[0].sections.every(x => x.marks === 1) ? 'Each question carries 1 mark.' : 'Marks are given in each section heading and against questions of more than 1 mark.') : 'Marks are indicated against each question.') : 'Read each question carefully.') : S.style === 'board' ? boardInstr() : autoInstr())) + (S.lvIcon ? '\nDifficulty: ★ Easy   ★★ Moderate   ★★★ Difficult' : '') : '';

function shuffle(a){ for (let i = a.length-1; i > 0; i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; }
function arrange(list){ return shuffle(list.filter(q => !q.ar)).concat(list.filter(q => q.ar)); }
// One picker for everything: must-use first, then chapter weightage, fresh questions and difficulty mix.
function pickSet(secs, exclude, usePicks){
  const sel = {}, taken = new Set(exclude), takenK = new Set(bank.filter(q => taken.has(q.id)).map(qKey)); secs.forEach(s => sel[s.key] = []);
  const take = q => { taken.add(q.id); takenK.add(qKey(q)); };
  if (usePicks) secs.forEach(s => eligible(s.key).filter(q => S.picks.includes(q.id) && !taken.has(q.id) && !takenK.has(qKey(q))).slice(0, s.count).forEach(q => { sel[s.key].push(q); take(q); }));
  let deficit = null;
  if (S.weights.on){ deficit = {}; chaptersInUse().forEach(c => deficit[c] = +S.weights.map[c] || 0); secs.forEach(s => sel[s.key].forEach(q => { if (q.ch in deficit) deficit[q.ch] -= s.marks; })); }
  for (const s of secs.slice().sort((a, b) => b.marks - a.marks)){
    const need = s.count - sel[s.key].length; if (need <= 0) continue;
    let wants = [];
    if (S.mix.on){
      const tot = (S.mix.e + S.mix.m + S.mix.h) || 1, cnt = {Easy:Math.round(s.count * S.mix.e / tot), Hard:Math.round(s.count * S.mix.h / tot)};
      cnt.Medium = Math.max(0, s.count - cnt.Easy - cnt.Hard);
      sel[s.key].forEach(q => cnt[q.diff || 'Medium']--);
      for (const k in cnt) for (let i = 0; i < cnt[k]; i++) wants.push(k);
      shuffle(wants);
    }
    for (let i = 0; i < need; i++){
      const pool = eligible(s.key).filter(q => !taken.has(q.id) && !takenK.has(qKey(q))); if (!pool.length) break;
      const want = wants[i]; let best = null, bestSc = Infinity;
      for (const q of pool){
        let sc = Math.random() + (qHurt(q) ? 500 : 0);   // corrupted / wrong-answer questions only when nothing else is left
        if (want && (q.diff || 'Medium') !== want) sc += 5;
        if (S.avoid) sc += Math.min(q.used || 0, 5) * 4;
        if (fbFresh && fbFresh.has(q.id)) sc += 6;   // v75: full board paper → questions not in the last papers first
        if (deficit){ const d = q.ch in deficit ? deficit[q.ch] : -50; sc += d > 0 ? -Math.min(d, 30) * 0.6 : 12 + Math.min(-d, 30) * 0.5; }
        if (sc < bestSc){ bestSc = sc; best = q; }
      }
      sel[s.key].push(best); take(best); if (deficit && best.ch in deficit) deficit[best.ch] -= s.marks;
    }
  }
  return sel;
}
function shuffledCopy(set, label){
  return {label, sections:set.sections.map(sec => ({...sec, qs:arrange(sec.qs.map(q => {
    const c = clone(q); if (c.options && !c.ar){ const right = c.options[c.correct]; shuffle(c.options); c.correct = c.options.indexOf(right); } return c;
  }))}))};
}
// Sets that really match: for each place in Set A, pick a different question with the same chapter, marks (section) and level
function matchScore(q, t){ let sc = Math.random() * 0.5 + (qHurt(q) ? 500 : 0);
  if (!!q.ar !== !!t.ar) sc += 1000; if (!!q.options !== !!t.options) sc += 200;
  if ((q.ch || '') !== (t.ch || '')) sc += 100; if ((q.diff || 'Medium') !== (t.diff || 'Medium')) sc += 30;
  if (q.tp && t.tp && q.tp === t.tp) sc -= 2; if (S.avoid) sc += Math.min(q.used || 0, 5) * 0.8; return sc; }
function bestMatch(pool, t){ let best = null, bs = Infinity; for (const q of pool){ const sc = matchScore(q, t); if (sc < bs){ bs = sc; best = q; } } return best; }
function matchSet(base, label, taken, warn){
  const set = {label, sections:[]};
  base.sections.forEach(bs => {
    const qs = [], here = new Set(), hereK = new Set();
    bs.qs.forEach((t, j) => {
      let pool = eligible(bs.key).filter(q => !taken.has(q.id) && !here.has(q.id) && q.id !== t.id && !hereK.has(qKey(q)) && qKey(q) !== qKey(t)), q = bestMatch(pool, t);
      if (!q){ pool = eligible(bs.key).filter(x => !here.has(x.id) && x.id !== t.id && !hereK.has(qKey(x))); q = bestMatch(pool, t); if (q) warn.push(`${label} reuses some Section ${bs.key} questions`); }
      if (!q){ warn.push(`${label}: Section ${bs.key} has no other question for Q${j + 1}`); q = t; }
      else if ((q.ch || '') !== (t.ch || '') || (q.diff || 'Medium') !== (t.diff || 'Medium')) warn.push(`${label} could not match every chapter / level (add more questions of those chapters)`);
      qs.push(clone(q)); here.add(q.id); hereK.add(qKey(q)); taken.add(q.id);
    });
    set.sections.push({key:bs.key, marks:bs.marks, qs:qs.filter(q => !q.ar).concat(qs.filter(q => q.ar))});
  });
  return set;
}
function scoreQ(q, want){ let sc = Math.random() + (qHurt(q) ? 500 : 0); if (want && (q.diff || 'Medium') !== want) sc += 5; if (S.avoid) sc += Math.min(q.used || 0, 5) * 4; return sc; }
function mixWants(n){ if (!S.mix.on) return []; const tot = (S.mix.e + S.mix.m + S.mix.h) || 1, cnt = {Easy:Math.round(n * S.mix.e / tot), Hard:Math.round(n * S.mix.h / tot)}; cnt.Medium = Math.max(0, n - cnt.Easy - cnt.Hard); const w = []; for (const k in cnt) for (let i = 0; i < cnt[k]; i++) w.push(k); return shuffle(w); }
function pickBlueprint(secs, exclude){
  const sel = {}, taken = new Set(exclude), takenK = new Set(bank.filter(q => taken.has(q.id)).map(qKey));
  for (const s of secs){
    sel[s.key] = []; const wants = mixWants(s.count); let wi = 0;
    for (const c of chaptersInUse()){
      const n = +((S.bp[c] || {})[s.key]) || 0;
      for (let i = 0; i < n; i++){
        const pool = eligible(s.key).filter(q => q.ch === c && !taken.has(q.id) && !takenK.has(qKey(q))); if (!pool.length) break;
        const want = wants[wi++]; let best = pool[0], bs = Infinity; pool.forEach(q => { const sc = scoreQ(q, want); if (sc < bs){ bs = sc; best = q; } });
        sel[s.key].push(best); taken.add(best.id); takenK.add(qKey(best));
      }
    }
  }
  return sel;
}
$('build').onclick = () => {
  if (isBook()){ $('savedNote').textContent = ''; return buildBooklet(); }
  const autoW = cbseAutoOn();   // v72: board pattern → CBSE chapter weightage
  const secs = Object.keys(TYPES).map(k => ({key:k, count:effCount(k), marks:S.secs[k].marks})).filter(s => s.count > 0);
  if (!secs.length) return status(S.pick === 'choose' ? 'Tick some questions first.' : S.pick === 'blueprint' ? 'Type some numbers in the blueprint first.' : 'Turn on at least one section.', true);
  const warn = [], pid = paper && paper.pid; paper = {sets:[]}; if (pid) paper.pid = pid; cur = 0; $('savedNote').textContent = '';
  const inPaper = new Set();
  if (S.pick === 'choose' && S.setMode === 'different' && S.sets > 1) warn.push('With “Choose myself”, the extra sets use the same questions shuffled');
  for (let i = 0; i < S.sets; i++){
    if (i > 0 && (S.setMode === 'shuffle' || S.pick === 'choose')){ paper.sets.push(shuffledCopy(paper.sets[0], SETS[i])); continue; }
    if (S.pick === 'choose'){ const cq = chosenQs(); paper.sets.push({label:SETS[i], sections:secs.map(s => ({key:s.key, marks:s.marks, qs:(x => x.filter(q => !q.ar).concat(x.filter(q => q.ar)))(cq.filter(q => q.sec === s.key)).map(clone)}))}); continue; }
    if (i > 0 && paper.sets[0]){ const ms = matchSet(paper.sets[0], SETS[i], inPaper, warn); paper.sets.push(ms); continue; }
    const sel = S.pick === 'blueprint' ? pickBlueprint(secs, inPaper) : pickSet(secs, inPaper, i === 0), set = {label:SETS[i], sections:[]};
    for (const s of secs){
      let qs = sel[s.key];
      if (qs.length < s.count && i > 0){
        const more = shuffle(eligible(s.key).filter(q => !qs.includes(q))).slice(0, s.count - qs.length);
        if (more.length){ qs = qs.concat(more); warn.push(`${SETS[i]} reuses some Section ${s.key} questions`); }
      }
      if (qs.length < s.count) warn.push(`Section ${s.key}: only ${qs.length} of ${s.count} found`);
      qs.forEach(q => inPaper.add(q.id));
      if (qs.length) set.sections.push({key:s.key, marks:s.marks, qs:arrange(qs.map(clone))});
    }
    paper.sets.push(set);
  }
  // internal choice: give k questions of a section an OR partner from the same chapter (same topic first)
  const usedAlt = new Set(paper.sets.flatMap(st => st.sections.flatMap(x => x.qs.flatMap(q => [q.id, q.alt && q.alt.id].filter(Boolean)))));
  paper.sets.forEach((st, si) => {
    if (si > 0 && (S.setMode === 'shuffle' || S.pick === 'choose')) return;
    st.sections.forEach(sec => {
      const want = (S.secs[sec.key] && S.secs[sec.key].or) || 0, have = sec.qs.filter(q => q.alt && q.alt.q).length;
      let need = Math.min(want, sec.qs.length) - have; if (need <= 0 || sec.key === 'A') return;
      const cands = sec.qs.filter(q => !(q.alt && q.alt.q) && !q.options), step = cands.length / need;
      const pickIdx = [...new Set(Array.from({length:need}, (_, i) => Math.min(cands.length - 1, Math.floor(cands.length - 1 - i * step))))];
      pickIdx.forEach(i => {
        const q = cands[i]; if (!q) return;
        const pool = shuffle(eligible(sec.key).filter(c => !usedAlt.has(c.id) && !c.img && !(c.alt && c.alt.q)));   // v75: a different OR partner each time
        if (fbFresh) pool.sort((a, b) => fbFresh.has(a.id) - fbFresh.has(b.id));
        const best = pool.find(c => c.ch === q.ch && c.tp && c.tp === q.tp) || pool.find(c => c.ch === q.ch) || pool[0];
        if (!best){ warn.push(`Not enough Section ${sec.key} questions for all OR choices`); return; }
        q.alt = {q:best.q, answer:best.answer || '', solution:best.solution || '', id:best.id}; usedAlt.add(best.id);
      });
    });
  });
  if (S.setMode === 'shuffle' || S.pick === 'choose') for (let i = 1; i < paper.sets.length; i++) paper.sets[i] = shuffledCopy(paper.sets[0], SETS[i]);
  let info = '';
  if (S.weights.on && S.pick === 'random'){
    const got = {}; paper.sets[0].sections.forEach(sec => sec.qs.forEach(q => got[q.ch] = (got[q.ch] || 0) + sec.marks));
    info = (autoW ? ' CBSE chapter weightage used (board pattern).' : '') + ' Chapter marks (Set A): ' + chaptersInUse().filter(c => (+S.weights.map[c] || 0) || got[c]).map(c => `${c} ${got[c] || 0}/${+S.weights.map[c] || 0}`).join(', ') + '.';
  }
  { // v74: a question that is in the paper twice (e.g. a PDF that repeats it) is replaced by another one from the bank at once
    let rep = 0, gone = 0; auditPaper().R.filter(x => x.fix && /same question twice/.test(x.t)).forEach(x => { const r = x.fix.run(); rep += r.rep; gone += r.gone; });
    if (rep || gone) info += ` ${rep + gone} repeated question${rep + gone > 1 ? 's were' : ' was'} found: ${rep} replaced with other bank questions${gone ? `, ${gone} removed (no other question left)` : ''}.`; }
  builtSig = buildSig(); mkGoStep(4);
  status((warn.length ? [...new Set(warn)].join(' · ') + '. Add more questions to the bank for a full paper.' : 'Paper ready. Swap any question you don’t like, then download.') + info, warn.length > 0);
};
/* what the questions depend on; layout / numbering / branding changes do not re-pick questions */
let builtSig = null;
const SIG = ['mode','cls','pb','chapters','fdSel','tpSel','tagSel','dfSel','cpSel','onlyChk','pick','chosen','bp','secs','sets','setMode','mix','weights','avoid','bkGroup','bkMax','bkAns','bkSol','bkTags','subj'];
const buildSig = () => JSON.stringify(SIG.map(k => S[k] === undefined ? null : S[k]));
const buildPaper = $('build').onclick;
$('build').onclick = () => {
  if (paper && builtSig && builtSig === buildSig()) return mkGoStep(4);
  if (paper && paper.sets && builtSig && !isBook()) status('Questions or sections changed, so the paper was made again.');
  buildPaper();
};
/* v75: one tap → a complete 80-mark CBSE board paper (Sections A–E, OR choices, CBSE chapter weightage, balanced levels).
   Every tap makes a new paper: questions used in the last full papers of that class are taken only when nothing else is left. */
function fbCls(){ return fbClsPick || (CBSE_UNITS[S.cls] ? S.cls : 'X'); }
function fbFill(){
  const seg = $('fbCls'); if (!seg) return; const c = fbCls();
  seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === c));
  const n = bank.filter(q => q.cls === c && usable(q)).length, h = $('fbHint');
  if (h) h.textContent = n ? `Class ${c}: ${n} questions in your bank. CBSE pattern A–E, OR choices, chapter weightage. New questions on every tap.` : `Class ${c}: no questions in your bank yet.`;
  $('mkFullBoard').disabled = !n;
}
function fullBoard(cls){
  cls = cls || fbCls();
  if (paperUnsaved()) return askExit(() => { paper = null; fullBoard(cls); });
  if (!bank.some(q => q.cls === cls && usable(q))) return status(`No Class ${cls} questions in the bank yet. Add questions first.`, true);
  paper = null; cur = 0; fbClsPick = cls;
  Object.assign(S, {cls, chapters:[], chosen:[], bp:{}, picks:[], fdSel:[], tpSel:[], tagSel:[], dfSel:[], cpSel:'', onlyChk:false, cOpen:{}, date:''});
  applyPreset('board');
  Object.assign(S, {mode:'test', pick:'random', sets:1, avoid:true, wAutoOff:false, title:'Board Pattern Paper', time:'3 Hours'});
  if (!S.mix || !S.mix.on) S.mix = {on:true, e:30, m:50, h:20};
  S.weights = {on:false, map:Object.assign({}, S.weights && S.weights.map)};   // turned on with CBSE marks per chapter at build
  if (S.style === 'kcc') S.testName = S.title;
  chooseOnly = false; swIdx = 0; swHist = []; $('savedNote').textContent = ''; saveS(); builtSig = null;
  const last = (S.fbLast && S.fbLast[cls]) || [];
  fbFresh = new Set(last);
  try { mkNextStep = 3; go('make'); buildPaper(); } finally { fbFresh = null; }
  if (!paper || !paper.sets || !paper.sets[0]) return;
  const ids = paper.sets[0].sections.flatMap(x => x.qs.flatMap(q => [q.id, q.alt && q.alt.id].filter(Boolean)));
  const fresh = ids.filter(id => !last.includes(id)).length;
  S.fbLast = Object.assign({}, S.fbLast, {[cls]:[...new Set(ids.concat(last))].slice(0, 150)}); saveS();
  const n = paper.sets[0].sections.reduce((t, x) => t + x.qs.length, 0), m = paperMarks();
  const head = `Full board paper ready: Class ${cls}, ${n} questions, ${m} marks` + (last.length ? `, ${fresh} of ${ids.length} questions new since the last full paper` : '') + '. ';
  const st = $('status'), err = st.classList.contains('err');
  status(head + (m !== 80 ? 'Not 80 marks: add more questions to the bank for a full paper. ' : '') + st.textContent.replace(/^Paper ready\.\s*/, '').replace(/ CBSE chapter weightage used \(board pattern\)\.| Chapter marks \(Set A\):[^.]*\./g, '') + ' Marks per chapter follow CBSE weightage.', err || m !== 80);
}
$('mkFullBoard').onclick = () => fullBoard();
$('fbCls').onclick = e => { const b = e.target.closest('button'); if (!b) return; fbClsPick = b.dataset.v; fbFill(); };
$('fbAgain').onclick = () => { if (paperUnsaved() && !confirm('Make a new full paper? The questions in this one will be replaced.')) return; paper = null; fullBoard(S.cls); };
function fbAgainUpd(){ const b = $('fbAgain'); if (b) b.classList.toggle('hide', !(S.preset === 'board' && S.pick === 'random' && !isBook() && CBSE_UNITS[S.cls])); }
/* v73: one-tap fixes from Paper check. Each place {si, k, qi} = set, section, question.
   The question there is replaced by the closest good question from the bank (same section, chapter and level first; never one
   already in the paper, never a repeat, never one marked wrong/corrupted). If the bank has none left, the question is removed.
   With “same questions shuffled” sets, Set A is fixed and the other sets are made again from it. */
function fixReplace(places){
  const mirror = S.setMode === 'shuffle' || S.pick === 'choose';
  if (mirror) places = places.filter(p => p.si === 0);
  const allQ = () => paper.sets.flatMap(st => st.sections.flatMap(x => x.qs));
  const tk = q => 't:' + TeX.key(q.q);
  const taken = new Set(allQ().flatMap(q => [q.id, q.alt && q.alt.id].filter(Boolean))), keys = new Set(allQ().flatMap(q => [qKey(q), tk(q)]));
  let rep = 0, gone = 0;
  places.slice().sort((a, b) => b.si - a.si || b.k - a.k || b.qi - a.qi).forEach(p => {
    const sec = paper.sets[p.si] && paper.sets[p.si].sections[p.k]; if (!sec || !sec.qs[p.qi]) return;
    const t = sec.qs[p.qi], free = q => !taken.has(q.id) && !keys.has(qKey(q)) && !keys.has(tk(q)) && !qHurt(q) && !!q.ar === !!t.ar && !!q.options === !!t.options;
    let pool = eligible(sec.key).filter(free);
    if (!pool.length) pool = bank.filter(q => q.cls === S.cls && q.sec === sec.key && q.st !== 'archived' && q.st !== 'rejected' && (!t.ch || q.ch === t.ch) && free(q));
    const q = pool.length ? bestMatch(pool, t) : null;
    if (q){ const c = clone(q); sec.qs[p.qi] = c; taken.add(c.id); keys.add(qKey(c)); keys.add(tk(c)); rep++; }
    else { sec.qs.splice(p.qi, 1); gone++; }
  });
  paper.sets.forEach(st => st.sections.forEach(sec => { sec.qs = sec.qs.filter(q => !q.ar).concat(sec.qs.filter(q => q.ar)); }));
  if (mirror) for (let i = 1; i < paper.sets.length; i++) paper.sets[i] = shuffledCopy(paper.sets[0], SETS[i]);
  return {rep, gone};
}
function fixArOrder(){ paper.sets.forEach(st => st.sections.forEach(sec => { sec.qs = sec.qs.filter(q => !q.ar).concat(sec.qs.filter(q => q.ar)); })); return {rep:0, gone:0}; }
function fixChecked(){   // the teacher says “I have read them”: mark the paper's questions checked ✓ in the bank
  const ids = new Set(paper.sets.flatMap(st => st.sections.flatMap(x => x.qs.map(q => q.id)))); let n = 0;
  bank.forEach(q => { if (ids.has(q.id) && !q.chk){ q.chk = Date.now(); n++; } }); if (n) saveBank(); return {chk:n};
}
function editable(){ return S.setMode === 'different' || cur === 0; }
function afterEdit(){ $('savedNote').textContent = ''; if (paper) paper.auditAck = false; if (S.setMode === 'shuffle' && cur === 0) for (let i = 1; i < paper.sets.length; i++) paper.sets[i] = shuffledCopy(paper.sets[0], SETS[i]); renderPaper(); }
function swap(si, qi){
  const sec = paper.sets[cur].sections[si];
  const inPaper = new Set(paper.sets.flatMap(st => st.sections.flatMap(x => x.qs.flatMap(q => [q.id, q.alt && q.alt.id].filter(Boolean))))), inK = new Set(paper.sets[cur].sections.flatMap(x => x.qs.map(qKey)));
  const pool = eligible(sec.key).filter(q => !inPaper.has(q.id) && !inK.has(qKey(q)));
  if (!pool.length) return status(`No other Section ${sec.key} questions left in the bank for these chapters.`, true);
  const pick = clone(bestMatch(pool, sec.qs[qi]) || pool[0]);
  sec.qs[qi] = pick; sec.qs = sec.qs.filter(q => !q.ar).concat(sec.qs.filter(q => q.ar)); status('Question swapped.'); afterEdit();
}
// show the 6 closest questions from the bank and let the teacher choose the replacement
function swapChoices(row, si, qi){
  const open = row.querySelector('.pickBox'); if (open){ open.remove(); return; }
  const sec = paper.sets[cur].sections[si], t = sec.qs[qi];
  const inPaper = new Set(paper.sets.flatMap(st => st.sections.flatMap(x => x.qs.flatMap(q => [q.id, q.alt && q.alt.id].filter(Boolean))))), inK = new Set(paper.sets[cur].sections.flatMap(x => x.qs.map(qKey)));
  const pool = eligible(sec.key).filter(q => !inPaper.has(q.id) && !inK.has(qKey(q)));
  if (!pool.length) return status(`No other Section ${sec.key} questions left in the bank for these chapters.`, true);
  const list = pool.map(q => [matchScore(q, t), q]).sort((x, y) => x[0] - y[0]).slice(0, 6).map(x => x[1]);
  const box = el('div', null, 'pickBox'); box.style.cssText = 'grid-column:1/-1;border:1px solid var(--grey-2);border-radius:8px;padding:6px;margin-top:6px';
  box.append(el('div', 'Tap “Use” on the question you want:', 'hint'));
  list.forEach(q => {
    const r = el('div'); r.style.cssText = 'border-top:1px solid var(--grey);padding:6px 0';
    r.append(elM('div', qText(q)), el('div', `${q.ch || ''} · ${LV_STAR[q.diff || 'Medium']} ${lvName(q.diff)}${q.used ? ` · used ${q.used}×` : ' · fresh'}`, 'tag'));
    const u = el('button', 'Use', 'small'); u.onclick = () => { sec.qs[qi] = clone(q); sec.qs = sec.qs.filter(x => !x.ar).concat(sec.qs.filter(x => x.ar)); status('Question replaced.'); afterEdit(); };
    r.append(u); box.append(r);
  });
  const cl = el('button', 'Close', 'small'); cl.onclick = () => box.remove(); box.append(cl);
  row.append(box);
}
function secNote(key, n, m){ return S.mode === 'test' ? `This section has ${n} ${TYPES[key][0]} carrying ${m} ${m === 1 ? 'mark' : 'marks'} each.` : TYPES[key][0]; }
// a question with an OR (internal choice) question attached; stored in q.alt or written as an "OR" line in the text
// answer space: lines per question by section, scaled by Small / Medium / Large
const SP_LINES = {A:0, B:3, C:5, D:9, E:5}, SP_SCALE = {none:0, small:0.6, medium:1, large:1.6};
function spaceLines(sec, q){ if (q.options || q.ar) return 0; const k = SP_SCALE[S.space || 'none'] || 0; if (!k) return 0; const base = SP_LINES[sec.key] ?? Math.max(2, sec.marks * 2); return base ? Math.max(1, Math.round(base * k)) : 0; }
const ANS_KINDS = {key:'Answer Key', sol:'Detailed Solutions', ms:'Marking Scheme'};
// step marks: a solution line ending in [½], [1/2], [1], [1½] … is a marking-scheme step
const STEP_RE = /\s*\[\s*(\d*\s*½|\d+\s*\/\s*\d+|\d+(?:\.\d+)?)\s*\]\s*$/;
const stepVal = t => { t = t.replace(/\s/g, ''); if (t.includes('½')) return (+(t.replace('½', '')) || 0) + 0.5; if (t.includes('/')){ const [a, b] = t.split('/'); return +a / +b; } return +t; };
const fmtM = v => { const w = Math.floor(v), h = v - w >= 0.25 && v - w < 0.75; return (w ? String(w) : '') + (h ? '½' : '') || '0'; };
/* v72: no [½] [1] typed in the solution → the marks are split over its lines in halves, like a CBSE marking scheme:
   the final answer line gets ½ (1 for 3 marks or more), the rest is shared out, later lines first. An OR solution gets its own split.
   The result says auto:true, so the marking scheme can say the split was made by the app. */
const OR_LINE = /^\s*OR(:|\s*$)/; // a line "OR" or "OR: …" starts the internal-choice answer
function autoSteps(out, marks){
  const groups = []; let g = [];
  out.forEach(x => { const or = OR_LINE.test(x.t); if (or && g.length){ groups.push(g); g = []; } if (String(x.t).trim() && !/^\s*OR\s*$/.test(x.t)) g.push(x); }); if (g.length) groups.push(g);
  let split = false;
  groups.forEach(L => {
    let u = Math.round(marks * 2); if (!u) return;
    if (L.length === 1){ L[0].m = marks; return; }
    split = true;
    const last = L[L.length - 1], lu = Math.min(u, marks >= 3 ? 2 : 1); last.m = lu / 2; u -= lu;
    const rest = L.slice(0, -1), per = Math.floor(u / rest.length); let extra = u - per * rest.length;
    rest.forEach(x => { x.m = per / 2; });
    for (let i = rest.length - 1; i >= 0 && extra > 0; i--, extra--) rest[i].m += 0.5;
    rest.forEach(x => { if (!x.m) x.m = null; });
  });
  out.tot = marks; if (split) out.auto = true;
}
function steps(q, marks){
  const out = [], src = keySol(q) || keyAns(q);
  String(src).split('\n').forEach(l => { const m = l.match(STEP_RE); out.push({t:m ? l.slice(0, m.index) : l, m:m ? stepVal(m[1]) : null}); });
  if (!out.some(x => x.m != null) && out.length){ if (S.msAuto === false) out[out.length - 1].m = marks; else autoSteps(out, marks); }
  else if (out.some(x => OR_LINE.test(x.t))){ // v78: an OR answer is a choice, so its marks are not added again
    let tot = 0, skip = null;                     // skip: null = counting, '?' = just after OR, '*' = to the end, 'iii' = until another part starts
    out.forEach(x => {
      const t = String(x.t).trim(), lab = (t.match(/^\((i|ii|iii|iv|v|vi)\)/) || [])[1];
      if (OR_LINE.test(t)){ skip = /^OR\s*:/.test(t) ? '*' : '?'; return; }
      if (skip === '?'){ skip = lab || '*'; return; }
      if (skip && skip !== '*' && lab && lab !== skip) skip = null;
      if (!skip) tot += x.m || 0;
    });
    out.tot = tot;
  }
  return out;
}
/* v74: statements typed in one line — “… true? (i) … (ii) … (iii) … (iv) …” — are printed one below the other, like the
   same question typed with Enter. Only when (i), (ii), (iii) come in that order outside formulas, and the text has no new lines there yet. */
function listBreak(t){
  t = String(t == null ? '' : t); if (!/\(iii\)/.test(t) || /\n\s*\(ii\)/.test(t)) return t;
  const parts = t.split(/(\$[^$]*\$)/), labels = [];
  parts.forEach((p, i) => { if (i % 2) return; const re = /\((i|ii|iii|iv|v|vi)\)/g; let m; while ((m = re.exec(p))) labels.push(m[1]); });
  if (labels.slice(0, 3).join() !== 'i,ii,iii') return t;
  return parts.map((p, i) => i % 2 ? p : p.replace(/[ \t]*\((i|ii|iii|iv|v|vi)\)[ \t]*/g, (m, r) => `\n(${r}) `)).join('').replace(/^\n/, '').replace(/\n{2,}/g, '\n');
}
const qText = q => q.alt && q.alt.q ? listBreak(q.q) + '\nOR\n' + listBreak(q.alt.q) : listBreak(q.q);
const withAlt = q => q.alt && q.alt.q ? {...q, q:qText(q)} : q;
const isOr = l => /^\s*OR\s*$/.test(l);
const keyAns = q => q.options ? mcqAns(q) : (q.answer || '—') + (q.alt && q.alt.q ? '\nOR: ' + (q.alt.answer || '—') : '');
const keySol = q => (q.solution || '') + (q.alt && q.alt.q && q.alt.solution ? (q.solution ? '\n' : '') + 'OR: ' + q.alt.solution : '');
function mcqAns(q){ return q.ar ? `(${'abcd'[q.correct]})` : `(${'abcd'[q.correct]}) ${q.options[q.correct]}`; }
const arOnce = q => !!q.ar && S.arCodes !== false;
const arCodes = up => { const L = up ? 'ABCD' : 'abcd'; return `(${L[0]}) Both A and R are true and R is the correct explanation of A.  (${L[1]}) Both A and R are true, but R is not the correct explanation of A.  (${L[2]}) A is true, but R is false.  (${L[3]}) A is false, but R is true.`; };
const AR_LAB = /(Assertion\s*\(A\)\s*:|Reason\s*\(R\)\s*:)/;
function paperMarks(){ return paper && paper.booklet ? 0 : paper ? paper.sets[0].sections.reduce((t, s) => t + s.qs.length * s.marks, 0) : total(); }
function renderPaper(){
  const p = $('paper'); p.textContent = ''; p.classList.toggle('two', S.cols === 2);
  if (paper && paper.booklet){ p.classList.remove('kcc'); renderBooklet(p); $('tabs').textContent = ''; return; }
  if (S.coverOn && cover) p.append(el('div', 'Cover page will be added before the paper in the Word file.', 'cov'));
  p.classList.toggle('kcc', S.style === 'kcc'); p.classList.toggle('mfont', S.mathSame !== false);
  const set = paper && paper.sets[cur];
  if (S.style === 'kcc'){
    const mi = new Image(); mi.className = 'mast'; mi.alt = 'Paper header'; p.append(mi);
    const st = set || {label:'Set A'}; fontsReady().then(async () => { const logo = S.logo ? await loadImg(S.logo.data) : null; mi.src = drawMasthead(st, 'paper', logo).data; });
  } else {
  const head = el('div', null, 'ph');
  if (S.logo){ const i = new Image(); i.src = S.logo.data; i.alt = 'Logo'; head.append(i); } else head.append(el('span'));
  const t = el('div', null, 't'); t.append(el('b', S.inst)); if (S.line2) t.append(el('div', S.line2)); if (S.teacher) t.append(el('div', S.teacher)); head.append(t); p.append(head);
  const meta = el('div', null, 'meta'); meta.append(el('span', `Class: ${S.cls}`), el('span', 'Subject: Mathematics'));
  if (S.mode === 'test'){ meta.append(el('span', `M.M.: ${paperMarks()}`)); if (S.time) meta.append(el('span', `Time: ${S.time}`)); }
  if (S.date) meta.append(el('span', `Date: ${S.date}`)); p.append(meta);
  if (S.mode === 'worksheet') p.append(el('div', 'Name: ____________________   Roll No.: ______', 'sn'));
  p.append(el('div', (S.title || (S.mode === 'test' ? 'Test' : 'Worksheet')) + (paper && paper.sets.length > 1 ? ` — ${set.label}` : ''), 'ptitle'));
  }
  const tabs = $('tabs'); tabs.textContent = '';
  if (paper && paper.sets.length > 1) paper.sets.forEach((st, i) => { const b = el('button', st.label); if (i === cur) b.className = 'on'; b.onclick = () => { cur = i; renderPaper(); }; tabs.append(b); });
  if (S.instrOn){ const d = el('div', null, 'instr'); d.append(el('b', 'General Instructions:')); d.append(document.createTextNode('\n' + instrText())); p.append(d); }
  if (!set){ p.append(el('p', 'Paper not made yet. Go to step 3 and tap “Preview paper”.', 'empty')); return; }
  const showAns = $('showAns').checked; let n = 0; const seenK = new Map();
  const body = el('div', null, 'pbody'); p.append(body);
  set.sections.forEach((sec, si) => {
    if (S.style === 'kcc'){ const hi = new Image(); hi.className = 'sech'; hi.alt = `Section ${sec.key}`; hi.src = drawSecHead(sec.key, sec.qs.length, sec.marks).data; body.append(hi); }
    else body.append(el('div', `SECTION ${sec.key}`, 'sh'), el('div', secNote(sec.key, sec.qs.length, sec.marks), 'sn'));
    let arDone = false; qnSec(sec.key, n);
    sec.qs.forEach((q, qi) => {
      if (arOnce(q) && !arDone){ arDone = true; const d = el('div', null, 'arc'); d.append(el('b', 'Assertion – Reason  '), el('i', 'Codes: ' + arCodes(S.style === 'kcc'))); body.append(d); }
      const row = el('div', null, 'q'), nb = el('span', QN(++n), 'n');
      if (S.lvIcon) nb.append(el('small', LV_STAR[q.diff || 'Medium'] || '★★', 'lvst lv-' + (q.diff || 'Medium')[0].toLowerCase()));
      const k = qKey(q); if (seenK.has(k)) { row.classList.add('qrep'); row.append(el('div', `⚠ Repeat of ${seenK.get(k)} – tap Swap`, 'qrepn')); } else seenK.set(k, QN(n));
      row.append(nb, elM('span', qText(q), 'tx'), el('span', marksOn(sec) ? (S.style === 'kcc' ? `[${sec.marks} Mark${sec.marks > 1 ? 's' : ''}]` : `[${sec.marks}]`) : '', 'm'));
      { const bq0 = bank.find(b => b.id === q.id), ic = issueIcons(bq0 ? {...q, flag:bq0.flag} : q); if (ic){ row.classList.add('qbadrow'); ic.classList.add('qiss-pv'); ic.title = [...ic.children].map(c => c.title).join(' · '); row.append(ic); } }
      if (q.img){ const im = new Image(); im.src = q.img.data; im.alt = 'Figure'; im.className = 'fig'; im.style.width = Math.min(100, q.img.size * 9) + '%'; row.append(im); }
      if (q.options && !arOnce(q)){ const o = el('div', null, 'opts'); q.options.forEach((x, i) => { const sp = el('span', null, 'op'); sp.append(el('span', `(${(S.style === 'kcc' ? 'ABCD' : 'abcd')[i]})`), elM('span', x)); o.append(sp); }); row.append(o); }
      if (showAns) row.append(elM('div', 'Ans: ' + keyAns(q) + (keySol(q) ? '\n' + keySol(q) : ''), 'ans'));
      if (editable()){
        const a = el('div', null, 'acts');
        const ed = el('button', 'Edit'); ed.onclick = () => openEditor(row, sec, qi);
        const up = el('button', '↑'); up.setAttribute('aria-label', 'Move up'); up.title = 'Move up'; up.disabled = qi === 0; up.onclick = () => { [sec.qs[qi - 1], sec.qs[qi]] = [sec.qs[qi], sec.qs[qi - 1]]; afterEdit(); };
        const dn = el('button', '↓'); dn.setAttribute('aria-label', 'Move down'); dn.title = 'Move down'; dn.disabled = qi === sec.qs.length - 1; dn.onclick = () => { [sec.qs[qi + 1], sec.qs[qi]] = [sec.qs[qi], sec.qs[qi + 1]]; afterEdit(); };
        const sw = el('button', 'Swap'); sw.onclick = () => swap(si, qi);
        const pk = el('button', 'Pick'); pk.onclick = () => swapChoices(row, si, qi);
        const rm = el('button', 'Remove'); rm.onclick = () => { sec.qs.splice(qi, 1); afterEdit(); };
        const bq = bank.find(b => b.id === q.id), wf = el('button', bq && bq.flag === 'ans' ? '✓ Ans OK' : '✗ Ans'); wf.setAttribute('aria-label', bq && bq.flag === 'ans' ? 'Remove wrong-answer mark' : 'Mark answer as wrong');
        wf.title = 'Mark this question’s answer as wrong in your bank (it will not be picked again until fixed)';
        wf.onclick = () => { if (!bq) return status('This question is not in your bank.', true); if (bq.flag === 'ans') delete bq.flag; else bq.flag = 'ans'; saveBank(); status(bq.flag ? 'Marked “wrong answer” in your bank. Fix it there, or Swap it here.' : 'Wrong-answer mark removed.'); renderPaper(); };
        a.append(ed, up, dn, sw, pk, rm, wf);
        if (q.alt && q.alt.q){ const ro = el('button', 'Remove OR'); ro.onclick = () => { delete q.alt; afterEdit(); }; a.append(ro); }
        row.append(a);
      }
      body.append(row);
      const sl = spaceLines(sec, q); if (sl){ const d = el('div', null, 'scrsp'); d.style.height = (sl * 20) + 'px'; if (S.spStyle === 'blank') d.classList.add('blank'); body.append(d); }
    });
  });
  renderAudit(false);
}
$('showAns').onchange = renderPaper;
function openEditor(row, sec, qi){
  const q = sec.qs[qi]; row.textContent = ''; const f = el('div', null, 'qedit');
  const ta = el('textarea'); ta.value = q.q; ta.setAttribute('aria-label', 'Question text'); f.append(el('label', 'Question'), ta, makeMathBar());
  const opts = []; let cor = null;
  if (q.options){
    f.append(el('label', 'Options'));
    q.options.forEach((o, i) => { const inp = el('input'); inp.type = 'text'; inp.value = o; inp.setAttribute('aria-label', 'Option ' + 'abcd'[i]); opts.push(inp); f.append(inp); });
    cor = el('select'); ['(a)','(b)','(c)','(d)'].forEach((t, i) => { const o = el('option', 'Correct: ' + t); o.value = i; cor.append(o); }); cor.value = String(q.correct); f.append(cor);
  }
  const ans = el('input'); ans.type = 'text'; ans.value = q.answer || ''; ans.setAttribute('aria-label', 'Answer'); if (!q.options) f.append(el('label', 'Answer'), ans);
  const sol = el('textarea'); sol.value = q.solution || ''; sol.style.minHeight = '60px'; sol.setAttribute('aria-label', 'Solution'); f.append(el('label', 'Solution (for the answer key)'), sol);
  const inBank = bank.some(b => b.id === q.id), bk = el('label', null, 'chk'), bc = el('input'); bc.type = 'checkbox';
  bk.append(bc, document.createTextNode(' Also change it in my question bank')); if (inBank) f.append(bk);
  const bar = el('div', null, 'bar'), ok = el('button', 'Save'), no = el('button', 'Cancel'); bar.append(ok, no); f.append(bar);
  ok.onclick = () => {
    q.q = ta.value.trim() || q.q;
    if (q.options){ q.options = opts.map(i => i.value.trim()); q.correct = +cor.value; } else q.answer = ans.value.trim();
    q.solution = sol.value.trim();
    if (bc.checked){ const b = bank.find(x => x.id === q.id); if (b){ b.q = q.q; b.solution = q.solution; if (q.options){ const right = q.options[q.correct]; if (cur === 0 || S.setMode === 'different'){ b.options = [...q.options]; b.correct = q.correct; } else b.correct = b.options.indexOf(right); } else b.answer = q.answer; saveBank(); } }
    status('Question changed in this paper' + (bc.checked ? ' and in your bank.' : '.')); afterEdit();
  };
  no.onclick = renderPaper; row.append(f); ta.focus();
}
/* ---------- My papers: drafts and generated history ---------- */
let papers = [], pFilter = 'all';
Store.define('papers', {label:'My papers', get:() => papers, set:v => { papers = v; }, sync:{part:'pap', arr:true, id:'id'}});
function savePapers(){ return Store.save('papers'); }
const SNAP = ['mathSame','bkGroup','bkMax','bkAns','bkSol','bkTags','font','fsz','margin','space','spStyle','wsType','tpSel','tagSel','keepQ','fdSel','arCodes','bw','mode','cls','title','time','date','showMarks','sets','setMode','preset','secs','chapters','style','subCode','rollBox','testName','testNo','chNo','chName','topics','cols','instrOn','instr','coverOn','pick','chosen','bp','mix','weights','avoid','pb','qnFmt','dfSel','cpSel','mkSkip1','border','wmOn','lvIcon'];
const snapshot = () => { const o = {}; SNAP.forEach(k => o[k] = S[k] === undefined ? null : clone(S[k])); return o; };
const allQs = pp => [...pp.sets.flatMap(st => st.sections.flatMap(x => x.qs)), ...(pp.chapters || []).flatMap(c => c.groups.flatMap(g => g.qs))];
function stripPaper(pp){ const c = clone(pp); delete c.pid; allQs(c).forEach(q => { if (q.img) q.img = {ref:true, size:q.img.size}; }); return c; }
function restorePaper(pp){
  const c = clone(pp), m = new Map(bank.map(q => [q.id, q])); let lost = 0;
  allQs(c).forEach(q => { if (q.img && q.img.ref){ const b = m.get(q.id); if (b && b.img) q.img = {...b.img, size:q.img.size || b.img.size}; else { delete q.img; lost++; } } });
  return {p:c, lost};
}
function paperName(){ return S.style === 'kcc' ? `${S.testName || 'Test'}${S.testNo ? ' – ' + S.testNo : ''} · ${chapterName()}` : (S.title || 'Untitled paper'); }
function savePaper(kind){
  if (!paper) return;
  const old = paper.pid && papers.find(x => x.id === paper.pid);
  const rec = {id:paper.pid || uid(), name:paperName(), date:Date.now(), status:kind === 'done' || (old && old.status === 'done') ? 'done' : 'draft', cls:S.cls, marks:paperMarks(),
    nq:paper.booklet ? paper.n : paper.sets[0].sections.reduce((t, x) => t + x.qs.length, 0), sets:paper.sets.length, settings:snapshot(), paper:stripPaper(paper)};
  if (old){ const changed = JSON.stringify(old.paper) !== JSON.stringify(rec.paper) || JSON.stringify(old.settings) !== JSON.stringify(rec.settings); rec.versions = changed ? [{date:old.date, name:old.name, marks:old.marks, nq:old.nq, settings:old.settings, paper:old.paper}, ...(old.versions || [])].slice(0, 5) : (old.versions || []); }
  paper.pid = rec.id; papers = [rec].concat(papers.filter(x => x.id !== rec.id)); savePapers();
  $('savedNote').textContent = kind === 'draft' ? 'Saved in My papers as a draft ✓' : 'Saved in My papers ✓';
}
$('saveDraft').onclick = () => { if (!paper) return status('Make the paper first.', true); savePaper('draft'); };
function renderPapers(){
  for (const b of $('pFilter').children) b.classList.toggle('on', b.dataset.v === pFilter);
  const f = $('pFind').value.trim().toLowerCase(), list = $('pList'); list.textContent = '';
  const rows = papers.filter(x => (pFilter === 'arch' ? x.arch : !x.arch && (pFilter === 'all' || x.status === pFilter)) && (!f || x.name.toLowerCase().includes(f)));
  if (!rows.length) list.append(el('p', papers.length ? 'No papers match.' : 'No papers yet. Make a paper and download it, or tap “Save as draft”.', 'hint'));
  rows.forEach(x => {
    const it = el('div', null, 'item'), top = el('div');
    top.append(el('span', x.status === 'draft' ? 'Draft' : 'Generated', 'badge' + (x.status === 'draft' ? ' d' : '')), el('b', x.name));
    it.append(top, el('div', `${new Date(x.date).toLocaleString('en-IN', {day:'numeric', month:'short', year:'numeric', hour:'numeric', minute:'2-digit'})} · Class ${x.cls} · ${x.marks} marks · ${x.nq} questions${x.sets > 1 ? ` · ${x.sets} sets` : ''}`, 'tag'));
    const b = el('div', null, 'b'), op = el('button', 'Open', 'small'), cp = el('button', 'Make a copy', 'small'), del = el('button', 'Delete', 'small');
    op.onclick = () => openPaper(x, false); cp.onclick = () => openPaper(x, true);
    del.onclick = () => { if (!UI.sure(del, 'Tap again to delete')) return; papers = papers.filter(y => y.id !== x.id); savePapers(); renderPapers(); };
    const pb = el('button', 'Publish for students', 'small'); pb.onclick = () => { openPaper(x, false); setTimeout(() => $('pubOpen').click(), 120); };
    const ab = el('button', x.arch ? 'Restore' : 'Archive', 'small'); ab.onclick = () => { if (x.arch) delete x.arch; else x.arch = 1; savePapers(); renderPapers(); };
    const eq = el('button', '✏️ Edit questions', 'small main'); eq.onclick = () => openPaper(x, false, 2);
    b.append(...(x.paper && x.paper.booklet ? [] : [eq]), op, cp, pb, ab, del);
    if ((x.versions || []).length){ const vb = el('button', `Older versions (${x.versions.length})`, 'small'); vb.onclick = () => { const box = it.querySelector('.vers'); if (box){ box.remove(); return; } const d = el('div', null, 'vers'); x.versions.forEach((v, i) => { const r = el('div', null, 'bar'); r.append(el('span', `${new Date(v.date).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'})} · ${v.marks} marks · ${v.nq} questions`, 'grow')); const o = el('button', 'Open as copy', 'small'); o.onclick = () => openPaper({...x, name:x.name + ' (older)', settings:v.settings, paper:v.paper}, true); r.append(o); d.append(r); }); it.append(d); }; b.append(vb); }
    it.append(b); list.append(it);
  });
}
function openPaper(x, copy, step){
  Object.keys(x.settings).forEach(k => { if (x.settings[k] !== null) S[k] = clone(x.settings[k]); }); saveS();
  const r = restorePaper(x.paper); paper = r.p; if (!copy) paper.pid = x.id; cur = 0;
  let note = '';
  if (step === 2 && !paper.booklet){ // bring the paper's questions back as ticks, so questions can be added or removed
    const ids = new Set(bank.map(q => q.id)), all = paper.sets[0].sections.flatMap(sc => sc.qs.map(q => q.id)), got = [...new Set(all.filter(id => ids.has(id)))];
    S.pick = 'choose'; S.chosen = got; chooseOnly = false; swIdx = 0; swHist = []; saveS();
    note = ` ${got.length} of its questions are ticked – tick or untick, then tap Next and “Preview paper”. Saving keeps the old version too.` + (all.length > got.length ? ` ${all.length - got.length} question(s) are no longer in your bank and will drop out.` : '');
  }
  mkNextStep = step || 4; document.querySelector('#nav [data-p=make]').click(); builtSig = step === 2 ? null : buildSig();
  $('savedNote').textContent = copy ? 'This is a copy. Save it to keep it.' : 'Saved in My papers ✓';
  status(`Opened “${x.name}”.` + note + (r.lost ? ` ${r.lost} figure(s) are missing because those questions were deleted from the bank.` : ''), r.lost > 0);
}
$('pFilter').onclick = e => { if (!e.target.dataset.v) return; pFilter = e.target.dataset.v; renderPapers(); };
$('pFind').oninput = renderPapers;
/* ---------- v72: Simple mode (fewer options on screen) · fit pages · step marks switches ---------- */
function mkModeUI(){
  const simple = !!S.mkSimple; document.body.classList.toggle('mkSimple', simple);
  for (const b of $('mkModeSeg').children){ const on = (b.dataset.v === 'simple') === simple; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); b.setAttribute('role', 'radio'); }
  $('fitOn').checked = S.fitPages !== false; $('msAuto').checked = S.msAuto !== false; wAutoNote();
}
$('mkModeSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.mkSimple = b.dataset.v === 'simple'; saveS(); mkModeUI();
  UI.toast(S.mkSimple ? 'Simple: only the main options are shown. Hidden options keep their last setting.' : 'All options are shown'); };
$('fitOn').onchange = () => { S.fitPages = $('fitOn').checked; saveS(); };
$('msAuto').onchange = () => { S.msAuto = $('msAuto').checked; saveS(); if (paper) renderPaper(); };
{ const f0 = fillMake; fillMake = function(){ const r = f0.apply(this, arguments); try { mkModeUI(); } catch(e) { Err.quiet(e); } return r; }; }
mkModeUI();
KCCAPP.mods.push("make");
