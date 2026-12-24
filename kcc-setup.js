/* KCC Teacher Pro · module “setup” — Settings screen, backup files
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v82. */
/* ---------- SETUP ---------- */
function fillSetup(){ try { renderErrLog(); } catch(e) {} showCover(); fillHdrs(); fillDrop(); $('inst').value = S.inst; $('line2').value = S.line2; $('teacher').value = S.teacher; for (const id of ['subject','phone','brand','slogan','signName']) $(id).value = S[id] || ''; $('logoInfo').textContent = S.logo ? 'Logo added.' : 'No logo.'; }
for (const id of ['inst','line2','teacher','subject','phone','brand','slogan','signName']) $(id).addEventListener('input', () => { S[id] = $(id).value; saveS(); brand(); });
$('wzAgain').onclick = () => openWizard();
function fillDrop(){ $('dropTxt').value = dropList($('dropCls').value).join('\n'); $('dropMsg').textContent = ''; }
$('dropCls').onchange = fillDrop;
$('dropSave').onclick = () => { S.drop = S.drop || {}; S.drop[$('dropCls').value] = $('dropTxt').value; saveS(); $('dropMsg').textContent = 'Saved ✓'; };
$('dropReset').onclick = () => { if (S.drop) delete S.drop[$('dropCls').value]; saveS(); fillDrop(); $('dropMsg').textContent = 'Starting list back.'; };
function fillHdrs(){ const box = $('hdrList'); box.textContent = '';
  (S.headers || []).forEach((h, i) => { const b = el('button', h[0] || '(no name)'); b.type = 'button'; if (h[0] === S.inst && (h[1] || '') === (S.line2 || '') && (h[2] || '') === (S.teacher || '')) b.classList.add('on');
    b.onclick = () => { [S.inst, S.line2, S.teacher] = [h[0] || '', h[1] || '', h[2] || '']; saveS(); fillSetup(); brand(); }; box.append(b); });
  const sv = el('button', '+ Save this header'); sv.type = 'button'; sv.onclick = () => { if (!S.inst.trim()) return status('Type the institute name first.', true); const h = [S.inst.trim(), (S.line2 || '').trim(), (S.teacher || '').trim()];
    S.headers = (S.headers || []).filter(x => x[0] !== h[0]).concat([h]); saveS(); fillHdrs(); status('Header saved.'); }; box.append(sv);
  if ((S.headers || []).length){ const rm = el('button', 'Remove current'); rm.type = 'button'; rm.onclick = () => { S.headers = S.headers.filter(x => x[0] !== S.inst); saveS(); fillHdrs(); }; box.append(rm); } }
