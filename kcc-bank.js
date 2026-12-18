/* KCC Teacher Pro · module “bank” — Question bank, maths keyboard, similar questions
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v64. */
/* ---------- BANK ---------- */
// Read a photo, shrink it, and keep whichever of JPEG/PNG is smaller.
function readImage(file, maxSide, quality){
  return new Promise((ok, bad) => {
    const img = new Image(); img.onload = () => {
      const sc = Math.min(1, maxSide / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      const jpg = c.toDataURL('image/jpeg', quality || 0.8), png = c.toDataURL('image/png');
      URL.revokeObjectURL(img.src); ok({data:png.length < jpg.length ? png : jpg, w:c.width, h:c.height});
    };
    img.onerror = () => bad(new Error('img')); img.src = URL.createObjectURL(file);
  });
}
let formImg = null, dupOk = false;
function showFormImg(){ $('fImgBox').classList.toggle('hide', !formImg); if (formImg){ $('fImgPrev').src = formImg.data; $('fImgSize').value = String(formImg.size || 6); } }
$('fImg').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { formImg = {...await readImage(f, 1000, 0.8), size:6}; showFormImg(); } catch(err) { $('fStatus').textContent = 'Could not read that picture.'; } };
$('fImgSize').onchange = () => { if (formImg) formImg.size = +$('fImgSize').value; };
$('fImgDel').onclick = () => { formImg = null; showFormImg(); };
$('fQ').addEventListener('input', () => { dupOk = false; });
/* ---------- maths keyboard: buttons that type LaTeX for you, plus a live preview ---------- */
const MKEYS = [
  ['$ maths $','$|$'],['a/b','\\frac{|}{}'],['√','\\sqrt{|}'],['∛','\\sqrt[3]{|}'],['xⁿ','^{|}'],['x₁','_{|}'],['x²','^{2}|'],['( )','\\left( | \\right)'],
  ['×','\\times |'],['÷','\\div |'],['±','\\pm |'],['≤','\\le |'],['≥','\\ge |'],['≠','\\ne |'],['°','^\\circ |'],['π','\\pi |'],['θ','\\theta |'],['α','\\alpha |'],['β','\\beta |'],['∞','\\infty |'],['→','\\to |'],
  ['sin','\\sin |'],['cos','\\cos |'],['tan','\\tan |'],['sin⁻¹','\\sin^{-1} |'],['log','\\log |'],['lim','\\lim_{x \\to |} '],['d/dx','\\frac{d}{dx}|'],['dy/dx','\\frac{dy}{dx}|'],
  ['∫','\\int | \\, dx'],['∫ₐᵇ','\\int_{|}^{} \\, dx'],['Σ','\\sum_{i=1}^{n} |'],['vec a','\\vec{|}'],['î','\\hat{|}'],['AB̄','\\overline{|}'],
  ['∠','\\angle |'],['△','\\triangle |'],['∥','\\parallel |'],['⊥','\\perp |'],['≅','\\cong |'],['∼','\\sim |'],['∴','\\therefore |'],['∵','\\because |'],
  ['∈','\\in |'],['∪','\\cup |'],['∩','\\cap |'],['ℝ','\\mathbb{R}|'],['[matrix]','\\begin{bmatrix} | & \\\\  & \\end{bmatrix}'],['|det|','\\begin{vmatrix} | & \\\\  & \\end{vmatrix}'],['{ cases','\\begin{cases} | & x \\ge 0 \\\\  & x < 0 \\end{cases}'],['text','\\text{|}']
];
let mField = null;
document.addEventListener('focusin', e => {
  const t = e.target; if (!((t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type === 'text')) && t.closest('.mform, .qedit'))) return;
  mField = t;
  // in the add-question form the keys and preview follow the box you are typing in
  if (t.closest('.mform') && t.id !== 'fCh'){ const tools = $('fTools'), at = t.closest('.row') || t; if (at.nextElementSibling !== tools) at.after(tools); }
});
const inMath = (v, at) => (v.slice(0, at).replace(/\\\$/g, '').match(/\$/g) || []).length % 2 === 1;
function mInsert(snip){
  const f = mField; if (!f) return;
  const s = f.selectionStart ?? f.value.length, e = f.selectionEnd ?? s, v = f.value, sel = v.slice(s, e);
  const body = snip.replace(/\s+$/, ''), wrap = snip !== '$|$' && !inMath(v, s);
  let t = body.includes('|') ? body.replace('|', sel + '\u0000') : body + sel + '\u0000';
  if (wrap) t = '$' + t + '$';
  const cur = s + t.indexOf('\u0000'); t = t.replace('\u0000', '');
  f.value = v.slice(0, s) + t + v.slice(e); f.focus(); f.setSelectionRange(cur, cur);
  f.dispatchEvent(new Event('input', {bubbles:true}));
}
function makeMathBar(){
  const bar = el('div', null, 'mbar'); bar.setAttribute('aria-label', 'Maths keys');
  MKEYS.forEach(([lab, snip]) => { const b = el('button', lab); b.type = 'button'; b.addEventListener('pointerdown', e => e.preventDefault()); b.onclick = () => mInsert(snip); bar.append(b); });
  return bar;
}
function mPreview(box, fields){
  const show = fields.filter(([, v]) => TeX.has(v));
  box.textContent = ''; box.classList.toggle('hide', !show.length); if (!show.length) return;
  box.append(el('div', 'Preview', 'mph'));
  show.forEach(([lab, v]) => { const d = el('div'); if (lab) d.append(el('b', lab + ' ')); d.append(mx(v)); box.append(d); });
}

