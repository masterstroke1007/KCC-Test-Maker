/* KCC Teacher Pro · module “dash” — Dashboard (Home): profile, 6 key numbers, recent activities, upcoming tests, fee summary, performance graph
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v71. */
/* ---------- DASHBOARD (Home): only what matters today ----------
   Profile · 6 key numbers (students, today's attendance, pending fees, upcoming tests, tests conducted, average performance)
   · Recent activities · Upcoming tests · Fee collection · Student performance graph.
   Everything else (quick actions, question bank table…) stays in its own screen. Every number is worked out from the data
   already in the app (Store), so nothing extra has to be typed. Each card opens the screen where that work is done. */
const D = {
  pct: (a, b) => b ? Math.round(a * 100 / b) : null,
  day: v => { const d = typeof v === 'number' ? new Date(v) : new Date(String(v).length <= 10 ? v + 'T12:00' : v); return isNaN(d) ? null : d; },
  when(v){ const d = D.day(v); if (!d) return ''; const t = ymd(), y = ymd(Date.now() - 864e5), tm = ymd(Date.now() + 864e5), k = ymd(d.getTime()); return k === t ? 'Today' : k === y ? 'Yesterday' : k === tm ? 'Tomorrow' : d.toLocaleDateString('en-IN', {day:'numeric', month:'short'}); },
  active: () => students.filter(s => !s.left),
  open(page, tab, after){ if (tab) stTab = tab; go(page); if (after) setTimeout(after, 80); }
};
// average % of one test (students who were absent or have no marks are left out)
function resAvg(r){
  if (!r || !(+r.max > 0)) return null;
  const v = Object.values(r.marks || {}).filter(m => m && !m.ab).map(m => calcTotal(m, r)).filter(x => x != null && x !== '' && !isNaN(+x)).map(Number);
  return v.length ? {avg:v.reduce((a, b) => a + b, 0) / v.length / r.max * 100, n:v.length} : null;
}
function dashStats(){
  const today = ymd(), act = D.active();
  // today's attendance: every class/batch marked today
  let marked = 0, present = 0, classes = 0;
  for (const [k, rec] of Object.entries(plan.att || {})){
    const [c, b, d] = k.split('|'); if (d !== today || !rec) continue; classes++;
    const grp = act.filter(s => s.cls === c && (!b || (s.batch || '') === b)), ab = new Set(rec.ab || []);
    marked += grp.length; present += grp.filter(s => !ab.has(s.id)).length;
  }
  const dow = new Date().getDay(), tt = dow ? plan.tt.filter(x => x.day === dow || x.day === 'd') : [];
  const notMarked = [...new Set(tt.map(x => `${x.cls}|${x.batch || ''}`))].filter(g => { const [c, b] = g.split('|'); return !(plan.att[`${c}|${b}|${today}`] || plan.att[`${c}||${today}`]); }).length;
  // fees
  let pending = 0, due = 0, paidMonth = 0, paidLast = 0, total = 0, paid = 0; const mon = today.slice(0, 7), last = ymd(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 15).getTime()).slice(0, 7), top = [];
  act.forEach(s => {
    (s.pays || []).forEach(p => { const m = String(p.at || '').slice(0, 7); if (m === mon) paidMonth += +p.amt || 0; else if (m === last) paidLast += +p.amt || 0; });
    if (!s.fee) return; const st = feeState(s, today); total += st.total; paid += Math.min(st.paid, st.total);
    if (st.pending > 0){ pending += st.pending; due++; top.push({s, amt:st.pending}); }
  });
  top.sort((a, b) => b.amt - a.amt);
  // tests
  const upcoming = (plan.rem || []).filter(r => r.type === 'Test' && r.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const done = results.filter(r => r.marks && Object.keys(r.marks).length).sort((a, b) => (b.date || 0) - (a.date || 0));
  const avgs = done.map(r => ({r, a:resAvg(r)})).filter(x => x.a);
  const avg = avgs.length ? avgs.reduce((t, x) => t + x.a.avg, 0) / avgs.length : null;
  const recentAvg = avgs.slice(0, 3), olderAvg = avgs.slice(3, 6);
  const trend = recentAvg.length && olderAvg.length ? recentAvg.reduce((t, x) => t + x.a.avg, 0) / recentAvg.length - olderAvg.reduce((t, x) => t + x.a.avg, 0) / olderAvg.length : null;
  return {act, classes, marked, present, notMarked, pending, due, paidMonth, paidLast, total, paid, top, upcoming, done, avgs, avg, trend};
}
function dashProfile(){
  const box = $('dProf'); box.textContent = '';
  const h = new Date().getHours(), name = (S.teacher || '').trim();
  const pic = el('div', null, 'pav');
  if (safeImg(S.logo)){ const i = new Image(); i.src = safeImg(S.logo); i.alt = ''; pic.append(i); } else pic.textContent = (name || S.inst || 'T').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const info = el('div', null, 'pinfo');
  info.append(el('div', (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') + (name ? ', ' + name : ''), 'phi'));
  info.append(el('div', [S.inst, typeof subjNow === 'function' ? subjNow() : S.subject].filter(Boolean).join(' · ') || 'Set up your profile in Settings', 'pinst'));
  const tags = el('div', null, 'ptags');
  const role = typeof fbS !== 'undefined' && fbS.role ? (fbS.role === 'admin' ? 'Admin' : fbS.role === 'teacher' ? 'Teacher' : '') : '';
  [role, (S.myCls || []).length ? 'Classes ' + S.myCls.join(', ') : '', S.session ? 'Session ' + S.session : '', new Date().toLocaleDateString('en-IN', {weekday:'short', day:'numeric', month:'short'})].filter(Boolean).forEach(t => tags.append(el('span', t)));
  info.append(tags);
  const acts = el('div', null, 'pacts');
  const ib = (ic, label, f, short) => { const b = UI.btn(ic, 'picon', f, label); b.append(el('small', short || label)); b.setAttribute('aria-label', label); b.title = label; acts.append(b); };
  ib('⚡', 'Quick actions', () => openQuick(), 'Quick');
  ib('🔍', 'Search', () => { const s = $('dSearchBox'); s.classList.toggle('hide'); if (!s.classList.contains('hide')) $('gSearch').focus(); });
  if (typeof lockCfg !== 'undefined' && lockCfg) ib('🔒', 'Lock app', () => showLock('unlock'), 'Lock');
  ib('✏️', 'Edit profile', () => { go('setup'); setTimeout(() => hubReveal($('inst')).scrollIntoView({block:'start'}), 60); }, 'Profile');
  box.append(pic, info, acts);
}
function dashKpis(st){
  const box = $('dKpi'); box.textContent = '';
  const attP = D.pct(st.present, st.marked), feeP = D.pct(st.paid, st.total);
  const cards = [
    {ic:'👥', c:'c5', v:st.act.length, l:'Total students', sub:(() => { const by = {}; st.act.forEach(s => by[s.cls] = (by[s.cls] || 0) + 1); return Object.keys(by).length ? Object.entries(by).sort().map(([c, n]) => `${c}: ${n}`).join(' · ') : 'Add students in Class'; })(), go:() => D.open('stud', 'list')},
    {ic:'✅', c:'c3', v:attP == null ? '—' : attP + '%', l:"Today's attendance", sub:st.classes ? `${st.present} of ${st.marked} present` + (st.notMarked ? ` · ${st.notMarked} class${st.notMarked > 1 ? 'es' : ''} not marked` : '') : st.notMarked ? `${st.notMarked} class${st.notMarked > 1 ? 'es' : ''} to mark today` : 'Not marked yet', warn:st.notMarked > 0, go:() => D.open('stud', 'att')},
    {ic:'💰', c:'c2', v:st.pending ? rs(st.pending) : '₹0', l:'Pending fees', sub:st.due ? `${st.due} student${st.due > 1 ? 's' : ''} overdue` : feeP != null ? `${feeP}% of the year collected` : 'No fee plans yet', warn:st.due > 0, go:() => D.open('stud', 'fees')},
    {ic:'🗓️', c:'c6', v:st.upcoming.length, l:'Upcoming tests', sub:st.upcoming[0] ? `Next: ${D.when(st.upcoming[0].date)} · Class ${st.upcoming[0].cls || '—'}` : 'None planned', go:() => D.open('stud', 'plan')},
    {ic:'📝', c:'c1', v:st.done.length, l:'Tests conducted', sub:st.done[0] ? `Last: ${D.when(st.done[0].date)}` : 'Enter marks after a test', go:() => D.open('stud', 'res')},
    {ic:'📈', c:'c7', v:st.avg == null ? '—' : Math.round(st.avg) + '%', l:'Average performance', sub:st.trend == null ? (st.avgs.length ? `over ${st.avgs.length} test${st.avgs.length > 1 ? 's' : ''}` : 'No marks yet') : `${st.trend >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(st.trend))}% in the last 3 tests`, good:st.trend != null && st.trend >= 0, warn:st.avg != null && st.avg < 40, go:() => D.open('stud', 'res')}
  ];
  cards.forEach(k => {
    const b = el('button', null, 'kpi' + (k.warn ? ' warn' : '') + (k.good ? ' good' : '')); b.type = 'button';
    const v = el('div', null, 'kv'); v.append(el('b', String(k.v)), el('span', k.l), el('small', k.sub));
    b.append(el('span', k.ic, 'ic ' + k.c), v); b.onclick = k.go; b.setAttribute('aria-label', `${k.l}: ${k.v}. ${k.sub}`);
    box.append(b);
  });
}
function dashActivity(st){
  const box = $('dAct'); box.textContent = ''; const ev = [];
  papers.filter(x => !x.arch && x.date).forEach(x => ev.push({t:+D.day(x.date), ic:'📝', txt:`${x.status === 'draft' ? 'Draft saved' : 'Paper made'}: ${x.name}`, go:() => go('papers')}));
  results.forEach(r => r.date && ev.push({t:+D.day(r.date), ic:'✏️', txt:`Marks: ${r.name} (Class ${r.cls}${r.batch ? ' ' + r.batch : ''})`, go:() => { D.open('stud', 'res', () => { if ($('rsTest')){ $('rsTest').value = r.id; renderResult(); } }); }}));
  st.act.forEach(s => { if (s.added) ev.push({t:s.added, ic:'👤', txt:`New student: ${s.name} (Class ${s.cls})`, go:() => D.open('stud', 'list')}); (s.pays || []).forEach(p => p.at && ev.push({t:+D.day(p.at), ic:'💰', txt:`Fee ${rs(p.amt)} from ${s.name}`, go:() => D.open('stud', 'fees')})); });
  Object.keys(plan.att || {}).forEach(k => { const [c, b, d] = k.split('|'); const rec = plan.att[k]; if (d && rec) ev.push({t:rec.at || +D.day(d), ic:'✅', txt:`Attendance: Class ${clsTxt(c)}${b ? ' ' + b : ''} · ${(rec.ab || []).length} absent`, go:() => D.open('stud', 'att')}); });
  const list = ev.filter(x => x.t && !isNaN(x.t) && x.t <= Date.now() + 864e5).sort((a, b) => b.t - a.t).slice(0, 6);
  if (!list.length) return box.append(el('p', 'Your recent work (papers, marks, fees, attendance) will appear here.', 'hint'));
  list.forEach(x => { const r = el('button', null, 'act'); r.type = 'button'; r.append(el('span', x.ic, 'aic'), el('span', x.txt, 'atx'), el('small', D.when(x.t))); r.onclick = x.go; box.append(r); });
}
function dashTests(st){
  const box = $('dTests'); box.textContent = '';
  if (!st.upcoming.length){ box.append(el('p', 'No test planned. Add one in Class → Planner → Reminders (type “Test”).', 'hint')); box.append(UI.btn('Plan a test', 'small main', () => D.open('stud', 'plan'))); return; }
  st.upcoming.slice(0, 4).forEach(r => {
    const d = D.day(r.date), left = Math.round((d - D.day(ymd())) / 864e5);
    const it = el('div', null, 'tst'), cal = el('div', null, 'cal');
    cal.append(el('b', String(d.getDate())), el('span', d.toLocaleDateString('en-IN', {month:'short'})));
    const t = el('div', null, 'ttx'); t.append(el('b', r.text || 'Test'), el('small', `Class ${r.cls || '—'}${r.batch ? ' · ' + r.batch : ''} · ${left === 0 ? 'today' : left === 1 ? 'tomorrow' : 'in ' + left + ' days'}`));
    it.append(cal, t); if (left <= 1) it.classList.add('soon'); box.append(it);
  });
  if (st.upcoming.length > 4) box.append(el('p', `+ ${st.upcoming.length - 4} more in the Planner`, 'hint'));
}
function dashFees(st){
  const box = $('dFees'); box.textContent = '';
  if (!st.total && !st.paidMonth){ box.append(el('p', 'Fees are shown here once students have a fee plan (Class → Fees).', 'hint')); return; }
  const g = el('div', null, 'fgrid');
  [['Collected this month', rs(st.paidMonth), st.paidLast ? `last month ${rs(st.paidLast)}` : ''], ['Pending (overdue)', rs(st.pending), st.due ? `${st.due} students` : 'nobody overdue ✓']].forEach(([l, v, s]) => { const d = el('div'); d.append(el('span', l), el('b', v), el('small', s)); g.append(d); });
  box.append(g);
  if (st.total){ const p = Math.min(100, D.pct(st.paid, st.total)), bar = el('div', null, 'fbar'), f = el('i'); f.style.width = p + '%'; bar.append(f); bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', `${p}% of this year's fees collected`); box.append(bar, el('small', `${p}% of this year's fees collected (${rs(st.paid)} of ${rs(st.total)})`, 'fcap')); }
  if (st.top.length){ const l = el('div', null, 'ftop'); st.top.slice(0, 3).forEach(x => { const r = el('div'); r.append(el('span', `${x.s.name} · ${x.s.cls}`), el('b', rs(x.amt))); l.append(r); }); box.append(l); }
  box.append(UI.btn(st.due ? 'Send fee reminders' : 'Open fees', 'small' + (st.due ? ' main' : ''), () => D.open('stud', 'fees')));
}
let perfCls = '';
function dashPerf(st){
  const box = $('dPerf'); box.textContent = '';
  const clsList = [...new Set(st.avgs.map(x => x.r.cls))].sort();
  if (!st.avgs.length){ box.append(el('p', 'After you enter marks for a test, the class average of each test is drawn here.', 'hint')); return; }
  if (clsList.length > 1){ const ch = el('div', null, 'seg pseg'); ['', ...clsList].forEach(c => { const b = el('button', c ? 'Class ' + c : 'All'); b.type = 'button'; if (c === perfCls) b.className = 'on'; b.onclick = () => { perfCls = c; dashPerf(st); }; ch.append(b); }); box.append(ch); }
  const data = st.avgs.filter(x => !perfCls || x.r.cls === perfCls).slice(0, 8).reverse();
  const W = 340, H = 170, L = 26, B = 34, bw = Math.min(34, (W - L - 6) / data.length - 8), step = (W - L - 6) / data.length, y = v => 8 + (H - B - 8) * (1 - v / 100);
  const svgNS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'pchart'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Class average of the last tests: ' + data.map(x => `${x.r.name} ${Math.round(x.a.avg)}%`).join(', '));
  const mk = (t, a, txt) => { const n = document.createElementNS(svgNS, t); for (const k in a) n.setAttribute(k, a[k]); if (txt != null) n.textContent = txt; svg.append(n); return n; };
  [0, 40, 75, 100].forEach(v => { mk('line', {x1:L, x2:W - 4, y1:y(v), y2:y(v), class:v === 40 ? 'pl40' : 'pgrid'}); mk('text', {x:L - 4, y:y(v) + 3.5, class:'pax', 'text-anchor':'end'}, v); });
  data.forEach((x, i) => {
    const v = Math.max(0, Math.min(100, x.a.avg)), cx = L + step * i + step / 2, top = y(v);
    mk('rect', {x:cx - bw / 2, y:top, width:bw, height:Math.max(1, y(0) - top), rx:4, class:'pbar ' + (v < 40 ? 'lo' : v < 75 ? 'mid' : 'hi')});
    mk('text', {x:cx, y:top - 4, class:'pval', 'text-anchor':'middle'}, Math.round(v) + '%');
    const nm = String(x.r.name || ''), max = Math.max(4, Math.floor(step / 6.2)), ti = document.createElementNS(svgNS, 'title');
    ti.textContent = `${nm} · Class ${x.r.cls} · ${Math.round(v)}% (${x.a.n} students)`; svg.lastChild.previousSibling.append(ti);
    mk('text', {x:cx, y:H - B + 14, class:'plab', 'text-anchor':'middle'}, nm.length > max ? nm.slice(0, max - 1) + '…' : nm);
    mk('text', {x:cx, y:H - B + 26, class:'plab2', 'text-anchor':'middle'}, (data.length <= 5 && !perfCls && x.r.cls ? x.r.cls + ' · ' : '') + D.when(x.r.date).replace(/ (\w{3})\w*$/, ' $1'));
  });
  box.append(svg);
  const lg = el('div', null, 'plg'); [['hi', '75%+'], ['mid', '40–74%'], ['lo', 'below 40%']].forEach(([c, t]) => { const s = el('span'); s.append(el('i', null, c), document.createTextNode(t)); lg.append(s); }); box.append(lg);
  const weak = st.avgs.filter(x => !perfCls || x.r.cls === perfCls).slice(0, 5).filter(x => x.a.avg < 40);
  if (weak.length) box.append(el('p', `⚠️ ${weak.length} recent test${weak.length > 1 ? 's' : ''} below 40% — see Results → analysis to re-teach.`, 'hint'));
  box.append(UI.btn('Open results', 'small', () => D.open('stud', 'res')));
}
function renderDash(){
  if (!$('dKpi')) return;
  let st; try { st = dashStats(); } catch(e) { Err.log(e, 'dashboard'); return; }
  for (const [f, n] of [[dashProfile], [() => dashKpis(st)], [() => dashActivity(st)], [() => dashTests(st)], [() => dashFees(st)], [() => dashPerf(st)]]) { try { f(); } catch(e) { Err.log(e, 'dashboard part'); } }
}
try { if (typeof bank !== 'undefined' && bank.length && !$('p-home').classList.contains('hide')) renderDash(); } catch(e) {}
KCCAPP.mods.push("dash");
