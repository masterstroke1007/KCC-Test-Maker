/* KCC Teacher Pro · module “bank” — Question bank, maths keyboard, similar questions
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v44. */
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
  $('fQ').scrollIntoView({behavior:'smooth', block:'center'});
}
let lastDeleted = null;
function filters(){ return {cls:$('lCls').value, sec:$('lSec').value, ch:$('lCh').value, diff:$('lDiff').value, fd:$('lFd').value, tp:$('lTp').value, tag:$('lTag').value, st:$('lSt').value, chk:$('lChk').value, ty:$('lTy').value, pb:$('lPb').value, find:$('lFind').value.trim().toLowerCase()}; }
function shown(){ const f = filters(); return bank.filter(q => (!f.chk || (f.chk === 'y') === !!q.chk) && (f.fd === '*' || (q.fd || '') === f.fd) && (!f.tp || (q.tp || '') === f.tp) && (!f.tag || (q.tags || []).includes(f.tag)) && (f.st ? (q.st || 'approved') === f.st : (q.st || 'approved') !== 'archived') && (!f.ty || (f.ty === '-' ? !q.ty : q.ty === f.ty)) && (!f.pb || (f.pb === '-' ? !q.pb : q.pb === f.pb)) && (!f.cls || q.cls === f.cls) && (!f.sec || q.sec === f.sec) && (!f.ch || q.ch === f.ch) && (!f.diff || (q.diff || 'Medium') === f.diff) && (!f.find || q.q.toLowerCase().includes(f.find) || (q.tp || '').toLowerCase().includes(f.find))); }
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
function runSimFind(){
  const box = $('simBox'); box.textContent = ''; box.classList.remove('hide');
  const rows = shown().filter(q => q.st !== 'archived'), groups = {}; rows.forEach(q => (groups[q.cls + '|' + q.sec] = groups[q.cls + '|' + q.sec] || []).push(q));
  const pairs = [];
  Object.values(groups).forEach(g => { for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++){ const sc = simScore(g[i], g[j]); if (sc >= SIM_MIN) pairs.push([g[i], g[j], sc]); } });
  pairs.sort((a, b) => b[2] - a[2]);
  const head = el('div', null, 'bar'); head.append(el('b', pairs.length ? `${pairs.length} similar pair${pairs.length > 1 ? 's' : ''} found` : 'No similar questions found in the questions shown.'));
  const cl = el('button', 'Close', 'small'); cl.onclick = () => { box.classList.add('hide'); box.textContent = ''; }; head.append(cl); box.append(head);
  if (pairs.length) box.append(el('p', 'Archive the one you don’t need. Archived questions stay safe but never go into a paper.', 'hint'));
  pairs.slice(0, 100).forEach(([a, b2, sc]) => {
    const it = el('div', null, 'item'); it.append(el('div', `Class ${a.cls} · Section ${a.sec} · ${simWhy(sc)}`, 'tag'));
    [a, b2].forEach(q => { const r = el('div'); r.style.cssText = 'border-left:3px solid var(--line);padding:4px 0 4px 8px;margin:6px 0';
      r.append(el('div', `${q.ch} · ${q.diff || 'Medium'}${q.used ? ` · used ${q.used}×` : ''}`, 'tag'), elM('div', q.q));
      const bb = el('div', null, 'b'), ar = el('button', 'Archive this', 'small'), ed = el('button', 'Edit', 'small'); ar.onclick = () => archiveQ(q, true); ed.onclick = () => editQ(q); bb.append(ed, ar); r.append(bb); it.append(r); });
    box.append(it);
  });
  if (pairs.length > 100) box.append(el('p', `Showing 100 of ${pairs.length}. Use the filters (class, chapter) to look at fewer.`, 'hint'));
  box.scrollIntoView({behavior:'smooth', block:'start'});
}
$('simFind').onclick = runSimFind;
let bankLim = 60;
function renderList(){
  fillFolderSelects();
  const chs = [...new Set(bank.filter(q => !$('lCls').value || q.cls === $('lCls').value).map(q => q.ch))].sort(), lc = $('lCh'), keep = lc.value;
  lc.textContent = ''; lc.append(el('option', 'All chapters')); lc.firstChild.value = '';
  chs.forEach(c => { const o = el('option', c); o.value = c; lc.append(o); }); lc.value = chs.includes(keep) ? keep : ''; fillTagTopicFilters();
  const rows = shown().sort((a, b) => a.cls.localeCompare(b.cls) || a.ch.localeCompare(b.ch) || a.sec.localeCompare(b.sec));
  renderFolders();
  { const na = bank.filter(q => q.st === 'archived').length; const nc = bank.filter(q => q.chk && q.st !== 'archived').length; $('bankCount').textContent = `Your bank · ${bank.length - na} questions · ${nc} checked ✓${na ? ` · ${na} archived` : ''}`; }
  renderOverview();
  $('delShown').textContent = rows.length ? `Delete ${rows.length} shown` : 'Delete shown'; delete $('delShown').dataset.sure;
  $('delShown').disabled = !rows.length; $('testShown').disabled = !rows.length;
  const list = $('list'); list.textContent = '';
  if (!rows.length) list.append(el('p', bank.length ? 'No questions match these filters.' : 'The bank is empty. Add your first question above.', 'hint'));
  let grp = '';
  const gc = {}; rows.forEach(x => { const k = x.ch + '|' + x.cls + '|' + x.sec; gc[k] = (gc[k] || 0) + 1; });
  rows.slice(0, bankLim).forEach(q => {
    const g = `${q.ch} · Class ${q.cls} · Section ${q.sec}`;
    if (g !== grp){ grp = g; const n = gc[q.ch + '|' + q.cls + '|' + q.sec]; list.append(el('div', `${q.ch} (Class ${q.cls}) · Section ${q.sec} – ${TYPES[q.sec][0]} · ${n}`, 'grp')); }
    const it = el('div', null, 'item' + (S.picks.includes(q.id) ? ' picked' : ''));
    it.append(el('div', `${q.chk ? '✓ CHECKED · ' : ''}${q.st && q.st !== 'approved' ? q.st.toUpperCase() + ' · ' : ''}${q.fd ? q.fd + (q.yr ? ' ' + q.yr : '') + ' · ' : ''}${q.tp ? q.tp + (q.stp ? ' › ' + q.stp : '') + ' · ' : ''}${(q.tags || []).length ? '#' + q.tags.join(' #') + ' · ' : ''}${q.ar ? 'Assertion–Reason · ' : ''}${q.alt && q.alt.q ? 'has OR · ' : ''}${q.diff || 'Medium'}${q.ty ? ' · ' + TY_SHORT[q.ty] : ''}${q.pb ? ' · ' + (q.pb === 'S' ? 'Standard only' : 'Basic only') : ''}${q.used ? ` · used ${q.used}× (last ${new Date(q.last).toLocaleDateString('en-IN')})` : ' · not used yet'}`, 'tag'), elM('div', q.q, 'tx'));
    if (q.img){ const im = new Image(); im.src = q.img.data; im.alt = 'Figure'; it.append(im); }
    const b = el('div', null, 'b');
    const pk = el('button', S.picks.includes(q.id) ? 'Must use ✓' : 'Must use', 'small'); pk.onclick = () => { S.picks = S.picks.includes(q.id) ? S.picks.filter(x => x !== q.id) : [...S.picks, q.id]; saveS(); renderList(); };
    const ed = el('button', 'Edit', 'small'); ed.onclick = () => editQ(q);
    const del = el('button', 'Delete', 'small'); del.onclick = () => { if (del.dataset.sure){ lastDeleted = [q]; bank = bank.filter(x => x.id !== q.id); S.picks = S.picks.filter(x => x !== q.id); saveBank(); saveS(); lStatus('1 question deleted.', true); renderList(); } else { del.dataset.sure = 1; del.textContent = 'Tap again to delete'; } };
    const ar = el('button', q.st === 'archived' ? 'Restore' : 'Archive', 'small'); ar.onclick = () => archiveQ(q, q.st !== 'archived');
    const ck = el('button', q.chk ? 'Checked ✓' : 'Mark checked', 'small' + (q.chk ? ' main' : '')); ck.onclick = () => { if (q.chk) delete q.chk; else q.chk = Date.now(); saveBank(); renderList(); };
    b.append(ck, pk, ed, ar, del); it.append(b); list.append(it);
  });
  if (rows.length > bankLim){ const mb = el('button', `Show more (${rows.length - bankLim} more)`, 'small full'); mb.type = 'button'; mb.onclick = () => { bankLim += 60; renderList(); }; list.append(mb); }
}
for (const id of ['lCls','lSec','lCh','lDiff','lFd','lTp','lTag','lSt','lTy','lPb','lChk']) $(id).onchange = () => { lStatus(''); bankLim = 60; renderList(); };
$('lFind').oninput = () => { bankLim = 60; renderList(); };
$('fdAdd').onclick = () => { const n = $('fdNew').value.trim(); if (!n) return $('fdNew').focus(); if (!folderList().includes(n)){ S.folders = (S.folders || []).concat(n); saveS(); } $('fdNew').value = ''; lStatus(`Folder “${n}” is ready. Choose it when you add or import questions.`); renderList(); };
document.querySelector('.jump').onclick = e => { const id = e.target.dataset.j; if (id) $(id).closest('.card').scrollIntoView({behavior:'smooth'}); };
$('clearF').onclick = () => { $('lFd').value = '*'; for (const id of ['lCls','lSec','lCh','lDiff','lTp','lTag','lSt','lTy','lPb','lChk']) $(id).value = ''; $('lFind').value = ''; lStatus(''); renderList(); };
$('delShown').onclick = () => {
  const b = $('delShown'), rows = shown(); if (!rows.length) return;
  if (!UI.sure(b, `Tap again to delete ${rows.length}`)) return;
  if (rows.length >= 10) makeSnap('before').catch(Err.quiet);
  const ids = new Set(rows.map(q => q.id)); lastDeleted = rows;
  bank = bank.filter(q => !ids.has(q.id)); S.picks = S.picks.filter(x => !ids.has(x)); saveBank(); saveS();
  lStatus(`${rows.length} questions deleted.`, true); renderList();
};
$('chkShown').onclick = () => {
  const rows = shown().filter(q => !q.chk); const b = $('chkShown');
  if (!rows.length) return lStatus('All shown questions are already checked ✓.');
  if (!UI.sure(b, `Tap again to mark ${rows.length} as checked`)) return;
  const now = Date.now(); rows.forEach(q => q.chk = now); saveBank(); lStatus(`${rows.length} questions marked as checked ✓.`); renderList();
};
$('testShown').onclick = () => {
  const rows = shown(); if (!rows.length) return;
  const cls = $('lCls').value || rows[0].cls;
  S.cls = cls; S.chapters = [...new Set(rows.filter(q => q.cls === cls).map(q => q.ch))]; saveS();
  document.querySelector('#nav [data-p=make]').click(); setTimeout(() => $('preset').scrollIntoView({behavior:'smooth', block:'center'}), 50);
};
$('mvGo').onclick = () => {
  const rows = shown(), ch = $('mvCh').value.trim(), cls = $('mvCls').value, sec = $('mvSec').value, diff = $('mvDiff').value, fd = $('mvFd').value, tp = $('mvTp').value.trim(), tag = $('mvTag').value, st = $('mvSt').value, ty = $('mvTy').value, pb = $('mvPb').value;
  if (!rows.length) return lStatus('No questions shown.');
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
