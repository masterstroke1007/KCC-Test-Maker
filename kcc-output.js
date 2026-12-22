/* KCC Teacher Pro · module “output” — Paper design, Word, PDF, paper check, blueprint, sharing
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v75. */
/* ---------- KCC designed style: drawn header, banner, section headings, watermark ---------- */
const NAVY = '#1b2a5e', YEL = '#f5c518', CREAM = '#fff4cc', FC = '"Barlow Condensed","Roboto Condensed","Arial Narrow",sans-serif';
const TYPE_LONG = {A:'MCQs', B:'Very Short Answer Type', C:'Short Answer Type', D:'Long Answer Type', E:'Case Study / Competency Based'};
function cv(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function rr(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function poly(g, pts){ g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => g.lineTo(p[0], p[1])); g.closePath(); }
function setFont(g, text, maxW, size, weight){ let sz = size; do { g.font = `${weight} ${sz}px ${FC}`; if (g.measureText(text).width <= maxW) break; sz -= 2; } while (sz > 12); return sz; }
function wrapText(g, text, maxW){ const words = String(text).split(/\s+/), out = []; let line = ''; words.forEach(w => { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line){ out.push(line); line = w; } else line = t; }); if (line) out.push(line); return out; }
const loadImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const fontsReady = () => Promise.race([Promise.all(['800','700','600','italic 800','italic 700'].map(w => document.fonts ? document.fonts.load(`${w} 40px "Barlow Condensed"`) : 0)).catch(() => 0), new Promise(ok => setTimeout(ok, 2500))]);
const out = c => ({data:c.toDataURL('image/png'), w:c.width, h:c.height});
function icon(g, type, cx, cy, s, col){
  g.save(); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = Math.max(2, s * 0.1);
  if (type === 'pin'){ g.beginPath(); g.arc(cx, cy - s * 0.12, s * 0.32, Math.PI * 0.85, Math.PI * 0.15); g.lineTo(cx, cy + s * 0.48); g.closePath(); g.fill(); g.fillStyle = YEL; g.beginPath(); g.arc(cx, cy - s * 0.12, s * 0.12, 0, 7); g.fill(); }
  if (type === 'person'){ g.beginPath(); g.arc(cx, cy - s * 0.2, s * 0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx, cy + s * 0.42, s * 0.36, s * 0.3, 0, Math.PI, 0); g.fill(); }
  if (type === 'phone'){ g.translate(cx, cy); g.rotate(-0.6); rr(g, -s * 0.16, -s * 0.42, s * 0.32, s * 0.84, s * 0.1); g.fill(); g.fillStyle = NAVY; g.fillRect(-s * 0.08, -s * 0.22, s * 0.16, s * 0.44); }
  if (type === 'cal'){ rr(g, cx - s * 0.42, cy - s * 0.36, s * 0.84, s * 0.78, s * 0.08); g.stroke(); g.fillRect(cx - s * 0.42, cy - s * 0.36, s * 0.84, s * 0.2); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.fillRect(cx - s * 0.28 + i * s * 0.22, cy - s * 0.02 + j * s * 0.2, s * 0.12, s * 0.1); g.fillRect(cx - s * 0.26, cy - s * 0.48, s * 0.08, s * 0.18); g.fillRect(cx + s * 0.18, cy - s * 0.48, s * 0.08, s * 0.18); }
  if (type === 'clock'){ g.beginPath(); g.arc(cx, cy, s * 0.42, 0, 7); g.stroke(); g.beginPath(); g.moveTo(cx, cy - s * 0.26); g.lineTo(cx, cy); g.lineTo(cx + s * 0.18, cy + s * 0.1); g.stroke(); }
  if (type === 'clip'){ rr(g, cx - s * 0.34, cy - s * 0.38, s * 0.68, s * 0.84, s * 0.06); g.stroke(); g.fillRect(cx - s * 0.16, cy - s * 0.48, s * 0.32, s * 0.16); for (let i = 0; i < 3; i++){ g.fillRect(cx - s * 0.2, cy - s * 0.12 + i * s * 0.18, s * 0.06, s * 0.06); g.fillRect(cx - s * 0.08, cy - s * 0.12 + i * s * 0.18, s * 0.28, s * 0.06); } }
  g.restore();
}
function chapterName(){
  if ((S.chName || '').trim()) return S.chName.trim();
  const used = paper ? [...new Set(paper.sets[0].sections.flatMap(x => x.qs.map(q => q.ch)))] : S.chapters;
  return used.length === 1 ? used[0] : used.length ? 'Mixed Chapters' : (S.chapters.length === 1 ? S.chapters[0] : 'Full Syllabus');
}
function drawMasthead(set, kind, logo){
  const k = 2.06, X = v => Math.round(v * k), [c, g] = cv(2240, X(292));
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.textBaseline = 'middle'; g.textAlign = 'left';
  // logo
  // logo: only the one uploaded in Settings (no built-in logo is drawn when none is uploaded)
  if (logo){ const bw = X(195), bh = X(86), sc = Math.min(bw / logo.width, bh / logo.height); g.drawImage(logo, X(12) + (bw - logo.width * sc) / 2, X(7) + (bh - logo.height * sc) / 2, logo.width * sc, logo.height * sc); }
  g.fillStyle = NAVY; g.fillRect(X(217), X(8), X(4), X(84));
  setFont(g, S.inst, X(530), X(48), '800'); g.fillText(S.inst, X(240), X(26));
  if (S.line2){
    setFont(g, S.line2, X(368), X(25), '700'); const tw = g.measureText(S.line2).width;
    rr(g, X(238), X(52), tw + X(60), X(38), X(19)); g.fillStyle = YEL; g.fill(); icon(g, 'pin', X(262), X(71), X(26), NAVY);
    g.fillStyle = NAVY; g.fillText(S.line2, X(282), X(72));
  }
  poly(g, [[X(805), X(4)], [X(1082), X(4)], [X(1082), X(46)], [X(788), X(46)]]); g.fillStyle = NAVY; g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; setFont(g, S.subject || 'Mathematics', X(260), X(36), '800'); g.fillText(S.subject || 'Mathematics', X(938), X(26)); g.textAlign = 'left';
  rr(g, X(680), X(52), X(400), X(40), X(20)); g.fillStyle = NAVY; g.fill();
  const tName = S.teacher || '', ph = S.phone || '';
  let fs = X(29); g.font = `700 ${fs}px ${FC}`;
  const widthAll = () => { g.font = `700 ${fs}px ${FC}`; const a = g.measureText(tName).width; g.font = `800 ${fs}px ${FC}`; return a + g.measureText(ph).width + X(95); };
  while (widthAll() > X(380) && fs > 12) fs -= 2;
  let x = X(700); icon(g, 'person', x, X(72), X(24), '#fff'); x += X(20);
  g.fillStyle = '#fff'; g.font = `700 ${fs}px ${FC}`; g.fillText(tName, x, X(73)); x += g.measureText(tName).width + X(10);
  if (ph){ g.fillRect(x, X(60), X(2.5), X(24)); x += X(18); icon(g, 'phone', x, X(72), X(24), YEL); x += X(16); g.fillStyle = YEL; g.font = `800 ${fs}px ${FC}`; g.fillText(ph, x, X(73)); }
  g.fillStyle = NAVY; g.fillRect(X(6), X(101), c.width - X(12), X(3));
  // banner
  g.save(); rr(g, X(10), X(120), X(1068), X(88), X(30)); g.fillStyle = NAVY; g.fill(); g.clip();
  g.fillStyle = YEL; for (let i = 0; i < 3; i++) { poly(g, [[X(1030 + i * 20), X(120)], [X(1042 + i * 20), X(120)], [X(1012 + i * 20), X(208)], [X(1000 + i * 20), X(208)]]); g.fill(); }
  g.restore();
  rr(g, X(26), X(110), X(168), X(104), X(18)); g.fillStyle = '#fff'; g.fill(); g.lineWidth = X(5); g.strokeStyle = YEL; g.stroke();
  g.fillStyle = NAVY; g.textAlign = 'center'; g.font = `800 ${X(32)}px ${FC}`; g.fillText('Class', X(110), X(136));
  setFont(g, S.cls, X(140), X(64), 'italic 800'); g.fillText(S.cls, X(110), X(180));
  const bkm = paper && paper.booklet, name = bkm ? (S.testName || BOOK_NAME[bkm]) : ANS_KINDS[kind] || (kind === 'omr' ? 'MCQ Answer Sheet' : (S.testName || 'Test')), no = !bkm && (kind === 'paper' || kind === 'key') ? (S.testNo || '') : '';
  const t1 = no ? `${name} – ` : name;
  let ts = X(76); const tw2 = () => { g.font = `800 ${ts}px ${FC}`; return g.measureText(t1).width + (no ? g.measureText(no).width : 0); };
  while (tw2() > X(540) && ts > 20) ts -= 2;
  const total = tw2(), sx = X(478) - total / 2; g.textAlign = 'left';
  g.fillStyle = '#fff'; g.fillText(t1, sx, X(166)); if (no){ g.fillStyle = YEL; g.fillText(no, sx + g.measureText(t1).width, X(166)); }
  rr(g, X(762), X(113), X(262), X(100), X(18)); g.fillStyle = CREAM; g.fill(); g.lineWidth = X(5); g.strokeStyle = YEL; g.stroke();
  g.fillStyle = NAVY; g.textAlign = 'center'; g.font = `800 ${X(27)}px ${FC}`;
  const cl = bkm && paper.chapters.length > 1 ? ['Chapters', `${paper.chapters.length} chapters`] : [S.chNo ? `Chapter ${S.chNo}` : 'Chapter'].concat(wrapText(g, bkm ? paper.chapters[0].ch : chapterName(), X(236)).slice(0, 2));
  cl.forEach((l, i) => { setFont(g, l, X(240), X(27), '800'); g.fillText(l, X(893), X(163) + (i - (cl.length - 1) / 2) * X(28)); });
  // info bar
  rr(g, X(5), X(226), X(1072), X(62), X(14)); g.fillStyle = '#fff'; g.fill(); g.lineWidth = X(2.5); g.strokeStyle = NAVY; g.stroke();
  g.fillStyle = NAVY; g.fillRect(X(563), X(236), X(2), X(42)); g.fillRect(X(806), X(236), X(2), X(42));
  icon(g, 'cal', X(58), X(257), X(34), NAVY); g.textAlign = 'left';
  const topics = (S.topics || '').trim() || (bkm ? paper.chapters.map(c => c.ch).join(', ') : chapterName());
  g.font = `700 ${X(24)}px ${FC}`; const lab = 'Topic(s): ', lw = g.measureText(lab).width;
  let tfs = X(24); g.font = `600 ${tfs}px ${FC}`; let tl = wrapText(g, topics, X(440) - lw);
  while (tl.length > 2 && tfs > 12){ tfs -= 2; g.font = `600 ${tfs}px ${FC}`; tl = wrapText(g, topics, X(440) - lw); }
  const ty = tl.length > 1 ? X(245) : X(258);
  g.fillStyle = NAVY; g.font = `800 ${X(24)}px ${FC}`; g.fillText(lab, X(90), ty);
  g.font = `600 ${tfs}px ${FC}`; tl.slice(0, 2).forEach((l, i) => g.fillText(l, X(90) + lw, ty + i * X(24)));
  icon(g, 'clock', X(622), X(257), X(34), NAVY);
  const timeTxt = bkm ? `Questions : ${paper.n}` : `Time : ${S.time || '—'}` + (paper && paper.sets.length > 1 ? `  ·  ${set.label}` : '');
  setFont(g, timeTxt, X(150), X(27), '800'); g.fillText(timeTxt, X(646), X(258));
  icon(g, 'clip', X(858), X(257), X(34), NAVY);
  const mm = bkm ? `Class : ${S.cls}` : `Max. Marks : ${paperMarks()}`; setFont(g, mm, X(185), X(27), '800'); g.fillText(mm, X(882), X(258));
  return out(c);
}
function drawSecHead(key, n, m){
  const [c, g] = cv(1100, 84); g.fillStyle = '#fff'; g.fillRect(0, 0, 1100, 84); g.textBaseline = 'middle';
  g.save(); rr(g, 3, 6, 1094, 72, 36); g.clip();
  poly(g, [[0, 0], [292, 0], [262, 84], [0, 84]]); g.fillStyle = NAVY; g.fill();
  poly(g, [[300, 0], [318, 0], [288, 84], [270, 84]]); g.fillStyle = YEL; g.fill(); g.restore();
  rr(g, 3, 6, 1094, 72, 36); g.lineWidth = 4; g.strokeStyle = NAVY; g.stroke();
  g.fillStyle = YEL; g.textAlign = 'left'; setFont(g, `Section – ${key}`, 235, 46, '800'); g.fillText(`Section – ${key}`, 28, 44);
  const right = S.mode === 'test' ? `(${n} × ${m} = ${n * m} Marks)` : `(${n} Questions)`;
  g.font = `700 32px ${FC}`; const rw = g.measureText(right).width;
  g.fillStyle = NAVY; g.textAlign = 'right'; g.fillText(right, 1072, 44);
  g.textAlign = 'left'; setFont(g, `(${TYPE_LONG[key]})`, 1072 - rw - 352, 36, '800'); g.fillText(`(${TYPE_LONG[key]})`, 336, 44);
  return out(c);
}
function drawWatermark(logo){   // only the logo the teacher uploaded – never a built-in mark
  if (!logo) return null;
  const [c, g] = cv(1600, 1100); g.globalAlpha = 0.08; const sz = 900, sc = Math.min(sz / logo.width, sz / logo.height);
  g.drawImage(logo, 800 - logo.width * sc / 2, 550 - logo.height * sc / 2, logo.width * sc, logo.height * sc);
  return out(c);
}
async function makeAssets(kind){
  await fontsReady();
  const logo = S.logo ? await loadImg(S.logo.data) : null;
  const sec = {}; paper.sets.forEach(st => st.sections.forEach(x => { const k = `${x.key}:${x.qs.length}:${x.marks}`; if (!sec[k]) sec[k] = drawSecHead(x.key, x.qs.length, x.marks); }));
  const banners = paper.booklet ? paper.chapters.map((c, i) => drawChapterBanner((CHAPTERS[S.cls] || []).indexOf(c.ch) + 1 || i + 1, c.ch, c.groups.reduce((t, g) => t + g.qs.length, 0))) : [];
  return {mast:paper.sets.map(st => drawMasthead(st, kind, logo)), sec, wm:drawWatermark(logo), banners};
}

