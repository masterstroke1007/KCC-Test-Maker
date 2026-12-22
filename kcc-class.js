/* KCC Teacher Pro · module “class” — Students, sessions, school groups, fees, marks, attendance, planner
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v75. */
/* ---------- STUDENTS, MARKS, RESULTS, ANALYSIS ---------- */
let students = [], results = [];
/* ---------- SESSIONS: closing a session keeps a read-only copy of its students, marks, attendance, homework, syllabus ---------- */
var arch = [], viewArch = null, live = null;
Store.define('arch', {label:'old sessions', get:() => arch, set:v => { arch = v; }, sync:{part:'misc', arr:true, id:'ses'}});
function saveArch(){ return Store.save('arch'); }
const sesName = (d = new Date()) => { const y = d.getFullYear() - (d.getMonth() < 3 ? 1 : 0); return `${y}-${String((y + 1) % 100).padStart(2, '0')}`; };
const nextSes = s => { const y = parseInt(s) || new Date().getFullYear(); return `${y + 1}-${String((y + 2) % 100).padStart(2, '0')}`; };
if (!S.session) S.session = sesName();
function roNote(){ status(`You are looking at the old session ${viewArch.ses}. Nothing can be changed there. Choose the current session at the top of Class.`, true); }
function enterArch(a){
  if (!viewArch){ orgView(null); orgEdit = null; }   // old sessions show every group together
  if (!viewArch) live = {students, results, att:plan.att, syl:plan.syl, hw:plan.hw};
  viewArch = a; students = a.students || []; results = a.results || []; plan.att = a.att || {}; plan.syl = a.syl || {}; plan.hw = a.hw || [];
}
function exitArch(){ if (!viewArch) return; students = live.students; results = live.results; plan.att = live.att; plan.syl = live.syl; plan.hw = live.hw; viewArch = null; live = null; curRes = null; orgView(''); }
function renderSes(){
  $('sesNow').textContent = viewArch ? viewArch.ses + ' (old)' : S.session;
  const sel = $('sesView'); sel.textContent = '';
  const o = el('option', `${S.session} (current)`); o.value = ''; sel.append(o);
  arch.slice().sort((a, b) => b.ses.localeCompare(a.ses)).forEach(a => { const x = el('option', `${a.ses} (old, read only)`); x.value = a.ses; sel.append(x); });
  sel.value = viewArch ? viewArch.ses : ''; sel.classList.toggle('hide', !arch.length);
  const ro = $('sesRo'); ro.classList.toggle('hide', !viewArch); ro.textContent = viewArch ? `Old session ${viewArch.ses}: ${viewArch.students.filter(s => !s.left).length} students, ${viewArch.results.length} tests. Read only.` : '';
  $('sesNew').classList.toggle('hide', !!viewArch);
  for (const id of ['pinCard']) $(id).classList.toggle('hide', !!viewArch || !!ORG.cur);
  renderOrg();
  document.querySelector('#st-list .twocol').classList.toggle('hide', !!viewArch);
}
$('sesView').onchange = () => { const v = $('sesView').value; if (!v) exitArch(); else enterArch(arch.find(a => a.ses === v)); $('sesBox').classList.add('hide'); curRes = null; renderStud(); };
$('sesNew').onclick = () => { $('sesBox').classList.toggle('hide'); $('sesName').value = nextSes(S.session); delete $('sesGo').dataset.sure; $('sesGo').textContent = 'Start new session'; };
$('sesCancel').onclick = () => $('sesBox').classList.add('hide');
$('sesGo').onclick = async () => {
  const name = $('sesName').value.trim(), b = $('sesGo');
  if (!/^\d{4}-\d{2,4}$/.test(name)) return status('Write the session like 2027-28.', true);
  if (name === S.session || arch.some(a => a.ses === name)) return status(`Session ${name} already exists.`, true);
  if (!UI.sure(b, `Tap again to close ${S.session} and start ${name}`)) return;
  await makeSnap('before').catch(Err.quiet);
  orgView(null);   // the session closes for every group (KCC and schools) together
  arch = arch.filter(a => a.ses !== S.session).concat({ses:S.session, at:Date.now(), students:JSON.parse(JSON.stringify(students)), results:JSON.parse(JSON.stringify(results)), att:plan.att, syl:plan.syl, hw:plan.hw});
  let up = 0, out = 0;
  if ($('sesPromote').checked) students.forEach(s => { if (s.left) return; if (s.cls === 'XII'){ s.left = true; out++; } else { s.cls = CLS[CLS.indexOf(s.cls) + 1]; up++; } });
  const old = S.session, shift = (parseInt(name) || 0) - (parseInt(old) || 0);
  students.forEach(s => { s.pays = []; delete s.remind; if (s.fee && s.fee.t === 'y' && s.fee.first) s.fee.first = (parseInt(s.fee.first) + shift) + s.fee.first.slice(4); if (s.fee && s.fee.t === 'm') s.fee.from = `${parseInt(name)}-04`; });
  S.session = name; S.rcpt = 0; results = []; curRes = null; plan.att = {}; plan.syl = {}; plan.hw = [];
  saveArch(); saveS(); saveStudents(); saveResults(); savePlan(); orgView('');
  $('sesBox').classList.add('hide'); renderStud();
  status(`Session ${name} started. ${old} is kept under Old sessions.` + (up ? ` ${up} students moved up a class.` : '') + (out ? ` ${out} Class XII students marked as left.` : '') + (students.some(s => s.pin) ? ' PINs were updated for the new classes.' : ''));
};
// Aadhaar check: 12 digits, does not start with 0 or 1, Verhoeff check digit
function aadhaarOk(n){
  if (!/^[2-9]\d{11}$/.test(n)) return false;
  const d = [[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]];
  const p = [[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]];
  let c = 0; n.split('').reverse().forEach((x, i) => { c = d[c][p[i % 8][+x]]; }); return c === 0;
}
/* ---------- GROUPS (v71): KCC students and school students are kept apart.
   S.orgs = [{id, name}] lists the schools. A student or a test of a school carries org:id (no org = KCC).
   The Students screen shows one group at a time: `students` and `results` hold only that group, the others wait in ORG.rest / ORG.restR.
   Saving, backups, restore and cloud sync always see everything (Store get = shown + waiting; Store set splits again).
   A school's attendance is kept under "X@id|batch|date", so it never mixes with KCC's "X|batch|date". Leaving the Students screen goes back to KCC. */