$('logo').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const img = new Image(); img.onload = () => {
    const s = Math.min(1, 320 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width*s); c.height = Math.round(img.height*s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    S.logo = {data:c.toDataURL('image/png'), w:c.width, h:c.height}; saveS(); fillSetup(); brand(); URL.revokeObjectURL(img.src);
  }; img.src = URL.createObjectURL(f); e.target.value = '';
};
$('logoDel').onclick = () => { S.logo = null; saveS(); fillSetup(); brand(); };
function showCover(){ $('coverBox').classList.toggle('hide', !cover); if (cover) $('coverPrev').src = cover.data; }
$('cover').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { cover = await readImage(f, 1800, 0.85); await IDB.set('cover', cover); S.coverOn = true; saveS(); showCover(); }
  catch(err) { showCover(); }
};
$('coverDel').onclick = () => { cover = null; IDB.set('cover', null).catch(Err.quiet); S.coverOn = false; saveS(); showCover(); };
$('usedReset').onclick = () => {
  const b = $('usedReset'); if (!UI.sure(b, 'Tap again to clear')) return;
  bank.forEach(q => { delete q.used; delete q.last; }); saveBank(); $('usedStatus').textContent = 'History cleared. All questions count as fresh again.';
};
function markUsed(){
  const ids = new Set(paper.sets.flatMap(st => st.sections.flatMap(x => x.qs.flatMap(q => [q.id, q.alt && q.alt.id].filter(Boolean))))), now = Date.now();
  bank.forEach(q => { if (ids.has(q.id)){ q.used = (q.used || 0) + 1; q.last = now; } }); saveBank();
}
function saveFile(blob, name){ const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }
// backup files: locked with the backup password when one is set (AES-GCM, key from the password)
let bkPassMem = '';
async function lockedFile(str){ return bkPassMem ? VAULT.sealFile(bkPassMem, str) : str; }
async function backupBlob(){ const d = allData(); if (fbS && fbS.cfg) d.fbCfg = fbS.cfg; d.saved = Date.now(); d.sum = sumOf(d); const b = new Blob([await lockedFile(JSON.stringify(d))], {type:'application/json'}); b._d = d; return b; }
// make a backup file and check it before it leaves the app
async function checkedBackup(){
  $('bkStatus').textContent = 'Making the backup and checking it…';
  const blob = await backupBlob(), v = await verifyBlob(blob, blob._d);
  if (!v.ok){ $('bkStatus').textContent = '❌ Backup check failed: ' + v.text + ' Nothing was saved. Try again.'; failRec('file', v.text); return null; }
  failClear('file'); blob._check = v.text; return blob;
}
async function bkPassLoad(){ try { bkPassMem = (await IDB.get('bkPass')) || ''; } catch(e) { bkPassMem = ''; } $('bkLock').checked = !!bkPassMem; $('bkPassRow').classList.add('hide'); }
$('bkLock').onchange = async () => {
  if ($('bkLock').checked){ $('bkPassRow').classList.remove('hide'); $('bkPassIn').focus(); return; }
  bkPassMem = ''; await IDB.del('bkPass').catch(Err.quiet); $('bkPassRow').classList.add('hide'); $('bkStatus').textContent = 'Backup files will no longer be locked.'; try { dsRender(); } catch(e) {}
};
$('bkPassSave').onclick = async () => {
  const v = $('bkPassIn').value; if (v.length < 8) return ($('bkStatus').textContent = 'Use at least 8 letters/numbers for the backup password.');
  bkPassMem = v; await IDB.set('bkPass', v).catch(Err.quiet); $('bkPassIn').value = ''; $('bkPassRow').classList.add('hide');
  $('bkStatus').textContent = 'Backup password saved ✓ New backup files will be locked. Save a new backup now (old files are still unlocked — delete them from Drive/WhatsApp).'; try { dsRender(); } catch(e) {}
};
// opens a backup file's text: asks for the password if the file is locked
async function openBackupText(txt){
  const j = JSON.parse(txt); if (!(j && j.enc === 2)) return j;
  for (let t = 0; t < 3; t++){
    const p = t === 0 && bkPassMem ? bkPassMem : prompt(t ? 'Wrong password. Type the backup password again:' : 'This backup is locked. Type the backup password:'); if (p == null) throw {code:'cancel'};
    try { return JSON.parse(await VAULT.openFile(p, j)); } catch(e) {}
  }
  throw {code:'badpass'};
}
$('bkShare').onclick = async () => {
  // Android Chrome shares only some file types (text, PDF, pictures…), not .json — so the backup goes out as a .txt file. Restore accepts both.
  const d = ymd(), blob = await checkedBackup(); if (!blob) return; const done = msg => { msg = blob._check + ' ' + msg; S.lastBackup = Date.now(); delete S.bkSnooze; saveS(); try { dsRender(); } catch(e) {} $('bkToast').classList.add('hide'); $('bkStatus').textContent = msg; if (!$('p-home').classList.contains('hide')) renderHome(); };
  const fallback = why => { saveFile(blob, `kcc-backup-${d}.json`); done((why ? why + ' ' : '') + 'So the backup was saved in your phone’s Downloads instead. Open Google Drive → + → Upload and pick it, or send it in WhatsApp as a Document.'); };
  const tries = [new File([blob], `kcc-backup-${d}.txt`, {type:'text/plain'}), new File([blob], `kcc-backup-${d}.json`, {type:'application/json'})].filter(f => navigator.canShare && navigator.canShare({files:[f]}));
  if (!navigator.share || !tries.length) return fallback('This phone cannot share files from here.');
  for (const f of tries){
    try { await navigator.share({files:[f], title:brandTxt() + ' backup ' + d}); return done('Backup shared. Choose Google Drive or WhatsApp (“Message yourself”) to keep it safe.'); }
    catch(e) { if (e && e.name === 'AbortError') return ($('bkStatus').textContent = 'Sharing cancelled.'); }
  }
  fallback('Sharing did not work on this phone.');
};
$('bkSave').onclick = async () => { const d = new Date().toISOString().slice(0,10), blob = await checkedBackup(); if (!blob) return; saveFile(blob, `kcc-backup-${d}.json`); $('bkStatus').textContent = blob._check + ' Backup downloaded.'; S.lastBackup = Date.now(); delete S.bkSnooze; saveS(); $('bkToast').classList.add('hide'); if (!$('p-home').classList.contains('hide')) renderHome(); };
/* v76: the question bank alone (no students, fees, marks, papers or settings), never locked, so it can be sent for checking.
   Restore adds only the questions the phone does not have (duplicates skipped). */
