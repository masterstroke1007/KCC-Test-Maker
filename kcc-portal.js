/* KCC Teacher Pro · module “portal” — Subjects, teachers, student portal, student PINs, online tests
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v71. */
/* ---------- SUBJECTS: chapter lists per subject (CBSE / NCERT rationalised), editable per class ---------- */
const MATHS = JSON.parse(JSON.stringify(CHAPTERS));
const SUBJ = {
  Physics:{XI:['Units and Measurements','Motion in a Straight Line','Motion in a Plane','Laws of Motion','Work, Energy and Power','System of Particles and Rotational Motion','Gravitation','Mechanical Properties of Solids','Mechanical Properties of Fluids','Thermal Properties of Matter','Thermodynamics','Kinetic Theory','Oscillations','Waves'],
    XII:['Electric Charges and Fields','Electrostatic Potential and Capacitance','Current Electricity','Moving Charges and Magnetism','Magnetism and Matter','Electromagnetic Induction','Alternating Current','Electromagnetic Waves','Ray Optics and Optical Instruments','Wave Optics','Dual Nature of Radiation and Matter','Atoms','Nuclei','Semiconductor Electronics']},
  Chemistry:{XI:['Some Basic Concepts of Chemistry','Structure of Atom','Classification of Elements and Periodicity in Properties','Chemical Bonding and Molecular Structure','Thermodynamics','Equilibrium','Redox Reactions','Organic Chemistry – Some Basic Principles and Techniques','Hydrocarbons'],
    XII:['Solutions','Electrochemistry','Chemical Kinetics','The d- and f-Block Elements','Coordination Compounds','Haloalkanes and Haloarenes','Alcohols, Phenols and Ethers','Aldehydes, Ketones and Carboxylic Acids','Amines','Biomolecules']},
  Biology:{XI:['The Living World','Biological Classification','Plant Kingdom','Animal Kingdom','Morphology of Flowering Plants','Anatomy of Flowering Plants','Structural Organisation in Animals','Cell: The Unit of Life','Biomolecules','Cell Cycle and Cell Division','Photosynthesis in Higher Plants','Respiration in Plants','Plant Growth and Development','Breathing and Exchange of Gases','Body Fluids and Circulation','Excretory Products and their Elimination','Locomotion and Movement','Neural Control and Coordination','Chemical Coordination and Integration'],
    XII:['Sexual Reproduction in Flowering Plants','Human Reproduction','Reproductive Health','Principles of Inheritance and Variation','Molecular Basis of Inheritance','Evolution','Human Health and Disease','Microbes in Human Welfare','Biotechnology: Principles and Processes','Biotechnology and its Applications','Organisms and Populations','Ecosystem','Biodiversity and Conservation']},
  Accountancy:{XI:['Introduction to Accounting','Theory Base of Accounting','Recording of Transactions – I','Recording of Transactions – II (Special Purpose Books)','Bank Reconciliation Statement','Depreciation, Provisions and Reserves','Trial Balance and Rectification of Errors','Financial Statements – I','Financial Statements – II','Incomplete Records'],
    XII:['Partnership: Basic Concepts','Goodwill: Nature and Valuation','Change in Profit Sharing Ratio','Admission of a Partner','Retirement and Death of a Partner','Dissolution of Partnership Firm','Accounting for Share Capital','Issue and Redemption of Debentures','Financial Statements of a Company','Analysis of Financial Statements','Accounting Ratios','Cash Flow Statement']},
  Economics:{XI:['Statistics: Introduction','Collection of Data','Organisation of Data','Presentation of Data','Measures of Central Tendency','Correlation','Index Numbers','Micro: Introduction','Theory of Consumer Behaviour','Production and Costs','The Theory of the Firm under Perfect Competition','Market Equilibrium'],
    XII:['Introduction to Macroeconomics','National Income Accounting','Money and Banking','Determination of Income and Employment','Government Budget and the Economy','Open Economy Macroeconomics','Indian Economy on the Eve of Independence','Indian Economy 1950–1990','Liberalisation, Privatisation and Globalisation','Human Capital Formation in India','Rural Development','Employment: Growth, Informalisation and Other Issues','Environment and Sustainable Development','Comparative Development Experiences of India and its Neighbours']}
};
SUBJ['Accountancy & Economics'] = {XI:SUBJ.Accountancy.XI.map(c => 'Acc: ' + c).concat(SUBJ.Economics.XI.map(c => 'Eco: ' + c)), XII:SUBJ.Accountancy.XII.map(c => 'Acc: ' + c).concat(SUBJ.Economics.XII.map(c => 'Eco: ' + c))};
const SUBJ_NAMES = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Accountancy', 'Economics', 'Accountancy & Economics', 'Other'];
const subjNow = () => S.subj || 'Mathematics';
const baseCh = (sub, cls) => sub === 'Mathematics' ? MATHS[cls] || [] : (SUBJ[sub] || {})[cls] || [];
function applySubject(){ const sub = subjNow(), ov = (S.chOver || {})[sub] || {}; for (const c of ['IX', 'X', 'XI', 'XII']) CHAPTERS[c] = (ov[c] && ov[c].length ? ov[c] : baseCh(sub, c)).slice(); }
function setSubject(sub){ S.subj = sub; if (sub !== 'Other') S.subject = sub; applySubject(); saveS(); }
function fillSubjUI(){ for (const id of ['sbSubj', 'tcSubj']){ const sel = $(id), keep = sel.value; if (!sel.options.length) SUBJ_NAMES.forEach(n => { const o = el('option', n); o.value = n; sel.append(o); }); sel.value = keep || subjNow(); } $('sbSubj').value = subjNow(); sbFill(); }
function sbFill(){ $('sbList').value = (CHAPTERS[$('sbCls').value] || []).join('\n'); }
$('sbSubj').onchange = () => { setSubject($('sbSubj').value); sbFill(); fillMake && fillMake(); $('sbStatus').textContent = `Subject: ${subjNow()}. Chapter lists changed.`; };
$('sbCls').onchange = sbFill;
$('sbSave').onclick = () => { const sub = subjNow(), c = $('sbCls').value, list = $('sbList').value.split('\n').map(x => x.trim()).filter(Boolean); S.chOver = S.chOver || {}; S.chOver[sub] = S.chOver[sub] || {}; S.chOver[sub][c] = list; applySubject(); saveS(); $('sbStatus').textContent = `Saved ${list.length} chapters for Class ${c}.`; };
$('sbReset').onclick = () => { const sub = subjNow(), c = $('sbCls').value; if (S.chOver && S.chOver[sub]) delete S.chOver[sub][c]; applySubject(); saveS(); sbFill(); $('sbStatus').textContent = `Class ${c} chapters reset to the CBSE list.`; };
applySubject();

