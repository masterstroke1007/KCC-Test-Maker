/* KCC Teacher Pro · module “office” — Office: posters, certificates, ID cards, OCR
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v63. */
/* ================= OFFICE: toppers poster, certificates, ID cards, birthdays, enquiries, expenses & salary ================= */
let ofTab = 'top';
const OF_TABS = [['top','Toppers'],['mist','Mistake sheets'],['doubt','Doubts'],['cert','Certificates'],['id','ID cards'],['bday','Birthdays'],['enq','Enquiries'],['exp','Expenses']];
const ofInit = () => { for (const k of ['enq','exp','staff']) if (!Array.isArray(plan[k])) plan[k] = []; };
const ofBox = () => $('ofBody');
const ym = d => ymd(d).slice(0, 7);
const pctOf = (r, s) => { const m = r.marks[s.id]; return m && !m.ab && m.total != null && r.max ? m.total / r.max * 100 : null; };
const liveStu = () => students.filter(s => !s.left);
const clsOpts = (sel, all) => { sel.textContent = ''; if (all){ const o = el('option', 'All classes'); o.value = ''; sel.append(o); } ['IX','X','XI','XII'].forEach(c => { const o = el('option', 'Class ' + c); o.value = c; sel.append(o); }); };
const lbl = (t, inp) => { const d = el('div'); const l = el('label', t); if (inp.id) l.htmlFor = inp.id; d.append(l, inp); return d; };
const inpt = (type, ph, val) => { const i = el('input'); i.type = type; if (ph) i.placeholder = ph; if (val != null) i.value = val; return i; };
const btn = (t, f, cls) => { const b = el('button', t, cls || 'small'); b.type = 'button'; b.onclick = f; return b; };
function renderOffice(){
  ofInit();
  const tb = $('ofTabs'); tb.textContent = '';
  OF_TABS.forEach(([k, t]) => { const b = btn(t, () => { ofTab = k; renderOffice(); }, ofTab === k ? 'on' : ''); b.style.flex = '1 0 30%'; tb.append(b); });
  const box = ofBox(); box.textContent = '';
  ({top:ofTop, mist:ofMist, doubt:ofDoubt, cert:ofCert, id:ofId, bday:ofBday, enq:ofEnq, exp:ofExp})[ofTab](box);
}
/* ---- image helpers ---- */
async function shareCanvas(cv, name, text){
  const blob = await new Promise(ok => cv.toBlob(ok, 'image/png')), f = new File([blob], name + '.png', {type:'image/png'});
  try { if (navigator.canShare && navigator.canShare({files:[f]})){ await navigator.share({files:[f], text:text || ''}); return; } } catch(e) { if (e && e.name === 'AbortError') return; }
  saveFile(blob, name + '.png');
}
function printCanvases(cvs, title, landscape){
  printReport(`<style>@page{size:A4 ${landscape ? 'landscape' : 'portrait'};margin:8mm}.ofimg{width:100%;display:block;page-break-after:always;break-after:page}.ofimg:last-child{page-break-after:auto}</style>` + cvs.map(c => `<img class="ofimg" src="${safeImg(c.toDataURL('image/png'))}" alt="">`).join(''), title);
}
function circImg(g, img, x, y, r, s){
  g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.closePath();
  if (img){ g.clip(); const k = Math.max(2 * r / img.width, 2 * r / img.height), w = img.width * k, h = img.height * k; g.drawImage(img, x - w / 2, y - h / 2, w, h); }
  else { g.fillStyle = '#e8ecf7'; g.fill(); g.fillStyle = '#1b2a5e'; g.font = `800 ${Math.round(r * 0.8)}px "Barlow Condensed",Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((s ? s.name : '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase(), x, y + 2); }
  g.restore();
}
function fitText(g, t, maxW, size, weight, fam){ let z = size; do { g.font = `${weight} ${z}px ${fam || '"Barlow Condensed",Arial'}`; z -= 2; } while (g.measureText(t).width > maxW && z > 14); }
async function headBand(g, W, y0, h, logo){
  g.fillStyle = '#1b2a5e'; g.fillRect(0, y0, W, h); g.fillStyle = '#f5c518'; g.fillRect(0, y0 + h - 10, W, 10);
  let x = 50; if (logo){ circImg(g, logo, 50 + h * 0.32, y0 + h / 2 - 4, h * 0.32); x = 50 + h * 0.7; }
  g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; fitText(g, S.inst || 'My Institute', W - x - 40, Math.round(h * 0.34), 800); g.fillText(S.inst || 'My Institute', x, y0 + h * 0.48);
  g.fillStyle = '#d6dcf0'; fitText(g, S.line2 || '', W - x - 40, Math.round(h * 0.2), 600); g.fillText(S.line2 || '', x, y0 + h * 0.78);
}
/* ---- 4. TOPPERS: rank list + poster ---- */
function ofTop(box){
  const c = el('div', null, 'card'); box.append(c); c.append(el('h2', 'Rank list & toppers poster'));
  const rs0 = results.slice().sort((a, b) => (b.date || 0) - (a.date || 0));
  if (!rs0.length){ c.append(el('p', 'No test results yet. Enter marks in Class → Enter marks first.', 'hint')); return; }
  const sel = el('select'); sel.id = 'ofRes'; rs0.forEach(r => { const o = el('option', `${r.name} · Class ${r.cls}${r.batch ? ' · ' + r.batch : ''} · ${r.dateText || new Date(r.date).toLocaleDateString('en-IN')}`); o.value = r.id; sel.append(o); });
  if (S.ofRes && rs0.some(r => r.id === S.ofRes)) sel.value = S.ofRes;
  const nSel = el('select'); nSel.id = 'ofN'; [3, 5, 10].forEach(n => { const o = el('option', `Top ${n}`); o.value = n; nSel.append(o); }); nSel.value = String(S.ofN || 5);
  const row = el('div', null, 'row'); row.append(lbl('Test', sel), lbl('How many', nSel)); c.append(row);
  const list = el('div', null, 'list'), bar = el('div', null, 'bar'), st = el('p', null, 'status'); c.append(list, bar, st);
  const ranked = () => { const r = results.find(x => x.id === sel.value), stu = students.filter(s => s.cls === r.cls && (!r.batch || s.batch === r.batch));
    const rows = stu.map(s => ({s, m:r.marks[s.id], p:pctOf(r, s)})).filter(x => x.p != null).sort((a, b) => b.p - a.p);
    let rank = 0, last = null; rows.forEach((x, i) => { if (x.p !== last){ rank = i + 1; last = x.p; } x.rank = rank; }); return {r, rows}; };
  const draw = () => {
    S.ofRes = sel.value; S.ofN = +nSel.value; saveS(); list.textContent = '';
    const {r, rows} = ranked(); if (!rows.length){ list.append(el('p', 'No marks entered for this test yet.', 'hint')); return; }
    const avg = rows.reduce((t, x) => t + x.p, 0) / rows.length;
    list.append(el('p', `${rows.length} students appeared · class average ${Math.round(avg)}% · highest ${Math.round(rows[0].p)}%`, 'hint'));
    rows.forEach((x, i) => { const it = el('div', null, 'item'); it.style.display = 'flex'; it.style.alignItems = 'center'; it.style.gap = '10px'; if (i >= +nSel.value) it.style.opacity = .55;
      it.append(el('b', `#${x.rank}`), avatar(x.s), el('span', x.s.name, 'grow'), el('b', `${x.m.total}/${r.max} · ${Math.round(x.p)}%`)); list.append(it); });
  };
  sel.onchange = draw; nSel.onchange = draw; draw();
  bar.append(btn('Share toppers poster', async () => { st.textContent = 'Making poster…'; const cv = await topPoster(ranked(), +nSel.value); st.textContent = ''; shareCanvas(cv, 'Toppers-' + ranked().r.name.replace(/[^\w]+/g, '-'), `Congratulations to our toppers! – ${S.inst || ''}`); }, 'main'),
    btn('Print poster', async () => printCanvases([await topPoster(ranked(), +nSel.value)], 'Toppers poster')),
    btn('Send rank list on WhatsApp', () => { const {r, rows} = ranked(); const t = `🏆 *${r.name}* – Class ${r.cls}${r.batch ? ' (' + r.batch + ')' : ''}\n` + rows.slice(0, +nSel.value).map(x => `${['🥇','🥈','🥉'][x.rank - 1] || '#' + x.rank} ${x.s.name} – ${x.m.total}/${r.max} (${Math.round(x.p)}%)`).join('\n') + `\n\nCongratulations! 👏\n– ${[S.inst, S.teacher].filter(Boolean).join(', ')}`; window.open(waUrl('', t), '_blank'); }));
}
async function topPoster({r, rows}, n){
  await fontsReady(); const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const logo = S.logo ? await loadImg(S.logo.data) : null;
  g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, W, H); await headBand(g, W, 0, 190, logo);
  g.textAlign = 'center'; g.fillStyle = '#1b2a5e'; g.font = '800 92px "Barlow Condensed",Arial'; g.fillText('OUR TOPPERS', W / 2, 320);
  g.fillStyle = '#b8860b'; fitText(g, `${r.name} · Class ${r.cls}${r.batch ? ' · ' + r.batch : ''}`, W - 120, 44, 700); g.fillText(`${r.name} · Class ${r.cls}${r.batch ? ' · ' + r.batch : ''}`, W / 2, 380);
  const top = rows.slice(0, n), rowH = Math.min(150, (H - 560) / Math.max(1, top.length)), med = ['#f5c518', '#c0c7d6', '#d08a4a'];
  const imgs = await Promise.all(top.map(x => x.s.photo ? loadImg(x.s.photo) : null));
  top.forEach((x, i) => {
    const y = 430 + i * rowH, cy = y + rowH / 2, R = Math.min(56, rowH * 0.38);
    g.fillStyle = i % 2 ? '#fff' : '#eef1f9'; g.beginPath(); g.roundRect ? g.roundRect(50, y + 6, W - 100, rowH - 12, 24) : g.rect(50, y + 6, W - 100, rowH - 12); g.fill();
    g.fillStyle = med[x.rank - 1] || '#1b2a5e'; g.beginPath(); g.arc(120, cy, R * 0.72, 0, Math.PI * 2); g.fill();
    g.fillStyle = x.rank <= 3 ? '#1b2a5e' : '#fff'; g.font = `800 ${Math.round(R * 0.8)}px "Barlow Condensed",Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(x.rank), 120, cy + 2);
    circImg(g, imgs[i], 230, cy, R, x.s); g.strokeStyle = med[x.rank - 1] || '#1b2a5e'; g.lineWidth = 5; g.beginPath(); g.arc(230, cy, R, 0, Math.PI * 2); g.stroke();
    g.textAlign = 'left'; g.fillStyle = '#1b2a5e'; fitText(g, x.s.name, 470, Math.round(R * 0.9), 800); g.fillText(x.s.name, 310, cy - 2);
    g.textAlign = 'right'; g.fillStyle = '#1b2a5e'; g.font = `800 ${Math.round(R * 0.95)}px "Barlow Condensed",Arial`; g.fillText(`${Math.round(x.p)}%`, W - 80, cy - 14);
    g.fillStyle = '#555'; g.font = `600 ${Math.round(R * 0.5)}px "Barlow Condensed",Arial`; g.fillText(`${x.m.total}/${r.max}`, W - 80, cy + R * 0.55); g.textBaseline = 'alphabetic';
  });
  g.fillStyle = '#1b2a5e'; g.fillRect(0, H - 110, W, 110); g.fillStyle = '#f5c518'; g.textAlign = 'center';
  fitText(g, S.slogan || 'Congratulations! Keep shining ✨', W - 100, 40, 700); g.fillText(S.slogan || 'Congratulations! Keep shining ✨', W / 2, H - 62);
  g.fillStyle = '#fff'; g.font = '600 28px "Barlow Condensed",Arial'; g.fillText([S.teacher, S.phone].filter(Boolean).join(' · '), W / 2, H - 24);
  return cv;
}
/* ---- 5. CERTIFICATES ---- */
const CERT = {top:['Topper of the Month', m => `for securing the highest marks in the tests of ${monName(m)}`], att:['100% Attendance', m => `for perfect attendance in ${monName(m)}`], imp:['Best Improvement', m => `for the best improvement in marks in ${monName(m)}`], cus:['Certificate of Excellence', () => '']};
function certSuggest(type, m, cls){
  const stu = liveStu().filter(s => !cls || s.cls === cls);
  if (type === 'att') return stu.filter(s => { const a = attMonths(s).find(x => x.m === m); return a && a.held > 0 && a.abs === 0; }).map(s => ({s, why:'no absent day'}));
  const avgIn = (s, f) => { const ps = results.filter(r => r.cls === s.cls && f(ym(r.date))).map(r => pctOf(r, s)).filter(p => p != null); return ps.length ? ps.reduce((t, p) => t + p, 0) / ps.length : null; };
  if (type === 'top'){ const by = {}; stu.forEach(s => { const a = avgIn(s, k => k === m); if (a != null && (!by[s.cls] || a > by[s.cls].a)) by[s.cls] = {s, a}; }); return Object.values(by).map(x => ({s:x.s, why:`${Math.round(x.a)}% average`, p:Math.round(x.a)})); }
  if (type === 'imp'){ const by = {}; stu.forEach(s => { const now = avgIn(s, k => k === m), before = avgIn(s, k => k < m); if (now == null || before == null) return; const d = now - before; if (d > 0 && (!by[s.cls] || d > by[s.cls].d)) by[s.cls] = {s, d}; }); return Object.values(by).map(x => ({s:x.s, why:`+${Math.round(x.d)}% better`})); }
  return [];
}
async function certCanvas(s, title, reason, dateTxt){
  await fontsReady(); const W = 1600, H = 1131, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const logo = S.logo ? await loadImg(S.logo.data) : null;
  g.fillStyle = '#fffdf6'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#1b2a5e'; g.lineWidth = 26; g.strokeRect(30, 30, W - 60, H - 60); g.strokeStyle = '#f5c518'; g.lineWidth = 8; g.strokeRect(62, 62, W - 124, H - 124); g.lineWidth = 2; g.strokeRect(80, 80, W - 160, H - 160);
  g.textAlign = 'center'; let y = 140;
  if (logo){ circImg(g, logo, W / 2, 175, 70); y = 300; } else y = 190;
  g.fillStyle = '#1b2a5e'; fitText(g, S.inst || '', W - 300, 60, 800); g.fillText(S.inst || '', W / 2, y);
  g.fillStyle = '#555'; fitText(g, S.line2 || '', W - 300, 30, 600); g.fillText(S.line2 || '', W / 2, y + 42);
  g.fillStyle = '#b8860b'; fitText(g, title.toUpperCase(), W - 300, 96, 800); g.fillText(title.toUpperCase(), W / 2, y + 160);
  g.fillStyle = '#333'; g.font = 'italic 600 38px Cambria,Georgia,serif'; g.fillText('This certificate is proudly presented to', W / 2, y + 240);
  g.fillStyle = '#1b2a5e'; fitText(g, s.name, W - 400, 110, 'italic 800'); g.fillText(s.name, W / 2, y + 360);
  g.strokeStyle = '#f5c518'; g.lineWidth = 4; g.beginPath(); g.moveTo(W / 2 - 420, y + 385); g.lineTo(W / 2 + 420, y + 385); g.stroke();
  g.fillStyle = '#333'; g.font = '600 38px Cambria,Georgia,serif'; g.fillText(`of Class ${s.cls}${s.batch ? ' (' + s.batch + ')' : ''}${reason ? ' ' + reason : ''}.`.replace(/\s+\./, '.'), W / 2, y + 450, W - 300);
  { const cx = W / 2, cy = H - 215; g.fillStyle = '#f5c518'; for (let i = 0; i < 24; i++){ const a = i / 24 * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * 88, cy + Math.sin(a) * 88, 14, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.arc(cx, cy, 90, 0, Math.PI * 2); g.fill(); g.fillStyle = '#1b2a5e'; g.beginPath(); g.arc(cx, cy, 70, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#f5c518'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 62, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#f5c518'; g.textBaseline = 'middle'; fitText(g, brandTxt(), 100, 50, 800); g.fillText(brandTxt(), cx, cy - 6); g.font = '700 16px Arial'; g.fillText('★ ★ ★', cx, cy + 32); g.textBaseline = 'alphabetic'; }
  g.font = '600 32px Cambria,Georgia,serif'; g.fillStyle = '#333';
  g.fillText(dateTxt, 360, H - 170); g.fillText(S.teacher || 'Teacher', W - 360, H - 170);
  g.strokeStyle = '#333'; g.lineWidth = 2; [360, W - 360].forEach(x => { g.beginPath(); g.moveTo(x - 170, H - 150); g.lineTo(x + 170, H - 150); g.stroke(); });
  g.font = '600 26px Arial'; g.fillStyle = '#666'; g.fillText('Date', 360, H - 115); g.fillText('Signature', W - 360, H - 115);
  return cv;
}
function ofCert(box){
  const c = el('div', null, 'card'); box.append(c); c.append(el('h2', 'Certificates'));
  const type = el('select'); type.id = 'ofCt'; Object.entries(CERT).forEach(([k, v]) => { const o = el('option', v[0]); o.value = k; type.append(o); });
  const mon = inpt('month'); mon.id = 'ofCm'; mon.value = ym(new Date(Date.now() - 864e5 * (new Date().getDate() <= 5 ? 10 : 0)));
  const cls = el('select'); cls.id = 'ofCc'; clsOpts(cls, true);
  const stu = el('select'); stu.id = 'ofCs';
  const title = inpt('text', 'Title, e.g. Star Performer'); title.id = 'ofCti'; const reason = inpt('text', 'Reason, e.g. for scoring 100% in Unit Test 3'); reason.id = 'ofCr';
  const row = el('div', null, 'row'); row.append(lbl('Certificate', type), lbl('Month', mon), lbl('Class', cls), lbl('Student', stu)); c.append(row);
  const cus = el('div', null, 'row'); cus.append(lbl('Title', title), lbl('Reason', reason)); c.append(cus);
  const sug = el('div', null, 'chips'); sug.style.margin = '8px 0'; const bar = el('div', null, 'bar'), st = el('p', null, 'status'); c.append(sug, bar, st);
  const fillStu = () => { const v = stu.value; stu.textContent = ''; liveStu().filter(s => !cls.value || s.cls === cls.value).sort((a, b) => a.name.localeCompare(b.name)).forEach(s => { const o = el('option', `${s.name} · ${s.cls}${s.batch ? ' ' + s.batch : ''}`); o.value = s.id; stu.append(o); }); if (v) stu.value = v; };
  let sugg = [];
  const upd = () => {
    cus.classList.toggle('hide', type.value !== 'cus' && !title.value); fillStu(); sug.textContent = '';
    if (type.value === 'cus') return;
    sugg = certSuggest(type.value, mon.value, cls.value);
    if (!sugg.length){ sug.append(el('span', type.value === 'att' ? 'No student has full attendance in this month (or attendance was not marked).' : 'No marks found for this month.', 'hint')); return; }
    sug.append(el('span', 'Suggested: ', 'hint')); sugg.forEach(x => { const b = btn(`${x.s.name} (${x.s.cls}) · ${x.why}`, () => { stu.value = x.s.id; }); sug.append(b); });
    stu.value = sugg[0].s.id;
  };
  [type, mon, cls].forEach(x => x.onchange = upd); upd();
  const make = async s => { const t = type.value === 'cus' || title.value.trim() ? (title.value.trim() || CERT.cus[0]) : CERT[type.value][0], rz = reason.value.trim() || CERT[type.value][1](mon.value); return certCanvas(s, t, rz, new Date().toLocaleDateString('en-IN', {day:'numeric', month:'long', year:'numeric'})); };
  const cur = () => students.find(s => s.id === stu.value);
  bar.append(btn('Share certificate', async () => { const s = cur(); if (!s) return; st.textContent = 'Making…'; const cv = await make(s); st.textContent = ''; shareCanvas(cv, 'Certificate-' + s.name.replace(/\s+/g, '-'), `Congratulations ${s.name}! 🎉`); }, 'main'),
    btn('Print', async () => { const s = cur(); if (s) printCanvases([await make(s)], 'Certificate-' + s.name, true); }),
    btn('Print for all suggested', async () => { if (!sugg.length) return (st.textContent = 'No suggested students.'); st.textContent = 'Making…'; const cvs = []; for (const x of sugg) cvs.push(await make(x.s)); st.textContent = ''; printCanvases(cvs, 'Certificates', true); }));
  c.append(el('p', 'Tip: leave Title and Reason empty to use the standard wording. The logo, institute name and your name come from Settings.', 'hint'));
}
/* ---- 6. ID CARDS ---- */
let qrLib = null;
function loadQr(){ return Dep.load('qr').then(() => (qrLib = window.qrcode || null), e => { qrMsg = Err.text(e); return null; }); }
let qrMsg = '';
function qrData(txt){ if (!qrLib) return ''; try { const q = qrLib(0, 'M'); q.addData(txt); q.make(); return q.createDataURL(4, 0); } catch(e) { return ''; } }
function ofId(box){
  const c = el('div', null, 'card'); box.append(c); c.append(el('h2', 'Student ID cards'));
  const cls = el('select'); cls.id = 'ofIc'; clsOpts(cls, true); const bt = inpt('text', 'All batches'); bt.id = 'ofIb'; bt.setAttribute('list', 'batchList');
  const valid = inpt('text', 'e.g. 31 Mar 2027', S.idValid || ''); valid.id = 'ofIv';
  const row = el('div', null, 'row'); row.append(lbl('Class', cls), lbl('Batch', bt), lbl('Valid till', valid)); c.append(row);
  const qrOn = el('label', null, 'chk'); const qc = inpt('checkbox'); qc.checked = S.idQr !== false; qrOn.append(qc, document.createTextNode(' Add QR code (name, class, roll, phone of institute)')); c.append(qrOn);
  const info = el('p', null, 'hint'), st = el('p', null, 'status'); c.append(info);
  const list = () => liveStu().filter(s => (!cls.value || s.cls === cls.value) && (!bt.value.trim() || (s.batch || '').toLowerCase() === bt.value.trim().toLowerCase())).sort((a, b) => a.cls.localeCompare(b.cls) || (parseInt(a.roll) || 0) - (parseInt(b.roll) || 0) || a.name.localeCompare(b.name));
  const upd = () => { const n = list().length, np = list().filter(s => !s.photo).length; info.textContent = `${n} cards · ${Math.ceil(n / 10) || 0} A4 page${Math.ceil(n / 10) === 1 ? '' : 's'} (10 cards a page)` + (np ? ` · ${np} without photo (add photos in Class → Students)` : ''); };
  [cls, bt].forEach(x => x.oninput = x.onchange = upd); upd();
  c.append(btn('Print ID cards', async () => {
    S.idValid = valid.value.trim(); S.idQr = qc.checked; saveS(); const L = list(); if (!L.length) return (st.textContent = 'No students in this class / batch.');
    if (qc.checked){ st.textContent = 'Loading QR maker…'; await loadQr(); st.textContent = qrLib ? '' : 'Printing without QR codes. ' + qrMsg; }
    const card = s => `<div class="idc"><div class="idh">${S.logo ? `<img src="${safeImg(S.logo.data)}" alt="">` : ''}<div><b>${escH(S.inst || '')}</b><span>${escH(S.line2 || '')}</span></div></div>
      <div class="idb"><div class="idp">${s.photo ? `<img src="${safeImg(s.photo)}" alt="">` : `<span>${escH(s.name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase())}</span>`}</div>
      <div class="idt"><b>${escH(s.name)}</b><div>Class <b>${escH(s.cls)}</b>${s.batch ? ' · ' + escH(s.batch) : ''}</div>${s.roll ? `<div>Roll no. <b>${escH(s.roll)}</b></div>` : ''}${s.phone || s.parent ? `<div>Ph: ${escH(s.phone || s.parent)}</div>` : ''}<div>Session ${escH(S.session || '')}</div>${S.idValid ? `<div>Valid till ${escH(S.idValid)}</div>` : ''}</div>
      ${qc.checked && qrLib ? `<img class="idq" src="${safeImg(qrData(`${s.name} | Class ${s.cls}${s.batch ? ' ' + s.batch : ''} | Roll ${s.roll || '-'} | ${S.inst || ''} ${S.phone || ''}`))}" alt="">` : ''}</div>
      <div class="idf">${escH([S.teacher, S.phone].filter(Boolean).join(' · '))}</div></div>`;
    printReport(`<style>@page{size:A4;margin:8mm}.idg{display:grid;grid-template-columns:86mm 86mm;gap:2mm 4mm;justify-content:center}.idc{width:86mm;height:54mm;border:0.6pt solid #1b2a5e;border-radius:3mm;overflow:hidden;display:flex;flex-direction:column;break-inside:avoid;page-break-inside:avoid;font:8.5pt/1.25 Arial,sans-serif;background:#fff}
      .idh{background:#1b2a5e;color:#fff;display:flex;align-items:center;gap:2mm;padding:1.6mm 2.5mm;border-bottom:1.2mm solid #f5c518}.idh img{width:9mm;height:9mm;object-fit:contain;background:#fff;border-radius:50%}.idh b{display:block;font:800 11pt "Barlow Condensed",Arial;letter-spacing:.2px}.idh span{font-size:6.5pt;color:#d6dcf0}
      .idb{flex:1;display:flex;gap:2.5mm;padding:2mm 2.5mm;align-items:center;position:relative}.idp{width:19mm;height:23mm;border:0.6pt solid #1b2a5e;border-radius:1.5mm;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#eef1f9;flex:none}.idp img{width:100%;height:100%;object-fit:cover}.idp span{font:800 14pt Arial;color:#1b2a5e}
      .idt{flex:1}.idt>b{display:block;font:800 11pt "Barlow Condensed",Arial;color:#1b2a5e;margin-bottom:.6mm}.idq{width:15mm;height:15mm;flex:none}.idf{background:#eef1f9;color:#1b2a5e;text-align:center;font-size:6.5pt;padding:.8mm}</style><div class="idg">${L.map(card).join('')}</div>`, `ID-cards-Class-${cls.value || 'all'}`);
  }, 'main'), st);
}
/* ---- 8. BIRTHDAYS ---- */
const bdNext = s => { if (!s.dob) return null; const [, m, d] = s.dob.split('-').map(Number), t = new Date(); t.setHours(0, 0, 0, 0); let n = new Date(t.getFullYear(), m - 1, d); if (n < t) n = new Date(t.getFullYear() + 1, m - 1, d); return Math.round((n - t) / 864e5); };
const bdText = s => `Dear ${s.name.split(/\s+/)[0]},\n🎂 ${S.inst || 'We'} wish${S.inst ? 'es' : ''} you a very Happy Birthday! 🎉\nMay this year bring you good health, happiness and great success in your studies. Keep shining! ✨\n– ${[S.teacher, S.inst].filter(Boolean).join(', ')}`;
function sendWish(s){ window.open(waUrl((s.phone || s.parent || '').replace(/\D/g, ''), bdText(s)), '_blank'); s.wished = ymd(); saveStudents(); renderOffice(); }
function ofBday(box){
  const c = el('div', null, 'card'); box.append(c); c.append(el('h2', 'Birthdays'));
  const L = liveStu().map(s => ({s, d:bdNext(s)})).filter(x => x.d != null).sort((a, b) => a.d - b.d), none = liveStu().filter(s => !s.dob).length;
  const today = L.filter(x => x.d === 0), soon = L.filter(x => x.d > 0 && x.d <= 30);
  c.append(el('h3', today.length ? `Today 🎂 (${today.length})` : 'No birthday today'));
  today.forEach(({s}) => { const it = el('div', null, 'today'); it.append(avatar(s), el('span', `${s.name} · Class ${s.cls}${s.wished === ymd() ? ' · wished ✓' : ''}`, 'grow'), btn(s.wished === ymd() ? 'Send again' : 'Send wish on WhatsApp', () => sendWish(s), 'main small')); c.append(it); });
  c.append(el('h3', `Next 30 days (${soon.length})`));
  if (!soon.length) c.append(el('p', 'None.', 'hint'));
  soon.forEach(({s, d}) => { const it = el('div', null, 'today'); it.append(avatar(s), el('span', `${s.name} · Class ${s.cls} · ${new Date(s.dob + 'T00:00').toLocaleDateString('en-IN', {day:'numeric', month:'short'})} (in ${d} day${d > 1 ? 's' : ''})`, 'grow')); c.append(it); });
  if (none) c.append(el('p', `${none} student${none > 1 ? 's have' : ' has'} no date of birth. Add it in Class → Students → Edit.`, 'hint'));
}
/* ---- 9. ENQUIRIES ---- */
const ENQ_SRC = ['Walk-in', 'Phone call', 'Reference', 'Poster / pamphlet', 'WhatsApp', 'YouTube', 'Social media', 'Other'];
const ENQ_ST = {new:'New', follow:'Follow-up', joined:'Joined ✓', lost:'Not interested'};
let enqEdit = null, enqShow = 'open';
function ofEnq(box){
  const c = el('div', null, 'card'); box.append(c); c.append(el('h2', enqEdit ? 'Edit enquiry' : 'New enquiry'));
  const e0 = enqEdit ? plan.enq.find(x => x.id === enqEdit) || {} : {};
  const f = {name:inpt('text', 'Student name', e0.name), phone:inpt('text', 'Phone', e0.phone), cls:el('select'), school:inpt('text', 'School', e0.school), src:el('select'), next:inpt('date', '', e0.next || ymd(Date.now() + 2 * 864e5)), note:inpt('text', 'e.g. wants weekend batch, asked fees', e0.note)};
  clsOpts(f.cls); f.cls.value = e0.cls || 'X'; ENQ_SRC.forEach(x => f.src.append(el('option', x))); f.src.value = e0.src || 'Walk-in'; f.phone.inputMode = 'tel';
  Object.entries(f).forEach(([k, x]) => x.id = 'enq_' + k);
  const row = el('div', null, 'row'); row.append(lbl('Name', f.name), lbl('Phone', f.phone), lbl('Class', f.cls), lbl('School', f.school), lbl('How they heard', f.src), lbl('Follow-up on', f.next)); c.append(row, lbl('Note', f.note));
  const st = el('p', null, 'status');
  c.append(el('div', null, 'bar'));
  c.lastChild.append(btn(enqEdit ? 'Update' : 'Save enquiry', () => {
    const name = f.name.value.trim(); if (!name) return (st.textContent = 'Type the name.');
    const rec = Object.assign({}, e0, {name, phone:f.phone.value.trim(), cls:f.cls.value, school:f.school.value.trim(), src:f.src.value, next:f.next.value, note:f.note.value.trim()});
    if (!rec.id){ rec.id = uid(); rec.date = ymd(); rec.st = 'new'; plan.enq.unshift(rec); } else plan.enq = plan.enq.map(x => x.id === rec.id ? rec : x);
    enqEdit = null; savePlan(); renderOffice(); $('ofBody').querySelector('.status').textContent = `${name} saved.`;
  }, 'main grow'), btn('Clear', () => { enqEdit = null; renderOffice(); }));
  c.append(st);
  // list
  const L = el('div', null, 'card'); box.append(L);
  const m = ym(), thisM = plan.enq.filter(x => (x.date || '').startsWith(m)), joinedM = thisM.filter(x => x.st === 'joined').length;
  L.append(el('h2', 'Enquiry register'), el('p', `This month: ${thisM.length} enquiries · ${joinedM} joined${thisM.length ? ` (${Math.round(joinedM / thisM.length * 100)}%)` : ''} · Total: ${plan.enq.length}`, 'hint'));
  const seg = el('div', null, 'seg'); [['open','Open'],['due','Follow-up due'],['joined','Joined'],['lost','Not interested'],['all','All']].forEach(([k, t]) => seg.append(Object.assign(btn(t, () => { enqShow = k; renderOffice(); }, enqShow === k ? 'on small' : 'small'), {style:'flex:1 0 30%'}))); L.append(seg);
  const today = ymd(), rows = plan.enq.filter(x => enqShow === 'all' || (enqShow === 'open' ? x.st === 'new' || x.st === 'follow' : enqShow === 'due' ? (x.st === 'new' || x.st === 'follow') && x.next && x.next <= today : x.st === enqShow));
  if (!rows.length) L.append(el('p', 'Nothing here.', 'hint'));
  rows.forEach(x => {
    const it = el('div', null, 'item'), due = (x.st === 'new' || x.st === 'follow') && x.next && x.next <= today;
    it.append(el('div', null)); it.firstChild.append(el('span', ENQ_ST[x.st] || x.st, 'badge' + (x.st === 'joined' ? '' : ' d')), el('b', ` ${x.name}`), document.createTextNode(` · Class ${x.cls}`));
    it.append(el('div', `${x.phone || 'no phone'}${x.school ? ' · ' + x.school : ''} · ${x.src || ''} · came ${x.date ? fullDate(x.date) : ''}${x.next && x.st !== 'joined' && x.st !== 'lost' ? ` · follow-up ${fullDate(x.next)}${due ? ' ⚠' : ''}` : ''}${x.note ? ' · ' + x.note : ''}${(x.log || []).length ? ` · followed up ${x.log.length}×` : ''}`, 'tag'));
    const b = el('div', null, 'b'); const ph = (x.phone || '').replace(/\D/g, '');
    if (ph) b.append(btn('Call', () => { window.open('tel:' + ph); }), btn('WhatsApp', () => window.open(waUrl(ph, `Namaste! Thank you for your enquiry at ${S.inst || 'our institute'} for Class ${x.cls}. ${S.teacher ? S.teacher + ' here. ' : ''}Admissions are open – please visit or call us${S.phone ? ' at ' + S.phone : ''}.`), '_blank')));
    if (x.st !== 'joined' && x.st !== 'lost') b.append(btn('Followed up (+3 days)', () => { x.st = 'follow'; x.log = (x.log || []).concat(ymd()); x.next = ymd(Date.now() + 3 * 864e5); savePlan(); renderOffice(); }),
      btn('Joined → add student', () => { x.st = 'joined'; x.jd = ymd(); savePlan(); stTab = 'list'; go('stud'); clearStuForm(); $('sName').value = x.name; $('sPhone').value = x.phone || ''; $('sCls').value = x.cls; $('sNote').value = [x.school, 'Joined ' + fullDate(ymd())].filter(Boolean).join(', '); $('sStatus').textContent = 'From enquiry: check the details and tap Save student.'; $('sName').scrollIntoView({behavior:'smooth', block:'center'}); }),
      btn('Not interested', () => { x.st = 'lost'; savePlan(); renderOffice(); }));
    else b.append(btn('Open again', () => { x.st = 'follow'; savePlan(); renderOffice(); }));
    b.append(btn('Edit', () => { enqEdit = x.id; renderOffice(); window.scrollTo(0, 0); }), btn('Delete', function(){ if (!UI.sure(this, 'Tap again')) return; plan.enq = plan.enq.filter(y => y.id !== x.id); savePlan(); renderOffice(); }));
    it.append(b); L.append(it);
  });
}
/* ---- 10. EXPENSES & SALARY ---- */
const EXP_CAT = ['Rent', 'Electricity', 'Salary', 'Printing & photocopy', 'Stationery', 'Advertising', 'Internet & phone', 'Furniture & repair', 'Other'];
let expM = null;
function feesIn(m){ return students.flatMap(s => (s.pays || []).map(p => ({s, p}))).filter(x => (x.p.at || '').startsWith(m)); }
/* charts for Income & expenses — plain SVG, no library. Colours: fixed categorical order (top 5 heads, the rest folded into “Other”, grey) */
const EX_C = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac'], EX_OTHER = '#9aa3ae', EX_IN = '#257de0', EX_OUT = '#f47230';
const exMonAdd = (m, d) => { const [y, mo] = m.split('-').map(Number), x = new Date(y, mo - 1 + d, 1); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`; };
function exByHead(ex){
  const by = {}; ex.forEach(x => by[x.cat] = (by[x.cat] || 0) + (+x.amt || 0));
  const all = Object.entries(by).sort((a, b) => b[1] - a[1]), top = all.slice(0, all.length > 6 ? 5 : 6);
  const rest = all.slice(top.length).reduce((t, x) => t + x[1], 0);
  const out = top.map(([k, v], i) => ({k, v, c:i < 5 ? EX_C[i] : EX_OTHER})); if (rest) out.push({k:'Other heads', v:rest, c:EX_OTHER}); return out;
}
function exSix(m){ const out = []; for (let i = 5; i >= 0; i--){ const mm = exMonAdd(m, -i); out.push({m:mm, fin:feesIn(mm).reduce((t, x) => t + (+x.p.amt || 0), 0), out:plan.exp.filter(x => (x.date || '').startsWith(mm)).reduce((t, x) => t + (+x.amt || 0), 0)}); } return out; }
function exDonut(parts, total, print){
  const R = 54, r = 34, cx = 64, cy = 64; let a0 = -Math.PI / 2, s = '';
  const arc = (a, b, c) => { const big = b - a > Math.PI ? 1 : 0, p = (rr, t) => `${(cx + rr * Math.cos(t)).toFixed(2)} ${(cy + rr * Math.sin(t)).toFixed(2)}`;
    return `<path d="M${p(R, a)} A${R} ${R} 0 ${big} 1 ${p(R, b)} L${p(r, b)} A${r} ${r} 0 ${big} 0 ${p(r, a)} Z" fill="${c}" stroke="${print ? '#fff' : 'var(--panel)'}" stroke-width="2"><title></title></path>`; };
  parts.forEach(x => { const a1 = a0 + (x.v / total) * Math.PI * 2; s += parts.length === 1 ? `<circle cx="${cx}" cy="${cy}" r="${(R + r) / 2}" fill="none" stroke="${x.c}" stroke-width="${R - r}"/>` : arc(a0, a1 - 1e-4, x.c).replace('<title></title>', `<title>${escH(x.k)}: ${rs(x.v)}</title>`); a0 = a1; });
  const ink = print ? '#111' : 'currentColor';
  const svg = `<svg viewBox="0 0 128 128" width="128" height="128" role="img" aria-label="Expenses by head">${s}<text x="64" y="61" text-anchor="middle" font-size="10" fill="${ink}" opacity=".7">Total</text><text x="64" y="76" text-anchor="middle" font-size="13" font-weight="700" fill="${ink}">${escH(rs(total))}</text></svg>`;
  const leg = parts.map(x => `<li style="display:flex;gap:6px;align-items:center;padding:2px 0"><i style="background:${x.c};width:10px;height:10px;border-radius:3px;flex:none"></i><span style="flex:1;min-width:0">${escH(x.k)}</span><b style="margin-left:8px;white-space:nowrap">${escH(rs(x.v))}</b><em style="opacity:.7;font-style:normal;min-width:34px;text-align:right">${Math.round(x.v / total * 100)}%</em></li>`).join('');
  return `<div class="exDonut" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">${svg}<ul class="exLeg" style="list-style:none;margin:0;padding:0;flex:1;min-width:200px;font-size:13px">${leg}</ul></div>`;
}
function exBars(six, print){
  const W = 300, H = 150, L = 6, B = 22, T = 14, max = Math.max(1, ...six.flatMap(x => [x.fin, x.out])), gw = (W - L * 2) / six.length, bw = Math.min(16, gw / 2 - 4);
  const y = v => H - B - (v / max) * (H - B - T), ink = print ? '#111' : 'currentColor', grid = print ? '#ddd' : 'var(--line)';
  let s = `<line x1="${L}" x2="${W - L}" y1="${H - B}" y2="${H - B}" stroke="${grid}"/>`;
  const bar = (x, v, c, lab) => { if (!v) return ''; const top = y(v), h = H - B - top, rr = Math.min(4, h); return `<path d="M${x} ${H - B} V${top + rr} Q${x} ${top} ${x + rr} ${top} H${x + bw - rr} Q${x + bw} ${top} ${x + bw} ${top + rr} V${H - B} Z" fill="${c}"><title>${lab}: ${rs(v)}</title></path>`; };
  six.forEach((d, i) => { const cx = L + gw * i + gw / 2, mo = monName(d.m).split(' ')[0].slice(0, 3);
    s += bar(cx - bw - 1, d.fin, EX_IN, `${monName(d.m)} fees`) + bar(cx + 1, d.out, EX_OUT, `${monName(d.m)} expenses`);
    s += `<text x="${cx}" y="${H - 7}" text-anchor="middle" font-size="10" fill="${ink}" opacity="${i === 5 ? 1 : .7}" font-weight="${i === 5 ? 700 : 400}">${escH(mo)}</text>`; });
  const k = (v) => v >= 1e5 ? (v / 1e5).toFixed(1).replace(/\.0$/, '') + 'L' : v >= 1e3 ? Math.round(v / 1e3) + 'k' : String(v);
  s += `<text x="${L}" y="10" font-size="9" fill="${ink}" opacity=".6">max ₹${k(max)}</text>`;
  const leg = `<div class="exLegH" style="display:flex;gap:14px;font-size:12px;margin-top:4px"><span><i style="background:${EX_IN};display:inline-block;width:10px;height:10px;border-radius:3px"></i> Fees received</span><span><i style="background:${EX_OUT};display:inline-block;width:10px;height:10px;border-radius:3px"></i> Expenses</span></div>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:420px;display:block" role="img" aria-label="Fees and expenses, last 6 months">${s}</svg>${leg}`;
}
function ofExp(box){
  expM = expM || ym(); const m = expM;
  const top = el('div', null, 'card'); box.append(top);
  const mon = inpt('month', '', m); mon.id = 'expM'; mon.onchange = () => { expM = mon.value || ym(); renderOffice(); };
  top.append(el('h2', 'Income & expenses'), lbl('Month', mon));
  const fees = feesIn(m), fin = fees.reduce((t, x) => t + (+x.p.amt || 0), 0), ex = plan.exp.filter(x => (x.date || '').startsWith(m)), fout = ex.reduce((t, x) => t + (+x.amt || 0), 0);
  const pm = exMonAdd(m, -1), pin = feesIn(pm).reduce((t, x) => t + (+x.p.amt || 0), 0), pout = plan.exp.filter(x => (x.date || '').startsWith(pm)).reduce((t, x) => t + (+x.amt || 0), 0);
  const vs = (now, before) => { if (!before) return now ? 'first this month' : ''; const d = Math.round((now - before) / before * 100); if (!d) return `same as ${monName(pm).split(' ')[0]}`; return `${d > 0 ? '▲' : '▼'} ${Math.abs(d)}% vs ${monName(pm).split(' ')[0]}`; };
  const net = fin - fout, tl = el('div', null, 'exTiles');
  [['in', 'Fees received', rs(fin), [`${fees.length} payment${fees.length === 1 ? '' : 's'}`, vs(fin, pin)].filter(Boolean).join(' · ')],
   ['out', 'Expenses', rs(fout), [`${ex.length} entr${ex.length === 1 ? 'y' : 'ies'}`, vs(fout, pout)].filter(Boolean).join(' · ')],
   [net >= 0 ? 'net' : 'loss', net >= 0 ? 'Saving' : 'Loss', rs(Math.abs(net)), net >= 0 && fin ? `${Math.round(net / fin * 100)}% of fees kept` : net < 0 ? 'spent more than fees' : monName(m)]].forEach(([k, a, b, c2]) => {
    const x = el('div', null, 'exTile ex-' + k); x.append(el('span', a, 'exL'), el('b', b, 'exV'), el('span', c2, 'exS')); tl.append(x); });
  top.append(tl);
  if (!fees.length && !ex.length) top.append(el('p', `Nothing for ${monName(m)} yet. Fees appear here by themselves when you receive them in Students → Fees. Add rent, salary and other costs below in “Add an expense”.`, 'exEmpty'));
  // where the money went (by head) + last 6 months
  const byCat = exByHead(ex), charts = el('div', null, 'exCharts');
  if (ex.length){ const c = el('div', null, 'exChart'); c.append(el('h3', `Where the money went · ${monName(m)}`)); c.insertAdjacentHTML('beforeend', exDonut(byCat, fout)); charts.append(c); }
  const six = exSix(m);
  if (six.some(x => x.fin || x.out)){ const c = el('div', null, 'exChart'); c.append(el('h3', 'Last 6 months')); c.insertAdjacentHTML('beforeend', exBars(six)); charts.append(c); }
  if (charts.children.length) top.append(charts);
  // fee status: how much of the fees due till today has come in, and who owes the most
  const act = students.filter(s => !s.left && s.fee), st6 = act.map(s => ({s, f:feeState(s)}));
  const dueTill = st6.reduce((t, x) => t + x.f.inst.filter(i => i.due <= ymd()).reduce((a, i) => a + i.amt, 0), 0), pend = st6.reduce((t, x) => t + x.f.pending, 0);
  if (dueTill){
    const got = Math.max(0, dueTill - pend), pc = Math.round(got / dueTill * 100), fs = el('div', null, 'exFee');
    fs.append(el('h3', 'Fee status (all fees due till today)'));
    const bar = el('div', null, 'exProg'); bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', `${pc}% of fees due received`); const fill = el('i'); fill.style.width = pc + '%'; bar.append(fill);
    fs.append(bar, el('p', `${rs(got)} received of ${rs(dueTill)} · ${pc}% · still pending ${rs(pend)}`, 'exS'));
    const top5 = st6.filter(x => x.f.pending > 0).sort((a, b) => b.f.pending - a.f.pending).slice(0, 5);
    if (top5.length){ fs.append(el('p', 'Highest dues', 'exL'));
      top5.forEach(({s, f}) => { const r = el('div', null, 'exDue'); r.append(el('span', `${s.name} · ${s.cls}${s.batch ? ' · ' + s.batch : ''}`, 'grow'), el('b', rs(f.pending)));
        if (phoneOf(s)) r.append(btn('Remind', () => sendRemind(s, 'wa'), 'small'));
        fs.append(r); }); }
    else fs.append(el('p', 'Nobody has pending fees. 🎉', 'exS'));
    top.append(fs);
  }
  top.append(btn('Print monthly statement', () => {
    const tr = (a, b, c2, d) => `<tr><td>${a}</td><td style="text-align:left">${b}</td><td style="text-align:left">${c2}</td><td style="text-align:right">${d}</td></tr>`;
    printReport(`<div class="rc-head">${S.logo ? `<img src="${safeImg(S.logo.data)}" alt="">` : ''}<div><b>${escH(S.inst || '')}</b><div>${escH(S.line2 || '')}</div></div></div><h1>Income &amp; expenses – ${monName(m)}</h1>
      <h2>Summary</h2><table class="rc-t"><tr><th>Fees received</th><th>Expenses</th><th>${fin - fout >= 0 ? 'Saving' : 'Loss'}</th></tr><tr><td>${rs(fin)}</td><td>${rs(fout)}</td><td><b>${rs(Math.abs(fin - fout))}</b></td></tr></table>
      ${ex.length || six.some(x => x.fin || x.out) ? `<h2>Charts</h2><div style="display:flex;gap:18px;flex-wrap:wrap;align-items:flex-start">${ex.length ? `<div style="flex:1;min-width:240px"><b>Where the money went</b>${exDonut(byCat, fout, true)}</div>` : ''}<div style="flex:1;min-width:260px"><b>Last 6 months</b>${exBars(six, true)}</div></div>` : ''}
      <h2>Expenses</h2><table class="rc-t"><tr><th>Date</th><th>Head</th><th>Detail</th><th>Amount</th></tr>${ex.sort((a, b) => a.date.localeCompare(b.date)).map(x => tr(fullDate(x.date), escH(x.cat), escH([x.to, x.note].filter(Boolean).join(' – ')), rs(x.amt))).join('')}<tr><td></td><td></td><td style="text-align:right"><b>Total</b></td><td style="text-align:right"><b>${rs(fout)}</b></td></tr></table>
      <h2>Fees received</h2><table class="rc-t"><tr><th>Date</th><th>Student</th><th>Mode</th><th>Amount</th></tr>${fees.sort((a, b) => a.p.at.localeCompare(b.p.at)).map(x => tr(fullDate(x.p.at), escH(x.s.name + ' (' + x.s.cls + ')'), escH(x.p.mode || ''), rs(x.p.amt))).join('')}<tr><td></td><td></td><td style="text-align:right"><b>Total</b></td><td style="text-align:right"><b>${rs(fin)}</b></td></tr></table>`, `Accounts-${m}`);
  }));
  // add expense
  const a = el('div', null, 'card'); box.append(a); a.append(el('h2', 'Add an expense'));
  const f = {date:inpt('date', '', m === ym() ? ymd() : m + '-01'), cat:el('select'), amt:inpt('number', '₹'), to:inpt('text', 'Paid to (optional)'), note:inpt('text', 'Note (optional)')};
  EXP_CAT.forEach(x => f.cat.append(el('option', x))); f.amt.inputMode = 'numeric'; Object.entries(f).forEach(([k, x]) => x.id = 'exp_' + k);
  const row = el('div', null, 'row'); row.append(lbl('Date', f.date), lbl('Head', f.cat), lbl('Amount', f.amt), lbl('Paid to', f.to)); a.append(row, lbl('Note', f.note));
  const st = el('p', null, 'status');
  a.append(btn('Save expense', () => { const amt = +f.amt.value; if (!(amt > 0)) return (st.textContent = 'Type the amount.'); if (!f.date.value) return (st.textContent = 'Pick the date.'); plan.exp.unshift({id:uid(), date:f.date.value, cat:f.cat.value, amt, to:f.to.value.trim(), note:f.note.value.trim()}); savePlan(); expM = f.date.value.slice(0, 7); renderOffice(); }, 'main full'), st);
  // staff & salary
  const sf = el('div', null, 'card'); box.append(sf); sf.append(el('h2', `Teachers & staff salary – ${monName(m)}`));
  if (!plan.staff.length) sf.append(el('p', 'Add your teachers and staff once. Then pay salary each month with one tap; it is saved as an expense.', 'hint'));
  plan.staff.filter(x => !x.left).forEach(x => {
    const paid = plan.exp.filter(e => e.staff === x.id && e.mon === m), amt = paid.reduce((t, e) => t + e.amt, 0), it = el('div', null, 'today');
    it.append(el('span', `${x.name}${x.role ? ' · ' + x.role : ''} · ${rs(x.sal)}/month${paid.length ? ` · paid ${rs(amt)} ✓` : ' · not paid'}`, 'grow'));
    if (!paid.length || amt < x.sal) it.append(btn(paid.length ? 'Pay rest' : 'Pay salary', () => { plan.exp.unshift({id:uid(), date:m === ym() ? ymd() : m + '-28', cat:'Salary', amt:Math.max(0, x.sal - amt), to:x.name, note:'Salary ' + monName(m), staff:x.id, mon:m}); savePlan(); renderOffice(); }, 'main small'));
    it.append(btn('Remove', function(){ if (!UI.sure(this, 'Tap again')) return; x.left = 1; savePlan(); renderOffice(); }));
    sf.append(it);
  });
  const sr = el('div', null, 'row'), sn = inpt('text', 'Name'), sro = inpt('text', 'e.g. Physics teacher, Peon'), ss = inpt('number', 'Monthly salary ₹'); sn.id = 'stf_n'; sro.id = 'stf_r'; ss.id = 'stf_s';
  sr.append(lbl('Name', sn), lbl('Role', sro), lbl('Salary / month', ss)); sf.append(sr, btn('Add staff', () => { if (!sn.value.trim() || !(+ss.value > 0)) return; plan.staff.push({id:uid(), name:sn.value.trim(), role:sro.value.trim(), sal:+ss.value}); savePlan(); renderOffice(); }));
  // list
  const L = el('div', null, 'card'); box.append(L); L.append(el('h2', `Expenses in ${monName(m)}`));
  if (!ex.length) L.append(el('p', 'No expenses this month.', 'hint'));
  ex.forEach(x => { const it = el('div', null, 'today'); it.append(el('span', `${fullDate(x.date)} · ${x.cat}${x.to ? ' · ' + x.to : ''}${x.note ? ' · ' + x.note : ''}`, 'grow'), el('b', rs(x.amt)), btn('Delete', function(){ if (!UI.sure(this, 'Tap again')) return; plan.exp = plan.exp.filter(y => y.id !== x.id); savePlan(); renderOffice(); })); L.append(it); });
}

/* ---- 7. DOUBT BOX (teacher side) ---- */
let doubts = null, doubtAt = 0, doubtShow = 'open';
async function fetchDoubts(){
  if (!(fbS.cfg && fbUser && isStaff())) return null;
  const q = await retry(() => withTO(firebase.firestore().collection('doubts').where('t', '==', fbUser.uid).get(), 20000), {tries:3});
  // sent by students: treat as outside content — plain text only, real pictures only
  doubts = q.docs.map(d => { const x = d.data() || {}; return {id:d.id, ...x, text:cleanText(x.text, 2000), name:cleanText(x.name, 100), cls:cleanText(x.cls, 10), batch:cleanText(x.batch, 50), roll:cleanText(x.roll, 30), img:safeImg(x.img), ansImg:safeImg(x.ansImg), at:+x.at || 0}; }).sort((a, b) => (!!a.ans - !!b.ans) || b.at - a.at); doubtAt = Date.now(); return doubts;
}
function ofDoubt(box){
  const c = el('div', null, 'card'); box.append(c); c.append(el('h2', 'Doubt box'));
  if (!(fbS.cfg && fbUser && isStaff())){ c.append(el('p', 'Students send doubts from the student page. To see them, turn on cloud backup and log in: Settings → Cloud backup (Firebase).', 'hint')); return; }
  const st = el('p', 'Loading…', 'status'), list = el('div', null, 'list'), seg = el('div', null, 'seg');
  [['open','Waiting'],['done','Answered'],['all','All']].forEach(([k, t]) => seg.append(Object.assign(btn(t, () => { doubtShow = k; draw(); }), {style:'flex:1 0 30%'})));
  c.append(seg, st, list, btn('↻ Refresh', () => load()));
  const draw = () => {
    [...seg.children].forEach((b, i) => b.classList.toggle('on', ['open','done','all'][i] === doubtShow)); list.textContent = '';
    const rows = (doubts || []).filter(x => doubtShow === 'all' || (doubtShow === 'open' ? !x.ans : !!x.ans));
    st.textContent = `${(doubts || []).filter(x => !x.ans).length} waiting · ${(doubts || []).filter(x => x.ans).length} answered`;
    if (!rows.length) list.append(el('p', 'Nothing here.', 'hint'));
    rows.forEach(x => {
      const it = el('div', null, 'item'), s = students.find(y => y.id === x.sid);
      it.append(el('div', null)); it.firstChild.append(el('span', x.ans ? 'Answered ✓' : 'Waiting', 'badge' + (x.ans ? '' : ' d')), el('b', ` ${x.name || (s && s.name) || 'Student'}`), document.createTextNode(` · Class ${x.cls}${x.batch ? ' ' + x.batch : ''} · Roll ${x.roll || '-'} · ${new Date(x.at).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'})}`));
      const q = el('div', x.text); q.style.cssText = 'white-space:pre-wrap;margin:6px 0;font-weight:600'; it.append(q);
      if (safeImg(x.img)){ const im = new Image(); im.src = safeImg(x.img); im.alt = 'Photo from student'; im.style.cssText = 'max-width:100%;max-height:320px;border-radius:8px;cursor:zoom-in'; im.onclick = () => { const w = window.open(); if (!w) return; const big = w.document.createElement('img'); big.src = safeImg(x.img); big.style.maxWidth = '100%'; big.alt = 'Photo from student'; w.document.body.append(big); }; it.append(im); }
      const ta = el('textarea'); ta.value = x.ans || ''; ta.placeholder = 'Write the answer / hint'; ta.style.minHeight = '70px'; ta.style.marginTop = '6px'; it.append(ta);
      let aImg = x.ansImg || null; const prev = new Image(); prev.alt = 'Answer photo'; prev.style.cssText = 'max-width:100%;max-height:220px;margin-top:6px;border-radius:6px'; if (aImg) prev.src = aImg; else prev.classList.add('hide');
      const fl = el('label', '📷 Add photo of solution', 'btnfile'), fi = el('input'); fi.type = 'file'; fi.accept = 'image/*'; fl.prepend(fi);
      fi.onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const r = await readImage(f, 1100, 0.6); aImg = r.data.length > 700000 ? (await readImage(f, 800, 0.5)).data : r.data; prev.src = aImg; prev.classList.remove('hide'); } catch(err) {} };
      const b = el('div', null, 'b'); const say = el('span', '', 'hint');
      b.append(fl, btn(x.ans ? 'Update answer' : 'Send answer', async () => {
        const a = ta.value.trim(); if (!a && !aImg) return (say.textContent = 'Write the answer first.'); say.textContent = 'Saving…';
        try { const up = {ans:a || '(see photo)', ansAt:Date.now()}; if (aImg) up.ansImg = aImg; await retry(() => withTO(firebase.firestore().collection('doubts').doc(x.id).update(up), 30000), {tries:3}); Object.assign(x, up); say.textContent = 'Sent ✓ The student sees it on the student page.'; draw(); }
        catch(e) { say.textContent = spErr(e); }
      }, 'main small'));
      const ph = s ? phoneOf(s) : ''; if (ph) b.append(btn('WhatsApp the student', () => window.open(waUrl(ph, `Dear ${x.name || (s && s.name)}, your doubt is answered. Open the student page to see it: ${stuLink()}`), '_blank')));
      b.append(btn('Delete', async function(){ if (!UI.sure(this, 'Tap again to delete')) return; try { await retry(() => withTO(firebase.firestore().collection('doubts').doc(x.id).delete(), 20000), {tries:3}); doubts = doubts.filter(y => y.id !== x.id); draw(); } catch(e) { say.textContent = spErr(e); } }), say);
      it.append(prev, b); list.append(it);
    });
  };
  const load = async () => { st.textContent = 'Loading…'; try { await fetchDoubts(); draw(); } catch(e) { st.textContent = spErr(e); } };
  if (doubts && Date.now() - doubtAt < 60000) draw(); else load();
}
/* ---- 3. MISTAKE PRACTICE SHEETS ---- */
function paperQsOf(r){ // questions of a result in the same order as r.qs
  const rec = r.paperId && papers.find(p => p.id === r.paperId); if (!rec || !rec.paper) return null;
  const pp = restorePaper(rec.paper).p; return pp.sets[0].sections.flatMap(sec => sec.qs.map(q => ({q, marks:sec.marks, sec:sec.key})));
}
function similarFor(q, sec, avoid){
  const pool = bank.filter(b => b.cls === q.cls && b.sec === sec && okSt(b) && !avoid.has(b.id) && b.id !== q.id);
  const sc = b => (b.ch === q.ch ? 0 : 100) + (q.tp && b.tp === q.tp ? -5 : 0) + ((b.diff || 'Medium') === (q.diff || 'Medium') ? 0 : 3) + Math.min(b.used || 0, 5) + Math.random();
  return pool.filter(b => b.ch === q.ch).sort((a, b) => sc(a) - sc(b))[0] || null;
}
function sheetHtml(title, sub, wrongs, extra, withAns){
  const qh = (q, n, m) => `<div class="ms-q"><b>${n}.</b> ${mh(qText(q))}${m ? ` <i>[${m}]</i>` : ''}${q.img ? `<div><img src="${safeImg(q.img.data)}" style="max-width:${Math.min(100, (q.img.size || 6) * 9)}%" alt=""></div>` : ''}${q.options ? `<div class="ms-o">${q.options.map((o, i) => `<span>(${'abcd'[i]}) ${mh(o)}</span>`).join('')}</div>` : ''}</div>`;
  let n = 0; const all = [...wrongs, ...extra.map(q => ({q, marks:0}))];
  return `<div class="ms"><div class="rc-head">${S.logo ? `<img src="${safeImg(S.logo.data)}" alt="">` : ''}<div><b>${escH(S.inst || '')}</b><div>${escH(S.line2 || '')}</div><div>${escH(S.teacher || '')}</div></div></div>
    <h1>${escH(title)}</h1><p style="text-align:center;margin:0 0 2mm">${escH(sub)}</p>
    ${wrongs.length ? `<h2>A. Questions you got wrong – solve them again</h2>${wrongs.map(x => qh(x.q, ++n, x.marks)).join('')}` : ''}
    ${extra.length ? `<h2>B. Practice – similar questions</h2>${extra.map(q => qh(q, ++n)).join('')}` : ''}
    ${withAns ? `<h2>Answers</h2><p class="ms-a">${all.map((x, i) => `<b>${i + 1}.</b> ${mh(keyAns(x.q))}`).join(' &nbsp; ')}</p>` : ''}</div>`;
}
const MS_CSS = `<style>.ms{page-break-after:always;break-after:page}.ms:last-child{page-break-after:auto}.ms-q{margin:2mm 0 3mm;break-inside:avoid}.ms-q i{color:#555;font-size:9pt}.ms-o{display:grid;grid-template-columns:1fr 1fr;gap:1mm 6mm;margin:1mm 0 0 5mm}.ms-a{font-size:9.5pt;line-height:1.7}</style>`;
function ofMist(box){
  const c = el('div', null, 'card'); box.append(c); c.append(el('h2', 'Mistake practice sheets'));
  c.append(el('p', 'For a test made in this app: each student gets a sheet with the questions they got wrong, plus a similar question from your bank for each one. Needs question-wise marks (online tests fill them automatically).', 'hint'));
  const rs0 = results.filter(r => r.mode === 'qw' && r.paperId && (r.qs || []).length).sort((a, b) => (b.date || 0) - (a.date || 0));
  if (!rs0.length){ c.append(el('p', 'No test with question-wise marks yet. Use “question-wise” in Enter marks, or take an online test.', 'hint')); return; }
  const sel = el('select'); sel.id = 'msRes'; rs0.forEach(r => { const o = el('option', `${r.name} · Class ${r.cls}${r.batch ? ' · ' + r.batch : ''} · ${r.dateText || ''}`); o.value = r.id; sel.append(o); });
  const extra = el('select'); extra.id = 'msEx'; [['1','1 similar question for each mistake'],['0','No extra questions'],['2','2 similar questions for each mistake']].forEach(([v, t]) => { const o = el('option', t); o.value = v; extra.append(o); });
  c.append(lbl('Test', sel), lbl('Practice questions', extra));
  const ansL = el('label', null, 'chk'), ans = inpt('checkbox'); ans.checked = true; ansL.append(ans, document.createTextNode(' Print answers at the end of each sheet')); c.append(ansL);
  const info = el('div', null, 'list'), st = el('p', null, 'status'), bar = el('div', null, 'bar'); c.append(bar, st, info);
  const data = () => {
    const r = results.find(x => x.id === sel.value), qs = paperQsOf(r); if (!qs) return {r, err:'The paper of this test is not in My papers any more.'};
    const stu = students.filter(s => s.cls === r.cls && (!r.batch || s.batch === r.batch) && r.marks[s.id] && !r.marks[s.id].ab && Array.isArray(r.marks[s.id].q));
    const per = stu.map(s => ({s, wrong:r.qs.map((qq, k) => ({k, qq})).filter(({k, qq}) => { const g = r.marks[s.id].q[k]; return g != null && g !== '' && +g < qq.max; }).map(({k}) => qs[k]).filter(Boolean)}));
    const miss = r.qs.map((qq, k) => { const got = stu.map(s => r.marks[s.id].q[k]).filter(g => g != null && g !== ''); return {k, x:qs[k], p:got.length ? got.reduce((t, g) => t + +g, 0) / (got.length * qq.max) * 100 : null}; }).filter(m => m.x && m.p != null && m.p < 60).sort((a, b) => a.p - b.p);
    return {r, qs, per, miss};
  };
  const draw = () => { info.textContent = ''; const d = data(); if (d.err) return (st.textContent = d.err); st.textContent = '';
    info.append(el('p', `${d.per.length} students · most missed: ${d.miss.slice(0, 5).map(m => 'Q' + (m.k + 1) + ` (${Math.round(m.p)}%)`).join(', ') || 'none'}`, 'hint'));
    d.per.forEach(x => { const it = el('div', null, 'today'); it.append(el('span', `${x.s.name} · ${x.wrong.length ? x.wrong.length + ' mistake' + (x.wrong.length > 1 ? 's' : '') : 'no mistakes 🎉'}`, 'grow')); if (x.wrong.length) it.append(btn('Print', () => print([x]))); info.append(it); });
  };
  const build = x => { const avoid = new Set(data().qs.map(y => y.q.id)), ex = []; const k = +extra.value; x.wrong.forEach(w => { for (let i = 0; i < k; i++){ const b = similarFor(w.q, w.sec, avoid); if (b){ avoid.add(b.id); ex.push(b); } } }); return ex; };
  const print = list => { const d = data(); const L = list.filter(x => x.wrong.length); if (!L.length) return (st.textContent = 'No mistakes to practise 🎉');
    printReport(MS_CSS + L.map(x => sheetHtml('Mistake Practice Sheet', `${x.s.name} · Class ${x.s.cls}${x.s.batch ? ' ' + x.s.batch : ''} · ${d.r.name}`, x.wrong, build(x), ans.checked)).join(''), `Mistake-practice-${d.r.name.replace(/[^\w]+/g, '-')}`); };
  bar.append(btn('Print sheets for all students', () => print(data().per), 'main'),
    btn('One sheet for the class (most missed)', () => { const d = data(); if (!d.miss.length) return (st.textContent = 'No question was below 60% in the class 🎉'); const w = d.miss.map(m => m.x), x = {wrong:w}; printReport(MS_CSS + sheetHtml('Remedial Worksheet', `Class ${d.r.cls}${d.r.batch ? ' ' + d.r.batch : ''} · ${d.r.name} · most missed questions`, w, build(x), ans.checked), `Remedial-${d.r.name.replace(/[^\w]+/g, '-')}`); }));
  sel.onchange = draw; draw();
}

