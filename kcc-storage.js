/* KCC Teacher Pro · module “storage” — Phone storage (IndexedDB), encryption vault, settings, loading all data via Store
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v64. */
// Bank and cover live in IndexedDB (room for figures); small settings stay in localStorage.
const RAWDB = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((ok, bad) => { try { const rq = indexedDB.open('kccTestMaker', 1); rq.onupgradeneeded = () => rq.result.createObjectStore('kv'); rq.onsuccess = () => ok(rq.result); rq.onerror = () => bad(rq.error); } catch(e) { bad(e); } }));
  return {
    get: k => open().then(db => new Promise((ok, bad) => { const t = db.transaction('kv').objectStore('kv').get(k); t.onsuccess = () => ok(t.result); t.onerror = () => bad(t.error); })),
    set: (k, v) => open().then(db => new Promise((ok, bad) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => ok(true); tx.onerror = () => bad(tx.error); tx.onabort = () => bad(tx.error); })),
    del: k => open().then(db => new Promise((ok, bad) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').delete(k); tx.oncomplete = () => ok(true); tx.onerror = () => bad(tx.error); tx.onabort = () => bad(tx.error); })),
    keys: () => open().then(db => new Promise((ok, bad) => { const t = db.transaction('kv').objectStore('kv').getAllKeys(); t.onsuccess = () => ok(t.result); t.onerror = () => bad(t.error); })),
    close: async () => { if (!dbp) return; try { (await dbp).close(); } catch(e) {} dbp = null; }
  };
})();
/* ---------- VAULT: with App lock on, everything the app keeps inside the phone is encrypted (AES-GCM 256).
   The data key is random. It is stored only "wrapped" (encrypted) by a key made from your PIN, and once more by a key
   made from your recovery code (PBKDF2, 310,000 rounds), so neither the PIN nor the data can be read from the phone's storage.
   Optional: also by a security answer (600,000 rounds) and by a random key kept only in the teacher's own Google cloud space. ---------- */