function bankOnlyData(){ const d = {app:'kcc-test-maker', kind:'bank-only', saved:Date.now(), bank:clone(bank)}; d.sum = sumOf(d); return d; }
function bankCountText(list){ const by = {}; list.forEach(q => { const c = q.cls || '?'; by[c] = (by[c] || 0) + 1; }); const noSol = list.filter(q => !(q.solution || '').trim()).length;
  return `${list.length} questions (${Object.keys(by).sort().map(c => `Class ${c}: ${by[c]}`).join(', ')}); ${noSol} without a solution`; }
$('bkBankShare').onclick = async () => {
  if (!bank.length) return ($('bkStatus').textContent = 'The question bank is empty.');
  const d = ymd(), data = bankOnlyData(), blob = new Blob([JSON.stringify(data)], {type:'application/json'}), what = bankCountText(data.bank);
  const fallback = why => { saveFile(blob, `kcc-question-bank-${d}.json`); $('bkStatus').textContent = `${why ? why + ' ' : ''}Question bank file saved in Downloads: ${what}. Send it in WhatsApp as a Document.`; };
  const tries = [new File([blob], `kcc-question-bank-${d}.txt`, {type:'text/plain'}), new File([blob], `kcc-question-bank-${d}.json`, {type:'application/json'})].filter(f => navigator.canShare && navigator.canShare({files:[f]}));
  if (!navigator.share || !tries.length) return fallback('This phone cannot share files from here.');
  for (const f of tries){
    try { await navigator.share({files:[f], title:'Question bank ' + d}); return ($('bkStatus').textContent = `Question bank shared: ${what}. No student data is in this file.`); }
    catch(e) { if (e && e.name === 'AbortError') return ($('bkStatus').textContent = 'Sharing cancelled.'); }
  }
  fallback('Sharing did not work on this phone.');
};
/* v77: a question bank UPDATE file (kind "bank-update") corrects or completes questions that are already on the phone:
   updates:[{id, set:{field:value}, unset:[field], archive:true, was:{field:old value}}], bank:[new questions].
   A change is made only where the question still has the old value ("was"), so the teacher's own later edits are never overwritten.
   A copy of everything is kept first (Settings → Automatic backup), so the whole update can be undone. Archive = reversible. */