/* ---------- PHOTO / SCANNED PDF -> TEXT (text recognition, loaded from the internet when first used) ---------- */
let tessLib = null;
function loadTess(){ return Dep.load('ocr').then(() => (tessLib = window.Tesseract)); }
// clean the usual mistakes of text recognition in maths papers
function ocrFix(t){
  return t.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/—/g, '-').replace(/(^|[^(\w])([a-dA-D])\)/gm, '$1($2)').replace(/\(\s*([a-dA-D])\s*\)/g, '($1)').replace(/^\s*Q\s*\.?\s*(\d+)/gim, '$1.').replace(/^(\d+)\s*[,)]\s/gm, '$1. ').replace(/[ \t]+/g, ' ');
}
async function ocrImages(srcs, ps){
  const T = await loadTess(); const w = await retry(() => T.createWorker('eng'), {tries:2, delay:2000}); const pages = [];
  try { for (let i = 0; i < srcs.length; i++){ ps(`Reading text from page ${i + 1} of ${srcs.length}… (about 10–20 seconds a page)`); const r = await w.recognize(srcs[i]); pages.push(ocrFix(r.data.text || '').split('\n').map(l => l.trim()).filter(Boolean)); } }
  finally { try { await w.terminate(); } catch(e) {} }
  return pages;
}
async function ocrToReview(srcs, ps, note){
  try {
    const pages = await ocrImages(srcs, ps), lines = dropRepeats(pages);
    if (lines.join('').replace(/\s/g, '').length < 20) return ps('Could not read any text. Take a clearer, straight photo in good light.');
    review = parsePdfLines(lines); reviewSrc = 'pdf';
    if (!review.length) return ps('Text was read, but no numbered questions were found. Questions should start with 1. 2. 3. or Q1, Q2.');
    { const keys = new Set(bank.map(q => norm(q.q))); review.forEach(r => { if (keys.has(norm(r.q))){ r.dup = true; r.keep = false; } }); }
    ps(`Found ${review.length} questions${note || ''}. Text from photos can have mistakes: read each one, fix formulas, then save.`); showReview();
  } catch(err) { Err.log(err, 'photo to text'); ps(err && (err.code === 'dep' || Err.isNet(err)) ? Err.text(err) + (err.code === 'dep' ? '' : ' (The text reader also downloads its language file the first time.)') : 'Could not read the photo. Try a clearer photo.'); }
}
for (const id of ['pPhoto', 'pCam']) $(id).onchange = async e => {
  const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
  if (!$('pCh').value.trim()) $('pCh').value = 'Photo questions ' + ymd();
  if (aiOn()) return aiImportImages(fs, t => $('pStatus').textContent = t);
  ocrToReview(fs, t => $('pStatus').textContent = t);
};
$('fOcr').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const st = t => $('fOcrSt').textContent = t;
  try {
    const pages = await ocrImages([f], st); let t = pages[0].join('\n');
    const m = t.match(/\(a\)([\s\S]*?)\(b\)([\s\S]*?)\(c\)([\s\S]*?)\(d\)([\s\S]*)$/i);
    if (m && $('fSec').value === 'A'){ t = t.slice(0, m.index).trim(); [1,2,3,4].forEach(i => $('fO' + (i - 1)).value = m[i].replace(/\s+/g, ' ').trim()); }
    $('fQ').value = t.replace(/^\s*\d+\s*[.)]\s*/, '').trim(); $('fQ').dispatchEvent(new Event('input')); $('fChk').checked = false;
    st('Done. Check the text and fix formulas before saving.');
  } catch(err) { st(err && err.message === 'net' ? 'Could not load the text reader. Connect to the internet and try again.' : 'Could not read the photo.'); }
};
function showReview(){
  $('reviewCard').classList.remove('hide'); $('doneCard').classList.add('hide');
  const cnt = {}; review.forEach(r => cnt[r.sec] = (cnt[r.sec] || 0) + 1);
  { const pool = bank.filter(x => x.st !== 'archived'); review.forEach((r, i) => { delete r.sim; if (r.dup) return; const m = findSimilar(r, pool.concat(review.slice(0, i).filter(x => !x.dup))); if (m) r.sim = `${m.q.ch ? m.q.ch + ': ' : ''}${shortQ(m.q.q)} (${simWhy(m.sc)})`; }); }
  const nd = review.filter(r => r.dup).length, ns = review.filter(r => r.sim).length;
  $('reviewTitle').textContent = `Check ${review.length} questions · ` + Object.keys(cnt).sort().map(k => `${k}: ${cnt[k]}`).join(', ') + (nd ? ` · ${nd} already in bank (unticked)` : '') + (ns ? ` · ${ns} look similar to others (check them)` : '');
  const list = $('rList'); list.textContent = '';
  review.forEach((r, i) => {
    const it = el('div', null, 'item');
    const top = el('div', null, 'b'); top.style.alignItems = 'center';
    const keep = el('input'); keep.type = 'checkbox'; keep.checked = r.keep; keep.setAttribute('aria-label', 'Include question ' + (i+1)); keep.onchange = () => { r.keep = keep.checked; it.style.opacity = r.keep ? 1 : .45; };
    const sel = el('select'); sel.style.width = 'auto'; sel.style.minHeight = '38px';
    Object.keys(TYPES).forEach(k => { const o = el('option', `${k} · ${TYPES[k][1]}`); o.value = k; sel.append(o); }); sel.value = r.sec;
    sel.onchange = () => { r.sec = sel.value; if (r.sec === 'A' && !r.options){ r.options = ['','','','']; r.correct = -1; } showReview(); };
    top.append(keep, el('b', `Q${i+1}`), sel); if (r.ch) top.append(el('span', r.ch, 'tag')); if (r.tp) top.append(el('span', r.tp, 'tag')); if (r.page) top.append(el('span', 'page ' + r.page, 'tag')); if (r.dup) top.append(el('span', 'Already in bank', 'dup')); it.append(top);
    if (r.oos){ const od = el('div', '⚠ May be out of syllabus: ' + r.oos + ' – untick it if it is, or keep it (it is saved as Draft).', 'rvwarn'); od.classList.add('warnTx'); it.append(od); }
    if (r.src){ const d = el('details'); d.open = true; d.append(el('summary', '📄 Original from the PDF / photo', 'hint')); const im = new Image(); im.src = r.src; im.alt = 'Original'; im.style.cssText = 'max-width:100%;display:block;margin:4px 0;border:1px solid var(--on-navy-soft);border-radius:6px'; d.append(im); it.append(d); } if (r.sim){ const sd = el('div', 'Similar to: ' + r.sim, 'tag'); sd.style.color = '#a06800'; it.append(sd); }
    const ta = el('textarea'); ta.value = r.q; ta.style.minHeight = '70px'; ta.setAttribute('aria-label', 'Question text'); it.append(ta);
    if (r.img){ const im = new Image(); im.src = r.img.data; im.alt = 'Figure from the file'; im.style.cssText = 'max-width:60%;display:block;margin:6px 0'; const rm = el('button', 'Remove picture', 'small'); rm.onclick = () => { delete r.img; showReview(); }; it.append(im, rm); }
    const pv = el('div', null, 'rvpv'), warn = el('div', null, 'rvwarn'); let tmr = null;
    const refresh = () => { const errs = [r.q, ...(r.options || []), r.answer, r.solution].flatMap(mathErrs), iw = importWarns(r); r.mathBad = errs.length > 0 || iw.length > 0; warn.textContent = (errs.length ? '✗ Formula problem: ' + [...new Set(errs)].join('; ') + '. Fix the text above (formulas go between $ signs). ' : '') + (iw.length ? '✗ Check: ' + iw.join('; ') + '.' : ''); warn.classList.toggle('hide', !r.mathBad);
      Safe.set(pv, mh(r.q) + (r.sec === 'A' && r.options ? '<div>' + r.options.map((o, j) => `(${'abcd'[j]}) ${mh(o || '')}`).join('&nbsp;&nbsp; ') + '</div>' : '')); };
    ta.oninput = () => { r.q = ta.value; clearTimeout(tmr); tmr = setTimeout(refresh, 400); };
    if (r.sec === 'A'){
      if (!r.options) { r.options = ['','','','']; r.correct = -1; }
      const g = el('div', null, 'row');
      r.options.forEach((o, j) => { const inp = el('input'); inp.type = 'text'; inp.value = o; inp.placeholder = `(${'abcd'[j]})`; inp.setAttribute('aria-label', 'Option ' + 'abcd'[j]); inp.oninput = () => { r.options[j] = inp.value; clearTimeout(tmr); tmr = setTimeout(refresh, 400); }; g.append(inp); });
      it.append(g);
      const c = el('select'); c.setAttribute('aria-label', 'Correct option'); c.style.marginTop = '6px';
      [['-1','Correct option: not known'],['0','Correct: (a)'],['1','Correct: (b)'],['2','Correct: (c)'],['3','Correct: (d)']].forEach(([v,t]) => { const o = el('option', t); o.value = v; c.append(o); });
      c.value = String(r.correct ?? -1); const nk = el('div', '⚠ Correct option not known – it will be saved as Draft until you set it.', 'rvwarn'); nk.classList.toggle('hide', (r.correct ?? -1) >= 0);
      c.onchange = () => { r.correct = +c.value; nk.classList.toggle('hide', r.correct >= 0); }; it.append(c, nk);
    } else {
      const a = el('input'); a.type = 'text'; a.value = r.answer; a.placeholder = 'Answer (optional)'; a.setAttribute('aria-label', 'Answer'); a.style.marginTop = '6px'; a.oninput = () => r.answer = a.value; it.append(a);
    }
    if (r.solution){ const sl = el('textarea'); sl.value = r.solution; sl.style.minHeight = '50px'; sl.placeholder = 'Solution'; sl.setAttribute('aria-label', 'Solution'); sl.oninput = () => { r.solution = sl.value; clearTimeout(tmr); tmr = setTimeout(refresh, 400); }; it.append(sl); }
    it.append(pv, warn); refresh();
    it.style.opacity = r.keep ? 1 : .45; list.append(it);
  });
  const nb = review.filter(r => r.keep && r.mathBad).length, nk = review.filter(r => r.keep && r.sec === 'A' && !(r.correct >= 0)).length;
  if (nb || nk) $('reviewTitle').textContent += ` · ${nb ? nb + ' formula problem' + (nb > 1 ? 's' : '') : ''}${nb && nk ? ', ' : ''}${nk ? nk + ' MCQ answer' + (nk > 1 ? 's' : '') + ' unknown' : ''}`;
  delete $('rSave').dataset.sure; delete $('rSave2').dataset.sure; $('rSave').textContent = $('rSave2').textContent = 'Save to bank';
  $('reviewCard').scrollIntoView({behavior:'smooth'});
}
function saveReview(ev){
  const P = reviewSrc === 'paste' ? 'b' : 'p', ch = $(P + 'Ch').value.trim(), cls = $(P + 'Cls').value;
  const kept = review.filter(r => r.keep && r.q.trim()), nb = kept.filter(r => r.mathBad).length;
  const btn = ev && ev.target; if (nb && btn && !btn.dataset.sure){ btn.dataset.sure = 1; btn.textContent = `${nb} with formula problems will be saved as Draft – tap again`; return; }
  if (!ch && review.some(r => r.keep && !r.ch)){ $(P + 'Status').textContent = 'Type a chapter / name first.'; $(P + 'Ch').scrollIntoView({behavior:'smooth', block:'center'}); return; }
  let n = 0, noKey = 0, drafts = 0, skipped = 0; const savedIds = [];
  kept.forEach(r => {
    const item = {id:uid(), cls, ch:r.ch || ch, sec:r.sec, diff:r.diff || 'Medium', marks:SEC_MARKS[r.sec], q:r.q.trim(), answer:(r.answer || '').trim(), solution:(r.solution || '').trim()};
    if ($(P + 'Fd').value) item.fd = $(P + 'Fd').value; if ($(P + 'Yr').value.trim()) item.yr = $(P + 'Yr').value.trim();
    const tp = r.tp || $(P + 'Tp').value.trim(); if (tp) item.tp = tp; if (r.stp) item.stp = r.stp; if (r.tags && r.tags.length) item.tags = r.tags; if (r.ty) item.ty = r.ty; if (r.pb) item.pb = r.pb; if ($(P + 'St').value !== 'approved') item.st = $(P + 'St').value;
    if (r.img) item.img = r.img;
    if (r.sec === 'A'){
      const opts = (r.options || []).map(o => (o || '').trim());
      if (opts.length !== 4 || opts.some(o => !o)){ skipped++; return; }
      item.options = opts; item.ar = !!r.ar; item.correct = r.correct >= 0 ? r.correct : 0; item.answer = ''; if (!(r.correct >= 0)){ noKey++; item.st = 'draft'; }
    }
    if (r.mathBad || r.oos) item.st = 'draft';
    if (r.oos) item.tags = [...new Set([...(item.tags || []), 'Syllabus?'])];
    if (item.st === 'draft') drafts++;
    if (!Valid.question(item)){ skipped++; return; }   // imported text: control characters removed, lengths limited, picture checked
    bank.push(item); n++; savedIds.push(item.id);
  });
  saveBank(); const review0 = review; review = []; if (reviewSrc === 'paste'){ $('bText').value = ''; $('bStatus').textContent = ''; }
  $('reviewCard').classList.add('hide'); $('doneCard').classList.remove('hide');
  const chList = [...new Set(review0.filter(r => r.keep).map(r => r.ch || ch))];
  $('doneText').textContent = `${n} questions saved to ${chList.length > 1 ? chList.length + ' chapters' : '“' + chList[0] + '”'} (Class ${cls}).` + (drafts ? ` ${drafts} saved as Draft (${noKey ? noKey + ' MCQ answer' + (noKey > 1 ? 's' : '') + ' unknown' : ''}${noKey && drafts > noKey ? ', ' : ''}${drafts > noKey ? 'formula / syllabus checks' : ''}): open them in the Question bank, fix and approve.` : '') + (skipped ? ` ${skipped} MCQ(s) without 4 options were skipped.` : '');
  $('makeOnlyThese').onclick = () => {
    const ok = savedIds.filter(id => { const q = bank.find(x => x.id === id); return q && okSt(q); });
    if (!ok.length) return ($('doneText').textContent += ' None of these are approved yet (Drafts are never used). Fix them in the Question bank first.');
    S.cls = cls; S.chapters = chList; S.pick = 'choose'; S.chosen = ok; paper = null; saveS(); mkNextStep = 2; document.querySelector('#nav [data-p=make]').click();
    status(`${ok.length} questions from the file are ticked. Tap Next, then “Preview paper”.`);
  };
  $('makeFromPdf').onclick = () => { S.cls = cls; S.chapters = chList; saveS(); document.querySelector('#nav [data-p=make]').click(); setTimeout(() => $('preset').scrollIntoView({behavior:'smooth', block:'center'}), 50); };
  $('pStatus').textContent = ''; renderList(); $('doneCard').scrollIntoView({behavior:'smooth'});
}
$('rSave').onclick = saveReview; $('rSave2').onclick = saveReview;
$('rCancel').onclick = () => { review = []; $('reviewCard').classList.add('hide'); $('pStatus').textContent = ''; };
$('pCls').onchange = () => { $('fCls').value = $('pCls').value; fillChapList(); };
window.__kcc.parsePdfLines = parsePdfLines; window.__kcc.pageLines = pageLines; window.__kcc.dropRepeats = dropRepeats;

loadData().then(async () => { await aiKeyMove(); await bkPassLoad(); await conflictsLoad(); renderFail(); $('bkNotify').checked = !!S.bkNotify; try { snaps = await loadSnaps(); } catch(e) { snaps = []; } setTimeout(() => { autoSnap(); backupDueCheck(); }, 1500); if (fbS.cfg) fbInit().catch(e => fbMsg(fbErr(e), true)); $('ntBar').append(makeMathBar()); fillFolderSelects(); fillChapList(); renderFormTags(); mcqShow(); fillMake(); renderHome(); });
KCCAPP.mods.push("office");
