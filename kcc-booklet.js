/* KCC Teacher Pro · module “booklet” — Question Bank & Revision booklets, sample questions
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v51. */
/* ---------- DESIGN STUDIO: Question Bank booklet and Revision booklet ---------- */
let notes = {};
Store.define('notes', {label:'notes', def:() => ({}), get:() => notes, set:v => { notes = v; }, sync:{part:'misc'}});
function saveNotes(){ return Store.save('notes'); }
const isBook = () => S.mode === 'qb' || S.mode === 'rev';
const BOOK_NAME = {qb:'Question Bank', rev:'Revision Booklet'};
const GROUP_NAME = {A:'Multiple Choice Questions', AR:'Assertion – Reason Questions', B:'Very Short Answer Questions (2 Marks)', C:'Short Answer Questions (3 Marks)', D:'Long Answer Questions (5 Marks)', E:'Case Study Questions (4 Marks)'};
const srcTag = q => [q.fd === 'PYQ' ? `CBSE${q.yr ? ' ' + q.yr : ''}` : q.fd && q.fd !== 'Other' ? q.fd + (q.yr ? ' ' + q.yr : '') : (q.yr || ''), ...(S.bkTags ? (q.tags || []) : [])].filter(Boolean).join(' · ');
function bookQuestions(){
  return bank.filter(q => q.cls === S.cls && usable(q) && (!S.chapters.length || S.chapters.includes(q.ch)));
}
function buildBooklet(){
  const all = bookQuestions(); if (!all.length) return status('No approved questions match the class, folders, chapters, topics and tags you chose.', true);
  const order = [...(CHAPTERS[S.cls] || [])], chs = [...new Set(all.map(q => q.ch))].sort((a, b) => ((order.indexOf(a) + 1) || 99) - ((order.indexOf(b) + 1) || 99) || a.localeCompare(b));
  const max = +S.bkMax || 0, secOrder = ['A','AR','B','C','D','E'];
  const chapters = chs.map(ch => {
    let qs = all.filter(q => q.ch === ch);
    if (max && qs.length > max){ const tagged = qs.filter(q => (q.tags || []).some(t => /most expected|important|must do/i.test(t))); qs = tagged.concat(shuffle(qs.filter(q => !tagged.includes(q)))).slice(0, max); }
    const groups = [];
    if (S.bkGroup === 'topic'){
      const tps = [...new Set(qs.map(q => q.tp || ''))].sort((a, b) => (a ? 0 : 1) - (b ? 0 : 1) || a.localeCompare(b));
      tps.forEach(t => groups.push({label:t || 'Other questions', qs:qs.filter(q => (q.tp || '') === t).sort((a, b) => secOrder.indexOf(a.ar ? 'AR' : a.sec) - secOrder.indexOf(b.ar ? 'AR' : b.sec))}));
    } else secOrder.forEach(k => { const g = qs.filter(q => (q.ar ? 'AR' : q.sec) === k); if (g.length) groups.push({key:k, label:GROUP_NAME[k], qs:g}); });
    return {ch, groups:groups.map(g => ({...g, qs:g.qs.map(clone)})), notes:S.mode === 'rev' ? (notes[`${S.cls}|${ch}`] || '') : ''};
  });
  const n = chapters.reduce((t, c) => t + c.groups.reduce((u, g) => u + g.qs.length, 0), 0);
  const pid = paper && paper.pid; paper = {booklet:S.mode, chapters, sets:[{label:'', sections:[]}], n}; if (pid) paper.pid = pid;
  cur = 0; if (typeof builtSig !== 'undefined') builtSig = buildSig(); mkGoStep(4);
  status(`${BOOK_NAME[S.mode]} ready: ${n} questions in ${chapters.length} chapter${chapters.length > 1 ? 's' : ''}.`);
}
const bookAnsMode = () => S.bkAns || (S.mode === 'rev' ? 'inline' : 'chapter');
const bookAns = q => q.options ? `(${'abcd'[q.correct]})` + (q.ar ? '' : ' ' + q.options[q.correct]) : (q.answer || '—');
function renderBooklet(p){
  const B = paper; p.classList.toggle('two', S.cols === 2);
  const h = el('div', null, 'ph'); if (S.logo){ const i = new Image(); i.src = S.logo.data; i.alt = 'Logo'; h.append(i); } else h.append(el('span'));
  const t = el('div', null, 't'); t.append(el('b', S.inst)); if (S.line2) t.append(el('div', S.line2)); if (S.teacher) t.append(el('div', S.teacher)); h.append(t); p.append(h);
  p.append(el('div', `${S.title || BOOK_NAME[B.booklet]} · Class ${S.cls} · ${B.n} questions`, 'ttl'));
  const body = el('div', null, 'body'); p.append(body);
  const am = bookAnsMode(), showA = $('showAns').checked;
  B.chapters.forEach((c, ci) => {
    body.append(el('div', `Chapter: ${c.ch}`, 'bkch'));
    if (c.notes){ const nb = el('div', null, 'bknote'); nb.append(el('b', 'Key points & formulae'), elM('div', c.notes)); body.append(nb); }
    let n = 0;
    c.groups.forEach(g => {
      body.append(el('div', g.label, 'sh'));
      if (g.key === 'AR' && S.arCodes !== false) body.append(el('div', 'Codes: ' + arCodes(false), 'sn'));
      g.qs.forEach(q => {
        n++; const row = el('div', null, 'q'); row.append(el('span', `${n}.`, 'n'), elM('span', qText(q), 'tx'));
        const tg = srcTag(q); if (tg) row.append(el('span', `[${tg}]`, 'm'));
        if (q.img){ const im = new Image(); im.src = q.img.data; im.alt = 'Figure'; im.className = 'fig'; im.style.width = Math.min(100, (q.img.size || 6) * 9) + '%'; row.append(im); }
        if (q.options && !(q.ar && S.arCodes !== false)){ const o = el('div', null, 'opts'); q.options.forEach((x, i) => { const sp = el('span', null, 'op'); sp.append(el('span', `(${'abcd'[i]})`), elM('span', x)); o.append(sp); }); row.append(o); }
        if (am === 'inline' || showA) row.append(elM('div', 'Ans: ' + bookAns(q) + (S.bkSol && q.solution ? '\n' + q.solution : ''), 'ans'));
        body.append(row);
      });
    });
  });
}
/* --- Word --- */
function drawChapterBanner(no, name, count){
  const [c, g] = cv(1100, 96); g.fillStyle = '#fff'; g.fillRect(0, 0, 1100, 96); g.textBaseline = 'middle';
  g.save(); rr(g, 3, 6, 1094, 84, 22); g.clip(); g.fillStyle = NAVY; g.fillRect(0, 0, 1100, 96);
  poly(g, [[0, 0], [190, 0], [160, 96], [0, 96]]); g.fillStyle = YEL; g.fill();
  for (let i = 0; i < 3; i++){ poly(g, [[1030 + i * 20, 0], [1042 + i * 20, 0], [1012 + i * 20, 96], [1000 + i * 20, 96]]); g.fillStyle = YEL; g.fill(); }
  g.restore();
  g.fillStyle = NAVY; g.textAlign = 'center'; setFont(g, `Chapter ${no}`, 150, 34, '800'); g.fillText(`Chapter ${no}`, 86, 50);
  g.fillStyle = '#fff'; g.textAlign = 'left'; setFont(g, name, 700, 46, '800'); g.fillText(name, 210, 50);
  g.fillStyle = YEL; g.textAlign = 'right'; setFont(g, `${count} Q`, 110, 30, '700'); g.fillText(`${count} Q`, 990, 50);
  return out(c);
}
function bookOptsXml(q, CW, IND, up){
  const L = q.options.map((o, i) => `(${(up ? 'ABCD' : 'abcd')[i]}) ${o}`), long = Math.max(...L.map(x => TeX.width(x))), step = (CW - IND) / 4, half = IND + (CW - IND) / 2;
  if (long <= (CW < W ? 9 : 24)) return para(rm(L.join('\t'), {}), {ind:[IND, 0], tabs:[1, 2, 3].map(i => ['left', IND + step * i]), after:40});
  const hc = (half - IND) / CHW - 1.5, ok = (a, b) => TeX.width(L[a]) <= hc && TeX.width(L[b] || '') <= hc + 6;
  return para(rm((ok(0, 1) ? `${L[0]}\t${L[1]}` : `${L[0]}\n${L[1]}`) + '\n' + (ok(2, 3) ? `${L[2]}\t${L[3] || ''}` : `${L[2]}\n${L[3] || ''}`), {}), {ind:[IND, 0], tabs:[['left', half]], after:40});
}
function bookAnswersXml(c, CW, IND){
  let x = para(r(`Answers – ${c.ch}`, {b:true, sz:21, color:'1B2A5E'}), {before:80, after:30, head:true, border:true}), n = 0;
  const mcq = [], rest = [];
  c.groups.forEach(g => g.qs.forEach(q => { n++; (q.options ? mcq : rest).push([n, q]); }));
  if (mcq.length) x += para(r(mcq.map(([k, q]) => `${k}. (${'abcd'[q.correct]})`).join('    '), {sz:20}), {after:40});
  rest.forEach(([k, q]) => {
    x += para(r(`${k}.\t`, {b:true, sz:20}) + rm(bookAns(q), {sz:20, b:true}), {ind:[IND, IND], tabs:[['left', IND]], after:S.bkSol && q.solution ? 0 : 30});
    if (S.bkSol && q.solution) x += para(rm(q.solution, {sz:19}), {ind:[IND, 0], after:40});
  });
  return x;
}
function bookBodyXml(CW){
  const kcc = KCC(), IND = kcc ? 560 : 425, am = bookAnsMode(); let body = '';
  paper.chapters.forEach((c, ci) => {
    const count = c.groups.reduce((t, g) => t + g.qs.length, 0), chNo = (CHAPTERS[S.cls] || []).indexOf(c.ch) + 1 || ci + 1;
    if (kcc){ const b = DX.bookBanners[ci]; body += para(drawing(b, CW * 635, Math.round(CW * 635 * b.h / b.w)), {before:ci ? 120 : 0, after:60, head:true}); }
    else body += para(r(`Chapter ${chNo}: ${c.ch}`, {b:true, sz:26}), {before:ci ? 200 : 0, after:60, head:true, border:true});
    if (c.notes){
      body += para(r(' Key points & formulae ', {b:true, sz:20, color:'1B2A5E', shd:'F5C518'}), {after:20, head:true});
      c.notes.split('\n').forEach(l => { if (l.trim()) body += para(r('• ', {b:true, sz:undefined}) + rm(l.replace(/^\s*[•\-*]\s*/, ''), {}), {ind:[300, 300], after:10}); });
      body += para('', {after:60, tiny:true});
    }
    let n = 0;
    c.groups.forEach(g => {
      body += para(r(g.label, {b:true, sz:21, color:kcc ? '1B2A5E' : '000000'}), {before:80, after:30, head:true});
      if (g.key === 'AR' && S.arCodes !== false) body += para(r('Codes: ', {b:true, i:true, sz:18}) + r(arCodes(kcc), {i:true, sz:18}), {after:40, head:true});
      g.qs.forEach(q => {
        n++;
        const num = kcc ? r(` ${n}. `, {b:true, sz:20, bdr:'D7263D', shd:'FCE4E6'}) + r('\t') : r(`${n}.\t`, {b:true});
        const tg = srcTag(q), txt = q.ar ? arRm(qText(q), {}) : rm(qText(q), {});
        body += para(num + txt + (tg ? r(`  [${tg}]`, {i:true, sz:16, color:'7F7F7F'}) : ''), {ind:[IND, IND], tabs:[['left', IND]], after:q.options || q.img || am === 'inline' ? 0 : 70, keep:true});
        if (q.img) body += para(fitImg(q.img, Math.round((q.img.size || 6) * 360000), 4800 * 635), {ind:[IND, 0], after:20});
        if (q.options && !(q.ar && S.arCodes !== false)) body += bookOptsXml(q, CW, IND, kcc);
        if (am === 'inline'){
          body += para(r('Ans: ', {b:true, sz:19, color:'1B2A5E'}) + rm(bookAns(q), {b:true, sz:19}), {ind:[IND, 0], after:S.bkSol && q.solution ? 0 : 70});
          if (S.bkSol && q.solution) body += para(rm(q.solution, {sz:18}), {ind:[IND, 0], after:70});
        } else if (q.options) body += para('', {after:30, tiny:true});
      });
    });
    if (am === 'chapter') body += bookAnswersXml(c, CW, IND);
  });
  if (am === 'end'){
    body += para('<w:r><w:br w:type="page"/></w:r>', {after:0}) + para(r('Answers', {b:true, sz:30, color:'1B2A5E'}), {align:'center', after:80});
    paper.chapters.forEach(c => body += bookAnswersXml(c, CW, KCC() ? 560 : 425));
  }
  return body;
}
function bookDocumentXml(){
  const cols = S.cols, CW = cols === 2 ? (W - GAP) / 2 : W; let body = '';
  if (S.coverOn && cover) body += para(fitImg(cover, W * 635, (16838 - 1400) * 635), {align:'center', after:0}) + para('<w:r><w:br w:type="page"/></w:r>', {after:0, tiny:true});
  if (KCC()){ const m = DX.assets.mast[0]; body += para(drawing(m, W * 635, Math.round(W * 635 * m.h / m.w)), {after:60}); }
  else { const h = headerXml(paper.sets[0], 'paper'); body += h.out + para(r(`${S.title || BOOK_NAME[paper.booklet]}`, {b:true, sz:26}), {align:'center', after:80}); }
  body += para('', {after:0, tiny:true, sect:sectPr(1, 'continuous')});
  body += bookBodyXml(CW);
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}${sectPr(cols, 'continuous')}</w:body></w:document>`;
}
/* --- PDF --- */
function bookPdfHtml(kcc, A){
  const am = bookAnsMode(); let h = '';
  const ansBlock = c => { let x = `<div class="pp-sh" style="text-align:left;border-bottom:1pt solid #1b2a5e">Answers – ${escH(c.ch)}</div>`, n = 0; const mcq = [], rest = []; c.groups.forEach(g => g.qs.forEach(q => { n++; (q.options ? mcq : rest).push([n, q]); })); if (mcq.length) x += `<div class="pp-keyrow">${mcq.map(([k, q]) => `<span><b>${k}.</b> (${'abcd'[q.correct]})</span>`).join('')}</div>`; rest.forEach(([k, q]) => { x += `<div class="pp-q" style="margin-bottom:0.8mm"><span class="pp-n">${k}.</span><b class="pp-tx">${mh(bookAns(q))}</b>${S.bkSol && q.solution ? `<div class="pp-sol" style="margin-left:0">${mh(q.solution)}</div>` : ''}</div>`; }); return x; };
  paper.chapters.forEach((c, ci) => {
    const count = c.groups.reduce((t, g) => t + g.qs.length, 0), chNo = (CHAPTERS[S.cls] || []).indexOf(c.ch) + 1 || ci + 1;
    h += kcc ? `<img class="pp-sech" alt="" src="${safeImg(A.banners[ci].data)}">` : `<div class="pp-bkch">Chapter ${escH(chNo)}: ${escH(c.ch)}</div>`;
    if (c.notes) h += `<div class="pp-note"><b>Key points &amp; formulae</b><ul>${c.notes.split('\n').filter(l => l.trim()).map(l => `<li>${mh(l.replace(/^\s*[•\-*]\s*/, ''))}</li>`).join('')}</ul></div>`;
    let n = 0;
    c.groups.forEach(g => {
      h += `<div class="pp-gh">${escH(g.label)}</div>`;
      if (g.key === 'AR' && S.arCodes !== false) h += `<div class="pp-arc"><i><b>Codes:</b> ${escH(arCodes(kcc))}</i></div>`;
      g.qs.forEach(q => {
        n++; const tg = srcTag(q);
        let b = `<span class="pp-tx">${q.ar ? mh(qText(q)).replace(/(Assertion\s*\(A\)\s*:|Reason\s*\(R\)\s*:)/g, '<b>$1</b>') : mh(qText(q))}</span>${tg ? ` <span class="pp-src">[${escH(tg)}]</span>` : ''}`;
        if (q.img) b += `<img class="pp-fig" alt="" src="${safeImg(q.img.data)}" style="width:${q.img.size || 6}cm">`;
        if (q.options && !(q.ar && S.arCodes !== false)) b += pdfOpts(q, kcc, S.cols === 2, '');
        if (am === 'inline') b += `<div class="pp-ia"><b>Ans:</b> <b>${mh(bookAns(q))}</b>${S.bkSol && q.solution ? `<div>${mh(q.solution)}</div>` : ''}</div>`;
        h += `<div class="pp-q"><span class="pp-n">${n}.</span><div style="display:flow-root">${b}</div></div>`;
      });
    });
    if (am === 'chapter') h += ansBlock(c);
  });
  if (am === 'end') h += `<div style="break-before:page"></div><div class="pp-bkch" style="text-align:center">Answers</div>` + paper.chapters.map(ansBlock).join('');
  return h;
}
const bookCss = () => `.pp-bkch{font:800 15pt "Barlow Condensed",Arial,sans-serif;border-bottom:1.5pt solid #000;margin:3mm 0 1.5mm;break-after:avoid;column-span:none}
  .pp-gh{font-weight:700;color:${S.bw ? '#000' : '#1b2a5e'};margin:2mm 0 1mm;break-after:avoid}
  .pp-note{background:${S.bw ? '#f2f2f2' : '#fff6dc'};border-left:3pt solid ${S.bw ? '#666' : '#f5c518'};padding:1.2mm 2.5mm;margin:1mm 0 2mm;font-size:${(S.fsz || 11) - 0.5}pt}.pp-note ul{margin:0.5mm 0;padding-left:4mm}
  .pp-src{font-size:7.5pt;color:#777;font-style:italic;white-space:nowrap}
  .pp-ia{font-size:9.5pt;color:${S.bw ? '#000' : '#1b2a5e'};margin-top:0.4mm}.pp-ia div{color:#222;white-space:pre-wrap}`;


const QE = 'Quadratic Equations';
const SAMPLE = [
  {sec:'A',q:'The discriminant of 2x² − 4x + 3 = 0 is',options:['−8','8','−4','4'],correct:0,answer:'',solution:'D = b² − 4ac = 16 − 24 = −8'},
  {sec:'A',q:'Which of the following is a quadratic equation?',options:['x² + 1/x = 2','x(x + 3) = x² + 5','(x + 1)² = 2(x − 3)','x³ − x = 4'],correct:2,answer:'',solution:'(x + 1)² = 2(x − 3) gives x² + 7 = 0, which has degree 2.'},
  {sec:'A',q:'If one root of x² + kx − 6 = 0 is 2, then k =',options:['1','−1','2','3'],correct:0,answer:'',solution:'4 + 2k − 6 = 0, so k = 1'},
  {sec:'A',q:'Assertion (A): The equation x² + 4x + 5 = 0 has no real roots.\nReason (R): If D < 0, a quadratic equation has no real roots.',options:AR_OPTS.slice(),correct:0,ar:true,answer:'',solution:'D = 16 − 20 = −4 < 0, so A is true and R explains it.'},
  {sec:'B',q:'Find the roots of 2x² − 7x + 3 = 0 by factorisation.',answer:'x = 3, 1/2',solution:'2x² − 6x − x + 3 = 0\n2x(x − 3) − 1(x − 3) = 0\n(2x − 1)(x − 3) = 0'},
  {sec:'B',q:'Find the value of k for which kx² − 6x + 1 = 0 has two equal roots.',answer:'k = 9',solution:'D = 36 − 4k = 0, so k = 9'},
  {sec:'C',q:'The sum of a number and its reciprocal is 10/3. Find the number.',answer:'3 or 1/3',solution:'x + 1/x = 10/3\n3x² − 10x + 3 = 0\n(3x − 1)(x − 3) = 0'},
  {sec:'D',q:'A train travels 360 km at a uniform speed. If the speed had been 5 km/h more, it would have taken 1 hour less for the same journey. Find the speed of the train.',answer:'40 km/h',solution:'360/x − 360/(x + 5) = 1\nx² + 5x − 1800 = 0\n(x + 45)(x − 40) = 0, so x = 40'},
  {sec:'E',q:'A rectangular park is to be designed whose breadth is 3 m less than its length. Its area is to be 4 m² more than the area of a triangular park already built, whose base equals the breadth of the new park and whose altitude is 12 m.\n(i) If the length is x m, write the breadth. [1]\n(ii) Write the area of the triangular park in terms of x. [1]\n(iii) Form the quadratic equation and find the length of the park. [2]',answer:'(i) (x − 3) m  (ii) 6(x − 3) m²  (iii) 7 m',solution:'x(x − 3) = 6(x − 3) + 4\nx² − 9x + 14 = 0\n(x − 7)(x − 2) = 0; x = 2 gives negative breadth, so x = 7 m'}
];
KCCAPP.mods.push("booklet");
