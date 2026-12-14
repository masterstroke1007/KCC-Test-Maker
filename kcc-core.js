/* KCC Teacher Pro · module “core” — Shared helpers · Err (errors + Problems log) · UI (reusable pieces) · Store (all data) · Safe/esc (escaping, cleaning) · Net (online/offline) · retry · Dep (internet libraries) · status pill
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v50. */
const $ = id => document.getElementById(id);
// destructive buttons (delete / remove / erase / clear…) are always shown in red, wherever they are made
const DANGER_RE = /^\s*(🗑|✕ |Delete|Remove|Erase|Clear|Reset|Discard|Log out &(amp;)? erase|Start new session|Forget|Cancel subscription|Withdraw|Mark left)/i;
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; if (t === 'button' && x && DANGER_RE.test(x) && !/\bmain\b/.test(c || '')) e.classList.add('danger'); return e; };
const TYPES = {A:['Multiple Choice Questions','MCQ'],B:['Very Short Answer Questions','VSA'],C:['Short Answer Questions','SA'],D:['Long Answer Questions','LA'],E:['Case Study Based Questions','Case']};
const PRESETS = {
  board:{mode:'test',time:'3 Hours',secs:{A:[1,20,1],B:[1,5,2,2],C:[1,6,3,2],D:[1,4,5,2],E:[1,3,4]}},
  unit40:{mode:'test',time:'1½ Hours',secs:{A:[1,10,1],B:[1,4,2],C:[1,3,3],D:[1,1,5],E:[1,2,4]}},
  class20:{mode:'test',time:'45 Minutes',secs:{A:[1,6,1],B:[1,2,2],C:[1,2,3],D:[0,1,5],E:[1,1,4]}},
  ws:{mode:'worksheet',time:'',secs:{A:[1,10,1],B:[1,5,2],C:[1,5,3],D:[1,2,5],E:[0,1,4]}}
};
const HEADERS = {kcc:['Krishna Coaching Centre','Thana Road, Opp. HDFC Bank, Najafgarh','Manoj Sir'],dev:['The Dev Public School','','Mathematics']};
const MATHS_CH = null;
const CHAPTERS = {
  IX:['Number Systems','Polynomials','Coordinate Geometry','Linear Equations in Two Variables',"Introduction to Euclid's Geometry",'Lines and Angles','Triangles','Quadrilaterals','Circles',"Heron's Formula",'Surface Areas and Volumes','Statistics'],
  XI:['Sets','Relations and Functions','Trigonometric Functions','Complex Numbers and Quadratic Equations','Linear Inequalities','Permutations and Combinations','Binomial Theorem','Sequences and Series','Straight Lines','Conic Sections','Introduction to Three Dimensional Geometry','Limits and Derivatives','Statistics','Probability'],
  X:['Real Numbers','Polynomials','Pair of Linear Equations in Two Variables','Quadratic Equations','Arithmetic Progressions','Triangles','Coordinate Geometry','Introduction to Trigonometry','Some Applications of Trigonometry','Circles','Areas Related to Circles','Surface Areas and Volumes','Statistics','Probability'],
  XII:['Relations and Functions','Inverse Trigonometric Functions','Matrices','Determinants','Continuity and Differentiability','Application of Derivatives','Integrals','Application of Integrals','Differential Equations','Vector Algebra','Three Dimensional Geometry','Linear Programming','Probability']
};
const AR_OPTS = ['Both Assertion (A) and Reason (R) are true and Reason (R) is the correct explanation of Assertion (A).','Both Assertion (A) and Reason (R) are true but Reason (R) is not the correct explanation of Assertion (A).','Assertion (A) is true but Reason (R) is false.','Assertion (A) is false but Reason (R) is true.'];
const SETS = ['Set A','Set B','Set C'];
const SEC_MARKS = {A:1,B:2,C:3,D:5,E:4};

