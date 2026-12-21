/* KCC Teacher Pro · module “profile” — One-screen student profile with 7 tabs
   Overview · Academic performance · Test history · Attendance · Fees · Homework · Parent communication
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v71.
   New data: s.comm = [{id, at:'YYYY-MM-DD', k:'wa'|'sms'|'call'|'meet'|'in'|'note', t:'title', x:'text'}] (parent communication log, saved with the student) */
let pfId = null, pfTab = 'ov', pfTestF = 'all', pfMon = null, pfMsgKind = null, pfPay = null, pfPaid = null;
const PF_TABS = [['ov', 'Overview'], ['ac', 'Academic'], ['th', 'Tests'], ['at', 'Attendance'], ['fe', 'Fees'], ['hw', 'Homework'], ['pc', 'Parents']];
const PF_K = {wa:['💬', 'WhatsApp'], sms:['✉️', 'SMS'], call:['📞', 'Phone call'], meet:['🤝', 'Meeting'], in:['📥', 'Parent said'], note:['📝', 'Note'], mr:['📊', 'Monthly report'], fr:['💰', 'Fee reminder']};
const pfStu = () => students.find(s => s.id === pfId);
const pfRO = () => !!viewArch;

/* ---------- numbers used by several tabs ---------- */
function pfAvg(s){ const t = results.filter(r => r.marks[s.id] && !r.marks[s.id].ab).map(r => { const v = calcTotal(r.marks[s.id], r); return v == null ? null : pct(v, r.max); }).filter(x => x != null); return t.length ? t.reduce((a, x) => a + x, 0) / t.length : null; }
function pfRank(s){   // rank by average % among students of the same class (and batch, if any)
  const mates = students.filter(x => !x.left && x.cls === s.cls && (!s.batch || x.batch === s.batch)).map(x => ({x, a:pfAvg(x)})).filter(o => o.a != null).sort((a, b) => b.a - a.a);
  const i = mates.findIndex(o => o.x.id === s.id); return i < 0 ? null : {r:i + 1, of:mates.length};
}
function pfHw(s){
  const j = stuJoined(s);
  return plan.hw.filter(h => h.cls === s.cls && (!h.batch || h.batch === s.batch) && (!j || h.given >= ymd(j - 864e5))).sort((a, b) => b.given.localeCompare(a.given))
    .map(h => ({h, st:(h.nd || []).includes(s.id) ? 'no' : h.done ? 'yes' : 'wait', late:!h.done && h.due && h.due < ymd()}));
}
function pfAge(dob){ if (!dob) return ''; const d = new Date(dob + 'T00:00'), n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--; return a > 0 && a < 40 ? ` (${a} yrs)` : ''; }
function pfAlerts(s){
  const A = [], x = absenceInfo(s), pc = x.held ? Math.round((x.held - x.absDates.length) / x.held * 100) : null;
  if (x.streak >= 3) A.push(['bad', `Absent in the last ${x.streak} classes in a row`, 'at']);
  if (pc != null && pc < 75) A.push(['bad', `Attendance ${pc}% (below 75%)`, 'at']);
  if (s.fee){ const st = feeState(s); if (st.pending > 0) A.push(['bad', `Fees pending ${rs(st.pending)} (${st.over.map(o => o.label).join(', ')})`, 'fe']); }
  const d = stuData(s), took = d.tests.filter(t => t.p != null);
  if (took.length >= 2){ const a = took[took.length - 2].p, b = took[took.length - 1].p; if (b < a - 10) A.push(['warn', `Marks fell from ${Math.round(a)}% to ${Math.round(b)}% in the last test`, 'ac']); }
  if (took.length && took[took.length - 1].p < 33) A.push(['bad', `Below 33% in the last test (${took[took.length - 1].r.name})`, 'th']);
  if (x.missed.length) A.push(['warn', `Missed ${x.missed.length} test${x.missed.length > 1 ? 's' : ''}`, 'th']);
  if (x.notEntered.length) A.push(['warn', `Marks not entered for ${x.notEntered.length} test${x.notEntered.length > 1 ? 's' : ''}`, 'th']);
  const hw = pfHw(s).filter(o => o.st === 'no'); if (hw.length) A.push(['warn', `Homework not submitted ${hw.length} time${hw.length > 1 ? 's' : ''}`, 'hw']);
  const weak = d.ch.filter(c => c[1] < 50).slice(0, 3).map(c => c[0]); if (weak.length) A.push(['warn', `Weak chapters: ${weak.join(', ')}`, 'ac']);
  if (!phoneOf(s)) A.push(['warn', 'No parent phone number saved', 'pc']);
  return A;
}
function pfLog(s, k, t, x){ if (pfRO() || !s) return; s.comm = (s.comm || []).concat({id:uid(), at:ymd(), k, t, x:(x || '').slice(0, 1200)}).slice(-200); saveStudents(); }
function pfSend(s, how, text, title){
  const ph = phoneOf(s);
  if (how === 'sms') window.open(`sms:${ph}?body=${encodeURIComponent(text)}`, '_blank'); else window.open(waUrl(ph, text), '_blank');
  pfLog(s, how === 'sms' ? 'sms' : 'wa', title, text);
  UI.toast(`${title} opened in ${how === 'sms' ? 'SMS' : 'WhatsApp'} – press Send there`);
}
// fee reminders sent from the Fees screen are also written to the student's communication log
{ const _sr = sendRemind; sendRemind = function(s, how){ _sr(s, how); try { const st = feeState(s); pfLog(s, how === 'sms' ? 'sms' : 'wa', 'Fee reminder', remindText(s, st)); UI.toast(`Fee reminder for ${s.name} opened in ${how === 'sms' ? 'SMS' : 'WhatsApp'} – press Send there`); } catch(e) { Err.quiet(e); } }; }