const ORG = {cur:'', rest:[], restR:[]};
const orgOf = x => (x && x.org) || '';
const ck = s => s.org ? s.cls + '@' + s.org : s.cls;            // attendance key part of this student
const ckCur = cls => ORG.cur ? cls + '@' + ORG.cur : cls;       // attendance key part of the class shown on screen
const orgList = () => Array.isArray(S.orgs) ? S.orgs : [];
const orgName = id => !id ? 'KCC' : (orgList().find(o => o.id === id) || {name:'School'}).name;
const clsTxt = c => { const [k, o] = String(c).split('@'); return o ? `${k} · ${orgName(o)}` : k; };
const stuAll = () => ORG.rest.length ? students.concat(ORG.rest) : students;
const resAll = () => ORG.restR.length ? results.concat(ORG.restR) : results;
const stuMain = () => stuAll().filter(s => !s.org);            // KCC students only (fees, student login PINs, online tests)
function orgTag(){ if (ORG.cur) results.forEach(r => { if (r && r.org === undefined) r.org = ORG.cur; }); }   // a test made while a school is shown belongs to that school
function orgView(id){   // id: '' = KCC, a school's id, or null = everything together (closing a session, old sessions)
  orgTag(); const a = stuAll(), r = resAll(); ORG.cur = id;
  if (id === null){ students = a; results = r; ORG.rest = []; ORG.restR = []; return; }
  students = a.filter(x => orgOf(x) === id); ORG.rest = a.filter(x => orgOf(x) !== id);
  results = r.filter(x => orgOf(x) === id); ORG.restR = r.filter(x => orgOf(x) !== id);
}
function orgGo(id){ if (viewArch) return; orgView(id); curRes = null; clearStuForm(); $('sStatus').textContent = ''; renderStud(); }
let orgEdit = null;   // null · 'add' · 'ren'
function renderOrg(){
  const bar = $('orgBar'), note = $('orgNote'); bar.textContent = ''; note.textContent = '';
  bar.classList.toggle('hide', !!viewArch); note.classList.toggle('hide', !!viewArch || !ORG.cur);
  if (!viewArch && ORG.cur !== null && ORG.cur && !orgList().some(o => o.id === ORG.cur)) orgView('');
  if (viewArch) return;
  const all = stuAll().filter(s => !s.left), cnt = id => all.filter(s => orgOf(s) === id).length;
  const seg = el('div', null, 'seg orgSeg'); seg.setAttribute('role', 'tablist'); seg.setAttribute('aria-label', 'Group');
  [['', 'KCC']].concat(orgList().map(o => [o.id, o.name])).forEach(([id, nm]) => {
    const b = el('button', null, ORG.cur === id ? 'on' : ''); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', ORG.cur === id);
    b.append(document.createTextNode((id ? '🏫 ' : '') + nm + ' '), el('span', String(cnt(id)), 'orgN')); b.onclick = () => orgGo(id); seg.append(b); });
  const top = el('div', null, 'orgTop'); top.append(el('span', 'Group', 'orgLbl'), seg); bar.append(top);
  const tools = el('div', null, 'bar orgTools');
  if (orgEdit){
    const inp = el('input'); inp.type = 'text'; inp.maxLength = 60; inp.id = 'orgName'; inp.setAttribute('aria-label', 'School name');
    inp.placeholder = 'e.g. The Dev Public School'; inp.value = orgEdit === 'ren' ? orgName(ORG.cur) : (orgList().length ? '' : 'The Dev Public School');
    const ok = UI.btn(orgEdit === 'ren' ? 'Save name' : 'Add school', 'small main', () => {
      const nm = inp.value.trim().replace(/\s+/g, ' '); if (!nm) return UI.toast('Type the school name first', {err:true});
      if (orgList().some(o => o.name.toLowerCase() === nm.toLowerCase() && o.id !== (orgEdit === 'ren' ? ORG.cur : ''))) return UI.toast('This school is already there', {err:true});
      if (orgEdit === 'ren'){ const o = orgList().find(x => x.id === ORG.cur); if (o) o.name = nm; saveS(); orgEdit = null; UI.toast('Name saved'); renderStud(); return; }
      const id = 'o' + Date.now().toString(36); S.orgs = orgList().concat({id, name:nm}); saveS(); orgEdit = null;
      UI.toast(`${nm} added. Now add its students.`); orgGo(id);
    }, 'add school');
    inp.onkeydown = e => { if (e.key === 'Enter'){ e.preventDefault(); ok.click(); } };
    tools.append(inp, ok, UI.btn('Cancel', 'small', () => { orgEdit = null; renderOrg(); }));
    bar.append(tools); setTimeout(() => inp.focus(), 30);
  } else {
    tools.append(UI.btn('+ School', 'small', () => { orgEdit = 'add'; renderOrg(); }, 'new school'));
    if (ORG.cur){
      tools.append(UI.btn('Rename', 'small', () => { orgEdit = 'ren'; renderOrg(); }, 'rename school'));
      const del = UI.btn('Remove school', 'small danger', () => {
        if (stuAll().some(s => orgOf(s) === ORG.cur)) return UI.toast('Move or delete its students first. Only an empty school can be removed.', {err:true, ms:6000});
        if (!UI.sure(del, 'Tap again to remove')) return;
        S.orgs = orgList().filter(o => o.id !== ORG.cur); saveS(); UI.toast('School removed'); orgGo('');
      }, 'remove school'); tools.append(del);
    }
    bar.append(tools);
  }
  if (ORG.cur) note.textContent = `Showing only ${orgName(ORG.cur)} students. Their attendance, marks and reports stay separate from KCC. Fees and student login PINs are for KCC only.`;
  // the Group box in the student form
  const so = $('sOrg'), keep = so.value; so.textContent = '';
  [['', 'KCC']].concat(orgList().map(o => [o.id, o.name])).forEach(([id, nm]) => { const o = el('option', nm); o.value = id; so.append(o); });
  so.value = [...so.options].some(o => o.value === keep) && editStu ? keep : (ORG.cur || '');
  $('sOrgBox').classList.toggle('hide', !orgList().length);
}
Store.define('students', {label:'students', readOnly:() => !!viewArch, after:[() => pinMark(), () => repMark()], get:() => stuAll(), set:v => { students = Array.isArray(v) ? v : []; ORG.rest = []; if (ORG.cur !== null) orgView(ORG.cur); }, sync:{part:'stu', arr:true, id:'id'}});
Store.define('results', {label:'marks', readOnly:() => !!viewArch, after:[() => repMark()], get:() => { orgTag(); return resAll(); }, set:v => { results = Array.isArray(v) ? v : []; ORG.restR = []; if (ORG.cur !== null) orgView(ORG.cur); }, sync:{part:'res', arr:true, id:'id'}});
function saveStudents(){ const p = Store.save('students'); if (ORG.cur !== null && !viewArch) orgView(ORG.cur); return p; }   // re-sort into groups (a student may have moved)
function saveResults(){ return Store.save('results'); }
const CLS = ['IX','X','XI','XII'];
const byRoll = (a, b) => (parseFloat(a.roll) || 1e9) - (parseFloat(b.roll) || 1e9) || String(a.roll || '').localeCompare(String(b.roll || '')) || a.name.localeCompare(b.name);
const batches = cls => [...new Set(students.filter(s => !cls || s.cls === cls).map(s => s.batch).filter(Boolean))].sort();
const pct = (m, mx) => mx ? Math.round(m / mx * 1000) / 10 : 0;
function grade(p){ return p >= 91 ? 'A1' : p >= 81 ? 'A2' : p >= 71 ? 'B1' : p >= 61 ? 'B2' : p >= 51 ? 'C1' : p >= 41 ? 'C2' : p >= 33 ? 'D' : 'E'; }
const num = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : null; };
let stTab = 'list', editStu = null, stuPhoto = null;
function avatar(s, cls){ const a = el('div', null, 'avatar' + (cls ? ' ' + cls : '')); if (s && s.photo){ const i = new Image(); i.src = s.photo; i.alt = ''; a.append(i); } else a.textContent = s ? s.name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase() : ''; return a; }
function showStuPhoto(){ const p = $('sPhotoPrev'); p.textContent = ''; if (stuPhoto){ const i = new Image(); i.src = stuPhoto; i.alt = ''; p.append(i); } else p.textContent = ($('sName').value.trim().split(/\s+/).map(w => w[0] || '').slice(0, 2).join('') || '?').toUpperCase(); $('sPhotoDel').classList.toggle('hide', !stuPhoto); }
$('sCam').onchange = $('sPhoto').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const img = await loadImg(URL.createObjectURL(f)), sz = 240, k = Math.min(img.width, img.height), [c, g] = cv(sz, sz);
    g.fillStyle = '#fff'; g.fillRect(0, 0, sz, sz); g.drawImage(img, (img.width - k) / 2, (img.height - k) / 2 * 0.6, k, k, 0, 0, sz, sz);
    stuPhoto = c.toDataURL('image/jpeg', 0.78); showStuPhoto(); $('sStatus').textContent = 'Photo added. Press Save.'; }
  catch(err) { $('sStatus').textContent = 'Could not read that photo.'; }
};
$('sPhotoDel').onclick = () => { stuPhoto = null; showStuPhoto(); };
$('sName').addEventListener('input', () => { if (!stuPhoto) showStuPhoto(); });
function fillBatchUI(){
  const dl = $('batchList'); dl.textContent = ''; batches().forEach(b => { const o = el('option'); o.value = b; dl.append(o); });
  for (const [id, clsId] of [['slBatch', 'slCls'], ['mtBatch', 'mtCls']]){
    const sel = $(id), keep = sel.value; sel.textContent = ''; const a = el('option', 'All batches'); a.value = ''; sel.append(a);
    batches($(clsId).value).forEach(b => { const o = el('option', b); o.value = b; sel.append(o); }); sel.value = [...sel.options].some(o => o.value === keep) ? keep : '';
  }
}
function renderStud(){
  if (ORG.cur === null && !viewArch) orgView('');
  { const fb = $('stTabs').querySelector('[data-v=fees]'); fb.classList.toggle('hide', !!ORG.cur); if (ORG.cur && stTab === 'fees') stTab = 'list'; }
  renderSes();
  const grp = stGroup(stTab);
  for (const b of $('stTabs').children) b.classList.toggle('on', b.dataset.v === grp.k);
  const sub = $('stSub'); sub.textContent = ''; sub.classList.toggle('hide', grp.tabs.length < 2);
  grp.tabs.forEach(([v, l]) => { const b = el('button', l, v === stTab ? 'on' : ''); b.type = 'button'; b.dataset.v = v; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', v === stTab); sub.append(b); });
  for (const t of ['list','att','marks','res','ana','plan','fees']) $('st-' + t).classList.toggle('hide', t !== stTab);
  fillBatchUI();
  if (stTab === 'list'){ renderStuList(); pinInfo(); } if (stTab === 'marks') fillTestSelect(); if (stTab === 'res'){ renderResult(); renderMR(); } if (stTab === 'ana') renderAnalysis(); if (stTab === 'att') renderAtt(); if (stTab === 'plan') renderPlan(); if (stTab === 'fees') renderFees();
  if (!$('p-stud').classList.contains('hide')){ $('navAtt').classList.toggle('on', stTab === 'att'); document.querySelector('#nav [data-p=stud]').classList.toggle('on', stTab !== 'att'); }
}
// 4 main tabs; Attendance and Marks have small sub-tabs (the last one used opens again)
const ST_GROUPS = [{k:'list', tabs:[['list', 'Students']]}, {k:'att', tabs:[['att', 'Mark attendance'], ['plan', 'Planner & homework']]}, {k:'marks', tabs:[['marks', 'Enter marks'], ['res', 'Results'], ['ana', 'Analysis']]}, {k:'fees', tabs:[['fees', 'Fees']]}];
const stGroup = v => ST_GROUPS.find(g => g.tabs.some(x => x[0] === v)) || ST_GROUPS[0];
const stLast = {};
$('stTabs').onclick = e => { const v = e.target.closest('button') && e.target.closest('button').dataset.v; if (!v) return; navSaveScroll(); const g = stGroup(v); stTab = stLast[g.k] || g.tabs[0][0]; renderStud(); navPush(); };
$('stSub').onclick = e => { const b = e.target.closest('button'); if (!b || !b.dataset.v) return; navSaveScroll(); stTab = b.dataset.v; stLast[stGroup(stTab).k] = stTab; renderStud(); navPush(); };
/* --- student list --- */
function clearStuForm(){ editStu = null; stuPhoto = null; ['sName','sRoll','sBRoll','sPhone','sParent','sNote','sAadhaar','sDob'].forEach(id => $(id).value = ''); $('sOrg').value = ORG.cur || ''; showStuPhoto(); $('sfTitle').textContent = 'Add a student'; $('sSave').textContent = 'Save student'; }
$('sClear').onclick = () => { clearStuForm(); $('sStatus').textContent = ''; };
$('sSave').onclick = () => {
  const name = $('sName').value.trim(); if (!name) return ($('sStatus').textContent = 'Type the name first.');
  const rec = {id:editStu || uid(), name, roll:$('sRoll').value.trim(), broll:$('sBRoll').value.trim(), cls:$('sCls').value, batch:$('sBatch').value.trim(), phone:$('sPhone').value.trim(), parent:$('sParent').value.trim(), note:$('sNote').value.trim()};
  if ($('sDob').value) rec.dob = $('sDob').value;
  const og = orgList().length ? $('sOrg').value : (ORG.cur || ''); if (og) rec.org = og;   // the group (KCC or a school)
  if (stuPhoto) rec.photo = stuPhoto;
  const ad = $('sAadhaar').value.replace(/\D/g, '');
  if (ad){ if (!aadhaarOk(ad)){ $('sStatus').textContent = 'That is not a valid Aadhaar number. Check all 12 digits again, or leave it empty.'; return; } if (students.some(s => s.id !== rec.id && s.aadhaar === ad)){ $('sStatus').textContent = 'This Aadhaar number is already saved for another student.'; return; } rec.aadhaar = ad; }
  if (rec.broll && students.some(s => s.id !== rec.id && s.broll === rec.broll)){ $('sStatus').textContent = `Board roll no. ${rec.broll} is already given to another student.`; return; }
  const old = students.find(s => s.id === rec.id); if (old){ for (const k of Object.keys(old)) if (!(k in rec) && !['photo','aadhaar','dob','org'].includes(k)) rec[k] = old[k]; } else rec.added = Date.now();
  if (!old && rec.roll && students.some(s => s.cls === rec.cls && (s.batch || '') === rec.batch && s.roll === rec.roll && !s.left)){ $('sStatus').textContent = `Roll ${rec.roll} is already used in this class/batch. Change the roll no.`; return; }
  const moved = orgOf(rec) !== (ORG.cur || '');
  students = old ? students.map(s => s.id === rec.id ? rec : s) : students.concat(rec); saveStudents();
  if (moved){ $('sStatus').textContent = `${name} saved in ${orgName(orgOf(rec))}.`; UI.toast(`${name} is now in ${orgName(orgOf(rec))}`, {act:['Show', () => orgGo(orgOf(rec))]}); clearStuForm(); renderStuList(); fillBatchUI(); return; }
  $('sStatus').textContent = old ? 'Student updated.' : `${name} added.`; UI.toast(old ? `${name} updated` : `${name} added`, {act:['Open profile', () => openProfile(students.find(x => x.id === rec.id))]}); const keep = [$('sCls').value, $('sBatch').value]; clearStuForm(); [$('sCls').value, $('sBatch').value] = keep;
  const r = parseInt(rec.roll); if (!old && r) $('sRoll').value = r + 1;
  renderStuList(); fillBatchUI(); $('sName').focus();
};
$('smAdd').onclick = () => {
  const cls = $('smCls').value, batch = $('smBatch').value.trim(); let n = 0, skip = 0;
  $('smText').value.split('\n').map(l => l.trim()).filter(Boolean).forEach(l => {
    const p = (/[\t,;]/.test(l) ? l.split(/\t|,|;/) : l.split(/\s{2,}/)).map(x => x.trim()); while (p.length && !p[p.length - 1]) p.pop(); if (!p.length || !p.some(Boolean)) return;
    let roll = '', name, phone = '';
    let broll = '';
    if (/^\d+[a-z]?$/i.test(p[0]) && p.length > 1){ roll = p[0]; name = p[1]; phone = p[2] || ''; broll = p[3] || ''; } else { name = p[0]; phone = p[1] || ''; broll = p[2] || ''; }
    if (phone && (phone.replace(/\D/g, '').length < 10)){ broll = broll || phone; phone = ''; }
    if (!name || /^name$/i.test(name)){ skip++; return; }
    if (students.some(s => s.cls === cls && (s.batch || '') === batch && s.name.toLowerCase() === name.toLowerCase() && !s.left)){ skip++; return; }
    students.push({id:uid(), name, roll, broll:broll.replace(/[^\w-]/g, ''), cls, batch, phone:phone.replace(/[^\d+ ]/g, ''), parent:'', note:'', added:Date.now(), ...(ORG.cur ? {org:ORG.cur} : {})}); n++;
  });
  saveStudents(); $('smText').value = ''; UI.toast(`${n} students added` + (skip ? ` · ${skip} skipped` : ''), {err:!n}); $('smStatus').textContent = `${n} students added.` + (skip ? ` ${skip} line(s) skipped (already added or no name).` : '');
  $('slCls').value = cls; fillBatchUI(); $('slBatch').value = batch; renderStuList();
};
for (const id of ['slCls','slBatch','slArch']) $(id).onchange = () => { if (id === 'slCls') fillBatchUI(); renderStuList(); };
$('slFind').oninput = () => renderStuList();
function renderStuList(){
  const cls = $('slCls').value, bt = $('slBatch').value, f = $('slFind').value.trim().toLowerCase(), arch = $('slArch').checked;
  const rows = students.filter(s => (!cls || s.cls === cls) && (!bt || s.batch === bt) && (arch || !s.left) && (!f || [s.name, s.roll, s.broll, s.phone, s.parent].join(' ').toLowerCase().includes(f))).sort((a, b) => CLS.indexOf(a.cls) - CLS.indexOf(b.cls) || (a.batch || '').localeCompare(b.batch || '') || byRoll(a, b));
  $('stCount').textContent = `${ORG.cur ? orgName(ORG.cur) + ' · ' : ''}Students · ${students.filter(s => !s.left).length}`;
  const list = $('slList'); list.textContent = '';
  if (!rows.length) list.append(el('p', students.length ? 'No students match.' : 'No students yet. Add them above.', 'hint'));
  pinInfo();
  rows.forEach(s => {
    const it = el('div', null, 'item stu' + (s.left ? ' left' : '')), top = el('div');
    { const av = avatar(s); av.classList.add('tap'); av.onclick = () => openProfile(s); it.append(av); }
    { const nb = el('b', `${s.roll ? s.roll + '. ' : ''}${s.name}`); nb.className = 'tap'; nb.onclick = () => openProfile(s); top.append(nb); } if (s.left) top.append(el('span', 'Left', 'badge d'));
    const tests = results.filter(r => r.marks[s.id] && !r.marks[s.id].ab && r.marks[s.id].total != null);
    const avg = tests.length ? Math.round(tests.reduce((t, r) => t + pct(r.marks[s.id].total, r.max), 0) / tests.length) : null;
    it.append(top, el('div', `Class ${s.cls}${s.batch ? ' · ' + s.batch : ''}${s.broll ? ' · Board roll ' + s.broll : ''}${s.phone ? ' · ' + s.phone : ''}${tests.length ? ` · ${tests.length} test${tests.length > 1 ? 's' : ''}, average ${avg}%` : ''}${s.pin ? ' · PIN ' + s.pin : ''}${s.aadhaar ? ' · Aadhaar XXXX-XXXX-' + s.aadhaar.slice(-4) : ''}`, 'tag'));
    const b = el('div', null, 'b');
    const ed = el('button', 'Edit', 'small'); ed.onclick = () => { editStu = s.id; stuPhoto = s.photo || null; $('sName').value = s.name; $('sRoll').value = s.roll || ''; $('sBRoll').value = s.broll || ''; showStuPhoto(); $('sCls').value = s.cls; $('sOrg').value = s.org || ''; $('sBatch').value = s.batch || ''; $('sPhone').value = s.phone || ''; $('sParent').value = s.parent || ''; $('sNote').value = s.note || ''; $('sDob').value = s.dob || ''; $('sAadhaar').value = s.aadhaar ? s.aadhaar.replace(/(\d{4})(?=\d)/g, '$1 ') : ''; $('sfTitle').textContent = 'Edit student'; $('sSave').textContent = 'Update student'; $('sName').scrollIntoView({behavior:'smooth', block:'center'}); };
    const rp = el('button', 'Report', 'small'); rp.onclick = () => { stTab = 'ana'; anTab = 'stu'; $('anCls').value = s.cls; renderStud(); $('anStuSel').value = s.id; renderStuAna(); };
    const lv = el('button', s.left ? 'Back in class' : 'Mark as left', 'small'); lv.onclick = () => { s.left = !s.left; saveStudents(); renderStuList(); UI.toast(s.left ? `${s.name} marked as left` : `${s.name} is back in class`, {undo:() => { s.left = !s.left; saveStudents(); renderStuList(); UI.toast('Changed back'); }}); };
    const del = el('button', 'Delete', 'small'); del.onclick = () => { if (!UI.sure(del, 'Tap again (marks also go)')) return; makeSnap('before').catch(Err.quiet); students = students.filter(x => x.id !== s.id); results.forEach(r => delete r.marks[s.id]); saveStudents(); saveResults(); renderStuList(); };
    const abB = el('button', 'Absent & tests', 'small'); abB.onclick = () => openAbsence(s);
    const pf = el('button', 'Profile', 'small main'); pf.onclick = () => openProfile(s);
    const more = el('div', null, 'more hide'), mb = el('button', '⋯ More', 'small'); mb.setAttribute('aria-expanded', 'false');
    mb.onclick = () => { const open = more.classList.toggle('hide') === false; mb.setAttribute('aria-expanded', open); mb.textContent = open ? '✕ Less' : '⋯ More'; };
    b.append(pf);
    const ph = phoneOf(s); if (ph){ const w = el('a', 'WhatsApp', 'small btnlink'); w.href = waUrl(ph, ''); w.target = '_blank'; w.rel = 'noopener'; b.append(w); }
    b.append(mb);
    if (viewArch) more.append(abB, rp);
    else { more.append(abB, ed, rp); if (s.pin && !s.left){ const sp = el('button', 'Send PIN', 'small'); sp.onclick = () => sendPin(s); const np = el('button', 'New PIN', 'small'); np.onclick = () => { if (!UI.sure(np, 'Tap again: old PIN stops')) return; newPin(s); }; more.append(sp, np); } more.append(lv, del); }
    ed.addEventListener('click', () => UI.toast(`Editing ${s.name} – change the details above and tap “Update student”.`));
    it.append(b, more); list.append(it);
  });
}
/* --- marks entry --- */
let curRes = null, mtStu = 0;
function testQs(rec){ // question list (Set A) of a paper from My papers
  const out = []; let n = 0; if (!rec || !rec.paper) return out;
  rec.paper.sets[0].sections.forEach(sec => sec.qs.forEach(q => out.push({n:++n, max:sec.marks, sec:sec.key, ch:q.ch || '', tp:q.tp || '', diff:q.diff || 'Medium', ...(q.id ? {id:q.id} : {})})));
  return out;
}
function fillTestSelect(){
  const sel = $('mtTest'), keep = sel.value; sel.textContent = '';
  const g1 = el('optgroup'); g1.label = 'Papers made in this app';
  papers.filter(p => p.status === 'done').forEach(p => { const o = el('option', `${p.name} · Class ${p.cls} · ${p.marks} marks · ${new Date(p.date).toLocaleDateString('en-IN', {day:'numeric', month:'short'})}`); o.value = 'p:' + p.id; g1.append(o); });
  const o2 = el('option', 'Another test (not made in this app)'); o2.value = 'other';
  if (g1.children.length) sel.append(g1);
  if (libs.length){ const g3 = el('optgroup'); g3.label = 'From paper library'; libs.slice().sort((a, b) => a.title.localeCompare(b.title)).forEach(x => { const o = el('option', `${x.title} · Class ${x.cls}${x.bp ? ` · ${x.bp.reduce((t, q) => t + q.max, 0)} marks` : ''}`); o.value = 'l:' + x.id; g3.append(o); }); sel.append(g3); }
  sel.append(o2);
  if (results.length){ const g2 = el('optgroup'); g2.label = 'Open saved marks'; results.slice().sort((a, b) => b.date - a.date).forEach(r => { const o = el('option', `${r.name} · Class ${r.cls}${r.batch ? ' · ' + r.batch : ''}`); o.value = 'r:' + r.id; g2.append(o); }); sel.append(g2); }
  sel.value = [...sel.querySelectorAll('option')].some(o => o.value === keep) ? keep : sel.querySelector('option').value;
  mtTestChanged(); mtPickSync(!keep);
}
/* ---- test chooser: search instead of a long list. Nothing shows until you type; the hidden <select> still holds the value ---- */
const MTP = {cls:'', open:false};
function mtItems(){
  const out = [];
  papers.filter(p => p.status === 'done').forEach(p => out.push({v:'p:' + p.id, ic:'📝', name:p.name, cls:p.cls, sub:`Made in this app · ${p.marks} marks · ${new Date(p.date).toLocaleDateString('en-IN', {day:'numeric', month:'short'})}`, at:p.date || 0}));
  libs.forEach(x => out.push({v:'l:' + x.id, ic:'📚', name:x.title, cls:x.cls, sub:'Paper library', at:0}));
  results.forEach(r => out.push({v:'r:' + r.id, ic:'✅', name:r.name, cls:r.cls, sub:`Marks saved${r.batch ? ' · ' + r.batch : ''}${r.dateText ? ' · ' + r.dateText : ''}`, at:r.date || 0}));
  return out;
}
function mtPickShow(it){
  $('mtChosen').classList.toggle('hide', !it); $('mtFind').classList.toggle('hide', !!it);
  if (it){ $('mtChIc').textContent = it.ic; $('mtChName').textContent = it.name; $('mtChSub').textContent = `Class ${it.cls} · ${it.sub}`; }
}
function mtPickSync(fresh){
  const v = $('mtTest').value, it = mtItems().find(x => x.v === v);
  if (MTP.open || fresh || !it){ mtPickShow(v === 'other' ? {ic:'✏️', name:'Another test', cls:$('mtCls').value, sub:'type its name and marks below'} : null); if (v !== 'other') $('mtChosen').classList.add('hide'), $('mtFind').classList.remove('hide'); }
  else mtPickShow(it);
  const chips = $('mtChips'); chips.textContent = '';
  [...new Set(mtItems().map(x => x.cls))].sort().forEach(c => { const b = el('button', 'Class ' + c, 'chip' + (MTP.cls === c ? ' on' : '')); b.type = 'button'; b.setAttribute('aria-pressed', MTP.cls === c); b.onclick = () => { MTP.cls = MTP.cls === c ? '' : c; mtPickSync(true); mtFindRun(); }; chips.append(b); });
  mtFindRun();
}
function mtFindRun(){
  const q = $('mtQ').value.trim().toLowerCase(), box = $('mtRes'); box.textContent = '';
  if (q.length < 2 && !MTP.cls){ box.append(el('p', mtItems().length ? 'Type 2–3 letters of the test name, or tap a class.' : 'No tests yet. Make a paper, or tap “Another test”.', 'hint')); return; }
  const words = q.split(/\s+/).filter(Boolean);
  const list = mtItems().filter(x => (!MTP.cls || x.cls === MTP.cls) && words.every(w => (x.name + ' ' + x.sub + ' class ' + x.cls).toLowerCase().includes(w))).sort((a, b) => b.at - a.at);
  if (!list.length){ box.append(el('p', 'No test with that name. Check the spelling, or tap “Another test”.', 'hint')); return; }
  list.slice(0, 30).forEach(x => { const b = el('button', null, 'mtItem'); b.type = 'button'; b.setAttribute('role', 'option');
    b.append(el('span', x.ic, 'mtIc'), el('span', null, 'grow')); b.lastChild.append(el('b', x.name), el('span', ` Class ${x.cls} · ${x.sub}`, 'hint'));
    b.onclick = () => { $('mtTest').value = x.v; MTP.open = false; mtTestChanged(); mtPickShow(x); }; box.append(b); });
  if (list.length > 30) box.append(el('p', `${list.length - 30} more — type more letters.`, 'hint'));
}
$('mtQ').oninput = mtFindRun;
$('mtChange').onclick = () => { MTP.open = true; $('mtQ').value = ''; mtPickSync(); $('mtQ').focus(); };
$('mtNew').onclick = () => { $('mtTest').value = 'other'; MTP.open = false; mtTestChanged(); mtPickShow({ic:'✏️', name:'Another test', cls:$('mtCls').value, sub:'type its name and marks below'}); $('mtName').focus(); };
function mtTestChanged(){
  const v = $('mtTest').value; $('mtOther').classList.toggle('hide', v !== 'other');
  if (v.startsWith('p:')){ const p = papers.find(x => 'p:' + x.id === v); if (p){ $('mtCls').value = p.cls; fillBatchUI(); } }
  if (v.startsWith('l:')){ const x = libs.find(y => 'l:' + y.id === v); if (x){ $('mtCls').value = x.cls; fillBatchUI(); } }
  if (v.startsWith('r:')){ const r = results.find(x => 'r:' + x.id === v); if (r){ $('mtCls').value = r.cls; fillBatchUI(); $('mtBatch').value = r.batch || ''; $('mtDate').value = r.dateText || ''; } }
}
$('mtTest').onchange = mtTestChanged; $('mtCls').onchange = fillBatchUI;
$('mtOpen').onclick = () => {
  if (!$('mtFind').classList.contains('hide')) { $('mtStatus').textContent = 'First find the test: type its name in 🔍 and tap it, or tap “Another test”.'; $('mtQ').focus(); return; }
  const v = $('mtTest').value, cls = $('mtCls').value, batch = $('mtBatch').value;
  if (!students.some(s => s.cls === cls && (!batch || s.batch === batch) && !s.left)) return ($('mtStatus').textContent = `No students in Class ${cls}${batch ? ' · ' + batch : ''}. Add them in the Students tab first.`);
  if (v.startsWith('r:')) curRes = results.find(x => 'r:' + x.id === v);
  else if (v.startsWith('p:')){
    const p = papers.find(x => 'p:' + x.id === v);
    curRes = results.find(r => r.paperId === p.id && r.cls === cls && (r.batch || '') === batch);
    if (!curRes){ curRes = {id:uid(), paperId:p.id, name:p.name, cls, batch, date:Date.now(), dateText:$('mtDate').value.trim(), max:p.marks, qs:testQs(p), marks:{}, mode:'total'}; results.push(curRes); }
  } else if (v.startsWith('l:')){
    const x = libs.find(y => 'l:' + y.id === v);
    curRes = results.find(r => r.libId === x.id && r.cls === cls && (r.batch || '') === batch);
    if (!curRes){ const qs = x.bp ? JSON.parse(JSON.stringify(x.bp)) : []; curRes = {id:uid(), paperId:null, libId:x.id, name:x.title, cls, batch, date:Date.now(), dateText:$('mtDate').value.trim(), max:qs.length ? qs.reduce((t, q) => t + q.max, 0) : 80, qs, marks:{}, mode:qs.length ? 'qw' : 'total'}; results.push(curRes); }
  } else {
    const name = $('mtName').value.trim(), max = num($('mtMax').value); if (!name || !max) return ($('mtStatus').textContent = 'Type the test name and maximum marks.');
    curRes = {id:uid(), paperId:null, name, cls, batch, date:Date.now(), dateText:$('mtDate').value.trim(), max, qs:[], marks:{}, mode:'total'}; results.push(curRes);
  }
  if ($('mtDate').value.trim()) curRes.dateText = $('mtDate').value.trim();
  saveResults(); $('mtStatus').textContent = ''; mtStu = 0; renderSheet(); fillTestSelect(); $('mtTest').value = 'r:' + curRes.id; MTP.open = false; mtPickSync(); $('mtSheet').scrollIntoView({behavior:'smooth'});
};
const sheetStudents = r => students.filter(s => s.cls === r.cls && (!r.batch || s.batch === r.batch) && (!s.left || r.marks[s.id])).sort(byRoll);
// students of the same class who are NOT on this test's sheet, and why: shown above the sheet with a one-tap fix
function sheetMissing(r){
  const out = {batch:{}, nB:0, left:0};
  students.forEach(s => { if (s.cls !== r.cls) return; if (s.left && !r.marks[s.id]){ out.left++; return; } if (r.batch && s.batch !== r.batch){ const k = s.batch || '(no batch)'; out.batch[k] = (out.batch[k] || 0) + 1; out.nB++; } });
  return out;
}
function sheetNote(r, after){
  const m = sheetMissing(r); if (!m.nB && !m.left) return null;
  const d = el('div', null, 'warnBox mt8'), parts = [];
  if (m.nB) parts.push(`${m.nB} Class ${r.cls} student${m.nB > 1 ? 's are' : ' is'} not shown because this test is only for batch “${r.batch}” (${Object.entries(m.batch).map(([k, n]) => `${k}: ${n}`).join(', ')}).`);
  if (m.left) parts.push(`${m.left} student${m.left > 1 ? 's' : ''} marked as left ${m.left > 1 ? 'are' : 'is'} not shown.`);
  d.append(el('p', parts.join(' '), 'm0'));
  if (m.nB && !viewArch){ const b = el('button', `Show all Class ${r.cls} students (make this test for all batches)`, 'small main mt6'); b.type = 'button';
    b.onclick = () => { const old = r.batch; r.batch = ''; saveResults(); after(); UI.toast(`Test now for all Class ${r.cls} batches`, {undo:() => { r.batch = old; saveResults(); after(); }}); }; d.append(b); }
  return d;
}
function calcTotal(m, r){ if (r.mode === 'qw' && m.q){ const v = m.q.filter(x => x != null && x !== ''); return v.length ? v.reduce((t, x) => t + (+x || 0), 0) : null; } return m.total; }
function renderSheet(){
  const r = curRes; if (!r) return; $('mtSheet').classList.remove('hide');
  $('mtTitle').textContent = `${r.name} · Class ${r.cls}${r.batch ? ' · ' + r.batch : ''} · out of ${r.max}`;
  $('mtMode').classList.toggle('hide', !r.qs.length);
  $('qbOpen').textContent = r.qs.length ? `Edit question list (${r.qs.length} questions)` : '＋ Add question list for chapter-wise analysis'; $('qbOpen').classList.toggle('main', !r.qs.length);
  $('mtLibOpen').classList.toggle('hide', !(r.libId && libs.some(x => x.id === r.libId)));
  for (const b of $('mtMode').children) b.classList.toggle('on', b.dataset.v === r.mode);
  $('mtHint').textContent = r.mode === 'qw' ? 'Type the marks for each question. Totals, chapter and topic analysis are worked out for you. Marks are saved as you type.' : 'Type each student’s total. Tick AB for absent. Marks are saved as you type.' + (r.qs.length ? ' Use Question-wise to get chapter and topic analysis.' : '');
  const box = $('mtBody'); box.textContent = ''; const list = sheetStudents(r);
  { const n = sheetNote(r, () => { renderSheet(); mtSaved(); }); if (n) box.append(n); }
  if (r.mode !== 'qw'){
    const t = el('table', null, 'ov mt'); const hr = el('tr'); hr.append(el('th', 'Roll'), el('th', 'Name'), el('th', 'Marks'), el('th', 'AB')); t.append(hr);
    list.forEach(s => {
      const m = r.marks[s.id] || {}, tr = el('tr'), i = el('input'), ab = el('input');
      i.type = 'number'; i.inputMode = 'decimal'; i.min = 0; i.max = r.max; i.step = '0.5'; i.value = m.ab ? '' : (m.total ?? ''); i.disabled = !!m.ab; i.setAttribute('aria-label', 'Marks of ' + s.name);
      ab.type = 'checkbox'; ab.checked = !!m.ab; ab.setAttribute('aria-label', s.name + ' absent');
      const upd = () => { const v = num(i.value); if (v != null && v > r.max){ i.style.color = 'var(--red)'; return; } i.style.color = ''; r.marks[s.id] = {...(r.marks[s.id] || {}), total:ab.checked ? null : v, ab:ab.checked}; i.disabled = ab.checked; if (ab.checked) i.value = ''; saveResults(); mtSaved(); };
      i.oninput = upd; ab.onchange = upd;
      i.addEventListener('keydown', e => { if (e.key === 'Enter'){ const all = [...t.querySelectorAll('input[type=number]')], k = all.indexOf(i); if (all[k + 1]) all[k + 1].focus(); } });
      const td = x => { const c = el('td'); c.append(x); return c; };
      tr.append(el('td', s.roll || ''), el('td', s.name), td(i), td(ab)); t.append(tr);
    });
    box.append(t);
  } else {
    if (mtStu >= list.length) mtStu = 0; const s = list[mtStu]; if (!s) return;
    const nav = el('div', null, 'bar'), pv = el('button', '‹ Previous'), nx = el('button', 'Next ›', 'main'), pick = el('select');
    list.forEach((x, k) => { const o = el('option', `${x.roll ? x.roll + '. ' : ''}${x.name}${r.marks[x.id] && (r.marks[x.id].ab || calcTotal(r.marks[x.id], r) != null) ? ' ✓' : ''}`); o.value = k; pick.append(o); }); pick.value = mtStu; pick.className = 'grow'; pick.setAttribute('aria-label', 'Student');
    pv.disabled = mtStu === 0; pv.onclick = () => { mtStu--; renderSheet(); }; nx.onclick = () => { if (mtStu < list.length - 1){ mtStu++; renderSheet(); window.scrollTo({top:$('mtSheet').offsetTop, behavior:'smooth'}); } }; pick.onchange = () => { mtStu = +pick.value; renderSheet(); };
    nav.append(pv, pick, nx); box.append(nav);
    const m = r.marks[s.id] = r.marks[s.id] || {}; m.q = m.q || [];
    const abL = el('label', null, 'chk'), ab = el('input'); ab.type = 'checkbox'; ab.checked = !!m.ab; abL.append(ab, document.createTextNode(' Absent')); box.append(abL);
    const tot = el('div', null, 'total'); const showTot = () => { const t = calcTotal(m, r); m.total = m.ab ? null : t; tot.textContent = m.ab ? 'Absent' : `Total: ${t ?? '—'} / ${r.max}`; };
    const grid = el('div', null, 'qwgrid');
    r.qs.forEach((q, k) => {
      const c = el('label', null, 'qw'), i = el('input'); i.type = 'number'; i.inputMode = 'decimal'; i.min = 0; i.max = q.max; i.step = '0.5'; i.value = m.q[k] ?? ''; i.disabled = !!m.ab; i.setAttribute('aria-label', `Q${q.n} of ${q.max}`);
      i.oninput = () => { const v = num(i.value); i.style.color = v != null && v > q.max ? 'var(--red)' : ''; if (v != null && v > q.max) return; m.q[k] = v; showTot(); saveResults(); mtSaved(); };
      i.addEventListener('keydown', e => { if (e.key === 'Enter'){ const all = [...grid.querySelectorAll('input')]; if (all[k + 1]) all[k + 1].focus(); else nx.click(); } });
      c.append(el('span', `Q${q.n}`), i, el('small', `/${q.max}`)); grid.append(c);
    });
    ab.onchange = () => { m.ab = ab.checked; grid.querySelectorAll('input').forEach(x => x.disabled = ab.checked); showTot(); saveResults(); mtSaved(); };
    showTot(); box.append(grid, tot);
  }
}
const mtSaved = () => { const r = curRes, list = sheetStudents(r), done = list.filter(s => r.marks[s.id] && (r.marks[s.id].ab || calcTotal(r.marks[s.id], r) != null)).length; $('mtSaved').textContent = `Saved ✓ · ${done} of ${list.length} students entered`; };
$('mtMode').onclick = e => { const v = e.target.dataset.v; if (!v || !curRes) return; curRes.mode = v; saveResults(); renderSheet(); };
$('mtPasteGo').onclick = () => {
  const r = curRes; if (!r) return; const list = sheetStudents(r); let n = 0, miss = [];
  $('mtPaste').value.split('\n').map(l => l.trim()).filter(Boolean).forEach(l => {
    const p = l.split(/\t|,|;|\s+/).map(x => x.trim()).filter(Boolean); if (p.length < 2) return;
    const s = list.find(x => String(x.roll) === p[0]) || list.find(x => x.name.toLowerCase() === p[0].toLowerCase()); if (!s){ miss.push(p[0]); return; }
    const vals = p.slice(1), ab = /^(ab|a|absent)$/i.test(vals[0]);
    if (ab){ r.marks[s.id] = {ab:true, total:null}; n++; return; }
    if (vals.length > 1 && r.qs.length){ r.mode = 'qw'; const q = vals.map(num); r.marks[s.id] = {q, ab:false}; r.marks[s.id].total = calcTotal(r.marks[s.id], r); }
    else r.marks[s.id] = {total:num(vals[0]), ab:false};
    n++;
  });
  saveResults(); renderSheet(); mtSaved(); $('mtSaved').textContent += ` · ${n} filled from paste` + (miss.length ? ` · not found: ${miss.slice(0, 8).join(', ')}` : '');
};
/* --- results --- */
function resRows(r){
  const rows = sheetStudents(r).map(s => { const m = r.marks[s.id] || {}, t = m.ab ? null : calcTotal(m, r); return {s, ab:!!m.ab, t, p:t == null ? null : pct(t, r.max)}; });
  const sat = rows.filter(x => x.t != null).sort((a, b) => b.t - a.t); let rank = 0, last = null;
  sat.forEach((x, i) => { if (x.t !== last){ rank = i + 1; last = x.t; } x.rank = rank; });
  return {rows, sat};
}
function fillResSelect(id){
  const sel = $(id), keep = sel.value; sel.textContent = '';
  if (!results.length){ const o = el('option', 'No marks entered yet'); o.value = ''; sel.append(o); return null; }
  results.slice().sort((a, b) => b.date - a.date).forEach(r => { const o = el('option', `${r.name} · Class ${r.cls}${r.batch ? ' · ' + r.batch : ''}${r.dateText ? ' · ' + r.dateText : ''}`); o.value = r.id; sel.append(o); });
  sel.value = results.some(r => r.id === keep) ? keep : sel.options[0].value;
  return results.find(r => r.id === sel.value);
}
function renderResult(){
  const r = fillResSelect('rsTest'), t = $('rsTable'), tl = $('rsTiles'); t.textContent = ''; tl.textContent = '';
  if (!r){ const tr = el('tr'); tr.append(el('td', 'Enter marks first (Enter marks tab).')); t.append(tr); return; }
  { const old = $('rsMiss'); if (old) old.remove(); const n = sheetNote(r, renderResult); if (n){ n.id = 'rsMiss'; t.parentElement.before(n); } }
  const {rows, sat} = resRows(r), avg = sat.length ? sat.reduce((a, x) => a + x.t, 0) / sat.length : 0, pass = sat.filter(x => x.p >= 33).length;
  [[`${sat.length}/${rows.length}`, 'Appeared'], [sat.length ? `${Math.round(avg * 10) / 10}` : '—', `Average (${pct(avg, r.max)}%)`], [sat.length ? sat[0].t : '—', sat.length ? 'Highest · ' + sat.filter(x => x.t === sat[0].t).map(x => x.s.name).join(', ') : 'Highest'], [sat.length ? sat[sat.length - 1].t : '—', 'Lowest'], [sat.length ? `${Math.round(pass / sat.length * 100)}%` : '—', `Passed (33%+): ${pass}`]]
    .forEach(([a, b]) => { const d = el('div', null, 'tile'); d.append(el('b', String(a)), el('span', b)); tl.append(d); });
  const hr = el('tr'); ['Rank', 'Roll', 'Name', `Marks /${r.max}`, '%', 'Grade'].forEach(h => hr.append(el('th', h))); t.append(hr);
  sat.concat(rows.filter(x => x.t == null)).forEach(x => { const tr = el('tr'); tr.append(el('td', x.rank ? String(x.rank) : '—'), el('td', x.s.roll || ''), el('td', x.s.name), el('td', x.ab ? 'AB' : x.t == null ? '—' : String(x.t)), el('td', x.p == null ? '' : x.p + '%'), el('td', x.p == null ? '' : grade(x.p))); if (x.p != null && x.p < 33) tr.className = 'low'; t.append(tr); });
}
$('rsTest').onchange = renderResult;
function curResSel(id){ return results.find(r => r.id === $(id).value); }
$('rsCsv').onclick = () => {
  const r = curResSel('rsTest'); if (!r) return; const {rows, sat} = resRows(r);
  const q = r.mode === 'qw' && r.qs.length ? r.qs.map(x => `Q${x.n} (${x.max})`) : [];
  const hasB = rows.some(x => x.s.broll), lines = [['Rank','Roll', ...(hasB ? ['Board roll'] : []), 'Name', ...q, `Marks /${r.max}`,'%','Grade'].join(',')];
  sat.concat(rows.filter(x => x.t == null)).forEach(x => { const m = r.marks[x.s.id] || {}; lines.push([x.rank || '', x.s.roll || '', ...(hasB ? [x.s.broll || ''] : []), '"' + x.s.name.replace(/"/g, '""') + '"', ...(q.length ? r.qs.map((_, k) => (m.q || [])[k] ?? '') : []), x.ab ? 'AB' : x.t ?? '', x.p ?? '', x.p == null ? '' : grade(x.p)].join(',')); });
  saveFile(new Blob(['﻿' + lines.join('\r\n')], {type:'text/csv'}), `${r.name.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'result'}-Class-${r.cls}.csv`);
  $('rsStatus').textContent = 'Result downloaded. It opens in Excel or Google Sheets.';
};
$('rsShare').onclick = async () => {
  const r = curResSel('rsTest'); if (!r) return; const {sat} = resRows(r);
  const avg = sat.length ? Math.round(sat.reduce((a, x) => a + x.t, 0) / sat.length * 10) / 10 : 0;
  const txt = `*${S.inst || 'Result'}*\n${r.name} · Class ${r.cls}${r.batch ? ' · ' + r.batch : ''}${r.dateText ? ' · ' + r.dateText : ''}\nMax. marks: ${r.max} · Average: ${avg}\n\n` + sat.slice(0, 10).map(x => `${x.rank}. ${x.s.name} – ${x.t}`).join('\n') + (sat.length > 10 ? `\n…and ${sat.length - 10} more` : '');
  try { if (navigator.share) await navigator.share({text:txt}); else window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); } catch(e) {}
};
$('rsDel').onclick = () => { const b = $('rsDel'), r = curResSel('rsTest'); if (!r) return; if (!UI.sure(b, 'Tap again to delete')) return; results = results.filter(x => x.id !== r.id); if (curRes && curRes.id === r.id){ curRes = null; $('mtSheet').classList.add('hide'); } saveResults(); renderResult(); };
/* --- analysis --- */
let anTab = 'test';
$('anTabs').onclick = e => { const v = e.target.dataset.v; if (!v) return; anTab = v; renderAnalysis(); };
function bars(title, items, note, plain){ // items: [label, percent, extra]
  const d = el('div', null, 'anblock'); d.append(el('h3', title)); if (note) d.append(el('p', note, 'hint'));
  if (!items.length){ d.append(el('p', 'No data yet.', 'hint')); return d; }
  items.forEach(([lab, p, ex]) => { const row = el('div', null, 'bar-row' + (plain ? '' : p < 50 ? ' weak' : p >= 75 ? ' good' : '')); const l = el('span', lab, 'bl'), tr = el('span', null, 'bt'), f = el('i'); f.style.width = Math.max(1, Math.min(100, p)) + '%'; tr.append(f); row.append(l, tr, el('b', `${Math.round(p)}%`), el('small', ex || '')); d.append(row); });
  return d;
}
function groupPct(r, ids, key){ // average % per group (chapter / topic / level / question) across students
  const g = {};
  ids.forEach(id => { const m = r.marks[id]; if (!m || m.ab || !m.q) return; r.qs.forEach((q, k) => { const v = m.q[k]; if (v == null) return; const name = key === 'n' ? `Q${q.n}` : (q[key] || '—'); (g[name] = g[name] || {got:0, max:0}); g[name].got += +v; g[name].max += q.max; }); });
  return Object.entries(g).map(([k, v]) => [k, v.max ? v.got / v.max * 100 : 0, `${Math.round(v.got * 10) / 10}/${v.max}`]);
}
function renderAnalysis(){
  for (const b of $('anTabs').children) b.classList.toggle('on', b.dataset.v === anTab);
  $('anTest').classList.toggle('hide', anTab !== 'test'); $('anStu').classList.toggle('hide', anTab !== 'stu');
  if (anTab === 'test') renderTestAna(); else { fillStuSelect(); renderStuAna(); }
}
function renderTestAna(){
  const r = fillResSelect('anTestSel'), box = $('anTestBody'); box.textContent = ''; if (!r) return;
  const {rows, sat} = resRows(r), ids = sat.map(x => x.s.id);
  const dist = ['A1','A2','B1','B2','C1','C2','D','E'].map(gr => [gr, sat.length ? sat.filter(x => grade(x.p) === gr).length / sat.length * 100 : 0, `${sat.filter(x => grade(x.p) === gr).length} student${sat.filter(x => grade(x.p) === gr).length === 1 ? '' : 's'}`]).filter(x => x[1] > 0);
  box.append(bars('Grades', dist, '', true));
  if (r.mode !== 'qw' || !r.qs.length){ box.append(el('p', r.qs.length ? 'For chapter, section and question analysis, type this test’s marks question-wise (Enter marks → Question-wise).' : 'For chapter, section and question analysis: Enter marks → open this test → “Add question list”, then type the marks question-wise.', 'hint')); return; }
  const ch = groupPct(r, ids, 'ch').sort((a, b) => a[1] - b[1]), tp = groupPct(r, ids, 'tp').filter(x => x[0] !== '—').sort((a, b) => a[1] - b[1]);
  box.append(bars('Chapter-wise (class average)', ch));
  if (tp.length) box.append(bars('Weakest topics', tp.slice(0, 8), 'Topics below 50% need re-teaching.'));
  const lv = groupPct(r, ids, 'diff'); if (lv.length > 1) box.append(bars('By level', lv.sort((a, b) => ['Easy','Medium','Hard'].indexOf(a[0]) - ['Easy','Medium','Hard'].indexOf(b[0]))));
  deepAna(r, ids, box);
}
$('anTestSel').onchange = renderTestAna;
function fillStuSelect(){
  const sel = $('anStuSel'), keep = sel.value; sel.textContent = '';
  students.filter(s => s.cls === $('anCls').value).sort(byRoll).forEach(s => { const o = el('option', `${s.roll ? s.roll + '. ' : ''}${s.name}${s.batch ? ' · ' + s.batch : ''}`); o.value = s.id; sel.append(o); });
  if (!sel.options.length){ const o = el('option', 'No students in this class'); o.value = ''; sel.append(o); }
  sel.value = [...sel.options].some(o => o.value === keep) ? keep : sel.options[0].value;
}
$('anCls').onchange = () => { fillStuSelect(); renderStuAna(); }; $('anStuSel').onchange = renderStuAna;
function stuData(s){
  const tests = results.filter(r => r.marks[s.id]).sort((a, b) => a.date - b.date).map(r => { const m = r.marks[s.id], t = m.ab ? null : calcTotal(m, r), {sat} = resRows(r), me = sat.find(x => x.s.id === s.id); return {r, ab:!!m.ab, t, p:t == null ? null : pct(t, r.max), rank:me ? me.rank : null, of:sat.length, avg:sat.length ? pct(sat.reduce((a, x) => a + x.t, 0) / sat.length, r.max) : null}; });
  const g = {}, tg = {};
  tests.forEach(x => { const m = x.r.marks[s.id]; if (x.r.mode !== 'qw' || !m.q || m.ab) return; x.r.qs.forEach((q, k) => { const v = m.q[k]; if (v == null) return; (g[q.ch || '—'] = g[q.ch || '—'] || {got:0, max:0}); g[q.ch || '—'].got += +v; g[q.ch || '—'].max += q.max; if (q.tp){ (tg[q.tp] = tg[q.tp] || {got:0, max:0}); tg[q.tp].got += +v; tg[q.tp].max += q.max; } }); });
  const toList = o => Object.entries(o).map(([k, v]) => [k, v.max ? v.got / v.max * 100 : 0, `${Math.round(v.got * 10) / 10}/${v.max}`]).sort((a, b) => a[1] - b[1]);
  return {tests, ch:toList(g), tp:toList(tg)};
}
function renderStuAna(){
  const box = $('anStuBody'); box.textContent = ''; const s = students.find(x => x.id === $('anStuSel').value); $('anReport').classList.toggle('hide', !s); if (!s) return;
  const d = stuData(s), took = d.tests.filter(x => x.p != null);
  { const hd = el('div', null, 'stuhead'); hd.append(avatar(s, 'big')); const t = el('div'); t.append(el('b', s.name), el('div', `Class ${s.cls}${s.batch ? ' · ' + s.batch : ''}${s.roll ? ' · Roll ' + s.roll : ''}${s.broll ? ' · Board roll ' + s.broll : ''}`, 'tag')); hd.append(t); box.append(hd); }
  const at = attOf(s), tl = el('div', null, 'tiles'); [[took.length, 'Tests taken'], [took.length ? Math.round(took.reduce((a, x) => a + x.p, 0) / took.length) + '%' : '—', 'Average'], [took.length ? Math.max(...took.map(x => x.p)) + '%' : '—', 'Best'], [at ? at.p + '%' : '—', at ? `Attendance (${at.held - at.abs}/${at.held})` : 'Attendance']].forEach(([a, b]) => { const t = el('div', null, 'tile'); t.append(el('b', String(a)), el('span', b)); tl.append(t); });
  box.append(tl);
  box.append(bars('Test by test', d.tests.map(x => [`${x.r.name}${x.r.dateText ? ' (' + x.r.dateText + ')' : ''}`, x.p ?? 0, x.ab ? 'Absent' : `${x.t}/${x.r.max}${x.rank ? ` · rank ${x.rank}/${x.of}` : ''}${x.avg != null ? ` · class ${x.avg}%` : ''}`])));
  if (took.length >= 2){ const a = took[0].p, b = took[took.length - 1].p; box.append(el('p', b > a ? `Improving: ${a}% → ${b}% (+${Math.round((b - a) * 10) / 10})` : b < a ? `Going down: ${a}% → ${b}% (${Math.round((b - a) * 10) / 10})` : `Steady at ${b}%`, 'trend ' + (b >= a ? 'up' : 'down'))); }
  box.append(bars('Chapter-wise', d.ch, d.ch.length ? '' : 'Needs question-wise marks.'), bars('Weak topics (below 50%)', d.tp.filter(x => x[1] < 50).slice(0, 8)));
}
$('anReport').onclick = () => {
  const s = students.find(x => x.id === $('anStuSel').value); if (!s) return; const d = stuData(s), took = d.tests.filter(x => x.p != null);
  const bar = ([l, p, ex]) => `<tr><td>${escH(l)}</td><td class="rb"><i style="width:${Math.max(1, Math.min(100, p))}%;background:${p < 50 ? '#d7263d' : p >= 75 ? '#2e9e4f' : '#1b2a5e'}"></i></td><td><b>${Math.round(p)}%</b></td><td class="ex">${escH(ex || '')}</td></tr>`;
  const html = `<div class="rc-head">${S.logo ? `<img src="${safeImg(S.logo.data)}" alt="">` : ''}<div><b>${escH(S.inst || '')}</b><div>${escH(S.line2 || '')}</div><div>${escH(S.teacher || '')}</div></div></div>
  <h1>Progress Report</h1>
  ${s.photo ? `<img class="rc-photo" src="${safeImg(s.photo)}" alt="">` : ''}<table class="rc-info" style="width:${s.photo ? 'calc(100% - 31mm)' : '100%'}!important"><tr><td>Name: <b>${escH(s.name)}</b></td><td>Roll no.: <b>${escH(s.roll || '—')}</b>${s.broll ? ` · Board roll: <b>${escH(s.broll)}</b>` : ''}</td><td>Class: <b>${escH(s.cls)}${s.batch ? ' · ' + escH(s.batch) : ''}</b></td></tr><tr><td>Tests taken: <b>${took.length}</b></td><td>Average: <b>${took.length ? Math.round(took.reduce((a, x) => a + x.p, 0) / took.length) + '%' : '—'}</b></td><td>Attendance: <b>${(a => a ? `${a.p}% (${a.held - a.abs}/${a.held} days)` : '—')(attOf(s))}</b></td></tr></table>
  <h2>Test results</h2><table class="rc-t"><tr><th>Test</th><th>Date</th><th>Marks</th><th>%</th><th>Grade</th><th>Rank</th><th>Class avg.</th></tr>${d.tests.map(x => `<tr><td>${escH(x.r.name)}</td><td>${escH(x.r.dateText || new Date(x.r.date).toLocaleDateString('en-IN'))}</td><td>${x.ab ? 'Absent' : `${x.t}/${x.r.max}`}</td><td>${x.p ?? ''}${x.p != null ? '%' : ''}</td><td>${x.p != null ? grade(x.p) : ''}</td><td>${x.rank ? `${x.rank}/${x.of}` : ''}</td><td>${x.avg != null ? x.avg + '%' : ''}</td></tr>`).join('')}</table>
  ${d.ch.length ? `<h2>Chapter-wise performance</h2><table class="rc-b">${d.ch.map(bar).join('')}</table>` : ''}
  ${d.tp.filter(x => x[1] < 50).length ? `<h2>Topics to practise</h2><p>${d.tp.filter(x => x[1] < 50).slice(0, 10).map(x => escH(x[0])).join(' · ')}</p>` : ''}
  <div class="rc-sign"><span>Teacher’s signature</span><span>Parent’s signature</span></div>`;
  printReport(html, `Report-${s.name.replace(/\s+/g, '-')}`);
};
$('rsPdf').onclick = () => {
  const r = curResSel('rsTest'); if (!r) return; const {rows, sat} = resRows(r), avg = sat.length ? sat.reduce((a, x) => a + x.t, 0) / sat.length : 0;
  const html = `<div class="rc-head">${S.logo ? `<img src="${safeImg(S.logo.data)}" alt="">` : ''}<div><b>${escH(S.inst || '')}</b><div>${escH(S.line2 || '')}</div><div>${escH(S.teacher || '')}</div></div></div>
  <h1>Result: ${escH(r.name)}</h1><table class="rc-info"><tr><td>Class: <b>${escH(r.cls)}${r.batch ? ' · ' + escH(r.batch) : ''}</b></td><td>Max. marks: <b>${r.max}</b></td><td>Date: <b>${escH(r.dateText || new Date(r.date).toLocaleDateString('en-IN'))}</b></td></tr><tr><td>Appeared: <b>${sat.length}/${rows.length}</b></td><td>Average: <b>${Math.round(avg * 10) / 10} (${pct(avg, r.max)}%)</b></td><td>Highest / lowest: <b>${sat.length ? sat[0].t + ' / ' + sat[sat.length - 1].t : '—'}</b></td></tr></table>
  <table class="rc-t"><tr><th>Rank</th><th>Roll</th>${rows.some(x => x.s.broll) ? '<th>Board roll</th>' : ''}<th>Name</th><th>Marks</th><th>%</th><th>Grade</th></tr>${sat.concat(rows.filter(x => x.t == null)).map(x => `<tr${x.p != null && x.p < 33 ? ' class="low"' : ''}><td>${x.rank || '—'}</td><td>${escH(x.s.roll || '')}</td>${rows.some(y => y.s.broll) ? `<td>${escH(x.s.broll || '')}</td>` : ''}<td style="text-align:left">${escH(x.s.name)}</td><td>${x.ab ? 'AB' : x.t ?? '—'}</td><td>${x.p ?? ''}</td><td>${x.p != null ? grade(x.p) : ''}</td></tr>`).join('')}</table>`;
  printReport(html, `Result-${r.name.replace(/\s+/g, '-')}-Class-${r.cls}`);
};
function printReport(inner, title){
  const root = $('printRoot'); root.className = '';
  Safe.set(root, `<style>@page{size:A4;margin:12mm}#printRoot{font:10.5pt/1.4 Cambria,Georgia,serif;color:#111;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .rc-head{display:flex;align-items:center;gap:4mm;border-bottom:2pt solid #1b2a5e;padding-bottom:2mm}.rc-head img{width:18mm;height:18mm;object-fit:contain}.rc-head b{font:800 17pt "Barlow Condensed",Arial,sans-serif;color:#1b2a5e}
  #printRoot h1{font:800 16pt "Barlow Condensed",Arial,sans-serif;color:#1b2a5e;margin:3mm 0 2mm;text-align:center}#printRoot h2{font:800 12.5pt "Barlow Condensed",Arial,sans-serif;color:#1b2a5e;margin:4mm 0 1.5mm;border-left:3pt solid #f5c518;padding-left:2mm}
  #printRoot table{border-collapse:collapse;width:100%}.rc-info td{padding:1mm 2mm;border:0.5pt solid #ccc}.rc-t th{background:#1b2a5e;color:#fff;padding:1mm}.rc-t td{border:0.5pt solid #ccc;padding:0.8mm 1.5mm;text-align:center}.rc-t tr.low td{color:#c00000}
  .rc-b td{padding:0.8mm 1mm}.rc-b td.rb{width:45%}.rc-b i{display:block;height:3.5mm;border-radius:1mm}.rc-b .ex{color:#555;font-size:9pt}.rc-photo{float:right;width:26mm;height:26mm;object-fit:cover;border:1pt solid #1b2a5e;border-radius:2mm;margin:0 0 2mm 3mm}
  .rc-sign{display:flex;justify-content:space-between;margin-top:18mm}.rc-sign span{border-top:0.5pt solid #333;padding-top:1mm;width:55mm;text-align:center}</style>${inner}`);
  document.body.classList.add('haspdf');
  if (titleKeep == null) titleKeep = document.title; document.title = title;
  setTimeout(() => { try { window.print(); } catch(e) {} }, 80);
}

/* ---------- FEES: plan per student (yearly total in installments, or monthly), payments with receipts, reminders ---------- */
// s.fee = {t:'y', total, n, first:'YYYY-MM-DD', gap}  or  {t:'m', amt, from:'YYYY-MM', day}
// s.pays = [{id, amt, at:'YYYY-MM-DD', mode, note, no}]  (cleared when a new session starts; the old ones stay in the old session)
const rs = n => '₹' + Math.round(n || 0).toLocaleString('en-IN');
const _fd = new Map(), _mn = new Map(), _fmtD = new Intl.DateTimeFormat('en-IN', {day:'numeric', month:'short', year:'numeric'}), _fmtM = new Intl.DateTimeFormat('en-IN', {month:'short', year:'numeric'});
const fullDate = d => { let v = _fd.get(d); if (v === undefined){ v = _fmtD.format(new Date(d + 'T00:00')); _fd.set(d, v); } return v; };
const addMonths = (ym, k) => { const [y, m] = ym.split('-').map(Number), t = y * 12 + (m - 1) + k; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`; };
const monName = ym => { let v = _mn.get(ym); if (v === undefined){ v = _fmtM.format(new Date(ym + '-01T00:00')); _mn.set(ym, v); } return v; };
const sesY = () => parseInt(S.session) || new Date().getFullYear();
function feeInst(f){
  if (!f) return [];
  if (f.t === 'y'){ const n = Math.max(1, +f.n || 1), base = Math.floor(f.total / n), dd = (f.first || ymd()).slice(7); return Array.from({length:n}, (_, i) => ({amt:i === n - 1 ? f.total - base * (n - 1) : base, due:addMonths((f.first || ymd()).slice(0, 7), i * (+f.gap || 1)) + dd, label:`Installment ${i + 1}`})); }
  const out = [], end = `${sesY() + 1}-03`; let ym = f.from || `${sesY()}-04`;
  for (let g = 0; ym <= end && g < 24; g++, ym = addMonths(ym, 1)) out.push({amt:+f.amt || 0, due:`${ym}-${String(f.day || 10).padStart(2, '0')}`, label:monName(ym)});
  return out;
}
// Which payment paid which installment: payments tied to an installment go there first; the rest fill installments in order
function instStatus(s){
  const inst = feeInst(s.fee).map((x, i) => ({...x, i, paid:0, pays:[]})), pays = (s.pays || []).slice().sort((a, b) => a.at.localeCompare(b.at)), spill = [];
  pays.forEach(p => { const x = p.inst != null ? inst[p.inst] : null; if (x){ const c = Math.min(p.amt, x.amt - x.paid); if (c > 0){ x.paid += c; x.pays.push({p, amt:c}); } if (p.amt - c > 0) spill.push({p, left:p.amt - c}); } else spill.push({p, left:p.amt}); });
  spill.forEach(o => { for (const x of inst){ if (o.left <= 0) break; const c = Math.min(o.left, x.amt - x.paid); if (c > 0){ x.paid += c; o.left -= c; x.pays.push({p:o.p, amt:c}); } } });
  inst.forEach(x => x.rest = x.amt - x.paid);
  return inst;
}
function feeState(s, today = ymd()){
  const inst = instStatus(s), paid = (s.pays || []).reduce((t, p) => t + p.amt, 0), total = inst.reduce((t, x) => t + x.amt, 0);
  const over = inst.filter(x => x.rest > 0 && x.due <= today), next = inst.find(x => x.rest > 0 && x.due > today) || null;
  const pending = over.reduce((t, x) => t + x.rest, 0);
  return {plan:!!s.fee, inst, total, paid, pending, over, next, balance:Math.max(0, total - paid), extra:Math.max(0, paid - total)};
}
const instLabel = (s, p) => { if (p.inst == null || !s.fee) return ''; const x = feeInst(s.fee)[p.inst]; return x ? x.label : ''; };
const planText = f => !f ? 'No fee plan' : f.t === 'y' ? `${rs(f.total)} a year · ${f.n} installment${f.n > 1 ? 's' : ''}` : `${rs(f.amt)} a month from ${monName(f.from)}`;
function inWords(n){
  n = Math.round(n); if (!n) return 'Zero';
  const a = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'], b = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  const two = x => x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? ' ' + a[x % 10] : ''), three = x => (x >= 100 ? a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : '') + (x % 100 ? two(x % 100) : '');
  const parts = [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand']]; let out = [];
  parts.forEach(([v, w]) => { if (n >= v){ out.push(two(Math.floor(n / v)) + ' ' + w); n %= v; } }); if (n) out.push(three(n));
  return out.join(' ');
}
const phoneOf = s => (s.parent || s.phone || '').replace(/\D/g, '');
const waUrl = (ph, txt) => `https://wa.me/${ph ? (ph.length === 10 ? '91' + ph : ph) : ''}?text=${encodeURIComponent(txt)}`;
function remindText(s, st){ const what = st.over.map(x => x.label).join(', '); return `Dear Parent,\nFees of ${rs(st.pending)} for ${s.name} (Class ${s.cls}${s.batch ? ', ' + s.batch : ''}) is pending${what ? ` (${what})` : ''}. Kindly pay at the earliest.\n– ${[S.inst, S.teacher].filter(Boolean).join(', ')}\nIf already paid, please ignore this message.`; }
function receiptText(s, p, st){ return `*Fee receipt ${p.no}*\n${S.inst || ''}\nStudent: ${s.name} (Class ${s.cls}${s.batch ? ', ' + s.batch : ''}${s.roll ? ', Roll ' + s.roll : ''})\nReceived: ${rs(p.amt)} by ${p.mode} on ${fullDate(p.at)}${instLabel(s, p) ? '\nFor: ' + instLabel(s, p) : ''}${p.note ? '\nRef: ' + p.note : ''}\nTotal paid in ${S.session}: ${rs(st.paid)}${st.plan ? ` · Balance for the year: ${rs(st.balance)}` : ''}\nThank you.${S.teacher ? '\n– ' + S.teacher : ''}`; }
function sendRemind(s, how){ const st = feeState(s), ph = phoneOf(s), t = remindText(s, st); window.open(how === 'sms' ? `sms:${ph}?body=${encodeURIComponent(t)}` : waUrl(ph, t), '_blank'); s.remind = ymd(); saveStudents(); }
function printReceipt(s, p){
  const st = feeState(s), row = (k, v) => `<tr><td style="width:38%"><b>${k}</b></td><td>${v}</td></tr>`;
  const html = `<div style="max-width:150mm;margin:auto;border:1pt solid #1b2a5e;border-radius:3mm;padding:5mm"><div class="rc-head">${S.logo ? `<img src="${safeImg(S.logo.data)}" alt="">` : ''}<div><b>${escH(S.inst || '')}</b><div>${escH(S.line2 || '')}</div><div>${escH(S.teacher || '')}</div></div></div>
    <h1>FEE RECEIPT</h1><table class="rc-info">${row('Receipt no.', escH(p.no))}${row('Date', fullDate(p.at))}${row('Student', escH(s.name))}${row('Class', `${escH(s.cls)}${s.batch ? ' · ' + escH(s.batch) : ''}${s.roll ? ' · Roll ' + escH(s.roll) : ''}`)}${row('Amount received', `<b>${rs(p.amt)}</b> (Rupees ${inWords(p.amt)} only)`)}${instLabel(s, p) ? row('For', escH(instLabel(s, p))) : ''}${row('Mode', escH(p.mode) + (p.note ? ' · ' + escH(p.note) : ''))}${row('Session', S.session)}${row('Total paid this session', rs(st.paid))}${st.plan ? row('Balance for the year', rs(st.balance)) : ''}</table>
    <div class="rc-sign"><span>Parent</span><span>${escH(S.teacher || 'Signature')}</span></div></div>`;
  printReport(html, `Receipt-${p.no}`);
}
let fpFor = null, pyFor = null, fcOpen = null;
function fcRows(){ const c = $('fcCls').value, b = $('fcBatch').value; return students.filter(s => !s.left && (!c || s.cls === c) && (!b || s.batch === b)).sort((x, y) => CLS.indexOf(x.cls) - CLS.indexOf(y.cls) || (x.batch || '').localeCompare(y.batch || '') || byRoll(x, y)); }
function renderFees(){
  $('fcSes').textContent = viewArch ? viewArch.ses + ' (old)' : S.session; fillBatchSel('fcBatch', $('fcCls').value);
  const all = fcRows(), sts = all.map(s => ({s, st:feeState(s)})), show = $('fcShow').value;
  const sum = $('fcSum'); sum.textContent = '';
  const tile = (v, l, bad) => { const d = el('div', null, bad ? 'bad' : ''); d.append(el('b', v), el('span', l)); sum.append(d); };
  tile(rs(sts.reduce((t, x) => t + x.st.paid, 0)), 'Collected this session'); tile(rs(sts.reduce((t, x) => t + x.st.pending, 0)), `Pending till today · ${sts.filter(x => x.st.pending > 0).length} students`, true);
  tile(rs(sts.reduce((t, x) => t + x.st.balance, 0)), 'Still to come this year'); tile(String(sts.filter(x => !x.st.plan).length), 'Students without a plan');
  const list = $('fcList'); list.textContent = '';
  const rows = sts.filter(x => show === 'all' || (show === 'due' ? x.st.pending > 0 : !x.st.plan));
  if (!rows.length) list.append(el('p', all.length ? (show === 'due' ? 'No fees pending. 👍' : 'Nothing to show.') : 'No students here. Add them in the Students tab.', 'hint'));
  rows.forEach(({s, st}) => {
    const it = el('div', null, 'item'), top = el('div'); top.append(avatar(s, 'sm'), el('b', `${s.roll ? s.roll + '. ' : ''}${s.name}`)); top.style.cssText = 'display:flex;gap:8px;align-items:center'; it.append(top);
    it.append(el('div', `Class ${s.cls}${s.batch ? ' · ' + s.batch : ''} · ${planText(s.fee)}`, 'tag'));
    const line = el('div'); line.style.fontSize = '14px';
    if (st.plan){ line.append(el('span', `Paid ${rs(st.paid)} · `)); line.append(st.pending > 0 ? el('span', `Pending ${rs(st.pending)} (${st.over.map(x => x.label).join(', ')})`, 'fdue') : el('span', st.balance ? 'Up to date ✓' : 'Full year paid ✓', 'fok')); if (st.next && !st.pending) line.append(el('span', ` · Next ${rs(st.next.rest)} on ${showDate(st.next.due)}`)); }
    else line.append(el('span', `Paid ${rs(st.paid)} · set a fee plan to see dues`));
    if (s.remind) line.append(el('span', ` · reminded ${showDate(s.remind)}`, 'hint'));
    it.append(line);
    const b = el('div', null, 'b');
    if (!viewArch){
      const pay = el('button', 'Fees received', 'small main'); pay.onclick = () => openPay(s); b.append(pay);
      if (st.pending > 0){ const w = el('button', 'Remind (WhatsApp)', 'small'); w.onclick = () => { sendRemind(s, 'wa'); renderFees(); }; const sm = el('button', 'SMS', 'small'); sm.onclick = () => { sendRemind(s, 'sms'); renderFees(); }; b.append(w, sm); }
      const pl = el('button', s.fee ? 'Change plan' : 'Set fee plan', 'small'); pl.onclick = () => openPlan(s); b.append(pl);
    }
    if (st.plan){ const ib = el('button', fcOpen === 'i' + s.id ? 'Hide installments' : `Installments (${st.inst.filter(x => x.rest <= 0).length}/${st.inst.length} paid)`, 'small'); ib.onclick = () => { fcOpen = fcOpen === 'i' + s.id ? null : 'i' + s.id; renderFees(); }; b.append(ib); }
    if ((s.pays || []).length){ const h = el('button', fcOpen === s.id ? 'Hide history' : `History (${s.pays.length})`, 'small'); h.onclick = () => { fcOpen = fcOpen === s.id ? null : s.id; renderFees(); }; b.append(h); }
    it.append(b);
    if (fcOpen === 'i' + s.id){ const ph = el('div', null, 'phist'), today = ymd();
      st.inst.forEach(x => { const r = el('div'), paidBy = x.pays.map(y => `${showDate(y.p.at)} · ${y.p.mode}${y.amt < y.p.amt ? ` (${rs(y.amt)})` : ''}`).join(', ');
        const txt = x.rest <= 0 ? `✓ Paid ${paidBy}` : x.paid > 0 ? `Part paid ${rs(x.paid)} (${paidBy}) · ${rs(x.rest)} left` : x.due <= today ? 'Overdue' : 'Not paid yet';
        const info = el('span', null, 'grow'); info.append(el('b', `${x.label} · ${rs(x.amt)}`), el('span', ` · due ${showDate(x.due)} · `)); info.append(el('span', txt, x.rest <= 0 ? 'fok' : x.due <= today ? 'fdue' : '')); r.append(info);
        if (!viewArch){ if (x.rest > 0){ const mk = el('button', x.paid > 0 ? 'Add rest' : 'Mark paid', 'small main'); mk.onclick = () => openPay(s, null, x.i); r.append(mk); }
          const own = x.pays.filter(y => y.p.inst === x.i); if (own.length === 1){ const ed = el('button', 'Edit', 'small'); ed.onclick = () => openPay(s, own[0].p); r.append(ed); } }
        ph.append(r); });
      it.append(ph); }
    if (fcOpen === s.id){ const ph = el('div', null, 'phist'); s.pays.slice().sort((x, y) => y.at.localeCompare(x.at)).forEach(p => { const r = el('div'); r.append(el('span', `${showDate(p.at)} · ${rs(p.amt)} · ${p.mode}${instLabel(s, p) ? ' · for ' + instLabel(s, p) : ''}${p.note ? ' · ' + p.note : ''} · ${p.no}`, 'grow'));
      const pic = el('button', '🖼 Picture', 'small main'); pic.onclick = () => frShare('fee', s, () => feePicture(s, p), receiptText(s, p, feeState(s)));
      const pr = el('button', 'Receipt', 'small'); pr.onclick = () => printReceipt(s, p); const wa = el('button', 'Send text', 'small'); wa.onclick = () => window.open(waUrl(phoneOf(s), receiptText(s, p, feeState(s))), '_blank'); r.append(pic, pr, wa);
      if (!viewArch){ const ed = el('button', 'Edit', 'small'); ed.onclick = () => openPay(s, p); r.append(ed); }
      if (!viewArch){ const dl = el('button', 'Delete', 'small'); dl.onclick = () => { if (!UI.sure(dl, 'Tap again')) return; s.pays = s.pays.filter(x => x.id !== p.id); saveStudents(); renderFees(); }; r.append(dl); }
      ph.append(r); }); it.append(ph); }
    list.append(it);
  });
}
for (const id of ['fcCls','fcBatch','fcShow']) $(id).onchange = () => renderFees();
/* plan form */
function fpType(t){ for (const b of $('fpType').children) b.classList.toggle('on', b.dataset.v === t); $('fpY').classList.toggle('hide', t !== 'y'); $('fpM').classList.toggle('hide', t !== 'm'); fpPreview(); }
const fpCur = () => [...$('fpType').children].find(b => b.classList.contains('on')).dataset.v;
$('fpType').onclick = e => { if (e.target.dataset.v) fpType(e.target.dataset.v); };
function fpRead(){ return fpCur() === 'y' ? {t:'y', total:Math.round(+$('fpTotal').value || 0), n:+$('fpN').value, first:$('fpFirst').value || `${sesY()}-04-10`, gap:+$('fpGap').value} : {t:'m', amt:Math.round(+$('fpAmt').value || 0), from:$('fpFrom').value || `${sesY()}-04`, day:+$('fpDay').value}; }
function fpPreview(){ const f = fpRead(), ins = feeInst(f); $('fpPrev').textContent = (f.t === 'y' ? f.total : f.amt) ? (f.t === 'y' ? ins.map(x => `${rs(x.amt)} by ${showDate(x.due)}`).join(' · ') : `${ins.length} months (${ins.length ? ins[0].label + ' – ' + ins[ins.length - 1].label : ''}) = ${rs(ins.reduce((t, x) => t + x.amt, 0))} for the year`) : ''; }
for (const id of ['fpTotal','fpN','fpFirst','fpGap','fpAmt','fpFrom','fpDay']) $(id).oninput = $(id).onchange = fpPreview;
function openPlan(s){
  fpFor = s; $('pyBox').classList.add('hide'); $('fpBox').classList.remove('hide');
  const f = s ? s.fee : null; $('fpTitle').textContent = s ? `Fee plan · ${s.name}` : `Fee plan for Class ${$('fcCls').value}${$('fcBatch').value ? ' · ' + $('fcBatch').value : ''}`;
  $('fpTotal').value = f && f.t === 'y' ? f.total : ''; $('fpN').value = f && f.t === 'y' ? f.n : 3; $('fpFirst').value = f && f.t === 'y' ? f.first : `${sesY()}-04-10`; $('fpGap').value = f && f.t === 'y' ? f.gap : 3;
  $('fpAmt').value = f && f.t === 'm' ? f.amt : ''; $('fpFrom').value = f && f.t === 'm' ? f.from : (s && s.added && ymd(s.added) > `${sesY()}-04` ? ymd(s.added).slice(0, 7) : `${sesY()}-04`); $('fpDay').value = f && f.t === 'm' ? f.day : 10;
  $('fpOverRow').classList.toggle('hide', !!s); $('fpOver').checked = false; $('fpDel').classList.toggle('hide', !(s && s.fee));
  fpType(f ? f.t : 'y'); $('fpBox').scrollIntoView({behavior:'smooth', block:'start'});
}
$('fcPlanAll').onclick = () => { if (!$('fcCls').value) return ($('fcStatus').textContent = 'First choose the class above (and the batch, if fees differ by batch).'); $('fcStatus').textContent = ''; openPlan(null); };
$('fpCancel').onclick = () => $('fpBox').classList.add('hide');
$('fpDel').onclick = () => { if (!fpFor) return; delete fpFor.fee; saveStudents(); $('fpBox').classList.add('hide'); renderFees(); };
$('fpSave').onclick = () => {
  const f = fpRead(); if (!(f.t === 'y' ? f.total : f.amt)) return ($('fpPrev').textContent = 'Type the amount first.');
  let n = 0; if (fpFor){ fpFor.fee = f; n = 1; } else fcRows().forEach(s => { if (!s.fee || $('fpOver').checked){ s.fee = {...f}; n++; } });
  saveStudents(); $('fpBox').classList.add('hide'); $('fcStatus').textContent = `Fee plan saved for ${n} student${n === 1 ? '' : 's'}.`; UI.toast(`Fee plan saved for ${n} student${n === 1 ? '' : 's'}`); renderFees();
};
/* payment */
let pyEdit = null;
function openPay(s, p, idx){
  pyFor = s; pyEdit = p || null; $('fpBox').classList.add('hide'); $('pyBox').classList.remove('hide'); const st = feeState(s);
  $('pyTitle').textContent = p ? `Edit payment · ${s.name} · ${p.no}` : `Fees received · ${s.name}`;
  $('pyInfo').textContent = st.plan ? `Paid ${rs(st.paid)} so far. Pending till today: ${rs(st.pending)}.${st.next ? ` Next: ${rs(st.next.rest)} on ${showDate(st.next.due)}.` : ''} Balance for the year: ${rs(st.balance)}.` : `No fee plan yet. Paid ${rs(st.paid)} so far.`;
  const sel = $('pyFor'); sel.textContent = ''; const o0 = el('option', st.plan ? 'Not for one installment (advance / extra)' : 'Fees'); o0.value = ''; sel.append(o0);
  st.inst.forEach(x => { const mine = p && p.inst === x.i, left = x.rest + (p ? (x.pays.filter(y => y.p.id === p.id).reduce((t, y) => t + y.amt, 0)) : 0);
    if (left <= 0 && !mine) return; const o = el('option', `${x.label} · ${rs(x.amt)} due ${showDate(x.due)}${left < x.amt ? ` (${rs(left)} left)` : ''}`); o.value = x.i; o.dataset.left = left; sel.append(o); });
  sel.style.display = st.plan ? '' : 'none'; sel.previousElementSibling.style.display = st.plan ? '' : 'none';
  if (p){ sel.value = p.inst != null ? String(p.inst) : ''; $('pyAmt').value = p.amt; $('pyDate').value = p.at; $('pyMode').value = p.mode; $('pyNote').value = p.note || ''; }
  else { const pick = idx != null ? idx : (st.over[0] || st.next || {}).i; sel.value = pick != null && [...sel.options].some(o => o.value === String(pick)) ? String(pick) : ''; pyForFill(); $('pyDate').value = ymd(); $('pyNote').value = ''; }
  $('pySave').textContent = p ? 'Save changes' : 'Save & make receipt';
  $('pyBox').scrollIntoView({behavior:'smooth', block:'start'}); $('pyAmt').focus();
}
function pyForFill(){ const o = $('pyFor').selectedOptions[0]; if (o && o.value !== '') $('pyAmt').value = o.dataset.left; else if (!pyEdit){ const st = feeState(pyFor); $('pyAmt').value = st.plan ? '' : ''; } }
$('pyFor').onchange = () => { if (!pyEdit) pyForFill(); else { const o = $('pyFor').selectedOptions[0]; if (o && o.value !== '' && !+$('pyAmt').value) $('pyAmt').value = o.dataset.left; } };
$('pyCancel').onclick = () => { pyEdit = null; $('pyBox').classList.add('hide'); };
$('pySave').onclick = () => {
  const s = pyFor, amt = Math.round(+$('pyAmt').value || 0); if (!s) return; if (amt <= 0) return ($('pyInfo').textContent = 'Type the amount received.');
  const fr = $('pyFor').value, inst = fr === '' ? null : +fr;
  if (pyEdit){ const p = pyEdit; Object.assign(p, {amt, at:$('pyDate').value || p.at, mode:$('pyMode').value, note:$('pyNote').value.trim()}); if (inst == null) delete p.inst; else p.inst = inst; pyEdit = null;
    saveStudents(); $('pyBox').classList.add('hide'); fcOpen = null; renderFees(); $('fcStatus').textContent = `Payment ${p.no} updated for ${s.name}.`; UI.toast(`Payment ${p.no} updated`); return; }
  S.rcpt = (S.rcpt || 0) + 1; saveS();
  const p = {id:uid(), amt, at:$('pyDate').value || ymd(), mode:$('pyMode').value, note:$('pyNote').value.trim(), no:`${brandTxt().replace(/\W/g, '')}/${S.session}/${String(S.rcpt).padStart(4, '0')}`};
  if (inst != null) p.inst = inst;
  s.pays = (s.pays || []).concat(p); delete s.remind; saveStudents(); $('pyBox').classList.add('hide');
  const st = feeState(s); fcOpen = null; renderFees();
  UI.toast(`${rs(amt)} received from ${s.name} · receipt ${p.no}`, {act:['Send receipt picture', () => frShare('fee', s, () => feePicture(s, p), receiptText(s, p, st))]});
  const box = $('fcStatus'); box.textContent = `${rs(amt)} saved for ${s.name}${instLabel(s, p) ? ' (' + instLabel(s, p) + ')' : ''}. Receipt ${p.no}. `;
  const pic = el('button', '🖼 Send receipt picture', 'small main'); pic.onclick = () => frShare('fee', s, () => feePicture(s, p), receiptText(s, p, st));
  const wa = el('button', 'Send as text', 'small'); wa.onclick = () => window.open(waUrl(phoneOf(s), receiptText(s, p, st)), '_blank');
  const pr = el('button', 'Print / PDF receipt', 'small'); pr.onclick = () => printReceipt(s, p); box.append(pic, document.createTextNode(' '), wa, document.createTextNode(' '), pr);
  box.scrollIntoView({behavior:'smooth', block:'center'});
};
/* reminders to all pending */
$('fcRemind').onclick = () => {
  const rows = fcRows().map(s => ({s, st:feeState(s)})).filter(x => x.st.pending > 0), box = $('frList'); box.textContent = '';
  $('frBox').classList.remove('hide'); if (!rows.length){ box.append(el('p', 'No fees pending in this class/batch. 👍', 'hint')); return; }
  rows.forEach(({s, st}) => { const it = el('div', null, 'item'); it.append(el('b', `${s.roll ? s.roll + '. ' : ''}${s.name} · ${rs(st.pending)}`), el('div', `${st.over.map(x => x.label).join(', ')}${phoneOf(s) ? '' : ' · no phone number saved'}${s.remind === ymd() ? ' · sent today ✓' : ''}`, 'tag'));
    const b = el('div', null, 'b'), w = el('button', 'WhatsApp', 'small main'), sm = el('button', 'SMS', 'small');
    const done = () => { it.querySelector('.tag').textContent = `${st.over.map(x => x.label).join(', ')} · sent today ✓`; it.style.opacity = .6; };
    const pc = el('button', '🖼 Picture', 'small'); pc.onclick = () => { frShare('rem', s, () => remindPicture(s), remindText(s, st)); s.remind = ymd(); saveStudents(); done(); };
    w.onclick = () => { sendRemind(s, 'wa'); done(); }; sm.onclick = () => { sendRemind(s, 'sms'); done(); }; b.append(pc, w, sm); it.append(b); if (s.remind === ymd()) it.style.opacity = .6; box.append(it); });
  $('frBox').scrollIntoView({behavior:'smooth', block:'start'});
};
$('frClose').onclick = () => { $('frBox').classList.add('hide'); renderFees(); };
$('fcCsv').onclick = () => {
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['Roll','Name','Class','Batch','Phone','Fee plan','Year total','Paid','Pending till today','Pending for','Balance for year','Last payment'].map(q).join(',')];
  fcRows().forEach(s => { const st = feeState(s), last = (s.pays || []).slice().sort((a, b) => b.at.localeCompare(a.at))[0]; lines.push([s.roll, s.name, s.cls, s.batch, phoneOf(s), planText(s.fee), st.total, st.paid, st.pending, st.over.map(x => x.label).join(' / '), st.balance, last ? `${last.at} ${last.amt} ${last.mode}` : ''].map(q).join(',')); });
  saveFile(new Blob(['﻿' + lines.join('\n')], {type:'text/csv'}), `Fees-${S.session}${$('fcCls').value ? '-Class-' + $('fcCls').value : ''}.csv`);
};

/* ---------- ABSENT MESSAGES to parents (from the attendance of the chosen day) ---------- */
function absentText(s, date){ const today = date === ymd(); return `Dear Parent,\n${s.name} (Class ${s.cls}${s.batch ? ', ' + s.batch : ''}) was absent from class ${today ? 'today, ' : 'on '}${fullDate(date)}.\nKindly make sure of regular attendance. If there was a reason, please let us know.\n– ${[S.inst, S.teacher].filter(Boolean).join(', ')}`; }
function renderAbsent(list, rec){
  const bar = $('atAbBar'), box = $('atAbList'); bar.textContent = ''; const date = $('atDate').value;
  const abs = rec ? list.filter(s => rec.ab.includes(s.id)) : [];
  if (!abs.length || viewArch){ box.classList.add('hide'); return; }
  const sent = new Set(rec.sent || []), left = abs.filter(s => !sent.has(s.id)).length;
  const t = el('button', `Message parents of absent students (${abs.length})${left < abs.length ? ` · ${abs.length - left} sent` : ''}`, 'small main'); t.onclick = () => { box.classList.toggle('hide'); }; bar.append(t);
  box.textContent = '';
  abs.forEach(s => {
    const it = el('div', null, 'item'), ph = phoneOf(s); it.append(el('b', `${s.roll ? s.roll + '. ' : ''}${s.name}`), el('div', (ph ? (s.parent ? 'Parent ' : 'Student ') + ph : 'No phone number saved') + (sent.has(s.id) ? ' · sent ✓' : ''), 'tag'));
    if (sent.has(s.id)) it.style.opacity = .6;
    const b = el('div', null, 'b'), mark = () => { const r = plan.att[attKey()]; if (!r) return; r.sent = [...new Set((r.sent || []).concat(s.id))]; savePlan(); renderAtt(); };
    const w = el('button', 'WhatsApp', 'small main'); w.onclick = () => { window.open(waUrl(ph, absentText(s, date)), '_blank'); mark(); };
    const sm = el('button', 'SMS', 'small'); sm.onclick = () => { window.open(`sms:${ph}?body=${encodeURIComponent(absentText(s, date))}`, '_blank'); mark(); };
    const pc = el('button', '🖼 Picture', 'small'); pc.onclick = () => { frShare('abs', s, () => absentPicture(s, date), absentText(s, date)); mark(); };
    b.append(pc, w, sm); it.append(b); box.append(it);
  });
}
/* ---------- NOTICE BOARD: kept in site/notices (students read it after login; no new rules needed) ---------- */
let notices = null;
const ntDoc = () => firebase.firestore().collection('site').doc('notices_' + fbUser.uid);
async function loadNotices(){ const d = await withTO(ntDoc().get(), 20000); notices = d.exists ? (d.data().list || []) : []; return notices; }
async function saveNotices(list){ const keep = list.filter(n => n.until >= ymd()).sort((a, b) => b.at - a.at).slice(0, 40); await withTO(ntDoc().set({list:keep, at:Date.now()}), 20000); notices = keep; }
async function postNotice(n){ await loadNotices(); await saveNotices(notices.filter(x => x.id !== n.id).concat(n)); }
async function dropNotice(id){ try { await loadNotices(); await saveNotices(notices.filter(x => x.id !== id)); } catch(e) {} }
const remMsg = r => `*${r.type}: ${r.text}*\n${fullDate(r.date)}${r.cls ? ' · Class ' + r.cls : ''}${r.batch ? ' · ' + r.batch : ''}\n– ${[S.inst, S.teacher].filter(Boolean).join(', ')}`;
async function remToNotice(r){
  try { await postNotice({id:'r' + r.id, text:`${r.type}: ${r.text} (${fullDate(r.date)})`, cls:r.cls || '', batch:r.batch || '', at:Date.now(), until:r.date}); r.nb = true; savePlan(); $('rmStatus').textContent = 'Saved and put on the notice board ✓'; }
  catch(e) { $('rmStatus').textContent = spErr(e); }
}
async function renderNotices(){
  const box = $('nbList'); if (!box) return; if (!$('nbUntil').value) $('nbUntil').value = ymd(Date.now() + 7 * 864e5);
  box.textContent = ''; box.append(el('p', 'Loading…', 'hint'));
  try { await loadNotices(); } catch(e) { box.textContent = ''; box.append(el('p', spErr(e), 'status err')); return; }
  box.textContent = ''; const live = notices.filter(n => n.until >= ymd());
  $('nbCount').textContent = live.length ? `(${live.length} showing)` : '';
  if (!live.length) box.append(el('p', 'No notice is showing now.', 'hint'));
  live.forEach(n => { const it = el('div', null, 'item'); it.append(el('div', n.text, 'tx'), el('div', `${n.cls ? 'Class ' + n.cls : 'All classes'}${n.batch ? ' · ' + n.batch : ''} · till ${showDate(n.until)}`, 'tag'));
    const b = el('div', null, 'b'), wa = el('button', 'WhatsApp', 'small'); wa.onclick = () => shareText(`*Notice*\n${n.text}\n– ${[S.inst, S.teacher].filter(Boolean).join(', ')}`);
    const d = el('button', 'Remove', 'small'); d.onclick = async () => { d.disabled = true; try { await saveNotices(notices.filter(x => x.id !== n.id)); const r = plan.rem.find(x => 'r' + x.id === n.id); if (r){ r.nb = false; savePlan(); } renderNotices(); } catch(e) { $('nbStatus').textContent = spErr(e); d.disabled = false; } };
    b.append(wa, d); it.append(b); box.append(it); });
}
$('nbPost').onclick = async () => {
  const t = $('nbText').value.trim(), ps = (x, e) => { $('nbStatus').textContent = x; $('nbStatus').classList.toggle('err', !!e); };
  if (!t) return ps('Write the notice first.', true); if (!pubReady('nbStatus')) return;
  const until = $('nbUntil').value || ymd(Date.now() + 7 * 864e5); if (until < ymd()) return ps('“Show until” is already over. Pick a later date.', true);
  $('nbPost').disabled = true;
  try { const n = {id:uid(), text:t, cls:$('nbCls').value, batch:$('nbBatch').value.trim(), at:Date.now(), until}; await postNotice(n); $('nbText').value = ''; ps('Posted ✓ Students see it now. ');
    const wa = el('button', 'Also send on WhatsApp', 'small main'); wa.onclick = () => shareText(`*Notice*\n${n.text}\n– ${[S.inst, S.teacher].filter(Boolean).join(', ')}`); $('nbStatus').append(wa); renderNotices(); }
  catch(e) { ps(spErr(e), true); }
  finally { $('nbPost').disabled = false; }
};

/* ---------- YOUTUBE VIDEOS for students: a pub item of kind 'video' (no file parts) ---------- */
function ytParse(u){
  u = String(u || '').trim(); const list = (u.match(/[?&]list=([\w-]+)/) || [])[1] || '';
  const id = (u.match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([\w-]{11})/) || [])[1] || '';
  return id || list ? {id, list} : null;
}
function fillVdCh(){ const sel = $('vdCh'), keep = sel.value; sel.textContent = ''; [...(CHAPTERS[$('vdCls').value] || []), 'Other'].forEach(c => { const o = el('option', c); o.value = c; sel.append(o); }); if ([...sel.options].some(o => o.value === keep)) sel.value = keep; }
$('vdCls').onchange = fillVdCh;
$('vdGo').onclick = async () => {
  if (!pubReady('spStatus')) return;
  const ps = (t, e) => UI.msg('spStatus', t, e);
  const y = ytParse($('vdUrl').value); if (!y) return ps('That is not a YouTube link. In YouTube tap Share → Copy link, and paste it here.', true);
  const title = $('vdTitle').value.trim(); if (!title) return ps('Write a title for the video.', true);
  $('vdGo').disabled = true;
  try {
    const id = uid(), x = {title, cls:$('vdCls').value, batch:'', kind:'video', type:y.id ? 'Video' : 'Playlist', at:Date.now(), ans:false, instant:false, has:{}, z:false, ch:$('vdCh').value, yt:y.id, list:y.list, note:''};
    await retry(() => withTO(PUBC().doc(id).set(tagT(x)), 20000), {tries:3}); x.id = id; siteInfo();
    $('vdUrl').value = ''; $('vdTitle').value = ''; ps(`Added ✓ Class ${x.cls} students can watch “${title}” now.`); doneBar('spDone', x); pubList = null; renderPortal(true);
  } catch(e) { ps(spErr(e), true); }
  finally { $('vdGo').disabled = false; }
};
fillVdCh();

/* ---------- PAPER LIBRARY: ready-made PDFs kept as they are. List in the backup; files on the phone + in users/{uid}/libf (own cloud, existing rules) ---------- */
var libs = [];
const LIBF = ['Previous year (PYQ)', 'CBSE sample paper', 'Mock test', 'Pre-board', 'Other'];
Store.define('libs', {label:'the paper library list', idb:'lib', ls:'kccLib', get:() => libs, set:v => { libs = v; }, sync:{part:'misc', arr:true, id:'id'}});
function saveLibs(){ return Store.save('libs'); }
const libCol = () => firebase.firestore().collection('users').doc(fbUser.uid).collection('libf');
// base64 of a small piece of a file (keep pieces a multiple of 3 bytes, so the pieces join into one correct base64 text)
async function b64Of(blob){ const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
// whole file → base64, read 768 KB at a time (the file is never in memory twice as raw bytes + text)
async function fileB64(f){ const step = 3 * 262144, out = []; for (let i = 0; i < f.size; i += step) out.push(await b64Of(f.slice(i, i + step))); return out.join(''); }
const b64Blob = (b, type = 'application/pdf') => { const bin = atob(b), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], {type}); };
async function libGet(x, part){
  const k = `lf_${x.id}_${part}`; let d = useLS ? null : await IDB.get(k); if (d) return d;
  if (!x.n || !x.n[part]) throw {code:'nofile'}; if (!fbUser) throw {code:'nologin'};
  let s = ''; for (let i = 0; i < x.n[part]; i++){ $('lbStatus').textContent = `Getting it from your cloud… ${x.n[part] > 1 ? `${i + 1}/${x.n[part]}` : ''}`; const doc = await withTO(libCol().doc(`${x.id}_${part}_${i}`).get(), 60000); if (!doc.exists) throw {code:'incomplete'}; s += doc.data().d; }
  $('lbStatus').textContent = ''; if (!useLS) IDB.set(k, s).catch(Err.quiet); return s;
}
async function libUpload(x){
  if (!fbUser) return false; const n = {};
  for (const part of ['q', 'a']){ if (!x[part + 's']) continue; const d = await libGet(x, part), c = Math.max(1, Math.ceil(d.length / CHUNK)); for (let i = 0; i < c; i++) await withTO(libCol().doc(`${x.id}_${part}_${i}`).set({d:d.slice(i * CHUNK, (i + 1) * CHUNK)}), 90000); n[part] = c; }
  x.n = n; saveLibs(); return true;
}
const libErr = e => e && e.code === 'nologin' ? 'This file is in your cloud. Log in to cloud backup (Settings) to open it on this phone.' : e && e.code === 'nofile' ? 'This file is not on this phone and was never saved to the cloud.' : spErr(e);
function fillLibSel(){
  const f = $('lbFolder'), keep = f.value; f.textContent = ''; const a = el('option', 'All folders'); a.value = ''; f.append(a); LIBF.forEach(x => { const o = el('option', x); o.value = x; f.append(o); }); f.value = keep;
  const g = $('lbFold'); if (!g.options.length) LIBF.forEach(x => { const o = el('option', x); o.value = x; g.append(o); });
}
function renderLib(){
  fillLibSel(); const c = $('lbCls').value, f = $('lbFolder').value, box = $('lbList'); box.textContent = '';
  { const tb = $('lbTabs'); tb.textContent = ''; const inC = libs.filter(x => !c || x.cls === c);
    [['', 'All'], ...LIBF.map(x => [x, x])].forEach(([v, t]) => { const n = v ? inC.filter(x => x.folder === v).length : inC.length, b = el('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', f === v ? 'true' : 'false'); b.append(t, ' ', el('small', `(${n})`)); b.classList.toggle('on', f === v); b.onclick = () => { $('lbFolder').value = v; renderLib(); }; tb.append(b); }); }
  const rows = libs.filter(x => (!c || x.cls === c) && (!f || x.folder === f)).sort((a, b) => LIBF.indexOf(a.folder) - LIBF.indexOf(b.folder) || String(b.year || '').localeCompare(String(a.year || '')) || a.title.localeCompare(b.title));
  if (!rows.length) box.append(el('p', libs.length ? 'No paper in this folder.' : 'No papers yet. Tap “Add a paper”.', 'hint'));
  let last = null;
  rows.forEach(x => {
    if (x.folder !== last){ last = x.folder; const h = el('div', `${x.folder} · ${rows.filter(y => y.folder === x.folder).length}`, 'tag'); h.style.cssText = 'font-weight:700;margin-top:6px'; box.append(h); }
    const it = el('div', null, 'item'); it.append(el('b', x.title), el('div', `Class ${x.cls}${x.year ? ' · ' + x.year : ''} · paper ${(x.qs / 1048576).toFixed(1)} MB${x.as ? ` · answers ${(x.as / 1048576).toFixed(1)} MB` : ' · no answers'} · ${x.n ? '☁ in cloud' : 'only on this phone'}${x.pub ? ' · published' : ''}`, 'tag'));
    const b = el('div', null, 'b');
    const open = (part, label) => { const o = el('button', label, 'small' + (part === 'q' ? ' main' : '')); o.onclick = async () => { try { const u = URL.createObjectURL(b64Blob(await libGet(x, part))); const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.download = `${x.title}${part === 'a' ? ' – answers' : ''}.pdf`.replace(/[\\/:*?"<>|]+/g, '-'); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); } catch(e) { $('lbStatus').textContent = libErr(e); } }; return o; };
    b.append(open('q', 'Open paper')); if (x.as) b.append(open('a', 'Open answers'));
    const sh = el('button', 'Share', 'small'); sh.onclick = async () => { try { const files = [new File([b64Blob(await libGet(x, 'q'))], `${x.title}.pdf`.replace(/[\\/:*?"<>|]+/g, '-'), {type:'application/pdf'})]; if (x.as) files.push(new File([b64Blob(await libGet(x, 'a'))], `${x.title} – answers.pdf`.replace(/[\\/:*?"<>|]+/g, '-'), {type:'application/pdf'})); if (navigator.canShare && navigator.canShare({files})) await navigator.share({files, title:x.title}); else $('lbStatus').textContent = 'This phone cannot share files from here. Use “Open paper” and share it from there.'; } catch(e) { if (e && e.name !== 'AbortError') $('lbStatus').textContent = libErr(e); } }; b.append(sh);
    const pb = el('button', x.pub ? 'Publish again' : 'Publish for students', 'small'); pb.onclick = () => libPublish(x, pb); b.append(pb);
    if (!x.n){ const up = el('button', 'Save to cloud', 'small'); up.onclick = async () => { if (!fbUser) return ($('lbStatus').textContent = 'Log in to cloud backup (Settings) first.'); up.disabled = true; $('lbStatus').textContent = 'Saving to your cloud…'; try { await libUpload(x); $('lbStatus').textContent = `“${x.title}” is saved in your cloud ✓`; renderLib(); } catch(e) { $('lbStatus').textContent = libErr(e); up.disabled = false; } }; b.append(up); }
    const del = el('button', 'Delete', 'small'); del.onclick = async () => { if (!UI.sure(del, 'Tap again to delete')) return; libs = libs.filter(y => y.id !== x.id); saveLibs(); if (!useLS) for (const p of ['q', 'a']) IDB.set(`lf_${x.id}_${p}`, null).catch(Err.quiet); if (x.n && fbUser) for (const p in x.n) for (let i = 0; i < x.n[p]; i++) libCol().doc(`${x.id}_${p}_${i}`).delete().catch(Err.quiet); renderLib(); }; b.append(del);
    it.append(b); box.append(it);
  });
}
for (const id of ['lbCls', 'lbFolder']) $(id).onchange = renderLib;
$('lbSave').onclick = async () => {
  const ps = (t, e) => UI.msg('lbStatus', t, e);
  if (useLS) return ps('This browser has blocked the app’s full storage, so PDFs cannot be kept here.', true);
  const q = $('lbQ').files[0], a = $('lbA').files[0], isPdf = f => f && (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name));
  if (!isPdf(q)) return ps('Choose the question paper PDF.', true); if (a && !isPdf(a)) return ps('The answers file must be a PDF.', true);
  if (q.size > 8e6 || (a && a.size > 8e6)) return ps('Each PDF must be under 8 MB. Make it smaller first (for example ilovepdf.com → Compress PDF).', true);
  const title = $('lbTitle').value.trim() || q.name.replace(/\.pdf$/i, '');
  $('lbSave').disabled = true; ps('Saving…');
  try {
    const x = {id:uid(), title, folder:$('lbFold').value, cls:$('lbC').value, year:$('lbYear').value.trim(), at:Date.now(), qs:q.size, as:a ? a.size : 0, n:null};
    await IDB.set(`lf_${x.id}_q`, await fileB64(q)); if (a) await IDB.set(`lf_${x.id}_a`, await fileB64(a));
    libs.push(x); saveLibs(); $('lbQ').value = ''; $('lbA').value = ''; $('lbTitle').value = '';
    if (fbUser){ ps('Saved on the phone. Saving to your cloud…'); try { await libUpload(x); ps(`“${title}” saved on the phone and in your cloud ✓`); } catch(e) { ps(`Saved on the phone. Cloud copy failed: ${libErr(e)} Tap “Save to cloud” on it later.`, true); } }
    else ps(`“${title}” saved on this phone ✓ Turn on cloud backup to keep a cloud copy too.`);
    $('lbCls').value = ''; $('lbFolder').value = ''; renderLib();
  } catch(e) { ps('Could not save. The phone storage may be full.', true); }
  finally { $('lbSave').disabled = false; }
};
async function libPublish(x, btn){
  if (!pubReady('lbStatus')) return; btn.disabled = true; $('lbStatus').classList.remove('err');
  try {
    $('lbStatus').textContent = 'Publishing…'; const id = uid(), ref = PUBC().doc(id), has = {file:await putPart(ref, 'file', await libGet(x, 'q'))};
    if (x.as) has.key = await putPart(ref, 'key', await libGet(x, 'a'));
    const p = {title:x.title, cls:x.cls, batch:'', kind:'file', type:x.folder === 'Other' ? 'Paper' : x.folder, at:Date.now(), ans:false, instant:false, has, z:false, mime:'application/pdf', fname:`${x.title}.pdf`.replace(/[\\/:*?"<>|]+/g, '-'), size:x.qs, note:x.year ? `Year ${x.year}` : ''};
    await withTO(ref.set(tagT(p)), 30000); p.id = id; siteInfo(); x.pub = id; saveLibs(); pubList = null;
    $('lbStatus').textContent = `Published ✓ Class ${x.cls} students can see it.` + (x.as ? ' The answers stay hidden until you tap “Show answers” in Student portal.' : '');
    doneBar('lbDone', p); renderLib();
  } catch(e) { $('lbStatus').textContent = libErr(e); $('lbStatus').classList.add('err'); }
  finally { btn.disabled = false; }
}

/* ---------- STUDENT REPORT CARDS: reports/{studentId}, readable only by that student (rules) ---------- */
let repTimer = null;
const djb = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0; return String(h >>> 0); };
function attMonths(s){
  const m = {}; Object.keys(plan.att).forEach(k => { const [c, b, d] = k.split('|'); if (c !== ck(s) || (b && b !== s.batch)) return; const mo = d.slice(0, 7), x = m[mo] = m[mo] || {held:0, abs:0}; x.held++; if (plan.att[k].ab.includes(s.id)) x.abs++; });
  return Object.keys(m).sort().map(k => ({m:k, ...m[k]}));
}
function repData(s){
  const d = stuData(s), took = d.tests.filter(x => x.p != null), at = attOf(s);
  const r = {sid:s.id, name:s.name, cls:s.cls, batch:s.batch || '', roll:s.roll || '', ses:S.session,
    tests:d.tests.map(x => ({n:x.r.name, d:x.r.dateText || new Date(x.r.date).toLocaleDateString('en-IN'), t:x.t, max:x.r.max, p:x.p, ab:x.ab, rank:x.rank || null, of:x.of || null, avg:x.avg ?? null})),
    avg:took.length ? Math.round(took.reduce((a, x) => a + x.p, 0) / took.length) : null, best:took.length ? Math.max(...took.map(x => x.p)) : null,
    att:at ? {held:at.held, abs:at.abs, p:at.p, months:attMonths(s)} : null,
    ch:d.ch.map(([l, p, ex]) => [l, Math.round(p), ex]), weak:d.tp.filter(x => x[1] < 50).slice(0, 10).map(x => x[0])};
  if (S.repFee && s.fee){ const st = feeState(s); r.fee = {paid:st.paid, pending:st.pending, over:st.over.map(x => x.label), balance:st.balance, next:st.next ? {amt:st.next.rest, due:st.next.due} : null}; }
  return r;
}
function repMark(){ if (!fbUser || !S.repAuto || viewArch) return; clearTimeout(repTimer); repTimer = setTimeout(() => syncReports().catch(Err.quiet), 30000); }
async function syncReports(force){
  if (viewArch) return 0; if (!fbUser) throw {code:'nologin'};
  const col = firebase.firestore().collection('reports'), hash = load('kccRepHash2', {}), act = students.filter(s => !s.left), T = fbUser.uid;
  siteInfo();
  let n = 0;
  for (const s of act){ const r = repData(s), h = djb(JSON.stringify(r)); if (!force && hash[s.id] === h) continue; await retry(() => withTO(col.doc(`${T}_${s.id}`).set({...r, t:T, at:Date.now()}), 20000), {tries:3}); hash[s.id] = h; n++; }
  for (const id of Object.keys(hash)) if (!act.some(s => s.id === id)){ col.doc(`${T}_${id}`).delete().catch(Err.quiet); delete hash[id]; }
  store('kccRepHash2', hash); S.repAt = Date.now(); store('kccSettings', S);
  return n;
}
$('rpAuto').onchange = () => { S.repAuto = $('rpAuto').checked; saveS(); if (S.repAuto) $('rpGo').click(); };
$('rpFee').onchange = () => { S.repFee = $('rpFee').checked; saveS(); $('rpStatus').textContent = 'Tap “Update all report cards now” to apply this.'; };
$('rpGo').onclick = async () => {
  const ps = (t, e) => UI.msg('rpStatus', t, e);
  if (!pubReady('rpStatus')) return; $('rpGo').disabled = true; ps('Updating…');
  try { const n = await syncReports(true); ps(`Done ✓ ${n} report card${n === 1 ? '' : 's'} updated. Students see them after logging in.`); }
  catch(e) { ps(spErr(e), true); }
  finally { $('rpGo').disabled = false; }
};

/* ---------- QUESTION LIST for any test (marks + chapter per question) → subjective analysis ---------- */
const CBSE80 = [['A', 18, 1, 'MCQ'], ['A', 2, 1, 'Assertion-Reason'], ['B', 5, 2, ''], ['C', 6, 3, ''], ['D', 4, 5, ''], ['E', 3, 4, 'Case study']];
let qbDraft = [];
function qbRow(sec = '', n = 5, m = 2){ const r = el('div', null, 'row'); r.innerHTML = `<div><label>Section</label><input type="text" class="qbS" maxlength="3" value="${escH(sec)}"></div><div><label>Questions</label><input type="number" class="qbN" min="1" max="60" value="${+n || 0}"></div><div><label>Marks each</label><input type="number" class="qbM" min="0.5" step="0.5" max="20" value="${+m || 0}"></div>`; $('qbRows').append(r); }
function qbChOpts(sel, keep){ sel.textContent = ''; [['', '— chapter —'], ...(CHAPTERS[curRes.cls] || []).map(c => [c, c]), ['Other', 'Other']].forEach(([v, l]) => { const o = el('option', l); o.value = v; sel.append(o); }); if (keep != null) sel.value = keep; }
function qbRender(){
  const box = $('qbList'); box.textContent = ''; $('qbRange').classList.toggle('hide', !qbDraft.length);
  if (!qbDraft.length) return;
  const tot = qbDraft.reduce((t, q) => t + q.max, 0), withCh = qbDraft.filter(q => q.ch).length;
  box.append(el('p', `${qbDraft.length} questions · ${tot} marks · chapter set for ${withCh} of ${qbDraft.length}`, 'total'));
  qbDraft.forEach((q, k) => {
    const r = el('div'); r.style.cssText = 'display:grid;grid-template-columns:auto 1fr;gap:4px 8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--grey)';
    const lab = el('b', `Q${q.n} · ${q.sec ? 'Sec ' + q.sec + ' · ' : ''}${q.max} m${q.type ? ' · ' + q.type : ''}`); lab.style.fontSize = '14px';
    const ch = el('select'); ch.setAttribute('aria-label', `Chapter of question ${q.n}`); qbChOpts(ch, q.ch); ch.onchange = () => { q.ch = ch.value; qbRender(); };
    const tp = el('input'); tp.type = 'text'; tp.placeholder = 'Topic (optional)'; tp.value = q.tp || ''; tp.setAttribute('aria-label', `Topic of question ${q.n}`); tp.oninput = () => q.tp = tp.value.trim(); tp.style.gridColumn = '2';
    r.append(lab, ch, tp); box.append(r);
  });
  $('qbFrom').max = $('qbTo').max = qbDraft.length;
}
$('qbOpen').onclick = () => {
  const r = curRes; if (!r) return; qbDraft = JSON.parse(JSON.stringify(r.qs || []));
  $('qbBox').classList.remove('hide'); $('qbFor').textContent = `· ${r.name}`; $('qbStatus').textContent = '';
  $('qbPat').value = qbDraft.length && qbDraft.length !== 38 ? 'custom' : 'cbse80'; $('qbCustom').classList.toggle('hide', $('qbPat').value !== 'custom');
  $('qbRows').textContent = ''; if (!$('qbRows').children.length){ qbRow('A', 10, 1); qbRow('B', 5, 2); qbRow('C', 3, 3); }
  qbChOpts($('qbRCh')); $('qbMake').textContent = qbDraft.length ? 'Make a new question list' : 'Make the question list';
  qbRender(); $('qbBox').scrollIntoView({behavior:'smooth', block:'start'});
};
$('qbPat').onchange = () => $('qbCustom').classList.toggle('hide', $('qbPat').value !== 'custom');
$('qbAddRow').onclick = () => qbRow(String.fromCharCode(65 + $('qbRows').children.length), 4, 3);
$('qbMake').onclick = () => {
  const plan = $('qbPat').value === 'cbse80' ? CBSE80 : [...$('qbRows').children].map(r => [r.querySelector('.qbS').value.trim().toUpperCase(), Math.round(+r.querySelector('.qbN').value || 0), +r.querySelector('.qbM').value || 0, '']).filter(x => x[1] > 0 && x[2] > 0);
  if (!plan.length) return ($('qbStatus').textContent = 'Add at least one section with questions and marks.');
  const old = qbDraft; qbDraft = []; let n = 0;
  plan.forEach(([sec, cnt, m, type]) => { for (let i = 0; i < cnt; i++){ const o = old[n] || {}; n++; qbDraft.push({n, max:m, sec, type, ch:o.ch || '', tp:o.tp || '', diff:o.diff || 'Medium'}); } });
  qbRender();
};
$('qbRGo').onclick = () => { const a = Math.max(1, +$('qbFrom').value || 1), b = Math.min(qbDraft.length, +$('qbTo').value || a); qbDraft.forEach(q => { if (q.n >= a && q.n <= b) q.ch = $('qbRCh').value; }); $('qbFrom').value = b + 1 <= qbDraft.length ? b + 1 : ''; $('qbTo').value = ''; qbRender(); };
$('qbCancel').onclick = () => $('qbBox').classList.add('hide');
$('qbSave').onclick = () => {
  const r = curRes; if (!r || !qbDraft.length) return ($('qbStatus').textContent = 'Make the question list first.');
  const typed = Object.values(r.marks).some(m => m.q && m.q.some(v => v != null && v !== '')), changed = r.qs.length !== qbDraft.length || r.qs.some((q, k) => q.max !== qbDraft[k].max);
  if (typed && changed && !$('qbSave').dataset.sure){ $('qbSave').dataset.sure = 1; $('qbSave').textContent = 'Question-wise marks already typed will be cleared. Tap again'; return; }
  delete $('qbSave').dataset.sure; $('qbSave').textContent = 'Save question list';
  if (typed && changed) Object.values(r.marks).forEach(m => { delete m.q; });
  const oldMax = r.max; r.qs = qbDraft.map(q => ({...q})); r.max = r.qs.reduce((t, q) => t + q.max, 0); if (!typed || changed) r.mode = 'qw';
  const lx = r.libId && libs.find(x => x.id === r.libId); if (lx){ lx.bp = r.qs.map(q => ({...q})); saveLibs(); }
  saveResults(); $('qbBox').classList.add('hide'); renderSheet(); $('mtSaved').textContent = `Question list saved: ${r.qs.length} questions, ${r.max} marks.${lx ? ' It is kept with the library paper for next time.' : ''} Now type the marks question-wise.` + (oldMax && oldMax !== r.max ? ` Maximum marks changed from ${oldMax} to ${r.max} to match the questions.` : '');
};
$('mtLibOpen').onclick = async () => { const x = curRes && libs.find(y => y.id === curRes.libId); if (!x) return; try { const u = URL.createObjectURL(b64Blob(await libGet(x, 'q'))); window.open(u, '_blank'); } catch(e) { $('mtSaved').textContent = libErr(e); } };
/* deeper analysis of one test (question-wise marks) */
function qStats(r, ids){
  // v75: discrimination D = (share of marks got by the top 27% of students) − (share got by the bottom 27%), ranked by total
  const has = id => r.marks[id] && r.marks[id].q && r.qs.some((_, k) => r.marks[id].q[k] != null && r.marks[id].q[k] !== '');
  const tot = id => r.qs.reduce((t, _, k) => t + (+r.marks[id].q[k] || 0), 0);
  const rk = ids.filter(has).map(id => ({id, t:tot(id)})).sort((a, b) => b.t - a.t), g = rk.length >= 6 ? Math.max(2, Math.round(rk.length * 0.27)) : 0;
  const top = rk.slice(0, g).map(x => x.id), low = g ? rk.slice(-g).map(x => x.id) : [];
  const share = (list, k, max) => { const v = list.map(id => r.marks[id].q[k]).filter(x => x != null && x !== '').map(Number); return v.length ? v.reduce((t, x) => t + x, 0) / (v.length * max) : null; };
  return r.qs.map((q, k) => { const v = ids.map(id => (r.marks[id] && r.marks[id].q) ? r.marks[id].q[k] : null).filter(x => x != null && x !== '').map(Number); const got = v.reduce((t, x) => t + x, 0);
    const a = g ? share(top, k, q.max) : null, b = g ? share(low, k, q.max) : null, D = a != null && b != null ? Math.round((a - b) * 100) / 100 : null;
    return {q, k, n:v.length, p:v.length ? got / (v.length * q.max) * 100 : null, full:v.filter(x => x >= q.max).length, zero:v.filter(x => x === 0).length, D}; });
}
/* v75: what each question tells the teacher. Needs question-wise marks of at least 6 students. */
function qVerdict(x){
  if (x.D == null) return null;
  if (x.D < 0) return {t:'Check this question', why:'weaker students scored more than stronger ones: the question or the answer key may be wrong', bad:2};
  if (x.p >= 90) return {t:'Too easy', why:'almost everyone got it right, so it does not show who has understood', bad:1};
  if (x.p < 20) return {t:'Too hard', why:'almost no one got it, re-teach the topic or keep it for a later test', bad:1};
  if (x.D < 0.2) return {t:'Does not separate', why:'strong and weak students scored about the same', bad:1};
  if (x.D >= 0.4) return {t:'Good question', why:'strong students got it, weak students did not', bad:0};
  return {t:'Fine', why:'', bad:0};
}
const lvFromP = p => p >= 75 ? 'Easy' : p >= 40 ? 'Medium' : 'Hard';
function qualityBox(r, st, box){
  const h = el('h3', 'Question quality (which questions separate strong and weak students)'); h.style.margin = '12px 0 4px'; box.append(h);
  if (!st.some(x => x.D != null)){ box.append(el('p', 'Enter question-wise marks of at least 6 students to see this.', 'hint')); return; }
  const v = st.map(x => ({x, v:qVerdict(x)})).filter(o => o.v);
  const good = v.filter(o => o.v.t === 'Good question').map(o => 'Q' + o.x.q.n), flag = v.filter(o => o.v.bad).sort((a, b) => b.v.bad - a.v.bad || (a.x.D - b.x.D));
  box.append(el('p', `${good.length} good question${good.length === 1 ? '' : 's'}${good.length ? ': ' + good.join(', ') : ''}. ${flag.length ? flag.length + ' to look at:' : 'No question needs a look. 👍'}`, 'hint'));
  flag.forEach(o => { const it = el('div', null, 'item'); it.append(el('b', `Q${o.x.q.n}${o.x.q.ch ? ' · ' + o.x.q.ch : ''} · ${o.v.t}`), el('div', `${o.v.why}. Average ${Math.round(o.x.p)}%, separation ${o.x.D.toFixed(2)}.`, 'tag')); if (o.v.bad === 2) it.style.borderLeft = '4px solid var(--bad)'; box.append(it); });
  // levels in the bank from real results (only for tests made in this app from v75 on: they remember which bank question was used)
  const ch = st.filter(x => x.q.id && x.n >= 6).map(x => ({x, b:bank.find(q => q.id === x.q.id), lv:lvFromP(x.p)})).filter(o => o.b && (o.b.diff || 'Medium') !== o.lv);
  if (ch.length){
    const b = el('button', `Set level of ${ch.length} question${ch.length > 1 ? 's' : ''} in the bank from these results`, 'small'); b.style.marginTop = '6px';
    b.onclick = () => { if (!confirm(ch.map(o => `Q${o.x.q.n}: ${lvName(o.b.diff || 'Medium')} → ${lvName(o.lv)} (average ${Math.round(o.x.p)}%)`).join('\n') + '\n\nChange these levels in the question bank?')) return;
      ch.forEach(o => { o.b.diff = o.lv; }); saveBank(); b.disabled = true; b.textContent = `Levels updated for ${ch.length} question${ch.length > 1 ? 's' : ''}.`; UI.toast('Levels updated in the question bank.'); };
    box.append(b, el('p', 'Average 75% or more = Easy, 40–74% = Moderate, below 40% = Difficult.', 'hint'));
  }
}
function reteach(r, ids){
  const chs = [...new Set(r.qs.map(q => q.ch).filter(Boolean))], out = [];
  chs.forEach(ch => { const ks = r.qs.map((q, k) => q.ch === ch ? k : -1).filter(k => k >= 0), max = ks.reduce((t, k) => t + r.qs[k].max, 0);
    const weak = ids.map(id => { const m = r.marks[id]; if (!m || !m.q) return null; const got = ks.reduce((t, k) => t + (+m.q[k] || 0), 0); return {s:students.find(x => x.id === id), p:got / max * 100}; }).filter(x => x && x.s && x.p < 40).sort((a, b) => a.p - b.p);
    if (weak.length) out.push({ch, max, weak}); });
  return out.sort((a, b) => b.weak.length - a.weak.length);
}
function deepAna(r, ids, box){
  const st = qStats(r, ids).filter(x => x.p != null); if (!st.length) return;
  const secs = groupPct(r, ids, 'sec').filter(x => x[0] && x[0] !== '—').sort((a, b) => a[0].localeCompare(b[0]));
  if (secs.length > 1) box.append(bars('Section-wise (class average)', secs.map(([l, p, ex]) => [`Section ${l} (${r.qs.find(q => q.sec === l).max} mark${r.qs.find(q => q.sec === l).max > 1 ? 's' : ''} each)`, p, ex])));
  box.append(bars('Toughest questions', st.slice().sort((a, b) => a.p - b.p).slice(0, 6).map(x => [`Q${x.q.n}${x.q.ch ? ' · ' + x.q.ch : ''}`, x.p, `${x.zero} got zero · ${x.full} full marks`])));
  const t = el('table', null, 'ov'); t.style.fontSize = '13px'; const hr = el('tr'); ['Q', 'Marks', 'Chapter', 'Avg %', 'Full', 'Zero', 'Sep.'].forEach(h => hr.append(el('th', h))); t.append(hr);
  st.forEach(x => { const tr = el('tr'); [`Q${x.q.n}`, x.q.max, x.q.ch || '—', Math.round(x.p) + '%', x.full, x.zero, x.D == null ? '—' : x.D.toFixed(2)].forEach((v, i) => { if (i === 6 && x.D != null && x.D < 0.2){ v = v + (x.D < 0 ? ' ⚠' : ''); } const td = el('td', String(v)); if (i === 3) td.style.color = x.p < 40 ? '#d7263d' : x.p >= 75 ? '#2e9e4f' : ''; if (i === 2) td.style.textAlign = 'left'; tr.append(td); }); t.append(tr); });
  const d = el('details'); d.append(el('summary', 'Question-wise table'), t); d.querySelector('summary').style.cssText = 'cursor:pointer;font-weight:600;margin:8px 0'; const w = el('div'); w.style.overflowX = 'auto'; w.append(d); box.append(w);
  qualityBox(r, st, box);
  const rt = reteach(r, ids);
  const h = el('h3', 'Re-teach groups (below 40% in a chapter)'); h.style.margin = '12px 0 4px'; box.append(h);
  if (!rt.length) box.append(el('p', r.qs.some(q => q.ch) ? 'No student is below 40% in any chapter. 👍' : 'Add chapters in the question list to see this.', 'hint'));
  rt.forEach(g => { const it = el('div', null, 'item'); it.append(el('b', `${g.ch} · ${g.weak.length} student${g.weak.length > 1 ? 's' : ''}`), el('div', g.weak.map(x => `${x.s.roll ? x.s.roll + '. ' : ''}${x.s.name} (${Math.round(x.p)}%)`).join(', '), 'tag'));
    const b = el('div', null, 'b'), sh = el('button', 'Share list', 'small'); sh.onclick = () => shareText(`*Re-teach: ${g.ch}* (${r.name}, Class ${r.cls})\n${g.weak.map(x => `${x.s.roll ? x.s.roll + '. ' : ''}${x.s.name} – ${Math.round(x.p)}%`).join('\n')}`); b.append(sh); it.append(b); box.append(it); });
  const pr = el('button', 'Analysis PDF / print', 'small main'); pr.style.marginTop = '10px'; pr.onclick = () => anaPdf(r, ids, st, secs, rt); box.append(pr);
}
function anaPdf(r, ids, st, secs, rt){
  const bar = ([l, p, ex]) => `<tr><td>${escH(l)}</td><td class="rb"><i style="width:${Math.max(1, Math.min(100, p))}%;background:${p < 50 ? '#d7263d' : p >= 75 ? '#2e9e4f' : '#1b2a5e'}"></i></td><td><b>${Math.round(p)}%</b></td><td class="ex">${escH(ex || '')}</td></tr>`;
  const {sat} = resRows(r), avg = sat.length ? sat.reduce((a, x) => a + x.t, 0) / sat.length : 0, ch = groupPct(r, ids, 'ch').sort((a, b) => a[1] - b[1]);
  const html = `<div class="rc-head">${S.logo ? `<img src="${safeImg(S.logo.data)}" alt="">` : ''}<div><b>${escH(S.inst || '')}</b><div>${escH(S.line2 || '')}</div><div>${escH(S.teacher || '')}</div></div></div>
  <h1>Test analysis: ${escH(r.name)}</h1><table class="rc-info"><tr><td>Class: <b>${escH(r.cls)}${r.batch ? ' · ' + escH(r.batch) : ''}</b></td><td>Max. marks: <b>${r.max}</b></td><td>Appeared: <b>${sat.length}</b></td><td>Average: <b>${pct(avg, r.max)}%</b></td></tr></table>
  <h2>Chapter-wise</h2><table class="rc-b">${ch.map(bar).join('')}</table>
  ${secs.length > 1 ? `<h2>Section-wise</h2><table class="rc-b">${secs.map(([l, p, ex]) => bar([`Section ${l}`, p, ex])).join('')}</table>` : ''}
  <h2>Question-wise</h2><table class="rc-t"><tr><th>Q</th><th>Marks</th><th>Chapter</th><th>Avg %</th><th>Full marks</th><th>Zero</th><th>Separation</th><th>Note</th></tr>${st.map(x => `<tr${x.p < 40 ? ' class="low"' : ''}><td>${x.q.n}</td><td>${x.q.max}</td><td style="text-align:left">${escH(x.q.ch || '—')}</td><td>${Math.round(x.p)}%</td><td>${x.full}</td><td>${x.zero}</td><td>${x.D == null ? '—' : x.D.toFixed(2)}</td><td style="text-align:left">${(v => v && v.bad ? escH(v.t) : '')(qVerdict(x))}</td></tr>`).join('')}</table>
  ${st.some(x => x.D != null) ? '<p class="ex">Separation: share of marks got by the top 27% of students minus the bottom 27%. 0.40 or more is a good question; below 0.20 does not separate; below 0 means check the question or its answer key.</p>' : ''}
  ${rt.length ? `<h2>Re-teach groups (below 40% in the chapter)</h2>${rt.map(g => `<p><b>${escH(g.ch)}:</b> ${g.weak.map(x => escH(x.s.name) + ' (' + Math.round(x.p) + '%)').join(', ')}</p>`).join('')}` : ''}`;
  printReport(html, `Analysis-${r.name.replace(/\s+/g, '-')}-Class-${r.cls}`);
}

/* ---------- ATTENDANCE and PLANNER ---------- */
let plan = {tt:[], syl:{}, hw:[], rem:[], att:{}};
Store.define('plan', {label:'the planner', readOnly:() => !!viewArch, after:[() => repMark()], def:() => ({tt:[], syl:{}, hw:[], rem:[], att:{}}), merge:v => Object.assign(plan, v || {}), get:() => plan, set:v => { plan = v; }});
function savePlan(){ return Store.save('plan'); }
const ymd = d => { const x = d ? new Date(d) : new Date(); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const showDate = s => s ? new Date(s + 'T00:00').toLocaleDateString('en-IN', {weekday:'short', day:'numeric', month:'short'}) : '';
const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const fillBatchSel = (id, cls) => { const sel = $(id), keep = sel.value; sel.textContent = ''; const a = el('option', 'All batches'); a.value = ''; sel.append(a); batches(cls).forEach(b => { const o = el('option', b); o.value = b; sel.append(o); }); sel.value = [...sel.options].some(o => o.value === keep) ? keep : ''; };
/* --- attendance --- */
const attKey = () => `${ckCur($('atCls').value)}|${$('atBatch').value}|${$('atDate').value}`;   // a school's class is kept as X@school
// Attendance is only recorded when “Mark attendance” is tapped. Taps before that are kept as an unsaved draft.
const attDraft = {};
const attList = () => { const cls = $('atCls').value, bt = $('atBatch').value; return students.filter(s => s.cls === cls && (!bt || s.batch === bt) && !s.left).sort(byRoll); };
function renderAtt(){
  $('atTitle').textContent = ORG.cur ? `Attendance · ${orgName(ORG.cur)}` : 'Attendance';
  if (!$('atDate').value) $('atDate').value = ymd(); if (!$('atMonth').value) $('atMonth').value = ymd().slice(0, 7);
  fillBatchSel('atBatch', $('atCls').value);
  const cls = $('atCls').value, bt = $('atBatch').value, list = attList(), key = attKey();
  const rec = plan.att[key], dr = attDraft[key], ab = new Set(dr ? dr : rec ? rec.ab : []), box = $('atList'); box.textContent = '';
  if (!list.length) box.append(el('p', `No students in Class ${cls}${bt ? ' · ' + bt : ''}. Add them in the Students tab.`, 'hint'));
  list.forEach(s => { const b = el('button', null, 'att' + (ab.has(s.id) ? ' ab' : '')); b.type = 'button'; b.append(s.photo ? avatar(s, 'sm') : el('b', s.roll || '•'), el('span', (s.photo && s.roll ? s.roll + '. ' : '') + s.name), el('i', ab.has(s.id) ? 'A' : 'P'));
    b.onclick = () => { const cur = new Set(attDraft[key] || (rec ? rec.ab : [])); cur.has(s.id) ? cur.delete(s.id) : cur.add(s.id); attDraft[key] = [...cur]; renderAtt(); }; box.append(b); });
  const pres = list.length - [...ab].filter(id => list.some(s => s.id === id)).length;
  const changed = !!dr && (!rec || dr.length !== rec.ab.length || dr.some(id => !rec.ab.includes(id)));
  $('atSum').textContent = list.length ? `${changed ? (rec ? 'Changed, not saved yet · ' : 'Not saved yet · ') : rec ? 'Recorded ✓ · ' : 'Not marked yet · '}Present ${pres} of ${list.length}${ab.size ? ` · Absent ${list.length - pres}` : ''}` : '';
  $('atSum').classList.toggle('warnTx', changed || !rec);
  const mk = $('atMark'); mk.disabled = !list.length || (rec && !changed);
  const nAb = list.length - pres; mk.textContent = rec ? (changed ? '✓ Save changes' : '✓ Attendance recorded') : nAb ? `✓ Save attendance (${nAb} absent)` : '✓ Everyone present – save';
  $('atUndo').classList.toggle('hide', !changed); $('atShare').classList.toggle('hide', !rec || changed);
  renderAbsent(list, rec);
  renderAttMonth();
}
$('atMark').onclick = () => { const key = attKey(), list = attList(); if (!list.length) return; const rec = plan.att[key];
  const ab = (attDraft[key] || (rec ? rec.ab : [])).filter(id => list.some(s => s.id === id));
  plan.att[key] = {...(rec || {}), ab, n:list.length}; delete attDraft[key]; savePlan(); renderAtt();
  $('atSum').textContent = `Attendance recorded ✓ · Present ${list.length - ab.length} of ${list.length}`;
  UI.toast(`Attendance saved · ${list.length - ab.length} present${ab.length ? `, ${ab.length} absent` : ''}`, ab.length ? {act:['Message parents', () => $('atAbBar').scrollIntoView({behavior:'smooth', block:'center'})]} : {}); };
$('atShare').onclick = () => { const key = attKey(), rec = plan.att[key], list = attList(); if (!rec) return; const ab = list.filter(x => rec.ab.includes(x.id)), d = $('atDate').value;
  shareText([`*Attendance – Class ${$('atCls').value}${$('atBatch').value ? ' · ' + $('atBatch').value : ''}*`, fullDate(d) + ` (${new Date(d + 'T00:00').toLocaleDateString('en-IN', {weekday:'long'})})`, `Present: ${list.length - ab.length} of ${list.length}`, ab.length ? `Absent (${ab.length}): ` + ab.map(x => (x.roll ? x.roll + '. ' : '') + x.name).join(', ') : 'Everyone present ✓', `– ${[ORG.cur ? orgName(ORG.cur) : S.inst, S.teacher].filter(Boolean).join(', ')}`].join('\n')); };
$('atUndo').onclick = () => { delete attDraft[attKey()]; renderAtt(); };
$('atAllP').onclick = () => { attDraft[attKey()] = []; renderAtt(); };
for (const id of ['atCls','atBatch','atDate','atMonth']) $(id).onchange = renderAtt;
function attMonth(cls, bt, month){
  const days = Object.keys(plan.att).filter(k => { const [c, b, d] = k.split('|'); return c === ckCur(cls) && (b === bt || (!bt && true)) && d.startsWith(month); }).filter(k => !bt || k.split('|')[1] === bt);
  const dates = [...new Set(days.map(k => k.split('|')[2]))].sort();
  const list = students.filter(s => s.cls === cls && (!bt || s.batch === bt) && !s.left).sort(byRoll);
  return {dates, rows:list.map(s => { let held = 0, abs = 0; days.forEach(k => { const b = k.split('|')[1]; if (b && s.batch !== b) return; held++; if (plan.att[k].ab.includes(s.id)) abs++; }); return {s, held, abs, p:held ? Math.round((held - abs) / held * 100) : null}; })};
}
let atAll = false, atLow = false;   // whole session instead of one month; lowest attendance first
function renderAttMonth(){
  const t = $('atTable'); t.textContent = ''; const cls = $('atCls').value, bt = $('atBatch').value, mo = atAll ? '' : $('atMonth').value;
  for (const b of $('atRange').children) b.classList.toggle('on', (b.dataset.v === 'all') === atAll); $('atMonthBox').classList.toggle('hide', atAll); $('atLow').checked = atLow;
  const {dates, rows} = attMonth(cls, bt, mo);
  const hr = el('tr'); ['Roll', 'Name · absent on', 'Days', 'Absent', '%'].forEach(h => hr.append(el('th', h))); t.append(hr);
  if (!dates.length){ const tr = el('tr'), td = el('td', atAll ? 'No attendance marked yet.' : 'No attendance marked in this month.'); td.colSpan = 5; tr.append(td); t.append(tr); return; }
  const list = atLow ? rows.slice().sort((a, b) => (a.p ?? 101) - (b.p ?? 101)) : rows;
  list.forEach(x => {
    const ab = absenceInfo(x.s).absDates.filter(d => !mo || d.startsWith(mo));
    const tx = ab.length ? (mo ? ab.map(d => +d.slice(8)).join(', ') : ab.map(d => new Date(d + 'T00:00').toLocaleDateString('en-IN', {day:'numeric', month:'short'})).join(', ')) : '—';
    const tr = el('tr', null, 'atRowTap'); tr.tabIndex = 0; tr.setAttribute('role', 'button'); tr.setAttribute('aria-label', `${x.s.name}: show absent dates`);
    const nm = el('td', null, 'atName'); nm.append(el('b', x.s.name), el('small', ab.length ? tx : 'Never absent', ab.length ? 'atDates' : 'atNone'));
    tr.append(el('td', x.s.roll || ''), nm, el('td', String(x.held)), el('td', String(x.abs)), el('td', x.p == null ? '' : x.p + '%'));
    if (x.p != null && x.p < 75) tr.classList.add('low');
    tr.onclick = () => openAbsence(x.s); tr.onkeydown = e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); openAbsence(x.s); } };
    t.append(tr);
  });
}
$('atRange').onclick = e => { const b = e.target.closest('button'); if (!b) return; atAll = b.dataset.v === 'all'; renderAttMonth(); };
$('atLow').onchange = () => { atLow = $('atLow').checked; renderAttMonth(); };
$('atCsv').onclick = () => {
  const cls = $('atCls').value, bt = $('atBatch').value, m = atAll ? '' : $('atMonth').value, {dates, rows} = attMonth(cls, bt, m);
  const lines = [['Roll', 'Name', ...dates.map(d => d.slice(8) + '/' + d.slice(5, 7)), 'Present', 'Absent', '%'].join(',')];
  rows.forEach(x => { const cells = dates.map(d => { const k = Object.keys(plan.att).find(k => k.endsWith('|' + d) && k.startsWith(ckCur(cls) + '|') && (!k.split('|')[1] || k.split('|')[1] === x.s.batch)); return k ? (plan.att[k].ab.includes(x.s.id) ? 'A' : 'P') : ''; }); lines.push([x.s.roll || '', '"' + x.s.name + '"', ...cells, x.held - x.abs, x.abs, x.p ?? ''].join(',')); });
  saveFile(new Blob(['﻿' + lines.join('\r\n')], {type:'text/csv'}), `Attendance-Class-${cls}${bt ? '-' + bt : ''}-${m || 'session'}.csv`);
};
$('atPdf').onclick = () => {
  const cls = $('atCls').value, bt = $('atBatch').value, m = atAll ? '' : $('atMonth').value, {dates, rows} = attMonth(cls, bt, m);
  const head = ORG.cur ? `<div class="rc-head"><div><b>${escH(orgName(ORG.cur))}</b><div>${escH(S.teacher || '')}</div></div></div>`   // a school's report: the school's name, not the KCC header
    : `<div class="rc-head">${S.logo ? `<img src="${safeImg(S.logo.data)}" alt="">` : ''}<div><b>${escH(S.inst || '')}</b><div>${escH(S.line2 || '')}</div><div>${escH(S.teacher || '')}</div></div></div>`;
  printReport(`${head}<h1>Attendance · Class ${escH(cls)}${bt ? ' · ' + escH(bt) : ''} · ${m ? new Date(m + '-01T00:00').toLocaleDateString('en-IN', {month:'long', year:'numeric'}) : 'Whole session' + (S.session ? ' ' + escH(S.session) : '')}</h1><table class="rc-t"><tr><th>Roll</th><th>Name</th><th>Classes held</th><th>Absent</th><th>Attendance</th><th>Absent on</th></tr>${rows.map(x => { const ab = absenceInfo(x.s).absDates.filter(d => !m || d.startsWith(m)), dt = ab.length ? (m ? ab.map(d => +d.slice(8)).join(', ') : ab.map(d => new Date(d + 'T00:00').toLocaleDateString('en-IN', {day:'numeric', month:'short'})).join(', ')) : '—'; return `<tr${x.p != null && x.p < 75 ? ' class="low"' : ''}><td>${escH(x.s.roll || '')}</td><td style="text-align:left">${escH(x.s.name)}</td><td>${x.held}</td><td>${x.abs}</td><td>${x.p ?? '—'}${x.p != null ? '%' : ''}</td><td style="text-align:left;font-size:8.5pt">${escH(dt)}</td></tr>`; }).join('')}</table><p style="font-size:9pt;color:#555">Below 75% shown in red. ${dates.length} days marked.</p>`, `Attendance-${escH(cls)}-${m || 'session'}`);
};
function attOf(s){ let held = 0, abs = 0; Object.keys(plan.att).forEach(k => { const [c, b] = k.split('|'); if (c !== ck(s) || (b && b !== s.batch)) return; held++; if (plan.att[k].ab.includes(s.id)) abs++; }); return held ? {held, abs, p:Math.round((held - abs) / held * 100)} : null; }
/* --- one tap: on which dates a student was absent, and which tests were missed --- */
function stuJoined(s){ const t = parseInt(String(s.id || '').slice(0, -5), 36); return t > 1577836800000 && t <= Date.now() + 864e5 ? t : 0; }   // id starts with the time the student was added
function absenceInfo(s){
  const days = [];
  Object.keys(plan.att).forEach(k => { const [c, b, d] = k.split('|'); if (c !== ck(s) || (b && b !== s.batch)) return; days.push({d, ab:(plan.att[k].ab || []).includes(s.id)}); });
  days.sort((a, b) => a.d.localeCompare(b.d));
  const absDates = days.filter(x => x.ab).map(x => x.d);
  let streak = 0; for (let i = days.length - 1; i >= 0 && days[i].ab; i--) streak++;   // absent on the last classes in a row
  const joined = stuJoined(s), tests = results.filter(r => r.cls === s.cls && orgOf(r) === orgOf(s) && (!r.batch || r.batch === s.batch)).sort((a, b) => (a.date || 0) - (b.date || 0));
  const missed = [], notEntered = [], given = [];
  tests.forEach(r => { const m = r.marks[s.id]; if (m && m.ab) missed.push(r); else if (m && calcTotal(m, r) != null) given.push(r); else if (!joined || (r.date || 0) >= joined - 864e5) notEntered.push(r); });
  return {held:days.length, absDates, streak, missed, notEntered, given, testsHeld:missed.length + given.length};
}
/* --- v66: attendance at a glance – donut, month calendars with red absent dates, and a picture to send to parents --- */
function attDays(s){ const m = {}; Object.keys(plan.att).forEach(k => { const [c, b, d] = k.split('|'); if (c !== ck(s) || (b && b !== s.batch)) return; m[d] = (plan.att[k].ab || []).includes(s.id) ? 'a' : 'p'; }); return m; }
function attDonut(pc, size){   // round chart: green = present, red = absent, % in the middle
  const d = el('div', null, 'attDonut'); d.style.setProperty('--p', pc == null ? 0 : pc); d.style.setProperty('--sz', (size || 92) + 'px');
  d.setAttribute('role', 'img'); d.setAttribute('aria-label', pc == null ? 'No attendance yet' : `Attendance ${pc}%`);
  d.append(el('b', pc == null ? '–' : pc + '%')); return d;
}
function attCalendars(s, x){   // one small calendar per month (newest first); absent days in red, present in green
  const days = attDays(s), mos = [...new Set(Object.keys(days).map(d => d.slice(0, 7)))].sort().reverse(), wrap = el('div', null, 'attCals');
  mos.forEach(mo => {
    const ab = Object.keys(days).filter(d => d.startsWith(mo) && days[d] === 'a').length, held = Object.keys(days).filter(d => d.startsWith(mo)).length;
    const c = el('div', null, 'attCal'); c.append(el('div', `${monName(mo)} · absent ${ab} of ${held}`, 'attCalHd' + (ab ? ' bad' : '')));
    const g = el('div', null, 'pfCal'); ['M','T','W','T','F','S','S'].forEach(w => g.append(el('span', w, 'w')));
    const [yy, mm] = mo.split('-').map(Number), first = (new Date(yy, mm - 1, 1).getDay() + 6) % 7, dim = new Date(yy, mm, 0).getDate();
    for (let k = 0; k < first; k++) g.append(el('span'));
    for (let k = 1; k <= dim; k++){ const v = days[`${mo}-${String(k).padStart(2, '0')}`]; const sp = el('span', String(k), v || ''); if (v === 'a') sp.title = 'Absent'; g.append(sp); }
    c.append(g); wrap.append(c);
  });
  return wrap;
}
// picture of the attendance report (for WhatsApp to parents): name, %, round chart, absent dates month by month, tests missed
/* --- v69: Canva design frames (Krishna Coaching Centre) – fee receipt, attendance report, fee reminder, absent notice.
   The frame is the picture made in Canva (frame-*.png, 1080 × 1350). The app writes each student's details inside its gold border.
   If a frame file is missing, a plain navy-and-gold header is drawn instead. --- */
const FRAME_FILE = {fee:'frame-fee.png', att:'frame-att.png', rem:'frame-rem.png', abs:'frame-abs.png'}, FRAME_TITLE = {fee:'FEE RECEIPT', att:'ATTENDANCE REPORT', rem:'FEE REMINDER', abs:'ABSENT NOTICE'};
const FR = {L:90, R:990, T:280, B:1115, W:1080, H:1350, F:'Poppins,"Segoe UI",Roboto,Arial,sans-serif', NAV:'#142B49', GOLD:'#D6A83E', RED:'#d7263d', GRN:'#2e9e4f', GREY:'#5f5f5f', LINE:'#e8e0cd'};
const frameImgs = {};
async function frameCanvas(kind){
  const c = document.createElement('canvas'); c.width = FR.W; c.height = FR.H; const g = c.getContext('2d');
  try { await Promise.race([document.fonts && document.fonts.load(`700 40px Poppins`), new Promise(ok => setTimeout(ok, 1500))]); } catch(e) {}
  if (!(kind in frameImgs)) frameImgs[kind] = await loadImg(FRAME_FILE[kind] + '?v=' + KCCAPP.v);
  const im = frameImgs[kind];
  if (im){ g.drawImage(im, 0, 0, FR.W, FR.H); return {c, g}; }
  // fallback: simple frame drawn by the app
  g.fillStyle = '#fffdf7'; g.fillRect(0, 0, FR.W, FR.H); g.fillStyle = FR.NAV; g.fillRect(0, 0, FR.W, 205); g.fillStyle = FR.GOLD; g.fillRect(0, 205, FR.W, 6);
  let lx = 50; if (S.logo){ const lg = await loadImg(S.logo.data); if (lg){ const sc = Math.min(140 / lg.width, 140 / lg.height); g.drawImage(lg, 45, 32, lg.width * sc, lg.height * sc); lx = 210; } }
  g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `700 44px ${FR.F}`; g.fillText(S.inst || '', lx, 80, 560); g.fillStyle = FR.GOLD; g.font = `500 22px ${FR.F}`; g.fillText([S.line2, S.phone].filter(Boolean).join(' · '), lx, 128, 560);
  g.fillStyle = FR.GOLD; g.beginPath(); g.roundRect(800, 78, 240, 62, 31); g.fill(); g.fillStyle = FR.NAV; g.font = `700 ${FRAME_TITLE[kind].length > 12 ? 19 : 24}px ${FR.F}`; g.textAlign = 'center'; g.fillText(FRAME_TITLE[kind], 920, 110); g.textAlign = 'left';
  g.strokeStyle = FR.GOLD; g.lineWidth = 2; g.strokeRect(40, 245, 1000, 900); g.fillStyle = '#f4f1e7'; g.fillRect(0, 1190, FR.W, 160); g.fillStyle = FR.GOLD; g.fillRect(0, 1188, FR.W, 4);
  g.fillStyle = FR.NAV; g.font = `italic 500 32px ${FR.F}`; g.fillText(S.slogan || '', 80, 1265, 640); if (S.phone){ g.fillStyle = FR.GOLD; g.font = `700 34px ${FR.F}`; g.textAlign = 'right'; g.fillText(S.phone, 1000, 1265); g.textAlign = 'left'; }
  return {c, g};
}
// small drawing helpers inside the frame
function frT(g, t, x, y, sz, wt, col, opt = {}){ g.font = `${wt} ${sz}px ${FR.F}`; g.fillStyle = col; g.textAlign = opt.align || 'left'; g.textBaseline = 'alphabetic'; let s = sz; const mw = opt.max; while (mw && g.measureText(t).width > mw && s > 14){ s -= 2; g.font = `${wt} ${s}px ${FR.F}`; } g.fillText(t, x, y); g.textAlign = 'left'; }
function frStamp(g, txt, col, x, y){ g.save(); g.translate(x, y); g.rotate(-0.2); g.globalAlpha = 0.88; g.font = `700 ${txt.length > 6 ? 46 : 66}px ${FR.F}`; const w = g.measureText(txt).width + 50, h = txt.length > 6 ? 84 : 108;
  g.strokeStyle = col; g.lineWidth = 8; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 16); g.stroke(); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 4); g.restore(); }
function frRows(g, rows, y, gap = 62){ rows.forEach(([k, v, col]) => { frT(g, k, FR.L, y, 30, 500, FR.GREY); frT(g, v, 440, y, 30, 700, col || FR.NAV, {max:FR.R - 440}); y += gap; g.fillStyle = FR.LINE; g.fillRect(FR.L, y - 40, FR.R - FR.L, 2); }); return y; }
function frWho(g, s, label){ frT(g, label, FR.L, FR.T + 28, 26, 500, FR.GREY); frT(g, s.name, FR.L, FR.T + 88, 52, 700, FR.NAV, {max:560}); frT(g, [`Class ${s.cls}`, s.roll ? 'Roll ' + s.roll : '', s.batch ? 'Batch ' + s.batch : ''].filter(Boolean).join('  ·  '), FR.L, FR.T + 132, 28, 500, FR.GREY, {max:560}); }
// who signs: Settings → “Name on receipts & notices”; never the header’s teacher line (it often holds a class or subject)
const frSigner = () => (S.signName || '').trim();
function frSign(g, y){ const n = frSigner(); g.fillStyle = FR.NAV; g.fillRect(FR.R - 300, y - 44, 300, 2); frT(g, n || 'Authorised Signatory', FR.R - 150, y, n ? 28 : 24, n ? 700 : 500, n ? FR.NAV : FR.GREY, {align:'center', max:300}); if (n) frT(g, 'Authorised Signatory', FR.R - 150, y + 34, 20, 500, FR.GREY, {align:'center'}); }
const frName = (kind, s) => `${({fee:'Fee-receipt', att:'Attendance', rem:'Fee-reminder', abs:'Absent-notice'})[kind]}-${String(s.name).replace(/[^\w ]+/g, '').trim().replace(/\s+/g, '-')}`;
// 1. fee receipt
async function feePicture(s, p){
  const st = feeState(s), {c, g} = await frameCanvas('fee'); frWho(g, s, 'Received from');
  frT(g, 'Receipt No.', FR.R, FR.T + 28, 24, 500, FR.GREY, {align:'right'}); frT(g, p.no.split('/').pop(), FR.R, FR.T + 76, 40, 700, FR.NAV, {align:'right'}); frT(g, fullDate(p.at), FR.R, FR.T + 120, 28, 500, FR.GREY, {align:'right'});
  g.fillStyle = 'rgba(238,247,240,.96)'; g.strokeStyle = FR.GRN; g.lineWidth = 3; g.beginPath(); g.roundRect(FR.L - 15, FR.T + 180, FR.R - FR.L + 30, 200, 26); g.fill(); g.stroke();
  frT(g, 'Amount received', FR.L + 20, FR.T + 228, 28, 500, FR.GREY); frT(g, rs(p.amt), FR.L + 20, FR.T + 318, 84, 700, FR.GRN); frT(g, `Rupees ${inWords(p.amt)} only  ·  ${p.mode}`, FR.L + 20, FR.T + 358, 26, 500, FR.NAV, {max:FR.R - FR.L - 40});
  // main lines first; date / mode / session only fill empty space (at most 5 lines, so nothing overlaps)
  const rows = []; if (instLabel(s, p)) rows.push(['For', instLabel(s, p)]); else if (p.note) rows.push(['For', p.note]);
  rows.push(['Paid this session', st.plan ? `${rs(st.paid)} of ${rs(st.total)}` : rs(st.paid)]);
  if (st.plan) rows.push(['Balance', rs(st.balance), st.balance > 0 ? FR.RED : FR.GRN]); if (st.next && st.balance > 0) rows.push(['Next due', `${st.next.label ? st.next.label + ' · ' : ''}${showDate(st.next.due)}`]); if (p.note && instLabel(s, p)) rows.push(['Ref.', p.note]);
  for (const f of [['Payment date', new Date(p.at + 'T00:00').toLocaleDateString('en-IN', {weekday:'long', day:'numeric', month:'long', year:'numeric'})], ['Mode', p.mode], S.session ? ['Session', S.session] : null]) if (f && rows.length < 5) rows.push(f);
  frRows(g, rows.slice(0, 5), FR.T + 448, 56); const base = 1068;
  frStamp(g, st.pending > 0 ? 'PART PAID' : 'PAID', st.pending > 0 ? '#c25e00' : FR.GRN, 545, base - 25);
  frT(g, 'Thank you!', FR.L, base - 40, 34, 700, FR.NAV); frSign(g, base + 10);
  return c;
}
// 2. fee reminder
async function remindPicture(s){
  const st = feeState(s), {c, g} = await frameCanvas('rem'); frWho(g, s, 'Dear Parent of');
  frT(g, fullDate(ymd()), FR.R, FR.T + 28, 26, 500, FR.GREY, {align:'right'});
  g.fillStyle = 'rgba(253,233,235,.96)'; g.strokeStyle = FR.RED; g.lineWidth = 3; g.beginPath(); g.roundRect(FR.L - 15, FR.T + 180, FR.R - FR.L + 30, 200, 26); g.fill(); g.stroke();
  frT(g, 'Fee pending', FR.L + 20, FR.T + 228, 28, 500, FR.GREY); frT(g, rs(st.pending), FR.L + 20, FR.T + 318, 84, 700, FR.RED); frT(g, `Rupees ${inWords(st.pending)} only`, FR.L + 20, FR.T + 358, 26, 500, FR.NAV, {max:FR.R - FR.L - 40});
  const rows = st.over.slice(0, 4).map(x => [x.label, `${rs(x.rest)} · due ${showDate(x.due)}`, FR.RED]); if (st.over.length > 4) rows.push(['…', `${st.over.length - 4} more`]);
  rows.push(['Paid so far', rs(st.paid), FR.GRN]);
  const y = frRows(g, rows, FR.T + 450);
  frT(g, 'Kindly pay at the earliest. 🙏', FR.L, Math.min(y + 20, 1010), 32, 700, FR.NAV); frT(g, 'If already paid, please ignore this message.', FR.L, Math.min(y + 66, 1056), 26, 500, FR.GREY);
  frSign(g, 1080);
  return c;
}
// 3. absent notice (one day)
async function absentPicture(s, date){
  const x = absenceInfo(s), pc = x.held ? Math.round((x.held - x.absDates.length) / x.held * 100) : null, {c, g} = await frameCanvas('abs'); frWho(g, s, 'Dear Parent of');
  g.fillStyle = 'rgba(253,233,235,.96)'; g.strokeStyle = FR.RED; g.lineWidth = 3; g.beginPath(); g.roundRect(FR.L - 15, FR.T + 180, FR.R - FR.L + 30, 220, 26); g.fill(); g.stroke();
  frT(g, date === ymd() ? 'was absent today' : 'was absent on', FR.L + 20, FR.T + 230, 30, 500, FR.GREY);
  frT(g, new Date(date + 'T00:00').toLocaleDateString('en-IN', {weekday:'long', day:'numeric', month:'long', year:'numeric'}), FR.L + 20, FR.T + 310, 54, 700, FR.RED, {max:FR.R - FR.L - 40});
  frT(g, 'from class', FR.L + 20, FR.T + 365, 28, 500, FR.NAV);
  const mo = date.slice(0, 7), inMo = x.absDates.filter(d => d.startsWith(mo)).length;
  const rows = [[`Absent in ${monName(mo)}`, `${inMo} day${inMo === 1 ? '' : 's'}`, inMo > 2 ? FR.RED : FR.NAV]]; if (pc != null) rows.push(['Attendance so far', `${pc}%  (${x.held - x.absDates.length} of ${x.held} classes)`, pc < 75 ? FR.RED : FR.GRN]);
  const y = frRows(g, rows, FR.T + 480);
  frT(g, 'Kindly make sure of regular attendance.', FR.L, y + 20, 30, 700, FR.NAV, {max:FR.R - FR.L}); frT(g, 'If there was a reason, please let us know.', FR.L, y + 64, 26, 500, FR.GREY);
  frSign(g, 1080);
  return c;
}
// 4. attendance report on the frame (whole session): % ring, totals, absent dates month by month
async function attFramePicture(s){
  const x = absenceInfo(s), pc = x.held ? Math.round((x.held - x.absDates.length) / x.held * 100) : null, {c, g} = await frameCanvas('att'); frWho(g, s, 'Attendance report of');
  const cx = FR.R - 95, cy = FR.T + 90, R0 = 78; g.lineWidth = 26; g.strokeStyle = '#f3c9cf'; g.beginPath(); g.arc(cx, cy, R0, 0, 7); g.stroke();
  if (pc != null){ g.strokeStyle = FR.GRN; g.beginPath(); g.arc(cx, cy, R0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pc / 100); g.stroke(); }
  frT(g, pc == null ? '–' : pc + '%', cx, cy + 14, 40, 700, pc != null && pc < 75 ? FR.RED : FR.NAV, {align:'center'});
  const tile = (tx, v, t, col) => { g.fillStyle = 'rgba(244,246,250,.95)'; g.beginPath(); g.roundRect(tx, FR.T + 200, 280, 110, 18); g.fill(); frT(g, String(v), tx + 22, FR.T + 252, 42, 700, col); frT(g, t, tx + 22, FR.T + 292, 23, 500, FR.GREY); };
  tile(FR.L - 10, x.held - x.absDates.length, `Present of ${x.held}`, FR.GRN); tile(FR.L + 300, x.absDates.length, 'Days absent', x.absDates.length ? FR.RED : FR.NAV); tile(FR.L + 610, x.missed.length, 'Tests missed', x.missed.length ? FR.RED : FR.NAV);
  let y = FR.T + 380;
  if (!x.held){ frT(g, 'No attendance marked yet.', FR.L, y, 30, 500, FR.GREY); return c; }
  if (!x.absDates.length){ frT(g, 'Present in every class 👍', FR.L, y, 34, 700, FR.GRN); return c; }
  frT(g, 'Absent on', FR.L, y, 32, 700, FR.NAV); y += 26;
  const by = {}; x.absDates.forEach(d => (by[d.slice(0, 7)] = by[d.slice(0, 7)] || []).push(d)); const mos = Object.keys(by).sort();
  // shrink chips until everything fits above the bottom (newest months kept if it still does not fit)
  const layout = (sz, list) => { let yy = y, rows = []; g.font = `600 ${sz}px ${FR.F}`; list.forEach(mo => { let xx = FR.L + 190, line = yy + 12; by[mo].forEach(d => { const t = new Date(d + 'T00:00').toLocaleDateString('en-IN', {day:'numeric', weekday:'short'}), w = g.measureText(t).width + sz; if (xx + w > FR.R){ xx = FR.L + 190; line += sz + 22; } rows.push({mo, t, x:xx, y:line, w}); xx += w + 10; }); yy = line + sz + 30; }); return {rows, end:yy}; };
  let sz = 28, list = mos, L0 = layout(sz, list); while (L0.end > 1090 && sz > 18){ sz -= 2; L0 = layout(sz, list); } while (L0.end > 1090 && list.length > 1){ list = list.slice(1); L0 = layout(sz, list); }
  let lastMo = null; L0.rows.forEach(r => { if (r.mo !== lastMo){ lastMo = r.mo; frT(g, `${monName(r.mo)} (${by[r.mo].length})`, FR.L, r.y + sz * 0.95, sz - 2, 700, FR.NAV, {max:180}); }
    g.fillStyle = '#fde3e6'; g.beginPath(); g.roundRect(r.x, r.y, r.w, sz + 16, 10); g.fill(); frT(g, r.t, r.x + sz / 2, r.y + sz + 2, sz, 600, FR.RED); });
  if (list.length < mos.length) frT(g, `+ ${mos.length - list.length} earlier month(s) – ask for full report`, FR.L, 1100, 22, 500, FR.GREY);
  return c;
}
const frShare = async (kind, s, make, text) => { try { const c = await make(); await shareCanvas(c, frName(kind, s), text || ''); } catch(e) { Err.log(e, 'Could not make the picture.'); } };
async function attPicture(s){ return attFramePicture(s); }
async function attPictureOld(s){
  const x = absenceInfo(s), pc = x.held ? Math.round((x.held - x.absDates.length) / x.held * 100) : null;
  const by = {}; x.absDates.forEach(d => (by[d.slice(0, 7)] = by[d.slice(0, 7)] || []).push(d));
  const mos = Object.keys(by).sort(), W = 1080, F = '"Segoe UI",Roboto,Arial,sans-serif', NAV = '#142B49', GOLD = '#D6A83E', RED = '#d7263d', GRN = '#2e9e4f';
  const meas = document.createElement('canvas').getContext('2d'); meas.font = `600 30px ${F}`;
  const chipRows = mos.map(mo => { let rows = 1, xx = 260; by[mo].forEach(d => { const t = new Date(d + 'T00:00').toLocaleDateString('en-IN', {day:'numeric', weekday:'short'}), w = meas.measureText(t).width + 34; if (xx + w > W - 50){ rows++; xx = 260; } xx += w + 12; }); return rows; });
  const H = 470 + (mos.length ? 70 + chipRows.reduce((t, r) => t + r * 58 + 18, 0) : 90) + (x.missed.length ? 80 + Math.min(x.missed.length, 8) * 46 : 0) + 90;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = NAV; g.fillRect(0, 0, W, 150); g.fillStyle = GOLD; g.fillRect(0, 150, W, 8);
  let lx = 50; if (S.logo){ const im = await loadImg(S.logo.data); if (im){ const sc = Math.min(110 / im.width, 110 / im.height); g.fillStyle = '#fff'; g.beginPath(); g.arc(105, 75, 62, 0, 7); g.fill(); g.drawImage(im, 105 - im.width * sc / 2, 75 - im.height * sc / 2, im.width * sc, im.height * sc); lx = 190; } }
  g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `800 44px ${F}`; g.fillText(S.inst || 'Attendance report', lx, 58, W - lx - 40);
  g.fillStyle = GOLD; g.font = `600 28px ${F}`; g.fillText('Attendance report' + (S.session ? ' · ' + S.session : ''), lx, 108, W - lx - 40);
  g.fillStyle = NAV; g.font = `800 42px ${F}`; g.fillText(s.name, 50, 215, 640); g.font = `500 28px ${F}`; g.fillStyle = '#555';
  g.fillText(`Class ${s.cls}${s.batch ? ' · ' + s.batch : ''}${s.roll ? ' · Roll ' + s.roll : ''}`, 50, 262, 640);
  // donut
  const cx = W - 170, cy = 300, R0 = 115; g.lineWidth = 42; g.strokeStyle = '#f3c9cf'; g.beginPath(); g.arc(cx, cy, R0, 0, 7); g.stroke();
  if (pc != null){ g.strokeStyle = GRN; g.beginPath(); g.arc(cx, cy, R0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pc / 100); g.stroke(); }
  g.fillStyle = pc != null && pc < 75 ? RED : NAV; g.textAlign = 'center'; g.font = `800 54px ${F}`; g.fillText(pc == null ? '–' : pc + '%', cx, cy - 6); g.font = `600 22px ${F}`; g.fillStyle = '#666'; g.fillText('present', cx, cy + 38); g.textAlign = 'left';
  const tile = (tx, v, t, col) => { g.fillStyle = '#f4f6fa'; g.beginPath(); g.roundRect(tx, 300, 190, 120, 18); g.fill(); g.fillStyle = col; g.font = `800 46px ${F}`; g.fillText(String(v), tx + 22, 345); g.fillStyle = '#555'; g.font = `600 24px ${F}`; g.fillText(t, tx + 22, 392); };
  tile(50, x.held - x.absDates.length, `Present / ${x.held}`, GRN); tile(260, x.absDates.length, 'Days absent', x.absDates.length ? RED : NAV); tile(470, x.missed.length, 'Tests missed', x.missed.length ? RED : NAV);
  let y = 470;
  if (!x.held){ g.fillStyle = '#555'; g.font = `600 30px ${F}`; g.fillText('No attendance marked yet.', 50, y + 30); y += 90; }
  else if (!mos.length){ g.fillStyle = GRN; g.font = `700 32px ${F}`; g.fillText('Present in every class 👍', 50, y + 30); y += 90; }
  else {
    g.fillStyle = NAV; g.font = `800 32px ${F}`; g.fillText('Absent on', 50, y + 25); y += 70;
    mos.forEach((mo, i) => {
      g.fillStyle = NAV; g.font = `700 28px ${F}`; g.fillText(`${monName(mo)} (${by[mo].length})`, 50, y + 24, 200);
      let xx = 260, yy = y; g.font = `600 30px ${F}`;
      by[mo].forEach(d => { const t = new Date(d + 'T00:00').toLocaleDateString('en-IN', {day:'numeric', weekday:'short'}), w = g.measureText(t).width + 34; if (xx + w > W - 50){ xx = 260; yy += 58; }
        g.fillStyle = '#fde3e6'; g.beginPath(); g.roundRect(xx, yy, w, 48, 12); g.fill(); g.fillStyle = RED; g.fillText(t, xx + 17, yy + 25); xx += w + 12; });
      y += chipRows[i] * 58 + 18;
    });
  }
  if (x.missed.length){ g.fillStyle = NAV; g.font = `800 32px ${F}`; g.fillText('Tests missed', 50, y + 30); y += 80; g.font = `500 27px ${F}`;
    x.missed.slice(-8).reverse().forEach(r => { g.fillStyle = '#333'; g.fillText('• ' + r.name, 60, y, 700); g.fillStyle = '#777'; g.textAlign = 'right'; g.fillText(abTestDate(r), W - 50, y); g.textAlign = 'left'; y += 46; }); }
  g.fillStyle = GOLD; g.fillRect(0, H - 70, W, 70); g.fillStyle = NAV; g.font = `700 26px ${F}`; g.fillText((S.teacher ? S.teacher + '  ·  ' : '') + new Date().toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'}), 50, H - 35, W - 100);
  return c;
}
const attShare = async s => { try { const c = await attPicture(s); await shareCanvas(c, `Attendance-${s.name.replace(/[^\w ]+/g, '').trim().replace(/\s+/g, '-')}`, absenceText(s, absenceInfo(s))); } catch(e) { Err.log(e, 'Could not make the picture.'); } };
const abTestDate = r => r.dateText || (r.date ? new Date(r.date).toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'}) : '');
function absenceText(s, x){
  const L = [`*${S.inst || 'Attendance report'}*`, `Student: ${s.name}${s.roll ? ' (Roll ' + s.roll + ')' : ''} · Class ${s.cls}${s.batch ? ' · ' + s.batch : ''}`, ''];
  L.push(x.held ? `Attendance: present ${x.held - x.absDates.length} of ${x.held} classes (${Math.round((x.held - x.absDates.length) / x.held * 100)}%)` : 'Attendance: not marked yet');
  if (x.absDates.length){ L.push('Absent on:'); const by = {}; x.absDates.forEach(d => { const mo = new Date(d + 'T00:00').toLocaleDateString('en-IN', {month:'short', year:'numeric'}); (by[mo] = by[mo] || []).push(+d.slice(8)); }); Object.keys(by).forEach(mo => L.push(`• ${mo}: ${by[mo].join(', ')}`)); }
  L.push('', x.testsHeld ? `Tests: appeared in ${x.given.length} of ${x.testsHeld}` : 'Tests: none yet');
  if (x.missed.length){ L.push('Tests missed:'); x.missed.forEach(r => L.push(`• ${abTestDate(r)} – ${r.name}`)); }
  if (S.teacher) L.push('', '– ' + S.teacher);
  return L.join('\n');
}
function openAbsence(s){
  const x = absenceInfo(s), box = $('abIn'); box.textContent = '';
  const head = el('div', null, 'abHead'), cl = el('button', '✕ Close', 'small'); cl.onclick = closeAbsence; head.append(el('b', `${s.roll ? s.roll + '. ' : ''}${s.name}`), cl); box.append(head);
  box.append(el('div', `Class ${s.cls}${s.batch ? ' · ' + s.batch : ''}${viewArch ? ' · old session' : ''}`, 'hint'));
  const pc = x.held ? Math.round((x.held - x.absDates.length) / x.held * 100) : null, tiles = el('div', null, 'abTiles');
  [[pc == null ? '–' : pc + '%', 'Attendance'], [String(x.absDates.length), 'Days absent'], [String(x.missed.length), 'Tests missed']].forEach(([v, t]) => { const d = el('div'); d.append(el('b', v), document.createTextNode(t)); tiles.append(d); });
  { const top = el('div', null, 'abTop'); top.append(attDonut(pc, 96), tiles); box.append(top); }
  if (x.streak >= 3) box.append(el('div', `⚠️ Absent in the last ${x.streak} classes in a row. Please call the parent.`, 'abWarn'));
  if (pc != null && pc < 75) box.append(el('div', '⚠️ Attendance is below 75%.', 'abWarn'));
  box.append(el('h3', `Absent dates (${x.absDates.length} of ${x.held} classes)`));
  if (!x.held) box.append(el('p', 'No attendance marked for this class yet.', 'hint'));
  else if (!x.absDates.length) box.append(el('p', 'Present in every class. 👍', 'hint'));
  else { const by = {}; x.absDates.slice().reverse().forEach(d => { const mo = d.slice(0, 7); (by[mo] = by[mo] || []).push(d); });
    Object.keys(by).forEach(mo => { box.append(el('div', new Date(mo + '-01T00:00').toLocaleDateString('en-IN', {month:'long', year:'numeric'}) + ` · ${by[mo].length} day${by[mo].length > 1 ? 's' : ''}`, 'abMo')); const ch = el('div', null, 'abDays'); by[mo].slice().reverse().forEach(d => ch.append(el('span', new Date(d + 'T00:00').toLocaleDateString('en-IN', {weekday:'short', day:'numeric'})))); box.append(ch); }); }
  if (x.held){ const d = el('details', null, 'abCalBox'); d.append(el('summary', '📅 Month calendars (red = absent)'), attCalendars(s, x)); box.append(d); }
  box.append(el('h3', `Tests missed (${x.missed.length} of ${x.testsHeld})`));
  if (!x.missed.length) box.append(el('p', x.testsHeld ? 'Gave every test. 👍' : 'No tests yet.', 'hint'));
  x.missed.slice().reverse().forEach(r => { const row = el('div', null, 'abRow'); row.append(el('span', r.name), el('b', abTestDate(r))); box.append(row); });
  if (x.notEntered.length){ box.append(el('h3', `Marks not entered (${x.notEntered.length})`), el('p', 'Tests of this class with no marks and no “Absent” for this student. Enter marks or mark Absent in “Enter marks”.', 'hint'));
    x.notEntered.slice().reverse().forEach(r => { const row = el('div', null, 'abRow'); row.append(el('span', r.name), el('b', abTestDate(r))); box.append(row); }); }
  const bar = el('div', null, 'bar'); bar.style.marginTop = '14px';
  const ph = phoneOf(s), txt = absenceText(s, x);
  if (ph){ const wa = el('button', 'Send to parent (WhatsApp)', 'main'); wa.onclick = () => window.open(waUrl(ph, txt), '_blank'); bar.append(wa); }
  const pic = el('button', '🖼 Send as picture', ph ? '' : 'main'); pic.onclick = () => attShare(s); bar.append(pic);
  const sh = el('button', 'Share as text'); sh.onclick = () => shareText(txt); bar.append(sh);
  if (typeof openProfile === 'function' && !viewArch){ const pf = el('button', '👤 Full profile'); pf.onclick = () => { closeAbsence(); openProfile(s, 'at'); }; bar.append(pf); }
  box.append(bar);
  $('abBox').classList.remove('hide'); document.body.style.overflow = 'hidden';
}
function closeAbsence(){ $('abBox').classList.add('hide'); document.body.style.overflow = ''; }
$('abBox').addEventListener('click', e => { if (e.target.id === 'abBox') closeAbsence(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('abBox').classList.contains('hide')) closeAbsence(); });
/* --- planner --- */
let plTab = 'tt', ttEdit = null;
$('plTabs').onclick = e => { const v = e.target.dataset.v; if (!v) return; plTab = v; renderPlan(); };
function renderPlan(){
  for (const b of $('plTabs').children) b.classList.toggle('on', b.dataset.v === plTab);
  for (const t of ['tt','syl','hw','rem']) $('pl-' + t).classList.toggle('hide', t !== plTab);
  if (plTab === 'tt') renderTT(); if (plTab === 'syl') renderSyl(); if (plTab === 'hw') renderHW(); if (plTab === 'rem') renderRem();
}
const t12 = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${(h % 12) || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
function renderTT(){
  const box = $('ttList'); box.textContent = '';
  if (!plan.tt.length){ box.append(el('p', 'No classes yet. Add your weekly classes above.', 'hint')); return; }
  [1,2,3,4,5,6,0].forEach(d => {
    const rows = plan.tt.filter(x => x.day === d || (x.day === 'd' && d !== 0)).sort((a, b) => a.from.localeCompare(b.from)); if (!rows.length) return;
    box.append(el('div', DAYS[d] + (d === new Date().getDay() ? ' · today' : ''), 'grp'));
    rows.forEach(x => { const it = el('div', null, 'item ttrow'); it.append(el('b', `${t12(x.from)} – ${t12(x.to)}`), el('span', `Class ${x.cls}${x.batch ? ' · ' + x.batch : ''}${x.place ? ' · ' + x.place : ''}${x.day === 'd' ? ' · every day' : ''}`)); const b = el('div', null, 'b'), ed = el('button', 'Edit', 'small'), del = el('button', 'Delete', 'small');
      ed.onclick = () => { ttEdit = x.id; $('ttDay').value = String(x.day); $('ttFrom').value = x.from; $('ttTo').value = x.to; $('ttCls').value = x.cls; $('ttBatch').value = x.batch || ''; $('ttPlace').value = x.place || ''; $('ttTitle').textContent = 'Edit class'; $('ttSave').textContent = 'Update'; window.scrollTo({top:0, behavior:'smooth'}); };
      del.onclick = () => { if (!UI.sure(del, 'Tap again')) return; plan.tt = plan.tt.filter(y => y.id !== x.id); savePlan(); renderTT(); };
      b.append(ed, del); it.append(b); box.append(it); });
  });
}
$('ttClear').onclick = () => { ttEdit = null; $('ttTitle').textContent = 'Add a class to the timetable'; $('ttSave').textContent = 'Add to timetable'; $('ttPlace').value = ''; };
$('ttSave').onclick = () => {
  const dv = $('ttDay').value, rec = {id:ttEdit || uid(), day:dv === 'd' ? 'd' : +dv, from:$('ttFrom').value, to:$('ttTo').value, cls:$('ttCls').value, batch:$('ttBatch').value.trim(), place:$('ttPlace').value.trim()};
  plan.tt = ttEdit ? plan.tt.map(x => x.id === ttEdit ? rec : x) : plan.tt.concat(rec); savePlan(); UI.toast(ttEdit ? 'Class updated' : 'Class added to timetable'); $('ttClear').click(); renderTT();
};
const SYL = ['Not started', 'Teaching', 'Done', 'Revised'];
const sylKey = () => `${$('syCls').value}|${$('syBatch').value.trim()}`;
function sylChapters(cls){ return [...new Set([...(CHAPTERS[cls] || []), ...bank.filter(q => q.cls === cls).map(q => q.ch)])]; }
function sylProgress(cls, bt){ const st = plan.syl[`${cls}|${bt || ''}`] || {}, chs = sylChapters(cls); const done = chs.filter(c => (st[c] || {}).s >= 2).length; return {done, all:chs.length, st, chs}; }
function renderSyl(){
  const {done, all, st, chs} = sylProgress($('syCls').value, $('syBatch').value.trim());
  $('syTotal').textContent = `${done} of ${all} chapters done (${all ? Math.round(done / all * 100) : 0}%)`;
  const box = $('syList'); box.textContent = '';
  chs.forEach((c, i) => { const x = st[c] || {s:0}, b = el('button', null, 'syl s' + x.s); b.type = 'button'; b.append(el('b', `${i + 1}. ${c}`), el('span', SYL[x.s] + (x.d ? ' · ' + showDate(x.d) : ''))); b.onclick = () => { const k = sylKey(), cur = plan.syl[k] = plan.syl[k] || {}, nx = ((cur[c] || {s:0}).s + 1) % 4; cur[c] = {s:nx, d:nx ? ymd() : ''}; savePlan(); renderSyl(); }; box.append(b); });
}
$('syCls').onchange = renderSyl; $('syBatch').onchange = renderSyl;
function renderHW(){
  if (!$('hwDue').value) $('hwDue').value = ymd(Date.now() + 864e5);
  const box = $('hwList'); box.textContent = '';
  const rows = plan.hw.slice().sort((a, b) => (a.done - b.done) || b.given.localeCompare(a.given));
  if (!rows.length) box.append(el('p', 'No homework yet.', 'hint'));
  rows.slice(0, 60).forEach(h => {
    const it = el('div', null, 'item' + (h.done ? ' left' : '')), late = !h.done && h.due && h.due < ymd();
    it.append(el('div', `Class ${h.cls}${h.batch ? ' · ' + h.batch : ''}${h.ch ? ' · ' + h.ch : ''} · given ${showDate(h.given)}${h.due ? ' · due ' + showDate(h.due) : ''}${late ? ' · overdue' : ''}`, 'tag'), el('div', h.text, 'tx'));
    const list = students.filter(s => s.cls === h.cls && (!h.batch || s.batch === h.batch) && !s.left).sort(byRoll);
    if (list.length){ const nd = new Set(h.nd || []); const d = el('details'), sm = el('summary', `Not submitted: ${nd.size} of ${list.length} — tap to mark`, 'hint'); d.append(sm); const g = el('div', null, 'attgrid'); list.forEach(s => { const b = el('button', null, 'att' + (nd.has(s.id) ? ' ab' : '')); b.type = 'button'; b.append(el('b', s.roll || '•'), el('span', s.name), el('i', nd.has(s.id) ? '✗' : '✓')); b.onclick = () => { h.nd = nd.has(s.id) ? (h.nd || []).filter(x => x !== s.id) : (h.nd || []).concat(s.id); savePlan(); renderHW(); }; g.append(b); }); d.append(g); it.append(d); }
    const b = el('div', null, 'b'), dn = el('button', h.done ? 'Open again' : 'Mark checked', 'small'), del = el('button', 'Delete', 'small');
    dn.onclick = () => { h.done = !h.done; savePlan(); renderHW(); UI.toast(h.done ? 'Homework marked checked' : 'Homework opened again'); }; del.onclick = () => { if (!UI.sure(del, 'Tap again')) return; plan.hw = plan.hw.filter(x => x.id !== h.id); savePlan(); renderHW(); };
    b.append(dn, del); it.append(b); box.append(it);
  });
}
const hwMsg = () => `*Homework – Class ${$('hwCls').value}${$('hwBatch').value.trim() ? ' (' + $('hwBatch').value.trim() + ')' : ''}*${$('hwCh').value.trim() ? '\n' + $('hwCh').value.trim() : ''}\n${$('hwText').value.trim()}${$('hwDue').value ? '\nSubmit by: ' + showDate($('hwDue').value) : ''}\n– ${S.teacher || ''}, ${S.inst || ''}`;
$('hwSave').onclick = () => { const t = $('hwText').value.trim(); if (!t) return $('hwText').focus(); plan.hw.push({id:uid(), cls:$('hwCls').value, batch:$('hwBatch').value.trim(), ch:$('hwCh').value.trim(), text:t, given:ymd(), due:$('hwDue').value, done:false, nd:[]}); savePlan(); $('hwText').value = ''; renderHW(); UI.toast('Homework saved', {act:['Send on WhatsApp', () => shareText(`*Homework – Class ${plan.hw[plan.hw.length - 1].cls}*\n${t}`)]}); };
$('hwShare').onclick = async () => { if (!$('hwText').value.trim()) return $('hwText').focus(); const txt = hwMsg(); try { if (navigator.share) await navigator.share({text:txt}); else window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); } catch(e) {} };
function renderRem(){
  if (!$('rmDate').value) $('rmDate').value = ymd(Date.now() + 7 * 864e5);
  const today = ymd(), up = plan.rem.filter(r => r.date >= today).sort((a, b) => a.date.localeCompare(b.date)), past = plan.rem.filter(r => r.date < today).sort((a, b) => b.date.localeCompare(a.date));
  const draw = (box, rows) => { box.textContent = ''; if (!rows.length) box.append(el('p', 'Nothing here.', 'hint')); rows.forEach(r => { const it = el('div', null, 'item'), days = Math.round((new Date(r.date + 'T00:00') - new Date(today + 'T00:00')) / 864e5); it.append(el('div', `${r.type} · ${showDate(r.date)}${days === 0 ? ' · today' : days === 1 ? ' · tomorrow' : days > 1 ? ` · in ${days} days` : ''}${r.cls ? ' · Class ' + r.cls : ''}${r.batch ? ' · ' + r.batch : ''}`, 'tag'), el('div', r.text, 'tx')); const b = el('div', null, 'b'), del = el('button', 'Delete', 'small'); del.onclick = () => { plan.rem = plan.rem.filter(x => x.id !== r.id); savePlan(); renderRem(); if (r.nb && fbUser) dropNotice('r' + r.id); };
      if (r.date >= today){ const wa = el('button', 'WhatsApp', 'small main'); wa.onclick = () => shareText(remMsg(r)); const nb = el('button', r.nb ? 'On notice board ✓' : 'Notice board', 'small'); nb.disabled = !!r.nb; nb.onclick = async () => { nb.disabled = true; if (!fbUser){ $('rmStatus').textContent = 'Turn on cloud backup and log in (Settings) to use the notice board.'; nb.disabled = false; return; } await remToNotice(r); renderRem(); }; b.append(wa, nb); }
      b.append(del); it.append(b); box.append(it); }); };
  draw($('rmList'), up); draw($('rmPast'), past.slice(0, 30));
}
$('rmSave').onclick = () => { const t = $('rmText').value.trim(); if (!t || !$('rmDate').value) return $('rmText').focus(); const r = {id:uid(), date:$('rmDate').value, type:$('rmType').value, cls:$('rmCls').value, batch:$('rmBatch').value.trim(), text:t}; plan.rem.push(r); savePlan(); $('rmText').value = ''; renderRem(); UI.toast(`${r.type} saved for ${showDate(r.date)}`); if ($('rmNb').checked && fbUser) remToNotice(r).then(() => renderRem()); else if ($('rmNb').checked) $('rmStatus').textContent = 'Saved. To show it on the notice board, turn on cloud backup (Settings) and tap “Notice board” on it.'; };
/* --- home: today --- */
function monthText(s, mo, withFee){
  const d = stuData(s), tests = d.tests.filter(x => ymd(x.r.date).slice(0, 7) === mo), am = (attMonths(s) || []).find(x => x.m === mo);
  const L = [`*Monthly report – ${monName(mo)}*`, `${s.name} (Class ${s.cls}${s.batch ? ', ' + s.batch : ''}${s.roll ? ', Roll ' + s.roll : ''})`];
  L.push(am && am.held ? `Attendance: ${am.held - am.abs} of ${am.held} days (${Math.round((am.held - am.abs) / am.held * 100)}%)` : 'Attendance: not marked this month');
  if (tests.length){ L.push('Tests:'); tests.forEach(x => L.push(x.ab ? `• ${x.r.name}: Absent` : `• ${x.r.name}: ${x.t}/${x.r.max} (${Math.round(x.p)}%)${x.rank ? ` · Rank ${x.rank} of ${x.of}` : ''}`)); }
  else L.push('Tests: none this month');
  const weak = d.ch.filter(x => x[1] < 50).slice(0, 3).map(x => x[0]); if (weak.length) L.push(`Needs practice: ${weak.join(', ')}`);
  if (withFee && s.fee){ const st = feeState(s); L.push(st.pending > 0 ? `Fees pending: ${rs(st.pending)} (${st.over.map(x => x.label).join(', ')})` : st.next ? `Fees: up to date ✓ · next ${rs(st.next.rest)} on ${showDate(st.next.due)}` : 'Fees: fully paid ✓'); }
  L.push(`– ${[S.inst, S.teacher].filter(Boolean).join(', ')}`);
  return L.join('\n');
}
function renderMR(){
  if (!$('mrMonth').value){ const d = new Date(); if (d.getDate() <= 5) d.setMonth(d.getMonth() - 1); $('mrMonth').value = ymd(d).slice(0, 7); }
  fillBatchSel('mrBatch', $('mrCls').value);
  const mo = $('mrMonth').value, c = $('mrCls').value, bt = $('mrBatch').value, list = students.filter(x => !x.left && x.cls === c && (!bt || x.batch === bt)).sort(byRoll), box = $('mrList'); box.textContent = '';
  S.mrSent = S.mrSent || {}; const sent = new Set(S.mrSent[mo] || []);
  if (!list.length){ box.append(el('p', `No students in Class ${c}.`, 'hint')); return; }
  box.append(el('p', `${list.filter(x => sent.has(x.id)).length} of ${list.length} sent for ${monName(mo)}`, 'hint'));
  list.forEach(x => { const it = el('div', null, 'item'); if (sent.has(x.id)) it.style.opacity = .6; it.append(el('b', `${x.roll ? x.roll + '. ' : ''}${x.name}${sent.has(x.id) ? ' · sent ✓' : ''}`));
    const b = el('div', null, 'b'), wa = el('button', 'WhatsApp', 'small main'), pv = el('button', 'See message', 'small');
    wa.onclick = () => { window.open(waUrl(phoneOf(x), monthText(x, mo, $('mrFee').checked)), '_blank'); S.mrSent[mo] = [...new Set((S.mrSent[mo] || []).concat(x.id))]; saveS(); renderMR(); };
    pv.onclick = () => { const o = it.querySelector('pre'); if (o){ o.remove(); return; } const pre = el('pre', monthText(x, mo, $('mrFee').checked), 'mrPre'); it.append(pre); };
    if (!phoneOf(x)) wa.title = 'No parent phone saved'; b.append(wa, pv); it.append(b); box.append(it); });
}
for (const id of ['mrMonth','mrCls','mrBatch','mrFee']) $(id).onchange = renderMR;
function homeWork(){
  const box = $('hWork'); if (!box) return; box.textContent = ''; const today = ymd(), dow = new Date().getDay(), items = [];
  const row = (txt, btn, f, cls) => { const d = el('div', null, 'today' + (cls ? ' ' + cls : '')); d.append(el('span', txt)); if (btn){ const b = el('button', btn, 'small'); b.onclick = f; d.append(b); } items.push(d); };
  // attendance not yet marked today (classes in the timetable today, otherwise every class that has students)
  if (dow !== 0){ const tt = plan.tt.filter(x => x.day === dow || (x.day === 'd' && dow !== 0)).map(x => [x.cls, x.batch || '']);
    const groups = tt.length ? tt : [...new Set(students.filter(x => !x.left).map(x => x.cls))].map(c => [c, '']);
    const left = [...new Map(groups.map(g => [g.join('|'), g])).values()].filter(([c, b]) => !(plan.att[`${c}|${b}|${today}`] || plan.att[`${c}||${today}`]));
    left.forEach(([c, b]) => row(`Attendance not marked: Class ${c}${b ? ' · ' + b : ''}`, 'Mark now', () => { stTab = 'att'; go('stud'); $('atCls').value = c; fillBatchSel('atBatch', c); $('atBatch').value = b; $('atDate').value = today; renderAtt(); }, 'hw')); }
  // fees overdue
  const due = students.filter(x => !x.left && x.fee).map(x => feeState(x)).filter(x => x.pending > 0);
  if (due.length) row(`Fees overdue: ${due.length} student${due.length > 1 ? 's' : ''} · ${rs(due.reduce((t, x) => t + x.pending, 0))}`, 'See list', () => { stTab = 'fees'; go('stud'); $('fcShow').value = 'due'; renderFees(); }, 'hw');
  // questions waiting in Draft
  const dr = bank.filter(q => q.st === 'draft').length;
  if (dr) row(`${dr} question${dr > 1 ? 's' : ''} in Draft to check`, 'Check', () => { go('bank'); $('lSt').value = 'draft'; renderList(); });
  // monthly report to parents (last 3 days of the month and first 5 days)
  const dd = new Date().getDate(), last = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  if (students.some(x => !x.left) && (dd >= last - 2 || dd <= 5)) row('Send the monthly report to parents', 'Open', () => { stTab = 'res'; go('stud'); setTimeout(() => $('mrCard').scrollIntoView({behavior:'smooth', block:'start'}), 80); });
  // birthdays and enquiry follow-ups
  ofInit(); { const bd = students.filter(x => !x.left && bdNext(x) === 0 && x.wished !== today); if (bd.length) row(`🎂 Birthday today: ${bd.map(x => x.name).join(', ')}`, 'Send wishes', () => { ofTab = 'bday'; go('office'); }, 'hw'); }
  { const fu = plan.enq.filter(x => (x.st === 'new' || x.st === 'follow') && x.next && x.next <= today); if (fu.length) row(`${fu.length} enquir${fu.length > 1 ? 'ies' : 'y'} to follow up`, 'Open', () => { ofTab = 'enq'; enqShow = 'due'; go('office'); }, 'hw'); }
  if (fbS.cfg && fbUser && isStaff()){ if (doubts){ const w = doubts.filter(x => !x.ans).length; if (w) row(`❓ ${w} student doubt${w > 1 ? 's' : ''} waiting`, 'Answer', () => { ofTab = 'doubt'; doubtShow = 'open'; go('office'); }, 'hw'); } if (Date.now() - doubtAt > 300000){ doubtAt = Date.now(); fetchDoubts().then(() => { if (!$('p-home').classList.contains('hide')) homeWork(); }).catch(Err.quiet); } }
  // backup
  if (!cloudFresh()){ const days = S.lastBackup ? Math.floor((Date.now() - S.lastBackup) / 864e5) : null; if ((bank.length > 9 || students.length) && (days === null || days >= 7)) row(fbUser ? 'Cloud backup is old' : `Backup: ${days === null ? 'never saved' : days + ' days old'}`, fbUser ? 'Save to cloud' : 'Save backup', () => { if (fbUser && typeof fbUpload === 'function') fbUpload(); else $('bkShare').click(); }, 'hw'); }
  if (!items.length) box.append(el('p', 'All done for now ✓', 'hint')); else items.forEach(d => box.append(d));
}
function homeToday(){
  homeWork();
  const box = $('hToday'); if (!box) return; box.textContent = ''; const d = new Date().getDay(), today = ymd();
  const cls = plan.tt.filter(x => x.day === d || (x.day === 'd' && d !== 0)).sort((a, b) => a.from.localeCompare(b.from));
  const soon = plan.rem.filter(r => r.date >= today && r.date <= ymd(Date.now() + 7 * 864e5)).sort((a, b) => a.date.localeCompare(b.date));
  const hw = plan.hw.filter(h => !h.done && h.due && h.due <= today);
  if (!cls.length && !soon.length && !hw.length){ if (!plan.tt.length) box.append(el('p', 'Tip: add your timetable in Class → Planner to see today’s classes here.', 'hint')); return; }
  cls.forEach(x => { const marked = !!(plan.att[`${x.cls}|${x.batch || ''}|${today}`] || plan.att[`${x.cls}||${today}`]); const it = el('div', null, 'today'); it.append(el('b', t12(x.from)), el('span', `Class ${x.cls}${x.batch ? ' · ' + x.batch : ''}${x.place ? ' · ' + x.place : ''}`)); const a = el('button', marked ? 'Attendance ✓' : 'Attendance', 'small'); a.onclick = () => { stTab = 'att'; go('stud'); $('atCls').value = x.cls; fillBatchSel('atBatch', x.cls); $('atBatch').value = x.batch || ''; $('atDate').value = today; renderAtt(); }; it.append(a); box.append(it); });
  soon.forEach(r => box.append(el('div', `${r.type}: ${r.text} · ${showDate(r.date)}${r.cls ? ' · Class ' + r.cls : ''}`, 'today rem')));
  hw.forEach(h => box.append(el('div', `Homework to check: Class ${h.cls}${h.batch ? ' ' + h.batch : ''} – ${h.text}`, 'today hw')));
}
KCCAPP.mods.push("class");
