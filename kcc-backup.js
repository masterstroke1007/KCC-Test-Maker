/* KCC Teacher Pro · module “backup” — Automatic copies, cloud sync, restore preview, Valid (backup/cloud validation), backup checks, failure alerts, phones
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v52. */
/* ---------- AUTOMATIC BACKUP: daily copies inside the app + reminder to save outside ---------- */
let snaps = [];
// everything the app keeps, as one object (backups, automatic copies, cloud) — built from the data register (Store)
const allData = () => {
  const d = {app:'kcc-test-maker', v:2, settings:S}; for (const n of Store.names()) d[n] = Store.get(n);
  if (viewArch){ d.students = live.students; d.results = live.results; d.plan = Object.assign({}, plan, {att:live.att, syl:live.syl, hw:live.hw}); }
  return d;
};
// Light automatic copies: each copy is saved on its own and gzip-compressed; the list ('snapIdx') holds only small details,
// so the app never has to hold all copies in memory at once (the old way kept every copy in one big 'snaps' block).
const SNAP_KEEP = {daily:3, other:2}, snapGz = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
async function snapPack(str){ if (!snapGz) return str; return new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'))).blob(); }
async function snapRead(x){ const v = await IDB.get('snap_' + x.id); if (v == null) throw new Error('missing'); return typeof v === 'string' ? v : new Response(v.stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
async function saveSnaps(){ if (!useLS) await IDB.set('snapIdx', snaps); }
async function trimSnaps(){
  const daily = snaps.filter(x => x.why === 'daily').slice(0, SNAP_KEEP.daily), other = snaps.filter(x => x.why !== 'daily').slice(0, SNAP_KEEP.other);
  // the biggest copy (most questions + students) is never thrown away, so a sudden loss of data can always be undone
  const big = snaps.reduce((m, x) => !m || (x.nq || 0) + (x.ns || 0) * 20 > (m.nq || 0) + (m.ns || 0) * 20 ? x : m, null);
  const keep = new Set(daily.concat(other).concat(big ? [big] : []).map(x => x.id)), drop = snaps.filter(x => !keep.has(x.id));
  snaps = snaps.filter(x => keep.has(x.id)).sort((a, b) => b.at - a.at);
  await saveSnaps(); for (const x of drop) await IDB.del('snap_' + x.id).catch(Err.quiet);
}
async function makeSnap(why, force){
  if (useLS) return;
  const day = ymd(), now = Date.now();
  if (why === 'daily' && snaps.some(x => x.why === 'daily' && x.day === day)) return;
  if (why !== 'daily' && !force && snaps.some(x => x.why !== 'daily' && now - x.at < 15 * 60000)) return;   // several imports in a row need only one copy
  let json = JSON.stringify(allData()); const size = json.length; let data = await snapPack(json); json = null;
  const x = {id:uid(), day, at:now, why, size, zsize:typeof data === 'string' ? data.length : data.size, nq:bank.length, ns:students.length, np:papers.length};
  try { await IDB.set('snap_' + x.id, data); }
  catch(e) {   // phone storage full: remove the oldest copies and try once more
    const old = snaps.slice().sort((a, b) => a.at - b.at); snaps = snaps.filter(y => y.id !== (old[0] && old[0].id)); if (old[0]) await IDB.del('snap_' + old[0].id).catch(Err.quiet);
    try { await IDB.set('snap_' + x.id, data); } catch(e2) { data = null; await saveSnaps().catch(Err.quiet); failRec('snap', 'Phone storage is full, so the automatic copy could not be saved. Free some space or save a backup file.'); return; }
  }
  data = null; snaps.unshift(x); await trimSnaps(); failClear('snap');
  if (!$('p-setup').classList.contains('hide')) renderSnaps();
  return x;
}
async function loadSnaps(){
  if (useLS) return [];
  const idx = await IDB.get('snapIdx');
  if (Array.isArray(idx)) return idx;
  // first start after this update: the old all-in-one 'snaps' block is removed without reading it (reading it is what ran out of memory)
  await IDB.del('snaps').catch(Err.quiet); await IDB.set('snapIdx', []).catch(Err.quiet);
  return [];
}
const autoSnap = () => { if (bank.length || students.length) makeSnap('daily').catch(e => failRec('snap', 'The automatic copy could not be made: ' + (e && e.message || e))); };
setInterval(autoSnap, 60 * 60 * 1000);
const WHY = {daily:'Daily copy', before:'Before a big change'};
function renderSnaps(){
  const box = $('snapList'); if (!box) return; box.textContent = '';
  if (useLS){ box.append(el('p', 'Automatic copies need the app’s full storage, which this browser has blocked.', 'hint')); return; }
  if (!snaps.length){ box.append(el('p', 'The first copy is made today. One copy a day is kept for the last 3 days, plus 2 copies made before big changes.', 'hint')); return; }
  snaps.forEach(x => {
    const it = el('div', null, 'item'); it.append(el('div', `${WHY[x.why] || x.why} · ${new Date(x.at).toLocaleString('en-IN', {weekday:'short', day:'numeric', month:'short', hour:'numeric', minute:'2-digit'})}`, 'tag'), el('div', `${x.nq} questions · ${x.np} papers · ${x.ns} students · ${(x.size / 1024 / 1024).toFixed(1)} MB${x.zsize ? ` (saved as ${(x.zsize / 1024 / 1024).toFixed(1)} MB)` : ''}`));
    const b = el('div', null, 'b'), rs = el('button', 'Restore from this copy…', 'small'), dl = el('button', 'Download', 'small');
    rs.onclick = async () => {
      let j; try { j = JSON.parse(await snapRead(x)); } catch(e) { $('snapStatus').textContent = '❌ That copy could not be read (it may be damaged).'; return; }
      const v = Valid.backup(j); if (!v.ok){ $('snapStatus').textContent = v.text; return; } j = v.j;
      restorePreview(j, 'snap', {when:x.at, check:{ok:v.clean, text:'✅ This copy opens correctly. ' + v.text}}, async () => { const m = await mergeBackup(j); $('snapStatus').textContent = `Done. ${m} added from the copy.`; return m; });
    };
    dl.onclick = async () => { try { saveFile(new Blob([await lockedFile(await snapRead(x))], {type:'application/json'}), `kcc-backup-${x.day}.json`); } catch(e) { $('snapStatus').textContent = 'That copy could not be read.'; } };
    b.append(rs, dl); it.append(b); box.append(it);
  });
}
// reminder to keep a copy outside the phone
function backupDueCheck(){
  if (cloudFresh()) return false;
  const every = +(S.bkEvery ?? 7), sq = new Set(SAMPLE.map(x => x.q)); if (!every || !(students.length || papers.length || bank.some(q => !sq.has(q.q)))) return false;
  const due = !S.lastBackup || Date.now() - S.lastBackup >= every * 864e5;
  if (due && !S.bkSnooze || (due && Date.now() > S.bkSnooze)) { $('bkToast').classList.remove('hide'); return true; }
  return false;
}
$('bkToastGo').onclick = () => { $('bkToast').classList.add('hide'); $('bkShare').click(); };
$('bkToastLater').onclick = () => { $('bkToast').classList.add('hide'); S.bkSnooze = Date.now() + 864e5; saveS(); };
$('bkEvery').onchange = () => { S.bkEvery = +$('bkEvery').value; saveS(); };

/* ---------- CLOUD BACKUP & SYNC (Firebase): Google login; all app data kept in Firestore under users/{uid}/backup ---------- */
// The whole app data is gzipped and saved in pieces of 900,000 characters (a Firestore document holds up to 1 MB).
// A new copy is written first; the "meta" document is switched to it last, so a half-finished save never spoils the cloud copy.
const FB_SDK = 'https://www.gstatic.com/firebasejs/10.12.2/', FB_KEY = 'kccFb', CHUNK = 900000;
let fbS = Object.assign({cfg:null, auto:true, last:0, dev:''}, load(FB_KEY, {}));
if (!fbS.dev){ fbS.dev = uid(); store(FB_KEY, fbS); }
let fbUser = null, fbBusy = false, fbTimer = null, fbReady = null, fbCfgOpen = false, fbMeta0 = null, fbDirty = !!load('kccFbDirty', false);
const saveFb = () => store(FB_KEY, fbS);
const canGz = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
function cloudFresh(){ return !!(fbS.cfg && fbS.last && Date.now() - fbS.last < 3 * 864e5); }
function fbMsg(t, err){ const p = $('fbStatus'); if (!p) return; p.textContent = t; p.classList.toggle('err', !!err); }
function fbMark(){
  if (!fbDirty){ fbDirty = true; store('kccFbDirty', true); }
  store('kccEditAt', Date.now()); renderNet();
  if (!fbUser || fbS.auto === false) return;
  clearTimeout(fbTimer); fbTimer = setTimeout(() => { if (fbDirty) fbUpload(); }, 60000);
}
function parseFbCfg(t){
  const o = {}; String(t || '').replace(/["']?(\w+)["']?\s*:\s*["']([^"']+)["']/g, (m, k, v) => { o[k] = v.trim(); return m; });
  return Valid.fbConfig(o);   // only a real-looking Firebase project is accepted
}
// cloud error → plain message (used by Err.text for every cloud code). fbErr also records it in the Problems log.
function fbText(e){
  if (e && e.userMsg) return e.userMsg;
  const c = String((e && (e.code || e.message)) || e || '');
  if (c === 'net') return 'Could not load Firebase. Connect to the internet and try again. (Your data is safe on this phone.)';
  if (/unauthorized-domain/.test(c)) return `This website is not allowed yet. In Firebase → Authentication → Settings → Authorized domains, add: ${location.hostname}`;
  if (/popup-closed|cancelled-popup|user-cancelled/.test(c)) return 'Login was cancelled.';
  if (/operation-not-allowed|configuration-not-found/.test(c)) return 'Google login is not switched on. Firebase → Authentication → Sign-in method → Google → Enable → Save.';
  if (/api-key|invalid-api-key/.test(c)) return 'The Firebase config is not right. Copy it again from Firebase → Project settings.';
  if (/permission-denied|insufficient permissions/i.test(c)) return 'Firebase refused to save. Paste the security rules in Firestore Database → Rules and tap Publish.';
  if (/not-found|failed-precondition/.test(c)) return 'The cloud database is not made yet. Firebase → Firestore Database → Create database.';
  if (/timeout|unavailable|network/.test(c)) return 'No internet right now. Everything is safe on this phone; it will go to the cloud later.';
  if (c === 'verify') return 'The cloud did not confirm the save (the copy there could not be read back). Try again.';
  if (c === 'incomplete') return 'The cloud copy is incomplete (a save was interrupted). Save to cloud again from the other phone.';
  return 'Cloud problem: ' + c;
}
function fbErr(e){ Err.log(e, 'cloud'); return fbText(e); }
// automatic cloud retry after a network failure: 1, 3, 10, 30, then every 60 minutes (and at once when the internet comes back)
let fbRetryN = 0, fbRetryT = null;
function fbRetryLater(e){
  if (!fbUser || fbS.auto === false) return;
  const c = String((e && e.code) || '');
  if (!(Err.isNet(e) || /unavailable|deadline|resource-exhausted|internal|verify|incomplete/.test(c))) return;
  const mins = [1, 3, 10, 30, 60][Math.min(fbRetryN++, 4)];
  clearTimeout(fbRetryT); fbRetryT = setTimeout(() => { if (fbDirty) fbUpload(); }, mins * 60000);
  const p = $('fbStatus'); if (p) p.textContent += ` It will try again by itself in ${mins} minute${mins > 1 ? 's' : ''}.`;
}
Net.on(s => { if (s === 'online' && fbUser && fbDirty && fbS.auto !== false && !fbBusy){ fbRetryN = 0; clearTimeout(fbRetryT); setTimeout(() => fbUpload(), 1500); } });
const withTO = (p, ms) => Promise.race([p, new Promise((_, bad) => setTimeout(() => bad({code:'timeout'}), ms))]);
function fbInit(){
  if (fbReady) return fbReady;
  if (!fbS.cfg) return Promise.reject({code:'nocfg'});
  fbReady = (async () => {
    await Dep.load('firebase');   // tries 3 times; clear message if offline or blocked
    if (!firebase.apps.length) firebase.initializeApp(fbS.cfg);
    try { await firebase.auth().setPersistence(firebase.auth.Auth.Persistence.LOCAL); } catch(e) {}
    try { await firebase.auth().getRedirectResult(); } catch(e) { fbMsg(fbErr(e), true); }
    await new Promise(ok => firebase.auth().onAuthStateChanged(u => { const was = fbUser && fbUser.uid; fbUser = u; fillFbUI(); if (u && u.uid !== was){ fbAfterLogin(); fbRole(); devCheck(true).then(renderDevs); } if (!u){ fbS.role = null; fillTeachersUI(); } if (!$('p-papers').classList.contains('hide')) renderPortal(); ok(); }));
  })();
  fbReady.catch(() => { fbReady = null; });
  return fbReady;
}
const fbCol = () => firebase.firestore().collection('users').doc(fbUser.uid).collection('backup');
async function gz(str){ const u = new Uint8Array(await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
async function gunz(b){ const bin = atob(b), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
const otherNewer = m => !!(m && m.dev !== fbS.dev && m.at > (fbS.last || 0));
// The cloud copy is kept in separate parts: settings, students, results, planner, papers, other, and the question bank in 16 pieces.
// Each part has a fingerprint; a save sends only the parts that changed. meta2 lists every part; it is written last, so a half-finished save never spoils the cloud copy.
// (Older versions kept everything in one bundle under 'meta'. That copy is left untouched as a spare and is read only if meta2 is not there yet.)
const BANK_PIECES = 16, PARTS = ['set','stu','res','plan','pap','misc'].concat([...Array(BANK_PIECES)].map((_, i) => 'b' + i.toString(16)));
const PART_NAME = {set:'settings', stu:'students & fees', res:'results', plan:'attendance & planner', pap:'papers', misc:'notes & library'};
function hashStr(str){ let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < str.length; i++){ const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36) + ':' + str.length; }
const bankPiece = id => 'b' + (parseInt(hashStr(String(id)).split(':')[0].slice(-4), 36) % BANK_PIECES).toString(16);
function partsOf(d){
  const p = {set:d.settings, stu:d.students, res:d.results, plan:d.plan, pap:d.papers, misc:{notes:d.notes, arch:d.arch, libs:d.libs}};
  for (let i = 0; i < BANK_PIECES; i++) p['b' + i.toString(16)] = [];
  (d.bank || []).forEach(q => p[bankPiece(q.id)].push(q));
  return p;
}
const partJson = v => JSON.stringify(v === undefined ? null : v);
async function fbMeta(){
  let d = await retry(() => withTO(fbCol().doc('meta2').get(), 25000), {tries:3});
  if (d.exists) fbMeta0 = d.data();
  else { d = await retry(() => withTO(fbCol().doc('meta').get(), 25000), {tries:3}); fbMeta0 = d.exists ? Object.assign({legacy:true}, d.data()) : null; }
  fbCloudInfo(); return fbMeta0;
}
async function fbUpload(){
  if (!fbUser || fbBusy) return false;
  fbBusy = true; clearTimeout(fbTimer); fillFbUI();
  devCheck();
  try {
    if (!Net.online && !(await Net.check())) throw {code:'offline', userMsg:'No internet right now. Your changes are safe on this phone and will be saved to the cloud by themselves when the internet is back.'};
    fbMsg('Saving to cloud…');
    let meta = await fbMeta();
    if (otherNewer(meta)){ await fbPull(meta, true, true); meta = fbMeta0; }   // another phone saved after us: take its changes in first
    const old = meta && !meta.legacy ? (meta.parts || {}) : {}, d0 = allData(), parts = partsOf(d0), ver = uid(), map = {}, todo = [];
    let size = 0;
    for (const k of PARTS){ const json = partJson(parts[k]), h = hashStr(json); size += json.length; if (old[k] && old[k].h === h) map[k] = old[k]; else todo.push({k, json, h}); }
    for (let t = 0; t < todo.length; t++){
      const {k, json, h} = todo[t], body = canGz ? await gz(json) : json, n = Math.max(1, Math.ceil(body.length / CHUNK));
      fbMsg(`Saving to cloud… ${PART_NAME[k] || 'question bank'} (${t + 1} of ${todo.length})`);
      for (let i = 0; i < n; i++) await retry(() => withTO(fbCol().doc(`p_${k}_${ver}_${i}`).set({k, ver, i, d:body.slice(i * CHUNK, (i + 1) * CHUNK)}), 90000), {tries:3});
      map[k] = {ver, n, h, z:canGz, size:json.length}; todo[t].json = null;
    }
    const at = Date.now(), info = {v:3, parts:map, at, dev:fbS.dev, size, nq:bank.length, ns:students.length, np:papers.length, nr:results.length};
    if (todo.length || !meta || meta.legacy){
      await retry(() => withTO(fbCol().doc('meta2').set(info), 30000), {tries:3});
      // check: read the cloud's list back and make sure it is the one just saved
      const back = await retry(() => withTO(fbCol().doc('meta2').get({source:'server'}), 30000), {tries:3});
      if (!back.exists || back.data().at !== at || Object.keys(back.data().parts || {}).length !== PARTS.length) throw {code:'verify'};
    }
    for (const {k} of todo){ const o = old[k]; if (o && o.ver) for (let i = 0; i < (o.n || 0); i++) fbCol().doc(`p_${k}_${o.ver}_${i}`).delete().catch(Err.quiet); }
    fbMeta0 = todo.length || !meta || meta.legacy ? info : meta;
    fbS.last = at; saveFb(); fbDirty = false; store('kccFbDirty', false); clearTimeout(fbTimer);
    await saveSyncBase(d0); failClear('cloud'); fbRetryN = 0; clearTimeout(fbRetryT);
    fbMsg(todo.length ? `Saved to cloud ✓ (sent only what changed: ${todo.length} of ${PARTS.length} parts)` : 'Cloud is up to date ✓');
    $('hBackup') && !$('p-home').classList.contains('hide') && renderHome(); $('bkToast').classList.add('hide');
    return true;
  } catch(e) {
    if (e && e.code === 'offline'){ fbMsg(e.userMsg); return false; }
    fbMsg(fbErr(e), true); failRec('cloud', fbErr(e)); fbRetryLater(e); return false;
  }
  finally { fbBusy = false; fillFbUI(); }
}
// read one part (all its pieces) from the cloud
async function fbReadPart(k, p){
  let body = '';
  for (let i = 0; i < p.n; i++){ const d = await retry(() => withTO(fbCol().doc(`p_${k}_${p.ver}_${i}`).get(), 90000), {tries:3}); if (!d.exists) throw {code:'incomplete'}; body += d.data().d; }
  return JSON.parse(p.z ? await gunz(body) : body);
}
async function fbPullLegacy(meta){
  let body = '';
  for (let i = 0; i < meta.n; i++){ fbMsg(`Reading the cloud copy… ${meta.n > 1 ? `part ${i + 1} of ${meta.n}` : ''}`); const d = await retry(() => withTO(fbCol().doc(`${meta.ver}_${i}`).get(), 90000), {tries:3}); if (!d.exists) throw {code:'incomplete'}; body += d.data().d; }
  return JSON.parse(meta.z ? await gunz(body) : body);
}
// read the cloud copy. onlyDiff: only the parts that differ from this phone. check: also compare every part with its fingerprint.
async function fbReadCloud(meta, onlyDiff, check){
  const read = new Set(), bad = [];
  if (meta.legacy){ const v = Valid.backup(await fbPullLegacy(meta)); if (!v.ok) throw {code:'incomplete'}; PARTS.forEach(k => read.add(k)); return {j:v.j, read, bad, valid:v}; }
  const all = meta.parts || {}, loc = onlyDiff ? partsOf(allData()) : null;
  const keys = Object.keys(all).filter(k => !onlyDiff || hashStr(partJson(loc[k])) !== all[k].h);
  const j = {app:'kcc-test-maker', v:3, bank:[], saved:meta.at};
  for (let t = 0; t < keys.length; t++){
    const k = keys[t]; fbMsg(`${check ? 'Checking' : 'Reading'} the cloud copy… ${PART_NAME[k] || 'question bank'} (${t + 1} of ${keys.length})`);
    let v;
    try { v = await fbReadPart(k, all[k]); } catch(e) { if (check && e && e.code === 'incomplete'){ bad.push(k); continue; } throw e; }
    if (check && all[k].h && hashStr(partJson(v)) !== all[k].h) bad.push(k);
    read.add(k);
    if (k[0] === 'b' && k.length === 2){ if (Array.isArray(v)) j.bank = j.bank.concat(v); }
    else if (k === 'set') j.settings = v; else if (k === 'stu') j.students = v; else if (k === 'res') j.results = v; else if (k === 'plan') j.plan = v; else if (k === 'pap') j.papers = v;
    else if (k === 'misc' && v){ j.notes = v.notes; j.arch = v.arch; j.libs = v.libs; }
  }
  const val = Valid.backup(j, {cloud:true});   // the cloud copy gets the same safety check as a file
  if (val.ok) Object.assign(j, val.j);
  if (val.ok && !val.clean) Err.log(val.text, 'cloud copy check');
  return {j, read, bad, valid:val};
}
// onlyDiff: read only the parts that are different from this phone; changes from both phones are combined item by item (see syncApply)
async function fbPull(meta, quiet, onlyDiff){
  meta = meta || await fbMeta(); if (!meta) { fbMsg('There is nothing in the cloud yet.'); return ''; }
  const {j, read} = await fbReadCloud(meta, onlyDiff);
  const got = await syncApply(j, read, meta);
  fbS.last = Math.max(fbS.last || 0, meta.at); saveFb();
  if (!quiet){ fillSetup(); const on = document.querySelector('#nav button.on'); if (on && on.dataset.p !== 'setup') on.click(); else { fillMake(); fillFbUI(); } }
  else if (!$('p-home').classList.contains('hide')) renderHome();
  return got;
}
async function fbAfterLogin(){
  try {
    const meta = await fbMeta();
    if (otherNewer(meta)){ $('fbToastText').textContent = `Your cloud has data saved from another phone on ${new Date(meta.at).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'})}: ${meta.nq} questions, ${meta.ns} students, ${meta.np} papers.`; $('fbToast').classList.remove('hide'); }
    else if (!meta || meta.legacy || fbDirty) fbUpload();
  } catch(e) { fbMsg(fbErr(e), true); }
}
function fbCloudInfo(){
  const p = $('fbCloud'); if (!p) return; const m = fbMeta0;
  p.textContent = !fbUser ? '' : !m ? 'Nothing saved in the cloud yet.' : `Cloud copy: ${new Date(m.at).toLocaleString('en-IN', {day:'numeric', month:'short', year:'numeric', hour:'numeric', minute:'2-digit'})} · ${m.nq} questions · ${m.np} papers · ${m.ns} students · ${m.nr || 0} results · saved from ${m.dev === fbS.dev ? 'this phone' : 'another phone'}`;
}
function fillFbUI(){
  renderNet();
  if (!$('fbCard')) return;
  const has = !!fbS.cfg, on = !!fbUser;
  $('fbSetup').classList.toggle('hide', has && !fbCfgOpen); $('fbCfgCancel').classList.toggle('hide', !has);
  $('fbLogin').classList.toggle('hide', !has || on); $('fbCfgEdit').classList.toggle('hide', !has || on || fbCfgOpen);
  for (const id of ['fbSync','fbRestore','fbCheck','fbOut','fbOutWipe','fbAutoRow']) $(id).classList.toggle('hide', !on);
  $('fbSync').disabled = fbBusy; $('fbRestore').disabled = fbBusy; $('fbCheck').disabled = fbBusy; $('fbAuto').checked = fbS.auto !== false;
  const st = $('fbState'); st.textContent = '';
  if (!has) st.textContent = 'Step 1: paste the Firebase config and tap Save config.';
  else if (!on) st.textContent = 'Step 2: log in with your Google ID.';
  else { st.append(el('span', '☁ Cloud backup is ON', 'cloudok'), document.createTextNode(` · ${fbUser.email || fbUser.displayName || ''}`)); try { const t = fbUser.metadata && fbUser.metadata.lastSignInTime; if (t) st.append(el('div', 'Logged in on this phone since ' + new Date(t).toLocaleString('en-IN', {day:'numeric', month:'short', year:'numeric', hour:'numeric', minute:'2-digit'}), 'hint')); } catch(e) {} if (fbS.last) st.append(el('div', `Last saved from this phone: ${new Date(fbS.last).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'})}${fbDirty ? ' · new changes waiting' : ''}`, 'hint')); }
  fbCloudInfo(); try { dsRender(); } catch(e) {}
}
$('fbCfgSave').onclick = () => {
  const c = parseFbCfg($('fbCfg').value);
  if (!c) return fbMsg('That is not a Firebase config. It must have apiKey, projectId and appId. Copy the whole “firebaseConfig” block.', true);
  const changed = !fbS.cfg || fbS.cfg.projectId !== c.projectId || fbS.cfg.apiKey !== c.apiKey;
  fbS.cfg = c; saveFb(); fbCfgOpen = false; $('fbCfg').value = '';
  if (changed && window.firebase && firebase.apps.length){ fillFbUI(); return fbMsg('Config saved. Close the app fully and open it again to use the new project.'); }
  fbMsg(`Config saved (project “${c.projectId}”). Loading…`); fillFbUI();
  fbInit().then(() => fbMsg(fbUser ? '' : 'Ready. Now tap “Log in with Google”.')).catch(e => fbMsg(fbErr(e), true));
};
$('fbCfgEdit').onclick = () => { fbCfgOpen = true; fillFbUI(); $('fbCfg').focus(); };
$('fbCfgCancel').onclick = () => { fbCfgOpen = false; fillFbUI(); };
$('fbLogin').onclick = async () => {
  fbMsg('Opening Google login…');
  try {
    if (!Net.online && !(await Net.check())) Net.need('Logging in with Google');
    await fbInit(); const pv = new firebase.auth.GoogleAuthProvider(); pv.setCustomParameters({prompt:'select_account'});
    try { await firebase.auth().signInWithPopup(pv); }
    catch(e) { if (/popup-blocked|operation-not-supported|web-storage/.test(e.code || '')) await firebase.auth().signInWithRedirect(pv); else throw e; }
    fbMsg('Logged in ✓');
  } catch(e) { fbMsg(fbErr(e), true); }
};
$('fbSync').onclick = () => fbUpload();
$('fbRestore').onclick = async () => {
  if (fbBusy) return; fbBusy = true; fillFbUI();
  try {
    if (!Net.online && !(await Net.check())) Net.need('Reading the cloud copy');
    const meta = await fbMeta(); if (!meta){ fbMsg('There is nothing in the cloud yet.'); return; }
    const {j, read, bad} = await fbReadCloud(meta, false, true); fbMsg('');
    const check = bad.length ? {ok:false, text:`⚠️ ${bad.length} part(s) of the cloud copy are damaged or incomplete (${bad.map(k => PART_NAME[k] || 'question bank').join(', ')}). Use “Combine” only, or save to cloud again from the other phone.`} : {ok:true, text:'✅ Cloud copy checked: every part is complete and matches its fingerprint.'};
    restorePreview(j, 'cloud', {when:meta.at, check}, async () => {
      fbBusy = true; try { const got = await syncApply(j, read, meta); fbS.last = Math.max(fbS.last || 0, meta.at); saveFb(); fillSetup(); fbMsg(`Done. From the cloud: ${got}.`); fbBusy = false; await fbUpload(); return got; } finally { fbBusy = false; fillFbUI(); }
    });
  } catch(e) { fbMsg(fbErr(e), true); }
  finally { fbBusy = false; fillFbUI(); }
};
$('fbCheck').onclick = async () => {
  if (fbBusy) return; fbBusy = true; fillFbUI();
  try {
    if (!Net.online && !(await Net.check())) Net.need('Reading the cloud copy');
    const meta = await fbMeta(); if (!meta){ fbMsg('There is nothing in the cloud yet.'); return; }
    const {j, bad} = await fbReadCloud(meta, false, true), c = COUNT_OF(j);
    if (bad.length){ fbMsg(`⚠️ Cloud copy has a problem: ${bad.map(k => PART_NAME[k] || 'question bank').join(', ')} could not be read correctly. Tap “Save to cloud now” to save a fresh copy.`, true); failRec('cloud', 'The cloud copy is damaged. Save to cloud again.'); }
    else fbMsg(`✅ Cloud copy checked (${new Date(meta.at).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'})}): all ${Object.keys(meta.parts || {}).length || 1} parts complete — ${c.q} questions, ${c.s} students, ${c.r} results, ${c.p} papers.`);
  } catch(e) { fbMsg(fbErr(e), true); }
  finally { fbBusy = false; fillFbUI(); }
};
$('fbOut').onclick = async () => {
  const b = $('fbOut'); if (!UI.sure(b, 'Tap again to log out')) return;
  if (fbDirty) await fbUpload();
  await devForget();
  try { await firebase.auth().signOut(); } catch(e) {}
  fbUser = null; fbMeta0 = null; fillFbUI(); renderDevs(); fbMsg('Logged out. Data stays on this phone' + (lockCfg ? ' (encrypted with your PIN)' : '') + '; cloud saving is stopped. To remove it too, log in again and use “Log out & erase this phone”.');
};
$('fbAuto').onchange = () => { fbS.auto = $('fbAuto').checked; saveFb(); if (fbS.auto && fbDirty) fbMark(); };
$('fbToastGo').onclick = async () => {
  $('fbToast').classList.add('hide'); if (fbBusy) return; fbBusy = true;
  try { const got = await fbPull(fbMeta0, false); fbBusy = false; status(`Cloud data brought to this phone: ${got}.`); fbMsg(`From the cloud: ${got} added.`); await fbUpload(); }
  catch(e) { fbMsg(fbErr(e), true); go('setup'); }
  finally { fbBusy = false; fillFbUI(); }
};
$('fbToastLater').onclick = () => $('fbToast').classList.add('hide');
document.addEventListener('visibilitychange', () => { if (document.hidden && fbUser && fbDirty && fbS.auto !== false) fbUpload(); });
// (back online → cloud save: see Net.on above)
window.__kcc.fb = {parseFbCfg, gz, gunz, mergeBackup, get state(){ return fbS; }};

/* ---------- TWO PHONES: item-by-item sync with conflict handling ----------
   After every cloud save the phone remembers a fingerprint of each item (question, student, result, paper, planner entry…) — the "base".
   When the other phone has saved something newer, each item is compared three ways (base / this phone / cloud):
   changed on one phone only → that change is taken; deleted on one phone only → deleted; changed on BOTH phones →
   the later change is kept and the other version is listed under "Sync conflicts", where one tap brings it back. */
const LOCAL_SET = new Set(['lastBackup', 'bkSnooze', 'recLink', 'setupDone', 'bkNotify']);   // settings that belong to one phone only
const itemH = v => hashStr(JSON.stringify(v === undefined ? null : v));
// every kind of data that syncs item by item comes from the data register (Store.define(…, {sync:…})), plus settings
function collList(){
  const L = Store.names().map(Store.info).filter(o => o.sync).map(o => ({path:o.name, part:o.sync.part, arr:!!o.sync.arr, id:o.sync.id, get:o.get, set:o.set, save:() => Store.save(o.name)}));
  L.push({path:'settings', part:'set', get:() => S, set:v => { for (const k of Object.keys(S)) if (!(k in v)) delete S[k]; Object.assign(S, v); }, save:() => saveS(), skip:k => LOCAL_SET.has(k)});
  return L;
}
// planner: each list (timetable, homework, reminders, enquiries, expenses, staff…) and each map (attendance, syllabus) is its own collection
function planColls(remPlan){
  const keys = new Set([...Object.keys(plan || {}), ...Object.keys(remPlan || {})]), out = [];
  const flat = {path:'plan', part:'plan', get:() => { const o = {}; for (const k in plan) if (!(plan[k] && typeof plan[k] === 'object')) o[k] = plan[k]; return o; }, set:v => { for (const k in v) plan[k] = v[k]; for (const k in plan) if (!(plan[k] && typeof plan[k] === 'object') && !(k in v)) delete plan[k]; }, save:() => savePlan()};
  out.push(flat);
  for (const k of keys){
    const sample = (plan && plan[k] !== undefined) ? plan[k] : remPlan[k];
    if (Array.isArray(sample)) out.push({path:'plan.' + k, part:'plan', arr:true, id:'id', get:() => plan[k] || [], set:v => { plan[k] = v; }, save:() => savePlan()});
    else if (sample && typeof sample === 'object') out.push({path:'plan.' + k, part:'plan', get:() => plan[k] || {}, set:v => { plan[k] = v; }, save:() => savePlan()});
  }
  return out;
}
const keyOfItem = (c, x) => x == null ? null : c.arr ? x[c.id] : null;
function asMap(c, v){ const m = new Map(); if (c.arr){ (Array.isArray(v) ? v : []).forEach(x => { const k = keyOfItem(c, x); if (k != null) m.set(String(k), x); }); } else if (v && typeof v === 'object') for (const k of Object.keys(v)) { if (!(c.skip && c.skip(k))) m.set(k, v[k]); } return m; }
function syncBaseOf(d){
  const b = {};
  const put = (c, v) => { const m = asMap(c, v), h = {}; m.forEach((x, k) => { h[k] = itemH(x); }); b[c.path] = h; };
  collList().forEach(c => put(c, d[c.path]));
  const p = d.plan || {}; const fl = {}; for (const k in p) if (!(p[k] && typeof p[k] === 'object')) fl[k] = p[k];
  put({path:'plan'}, fl);
  for (const k in p){ if (Array.isArray(p[k])) put({path:'plan.' + k, arr:true, id:'id'}, p[k]); else if (p[k] && typeof p[k] === 'object') put({path:'plan.' + k}, p[k]); }
  return b;
}
async function saveSyncBase(d){ if (!fbUser) return; try { await IDB.set('syncBase', {uid:fbUser.uid, at:Date.now(), b:syncBaseOf(d)}); } catch(e) {} }
const itemLabel = (path, x, id) => { if (x == null) return id; if (path === 'bank') return String(x.q || '').replace(/\$[^$]*\$/g, '…').slice(0, 80) || id; return String(x.name || x.title || x.text || x.who || x.ses || (typeof x === 'string' ? x : id)).slice(0, 80); };
const PATH_NAME = {bank:'Question', students:'Student', results:'Test result', papers:'Paper', libs:'Library paper', arch:'Old session', notes:'Note', settings:'Setting', plan:'Planner setting'};
const pathName = p => PATH_NAME[p] || (p.startsWith('plan.') ? 'Planner (' + p.slice(5) + ')' : p);
// three-way merge of one collection. Returns {out (array|object), changed, conf:[…]}
function merge3(c, baseH, locV, remV, remoteWins, inScope){
  const L = asMap(c, locV), R = asMap(c, remV), ids = new Set([...L.keys(), ...R.keys(), ...Object.keys(baseH || {})]);
  const res = new Map(), conf = []; let changed = false;
  for (const id of ids){
    if (inScope && !inScope(id)){ if (L.has(id)) res.set(id, L.get(id)); continue; }
    const l = L.get(id), r = R.get(id), hl = l === undefined ? null : itemH(l), hr = r === undefined ? null : itemH(r);
    if (hl === hr){ if (l !== undefined) res.set(id, l); continue; }
    if (!baseH){ res.set(id, l !== undefined ? l : r); if (l === undefined) changed = true; continue; }   // first sync on this phone: keep everything, this phone's version first
    const hb = baseH[id] ?? null, lc = hl !== hb, rc = hr !== hb;
    if (lc && !rc){ if (l !== undefined) res.set(id, l); continue; }
    if (!lc && rc){ if (r !== undefined) res.set(id, r); changed = true; continue; }
    // changed on both phones
    let keep, other, from;
    if (l === undefined || r === undefined){ keep = l !== undefined ? l : r; other = null; from = l !== undefined ? 'this phone' : 'other phone'; }   // edited on one, deleted on the other: keep the edited one
    else { keep = remoteWins ? r : l; other = remoteWins ? l : r; from = remoteWins ? 'other phone' : 'this phone'; }
    res.set(id, keep); if (keep !== l) changed = true;
    conf.push({path:c.path, id, from, other, label:itemLabel(c.path, keep, id), deleted:l === undefined || r === undefined, at:Date.now()});
  }
  let out;
  if (c.arr){ const seen = new Set(); out = []; (Array.isArray(locV) ? locV : []).forEach(x => { const k = String(keyOfItem(c, x)); if (res.has(k) && !seen.has(k)){ out.push(res.get(k)); seen.add(k); } });
    const extra = []; res.forEach((x, k) => { if (!seen.has(k)) extra.push(x); }); out = c.path === 'bank' ? extra.concat(out) : out.concat(extra); }
  else { out = {}; res.forEach((x, k) => { out[k] = x; }); if (c.skip && locV) for (const k of Object.keys(locV)) if (c.skip(k)) out[k] = locV[k]; }
  return {out, changed, conf};
}
async function syncApply(j, read, meta){
  if (!j) return '';
  if (viewArch) exitArch();
  await makeSnap('before').catch(Err.quiet);
  let base = null; try { const sb = await IDB.get('syncBase'); if (sb && sb.uid === (fbUser && fbUser.uid)) base = sb.b; } catch(e) {}
  const editAt = +(load('kccEditAt', 0) || 0), remoteWins = !fbDirty || (meta && meta.at || 0) > editAt;
  const conf = [], counts = {}; let nAdd = 0;
  const has = p => read.has(p);
  const bankScope = id => read.has(bankPiece(id));
  const remOf = j;
  const colls = collList().concat(planColls(j.plan || {}));
  for (const c of colls){
    if (c.path === 'bank'){ if (![...read].some(k => k[0] === 'b' && k.length === 2)) continue; }
    else if (!has(c.part)) continue;
    let remV;
    if (c.path.startsWith('plan')){ if (!j.plan) continue; remV = c.path === 'plan' ? (() => { const o = {}; for (const k in j.plan) if (!(j.plan[k] && typeof j.plan[k] === 'object')) o[k] = j.plan[k]; return o; })() : j.plan[c.path.slice(5)]; }
    else remV = remOf[c.path];
    if (remV === undefined || remV === null) continue;
    const before = asMap(c, c.get()).size;
    const r = merge3(c, base && base[c.path], c.get(), remV, remoteWins, c.path === 'bank' ? bankScope : null);
    if (r.changed){ c.set(r.out); c.save(); const d = asMap(c, r.out).size - before; if (d > 0) nAdd += d; counts[c.path] = true; }
    conf.push(...r.conf);
  }
  if (j.settings && has('set')){ try { applySubject(); fillSetup(); } catch(e) {} }
  if (conf.length) await conflictsAdd(conf);
  const n = Object.keys(counts).length;
  return n ? `changes from the other phone taken in (${nAdd > 0 ? nAdd + ' new items' : 'edits'})` + (conf.length ? `; ${conf.length} item${conf.length > 1 ? 's were' : ' was'} changed on both phones — see “Sync conflicts”` : '') : (conf.length ? `${conf.length} sync conflict(s) — see “Sync conflicts”` : 'nothing new');
}
// ---- Sync conflicts list (in Settings → Cloud backup) ----
let conflicts = [];
async function conflictsLoad(){ try { conflicts = (await IDB.get('conflicts')) || []; } catch(e) { conflicts = []; } renderConflicts(); }
async function conflictsAdd(list){ conflicts = list.concat(conflicts).slice(0, 60); await IDB.set('conflicts', conflicts).catch(Err.quiet); renderConflicts(); }
function collByPath(path){ return collList().concat(planColls({})).find(c => c.path === path) || (path.startsWith('plan.') ? {path, arr:Array.isArray(plan[path.slice(5)]), id:'id', get:() => plan[path.slice(5)], set:v => { plan[path.slice(5)] = v; }, save:() => savePlan()} : null); }
function renderConflicts(){
  const box = $('cfList'); if (!box) return; $('cfBox').classList.toggle('hide', !conflicts.length); box.textContent = '';
  conflicts.forEach((x, i) => box.append(UI.item({
    title:`${pathName(x.path)}: ${x.label}`,
    tag:`${new Date(x.at).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'})} · kept the version from ${x.from}${x.deleted ? ' (the other phone had deleted it)' : ''}`,
    buttons:[UI.btn(x.deleted ? 'Delete it after all' : 'Use the other version', 'small', () => conflictSwap(i), 'sync conflict'),
      UI.btn('Keep as it is', 'small', async () => { conflicts.splice(i, 1); await IDB.set('conflicts', conflicts); renderConflicts(); }, 'sync conflict')]})));
}
async function conflictSwap(i){
  const x = conflicts[i], c = collByPath(x.path); if (!c) return;
  if (viewArch) exitArch();
  const v = c.get(), now = c.arr ? (v || []).find(y => String(y[c.id]) === x.id) : (v || {})[x.id];
  if (c.arr){ let a = (v || []).filter(y => String(y[c.id]) !== x.id); if (x.other != null) a = c.path === 'bank' ? [x.other].concat(a) : a.concat([x.other]); c.set(a); }
  else { const o = Object.assign({}, v); if (x.other == null) delete o[x.id]; else o[x.id] = x.other; c.set(o); }
  c.save();
  if (x.deleted){ conflicts.splice(i, 1); } else { x.other = now === undefined ? null : now; x.from = x.from === 'this phone' ? 'other phone' : 'this phone'; x.label = itemLabel(x.path, c.arr ? (c.get() || []).find(y => String(y[c.id]) === x.id) : c.get()[x.id], x.id); }
  await IDB.set('conflicts', conflicts).catch(Err.quiet); renderConflicts(); fbMsg('Done. The change will go to the cloud with the next save.');
}

/* ---------- RESTORE PREVIEW: every restore (backup file, cloud, automatic copy) first shows what it holds and what will change ---------- */
const COUNT_OF = d => ({q:(d.bank || []).length, s:(d.students || []).length, r:(d.results || []).length, p:(d.papers || []).length, l:(d.libs || []).length, a:(d.arch || []).length, pl:['tt','hw','rem','enq','exp','staff'].reduce((t, k) => t + ((d.plan && Array.isArray(d.plan[k])) ? d.plan[k].length : 0), 0), at:d.plan && d.plan.att ? Object.keys(d.plan.att).length : 0});
const COUNT_NAME = {q:'Questions', s:'Students', r:'Test results', p:'Papers', l:'Library papers', a:'Old sessions', pl:'Planner / office entries', at:'Attendance days'};
function previewDiff(j){
  const phone = allData();
  const idsOf = (a, k = 'id') => new Set((a || []).map(x => x && x[k]).filter(v => v != null));
  const cnt = (bk, ph, k) => { const B = idsOf(bk, k), P = idsOf(ph, k); let add = 0, gone = 0; B.forEach(i => { if (!P.has(i)) add++; }); P.forEach(i => { if (!B.has(i)) gone++; }); return {add, gone}; };
  const haveT = new Set((phone.bank || []).map(q => norm(q.q)));
  const qAdd = (j.bank || []).filter(q => q && q.id && !idsOf(phone.bank).has(q.id) && !haveT.has(norm(q.q))).length;
  return {phone:COUNT_OF(phone), file:COUNT_OF(j), q:{add:qAdd, gone:cnt(j.bank, phone.bank).gone}, s:cnt(j.students, phone.students), r:cnt(j.results, phone.results), p:cnt(j.papers, phone.papers)};
}
const closeRp = () => UI.closeDialog();
// src: 'file' | 'cloud' | 'snap'; info: {when, check:{ok, text}, locked}
function restorePreview(j, src, info, onMerge){
  const d = previewDiff(j), body = UI.dialog([]);
  const srcName = src === 'cloud' ? 'Cloud copy' : src === 'snap' ? 'Automatic copy' : 'Backup file';
  body.append(el('h2', `${srcName} — check before restoring`));
  if (info && info.check) body.append(el('p', info.check.text, info.check.ok ? 'status' : 'status err'));
  if (info && info.when) body.append(el('p', `Made on ${new Date(info.when).toLocaleString('en-IN', {weekday:'short', day:'numeric', month:'short', year:'numeric', hour:'numeric', minute:'2-digit'})}${info.locked ? ' · password-locked file' : ''}`, 'hint'));
  const t = el('table'); t.className = 'rptab'; const hr = el('tr'); ['', 'In ' + srcName.toLowerCase(), 'On this phone now'].forEach(h => hr.append(el('th', h))); t.append(hr);
  for (const k of Object.keys(COUNT_NAME)){ if (!d.file[k] && !d.phone[k]) continue; const r = el('tr'); r.append(el('td', COUNT_NAME[k]), el('td', String(d.file[k])), el('td', String(d.phone[k]))); if (d.file[k] < d.phone[k]) r.className = 'less'; t.append(r); }
  body.append(t);
  const addTxt = [d.q.add && `${d.q.add} questions`, d.s.add && `${d.s.add} students`, d.r.add && `${d.r.add} results`, d.p.add && `${d.p.add} papers`].filter(Boolean).join(', ');
  const goneTxt = [d.q.gone && `${d.q.gone} questions`, d.s.gone && `${d.s.gone} students`, d.r.gone && `${d.r.gone} results`, d.p.gone && `${d.p.gone} papers`].filter(Boolean).join(', ');
  const box = el('div'); box.style.cssText = 'display:grid;gap:10px;margin-top:12px';
  const m1 = el('div', null, 'rpopt'); m1.append(el('b', src === 'cloud' ? '1. Combine (safe)' : '1. Add only what is missing (safe)'), el('p', src === 'cloud' ? 'Changes from the cloud and this phone are combined item by item. Nothing on this phone is lost; items changed on both phones are listed under “Sync conflicts”.' : (addTxt ? `Adds ${addTxt}. Nothing on this phone is changed or deleted.` : 'Everything in it is already on this phone — nothing would be added.'), 'hint'));
  const b1 = el('button', src === 'cloud' ? 'Combine' : 'Add missing items', 'main'); m1.append(b1);
  const m2 = el('div', null, 'rpopt'); m2.append(el('b', '2. Full restore (replace everything)'), el('p', `This phone will become exactly like the ${srcName.toLowerCase()}.` + (goneTxt ? ` ⚠️ ${goneTxt} now on this phone are NOT in it and will be removed.` : '') + ' A copy of what you have now is kept first (Automatic backup → “Before a big change”)' + (fbUser ? ', and the cloud copy is replaced at the next save.' : '.'), 'hint'));
  const b2 = el('button', 'Full restore'); m2.append(b2);
  const b3 = el('button', 'Cancel', 'small');
  box.append(m1, m2, b3); body.append(box);
  const st = el('p', '', 'status'); body.append(st);
  const busy = on => { [b1, b2, b3].forEach(b => b.disabled = on); };
  b3.onclick = () => closeRp();
  b1.onclick = async () => { busy(true); st.textContent = 'Working…'; try { const msg = await onMerge(); closeRp(); return msg; } catch(e) { UI.msg(st, 'Could not restore: ' + Err.show('restore (add missing)', e), true); busy(false); } };
  b2.onclick = async () => {
    if (!UI.sure(b2, goneTxt ? `Tap again: remove ${goneTxt} and replace everything` : 'Tap again to replace everything')){ b2.classList.add('main'); return; }
    busy(true); st.textContent = 'Restoring…';
    try { await fullRestore(j); closeRp(); status(`Full restore done ✓ The app now holds exactly the ${srcName.toLowerCase()}. Clicked by mistake? Tap “Undo full restore”.`); }
    catch(e) { UI.msg(st, 'Could not restore: ' + Err.show('full restore', e), true); busy(false); }
  };
}
async function fullRestore(j, isUndo){
  if (!j || !Array.isArray(j.bank)) throw new Error('not a backup');
  if (viewArch) exitArch();
  const sx = await makeSnap('before', true).catch(Err.quiet);
  if (!isUndo){ undoMem = sx ? null : JSON.stringify(allData()); store('kccUndo', {at:Date.now(), snap:sx ? sx.id : null}); }
  for (const n of Store.names()){   // every registered kind of data is replaced by the backup's copy
    const o = Store.info(n), d = o.def(), v = j[n];
    Store.set(n, v == null || typeof v !== typeof d || Array.isArray(v) !== Array.isArray(d) ? d : Array.isArray(d) ? v : Object.assign(d, v));
  }
  migrateFolders(bank);
  if (j.settings){ const keep = {}; LOCAL_SET.forEach(k => { if (k in S) keep[k] = S[k]; }); S = Object.assign(S, j.settings, keep); applySubject(); }
  saveS(); await Store.saveAll();
  try { fillSetup(); fillMake(); renderSnaps(); renderHome(); } catch(e) {}
  if (isUndo) undoClear(); else undoBar();
}
/* ---------- UNDO FULL RESTORE: for 24 hours after a full restore, one tap brings back the data exactly as it was just before it.
   Uses the automatic copy made before the restore (Automatic backup → “Before a big change”); if the phone could not make one,
   the old data is kept in memory until the app is closed. ---------- */
let undoMem = null;
function undoInfo(){
  const u = load('kccUndo', null);
  if (!u || Date.now() - u.at > 864e5) return null;
  if (undoMem || (u.snap && snaps.some(x => x.id === u.snap))) return u;
  return null;
}
function undoClear(){ undoMem = null; try { localStorage.removeItem('kccUndo'); } catch(e) {} const b = $('undoBar'); if (b) b.remove(); }
async function undoRestore(){
  const u = load('kccUndo', null); let txt = undoMem;
  if (!txt && u && u.snap){ const x = snaps.find(y => y.id === u.snap); if (x) txt = await snapRead(x); }
  if (!txt) throw new Error('The copy from before the restore is no longer on this phone. Look in Settings → Automatic backup.');
  const v = Valid.backup(JSON.parse(txt)); if (!v.ok) throw new Error(v.text);
  await fullRestore(v.j, true);
}
function undoBar(){
  const u = undoInfo(); let bar = $('undoBar');
  if (!u){ if (bar) bar.remove(); return; }
  if (!bar){ bar = el('div', null, 'card'); bar.id = 'undoBar'; bar.setAttribute('role', 'alert'); bar.style.cssText = 'position:fixed;left:8px;right:8px;bottom:78px;z-index:900;margin:0;border:2px solid #D6A83E;box-shadow:0 6px 22px rgba(0,0,0,.28);max-width:560px;margin-inline:auto'; document.body.append(bar); }
  bar.textContent = '';
  bar.append(el('b', `↩ Full restore done (${new Date(u.at).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'})})`),
    el('p', 'Tapped by mistake? “Undo full restore” brings back all your data exactly as it was just before it (questions, students, results, papers, fees…). Changes made after the restore are lost. Undo is offered for 24 hours.', 'hint'));
  const b = el('div', null, 'bar'), ub = el('button', 'Undo full restore', 'main'), kb = el('button', 'Keep the restore', 'small'), st = el('p', '', 'status');
  ub.onclick = async () => {
    if (!UI.sure(ub, 'Tap again to undo')) return;
    ub.disabled = kb.disabled = true; st.textContent = 'Bringing your data back…';
    try { await undoRestore(); status('Undo done ✓ Your data is back exactly as it was before the full restore.'); }
    catch(e) { ub.disabled = kb.disabled = false; st.textContent = '❌ Could not undo: ' + Err.show('undo full restore', e); st.classList.add('err'); }
  };
  kb.onclick = () => { if (!UI.sure(kb, 'Tap again — undo will no longer be offered')) return; undoClear(); status('Kept. The copy from before the restore is still in Settings → Automatic backup for a few days.'); };
  b.append(ub, kb); bar.append(b, st);
}
setTimeout(undoBar, 4000); setTimeout(undoBar, 12000);   // after the app starts (automatic copies are loaded by then)

/* ---------- BACKUP VALIDATION: every backup file, automatic copy and cloud copy is checked before it is used ----------
   - must be a KCC Teacher Pro backup with the right shape (lists are lists, items are records with a proper id)
   - damaged / unknown items are left out (and counted); duplicates by id are kept once
   - text is cleaned (invisible control characters removed, very long text cut); dangerous keys (__proto__…) dropped
   - pictures must be real pictures (data:image/…); anything else that looks like a link or code is removed
   - a cloud address (Firebase config) inside a file is accepted only if it looks like a real Firebase project */
const Valid = (() => {
  const BADK = new Set(['__proto__', 'constructor', 'prototype']);
  const ID_RE = /^[\w.:@+-]{1,100}$/;
  const LIMIT = {bank:100000, papers:20000, students:20000, results:50000, arch:200, libs:5000};
  const CLS_OK = new Set(['IX', 'X', 'XI', 'XII', '']);
  function deep(v, depth, rep){
    if (depth > 14){ rep.fixed++; return null; }
    if (v === null || typeof v === 'boolean') return v;
    if (typeof v === 'number') return Number.isFinite(v) ? v : (rep.fixed++, null);
    if (typeof v === 'string'){
      if (v.length > 4e6){ rep.fixed++; return ''; }
      if (/^\s*(javascript|vbscript|data:text\/html|data:application\/(x-)?javascript)/i.test(v)){ rep.unsafe++; return ''; }
      if (v.startsWith('data:') && !IMG_RE.test(v) && !/^data:application\/pdf;base64,[A-Za-z0-9+/]+=*$/.test(v)){ rep.unsafe++; return ''; }
      return v.length < 200 && !/[\u0000-\u001F\u007F]/.test(v) ? v : v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
    }
    if (Array.isArray(v)) return v.length > 300000 ? (rep.fixed++, []) : v.map(x => deep(x, depth + 1, rep));
    if (typeof v === 'object'){
      const o = {};
      for (const k of Object.keys(v)){ if (BADK.has(k) || k.length > 200){ rep.unsafe++; continue; } o[k] = deep(v[k], depth + 1, rep); }
      return o;
    }
    rep.fixed++; return null;
  }
  const isRec = x => x && typeof x === 'object' && !Array.isArray(x);
  function list(name, v, idKey, rep, check){
    if (v == null) return undefined;
    if (!Array.isArray(v)){ rep.bad.push(name); return []; }
    const seen = new Set(), out = [];
    for (const x of v.slice(0, LIMIT[name] || 100000)){
      const id = isRec(x) ? x[idKey] : null;
      if (!isRec(x) || id == null || !ID_RE.test(String(id)) || seen.has(String(id)) || (check && !check(x))){ rep.drop[name] = (rep.drop[name] || 0) + 1; continue; }
      seen.add(String(id)); out.push(x);
    }
    if (v.length > (LIMIT[name] || 100000)) rep.drop[name] = (rep.drop[name] || 0) + v.length - LIMIT[name];
    return out;
  }
  // one question: text must be there; options / answer index / marks must make sense
  function question(q, rep){
    if (!isRec(q) || typeof q.q !== 'string' || !q.q.trim()) return false;
    q.q = cleanText(q.q, 20000);
    for (const k of ['answer', 'solution', 'ch', 'tp', 'src', 'fd', 'yr', 'diff']) if (q[k] != null) q[k] = cleanText(q[k], 20000);
    if (q.options != null){ if (!Array.isArray(q.options)) delete q.options; else q.options = q.options.slice(0, 6).map(o => cleanText(o, 5000)); }
    if (q.correct != null && !(Number.isInteger(q.correct) && q.correct >= 0 && q.correct < 6)) delete q.correct;
    if (q.marks != null && !(typeof q.marks === 'number' && q.marks >= 0 && q.marks <= 100)) q.marks = 1;
    if (q.cls != null && !CLS_OK.has(q.cls)) q.cls = 'X';
    if (q.img != null && !(isRec(q.img) && IMG_RE.test(q.img.data || ''))){ delete q.img; if (rep) rep.unsafe++; }
    return true;
  }
  function student(s, rep){
    if (!isRec(s) || typeof s.name !== 'string' || !s.name.trim()) return false;
    s.name = cleanText(s.name, 200);
    for (const k of ['roll', 'broll', 'batch', 'phone', 'parent', 'note']) if (s[k] != null) s[k] = cleanText(s[k], k === 'note' ? 5000 : 100);
    if (s.cls != null && !CLS_OK.has(s.cls)) s.cls = String(s.cls).replace(/[^\w -]/g, '').slice(0, 10);
    if (s.pin != null && !/^([A-Z0-9]{6}|\d{4})$/.test(String(s.pin))) delete s.pin;
    if (s.aadhaar != null && !/^\d{12}$/.test(String(s.aadhaar))) delete s.aadhaar;
    if (s.photo != null && !IMG_RE.test(String(s.photo))){ delete s.photo; if (rep) rep.unsafe++; }
    return true;
  }
  // a Firebase config from a file or a link: only a real-looking Firebase project is accepted
  function fbConfig(c){
    if (!isRec(c)) return null;
    const apiKey = String(c.apiKey || c.k || ''), projectId = String(c.projectId || c.p || ''), appId = String(c.appId || c.a || '');
    if (!/^AIza[\w-]{30,45}$/.test(apiKey) || !/^[a-z][a-z0-9-]{4,40}$/.test(projectId) || !/^1:\d{6,15}:web:[0-9a-f]{6,40}$/.test(appId)) return null;
    const ad = String(c.authDomain || projectId + '.firebaseapp.com');
    return {apiKey, authDomain:/^[a-z0-9-]+\.(firebaseapp\.com|web\.app)$/.test(ad) ? ad : projectId + '.firebaseapp.com', projectId, storageBucket:/^[a-z0-9.-]+$/.test(c.storageBucket || '') ? c.storageBucket : '', messagingSenderId:/^\d{0,20}$/.test(c.messagingSenderId || '') ? (c.messagingSenderId || '') : '', appId};
  }
  // whole backup → {ok, j (cleaned), rep, text}
  function backup(raw, opt = {}){
    const rep = {drop:{}, bad:[], fixed:0, unsafe:0, notes:[]};
    if (!isRec(raw)) return {ok:false, rep, text:'❌ This is not a backup from this app.'};
    if (!opt.cloud && raw.app !== 'kcc-test-maker') return {ok:false, rep, text:'❌ This is not a backup from this app.'};
    const j = deep(raw, 0, rep);
    if (!opt.cloud && !Array.isArray(j.bank)) return {ok:false, rep, text:'❌ The backup has no question bank — it is damaged or not from this app.'};
    if (j.bank != null) j.bank = list('bank', j.bank, 'id', rep, q => question(q, rep));
    for (const [n, idk] of [['papers', 'id'], ['results', 'id'], ['libs', 'id'], ['arch', 'ses']]){ const r = list(n, j[n], idk, rep); if (r !== undefined) j[n] = r; }
    { const r = list('students', j.students, 'id', rep, s => student(s, rep)); if (r !== undefined) j.students = r; }
    if (j.plan != null){ if (!isRec(j.plan)){ rep.bad.push('plan'); j.plan = {}; } else for (const k of Object.keys(j.plan)) if (Array.isArray(j.plan[k])) j.plan[k] = j.plan[k].filter(x => isRec(x)); }
    if (j.notes != null && !isRec(j.notes)){ rep.bad.push('notes'); j.notes = {}; }
    if (j.settings != null){
      if (!isRec(j.settings)){ rep.bad.push('settings'); delete j.settings; }
      else {
        const S2 = j.settings;
        if (S2.logo != null && !(isRec(S2.logo) && IMG_RE.test(S2.logo.data || ''))){ delete S2.logo; rep.unsafe++; }
        for (const k of ['inst', 'line2', 'teacher', 'phone', 'brand', 'slogan', 'subject', 'title', 'instr']) if (S2[k] != null) S2[k] = cleanText(S2[k], k === 'instr' ? 5000 : 300);
        if (S2.cls != null && !CLS_OK.has(S2.cls)) S2.cls = 'X';
        delete S2.bkNotify; delete S2.setupDone;   // these belong to one phone
      }
    }
    if (j.fbCfg != null){ const c = fbConfig(j.fbCfg); if (!c){ delete j.fbCfg; rep.notes.push('The cloud address inside the file was not valid and was ignored.'); } else j.fbCfg = c; }
    const dropped = Object.entries(rep.drop).map(([k, n]) => `${n} ${k === 'bank' ? 'question' : k === 'students' ? 'student' : k === 'results' ? 'result' : k === 'papers' ? 'paper' : k}${n > 1 ? 's' : ''}`);
    const parts = [];
    if (dropped.length) parts.push(`${dropped.join(', ')} damaged and left out`);
    if (rep.bad.length) parts.push(`${rep.bad.join(', ')} had the wrong shape and ${rep.bad.length > 1 ? 'were' : 'was'} reset`);
    if (rep.unsafe) parts.push(`${rep.unsafe} unsafe item${rep.unsafe > 1 ? 's' : ''} (link / code / non-picture) removed`);
    const text = parts.length ? `⚠️ Safety check: ${parts.join('; ')}. Everything else is fine.` : '✅ Safety check passed: every item has the right shape.';
    return {ok:true, j, rep, text:text + (rep.notes.length ? ' ' + rep.notes.join(' ') : ''), clean:!parts.length};
  }
  return {backup, question, student, fbConfig, deep};
})();
/* ---------- BACKUP CHECK: every backup file has a fingerprint; after saving, the file is opened again and checked ---------- */
function sumOf(d){ const c = Object.assign({}, d); delete c.sum; return hashStr(JSON.stringify(c)); }
// check a backup file's text: opens it (password if locked) and compares the fingerprint
async function checkBackupText(txt){
  txt = String(txt || '').replace(/^\uFEFF/, '').trim();   // files saved by some phone apps start with an invisible mark
  let raw; try { raw = JSON.parse(txt); } catch(e) { return {ok:false, text:'❌ The file is damaged or incomplete (it cannot be read).'}; }
  const locked = !!(raw && raw.enc === 2);
  let j; try { j = await openBackupText(txt); } catch(e) { return {ok:false, locked, cancel:e && e.code === 'cancel', text:e && e.code === 'badpass' ? '❌ Wrong backup password.' : '❌ The file cannot be opened.'}; }
  // question files made outside the app (a plain list, or {questions:[…]}) are accepted as a question bank
  if (Array.isArray(j)) j = {app:'kcc-test-maker', bank:j};
  else if (j && !j.app && Array.isArray(j.questions)) j = {...j, app:'kcc-test-maker', bank:j.questions};
  else if (j && j.app !== 'kcc-test-maker' && Array.isArray(j.bank)) j = {...j, app:'kcc-test-maker'};   // e.g. question files labelled “KCC Teacher Pro”
  if (!j || j.app !== 'kcc-test-maker' || !Array.isArray(j.bank)) return {ok:false, locked, text:'❌ This is not a backup from this app.'};
  const sumOk = !j.sum || sumOf(j) === j.sum, hadSum = !!j.sum;
  const v = Valid.backup(j); if (!v.ok) return {ok:false, locked, text:v.text};
  j = v.j; const c = COUNT_OF(j), what = `${c.q} questions, ${c.s} students, ${c.r} results, ${c.p} papers`;
  if (!sumOk) return {ok:false, locked, j, valid:v, text:`⚠️ The file opens but its fingerprint does not match — part of it may be damaged. It holds ${what}. ${v.text}`};
  return {ok:true, locked, j, valid:v, text:`✅ File checked: complete and readable${hadSum ? ' (fingerprint matches)' : ''}. It holds ${what}. ${v.text}`};
}
// right after making a backup: read the file back and compare with what was saved
async function verifyBlob(blob, d){
  try {
    const r = await checkBackupText(await blob.text());
    if (!r.ok || !r.j || r.j.sum !== d.sum || !r.valid || !r.valid.clean || (r.j.bank || []).length !== (d.bank || []).length || (r.j.students || []).length !== (d.students || []).length) return {ok:false, text:r.ok ? 'The saved file does not match the app data.' : r.text};
    return {ok:true, text:r.text};
  } catch(e) { return {ok:false, text:'The file could not be checked: ' + Err.show('backup check', e)}; }
}

/* ---------- BACKUP FAILURE ALERTS: cloud saves, automatic copies and backup files that fail are shown at the top of the app
   (and as a phone notification if you allow it) until a later try works ---------- */
const FAIL_NAME = {cloud:'Cloud backup', snap:'Automatic copy on this phone', file:'Backup file'};
let bkFail = load('kccBkFail', {});
function failRec(kind, msg){
  const f = bkFail[kind] || {n:0, first:Date.now()}; f.n++; f.at = Date.now(); f.msg = String(msg || 'unknown problem'); bkFail[kind] = f; store('kccBkFail', bkFail); renderFail();
  if (S.bkNotify && (!f.told || Date.now() - f.told > 6 * 3600e3)){ f.told = Date.now(); store('kccBkFail', bkFail); phoneNote(`${FAIL_NAME[kind]} failed`, `${f.msg} Your data is still on this phone. Open the app to try again.`); }
}
function failClear(kind){ if (!bkFail[kind]) return; delete bkFail[kind]; store('kccBkFail', bkFail); renderFail(); }
async function phoneNote(title, body){ try { if (!('Notification' in window) || Notification.permission !== 'granted') return; const r = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (r) await r.showNotification(title, {body, icon:'icon-192.png', tag:'kcc-backup'}); else new Notification(title, {body, icon:'icon-192.png'}); } catch(e) {} }
function renderFail(){
  const bar = $('failBar'); if (!bar) return; const ks = Object.keys(bkFail).filter(k => FAIL_NAME[k]);
  bar.classList.toggle('hide', !ks.length); if (!ks.length) return;
  $('failText').textContent = '';
  ks.forEach(k => { const f = bkFail[k]; $('failText').append(el('div', `⚠️ ${FAIL_NAME[k]} failed${f.n > 1 ? ` ${f.n} times` : ''} (last: ${new Date(f.at).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'})}). ${f.msg}`)); });
  $('failText').append(el('div', 'Your data is safe on this phone.', 'hint'));
}
// cloud not saved for a long time while changes wait = also a failure
function staleCheck(){ if (fbUser && fbDirty && fbS.auto !== false && fbS.last && Date.now() - fbS.last > 2 * 864e5 && !bkFail.cloud) failRec('cloud', `Nothing has reached the cloud for ${Math.floor((Date.now() - fbS.last) / 864e5)} days, but there are new changes.`); }
setInterval(staleCheck, 30 * 60000);


$('failRetry').onclick = async () => {
  $('failBar').classList.add('hide');
  if (bkFail.snap){ await makeSnap('before', true).catch(e => failRec('snap', e && e.message || e)); }
  if (bkFail.cloud){ if (fbUser) await fbUpload(); else { go('setup'); fbMsg('Log in with Google to save to the cloud.', true); $('fbCard').scrollIntoView({block:'start'}); } }
  if (bkFail.file){ go('setup'); setTimeout(() => $('bkShare').scrollIntoView({behavior:'smooth', block:'center'}), 80); }
  renderFail();
};
$('failSee').onclick = () => { go('setup'); setTimeout(() => (bkFail.cloud ? $('fbCard') : $('snapList')).scrollIntoView({behavior:'smooth', block:'start'}), 80); };
$('failHide').onclick = () => $('failBar').classList.add('hide');
$('bkNotify').onchange = async () => {
  const on = $('bkNotify').checked;
  if (on && 'Notification' in window && Notification.permission !== 'granted'){ let p = 'denied'; try { p = await Notification.requestPermission(); } catch(e) {} if (p !== 'granted'){ $('bkNotify').checked = false; $('snapStatus').textContent = 'The phone did not allow notifications. Allow them for this site in Chrome settings, then tick again.'; return; } }
  if (on && !('Notification' in window)){ $('bkNotify').checked = false; $('snapStatus').textContent = 'This browser cannot show notifications. Failures will still show at the top of the app.'; return; }
  S.bkNotify = on; saveS(); $('snapStatus').textContent = on ? 'You will get a phone notification if a backup fails.' : 'Phone notifications for backups are off.';
};
/* ---------- SESSIONS: every phone logged in to this Google ID is listed under Cloud backup.
   From any of them you can log another phone out, or log it out and erase its data (e.g. a lost or sold phone).
   The other phone obeys the next time the app opens there with internet. ---------- */
const devCol = () => firebase.firestore().collection('users').doc(fbUser.uid).collection('dev');
function devName(){ const u = navigator.userAgent, os = /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iPhone/iPad' : /Windows/.test(u) ? 'Windows PC' : /Mac/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : 'Device', br = /Edg\//.test(u) ? 'Edge' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Chrome\//.test(u) ? 'Chrome' : /Firefox/.test(u) ? 'Firefox' : /Safari/.test(u) ? 'Safari' : 'Browser'; return `${os} · ${br}`; }
let devSeen = 0;
async function devCheck(force){
  if (!fbUser || (!force && Date.now() - devSeen < 10 * 60000)) return; devSeen = Date.now();
  try {
    const ref = devCol().doc(fbS.dev), d = await withTO(ref.get(), 20000), x = d.exists ? d.data() : null;
    if (x && x.out){
      await ref.delete().catch(Err.quiet);
      if (x.out === 'erase') return eraseThisPhone(false, 'This phone was logged out and erased from another phone.');
      try { await firebase.auth().signOut(); } catch(e) {}
      fbUser = null; fbMeta0 = null; fillFbUI(); fbMsg('This phone was logged out from another phone. Data stays here; log in again to save to the cloud.', true); return;
    }
    await withTO(ref.set({name:devName(), first:(x && x.first) || Date.now(), at:Date.now(), lock:!!lockCfg, enc:VAULT.enc}, {merge:true}), 20000);
  } catch(e) {}
}
async function renderDevs(){
  const box = $('devList'); if (!box) return; $('devBox').classList.toggle('hide', !fbUser); if (!fbUser) return;
  box.textContent = '';
  try {
    const list = (await retry(() => withTO(devCol().get(), 20000), {tries:3})).docs.map(d => ({id:d.id, ...d.data()})).sort((a, b) => (b.at || 0) - (a.at || 0));
    if (!list.length) box.append(el('p', 'No phones listed yet.', 'hint'));
    list.forEach(x => {
      const mine = x.id === fbS.dev, can = !mine && !x.out;
      box.append(UI.item({title:(mine ? 'This phone · ' : '') + (x.name || 'Phone'),
        tag:`Last used ${dsWhen(x.at)}${x.first ? ' · first used ' + new Date(x.first).toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'}) : ''} · ${x.enc ? 'PIN + encrypted' : x.lock ? 'old PIN' : 'no PIN'}${x.out ? ` · will be ${x.out === 'erase' ? 'erased' : 'logged out'} when it next opens the app online` : ''}`,
        buttons:can ? [UI.btn('Log it out', 'small', function(){ return devOut(x, 'logout', this); }), UI.btn('Log out & erase it', 'small', function(){ return devOut(x, 'erase', this); })] : []}));
    });
  } catch(e) { box.append(el('p', Err.show('phones list', e), 'status err')); }
}
async function devOut(x, how, btn){
  if (!UI.sure(btn, how === 'erase' ? 'Tap again: erase that phone' : 'Tap again to log it out')) return;
  try { await retry(() => withTO(devCol().doc(x.id).set({out:how, outAt:Date.now()}, {merge:true}), 20000), {tries:3}); fbMsg(how === 'erase' ? 'Done. That phone will be logged out and its data erased when it next opens the app with internet.' : 'Done. That phone will be logged out when it next opens the app with internet.'); renderDevs(); }
  catch(e) { fbMsg(fbErr(e), true); }
}
async function devForget(){ try { if (fbUser) await retry(() => withTO(devCol().doc(fbS.dev).delete(), 15000), {tries:3}); } catch(e) {} }
$('fbOutWipe').onclick = async () => {
  const b = $('fbOutWipe');
  if (!UI.sure(b, 'Tap again: log out and erase this phone')) return;
  b.disabled = true;
  try {
    if (fbDirty || !fbS.last){ fbMsg('Saving everything to the cloud first…'); const ok = await fbUpload(); if (!ok && !b.dataset.force){ b.dataset.force = 1; b.textContent = 'Cloud save failed — tap again to erase anyway (unsaved changes will be lost)'; fbMsg('Could not save to the cloud. Check the internet and try again.', true); return; } }
    await devForget(); fbMsg('Erasing this phone…'); await eraseThisPhone(false, 'Logged out. Everything was erased from this phone.');
  } finally { b.disabled = false; }
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) devCheck(); });
/* ---------- DATA SAFETY: protected storage, recovery link, one place to see where data is kept ---------- */
const dsWhen = t => t ? new Date(t).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'}) : '';
async function dsPersisted(){ try { return !!(navigator.storage && navigator.storage.persisted && await navigator.storage.persisted()); } catch(e) { return false; } }
async function dsAskPersist(){ try { if (navigator.storage && navigator.storage.persist) return !!(await navigator.storage.persist()); } catch(e) {} return false; }
function dsLinkUrl(){ const c = fbS.cfg; if (!c) return ''; return new URL('index.html', location.href.split('#')[0].split('?')[0]).href + '#join=' + btoa(JSON.stringify({k:c.apiKey, p:c.projectId, a:c.appId})).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_') + '&r=1'; }
async function dsRender(){
  const box = $('dsList'); if (!box) return;
  const per = await dsPersisted(), row = (ok, t, sub) => { const it = el('div', null, 'item'); it.append(el('div', (ok ? '✅ ' : '⚠️ ') + t, 'tag')); if (sub) it.append(el('div', sub, 'hint')); return it; };
  box.textContent = '';
  box.append(row(per, per ? 'Storage protected' : 'Storage not protected yet', per ? 'Chrome will not remove app data by itself when the phone is low on space. (“Delete cookies and site data” still removes it.)' : 'Tap “Protect storage”. If Chrome says no, add the app to your home screen (Install) and open it from there a few times, then tap again.'));
  box.append(row(!!(fbUser && fbS.last), fbUser ? 'Cloud backup on' : fbS.cfg ? 'Cloud: not logged in' : 'Cloud backup not set up', fbUser ? (fbS.last ? 'Last saved: ' + dsWhen(fbS.last) + (fbDirty ? ' · new changes waiting' : '') : 'Not saved yet') : 'Log in with Google in Cloud backup below.'));
  const fresh = S.lastBackup && Date.now() - S.lastBackup < 15 * 864e5;
  box.append(row(!!fresh, S.lastBackup ? 'Backup file saved ' + dsWhen(S.lastBackup) : 'No backup file saved yet', 'Use “Save backup to Google Drive / WhatsApp” below.'));
  box.append(row(VAULT.enc, VAULT.enc ? 'Data on this phone is encrypted' : 'Data on this phone is not encrypted', VAULT.enc ? 'App lock (6-digit PIN) is on.' : 'Turn on App lock (PIN) in Settings to encrypt it.'));
  box.append(row(!!bkPassMem, bkPassMem ? 'Backup files are locked with a password' : 'Backup files are not locked', bkPassMem ? '' : 'Tick “Lock backup files with a password” in Backup below.'));
  box.append(row(!!S.recLink, S.recLink ? 'Recovery link saved' : 'Recovery link not saved', S.recLink ? 'Open it if the app ever opens empty.' : 'Tap “Save my recovery link” and keep it in WhatsApp.'));
  $('dsPersist').classList.toggle('hide', per); $('dsLink').disabled = !fbS.cfg;
}
$('dsPersist').onclick = async () => { const ok = await dsAskPersist(); $('dsStatus').textContent = ok ? 'Done. Storage is protected.' : 'Chrome did not allow it yet. Install the app to your home screen, use it for a few days, then try again.'; dsRender(); };
$('dsLink').onclick = async () => {
  const url = dsLinkUrl(); if (!url) return ($('dsStatus').textContent = 'Set up Cloud backup first (paste the Firebase config).');
  const done = how => { S.recLink = Date.now(); saveS(); $('dsStatus').textContent = how; dsRender(); };
  try { if (navigator.share){ await navigator.share({title:brandTxt() + ' recovery link', text:'My ' + brandTxt() + ' app recovery link. Open it if the app ever opens empty, then log in with Google:', url}); return done('Link shared. Keep that message safe.'); } } catch(e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); return done('Link copied. Paste it in WhatsApp “Message yourself” and send.'); } catch(e) {}
  prompt('Copy this recovery link and keep it safe:', url); done('Keep the link you copied safe.');
};
// ask for protected storage on the first tap too (Chrome often allows it only after the user has used the page)
document.addEventListener('click', function dsOnce(){ document.removeEventListener('click', dsOnce, true); dsAskPersist().then(() => dsRender()); }, true);
window.addEventListener('appinstalled', () => dsAskPersist().then(() => dsRender()));
setTimeout(dsRender, 1500);
KCCAPP.mods.push("backup");
