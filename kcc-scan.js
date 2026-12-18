/* KCC Teacher Pro · module “scan” — fill a marks sheet from photos
   (A) Checked copies: AI (the teacher's own Gemini key) reads name, roll no. and the total marks the teacher wrote; the teacher checks the list, fixes, saves.
   (B) OMR sheets: the app prints a bubble sheet (roll no. + up to 60 MCQs); photos are read on this phone (no internet, no AI) using the 4 black corner squares.
   Nothing is saved until the teacher taps Save on the check list. Part of the app; all modules share one scope. Version v60. */

/* ---------- shared: matching a read roll / name to a student of this test ---------- */
const scNorm = s => String(s || '').toLowerCase().replace(/[^a-z\u0900-\u097f ]+/g, ' ').replace(/\s+/g, ' ').trim();
const scRoll = s => { const t = String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^\d+$/.test(t) ? String(+t) : t; };
function scMatch(list, roll, name){
  const rr = scRoll(roll);
  if (rr){ const hit = list.filter(s => scRoll(s.roll) === rr); if (hit.length === 1) return {s:hit[0], by:'roll'}; if (hit.length > 1 && !scNorm(name)) return {s:null, by:'', multi:hit}; }
  const n = scNorm(name); if (!n) return {s:null, by:''};
  const nt = n.split(' ');
  const scored = list.map(s => {
    const st = scNorm(s.name).split(' '); if (!st[0]) return {s, sc:0};
    const same = nt.filter(w => st.some(x => x === w || (w.length >= 4 && x.length >= 4 && (x.startsWith(w) || w.startsWith(x))))).length;
    return {s, sc:same / Math.max(nt.length, st.length) + (st[0] === nt[0] ? 0.25 : 0)};
  }).filter(o => o.sc >= 0.5).sort((a, b) => b.sc - a.sc);
  if (!scored.length) return {s:null, by:''};
  const close = scored.filter(o => scored[0].sc - o.sc < 0.15);   // two students fit about equally well (e.g. two “Riya”) → ask the teacher
  return close.length > 1 ? {s:null, by:'', multi:close.map(o => o.s)} : {s:scored[0].s, by:'name'};
}
// the check list: one row per photo; the teacher can change the student and the marks before saving
function scReview(box, r, rows, opt){
  const list = sheetStudents(r); box.querySelectorAll('.scRev').forEach(n => n.remove());
  const wrap = el('div', null, 'scRev'), msg = el('p', '', 'hint');
  const table = el('div', null, 'scRows');
  const dupCheck = () => {
    const cnt = {}; rows.forEach(x => { if (x.sid && !x.skip) cnt[x.sid] = (cnt[x.sid] || 0) + 1; });
    rows.forEach(x => { x.el.classList.toggle('dup', !!(x.sid && !x.skip && cnt[x.sid] > 1)); x.el.classList.toggle('bad', !x.skip && !scOk(x, r)); });
    const ok = rows.filter(x => !x.skip && scOk(x, r)).length, dups = Object.values(cnt).filter(n => n > 1).length;
    msg.textContent = `${ok} of ${rows.length} ready to save.` + (dups ? ' ⚠️ Same student chosen twice (red) — fix before saving.' : '') + (rows.some(x => !x.skip && !x.sid) ? ' Choose the student where it says “— choose —”.' : '');
    save.disabled = !ok || dups > 0;
  };
  rows.forEach((x, i) => {
    const it = el('div', null, 'scRow'); x.el = it;
    if (x.img){ const im = new Image(); im.src = x.img; im.alt = 'Photo ' + (i + 1); im.className = 'scThumb'; im.onclick = () => { const w = window.open(); if (w) { const i2 = w.document.createElement('img'); i2.src = x.img; i2.style.maxWidth = '100%'; w.document.body.append(i2); } }; it.append(im); }
    const mid = el('div', null, 'scMid');
    mid.append(el('div', x.read || '', 'tag'));
    const sel = el('select'); sel.setAttribute('aria-label', 'Student for photo ' + (i + 1));
    const o0 = el('option', x.multi ? `— which one? (${x.multi.length} match) —` : '— choose —'); o0.value = ''; sel.append(o0);
    if (x.multi){ const gp = document.createElement('optgroup'); gp.label = 'Most likely'; x.multi.forEach(s => { const o = el('option', `${s.roll ? s.roll + '. ' : ''}${s.name}${s.batch ? ' · ' + s.batch : ''}`); o.value = s.id; gp.append(o); }); sel.append(gp); }
    list.forEach(s => { const o = el('option', `${s.roll ? s.roll + '. ' : ''}${s.name}`); o.value = s.id; sel.append(o); });
    sel.value = x.sid || ''; sel.onchange = () => { x.sid = sel.value; x.by = 'you'; badge.textContent = '✎ chosen by you'; dupCheck(); };
    const badge = el('span', x.by === 'roll' ? '✓ matched by roll no.' : x.by === 'name' ? '≈ matched by name – check' : x.multi ? `⚠️ ${x.multi.length} students with this name – choose` : x.err ? '⚠️ ' + x.err : '— not matched', 'pfPill ' + (x.by === 'roll' ? 'ok' : x.by === 'name' ? 'warn' : 'bad'));
    mid.append(sel, badge);
    if (opt && opt.extra) { const ex = opt.extra(x, () => { mk.value = x.marks; dupCheck(); }); if (ex) mid.append(ex); }
    const right = el('div', null, 'scRight'), mk = el('input'); mk.type = 'number'; mk.inputMode = 'decimal'; mk.step = 'any'; mk.min = '0'; mk.max = String(r.max); mk.value = x.marks == null ? '' : x.marks; mk.setAttribute('aria-label', 'Marks for photo ' + (i + 1));
    mk.oninput = () => { x.marks = mk.value === '' ? '' : +mk.value; dupCheck(); };
    const ab = el('button', 'AB', 'small' + (x.ab ? ' main' : '')); ab.type = 'button'; ab.title = 'Absent';
    ab.onclick = () => { x.ab = !x.ab; ab.classList.toggle('main', x.ab); mk.disabled = x.ab; dupCheck(); }; mk.disabled = !!x.ab;
    const sk = el('button', 'Skip', 'small'); sk.type = 'button'; sk.onclick = () => { x.skip = !x.skip; it.classList.toggle('skipped', x.skip); sk.textContent = x.skip ? 'Use' : 'Skip'; dupCheck(); };
    right.append(el('label', `/ ${r.max}`, 'tag'), mk, ab, sk); it.append(mid, right); table.append(it);
  });
  const save = el('button', 'Save these marks', 'main'); save.type = 'button';
  save.onclick = () => {
    const use = rows.filter(x => !x.skip && scOk(x, r));
    if (r.mode === 'qw') { r.mode = 'total'; UI.toast('This test is now on “Total marks only” (question-wise marks are kept and can be switched back).', {ms:6000}); }
    const before = {}; use.forEach(x => before[x.sid] = r.marks[x.sid] ? JSON.parse(JSON.stringify(r.marks[x.sid])) : null);
    use.forEach(x => { const m = r.marks[x.sid] = r.marks[x.sid] || {}; if (x.ab){ m.ab = true; delete m.total; } else { m.total = +x.marks; m.ab = false; } if (opt && opt.tag) m[opt.tag] = Date.now(); });
    saveResults(); renderSheet(); mtSaved(); wrap.remove();
    UI.toast(`Marks saved for ${use.length} student${use.length === 1 ? '' : 's'}`, {undo:() => { use.forEach(x => { if (before[x.sid]) r.marks[x.sid] = before[x.sid]; else delete r.marks[x.sid]; }); saveResults(); renderSheet(); mtSaved(); UI.toast('Marks put back'); }});
  };
  const bar = el('div', null, 'bar mt8'), cancel = el('button', 'Cancel'); cancel.type = 'button'; cancel.onclick = () => wrap.remove();
  bar.append(save, cancel);
  wrap.append(el('h3', 'Check before saving'), el('p', 'Tap a photo to see it big. Change the student or the marks if anything is wrong. AB = absent.', 'hint'), ...(opt && opt.note ? [el('p', opt.note, 'warnBox m0')] : []), table, msg, bar);
  box.append(wrap); dupCheck(); wrap.scrollIntoView({behavior:'smooth', block:'start'});
}

