/* KCC Teacher Pro · module “menu” — Main menu in 6 groups: sidebar (big screens), bottom bar + drawer (phones), quick actions, reports
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v61. */
/* ---------- MAIN MENU: every feature in 6 groups, so a teacher always knows where to look ----------
   Dashboard · Academics · Students · Finance · Management · Tools
   Large screens: a sidebar with all groups. Phones: a bottom bar with the 6 groups (a tap opens that group's few items)
   and a ☰ drawer with everything. The screens themselves are unchanged — the menu only decides where each item leads.
   To add a feature to the menu, add one line to MENU. */
const stud = (tab, after) => { stTab = tab; go('stud'); if (after) after(); };
const office = tab => { ofTab = tab; go('office'); };
// show a page, then scroll to (and open) one part of it
function jumpTo(id){
  setTimeout(() => {
    let n = $(id); if (!n) return; setupReveal(n);
    if (n.tagName === 'DETAILS') n.open = true;
    const card = n.closest('.card') || n; if (card.classList.contains('fold') && !card.classList.contains('open')) card.querySelector(':scope > h2').click();
    card.scrollIntoView({behavior:'smooth', block:'start'});
    card.classList.add('flash'); setTimeout(() => card.classList.remove('flash'), 1400);
    const f = card.querySelector('input:not([type=hidden]),textarea'); if (f && /hwText|rmText/.test(f.id)) setTimeout(() => f.focus({preventScroll:true}), 500);
  }, 160);
}
const MENU = [
  {g:'dash', name:'Dashboard', ic:'🏠', items:[
    {id:'overview', name:'Overview', ic:'📊', hint:'Key numbers for today', page:'home', go:() => go('home')},
    {id:'quick', name:'Quick actions', ic:'⚡', hint:'New test, add question, attendance…', go:() => openQuick()}]},
  {g:'acad', name:'Academics', ic:'🎓', items:[
    {id:'bank', name:'Question bank', ic:'📚', hint:'Add, import and check questions', page:'bank', go:() => go('bank')},
    {id:'gen', name:'Test generator', ic:'📝', hint:'Make a test, worksheet or booklet', page:'make', go:() => { mkNextStep = 0; go('make'); }},
    {id:'tests', name:'My papers & tests', ic:'🗂️', hint:'Saved papers, level tests, paper library', page:'papers', go:() => go('papers'), kw:'my paper papers saved test library level'},
    {id:'portal', name:'Student portal', ic:'🌐', hint:'Publish papers and online tests (with or without PIN), student link, results', page:'papers', sub:'portal', go:() => { go('papers'); jumpTo('spCard'); }, kw:'portal online test publish link open test pin student app pdf'},
    {id:'results', name:'Results', ic:'🏅', hint:'Marks, ranks, analysis', page:'stud', tab:['res', 'marks', 'ana'], go:() => stud('res')},
    {id:'marks', name:'Enter marks', ic:'✍️', hint:'Marks sheet; fill it from photos or OMR sheets', page:'stud', tab:['marks'], go:() => stud('marks'), kw:'marks marksheet mark sheet photo omr scan camera ai'}]},
  {g:'stu', name:'Students', ic:'👥', items:[
    {id:'slist', name:'Student list', ic:'👤', hint:'Add, edit, PINs, photos', page:'stud', tab:['list'], go:() => stud('list')},
    {id:'att', name:'Attendance', ic:'✅', hint:'Mark today’s attendance', page:'stud', tab:['att'], go:() => stud('att', () => { $('atDate').value = ymd(); renderAtt(); })},
    {id:'hw', name:'Homework', ic:'📒', hint:'Give and check homework', page:'stud', tab:['plan'], sub:'hw', go:() => { stud('plan'); jumpTo('hwText'); }}]},
  {g:'fin', name:'Finance', ic:'💰', items:[
    {id:'fees', name:'Fees', ic:'💳', hint:'Plans, payments, reminders, receipts', page:'stud', tab:['fees'], go:() => stud('fees')},
    {id:'exp', name:'Expenses', ic:'🧾', hint:'Institute expenses and staff salary', page:'office', otab:'exp', go:() => office('exp')},
    {id:'reports', name:'Reports', ic:'📈', hint:'Monthly statement, fee and parent reports', go:() => openReports()}]},
  {g:'mgmt', name:'Management', ic:'🏫', items:[
    {id:'teachers', name:'Teachers', ic:'👩‍🏫', hint:'Add teachers of your institute', page:'setup', sub:'teachers', go:() => openTeachers()},
    {id:'tt', name:'Timetable', ic:'🗓️', hint:'Weekly classes and syllabus', page:'stud', tab:['plan'], sub:'tt', go:() => { stud('plan'); jumpTo('ttTitle'); }},
    {id:'notices', name:'Notices', ic:'📢', hint:'Notice board for students', page:'papers', sub:'notices', go:() => { go('papers'); jumpTo('nbDet'); }}]},
  {g:'tools', name:'Tools', ic:'🧰', items:[
    {id:'backup', name:'Backup', ic:'💾', hint:'Backup file, cloud, restore', page:'setup', sub:'backup', go:() => { go('setup'); jumpTo('bkShare'); }},
    {id:'settings', name:'Settings', ic:'⚙️', hint:'Header, app lock, subject, problems log', page:'setup', go:() => { go('setup'); }},
    {id:'ai', name:'AI tools', ic:'🤖', hint:'AI helper, smart PDF import', page:'bank', sub:'ai', go:() => { go('bank'); jumpTo('aiCard'); }},
    {id:'office', name:'Office', ic:'🏆', hint:'Toppers, certificates, ID cards, enquiries', page:'office', go:() => office(ofTab && ofTab !== 'exp' ? ofTab : 'top')}]}
];
let menuSel = 'overview';
const menuItem = id => MENU.flatMap(g => g.items.map(i => Object.assign({g:g.g}, i))).find(i => i.id === id);
function menuGo(id){
  const it = menuItem(id); if (!it) return;
  menuSel = id; closeMenus();
  try { it.go(); } catch(e) { Err.show('menu · ' + it.name, e); }
  menuMark();
}
// which item is open now (from the page shown, its tab and the last item chosen)
function menuNow(){
  const c = navCur(), sel = menuItem(menuSel);
  if (sel && sel.page === c.p && (!sel.tab || sel.tab.includes(stTab)) && (!sel.otab || sel.otab === ofTab)) return sel;
  const all = MENU.flatMap(g => g.items.map(i => Object.assign({g:g.g}, i)));
  return all.find(i => i.page === c.p && !i.sub && (!i.tab || i.tab.includes(stTab)) && (!i.otab || i.otab === ofTab)) || all.find(i => i.page === c.p) || all[0];
}
function menuMark(){
  const cur = menuNow();
  document.querySelectorAll('[data-mi]').forEach(b => { const on = b.dataset.mi === cur.id; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  document.querySelectorAll('[data-mg]').forEach(b => b.classList.toggle('on', b.dataset.mg === cur.g));
}
function menuList(target, compact){
  target.textContent = '';
  MENU.forEach(g => {
    const sec = el('div', null, 'mgrp'); sec.append(el('div', `${g.ic} ${g.name}`, 'mgh'));
    g.items.forEach(i => { const b = el('button', null, 'mitem'); b.type = 'button'; b.dataset.mi = i.id; b.append(el('span', i.ic, 'mic'), el('span', i.name, 'mnm')); if (!compact) b.title = i.hint; b.onclick = () => menuGo(i.id); sec.append(b); });
    target.append(sec);
  });
}
function buildMenus(){
  menuList($('sideNav'));
  const bar = $('botNav'); bar.textContent = '';
  MENU.forEach(g => {
    const b = el('button', null, 'bg'); b.type = 'button'; b.dataset.mg = g.g; b.setAttribute('aria-label', g.name);
    b.append(el('span', g.ic, 'bic'), el('span', g.name === 'Management' ? 'Manage' : g.name, 'bnm'));
    b.onclick = () => g.g === 'dash' ? menuGo('overview') : openGroup(g);
    bar.append(b);
  });
  menuMark();
}
function closeMenus(){ $('grpSheet').classList.add('hide'); $('drawer').classList.add('hide'); document.body.classList.remove('menuopen'); }
// phone: one group's items in a small sheet above the bottom bar
function openGroup(g){
  const sh = $('grpSheet'), box = $('grpBody');
  if (!sh.classList.contains('hide') && sh.dataset.g === g.g) return closeMenus();
  sh.dataset.g = g.g; box.textContent = '';
  box.append(el('div', `${g.ic} ${g.name}`, 'gsh'));
  const grid = el('div', null, 'gsgrid');
  g.items.forEach(i => { const b = el('button', null, 'gsi'); b.type = 'button'; b.dataset.mi = i.id; b.append(el('span', i.ic, 'mic'), el('b', i.name), el('small', i.hint)); b.onclick = () => menuGo(i.id); grid.append(b); });
  box.append(grid); $('drawer').classList.add('hide'); sh.classList.remove('hide'); menuMark();
}
function openDrawer(){ menuList($('drawerList'), true); $('grpSheet').classList.add('hide'); $('drawer').classList.remove('hide'); document.body.classList.add('menuopen'); menuMark(); setTimeout(() => { const b = $('drawerList').querySelector('.mitem.on') || $('drawerList').querySelector('.mitem'); if (b) b.focus(); }, 50); }
// Dashboard → Quick actions (the shortcuts that used to fill the Home screen)
function openQuick(){
  const A = [['📝', 'New test', () => mkNew('test')], ['📄', 'New worksheet', () => mkNew('worksheet')], ['➕', 'Add question', () => { go('bank'); jumpTo('formTitle'); }], ['📥', 'Import PDF', () => { go('bank'); jumpTo('pdfCard'); }],
    ['✅', 'Attendance', () => menuGo('att')], ['✏️', 'Enter marks', () => stud('marks')], ['🏅', 'Results', () => stud('res')], ['💳', 'Fees', () => stud('fees')],
    ['📒', 'Homework', () => menuGo('hw')], ['🏆', 'Toppers', () => office('top')], ['❓', 'Doubts', () => office('doubt')], ['📞', 'Enquiries', () => office('enq')], ['💾', 'Save backup', () => $('bkShare').click()]].concat(lockCfg ? [['🔒', 'Lock app', () => showLock('unlock')]] : []);
  const grid = el('div', null, 'qgrid');
  A.forEach(([ic, t, f]) => { const b = UI.btn('', 'qbtn', () => { UI.closeDialog(); f(); }, 'quick · ' + t); b.append(el('span', ic, 'mic'), el('span', t)); grid.append(b); });
  UI.dialog([el('h2', '⚡ Quick actions'), grid, UI.btn('Close', 'small', () => UI.closeDialog())]);
}
// Finance → Reports
function openReports(){
  const opt = (ic, t, d, f) => { const b = UI.btn('', 'rpt', () => { UI.closeDialog(); f(); }, 'report · ' + t); b.append(el('span', ic, 'mic'), el('b', t), el('small', d)); return b; };
  UI.dialog([el('h2', '📈 Reports'),
    opt('🧾', 'Monthly income & expenses', 'Fees received, expenses and salaries of a month — print or save as PDF', () => { office('exp'); jumpTo('ofBody'); }),
    opt('💳', 'Fee collection & dues', 'Who has paid, who is overdue, reminders and receipts', () => stud('fees')),
    opt('👪', 'Monthly report to parents', 'Attendance, test marks and fees of each student on WhatsApp', () => { stud('res'); jumpTo('mrCard'); }),
    opt('🏅', 'Result sheets & analysis', 'Rank lists, chapter-wise analysis, report cards', () => stud('res')),
    UI.btn('Close', 'small', () => UI.closeDialog())]);
}
// Management → Teachers (only the institute admin can add teachers)
function openTeachers(){
  go('setup');
  if (!$('tcCard').classList.contains('hide')) return jumpTo('tcCard');
  const why = !fbS.cfg ? 'First set up Cloud backup (Settings → Cloud backup), then log in with Google.' : !fbUser ? 'Log in with Google in Settings → Cloud backup.' : 'Only the institute admin (the first Gmail that set up the cloud) can add teachers.';
  UI.dialog([el('h2', '👩‍🏫 Teachers'), el('p', 'Here the institute admin adds the other teachers (by Gmail and subject) and sends them an invite.'), el('p', why, 'hint'), UI.btn('Open Cloud backup', 'small main', () => { UI.closeDialog(); jumpTo('fbCard'); }), UI.btn('Close', 'small', () => UI.closeDialog())]);
}
$('navMenuBtn').onclick = () => $('drawer').classList.contains('hide') ? openDrawer() : closeMenus();
$('drawer').onclick = e => { if (e.target === $('drawer')) closeMenus(); };
$('drawerClose').onclick = closeMenus;
$('grpSheet').onclick = e => { if (e.target === $('grpSheet')) closeMenus(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && (!$('drawer').classList.contains('hide') || !$('grpSheet').classList.contains('hide'))) closeMenus(); });
// keep the menu in step with every page change (old shortcuts, back button, cards on the dashboard…)
$('nav').addEventListener('click', () => { closeMenus(); setTimeout(menuMark, 0); });   // also runs on the phone's Back button
buildMenus();
KCCAPP.mods.push("menu");