/* ---------- storage ---------- */
function load(k, d){ try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch(e) { return d; } }
function store(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch(e) { return false; } }
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);
function clone(o){ return JSON.parse(JSON.stringify(o)); }
const norm = t => String(t || '').toLowerCase().replace(/[\s.,;:!?'"()\[\]{}–—\-_]+/g, '');
/* ---------- ERRORS: one place that turns any error into a plain message, keeps a short log, and shows it ----------
   Err.text(e)            → message a teacher can understand (storage full, no internet, wrong password, cloud refused…)
   Err.show(where, e, ctx) → logs it and shows it in the given message line (or the main status line)
   Err.guard(fn, where)   → wraps a button handler: any error is caught, logged and shown — nothing fails silently
   Settings → “Problems log” lists the last 40 problems, with a Copy button to send them for help. */
const Err = (() => {
  const LOG = 'kccErrLog', MAX = 40;
  const codeOf = e => { const c = e && e.code; return String((typeof c === 'string' && c) || (e && e.name) || ''); };   // DOMException.code is a number: use its name
  function text(e){
    if (e == null || e === 0) return 'Something went wrong. Please try again.';
    if (typeof e === 'string') return e;
    if (e.userMsg) return e.userMsg;
    const c = codeOf(e), m = String(e.message || ''), cm = c + ' ' + m;
    if (/QuotaExceeded|quota|NS_ERROR_DOM_QUOTA/i.test(cm)) return 'Phone storage is full. Free some space (or delete old automatic copies / library PDFs) and try again.';
    if (c === 'cancel' || c === 'AbortError') return 'Cancelled.';
    if (c === 'badpass' || (c === 'OperationError' && !m)) return 'Wrong PIN or password.';
    if (c === 'NotAllowedError' || c === 'SecurityError') return 'The phone did not allow this. Check the permission for this site in Chrome settings.';
    if (c === 'InvalidStateError' || c === 'UnknownError' || c === 'VersionError') return 'The app storage had a problem. Close the app fully and open it again. Your data is not lost.';
    if (/^(net|timeout)$/.test(c) || /network|failed to fetch|offline|unavailable|load failed/i.test(cm)) return 'No internet right now. Your data is safe on this phone; try again when online.';
    if (c.includes('/') || /^(permission-denied|not-found|failed-precondition|incomplete|verify|nologin|nocfg|unauthenticated|resource-exhausted)$/.test(c)) return typeof fbText === 'function' ? fbText(e) : 'Cloud problem: ' + c;
    if (e instanceof SyntaxError) return 'The file or data could not be read (it may be damaged).';
    return m || c || 'Something went wrong. Please try again.';
  }
  function list(){ return load(LOG, []); }
  function log(e, where){
    try {
      const l = list(), msg = text(e), raw = e && (e.stack || e.message || e.code) ? String(e.stack || e.message || e.code).slice(0, 400) : String(e).slice(0, 200);
      if (l[0] && l[0].msg === msg && l[0].where === where && Date.now() - l[0].at < 5000) { l[0].n = (l[0].n || 1) + 1; }
      else l.unshift({at:Date.now(), where:where || '', msg, raw});
      store(LOG, l.slice(0, MAX));
    } catch(x) {}
  }
  function show(where, e, target){
    log(e, where); const t = text(e);
    if (target) UI.msg(target, t, true); else if (typeof status === 'function') status(t, true);
    return t;
  }
  const guard = (fn, where, target) => async function(...a){ try { return await fn.apply(this, a); } catch(e) { show(where, e, target); } };
  const clear = () => store(LOG, []);
  const quiet = e => log(e, 'background');
  // anything that escapes is still recorded (and shown once, softly)
  let lastShown = 0;
  window.addEventListener('error', ev => { if (!ev.error && !ev.message) return; log(ev.error || ev.message, 'page' + (ev.filename ? ' · ' + ev.filename.split('/').pop().split('?')[0] + ':' + ev.lineno : '')); });
  window.addEventListener('unhandledrejection', ev => { const r = ev.reason; log(r, 'background'); if (Date.now() - lastShown > 15000 && typeof status === 'function' && r && !/cancel|AbortError/.test(codeOf(r))){ lastShown = Date.now(); try { status('Problem: ' + text(r), true); } catch(x) {} } });
  return {text, log, show, guard, list, clear, quiet};
})();

/* ---------- UI: small building blocks used all over the app ----------
   UI.msg(target, text, isError)   – a message line (id or element)
   UI.sure(btn, 'Tap again to …')  – “tap twice to confirm”: false on the first tap, true on the second (resets after 6 s)
   UI.item({title, tag, hint, buttons}) – one row in a list (title, small grey line, buttons)
   UI.btn(text, cls, onClick)       – a button whose errors are caught and shown
   UI.busy(btn, asyncFn)            – button disabled while the work runs
   UI.dialog(nodes) / UI.closeDialog() – the pop-up card used for restore previews and similar */
const UI = {
  msg(target, t, err){ const n = typeof target === 'string' ? $(target) : target; if (!n) return; n.textContent = t == null ? '' : String(t); n.classList.toggle('err', !!err); },
  sure(btn, ask){
    if (btn.dataset.sure){ delete btn.dataset.sure; clearTimeout(btn._sureT); btn.classList.remove('confirm'); if (btn._sureTxt != null) btn.textContent = btn._sureTxt; try { if (UNDO_RE.test(btn._sureTxt || '')) Undo.arm(btn._sureTxt); } catch(e) {} return true; }
    btn.dataset.sure = 1; btn._sureTxt = btn.textContent; btn.textContent = ask; btn.classList.add('confirm');   // red if it deletes, amber otherwise
    btn._sureT = setTimeout(() => { if (btn.dataset.sure){ delete btn.dataset.sure; btn.classList.remove('confirm'); btn.textContent = btn._sureTxt; } }, 6000);
    return false;
  },
  // progressive disclosure: a card shows only its title and one line until it is tapped (state kept while the app is open)
  fold(card, openByDefault){
    if (!card || card.classList.contains('fold')) return;
    const h = card.querySelector(':scope > h2'); if (!h) return;
    card.classList.add('fold'); const key = 'fold_' + (card.id || h.textContent.trim().slice(0, 30));
    const first = card.querySelector(':scope > p.hint');
    if (first){ const sum = el('p', (first.textContent.match(/^[^.!?।]*[.!?।]?/) || [''])[0].trim(), 'foldsum'); h.after(sum); }
    const set = on => { card.classList.toggle('open', on); h.setAttribute('aria-expanded', on); try { sessionStorage.setItem(key, on ? '1' : '0'); } catch(e) {} };
    h.tabIndex = 0; h.setAttribute('role', 'button');
    h.onclick = () => set(!card.classList.contains('open'));
    h.onkeydown = e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); h.onclick(); } };
    let saved = null; try { saved = sessionStorage.getItem(key); } catch(e) {}
    set(saved == null ? !!openByDefault : saved === '1');
  },
  btn(text, cls, onClick, where){ const b = el('button', text, cls || 'small'); b.type = 'button'; if (onClick) b.onclick = Err.guard(onClick, where || text); return b; },
  item({title, tag, hint, buttons} = {}){
    const it = el('div', null, 'item');
    if (title != null) it.append(el('b', title)); if (tag != null) it.append(el('div', tag, 'tag')); if (hint) it.append(el('div', hint, 'hint'));
    if (buttons && buttons.length){ const b = el('div', null, 'b'); buttons.filter(Boolean).forEach(x => b.append(x)); it.append(b); }
    return it;
  },
  async busy(btn, fn){ if (btn) btn.disabled = true; try { return await fn(); } finally { if (btn) btn.disabled = false; } },
  // short message at the bottom after every action; opt = {err, undo:fn, act:[label, fn], ms}
  toast(text, opt = {}){
    if (!text) return; let d = $('kccToast');
    if (!d){ d = el('div'); d.id = 'kccToast'; d.setAttribute('role', 'status'); d.setAttribute('aria-live', 'polite'); document.body.append(d); }
    clearTimeout(d._t); d.textContent = ''; d.className = opt.err ? 'err' : '';
    const msg = String(text).trim(), ok = !opt.err && !/^[✓✔⚠️❌🗑]/u.test(msg);
    d.append(el('span', (opt.err ? '⚠️ ' : ok ? '✓ ' : '') + msg));
    const btn = (lab, fn) => { const b = el('button', lab); b.type = 'button'; b.onclick = () => { d.classList.remove('show'); try { fn(); } catch(e) { Err.log(e, 'toast'); } }; d.append(b); };
    if (opt.undo) btn('Undo', opt.undo); if (opt.act) btn(opt.act[0], opt.act[1]);
    const x = el('button', '✕', 'tx'); x.type = 'button'; x.setAttribute('aria-label', 'Close message'); x.onclick = () => d.classList.remove('show'); d.append(x);
    requestAnimationFrame(() => d.classList.add('show'));
    d._t = setTimeout(() => d.classList.remove('show'), opt.ms || (opt.undo || opt.act ? 7000 : opt.err ? 6000 : 2600));
  },
  dialog(nodes){ const box = $('rpBox'), body = $('rpBody'); body.textContent = ''; [].concat(nodes).filter(Boolean).forEach(n => body.append(n)); box.classList.remove('hide'); box.scrollTop = 0; return body; },
  closeDialog(){ $('rpBox').classList.add('hide'); $('rpBody').textContent = ''; }
};