const scOk = (x, r) => !!x.sid && (x.ab || (x.marks !== '' && x.marks != null && +x.marks >= 0 && +x.marks <= r.max));

/* ---------- (C) a page with many students' marks (register / copy / slip) → AI reads every line ---------- */
const SC_LIST_PROMPT = `This is a phone photo of a page where a teacher wrote marks of many students (register, copy page, slip or printed list).
Read EVERY line that has a student. For each line give the name (as written), the roll number if written, and the marks.
If the student was absent ("AB", "A", "Ab", "absent", "-") set "ab": true and "marks": null.
If a total for the test is written at the top (like "Max 25" or "/25"), give it as "outOf".
Reply ONLY with JSON: {"outOf": number or null, "rows": [{"name": string, "roll": string, "marks": number or null, "ab": true/false, "sure": true/false}]}.
Keep the order of the page. "sure" is false for any line you could not read clearly. Do not invent lines.`;
async function scListRun(box, files){
  const r = curRes; if (!r) return;
  if (!aiKey()) { UI.toast('Needs your free Gemini AI key: Settings → Smart PDF import (AI key).', {err:true, act:['Open', () => { go('setup'); setTimeout(() => setupReveal($('aiKeyCard')).scrollIntoView({behavior:'smooth'}), 60); }]}); return; }
  const list = sheetStudents(r), st = el('p', '', 'status'), stop = el('button', 'Stop', 'small'); stop.type = 'button'; stop.onclick = () => { aiStop = true; };
  const pb = el('div', null, 'bar'); pb.append(st, stop); box.append(pb);
  const ps = t => { st.textContent = t; }, rows = []; aiStop = false;
  try {
    for (let i = 0; i < files.length; i++){
      if (aiStop) break;
      const label = `Page ${i + 1} of ${files.length}`; ps(label + ': preparing…');
      let img; try { img = await readImage(files[i], 2000, 0.85); } catch(e) { continue; }
      let out = null;
      try { out = await aiAsk([{text:SC_LIST_PROMPT}, {inline_data:{mime_type:'image/jpeg', data:img.data.split(',')[1]}}], ps, label); }
      catch(e) { if (String(e && e.message) === 'stop') break; rows.push({img:img.data, sid:'', by:'', marks:'', err:(e && (e.userMsg || e.message)) || 'could not read', read:`Page ${i + 1}: could not read`}); continue; }
      const outOf = out && +out.outOf > 0 ? +out.outOf : null;
      (out && Array.isArray(out.rows) ? out.rows : []).forEach((o, k) => {
        if (!o || (!o.name && !o.roll)) return;
        const m = scMatch(list, o.roll, o.name);
        let marks = typeof o.marks === 'number' && isFinite(o.marks) ? o.marks : '';
        if (marks !== '' && outOf && outOf !== r.max) marks = Math.round(marks / outOf * r.max * 2) / 2;
        rows.push({img:img.data, sid:m.s ? m.s.id : '', by:m.by, multi:m.multi, marks, ab:!!o.ab, err:o.sure === false ? 'unclear – check' : '',
          read:`Page ${i + 1}, line ${k + 1}: ${o.name || '?'}${o.roll ? ' · roll ' + o.roll : ''} · ${o.ab ? 'AB' : o.marks == null ? 'marks ?' : o.marks + (outOf ? '/' + outOf : '')}`});
      });
    }
  } finally { pb.remove(); }
  if (!rows.length) return UI.toast('No lines with students were found in the photo.', {err:true});
  // same name twice (two “Riya”): if the other Riya is already on another line, suggest the one left — the teacher still sees it marked “check”
  const taken = new Set(rows.filter(x => x.sid).map(x => x.sid));
  rows.forEach(x => { if (!x.multi) return; const left = x.multi.filter(s => !taken.has(s.id)); if (left.length === 1){ x.sid = left[0].id; x.by = 'name'; x.err = ''; taken.add(left[0].id); x.read += ` (the other ${x.multi.length > 2 ? 'ones are' : 'one is'} on another line)`; } });
  // students of this test who were not on any page: tell the teacher
  const got = new Set(rows.map(x => x.sid).filter(Boolean)), miss = list.filter(s => !got.has(s.id));
  scReview(box, r, rows, {tag:'list', note:miss.length ? `${miss.length} student${miss.length > 1 ? 's' : ''} of this test ${miss.length > 1 ? 'are' : 'is'} not in the photo: ${miss.slice(0, 8).map(s => s.name).join(', ')}${miss.length > 8 ? '…' : ''}.` : ''});
}