$('fBar').append(makeMathBar());
const fPrev = () => mPreview($('fPrev'), [['Q:', $('fQ').value], ...($('fSec').value === 'A' ? [0,1,2,3].map(i => [`(${'abcd'[i]})`, $('fO' + i).value]) : []), ['Ans:', $('fAns').value], ['Sol:', $('fSol').value], ['OR:', $('fOrQ').value], ['OR Ans:', $('fOrAns').value]]);
for (const id of ['fQ','fO0','fO1','fO2','fO3','fAns','fSol','fOrQ','fOrAns']) $(id).addEventListener('input', fPrev);
document.querySelectorAll('[data-sm]').forEach(b => { b.addEventListener('pointerdown', e => e.preventDefault()); b.onclick = () => {
  const f = $('fSol'), v = f.value, at = f.selectionStart ?? v.length, end = v.indexOf('\n', at), cut = end < 0 ? v.length : end;
  const line = v.slice(v.lastIndexOf('\n', at - 1) + 1, cut).replace(STEP_RE, '');
  const start = v.lastIndexOf('\n', at - 1) + 1; f.value = v.slice(0, start) + line.replace(/\s+$/, '') + ' ' + b.dataset.sm + v.slice(cut);
  const pos = start + line.replace(/\s+$/, '').length + 1 + b.dataset.sm.length; f.focus(); f.setSelectionRange(pos, pos); f.dispatchEvent(new Event('input', {bubbles:true}));
}; });
const smTot = () => { const t = $('fSol').value.split('\n').reduce((a, l) => { const m = l.match(STEP_RE); return a + (m ? stepVal(m[1]) : 0); }, 0), mk = SEC_MARKS[$('fSec').value]; $('smTot').textContent = t ? `Steps add up to ${fmtM(t)} of ${mk} marks` + (Math.abs(t - mk) < 0.01 ? ' ✓' : '') : ''; $('smTot').style.color = t && Math.abs(t - mk) > 0.01 ? 'var(--red)' : ''; };
$('fSol').addEventListener('input', smTot); $('fSec').addEventListener('change', smTot);
$('caseTpl').onclick = () => { const f = $('fQ'); f.value = (f.value.trim() ? f.value.trim() + '\n' : 'Read the following and answer the questions given below.\n') + '(i) … [1]\n(ii) … [1]\n(iii) … [2]\nOR\n(iii) … [2]'; f.focus(); fPrev(); };
let editId = null;
function fillChapList(){ const cls = $('fCls').value; $('chapList').textContent = ''; [...new Set([...(CHAPTERS[cls] || []), ...bank.filter(q => q.cls === cls).map(q => q.ch)])].forEach(c => { const o = el('option'); o.value = c; $('chapList').append(o); }); }
$('fCls').onchange = () => { fillChapList(); fillTopicLists($('fCls').value, $('fCh').value.trim()); };
$('fCh').addEventListener('change', () => fillTopicLists($('fCls').value, $('fCh').value.trim()));
$('fTp').addEventListener('focus', () => fillTopicLists($('fCls').value, $('fCh').value.trim()));
$('tagAdd').onclick = () => { const t = $('tagNew').value.trim(); if (!t) return $('tagNew').focus(); if (!tagList().includes(t)){ S.tags = (S.tags || []).concat(t); saveS(); } if (!formTags.includes(t)) formTags.push(t); $('tagNew').value = ''; renderFormTags(); }; $('bCls').onchange = () => { $('fCls').value = $('bCls').value; fillChapList(); };
const mcqShow = () => { $('mcqBox').classList.toggle('hide', $('fSec').value !== 'A'); $('orBox').classList.toggle('hide', $('fSec').value === 'A'); $('caseTpl').classList.toggle('hide', $('fSec').value !== 'E'); };
$('fSec').onchange = mcqShow;
$('fAr').onchange = () => { if ($('fAr').checked){ AR_OPTS.forEach((o, i) => $('fO'+i).value = o); if (!$('fQ').value) $('fQ').value = 'Assertion (A): \nReason (R): '; } };
function clearForm(){ editId = null; formImg = null; dupOk = false; showFormImg(); ['fQ','fAns','fSol','fO0','fO1','fO2','fO3','fStp','fOrQ','fOrAns','fOrSol'].forEach(id => $(id).value = ''); $('orDet').open = false; formTags = []; renderFormTags(); $('fSt').value = 'approved'; $('fChk').checked = false; fPrev(); if ($('smTot')) $('smTot').textContent = ''; $('fAr').checked = false; $('fCor').value = 0; $('formTitle').textContent = 'Add a question'; $('fSave').textContent = 'Save to bank'; }
$('fClear').onclick = () => { clearForm(); $('fStatus').textContent = ''; };
$('fSave').onclick = () => {
  const sec = $('fSec').value, q = $('fQ').value.trim(), ch = $('fCh').value.trim();
  if (!q) return ($('fStatus').textContent = 'Type the question first.');
  if (!ch) return ($('fStatus').textContent = 'Type or pick a chapter.');
  if (!editId && !dupOk){ const d = bank.find(x => norm(x.q) === norm(q)); if (d){ dupOk = true; $('fStatus').textContent = `This question is already in your bank (${d.ch}, Section ${d.sec}). Tap Save again to add it anyway.`; return; }
    const sm = findSimilar({q}, bank.filter(x => x.st !== 'archived')); if (sm){ dupOk = true; $('fStatus').textContent = `A similar question is already in your bank (${sm.q.ch}, Section ${sm.q.sec}, ${simWhy(sm.sc)}): “${shortQ(sm.q.q)}”. Tap Save again to add it anyway.`; return; } }
  const old = bank.find(x => x.id === editId);
  const item = {id:editId || uid(), cls:$('fCls').value, sec, ch, diff:$('fDiff').value, marks:SEC_MARKS[sec], q, answer:$('fAns').value.trim(), solution:$('fSol').value.trim()};
  if ($('fFd').value) item.fd = $('fFd').value; if ($('fYr').value.trim()) item.yr = $('fYr').value.trim();
  if (sec !== 'A' && $('fOrQ').value.trim()) item.alt = {q:$('fOrQ').value.trim(), answer:$('fOrAns').value.trim(), solution:$('fOrSol').value.trim()};
  if ($('fTp').value.trim()) item.tp = $('fTp').value.trim(); if ($('fStp').value.trim()) item.stp = $('fStp').value.trim(); if (formTags.length) item.tags = formTags.slice(); if ($('fSt').value !== 'approved') item.st = $('fSt').value;
  if ($('fTy').value) item.ty = $('fTy').value; if ($('fPb').value) item.pb = $('fPb').value;
  if (formImg) item.img = formImg;
  if ($('fChk').checked) item.chk = (old && old.chk) || Date.now();
  if (old){ if (old.used) item.used = old.used; if (old.last) item.last = old.last; }
  if (sec === 'A'){
    const opts = [0,1,2,3].map(i => $('fO'+i).value.trim());
    if (opts.some(o => !o)) return ($('fStatus').textContent = 'Fill all four options.');
    item.options = opts; item.correct = +$('fCor').value; item.ar = $('fAr').checked;
  }
  const i = bank.findIndex(x => x.id === item.id);
  if (i >= 0) bank[i] = item; else bank.unshift(item);
  saveBank(); $('fStatus').textContent = i >= 0 ? 'Question updated.' : 'Saved. Add the next one.';
  clearForm(); $('fCh').value = item.ch; renderList();
};
function editQ(q){
  editId = q.id; fillFolderSelects(); $('fFd').value = q.fd || ''; $('fYr').value = q.yr || ''; $('fTp').value = q.tp || ''; $('fStp').value = q.stp || ''; formTags = (q.tags || []).slice(); renderFormTags(); $('fSt').value = q.st || 'approved'; $('fChk').checked = !!q.chk; $('fCls').value = q.cls; $('fSec').value = q.sec; $('fDiff').value = q.diff || 'Medium'; $('fTy').value = q.ty || ''; $('fPb').value = q.pb || ''; $('fCh').value = q.ch; $('fQ').value = q.q;
  $('fAns').value = q.answer || ''; $('fSol').value = q.solution || '';
  $('fOrQ').value = q.alt ? q.alt.q || '' : ''; $('fOrAns').value = q.alt ? q.alt.answer || '' : ''; $('fOrSol').value = q.alt ? q.alt.solution || '' : ''; $('orDet').open = !!(q.alt && q.alt.q);
  [0,1,2,3].forEach(i => $('fO'+i).value = q.options ? (q.options[i] || '') : ''); $('fCor').value = q.correct || 0; $('fAr').checked = !!q.ar;
  formImg = q.img ? clone(q.img) : null; showFormImg();
  $('formTitle').textContent = 'Edit question'; $('fSave').textContent = 'Update question'; mcqShow(); fillChapList(); fPrev();
  hubReveal($('fQ')).scrollIntoView({behavior:'smooth', block:'center'});
}
let lastDeleted = null;
function filters(){ return {cls:$('lCls').value, sec:$('lSec').value, ch:$('lCh').value, diff:$('lDiff').value, fd:$('lFd').value, tp:$('lTp').value, tag:$('lTag').value, st:$('lSt').value, chk:$('lChk').value, ty:$('lTy').value, pb:$('lPb').value, find:$('lFind').value.trim().toLowerCase().replace(/[\\$]/g, ' ').replace(/\s+/g, ' ').trim(), cp:QB.q.cp, dup:QB.q.dup, pick:QB.q.pick, fig:QB.q.fig, iss:QB.q.iss}; }
function shown(){ const f = filters(); return bank.filter(q => qMatch(q, f)); }
function lStatus(t, undo){
  const p = $('lStatus'); p.textContent = t;
  if (undo){ const u = el('button', 'Undo', 'small'); u.style.marginLeft = '8px'; u.onclick = () => { if (!lastDeleted) return; bank = bank.concat(lastDeleted); lastDeleted = null; saveBank(); lStatus('Restored.'); renderList(); }; p.append(u); }
}
function renderOverview(){
  const cls = $('lCls').value, f = filters(), keys = Object.keys(TYPES);
  const fdv = $('lFd').value, src = bank.filter(q => (!cls || q.cls === cls) && (fdv === '*' || (q.fd || '') === fdv));
  const groups = {};
  src.forEach(q => { const k = (cls ? '' : q.cls + '|') + q.ch; (groups[k] = groups[k] || {cls:q.cls, ch:q.ch, n:{}}).n[q.sec] = (groups[k].n[q.sec] || 0) + 1; });
  const t = $('overview'); t.textContent = '';
  const hr = el('tr'); hr.append(el('th', 'Chapter')); keys.forEach(k => hr.append(el('th', k))); hr.append(el('th', 'All')); t.append(hr);
  const cell = (n, ch, sec, gcls) => {
    const td = el('td'), b = el('button', String(n || 0)); if (!n) b.className = 'zero';
    if (f.ch === ch && f.sec === sec && n) b.classList.add('on');
    b.setAttribute('aria-label', `${ch || 'All chapters'} section ${sec || 'all'}: ${n || 0} questions`);
    b.onclick = () => { if (gcls && !cls) $('lCls').value = gcls; $('lCh').value = ch; $('lSec').value = sec; renderList(); $('list').scrollIntoView({behavior:'smooth'}); };
    td.append(b); return td;
  };
  Object.values(groups).sort((a, b) => a.cls.localeCompare(b.cls) || a.ch.localeCompare(b.ch)).forEach(g => {
    const tr = el('tr'); tr.append(el('td', cls ? g.ch : `${g.ch} (${g.cls})`));
    keys.forEach(k => tr.append(cell(g.n[k], g.ch, k, g.cls)));
    tr.append(cell(Object.values(g.n).reduce((a, b) => a + b, 0), g.ch, '', g.cls)); t.append(tr);
  });
  const tot = el('tr', null, 'tot'); tot.append(el('td', 'Total'));
  keys.forEach(k => tot.append(cell(src.filter(q => q.sec === k).length, '', k))); tot.append(cell(src.length, '', ''));
  t.append(tot);
  if (!src.length){ t.textContent = ''; const tr = el('tr'), td = el('td', 'No questions yet.'); tr.append(td); t.append(tr); }
}
function fillTagTopicFilters(){
  const keepTp = $('lTp').value, keepTag = $('lTag').value, keepMv = $('mvTag').value, cls = $('lCls').value, ch = $('lCh').value;
  const tps = [...new Set(bank.filter(q => (!cls || q.cls === cls) && (!ch || q.ch === ch)).map(q => q.tp).filter(Boolean))].sort();
  $('lTp').textContent = ''; const a = el('option', 'All topics'); a.value = ''; $('lTp').append(a); tps.forEach(t => { const o = el('option', t); o.value = t; $('lTp').append(o); });
  $('lTp').value = tps.includes(keepTp) ? keepTp : '';
  $('lTag').textContent = ''; const b = el('option', 'All tags'); b.value = ''; $('lTag').append(b); tagList().forEach(t => { const o = el('option', t); o.value = t; $('lTag').append(o); }); $('lTag').value = tagList().includes(keepTag) ? keepTag : '';
  $('mvTag').textContent = ''; const c = el('option', 'Add no tag'); c.value = ''; $('mvTag').append(c); tagList().forEach(t => { const o = el('option', '+ ' + t); o.value = t; $('mvTag').append(o); }); const d = el('option', 'Remove all tags'); d.value = '\u0000'; $('mvTag').append(d); $('mvTag').value = [...$('mvTag').options].some(o => o.value === keepMv) ? keepMv : '';
}
/* ---------- SIMILAR QUESTIONS: same question with only numbers / a few words changed ---------- */
const SIM_STOP = new Set(['the','a','an','of','is','are','and','to','in','on','if','then','that','be','it','its','by','for','with','as','at','which','what','find','show','prove','value','values','given','following','its']);
function simInfo(t){
  if (t && t._si && t._si.src === t.q) return t._si;
  const txt = typeof t === 'string' ? t : t.q;
  const tok = String(txt || '').toLowerCase().replace(/\\(?:d?frac|sqrt|left|right|text|mathrm)/g, ' ').replace(/\\([a-z]+)/g, ' $1 ')
    .replace(/\d+(?:\.\d+)?/g, ' # ').replace(/[^a-z#]+/g, ' ').trim().split(/\s+/).filter(w => w && !SIM_STOP.has(w)).filter((w, i, a) => !(w === '#' && a[i - 1] === '#'));
  const grams = new Set(tok.length < 4 ? tok : tok.slice(1).map((w, i) => tok[i] + ' ' + w));
  const info = {key:tok.join(' '), grams, n:tok.length};
  if (t && typeof t === 'object'){ try { Object.defineProperty(t, '_si', {value:{...info, src:t.q}, configurable:true, writable:true, enumerable:false}); } catch(e){} }
  return info;
}
function simScore(a, b){ const A = simInfo(a), B = simInfo(b); if (A.n < 3 || B.n < 3) return 0; if (A.key === B.key) return 1;
  if (Math.min(A.grams.size, B.grams.size) / Math.max(A.grams.size, B.grams.size) < 0.6) return 0;
  let c = 0; for (const g of A.grams) if (B.grams.has(g)) c++; return 2 * c / (A.grams.size + B.grams.size); }
const SIM_MIN = 0.78;
function findSimilar(q, pool){ let best = null, bs = 0; for (const x of pool){ if (x === q || (x.id && x.id === q.id)) continue; const sc = simScore(q, x); if (sc > bs){ bs = sc; best = x; } } return bs >= SIM_MIN ? {q:best, sc:bs} : null; }
const simWhy = sc => sc >= 0.999 ? 'same question, only numbers changed' : `${Math.round(sc * 100)}% same words`;
const shortQ = t => { const x = String(t || '').replace(/\s+/g, ' ').trim(); return x.length > 90 ? x.slice(0, 88) + '…' : x; };
function archiveQ(q, on){
  if (on){ q.stPrev = q.st || 'approved'; q.st = 'archived'; S.picks = S.picks.filter(x => x !== q.id); saveS(); }
  else { q.st = q.stPrev && q.stPrev !== 'archived' ? q.stPrev : 'approved'; delete q.stPrev; }
  saveBank(); lStatus(on ? 'Question archived. It stays in the bank but never goes into a paper. Pick “Archived” in the status filter to see or restore it.' : 'Question restored.'); renderList();
  if (!$('simBox').classList.contains('hide')) runSimFind();
}
// compares questions in small steps (about 30 ms at a time) so the phone never freezes on a big bank; a progress line shows while it works
let simRun = 0;
async function runSimFind(){
  const box = $('simBox'), btn = $('simFind'), run = ++simRun; box.textContent = ''; box.classList.remove('hide');
  const rows = targets().filter(q => q.st !== 'archived'), groups = {}; rows.forEach(q => (groups[q.cls + '|' + q.sec] = groups[q.cls + '|' + q.sec] || []).push(q));
  const pairs = [], gs = Object.values(groups), total = gs.reduce((t, g) => t + g.length * (g.length - 1) / 2, 0);
  const prog = el('p', 'Looking for similar questions… 0%', 'hint'), stop = el('button', 'Stop', 'small'), ph = el('div', null, 'bar'); ph.append(prog, stop); box.append(ph);
  let stopped = false; stop.onclick = () => { stopped = true; };
  btn.disabled = true; let done = 0, t0 = performance.now();
  try {
    for (const g of gs) for (let i = 0; i < g.length; i++){
      for (let j = i + 1; j < g.length; j++){ const sc = simScore(g[i], g[j]); if (sc >= SIM_MIN) pairs.push([g[i], g[j], sc]); }
      done += g.length - i - 1;
      if (performance.now() - t0 > 30){
        prog.textContent = `Looking for similar questions… ${total ? Math.round(done / total * 100) : 100}%`;
        await new Promise(r => setTimeout(r, 0)); t0 = performance.now();
        if (run !== simRun || box.classList.contains('hide')) return;   // closed, or started again
        if (stopped) break;
      }
      if (stopped) break;
    }
  } finally { btn.disabled = false; }
  box.textContent = '';
  pairs.sort((a, b) => b[2] - a[2]);
  if (stopped) box.append(el('p', `Stopped at ${total ? Math.round(done / total * 100) : 100}% – showing what was found so far.`, 'hint'));
  const head = el('div', null, 'bar'); head.append(el('b', pairs.length ? `${pairs.length} similar pair${pairs.length > 1 ? 's' : ''} found` : 'No similar questions found in the questions shown.'));
  const cl = el('button', 'Close', 'small'); cl.onclick = () => { box.classList.add('hide'); box.textContent = ''; }; head.append(cl); box.append(head);
  if (pairs.length) box.append(el('p', 'Archive the one you don’t need. Archived questions stay safe but never go into a paper.', 'hint'));
  pairs.slice(0, 100).forEach(([a, b2, sc]) => {
    const it = el('div', null, 'item'); it.append(el('div', `Class ${a.cls} · Section ${a.sec} · ${simWhy(sc)}`, 'tag'));
    [a, b2].forEach(q => { const r = el('div'); r.style.cssText = 'border-left:3px solid var(--line);padding:4px 0 4px 8px;margin:6px 0';
      r.append(el('div', `${q.ch} · ${lvName(q.diff)}${q.used ? ` · used ${q.used}×` : ''}`, 'tag'), elM('div', q.q));
      const bb = el('div', null, 'b'), ar = el('button', 'Archive this', 'small'), ed = el('button', 'Edit', 'small'); ar.onclick = () => archiveQ(q, true); ed.onclick = () => editQ(q); bb.append(ed, ar); r.append(bb); it.append(r); });
    box.append(it);
  });
  if (pairs.length > 100) box.append(el('p', `Showing 100 of ${pairs.length}. Use the filters (class, chapter) to look at fewer.`, 'hint'));
  box.scrollIntoView({behavior:'smooth', block:'start'});
}
$('simFind').onclick = () => runSimFind().catch(e => Err.show('similar questions', e));
let bankLim = 60;
const LV = {Easy:0, Medium:1, Hard:2};
// chapter list that opens on tap; remembers which chapters are open while the app is open
function qbCompact(list, rows){
  QB.open = QB.open || new Set(); QB.glim = QB.glim || {};
  list.dataset.compact = '1';
  const groups = new Map(); rows.forEach(q => { const k = q.cls + '|' + q.ch; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(q); });
  const top = el('div', null, 'qbGTop');
  top.append(el('span', `${groups.size} chapter${groups.size === 1 ? '' : 's'} · tap one to see its questions`, 'hint'));
  if (QB.open.size){ const ca = el('button', 'Close all', 'small'); ca.type = 'button'; ca.onclick = () => { QB.open.clear(); renderList(); }; top.append(ca); }
  list.append(top);
  let cls = '', n = 0;
  groups.forEach((qs, k) => {
    const [c, ch] = k.split('|');
    if (c !== cls && !$('lCls').value){ cls = c; list.append(el('div', `Class ${c}`, 'qbGCls')); }
    const open = QB.open.has(k), secs = {}; qs.forEach(q => secs[q.sec] = (secs[q.sec] || 0) + 1);
    const h = el('button', null, 'qbG' + (open ? ' open' : '')); h.type = 'button'; h.setAttribute('aria-expanded', open);
    h.append(el('span', open ? '▾' : '▸', 'ar'), el('b', ch), el('span', Object.keys(secs).sort().map(s => `${s}·${secs[s]}`).join('  '), 'secs'), el('span', String(qs.length), 'n'));
    h.onclick = () => { if (open) QB.open.delete(k); else QB.open.add(k); renderList(); if (!open) setTimeout(() => h.isConnected || list.querySelector(`[data-gk="${CSS.escape(k)}"]`)?.scrollIntoView({block:'start', behavior:'smooth'}), 30); };
    h.dataset.gk = k; list.append(h);
    if (!open) return;
    const lim = QB.glim[k] || 40, box = el('div', null, 'qbGBody'); let sec = '';
    qs.slice(0, lim).forEach(q => { if (q.sec !== sec){ sec = q.sec; box.append(el('div', `Section ${q.sec} – ${TYPES[q.sec][0]} · ${secs[q.sec]}`, 'grp')); } box.append(qbxRow(q, n++)); });
    if (qs.length > lim){ const mb = el('button', `Show more in this chapter (${qs.length - lim} more)`, 'small full'); mb.type = 'button'; mb.onclick = () => { QB.glim[k] = lim + 60; renderList(); }; box.append(mb); }
    list.append(box);
  });
}
function renderList(){
  fillFolderSelects();
  const chs = [...new Set(bank.filter(q => !$('lCls').value || q.cls === $('lCls').value).map(q => q.ch))].sort(), lc = $('lCh'), keep = lc.value;
  lc.textContent = ''; lc.append(el('option', 'All chapters')); lc.firstChild.value = '';
  chs.forEach(c => { const o = el('option', c); o.value = c; lc.append(o); }); lc.value = chs.includes(keep) ? keep : ''; fillTagTopicFilters();
  QB.dup = qbDupIndex();
  const so = $('qbxSort').value, ord = c => (CHAPTERS[c.cls] || []).indexOf(c.ch) + 1 || 999;
  const rows = shown().sort((a, b) => so === 'lv' ? (LV[a.diff || 'Medium'] - LV[b.diff || 'Medium']) : so === 'unused' ? ((a.used || 0) - (b.used || 0)) : so === 'used' ? ((b.used || 0) - (a.used || 0)) : 0) ;
  if (!so) rows.sort((a, b) => a.cls.localeCompare(b.cls) || ord(a) - ord(b) || a.ch.localeCompare(b.ch) || a.sec.localeCompare(b.sec));
  QB.rows = rows;
  renderFolders();
  { const na = bank.filter(q => q.st === 'archived').length; const nc = bank.filter(q => q.chk && q.st !== 'archived').length; const nd = [...QB.dup.values()].filter(d => d.lvl === 2).length;
    $('bankCount').textContent = `Your bank · ${bank.length - na} questions · ${nc} checked ✓${na ? ` · ${na} archived` : ''}`;
    $('qbxCount').textContent = `${bank.length - na} in bank · ${nc} checked ✓${nd ? ` · ⚠ ${nd} repeats` : ''}`; }
  renderOverview(); renderChips(); renderTree();
  $('delShown').textContent = QB.sel.size ? `Delete ${QB.sel.size} selected` : rows.length ? `Delete ${rows.length} shown` : 'Delete shown'; delete $('delShown').dataset.sure;
  $('delShown').disabled = !rows.length && !QB.sel.size; $('testShown').disabled = !rows.length && !QB.sel.size;
  $('qbxFindX').classList.toggle('hide', !$('lFind').value);
  const list = $('list'); list.textContent = ''; delete list.dataset.compact;
  if (!rows.length) list.append(el('p', bank.length ? 'No questions match. Try “Clear all” above.' : 'The bank is empty. Add your first question below.', 'hint'));
  let grp = '';
  const gc = {}; rows.forEach(x => { const k = x.ch + '|' + x.cls + '|' + x.sec; gc[k] = (gc[k] || 0) + 1; });
  // compact view: only chapter names with counts; questions appear when a chapter is tapped (not while searching or for short lists)
  if (!so && !$('lFind').value.trim() && rows.length > 40){ qbCompact(list, rows); }
  else rows.slice(0, bankLim).forEach((q, i) => {
    if (!so){ const g = `${q.ch} · Class ${q.cls} · Section ${q.sec}`;
      if (g !== grp){ grp = g; const n = gc[q.ch + '|' + q.cls + '|' + q.sec]; list.append(el('div', `${q.ch} (Class ${q.cls}) · Section ${q.sec} – ${TYPES[q.sec][0]} · ${n}`, 'grp')); } }
    list.append(qbxRow(q, i));
  });
  if (list.dataset.compact !== '1' && rows.length > bankLim){ const mb = el('button', `Show more (${rows.length - bankLim} more)`, 'small full'); mb.type = 'button'; mb.onclick = () => { bankLim += 60; renderList(); }; list.append(mb); }
  renderLHead(); renderBulk();
  if (QB.cur && !bank.some(q => q.id === QB.cur)) QB.cur = null;
  if (!QB.cur && qbWide() && rows.length) QB.cur = rows[0].id, list.querySelector('.qrow') && list.querySelector('.qrow').classList.add('cur');
  if (qbWide() || $('qbx').classList.contains('pv-open')) renderPrev();
}
for (const id of ['lCls','lSec','lCh','lDiff','lFd','lTp','lTag','lSt','lTy','lPb','lChk']) $(id).onchange = () => { lStatus(''); bankLim = 60; renderList(); };
{ let ft = 0; $('lFind').oninput = () => { clearTimeout(ft); $('qbxFindX').classList.toggle('hide', !$('lFind').value); ft = setTimeout(() => { bankLim = 60; renderList(); }, 180); }; }
$('fdAdd').onclick = () => { const n = $('fdNew').value.trim(); if (!n) return $('fdNew').focus(); if (!folderList().includes(n)){ S.folders = (S.folders || []).concat(n); saveS(); } $('fdNew').value = ''; lStatus(`Folder “${n}” is ready. Choose it when you add or import questions.`); renderList(); };
document.querySelector('.jump').onclick = e => { const id = e.target.dataset.j; if (id) hubReveal($(id)).closest('.card').scrollIntoView({behavior:'smooth'}); };
$('clearF').onclick = () => { QB.q = {cp:'', dup:false, pick:false, fig:false, iss:false}; $('lFd').value = '*'; for (const id of ['lCls','lSec','lCh','lDiff','lTp','lTag','lSt','lTy','lPb','lChk']) $(id).value = ''; $('lFind').value = ''; lStatus(''); renderList(); };
$('delShown').onclick = () => {
  const b = $('delShown'), rows = targets(); if (!rows.length) return;
  if (!UI.sure(b, `Tap again to delete ${rows.length}`)) return; QB.sel.clear();
  if (rows.length >= 10) makeSnap('before').catch(Err.quiet);
  const ids = new Set(rows.map(q => q.id)); lastDeleted = rows;
  bank = bank.filter(q => !ids.has(q.id)); S.picks = S.picks.filter(x => !ids.has(x)); saveBank(); saveS();
  lStatus(`${rows.length} questions deleted.`, true); renderList();
};
$('chkShown').onclick = () => {
  const rows = targets().filter(q => !q.chk); const b = $('chkShown');
  if (!rows.length) return lStatus(QB.sel.size ? 'All selected questions are already checked ✓.' : 'All shown questions are already checked ✓.');
  if (!UI.sure(b, `Tap again to mark ${rows.length} as checked`)) return;
  const now = Date.now(); rows.forEach(q => q.chk = now); saveBank(); lStatus(`${rows.length} questions marked as checked ✓.`); renderList();
};
$('testShown').onclick = () => {
  const rows = targets(); if (!rows.length) return;
  const cls = $('lCls').value || rows[0].cls;
  S.cls = cls; S.chapters = [...new Set(rows.filter(q => q.cls === cls).map(q => q.ch))];
  if (QB.sel.size) S.picks = [...new Set([...S.picks, ...rows.filter(q => q.cls === cls).map(q => q.id)])];
  saveS();
  document.querySelector('#nav [data-p=make]').click(); setTimeout(() => $('preset').scrollIntoView({behavior:'smooth', block:'center'}), 50);
};
$('mvGo').onclick = () => {
  const rows = targets(), ch = $('mvCh').value.trim(), cls = $('mvCls').value, sec = $('mvSec').value, diff = $('mvDiff').value, fd = $('mvFd').value, tp = $('mvTp').value.trim(), tag = $('mvTag').value, st = $('mvSt').value, ty = $('mvTy').value, pb = $('mvPb').value;
  if (!rows.length) return lStatus('No questions shown or selected.');
  if (!ch && !cls && !sec && !diff && fd === '*' && !tp && !tag && !st && !ty && !pb) return lStatus('Choose what to change first.');
  let moved = 0, skipped = 0;
  rows.forEach(q => {
    if (sec && q.options && sec !== 'A'){ skipped++; }
    if (ch) q.ch = ch; if (cls) q.cls = cls; if (diff) q.diff = diff; if (fd !== '*'){ if (fd) q.fd = fd; else delete q.fd; } if (tp) q.tp = tp; if (tag === '\u0000') delete q.tags; else if (tag && !(q.tags || []).includes(tag)) q.tags = (q.tags || []).concat(tag); if (st){ if (st === 'approved') delete q.st; else q.st = st; } if (ty) q.ty = ty; if (pb){ if (pb === 'SB') delete q.pb; else q.pb = pb; }
    if (sec && !(q.options && sec !== 'A')){ q.sec = sec; q.marks = SEC_MARKS[sec]; }
    moved++;
  });
  saveBank(); $('mvCh').value = ''; $('mvCls').value = ''; $('mvSec').value = ''; $('mvDiff').value = ''; $('mvFd').value = '*'; $('mvTp').value = ''; $('mvTag').value = ''; $('mvSt').value = '';
  if (ch) { $('lCh').value = ''; }
  lStatus(`${moved} questions updated.` + (skipped ? ` ${skipped} MCQs kept in Section A.` : '')); fillChapList(); renderList();
};

/* ---------- QUESTION BROWSER: chapter tree · search + quick filters · list · maths preview · bulk select ---------- */
const QB = {sel:new Set(), cur:null, rows:[], dup:new Map(), q:{cp:'', dup:false, pick:false, fig:false, iss:false}};
const qbWide = () => matchMedia('(min-width:1200px)').matches, qbPhone = () => matchMedia('(max-width:759px)').matches;
const qbTxt = q => [q.q, ...(q.options || []), q.answer, q.solution, q.tp, q.stp, q.ch, q.fd, ...(q.tags || []), q.alt && q.alt.q].filter(Boolean).join(' ').toLowerCase().replace(/[\\$]/g, ' ');
function qMatch(q, f, skip){
  const k = x => !(skip && skip.has(x));
  if (k('chk') && f.chk && (f.chk === 'y') !== !!q.chk) return false;
  if (k('fd') && f.fd !== '*' && (q.fd || '') !== f.fd) return false;
  if (k('tp') && f.tp && (q.tp || '') !== f.tp) return false;
  if (k('tag') && f.tag && !(q.tags || []).includes(f.tag)) return false;
  if (f.st ? (q.st || 'approved') !== f.st : (q.st || 'approved') === 'archived') return false;
  if (f.ty && (f.ty === '-' ? q.ty : q.ty !== f.ty)) return false;
  if (f.pb && (f.pb === '-' ? q.pb : q.pb !== f.pb)) return false;
  if (k('cls') && f.cls && q.cls !== f.cls) return false;
  if (k('sec') && f.sec && q.sec !== f.sec) return false;
  if (k('ch') && f.ch && q.ch !== f.ch) return false;
  if (k('diff') && f.diff && (q.diff || 'Medium') !== f.diff) return false;
  if (f.cp && (f.cp === 'y') !== isComp(q, q.sec)) return false;
  if (f.dup && !QB.dup.has(q.id)) return false;
  if (k('iss') && f.iss && !qHurt(q)) return false;
  if (f.pick && !S.picks.includes(q.id)) return false;
  if (f.fig && !q.img) return false;
  if (f.find){ const t = qbTxt(q); if (!f.find.split(/\s+/).every(w => t.includes(w))) return false; }
  return true;
}
setTimeout(() => { const run = () => { try { if (bank.length > 300) qbDupIndex(); } catch(e) {} }; if (window.requestIdleCallback) requestIdleCallback(run, {timeout:8000}); else run(); }, 4000);
/* repeats: same text (and options) in the same class = “Repeat”; same words with only numbers changed = “Similar” */
// worked out once and kept until the bank changes (it looks at every question, so it is slow on a big bank)
let qbDupMemo = null;
function qbDupIndex(){
  if (qbDupMemo && qbDupMemo.rev === bankRev && qbDupMemo.bank === bank && qbDupMemo.n === bank.length) return qbDupMemo.m;
  const m = qbDupBuild(); qbDupMemo = {rev:bankRev, bank, n:bank.length, m}; return m;
}
function qbDupBuild(){
  const ex = {}, nr = {}, m = new Map(), live = bank.filter(q => q.st !== 'archived');
  const optN = q => (q.options || []).map(o => String(o).toLowerCase().replace(/\d+(?:\.\d+)?/g, '#').replace(/[^a-z#]/g, '')).join('/');
  live.forEach(q => { const a = q.cls + '|' + qKey(q);   // same question typed with or without $ signs / spaces counts as a repeat (ex[a] = ex[a] || []).push(q);
    const si = simInfo(q); if (si.n >= 3){ const b = q.cls + '|' + si.key + '|' + optN(q); (nr[b] = nr[b] || []).push(q); } });
  Object.values(nr).forEach(g => { if (g.length > 1) g.forEach(q => m.set(q.id, {lvl:1, with:g.filter(x => x !== q)})); });
  Object.values(ex).forEach(g => { if (g.length > 1) g.forEach(q => m.set(q.id, {lvl:2, with:g.filter(x => x !== q)})); });
  return m;
}
function qbNear(q){ // close matches by words (for the preview), same class, not already flagged
  const have = new Set(((QB.dup.get(q.id) || {}).with || []).map(x => x.id)), out = [];
  for (const x of bank){ if (x === q || x.cls !== q.cls || x.st === 'archived' || have.has(x.id)) continue; const sc = simScore(q, x); if (sc >= SIM_MIN) out.push([x, sc]); }
  return out.sort((a, b) => b[1] - a[1]).slice(0, 3);
}
function selSet(id, v){ const s = $(id); if (v && ![...s.options].some(o => o.value === v)){ const o = el('option', v); o.value = v; s.append(o); } s.value = v; }
function qbGo(){ lStatus(''); bankLim = 60; renderList(); }
/* quick filter chips */
function renderChips(){
  const box = $('qbxChips'); box.textContent = ''; const f = filters();
  const chip = (lab, on, fn, title) => { const b = el('button', lab, on ? 'on' : ''); b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); if (title) b.title = title; b.onclick = () => { fn(); qbGo(); }; box.append(b); };
  Object.keys(TYPES).forEach(k => chip(k + ' · ' + TYPES[k][1], f.sec === k, () => $('lSec').value = f.sec === k ? '' : k, `Section ${k}`));
  box.append(el('span', null, 'qbx-sep'));
  ['Easy','Medium','Hard'].forEach(d => chip(LV_STAR[d] + ' ' + lvName(d), f.diff === d, () => $('lDiff').value = f.diff === d ? '' : d));
  box.append(el('span', null, 'qbx-sep'));
  chip('Competency', QB.q.cp === 'y', () => QB.q.cp = QB.q.cp === 'y' ? '' : 'y', 'MCQ, A–R, case study, or tagged Competency-based / Case-based');
  chip('Not checked', f.chk === 'n', () => $('lChk').value = f.chk === 'n' ? '' : 'n');
  chip('⚠ Repeats', QB.q.dup, () => QB.q.dup = !QB.q.dup, 'Same question twice, or only numbers changed');
  { const nI = bank.filter(x => x.st !== 'archived' && qHurt(x)).length; if (nI || QB.q.iss) chip(`⚠✗ Problems (${nI})`, QB.q.iss, () => QB.q.iss = !QB.q.iss, 'Corrupted text / maths, or answer missing or marked wrong'); }
  chip('★ Must use', QB.q.pick, () => QB.q.pick = !QB.q.pick);
  chip('Has figure', QB.q.fig, () => QB.q.fig = !QB.q.fig);
  const nOn = ['cls','ch','tp','tag','ty','pb','st'].filter(x => f[x]).length + (f.fd !== '*' ? 1 : 0);
  $('qbxMoreBtn').textContent = nOn ? `Filters (${nOn})` : 'Filters';
  if (nOn || f.sec || f.diff || f.chk || f.find || QB.q.cp || QB.q.dup || QB.q.pick || QB.q.fig || QB.q.iss){ const c = el('button', 'Clear all', 'qbx-clr'); c.type = 'button'; c.onclick = () => $('clearF').click(); box.append(c); }
}
/* left: books, classes, chapters, topics — counts follow the other filters */
function renderTree(){
  const t = $('qbxTree'); t.textContent = ''; const f = filters();
  const hd = el('div', null, 'qbx-th'); hd.append(el('b', 'Chapters')); const x = el('button', '×', 'qbx-x qbx-tclose'); x.type = 'button'; x.setAttribute('aria-label', 'Close chapters'); x.onclick = qbCloseAll; hd.append(x); t.append(hd);
  const node = (lab, n, on, lvl, fn) => { const b = el('button', null, 'qbx-n l' + lvl + (on ? ' on' : '') + (n ? '' : ' zero')); b.type = 'button'; b.append(el('span', lab), el('small', String(n))); b.onclick = () => { fn(); qbGo(); if (qbPhone() && lvl > 0) qbCloseAll(); }; t.append(b); return b; };
  const base = bank.filter(q => qMatch(q, f, new Set(['cls','ch','tp'])));
  node('All questions', base.length, !f.cls && !f.ch && !f.tp, 0, () => { $('lCls').value = ''; $('lCh').value = ''; $('lTp').value = ''; });
  const classes = ['IX','X','XI','XII'].filter(c => base.some(q => q.cls === c));
  classes.forEach(c => {
    const inC = base.filter(q => q.cls === c);
    node('Class ' + c, inC.length, f.cls === c && !f.ch, 0, () => { $('lCls').value = f.cls === c && !f.ch ? '' : c; $('lCh').value = ''; $('lTp').value = ''; });
    if (f.cls !== c && classes.length > 1) return;
    const order = CHAPTERS[c] || [], cnt = {}; inC.forEach(q => cnt[q.ch] = (cnt[q.ch] || 0) + 1);
    const chs = Object.keys(cnt).sort((a, b) => ((order.indexOf(a) + 1) || 999) - ((order.indexOf(b) + 1) || 999) || a.localeCompare(b));
    chs.forEach(ch => {
      const on = f.ch === ch && f.cls === c;
      node(ch, cnt[ch], on && !f.tp, 1, () => { $('lCls').value = c; if (on && !f.tp){ $('lCh').value = ''; } else selSet('lCh', ch); $('lTp').value = ''; });
      if (!on) return;
      const tc = {}; inC.filter(q => q.ch === ch && q.tp).forEach(q => tc[q.tp] = (tc[q.tp] || 0) + 1);
      Object.keys(tc).sort().forEach(tp => node(tp, tc[tp], f.tp === tp, 2, () => selSet('lTp', f.tp === tp ? '' : tp)));
    });
  });
  const fb = bank.filter(q => qMatch(q, f, new Set(['fd']))), fc = {}; fb.forEach(q => fc[q.fd || ''] = (fc[q.fd || ''] || 0) + 1);
  const fds = folderList().filter(d => fc[d]); if (fds.length || fc['']){
    t.append(el('div', 'Books / folders', 'qbx-tsub'));
    node('All books', fb.length, f.fd === '*', 0, () => $('lFd').value = '*');
    fds.forEach(d => node(d, fc[d], f.fd === d, 1, () => $('lFd').value = f.fd === d ? '*' : d));
    if (fc['']) node('Unsorted', fc[''], f.fd === '', 1, () => $('lFd').value = f.fd === '' ? '*' : '');
  }
}
/* centre: one row per question */
function qbBadges(q, box){
  const b = (t, c, ti) => { const s = el('span', t, 'bd' + (c ? ' ' + c : '')); if (ti) s.title = ti; box.append(s); };
  b(q.sec, 'bsec', TYPES[q.sec] ? TYPES[q.sec][0] : ''); const d = q.diff || 'Medium'; b(LV_STAR[d] + ' ' + lvName(d), 'lv-' + d[0].toLowerCase());
  if (q.ty) b(q.ty === 'R' ? 'Rem/Und' : q.ty === 'A' ? 'Apply' : 'Analyse', 'ty', TY_NAME[q.ty]);
  if (isComp(q, q.sec)) b('Comp', 'cp', 'Competency-focused');
  if (q.ar) b('A–R'); if (q.alt && q.alt.q) b('OR'); if (q.img) b('Figure');
  if (q.chk) b('✓', 'ok', 'Checked'); if (S.picks.includes(q.id)) b('★', 'pk', 'Must use');
  if (q.st && q.st !== 'approved') b(q.st, 'st');
  { const r = qIssues(q); if (r.bad.length) b('⚠ Corrupted', 'qb-bad', r.bad.join('; ')); if (r.ans.length) b('✗ Answer', 'qb-ans', r.ans.join('; ')); }
  const dp = QB.dup.get(q.id); if (dp) b(dp.lvl === 2 ? '⚠ Repeat' : '≈ Similar', dp.lvl === 2 ? 'dp' : 'sm', dp.lvl === 2 ? 'Same question is in the bank more than once' : 'Same question with only numbers changed');
}
function qbxRow(q, i){
  const it = el('div', null, 'qrow' + (QB.sel.has(q.id) ? ' sel' : '') + (QB.cur === q.id ? ' cur' : '') + (S.picks.includes(q.id) ? ' picked' : '')); it.dataset.id = q.id; it.setAttribute('role', 'listitem');
  const lb = el('label', null, 'qck'), cb = el('input'); cb.type = 'checkbox'; cb.checked = QB.sel.has(q.id); cb.setAttribute('aria-label', `Select question ${i + 1}`);
  cb.onchange = () => { if (cb.checked) QB.sel.add(q.id); else QB.sel.delete(q.id); it.classList.toggle('sel', cb.checked); renderBulk(); renderLHead(); };
  lb.append(cb);
  const bd = el('div', null, 'qbody'); bd.tabIndex = 0; bd.setAttribute('role', 'button'); bd.setAttribute('aria-label', `Preview question ${i + 1}`);
  const mt = el('div', null, 'qmeta'); mt.append(el('span', (i + 1) + '.', 'qbx-no')); qbBadges(q, mt);
  if (q.fd) mt.append(el('span', q.fd + (q.yr ? ' ' + q.yr : ''), 'qsrc'));
  bd.append(mt, elM('div', q.q, 'qtx'));
  bd.onclick = () => qbOpen(q.id); bd.onkeydown = e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); qbOpen(q.id); } };
  it.append(lb, bd); return it;
}
function renderLHead(){
  const h = $('qbxLHead'); h.textContent = ''; const n = QB.rows.length; if (!n) return;
  const allOn = QB.rows.every(q => QB.sel.has(q.id));
  const lb = el('label', null, 'qck qall'), cb = el('input'); cb.type = 'checkbox'; cb.checked = allOn; cb.indeterminate = !allOn && QB.rows.some(q => QB.sel.has(q.id));
  cb.onchange = () => { QB.rows.forEach(q => cb.checked ? QB.sel.add(q.id) : QB.sel.delete(q.id)); renderList(); };
  lb.append(cb, el('span', allOn ? 'All selected' : `Select all ${n}`)); h.append(lb);
  h.append(el('span', `${n} question${n > 1 ? 's' : ''}${f2txt()}`, 'qbx-ln'));
}
function f2txt(){ const f = filters(); const p = [f.cls && 'Class ' + f.cls, f.ch, f.tp].filter(Boolean); return p.length ? ' · ' + p.join(' › ') : ''; }
/* right: full preview with maths, answer, tags, repeats */
function qbOpen(id){
  QB.cur = id; document.querySelectorAll('#list .qrow.cur').forEach(r => r.classList.remove('cur'));
  const r = document.querySelector(`#list .qrow[data-id="${CSS.escape(String(id))}"]`); if (r) r.classList.add('cur');
  renderPrev();
  if (!qbWide()){ $('qbx').classList.add('pv-open'); $('qbxScrim').classList.remove('hide'); document.body.classList.add('qbx-lock'); $('qbxPrev').scrollTop = 0; const c = $('qbxPrev').querySelector('.pv-close'); if (c) c.focus({preventScroll:true}); }
}
function qbStep(d){
  const i = QB.rows.findIndex(q => q.id === QB.cur); if (i < 0) return; const j = i + d; if (j < 0 || j >= QB.rows.length) return;
  if (j >= bankLim){ bankLim = j + 30; renderList(); }
  qbOpen(QB.rows[j].id); const r = document.querySelector(`#list .qrow[data-id="${CSS.escape(String(QB.rows[j].id))}"]`); if (r && qbWide()) r.scrollIntoView({block:'nearest'});
}
function qbCloseAll(){ $('qbx').classList.remove('pv-open', 'tr-open'); $('qbxScrim').classList.add('hide'); document.body.classList.remove('qbx-lock'); $('qbxTreeBtn').setAttribute('aria-expanded', 'false'); }
function qbSave(q){ saveBank(); renderList(); }
function renderPrev(){
  const p = $('qbxPrev'); p.textContent = ''; const q = bank.find(x => x.id === QB.cur);
  if (!q){ QB.cur = null; p.append(el('div', 'Tap a question to see it here in full, with maths, options, answer and solution.', 'pv-empty')); return; }
  const i = QB.rows.findIndex(x => x.id === q.id);
  const top = el('div', null, 'pv-top');
  const cl = el('button', '← Back', 'small pv-close'); cl.type = 'button'; cl.onclick = qbCloseAll;
  const pv = el('button', '‹', 'small'), nx = el('button', '›', 'small'); pv.type = nx.type = 'button'; pv.setAttribute('aria-label', 'Previous question'); nx.setAttribute('aria-label', 'Next question');
  pv.disabled = i <= 0; nx.disabled = i < 0 || i >= QB.rows.length - 1; pv.onclick = () => qbStep(-1); nx.onclick = () => qbStep(1);
  top.append(cl, el('span', i >= 0 ? `${i + 1} of ${QB.rows.length}` : 'Not in this list', 'pv-pos'), pv, nx); p.append(top);
  p.append(el('div', `Class ${q.cls} · ${q.ch} · Section ${q.sec} (${TYPES[q.sec] ? TYPES[q.sec][1] : ''}, ${q.marks || SEC_MARKS[q.sec] || ''} mark${(q.marks || SEC_MARKS[q.sec]) > 1 ? 's' : ''})`, 'pv-meta'));
  const src = [q.fd && q.fd + (q.yr ? ' ' + q.yr : ''), q.tp && q.tp + (q.stp ? ' › ' + q.stp : ''), q.used ? `used ${q.used}× (last ${new Date(q.last).toLocaleDateString('en-IN')})` : 'not used yet'].filter(Boolean).join(' · ');
  p.append(el('div', src, 'pv-meta'));
  // repeat warning
  const dp = QB.dup.get(q.id), near = qbNear(q);
  if (dp || near.length){
    const w = el('div', null, 'pv-warn'); w.append(el('b', dp && dp.lvl === 2 ? '⚠ This question is in the bank more than once' : '≈ Very similar questions in the bank'));
    const show = [...(dp ? dp.with.map(x => [x, dp.lvl === 2 ? 2 : 1]) : []), ...near].slice(0, 4);
    show.forEach(([x, sc]) => { const r = el('div', null, 'pv-wr'); r.append(el('div', `${x.ch} · Section ${x.sec}${x.fd ? ' · ' + x.fd + (x.yr ? ' ' + x.yr : '') : ''} · ${sc === 2 ? 'exactly the same' : simWhy(sc)}`, 'tag'), elM('div', x.q, 'pv-wq'));
      const bb = el('div', null, 'b'), o = el('button', 'Open', 'small'), a = el('button', 'Archive that one', 'small'); o.type = a.type = 'button'; o.onclick = () => qbOpen(x.id); a.onclick = () => { archiveQ(x, true); renderPrev(); }; bb.append(o, a); r.append(bb); w.append(r); });
    p.append(w);
  }
  // question
  const qb = el('div', null, 'pv-qbox'); qb.append(elM('div', q.q, 'pv-q'));
  if (q.img){ const im = new Image(); im.src = q.img.data; im.alt = 'Figure'; im.className = 'pv-img'; qb.append(im); }
  if (q.options && q.options.length){ const ol = el('ol', null, 'pv-opts'); q.options.forEach((o, k) => { const li = el('li', null, k === q.correct ? 'ok' : ''); li.append(el('span', `(${'abcd'[k]})`, 'pv-ol'), elM('span', o)); if (k === q.correct) li.append(el('span', ' ✓', 'pv-tick')); ol.append(li); }); qb.append(ol); }
  p.append(qb);
  if (q.alt && q.alt.q){ const ob = el('div', null, 'pv-qbox pv-or'); ob.append(el('div', 'OR', 'pv-orh'), elM('div', q.alt.q, 'pv-q')); if (q.alt.answer) ob.append(el('div', 'Answer', 'pv-h'), elM('div', q.alt.answer, 'pv-a')); if (q.alt.solution) ob.append(el('div', 'Solution', 'pv-h'), elM('div', q.alt.solution, 'pv-a')); p.append(ob); }
  if (q.answer || q.solution){ const d = el('details', null, 'pv-ans'); d.open = true; d.append(el('summary', 'Answer & solution'));
    if (q.answer) d.append(el('div', 'Answer', 'pv-h'), elM('div', q.answer, 'pv-a'));
    if (q.solution) d.append(el('div', 'Solution', 'pv-h'), elM('div', q.solution, 'pv-a')); p.append(d); }
  else if (!(q.options && q.correct >= 0)) p.append(el('p', 'No answer or solution saved yet.', 'hint'));
  // tags right here
  const tg = el('div', null, 'pv-tags');
  const seg = (lab, vals, curV, set) => { tg.append(el('div', lab, 'pv-h')); const s = el('div', null, 'seg pv-seg'); vals.forEach(([v, t]) => { const b = el('button', t, curV === v ? 'on' : ''); b.type = 'button'; b.setAttribute('aria-pressed', curV === v ? 'true' : 'false'); b.onclick = () => { set(v); qbSave(q); renderPrev(); }; s.append(b); }); tg.append(s); };
  { const r = qIssues(q); if (r.bad.length || r.ans.length){ const w = el('div', null, 'pv-iss'); r.bad.forEach(x => w.append(el('div', '⚠ ' + x, 'qissline'))); r.ans.forEach(x => w.append(el('div', '✗ ' + x, 'qissline a'))); tg.append(w); } }
  seg('Difficulty', [['Easy','★ Easy'],['Medium','★★ Moderate'],['Hard','★★★ Difficult']], q.diff || 'Medium', v => q.diff = v);
  seg('Problem mark', [['','None'],['ans','✗ Wrong answer'],['bad','⚠ Corrupted']], q.flag || '', v => { if (v) q.flag = v; else delete q.flag; });
  seg('Typology (CBSE)', [['R','Remember'],['A','Apply'],['E','Analyse'],['','Not set']], q.ty || '', v => { if (v) q.ty = v; else delete q.ty; });
  tg.append(el('div', 'Competency & tags', 'pv-h'));
  const ch = el('div', null, 'chips');
  tagList().forEach(t => { const on = (q.tags || []).includes(t), b = el('button', (on ? '✓ ' : '+ ') + t, on ? 'on' : ''); b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.onclick = () => { q.tags = on ? (q.tags || []).filter(x => x !== t) : (q.tags || []).concat(t); if (!q.tags.length) delete q.tags; qbSave(q); renderPrev(); }; ch.append(b); });
  tg.append(ch);
  const auto = (q.sec === 'A' || q.sec === 'E' || q.ar) && !(q.tags || []).some(t => t === 'Competency-based' || t === 'Case-based');
  tg.append(el('p', isComp(q, q.sec) ? (auto ? 'Counts as competency-focused already (MCQ, A–R or case study).' : 'Counts as competency-focused.') : 'Not counted as competency-focused. Tag it Competency-based or Case-based if it is.', 'hint'));
  p.append(tg);
  // actions
  const ac = el('div', null, 'pv-act');
  const btn = (t, c, fn) => { const b = el('button', t, 'small' + (c ? ' ' + c : '')); b.type = 'button'; b.onclick = () => fn(b); ac.append(b); return b; };
  btn(q.chk ? 'Checked ✓' : 'Mark checked', q.chk ? 'main' : '', () => { if (q.chk) delete q.chk; else q.chk = Date.now(); qbSave(q); renderPrev(); });
  btn(S.picks.includes(q.id) ? 'Must use ★' : 'Must use', '', () => { S.picks = S.picks.includes(q.id) ? S.picks.filter(x => x !== q.id) : [...S.picks, q.id]; saveS(); renderList(); renderPrev(); });
  btn(QB.sel.has(q.id) ? 'Selected ✓' : 'Select', '', () => { if (QB.sel.has(q.id)) QB.sel.delete(q.id); else QB.sel.add(q.id); renderList(); renderPrev(); });
  btn('Edit', '', () => { qbCloseAll(); editQ(q); });
  btn(q.st === 'archived' ? 'Restore' : 'Archive', '', () => { archiveQ(q, q.st !== 'archived'); renderPrev(); });
  btn('Delete', '', b => { if (!UI.sure(b, 'Tap again to delete')) return; const nx = QB.rows[i + 1] || QB.rows[i - 1]; lastDeleted = [q]; bank = bank.filter(x => x.id !== q.id); S.picks = S.picks.filter(x => x !== q.id); QB.sel.delete(q.id); saveBank(); saveS(); lStatus('1 question deleted.', true); QB.cur = nx ? nx.id : null; renderList(); renderPrev(); if (!QB.cur) qbCloseAll(); });
  p.append(ac);
  if (!qbWide()) p.append(el('p', 'Swipe left or right for the next question.', 'hint pv-swipe'));
}
/* bottom: bulk actions for ticked questions */
function renderBulk(){
  const b = $('qbxBulk'), ids = [...QB.sel].filter(id => bank.some(q => q.id === id)); QB.sel = new Set(ids);
  b.classList.toggle('hide', !ids.length); $('qbx').classList.toggle('has-sel', !!ids.length); document.body.classList.toggle('qbx-sel', !!ids.length && !$('p-bank').classList.contains('hide'));
  $('mvSum').textContent = ids.length ? `Change the ${ids.length} selected: chapter, class, section, level, folder, topic, tag, status` : 'Change shown questions: chapter, class, section, level, folder, topic, tag, status';
  $('mvGo').textContent = ids.length ? `Apply to ${ids.length} selected` : 'Apply to shown questions';
  $('chkShown').textContent = ids.length ? `Mark ${ids.length} selected as checked ✓` : 'Mark shown as checked ✓';
  $('testShown').textContent = ids.length ? 'Make test from selected' : 'Make test from these';
  if (!ids.length){ b.textContent = ''; return; }
  b.textContent = ''; const sel = () => bank.filter(q => QB.sel.has(q.id));
  const hd = el('div', null, 'qbx-bh'); hd.append(el('b', `${ids.length} selected`));
  const cl = el('button', 'Clear', 'small'); cl.type = 'button'; cl.onclick = () => { QB.sel.clear(); renderList(); if (QB.cur) renderPrev(); }; hd.append(cl); b.append(hd);
  const row = el('div', null, 'qbx-ba');
  const act = (t, fn, c) => { const x = el('button', t, 'small' + (c ? ' ' + c : '')); x.type = 'button'; x.onclick = () => fn(x); row.append(x); };
  const done = msg => { saveBank(); lStatus(msg); renderList(); if (QB.cur) renderPrev(); };
  ['Easy','Medium','Hard'].forEach(d => act(LV_STAR[d] + ' ' + lvName(d), () => { const r = sel(); r.forEach(q => q.diff = d); done(`${r.length} set to ${lvName(d)}.`); }));
  act('+ Competency', () => { const r = sel(); r.forEach(q => { if (!(q.tags || []).includes('Competency-based')) q.tags = (q.tags || []).concat('Competency-based'); }); done(`${r.length} tagged Competency-based.`); });
  act('− Competency', () => { const r = sel(); r.forEach(q => { if (q.tags){ q.tags = q.tags.filter(t => t !== 'Competency-based' && t !== 'Case-based'); if (!q.tags.length) delete q.tags; } }); done(`Competency tag removed from ${r.length}.`); });
  act('Checked ✓', () => { const r = sel(), now = Date.now(); r.forEach(q => q.chk = q.chk || now); done(`${r.length} marked as checked ✓.`); });
  act('★ Must use', () => { const r = sel().map(q => q.id); S.picks = [...new Set([...S.picks, ...r])]; saveS(); lStatus(`${r.length} will go into the next paper.`); renderList(); });
  act('More changes…', () => { $('qbxMore').classList.remove('hide'); $('qbxMoreBtn').setAttribute('aria-expanded', 'true'); $('mvDet').open = true; $('mvDet').scrollIntoView({behavior:'smooth', block:'center'}); });
  act('Make test', () => $('testShown').click());
  act('Archive', () => { const r = sel(); r.forEach(q => { q.stPrev = q.st || 'approved'; q.st = 'archived'; }); S.picks = S.picks.filter(x => !QB.sel.has(x)); saveS(); QB.sel.clear(); done(`${r.length} archived. Pick “Archived” in Filters → status to see them.`); });
  act(`Delete ${ids.length}`, x => { const r = sel(); if (!UI.sure(x, `Tap again to delete ${r.length}`)) return; if (r.length >= 10) makeSnap('before').catch(Err.quiet); lastDeleted = r; bank = bank.filter(q => !QB.sel.has(q.id)); S.picks = S.picks.filter(id => !QB.sel.has(id)); QB.sel.clear(); saveBank(); saveS(); lStatus(`${r.length} questions deleted.`, true); renderList(); renderPrev(); });
  b.append(row);
}
const targets = () => QB.sel.size ? bank.filter(q => QB.sel.has(q.id)) : shown();
$('qbxTreeBtn').onclick = () => { const on = !$('qbx').classList.contains('tr-open'); qbCloseAll(); if (on){ $('qbx').classList.add('tr-open'); $('qbxScrim').classList.remove('hide'); document.body.classList.add('qbx-lock'); $('qbxTreeBtn').setAttribute('aria-expanded', 'true'); } };
$('qbxScrim').onclick = qbCloseAll;
$('qbxMoreBtn').onclick = () => { const h = $('qbxMore').classList.toggle('hide'); $('qbxMoreBtn').setAttribute('aria-expanded', h ? 'false' : 'true'); };
$('qbxFindX').onclick = () => { $('lFind').value = ''; qbGo(); $('lFind').focus(); };
$('qbxSort').onchange = qbGo;
document.addEventListener('keydown', e => {
  if ($('p-bank').classList.contains('hide') || !QB.cur) return;
  if (e.key === 'Escape' && ($('qbx').classList.contains('pv-open') || $('qbx').classList.contains('tr-open'))){ qbCloseAll(); return; }
  if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '') || e.target.isContentEditable) return;
  if (e.key === 'ArrowDown' || e.key === 'j'){ e.preventDefault(); qbStep(1); } else if (e.key === 'ArrowUp' || e.key === 'k'){ e.preventDefault(); qbStep(-1); }
});
{ let sx = 0, sy = 0; const pv = $('qbxPrev');
  pv.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, {passive:true});
  pv.addEventListener('touchend', e => { if (qbWide()) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 70 && Math.abs(dy) < 50) qbStep(dx < 0 ? 1 : -1); }, {passive:true}); }