/* ---------- DATA: one register of everything the app keeps (questions, papers, students, marks, planner, notes, library, old sessions).
   Each module registers its data once with Store.define(name, {…}); after that the whole app uses the same calls:
     Store.save(name)  – save one kind of data (phone storage, cloud-change mark, read-only check, error message — all in one place)
     Store.loadAll()   – load everything at start          Store.on(name, fn) – run fn after that data changes
   Backups, automatic copies, full restore and two-phone sync all read this register, so a new kind of data needs adding only here. */
const Store = (() => {
  const reg = new Map(), subs = {}, failed = new Set();   // failed = could not be read at start: never saved over, so nothing is lost
  function define(name, o){
    reg.set(name, Object.assign({name, idb:name, ls:'kcc' + name[0].toUpperCase() + name.slice(1), label:name, def:() => [], readOnly:() => false, after:[]}, o));
  }
  const info = n => { const o = reg.get(n); if (!o) throw new Error('Unknown data: ' + n); return o; };
  const get = n => info(n).get();
  const set = (n, v) => { failed.delete(n); return info(n).set(v == null ? info(n).def() : v); };
  function emit(n){ (subs[n] || []).forEach(f => { try { f(); } catch(e) { Err.log(e, 'after change · ' + n); } }); }
  function save(n){
    const o = info(n);
    if (o.readOnly()){ if (typeof roNote === 'function') roNote(); return Promise.resolve(false); }
    if (failed.has(n)){ status(`${o.label} could not be opened when the app started, so it is not saved now (your old data is kept safe). Close the app fully and open it again.`, true); return Promise.resolve(false); }
    fbMark(); o.after.forEach(f => { try { f(); } catch(e) { Err.log(e, 'after save · ' + n); } });
    const v = o.get();
    const p = useLS ? (store(o.ls, v) ? Promise.resolve(true) : Promise.reject({name:'QuotaExceededError'})) : IDB.set(o.idb, v);
    emit(n);
    return p.then(() => true, e => { Err.log(e, 'save · ' + n); status(`Could not save ${o.label}. ${Err.text(e)}${n === 'bank' ? ' Download a backup now.' : ''}`, true); return false; });
  }
  // each kind of data loads on its own: one bad item no longer stops the rest (or pushes the app into backup storage)
  async function loadAll(){
    const bad = [];
    for (const o of reg.values()){
      if (o.custom) continue;
      try {
        const v = useLS ? load(o.ls, null) : await IDB.get(o.idb);
        o.set(o.merge ? o.merge(v) : (v == null ? o.def() : v));
      } catch(e) { Err.log(e, 'load · ' + o.name); failed.add(o.name); bad.push(o.label); try { o.set(o.def()); } catch(e2) {} }
    }
    return bad;
  }
  const saveAll = () => Promise.all([...reg.keys()].map(save));
  const on = (n, f) => { (subs[n] = subs[n] || []).push(f); };
  return {define, info, get, set, save, saveAll, loadAll, on, names:() => [...reg.keys()], failed:() => [...failed], markFailed:n => failed.add(n)};
})();

