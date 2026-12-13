/* KCC Teacher Pro · module “nav” — Screens, back button, Home dashboard
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v44. */
/* ---------- navigation ---------- */
$('nav').addEventListener('click', e => {
  const btn = e.target.closest('button'), p = btn && btn.dataset.p; if (!p) return;
  for (const b of $('nav').children) b.classList.toggle('on', b.dataset.p === p);
  for (const id of ['home','make','bank','papers','stud','setup','office']) $('p-'+id).classList.toggle('hide', id !== p);
  window.scrollTo(0, 0);
  if (!navBusy) navSaveScroll();
  if (viewArch && p !== 'stud') exitArch();
  mkBarUpd();
  if (p === 'home') renderHome(); if (p === 'stud') renderStud(); if (p === 'make'){ fillMake(); mkGoStep(mkNextStep ?? 0); mkNextStep = null; } if (p === 'bank') renderList(); if (p === 'setup'){ fillSetup(); fillLockUI(); fillFbUI(); fillSubjUI(); fillTeachersUI(); renderSnaps(); $('bkEvery').value = String(S.bkEvery ?? 7); } if (p === 'papers'){ renderPapers(); renderPortal(); renderLib(); } if (p === 'office') renderOffice();
  navPush(); navMoreOn();
});

const HELP = {
  home:['Dashboard', ['The 6 cards show today’s key numbers; tap a card to open that work.', 'Below: recent activities, upcoming tests (from Planner reminders of type “Test”), fee collection and the performance graph.', '⚡ in the profile card opens Quick actions, 🔍 searches everything.', 'Menu: on the phone use the bar at the bottom (6 groups) or ☰ for the full list; on a big screen the menu is on the left.']],
  make:['Make paper', ['Start screen: tap New test, New worksheet or Booklet – this clears the old ticks and starts fresh. “Continue” takes you back to unfinished work.', 'Step 1 Setup: how to make it (Random / Choose myself / Blueprint), class, title, pattern and sets.', 'Step 2 Questions: tap a book tab (NCERT, Exemplar, PYQ…), open a chapter and tick questions. The bar at the bottom shows marks against the pattern. Tap “Selected” to see every ticked question section-wise and remove any with ✕.', 'Step 3 Paper: preview, then Swap / Edit / Remove any question and tap Download paper. Answer key, solutions and Layout & print settings are in the folding boxes.', 'To change a saved paper, tap “Edit questions” on it (Start screen or My papers). Its questions come back ticked in step 2; add or remove, then tap Make paper. Saving keeps the older version too.', 'Open “Paper check” before downloading: it checks marks, answers, repeats, chapter coverage, A-R, case studies and time.']],
  bank:['Question bank', ['Add one question with the form, or import many from PDF, Word or pasted text – you check them before they are saved.', 'Set chapter, level, typology and (Class X) Standard / Basic for each question. Use “Change shown questions” to set them for many at once.', '“Find similar questions” shows near-duplicates. Archive keeps a question but never uses it in papers.']],
  papers:['My papers', ['Paper library: tap a tab (PYQ, CBSE sample paper, Mock test, Pre-board) to see those papers. Open, share or publish any of them for students.', 'Papers are saved here when you download or share them. Open one to change it, or make a copy.', 'Archive old papers to keep the list short – they stay safe under “Archived”.']],
  setup:['Settings', ['Paper header: save one header per school / coaching and switch with one tap.', 'Cloud backup: log in with Google once – your work is saved to the cloud automatically.', 'Removed topics: words that Paper check warns about.']],
  'stud:list':['Students', ['Add students one by one or many at once. Each student can have a photo, roll number, batch and parent phone.']],
  'stud:att':['Attendance', ['Tap a name to mark absent, tap again for present. Nothing is saved until you tap “Mark attendance”.', 'After marking, share the class summary or message the parents of absent students.']],
  'stud:marks':['Enter marks', ['Create a test, then type the marks. Question-wise marks give chapter-wise analysis.']],
  'stud:res':['Results', ['Result sheet with ranks, PDF and WhatsApp share.', '“Monthly report to parents” sends each parent the month’s attendance, test marks and fees on WhatsApp.']],
  'stud:ana':['Analysis', ['Weak chapters for the class and for each student, and re-teach groups.']],
  'stud:plan':['Planner', ['Timetable, syllabus progress, homework and reminders. Today’s classes show on Home.']],
  'stud:fees':['Fees', ['Set a fee plan (installments or monthly). Tap “Installments” to mark each one paid with date and mode, or Edit it later.', 'Remind parents on WhatsApp or SMS; receipts can be printed or sent.']]
};
function openHelp(){ const pg = navCur().p, key = pg === 'stud' ? 'stud:' + stTab : pg, h = HELP[key] || HELP.home; $('helpTitle').textContent = 'Help · ' + h[0]; const b = $('helpBody'); b.textContent = ''; const ul = el('ul'); ul.style.paddingLeft = '18px'; h[1].forEach(t => ul.append(el('li', t))); b.append(ul); $('helpSheet').classList.remove('hide'); }
$('helpBtn').onclick = openHelp; $('helpClose').onclick = () => $('helpSheet').classList.add('hide'); $('helpSheet').onclick = e => { if (e.target === $('helpSheet')) $('helpSheet').classList.add('hide'); };
const MORE = [['My papers', () => go('papers')], ['Settings', () => go('setup')], ['Students', () => { stTab = 'list'; go('stud'); }], ['Enter marks', () => { stTab = 'marks'; go('stud'); }], ['Results', () => { stTab = 'res'; go('stud'); }], ['Analysis', () => { stTab = 'ana'; go('stud'); }], ['Fees', () => { stTab = 'fees'; go('stud'); }], ['Planner', () => { stTab = 'plan'; go('stud'); }], ['Monthly report to parents', () => { stTab = 'res'; go('stud'); setTimeout(() => $('mrCard').scrollIntoView({behavior:'smooth', block:'start'}), 80); }], ['Toppers & rank poster', () => { ofTab = 'top'; go('office'); }], ['Mistake practice sheets', () => { ofTab = 'mist'; go('office'); }], ['Doubt box', () => { ofTab = 'doubt'; go('office'); }], ['Certificates', () => { ofTab = 'cert'; go('office'); }], ['ID cards', () => { ofTab = 'id'; go('office'); }], ['Birthdays', () => { ofTab = 'bday'; go('office'); }], ['Enquiries', () => { ofTab = 'enq'; go('office'); }], ['Expenses & salary', () => { ofTab = 'exp'; go('office'); }], ['Help', () => openHelp()]];
function openMore(){ const l = $('moreList'); l.textContent = ''; MORE.forEach(([t, f], i) => { const b = el('button', t, i < 2 ? 'main' : ''); b.type = 'button'; b.onclick = () => { $('moreSheet').classList.add('hide'); f(); }; l.append(b); }); $('moreSheet').classList.remove('hide'); }
$('navMore').onclick = openMore;
$('moreSheet').onclick = e => { if (e.target === $('moreSheet')) $('moreSheet').classList.add('hide'); };
function navMoreOn(){ const p = ['papers','setup','office'].find(id => !$('p-' + id).classList.contains('hide')); $('navMore').classList.toggle('on', !!p); }
$('navAtt').onclick = () => { stTab = 'att'; go('stud'); $('atDate').value = ymd(); renderAtt(); };
/* ---------- PHONE BACK BUTTON: go to the previous screen instead of leaving the app ---------- */
let navBusy = false, navExitAt = 0, navExitOk = false;
const navCur = () => ({p: ['home','make','bank','papers','stud','setup','office'].find(id => !$('p-' + id).classList.contains('hide')) || 'home', st: stTab});
const navSame = (a, b) => !!(a && b && a.p === b.p && (a.p !== 'stud' || a.st === b.st));
function navSaveScroll(){ const h = history.state; if (h && h.kcc && !h.root) try { history.replaceState({...h, y: window.scrollY}, ''); } catch(e){} }
function navPush(){ if (navBusy) return; const c = navCur(), h = history.state; if (h && h.kcc && !h.root && navSame(h, c)) return; try { history.pushState({kcc:1, ...c, y:0}, ''); } catch(e){} }
function navToast(t){ let d = $('navToast'); if (!d){ d = el('div', null); d.id = 'navToast'; d.style.cssText = 'position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));transform:translateX(-50%);background:var(--navy);color:#fff;padding:9px 16px;border-radius:20px;font-size:14px;z-index:200;box-shadow:0 4px 14px #0004;pointer-events:none;transition:opacity .3s;white-space:nowrap'; document.body.append(d); } d.textContent = t; d.style.opacity = '1'; clearTimeout(d._t); d._t = setTimeout(() => d.style.opacity = '0', 1800); }
window.addEventListener('popstate', e => {
  const h = e.state;
  if (h && h.kcc && h.root){
    if (paperUnsaved() && !navExitOk){ try { history.pushState({kcc:1, p:navCur().p, st:stTab, y:0}, ''); } catch(err){} askExit(() => { navExitOk = true; navExitAt = Date.now(); history.back(); }); return; }
    if (Date.now() - navExitAt < 2000){ history.back(); return; }
    navExitAt = Date.now(); navToast('Press back again to close the app');
    try { history.pushState({kcc:1, p:'home', st:stTab, y:0}, ''); } catch(err){}
    if (navCur().p !== 'home'){ navBusy = true; try { go('home'); } finally { navBusy = false; } }
    return;
  }
  if (!h || !h.kcc) return;
  navBusy = true;
  try { if (h.p === 'stud') stTab = h.st || 'list'; go(h.p); } finally { navBusy = false; }
  if (h.y) setTimeout(() => window.scrollTo(0, h.y), 60);
});
try { history.replaceState({kcc:1, root:1}, ''); history.pushState({kcc:1, p:'home', st:'list', y:0}, ''); } catch(e){}
/* ---------- HOME: dashboard ---------- */
const go = p => document.querySelector(`#nav [data-p=${p}]`).click();
function brand(){
  const lg = $('brandLogo'); lg.textContent = '';
  if (S.logo){ const i = new Image(); i.src = S.logo.data; i.alt = ''; lg.append(i); lg.classList.add('img'); } else { lg.textContent = brandTxt(); lg.classList.remove('img'); }
  $('brandSub').textContent = [S.teacher, 'Test & Worksheet Maker'].filter(Boolean).join(' · ');
}
function renderHome(){
  brand();
  const days = S.lastBackup ? Math.floor((Date.now() - S.lastBackup) / 864e5) : null, bk = $('hBackup');
  bk.classList.toggle('hide', cloudFresh() || !(bank.length && (days === null || days >= 7)));
  bk.textContent = ''; bk.append(el('b', days === null ? 'No backup yet. ' : `Last backup ${days} days ago. `), document.createTextNode('Your questions, students and marks are kept only on this phone. Keep a copy in Google Drive or WhatsApp. '));
  bk.append(UI.btn('Save backup', 'small main', () => $('bkShare').click()));
  renderDash();   // see kcc-dash.js
}
KCCAPP.mods.push("nav");