/* ---------- small building blocks ---------- */
const pfTiles = (rows, cls) => { const g = el('div', null, 'pfTiles' + (cls ? ' ' + cls : '')); rows.forEach(([v, l, tone, sub]) => { const d = el('div', null, tone ? 't-' + tone : ''); d.append(el('b', String(v)), el('span', l)); if (sub) d.append(el('small', sub)); g.append(d); }); return g; };
const pfCard = (title, ...kids) => { const c = el('div', null, 'pfCard'); if (title) c.append(el('h3', title)); kids.filter(Boolean).forEach(k => c.append(k)); return c; };
const pfKV = rows => { const t = el('div', null, 'pfKV'); rows.filter(r => r && r[1]).forEach(([k, v]) => { const r = el('div'); r.append(el('span', k), el('b', v)); t.append(r); }); return t; };
const pfBtn = (t, c, fn) => UI.btn(t, c || 'small', fn, 'Student profile');
const pfPill = (t, tone) => el('span', t, 'pfPill' + (tone ? ' ' + tone : ''));
const pfDate = t => t ? new Date(t).toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'}) : '';

/* trend chart: student % and class average %, one 0–100 axis; tap a point to read it */
function pfChart(tests){
  const pts = tests.filter(t => t.p != null); if (pts.length < 2) return null;
  const W = 600, H = 210, L = 34, R = 14, T = 14, B = 30, n = pts.length, X = i => L + (n === 1 ? 0 : i * (W - L - R) / (n - 1)), Y = p => T + (100 - p) * (H - T - B) / 100;
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'pfChart'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Marks in each test compared with the class average');
  const mk = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); svg.append(e); return e; };
  [0, 33, 50, 75, 100].forEach(v => { mk('line', {x1:L, x2:W - R, y1:Y(v), y2:Y(v), class:'g' + (v === 33 ? ' pass' : '')}); const t = mk('text', {x:L - 6, y:Y(v) + 4, class:'ax', 'text-anchor':'end'}); t.textContent = v; });
  const path = k => pts.map((t, i) => t[k] == null ? null : `${X(i)},${Y(t[k])}`).filter(Boolean);
  const avg = path('avg'); if (avg.length > 1) mk('polyline', {points:avg.join(' '), class:'la'});
  mk('polyline', {points:path('p').join(' '), class:'ls'});
  const info = el('div', 'Tap a dot to see that test.', 'pfTip');
  pts.forEach((t, i) => {
    if (t.avg != null) mk('circle', {cx:X(i), cy:Y(t.avg), r:4, class:'da'});
    mk('circle', {cx:X(i), cy:Y(t.p), r:5, class:'ds'});
    const hit = mk('circle', {cx:X(i), cy:Y(t.p), r:16, class:'hit'});
    const show = () => { info.textContent = `${t.r.name} · ${t.t}/${t.r.max} (${Math.round(t.p)}%)${t.avg != null ? ` · class average ${Math.round(t.avg)}%` : ''}${t.rank ? ` · rank ${t.rank}/${t.of}` : ''}`; };
    hit.addEventListener('click', show); hit.addEventListener('mouseenter', show);
    if (n <= 8 || i === 0 || i === n - 1){ const lb = mk('text', {x:X(i), y:H - 10, class:'ax', 'text-anchor':i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}); lb.textContent = 'T' + (i + 1); }
  });
  const last = pts[n - 1], lv = mk('text', {x:X(n - 1) - 8, y:Y(last.p) - 9, class:'lv', 'text-anchor':'end'}); lv.textContent = Math.round(last.p) + '%';
  const wrap = el('div'), lg = el('div', null, 'pfLegend'); lg.append(el('span', 'This student', 'ks'), el('span', 'Class average', 'ka'), el('span', '33% pass line', 'kp'));
  wrap.append(lg, svg, info); return wrap;
}

/* ---------- open / close ---------- */
function openProfile(s, tab){
  if (!s) return; const was = !$('pfBox').classList.contains('hide');
  pfId = s.id; pfTab = tab || (was ? pfTab : 'ov'); pfTestF = 'all'; pfMon = null; pfMsgKind = null; pfPay = null; pfPaid = null;
  if (!was) navSaveScroll();
  try { const st = {kcc:1, ...navCur(), pf:s.id}; if (was && history.state && history.state.pf) history.replaceState(st, ''); else history.pushState(st, ''); } catch(e) {}
  $('pfBox').classList.remove('hide'); document.body.style.overflow = 'hidden'; renderProfile();
}
function closeProfile(viaBack){
  if ($('pfBox').classList.contains('hide')) return;
  $('pfBox').classList.add('hide'); $('pfIn').textContent = ''; document.body.style.overflow = ''; pfId = null;
  if (!viaBack && history.state && history.state.pf) history.back();
  try { if (!$('p-stud').classList.contains('hide') && stTab === 'list') renderStuList(); } catch(e) {}
}
window.addEventListener('popstate', e => { if (!(e.state && e.state.pf)) closeProfile(true); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('pfBox').classList.contains('hide')) closeProfile(); });
function pfLeave(fn){ closeProfile(); setTimeout(() => { try { fn(); } catch(e) { Err.quiet(e); } }, 250); }   // go to another screen of the app
function pfSiblings(s){ return students.filter(x => x.cls === s.cls && (x.batch || '') === (s.batch || '') && (!x.left || x.id === s.id)).sort(byRoll); }