/* ---------- TEACHERS: admin adds teachers (teachers/{gmail}); each teacher's cloud data is tagged with their id ---------- */
const tagT = o => Object.assign(o, {t:fbUser.uid});
const isStaff = () => fbS.role === 'admin' || fbS.role === 'teacher';
function tlistSave(){ if (!fbUser || !isStaff()) return; firebase.firestore().collection('tlist').doc(fbUser.uid).set({name:S.teacher || '', subject:subjNow(), on:true, eh:djb((fbUser.email || '').toLowerCase()), at:Date.now()}).catch(Err.quiet); }
async function fbRole(){
  const db = firebase.firestore(), em = (fbUser.email || '').toLowerCase(); let role = 'none', ti = null, info = null;
  try { const t = await withTO(db.collection('teachers').doc(em).get(), 20000); if (t.exists){ ti = t.data(); ti.name = cleanText(ti.name || '', 100); ti.subject = cleanText(ti.subject || '', 60); role = ti.on ? 'teacher' : 'off'; } } catch(e) { Err.log(e, 'teacher role'); }
  try { const i = await withTO(db.collection('site').doc('info').get(), 20000); info = i.exists ? i.data() : null; } catch(e) {}
  if (role === 'none' && (!info || !info.admin || info.admin.toLowerCase() === em)) role = 'admin';
  fbS.role = role; saveFb();
  if (role === 'teacher'){
    let ch = false;
    if (!S.joined){ S.joined = true; ch = true; if (ti.subject) setSubject(ti.subject); if (ti.name) S.teacher = ti.name;
      if (info){ const T = v => cleanText(v, 300); if (info.inst) S.inst = T(info.inst); if (info.line2 != null) S.line2 = T(info.line2); if (info.logo && !S.logo && IMG_RE.test(String(info.logo))) S.logo = {data:info.logo, w:1, h:1}; if (info.phone) S.phone = T(info.phone); if (info.slogan) S.slogan = T(info.slogan); if (info.brand) S.brand = T(info.brand); }
      if (bank.length && bank.every(q => SAMPLE.some(x => x.q === q.q)) && subjNow() !== 'Mathematics'){ bank = []; saveBank(); } }
    if (ch){ saveS(); fillSetup(); fillMake(); fillSubjUI(); }
  }
  if (isStaff()) tlistSave();
  if (role === 'admin') migrateOld();
  fillTeachersUI(); fillFbUI(); if (!$('p-papers').classList.contains('hide')) renderPortal();
}
async function migrateOld(){ // one time: tag Manoj's data from before teachers existed
  if (fbS.migr2) return; const db = firebase.firestore(), T = fbUser.uid;
  try {
    for (const d of (await withTO(db.collection('pub').get(), 30000)).docs) if (!d.data().t) await d.ref.update({t:T});
    for (const d of (await withTO(db.collection('subs').get(), 30000)).docs) if (!d.data().t) await d.ref.update({t:T});
    for (const d of (await withTO(db.collection('keys').get(), 30000)).docs) if (!d.data().t) await d.ref.delete();
    const reps = (await withTO(db.collection('reports').get(), 30000)).docs; for (const d of reps) if (!d.data().t) await d.ref.delete();
    const n = await withTO(db.collection('site').doc('notices').get(), 20000); if (n.exists){ await db.collection('site').doc('notices_' + T).set(n.data()); await n.ref.delete(); }
    if (stuMain().some(s => s.pin)) await syncKeys();
    if (S.repAuto || reps.length) await syncReports(true);
    siteInfo(); fbS.migr2 = true; saveFb();
  } catch(e) { console.warn('KCC move of old data waits:', e && (e.code || e.message || e)); }
}
function joinLink(){ const c = fbS.cfg; return new URL('index.html', location.href.split('#')[0].split('?')[0]).href + '#join=' + btoa(JSON.stringify({k:c.apiKey, p:c.projectId, a:c.appId})).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }
async function fillTeachersUI(){
  const card = $('tcCard'); card.classList.toggle('hide', fbS.role !== 'admin' || !fbUser); if (card.classList.contains('hide')) return;
  fillSubjUI(); const box = $('tcList'); box.textContent = '';
  try {
    const list = (await retry(() => withTO(firebase.firestore().collection('teachers').get(), 20000), {tries:3})).docs.map(d => ({em:d.id, ...d.data()}));
    if (!list.length) box.append(el('p', 'No teachers added yet.', 'hint'));
    list.sort((a, b) => a.name.localeCompare(b.name)).forEach(x => {
      const it = el('div', null, 'item'); it.append(el('b', `${x.name} · ${x.subject}`), el('div', `${x.em} · ${x.on ? 'active' : 'switched off'}`, 'tag'));
      const b = el('div', null, 'b'), inv = el('button', 'Send invite', 'small main'); inv.onclick = () => sendInvite(x);
      const tg = el('button', x.on ? 'Switch off' : 'Switch on', 'small'); tg.onclick = async () => { tg.disabled = true; try { await firebase.firestore().collection('teachers').doc(x.em).update({on:!x.on}); await tlistOn(x.em, !x.on); fillTeachersUI(); } catch(e) { $('tcStatus').textContent = spErr(e); tg.disabled = false; } };
      const rm = el('button', 'Remove', 'small'); rm.onclick = async () => { if (!UI.sure(rm, 'Tap again to remove')) return; try { await firebase.firestore().collection('teachers').doc(x.em).delete(); await tlistOn(x.em, false); fillTeachersUI(); } catch(e) { $('tcStatus').textContent = spErr(e); } };
      b.append(inv, tg, rm); it.append(b); box.append(it);
    });
  } catch(e) { box.append(el('p', spErr(e), 'status err')); }
}
async function tlistOn(em, on){ const h = djb(em.toLowerCase()); for (const d of (await firebase.firestore().collection('tlist').where('eh', '==', h).get()).docs) await d.ref.update({on}); }   // only this teacher's entry is read
function sendInvite(x){ shareText(`Namaste ${x.name},\n${S.inst || 'Our institute'} ka teacher app "KCC Teacher Pro" aapke liye taiyaar hai (${x.subject}).\n\n1. Ye link Chrome me kholiye: ${joinLink()}\n2. Settings → Cloud backup → "Log in with Google" dabaiye.\n3. Apni Gmail ${x.em} chuniye.\n\nAapke students, tests, marks, fees sab sirf aapke paas rahenge. Chrome menu ⋮ → "Add to Home screen" se app jaisa rakh lijiye.`); }
$('tcAdd').onclick = async () => {
  const ps = (t, e) => UI.msg('tcStatus', t, e);
  const name = $('tcName').value.trim(), em = $('tcMail').value.trim().toLowerCase(), subject = $('tcSubj').value;
  if (!name) return ps('Write the teacher’s name.', true); if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(em)) return ps('Write a correct Gmail address.', true);
  if (em === (fbUser.email || '').toLowerCase()) return ps('That is your own Gmail.', true);
  $('tcAdd').disabled = true;
  try { const x = {name, subject, on:true, at:Date.now()}; await retry(() => withTO(firebase.firestore().collection('teachers').doc(em).set(x), 20000), {tries:3}); x.em = em; $('tcName').value = ''; $('tcMail').value = '';
    ps(`${name} added ✓ Now send the invite.`); const b = $('tcDone'); b.textContent = ''; b.classList.remove('hide'); const inv = el('button', 'Send invite on WhatsApp', 'main small'); inv.onclick = () => sendInvite(x); b.append(inv); fillTeachersUI(); }
  catch(e) { ps(spErr(e), true); }
  finally { $('tcAdd').disabled = false; }
};
// invite link: index.html#join=<config>  → fills the Firebase config for a new teacher
(() => {
  const m = location.hash.match(/join=([\w-]+)/); if (!m) return;
  const rec = /[#&]r=1/.test(location.hash);
  history.replaceState(null, '', location.href.split('#')[0]);
  let c = null; try { c = Valid.fbConfig(JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')))); } catch(e) { Err.log(e, 'invite link'); }
  const done = () => { if (rec && !S.setupDone){ S.setupDone = true; saveS(); } setTimeout(() => { go('setup'); fbMsg(rec ? 'Recovery: tap “Log in with Google” with your own Gmail. Then tap “Bring it to this phone” to get all your data back.' : 'Welcome! Tap “Log in with Google” and choose the Gmail your institute added.'); hubReveal($('fbCard')).scrollIntoView({block:'start'}); }, 600); };
  if (!c){ setTimeout(() => status('That invite / recovery link is damaged or not from this app, so it was ignored.', true), 800); return; }
  if (!fbS.cfg){ fbS.cfg = c; saveFb(); return done(); }
  if (fbS.cfg.projectId === c.projectId) return done();
  // a link for a DIFFERENT cloud: never switch silently (a wrong link could send your data to someone else's cloud)
  setTimeout(() => {
    const sw = UI.btn('Switch to this cloud', 'main', async function(){
      if (!UI.sure(this, 'Tap again: switch the cloud address')) return;
      if (fbUser){ if (fbDirty) await fbUpload(); try { await firebase.auth().signOut(); } catch(e) {} }
      fbS.cfg = c; fbS.role = null; fbS.last = 0; saveFb(); await IDB.del('syncBase').catch(Err.quiet); UI.closeDialog();
      status('Cloud address changed. Close the app fully and open it again, then log in with Google.'); go('setup');
    }, 'switch cloud');
    UI.dialog([el('h2', 'Different cloud in this link'), el('p', `This link wants to connect the app to the cloud project “${c.projectId}”. This phone now uses “${fbS.cfg.projectId}”.`), el('p', 'Switch only if your institute admin sent you this link and asked you to. If you are not sure, keep the current one — your data stays where it is.', 'hint'), sw, UI.btn('Keep the current cloud', 'small', () => UI.closeDialog())]);
  }, 700);
})();
fillSubjUI();

/* ---------- STUDENT PORTAL: papers and files go to Firestore "pub"; students read them on student.html (no login) ---------- */
// pub/{id}: title, class, type, date, has:{paper,key,sol,file → number of pieces}, ans (answers visible?)
// pub/{id}/parts/{part}_{i}: the page itself (gzipped HTML) or the file, in pieces. Rules hide key/sol pieces until ans is true.
const PUBC = () => firebase.firestore().collection('pub');
let pubList = null;
function stuLink(id){
  const c = fbS.cfg, h = btoa(JSON.stringify({k:c.apiKey, p:c.projectId, a:c.appId})).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return new URL('student.html', location.href.split('#')[0].split('?')[0]).href + '#c=' + h + (fbUser ? '&t=' + fbUser.uid : '') + (id ? '&id=' + id : '');
}
function pubRules(email){ email = String(email || '').toLowerCase().replace(/[^a-z0-9@._+-]/g, ''); return `rules_version = '2';
// KCC Teacher Pro security rules (updated Dec 2026 · v58: open tests without PIN). Anything not allowed below is refused.
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    // only a Google-checked (verified) email counts
    function myEmail() { return signedIn() && request.auth.token.get('email_verified', false) == true
      ? request.auth.token.get('email', '').lower() : ''; }
    function isAdmin() { return signedIn() && myEmail() == '${email}'; }
    function tPath() { return /databases/$(database)/documents/teachers/$(myEmail()); }
    function isTeacher() {
      return isAdmin() || (signedIn() && myEmail() != '' && exists(tPath()) && get(tPath()).data.on == true);
    }
    function owns(t) { return isTeacher() && t == request.auth.uid; }
    function bindP(t) { return /databases/$(database)/documents/bind/$(request.auth.uid + '_' + t); }
    function meT(t) { return get(bindP(t)).data; }
    function isStudentT(t) {
      return signedIn() && exists(bindP(t))
        && exists(/databases/$(database)/documents/keys/$(meT(t).k));
    }
    function classOf(t, c) { return isStudentT(t) && meT(t).cls == c; }
    function pubOf(id) { return get(/databases/$(database)/documents/pub/$(id)).data; }
    function keyOf(k) { return get(/databases/$(database)/documents/keys/$(k)).data; }
    // open tests (“anyone with the link”, no PIN): the student's anonymous phone login is the id
    function isGuestPub(id) { return pubOf(id).get('guest', false) == true; }
    function guestSid() { return 'g_' + request.auth.uid; }

    // each teacher's private backup and phone list: only that teacher; only active teachers can save
    match /users/{uid}/{document=**} {
      allow read, delete: if signedIn() && request.auth.uid == uid && myEmail() != '';
      allow create, update: if isTeacher() && request.auth.uid == uid;
    }
    match /teachers/{em} {
      allow read: if isAdmin() || (signedIn() && myEmail() == em);
      allow write: if isAdmin();
    }
    match /tlist/{uid} {
      allow read: if true;
      allow write: if isAdmin() || (isTeacher() && request.auth.uid == uid);
    }
    match /site/{d} {
      allow read: if true;
      allow write: if isAdmin() || (isTeacher() && d == 'notices_' + request.auth.uid);
    }
    match /keys/{k} {
      allow get: if signedIn();
      allow list: if isAdmin() || owns(resource.data.t);
      allow create: if isAdmin() || owns(request.resource.data.t);
      allow update, delete: if isAdmin() || owns(resource.data.t);
    }
    match /bind/{b} {
      allow read, delete: if signedIn() && b == request.auth.uid + '_' + resource.data.t;
      allow create, update: if signedIn() && b == request.auth.uid + '_' + request.resource.data.t
        && exists(/databases/$(database)/documents/keys/$(request.resource.data.k))
        && keyOf(request.resource.data.k).t == request.resource.data.t
        && keyOf(request.resource.data.k).sid == request.resource.data.sid
        && keyOf(request.resource.data.k).cls == request.resource.data.cls;
    }
    match /reports/{r} {
      allow read: if isAdmin() || owns(resource.data.t)
        || (isStudentT(resource.data.t) && meT(resource.data.t).sid == resource.data.sid);
      allow create: if isAdmin() || owns(request.resource.data.t);
      allow update, delete: if isAdmin() || owns(resource.data.t);
    }
    match /pub/{id} {
      allow read: if isAdmin() || owns(resource.data.t) || classOf(resource.data.t, resource.data.cls)
        || (signedIn() && resource.data.get('guest', false) == true);
      allow create: if isAdmin() || owns(request.resource.data.t);
      allow update, delete: if isAdmin() || owns(resource.data.t);
    }
    match /pub/{id}/parts/{part} {
      allow write: if isAdmin() || (isTeacher()
        && (!exists(/databases/$(database)/documents/pub/$(id)) || pubOf(id).t == request.auth.uid));
      allow read: if isAdmin() || owns(pubOf(id).t) || (classOf(pubOf(id).t, pubOf(id).cls) && (
        part.matches('(paper|file|quiz)_[0-9]+')
        || pubOf(id).ans == true
        || (pubOf(id).instant == true
            && exists(/databases/$(database)/documents/subs/$(id + '_' + meT(pubOf(id).t).sid)))))
        || (signedIn() && isGuestPub(id) && (
          part.matches('(paper|quiz)_[0-9]+')
          || pubOf(id).ans == true
          || (pubOf(id).instant == true && exists(/databases/$(database)/documents/subs/$(id + '_' + guestSid())))));
    }
    match /subs/{sub} {
      allow read: if isAdmin() || owns(resource.data.t)
        || (isStudentT(resource.data.t) && resource.data.sid == meT(resource.data.t).sid)
        || (signedIn() && resource.data.sid == guestSid());
      // open test: one answer per phone, only while the test is open; name / class / school are short text
      allow create: if signedIn() && sub == request.resource.data.pub + '_' + guestSid()
        && request.resource.data.sid == guestSid()
        && isGuestPub(request.resource.data.pub)
        && request.resource.data.t == pubOf(request.resource.data.pub).t
        && pubOf(request.resource.data.pub).online == true
        && pubOf(request.resource.data.pub).open == true
        && request.resource.data.keys().hasOnly(['pub','t','sid','name','roll','cls','batch','school','guest','ans','at','started','auto'])
        && request.resource.data.name is string && request.resource.data.name.size() >= 2 && request.resource.data.name.size() <= 60
        && request.resource.data.cls is string && request.resource.data.cls.size() <= 20
        && request.resource.data.get('school', '') is string && request.resource.data.get('school', '').size() <= 80
        && request.resource.data.get('roll', '') is string && request.resource.data.get('roll', '').size() <= 20
        && request.resource.data.ans is list && request.resource.data.ans.size() <= 300;
      allow create: if isStudentT(request.resource.data.t)
        && request.resource.data.t == pubOf(request.resource.data.pub).t
        && request.resource.data.sid == meT(request.resource.data.t).sid
        && sub == request.resource.data.pub + '_' + request.resource.data.sid
        && request.resource.data.keys().hasOnly(['pub','t','sid','name','roll','cls','batch','ans','at','started','auto'])
        && request.resource.data.ans is list && request.resource.data.ans.size() <= 300
        && pubOf(request.resource.data.pub).online == true
        && pubOf(request.resource.data.pub).open == true
        && meT(request.resource.data.t).cls == pubOf(request.resource.data.pub).cls;
      allow update, delete: if isAdmin() || owns(resource.data.t);
    }
    match /doubts/{d} {
      allow read: if isAdmin() || owns(resource.data.t)
        || (isStudentT(resource.data.t) && resource.data.sid == meT(resource.data.t).sid);
      allow create: if isStudentT(request.resource.data.t)
        && request.resource.data.sid == meT(request.resource.data.t).sid
        && request.resource.data.keys().hasOnly(['t','sid','name','roll','cls','batch','text','img','at'])
        && request.resource.data.text is string && request.resource.data.text.size() <= 2000
        && request.resource.data.get('img', '').size() < 900000;
      allow update, delete: if isAdmin() || owns(resource.data.t);
    }
  }
}`; }
function spErr(e){ const m = fbErr(e); return /refused/.test(m) ? 'Firebase refused. Open “Rules for the student portal” (bottom of the Student portal card), copy them, paste in Firebase → Firestore Database → Rules and tap Publish.' : m; }
function pubReady(id){ if (fbS.cfg && fbUser && isStaff() && !Net.online){ const p = $(id); p.textContent = 'Publishing for students needs the internet, and this phone is offline. Your paper is saved here — publish it when you are connected.'; p.classList.add('err'); Net.check(); return false; } if (fbS.cfg && fbUser && isStaff()) return true; const p = $(id); p.textContent = fbUser && fbS.role === 'off' ? 'Your access has been switched off by the institute admin.' : fbUser && fbS.role === 'none' ? 'This Gmail is not added as a teacher. Ask the institute admin to add it.' : 'First turn on cloud backup and log in: Settings → Cloud backup (Firebase).'; p.classList.add('err'); return false; }
/* ---------- PDF size: how much free cloud data it uses, and “Make it smaller” for scanned PDFs ----------
   Free Firebase plan: 10 GB of downloads a month. Every student who opens a PDF downloads all of it once. */
let spShrunk = null;   // the smaller copy made on this phone, used instead of the chosen file
const mb = n => (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' MB';
function spSizeInfo(){
  const box = $('spSize'), f = $('spFile').files[0]; box.textContent = ''; spShrunk = null;
  if (!f || !(/pdf/i.test(f.type) || /\.pdf$/i.test(f.name))){ box.classList.add('hide'); return; }
  box.classList.remove('hide');
  const use = n => `If 100 students open it: about ${mb(n * 100)} of your 10 GB free monthly limit.`;
  const tone = f.size > 3e6 ? 'warnBox' : 'hint';
  const p = el('p', `This PDF is ${mb(f.size)}. ${use(f.size)}` + (f.size > 3e6 ? ' Try to keep portal PDFs under 3 MB.' : ' Good size.'), tone + ' m0'); box.append(p);
  if (f.size > 1.5e6){
    const b = el('button', '🗜 Make it smaller (for scanned PDFs)', 'small mt6'), st = el('p', 'Turns every page into a light grey picture (about 150 dpi). Best for scanned notes; typed PDFs may get slightly less sharp.', 'hint');
    b.onclick = Err.guard(async () => {
      b.disabled = true;
      try {
        const out = await shrinkPdf(f, (i, n) => UI.msg(st, `Making it smaller… page ${i} of ${n}`));
        if (out.size >= f.size * 0.9){ UI.msg(st, `The smaller copy would be ${mb(out.size)} — not much smaller, so the original will be published.`); b.disabled = false; return; }
        spShrunk = new File([out], f.name.replace(/\.pdf$/i, '') + ' (small).pdf', {type:'application/pdf'});
        p.className = 'hint m0'; p.textContent = `Smaller copy ready: ${mb(f.size)} → ${mb(out.size)} (${Math.round((1 - out.size / f.size) * 100)}% less). ${use(out.size)}`;
        st.textContent = 'This smaller copy will be published. Check it first if you like:';
        const a = el('a', 'Open smaller copy', 'small btnlink'); a.href = URL.createObjectURL(out); a.target = '_blank'; a.rel = 'noopener'; st.after(a); b.remove();
        UI.toast(`PDF made smaller: ${mb(out.size)}`);
      } catch(e) { UI.msg(st, 'Could not make it smaller on this phone: ' + (e && e.message || e) + '. You can use ilovepdf.com → Compress PDF instead.', true); b.disabled = false; }
    }, 'shrink PDF');
    box.append(b, st);
  }
}
$('spFile').addEventListener('change', spSizeInfo);
// renders each page with the PDF reader, makes it grey, saves it as a JPEG, and writes a new simple PDF with those pictures
async function shrinkPdf(file, onStep){
  await Dep.load('pdf');
  const doc = await pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise, n = doc.numPages, pages = [];
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', {willReadFrequently:true});
  for (let i = 1; i <= n; i++){
    onStep && onStep(i, n);
    const pg = await doc.getPage(i), v1 = pg.getViewport({scale:1}), sc = Math.min(2.2, 1650 / Math.max(v1.width, v1.height)), vp = pg.getViewport({scale:sc});
    cv.width = Math.round(vp.width); cv.height = Math.round(vp.height); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
    await pg.render({canvasContext:cx, viewport:vp}).promise;
    const im = cx.getImageData(0, 0, cv.width, cv.height), d = im.data;
    for (let k = 0; k < d.length; k += 4){ let g = (d[k] * 299 + d[k + 1] * 587 + d[k + 2] * 114) / 1000; g = g > 236 ? 255 : g; d[k] = d[k + 1] = d[k + 2] = g; }   // grey; near-white paper becomes pure white (smaller file)
    cx.putImageData(im, 0, 0);
    const blob = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.62));
    pages.push({w:v1.width, h:v1.height, pw:cv.width, ph:cv.height, jpg:new Uint8Array(await blob.arrayBuffer())});
    pg.cleanup(); await new Promise(r => setTimeout(r, 0));
  }
  doc.destroy && doc.destroy();
  return jpgPdf(pages);
}
function jpgPdf(pages){
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const add = x => { const u = typeof x === 'string' ? enc.encode(x) : x; parts.push(u); len += u.length; };
  const obj = (num, body) => { offs[num] = len; add(`${num} 0 obj\n`); body(); add('\nendobj\n'); };
  add('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  const n = pages.length, kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  obj(1, () => add('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => add(`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`));
  pages.forEach((p, i) => {
    const pn = 3 + i * 3, cn = pn + 1, inum = pn + 2, w = p.w.toFixed(2), h = p.h.toFixed(2), cs = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
    obj(pn, () => add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${inum} 0 R >> >> /Contents ${cn} 0 R >>`));
    obj(cn, () => add(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
    obj(inum, () => { add(`<< /Type /XObject /Subtype /Image /Width ${p.pw} /Height ${p.ph} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpg.length} >>\nstream\n`); add(p.jpg); add('\nendstream'); });
  });
  const total = 3 + n * 3, xref = len;
  add(`xref\n0 ${total}\n0000000000 65535 f \n` + Array.from({length:total - 1}, (_, i) => String(offs[i + 1]).padStart(10, '0') + ' 00000 n \n').join(''));
  add(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, {type:'application/pdf'});
}
// a PDF straight from the phone's file, one cloud piece at a time: 675,000 bytes → exactly one 900,000-letter piece,
// so the pieces are the same as before and students open old and new uploads the same way
async function putFilePart(ref, part, file, onStep){ const raw = CHUNK / 4 * 3, n = Math.max(1, Math.ceil(file.size / raw));
  for (let i = 0; i < n; i++){ if (onStep) onStep(i, n); const d = await b64Of(file.slice(i * raw, (i + 1) * raw)); await retry(() => withTO(ref.collection('parts').doc(`${part}_${i}`).set({d}), 90000), {tries:3}); }
  return n; }
async function putPart(ref, part, str){ const n = Math.max(1, Math.ceil(str.length / CHUNK)); for (let i = 0; i < n; i++) await retry(() => withTO(ref.collection('parts').doc(`${part}_${i}`).set({d:str.slice(i * CHUNK, (i + 1) * CHUNK)}), 90000), {tries:3}); return n; }
function siteInfo(){ tlistSave(); if (fbS.role !== 'admin') return Promise.resolve(); return withTO(firebase.firestore().collection('site').doc('info').set({inst:S.inst || '', line2:S.line2 || '', teacher:S.teacher || '', phone:S.phone || '', slogan:S.slogan || '', brand:brandTxt(), logo:S.logo ? S.logo.data : '', admin:fbUser.email, at:Date.now()}), 30000).catch(Err.quiet); }
async function pageHtml(kind){ const root = await buildPdfPage(kind), h = `<div id="printRoot" class="${root.className}">${root.innerHTML}</div>`; root.innerHTML = ''; document.body.classList.remove('haspdf'); return h; }
const shareText = async txt => { try { if (navigator.share) await navigator.share({text:txt}); else window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); } catch(e) {} };
const guestLink = x => stuLink().replace(/&t=[^&]*/, '') + '&t=' + x.t + '&g=' + x.id;
const pubMsg = x => x.guest ? `*${x.title}*\n${x.type}${x.mins && !x.practice ? ` · ${x.mins} minutes` : ''} · ${x.nq} questions\nNo login needed – open, type your name and start:\n${guestLink(x)}` : `*${x.title}*\nClass ${x.cls}${x.batch ? ' · ' + x.batch : ''} · ${x.type}${x.note ? '\n' + x.note : ''}\nOpen here: ${stuLink(x.id)}`;
function doneBar(id, x){ const b = $(id); b.textContent = ''; b.classList.remove('hide'); const s = el('button', 'Share on WhatsApp', 'main small'); s.onclick = () => shareText(pubMsg(x)); const c = el('button', 'Copy link', 'small'); c.onclick = async () => { try { await navigator.clipboard.writeText(stuLink(x.id)); c.textContent = 'Copied ✓'; } catch(e) {} }; b.append(s, c); }
/* --- publish the paper that is open in Make paper --- */
$('pubOpen').onclick = () => {
  if (!paper) return status('Make the paper first.', true);
  const bk = !!paper.booklet; $('pubBox').classList.remove('hide'); $('pbDone').classList.add('hide');
  $('pbTitle').value = paperName(); $('pbCls').value = S.cls; $('pbAnsBox').classList.toggle('hide', bk); $('pbModeBox').classList.toggle('hide', bk); if (bk) $('pbMode').value = 'view'; $('pbMins').value = minsOf(S.time); $('pbMode').onchange();
  $('pbStatus').textContent = ''; $('pbStatus').classList.remove('err'); pubReady('pbStatus');
  hubReveal($('pubBox')).scrollIntoView({behavior:'smooth', block:'start'});
};
$('pbCancel').onclick = () => $('pubBox').classList.add('hide');
$('pbGo').onclick = async () => {
  if (!paper || !pubReady('pbStatus') || !auditGate()) return;
  const ps = (t, e) => UI.msg('pbStatus', t, e);
  const bk = !!paper.booklet, ans = bk ? 'no' : $('pbAns').value, go = $('pbGo'), practice = !bk && $('pbMode').value === 'practice', online = !bk && ($('pbMode').value === 'online' || practice);
  if (online && !paper.sets[0].sections.some(sec => sec.qs.some(q => q.options))) return ps('This paper has no MCQs, so it cannot be an online test. Choose “Read & save as PDF”.', true);
  const guest = online && $('pbWho').value === 'guest';
  if (online && !guest && !stuMain().some(st => st.pin && st.cls === $('pbCls').value)) return ps(`No Class ${$('pbCls').value} student has a PIN yet, so nobody could log in. Class → Students → Student login (PINs) → Make PINs & upload.`, true);
  const kinds = ['paper'].concat(ans === 'no' ? [] : ['key'].concat($('pbSol').checked ? ['sol'] : []));
  const NAME = {paper:bk ? 'booklet' : 'paper', key:'answer key', sol:'solutions'};
  go.disabled = true; $('pbDone').classList.add('hide');
  try {
    const id = uid(), ref = PUBC().doc(id), has = {};
    for (const k of kinds){ ps(`Preparing the ${NAME[k]}…`); const h = await pageHtml(k); ps(`Uploading the ${NAME[k]}…`); has[k] = await putPart(ref, k, canGz ? await gz(h) : h); }
    if (online){ ps('Uploading the online test…'); for (const [k, v] of [['quiz', quizData()], ['qkey', quizKey()]]){ const j = JSON.stringify(v); has[k] = await putPart(ref, k, canGz ? await gz(j) : j); } }
    markUsed(); savePaper('done');
    const x = {title:$('pbTitle').value.trim() || paperName(), cls:$('pbCls').value, batch:$('pbBatch').value.trim(), kind:'paper', type:bk ? BOOK_NAME[paper.booklet] : S.mode === 'worksheet' ? 'Worksheet' : 'Test', at:Date.now(), ans:ans === 'now', has, z:canGz,
      marks:bk ? 0 : paperMarks(), nq:bk ? paper.n : paper.sets[0].sections.reduce((t, s) => t + s.qs.length, 0), sets:bk ? 1 : paper.sets.length, note:'', instant:online && $('pbRes').value === 'instant', online, open:online, paperId:paper.pid || null, ...(guest ? {guest:true} : {})};
    if (practice){ x.practice = true; x.ans = true; x.instant = true; }
    if (online){ x.type = practice ? 'Practice' : 'Online test'; x.mins = practice ? 0 : Math.max(1, Math.min(300, +$('pbMins').value || 20)); x.mcq = paper.sets[0].sections.reduce((t, s) => t + s.qs.filter(q => q.options).length, 0); }
    await withTO(ref.set(tagT(x)), 30000); x.id = id; if (!x.t) x.t = fbUser.uid; siteInfo(); pubList = null;
    ps((guest ? 'Published ✓ Open test: anyone with the link can take it without a PIN (one try per phone). Share the link below.' : `Published ✓ Students of Class ${x.cls} can see it now.`) + (practice ? ' Practice is open: students can try as many times as they like.' : '') + (online && !practice ? ` Online test is open (${x.mins} minutes). Close it from My papers → Student portal when the time is over; tap “Get results” there.` : '') + (ans === 'later' && !practice ? ' Answers stay hidden until you tap “Show answers” in My papers → Student portal.' : ''));
    doneBar('pbDone', x);
  } catch(e) { ps(spErr(e), true); }
  finally { go.disabled = false; document.body.classList.remove('haspdf'); }
};
/* --- Student portal card (My papers) --- */
async function renderPortal(force){
  const on = !!(fbS.cfg && fbUser && isStaff()); $('spNeed').classList.toggle('hide', on); if (!on && fbUser && fbS.role) $('spNeed').textContent = fbS.role === 'off' ? 'Your access has been switched off by the institute admin.' : fbS.role === 'none' ? 'This Gmail is not added as a teacher. Ask the institute admin to add it.' : 'Checking your account…'; $('spBody').classList.toggle('hide', !on); if (!on) return;
  $('spRules').value = fbS.role === 'admin' ? pubRules(fbUser.email || '') : 'Only the institute admin pastes the rules.'; renderNotices(); $('rpAuto').checked = !!S.repAuto; $('rpFee').checked = !!S.repFee; if (S.repAt && !$('rpStatus').textContent) $('rpStatus').textContent = `Last updated ${new Date(S.repAt).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'})}.`;
  const box = $('spList');
  if (!pubList || force){
    box.textContent = ''; box.append(el('p', 'Loading…', 'hint'));
    try { const q = await retry(() => withTO(PUBC().where('t', '==', fbUser.uid).get(), 25000), {tries:3}); pubList = q.docs.map(d => ({id:d.id, ...d.data()})).sort((a, b) => b.at - a.at).slice(0, 150); }
    catch(e) { box.textContent = ''; box.append(el('p', spErr(e), 'status err')); return; }
  }
  box.textContent = '';
  if (!pubList.length) box.append(el('p', 'Nothing published yet. Make a paper and tap “Publish for students”, or upload a file above.', 'hint'));
  pubList.forEach(x => {
    const it = el('div', null, 'item'), top = el('div'), hasAns = !!(x.has && (x.has.key || x.has.sol));
    top.append(el('span', x.type || 'File', 'badge'), el('b', x.title)); it.append(top);
    it.append(el('div', `${new Date(x.at).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'})} · Class ${x.cls}${x.batch ? ' · ' + x.batch : ''}${x.marks ? ` · ${x.marks} marks` : ''}${x.nq ? ` · ${x.nq} questions` : ''}${x.online ? ` · ${x.practice ? 'practice' : x.mins + ' min'} · ${x.open ? 'OPEN' : 'closed'}${x.guest ? ' · no PIN (anyone with link)' : ''}` : ''}${x.kind === 'video' ? ` · ${x.ch || ''}` : ''}${hasAns ? (x.ans ? ' · answers shown to students' : ' · answers hidden') : ''}`, 'tag'));
    const b = el('div', null, 'b'), sh = el('button', 'Share', 'small'); sh.onclick = () => shareText(pubMsg(x)); b.append(sh);
    if (x.online){ const gr = el('button', 'Get results', 'small main'); gr.onclick = () => getResults(x); const oc = el('button', x.open ? (x.practice ? 'Close practice' : 'Close test') : 'Reopen', 'small'); oc.onclick = async () => { oc.disabled = true; try { await retry(() => withTO(PUBC().doc(x.id).update({open:!x.open}), 20000), {tries:3}); x.open = !x.open; renderPortal(); } catch(e) { $('spStatus').textContent = spErr(e); $('spStatus').classList.add('err'); oc.disabled = false; } }; b.append(gr, oc); }
    if (hasAns){ const a = el('button', x.ans ? 'Hide answers' : 'Show answers', 'small' + (x.ans ? '' : ' main')); a.onclick = async () => { a.disabled = true; try { await retry(() => withTO(PUBC().doc(x.id).update({ans:!x.ans}), 20000), {tries:3}); x.ans = !x.ans; renderPortal(); } catch(e) { $('spStatus').textContent = spErr(e); $('spStatus').classList.add('err'); a.disabled = false; } }; b.append(a); }
    const del = el('button', 'Delete', 'small'); del.onclick = async () => {
      if (!UI.sure(del, 'Tap again to delete')) return; del.disabled = true;
      try { await retry(() => withTO(PUBC().doc(x.id).delete(), 20000), {tries:3}); for (const k in (x.has || {})) for (let i = 0; i < x.has[k]; i++) PUBC().doc(x.id).collection('parts').doc(`${k}_${i}`).delete().catch(Err.quiet); pubList = pubList.filter(y => y.id !== x.id); renderPortal(); }
      catch(e) { $('spStatus').textContent = spErr(e); $('spStatus').classList.add('err'); del.disabled = false; }
    };
    b.append(del); it.append(b); box.append(it);
  });
}
$('spReload').onclick = () => renderPortal(true);
$('spShare').onclick = () => shareText(`*${S.inst || 'Our institute'} – Student corner*\nTests, worksheets and notes from ${S.teacher || 'your teacher'}. Open this link and keep it saved:\n${stuLink()}`);
$('spCopy').onclick = async () => { try { await navigator.clipboard.writeText(stuLink()); $('spCopy').textContent = 'Copied ✓'; } catch(e) { $('spStatus').textContent = stuLink(); } };
$('spRulesCopy').onclick = async () => { try { await navigator.clipboard.writeText($('spRules').value); $('spRulesCopy').textContent = 'Copied ✓'; } catch(e) { $('spRules').select(); } };
$('spUpGo').onclick = async () => {
  if (!pubReady('spStatus')) return;
  const ps = (t, e) => UI.msg('spStatus', t, e);
  const f = spShrunk || $('spFile').files[0]; if (!f) return ps('Choose a PDF or photo first.', true);
  const isImg = /^image\//.test(f.type), isPdf = /pdf/i.test(f.type) || /\.pdf$/i.test(f.name);
  if (!isImg && !isPdf) return ps('Only a PDF or a photo can be published.', true);
  if (isPdf && f.size > 8e6) return ps('This PDF is bigger than 8 MB. Tap “Make it smaller” above (or use ilovepdf.com → Compress PDF), then try again.', true);
  const go = $('spUpGo'); go.disabled = true; $('spDone').classList.add('hide');
  try {
    ps('Reading the file…'); let data, mime;
    if (isImg){ data = (await readImage(f, 1800, 0.85)).data; mime = data.slice(5, data.indexOf(';')); } else mime = 'application/pdf';
    const id = uid(), ref = PUBC().doc(id); ps('Uploading…');
    const n = isImg ? await putPart(ref, 'file', data) : await putFilePart(ref, 'file', f, (i, t) => ps(t > 1 ? `Uploading… part ${i + 1} of ${t}` : 'Uploading…'));
    const x = {title:$('spTitle').value.trim() || f.name.replace(/\.[^.]+$/, ''), cls:$('spCls').value, batch:$('spBatch').value.trim(), kind:'file', type:isPdf ? 'PDF' : 'Photo', at:Date.now(), ans:false, instant:false, has:{file:n}, z:false, mime, fname:isPdf ? f.name : f.name.replace(/\.[^.]+$/, '') + (mime === 'image/png' ? '.png' : '.jpg'), size:f.size, note:$('spNote').value.trim()};
    await withTO(ref.set(tagT(x)), 30000); x.id = id; siteInfo();
    ps(`Published ✓ Students of Class ${x.cls} can see “${x.title}” now.`); doneBar('spDone', x);
    $('spFile').value = ''; spShrunk = null; spSizeInfo(); $('spTitle').value = ''; $('spNote').value = ''; pubList = null; renderPortal(true);
  } catch(e) { ps(spErr(e), true); }
  finally { go.disabled = false; }
};

/* ---------- STUDENT LOGIN: a 4-digit PIN per student. keys/{class}_{roll}_{pin} lets the student page log in. ---------- */
const rollId = r => String(r || '').trim().toUpperCase().replace(/[\/\s]+/g, '-');
const keyId = s => `${fbUser ? fbUser.uid : 'x'}_${s.cls}_${rollId(s.roll)}_${s.pin}`;
let keyTimer = null;
// 6 characters from 31 letters/numbers (no 0/O, 1/I/L) = 887 million choices, so a PIN cannot be found by trying them all.
// (The old 4-digit PINs had only 9,000 choices: a program could try them all in minutes.)
const PIN_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const oldPin = p => /^\d{4}$/.test(String(p || ''));
function randPin(){ const v = crypto.getRandomValues(new Uint32Array(6)); return [...v].map(x => PIN_ABC[x % PIN_ABC.length]).join(''); }
function keysWanted(){ const m = {}; stuMain().filter(s => !s.left && s.pin && rollId(s.roll)).forEach(s => m[keyId(s)] = {t:fbUser.uid, sid:s.id, name:s.name, roll:rollId(s.roll), cls:s.cls, batch:s.batch || ''}); return m; }
async function syncKeys(){
  if (!fbUser) throw {code:'nologin'};
  const col = firebase.firestore().collection('keys'), want = keysWanted(), have = {};
  (await withTO(col.where('t', '==', fbUser.uid).get(), 25000)).docs.forEach(d => have[d.id] = d.data());
  const same = (a, b) => a && b && ['t','sid','name','roll','cls','batch'].every(k => a[k] === b[k]);
  let n = 0;
  for (const id in have) if (!want[id]){ await retry(() => withTO(col.doc(id).delete(), 20000), {tries:3}); n++; }
  for (const id in want) if (!same(want[id], have[id])){ await retry(() => withTO(col.doc(id).set(want[id]), 20000), {tries:3}); n++; }
  store('kccKeysAt', Date.now()); return n;
}
function pinMark(){ if (!fbUser || !stuMain().some(s => s.pin)) return; clearTimeout(keyTimer); keyTimer = setTimeout(() => syncKeys().then(() => pinInfo()).catch(Err.quiet), 4000); }
function pinInfo(){
  const box = $('pinInfo'); if (!box) return;
  const act = stuMain().filter(s => !s.left), withPin = act.filter(s => s.pin), noRoll = act.filter(s => !rollId(s.roll)).length;
  const old = withPin.filter(s => oldPin(s.pin)).length;
  box.textContent = act.length ? `${withPin.length} of ${act.length} students have a PIN.` + (noRoll ? ` ${noRoll} have no roll number (add one to give a PIN).` : '') + (old ? ` ⚠️ ${old} still have an old 4-digit PIN, which is easy to guess — tap “Upgrade old PINs”.` : '') : 'Add students first.';
  $('pinUpg').classList.toggle('hide', !old); $('pinUpg').textContent = `Upgrade ${old} old PIN${old === 1 ? '' : 's'}`;
  $('pinMake').textContent = withPin.length && withPin.length >= act.length - noRoll ? 'Upload PINs again' : 'Make PINs & upload';
}
const pinMsg = s => `*${S.inst || 'Our institute'} – Student login*\nName: ${s.name}\nClass: ${s.cls}   Roll no.: ${rollId(s.roll)}\nPIN: ${s.pin}\nOpen: ${fbS.cfg ? stuLink() : ''}\nKeep your PIN secret.`;
function sendPin(s){ const ph = (s.phone || s.parent || '').replace(/\D/g, ''), txt = encodeURIComponent(pinMsg(s)); window.open(ph ? `https://wa.me/${ph.length === 10 ? '91' + ph : ph}?text=${txt}` : `https://wa.me/?text=${txt}`, '_blank'); }
async function newPin(s){ s.pin = randPin(s); saveStudents(); renderStuList(); $('spinStatus').textContent = `New PIN for ${s.name}: ${s.pin}. Uploading…`; try { await syncKeys(); $('spinStatus').textContent = `New PIN for ${s.name}: ${s.pin} ✓ The old PIN no longer works. Tap “Send PIN”.`; } catch(e) { $('spinStatus').textContent = e.code === 'nologin' ? 'Saved on the phone. Log in to cloud backup (Settings) to upload it.' : spErr(e); } }
$('pinMake').onclick = async () => {
  const ps = (t, e) => UI.msg('spinStatus', t, e);
  if (!fbS.cfg || !fbUser) return ps('First turn on cloud backup and log in: Settings → Cloud backup (Firebase).', true);
  let made = 0; stuMain().filter(s => !s.left && !s.pin && rollId(s.roll)).forEach(s => { s.pin = randPin(s); made++; });
  if (made) saveStudents(); renderStuList(); pinInfo(); clearTimeout(keyTimer);
  ps('Uploading…'); $('pinMake').disabled = true;
  try { await syncKeys(); ps(`Done ✓ ${made ? made + ' new PINs made. ' : ''}Students can log in now. Use “Send PIN” on each student to send it on WhatsApp.`); }
  catch(e) { ps(e.code === 'nologin' ? 'Log in to cloud backup first.' : spErr(e), true); }
  finally { $('pinMake').disabled = false; }
};
$('pinUpg').onclick = async () => {
  const b = $('pinUpg'), ps = (t, e) => UI.msg('spinStatus', t, e);
  if (!fbS.cfg || !fbUser) return ps('First turn on cloud backup and log in: Settings → Cloud backup (Firebase).', true);
  if (!UI.sure(b, 'Tap again: old PINs stop working')) return; let n = 0; stuMain().forEach(s => { if (!s.left && s.pin && oldPin(s.pin)){ s.pin = randPin(); n++; } });
  saveStudents(); renderStuList(); clearTimeout(keyTimer); ps('Uploading…'); b.disabled = true;
  try { await syncKeys(); ps(`Done ✓ ${n} students got a new 6-character PIN; their old PINs no longer work. Send each one with “Send PIN”, or use “Copy PIN list”.`); }
  catch(e) { ps(spErr(e), true); }
  finally { b.disabled = false; pinInfo(); }
};
$('pinCopy').onclick = async () => {
  const rows = stuMain().filter(s => !s.left && s.pin).sort((a, b) => CLS.indexOf(a.cls) - CLS.indexOf(b.cls) || byRoll(a, b)).map(s => `Class ${s.cls}${s.batch ? ' ' + s.batch : ''} · Roll ${rollId(s.roll)} · ${s.name} · PIN ${s.pin}`);
  if (!rows.length) return ($('spinStatus').textContent = 'No PINs yet.');
  try { await navigator.clipboard.writeText(rows.join('\n')); $('spinStatus').textContent = `${rows.length} PINs copied (for your own record; don't post them in a group).`; } catch(e) {}
};

/* ---------- ONLINE TEST: quiz (no answers) + qkey (answers, locked by rules) + submissions in subs/{pub}_{student} ---------- */
const minsOf = t => { const s = String(t || ''), h = s.match(/(\d+(?:\.\d+)?)\s*(½)?\s*h/i), m = s.match(/(\d+)\s*m/i); return h ? Math.round((+h[1] + (h[2] ? 0.5 : 0)) * 60) : m ? +m[1] : 20; };
function quizData(){ let n = 0; return {secs:paper.sets[0].sections.map(sec => ({key:sec.key, marks:sec.marks, qs:sec.qs.map(q => { const o = {n:++n, h:mh(qText(q))}; if (q.options) o.o = q.options.map(x => mh(x)); if (q.ar) o.ar = 1; if (q.img) o.img = q.img.data; return o; })}))}; }
function quizKey(){ const all = paper.sets[0].sections.flatMap(sec => sec.qs.map(q => ({q, sec}))); let n = 0; return {c:all.map(x => x.q.options ? x.q.correct : null), a:all.map(x => mh(keyAns(x.q))), qs:all.map(x => ({n:++n, max:x.sec.marks, sec:x.sec.key, ch:x.q.ch || '', tp:x.q.tp || '', diff:x.q.diff || 'Medium'}))}; }
$('pbWho').onchange = () => $('pbWhoHint').classList.toggle('hide', $('pbWho').value !== 'guest');
$('pbMode').onchange = () => { const m = $('pbMode').value; $('pbOnBox').classList.toggle('hide', m === 'view'); $('pbTimeRow').classList.toggle('hide', m === 'practice'); $('pbPracHint').classList.toggle('hide', m !== 'practice'); };
async function readPart(x, k){ let s = ''; for (let i = 0; i < x.has[k]; i++){ const d = await retry(() => withTO(PUBC().doc(x.id).collection('parts').doc(`${k}_${i}`).get(), 60000), {tries:3}); if (!d.exists) throw {code:'incomplete'}; s += d.data().d; } return x.z ? gunz(s) : s; }
async function getResults(x){
  const ps = (t, e) => UI.msg('spStatus', t, e);
  ps('Reading submissions…');
  try {
    const kq = JSON.parse(await readPart(x, 'qkey')), subs = (await retry(() => withTO(firebase.firestore().collection('subs').where('t', '==', fbUser.uid).where('pub', '==', x.id).get(), 25000), {tries:3})).docs.map(d => d.data());
    let r = results.find(y => y.pubId === x.id);
    if (!r){ r = {id:uid(), pubId:x.id, paperId:x.paperId || null, name:x.title, cls:x.cls, batch:x.batch || '', date:x.at, dateText:new Date(x.at).toLocaleDateString('en-IN'), max:kq.qs.reduce((t, q) => t + q.max, 0), qs:kq.qs, marks:{}, mode:'qw'}; results.push(r); }
    let n = 0, unknown = 0; const guests = [];
    subs.forEach(s => {
      if (s.guest || /^g_/.test(s.sid || '')){ if (Array.isArray(s.ans)) guests.push(s); return; }
      if (!stuMain().some(st => st.id === s.sid)){ unknown++; return; }
      if (!Array.isArray(s.ans)){ unknown++; Err.log('A submission with no answers was skipped', 'online test'); return; }   // sent by a student's phone: check the shape
      const m = r.marks[s.sid] = r.marks[s.sid] || {}; m.q = m.q || []; m.ab = false; m.online = s.at;
      kq.c.forEach((c, k) => { if (c != null) m.q[k] = s.ans[k] === c ? kq.qs[k].max : 0; });
      m.total = calcTotal(m, r); n++;
    });
    r.mode = 'qw'; if (n || !x.guest) saveResults(); else results = results.filter(y => y !== r || Object.keys(r.marks).length);
    const cls = stuMain().filter(s => !s.left && s.cls === x.cls && (!x.batch || s.batch === x.batch)).length;
    if (x.guest && !n) ps(`${guests.length} answer${guests.length === 1 ? '' : 's'} from the open test (no PIN) – list below.`); else ps(`${n} of ${cls} students submitted. MCQ marks are filled in Class → Results` + (kq.c.some(c => c == null) ? '; add marks of the other questions in Enter marks (question-wise).' : '.') + (unknown ? ` ${unknown} submission(s) from deleted students skipped.` : '') + (guests.length ? ` ${guests.length} answer(s) without PIN – list below.` : ''));
    const b = $('spDone'); b.textContent = ''; b.classList.remove('hide');
    const o = el('button', 'Open result', 'main small'); o.onclick = () => { stTab = 'res'; go('stud'); $('rsTest').value = r.id; renderResult(); }; b.append(o);
    if (guests.length) guestResults(x, kq, guests);
    if (kq.c.some(c => c == null)){ const e2 = el('button', 'Enter other marks', 'small'); e2.onclick = () => { stTab = 'marks'; go('stud'); fillTestSelect(); $('mtTest').value = 'r:' + r.id; mtTestChanged(); MTP.open = false; mtPickSync(); $('mtOpen').click(); }; b.append(e2); }
  } catch(e) { ps(spErr(e), true); }
}
// open-test answers: people without a student record — shown as their own ranked list (Excel / WhatsApp), not mixed into class results
function guestResults(x, kq, subs){
  const mcqMax = kq.c.reduce((t, c, k) => t + (c != null ? kq.qs[k].max : 0), 0);
  const rows = subs.map(s => ({s, m:kq.c.reduce((t, c, k) => t + (c != null && s.ans[k] === c ? kq.qs[k].max : 0), 0), right:kq.c.filter((c, k) => c != null && s.ans[k] === c).length}))
    .sort((a, b) => b.m - a.m || (a.s.at - (a.s.started || a.s.at)) - (b.s.at - (b.s.started || b.s.at)));
  let rank = 0, last = null; rows.forEach((r, i) => { if (r.m !== last){ rank = i + 1; last = r.m; } r.rank = rank; });
  const box = $('spDone'), c = el('div', null, 'card mt8'), t = el('table', null, 'ov rs'), hr = el('tr');
  c.append(el('h2', `Open test · ${rows.length} answer${rows.length === 1 ? '' : 's'} (no PIN)`), el('p', `MCQ marks out of ${mcqMax}. Names, class and school are as the students typed them.${kq.c.some(v => v == null) ? ' Written questions are not included.' : ''}`, 'hint'));
  ['Rank', 'Name', `Marks /${mcqMax}`, 'Class', 'Roll', 'School'].forEach(h => hr.append(el('th', h))); t.append(hr);
  rows.forEach(r => { const tr = el('tr'); [r.rank, r.s.name, r.m, r.s.cls, r.s.roll || '', r.s.school || ''].forEach(v => tr.append(el('td', String(v)))); t.append(tr); });
  const sc = el('div', null, 'scroll'); sc.append(t); c.append(sc);
  const bar = el('div', null, 'bar mt8'), csv = el('button', 'Excel (CSV)', 'small'), sh = el('button', 'Share top 10', 'small');
  csv.onclick = () => { const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"'; const lines = [['Rank', 'Name', 'Class', 'Roll', 'School', 'Marks', 'Out of', 'Right MCQs', 'Submitted'].map(q).join(',')].concat(rows.map(r => [r.rank, r.s.name, r.s.cls, r.s.roll, r.s.school, r.m, mcqMax, r.right, new Date(r.s.at).toLocaleString('en-IN')].map(q).join(','))); saveFile(new Blob(['\ufeff' + lines.join('\n')], {type:'text/csv'}), `${x.title.replace(/[^\w -]+/g, '')} - open test.csv`); UI.toast('Excel file saved in Downloads'); };
  sh.onclick = () => shareText(`*${x.title} – Result*\n` + rows.slice(0, 10).map(r => `${r.rank}. ${r.s.name} (${r.s.cls}${r.s.school ? ', ' + r.s.school : ''}) – ${r.m}/${mcqMax}`).join('\n'));
  bar.append(csv, sh); c.append(bar); box.append(c);
}
KCCAPP.mods.push("portal");