/* ---------- (A) checked copies → AI reads name, roll, marks ---------- */
const SC_PROMPT = `This is a phone photo of a student's checked answer sheet / test copy (Indian school or coaching).
Read three things:
1. the student's name (handwritten or printed, often near the top),
2. the roll number,
3. the TOTAL marks obtained that the TEACHER wrote (usually in red or circled, like "18/25", "18", "18½"). Do NOT add up question marks yourself if a total is written; if only question-wise marks are written and no total, add them up and set "added": true.
Reply ONLY with JSON: {"name": string or "", "roll": string or "", "marks": number or null, "outOf": number or null, "added": true/false, "sure": true/false}.
Use null / "" when you cannot read something. "sure" is false if the photo is blurred or the marks are unclear.`;
async function scAiRun(box, files){
  const r = curRes; if (!r) return;
  if (!aiKey()) { UI.toast('Needs your free Gemini AI key: Settings → Smart PDF import (AI key).', {err:true, act:['Open', () => { go('setup'); setTimeout(() => setupReveal($('aiKeyCard')).scrollIntoView({behavior:'smooth'}), 60); }]}); return; }
  const list = sheetStudents(r), st = el('p', '', 'status'), stop = el('button', 'Stop', 'small'); stop.type = 'button'; stop.onclick = () => { aiStop = true; };
  const pb = el('div', null, 'bar'); pb.append(st, stop); box.append(pb);
  const ps = t => { st.textContent = t; }, rows = []; aiStop = false;
  try {
    for (let i = 0; i < files.length; i++){
      if (aiStop) break;
      const label = `Photo ${i + 1} of ${files.length}`; ps(label + ': preparing…');
      let img; try { img = await readImage(files[i], 1600, 0.8); } catch(e) { rows.push({err:'not a picture', marks:''}); continue; }
      let out = null, err = '';
      try { out = await aiAsk([{text:SC_PROMPT}, {inline_data:{mime_type:'image/jpeg', data:img.data.split(',')[1]}}], ps, label); }
      catch(e) { if (String(e && e.message) === 'stop') break; err = (e && (e.userMsg || e.message)) || 'could not read'; }
      const o = out && typeof out === 'object' ? out : {};
      const m = scMatch(list, o.roll, o.name);
      let marks = typeof o.marks === 'number' && isFinite(o.marks) ? o.marks : '';
      if (marks !== '' && o.outOf && +o.outOf > 0 && +o.outOf !== r.max) marks = Math.round(marks / o.outOf * r.max * 2) / 2;   // written out of a different total → scale to this test
      rows.push({img:img.data, sid:m.s ? m.s.id : '', by:m.by, marks, err:err || (o.sure === false ? 'unclear – check' : ''),
        read:`Read: ${o.name || '?'}${o.roll ? ' · roll ' + o.roll : ''} · ${o.marks == null ? 'marks ?' : o.marks + (o.outOf ? '/' + o.outOf : '')}${o.added ? ' (added up)' : ''}`});
    }
  } finally { pb.remove(); }
  if (!rows.length) return UI.toast('Nothing was read.', {err:true});
  scReview(box, r, rows, {tag:'photo'});
}