function renderProfile(){
  const s = pfStu(), box = $('pfIn'); box.textContent = ''; if (!s){ closeProfile(); return; }
  const keepY = box.dataset.tab === pfTab ? box.scrollTop : 0; box.dataset.tab = pfTab;
  // top bar
  const top = el('div', null, 'pfTop'), back = pfBtn('←', 'pfIcon', () => closeProfile()); back.setAttribute('aria-label', 'Close profile');
  const sib = pfSiblings(s), i = sib.findIndex(x => x.id === s.id), prev = pfBtn('‹', 'pfIcon', () => openProfile(sib[i - 1])), next = pfBtn('›', 'pfIcon', () => openProfile(sib[i + 1]));
  prev.disabled = i <= 0; next.disabled = i < 0 || i >= sib.length - 1; prev.setAttribute('aria-label', 'Previous student'); next.setAttribute('aria-label', 'Next student');
  top.append(back, el('b', 'Student profile'), el('span', sib.length > 1 ? `${i + 1}/${sib.length}` : '', 'pfCount'), prev, next);
  if (!pfRO()) top.append(pfBtn('Edit', 'small', () => pfLeave(() => pfEdit(s))));
  box.append(top);
  // hero
  const hero = el('div', null, 'pfHero'), who = el('div', null, 'pfWho');
  hero.append(avatar(s, 'big'));
  const nm = el('div', null, 'pfName'); nm.append(el('b', s.name)); if (s.left) nm.append(pfPill('Left', 'bad')); if (viewArch) nm.append(pfPill('Old session ' + viewArch.ses));
  who.append(nm, el('div', `${s.org ? orgName(s.org) + ' · ' : ''}Class ${s.cls}${s.batch ? ' · ' + s.batch : ''}${s.roll ? ' · Roll ' + s.roll : ''}${s.broll ? ' · Board roll ' + s.broll : ''}`, 'tag'));
  const av = pfAvg(s), at = attOf(s), fs = s.fee ? feeState(s) : null, chips = el('div', null, 'pfChips');
  chips.append(pfPill(av == null ? 'No marks yet' : `Average ${Math.round(av)}% · ${grade(av)}`, av == null ? '' : av < 33 ? 'bad' : av >= 75 ? 'ok' : ''));
  chips.append(pfPill(at ? `Attendance ${at.p}%` : 'No attendance yet', at ? (at.p < 75 ? 'bad' : 'ok') : ''));
  if (!s.org || fs) chips.append(pfPill(!fs ? 'No fee plan' : fs.pending > 0 ? `Fees due ${rs(fs.pending)}` : 'Fees up to date ✓', !fs ? '' : fs.pending > 0 ? 'bad' : 'ok'));
  who.append(chips); hero.append(who);
  const ph = phoneOf(s), qa = el('div', null, 'pfQuick');
  if (ph){ const c = el('a', '📞 Call', 'small btnlink'); c.href = 'tel:' + ph; c.onclick = () => pfLog(s, 'call', 'Called parent', ''); const w = el('a', '💬 WhatsApp', 'small btnlink'); w.href = waUrl(ph, ''); w.target = '_blank'; w.rel = 'noopener'; qa.append(c, w); }
  qa.append(pfBtn('✉️ Message', 'small', () => { pfTab = 'pc'; renderProfile(); }));
  hero.append(qa); box.append(hero);
  // tabs
  const tabs = el('div', null, 'pfTabs'); tabs.setAttribute('role', 'tablist');
  PF_TABS.forEach(([k, l]) => { const b = el('button', l, pfTab === k ? 'on' : ''); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', pfTab === k); b.onclick = () => { pfTab = k; renderProfile(); }; tabs.append(b); });
  box.append(tabs);
  const body = el('div', null, 'pfBody'); box.append(body);
  try { ({ov:pfOverview, ac:pfAcademic, th:pfTests, at:pfAttendance, fe:pfFees, hw:pfHomework, pc:pfParents})[pfTab](s, body); }
  catch(e) { Err.quiet(e); body.append(el('p', 'This part could not be shown. ' + (e && e.message || ''), 'hint err')); }
  box.scrollTop = keepY; const on = tabs.querySelector('.on'); if (on) on.scrollIntoView({block:'nearest', inline:'center'});
}

/* ---------- 1. Overview ---------- */
function pfOverview(s, body){
  const d = stuData(s), took = d.tests.filter(t => t.p != null), av = pfAvg(s), at = attOf(s), fs = s.fee ? feeState(s) : null, hw = pfHw(s), rk = pfRank(s);
  const hwNo = hw.filter(o => o.st === 'no').length;
  body.append(pfTiles([
    [av == null ? '—' : Math.round(av) + '%', 'Average', av == null ? '' : av < 33 ? 'bad' : av >= 75 ? 'ok' : '', rk ? `Rank ${rk.r} of ${rk.of}` : took.length + ' tests'],
    [at ? at.p + '%' : '—', 'Attendance', at ? (at.p < 75 ? 'bad' : 'ok') : '', at ? `${at.held - at.abs}/${at.held} days` : ''],
    [!fs ? '—' : fs.pending > 0 ? rs(fs.pending) : '✓', 'Fees due', !fs ? '' : fs.pending > 0 ? 'bad' : 'ok', fs ? `Paid ${rs(fs.paid)} of ${rs(fs.total)}` : 'No plan'],
    [hw.length ? hwNo : '—', 'Homework missed', hwNo ? 'bad' : hw.length ? 'ok' : '', hw.length ? `of ${hw.length} given` : '']
  ]));
  const A = pfAlerts(s), ac = pfCard('Needs attention');
  if (!A.length) ac.append(el('p', 'Nothing to worry about right now. 👍', 'hint'));
  A.forEach(([tone, t, tab]) => { const r = el('button', null, 'pfAlert ' + tone); r.type = 'button'; r.append(el('span', tone === 'bad' ? '⚠️' : '•'), el('span', t), el('i', '›')); r.onclick = () => { pfTab = tab; renderProfile(); }; ac.append(r); });
  body.append(ac);
  // snapshot
  const last = d.tests[d.tests.length - 1], sy = sylProgress(s.cls, s.batch), snap = [];
  if (last) snap.push(['Last test', last.ab ? `${last.r.name} · Absent` : `${last.r.name} · ${last.t}/${last.r.max} (${Math.round(last.p)}%)${last.rank ? ` · rank ${last.rank}/${last.of}` : ''}`]);
  if (took.length >= 2){ const a = took[0].p, b = took[took.length - 1].p; snap.push(['Progress', b > a ? `Improving ${Math.round(a)}% → ${Math.round(b)}%` : b < a ? `Going down ${Math.round(a)}% → ${Math.round(b)}%` : `Steady at ${Math.round(b)}%`]); }
  if (d.ch.length){ const best = d.ch[d.ch.length - 1], worst = d.ch[0]; snap.push(['Strongest chapter', `${best[0]} (${Math.round(best[1])}%)`]); if (worst !== best) snap.push(['Weakest chapter', `${worst[0]} (${Math.round(worst[1])}%)`]); }
  if (sy.all) snap.push(['Class syllabus', `${sy.done} of ${sy.all} chapters done`]);
  if (fs && fs.next) snap.push(['Next fee', `${rs(fs.next.rest)} on ${showDate(fs.next.due)}`]);
  const lc = pfTimeline(s)[0]; snap.push(['Last parent contact', lc ? `${PF_K[lc.k] ? PF_K[lc.k][1] : ''}${lc.t ? ' · ' + lc.t : ''} · ${showDate(lc.at)}` : 'None recorded']);
  body.append(pfCard('Snapshot', pfKV(snap)));
  // details
  body.append(pfCard('Details', pfKV([
    ['Student phone', s.phone], ['Parent phone', s.parent], ['Date of birth', s.dob ? fullDate(s.dob) + pfAge(s.dob) : ''],
    ['Aadhaar', s.aadhaar ? 'XXXX-XXXX-' + s.aadhaar.slice(-4) : ''], ['Board roll no.', s.broll], ['Student app PIN', s.pin ? 'Given ✓' : 'Not given'],
    ['Joined', stuJoined(s) ? pfDate(stuJoined(s)) : (s.added ? pfDate(s.added) : '')], ['Session', viewArch ? viewArch.ses : S.session], ['Fee plan', planText(s.fee)], ['Note', s.note]
  ])));
}

/* ---------- 2. Academic performance ---------- */
function pfAcademic(s, body){
  const d = stuData(s), took = d.tests.filter(t => t.p != null), rk = pfRank(s);
  if (!took.length){ body.append(pfCard(null, el('p', 'No marks yet. Marks entered in Class → Enter marks, and online tests, will show here.', 'hint'))); return; }
  const ps = took.map(t => t.p), av = ps.reduce((a, x) => a + x, 0) / ps.length, abv = took.filter(t => t.avg != null && t.p >= t.avg).length;
  body.append(pfTiles([[Math.round(av) + '%', 'Average', av < 33 ? 'bad' : av >= 75 ? 'ok' : '', grade(av) + ' grade'], [Math.round(Math.max(...ps)) + '%', 'Best', 'ok'], [Math.round(Math.min(...ps)) + '%', 'Lowest', Math.min(...ps) < 33 ? 'bad' : ''], [rk ? `${rk.r}/${rk.of}` : '—', 'Class rank', '', 'by average']]));
  const ch = pfChart(d.tests), cc = pfCard('Marks in each test');
  if (ch) cc.append(ch); else cc.append(el('p', 'The graph appears after 2 tests.', 'hint'));
  if (took.length >= 2){ const a = took[0].p, b = took[took.length - 1].p; cc.append(el('p', b > a ? `Improving: ${Math.round(a)}% → ${Math.round(b)}%` : b < a ? `Going down: ${Math.round(a)}% → ${Math.round(b)}%` : `Steady at ${Math.round(b)}%`, 'trend ' + (b >= a ? 'up' : 'down'))); }
  cc.append(el('p', `Above the class average in ${abv} of ${took.filter(t => t.avg != null).length} tests.`, 'hint'));
  body.append(cc);
  const strong = d.ch.filter(c => c[1] >= 75).slice().reverse(), weakT = d.tp.filter(x => x[1] < 50).slice(0, 8);
  body.append(pfCard(null, bars('Chapter-wise (weakest first)', d.ch, d.ch.length ? '' : 'Needs question-wise marks (Enter marks → question-wise).')));
  if (strong.length || weakT.length){
    const c = pfCard('Strengths and weak areas');
    if (strong.length){ c.append(el('div', 'Strong chapters', 'pfSub')); const w = el('div', null, 'pfChips'); strong.forEach(x => w.append(pfPill(`${x[0]} · ${Math.round(x[1])}%`, 'ok'))); c.append(w); }
    if (weakT.length){ c.append(el('div', 'Topics to practise', 'pfSub')); const w = el('div', null, 'pfChips'); weakT.forEach(x => w.append(pfPill(`${x[0]} · ${Math.round(x[1])}%`, 'bad'))); c.append(w); }
    body.append(c);
  }
  const bar = el('div', null, 'bar');
  bar.append(pfBtn('Progress report (PDF)', 'main', () => { stTab = 'ana'; anTab = 'stu'; $('anCls').value = s.cls; fillStuSelect(); $('anStuSel').value = s.id; $('anReport').onclick(); }));
  body.append(bar);
}

/* ---------- 3. Test history ---------- */
function pfTests(s, body){
  const x = absenceInfo(s), d = stuData(s), byId = new Map(d.tests.map(t => [t.r.id, t]));
  const all = [...x.given, ...x.missed, ...x.notEntered].sort((a, b) => (b.date || 0) - (a.date || 0));
  body.append(pfTiles([[x.given.length, 'Appeared', 'ok'], [x.missed.length, 'Absent', x.missed.length ? 'bad' : ''], [x.notEntered.length, 'Not entered', x.notEntered.length ? 'warn' : ''], [all.filter(r => r.marks[s.id] && r.marks[s.id].online).length, 'Online tests']]));
  const f = el('div', null, 'pfFilter'); [['all', 'All'], ['gave', 'Appeared'], ['ab', 'Absent'], ['ne', 'Not entered']].forEach(([k, l]) => { const b = el('button', l, pfTestF === k ? 'on' : ''); b.type = 'button'; b.onclick = () => { pfTestF = k; renderProfile(); }; f.append(b); });
  body.append(f);
  const rows = all.filter(r => pfTestF === 'all' || (pfTestF === 'gave' && x.given.includes(r)) || (pfTestF === 'ab' && x.missed.includes(r)) || (pfTestF === 'ne' && x.notEntered.includes(r)));
  if (!rows.length) body.append(el('p', all.length ? 'No tests in this list.' : 'No tests of this class yet.', 'hint'));
  rows.forEach(r => {
    const t = byId.get(r.id), m = r.marks[s.id], it = el('div', null, 'pfTest'), l = el('div'), rt = el('div', null, 'pfTR');
    l.append(el('b', r.name), el('div', `${abTestDate(r)}${r.batch ? ' · ' + r.batch : ''} · max ${r.max}${m && m.online ? ' · online' : ''}`, 'tag'));
    if (t && t.p != null){
      const diff = t.avg != null ? Math.round(t.p - t.avg) : null;
      l.append(el('div', `${t.rank ? `Rank ${t.rank} of ${t.of}` : ''}${t.avg != null ? ` · class avg ${Math.round(t.avg)}%` : ''}${diff != null ? ` (${diff >= 0 ? '+' : ''}${diff})` : ''}`, 'tag'));
      rt.append(el('b', `${t.t}/${r.max}`), pfPill(`${Math.round(t.p)}% · ${grade(t.p)}`, t.p < 33 ? 'bad' : t.p >= 75 ? 'ok' : ''));
    } else if (m && m.ab) rt.append(pfPill('Absent', 'bad'));
    else rt.append(pfPill('Marks not entered', 'warn'));
    it.append(l, rt);
    it.onclick = () => pfLeave(() => { stTab = 'res'; go('stud'); $('rsTest').value = r.id; renderResult(); });
    body.append(it);
  });
  if (rows.length) body.append(el('p', 'Tap a test to open its full result.', 'hint'));
}

/* ---------- 4. Attendance ---------- */
function pfAttendance(s, body){
  const x = absenceInfo(s), pc = x.held ? Math.round((x.held - x.absDates.length) / x.held * 100) : null, months = attMonths(s);
  if (!x.held){ body.append(pfCard(null, el('p', 'No attendance marked for this class yet. Mark it in Class → Attendance.', 'hint'))); return; }
  let longest = 0, run = 0; Object.keys(plan.att).filter(k => { const [c, b] = k.split('|'); return c === ck(s) && (!b || b === s.batch); }).sort((a, b) => a.split('|')[2].localeCompare(b.split('|')[2])).forEach(k => { if ((plan.att[k].ab || []).includes(s.id)){ run++; longest = Math.max(longest, run); } else run = 0; });
  body.append(pfTiles([[pc + '%', 'Attendance', pc < 75 ? 'bad' : 'ok'], [x.held - x.absDates.length, 'Present', '', `of ${x.held} classes`], [x.absDates.length, 'Absent', x.absDates.length ? 'bad' : ''], [x.streak || longest, x.streak ? 'Absent now (in a row)' : 'Longest absence', x.streak >= 3 ? 'bad' : '', 'classes']]));
  { const dn = el('div', null, 'pfDonutRow'); dn.append(attDonut(pc, 110), el('div', `${x.held - x.absDates.length} present · ${x.absDates.length} absent\nout of ${x.held} classes`, 'pfDonutTx')); body.append(dn); }
  if (x.streak >= 3) body.append(el('div', `⚠️ Absent in the last ${x.streak} classes in a row. Please call the parent.`, 'pfWarn'));
  // month calendar
  const mos = months.map(m => m.m); if (!pfMon || !mos.includes(pfMon)) pfMon = mos[mos.length - 1];
  const day = {}; Object.keys(plan.att).forEach(k => { const [c, b, dt] = k.split('|'); if (c !== ck(s) || (b && b !== s.batch) || dt.slice(0, 7) !== pfMon) return; day[+dt.slice(8)] = (plan.att[k].ab || []).includes(s.id) ? 'a' : 'p'; });
  const cal = pfCard(null), hd = el('div', null, 'pfCalHd'), mi = mos.indexOf(pfMon);
  const pv = pfBtn('‹', 'pfIcon', () => { pfMon = mos[mi - 1]; renderProfile(); }), nx = pfBtn('›', 'pfIcon', () => { pfMon = mos[mi + 1]; renderProfile(); }); pv.disabled = mi <= 0; nx.disabled = mi >= mos.length - 1;
  const mm = months.find(m => m.m === pfMon); hd.append(pv, el('b', `${monName(pfMon)} · ${mm.held - mm.abs}/${mm.held} present`), nx); cal.append(hd);
  const g = el('div', null, 'pfCal'); ['M','T','W','T','F','S','S'].forEach(w => g.append(el('span', w, 'w')));
  const [yy, mo] = pfMon.split('-').map(Number), first = (new Date(yy, mo - 1, 1).getDay() + 6) % 7, dim = new Date(yy, mo, 0).getDate();
  for (let k = 0; k < first; k++) g.append(el('span'));
  for (let k = 1; k <= dim; k++) g.append(el('span', String(k), day[k] === 'a' ? 'a' : day[k] === 'p' ? 'p' : ''));
  cal.append(g); const lg = el('div', null, 'pfCalLg'); lg.append(el('span', 'Present', 'p'), el('span', 'Absent', 'a'), el('span', 'No class', '')); cal.append(lg); body.append(cal);
  body.append(pfCard(null, bars('Month by month', months.slice().reverse().map(m => [monName(m.m), (m.held - m.abs) / m.held * 100, `${m.held - m.abs}/${m.held}`]))));
  if (x.absDates.length){ const c = pfCard(`Absent dates (${x.absDates.length})`), w = el('div', null, 'pfDays'); x.absDates.slice().reverse().forEach(dt => w.append(el('span', new Date(dt + 'T00:00').toLocaleDateString('en-IN', {day:'numeric', month:'short', weekday:'short'})))); c.append(w); body.append(c); }
  const bar = el('div', null, 'bar'), txt = absenceText(s, x);
  if (phoneOf(s)) bar.append(pfBtn('Send report to parent (WhatsApp)', 'main', () => pfSend(s, 'wa', txt, 'Attendance report')));
  bar.append(pfBtn('🖼 Send as picture', phoneOf(s) ? '' : 'main', () => attShare(s)), pfBtn('Share as text', '', () => shareText(txt))); body.append(bar);
}

/* ---------- 5. Fees ---------- */
function pfFees(s, body){
  const goPay = (p, i) => { pfPay = {inst:i == null ? null : i}; pfPaid = null; renderProfile(); setTimeout(() => { const a = $('pfPayAmt'); if (a){ a.scrollIntoView({block:'center'}); a.focus(); } }, 60); };
  if (pfPaid) body.append(pfPaidCard(s));
  if (pfPay && !pfRO()) body.append(pfPayCard(s));
  if (!s.fee && !(s.pays || []).length){
    body.append(pfCard(null, el('p', 'No fee plan for this student yet.', 'hint')));
    if (!pfRO() && !pfPay){ const bar = el('div', null, 'bar'); bar.append(pfBtn('Set fee plan', 'main', () => pfLeave(() => { stTab = 'fees'; go('stud'); openPlan(s); })), pfBtn('Receive fees', '', () => goPay())); body.append(bar); }
    return;
  }
  const st = feeState(s), part = st.total ? Math.min(100, Math.round(st.paid / st.total * 100)) : 0;
  body.append(pfTiles([[rs(st.total), 'Year total'], [rs(st.paid), 'Paid', 'ok'], [rs(st.pending), 'Due till today', st.pending ? 'bad' : 'ok'], [rs(st.balance), 'Balance for year']], 'money'));
  const pc = pfCard(planText(s.fee)), tr = el('div', null, 'pfProg'), fi = el('i'); fi.style.width = part + '%'; tr.append(fi); pc.append(tr, el('div', `${part}% of the year’s fees paid${st.extra ? ` · ${rs(st.extra)} extra/advance` : ''}${s.remind ? ` · last reminder ${showDate(s.remind)}` : ''}`, 'hint'));
  body.append(pc);
  if (!pfRO() && !pfPay){ const bar = el('div', null, 'bar'); bar.append(pfBtn('Receive fees', 'main', () => goPay()));
    if (st.pending > 0 && phoneOf(s)){ bar.append(pfBtn('Remind (WhatsApp)', '', () => { sendRemind(s, 'wa'); renderProfile(); }), pfBtn('Remind (SMS)', '', () => { sendRemind(s, 'sms'); renderProfile(); })); }
    bar.append(pfBtn('Change plan', '', () => pfLeave(() => { stTab = 'fees'; go('stud'); openPlan(s); }))); body.append(bar); }
  if (st.inst.length){ const c = pfCard('Installments'), today = ymd();
    st.inst.forEach(x => { const r = el('div', null, 'pfRow'), l = el('div'); l.append(el('b', x.label), el('div', `${rs(x.amt)} · due ${showDate(x.due)}`, 'tag'));
      r.append(l, x.rest <= 0 ? pfPill('Paid ✓', 'ok') : x.paid > 0 ? pfPill(`${rs(x.rest)} left`, x.due <= today ? 'bad' : 'warn') : x.due <= today ? pfPill('Overdue', 'bad') : pfPill('Upcoming'));
      if (x.rest > 0 && !pfRO()){ r.style.cursor = 'pointer'; r.onclick = () => goPay(null, x.i); } c.append(r); });
    body.append(c); }
  const pays = (s.pays || []).slice().sort((a, b) => b.at.localeCompare(a.at)), c = pfCard(`Payments (${pays.length})`);
  if (!pays.length) c.append(el('p', 'No payment yet.', 'hint'));
  pays.forEach(p => { const r = el('div', null, 'pfRow'), l = el('div'), b = el('div', null, 'b');
    l.append(el('b', `${rs(p.amt)} · ${p.mode}`), el('div', `${fullDate(p.at)} · ${p.no}${instLabel(s, p) ? ' · ' + instLabel(s, p) : ''}${p.note ? ' · ' + p.note : ''}`, 'tag'));
    b.append(pfBtn('Receipt', 'small', () => printReceipt(s, p)));
    if (phoneOf(s)) b.append(pfBtn('Send', 'small', () => pfSend(s, 'wa', receiptText(s, p, st), 'Fee receipt ' + p.no)));
    r.append(l, b); c.append(r); });
  body.append(c);
}

/* receive fees right here: same rules and receipt numbers as Class → Fees */
function pfPayCard(s){
  const st = feeState(s), c = pfCard('Receive fees'); c.classList.add('pfPay');
  c.append(el('p', st.plan ? `Due till today ${rs(st.pending)}${st.next ? ` · next ${rs(st.next.rest)} on ${showDate(st.next.due)}` : ''} · balance ${rs(st.balance)}` : `No fee plan. Paid so far ${rs(st.paid)}.`, 'hint'));
  const fld = (lab, node) => { const d = el('div'), l = el('label', lab); if (node.id) l.htmlFor = node.id; d.append(l, node); return d; };
  const sel = el('select'); sel.id = 'pfPayFor';
  const o0 = el('option', st.plan ? 'Advance / extra (no installment)' : 'Fees'); o0.value = ''; sel.append(o0);
  st.inst.forEach(x => { if (x.rest <= 0) return; const o = el('option', `${x.label} · ${rs(x.rest)} ${x.due <= ymd() ? 'overdue' : 'due ' + showDate(x.due)}`); o.value = x.i; o.dataset.left = x.rest; sel.append(o); });
  const want = pfPay.inst != null ? pfPay.inst : (st.over[0] || st.next || {}).i;
  if (want != null && [...sel.options].some(o => o.value === String(want))) sel.value = String(want);
  const amt = el('input'); amt.id = 'pfPayAmt'; amt.type = 'number'; amt.inputMode = 'numeric'; amt.min = '1';
  const fill = () => { const o = sel.selectedOptions[0]; amt.value = o && o.dataset.left ? o.dataset.left : ''; }; fill(); sel.onchange = fill;
  const dt = el('input'); dt.id = 'pfPayDate'; dt.type = 'date'; dt.value = ymd();
  const mode = el('select'); mode.id = 'pfPayMode'; ['Cash', 'UPI', 'Bank transfer', 'Cheque', 'Other'].forEach(m => mode.append(el('option', m)));
  const note = el('input'); note.id = 'pfPayNote'; note.type = 'text'; note.placeholder = 'optional';
  if (st.plan) c.append(fld('For', sel));
  const r1 = el('div', null, 'row'); r1.append(fld('Amount (₹)', amt), fld('Mode', mode)); c.append(r1);
  const r2 = el('div', null, 'row'); r2.append(fld('Date', dt), fld('Note / UPI ref.', note)); c.append(r2);
  const msg = el('p', '', 'hint'), bar = el('div', null, 'bar');
  bar.append(pfBtn('Save & make receipt', 'main', () => {
    const a = Math.round(+amt.value || 0); if (a <= 0){ UI.msg(msg, 'Type the amount received.', true); amt.focus(); return; }
    S.rcpt = (S.rcpt || 0) + 1; saveS();
    const p = {id:uid(), amt:a, at:dt.value || ymd(), mode:mode.value, note:note.value.trim(), no:`${brandTxt().replace(/\W/g, '')}/${S.session}/${String(S.rcpt).padStart(4, '0')}`};
    if (st.plan && sel.value !== '') p.inst = +sel.value;
    s.pays = (s.pays || []).concat(p); delete s.remind; saveStudents();
    pfPay = null; pfPaid = p.id; renderProfile();
    UI.toast(`${rs(a)} received from ${s.name} · receipt ${p.no}`);
  }), pfBtn('Cancel', '', () => { pfPay = null; renderProfile(); }));
  c.append(bar, msg); return c;
}
function pfPaidCard(s){
  const p = (s.pays || []).find(x => x.id === pfPaid); if (!p) return null;
  const st = feeState(s), c = pfCard(null), d = el('div', `✓ ${rs(p.amt)} saved · receipt ${p.no}${instLabel(s, p) ? ' · ' + instLabel(s, p) : ''}`, 'pfDone'), bar = el('div', null, 'bar');
  bar.style.marginTop = '8px';
  if (phoneOf(s)) bar.append(pfBtn('Send receipt (WhatsApp)', 'main', () => pfSend(s, 'wa', receiptText(s, p, st), 'Fee receipt ' + p.no)));
  bar.append(pfBtn('Print / PDF', '', () => printReceipt(s, p)), pfBtn('Done', '', () => { pfPaid = null; renderProfile(); }));
  c.append(d, bar); return c;
}

/* ---------- 6. Homework ---------- */
function pfHomework(s, body){
  const hw = pfHw(s), yes = hw.filter(o => o.st === 'yes').length, no = hw.filter(o => o.st === 'no').length, wait = hw.length - yes - no;
  if (!hw.length){ body.append(pfCard(null, el('p', 'No homework given to this class yet. Add it in Class → Planner → Homework.', 'hint'))); return; }
  body.append(pfTiles([[hw.length, 'Given'], [yes, 'Submitted', 'ok'], [no, 'Not submitted', no ? 'bad' : ''], [yes + no ? Math.round(yes / (yes + no) * 100) + '%' : '—', 'Submission rate', '', wait ? `${wait} not checked yet` : '']]));
  hw.forEach(({h, st, late}) => {
    const it = el('div', null, 'pfHw ' + st), top = el('div', null, 'pfRow');
    const l = el('div'); l.append(el('div', `Given ${showDate(h.given)}${h.due ? ' · due ' + showDate(h.due) : ''}${h.ch ? ' · ' + h.ch : ''}`, 'tag'));
    top.append(l, st === 'yes' ? pfPill('Submitted ✓', 'ok') : st === 'no' ? pfPill('Not submitted', 'bad') : pfPill(late ? 'Due – not checked' : 'Not checked yet', late ? 'warn' : ''));
    it.append(top, el('div', h.text, 'tx'));
    if (!pfRO()){ const b = el('div', null, 'b'); b.append(pfBtn(st === 'no' ? 'Mark submitted' : 'Mark not submitted', 'small', () => { h.nd = st === 'no' ? (h.nd || []).filter(x => x !== s.id) : (h.nd || []).concat(s.id); savePlan(); renderProfile(); UI.toast(st === 'no' ? 'Marked submitted' : 'Marked not submitted'); })); it.append(b); }
    body.append(it);
  });
  const pend = hw.filter(o => o.st === 'no');
  if (pend.length && phoneOf(s)){ const t = pfMsgText(s, 'hw'), bar = el('div', null, 'bar'); bar.append(pfBtn('Tell parent about missed homework', 'main', () => pfSend(s, 'wa', t, 'Homework not submitted'))); body.append(bar); }
}

/* ---------- 7. Parent communication ---------- */
function pfMsgText(s, k){
  const sign = `– ${[s.org ? orgName(s.org) : S.inst, S.teacher].filter(Boolean).join(', ')}`, who = `${s.name} (Class ${s.cls}${s.batch ? ', ' + s.batch : ''})`;
  if (k === 'att') return absenceText(s, absenceInfo(s));
  if (k === 'mr'){ const d = new Date(); if (d.getDate() <= 5) d.setMonth(d.getMonth() - 1); return monthText(s, ymd(d).slice(0, 7), !!s.fee); }
  if (k === 'fee') return remindText(s, feeState(s));
  if (k === 'test'){ const t = stuData(s).tests.slice(-1)[0]; if (!t) return `Dear Parent,\nNo test result for ${who} yet.\n${sign}`; return `Dear Parent,\nResult of *${t.r.name}* (${abTestDate(t.r)}) for ${who}:\n${t.ab ? 'Absent' : `${t.t}/${t.r.max} (${Math.round(t.p)}%, grade ${grade(t.p)})${t.rank ? ` · Rank ${t.rank} of ${t.of}` : ''}${t.avg != null ? `\nClass average: ${Math.round(t.avg)}%` : ''}`}\n${sign}`; }
  if (k === 'hw'){ const p = pfHw(s).filter(o => o.st === 'no'); return `Dear Parent,\n${who} has not submitted this homework:\n${p.slice(0, 8).map(o => `• ${showDate(o.h.given)}: ${o.h.text.slice(0, 80)}`).join('\n') || '• none'}\nKindly make sure it is completed.\n${sign}`; }
  if (k === 'meet') return `Dear Parent,\nPlease meet us about ${who}'s studies. Kindly reply with a suitable day and time.\n${sign}`;
  if (k === 'praise') return `Dear Parent,\nWe are happy to share that ${who} is doing well in class. Keep encouraging! 👏\n${sign}`;
  return `Dear Parent,\n\n${sign}`;
}
const PF_MSGS = [['att', 'Attendance report'], ['mr', 'Monthly report'], ['test', 'Latest test result'], ['fee', 'Fee reminder'], ['hw', 'Homework not done'], ['meet', 'Ask to meet'], ['praise', 'Good news'], ['own', 'Own message']];
function pfTimeline(s){
  const L = (s.comm || []).map(c => ({...c, mine:true}));
  Object.keys(S.mrSent || {}).forEach(mo => { if ((S.mrSent[mo] || []).includes(s.id) && !L.some(c => c.t === 'Monthly report ' + monName(mo))) L.push({k:'mr', at:mo + '-28', t:'Monthly report ' + monName(mo), x:'Sent from Results → Monthly report'}); });
  if (s.remind && !L.some(c => c.at === s.remind && /Fee reminder/.test(c.t))) L.push({k:'fr', at:s.remind, t:'Fee reminder', x:''});
  return L.sort((a, b) => b.at.localeCompare(a.at) || String(b.id || '').localeCompare(String(a.id || '')));
}
function pfParents(s, body){
  const ph = phoneOf(s), cc = pfCard('Contact');
  cc.append(pfKV([['Parent phone', s.parent || '—'], ['Student phone', s.phone || '—']]));
  if (!ph) cc.append(el('p', 'Save a parent phone number (Edit) to send messages.', 'hint'));
  else { const b = el('div', null, 'b'), c = el('a', '📞 Call', 'small btnlink'); c.href = 'tel:' + ph; c.onclick = () => pfLog(s, 'call', 'Called parent', ''); b.append(c); cc.append(b); }
  body.append(cc);
  // compose
  const mc = pfCard('Send a message'), chips = el('div', null, 'pfFilter pfWrap');
  PF_MSGS.forEach(([k, l]) => { if (k === 'fee' && !(s.fee && feeState(s).pending > 0)) return; const b = el('button', l, pfMsgKind === k ? 'on' : ''); b.type = 'button'; b.onclick = () => { pfMsgKind = pfMsgKind === k ? null : k; renderProfile(); }; chips.append(b); });
  mc.append(chips);
  if (pfMsgKind){
    const ta = el('textarea'); ta.rows = 8; ta.value = pfMsgText(s, pfMsgKind); ta.className = 'pfMsg'; mc.append(ta);
    const title = (PF_MSGS.find(m => m[0] === pfMsgKind) || [])[1], bar = el('div', null, 'bar');
    if (ph){ bar.append(pfBtn('WhatsApp', 'main', () => { pfSend(s, 'wa', ta.value, title); pfMsgKind = null; renderProfile(); }), pfBtn('SMS', '', () => { pfSend(s, 'sms', ta.value, title); pfMsgKind = null; renderProfile(); })); }
    bar.append(pfBtn('Share', '', () => { shareText(ta.value); pfLog(s, 'wa', title, ta.value); pfMsgKind = null; renderProfile(); }));
    mc.append(bar, el('p', 'Sent messages are saved in the log below.', 'hint'));
  } else mc.append(el('p', 'Pick a message. It is filled in from this student’s data; you can change it before sending.', 'hint'));
  body.append(mc);
  // add a call / meeting / note
  if (!pfRO()){
    const nc = pfCard('Add to the log'), row = el('div', null, 'row'), k = el('select'), dt = el('input'), tx = el('textarea');
    [['call', 'Phone call'], ['meet', 'Meeting'], ['in', 'Parent said / asked'], ['note', 'Note']].forEach(([v, l]) => { const o = el('option', l); o.value = v; k.append(o); });
    dt.type = 'date'; dt.value = ymd(); tx.rows = 3; tx.placeholder = 'What was discussed? e.g. Father called, will pay fees on 20th';
    const a = el('div'), b2 = el('div'); a.append(el('label', 'Type'), k); b2.append(el('label', 'Date'), dt); row.append(a, b2); nc.append(row, tx);
    const msg = el('p', '', 'hint'), bar = el('div', null, 'bar');
    bar.append(pfBtn('Save to log', 'main', () => { const t = tx.value.trim(); if (!t) return UI.msg(msg, 'Type what happened first.', true); s.comm = (s.comm || []).concat({id:uid(), at:dt.value || ymd(), k:k.value, t:PF_K[k.value][1], x:t.slice(0, 1200)}).slice(-200); saveStudents(); renderProfile(); UI.toast('Saved to the log'); }));
    nc.append(bar, msg); body.append(nc);
  }
  // timeline
  const L = pfTimeline(s), tc = pfCard(`Communication log (${L.length})`);
  if (!L.length) tc.append(el('p', 'Nothing yet. Messages you send from this profile, fee reminders and monthly reports appear here.', 'hint'));
  L.slice(0, 80).forEach(c => { const r = el('div', null, 'pfLog'), ic = PF_K[c.k] || ['•', ''], l = el('div');
    l.append(el('b', `${c.t || ic[1]}`), el('div', `${c.t && c.t !== ic[1] ? ic[1] + ' · ' : ''}${showDate(c.at)}`, 'tag'));
    if (c.x){ const d = el('details'), sm = el('summary', c.x.split('\n').find(z => z.trim() && !/^dear parent/i.test(z.trim())) || c.x.slice(0, 60)); d.append(sm, el('pre', c.x)); l.append(d); }
    r.append(el('span', ic[0], 'ic'), l);
    if (c.mine && !pfRO()){ const del = pfBtn('✕', 'pfIcon', () => { if (!UI.sure(del, 'Delete?')) return; s.comm = (s.comm || []).filter(z => z.id !== c.id); saveStudents(); renderProfile(); }); del.setAttribute('aria-label', 'Delete this entry'); r.append(del); }
    tc.append(r); });
  body.append(tc);
}

/* ---------- edit: same form as the Students list ---------- */
function pfEdit(s){
  stTab = 'list'; go('stud');
  editStu = s.id; stuPhoto = s.photo || null; $('sName').value = s.name; $('sRoll').value = s.roll || ''; $('sBRoll').value = s.broll || ''; showStuPhoto(); $('sCls').value = s.cls; $('sOrg').value = s.org || ''; $('sBatch').value = s.batch || ''; $('sPhone').value = s.phone || ''; $('sParent').value = s.parent || ''; $('sNote').value = s.note || ''; $('sDob').value = s.dob || ''; $('sAadhaar').value = s.aadhaar ? s.aadhaar.replace(/(\d{4})(?=\d)/g, '$1 ') : '';
  $('sfTitle').textContent = 'Edit student'; $('sSave').textContent = 'Update student'; $('sName').scrollIntoView({behavior:'smooth', block:'center'});
}
KCCAPP.mods.push("profile");