const UPD_FIELDS = new Set(['q', 'options', 'correct', 'answer', 'solution', 'ch', 'tp', 'sec', 'marks', 'diff', 'ar', 'tags', 'fd', 'yr', 'src', 'ty', 'pb', 'img']); // v80: img = a drawn figure
function planBankUpdate(j){
  const byId = new Map(bank.map(q => [q.id, q])), same = (a, b) => JSON.stringify(a == null ? '' : a) === JSON.stringify(b == null ? '' : b);
  const plan = []; let miss = 0, stale = 0, bad = 0, done = 0;
  for (const u of Array.isArray(j.updates) ? j.updates : []){
    if (!u || typeof u !== 'object') continue;
    const q = byId.get(String(u.id)); if (!q){ miss++; continue; }
    const was = u.was && typeof u.was === 'object' ? u.was : {}, set = u.set && typeof u.set === 'object' ? u.set : {};
    if (Object.keys(set).every(k => !UPD_FIELDS.has(k) || same(q[k], set[k])) && (!u.archive || q.st === 'archived')){ done++; continue; }   // already in the bank
    if (Object.keys(was).some(k => UPD_FIELDS.has(k) && !same(q[k], was[k]))){ stale++; continue; }
    const c = clone(q);
    if (u.set && typeof u.set === 'object') for (const k of Object.keys(u.set)) if (UPD_FIELDS.has(k)) c[k] = clone(u.set[k]);
    if (Array.isArray(u.unset)) u.unset.forEach(k => { if (UPD_FIELDS.has(k)) delete c[k]; });
    if (u.archive && c.st !== 'archived'){ c.stPrev = q.st || 'approved'; c.st = 'archived'; }
    if (!Valid.question(c)){ bad++; continue; }
    if (JSON.stringify(c) !== JSON.stringify(q)) plan.push([q, c]);
  }
  const have = new Set(bank.map(q => q.id)), haveT = new Set(bank.map(q => norm(q.q)));
  const add = (j.bank || []).filter(q => q && q.id && q.q && !have.has(q.id) && !haveT.has(norm(q.q)));
  // v82: an update file may also carry chapter notes ("Key points & formulae", key "Class|Chapter"); a chapter that already has the teacher's own note keeps it
  const nt = [], ntKept = []; if (j.notes && typeof j.notes === 'object') for (const [k, v] of Object.entries(j.notes)){
    if (!/^(VI|VII|VIII|IX|X|XI|XII)\|.{1,120}$/.test(k) || typeof v !== 'string' || !v.trim() || v.length > 30000) continue;
    if (notes[k] === v) continue; if (notes[k] && notes[k].trim()){ ntKept.push(k); continue; } nt.push([k, v]); }
  return {plan, add, miss, stale, bad, done, nt, ntKept, arch:plan.filter(([q, c]) => c.st === 'archived' && q.st !== 'archived').length};
}
async function applyBankUpdate(j, ask = true){
  const P = planBankUpdate(j), fix = P.plan.length - P.arch;
  let note = (P.stale ? ` ${P.stale} left as they are (you changed them after this file was made).` : '') + (P.miss ? ` ${P.miss} not found on this phone.` : '') + (P.bad ? ` ${P.bad} skipped (damaged).` : '') + (P.ntKept.length ? ` ${P.ntKept.length} chapter${P.ntKept.length > 1 ? 's' : ''} kept your own key points.` : '');
  if (!P.plan.length && !P.add.length && !P.nt.length){ $('bkStatus').textContent = 'Nothing to change: this update is already in your question bank.' + note; return 0; }
  if (P.done) note += ` ${P.done} were already done earlier.`;
  const what = [fix ? `${fix} question${fix > 1 ? 's' : ''} corrected or completed` : '', P.arch ? `${P.arch} moved to Archive (repeats)` : '', P.add.length ? `${P.add.length} new question${P.add.length > 1 ? 's' : ''} added` : '', P.nt.length ? `key points & formulae added for ${P.nt.length} chapter${P.nt.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ');
  if (ask && !confirm(`${j.title || 'Question bank update'}\n\n${what}.${note}\n\nA copy of your whole data is saved first, and the update can be undone with one tap. Continue?`)){ $('bkStatus').textContent = 'Update cancelled. Nothing was changed.'; return 0; }
  await makeSnap('before', true).catch(Err.quiet);
  const undo = {at:Date.now(), title:j.title || 'Question bank update', olds:P.plan.map(([q]) => clone(q)), addIds:P.add.map(q => q.id), noteKeys:P.nt.map(([k]) => k)};
  try { await IDB.set('bankUndo', undo); } catch(e) { Err.quiet(e); }
  P.plan.forEach(([q, c]) => { for (const k of Object.keys(q)) delete q[k]; Object.assign(q, c); });
  if (P.add.length){ migrateFolders(P.add); bank = P.add.concat(bank); }
  saveBank();
  if (P.nt.length){ P.nt.forEach(([k, v]) => { notes[k] = v; }); saveNotes(); try { fillNotesCh(); } catch(e) {} }
  $('bkStatus').textContent = `✅ Question bank updated: ${what}.${note}${P.nt.length ? ' The key points are printed at the start of each chapter of a Revision Booklet (Make → Revision Booklet).' : ''} To undo it, tap “Undo last question bank update” below.`;
  try { dsRender(); } catch(e) {} await undoUpd();
  return P.plan.length + P.add.length;
}
// v77: one tap puts back every question exactly as it was before the last update file, and removes the questions it added
async function undoUpd(){ const b = $('bkUndoUpd'); if (!b) return; let u = null; try { u = await IDB.get('bankUndo'); } catch(e) {}
  b.classList.toggle('hide', !(u && u.olds)); if (u && u.olds) b.textContent = `↩ Undo last question bank update (${new Date(u.at).toLocaleDateString('en-IN', {day:'numeric', month:'short'})})`; }
async function undoBankUpdate(){
  let u = null; try { u = await IDB.get('bankUndo'); } catch(e) {} if (!u || !u.olds) return;
  const nk = Array.isArray(u.noteKeys) ? u.noteKeys : [];
  if (!confirm(`Undo “${u.title}”? ${u.olds.length} questions go back to how they were${u.addIds.length ? ` and ${u.addIds.length} added questions are removed` : ''}${nk.length ? `, and the key points added for ${nk.length} chapters are removed` : ''}.`)) return;
  await makeSnap('before', true).catch(Err.quiet);
  const old = new Map(u.olds.map(q => [q.id, q])), gone = new Set(u.addIds);
  bank = bank.filter(q => !gone.has(q.id)).map(q => old.has(q.id) ? old.get(q.id) : q); saveBank();
  if (nk.length){ nk.forEach(k => { delete notes[k]; }); saveNotes(); try { fillNotesCh(); } catch(e) {} }
  try { await IDB.del('bankUndo'); } catch(e) {}
  $('bkStatus').textContent = `↩ Undone: ${u.olds.length} questions are back as before${u.addIds.length ? `, ${u.addIds.length} added questions removed` : ''}.`; await undoUpd(); try { dsRender(); } catch(e) {}
}
$('bkUndoUpd').onclick = undoBankUpdate; undoUpd();
// add everything from a backup (file or cloud) that this phone does not have yet; nothing here is deleted
async function mergeBackup(j){
    if (!j || !Array.isArray(j.bank)) throw 0;
    await makeSnap('before').catch(Err.quiet);
    const have = new Set(bank.map(q => q.id)), haveT = new Set(bank.map(q => norm(q.q))); const add = j.bank.filter(q => q && q.id && q.q && !have.has(q.id) && (/^lvl\d+c\d+L\dq/.test(q.id) || !haveT.has(norm(q.q))));
    migrateFolders(add); bank = add.concat(bank); saveBank();
    let ns = 0, nr = 0, np = 0;
    if (Array.isArray(j.students)){ const h = new Set(students.map(x => x.id)); const a = j.students.filter(x => x && x.id && !h.has(x.id)); students = students.concat(a); ns = a.length; saveStudents(); }
    if (Array.isArray(j.results)){ const h = new Set(results.map(x => x.id)); const a = j.results.filter(x => x && x.id && !h.has(x.id)); results = results.concat(a); nr = a.length; saveResults(); }
    if (Array.isArray(j.libs)){ const h = new Set(libs.map(a => a.id)); const add = j.libs.filter(a => a && a.id && !h.has(a.id)); if (add.length){ libs = libs.concat(add); saveLibs(); } }
    if (Array.isArray(j.arch)){ const h = new Set(arch.map(a => a.ses)); const add = j.arch.filter(a => a && a.ses && !h.has(a.ses)); if (add.length){ arch = arch.concat(add); saveArch(); } }
    if (j.plan && typeof j.plan === 'object'){ for (const k of ['tt','hw','rem','enq','exp','staff']) if (Array.isArray(j.plan[k])){ if (!Array.isArray(plan[k])) plan[k] = []; const h = new Set(plan[k].map(x => x.id)); plan[k] = plan[k].concat(j.plan[k].filter(x => x && !h.has(x.id))); } plan.att = Object.assign({}, j.plan.att || {}, plan.att); plan.syl = Object.assign({}, j.plan.syl || {}, plan.syl); savePlan(); }
    if (j.notes && typeof j.notes === 'object'){ notes = Object.assign({}, j.notes, notes); saveNotes(); }
    if (Array.isArray(j.papers)){ const h = new Set(papers.map(x => x.id)); const a = j.papers.filter(x => x && x.id && !h.has(x.id)); papers = papers.concat(a); np = a.length; savePapers(); }
    if (j.settings && j.settings.inst){ S = Object.assign(S, j.settings); saveS(); fillSetup(); }
    return `${add.length} new questions` + (ns ? `, ${ns} students` : '') + (nr ? `, ${nr} results` : '') + (np ? `, ${np} papers` : '');
}
$('bkLoad').onchange = async e => {
  const f = e.target.files[0]; if (!f) return; e.target.value = '';
  $('bkStatus').textContent = 'Checking the file…';
  const r = await checkBackupText(await f.text());
  if (!r.j){ $('bkStatus').textContent = r.cancel ? 'Restore cancelled.' : r.text; return; }
  $('bkStatus').textContent = r.text;
  const j = r.j;
  if (j.kind === 'bank-update') return applyBankUpdate(j);   // v77: corrects questions already on the phone
  restorePreview(j, 'file', {when:j.saved || f.lastModified, check:r, locked:r.locked}, async () => {
    let extra = ''; if (j.fbCfg && j.fbCfg.apiKey && j.fbCfg.projectId && !fbS.cfg){ fbS.cfg = j.fbCfg; saveFb(); try { fillFbUI(); } catch(e2) {} extra = ' Cloud settings also restored: tap “Log in with Google” in Cloud backup.'; }
    const m = await mergeBackup(j); $('bkStatus').textContent = `Restored. ${m} added (duplicates skipped).` + extra; try { dsRender(); } catch(e2) {} return m;
  });
};

/* ---------- PROBLEMS LOG (Settings): the last problems recorded by Err ---------- */
function renderErrLog(){
  const box = $('errList'); if (!box) return; box.textContent = '';
  const l = Err.list();
  if (!l.length){ box.append(el('p', 'No problems recorded. 👍', 'hint')); return; }
  l.slice(0, 15).forEach(x => box.append(UI.item({title:x.msg, tag:`${new Date(x.at).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'})}${x.where ? ' · ' + x.where : ''}${x.n > 1 ? ` · ${x.n} times` : ''}`})));
  if (l.length > 15) box.append(el('p', `…and ${l.length - 15} older (included when you copy).`, 'hint'));
}
$('errCopy').onclick = Err.guard(async () => {
  const txt = `KCC Teacher Pro ${KCCAPP.v} · ${navigator.userAgent}\n` + Err.list().map(x => `${new Date(x.at).toISOString()} | ${x.where} | ${x.msg}${x.n > 1 ? ' (x' + x.n + ')' : ''}\n   ${String(x.raw || '').split('\n').slice(0, 3).join(' / ')}`).join('\n');
  await navigator.clipboard.writeText(txt); UI.msg('errStatus', 'Copied. Paste it in WhatsApp or in your message.');
}, 'copy problems log', 'errStatus');
$('errClear').onclick = function(){ if (!UI.sure(this, 'Tap again to clear')) return; Err.clear(); renderErrLog(); UI.msg('errStatus', 'Cleared.'); };
document.querySelector('#nav [data-p=setup]') && document.querySelector('#nav [data-p=setup]').addEventListener('click', () => setTimeout(renderErrLog, 50));
setTimeout(renderErrLog, 2000);

/* ---------- Settings: progressive disclosure ----------
   Everyday cards stay open (Paper header, App lock, Data safety, Cloud backup, Backup).
   Occasional ones show only their title and one line until tapped. */
(() => {
  const byTitle = t => [...document.querySelectorAll('#p-setup .card > h2')].find(h => h.textContent.trim().startsWith(t));
  const ids = ['aiKeyCard', 'dropCard', 'sbCard', 'tcCard', 'errCard'];
  const titles = ['Cover page', 'Question history', 'Automatic backup'];
  ids.forEach(id => UI.fold($(id), false));
  titles.forEach(t => { const h = byTitle(t); if (h) UI.fold(h.parentElement, false); });
  // a problem in the log opens that card by itself
  if (Err.list().length && Date.now() - Err.list()[0].at < 864e5){ const c = $('errCard'); if (c && !c.classList.contains('open')) c.querySelector(':scope > h2').click(); }
})();
KCCAPP.mods.push("setup");