function parseBulk(text){
  const out = []; let cur = null, mode = 'q';
  const push = () => { if (cur && cur.q.trim()) out.push(cur); };
  for (const raw of text.replace(/\r/g, '').split('\n')){
    const line = raw.trim();
    let m;
    if ((m = line.match(/^Q\s*\d*\s*[.:)\-]\s*(.*)$/i))){ push(); cur = {q:m[1], options:[], answer:'', solution:''}; mode = 'q'; continue; }
    if (!cur) continue;
    if ((m = line.match(/^(Topic|Sub\s*topic|Tags?|Level|Difficulty|Typology|Paper)\s*[:\-]\s*(.*)$/i))){ const k = m[1].toLowerCase().replace(/\s/g, ''), v = m[2].trim(); if (k === 'topic') cur.tp = v; else if (k === 'subtopic') cur.stp = v; else if (k === 'typology'){ const t = tyOf(v); if (t) cur.ty = t; } else if (k === 'paper'){ const d = v.toLowerCase(); cur.pb = d.startsWith('s') ? 'S' : d.startsWith('b') ? 'B' : ''; } else if (k.startsWith('tag')) cur.tags = v.split(/\s*[,;]\s*/).filter(Boolean); else { const d = v.toLowerCase(); cur.diff = d.startsWith('e') ? 'Easy' : d.startsWith('h') ? 'Hard' : 'Medium'; } continue; }
    if ((m = line.match(/^Ans(?:wer)?\s*[.:\-]\s*(.*)$/i))){ cur.answer = m[1]; mode = 'ans'; continue; }
    if ((m = line.match(/^Sol(?:ution)?\s*[.:\-]\s*(.*)$/i))){ cur.solution = m[1]; mode = 'sol'; continue; }
    if (mode === 'q' && /^\(?[a-d]\)/i.test(line)){
      const parts = line.split(/\(?\b([a-d])\)\s*/i).slice(1);
      for (let i = 0; i < parts.length; i += 2) if (parts[i+1] != null) cur.options.push(parts[i+1].trim());
      continue;
    }
    if (mode === 'sol') cur.solution += (cur.solution ? '\n' : '') + line;
    else if (mode === 'q' && !cur.options.length) cur.q += (line || cur.q ? '\n' : '') + line;
  }
  push();
  return out.map(x => ({...x, q:x.q.trim(), solution:x.solution.trim()}));
}
$('bAdd').onclick = () => {
  const ch = $('bCh').value.trim(), secSel = $('bSec').value;
  if (!ch) return ($('bStatus').textContent = 'Type or pick the chapter first.');
  const items = parseBulk($('bText').value);
  if (!items.length) return ($('bStatus').textContent = 'No questions found. Each question must start with “Q:”.');
  const keys = new Set(bank.map(q => norm(q.q)));
  review = items.map(x => {
    const isMcq = x.options.length >= 4, sec = isMcq ? 'A' : (secSel === 'auto' ? 'C' : secSel), r = {keep:true, sec, q:x.q, answer:x.answer || '', solution:x.solution || '', ch:'', tp:x.tp, stp:x.stp, tags:x.tags, diff:x.diff, ty:x.ty, pb:x.pb};
    if (isMcq){ r.options = x.options.slice(0, 4); const l = (String(x.answer).match(/^\(?([a-d])\b/i) || [])[1]; r.correct = l ? 'abcd'.indexOf(l.toLowerCase()) : -1; r.answer = ''; r.ar = /assertion/i.test(x.q) && /reason/i.test(x.q); }
    if (keys.has(norm(x.q))){ r.dup = true; r.keep = false; } else keys.add(norm(x.q));
    return r;
  });
  reviewSrc = 'paste'; $('bStatus').textContent = `Found ${review.length} questions. Check them below, then tap “Save to bank”.`;
  $('bText').dataset.pending = '1'; showReview();
};
KCCAPP.mods.push("bank");