/* ---------- SAFE HTML: every piece of text from a person, a file or the cloud is escaped before it goes into HTML,
   and every place that turns HTML text into page content goes through Safe.set / Safe.frag, which removes anything that
   could run code (scripts, frames, on…= handlers, javascript: links, unsafe pictures) — a second guard if one escape is missed.
     esc(text)        – text → safe for HTML and inside "quoted" attributes
     safeImg(src)     – keeps only real pictures (data:image/png|jpeg|gif|webp, blob:, https:), else ''
     safeUrl(url)     – keeps only https:// links (and wa.me / tel: / sms: built by the app), else ''
     cleanText(text)  – removes invisible control characters and limits length (for imported text)
     Safe.set(el, html) / Safe.frag(html) / Safe.html(html) – sanitised HTML */
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/`/g, '&#96;');
const IMG_RE = /^data:image\/(png|jpe?g|gif|webp|bmp);base64,[A-Za-z0-9+/]+=*$/;
function safeImg(v){
  if (v && typeof v === 'object') v = v.data || v.src || '';
  v = String(v || '').trim();
  if (v.startsWith('data:')) return IMG_RE.test(v) ? v : '';
  if (/^blob:/.test(v)) return v;
  if (/^https:\/\/[^\s"'<>]+$/.test(v)) return v;
  if (/^(\.\/)?[\w-]+\.(png|jpe?g|webp|gif)$/.test(v)) return v;   // the app's own icons
  return '';
}
function safeUrl(v, more){ v = String(v || '').trim(); if (/^https:\/\/[^\s"'<>]+$/i.test(v)) return v; if (more && /^(tel|sms):[+\d][\d\s?=&%.\w-]*$/i.test(v)) return v; return ''; }
const cleanText = (s, max = 200000) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁦-⁩]/g, '').slice(0, max);
/* ---------- UNDO: after any confirmed Delete / Remove / Clear, the app keeps a copy of the data for a few seconds; “Undo” puts it back ---------- */
const UNDO_RE = /^\s*(🗑|✕|Delete|Remove|Clear|Mark (as )?left|Discard)/i;
const Undo = (() => {
  let snap = null;
  const cp = (n, v) => n === 'bank' ? {ref:v, arr:v.slice(), len:v.length} : {json:JSON.stringify(v)};
  function arm(label){
    const at = Date.now(), data = {}; try { for (const n of Store.names()) data[n] = cp(n, Store.get(n)); data.$S = JSON.stringify(S); } catch(e) { return; }
    snap = {at, data, label};
    setTimeout(() => {
      if (!snap || snap.at !== at) return;
      const ch = changed(); if (!ch.length) return;
      UI.toast(/clear/i.test(label) ? 'Cleared' : /left/i.test(label) ? 'Marked as left' : 'Deleted', {undo:() => restore(at)});
    }, 350);
  }
  function changed(){
    const out = [];
    for (const n of Object.keys(snap.data)){
      if (n === '$S'){ if (JSON.stringify(S) !== snap.data.$S) out.push(n); continue; }
      const v = Store.get(n), o = snap.data[n];
      if (n === 'bank' ? (v !== o.ref || v.length !== o.len || v.some((q, i) => q !== o.arr[i])) : JSON.stringify(v) !== o.json) out.push(n);
    }
    return out;
  }
  function restore(at){
    if (!snap || snap.at !== at) return UI.toast('Too late to undo.', {err:true});
    const ch = changed();
    ch.forEach(n => { if (n === '$S'){ Object.assign(S, JSON.parse(snap.data.$S)); saveS(); return; } const o = snap.data[n]; Store.set(n, n === 'bank' ? o.arr : JSON.parse(o.json)); Store.save(n); });
    snap = null; UI.refresh(); UI.toast('Brought back');
  }
  return {arm, restore};
})();
UI.refresh = () => {   // draw the screen that is open again, at the same place
  try {
    if (typeof renderProfile === 'function' && !$('pfBox').classList.contains('hide')){ renderProfile(); return; }
    const y = window.scrollY, p = navCur().p; navBusy = true; try { go(p); } finally { navBusy = false; } setTimeout(() => window.scrollTo(0, y), 30);
  } catch(e) { Err.log(e, 'refresh'); }
};
const Safe = (() => {
  const DROP = new Set(['script', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'link', 'meta', 'base', 'form', 'noscript', 'template', 'portal', 'foreignobject', 'annotation-xml', 'animate', 'set', 'animatemotion', 'animatetransform', 'handler', 'listener', 'xml']);
  const URLA = /^(src|href|xlink:href|action|formaction|poster|background|data|srcset|lowsrc|dynsrc|ping|cite|longdesc)$/i;
  function okUrl(name, v, tag){
    v = String(v || '').trim().replace(/[\u0000-\u001F\s]+/g, '');
    if (/^data:/i.test(v)) return IMG_RE.test(v) || (tag === 'img' && /^data:image\/svg\+xml[;,]/i.test(v));
    if (/^(blob:|https:|#)/i.test(v)) return true;
    if (/^(mailto|tel|sms):/i.test(v)) return /^href$/i.test(name);
    return !/^[a-z][a-z0-9+.-]*:/i.test(v);   // relative link inside the app
  }
  function clean(root){
    for (const n of [...root.querySelectorAll('*')]){
      const tag = n.localName.toLowerCase();
      if (DROP.has(tag)){ n.remove(); continue; }
      if (tag === 'style'){ n.textContent = n.textContent.replace(/@import[^;]*;?/gi, '').replace(/expression\s*\(|javascript:|behavior\s*:|-moz-binding/gi, 'x'); continue; }
      for (const a of [...n.attributes]){
        const k = a.name.toLowerCase();
        if (k.startsWith('on') || k === 'srcdoc' || k === 'formaction' || k === 'is') n.removeAttribute(a.name);
        else if (URLA.test(k) && !okUrl(k, a.value, tag)) n.removeAttribute(a.name);
        else if (k === 'style' && /expression\s*\(|javascript:|behavior\s*:|-moz-binding|url\s*\(\s*['"]?\s*(?!data:image\/|https:|#|blob:)[a-z]+:/i.test(a.value)) n.removeAttribute(a.name);
      }
      if (tag === 'a'){ n.setAttribute('rel', 'noopener noreferrer'); }
    }
    return root;
  }
  function frag(html){ const t = document.createElement('template'); t.innerHTML = String(html == null ? '' : html); return clean(t.content); }
  return {
    frag, clean,
    set(target, html){ const n = typeof target === 'string' ? $(target) : target; n.textContent = ''; n.append(frag(html)); return n; },
    html(html){ const d = document.createElement('div'); d.append(frag(html)); return d.innerHTML; }
  };
})();

/* ---------- NETWORK: is the phone really online? ----------
   navigator.onLine only says “Wi-Fi/data is on”; Net.check() asks the app's own website, so “online” means the internet really works.
   Net.on(fn) runs fn whenever it changes; the pill at the top (Online / Offline / Saving…) always shows the current state. */
const sleep = ms => new Promise(ok => setTimeout(ok, ms));
const Net = (() => {
  let state = navigator.onLine ? 'online' : 'offline', checking = null, lastOk = Date.now();
  const subs = [];
  function set(s){ const was = state; state = s; if (s === 'online') lastOk = Date.now(); if (was !== s) subs.forEach(f => { try { f(s, was); } catch(e) { Err.log(e, 'network change'); } }); }
  function check(){
    if (checking) return checking;
    checking = (async () => {
      if (!navigator.onLine){ set('offline'); return false; }
      try { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000); const r = await fetch('manifest.webmanifest?ping=' + Date.now(), {cache:'no-store', signal:ctl.signal}); clearTimeout(t); set(r.ok || r.status < 500 ? 'online' : 'offline'); }
      catch(e) { set('offline'); }
      return state === 'online';
    })().finally(() => { checking = null; });
    return checking;
  }
  addEventListener('online', () => check());
  addEventListener('offline', () => set('offline'));
  setInterval(() => { if (state === 'offline' || Date.now() - lastOk > 5 * 60000) check(); }, 20000);   // look again every 20 s while offline
  // wait until online (or give up after ms)
  function waitOnline(ms){ if (state === 'online') return Promise.resolve(true); return new Promise(ok => { const t = setTimeout(() => { off(); ok(false); }, ms); const f = s => { if (s === 'online'){ clearTimeout(t); off(); ok(true); } }; const off = () => { const i = subs.indexOf(f); if (i >= 0) subs.splice(i, 1); }; subs.push(f); }); }
  // a feature that needs the internet calls Net.need('…') first: offline → one clear message instead of a long wait and a strange error
  function need(what){ if (state === 'offline') throw {code:'offline', userMsg:`${what} needs the internet, and this phone is offline right now. Everything else in the app works without internet. Try again when you are connected.`}; }
  return {get online(){ return state === 'online'; }, get state(){ return state; }, check, on:f => subs.push(f), waitOnline, need, failed:() => check()};
})();
Err.isNet = e => { const c = String((e && (e.code || e.name || e.message)) || e || ''); return /^(net|timeout|offline|unavailable|deadline-exceeded|aborted|cancelled)$|network|Failed to fetch|Load failed|AbortError|ERR_INTERNET|TypeError: NetworkError/i.test(c); };

/* ---------- RETRY: try again automatically when the network fails ----------
   retry(fn, {tries, delay, label, onTry}) — waits 1 s, 2.5 s, 6 s … between tries (a little random, so phones do not all retry together);
   while the phone is offline it waits for the internet to come back (up to 30 s) instead of failing at once. Only network problems are retried. */
async function retry(fn, o = {}){
  const tries = o.tries || 3, base = o.delay || 1000, ok = o.retryIf || Err.isNet;
  let last;
  for (let i = 0; i < tries; i++){
    try { return await fn(i); }
    catch(e){
      last = e; if (i === tries - 1 || !ok(e)) break;
      Net.failed();
      const wait = Math.min(o.max || 20000, base * Math.pow(2.5, i)) * (0.8 + Math.random() * 0.4);
      if (o.onTry) try { o.onTry(i + 1, Math.round(wait / 1000), e); } catch(x) {}
      if (!Net.online) await Net.waitOnline(30000); else await sleep(wait);
    }
  }
  throw last;
}

/* ---------- LIBRARIES from the internet (loaded only when a feature first needs them; then kept for offline use) ----------
   Dep.load('pdf' | 'qr' | 'ocr' | 'firebase') — tries 3 times, and if it still fails says exactly what is missing, what it is
   needed for, and what to do (offline? network blocking the site? try mobile data). Dep.status() lists them for the status screen. */
const Dep = (() => {
  const FB = 'https://www.gstatic.com/firebasejs/10.12.2/', PDF = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  const LIBS = {
    firebase:{name:'Cloud (Firebase)', need:'cloud backup, login, the student portal and teachers', urls:[FB + 'firebase-app-compat.js', FB + 'firebase-auth-compat.js', FB + 'firebase-firestore-compat.js'], test:() => !!(window.firebase && firebase.auth && firebase.firestore)},
    pdf:{name:'PDF reader', need:'importing questions from a PDF', urls:[PDF + 'pdf.min.js'], test:() => !!window.pdfjsLib, after:() => { pdfjsLib.GlobalWorkerOptions.workerSrc = PDF + 'pdf.worker.min.js'; }},
    qr:{name:'QR code maker', need:'QR codes on ID cards', urls:['https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'], test:() => !!window.qrcode},
    ocr:{name:'Text recognition', need:'reading photos and scanned PDFs', urls:['https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'], test:() => !!window.Tesseract}
  };
  const st = {};
  function script(url, ms){
    return new Promise((ok, bad) => {
      const old = [...document.scripts].find(s => s.src === url); if (old && old.dataset.ok) return ok(); if (old) old.remove();
      const s = document.createElement('script'); s.src = url;
      const t = setTimeout(() => { s.remove(); bad({code:'timeout'}); }, ms);
      s.onload = () => { clearTimeout(t); s.dataset.ok = 1; ok(); }; s.onerror = () => { clearTimeout(t); s.remove(); bad({code:'net'}); };
      document.head.append(s);
    });
  }
  const host = u => { try { return new URL(u).hostname; } catch(e) { return u; } };
  function why(name, kind){
    const L = LIBS[name], h = host(L.urls[0]);
    const msg = kind === 'offline' ? `${L.name} is needed for ${L.need}. It downloads once from the internet, and this phone is offline now. Connect to the internet and tap “Try again”.`
      : kind === 'broken' ? `${L.name} downloaded but did not start. Close the app fully, open it again and try once more.`
      : `${L.name} (needed for ${L.need}) could not be downloaded from ${h}. The internet works, so this network may be blocking that site — try mobile data instead of this Wi-Fi, then tap “Try again”.`;
    return {code:'dep', dep:name, kind, userMsg:msg};
  }
  async function load(name){
    const L = LIBS[name]; if (!L) throw new Error('Unknown library ' + name);
    if (L.test()){ st[name] = {s:'ok', at:Date.now()}; return true; }
    if (st[name] && st[name].p) return st[name].p;
    const p = (async () => {
      try {
        for (const u of L.urls) await retry(() => script(u, 30000), {tries:3, delay:1500, retryIf:() => true});
        if (!L.test()) throw why(name, 'broken');
        if (L.after) L.after();
        st[name] = {s:'ok', at:Date.now()}; renderNet(); return true;
      } catch(e) {
        const online = await Net.check(), err = e && e.code === 'dep' ? e : why(name, online ? 'blocked' : 'offline');
        st[name] = {s:'failed', at:Date.now(), msg:err.userMsg}; Err.log(err, 'library · ' + L.name); renderNet(); throw err;
      }
    })();
    st[name] = {s:'loading', p}; renderNet();
    return p;
  }
  const status = () => Object.keys(LIBS).map(k => ({key:k, name:LIBS[k].name, need:LIBS[k].need, s:LIBS[k].test() ? 'ok' : (st[k] && st[k].s) || 'not needed yet', msg:st[k] && st[k].msg}));
  return {load, status, LIBS};
})();

/* ---------- STATUS PILL (top of the app): Online · Offline · Saving… · changes waiting — tap it for details ---------- */
function renderNet(){
  const p = $('netPill'); if (!p) return;
  const cloudOn = typeof fbUser !== 'undefined' && !!fbUser, dirty = typeof fbDirty !== 'undefined' && fbDirty, busy = typeof fbBusy !== 'undefined' && fbBusy;
  let cls = 'ok', txt = 'Online';
  if (Net.state === 'offline'){ cls = 'off'; txt = dirty && cloudOn ? 'Offline · changes saved on phone' : 'Offline'; }
  else if (busy){ cls = 'busy'; txt = 'Saving to cloud…'; }
  else if (cloudOn && dirty){ cls = 'wait'; txt = 'Online · changes waiting'; }
  else if (cloudOn){ txt = 'Online · cloud up to date'; }
  p.className = 'netpill ' + cls; p.textContent = txt; p.setAttribute('aria-label', 'Connection: ' + txt + '. Tap for details.');
}
function netDetails(){
  const cloudOn = typeof fbUser !== 'undefined' && !!fbUser;
  const rows = [
    UI.item({title:Net.online ? '🟢 Internet: working' : '🔴 Internet: not available', tag:Net.online ? 'The app can save to the cloud and download what it needs.' : 'You can keep working: everything is saved on this phone and goes to the cloud when the internet is back.'}),
    UI.item({title:cloudOn ? (fbDirty ? '☁ Cloud: changes waiting to be saved' : '☁ Cloud: up to date') : '☁ Cloud: not logged in', tag:cloudOn ? (fbS.last ? 'Last saved: ' + new Date(fbS.last).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'}) : 'Not saved yet') : 'Settings → Cloud backup → Log in with Google.'}),
    el('h3', 'Downloaded parts of the app')
  ].concat(Dep.status().map(d => UI.item({title:`${d.s === 'ok' ? '✅' : d.s === 'failed' ? '⚠️' : d.s === 'loading' ? '⏳' : '▫️'} ${d.name}`, tag:d.s === 'failed' ? d.msg : d.s === 'ok' ? 'Ready (works offline too)' : d.s === 'loading' ? 'Downloading…' : `Downloads the first time you use ${d.need}.`,
    buttons:d.s === 'failed' ? [UI.btn('Try again', 'small', async () => { await Dep.load(d.key); netDetails(); }, 'library retry')] : []})));
  const st = el('p', '', 'status');
  UI.dialog([el('h2', 'Connection'), ...rows, st, el('div', null, 'bar')]);
  const bar = $('rpBody').lastChild;
  bar.append(UI.btn('Check again', 'small main', async () => { UI.msg(st, 'Checking…'); await Net.check(); renderNet(); netDetails(); }, 'check connection'));
  if (cloudOn && Net.online && fbDirty) bar.append(UI.btn('Save to cloud now', 'small', async () => { UI.closeDialog(); await fbUpload(); }, 'cloud save'));
  bar.append(UI.btn('Close', 'small', () => UI.closeDialog()));
}
Net.on((s, was) => {
  renderNet();
  if (typeof status !== 'function' || was == null) return;
  if (s === 'offline') status('You are offline. Keep working — everything is saved on this phone and goes to the cloud when the internet is back.');
  else if (s === 'online' && was === 'offline') status('Back online ✓' + (typeof fbUser !== 'undefined' && fbUser && fbDirty ? ' Saving your changes to the cloud…' : ''));
});
KCCAPP.mods.push("core");