/* ---------- (B) OMR sheets ---------- */
// template in mm, inside the page margins (186 × 273 mm usable): 4 corner squares, roll-no. grid, 3 columns × 20 questions
const OMR = {W:184, H:266, sq:7, rollX:[16, 24, 32], rollY0:56, rollDy:7.4, qX:[56, 99, 142], qY0:56, qDy:10.2, bDx:7.5, bD:5.4};
OMR.corner = [[OMR.sq / 2, OMR.sq / 2], [OMR.W - OMR.sq / 2, OMR.sq / 2], [OMR.sq / 2, OMR.H - OMR.sq / 2], [OMR.W - OMR.sq / 2, OMR.H - OMR.sq / 2]];
const omrQ = k => { const c = Math.floor(k / 20), i = k % 20; return {x:OMR.qX[c] + 9, y:OMR.qY0 + i * OMR.qDy}; };   // centre of option A of question k (0-based)
const omrR = (col, d) => ({x:OMR.rollX[col], y:OMR.rollY0 + d * OMR.rollDy});
function omrSheetHtml(r, n){
  const sq = OMR.sq, b = OMR.bD, cell = (x, y, t) => `<i style="left:${(x - b / 2).toFixed(2)}mm;top:${(y - b / 2).toFixed(2)}mm">${t}</i>`;
  let h = `<style>.omr{position:relative;width:${OMR.W}mm;height:${OMR.H}mm;font-family:Arial,sans-serif;color:#111}.omr b.c{position:absolute;width:${sq}mm;height:${sq}mm;background:#000}
    .omr i{position:absolute;width:${b}mm;height:${b}mm;border:0.35mm solid #333;border-radius:50%;box-sizing:border-box;font:normal 6.5pt/${b - 0.7}mm Arial,sans-serif;color:#999;text-align:center}
    .omr .n{position:absolute;font:700 8.5pt Arial,sans-serif;width:7mm;text-align:right}.omr .t{position:absolute;font-size:9pt}.omr .wb{position:absolute;width:7mm;height:7mm;border:0.35mm solid #333;box-sizing:border-box}</style><div class="omr">`;
  OMR.corner.forEach(([x, y]) => { h += `<b class="c" style="left:${x - sq / 2}mm;top:${y - sq / 2}mm"></b>`; });
  h += `<div class="t" style="left:12mm;top:1mm;width:160mm;text-align:center;font:800 13pt Arial,sans-serif">${escH(S.inst || brandTxt())} · OMR answer sheet</div>`;
  h += `<div class="t" style="left:12mm;top:9mm;width:160mm;text-align:center">${escH(r.name)} · Class ${escH(r.cls)}${r.batch ? ' · ' + escH(r.batch) : ''} · ${n} questions</div>`;
  h += `<div class="t" style="left:12mm;top:18mm">Name: ______________________________________</div><div class="t" style="left:118mm;top:18mm">Date: ______________</div>`;
  h += `<div class="t" style="left:12mm;top:27mm;width:165mm;font-size:8pt;color:#333">Fill ONE circle fully and darkly with a black/blue pen or dark pencil. Do not tick or cross. Do not write in the black squares or near them. Roll no.: write it in the boxes and fill the circles below each box (e.g. roll 7 = 0 0 7).</div>`;
  h += `<div class="t" style="left:11mm;top:37mm;font-weight:700">Roll no.</div>`;
  OMR.rollX.forEach(x => { h += `<span class="wb" style="left:${x - 3.5}mm;top:${OMR.rollY0 - 13}mm"></span>`; for (let d = 0; d < 10; d++){ const p = omrR(OMR.rollX.indexOf(x), d); h += cell(p.x, p.y, d); } });
  for (let k = 0; k < n; k++){ const p = omrQ(k); h += `<span class="n" style="left:${p.x - 12}mm;top:${p.y - 2.2}mm">${k + 1}.</span>`; for (let o = 0; o < 4; o++) h += cell(p.x + o * OMR.bDx, p.y, 'ABCD'[o]); }
  h += `<div class="t" style="left:12mm;top:${OMR.H - 9}mm;width:160mm;text-align:center;font-size:7.5pt;color:#555">Keep the sheet flat. Photo: all 4 black squares must be inside the photo.</div>`;
  return h + '</div>';
}
// solve the 8 numbers of a perspective map from 4 template points to 4 photo points
function omrHomog(src, dst){
  const A = [], bb = [];
  for (let i = 0; i < 4; i++){ const [x, y] = src[i], [u, v] = dst[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); bb.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); bb.push(v); }
  for (let c = 0; c < 8; c++){ let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; [bb[c], bb[p]] = [bb[p], bb[c]];
    for (let r = 0; r < 8; r++){ if (r === c) continue; const f = A[r][c] / A[c][c]; for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; bb[r] -= f * bb[c]; } }
  const h = bb.map((v, i) => v / A[i][i]);
  return (x, y) => { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; };
}
// read one photo: find the 4 corner squares, map the template, measure how dark each circle is
async function omrRead(file, n){
  const url = URL.createObjectURL(file), im = new Image();
  await new Promise((ok, bad) => { im.onload = ok; im.onerror = () => bad(new Error('not a picture')); im.src = url; });
  const k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), W = Math.round(im.naturalWidth * k), H = Math.round(im.naturalHeight * k);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d', {willReadFrequently:true}); cx.drawImage(im, 0, 0, W, H); URL.revokeObjectURL(url);
  const px = cx.getImageData(0, 0, W, H).data, g = new Uint8Array(W * H);
  for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (px[i] * 299 + px[i + 1] * 587 + px[i + 2] * 114) / 1000;
  // dark = clearly darker than the area around it (works with shadows and uneven light)
  const I = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++){ let s = 0; for (let x = 0; x < W; x++){ s += g[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + s; } }
  const R = Math.max(15, Math.round(Math.max(W, H) / 16)), dark = new Uint8Array(W * H);
  for (let y = 0; y < H; y++){ const y0 = Math.max(0, y - R), y1 = Math.min(H, y + R + 1); for (let x = 0; x < W; x++){ const x0 = Math.max(0, x - R), x1 = Math.min(W, x + R + 1); const m = (I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0)); dark[y * W + x] = g[y * W + x] < m * 0.72 ? 1 : 0; } }
  // solid square blobs
  // a square has area ≈ 2 × (farthest pixel from its centre)², a filled circle ≈ 3.1 ×, lines and letters much less — true at any tilt
  const seen = new Uint8Array(W * H), cand = [], stack = new Int32Array(W * H), pix = new Int32Array(W * H), minS = Math.max(W, H) * 0.012, maxS = Math.max(W, H) * 0.12;
  for (let p0 = 0; p0 < W * H; p0++){
    if (!dark[p0] || seen[p0]) continue;
    let sp = 0, np = 0, area = 0, sx = 0, sy = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; stack[sp++] = p0; seen[p0] = 1;
    while (sp){ const p = stack[--sp], x = p % W, y = (p - x) / W; pix[np++] = p; area++; sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && dark[p - 1] && !seen[p - 1]){ seen[p - 1] = 1; stack[sp++] = p - 1; } if (x < W - 1 && dark[p + 1] && !seen[p + 1]){ seen[p + 1] = 1; stack[sp++] = p + 1; }
      if (y > 0 && dark[p - W] && !seen[p - W]){ seen[p - W] = 1; stack[sp++] = p - W; } if (y < H - 1 && dark[p + W] && !seen[p + W]){ seen[p + W] = 1; stack[sp++] = p + W; } }
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    if (w < minS || h < minS || w > maxS || h > maxS || w / h < 0.5 || w / h > 2) continue;
    const cxm = sx / area, cym = sy / area; let md = 0;
    let sxx = 0, syy = 0, sxy = 0;
    for (let i = 0; i < np; i++){ const p = pix[i], x = p % W, y = (p - x) / W, dx = x - cxm, dy = y - cym, d = dx * dx + dy * dy; if (d > md) md = d; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
    const ratio = area / Math.max(1, md), tr = sxx + syy, det = sxx * syy - sxy * sxy, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det)), stretch = (tr / 2 + disc) / Math.max(1e-6, tr / 2 - disc);
    if (ratio > 1.5 && ratio < 2.9 && stretch < 2.2) cand.push({x:cxm, y:cym, a:area});   // stretch: two circles joined together are long, a square is not
  }
  if (cand.length < 4) throw new Error('the 4 black corner squares were not found — take the photo again with the whole sheet inside');
  // try groups of 4 big squares; keep the group where the printed circles of the sheet really are (dark outline, white inside and around)
  cand.sort((a, b) => b.a - a.a); cand.length = Math.min(cand.length, 12);
  const at = (u, v) => { const ui = Math.round(u), vi = Math.round(v); return ui < 0 || vi < 0 || ui >= W || vi >= H ? -1 : g[vi * W + ui]; };
  const probes = []; for (let d = 0; d < 10; d += 3) OMR.rollX.forEach((_, c) => probes.push(omrR(c, d))); for (let q = 0; q < n; q += Math.max(1, Math.floor(n / 12))) for (let o = 0; o < 4; o += 3) { const p = omrQ(q); probes.push({x:p.x + o * OMR.bDx, y:p.y}); }
  const ringScore = map => { let s = 0, c = 0; for (const p of probes){ let ring = 0, out = 0, k = 0; for (let a = 0; a < 12; a++){ const ca = Math.cos(a * Math.PI / 6), sa = Math.sin(a * Math.PI / 6), r1 = OMR.bD / 2 - 0.15, r2 = OMR.bD / 2 + 1.1;
        const [u1, v1] = map(p.x + r1 * ca, p.y + r1 * sa), [u2, v2] = map(p.x + r2 * ca, p.y + r2 * sa), g1 = at(u1, v1), g2 = at(u2, v2); if (g1 < 0 || g2 < 0) return -1; ring += g1; out += g2; k++; }
      s += (out - ring) / Math.max(30, out / k * k); c++; } return c ? s / c : -1; };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), want = (OMR.W - OMR.sq) / (OMR.H - OMR.sq);
  let best = null;
  for (let a = 0; a < cand.length; a++) for (let b = a + 1; b < cand.length; b++) for (let c = b + 1; c < cand.length; c++) for (let d = c + 1; d < cand.length; d++){
    const four = [cand[a], cand[b], cand[c], cand[d]], amax = Math.max(...four.map(x => x.a)), amin = Math.min(...four.map(x => x.a)); if (amin < amax * 0.3) continue;
    const pk = f => four.reduce((p, q) => f(q) > f(p) ? q : p), tl = pk(x => -(x.x + x.y)), br = pk(x => x.x + x.y), tr = pk(x => x.x - x.y), bl = pk(x => x.y - x.x);
    if (new Set([tl, tr, bl, br]).size < 4) continue;
    const top = (dist(tl, tr) + dist(bl, br)) / 2, side = (dist(tl, bl) + dist(tr, br)) / 2, got = top / side, sqSide = Math.sqrt((amax + amin) / 2), wantSq = top * OMR.sq / (OMR.W - OMR.sq);
    if (got < want * 0.65 || got > want * 1.5 || sqSide < wantSq * 0.45 || sqSide > wantSq * 2) continue;
    const m = omrHomog(OMR.corner, [tl, tr, bl, br].map(x => [x.x, x.y])), sc = ringScore(m);
    if (!best || sc > best.sc) best = {sc, map:m, tl, tr, bl, br};
  }
  if (!best || best.sc < 0.08) throw new Error('all 4 black corner squares must be in the photo — take it again with the whole sheet inside, from straight above');
  const {map, tl, tr} = best;
  const mmPx = Math.hypot(tr.x - tl.x, tr.y - tl.y) / (OMR.W - OMR.sq);
  // average brightness inside a circle (radius in mm) around a template point
  const avg = (x, y, rad) => { let s = 0, c = 0; for (let dy = -rad; dy <= rad; dy += 0.4) for (let dx = -rad; dx <= rad; dx += 0.4){ if (dx * dx + dy * dy > rad * rad) continue; const [u, v] = map(x + dx, y + dy), ui = Math.round(u), vi = Math.round(v); if (ui < 0 || vi < 0 || ui >= W || vi >= H) continue; s += g[vi * W + ui]; c++; } return c ? s / c : 255; };
  const paper = (x, y) => Math.max(avg(x, y - OMR.bD * 0.85, 0.8), avg(x, y + OMR.bD * 0.85, 0.8));
  // which circle of a group is filled: darkness compared with the paper next to it
  const choose = pts => {
    const f = pts.map(p => { const bg = paper(p.x, p.y); return Math.max(0, (bg - avg(p.x, p.y, OMR.bD * 0.3)) / Math.max(40, bg)); });
    const order = f.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]), [top, second] = [order[0], order[1] || [0, -1]];
    if (top[0] < 0.28) return {v:null, f};
    if (second[0] >= 0.28 && top[0] - second[0] < 0.22) return {v:'multi', f};
    return {v:top[1], f};
  };
  const ans = [];
  for (let q = 0; q < n; q++){ const p = omrQ(q); ans.push(choose([0, 1, 2, 3].map(o => ({x:p.x + o * OMR.bDx, y:p.y}))).v); }
  const digits = OMR.rollX.map((_, col) => choose(Array.from({length:10}, (_, d) => omrR(col, d))).v);
  const roll = digits.every(d => typeof d === 'number') ? String(+digits.join('')) : digits.map(d => typeof d === 'number' ? d : '?').join('');
  // small marked-up picture so the teacher can see what was read
  const ov = document.createElement('canvas'), z = Math.min(1, 520 / Math.max(W, H)); ov.width = Math.round(W * z); ov.height = Math.round(H * z);
  const oc = ov.getContext('2d'); oc.drawImage(cv, 0, 0, ov.width, ov.height); oc.lineWidth = 2;
  const ring = (x, y, col) => { const [u, v] = map(x, y); oc.strokeStyle = col; oc.beginPath(); oc.arc(u * z, v * z, OMR.bD * 0.55 * mmPx * z, 0, 7); oc.stroke(); };
  ans.forEach((a, q) => { const p = omrQ(q); if (typeof a === 'number') ring(p.x + a * OMR.bDx, p.y, '#1a8f3c'); else if (a === 'multi') [0, 1, 2, 3].forEach(o => ring(p.x + o * OMR.bDx, p.y, '#d32f2f')); });
  digits.forEach((d, col) => { if (typeof d === 'number'){ const p = omrR(col, d); ring(p.x, p.y, '#1565c0'); } });
  return {roll, digits, ans, img:ov.toDataURL('image/jpeg', 0.7)};
}
function omrScore(o, ans){ let right = 0, wrong = 0; ans.forEach((a, k) => { if (o.key[k] == null || a == null || a === 'multi') return; /* two circles = no marks, no minus */ if (a === o.key[k]) right++; else wrong++; }); return {right, wrong, marks:Math.max(0, Math.round((right * o.mk - wrong * (o.neg || 0)) * 100) / 100)}; }
function omrPanel(box){
  const r = curRes; box.textContent = ''; if (!r) return;
  const o = r.omr = r.omr || {n:Math.min(60, Math.max(1, r.qs && r.qs.length ? r.qs.length : 20)), key:[], mk:1, neg:0};
  const save = () => saveResults();
  box.append(el('h3', '🔘 OMR sheet (MCQs)'), el('p', 'Step 1: set the answers. Step 2: print the sheet and photocopy it. Step 3: after the test, take a photo of each filled sheet — the app reads them on this phone (no internet).', 'hint'));
  const row = el('div', null, 'row'), nIn = el('input'), mkIn = el('input'), ngIn = el('input');
  [[nIn, 'Questions (1–60)', o.n, 1, 60, 1], [mkIn, 'Marks for each right answer', o.mk, 0, 20, 0.5], [ngIn, 'Minus for each wrong (0 = none)', o.neg || 0, 0, 10, 0.25]].forEach(([inp, lab, v, mn, mx, stp]) => { inp.type = 'number'; inp.min = mn; inp.max = mx; inp.step = stp; inp.value = v; const d = el('div'); d.append(el('label', lab), inp); row.append(d); });
  box.append(row);
  const kb = el('div', null, 'omrKey');
  const drawKey = () => { kb.textContent = ''; for (let q = 0; q < o.n; q++){ const line = el('div', null, 'omrK'); line.append(el('b', `${q + 1}.`)); for (let a = 0; a < 4; a++){ const b = el('button', 'ABCD'[a], o.key[q] === a ? 'on' : ''); b.type = 'button'; b.onclick = () => { o.key[q] = o.key[q] === a ? null : a; save(); drawKey(); keyInfo(); }; line.append(b); } kb.append(line); } };
  const info = el('p', '', 'hint'), keyInfo = () => { const set = o.key.slice(0, o.n).filter(v => v != null).length; info.textContent = `Answer key: ${set} of ${o.n} set.` + (set < o.n ? ' Questions without an answer are not marked.' : ' ✓') + ` Maximum ${Math.round(o.n * o.mk * 100) / 100} marks (this test is out of ${r.max}).`; };
  nIn.onchange = () => { o.n = Math.min(60, Math.max(1, Math.round(+nIn.value || 1))); nIn.value = o.n; save(); drawKey(); keyInfo(); };
  mkIn.onchange = () => { o.mk = Math.max(0, +mkIn.value || 0); save(); keyInfo(); }; ngIn.onchange = () => { o.neg = Math.max(0, +ngIn.value || 0); save(); };
  const kd = el('details', null, 'mt8'); kd.open = !o.key.some(v => v != null); kd.append(el('summary', 'Answer key (tap A/B/C/D)', 'pointer fw6'), kb); box.append(kd, info);
  drawKey(); keyInfo();
  const bar = el('div', null, 'bar mt8'), pr = el('button', '🖨 Print OMR sheet', 'main'); pr.type = 'button'; pr.onclick = () => printReport(omrSheetHtml(r, o.n), 'OMR-' + r.name.replace(/[^\w -]+/g, ''));
  const lab = el('label', null, 'btnfile'), fi = el('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.multiple = true; lab.append(fi, document.createTextNode('📷 Read filled sheets (photos)'));
  const cam = el('label', null, 'btnfile'), ci = el('input'); ci.type = 'file'; ci.accept = 'image/*'; ci.capture = 'environment'; cam.append(ci, document.createTextNode('📸 Camera'));
  bar.append(pr, lab, cam); box.append(bar);
  const go = async files => {
    if (!files.length) return; if (!o.key.slice(0, o.n).some(v => v != null)) return UI.toast('Set the answer key first (Step 1).', {err:true});
    const st = el('p', '', 'status'); box.append(st); const rows = [], list = sheetStudents(r);
    for (let i = 0; i < files.length; i++){
      st.textContent = `Reading sheet ${i + 1} of ${files.length}…`; await new Promise(z => setTimeout(z, 30));
      try {
        const x = await omrRead(files[i], o.n), m = scMatch(list, x.roll, ''), sc = omrScore(o, x.ans);
        const blank = x.ans.filter(a => a == null).length, multi = x.ans.filter(a => a === 'multi').length;
        rows.push({img:x.img, ans:x.ans, sid:m.s ? m.s.id : '', by:m.by, marks:Math.min(sc.marks, r.max), err:x.roll.includes('?') ? 'roll no. not clear' : '',
          read:`Roll ${x.roll} · ${sc.right} right, ${sc.wrong} wrong, ${blank} blank${multi ? `, ${multi} with 2 circles` : ''}`});
      } catch(e) { rows.push({sid:'', by:'', marks:'', err:e.message || 'could not read', read:`Sheet ${i + 1}: ${e.message || 'could not read'}`}); }
    }
    st.remove();
    scReview(box, r, rows, {tag:'omr', extra:(x, upd) => {
      if (!x.ans) return null;
      const d = el('details'); d.append(el('summary', 'See / fix answers', 'pointer hint'));
      const g = el('div', null, 'omrKey small');
      const draw = () => { g.textContent = ''; x.ans.forEach((a, q) => { const line = el('div', null, 'omrK'); line.append(el('b', `${q + 1}.`)); for (let k = 0; k < 4; k++){ const b = el('button', 'ABCD'[k], (a === k ? 'on ' : '') + (o.key[q] === k ? 'key' : '')); b.type = 'button'; b.onclick = () => { x.ans[q] = x.ans[q] === k ? null : k; x.marks = Math.min(omrScore(o, x.ans).marks, r.max); draw(); upd(); }; line.append(b); } if (a === 'multi') line.append(el('span', '2 circles', 'pfPill bad')); g.append(line); }); };
      draw(); d.append(g, el('p', 'Green outline = right answer. Tap to change what the student filled.', 'hint')); return d;
    }});
  };
  fi.onchange = () => { const f = [...fi.files]; fi.value = ''; go(f).catch(e => Err.show('OMR', e)); };
  ci.onchange = () => { const f = [...ci.files]; ci.value = ''; go(f).catch(e => Err.show('OMR', e)); };
}

/* ---------- buttons on the marks sheet ---------- */
(function(){
  const host = $('mtFile') && $('mtFile').closest('.bar'); if (!host) return;
  const bar = el('div', null, 'bar mt10'), c = el('button', '📝 Photo of a marks list (AI)', 'small main'), a = el('button', '📷 Photos of checked copies (AI)', 'small'), b = el('button', '🔘 OMR sheet (MCQs)', 'small');
  a.type = 'button'; b.type = 'button'; c.type = 'button';
  const box = el('div', null, 'scBox hide mt8'); box.id = 'scBox';
  a.onclick = () => {
    box.classList.remove('hide'); box.textContent = '';
    box.append(el('h3', '📷 Marks from photos'), el('p', 'Write the total on each checked copy (like 18/25) as usual. Then choose the photos — one photo per copy, top part with the name and your marks. The AI reads name, roll no. and marks; you check the list before anything is saved. Uses your free Gemini key (about 7 seconds a photo).', 'hint'));
    const bar2 = el('div', null, 'bar'), lab = el('label', null, 'btnfile main'), fi = el('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.multiple = true; lab.append(fi, document.createTextNode('Choose photos'));
    const cam = el('label', null, 'btnfile'), ci = el('input'); ci.type = 'file'; ci.accept = 'image/*'; ci.capture = 'environment'; cam.append(ci, document.createTextNode('📸 Camera'));
    const x = el('button', 'Close', 'small'); x.type = 'button'; x.onclick = () => box.classList.add('hide');
    bar2.append(lab, cam, x); box.append(bar2);
    const run = inp => () => { const f = [...inp.files]; inp.value = ''; if (f.length) scAiRun(box, f).catch(e => Err.show('marks from photos', e)); };
    fi.onchange = run(fi); ci.onchange = run(ci);
  };
  b.onclick = () => { box.classList.remove('hide'); omrPanel(box); };
  c.onclick = () => {
    box.classList.remove('hide'); box.textContent = '';
    box.append(el('h3', '📝 Photo of a marks list'), el('p', 'Write the marks of many students on one page — name or roll no. and marks on each line (AB for absent). Take a photo (more pages = more photos). The AI reads every line; where two students have the same name it asks you; you can change any line before saving.', 'hint'));
    const bar2 = el('div', null, 'bar'), lab = el('label', null, 'btnfile main'), fi = el('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.multiple = true; lab.append(fi, document.createTextNode('Choose photo(s)'));
    const cam = el('label', null, 'btnfile'), ci = el('input'); ci.type = 'file'; ci.accept = 'image/*'; ci.capture = 'environment'; cam.append(ci, document.createTextNode('📸 Camera'));
    const x = el('button', 'Close', 'small'); x.type = 'button'; x.onclick = () => box.classList.add('hide');
    bar2.append(lab, cam, x); box.append(bar2);
    const run = inp => () => { const f = [...inp.files]; inp.value = ''; if (f.length) scListRun(box, f).catch(e => Err.show('marks list photo', e)); };
    fi.onchange = run(fi); ci.onchange = run(ci);
  };
  bar.append(c, a, b); host.after(bar, box);
})();
KCCAPP.mods.push("scan");