/* ---------- Word (.docx), built without any library ---------- */
let W = 10318; const GAP = 360, PAGE_H = 15398;
const KCC = () => S.style === 'kcc';
const BOARD = () => S.style === 'board'; // single-column board-exam look (Roll No. boxes, SET box, roman instructions)
let DX = null; // per-file context: images and drawing ids
const xe = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function r(text, o = {}){
  const pr = `<w:rPr>${o.font?`<w:rFonts w:ascii="${o.font}" w:hAnsi="${o.font}" w:cs="${o.font}"/>`:''}${o.b?'<w:b/>':''}${o.i?'<w:i/>':''}${o.color?`<w:color w:val="${o.color}"/>`:''}${o.sz?`<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>`:''}${o.bdr?`<w:bdr w:val="single" w:sz="8" w:space="0" w:color="${o.bdr}"/>`:''}${o.shd?`<w:shd w:val="clear" w:color="auto" w:fill="${o.shd}"/>`:''}</w:rPr>`;
  return String(text).split('\n').map((line, li) => (li ? `<w:r>${pr}<w:br/></w:r>` : '') + line.split('\t').map((seg, si) => (si ? `<w:r>${pr}<w:tab/></w:r>` : '') + (seg ? `<w:r>${pr}<w:t xml:space="preserve">${xe(seg)}</w:t></w:r>` : '')).join('')).join('');
}
// text with $maths$ → Word runs + real Word equations
/* v75: Word equations: letters and numbers in the paper's font when it is not Cambria (Cambria Math already matches Cambria) */
const mathFont = () => S.mathSame !== false && S.font && S.font !== 'Cambria' ? S.font : '';
function rm(text, o = {}){ return TeX.split(text).map(p => { if (p.m == null) return r(p.t, o); try { return TeX.omml(p.m, o.sz, mathFont()); } catch(e) { return r('$' + p.m + '$', o); } }).join(''); }
function spaceXml(n, ind){
  if (!n) return '';
  const line = S.spStyle === 'blank' ? '' : '<w:pBdr><w:bottom w:val="dotted" w:sz="6" w:space="0" w:color="8C8C8C"/><w:between w:val="dotted" w:sz="6" w:space="0" w:color="8C8C8C"/></w:pBdr>';
  let x = ''; for (let i = 0; i < n; i++) x += `<w:p><w:pPr>${line}<w:spacing w:before="0" w:after="0" w:line="400" w:lineRule="exact"/><w:ind w:left="${ind}"/></w:pPr></w:p>`;
  return x + para('', {after:60, tiny:true});
}
function arRm(text, o = {}){ return String(text).split(AR_LAB).map((t, i) => i % 2 ? r(t, {...o, b:true}) : rm(t, o)).join(''); }
function arPara(up){ return para(r(' Assertion – Reason ', {b:true, sz:21, color:'1B2A5E', shd:'F5C518'}) + r('   Codes: ', {b:true, i:true, sz:18}) + r(arCodes(up), {i:true, sz:18}), {before:40, after:60, head:true}); }
function para(runs, o = {}){
  const tabs = o.tabs ? `<w:tabs>${o.tabs.map(([v,pos]) => `<w:tab w:val="${v}" w:pos="${Math.round(pos)}"/>`).join('')}</w:tabs>` : '';
  const ind = o.ind ? `<w:ind w:left="${o.ind[0]}" w:hanging="${o.ind[1]||0}"/>` : '';
  const bdr = o.border ? '<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="1" w:color="000000"/></w:pBdr>' : '';
  return `<w:p><w:pPr>${o.head || (o.keep && S.keepQ) ? '<w:keepNext/>' : ''}${o.keepLines?'<w:keepLines/>':''}${bdr}${tabs}<w:spacing w:before="${o.before||0}" w:after="${o.after??40}" w:line="252" w:lineRule="auto"/>${ind}${o.align?`<w:jc w:val="${o.align}"/>`:''}${o.tiny?'<w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr>':''}${o.sect||''}</w:pPr>${runs}</w:p>`;
}
// page margins in twips (1 mm = 56.7 twips)
function marginTw(){ const k = KCC(), m = S.margin || 'normal'; const T = k ? {narrow:[400, 420, 860], normal:[480, 576, 900], wide:[600, 850, 1000]} : {narrow:[560, 567, 560], normal:[720, 794, 720], wide:[1000, 1134, 1000]}; const [top, side, bottom] = T[m] || T.normal; return {top, side, bottom}; }
function sectPr(cols, type){
  const refs = KCC() ? '<w:headerReference w:type="default" r:id="rIdHdr"/><w:footerReference w:type="default" r:id="rIdFtr"/>' : '';
  const M = marginTw(), mar = `<w:pgMar w:top="${M.top}" w:right="${M.side}" w:bottom="${M.bottom}" w:left="${M.side}" w:header="${KCC() ? 240 : 400}" w:footer="${KCC() ? 300 : 400}" w:gutter="0"/>`;
  return `<w:sectPr>${refs}${type?`<w:type w:val="${type}"/>`:''}<w:pgSz w:w="11906" w:h="16838"/>${mar}${pgBorders()}<w:cols w:num="${cols}" w:space="${GAP}"${cols > 1 ? ' w:sep="1"' : ''}/></w:sectPr>`;
}
// page border (Paper customisation → Page border): none / thin line / double line / thick
function pgBorders(){
  const b = S.border || 'none'; if (b === 'none') return '';
  const col = S.bw || !KCC() ? '000000' : '1B2A5E', v = b === 'double' ? 'double' : 'single', sz = b === 'thick' ? 18 : b === 'double' ? 6 : 6;
  const one = side => `<w:${side} w:val="${v}" w:sz="${sz}" w:space="${b === 'double' ? 8 : 10}" w:color="${col}"/>`;
  return `<w:pgBorders w:offsetFrom="text">${one('top')}${one('left')}${one('bottom')}${one('right')}</w:pgBorders>`;
}
function media(img){
  const key = img.data.slice(0, 64) + img.data.length;
  let m = DX.media.find(x => x.key === key);
  if (!m){ const ext = img.data.startsWith('data:image/png') ? 'png' : 'jpeg'; m = {key, id:'rIdM' + (DX.media.length + 1), file:`media/img${DX.media.length + 1}.${ext}`, data:img.data}; DX.media.push(m); }
  return m.id;
}
function drawing(img, cx, cy){
  const rid = media(img), id = ++DX.n;
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Picture ${id}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="img${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}
function fitImg(img, maxW, maxH){ let cx = maxW, cy = Math.round(cx * img.h / img.w); if (cy > maxH){ cy = maxH; cx = Math.round(cy * img.w / img.h); } return drawing(img, cx, cy); }
function headerXml(set, kind){
  const lines = [para(r(S.inst, {b:true, sz:32}), {align:'center', after:0})];
  if (S.line2) lines.push(para(r(S.line2, {sz:20}), {align:'center', after:0}));
  if (S.teacher) lines.push(para(r(S.teacher, {b:true, sz:22}), {align:'center', after:0}));
  let out = '';
  if (S.logo){
    const none = '<w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/>';
    const lh = 777240, lw = Math.round(lh * S.logo.w / S.logo.h);
    out += `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/><w:tblBorders>${none}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="1400"/><w:gridCol w:w="${W-2800}"/><w:gridCol w:w="1400"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:tcW w:w="1400" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${para(drawing(S.logo, lw, lh), {after:0})}</w:tc><w:tc><w:tcPr><w:tcW w:w="${W-2800}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${lines.join('')}</w:tc><w:tc><w:tcPr><w:tcW w:w="1400" w:type="dxa"/></w:tcPr>${para('', {after:0})}</w:tc></w:tr></w:tbl>`;
  } else out += lines.join('');
  const right = kind === 'book' ? `${paper.n} questions` : S.mode === 'test' && kind === 'paper' ? `M.M.: ${paperMarks()}${S.time ? '    Time: ' + S.time : ''}` : (S.date ? `Date: ${S.date}` : '');
  out += para(r(`Class: ${S.cls}\tSubject: Mathematics\t${right}`, {b:true, sz:22}), {tabs:[['center', W/2], ['right', W]], border:true, before:60, after:60});
  if ((S.mode === 'worksheet' && kind === 'paper') || kind === 'omr') out += para(r('Name: ______________________________\tRoll No.: ________', {sz:22}), {tabs:[['right', W]], after:60});
  const label = ANS_KINDS[kind] ? ANS_KINDS[kind] + ': ' : kind === 'omr' ? 'MCQ Answer Sheet: ' : '';
  return {out, title:r(label + (S.title || (S.mode === 'test' ? 'Test' : 'Worksheet')) + (paper.sets.length > 1 ? ` — ${set.label}` : ''), {b:true, sz:24})};
}
function bodyXml(set, kind, CW){
  let body = '', n = 0;
  set.sections.forEach(sec => {
    qnSec(sec.key, n); body += para(r(`SECTION ${sec.key}`, {b:true, sz:22}), {align:'center', before:100, after:0, head:true});
    if (kind === 'paper') body += para(r(secNote(sec.key, sec.qs.length, sec.marks), {i:true, sz:19}), {align:'center', after:40, head:true});
    if ((kind === 'key' || kind === 'ms') && sec.qs.every(q => q.options)){ body += para(r(sec.qs.map((q, i) => `${QN(n + i + 1)} (${'abcd'[q.correct]})`).join('     '), {sz:21}) + (kind === 'ms' ? r(`\t[${fmtM(sec.marks)} each]`, {b:true, sz:19}) : ''), {after:60, tabs:[['right', CW - 30]]}); n += sec.qs.length; return; }
    let arDone = false;
    sec.qs.forEach(q => {
      n++;
      if (kind === 'paper' && arOnce(q)){ if (!arDone){ arDone = true; body += arPara(false); } q = {...q, options:null}; }
      if (kind === 'key'){
        body += para(r(`${QN(n)}\t`, {b:true}) + rm(keyAns(q), {b:true}), {ind:[425,425], tabs:[['left',425]], after:40});
        return;
      }
      if (kind === 'ms'){
        const st = steps(q, sec.marks), tot = st.tot ?? st.reduce((t, x) => t + (x.m || 0), 0);
        st.forEach((x, i) => body += para((i ? r('\t') : r(`${QN(n)}\t`, {b:true})) + rm(x.t, {sz:20}) + (x.m != null ? r('\t' + fmtM(x.m), {b:true, sz:20}) : ''), {ind:[425,425], tabs:[['left',425], ['right', CW - 30]], after:0}));
        body += para(r(`Total: ${fmtM(tot)}` + (st.auto ? '  · step marks split by the app' : '') + (Math.abs(tot - sec.marks) > 0.01 ? `  (question carries ${sec.marks})` : ''), {i:true, sz:17, color:Math.abs(tot - sec.marks) > 0.01 ? 'C00000' : '595959'}), {align:'right', after:60});
        return;
      }
      if (kind === 'sol'){
        body += para(r(`${QN(n)}\t`, {b:true}) + (q.ar ? arRm(qText(q), {sz:20}) : rm(qText(q), {sz:20})), {ind:[425,425], tabs:[['left',425]], after:0, keep:true});
        if (q.options && !q.ar) body += para(rm(q.options.map((o, i) => `(${'abcd'[i]}) ${o}`).join('    '), {sz:19}), {ind:[425,0], after:0});
        body += para(r('Ans: ', {b:true, sz:20, color:'1B2A5E'}) + rm(keyAns(q), {b:true, sz:20}), {ind:[425,0], before:20, after:keySol(q) ? 0 : 80});
        if (keySol(q)) body += para(rm(keySol(q).split('\n').map(l => l.replace(STEP_RE, m => '  ' + m.trim())).join('\n'), {sz:20}), {ind:[425,0], after:80});
        return;
      }
      const marks = marksOn(sec) && !/^\s*\((i|ii|iii|iv|v|vi)\).*\[\d+\]\s*$/im.test(q.q) ? `\t[${sec.marks}]` : '';
      const more = !!(q.options || q.img);
      const chunks = qText(q).split(/\n\s*OR\s*(?:\n|$)/);
      chunks.forEach((ck, ci) => {
        const lastC = ci === chunks.length - 1;
        if (ci) body += para(r('OR', {b:true}), {align:'center', before:20, after:20});
        body += para((ci ? r('\t') : r(`${QN(n)}`, {b:true}) + lvRun(q) + r('\t')) + (q.ar ? arRm(ck) : rm(ck)) + (lastC ? r(marks, {b:true}) : ''), {ind:[425,425], tabs:[['left',425], ['right',CW - 30]], after:lastC && !more ? 60 : 0, keep:more || !lastC});
      });
      if (q.img){
        const maxW = Math.min((CW - 425) * 635, Math.round((q.img.size || 6) * 360000));
        body += para(fitImg(q.img, maxW, 3600000), {ind:[425,0], before:40, after:q.options ? 20 : 60, keep:!!q.options});
      }
      if (q.options){
        const L = q.options.map((o, i) => `(${'abcd'[i]}) ${o}`), long = Math.max(...L.map(x => TeX.width(x))), step = (CW - 425) / 4, two = CW < W;
        if (long <= (two ? 11 : 30)) body += para(rm(L.join('\t')), {ind:[425,0], tabs:[1,2,3].map(i => ['left', 425 + step*i]), after:60});
        else { const hc = step * 2 / CHW - 1.5, ok = (a, b) => TeX.width(L[a]) <= hc && TeX.width(L[b] || '') <= hc + 6;
          body += para(rm((ok(0, 1) ? `${L[0]}\t${L[1]}` : `${L[0]}\n${L[1]}`) + '\n' + (ok(2, 3) ? `${L[2]}\t${L[3] || ''}` : `${L[2]}\n${L[3] || ''}`)), {ind:[425,0], tabs:[['left', 425 + step*2]], after:60}); }
      }
      if (kind === 'paper') body += spaceXml(spaceLines(sec, q), 425);
    });
  });
  return body;
}
function omrXml(set){
  const mcq = set.sections.find(x => x.key === 'A'); if (!mcq || !mcq.qs.length) return para(r('This paper has no MCQs.'), {});
  const n = mcq.qs.length, groups = 3, rows = Math.ceil(n / groups), cw = Math.floor(W / (groups * 5));
  const cell = (txt, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${para(txt, {align:'center', after:0})}</w:tc>`;
  let x = para(r('Darken or tick the circle of the correct option. Use a blue or black pen.', {i:true, sz:20}), {after:80});
  const b = '<w:top w:val="single" w:sz="4" w:color="999999"/><w:left w:val="single" w:sz="4" w:color="999999"/><w:bottom w:val="single" w:sz="4" w:color="999999"/><w:right w:val="single" w:sz="4" w:color="999999"/><w:insideH w:val="single" w:sz="4" w:color="BBBBBB"/><w:insideV w:val="nil"/>';
  x += `<w:tbl><w:tblPr><w:tblW w:w="${cw * groups * 5}" w:type="dxa"/><w:tblBorders>${b}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${'<w:gridCol w:w="' + cw + '"/>'.repeat(groups * 5)}</w:tblGrid>`;
  for (let row = 0; row < rows; row++){
    x += '<w:tr><w:trPr><w:trHeight w:val="440"/></w:trPr>';
    for (let g = 0; g < groups; g++){
      const qn = g * rows + row + 1;
      if (qn > n){ for (let k = 0; k < 5; k++) x += cell(''); continue; }
      x += cell(r(`${qn}.`, {b:true}));
      ['a','b','c','d'].forEach(l => x += cell(r('ⓐⓑⓒⓓ'['abcd'.indexOf(l)], {sz:30, font:'Segoe UI Symbol'})));
    }
    x += '</w:tr>';
  }
  return x + '</w:tbl>' + para(r(`Total MCQs: ${n}     Correct: ______     Marks: ______`, {b:true, sz:20}), {before:120});
}
const NS = 'xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
// small difficulty stars after a question number (only when “Show difficulty stars” is on)
const LV_COL = {Easy:'2E9E4F', Medium:'C98A00', Hard:'D7263D'};
const lvRun = q => S.lvIcon && q ? r(' ' + (LV_STAR[q.diff || 'Medium'] || ''), {sz:12, color:S.bw ? '000000' : LV_COL[q.diff || 'Medium']}) : '';
const markBox = m => r(`\u00a0[${m}\u00a0Mark${m > 1 ? 's' : ''}]\u00a0`, {b:true, sz:19, bdr:'2E9E4F', shd:'F1FAF3'});
let CHW = 108; const MBW = 1150; // rough twips per character and width of a marks box
const fitsAfter = (startTw, text, CW) => startTw + TeX.width(text) * CHW + MBW <= CW - 60;
const lastLineFits = (text, lineW, CW, IND) => { const len = TeX.width(String(text).split('\n').pop()) * CHW, rem = len % lineW; return len < lineW ? IND + len + MBW <= CW : rem + MBW <= lineW; };
const markPara = (m, CW, after) => para(markBox(m), {align:'right', before:0, after:after ?? 80});
function instrTable(){
  const lines = instrText().split('\n').map(l => l.replace(/^\s*(\d+[.)]|[•\-*])\s*/, '').trim()).filter(Boolean); if (!lines.length) return '';
  const w1 = 2300, none = '<w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/>';
  const tc = (w, inner) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="FFF6DC"/><w:vAlign w:val="center"/></w:tcPr>${inner}</w:tc>`;
  const left = para(r(' Instructions : ', {b:true, i:true, sz:26, color:'1B2A5E', shd:'F5C518'}), {after:0, align:'center'});
  const right = lines.map(l => para(r('•\t' + l, {sz:20}), {ind:[300,300], tabs:[['left',300]], after:0})).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/><w:tblBorders>${none}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="70" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="${w1}"/><w:gridCol w:w="${W - w1}"/></w:tblGrid><w:tr>${tc(w1, left)}${tc(W - w1, right)}</w:tr></w:tbl>`;
}
function kccBody(set, CW){
  let body = '', n = 0; const IND = S.lvIcon ? 700 : 560; let showM = false;
  set.sections.forEach(sec => {
    showM = marksOn(sec);
    qnSec(sec.key, n); const hi = DX.assets.sec[`${sec.key}:${sec.qs.length}:${sec.marks}`], cx = CW * 635;
    body += para(drawing(hi, cx, Math.round(cx * hi.h / hi.w)), {before:100, after:60, head:true});
    let arDone = false;
    sec.qs.forEach(q => {
      n++;
      if (arOnce(q)){ if (!arDone){ arDone = true; body += arPara(true); } q = {...q, options:null}; }
      let num = r(` ${QN(n)} `, {b:true, sz:21, bdr:'D7263D', shd:'FCE4E6'}) + lvRun(q) + r('\t');
      const full = qText(q), lines = full.split('\n'), pi = lines.findIndex(l => /^\s*\((i|ii|iii|iv|v|vi)\)/i.test(l));
      let main = pi > 0 ? lines.slice(0, pi).join('\n') : full; const parts = pi > 0 ? lines.slice(pi) : [];
      let lab = sec.key === 'E' ? r('Case Study :', {b:true, shd:'F5C518'}) + r(' ') : '';
      { const ml = main.split('\n'), oi = ml.findIndex(isOr);
        if (oi > 0 && oi < ml.length - 1){
          body += para(num + lab + (q.ar ? arRm(ml.slice(0, oi).join('\n')) : rm(ml.slice(0, oi).join('\n'))), {ind:[IND, IND], tabs:[['left', IND]], after:20, keep:true});
          body += para(r('OR', {b:true, sz:21}), {align:'center', before:10, after:10, keep:true});
          num = r('\t'); lab = ''; main = ml.slice(oi + 1).join('\n');
        } }
      const partMarks = parts.some(l => /\[(\d+)\]\s*$/.test(l));
      const more = !!(q.options || q.img || parts.length);
      const inlineM = !q.options && !parts.length && !q.img && showM, fitM = inlineM && lastLineFits((sec.key === 'E' ? 'Case Study : ' : '') + main, CW - IND, CW, IND);
      body += para(num + lab + (q.ar ? arRm(main) : rm(main)) + (fitM ? r('\t') + markBox(sec.marks) : ''), {ind:[IND, IND], tabs:[['left', IND], ['right', CW - 30]], after:more || (inlineM && !fitM) ? 20 : 80, keep:more || (inlineM && !fitM)});
      if (inlineM && !fitM) body += markPara(sec.marks, CW);
      if (q.img && !q.options && !parts.length && showM) { /* marks after figure */ }
      if (q.img){ const maxW = Math.min((CW - IND) * 635, Math.round((q.img.size || 6) * 360000)); const tail = !q.options && !parts.length; body += para(fitImg(q.img, maxW, 3600000), {ind:[IND, 0], before:30, after:tail && !showM ? 110 : 30, keep:!tail || showM}); if (tail && showM) body += markPara(sec.marks, CW); }
      parts.forEach((l, i) => {
        if (isOr(l)){ body += para(r('OR', {b:true, sz:20}), {ind:[IND + 420, 0], before:0, after:0, keep:true}); return; }
        const m = l.match(/\s*\[(\d+)\]\s*$/), txt = m ? l.slice(0, m.index) : l, mm = txt.match(/^\s*(\([ivx]+\))\s*(.*)$/i);
        const lastP = i === parts.length - 1, mv = showM ? (m ? +m[1] : (lastP && !partMarks ? sec.marks : 0)) : 0;
        const body1 = mm ? mm[2] : txt, fit = mv && lastLineFits(body1, CW - IND - 420, CW, IND + 420);
        body += para(rm((mm ? mm[1] + '\t' + mm[2] : txt)) + (mv && fit ? r('\t') + markBox(mv) : ''), {ind:[IND + 420, 420], tabs:[['left', IND + 420], ['right', CW - 30]], after:lastP && (!mv || fit) ? 80 : 20, keep:!lastP || (mv && !fit)});
        if (mv && !fit) body += markPara(mv, CW, lastP ? 110 : 30);
      });
      if (q.options){
        const L = q.options.map((o, i) => `(${'ABCD'[i]}) ${o}`), long = Math.max(...L.map(x => TeX.width(x))), half = IND + (CW - IND) / 2, step = (CW - IND) / 4;
        const two = CW < W; let txt, tabs, lastStart, lastTxt;
        if (long <= (two ? 9 : 24)){ txt = L.join('\t'); tabs = [1, 2, 3].map(i => ['left', IND + step * i]); lastStart = IND + step * 3; lastTxt = L[3]; }
        else { const hc = (half - IND) / CHW - 1.5, ok = (a, b) => TeX.width(L[a]) <= hc && TeX.width(L[b] || '') <= hc + 6, p1 = ok(0, 1), p2 = ok(2, 3);
          txt = (p1 ? `${L[0]}\t${L[1]}` : `${L[0]}\n${L[1]}`) + '\n' + (p2 ? `${L[2]}\t${L[3] || ''}` : `${L[2]}\n${L[3] || ''}`); tabs = [['left', half]]; lastStart = p2 ? half : IND; lastTxt = L[3] || ''; }
        const fit = showM && fitsAfter(lastStart, lastTxt, CW);
        body += para(rm(txt) + (fit ? r('\t') + markBox(sec.marks) : ''), {ind:[IND, 0], tabs:tabs.concat([['right', CW - 30]]), after:showM && !fit ? 10 : 80, keep:showM && !fit});
        if (showM && !fit) body += markPara(sec.marks, CW);
      }
      body += spaceXml(spaceLines(sec, q), IND);
    });
  });
  return body;
}
function kccDocument(kind){
  const cols = kind === 'paper' ? S.cols : 1, CW = cols === 2 ? (W - GAP) / 2 : W;
  let body = '';
  paper.sets.forEach((set, si) => {
    const last = si === paper.sets.length - 1;
    if (kind === 'paper' && S.coverOn && cover) body += para(fitImg(cover, W * 635, (16838 - 480 - 900 - 300) * 635), {align:'center', after:0}) + para('<w:r><w:br w:type="page"/></w:r>', {after:0, tiny:true});
    const m = DX.assets.mast[si]; body += para(drawing(m, W * 635, Math.round(W * 635 * m.h / m.w)), {after:60});
    if (kind === 'paper' && S.instrOn) body += instrTable();
    if (kind === 'omr') body += para(r('Name: ______________________________\tRoll No.: ________', {sz:22}), {tabs:[['right', W]], before:80, after:60});
    body += para('', {after:0, tiny:true, sect:sectPr(1, 'nextPage')});
    body += kind === 'omr' ? omrXml(set) : ANS_KINDS[kind] ? bodyXml(set, kind, W) : kccBody(set, CW);
    if (!last) body += para('', {after:0, tiny:true, sect:sectPr(cols, 'continuous')});
  });
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}${sectPr(cols, 'continuous')}</w:body></w:document>`;
}
function footerPart(){
  const w1 = Math.round(W * 0.33), w3 = Math.round(W * 0.2), w2 = W - w1 - w3, none = '<w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/>';
  const tc = (w, fill, inner, al) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="${fill}"/><w:vAlign w:val="center"/></w:tcPr>${para(inner, {align:al, after:0})}</w:tc>`;
  const rp = '<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:b/><w:color w:val="1B2A5E"/><w:sz w:val="24"/></w:rPr>';
  const pg = `<w:r>${rp}<w:t xml:space="preserve">Page </w:t></w:r><w:fldSimple w:instr=" PAGE "><w:r>${rp}<w:t>1</w:t></w:r></w:fldSimple><w:r>${rp}<w:t xml:space="preserve"> of </w:t></w:r><w:fldSimple w:instr=" NUMPAGES "><w:r>${rp}<w:t>1</w:t></w:r></w:fldSimple>`;
  const tbl = `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/><w:tblBorders>${none}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="${w1}"/><w:gridCol w:w="${w2}"/><w:gridCol w:w="${w3}"/></w:tblGrid><w:tr><w:trPr><w:trHeight w:val="470"/></w:trPr>${tc(w1, '1B2A5E', r(`  ${brandTxt()}  |  ${S.subject || 'Mathematics'} – Class ${S.cls}`, {b:true, sz:24, color:'FFFFFF', font:'Calibri'}), 'left')}${tc(w2, 'F9DF85', r(S.slogan || '', {b:true, i:true, sz:24, color:'1B2A5E', font:'Calibri'}), 'center')}${tc(w3, 'F5C518', pg, 'center')}</w:tr></w:tbl>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${NS}>${tbl}${para('', {after:0, tiny:true})}</w:ftr>`;
}
function headerPart(){
  if (S.wmOn === false || !DX.assets.wm) return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${NS}>${para('', {after:0, tiny:true})}</w:hdr>`;
  const wm = DX.assets.wm, cx = Math.round(W * 635 * 0.9), cy = Math.round(cx * wm.h / wm.w);
  const anchor = `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="251658240" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:align>center</wp:align></wp:positionH><wp:positionV relativeFrom="page"><wp:align>center</wp:align></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="9000" name="Watermark"/><wp:cNvGraphicFramePr/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="9000" name="wm.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdWm"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${NS}>${para(anchor, {after:0, tiny:true})}</w:hdr>`;
}
function documentXml(kind){
  if (KCC()) return kccDocument(kind);
  const two = S.cols === 2 && kind === 'paper', CW = two ? (W - GAP) / 2 : W;
  let body = '';
  paper.sets.forEach((set, si) => {
    const last = si === paper.sets.length - 1;
    if (si > 0 && !two) body += para('<w:r><w:br w:type="page"/></w:r>', {after:0});
    if (kind === 'paper' && S.coverOn && cover) body += para(fitImg(cover, W * 635, (PAGE_H - 200) * 635), {align:'center', after:0}) + para('<w:r><w:br w:type="page"/></w:r>', {after:0});
    const h = headerXml(set, kind); body += h.out;
    const ins = kind === 'paper' ? instrText() : '';
    if (two){
      if (ins){ body += para(h.title, {align:'center', after:40}); body += para(r('General Instructions:', {b:true, sz:19}), {after:0}); const L = ins.split('\n'); L.forEach((l, i) => body += para(r(l, {sz:19}), {ind:[300,300], after:i === L.length - 1 ? 60 : 0, sect:i === L.length - 1 ? sectPr(1, 'nextPage') : ''})); }
      else body += para(h.title, {align:'center', after:60, sect:sectPr(1, 'nextPage')});
    } else {
      body += para(h.title, {align:'center', after:60});
      if (ins){ body += para(r('General Instructions:', {b:true, sz:19}), {after:0}); ins.split('\n').forEach(l => body += para(r(l, {sz:19}), {ind:[300,300], after:0})); body += para('', {after:40}); }
    }
    body += kind === 'omr' ? omrXml(set) : bodyXml(set, kind, CW);
    if (two && !last) body += para('', {after:0, sect:sectPr(2, 'continuous')});
  });
  const finalSect = two ? sectPr(2, 'continuous') : sectPr(1);
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${body}${finalSect}</w:body></w:document>`;
}
// minimal ZIP writer (stored, no compression) — Word opens it like any .docx
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++){ let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b){ let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function makeZip(files){
  const enc = new TextEncoder(), parts = [], central = []; let offset = 0;
  for (const f of files){
    const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, 0, true); h.setUint16(12, 0x21, true);
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
    parts.push(h.buffer, name, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, 0, true); c.setUint16(14, 0x21, true);
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
    central.push(c.buffer, name);
    offset += 30 + name.length + data.length;
  }
  const cdSize = central.reduce((t, p) => t + p.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cdSize, true); e.setUint32(16, offset, true);
  return new Blob([...parts, ...central, e.buffer], {type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
const b64 = d => { const bin = atob(d.split(',')[1]), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
async function buildDocx(kind){
  if (kind === true) kind = 'key'; if (kind === false || !kind) kind = 'paper';
  W = 11906 - 2 * marginTw().side; CHW = Math.round(108 * (S.fsz || 11) / 11);
  DX = {media:[], n:0, assets:KCC() ? await makeAssets(kind) : null};
  if (S.bw && DX.assets) DX.assets = await grayAssets(DX.assets);
  if (DX.assets) DX.bookBanners = DX.assets.banners;
  const doc = bwXml(paper.booklet ? bookDocumentXml() : documentXml(kind));
  const extraCT = KCC() ? '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : '';
  const extraRel = KCC() ? '<Relationship Id="rIdHdr" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/><Relationship Id="rIdFtr" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' : '';
  const files = [
    {name:'[Content_Types].xml', data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' + extraCT + '</Types>'},
    {name:'_rels/.rels', data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'},
    {name:'word/_rels/document.xml.rels', data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${extraRel}${DX.media.map(m => `<Relationship Id="${m.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${m.file}"/>`).join('')}</Relationships>`},
    {name:'word/styles.xml', data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="' + xe(S.font || 'Cambria') + '" w:hAnsi="' + xe(S.font || 'Cambria') + '" w:cs="' + xe(S.font || 'Cambria') + '" w:eastAsia="' + xe(S.font || 'Cambria') + '"/><w:sz w:val="' + Math.round((S.fsz || 11) * 2) + '"/><w:szCs w:val="' + Math.round((S.fsz || 11) * 2) + '"/><w:lang w:val="en-IN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:widowControl/><w:spacing w:after="0" w:line="252" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>'},
    {name:'word/document.xml', data:doc}
  ];
  DX.media.forEach(m => files.push({name:'word/' + m.file, data:b64(m.data)}));
  if (KCC()){
    files.push({name:'word/header1.xml', data:headerPart()}, {name:'word/footer1.xml', data:bwXml(footerPart())});
    if (DX.assets.wm) files.push({name:'word/_rels/header1.xml.rels', data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdWm" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/wm.png"/></Relationships>'});
    if (DX.assets.wm) files.push({name:'word/media/wm.png', data:b64(DX.assets.wm.data)});
  }
  return makeZip(files);
}
// Black & white: grey the drawn header images and turn coloured text, boxes and shading into greys
function grayOne(a){ return new Promise(ok => { const i = new Image(); i.onload = () => { const [c, g] = cv(i.width, i.height); g.filter = 'grayscale(1)'; g.drawImage(i, 0, 0); ok({data:c.toDataURL('image/png'), w:a.w, h:a.h}); }; i.onerror = () => ok(a); i.src = a.data; }); }
async function grayAssets(A){ const sec = {}; for (const k in A.sec) sec[k] = await grayOne(A.sec[k]); return {mast:await Promise.all(A.mast.map(grayOne)), sec, wm:A.wm ? await grayOne(A.wm) : null, banners:await Promise.all((A.banners || []).map(grayOne))}; }
function bwXml(x){
  if (!S.bw) return x;
  return x.replace(/(<w:(color|shd|bdr|top|left|bottom|right|insideH|insideV)\b[^>]*?w:(val|fill|color)=")([0-9A-Fa-f]{6})"/g, (m, pre, tag, attr, hex) => {
    const v = parseInt(hex, 16), l = (0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255;
    const g = tag === 'color' ? (l > 0.85 ? 'FFFFFF' : '000000') : Math.round(Math.min(245, 70 + l * 175)).toString(16).padStart(2, '0').repeat(3).toUpperCase();
    return pre + g + '"';
  });
}
const KIND_NAME = {paper:'', key:'-answer-key', omr:'-mcq-answer-sheet', sol:'-solutions', ms:'-marking-scheme'}, KIND_MSG = {paper:'Paper', key:'Answer key', omr:'MCQ answer sheet', sol:'Solutions', ms:'Marking scheme'};
function fileName(kind){ return ((S.title || 'maths-test').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'maths-test') + KIND_NAME[kind] + '.docx'; }
function canMake(kind){
  if (!paper) { status('Make the paper first.', true); return false; }
  if (paper.booklet && kind !== 'paper') { status('Booklets have their answers inside.', true); return false; }
  if (kind === 'omr' && !paper.sets[0].sections.some(x => x.key === 'A' && x.qs.length)) { status('This paper has no MCQs, so there is no MCQ answer sheet.', true); return false; }
  return true;
}
async function download(kind){
  if (!canMake(kind)) return;
  status('Making the Word file…');
  try { saveFile(await buildDocx(kind), fileName(kind)); if (kind === 'paper'){ markUsed(); savePaper('done'); } status(KIND_MSG[kind] + ' downloaded.'); }
  catch(e) { Err.log(e, 'Could not make the Word file. Please try again.'); status('Could not make the Word file. Please try again.', true); }
}
$('dlPaper').onclick = () => outFile('paper');
$('dlKey').onclick = () => outFile('key');
$('dlOmr').onclick = () => outFile('omr');
$('dlSol').onclick = () => outFile('sol');
$('dlMs').onclick = () => outFile('ms');
/* ---------- PDF: build an A4 print page and open the phone's print screen ("Save as PDF") ---------- */
function pdfColours(){
  return S.bw ? {navy:'#000', yel:'#c8c8c8', yel2:'#e2e2e2', cream:'#f2f2f2', red:'#000', pink:'#ececec', green:'#000', mint:'#f2f2f2', foot1:'#333', foot1t:'#fff', foot2:'#e0e0e0', foot3:'#c4c4c4', ink:'#000'}
              : {navy:'#1b2a5e', yel:'#f5c518', yel2:'#f9df85', cream:'#fff6dc', red:'#d7263d', pink:'#fce4e6', green:'#2e9e4f', mint:'#f1faf3', foot1:'#1b2a5e', foot1t:'#fff', foot2:'#f9df85', foot3:'#f5c518', ink:'#111'};
}
// Designed-style footer as one picture (brand | footer line). Phone Chrome drops colours and cuts text in page-margin boxes,
// a picture always prints exactly. Page number stays as text next to it.
function kccFootSvg(){
  const C = pdfColours(), wmm = (210 - 2 * marginTw().side / 56.7) * 0.8, VW = Math.round(wmm * 10), VH = 85, w1 = Math.round(VW * 33 / 80);
  const left = `${brandTxt()}  |  ${S.subject || 'Mathematics'} – Class ${S.cls}`, mid = S.slogan || '';
  const [, g] = cv(10, 10), fit = (t, maxW, wt) => { let f = 41; do { g.font = `${wt} ${f}px Calibri, Carlito, "Segoe UI", sans-serif`; if (g.measureText(t).width <= maxW) break; f -= 1; } while (f > 18); return f; };
  const f1 = fit(left, w1 - 34, '700'), f2 = fit(mid, VW - w1 - 40, 'italic 700'), x = s => xe(s);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${wmm.toFixed(1)}mm" height="8.5mm" viewBox="0 0 ${VW} ${VH}"><rect width="${w1}" height="${VH}" fill="${C.foot1}"/><text x="18" y="${VH / 2}" dominant-baseline="central" font-family="Calibri,Carlito,'Segoe UI',sans-serif" font-weight="700" font-size="${f1}" fill="${C.foot1t}" xml:space="preserve">${x(left)}</text><rect x="${w1}" width="${VW - w1}" height="${VH}" fill="${C.foot2}"/><text x="${w1 + (VW - w1) / 2}" y="${VH / 2}" dominant-baseline="central" text-anchor="middle" font-family="Calibri,Carlito,'Segoe UI',sans-serif" font-style="italic" font-weight="700" font-size="${f2}" fill="${C.navy}">${x(mid)}</text></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}
// page border for PDF (Chrome prints a border round every page)
function pdfBorder(kcc){ const b = S.border || 'none'; if (b === 'none') return ''; const c = S.bw || !kcc ? '#000' : pdfColours().navy; return `border:${b === 'thick' ? '2.2pt solid' : b === 'double' ? '2.6pt double' : '0.9pt solid'} ${c};padding:2.5mm 3mm;`; }
const cssStr = s => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ') + '"';
function pdfCss(kcc){
  const C = pdfColours();
  const page = kcc
    ? `@page{size:A4;margin:${(marginTw().top / 56.7).toFixed(1)}mm ${(marginTw().side / 56.7).toFixed(1)}mm 16mm;${pdfBorder(true)}
        @bottom-left{content:url("${kccFootSvg()}");width:80%;margin:3mm 0 4.5mm;vertical-align:middle;text-align:left}
        @bottom-center{content:none}
        @bottom-right{content:"Page " counter(page) " of " counter(pages);color:${C.navy};font:700 11.5pt Calibri,Carlito,"Segoe UI",sans-serif;width:20%;margin:3mm 0 4.5mm;vertical-align:middle;text-align:center}}`
    : BOARD() ? `@page{size:A4;margin:${(marginTw().top / 56.7).toFixed(1)}mm ${(marginTw().side / 56.7).toFixed(1)}mm 14mm;${pdfBorder(false)}
        @bottom-left{content:${cssStr(boardFootL())};font:9pt "${S.font || 'Cambria'}",Cambria,Georgia,serif;color:#000;vertical-align:top;padding-top:2mm}
        @bottom-center{content:"Page " counter(page) " of " counter(pages);font:9pt "${S.font || 'Cambria'}",Cambria,Georgia,serif;color:#000;vertical-align:top;padding-top:2mm}}`
    : `@page{size:A4;margin:${(marginTw().top / 56.7).toFixed(1)}mm ${(marginTw().side / 56.7).toFixed(1)}mm 14mm;${pdfBorder(false)}@bottom-center{content:counter(page) " / " counter(pages);font:9pt Cambria,Georgia,serif;color:#555}}`;
  return `${page}
  @page cover{margin:0;border:none;padding:0;@bottom-left{content:none}@bottom-center{content:none}@bottom-right{content:none}}
  #printRoot{font:${S.fsz || 11}pt/1.4 "${S.font || 'Cambria'}",${/Calibri|Arial/.test(S.font) ? 'Carlito,Arial,sans-serif' : 'Cambria,"Noto Serif",Georgia,serif'};color:${C.ink};-webkit-print-color-adjust:exact;print-color-adjust:exact}
  #printRoot math{font-family:math,"Cambria Math","Noto Sans Math",serif;font-size:1.04em}
  ${S.mathSame !== false ? `#printRoot math mi,#printRoot math mn,#printRoot math mtext{font-family:"${S.font || 'Cambria'}",${/Calibri|Arial/.test(S.font) ? 'Carlito,Arial,sans-serif' : 'Cambria,"Noto Serif",Georgia,serif'}}
  #printRoot math mi:not([mathvariant]){text-transform:none;font-style:italic}` : ''}
  #printRoot img{max-width:100%}
  .pp-bw img{filter:grayscale(1)}
  .pp-set+.pp-set{break-before:page}
  .pp-cover{page:cover;break-after:page;height:297mm;display:flex;align-items:center;justify-content:center}
  .pp-cover img{width:210mm;height:297mm;object-fit:contain}
  .pp-wm{position:fixed;left:50%;top:50%;width:90%;transform:translate(-50%,-50%);z-index:-1}
  .pp-mast{display:block;width:100%;margin-bottom:2mm}
  .pp-head{display:grid;grid-template-columns:22mm 1fr 22mm;align-items:center;text-align:center}
  .pp-head img{width:20mm;height:20mm;object-fit:contain}
  .pp-head b{display:block;font-size:16pt}.pp-head .l2{font-size:10pt}.pp-head .l3{font-weight:700}
  .pp-meta{display:flex;justify-content:space-between;font-weight:700;border-bottom:1.2pt solid #000;padding:1.5mm 0;margin-top:1mm}
  .pp-name{display:flex;justify-content:space-between;margin:2mm 0}
  .pp-title{text-align:center;font-weight:700;font-size:12pt;margin:1.5mm 0 2mm}
  .pp-gi{font-size:9.5pt;margin-bottom:2mm}.pp-gi div{padding-left:5mm;text-indent:-5mm}
  .pp-ins{display:grid;grid-template-columns:40mm 1fr;background:${C.cream};margin:1mm 0 2mm;break-inside:avoid}
  .pp-ins>b{display:flex;align-items:center;justify-content:center}.pp-ins>b span{background:${C.yel};color:${C.navy};font-style:italic;font-size:13pt;padding:0 2mm}
  .pp-ins ul{margin:1.2mm 0;padding-left:5mm;font-size:10pt}
  .pp-cols{column-count:2;column-gap:6.4mm;column-rule:0.75pt solid #000}
  .pp-sh{text-align:center;font-weight:700;margin-top:2.5mm;break-after:avoid}
  .pp-sn{text-align:center;font-style:italic;font-size:9.5pt;margin-bottom:1mm;break-after:avoid}
  .pp-sech{display:block;width:100%;margin:2.5mm 0 1.5mm;break-after:avoid}
  .pp-q{display:block;position:relative;padding-left:9mm;margin:0 0 1.6mm;break-inside:${S.keepQ ? 'avoid' : 'auto'};orphans:2;widows:2}
  .pp-q>.pp-n{position:absolute;left:0;top:0;width:7.5mm}
  .pp-n{font-weight:700}.pp-tx{white-space:pre-wrap}
  .pp-lv{display:block;font-style:normal;font-size:6.5pt;line-height:1;letter-spacing:-0.5pt;margin-top:0.6mm;text-align:center;white-space:nowrap}.pp-lv.lvE{color:${S.bw ? '#000' : '#2e9e4f'}}.pp-lv.lvM{color:${S.bw ? '#000' : '#c98a00'}}.pp-lv.lvH{color:${S.bw ? '#000' : '#d7263d'}}
  .pp-k .pp-q>.pp-n .pp-lv{border:0;background:none}
  .pp-m{font-weight:700;white-space:nowrap;float:right;margin-left:2mm}
  .pp-opts>.pp-m{display:block;float:none;margin-left:auto;min-width:0!important;padding:0;align-self:end}
  .pp-k .pp-n{border:1pt solid ${C.red};background:${C.pink};border-radius:1mm;text-align:center;height:max-content;font:700 10pt "Segoe UI",Roboto,sans-serif;padding:0.3mm 0}
  .pp-k .pp-m{border:1pt solid ${C.green};background:${C.mint};border-radius:1mm;padding:0 1.2mm;font:700 9pt "Segoe UI",Roboto,sans-serif;height:max-content}
  .pp-case{background:${C.yel};font-weight:700}
  .pp-ms .pp-step{display:flex;gap:3mm;font-size:10pt}.pp-ms .pp-step .pp-tx{flex:1}.pp-ms .pp-step b{min-width:7mm;text-align:right}
  .pp-tot{text-align:right;font-size:8.5pt;font-style:italic;color:#555;border-top:0.5pt dotted #999;margin-top:0.5mm}.pp-tot.bad{color:#c00000}
  .pp-solq{font-size:10pt}.pp-solo{display:flex;flex-wrap:wrap;gap:0 5mm;font-size:9.5pt}.pp-ans{margin-top:0.8mm;color:${C.navy}}.pp-solq .pp-sol{margin-left:0}
  .pp-keyrow{align-items:baseline}
  .pp-space{margin:0 0 2mm 9mm;background:repeating-linear-gradient(to bottom,transparent 0 6.8mm,#8c8c8c 6.8mm 7.1mm);background-size:100% 7.1mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}.pp-space.blank{background:none}
  .pp-mline{text-align:right;break-before:avoid}.pp-mline .pp-m{float:none;display:inline-block;margin-left:0}
  .pp-or{display:block;text-align:center;font-weight:700;margin:0.6mm 0}
  .pp-arc{font-size:9.5pt;line-height:1.3;margin:1.5mm 0 1.8mm;break-after:avoid}.pp-arc>b{background:${C.yel};color:${C.navy};font-size:10.5pt}
  .pp-opts>span,.pp-part{break-inside:avoid}
  .pp-part{display:grid;grid-template-columns:7mm minmax(0,1fr);column-gap:1.5mm;margin-top:0.8mm}
  .pp-fig{display:block;margin:1.5mm 0}
  .pp-opts{display:flex;flex-wrap:wrap;row-gap:0.6mm;margin-top:0.8mm}
  .pp-opts>span{display:grid;grid-template-columns:auto auto;justify-content:start;column-gap:1.2mm;align-items:baseline;flex:0 1 auto;max-width:100%;padding-right:2mm;box-sizing:border-box}
  .pp-opts.c4>span{min-width:22%}.pp-opts.c2>span{min-width:45%}.pp-opts.c1>span{min-width:100%}
  .pp-sol{font-size:10pt;white-space:pre-wrap;margin:0.5mm 0 1.5mm 7.5mm}
  .pp-keyrow{display:flex;flex-wrap:wrap;gap:1mm 6mm;margin-bottom:2mm}
  .pp-omr{border-collapse:collapse;width:100%;margin-top:2mm}.pp-omr td{border-bottom:0.5pt solid #bbb;text-align:center;height:8mm;font-size:15pt}.pp-omr td.q{font:700 11pt Cambria,serif;text-align:right;padding-right:2mm}
  .pp-omr{border:0.75pt solid #999}
  .pp-opts.c1>span{min-width:100%}
  .pb-top{display:flex;justify-content:space-between;align-items:center;min-height:7mm}
  .pb-roll{display:flex;align-items:center;font-weight:700}.pb-roll>span{margin-right:2mm}
  .pb-roll i{display:inline-block;width:4.6mm;height:5.6mm;border:0.75pt solid #000;margin-left:-0.75pt}
  .pb-set{border:1.2pt solid #000;padding:0.4mm 2.5mm;font-weight:700;white-space:nowrap}
  .pb-inst{text-align:center;font-weight:700;font-size:17pt;text-transform:uppercase;line-height:1.15;margin-top:1.5mm}
  .pb-l{text-align:center;font-weight:700;font-size:10.5pt;line-height:1.3}.pb-up{text-transform:uppercase}
  .pb-meta{display:flex;justify-content:space-between;font-weight:700;border-bottom:0.75pt solid #000;padding-bottom:0.4mm;margin-top:2.5mm}
  .pb-gi{font-size:9.3pt;line-height:1.28;border-bottom:0.75pt solid #000;padding:1mm 0 1.5mm;margin-bottom:1mm}
  .pb-gi>i{display:block}.pb-li{display:grid;grid-template-columns:8mm minmax(0,1fr);column-gap:1.2mm;margin-top:0.5mm}.pb-li>span:first-child{text-align:right}
  .pb .pp-sh{font-size:11.5pt;margin-top:2mm}.pb .pp-q{margin-bottom:1.1mm}
  .pb-dir{font-size:9.6pt;line-height:1.3;margin:1mm 0 1.4mm;break-after:avoid}
  .pb-codes{display:flex;flex-wrap:wrap}.pb-codes>span{min-width:100%}.pb-codes>span.h{min-width:50%}
  .pb-pm{float:right;margin-left:2mm;font-weight:400}
  .pb-end{text-align:center;font-weight:700;letter-spacing:0.6pt;margin-top:3mm;break-before:avoid}`;
}
function pdfSecNote(key, n, m){ return secNote(key, n, m); }
function pdfOpts(q, kcc, two, qm){
  const up = kcc || BOARD(), L = q.options.map((o, i) => `(${(up ? 'ABCD' : 'abcd')[i]}) ${o}`), long = Math.max(...L.map(x => TeX.width(x)));
  const cls = long <= (two ? 10 : 26) ? 'c4' : (!BOARD() || long <= (two ? 24 : 52)) ? 'c2' : 'c1';
  const last = false;
  return `<div class="pp-opts ${escH(cls)}">${q.options.map((o, i) => `<span><span>(${(up ? 'ABCD' : 'abcd')[i]})</span><span>${mh(o)}${last && i === 3 ? qm : ''}</span></span>`).join('')}${last ? '' : qm || ''}</div>`;
}
function pdfBody(set, kcc, A, two){
  let h = '', n = 0; const bd = BOARD(), showM0 = S.showMarks && S.mode === 'test' && !bd; let showM = showM0; // board style: marks are in the section line; only sub-part marks are printed
  const mk = m => kcc ? `[${m} Mark${m > 1 ? 's' : ''}]` : `[${m}]`; let caseNo = 0;
  // will the marks box fit at the end of the last line? (otherwise it goes on its own line, never lost at a column break)
  const colW = (210 - 2 * marginTw().side / 56.7) / (two ? 2 : 1) - (two ? 3.2 : 0), lineC = Math.floor((colW - 9) / (1.95 * (S.fsz || 11) / 11)), mkC = kcc ? 10 : 4;
  const fits = (text, ind) => { const lc = lineC - (ind || 0), len = TeX.width(String(text).split('\n').pop()) * 1.05; return len <= lc ? len + mkC + 1.5 <= lc : (len % lc) + mkC + 4 <= lc; };
  const place = (m, text, ind) => fits(text, ind) ? m : `<div class="pp-mline">${m}</div>`;
  set.sections.forEach(sec => {
    showM = showM0 && marksOn(sec);
    qnSec(sec.key, n); h += kcc ? `<img class="pp-sech" alt="" src="${safeImg(A.sec[`${sec.key}:${sec.qs.length}:${sec.marks}`].data)}">`
             : `<div class="pp-sh">SECTION ${sec.key}</div><div class="pp-sn">${escH(bd ? boardSecNote(sec) : pdfSecNote(sec.key, sec.qs.length, sec.marks))}</div>`;
    let arDone = false;
    sec.qs.forEach(q => {
      n++;
      if (arOnce(q) && bd){ if (!arDone){ arDone = true; const k = sec.qs.filter(arOnce).length, nums = Array.from({length:k}, (_, i) => QN(n + i).replace(/[.]$/, '')); h += boardArDir(nums); } q = {...q, options:null}; }
      if (arOnce(q)){ if (!arDone){ arDone = true; h += `<div class="pp-arc"><b>&nbsp;Assertion – Reason&nbsp;</b> <i><b>Codes:</b> ${escH(arCodes(kcc))}</i></div>`; } q = {...q, options:null}; }
      let main = qText(q), parts = [];
      if (kcc || bd){ const lines = main.split('\n'), pi = lines.findIndex(l => /^\s*\((i|ii|iii|iv|v|vi)\)/i.test(l)); if (pi > 0){ main = lines.slice(0, pi).join('\n'); parts = lines.slice(pi); } }
      const partMarks = parts.some(l => /\[(\d+)\]\s*$/.test(l));
      if (bd && sec.key === 'E') caseNo++;
      let b = (kcc && sec.key === 'E' ? '<span class="pp-case">Case Study :</span> ' : bd && sec.key === 'E' && !/^\s*case\s*study/i.test(main) ? `<b>Case Study ${caseNo}:</b> ` : '') + `<span class="pp-tx">${q.ar ? mh(main).split(/\n\s*OR\s*(?:\n|$)/).join('<span class="pp-or">OR</span>').replace(/(Assertion\s*\(A\)\s*:|Reason\s*\(R\)\s*:)/g, '<b>$1</b>') : main.split(/\n\s*OR\s*(?:\n|$)/).map(mh).join('<span class="pp-or">OR</span>')}</span>`;
      if (q.img) b += `<img class="pp-fig" alt="" src="${safeImg(q.img.data)}" style="width:${q.img.size || 6}cm">`;
      parts.forEach((l, i) => {
        if (isOr(l)){ b += '<div class="pp-part"><span></span><b>OR</b></div>'; return; }
        const m = l.match(/\s*\[(\d+)\]\s*$/), txt = m ? l.slice(0, m.index) : l, mm = txt.match(/^\s*(\([ivx]+\))\s*(.*)$/i);
        const mv = bd ? (S.mode === 'test' && m ? +m[1] : 0) : showM ? (m ? +m[1] : (i === parts.length - 1 && !partMarks ? sec.marks : 0)) : 0;
        b += `<div class="pp-part"><span>${mm ? mm[1] : ''}</span><span class="pp-tx">${bd && mv ? `<span class="pb-pm">${mv}</span>` : ''}${mh(mm ? mm[2] : txt)}${mv && !bd ? place(`<span class="pp-m">${mk(mv)}</span>`, mm ? mm[2] : txt, 4) : ''}</span></div>`;
      });
      const qm = showM && !parts.length ? `<span class="pp-m">${mk(sec.marks)}</span>` : '';
      if (q.options) b += pdfOpts(q, kcc, two, qm);
      else if (qm) b += q.img ? `<div class="pp-mline">${qm}</div>` : place(qm, (kcc && sec.key === 'E' ? 'Case Study : ' : '') + main.split(/\n\s*OR\s*(?:\n|$)/).pop());
      const sl = spaceLines(sec, q);
      h += `<div class="pp-q"><span class="pp-n">${QN(n)}${S.lvIcon ? `<i class="pp-lv lv${(q.diff || 'Medium')[0]}">${LV_STAR[q.diff || 'Medium'] || ''}</i>` : ''}</span><div style="display:flow-root">${b}</div></div>` + (sl ? `<div class="pp-space${S.spStyle === 'blank' ? ' blank' : ''}" style="height:${(sl * 7.1).toFixed(1)}mm"></div>` : '');
    });
  });
  if (bd && S.mode === 'test') h += '<div class="pb-end">∗ ∗ ∗ END OF QUESTION PAPER ∗ ∗ ∗</div>';
  return h;
}
/* ---------- board-exam style helpers ---------- */
const subjShort = () => { const s = S.subject || 'Mathematics'; return /^math/i.test(s) ? 'Maths' : s; };
function boardFootL(){ return `${S.cls} / ${subjShort()}`; }
const BOARD_SEC = {A:'questions', B:'Very Short Answer (VSA) type questions', C:'Short Answer (SA) type questions', D:'Long Answer (LA) type questions', E:'case study based questions'};
function boardSecNote(sec){ const n = sec.qs.length, m = sec.marks; return S.mode === 'test' ? `This section comprises ${n} ${n === 1 ? BOARD_SEC[sec.key].replace(/s$/, '') : BOARD_SEC[sec.key]} of ${m} mark${m === 1 ? '' : 's'} each.` : TYPES[sec.key][0]; }
function boardArDir(nums){
  const L = nums.length > 1 ? `Questions ${nums.slice(0, -1).join(', ')} and ${nums[nums.length - 1]}` : `Question ${nums[0]}`;
  return `<div class="pb-dir"><b>Directions:</b> In ${escH(L)}, a statement of Assertion (A) is followed by a statement of Reason (R). Select the correct answer from the codes (A), (B), (C) and (D) given below:<div class="pb-codes"><span>(A) Both (A) and (R) are true and (R) is the correct explanation of (A).</span><span>(B) Both (A) and (R) are true but (R) is not the correct explanation of (A).</span><span class="h">(C) (A) is true but (R) is false.</span><span class="h">(D) (A) is false but (R) is true.</span></div></div>`;
}
const ROMAN = ['i','ii','iii','iv','v','vi','vii','viii','ix','x','xi','xii','xiii','xiv','xv'];
const hasChoice = q => !!(q.alt && q.alt.q) || /\n\s*OR\s*(\n|$)/.test(q.q || '');
// CBSE-style instructions worked out from the paper itself (question numbers, sections, internal choices)
function boardInstr(){
  if (!paper || paper.booklet || S.mode !== 'test') return autoInstr();
  const set = paper.sets[0], secs = set.sections, tot = secs.reduce((t, x) => t + x.qs.length, 0), WORD = ['','one','two','three','four','five'];
  const L = [`This question paper contains ${tot} questions. All questions are compulsory.`];
  if (secs.length > 1) L.push(`This question paper is divided into ${WORD[secs.length] || secs.length} Sections – ${secs.slice(0, -1).map(x => x.key).join(', ')} and ${secs[secs.length - 1].key}.`);
  let n = 0;
  secs.forEach(sec => {
    const a = n + 1, b = n + sec.qs.length, ar = sec.qs.filter(q => q.ar).length, m = sec.marks, mk = `${m} mark${m > 1 ? 's' : ''}`; n = b;
    const rng = (x, y) => x === y ? `Question no. ${x}` : y === x + 1 ? `Questions no. ${x} and ${y}` : `Questions no. ${x} to ${y}`;
    if (sec.key === 'A' && ar && ar < sec.qs.length) L.push(`In Section A, ${rng(a, b - ar)} are multiple choice questions (MCQs) and ${rng(b - ar + 1, b).replace(/^Questions? no\. /, '')} ${ar > 1 ? 'are' : 'is'} Assertion–Reason based question${ar > 1 ? 's' : ''} of ${mk} each.`);
    else if (sec.key === 'A') L.push(`In Section A, ${rng(a, b)} are multiple choice questions (MCQs) of ${mk} each.`);
    else L.push(`In Section ${sec.key}, ${rng(a, b)} are ${BOARD_SEC[sec.key]}, carrying ${mk} each.`);
  });
  const ch = secs.map(sec => ({k:sec.key, c:sec.qs.filter(hasChoice).length})).filter(x => x.c);
  if (ch.length){ const part = ch.map(x => x.k === 'E' ? `one sub-part each in ${x.c} question${x.c > 1 ? 's' : ''} of Section E` : `${x.c} question${x.c > 1 ? 's' : ''} in Section ${x.k}`);
    L.push(`There is no overall choice. However, an internal choice has been provided in ${part.length > 1 ? part.slice(0, -1).join(', ') + ' and ' + part[part.length - 1] : part[0]}.`); }
  L.push('Use of calculators is not allowed.');
  return L.map((l, i) => `(${ROMAN[i] || i + 1}) ${l}`).join('\n');
}
function pdfBoardHead(set, kind){
  const many = paper.sets.length > 1, roll = kind === 'paper' || kind === 'omr';
  let h = `<div class="pb-top">${roll && S.rollBox !== false ? `<div class="pb-roll"><span>Roll No.</span>${'<i></i>'.repeat(10)}</div>` : '<span></span>'}${many ? `<span class="pb-set">${escH(set.label.replace(/^Set\s*/i, 'SET – '))}</span>` : ''}</div>`;
  h += `<div class="pb-inst">${escH(S.inst || '')}</div>`;
  const label = ANS_KINDS[kind] ? ANS_KINDS[kind] + ' — ' : kind === 'omr' ? 'MCQ Answer Sheet — ' : '';
  const exam = S.title || (S.mode === 'test' ? 'Test' : 'Worksheet');
  h += `<div class="pb-l pb-up">${escH(label + exam)}</div>`;
  h += `<div class="pb-l">Class – ${escH(S.cls)}&nbsp;&nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;&nbsp;Subject – <span class="pb-up">${escH(S.subject || 'Mathematics')}</span>${S.subCode ? ` (${escH(S.subCode)})` : ''}</div>`;
  if (S.mode === 'test' && kind === 'paper') h += `<div class="pb-meta"><span>${S.time ? 'Time allowed: ' + escH(S.time) : ''}</span><span>Maximum Marks: ${paperMarks()}</span></div>`;
  else h += `<div class="pb-meta"><span>${S.date ? 'Date: ' + escH(S.date) : ''}</span><span></span></div>`;
  if ((S.mode === 'worksheet' && kind === 'paper') || kind === 'omr') h += '<div class="pp-name"><span>Name: ______________________________</span><span>Roll No.: ________</span></div>';
  const ins = kind === 'paper' ? instrText() : '';
  if (ins){
    const bold = t => escH(t).replace(/\b(Sections?\s+[A-E](?:\s*(?:,|and)\s*[A-E])*|\d+|All|five|four|three|two|not)\b/g, '<b>$1</b>');
    h += `<div class="pb-gi"><b>General Instructions:</b><i>Read the following instructions very carefully and strictly follow them:</i>${ins.split('\n').filter(l => l.trim()).map((l, i) => { const m = l.match(/^\s*\(?([ivx]+|\d+)[.)]\s*(.*)$/i); return `<div class="pb-li"><span>(${m ? m[1] : ROMAN[i]})</span><span>${bold(m ? m[2] : l)}</span></div>`; }).join('')}</div>`;
  }
  return h;
}
function pdfKey(set, kcc, A, kind){
  kind = kind || 'key'; let h = '', n = 0;
  set.sections.forEach(sec => {
    qnSec(sec.key, n); h += `<div class="pp-sh">SECTION ${sec.key}</div>`;
    if (kind !== 'sol' && sec.qs.every(q => q.options)){ h += `<div class="pp-keyrow">${sec.qs.map((q, i) => `<span><b>${QN(n + i + 1)}</b> (${'abcd'[q.correct]})</span>`).join('')}${kind === 'ms' ? `<b style="margin-left:auto">[${fmtM(sec.marks)} each]</b>` : ''}</div>`; n += sec.qs.length; return; }
    sec.qs.forEach(q => {
      n++;
      if (kind === 'key'){ h += `<div class="pp-q" style="margin-bottom:0.8mm"><span class="pp-n">${QN(n)}</span><b class="pp-tx">${mh(keyAns(q))}</b></div>`; return; }
      if (kind === 'ms'){
        const st = steps(q, sec.marks), tot = st.tot ?? st.reduce((t, x) => t + (x.m || 0), 0), bad = Math.abs(tot - sec.marks) > 0.01;
        h += `<div class="pp-q pp-ms"><span class="pp-n">${QN(n)}</span>${st.map(x => `<div class="pp-step"><span class="pp-tx">${mh(x.t)}</span><b>${x.m != null ? fmtM(x.m) : ''}</b></div>`).join('')}<div class="pp-tot${bad ? ' bad' : ''}">Total: ${fmtM(tot)}${st.auto ? ' · step marks split by the app' : ''}${bad ? ` (question carries ${sec.marks})` : ''}</div></div>`;
        return;
      }
      const qq = q.ar ? mh(qText(q)).replace(/(Assertion\s*\(A\)\s*:|Reason\s*\(R\)\s*:)/g, '<b>$1</b>') : mh(qText(q));
      h += `<div class="pp-q pp-solq"><span class="pp-n">${QN(n)}</span><span class="pp-tx">${qq}</span>${q.options && !q.ar ? `<div class="pp-solo">${q.options.map((o, i) => `<span>(${'abcd'[i]}) ${mh(o)}</span>`).join('')}</div>` : ''}<div class="pp-ans"><b>Ans:</b> <b>${mh(keyAns(q))}</b></div>${keySol(q) ? `<div class="pp-sol">${mh(keySol(q))}</div>` : ''}</div>`;
    });
  });
  return h;
}
function pdfOmr(set){
  const mcq = set.sections.find(x => x.key === 'A'); if (!mcq || !mcq.qs.length) return '<p>This paper has no MCQs.</p>';
  const n = mcq.qs.length, groups = 3, rows = Math.ceil(n / groups);
  let h = '<p style="font-style:italic;font-size:10pt">Darken or tick the circle of the correct option. Use a blue or black pen.</p><table class="pp-omr">';
  for (let r = 0; r < rows; r++){
    h += '<tr>';
    for (let g = 0; g < groups; g++){ const qn = g * rows + r + 1; h += qn > n ? '<td></td><td></td><td></td><td></td><td></td>' : `<td class="q">${qn}.</td><td>ⓐ</td><td>ⓑ</td><td>ⓒ</td><td>ⓓ</td>`; }
    h += '</tr>';
  }
  return h + `</table><p style="font-weight:700;font-size:10pt;margin-top:4mm">Total MCQs: ${n}&nbsp;&nbsp;&nbsp;&nbsp; Correct: ______&nbsp;&nbsp;&nbsp;&nbsp; Marks: ______</p>`;
}
function pdfSimpleHead(set, kind){
  let h = '<div class="pp-head">' + (S.logo ? `<img alt="" src="${safeImg(S.logo.data)}">` : '<span></span>') + `<div><b>${escH(S.inst)}</b>${S.line2 ? `<div class="l2">${escH(S.line2)}</div>` : ''}${S.teacher ? `<div class="l3">${escH(S.teacher)}</div>` : ''}</div><span></span></div>`;
  const right = kind === 'book' ? `${paper.n} questions` : S.mode === 'test' && kind === 'paper' ? `M.M.: ${paperMarks()}${S.time ? '&nbsp;&nbsp;&nbsp; Time: ' + escH(S.time) : ''}` : (S.date ? `Date: ${escH(S.date)}` : '');
  h += `<div class="pp-meta"><span>Class: ${escH(S.cls)}</span><span>Subject: Mathematics</span><span>${right}</span></div>`;
  if ((S.mode === 'worksheet' && kind === 'paper') || kind === 'omr') h += '<div class="pp-name"><span>Name: ______________________________</span><span>Roll No.: ________</span></div>';
  const label = ANS_KINDS[kind] ? ANS_KINDS[kind] + ': ' : kind === 'omr' ? 'MCQ Answer Sheet: ' : '';
  h += `<div class="pp-title">${escH(label + (S.title || (isBook() ? BOOK_NAME[S.mode] : S.mode === 'test' ? 'Test' : 'Worksheet')) + (paper.sets.length > 1 ? ` — ${set.label}` : ''))}</div>`;
  const ins = kind === 'paper' ? instrText() : '';
  if (ins) h += `<div class="pp-gi"><b>General Instructions:</b>${ins.split('\n').map(l => `<div>${escH(l)}</div>`).join('')}</div>`;
  return h;
}
function pdfKccInstr(){
  const lines = instrText().split('\n').map(l => l.replace(/^\s*(\d+[.)]|[•\-*])\s*/, '').trim()).filter(Boolean); if (!lines.length) return '';
  return `<div class="pp-ins"><b><span>&nbsp;Instructions :&nbsp;</span></b><ul>${lines.map(l => `<li>${escH(l)}</li>`).join('')}</ul></div>`;
}
async function buildPdfPage(kind){
  const kcc = KCC(), A = kcc ? await makeAssets(kind) : null, two = kind === 'paper' && S.cols === 2;
  let h = '';
  if (paper.booklet){
    if (S.coverOn && cover) h += `<div class="pp-cover"><img alt="" src="${safeImg(cover.data)}"></div>`;
    h += kcc ? `<img class="pp-mast" alt="" src="${safeImg(A.mast[0].data)}">` : pdfSimpleHead(paper.sets[0], 'book');
    h += `<div class="${S.cols === 2 ? 'pp-cols' : ''}${kcc ? ' pp-k' : ''}">${bookPdfHtml(kcc, A)}</div>`;
  } else
  paper.sets.forEach((set, si) => {
    h += '<section class="pp-set">';
    if (kind === 'paper' && S.coverOn && cover) h += `<div class="pp-cover"><img alt="" src="${safeImg(cover.data)}"></div>`;
    if (kcc){
      h += `<img class="pp-mast" alt="" src="${safeImg(A.mast[si].data)}">`;
      if (kind === 'paper' && S.instrOn) h += pdfKccInstr();
      if (kind === 'omr') h += '<div class="pp-name"><span>Name: ______________________________</span><span>Roll No.: ________</span></div>';
    } else h += BOARD() ? pdfBoardHead(set, kind) : pdfSimpleHead(set, kind);
    const inner = kind === 'omr' ? pdfOmr(set) : ANS_KINDS[kind] ? pdfKey(set, kcc, A, kind) : pdfBody(set, kcc, A, two);
    h += `<div class="${two ? 'pp-cols' : ''}${kcc ? ' pp-k' : ''}${BOARD() ? ' pb' : ''}">${inner}</div></section>`;
  });
  const root = $('printRoot');
  root.className = S.bw ? 'pp-bw' : '';
  Safe.set(root, `<style>${pdfCss(kcc)}${paper.booklet ? bookCss() : ''}</style>${kcc && S.wmOn !== false && A.wm ? `<img class="pp-wm" alt="" src="${safeImg(A.wm.data)}">` : ''}${h}`);
  document.body.classList.add('haspdf');
  await Promise.all([...root.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(Err.quiet) : 0));
  lastFit = kind === 'omr' || two || paper.booklet ? null : fitPages(root, kcc);
  return root;
}
/* v72: no nearly empty last page. If the last page of a set would hold only a few lines (under 30% of a page),
   the questions are made a little smaller (97% → 88% at most) until the set fits one page less. PDF only (Word sets its own pages).
   Measured on this phone with the real fonts; a safety margin covers questions that are kept together. */
let lastFit = null;
function fitPages(root, kcc){
  if (S.fitPages === false) return null;
  const mm = 96 / 25.4, mt = marginTw(), top = mt.top / 56.7, side = mt.side / 56.7, bottom = kcc ? 16 : 14;
  const pageH = (297 - top - bottom) * mm, w = (210 - 2 * side) * mm, keep = root.style.cssText;
  root.style.cssText = `display:block;position:absolute;left:-10000px;top:0;width:${w}px;visibility:hidden`;
  let res = null;
  try {
    [...root.querySelectorAll(':scope > .pp-set')].forEach(set => {
      const body = set.lastElementChild, cov = set.querySelector(':scope > .pp-cover'); if (!body) return;
      body.style.zoom = '';
      const hOf = () => set.getBoundingClientRect().height - (cov ? cov.getBoundingClientRect().height : 0);
      const n = hOf() / pageH, full = Math.floor(n), rest = n - full;
      if (full < 1 || rest <= 0.001 || rest > 0.3) return;
      for (const z of [0.97, 0.94, 0.91, 0.88]){ body.style.zoom = z; if (hOf() <= full * pageH * 0.93){ res = {z, pages:full}; return; } }
      body.style.zoom = '';
    });
  } catch(e) { Err.quiet(e); }
  finally { root.style.cssText = keep; }
  return res;
}
let titleKeep = null;
/* ---------- PAPER CHECK (quality audit before download / publish) ---------- */
function mathErrs(t){ const out = []; if (!t) return out; const str = String(t); if (((str.match(/(^|[^\\])\$/g) || []).length) % 2) out.push('a $ … $ formula is not closed');
  try { TeX.split(str).forEach(p => { if (p.m == null) return; let d = 0; for (const ch of p.m){ if (ch === '{') d++; if (ch === '}') d--; if (d < 0) break; } if (d !== 0) out.push('brackets { } do not match in a formula'); else { try { TeX.mathml(p.m, p.d); } catch(e) { out.push('a formula cannot be read'); } } }); } catch(e) {}
  return [...new Set(out)]; }
/* ---------- BLUEPRINT: chapter × section, typology, level, competency for one set ---------- */
function bpStats(st){
  const keys = st.sections.map(x => x.key), ch = {}, ty = {R:0, A:0, E:0, '-':0}, tyK = {}, df = {Easy:0, Medium:0, Hard:0}, orN = {}; let tot = 0, comp = 0, nq = 0, tyNone = 0;
  st.sections.forEach(sec => { tyK[sec.key] = {R:0, A:0, E:0, '-':0};
    sec.qs.forEach(q => { const m = sec.marks || 0, c = ch[q.ch || '—'] = ch[q.ch || '—'] || {}; const cl = c[sec.key] = c[sec.key] || {n:0, m:0}; cl.n++; cl.m += m;
      tot += m; nq++; const t = q.ty || '-'; ty[t] += m; tyK[sec.key][t] += m; if (!q.ty) tyNone++; df[q.diff || 'Medium'] += m; if (isComp(q, sec.key)) comp += m; if (q.alt && q.alt.q) orN[sec.key] = (orN[sec.key] || 0) + 1; }); });
  return {keys, ch, ty, tyK, df, orN, tot, comp, nq, tyNone, marks:Object.fromEntries(st.sections.map(x => [x.key, x.marks]))};
}
function dlBlueprint(){
  if (!paper || paper.booklet) return status('Make a paper first.', true);
  const st = paper.sets[cur] || paper.sets[0], b = bpStats(st), pc = m => b.tot ? Math.round(m / b.tot * 100) + '%' : '';
  const kh = b.keys.map(k => `<th>${k}<br><small>${k === 'A' ? 'MCQ / A-R' : TYPES[k][1]} (${b.marks[k]})</small></th>`).join('');
  const chs = Object.keys(b.ch).sort((x, y) => { const L = CHAPTERS[S.cls] || []; const i = L.indexOf(x), j = L.indexOf(y); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || x.localeCompare(y); });
  const rowsCh = chs.map((c, i) => { const r = b.ch[c], m = b.keys.reduce((t, k) => t + (r[k] ? r[k].m : 0), 0);
    return `<tr><td>${i + 1}</td><td style="text-align:left">${escH(c)}</td>${b.keys.map(k => `<td>${r[k] ? `${r[k].n} (${r[k].m})` : '–'}</td>`).join('')}<td><b>${m}</b></td><td>${pc(m)}</td></tr>`; }).join('');
  const colN = k => st.sections.find(x => x.key === k).qs.length;
  const totRow = `<tr><td></td><td style="text-align:left"><b>Total</b></td>${b.keys.map(k => `<td><b>${colN(k)} (${colN(k) * b.marks[k]})</b></td>`).join('')}<td><b>${b.tot}</b></td><td>100%</td></tr>`;
  const orRow = Object.keys(b.orN).length ? `<tr><td></td><td style="text-align:left">Internal choice (OR)</td>${b.keys.map(k => `<td>${b.orN[k] || '–'}</td>`).join('')}<td></td><td></td></tr>` : '';
  const tyRows = ['R','A','E','-'].filter(t => t !== '-' || b.ty['-']).map(t => `<tr><td style="text-align:left">${t === '-' ? 'Not set' : TY_NAME[t]}</td>${b.keys.map(k => `<td>${b.tyK[k][t] || '–'}</td>`).join('')}<td><b>${b.ty[t]}</b></td><td>${pc(b.ty[t])}</td></tr>`).join('');
  const pbName = S.cls === 'X' && S.pb ? (S.pb === 'S' ? ' · Mathematics Standard (041)' : ' · Mathematics Basic (241)') : '';
  const html = `<div class="rc-head">${S.logo ? `<img src="${safeImg(S.logo.data)}" alt="">` : ''}<div><b>${escH(S.inst || '')}</b><div>${escH(S.line2 || '')}</div><div>${escH(S.teacher || '')}</div></div></div>
  <h1>Blueprint – ${escH(S.title || 'Question paper')}</h1>
  <table class="rc-info"><tr><td>Class: <b>${escH(S.cls)}</b>${escH(pbName)}</td><td>Maximum marks: <b>${b.tot}</b></td><td>Questions: <b>${b.nq}</b></td><td>Time: <b>${escH(S.time || '–')}</b></td>${paper.sets.length > 1 ? `<td>${escH(st.label)}</td>` : ''}</tr></table>
  <h2>Chapter-wise distribution · number of questions (marks)</h2>
  <table class="rc-t"><tr><th>#</th><th style="text-align:left">Chapter</th>${kh}<th>Marks</th><th>%</th></tr>${rowsCh}${totRow}${orRow}</table>
  <h2>Typology of questions (marks)</h2>
  <table class="rc-t"><tr><th style="text-align:left">Typology</th>${kh}<th>Marks</th><th>%</th></tr>${tyRows}</table>
  <h2>Difficulty level and competency (marks)</h2>
  <table class="rc-t"><tr><th>Easy</th><th>Medium</th><th>Hard</th><th>Competency-focused</th></tr><tr>${['Easy','Medium','Hard'].map(d => `<td>${b.df[d]} (${pc(b.df[d])})</td>`).join('')}<td>${b.comp} (${pc(b.comp)})</td></tr></table>
  <p style="font-size:9pt;color:#555;margin-top:3mm">OR questions are from the same chapter as the main question and are not counted again. Competency-focused = MCQs, Assertion–Reason, case studies and questions tagged Competency-based or Case-based.${paper.sets.length > 1 && S.setMode === 'different' ? ' Other sets match this set question by question (same chapter, marks and level).' : ''}</p>
  <div class="rc-sign"><span>Prepared by</span><span>Checked by</span></div>`;
  printReport(html, `Blueprint-${(S.title || 'paper').replace(/[^\w]+/g, '-')}-Class-${S.cls}`);
}
$('dlBp').onclick = dlBlueprint;
function caseCheck(text, marks){
  const L = String(text || '').split('\n').map(x => x.trim()), parts = {}; let orN = 0, cur = null;
  L.forEach(l => { if (/^or$/i.test(l)){ orN++; return; } const m = l.match(/^\(?(i{1,3}|iv|v|vi)\)/i); if (!m) return; cur = m[1].toLowerCase(); const mk = l.match(/[\[(]\s*(\d+(?:\.5)?)\s*(?:marks?)?\s*[\])]\s*$/i); if (!(cur in parts)) parts[cur] = mk ? +mk[1] : null; });
  const keys = Object.keys(parts); if (!keys.length) return 'parts (i), (ii), (iii) are not written as separate lines – students may not see the marks of each part.';
  if (keys.some(k => parts[k] == null)) return 'write the marks at the end of every part, like [1] or [2].';
  const sum = keys.reduce((t, k) => t + parts[k], 0); if (sum !== marks) return `parts add up to ${sum} marks, but a case study carries ${marks}.`;
  if (!orN) return 'no internal choice (OR) in any part. CBSE gives a choice in the 2-mark part.';
  return '';
}
const MIN_PER_MARK = {A:1.5, B:2, C:2.3, D:2.4, E:2.5};
function estMinutes(st){ return Math.round(st.sections.reduce((t, sec) => t + sec.qs.length * (sec.marks || 0) * (MIN_PER_MARK[sec.key] || 2.2), 0) / 5) * 5; }
function allowedMin(t){ t = String(t || '').toLowerCase().replace('½', '.5').replace('¼', '.25').replace('¾', '.75'); let m = 0; const h = t.match(/(\d+(?:\.\d+)?)\s*(?:h|hour|hr)/), mi = t.match(/(\d+)\s*(?:m|min)/); if (h) m += parseFloat(h[1]) * 60; if (mi) m += +mi[1]; if (!h && !mi){ const n = parseFloat(t); if (n) m = n <= 4 ? n * 60 : n; } return Math.round(m); }
const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}` : `${m} min`;
// Topics removed from the CBSE syllabus (rationalised). Teacher can edit the list in Settings.
const DROP_DEFAULT = {X:["euclid's division lemma","euclid's division algorithm","euclid division","division algorithm for polynomials","cross-multiplication","cross multiplication","reducible to a pair of linear","frustum","melted and recast","is melted","recast into","ogive","cumulative frequency curve","complementary angle","construct a tangent","divide a line segment","draw a pair of tangents"],
  XII:['mathematical induction','binary operation','rolle','mean value theorem',"lagrange's mean",'elementary operation','elementary transformation','elementary row','tangent and normal','equation of the normal','approximat','limit of a sum','binomial distribution','bernoulli trial','equation of the plane','equation of a plane','coplanar','between two curves','enclosed between the curves']};
function dropList(cls){ if (S.drop && S.drop[cls] != null) return String(S.drop[cls]).split('\n').map(x => x.trim().toLowerCase()).filter(Boolean); return subjNow() === 'Mathematics' ? (DROP_DEFAULT[cls] || []) : []; }
function auditPaper(){
  const R = [], add = (lv, t, fix) => R.push(fix ? {lv, t, fix} : {lv, t}); if (!paper) return {R, bad:0, warn:0};
  const plural = (n, a, b) => n === 1 ? a : b;
  if (paper.booklet){ add('ok', 'Booklet: questions come with their answers.'); return {R, bad:0, warn:0}; }
  const want = Object.keys(TYPES).reduce((t, k) => t + effCount(k) * ((S.secs[k] || {}).marks || 0), 0), wantQ = Object.keys(TYPES).reduce((t, k) => t + effCount(k), 0);
  const multi = paper.sets.length > 1, setName = i => multi ? paper.sets[i].label + ': ' : '';
  const stats = paper.sets.map((st, si) => {
    let n = 0, marks = 0; const seen = new Map(), ch = {}, df = {Easy:0, Medium:0, Hard:0}, noAns = [], noSol = [], mcqBad = [], mathBad = [], dup = [], flagged = [], P = {dup:[], flag:[], mcq:[], math:[]};
    st.sections.forEach((sec, sk) => sec.qs.forEach((q, qi) => { n++; const here = {si, k:sk, qi}; marks += sec.marks; ch[q.ch || '—'] = (ch[q.ch || '—'] || 0) + sec.marks; df[q.diff || 'Medium'] = (df[q.diff || 'Medium'] || 0) + 1;
      const k = q.id || norm(q.q), k2 = norm(q.q), k3 = 'k:' + qKey(q); if (seen.has(k) || seen.has(k2) || seen.has(k3)){ dup.push(`Q${n} = Q${seen.get(k) || seen.get(k2) || seen.get(k3)}`); P.dup.push(here); } else { seen.set(k, n); seen.set(k2, n); seen.set(k3, n); }
      { const bq = bank.find(x => x.id === q.id); if (bq && bq.flag){ flagged.push(`Q${n} (${bq.flag === 'ans' ? 'answer marked wrong' : 'marked corrupted'})`); P.flag.push(here); }
        const an = qIssues({...q, flag:null}).ans.filter(x => /answer says/.test(x)); if (an.length){ mcqBad.push(`Q${n}: ${an[0]}`); P.mcq.push(here); } }
      if (q.options){ if (q.options.length < 4 || q.options.some(o => !String(o || '').trim())){ mcqBad.push(`Q${n} has an empty option`); P.mcq.push(here); } else if (new Set(q.options.map(o => String(o).toLowerCase().replace(/\s+/g, ''))).size < q.options.length){ mcqBad.push(`Q${n} has two same options`); P.mcq.push(here); } if (q.correct == null || q.correct < 0 || q.correct > 3) noAns.push(n); }
      else if (!String(q.answer || '').trim()) noAns.push(n);
      if (!String(q.solution || '').trim()) noSol.push(n);
      const me = [q.q, ...(q.options || []), q.answer, q.solution, q.alt && q.alt.q].flatMap(t => [...mathErrs(t), ...(t ? TeX.broken(t) : [])]); if (me.length){ mathBad.push(`Q${n}: ${me[0]}`); P.math.push(here); } }));
    return {n, marks, ch, df, noAns, noSol, mcqBad, mathBad, dup, flagged, P, ids:new Set(st.sections.flatMap(sec => sec.qs.map(q => q.id)))};
  });
  // 1. total marks
  stats.forEach((x, i) => { if (x.marks !== want) add('bad', `${setName(i)}total is ${x.marks} marks (${x.n} questions), but the pattern needs ${want} marks (${wantQ} questions). Add questions to the bank or change the pattern.`); });
  if (stats.every(x => x.marks === want)) add('ok', `Total marks ${want} · ${wantQ} questions${multi ? ' in every set' : ''}.`);
  { const nu = paper.sets[0].sections.reduce((t, sec) => t + sec.qs.filter(q => { const b = bank.find(x => x.id === q.id); return !(b && b.chk); }).length, 0); if (nu) add('warn', `${nu} question${nu > 1 ? 's are' : ' is'} not marked checked ✓ yet. Read them once before printing.`, {label:'I have read them – mark all checked ✓', run:fixChecked, sure:'Tap again: you have read every question of this paper'}); else add('ok', 'Every question is checked ✓.'); }
  // 2. repeated questions
  stats.forEach((x, i) => { if (x.dup.length) add('bad', `${setName(i)}same question twice: ${x.dup.join(', ')}.`, {label:`Replace ${x.dup.length} repeat${x.dup.length > 1 ? 's' : ''} with new questions`, run:() => fixReplace(x.P.dup)}); });
  if (multi && S.setMode === 'different'){ for (let i = 1; i < stats.length; i++){ const same = [...stats[i].ids].filter(id => stats[0].ids.has(id)).length; if (same) add('warn', `${paper.sets[i].label} shares ${same} question${same > 1 ? 's' : ''} with Set A (the bank ran short).`); } }
  // 3. answers, MCQs, formulas
  stats.forEach((x, i) => {
    const fx = (ps, what) => ps.length ? {label:`Replace ${ps.length} ${what}`, run:() => fixReplace(ps)} : null;
    if (x.mcqBad.length) add('bad', `${setName(i)}${x.mcqBad.slice(0, 4).join(' · ')}${x.mcqBad.length > 4 ? ' …' : ''}`, fx(x.P.mcq, plural(x.P.mcq.length, 'question', 'questions')));
    if (x.mathBad.length) add('bad', `${setName(i)}formula problem – ${x.mathBad.slice(0, 3).join(' · ')}${x.mathBad.length > 3 ? ` (+${x.mathBad.length - 3} more)` : ''}. Fix it in the Question bank, or replace ${plural(x.P.math.length, 'it', 'them')}.`, fx(x.P.math, plural(x.P.math.length, 'question', 'questions')));
    if (x.flagged.length) add('bad', `${setName(i)}you marked these in the bank: ${x.flagged.slice(0, 5).join(', ')}${x.flagged.length > 5 ? ' …' : ''}.`, fx(x.P.flag, plural(x.P.flag.length, 'marked question', 'marked questions')));
    if (x.noAns.length) add('warn', `${setName(i)}no answer for Q${x.noAns.slice(0, 8).join(', Q')}${x.noAns.length > 8 ? ' …' : ''} – the answer key will be blank there.`);
    if (x.noSol.length) add('warn', `${setName(i)}no solution for ${x.noSol.length} question${x.noSol.length > 1 ? 's' : ''} (matters only for the solutions file).`);
  });
  if (stats.every(x => !x.mcqBad.length && !x.mathBad.length && !x.noAns.length && !x.flagged.length)) add('ok', 'Every question has an answer; MCQ options and formulas look fine.');
  // 4. chapters
  const A = stats[0], used = chaptersInUse();
  const missing = used.filter(c => !A.ch[c]); if (missing.length && S.pick === 'random') add('warn', `No question from: ${missing.join(', ')}.`);
  if (S.weights && S.weights.on && S.pick === 'random'){ const off = used.filter(c => Math.abs((A.ch[c] || 0) - (+S.weights.map[c] || 0)) > 2); if (off.length) add('warn', `Chapter marks differ from your weightage: ${off.map(c => `${c} ${A.ch[c] || 0}/${+S.weights.map[c] || 0}`).join(', ')}.`); else add('ok', 'Chapter weightage matches.'); }
  else if (Object.keys(A.ch).length) add('ok', `Chapters: ${Object.entries(A.ch).sort((a, b) => b[1] - a[1]).map(([c, m]) => `${c} ${m}`).join(', ')}.`);
  // 5. difficulty
  if (S.mix && S.mix.on){ const tot = (S.mix.e + S.mix.m + S.mix.h) || 1, n = A.n || 1, gap = Math.max(Math.abs(A.df.Easy / n - S.mix.e / tot), Math.abs(A.df.Hard / n - S.mix.h / tot)); add(gap > 0.15 ? 'warn' : 'ok', `Level mix: ★ ${A.df.Easy} easy · ★★ ${A.df.Medium} moderate · ★★★ ${A.df.Hard} difficult${gap > 0.15 ? ' – far from the mix you asked for (not enough questions of some level).' : '.'}`); }
  // 6. sets fair: every place in Set B / C has the same chapter, marks and level as in Set A
  if (multi && S.setMode === 'different'){ const flat = st => st.sections.flatMap(sec => sec.qs.map(q => ({q, m:sec.marks, k:sec.key})));
    const fa = flat(paper.sets[0]);
    paper.sets.slice(1).forEach(st => { const fb = flat(st), off = [];
      fa.forEach((a, j) => { const b = fb[j]; if (!b){ off.push(`Q${j + 1} missing`); return; } const why = [];
        if (a.m !== b.m) why.push('marks'); if ((a.q.ch || '') !== (b.q.ch || '')) why.push('chapter'); if ((a.q.diff || 'Medium') !== (b.q.diff || 'Medium')) why.push('level');
        if (why.length) off.push(`Q${j + 1} (${why.join(', ')})`); });
      if (fb.length > fa.length) off.push(`${fb.length - fa.length} extra`);
      if (off.length) add('warn', `${st.label} does not match Set A at ${off.length} place${off.length > 1 ? 's' : ''}: ${off.slice(0, 6).join(', ')}${off.length > 6 ? ' …' : ''}. Tap Swap there, or add more questions of that chapter and level.`);
      else add('ok', `${st.label} matches Set A question by question (same chapter, marks and level at every number).`); }); }
  // 6b. Assertion–Reason grouping
  { let arN = 0; const broken = [];
    paper.sets.forEach((st, i) => st.sections.forEach(sec => { const f = sec.qs.map(q => !!q.ar), first = f.indexOf(true); if (first < 0) return; arN += f.filter(Boolean).length;
      if (f.slice(first).some(x => !x)) broken.push(`${setName(i)}Section ${sec.key}`);
      sec.qs.filter(q => q.ar && (!q.options || q.options.length !== 4)).length && broken.push(`${setName(i)}Section ${sec.key} (an A-R question has no 4 codes)`); }));
    if (broken.length) add('bad', `Assertion–Reason questions are not together: ${[...new Set(broken)].join(', ')}.`, {label:'Put them together at the end', run:fixArOrder});
    else if (arN) add(S.arCodes !== false ? 'ok' : 'warn', S.arCodes !== false ? 'Assertion–Reason questions are together at the end of the section, codes printed once.' : 'Assertion–Reason codes are printed under every question. Tick “print the 4 codes once” to save space.'); }
  // 6c. typology and competency (CBSE question-paper design)
  if (S.mode === 'test') paper.sets.slice(0, 1).forEach(st => { const b = bpStats(st); if (!b.tot) return;
    const pc = m => Math.round(m / b.tot * 100);
    add(pc(b.comp) >= 50 ? 'ok' : 'warn', `Competency-focused questions: ${b.comp} of ${b.tot} marks (${pc(b.comp)}%)${pc(b.comp) >= 50 ? '.' : ' – CBSE asks for about 50%. Tag more questions “Competency-based” or “Case-based”.'} (MCQs, A-R and case studies count.)`);
    const tyTxt = ['R','A','E'].filter(k => b.ty[k]).map(k => `${TY_SHORT[k]} ${pc(b.ty[k])}%`).join(' · ');
    if (b.tyNone === b.nq) add('warn', 'Typology is not set for any question. Set it in the bank (Remembering & Understanding / Applying / Analysing) to see the typology balance.');
    else add(b.tyNone ? 'warn' : 'ok', `Typology (by marks): ${tyTxt}${b.tyNone ? ` · ${b.tyNone} question${b.tyNone > 1 ? 's' : ''} (${pc(b.ty['-'])}% marks) without typology` : ''}.`);
    if (S.cls === 'X' && S.pb){ const wp = st.sections.flatMap((x, k) => x.qs.map((q, qi) => ({q, p:{si:0, k, qi}}))).filter(o => o.q.pb && o.q.pb !== S.pb).map(o => o.p), wrong = wp.length; add(wrong ? 'bad' : 'ok', wrong ? `${wrong} question${wrong > 1 ? 's are' : ' is'} marked for the other paper (${S.pb === 'S' ? 'Basic' : 'Standard'} only). Swap them.` : `Mathematics ${S.pb === 'S' ? 'Standard (041)' : 'Basic (241)'}: no question from the other paper.`, wrong ? {label:`Replace ${wrong} with the right paper's questions`, run:() => fixReplace(wp)} : null); }
  });
  // 6d. case studies: parts add up to the marks, and there is an internal choice
  paper.sets.slice(0, 1).forEach(st => st.sections.filter(x => x.key === 'E').forEach(sec => sec.qs.forEach((q, j) => { const r = caseCheck(q.q, sec.marks); if (r) add('warn', `Case study ${j + 1}: ${r}`); })));
  { const ok = paper.sets[0].sections.filter(x => x.key === 'E').reduce((t, x) => t + x.qs.filter(q => !caseCheck(q.q, x.marks)).length, 0); if (ok) add('ok', `${ok} case stud${ok > 1 ? 'ies have' : 'y has'} parts adding up to the marks, with an internal choice.`); }
  // 6e. time needed
  if (S.mode === 'test'){ const est = estMinutes(paper.sets[0]), al = allowedMin(S.time);
    if (est && al){ if (est > al) add('warn', `Paper may be too long: about ${est} minutes of writing for ${fmtMin(al)} allowed.`); else if (est < al * 0.5) add('warn', `Paper may be too short: about ${est} minutes of writing for ${fmtMin(al)} allowed.`); else add('ok', `Length is fine: about ${est} minutes of writing for ${fmtMin(al)} allowed.`); }
    else if (est) add('ok', `Estimated writing time: about ${est} minutes.`); }
  // 6f. topics removed from the syllabus
  { const kw = dropList(S.cls); if (kw.length){ const hits = [];
    const hp = []; paper.sets.forEach((st, i) => st.sections.forEach((sec, sk) => sec.qs.forEach((q, j) => { const t = ((q.q || '') + ' ' + (q.tp || '') + ' ' + (q.stp || '') + ' ' + (q.alt && q.alt.q || '')).toLowerCase(), k = kw.find(w => t.includes(w)); if (k){ hits.push(`${setName(i)}Section ${sec.key} Q${j + 1} (“${k}”)`); hp.push({si:i, k:sk, qi:j}); } })));
    if (hits.length) add('warn', `May be from a topic removed from the syllabus: ${hits.slice(0, 6).join(', ')}${hits.length > 6 ? ' …' : ''}. Check them. (List in Settings → Removed topics.)`, {label:`Replace ${hp.length} question${hp.length > 1 ? 's' : ''}`, run:() => fixReplace(hp)}); } }
  // 6g. v74: spelling in the header / footer lines (a typo prints on every page)
  { const sp = headSpell(); if (sp.length) add('warn', `Spelling in the header or footer: ${sp.map(x => `“${x.w}” → “${x.fix}” (${x.where})`).join(', ')}.`, {label:`Correct ${sp.length > 1 ? 'all ' + sp.length : 'it'}`, run:() => fixHeadSpell(sp)}); }
  // 7. header
  if (!String(S.title || '').trim()) add('warn', 'The paper has no title.'); if (S.mode === 'test' && !String(S.time || '').trim()) add('warn', 'Time allowed is empty.');
  return {R, bad:R.filter(x => x.lv === 'bad').length, warn:R.filter(x => x.lv === 'warn').length};
}
function renderAudit(open){
  const a = auditPaper(), box = $('auList'); box.textContent = ''; if (!paper) return a;
  const ic = {ok:'✓', warn:'⚠', bad:'✗'}, col = {ok:'#2e9e4f', warn:'#a06800', bad:'#d7263d'};
  a.R.sort((x, y) => ['bad','warn','ok'].indexOf(x.lv) - ['bad','warn','ok'].indexOf(y.lv)).forEach(x => { const d = el('div'); d.style.cssText = 'display:flex;gap:8px;padding:4px 0;font-size:14px'; const i = el('b', ic[x.lv]); i.style.color = col[x.lv]; const tx = el('span', x.t); d.append(i, tx);
    if (x.fix){ const b = UI.btn('🔧 ' + x.fix.label, 'small auFix', () => { if (x.fix.sure && !UI.sure(b, x.fix.sure)) return; auFix(x.fix); }, 'paper check fix'); tx.append(el('br'), b); }
    box.append(d); });
  $('auHead').textContent = a.bad ? `· ${a.bad} problem${a.bad > 1 ? 's' : ''}${a.warn ? `, ${a.warn} to look at` : ''}` : a.warn ? `· ready, ${a.warn} thing${a.warn > 1 ? 's' : ''} to look at` : '· ready ✓';
  $('auOpen').textContent = a.bad ? `Paper check ✗ ${a.bad}` : a.warn ? 'Paper check ⚠' : 'Paper check ✓';
  $('auOpen').style.color = a.bad ? '#d7263d' : ''; $('auAckBar').classList.toggle('hide', !a.bad || !!paper.auditAck);
  if (open || a.bad) $('auBox').classList.remove('hide');
  return a;
}
/* v74: header / footer spelling. Words in the test name, chapter name, topics and footer line are compared with the app's own
   word list (chapter names of Classes IX–XII, the question bank's chapters and topics, and common words used on papers).
   A word that is not in the list but is 1 letter away from a word in it (2 for long words) is shown with the right spelling. */
const SPELL_WORDS = ('a an and the of to in on for with by from at as is be are your you our my this that we it its all each any not no be better best version self '
  + 'test tests paper papers practice unit term half yearly annual final examination exam exams session sample mock pre board weekly monthly daily worksheet worksheets '
  + 'revision assignment class chapter chapters topic topics part set series level levels cbse ncert exemplar mathematics maths math physics chemistry biology science '
  + 'matrix matrices determinant determinants inverse inverses adjoint continuity differentiability derivative derivatives application applications integral integrals '
  + 'integration differential equations equation vector vectors three dimensional geometry linear programming probability statistics relations relation functions function '
  + 'inverse trigonometric trigonometry real numbers number polynomials polynomial pair variables quadratic arithmetic progressions progression triangles triangle coordinate '
  + 'introduction some circles circle areas related surface volumes volume sets limits limit permutations combinations binomial theorem sequences sequence conic sections '
  + 'straight lines line complex mathematical induction reasoning heights distances similarity area perimeter mensuration success hard work learn learning excel improve '
  + 'keep shining dream dreams achieve goal goals student students teacher coaching centre center institute school public academy classes tuition hindi english '
  + 'before after about more most very only also use every day today new old first second third mid end full syllabus marks mark time hours hour minutes question questions '
  + 'answer answers key solution solutions case study studies based assertion reason mcq mcqs objective subjective online offline home homework holiday winter summer '
  + 'success successful future bright hope believe yourself never give up try again practise makes perfect knowledge power true false important formula formulas').split(/\s+/);
function spellDict(){ const d = new Set(SPELL_WORDS);
  const add = t => String(t || '').toLowerCase().split(/[^a-z]+/).forEach(w => { if (w.length > 1) d.add(w); });
  Object.values(CHAPTERS).forEach(L => L.forEach(add)); bank.forEach(q => { add(q.ch); add(q.tp); add(q.stp); }); return d; }
function editDist(a, b){ if (Math.abs(a.length - b.length) > 2) return 9; const D = Array.from({length:a.length + 1}, (_, i) => [i]); for (let j = 1; j <= b.length; j++) D[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return D[a.length][b.length]; }
const SPELL_FIELDS = [['slogan', 'footer'], ['testName', 'test name'], ['title', 'title'], ['chName', 'chapter name'], ['topics', 'topics']];
function headSpell(){
  const d = spellDict(), list = [...d], out = [], seen = new Set();
  SPELL_FIELDS.forEach(([k, where]) => { String(S[k] || '').split(/[^A-Za-z]+/).forEach(w => { const lw = w.toLowerCase(); if (lw.length < 4 || d.has(lw) || seen.has(lw)) return;
    let best = null, bd = 9; for (const x of list){ if (Math.abs(x.length - lw.length) > 2 || x.length < 3) continue; const e = editDist(lw, x); if (e < bd || (e === bd && best && x.length > best.length)){ bd = e; best = x; } }
    if (best && (bd === 1 || (bd === 2 && lw.length >= 8))){ seen.add(lw); const fix = w[0] === w[0].toUpperCase() ? (w === w.toUpperCase() ? best.toUpperCase() : best[0].toUpperCase() + best.slice(1)) : best; out.push({k, w, fix, where}); } }); });
  return out;
}
function fixHeadSpell(sp){ sp.forEach(x => SPELL_FIELDS.forEach(([k]) => { if (S[k]) S[k] = String(S[k]).replace(new RegExp(`\\b${x.w}\\b`, 'g'), x.fix); }));
  saveS(); try { for (const id of ['testName','chName','topics']) if ($(id)) $(id).value = S[id] || ''; if ($('title')) $('title').value = S.title || ''; if ($('slogan')) $('slogan').value = S.slogan || ''; } catch(e) {}
  return {spell:sp.length}; }
// v73: run one fix, redraw the paper, run the check again and say what changed
function auFix(fix){
  const before = paperMarks(), r = fix.run() || {};
  $('savedNote').textContent = ''; paper.auditAck = false; renderPaper();
  const a = renderAudit(true), parts = [];
  if (r.rep) parts.push(`${r.rep} question${r.rep > 1 ? 's' : ''} replaced with new ones from the bank`);
  if (r.gone) parts.push(`${r.gone} removed (no other suitable question left in the bank) – total is now ${paperMarks()} marks instead of ${before}`);
  if (r.spell) parts.push(`${r.spell} spelling${r.spell > 1 ? 's' : ''} corrected in the header / footer`);
  if (r.chk != null) parts.push(r.chk ? `${r.chk} question${r.chk > 1 ? 's' : ''} marked checked ✓` : 'These questions are not in your bank, so nothing was marked');
  const msg = (parts.length ? parts.join('; ') + '. ' : 'Done. ') + (a.bad ? `Paper check still shows ${a.bad} problem${a.bad > 1 ? 's' : ''}.` : 'Paper check: no problems left ✓');
  status(msg, !!(r.gone || a.bad)); UI.toast(parts[0] || 'Fixed', {err:!!r.gone});
  $('auBox').scrollIntoView({behavior:'smooth', block:'start'});
}
function auditGate(){
  if (!paper) return true; const a = renderAudit(false);
  if (!a.bad || paper.auditAck) return true;
  $('auBox').classList.remove('hide'); $('auBox').scrollIntoView({behavior:'smooth', block:'start'});
  status(`Paper check found ${a.bad} problem${a.bad > 1 ? 's' : ''}. Fix them, or tap “allow download anyway”.`, true); return false;
}
$('auOpen').onclick = () => { if (!paper) return status('Make the paper first.', true); const b = $('auBox'); if (!b.classList.contains('hide') && !renderAudit(false).bad) return b.classList.add('hide'); renderAudit(true); b.scrollIntoView({behavior:'smooth', block:'start'}); };
$('auAck').onclick = () => { if (paper) paper.auditAck = true; $('auAckBar').classList.add('hide'); status('OK. You can download now.'); };
const outFile = kind => { if (!auditGate()) return; return S.fmt === 'pdf' ? makePdf(kind) : S.fmt === 'png' ? makePng(kind) : download(kind); };
async function makePdf(kind){
  if (!canMake(kind)) return;
  status('Making the PDF…');
  try { await buildPdfPage(kind); }
  catch(e) { return status('Could not make the PDF. Please try again.', true); }
  if (titleKeep == null) titleKeep = document.title;
  document.title = fileName(kind).replace(/\.docx$/, '');
  if (kind === 'paper'){ markUsed(); savePaper('done'); }
  status((lastFit ? `Text made ${100 - Math.round(lastFit.z * 100)}% smaller so the paper fits ${lastFit.pages} page${lastFit.pages > 1 ? 's' : ''} (no nearly empty last page). ` : '') + 'In the print screen, choose “Save as PDF” as the printer, then tap the PDF / download button. You can also print directly.');
  setTimeout(() => { try { window.print(); } catch(e) { Err.log(e, 'This browser cannot print. Open the app in Chrome and try again.'); status('This browser cannot print. Open the app in Chrome and try again.', true); } }, 50);
}
window.addEventListener('afterprint', () => { if (titleKeep != null){ document.title = titleKeep; titleKeep = null; } });

/* ---------- phone extras: share to WhatsApp etc., install, offline ---------- */
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
let canShareFiles = false;
try { canShareFiles = !!(navigator.canShare && navigator.canShare({files:[new File(['x'], 't.docx', {type:DOCX})]})); } catch(e) {}
if (canShareFiles && S.fmt === 'docx') $('shBar').classList.remove('hide');
async function share(kind){
  if (!canMake(kind)) return;
  status('Making the Word file…');
  let file; try { file = new File([await buildDocx(kind)], fileName(kind), {type:DOCX}); } catch(e) { return status('Could not make the Word file. Please try again.', true); }
  try { await navigator.share({files:[file], title:S.title || 'Maths test'}); if (kind === 'paper'){ markUsed(); savePaper('done'); } status('Shared.'); }
  catch(e) { if (e && e.name !== 'AbortError') status('Could not share. Use Download instead.', true); }
}
$('shPaper').onclick = () => share('paper');
$('shKey').onclick = () => share('key');
$('shOmr').onclick = () => share('omr');
$('shSol').onclick = () => share('sol');
$('shMs').onclick = () => share('ms');
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; $('install').classList.remove('hide'); });
$('install').onclick = async () => { if (!installEvt) return; installEvt.prompt(); try { await installEvt.userChoice; } catch(e) {} installEvt = null; $('install').classList.add('hide'); };
window.addEventListener('appinstalled', () => $('install').classList.add('hide'));
if ('serviceWorker' in navigator && location.protocol === 'https:'){
  const hadSW = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(r => { setInterval(() => r.update().catch(Err.quiet), 6 * 3600e3); }).catch(e => Err.log(e, 'offline support (service worker)'));
  // a new version has taken over: offer a reload instead of mixing old and new files
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadSW) $('updBar').classList.remove('hide'); });
}
$('updGo').onclick = () => location.reload();
$('netPill').onclick = () => netDetails();
renderNet(); Net.check().then(renderNet);
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch(e) {}
window.__kcc = {TeX, buildPdfPage, buildDocx, parseBulk, get bank(){ return bank; }, S};
KCCAPP.mods.push("output");