const VAULT = (() => {
  const LK = 'kccLock', IT = 310000, te = new TextEncoder(), td = new TextDecoder();
  const rnd = n => crypto.getRandomValues(new Uint8Array(n));
  const b64 = u => { u = new Uint8Array(u); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function kdf(pass, salt, it){ const base = await crypto.subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({name:'PBKDF2', salt, iterations:it, hash:'SHA-256'}, base, {name:'AES-GCM', length:256}, false, ['encrypt', 'decrypt']); }
  async function seal(k, bytes){ const iv = rnd(12); return {iv:b64(iv), ct:b64(await crypto.subtle.encrypt({name:'AES-GCM', iv}, k, bytes))}; }
  async function unseal(k, o){ return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM', iv:ub64(o.iv)}, k, ub64(o.ct))); }
  const normRec = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  // security answer: case, spaces and punctuation do not matter (“Ram Lal” = “ramlal”); Hindi letters are kept
  const normAns = a => String(a || '').toLowerCase().normalize('NFC').replace(/[^a-z0-9\u0900-\u097f]/g, '');
  let cfg = null; try { cfg = JSON.parse(localStorage.getItem(LK)); } catch(e) {}
  let key = null, raw = null, plain = false, readyOk = null;
  const ready = new Promise(ok => { readyOk = ok; });
  const isV2 = () => !!(cfg && cfg.v === 2);
  if (!isV2()) readyOk();
  const saveCfg = () => { try { if (cfg) localStorage.setItem(LK, JSON.stringify(cfg)); else localStorage.removeItem(LK); } catch(e) {} };
  async function useRaw(r){ raw = r; key = await crypto.subtle.importKey('raw', r, 'AES-GCM', false, ['encrypt', 'decrypt']); readyOk(); }
  const isEnc = v => !!(v && typeof v === 'object' && v.__kv === 1 && v.ct);
  const prep = v => v instanceof Blob ? v : JSON.stringify(v === undefined ? null : v);
  async function pack(pre){ const b = pre instanceof Blob, bytes = b ? new Uint8Array(await pre.arrayBuffer()) : te.encode(pre), iv = rnd(12); return {__kv:1, b:b ? 1 : 0, t:b ? pre.type : '', iv, ct:await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, bytes)}; }
  async function unpack(r){ const bytes = await crypto.subtle.decrypt({name:'AES-GCM', iv:r.iv}, key, r.ct); return r.b ? new Blob([bytes], {type:r.t || ''}) : JSON.parse(td.decode(bytes)); }
  // every save/read of one key waits for the one before it, so the order never changes
  const q = {};
  const chain = (k, f) => { const p = (q[k] || Promise.resolve()).catch(Err.quiet).then(f); q[k] = p; return p; };
  const IDB = {
    get: k => chain(k, async () => { const v = await RAWDB.get(k); if (!isEnc(v)) return v; await ready; return unpack(v); }),
    set: (k, v) => { if (!isV2() || plain) { if (!Object.keys(q).length) return RAWDB.set(k, v); return chain(k, () => RAWDB.set(k, v)); } const pre = prep(v); return chain(k, async () => { await ready; return RAWDB.set(k, await pack(pre)); }); },
    del: k => chain(k, () => RAWDB.del(k))
  };
  async function convertAll(toEnc, prog){
    const ks = await RAWDB.keys(); let i = 0;
    for (const k of ks){
      await chain(k, async () => { const v = await RAWDB.get(k); if (toEnc && !isEnc(v)) await RAWDB.set(k, await pack(prep(v))); else if (!toEnc && isEnc(v)) await RAWDB.set(k, await unpack(v)); });
      if (prog) prog(++i, ks.length);
    }
  }
  return {
    IDB, normRec,
    get cfg(){ return cfg; },
    setLegacy(c){ cfg = c; saveCfg(); },          // old 4-digit lock (no encryption); kept only until the PIN is changed
    get enc(){ return isV2(); },
    get open(){ return !!key; },
    wait: () => ready,
    saveCfg,
    async tryPin(pin){ if (!isV2()) return false; try { await useRaw(await unseal(await kdf(pin, ub64(cfg.salt), cfg.it || IT), cfg.wp)); return true; } catch(e) { return false; } },
    async tryRec(code){ if (!isV2() || !cfg.wr) return false; try { await useRaw(await unseal(await kdf(normRec(code), ub64(cfg.rsalt), cfg.it || IT), cfg.wr)); return true; } catch(e) { return false; } },
    normAns,
    // 3rd way in: a security question. The data key is wrapped once more by a key made from the answer (600,000 rounds — slow to guess)
    get qa(){ return isV2() && cfg.wq ? cfg.q : null; },
    async setQA(question, answer){ if (!isV2() || !raw) throw new Error('locked'); const s = rnd(16), it = 600000; cfg = {...cfg, q:String(question).slice(0, 120), qsalt:b64(s), qit:it, wq:await seal(await kdf(normAns(answer), s, it), raw)}; saveCfg(); },
    clearQA(){ if (!cfg) return; const c = {...cfg}; delete c.q; delete c.qsalt; delete c.qit; delete c.wq; cfg = c; saveCfg(); },
    async tryQA(answer){ if (!isV2() || !cfg.wq) return false; try { await useRaw(await unseal(await kdf(normAns(answer), ub64(cfg.qsalt), cfg.qit || 600000), cfg.wq)); return true; } catch(e) { return false; } },
    // 4th way in: a random key kept only in the teacher's own cloud space (Google login); this phone keeps the data key wrapped by it
    get cloud(){ return !!(isV2() && cfg.wc); },
    async makeCloud(){ if (!isV2() || !raw) throw new Error('locked'); const ck = rnd(32), k = await crypto.subtle.importKey('raw', ck, 'AES-GCM', false, ['encrypt', 'decrypt']); const wc = await seal(k, raw); return {ck:b64(ck), done:() => { cfg = {...cfg, wc}; saveCfg(); }}; },
    clearCloud(){ if (!cfg) return; const c = {...cfg}; delete c.wc; cfg = c; saveCfg(); },
    async tryCloud(ckB64){ if (!isV2() || !cfg.wc) return false; try { const k = await crypto.subtle.importKey('raw', ub64(ckB64), 'AES-GCM', false, ['decrypt']); await useRaw(await unseal(k, cfg.wc)); return true; } catch(e) { return false; } },
    // set a new PIN (and a new recovery code). The first time, the data key is made and everything inside the app is encrypted.
    async setPin(pin, prog){
      const first = !isV2() || !raw; if (first && isV2() && !raw) throw new Error('locked');
      if (!raw) await useRaw(rnd(32));
      const salt = rnd(16), rsalt = rnd(16), rc = recoveryCodeV(), old = cfg || {};
      const n = {v:2, len:pin.length, it:IT, salt:b64(salt), wp:await seal(await kdf(pin, salt, IT), raw), rsalt:b64(rsalt), wr:await seal(await kdf(normRec(rc), rsalt, IT), raw), after:old.after ?? 1, idle:old.idle ?? 5};
      if (!first){ for (const k of ['q', 'qsalt', 'qit', 'wq', 'wc']) if (old[k] != null) n[k] = old[k]; }   // same data key → security question and Google reset keep working
      cfg = n; saveCfg();                         // saved first: the wrapped key is safe even if the phone stops half-way
      await convertAll(true, prog);
      return rc;
    },
    // App lock off: decrypt everything and forget the key
    async off(prog){ if (!isV2()) { cfg = null; saveCfg(); return; } await ready; plain = true; try { await convertAll(false, prog); cfg = null; saveCfg(); key = null; raw = null; } finally { plain = false; } },
    // backup files: locked with a password of their own (so they open on any phone)
    async sealFile(pass, str){ const salt = rnd(16), box = await seal(await kdf(pass, salt, IT), te.encode(str)); return JSON.stringify({app:'kcc-test-maker', enc:2, it:IT, salt:b64(salt), ...box}); },
    async openFile(pass, j){ return td.decode(await unseal(await kdf(pass, ub64(j.salt), j.it || IT), j)); }
  };
})();
function recoveryCodeV(){ const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', v = crypto.getRandomValues(new Uint8Array(12)); return [...v].map(x => A[x % A.length]).join('').replace(/(.{4})(.{4})(.{4})/, '$1-$2-$3'); }
const IDB = VAULT.IDB;
let bank = [], useLS = false, cover = null;
Store.define('bank', {label:'the question bank', custom:true, get:() => bank, set:v => { bank = v; }, sync:{part:'bank', arr:true, id:'id'}});
const sampleBank = () => SAMPLE.map(q => ({id:uid(),cls:'X',ch:QE,diff:'Medium',marks:SEC_MARKS[q.sec],...q}));
const S_HAD = load('kccSettings', null) != null;
let S = Object.assign({qnFmt:'n',dfSel:[],cpSel:'',mode:'test',cls:'X',title:'Class Test – Quadratic Equations',time:'',date:'',showMarks:true,sets:1,setMode:'shuffle',preset:'class20',secs:null,chapters:[],picks:[],inst:'',line2:'',teacher:'',logo:null,
  avoid:true,mix:{on:false,e:30,m:50,h:20},weights:{on:false,map:{}},cols:1,instrOn:false,instr:'',coverOn:false,myPats:[],
  pick:'random',chosen:[],bp:{},style:'simple',testName:'Practice Test',testNo:'01',chNo:'',chName:'',topics:'',subject:'Mathematics',phone:'',brand:'',slogan:'',bw:false,fmt:'docx',arCodes:true,keepQ:false,bkGroup:'type',bkMax:0,bkAns:'',bkSol:false,bkTags:false,font:'Cambria',fsz:11,margin:'normal',space:'none',spStyle:'lines',mkSkip1:true,border:'none',wmOn:true,lvIcon:false,wsType:'Practice',tags:[],tpSel:[],tagSel:[],folders:[],fdSel:[]}, load('kccSettings', {}));
function applyPreset(p){
  S.preset = p;
  if (p.startsWith('my:')){
    const P = (S.myPats || []).find(x => 'my:' + x.id === p); if (!P) return applyPreset('class20');
    Object.assign(S, clone({mode:P.mode, time:P.time, secs:P.secs, cols:P.cols, instrOn:P.instrOn, instr:P.instr, mix:P.mix, showMarks:P.showMarks, title:P.title || S.title}));
    return;
  }
  const P = PRESETS[p]; S.mode = P.mode; S.time = P.time; S.secs = {}; for (const k in P.secs){ const [on,c,m,o] = P.secs[k]; S.secs[k] = {on:!!on,count:c,marks:m,or:o || 0}; }
}
if (!S.secs) applyPreset(S.preset);
if (!Array.isArray(S.headers)){ S.headers = S_HAD && [HEADERS.kcc[0], HEADERS.dev[0]].includes(S.inst) || S.phone === '7011185598' ? [HEADERS.kcc.slice(), HEADERS.dev.slice()] : []; }
if (S.setupDone == null) S.setupDone = S_HAD;
const brandTxt = () => (S.brand || '').trim() || (S.inst || '').split(/\s+/).filter(w => /^[A-Za-z]/.test(w) && !/^(of|the|and|&)$/i.test(w)).map(w => w[0].toUpperCase()).join('').slice(0, 4) || 'TP';
function saveS(){ fbMark(); if (!store('kccSettings', S)) status('Could not save settings (browser storage is full or blocked).', true); }
let bankRev = 0;   // goes up on every change to the question bank (lets screens reuse work done earlier)
function saveBank(){ bankRev++; return Store.save('bank'); }
async function loadData(){
  await VAULT.wait();   // with App lock on, nothing is read until the PIN opens the data key
  // 1) can the phone's main storage (IndexedDB) be opened at all? Only if it cannot, switch to the small backup storage.
  let idbOk = true;
  try { await RAWDB.keys(); } catch(e) { idbOk = false; Err.log(e, 'open phone storage'); }
  if (idbOk){
    const bad = [];
    try {
      let b = await IDB.get('bank');
      if (!Array.isArray(b)){ b = load('kccBank', null) || sampleBank(); await IDB.set('bank', b); try { localStorage.removeItem('kccBank'); } catch(e) {} }
      bank = b; if (migrateFolders(bank)) await IDB.set('bank', bank);
    } catch(e) { Err.log(e, 'load · question bank'); bad.push('question bank'); Store.markFailed('bank'); }
    try { cover = (await IDB.get('cover')) || null; } catch(e) { Err.log(e, 'load · cover page'); cover = null; }
    // 2) papers, students, results, planner, notes, old sessions, library (see Store.define in each module) — each one separately
    bad.push(...await Store.loadAll());
    if (bad.length) status(`Some saved data could not be opened: ${bad.join(', ')}. Nothing has been deleted. Close the app fully and open it again; if this stays, send Settings → Problems log.`, true);
    return;
  }
  try { throw new Error('IndexedDB not available'); } catch(e) { Err.log(e, 'load data'); useLS = true; bank = load('kccBank', null) || sampleBank(); try { await Store.loadAll(); } catch(e2) { Err.log(e2, 'load data (backup storage)'); } status('This browser blocked the app’s main storage, so only a small backup storage is used. Download a backup file regularly.', true); }
}
/* ---------- folders: NCERT, Exemplar, PYQ ... (q.fd = folder, q.yr = year / paper) ---------- */
const FOLDERS = ['NCERT','NCERT Exemplar','RD Sharma','RS Aggarwal','PYQ','CBSE Sample Paper','KCC Material','Other'];
function folderList(){ return [...new Set([...FOLDERS, ...(S.folders || []), ...bank.map(q => q.fd).filter(Boolean)])]; }
function migrateFolders(list){ let n = 0; list.forEach(q => { if (!q.fd && q.src){ const m = String(q.src).match(/(CBSE|PYQ)\s*(\d{4}.*)?/i); if (m){ q.fd = 'PYQ'; if (m[2] && !q.yr) q.yr = m[2].trim(); n++; } } }); return n; }
const inFd = q => !(S.fdSel || []).length || S.fdSel.includes(q.fd || '');
/* ---------- topics, tags, status ---------- */
const TAGS = ['HOTS','Competency-based','Case-based','Most Expected','Important','Must Do','Has Figure'];
function tagList(){ return [...new Set([...TAGS, ...(S.tags || []), ...bank.flatMap(q => q.tags || [])])]; }
const okSt = q => (q.st || 'approved') === 'approved';
const inTp = q => !(S.tpSel || []).length || S.tpSel.includes(q.tp || '');
const inTag = q => !(S.tagSel || []).length || (q.tags || []).some(t => S.tagSel.includes(t));
const TY_NAME = {R:'Remembering & Understanding', A:'Applying', E:'Analysing, Evaluating & Creating'}, TY_SHORT = {R:'Remember/Understand', A:'Apply', E:'Analyse/Evaluate'};
const tyOf = v => { const d = String(v || '').trim().toLowerCase(); return /^(r|u|k)/.test(d) ? 'R' : /^ap/.test(d) ? 'A' : /^(an|ev|cr|e\b|hots)/.test(d) ? 'E' : ''; };
// Competency-focused: MCQs, A-R, case studies, and anything tagged Competency-based / Case-based (CBSE counts these)
const isComp = (q, key) => key === 'A' || key === 'E' || !!q.ar || (q.tags || []).some(t => t === 'Competency-based' || t === 'Case-based');
const inPb = q => !S.pb || S.cls !== 'X' || !q.pb || q.pb === S.pb;
const inChk = q => !S.onlyChk || !!q.chk;
const inDf = q => !(S.dfSel || []).length || S.dfSel.includes(q.diff || 'Medium');
const inCp = q => !S.cpSel || (S.cpSel === 'comp') === isComp(q, q.sec);
// marks tag printed after a question? (1-mark questions skip it when “not on 1-mark” is chosen: the section heading already says 1 mark each)
const marksOn = sec => !!(S.showMarks && S.mode === 'test' && !(S.mkSkip1 && sec && sec.marks === 1));
const usable = q => okSt(q) && inFd(q) && inTp(q) && inTag(q) && inPb(q) && inChk(q) && inDf(q) && inCp(q);
/* question number as printed: 1.  Q1.  Q.1  (1)  or A1. (restarts in each section) */
let QNB = {key:'', base:0};
const qnSec = (key, n) => { QNB = {key, base:n}; };
const QN = n => { const f = S.qnFmt || 'n', k = f === 'sec' ? n - QNB.base : n; return f === 'Q' ? `Q${k}.` : f === 'Qd' ? `Q.${k}` : f === 'par' ? `(${k})` : f === 'sec' ? `${QNB.key}${k}.` : `${k}.`; };
function fillTopicLists(cls, ch){
  const src = bank.filter(q => (!cls || q.cls === cls) && (!ch || q.ch === ch));
  const fill = (id, vals) => { const d = $(id); d.textContent = ''; [...new Set(vals.filter(Boolean))].sort().forEach(v => { const o = el('option'); o.value = v; d.append(o); }); };
  fill('tpList', src.map(q => q.tp)); fill('stpList', src.map(q => q.stp));
}
let formTags = [];
function renderFormTags(){
  const box = $('fTags'); box.textContent = '';
  tagList().forEach(t => { const b = el('button', t); b.type = 'button'; if (formTags.includes(t)) b.className = 'on'; b.addEventListener('pointerdown', e => e.preventDefault()); b.onclick = () => { formTags = formTags.includes(t) ? formTags.filter(x => x !== t) : formTags.concat(t); renderFormTags(); }; box.append(b); });
}
function fillFolderSelects(){
  document.querySelectorAll('select.fdsel').forEach(sel => {
    const keep = sel.options.length ? sel.value : null, all = sel.dataset.all; sel.textContent = '';
    if (all){ const o = el('option', all); o.value = '*'; sel.append(o); }
    folderList().forEach(f => { const o = el('option', f); o.value = f; sel.append(o); });
    const o = el('option', all ? 'Unsorted (no folder)' : 'No folder'); o.value = ''; sel.append(o);
    sel.value = [...sel.options].some(x => x.value === keep) ? keep : (all ? '*' : '');
  });
}
function renderFolders(){
  const box = $('fdChips'); if (!box) return; box.textContent = '';
  const cur = $('lFd').value;
  const chip = (lab, v, n) => { const b = el('button', `${lab} (${n})`); b.type = 'button'; if (cur === v) b.className = 'on'; b.onclick = () => { $('lFd').value = v; renderList(); $('list').scrollIntoView({behavior:'smooth'}); }; box.append(b); };
  chip('All', '*', bank.length);
  folderList().forEach(f => chip(f, f, bank.filter(q => q.fd === f).length));
  const un = bank.filter(q => !q.fd).length; if (un) chip('Unsorted', '', un);
}
function alertBank(){ status('Could not save the bank in this browser. Download a backup now.', true); }

let paper = null, cur = 0, mkStep = 0, mkNextStep = null;
KCCAPP.mods.push("storage");
