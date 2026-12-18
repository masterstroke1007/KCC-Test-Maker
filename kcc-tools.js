/* KCC Teacher Pro · module “tools” — Images, Excel, AI helper, search, PDF/Word/AI import
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v61. */
/* ---------- IMAGES: every A4 page as a PNG (for WhatsApp, status, printing a single page) ---------- */
const MM = 96 / 25.4; // px per mm
function stripPage(css){ // remove @page { … } blocks (they have nested braces)
  let out = '', i = 0;
  while (i < css.length){
    const k = css.indexOf('@page', i); if (k < 0){ out += css.slice(i); break; }
    out += css.slice(i, k); let j = css.indexOf('{', k), d = 0;
    for (; j < css.length; j++){ if (css[j] === '{') d++; else if (css[j] === '}' && --d === 0) break; }
    i = j + 1;
  }
  return out;
}
async function buildPages(kind){
  const root = await buildPdfPage(kind), kcc = KCC(), M = marginTw();
  const top = M.top / 56.7, side = M.side / 56.7, bottom = kcc ? 16 : 14;
  const cw = 210 - 2 * side, ch = 297 - top - bottom, two = (paper.booklet || kind === 'paper') && S.cols === 2, gap = 6.4, colW = two ? (cw - gap) / 2 : cw;
  const css = stripPage(root.querySelector('style').textContent) + `.pp-wm{position:absolute!important}`;
  const wm = root.querySelector('.pp-wm');
  Object.assign(root.style, {display:'block', position:'fixed', left:'-30000px', top:'0', width:cw + 'mm', visibility:'visible'});
  const units = paper.booklet ? [root] : [...root.querySelectorAll('section.pp-set')], pages = [];
  try {
    for (const [ui, u] of units.entries()){
      const lab = paper.booklet ? '' : ((paper.sets[ui] || {}).label || '');
      const kids = [...u.children].filter(x => x.tagName !== 'STYLE' && !x.classList.contains('pp-wm'));
      const cover = kids.find(x => x.classList.contains('pp-cover')), content = kids[kids.length - 1], head = kids.filter(x => x !== cover && x !== content);
      if (cover) pages.push({cover:cover.querySelector('img').src});
      Object.assign(content.style, {columns:'auto', columnCount:'auto', width:colW + 'mm'});
      const hH = head.reduce((t, x) => { const r = x.getBoundingClientRect(), s = getComputedStyle(x); return t + r.height + parseFloat(s.marginTop) + parseFloat(s.marginBottom); }, 0) / MM;
      const blocks = [...content.children].map(x => { const r = x.getBoundingClientRect(), s = getComputedStyle(x); return {html:x.outerHTML, h:(r.height + parseFloat(s.marginTop) + parseFloat(s.marginBottom)) / MM, head:/pp-sh|pp-sn|pp-sech|pp-gh|pp-bkch|pp-arc/.test(x.className) || x.tagName === 'IMG'}; });
      let pg = {head:head.map(x => x.outerHTML).join(''), cols:[[]], avail:ch - hH, u:ui, lab}, used = 0;
      const ncol = two ? 2 : 1;
      const nextCol = () => { if (pg.cols.length < ncol) pg.cols.push([]); else { pages.push(pg); pg = {head:'', cols:[[]], avail:ch, u:ui, lab}; } used = 0; };
      blocks.forEach((b, i) => {
        const need = b.head && blocks[i + 1] ? b.h + Math.min(blocks[i + 1].h, 25) : b.h;
        if (used > 0 && used + need > pg.avail) nextCol();
        pg.cols[pg.cols.length - 1].push(b.html); used += b.h;
      });
      pages.push(pg);
    }
  } finally { root.removeAttribute('style'); }
  const n = pages.length;
  return pages.map((p, i) => {
    if (p.cover) return `<div style="width:210mm;height:297mm;background:#fff;display:flex;align-items:center;justify-content:center"><img src="${safeImg(p.cover)}" style="max-width:210mm;max-height:297mm;object-fit:contain" alt=""/></div>`;
    const C = pdfColours();
    const foot = kcc ? `<div style="position:absolute;left:${side}mm;right:${side}mm;bottom:4.5mm;height:8.5mm;display:flex;font:700 11.5pt Calibri,Carlito,'Segoe UI',sans-serif"><div style="width:33%;background:${C.foot1};color:${C.foot1t};display:flex;align-items:center;padding-left:2mm">&#160;${escH(brandTxt())} &#160;| &#160;${escH(S.subject || 'Mathematics')} – Class ${escH(S.cls)}</div><div style="width:47%;background:${C.foot2};color:${C.navy};display:flex;align-items:center;justify-content:center;font-style:italic">${escH(S.slogan || '')}</div><div style="width:20%;background:${C.foot3};color:${C.navy};display:flex;align-items:center;justify-content:center">Page ${i + 1} of ${n}</div></div>`
      : BOARD() ? `<div style="position:absolute;left:${side}mm;right:${side}mm;bottom:6mm;display:flex;justify-content:space-between;font:9pt Cambria,Georgia,serif;color:#000"><span style="width:33%">${escH(S.cls)} / ${escH(subjShort())}${p.lab && paper.sets.length > 1 ? ' / ' + escH(p.lab) : ''}</span><span style="width:34%;text-align:center">Page ${i + 1} of ${n}</span><b style="width:33%;text-align:right">${pages[i + 1] && !pages[i + 1].cover && pages[i + 1].u === p.u ? 'P.T.O.' : ''}</b></div>`
      : `<div style="position:absolute;left:0;right:0;bottom:6mm;text-align:center;font:9pt Cambria,Georgia,serif;color:#555">${i + 1} / ${n}</div>`;
    const cols = p.cols.map((c, k) => `<div class="${kcc ? 'pp-k' : ''}${BOARD() ? ' pb' : ''}" style="width:${colW}mm;${two && k === 0 ? `padding-right:${gap / 2}mm;border-right:0.75pt solid #000;` : ''}${two && k === 1 ? `padding-left:${gap / 2}mm;` : ''}box-sizing:content-box">${c.join('')}</div>`).join('');
    return `<div id="printRoot" class="${S.bw ? 'pp-bw' : ''}" style="display:block;position:relative;z-index:0;isolation:isolate;width:210mm;height:297mm;overflow:hidden;background:#fff"><style>${css}</style>${kcc && wm ? `<img class="pp-wm" src="${safeImg(wm.src)}" alt=""/>` : ''}<div style="position:absolute;left:${side}mm;top:${top}mm;width:${cw}mm;height:${ch}mm;overflow:hidden">${p.head}<div style="display:flex;${two ? `width:${cw + gap / 2}mm;margin-left:-${gap / 4}mm;` : ''}">${cols}</div></div>${foot}</div>`;
  });
}
function pageToPng(html, scale){
  return new Promise((ok, bad) => {
    const W = Math.round(210 * MM), H = Math.round(297 * MM), holder = document.createElement('div'); Safe.set(holder, html);
    const xhtml = new XMLSerializer().serializeToString(holder.firstElementChild);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject x="0" y="0" width="${W}" height="${H}">${xhtml}</foreignObject></svg>`;
    const img = new Image();
    img.onload = () => { const [c, g] = cv(W * scale, H * scale); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => b ? ok(b) : bad(new Error('blank')), 'image/png'); };
    img.onerror = () => bad(new Error('render'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}
let pngFiles = [];
async function makePng(kind){
  if (!canMake(kind)) return;
  status('Making page images…'); const box = $('pngBox'); box.classList.remove('hide'); box.textContent = '';
  try {
    const pages = await buildPages(kind), base = fileName(kind).replace(/\.docx$/, '');
    pngFiles = [];
    for (let i = 0; i < pages.length; i++){ status(`Making page ${i + 1} of ${pages.length}…`); const b = await pageToPng(pages[i], 2); pngFiles.push(new File([b], `${base}-page-${i + 1}.png`, {type:'image/png'})); }
    if (kind === 'paper'){ markUsed(); savePaper('done'); }
    renderPngBox(); status(`${pngFiles.length} page image${pngFiles.length > 1 ? 's' : ''} ready below. Download one page, or share all on WhatsApp.`);
    box.scrollIntoView({behavior:'smooth', block:'start'});
  } catch(e) { Err.log(e, 'Could not make the images on this phone. Use PDF instead.'); status('Could not make the images on this phone. Use PDF instead.', true); box.classList.add('hide'); }
  finally { document.body.classList.remove('haspdf'); }
}
function renderPngBox(){
  const box = $('pngBox'); box.textContent = '';
  const top = el('div', null, 'bar'); top.append(el('b', `Page images (${pngFiles.length})`, 'grow'));
  const all = el('button', 'Download all', 'small'); all.onclick = async () => { for (const f of pngFiles){ saveFile(f, f.name); await new Promise(r => setTimeout(r, 400)); } };
  top.append(all);
  if (canShareFiles){ const sh = el('button', 'Share all', 'small main'); sh.onclick = async () => { try { await navigator.share({files:pngFiles, title:pngFiles[0].name.replace(/-page-1\.png$/, '')}); } catch(e) {} }; top.append(sh); }
  const x = el('button', 'Close', 'small'); x.onclick = () => box.classList.add('hide'); top.append(x);
  box.append(top);
  const grid = el('div', null, 'pnggrid');
  pngFiles.forEach((f, i) => {
    const card = el('div', null, 'pngcard'), im = new Image(); im.src = URL.createObjectURL(f); im.alt = `Page ${i + 1}`; im.loading = 'lazy';
    const b = el('div', null, 'bar'), dl = el('button', 'Download', 'small'); dl.onclick = () => saveFile(f, f.name); b.append(el('span', `Page ${i + 1}`, 'grow'), dl);
    if (canShareFiles){ const sh = el('button', 'Share', 'small'); sh.onclick = async () => { try { await navigator.share({files:[f]}); } catch(e) {} }; b.append(sh); }
    card.append(im, b); grid.append(card);
  });
  box.append(grid);
}

/* ---------- EXCEL / CSV files: read the first sheet into rows (no library) ---------- */
function parseCSV(t){
  const rows = []; let row = [], cell = '', q = false;
  t = t.replace(/^﻿/, '');
  const sep = (t.split('\n')[0].match(/\t/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? '\t' : (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  for (let i = 0; i < t.length; i++){
    const c = t[i];
    if (q){ if (c === '"'){ if (t[i + 1] === '"'){ cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"') q = true; else if (c === sep){ row.push(cell); cell = ''; } else if (c === '\n' || c === '\r'){ if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c;
  }
  if (cell || row.length){ row.push(cell); rows.push(row); }
  return rows.map(r => r.map(x => x.trim())).filter(r => r.some(Boolean));
}
async function unzip(buf){
  const u = new Uint8Array(buf), dv = new DataView(buf), files = {};
  let e = u.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('not a zip');
  let p = dv.getUint32(e + 16, true); const n = dv.getUint16(e + 10, true), dec = new TextDecoder();
  for (let i = 0; i < n; i++){
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    const name = dec.decode(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    files[name] = async bin => { const start = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), data = u.subarray(start, start + csize);
      if (method === 0) return bin ? data : dec.decode(data);
      const r = new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))); return bin ? new Uint8Array(await r.arrayBuffer()) : await r.text(); };
  }
  return files;
}
async function readSheet(file){
  if (!/\.xlsx$/i.test(file.name)) return parseCSV(await file.text());
  const z = await unzip(await file.arrayBuffer()), P = new DOMParser();
  const ss = z['xl/sharedStrings.xml'] ? [...P.parseFromString(await z['xl/sharedStrings.xml'](), 'application/xml').getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
  const sheetName = Object.keys(z).filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)))[0];
  if (!sheetName) throw new Error('no sheet');
  const doc = P.parseFromString(await z[sheetName](), 'application/xml'), rows = [];
  const col = ref => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  [...doc.getElementsByTagName('row')].forEach(r => {
    const out = [];
    [...r.getElementsByTagName('c')].forEach((c, k) => {
      const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], idx = c.getAttribute('r') ? col(c.getAttribute('r')) : k;
      let val = t === 's' ? ss[+(v && v.textContent)] : t === 'inlineStr' ? [...c.getElementsByTagName('t')].map(x => x.textContent).join('') : t === 'b' ? (v && v.textContent === '1' ? 'TRUE' : 'FALSE') : (v ? v.textContent : '');
      if (t !== 's' && t !== 'inlineStr' && /^-?\d+\.\d{6,}$/.test(val)) val = String(Math.round(+val * 1e4) / 1e4);
      out[idx] = (val ?? '').trim();
    });
    for (let i = 0; i < out.length; i++) if (out[i] == null) out[i] = '';
    if (out.some(Boolean)) rows.push(out);
  });
  return rows;
}
// find the header row and what each column holds
const cellAt = (x, i) => i >= 0 ? String(x[i] ?? '').replace(/^(\d+)\.0+$/, '$1').trim() : '';
function sheetColumns(rows){
  const hi = rows.slice(0, 8).findIndex(r => r.filter(x => /roll|name|marks?|total|score|q\.?\s*\d+|phone|mobile|board/i.test(x)).length >= 2);
  const head = hi >= 0 ? rows[hi] : [], find = re => head.findIndex(h => re.test(h));
  const c = {header:hi, roll:find(/^(?!.*board).*roll/i), broll:find(/board/i), name:find(/name/i), phone:find(/phone|mobile|contact/i), parent:find(/parent|father|mother|guardian/i), batch:find(/batch|section/i),
    total:find(/total|obtained|^marks?(\s*\/.*)?$|score|marks?\s*\(/i), qs:head.map((h, i) => /^q\.?\s*\d+/i.test(h) ? i : -1).filter(i => i >= 0)};
  if (hi < 0){ // no header: guess from the first row
    const r = rows[0] || []; c.roll = /^\d+[a-z]?$/i.test(r[0]) ? 0 : -1; c.name = r.findIndex((x, i) => i !== c.roll && /[a-z]{2}/i.test(x)); c.total = r.findIndex((x, i) => i > Math.max(c.roll, c.name) && /^(\d+(\.\d+)?|ab|a)$/i.test(x));
  }
  return c;
}
/* --- marks from a file --- */
$('mtFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || !curRes) return;
  const box = $('mtMap'); box.textContent = '';
  let rows; try { rows = await readSheet(f); } catch(err) { box.append(el('p', 'Could not read that file. Save it as .xlsx or .csv and try again.', 'status err')); return; }
  if (!rows.length) return box.append(el('p', 'The file is empty.', 'status err'));
  const c = sheetColumns(rows), head = c.header >= 0 ? rows[c.header] : rows[0].map((_, i) => `Column ${String.fromCharCode(65 + i)}`), data = rows.slice(c.header + 1);
  const opt = (sel, v, lab) => { const o = el('option', lab); o.value = v; sel.append(o); };
  const mk = (lab, id, pick) => { const d = el('div'), l = el('label', lab), s = el('select'); s.id = id; l.htmlFor = id; opt(s, -1, '—'); head.forEach((h, i) => opt(s, i, h || `Column ${i + 1}`)); s.value = pick; d.append(l, s); return d; };
  box.append(el('b', `${f.name}: ${data.length} rows`));
  const row = el('div', null, 'row'); row.append(mk('Roll no. column', 'mxRoll', c.roll), mk('Board roll column', 'mxBroll', c.broll), mk('Name column', 'mxName', c.name), mk('Total marks column', 'mxTot', c.total)); box.append(row);
  if (curRes.qs.length && c.qs.length) box.append(el('p', `Found question columns ${c.qs.map(i => head[i]).join(', ')}. They will be used question-wise.`, 'hint'));
  const prev = el('table', null, 'ov'); [head, ...data.slice(0, 4)].forEach((r, k) => { const tr = el('tr'); r.slice(0, 8).forEach(x => tr.append(el(k ? 'td' : 'th', x))); prev.append(tr); }); const sc = el('div', null, 'scroll'); sc.append(prev); box.append(sc);
  const go = el('button', 'Fill marks from this file', 'main full'); go.style.marginTop = '8px'; box.append(go);
  go.onclick = () => {
    const r = curRes, list = sheetStudents(r), g = id => +$(id).value, roll = g('mxRoll'), br = g('mxBroll'), nm = g('mxName'), tot = g('mxTot');
    if (roll < 0 && br < 0 && nm < 0) return box.append(el('p', 'Choose the roll, board roll or name column.', 'status err'));
    let n = 0; const miss = [];
    data.forEach(x => {
      const s = (roll >= 0 && cellAt(x, roll) && list.find(y => y.roll && String(y.roll) === cellAt(x, roll))) || (br >= 0 && cellAt(x, br) && list.find(y => y.broll && y.broll === cellAt(x, br))) || (nm >= 0 && cellAt(x, nm) && list.find(y => y.name.toLowerCase() === cellAt(x, nm).toLowerCase()));
      if (!s){ const id = [nm, roll, br].map(i => cellAt(x, i)).find(Boolean); if (id) miss.push(id); return; }
      const vals = c.qs.length && r.qs.length ? c.qs.map(i => cellAt(x, i)) : [cellAt(x, tot)];
      if (vals.some(v => /^(ab|a|absent)$/i.test(String(v).trim()))){ r.marks[s.id] = {ab:true, total:null}; n++; return; }
      if (c.qs.length && r.qs.length){ r.mode = 'qw'; r.marks[s.id] = {q:r.qs.map((_, k) => num(vals[k] ?? '')), ab:false}; r.marks[s.id].total = calcTotal(r.marks[s.id], r); }
      else { const v = num(vals[0]); if (v == null) return; r.marks[s.id] = {total:Math.min(v, r.max), ab:false}; }
      n++;
    });
    saveResults(); renderSheet(); mtSaved(); box.textContent = '';
    box.append(el('p', `${n} students filled from the file.` + (miss.length ? ` Not found in Class ${r.cls}${r.batch ? ' · ' + r.batch : ''}: ${miss.slice(0, 10).join(', ')}${miss.length > 10 ? '…' : ''}` : ''), 'status'));
  };
};
$('mtTpl').onclick = () => {
  const r = curRes; if (!r) return; const list = sheetStudents(r), qw = r.qs.length && r.mode === 'qw';
  const head = ['Roll', 'Board roll', 'Name', ...(qw ? r.qs.map(q => `Q${q.n} (${q.max})`) : [`Marks (out of ${r.max})`])];
  const esc = v => /[",\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : v;
  const lines = [head.map(esc).join(',')].concat(list.map(s => { const m = r.marks[s.id] || {}; return [s.roll || '', s.broll && s.broll !== 'undefined' ? s.broll : '', s.name, ...(qw ? r.qs.map((_, k) => m.ab ? 'AB' : (m.q || [])[k] ?? '') : [m.ab ? 'AB' : m.total ?? ''])].map(x => esc(String(x))).join(','); }));
  saveFile(new Blob(['﻿' + lines.join('\r\n')], {type:'text/csv'}), `Marks-${r.name.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-')}-Class-${r.cls}.csv`);
  $('mtSaved').textContent = 'Blank sheet downloaded. Fill it in Excel or Google Sheets, save, then use “Import from Excel / CSV file”.';
};
/* --- students from a file --- */
$('smFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let rows; try { rows = await readSheet(f); } catch(err) { $('smStatus').textContent = 'Could not read that file. Save it as .xlsx or .csv and try again.'; return; }
  const c = sheetColumns(rows), data = rows.slice(c.header + 1);
  if (c.name < 0) return ($('smStatus').textContent = 'No “Name” column found. Put the headings Roll, Name, Phone, Board roll in the first row.');
  const lines = data.map(x => [cellAt(x, c.roll), cellAt(x, c.name), cellAt(x, c.phone), cellAt(x, c.broll)].join(', ').replace(/(, )+$/, '')).filter(l => l.replace(/[, ]/g, ''));
  $('smText').value = lines.join('\n');
  $('smStatus').textContent = `${lines.length} students read from ${f.name}. Check the list, choose Class and Batch, then press “Add all”.`;
};

/* ---------- AI HELPER: opens ChatGPT / Gemini / Claude on the phone with a ready-made prompt ---------- */
const AI_FMT = `Write every question in exactly this format (it is pasted into my question bank app):
Q: question text (maths in LaTeX between $ signs, e.g. $\\frac{1}{2}$, $x^2$, $\\sqrt{3}$)
(a) option (b) option (c) option (d) option   ← only for MCQs
Ans: final answer (for MCQs just the letter)
Sol: step-by-step solution, one step per line, each step line ending with its marks like [½] or [1] so the steps add up to the question's marks
Topic: topic name
Tags: comma-separated, from HOTS, Competency-based, Case-based, Most Expected, Important
Level: Easy / Medium / Hard
Leave one blank line between questions. Do not use tables, bold or headings.`;
const SECTXT = {A:'MCQ (1 mark, with 4 options)', B:'very short answer (2 marks)', C:'short answer (3 marks)', D:'long answer (5 marks)', E:'case study (4 marks: a short passage, then (i) [1], (ii) [1], (iii) [2] with an internal choice OR for (iii))'};
function aiPrompt(){
  const t = $('aiTask').value, cls = $('aiCls').value, ch = $('aiCh').value.trim() || 'any chapter', tp = $('aiTp').value.trim(), n = $('aiN').value, sec = $('aiSec').value, lv = $('aiLv').value;
  const cur = $('fQ').value.trim() ? `Question:\n${$('fQ').value.trim()}${$('fSec').value === 'A' ? '\n' + [0,1,2,3].map(i => `(${'abcd'[i]}) ${$('fO' + i).value}`).join('\n') : ''}` : '';
  const who = `I am a CBSE maths teacher. Class ${cls}, chapter "${ch}"${tp ? `, topic "${tp}"` : ''}. Follow the current CBSE syllabus and board-exam style.`;
  if (t === 'new') return `${who}\nWrite ${n} ${SECTXT[sec]} questions, level ${lv}${lv === 'Mixed' ? ' (some Easy, mostly Medium, a few Hard)' : ''}. Make them different from each other and similar to CBSE board and sample papers. Check every answer carefully.\n\n${AI_FMT}`;
  if (t === 'pyq') return `${who}\nList ${n} ${SECTXT[sec]} questions that were actually asked in CBSE board exams (past years) from this chapter, with the year and set in Tags (e.g. Tags: CBSE 2024). Only include questions you are sure were asked; check every answer.\n\n${AI_FMT}`;
  if (!cur) return '';
  if (t === 'solve') return `${who}\nSolve this ${SECTXT[$('fSec').value]} question the way a CBSE marking scheme would. Give the final answer and step-wise solution with step marks.\n\n${cur}\n\nReply only in this format:\nAns: …\nSol: one step per line, each ending with its marks like [½] or [1]`;
  if (t === 'similar') return `${who}\nMake ${n} new questions similar to this one (same skill, different numbers or situation):\n\n${cur}\n\n${AI_FMT}`;
  if (t === 'check') return `${who}\nCheck this question for mistakes in maths, language and options. Tell me what is wrong, then give a corrected version.\n\n${cur}\n\nGive the corrected version in this format:\n${AI_FMT}`;
  if (t === 'photo') return '';
}
function aiPromptPhoto(){ return `I am a CBSE maths teacher. I am attaching a photo / PDF of a question paper or book page. Type out every question exactly as written, and solve each one.\n\n${AI_FMT}`; }
async function aiOpen(where){
  const t = $('aiTask').value, p = t === 'photo' ? aiPromptPhoto() : aiPrompt();
  if (!p) return ($('aiStatus').textContent = 'Type the question in the “Add a question” form first.');
  let copied = false; try { await navigator.clipboard.writeText(p); copied = true; } catch(e) {}
  const short = p.length < 1500, url = where === 'chatgpt' ? (short ? 'https://chatgpt.com/?q=' + encodeURIComponent(p) : 'https://chatgpt.com/') : where === 'claude' ? (short ? 'https://claude.ai/new?q=' + encodeURIComponent(p) : 'https://claude.ai/new') : where === 'gemini' ? 'https://gemini.google.com/app' : '';
  $('aiStatus').textContent = (copied ? 'Prompt copied. ' : '') + (where === 'gemini' || !short ? 'In the AI app, long-press the message box and tap Paste. ' : '') + (t === 'photo' ? 'Attach the photo or PDF there, then send. ' : '') + (t === 'solve' ? 'Copy the AI’s answer back into the Answer and Solution boxes.' : 'When the answer comes, copy it and paste it into “Paste many questions” below.');
  if (!copied) { $('aiPrompt').value = p; $('aiPromptBox').open = true; }
  if (url) window.open(url, '_blank', 'noopener');
}
$('aiTask').onchange = () => { const t = $('aiTask').value; $('aiNewRow').classList.toggle('hide', !['new','pyq','similar'].includes(t)); $('aiSec').parentElement.classList.toggle('hide', t === 'similar'); $('aiLv').parentElement.classList.toggle('hide', t !== 'new'); };
for (const [id, w] of [['aiGpt','chatgpt'],['aiGem','gemini'],['aiCla','claude'],['aiCopy','']]) $(id).onclick = () => aiOpen(w);
$('aiShow').onclick = () => { const t = $('aiTask').value, p = t === 'photo' ? aiPromptPhoto() : aiPrompt(); $('aiPrompt').value = p || 'Type the question in the form first.'; };
// whole paper: answers and solutions for every question
$('aiPaper').onclick = async () => {
  if (!paper || paper.booklet) return status('Make a paper first.', true);
  let n = 0; const qs = paper.sets[0].sections.flatMap(sec => sec.qs.map(q => `${++n}. [${sec.marks} mark${sec.marks > 1 ? 's' : ''}] ${qText(q)}${q.options && !q.ar ? '\n' + q.options.map((o, i) => `(${'abcd'[i]}) ${o}`).join('  ') : ''}`));
  const p = `I am a CBSE maths teacher (Class ${S.cls}). Solve every question of this test the way a CBSE marking scheme would: answer, then steps with step marks like [½] or [1] that add up to the question's marks. Maths in LaTeX between $ signs.\n\n${qs.join('\n\n')}`;
  try { await navigator.clipboard.writeText(p); status('All questions copied. Paste them in ChatGPT, Gemini or Claude to get the solutions.'); } catch(e) { Err.log(e, 'Could not copy. Use the AI helper in the Question bank.'); status('Could not copy. Use the AI helper in the Question bank.', true); }
};

$('aiCls').value = S.cls || 'X';
/* ---------- SEARCH everything (Home) ---------- */
function gSearch(){
  const q = $('gSearch').value.trim().toLowerCase(), box = $('gResults'); box.textContent = ''; if (q.length < 2) return;
  const sec = (title, rows, make) => { if (!rows.length) return; box.append(el('div', `${title} (${rows.length})`, 'grp')); rows.slice(0, 6).forEach(x => box.append(make(x))); if (rows.length > 6) box.append(el('p', `…and ${rows.length - 6} more`, 'hint')); };
  const row = (main, sub, fn) => { const b = el('button', null, 'gres'); b.type = 'button'; b.append(el('b', main), el('span', sub)); b.onclick = fn; return b; };
  // app screens first, so “my papers”, “portal”, “fees”, “omr”… open the right place
  const scr = []; try { MENU.forEach(g => g.items.forEach(m => { if ([m.name, m.hint, m.kw || '', g.name].join(' ').toLowerCase().includes(q)) scr.push({m, g}); })); } catch(e) {}
  sec('Screens', scr, x => row(`${x.m.ic} ${x.m.name}`, `${x.g.name} · ${x.m.hint}`, () => { $('gResults').textContent = ''; x.m.go(); }));
  sec('Questions', bank.filter(x => (x.q + ' ' + (x.tp || '') + ' ' + x.ch).toLowerCase().includes(q)), x => row(x.q.replace(/\$/g, '').slice(0, 90), `Class ${x.cls} · ${x.ch} · Section ${x.sec}`, () => { go('bank'); $('lFind').value = $('gSearch').value.trim(); for (const id of ['lCls','lSec','lCh','lDiff','lTp','lTag','lSt','lTy','lPb']) $(id).value = ''; $('lFd').value = '*'; renderList(); $('list').scrollIntoView({behavior:'smooth'}); }));
  sec('Students', students.filter(x => [x.name, x.roll, x.broll, x.phone, x.batch].join(' ').toLowerCase().includes(q)), x => row(x.name, `Class ${x.cls}${x.batch ? ' · ' + x.batch : ''}${x.roll ? ' · Roll ' + x.roll : ''}${x.broll ? ' · Board ' + x.broll : ''}`, () => { go('stud'); openProfile(x); }));
  sec('Papers', papers.filter(x => x.name.toLowerCase().includes(q)), x => row(x.name, `${new Date(x.date).toLocaleDateString('en-IN')} · Class ${x.cls}`, () => openPaper(x, false)));
  sec('Results', results.filter(x => x.name.toLowerCase().includes(q)), x => row(x.name, `Class ${x.cls}${x.batch ? ' · ' + x.batch : ''}`, () => { stTab = 'res'; go('stud'); $('rsTest').value = x.id; renderResult(); }));
  sec('Homework & reminders', [...plan.hw.map(h => ({t:h.text, s:`Homework · Class ${h.cls}`})), ...plan.rem.map(r => ({t:r.text, s:`${r.type} · ${r.date}`}))].filter(x => x.t.toLowerCase().includes(q)), x => row(x.t, x.s, () => { stTab = 'plan'; go('stud'); }));
  if (!box.children.length) box.append(el('p', 'Nothing found.', 'hint'));
}
$('gSearch').oninput = gSearch;
/* ---------- PDF import ---------- */
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
let pdfLib = null, review = [], reviewSrc = 'pdf';
function loadPdfJs(){ return Dep.load('pdf').then(() => (pdfLib = window.pdfjsLib)); }
const SUP = {'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','n':'ⁿ','+':'⁺','-':'⁻','−':'⁻'};
function rowText(items, hMain){
  items = items.slice().sort((a,b) => a.x - b.x);
  const base = items.reduce((m, i) => i.h >= hMain * 0.9 && i.s.length > m.s.length ? i : m, items[0]).y;
  const small = i => i.h < hMain * 0.85, used = new Set();
  let out = '', end = null;
  for (const i of items){
    if (used.has(i)) continue;
    let s = i.s;
    const den = small(i) && i.y > base + hMain * 0.1 ? items.find(j => j !== i && !used.has(j) && small(j) && j.y < base + hMain * 0.05 && j.x < i.x + Math.max(i.w, 2) && j.x + Math.max(j.w, 2) > i.x) : null;
    if (den){ used.add(den); s = (i.s.trim().length > 1 ? `(${i.s.trim()})` : i.s.trim()) + '/' + (den.s.trim().length > 1 ? `(${den.s.trim()})` : den.s.trim()); if (end !== null && i.x - end > hMain * 0.2 && !out.endsWith(' ')) out += ' '; out += s; end = Math.max(i.x + i.w, den.x + den.w); continue; }
    if (i.h < hMain * 0.85 && i.y > base + hMain * 0.15 && /^[0-9n+\-−]{1,3}$/.test(s.trim())) s = [...s.trim()].map(c => SUP[c] || c).join('');
    else if (end !== null && i.x - end > hMain * 0.2 && !out.endsWith(' ') && !s.startsWith(' ')) out += ' ';
    out += s; end = i.x + i.w;
  }
  return out.replace(/\s+/g, ' ').trim();
}
// Reads one page into lines. Two-column pages are read column by column (left first, then right).
function pageLines(items, pageW){
  const its = items.filter(i => i.str && i.str.trim()).map(i => ({s:i.str, x:i.transform[4], y:i.transform[5], h:Math.abs(i.transform[3]) || i.height || 10, w:i.width || 0}));
  if (!its.length) return [];
  const hMain = its.map(i => i.h).sort((a,b) => a-b)[Math.floor(its.length/2)];
  // stacked fractions: a small item with another small item right under it becomes "a/b"
  const sm = its.filter(i => i.h < hMain * 0.88 && i.s.trim()), gone = new Set();
  for (const n of sm.sort((a,b) => b.y - a.y)){
    if (gone.has(n)) continue;
    const cx = i => i.x + i.w / 2, d = !/^[−\-]\s*1$/.test(n.s.trim()) && sm.find(j => j !== n && !gone.has(j) && n.y - j.y > hMain * 0.45 && n.y - j.y < hMain * 1.3 && Math.abs(cx(j) - cx(n)) < Math.max(n.w, j.w) * 0.35 + 1.5 && Math.abs(j.h - n.h) < hMain * 0.15 && !/^[−\-]\s*1$/.test(j.s.trim()));
    if (!d) continue;
    const t = x => x.trim().length > 1 && !/^[\w.]+$/.test(x.trim()) ? `(${x.trim()})` : x.trim();
    n.s = t(n.s) + '/' + t(d.s); n.y = (n.y + d.y) / 2 - hMain * 0.1; n.h = hMain; n.x = Math.min(n.x, d.x); n.w = Math.max(n.w, d.w); gone.add(d);
  }
  for (let k = its.length - 1; k >= 0; k--) if (gone.has(its[k])) its.splice(k, 1);
  its.sort((a,b) => b.y - a.y || a.x - b.x);
  const rows = [];
  for (const it of its){
    const row = rows.find(r => Math.abs(r.y - it.y) <= hMain * 0.5);
    if (row) row.items.push(it); else rows.push({y:it.y, items:[it]});
  }
  rows.sort((a,b) => b.y - a.y);
  const W = pageW || Math.max(...its.map(i => i.x + i.w));
  // look for an empty vertical strip near the middle of the page
  let g = null;
  if (rows.length >= 8){
    let best = null;
    for (let x = W * 0.35; x <= W * 0.65; x += W / 200){
      const cross = rows.filter(r => r.items.some(i => i.x < x - 1 && i.x + i.w > x + 1)).length;
      if (!best || cross < best.cross || (cross === best.cross && Math.abs(x - W / 2) < Math.abs(best.x - W / 2))) best = {x, cross};
    }
    const L = rows.filter(r => r.items.some(i => i.x + i.w <= best.x)), R = rows.filter(r => r.items.some(i => i.x >= best.x));
    const optStart = R.filter(r => /^\(?[a-dA-D][).]/.test(rowText(r.items.filter(i => i.x >= best.x), hMain))).length;
    if (best.cross <= rows.length * 0.2 && L.length >= rows.length * 0.3 && R.length >= rows.length * 0.3 && optStart < R.length * 0.5) g = best.x;
  }
  if (g === null) return rows.map(r => rowText(r.items, hMain)).filter(Boolean);
  const out = []; let left = [], right = [];
  const flush = () => { out.push(...left, ...right); left = []; right = []; };
  for (const r of rows){
    if (r.items.some(i => i.x < g - 1 && i.x + i.w > g + 1)){ flush(); out.push(rowText(r.items, hMain)); continue; }
    const a = r.items.filter(i => i.x < g), b = r.items.filter(i => i.x >= g);
    if (a.length) left.push(rowText(a, hMain)); if (b.length) right.push(rowText(b, hMain));
  }
  flush();
  return out.filter(Boolean);
}
// Header and footer lines that repeat on many pages are removed.
function dropRepeats(pages){
  const key = l => l.replace(/\d+/g, '#').replace(/\s+/g, ' ').trim().toLowerCase(), cnt = {};
  pages.forEach(p => new Set(p.map(key)).forEach(k => cnt[k] = (cnt[k] || 0) + 1));
  const lim = Math.max(3, Math.ceil(pages.length * 0.3));
  return pages.flatMap(p => p.filter(l => pages.length < 3 || cnt[key(l)] < lim));
}
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function knownChapters(){ return [...new Set([...Object.values(CHAPTERS).flat(), ...bank.map(q => q.ch)])].filter(c => c && c.length > 3); }
function parsePdfLines(lines){
  const qs = []; let cur = null, mode = 'q', sec = null, last = 0, instr = false, keyText = '', inKey = false, skip = false, ch = '', theory = false;
  const chs = knownChapters(), cn = t => t.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/s\b/g, '').replace(/\s+/g, ''), chMap = new Map(chs.map(c => [cn(c), c]));
  const chOf = l => { const t = l.replace(/^\s*(chapter|unit|ch\.?)\s*[-–:]?\s*/i, '').replace(/^\d{1,2}\s*[.):\-–]?\s*/, '').replace(/^chapter\s*/i, '').replace(/\s*\d{1,2}\s*$/, '').trim(); return t.length > 3 ? chMap.get(cn(t)) : undefined; };
  const HEAD = /^(?:[A-E]\s+)?(?:section\s*[-–:]?\s*[A-E]\s*[-–:]?\s*)?(?:\(?\s*)?(multiple\s+choice\s+questions?|mcqs?|assertion\s*[–\-]\s*reason(?:\s+questions?)?|very\s+short\s+answer|short\s+answer|long\s+answer|case[\s-]*(?:study|based)[^.?]*?)\b[^.?]*$/i;
  const optRe = /(?:^|\s)(?:\(([a-dA-D])\)|([a-dA-D])[.)])\s+/g;
  const finish = () => {
    if (!cur) return;
    cur.q = cur.q.trim();
    if (cur.opts.length === 4) cur.options = cur.opts.map(o => o.trim());
    else if (cur.opts.length) cur.q += '\n' + cur.opts.map((o, i) => `(${'abcd'[i]}) ${o}`).join('\n');
    if (cur.q) qs.push(cur); cur = null;
  };
  for (const line of lines){
    if (inKey){ keyText += '\n' + line; continue; }
    if (/^(page\s*\d+(\s*of\s*\d+)?|\d{1,3}|-\s*\d+\s*-|chapter)$/i.test(line) || /\bpage\s*\d+\s*of\s*\d+\s*$/i.test(line)) continue;
    if (/^(answer\s*key|answers?\s*(sheet|key)?|solutions?|hints?\s*(and|&)\s*solutions?)\s*[:.\-]?\s*$/i.test(line) && qs.length + (cur ? 1 : 0) > 2){ finish(); inKey = true; continue; }
    if (/general\s+instructions/i.test(line)){ finish(); instr = true; continue; }
    // book theory, solved examples and answer lists are not questions: skip them until the next exercise / section
    if (/^(SOLVED\s+EXAMPLES?|EXAMPLES?\s*\d+|ILLUSTRATIONS?\s*\d*|THEOREM\s*\d*|PROOF\b|SUMMARY\b|REMARKS?\b|ANSWERS?\s*[(\[]?\s*EXERCISE|ANSWERS?\s*$|HINTS?\s*(AND|&)\s*SOLUTIONS?)/.test(line)){ finish(); theory = true; continue; }
    if (/^EXERCISE\s*[-–]?\s*[\dA-Z.]{1,6}\s*$/i.test(line)){ finish(); theory = false; instr = false; last = 0; continue; }
    const c = !/^\d{1,3}\s*[.)]\s*\S+.*[?=]/.test(line) && line.length < 70 ? chOf(line) : null;
    if (c){ finish(); ch = c; last = 0; sec = null; skip = false; instr = false; theory = false; continue; }
    let m = line.match(/^SECTION\s*[-–:]?\s*([A-E])\b/i);
    if (m && line.length < 60){ finish(); sec = m[1].toUpperCase(); instr = false; last = 0; skip = false; theory = false; continue; }
    if (HEAD.test(line) && line.length < 90 && !/^\d/.test(line)){ finish(); skip = false; if (/choice|mcq|assertion/i.test(line)) sec = 'A'; continue; }
    if (/^codes?\s*:/i.test(line)){ finish(); skip = true; continue; }
    m = line.match(/^(?:Q(?:ue(?:stion)?)?\s*\.?\s*(?:No\.?)?\s*)?(\d{1,3})\s*[.):]\s*(.*)$/i) || line.match(/^Q\s*\.?\s*(\d{1,3})\s+(.*)$/i);
    if (m && !instr && !theory){
      const n = +m[1];
      if (n === last + 1 || n === last + 2 || n === 1 || last === 0){
        finish(); skip = false; cur = {num:n, q:'', opts:[], answer:'', solution:'', sec, marks:0, ch}; last = n; mode = 'q';
        const rest = m[2] || '';
        if (rest) line_into(rest);
        continue;
      }
    }
    if (instr || skip || theory || !cur) continue;
    line_into(line);
  }
  finish();
  function line_into(text){
    let m;
    if ((m = text.match(/^Ans(?:wer)?\s*[.:\-]\s*(.*)$/i))){ cur.answer = m[1]; mode = 'ans'; return; }
    if ((m = text.match(/^Sol(?:ution)?\s*[.:\-]\s*(.*)$/i))){ cur.solution = m[1]; mode = 'sol'; return; }
    if (mode === 'sol'){ cur.solution += (cur.solution ? '\n' : '') + text; return; }
    if (mode === 'ans'){ cur.answer += ' ' + text; return; }
    // option markers must run in order a, b, c, d and keep the same case, so "(A)" inside text is ignored
    const all = []; optRe.lastIndex = 0; let mm;
    while ((mm = optRe.exec(text))) { const raw = mm[1] || mm[2]; all.push({i:mm.index + (mm[0].match(/^\s/) ? 1 : 0), end:mm.index + mm[0].length, l:raw.toLowerCase(), up:raw !== raw.toLowerCase()}); }
    const marks = []; let want = cur.opts.length;
    for (const k of all){ if (want < 4 && k.l === 'abcd'[want] && (cur.optUp === undefined || k.up === cur.optUp || marks.length === 0 && want === 0) && (marks.length || k.i === 0)){ marks.push(k); want++; } }
    if (marks.length && marks[0].i === 0 && !(/assertion\s*\(a\)/i.test(cur.q) && marks[0].l === 'a' && cur.opts.length === 0 && /^\(?A\)?\s*(is|and|:)/.test(text))){
      if (cur.optUp === undefined) cur.optUp = marks[0].up;
      marks.forEach((k, j) => cur.opts.push(text.slice(k.end, j + 1 < marks.length ? marks[j+1].i : undefined).trim()));
      return;
    }
    if (cur.opts.length && cur.opts.length < 4){ cur.opts[cur.opts.length - 1] += ' ' + text; return; }
    let t = text, m2;
    if ((m2 = t.match(/\s*\[(\d{1,2})\]\s*\[(\d{1,2})\]\s*$/))){ cur.marks = +m2[2]; t = t.slice(0, m2.index) + ` [${m2[1]}]`; }
    else if (!/^\((i|ii|iii|iv|v|vi)\)/i.test(t) && (m2 = t.match(/\s*[\[(]\s*(\d{1,2})\s*(?:marks?)?\s*[\])]\s*$/i)) && +m2[1] <= 10){ cur.marks = +m2[1]; t = t.slice(0, m2.index); }
    const nl = cur.opts.length || /^\((i|ii|iii|iv|v|vi)\)|^Reason\b|^OR$/i.test(t) || /^OR$/.test(cur.q.split('\n').pop());
    cur.q += (cur.q ? (nl ? '\n' : ' ') : '') + t;
  }
  // answer key like "1. (b) 2. (c)", optionally split by chapter headings
  const key = {}, kre = /(\d{1,3})\s*[.)\-:]?\s*\(?([a-dA-D])\)?(?=[\s,;]|$)/g;
  const pat = c => c.split(/\s+/).map(w => escRe(w.replace(/s$/i, '')) + 's?').join('\\s+');
  const parts = chs.length ? keyText.split(new RegExp('(' + chs.slice().sort((a, b) => b.length - a.length).map(pat).join('|') + ')', 'i')) : [keyText];
  let kch = '';
  parts.forEach((p, i) => {
    if (i % 2 === 1){ kch = (chMap.get(cn(p)) || p).toLowerCase(); return; }
    let km; kre.lastIndex = 0; const t = p.replace(/\d{1,2}\s*\.\s*$/, '');
    while ((km = kre.exec(t))){ const k = kch + '|' + km[1]; if (!(k in key)) key[k] = km[2].toLowerCase(); }
  });
  const keyFor = q => key[(q.ch || '').toLowerCase() + '|' + q.num] || key['|' + q.num];
  return qs.map(q => {
    let marks = q.marks || 0, mm = q.q.match(/[\[(]\s*(\d)\s*(?:marks?)?\s*[\])]\s*$/i);
    if (mm && !/\((i|ii|iii|iv|v|vi)\)[^\n]*$/i.test(q.q.split('\n').pop())){ marks = marks || +mm[1]; q.q = q.q.slice(0, mm.index).trim(); }
    const isAR = !q.options && /assertion\s*\(a\)/i.test(q.q) && /reason\s*\(r\)/i.test(q.q);
    if (isAR){ q.options = AR_OPTS.slice(); q.q = q.q.replace(/\s*\n?\s*(Reason\s*\(R\))/i, '\n$1'); }
    let s = q.sec;
    if (q.options) s = 'A';
    else if (!s || s === 'A'){
      const words = q.q.split(/\s+/).length;
      if (marks === 2) s = 'B'; else if (marks === 3) s = 'C'; else if (marks === 5) s = 'D'; else if (marks === 4) s = 'E';
      else if (/\(i\)/.test(q.q) && /\(ii\)/.test(q.q) && words > 50) s = 'E';
      else s = words < 30 ? 'B' : words < 70 ? 'C' : 'D';
    }
    const o = {keep:true, sec:s, q:q.q.replace(/[ \t]+/g, ' ').trim(), answer:q.answer.trim(), solution:q.solution.trim(), ch:q.ch || ''};
    if (q.options){
      o.options = q.options; o.ar = isAR || (/assertion/i.test(q.q) && /reason/i.test(q.q));
      const l = (q.answer.match(/^\(?([a-d])\b/i) || [])[1] || keyFor(q);
      o.correct = l ? 'abcd'.indexOf(l.toLowerCase()) : -1; o.answer = '';
    }
    return o;
  });
}
/* ---------- WORD (.docx) IMPORT: paragraphs → lines (Word equations → $LaTeX$, auto-numbering kept, pictures attached) ---------- */
const OMML_N = {'∑':'\\sum','∫':'\\int','∏':'\\prod','∬':'\\iint','∮':'\\oint'};
function ommlTex(node){
  const kids = n => [...n.childNodes].filter(c => c.nodeType === 1), one = (n, name) => kids(n).find(c => c.localName === name), all = n => n ? kids(n).map(ommlTex).join('') : '';
  const prop = (n, pr, at) => { const p = one(n, pr), c = p && kids(p).find(x => x.localName === at); return c ? (c.getAttribute('m:val') ?? c.getAttributeNS(c.namespaceURI, 'val') ?? '') : null; };
  switch (node.localName){
    case 'r': return kids(node).filter(c => c.localName === 't').map(t => t.textContent).join('').replace(/[{}]/g, m => '\\' + m);
    case 'f': return `\\frac{${all(one(node, 'num'))}}{${all(one(node, 'den'))}}`;
    case 'sSup': return `{${all(one(node, 'e'))}}^{${all(one(node, 'sup'))}}`;
    case 'sSub': return `{${all(one(node, 'e'))}}_{${all(one(node, 'sub'))}}`;
    case 'sSubSup': return `{${all(one(node, 'e'))}}_{${all(one(node, 'sub'))}}^{${all(one(node, 'sup'))}}`;
    case 'sPre': return `{}_{${all(one(node, 'sub'))}}^{${all(one(node, 'sup'))}}{${all(one(node, 'e'))}}`;
    case 'rad': { const d = all(one(node, 'deg')); return d ? `\\sqrt[${d}]{${all(one(node, 'e'))}}` : `\\sqrt{${all(one(node, 'e'))}}`; }
    case 'd': { const beg = prop(node, 'dPr', 'begChr'), end = prop(node, 'dPr', 'endChr'), sep = prop(node, 'dPr', 'sepChr'); const es = kids(node).filter(c => c.localName === 'e').map(all);
      const b = beg == null ? '(' : beg, e = end == null ? ')' : end; return `${b === '{' ? '\\{' : b}${es.join(sep == null ? ',' : sep)}${e === '}' ? '\\}' : e}`; }
    case 'nary': { const ch = prop(node, 'naryPr', 'chr') || '∫', sub = all(one(node, 'sub')), sup = all(one(node, 'sup')); return `${OMML_N[ch] || ch}${sub ? `_{${sub}}` : ''}${sup ? `^{${sup}}` : ''} ${all(one(node, 'e'))}`; }
    case 'bar': return `\\overline{${all(one(node, 'e'))}}`;
    case 'acc': { const ch = prop(node, 'accPr', 'chr') || '̂', m = {'̅':'\\overline', '⃗':'\\vec', '→':'\\vec', '̂':'\\hat', '̇':'\\dot', '̃':'\\tilde'}; return `${m[ch] || '\\hat'}{${all(one(node, 'e'))}}`; }
    case 'func': return `${all(one(node, 'fName'))} ${all(one(node, 'e'))}`;
    case 'limLow': return `${all(one(node, 'e'))}_{${all(one(node, 'lim'))}}`;
    case 'limUpp': return `${all(one(node, 'e'))}^{${all(one(node, 'lim'))}}`;
    case 'eqArr': return kids(node).filter(c => c.localName === 'e').map(all).join(',\\; ');
    case 'm': return kids(node).filter(c => c.localName === 'mr').map(r => kids(r).filter(c => c.localName === 'e').map(all).join(' & ')).join(' ; ');
    case 'rPr': case 'ctrlPr': case 'fPr': case 'radPr': case 'dPr': case 'naryPr': case 'sSupPr': case 'sSubPr': case 'sSubSupPr': case 'accPr': case 'barPr': case 'funcPr': case 'limLowPr': case 'limUppPr': case 'eqArrPr': case 'mPr': case 'oMathParaPr': return '';
    default: return all(node);
  }
}
async function readDocx(f){
  const z = await unzip(await f.arrayBuffer()); if (!z['word/document.xml']) throw new Error('not docx');
  const P = new DOMParser(), doc = P.parseFromString(await z['word/document.xml'](), 'application/xml');
  const rels = {}; if (z['word/_rels/document.xml.rels']) [...P.parseFromString(await z['word/_rels/document.xml.rels'](), 'application/xml').getElementsByTagName('Relationship')].forEach(r => rels[r.getAttribute('Id')] = r.getAttribute('Target'));
  const imgs = [], cnt = {}, lines = []; let lost = 0, eqs = 0;
  const attr = (n, name) => { for (const a of n.attributes || []) if (a.localName === name) return a.value; return null; };
  const walkRun = (n, out) => {
    for (const c of n.childNodes){ if (c.nodeType !== 1) continue; const ln = c.localName;
      if (ln === 't') out.push(c.textContent);
      else if (ln === 'tab') out.push(' ');
      else if (ln === 'br' || ln === 'cr') out.push('\n');
      else if (ln === 'oMath'){ eqs++; out.push(' $' + ommlTex(c).replace(/\s+/g, ' ').trim() + '$ '); }
      else if (ln === 'oMathPara'){ [...c.getElementsByTagNameNS('*', 'oMath')].forEach(m => { eqs++; out.push(' $' + ommlTex(m).replace(/\s+/g, ' ').trim() + '$ '); }); }
      else if (ln === 'blip'){ const id = attr(c, 'embed'); if (id && rels[id]){ imgs.push('word/' + rels[id].replace(/^\.?\//, '')); out.push(` [[IMG${imgs.length - 1}]] `); } }
      else if (ln === 'object' || ln === 'OLEObject'){ lost++; out.push(' [equation as picture] '); }
      else if (ln === 'drawing' || ln === 'pict' || ln === 'r' || ln === 'hyperlink' || ln === 'ins' || ln === 'smartTag' || ln === 'sdt' || ln === 'sdtContent' || ln === 'fldSimple' || /^(inline|anchor|graphic|graphicData|pic|blipFill|shape|imagedata|AlternateContent|Choice|Fallback|txbxContent|textbox)$/.test(ln)) {
        if (ln === 'imagedata'){ const id = attr(c, 'id'); if (id && rels[id]){ imgs.push('word/' + rels[id].replace(/^\.?\//, '')); out.push(` [[IMG${imgs.length - 1}]] `); continue; } }
        if (ln === 'Fallback') continue; walkRun(c, out); }
    }
  };
  const para = p => {
    const out = []; walkRun(p, out); let t = out.join('').replace(/[ \t ]+/g, ' ').trim();
    const np = p.getElementsByTagNameNS('*', 'numPr')[0];
    if (np && t){ const lv = +(attr(np.getElementsByTagNameNS('*', 'ilvl')[0] || {attributes:[]}, 'val') || 0), id = attr(np.getElementsByTagNameNS('*', 'numId')[0] || {attributes:[]}, 'val') || '0';
      if (!/^(\(?[a-dA-D][.)]|Q?\d+[.)])\s/.test(t)){ if (lv === 0){ cnt[id] = (cnt[id] || 0) + 1; cnt[id + ':1'] = 0; t = `${cnt[id]}. ${t}`; } else { const k = id + ':1'; cnt[k] = (cnt[k] || 0) + 1; t = `(${'abcdefgh'[(cnt[k] - 1) % 8]}) ${t}`; } } }
    return t;
  };
  const body = doc.getElementsByTagNameNS('*', 'body')[0];
  const walk = n => { for (const c of n.childNodes){ if (c.nodeType !== 1) continue; if (c.localName === 'p') para(c).split('\n').forEach(l => { if (l.trim()) lines.push(l.trim()); }); else if (c.localName === 'tbl' || c.localName === 'tr' || c.localName === 'tc' || c.localName === 'sdt' || c.localName === 'sdtContent') walk(c); } };
  walk(body);
  return {lines, imgs, z, lost, eqs};
}
async function importDocx(f){
  const ps = t => $('pStatus').textContent = t;
  try {
    ps('Reading the Word file…'); const {lines, imgs, z, lost, eqs} = await readDocx(f);
    if (lines.join('').replace(/\s/g, '').length < 40) return ps('No text found in this Word file.');
    review = parsePdfLines(lines); reviewSrc = 'pdf';
    if (!review.length) return ps('Could not find numbered questions. Questions should start with 1. 2. 3. or Q1, Q2 (Word numbering also works).');
    const pics = {}; let np = 0;
    for (const r of review){
      for (const k of ['q', 'answer', 'solution']){ const t = r[k] || ''; const m = t.match(/\[\[IMG(\d+)\]\]/); if (m && !r.img && !(m[1] in pics)){ pics[m[1]] = 1; const path = imgs[+m[1]], fn = z[path];
          if (fn && /\.(png|jpe?g|gif|bmp)$/i.test(path)){ try { const bytes = await fn(true), type = /png$/i.test(path) ? 'image/png' : /gif$/i.test(path) ? 'image/gif' : 'image/jpeg'; r.img = {...await readImage(new Blob([bytes], {type}), 1000, 0.8), size:6}; np++; } catch(e) {} } }
        r[k] = t.replace(/\s*\[\[IMG\d+\]\]\s*/g, ' ').trim(); }
      if (r.options) r.options = r.options.map(o => String(o).replace(/\s*\[\[IMG\d+\]\]\s*/g, ' ').trim());
    }
    { const keys = new Set(bank.map(q => norm(q.q))); review.forEach(r => { if (keys.has(norm(r.q))){ r.dup = true; r.keep = false; } }); }
    const nk = review.filter(r => r.options && r.correct >= 0).length, nm = review.filter(r => r.options).length;
    ps(`Found ${review.length} questions in the Word file` + (eqs ? `, ${eqs} Word equations turned into formulas` : '') + (np ? `, ${np} pictures attached` : '') + (nm ? `. Answers found for ${nk} of ${nm} MCQs.` : '.') + (lost ? ` ${lost} equation(s) were old-style pictures and could not be read – they show as “[equation as picture]”; type them in.` : ''));
    showReview();
  } catch(err) { ps('Could not read this Word file. Save it again as .docx and try.'); }
}
$('pFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const ps = t => $('pStatus').textContent = t;
  if (!$('pCh').value.trim()) $('pCh').value = f.name.replace(/\.(pdf|docx)$/i, '').replace(/[_-]+/g, ' ').trim();
  if (/\.docx$/i.test(f.name) || /wordprocessingml/.test(f.type)) return importDocx(f);
  if (/\.doc$/i.test(f.name)) return ps('This is an old Word file (.doc). Open it in Word or Google Docs and save it as .docx, then choose it here.');
  try {
    ps('Opening PDF…'); const lib = await loadPdfJs();
    const doc = await lib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise;
    if (aiOn()) return aiImportPdf(doc, ps);
    const pages = [];
    for (let p = 1; p <= doc.numPages; p++){ ps(`Reading page ${p} of ${doc.numPages}…`); const pg = await doc.getPage(p); pages.push(pageLines((await pg.getTextContent()).items, pg.view[2] - pg.view[0])); }
    let lines = dropRepeats(pages); const garbled = symFontPdf(lines); if (garbled) lines = lines.map(symFontFix);
    if (lines.join('').replace(/\s/g, '').length < 40){
      const imgs = [];
      for (let p = 1; p <= Math.min(doc.numPages, 30); p++){ ps(`Scanned PDF: preparing page ${p} of ${doc.numPages}…`); const pg = await doc.getPage(p), vp = pg.getViewport({scale:2}), cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; await pg.render({canvasContext:cv.getContext('2d'), viewport:vp}).promise; imgs.push(cv); }
      return ocrToReview(imgs, ps, doc.numPages > 30 ? ' (first 30 pages only)' : '');
    }
    review = parsePdfLines(lines); reviewSrc = 'pdf';
    { const keys = new Set(bank.map(q => norm(q.q))); review.forEach(r => { if (keys.has(norm(r.q))){ r.dup = true; r.keep = false; } }); }
    if (!review.length){ ps('Could not find numbered questions in this PDF. Questions should start with 1. 2. 3. or Q1, Q2.'); return; }
    const nch = new Set(review.map(r => r.ch).filter(Boolean)).size, nk = review.filter(r => r.options && r.correct >= 0).length, nm = review.filter(r => r.options).length;
    ps(`Found ${review.length} questions in ${doc.numPages} pages` + (nch ? ` across ${nch} chapters (chapter names taken from the PDF)` : '') + (nm ? `. Answers found for ${nk} of ${nm} MCQs.` : '.') + (garbled ? ' ⚠ This PDF uses old maths fonts: matrices and fractions cannot be read from its text. Turn on “Smart read with AI” (key in Settings) for exact formulas.' : '')); showReview();
  } catch(err) {
    Err.log(err, 'PDF import'); ps(err && err.code === 'dep' ? Err.text(err) : 'Could not read this PDF. It may be locked or damaged.');
  }
};
/* ---------- SMART IMPORT (AI): every PDF page / photo is read as a picture by Google Gemini (teacher's own free key) ---------- */
// Old book PDFs use Symbol / MT Extra fonts: their text comes out as é ê ë ù ú û ´ Þ ¹ …
function symFontPdf(lines){ const t = lines.join(' '); return ((t.match(/[éêëùúû]/g) || []).length > 15) || ((t.match(/ ´ ?\d| Þ |[^\s] ¹ [^\s]/g) || []).length > 5); }
function symFontFix(l){ return l.replace(/´/g, '×').replace(/Þ/g, '⇒').replace(/Û/g, '⇔').replace(/(\S) ¹ (\S)/g, '$1 ≠ $2').replace(/¢/g, '′').replace(/Î/g, '∈').replace(/³/g, '≥').replace(/£/g, '≤').replace(/¼/g, '…').replace(/\s*[éêëùúû]+\s*/g, ' ').replace(/\s+/g, ' ').trim(); }
const AI_KEY = 'kccAiKey', AI_MODEL = 'kccAiModel';
// With App lock on, the key is kept inside the encrypted storage (never in plain localStorage).
let aiKeyMem = null;
const aiKey = () => { if (aiKeyMem != null) return aiKeyMem; try { return localStorage.getItem(AI_KEY) || ''; } catch(e) { return ''; } };
function aiKeyPut(k){
  if (VAULT.enc){ aiKeyMem = k || ''; try { localStorage.removeItem(AI_KEY); } catch(e) {} return k ? IDB.set('aiKey', k) : IDB.del('aiKey'); }
  aiKeyMem = null; try { k ? localStorage.setItem(AI_KEY, k) : localStorage.removeItem(AI_KEY); } catch(e) { return Promise.reject(e); } return IDB.del('aiKey').catch(Err.quiet);
}
// called at start and whenever App lock is switched on or off: moves the key to the right place
async function aiKeyMove(){
  let k = ''; try { k = localStorage.getItem(AI_KEY) || ''; } catch(e) {}
  if (!k){ try { k = (await IDB.get('aiKey')) || ''; } catch(e) {} }
  if (!k && aiKeyMem) k = aiKeyMem;
  await aiKeyPut(k).catch(Err.quiet);
  try { $('aiKeyIn').value = k; aiNote(); } catch(e) {}
}
function aiOn(){ return !!aiKey() && $('pAi').checked; }
function aiNote(){
  const k = !!aiKey(); $('pAi').disabled = !k; if (!k) $('pAi').checked = false; $('pAiOpts').classList.toggle('hide', !k || !$('pAi').checked);
  $('pAiNote').innerHTML = k ? ($('pAi').checked ? 'Each page is read by AI (about 10–30 seconds a page). You still check everything before it is saved.' : 'Off: the PDF text is read directly (fast, but formulas in old book PDFs come out wrong).') : 'Needs a free Gemini key once: <a href="#" id="pAiSet">Settings → Smart PDF import</a>.';
  const a = $('pAiSet'); if (a) a.onclick = e => { e.preventDefault(); go('setup'); setTimeout(() => setupReveal($('aiKeyCard')).scrollIntoView({behavior:'smooth'}), 60); };
}
$('pAi').onchange = aiNote;
let aiAC = null;
const GEM = 'https://generativelanguage.googleapis.com/v1beta/';
async function gemFetch(path, body, key, ms){
  const ac = new AbortController(); aiAC = ac; const tm = setTimeout(() => ac.abort(), ms || (body ? 100000 : 20000)); let r;
  try { r = await fetch(GEM + path, body ? {method:'POST', headers:{'Content-Type':'application/json', 'x-goog-api-key':key}, body:JSON.stringify(body), signal:ac.signal} : {headers:{'x-goog-api-key':key}, signal:ac.signal}); }
  catch(e) { throw Object.assign(new Error(ac.signal.aborted ? 'timeout' : 'Failed to fetch'), {status:ac.signal.aborted ? 504 : 0}); }
  finally { clearTimeout(tm); }
  let j = null; try { j = await r.json(); } catch(e) {}
  if (!r.ok){ const e = new Error((j && j.error && j.error.message) || ('HTTP ' + r.status)); e.status = r.status; e.retry = ((((j && j.error && j.error.details) || []).find(d => d.retryDelay) || {}).retryDelay || ''); throw e; }
  return j;
}
// list of "flash" models this key can use, best first. Stable models come before preview ones (free-tier
// preview models are often full or overloaded). When one model is full or busy, the app moves to the next one.
const AI_SPARE = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash', 'gemini-2.0-flash-lite'];
let aiList = null, aiListKey = '', aiLast = 0;
async function aiModels(key, fresh){
  let own = ''; try { own = (localStorage.getItem(AI_MODEL) || '').replace(/^models\//, ''); } catch(e) {}
  if (!fresh && aiList && aiListKey === key + '|' + own) return aiList;
  let names = [];
  try {
    const j = await gemFetch('models?pageSize=200', null, key);
    names = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent') && /gemini/i.test(m.name) && /flash/i.test(m.name) && !/image|tts|audio|live|embed|robotics|computer|8b|exp|thinking/i.test(m.name)).map(m => m.name.replace(/^models\//, ''));
  } catch(e) { if (e.status === 400 || e.status === 403) throw e; }
  const ver = n => { const m = n.match(/gemini-(\d+(?:\.\d+)?)/i); return m ? parseFloat(m[1]) : 0; };
  const rank = n => (/preview/i.test(n) ? 2 : 0) + (/lite/i.test(n) ? 4 : 0) + (/latest/i.test(n) ? 1 : 0);
  names.sort((a, b) => rank(a) - rank(b) || ver(b) - ver(a) || a.length - b.length);
  let list = [own, ...names.slice(0, 8), ...AI_SPARE].filter(Boolean);
  list = [...new Set(list)];
  // start with the model that worked last time
  if (!own && S.aiAuto && list.includes(S.aiAuto)) list = [S.aiAuto, ...list.filter(x => x !== S.aiAuto)];
  aiList = list; aiListKey = key + '|' + own; return list;
}
let aiStop = false;
const aiWhy = e => e.status === 429 ? 'free limit per minute reached' : e.status === 504 ? 'no reply for 100 s' : e.status >= 500 ? 'Google’s server is overloaded' : 'no internet';
async function aiWait(ms, ps, txt){ for (let s = Math.ceil(ms / 1000); s > 0; s--){ if (aiStop) throw new Error('stop'); if (txt) ps(txt.replace('#', s)); await sleep(1000); } }
async function aiAsk(parts, ps, label){
  const key = aiKey(), list = await aiModels(key); let mi = 0, busy = 0, daily = 0;
  for (let t = 0; t < 14; t++){
    if (aiStop) throw new Error('stop');
    if (!Net.online && !(await Net.check())){ ps(`${label}: no internet — waiting for it to come back (pages done so far are kept)…`); if (!(await Net.waitOnline(120000))) throw {code:'offline', userMsg:'Smart import (AI) needs the internet, and this phone has been offline for 2 minutes. The pages already read are kept — try again when connected.'}; }
    const model = list[mi];
    // free keys allow about 10 pages a minute: keep at least 7 s between pages
    const gap = 7000 - (Date.now() - aiLast); if (gap > 0) await aiWait(gap, ps, '');
    aiLast = Date.now();
    try {
      const gc = {responseMimeType:'application/json'}; if (/2\.5-flash/i.test(model)) gc.thinkingConfig = {thinkingBudget:0};
      const t0 = Date.now(), tick = setInterval(() => ps(`${label}: AI is reading with ${model}… ${Math.round((Date.now() - t0) / 1000)} s`), 1000);
      let j; try { j = await gemFetch(`models/${model}:generateContent`, {contents:[{role:'user', parts}], generationConfig:gc}, key); } finally { clearInterval(tick); }
      const txt = (((j.candidates || [])[0] || {}).content || {parts:[]}).parts.map(p => p.text || '').join('');
      if (!txt) throw Object.assign(new Error('empty'), {status:500});
      const out = JSON.parse(txt.replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, ''));
      if (S.aiAuto !== model){ S.aiAuto = model; S.aiAutoAt = Date.now(); saveS(); }
      if (mi){ aiList = [model, ...list.filter(x => x !== model)]; }
      return out;
    } catch(e) {
      if (aiStop) throw new Error('stop');
      if (e instanceof SyntaxError){ if (t < 2) continue; throw new Error('The AI reply could not be read'); }
      if (e.status === 400 && /api key/i.test(e.message)) throw new Error('The AI key is not valid. Check it in Settings → Smart PDF import.');
      if (e.status === 403 && /api key|permission|denied|blocked/i.test(e.message) && !/model/i.test(e.message)) throw new Error('This AI key is not allowed to use Gemini. Make a new key at aistudio.google.com/apikey.');
      const next = why => { if (mi + 1 >= list.length) return false; mi++; busy = 0; ps(`${label}: ${model} ${why} – switching to ${list[mi]}…`); return true; };
      // model missing / not allowed for this key → next model
      if (e.status === 404 || e.status === 403 || (e.status === 400 && /model/i.test(e.message))){ if (next('is not available')) continue; throw new Error('No Gemini model works with this key. Make a new key at aistudio.google.com/apikey.'); }
      if (e.status === 429 || e.status >= 500 || e.message === 'Failed to fetch'){
        const isDay = /per ?day|daily|PerDay/i.test(e.message), zero = /limit:\s*0\b/i.test(e.message);
        if (isDay || zero){ daily++; if (next(isDay ? 'has used today’s free limit' : 'is not free for this key')) continue; if (isDay) throw new Error('Today’s free AI limit is used up. Try again tomorrow (the questions read so far are kept below).'); }
        // busy twice on the same model → try the next model instead of waiting again
        if (e.message !== 'Failed to fetch' && busy >= 1 && next('is busy')) { await sleep(1500); continue; }
        busy++;
        const w = Math.min(60, Math.max(10, parseFloat(e.retry) || 12 * busy));
        await aiWait(w * 1000, ps, `${label}: AI busy (${aiWhy(e)}, ${model}) – trying again in # s…`);
        if (busy >= 3 && mi + 1 >= list.length){ mi = 0; busy = 0; }
        continue;
      }
      throw e;
    }
  }
  throw new Error('The AI did not answer after several tries');
}
function aiPrompt2(cls, n, total){
  const subj = subjNow(), chs = (CHAPTERS[cls] || []).join(' | '), drop = dropList(cls).join(', ');
  return `This picture is page ${n} of ${total} of a CBSE Class ${cls} ${subj} book, worksheet or question paper. Read it like a careful teacher and return JSON only.

Find every block on the page and give it a "kind":
- "question": a question for students to answer (exercise question, test question, MCQ, assertion–reason, case study).
- "example": a solved example. ANYTHING printed with a label like EXAMPLE, Example, Illustration or Solved Example, or followed by SOLUTION, is "example" – even when its wording looks like a question. Only exercise / test / worksheet questions are "question".
- "answer": answers to exercise questions printed separately (e.g. "ANSWERS (EXERCISE 5B)", "1. (b)", "3. x = 2, y = 4"). Make ONE item per answered number.
- "continuation": text at the very top that continues something from the previous page (a question, its options, its solution, or an example's solution). Lines like "Hence, …", "Thus, …", "∴ …" at the top are almost always the end of a solution.
- "theory": definitions, results, theorems, proofs, summaries, remarks, notes, headings, instructions.
Ignore headers, footers, page numbers, logos, watermarks and decorations.

Copy the wording EXACTLY as printed: do not solve, correct, shorten or change any number. Write ALL maths in LaTeX between single $ signs, for example: fraction $\\frac{2}{3}$, power $x^{2}$, subscript $a_{ij}$, root $\\sqrt{5}$, matrix $\\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}$, determinant $\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}$, $\\theta$, $\\neq$, $\\Rightarrow$, $\\in$, $\\times$, transpose $A'$ or $A^{T}$ as printed. Every row of a matrix must have the same number of entries. Inside a matrix, a small number above another small number with a line between them is ONE fraction entry ($\\frac{1}{2}$), never two rows. Before answering, count the rows and columns of every matrix again against the picture. Plain words stay outside $. Put parts (i), (ii), (iii) and "OR" on new lines (\\n).

JSON:
{"items":[{
 "kind":"question|example|answer|continuation|theory",
 "label":"the label printed before it exactly, e.g. \\"3.\\", \\"Q5\\", \\"EXAMPLE 3\\", \\"Illustration 2\\", else \\"\\"",
 "part":"for continuation only: question|options|solution",
 "group":"exercise or section this belongs to, e.g. \\"Exercise 5B\\" or \\"Section A\\", else \\"\\"",
 "num":"number as printed, else \\"\\"",
 "text":"the question (for examples: the problem) without its number, options and marks",
 "options":["4 option texts without (a)(b)(c)(d)"] only for MCQs, else [],
 "assertion_reason":true or false,
 "correct":"a|b|c|d if the right option is printed, else \\"\\"",
 "answer":"final answer if printed (for kind answer: the answer)",
 "solution":"the printed working, one step per line, else \\"\\"",
 "marks":marks printed for this question, or 0,
 "type":"MCQ|AR|VSA|SA|LA|CASE",
 "chapter":"best match from this list, or \\"\\": ${chs}",
 "topic":"short topic name",
 "level":"Easy|Medium|Hard",
 "typology":"R (remembering/understanding) | A (applying) | E (analysing/evaluating/creating)",
 "out_of_syllabus":"\\"\\" or a short reason if it needs a topic that is NOT in the current CBSE Class ${cls} ${subj} syllabus${drop ? ` (removed topics include: ${drop})` : ''}",
 "figure":[ymin,xmin,ymax,xmax] (0-1000) of a diagram, graph or figure that belongs to this item, else [],
 "box":[ymin,xmin,ymax,xmax] (0-1000) of the whole item on the page
}]}
In the JSON, write every LaTeX backslash doubled ("\\\\frac{1}{2}" ). If the page has nothing, return {"items":[]}.`;
}
async function aiPageImg(src){ // canvas from a PDF page, or a photo File
  if (src.getContext) return src;
  const img = await loadImg(URL.createObjectURL(src)); if (!img) throw new Error('img');
  const sc = Math.min(1, 2000 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src); return c;
}
function aiCrop(cv, b, pad){
  if (!Array.isArray(b) || b.length !== 4 || b.some(v => typeof v !== 'number')) return null;
  let [y0, x0, y1, x1] = b.map(v => Math.max(0, Math.min(1000, v)) / 1000); if (y1 - y0 < 0.01 || x1 - x0 < 0.01) return null;
  const p = pad || 0.01; y0 = Math.max(0, y0 - p); x0 = Math.max(0, x0 - p); y1 = Math.min(1, y1 + p); x1 = Math.min(1, x1 + p);
  const c = document.createElement('canvas'); c.width = Math.round((x1 - x0) * cv.width); c.height = Math.round((y1 - y0) * cv.height);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(cv, x0 * cv.width, y0 * cv.height, c.width, c.height, 0, 0, c.width, c.height); return c;
}
const AI_SEC = {MCQ:'A', AR:'A', VSA:'B', SA:'C', LA:'D', CASE:'E'};
function aiSec(it){
  if ((it.options || []).length || it.assertion_reason || /^(MCQ|AR)$/i.test(it.type)) return 'A';
  if (/^CASE$/i.test(it.type)) return 'E';
  return {1:'A', 2:'B', 3:'C', 5:'D', 4:'E'}[+it.marks] || AI_SEC[String(it.type || '').toUpperCase()] || 'C';
}
function aiChapter(c, cls){ const t = String(c || '').toLowerCase().trim(); if (!t) return ''; return (CHAPTERS[cls] || []).concat(knownChapters()).find(x => x.toLowerCase() === t) || ''; }
// extra checks on what the AI (or the PDF text) gave: leftover font junk, unequal matrix rows, empty options
function importWarns(r){
  const w = [], all = [r.q, ...(r.options || []), r.answer, r.solution].join(' ');
  if (/[éêëùúû]{1}\s*[éêëùúû]|[´Þ¢]/.test(all)) w.push('strange letters from the PDF font are left (é ê ë ´ Þ) – retype that part');
  for (const m of all.matchAll(/\\begin\{([pbBvV]?matrix)\}([\s\S]*?)\\end\{\1\}/g)){ const rows = m[2].split(/\\\\/).map(x => x.trim()).filter(Boolean); if (rows.length > 1 && new Set(rows.map(x => x.split('&').length)).size > 1){ w.push('a matrix has rows of different lengths'); break; } }
  if (/(^|[\s=])(×|\$\\times\$)\s*\(/.test(r.q) && /a_?\{?ij/.test(r.q)) w.push('a fraction may be missing before “×” – compare with the original');
  if (r.sec === 'A' && r.options && r.options.some(o => !String(o || '').trim())) w.push('an option is empty');
  return w;
}
function dropHit(r, cls){ const t = ((r.q || '') + ' ' + (r.tp || '')).toLowerCase(), k = dropList(cls).find(x => t.includes(x)); return k ? `has “${k}” (Settings → Removed topics)` : ''; }
async function aiReadAll(srcs, ps0, note){
  const ps = t => { ps0(t); const m = $('pAiMsg'); if (m) m.textContent = t; };
  const cls = $('pCls').value, withEx = $('pEx').checked, out = [], ans = [], fails = []; let last = null, group = '', stopped = '';
  aiStop = false; $('pAiStop').classList.remove('hide'); ps('Starting the AI… (checking your key)');
  try {
    for (let i = 0; i < srcs.length; i++){
      const label = `Page ${i + 1} of ${srcs.length}`; ps(`${label}: AI is reading… (${out.length} questions so far)`);
      let cv, res;
      try {
        cv = await aiPageImg(typeof srcs[i] === 'function' ? await srcs[i]() : srcs[i]);
        const b64 = cv.toDataURL('image/jpeg', 0.85).split(',')[1];
        res = await aiAsk([{text:aiPrompt2(cls, i + 1, srcs.length)}, {inline_data:{mime_type:'image/jpeg', data:b64}}], ps, label);
      } catch(e) {
        if (e.message === 'stop'){ stopped = 'Stopped. '; break; }
        if (/not valid|not allowed|limit is used up/.test(e.message)){ stopped = e.message + ' '; break; }
        fails.push(i + 1); continue;
      }
      for (const it of (res && res.items) || []){
        const k = String(it.kind || '').toLowerCase(); if (it.group) group = String(it.group);
        if (k === 'answer'){ ans.push({g:group, n:String(it.num || '').trim(), a:String(it.answer || it.text || '').trim(), c:String(it.correct || '').trim()}); continue; }
        if (k === 'continuation'){ const solPart = it.part === 'solution' || /^\s*(hence|thus|therefore|∴|so,|\$\\therefore)/i.test(String(it.text || '')); if (last && solPart && it.text && !it.solution){ last.solution = (last.solution ? last.solution + '\n' : '') + it.text; continue; } if (last){ if (it.text) last.q += '\n' + it.text; if (it.solution) last.solution = (last.solution ? last.solution + '\n' : '') + it.solution; if ((it.options || []).length === 4 && !(last.options || []).some(o => o)) last.options = it.options.map(String); } continue; }
        const isEx = k === 'example' || /example|illustration|solved/i.test(String(it.label || '') + ' ' + String(it.num || '')) || (k === 'question' && /^\s*(consider|let)\b/i.test(String(it.text || '')) && String(it.solution || '').trim());
        if (!((k === 'question' && !isEx) || (isEx && withEx)) || !String(it.text || '').trim()){ last = null; continue; }
        const r = {keep:true, q:String(it.text).trim(), answer:String(it.answer || '').trim(), solution:String(it.solution || '').trim(), sec:aiSec(it), ch:aiChapter(it.chapter, cls), num:String(it.num || '').trim(), grp:group, page:i + 1};
        if (it.topic) r.tp = String(it.topic).trim(); if (/^(Easy|Medium|Hard)$/.test(it.level)) r.diff = it.level; if (/^[RAE]$/.test(String(it.typology || '').trim()[0])) r.ty = String(it.typology).trim()[0];
        if (r.sec === 'A'){
          if (it.assertion_reason){ r.options = AR_OPTS.slice(); r.ar = true; r.q = r.q.replace(/\s*\n?\s*(Reason\s*\(R\))/i, '\n$1'); }
          else r.options = [0, 1, 2, 3].map(j => String((it.options || [])[j] || '').replace(/^\s*\(?[a-dA-D][).]\s*/, '').trim());
          const l = String(it.correct || '').trim().toLowerCase()[0]; r.correct = 'abcd'.indexOf(l); r.answer = '';
        }
        r.oos = String(it.out_of_syllabus || '').trim() || dropHit(r, cls);
        try { const sc = aiCrop(cv, it.box, 0.012); if (sc) r.src = sc.toDataURL('image/jpeg', 0.7); } catch(e) {}
        try { const fc = aiCrop(cv, it.figure, 0.005); if (fc){ const blob = await new Promise(ok => fc.toBlob(ok, 'image/png')); r.img = {...await readImage(blob, 1000, 0.8), size:6}; } } catch(e) {}
        out.push(r); last = r;
      }
    }
  } finally { $('pAiStop').classList.add('hide'); $('pAiMsg').textContent = ''; }
  // answers printed separately → join them to their questions (same exercise first, then by number alone)
  let joined = 0;
  for (const a of ans){
    const q = out.find(r => r.num === a.n && r.grp === a.g && !r._a) || out.find(r => r.num === a.n && !r._a && out.filter(x => x.num === a.n).length === 1);
    if (!q) continue; q._a = 1; joined++;
    if (q.sec === 'A' && !q.ar && q.options){ const l = (a.c || (a.a.match(/^\(?([a-d])\b/i) || [])[1] || '').toLowerCase(); if (l) q.correct = 'abcd'.indexOf(l); }
    else if (q.sec === 'A' && q.ar){ const l = (a.c || (a.a.match(/^\(?([a-d])\b/i) || [])[1] || '').toLowerCase(); if (l) q.correct = 'abcd'.indexOf(l); }
    else if (!q.answer) q.answer = a.a;
  }
  out.forEach(r => { r.warns = importWarns(r); delete r._a; });
  if (!out.length) return ps(stopped + (fails.length ? `The AI could not read page${fails.length > 1 ? 's' : ''} ${fails.join(', ')}. ` : '') + 'No questions were found.');
  review = out; reviewSrc = 'pdf';
  { const keys = new Set(bank.map(q => norm(q.q))); review.forEach(r => { if (keys.has(norm(r.q))){ r.dup = true; r.keep = false; } }); }
  const nOos = out.filter(r => r.oos).length, nW = out.filter(r => r.warns.length).length;
  ps(stopped + `AI found ${out.length} questions${note || ''}` + (joined ? `, answers joined for ${joined}` : '') + (nOos ? `, ${nOos} may be out of syllabus` : '') + (nW ? `, ${nW} need a look` : '') + '.' + (fails.length ? ` ⚠ Page${fails.length > 1 ? 's' : ''} ${fails.join(', ')} could not be read – import ${fails.length > 1 ? 'them' : 'it'} again later (Pages box).` : '') + ' Compare each one with the original picture, then save.');
  showReview();
}
function pageRange(txt, max){
  const t = String(txt || '').trim(); if (!t || /^all$/i.test(t)) return Array.from({length:max}, (_, i) => i + 1);
  const set = new Set(); t.split(/[,\s]+/).forEach(p => { const m = p.match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/); if (!m) return; const a = +m[1], b = m[2] ? +m[2] : a; for (let i = Math.max(1, Math.min(a, b)); i <= Math.min(max, Math.max(a, b)); i++) set.add(i); });
  return [...set].sort((a, b) => a - b);
}
async function aiImportPdf(doc, ps){
  const pages = pageRange($('pPg').value, doc.numPages); if (!pages.length) return ps('The Pages box is not right. Write like 3-12 or 1,4,7.');
  const render = p => async () => { const pg = await doc.getPage(p), v1 = pg.getViewport({scale:1}), vp = pg.getViewport({scale:Math.min(3.5, 2000 / v1.width)}), cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); await pg.render({canvasContext:g, viewport:vp}).promise; return cv; };
  try { await aiReadAll(pages.map(render), ps, pages.length < doc.numPages ? ` (pages ${$('pPg').value.trim()})` : ''); }
  catch(e) { ps('Smart read stopped: ' + (e.message || 'error') + '. Check the internet and try again.'); }
}
async function aiImportImages(files, ps){ try { await aiReadAll(files, ps, ` in ${files.length} photo${files.length > 1 ? 's' : ''}`); } catch(e) { ps('Smart read stopped: ' + (e.message || 'error') + '. Check the internet and try again.'); } }
$('pAiStop').onclick = () => { aiStop = true; $('pStatus').textContent = $('pAiMsg').textContent = 'Stopping…'; try { aiAC && aiAC.abort(); } catch(e) {} };
// Settings: save & test the key
$('aiKeyIn').value = aiKey(); try { $('aiModelIn').value = localStorage.getItem(AI_MODEL) || ''; } catch(e) {}
$('aiKeySave').onclick = async () => {
  const k = $('aiKeyIn').value.trim(), m = $('aiModelIn').value.trim(), msg = t => $('aiKeyMsg').textContent = t;
  if (!k) return msg('Paste the key first.');
  try { await aiKeyPut(k); m ? localStorage.setItem(AI_MODEL, m) : localStorage.removeItem(AI_MODEL); } catch(e) { return msg('This browser blocked saving the key.'); }
  msg('Testing the key…');
  try {
    const list = await aiModels(k, true); let ok = '', last = null;
    for (const mod of list){ msg(`Testing the key with ${mod}…`); try { await gemFetch(`models/${mod}:generateContent`, {contents:[{role:'user', parts:[{text:'Reply with the word OK.'}]}]}, k); ok = mod; break; } catch(e) { if (e.status === 400 && /api key/i.test(e.message)) throw e; last = e; } }
    if (!ok) throw last || new Error('no model');
    S.aiAuto = ok; S.aiAutoAt = Date.now(); saveS(); aiList = [ok, ...list.filter(x => x !== ok)];
    msg(`✓ Key works (model: ${ok}). Smart read is now on in Question bank → Import PDF.`); $('pAi').checked = true; }
  catch(e) { msg('✗ ' + (e.status === 400 || e.status === 403 ? 'This key does not work. Copy it again from aistudio.google.com/apikey.' : e.status === 429 ? 'Key saved; the free limit is busy right now – it will work a little later.' : 'Could not reach Google: ' + e.message)); }
  aiNote();
};
$('aiKeyDel').onclick = () => { aiKeyPut('').catch(Err.quiet); try { localStorage.removeItem(AI_MODEL); } catch(e) {} $('aiKeyIn').value = ''; $('aiModelIn').value = ''; $('aiKeyMsg').textContent = 'Key removed from this phone.'; aiNote(); };
aiNote();
KCCAPP.mods.push("tools");
