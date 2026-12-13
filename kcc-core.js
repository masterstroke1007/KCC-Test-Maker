/* KCC Teacher Pro · module “core” — Shared helpers · Err (one error handler + Problems log) · UI (reusable pieces) · Store (one register of all data) · Safe/esc/safeImg (escaping and cleaning of HTML, pictures, links)
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v40. */
const $ = id => document.getElementById(id);
const el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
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
    if (btn.dataset.sure){ delete btn.dataset.sure; clearTimeout(btn._sureT); if (btn._sureTxt != null) btn.textContent = btn._sureTxt; return true; }
    btn.dataset.sure = 1; btn._sureTxt = btn.textContent; btn.textContent = ask;
    btn._sureT = setTimeout(() => { if (btn.dataset.sure){ delete btn.dataset.sure; btn.textContent = btn._sureTxt; } }, 6000);
    return false;
  },
  btn(text, cls, onClick, where){ const b = el('button', text, cls || 'small'); b.type = 'button'; if (onClick) b.onclick = Err.guard(onClick, where || text); return b; },
  item({title, tag, hint, buttons} = {}){
    const it = el('div', null, 'item');
    if (title != null) it.append(el('b', title)); if (tag != null) it.append(el('div', tag, 'tag')); if (hint) it.append(el('div', hint, 'hint'));
    if (buttons && buttons.length){ const b = el('div', null, 'b'); buttons.filter(Boolean).forEach(x => b.append(x)); it.append(b); }
    return it;
  },
  async busy(btn, fn){ if (btn) btn.disabled = true; try { return await fn(); } finally { if (btn) btn.disabled = false; } },
  dialog(nodes){ const box = $('rpBox'), body = $('rpBody'); body.textContent = ''; [].concat(nodes).filter(Boolean).forEach(n => body.append(n)); box.classList.remove('hide'); box.scrollTop = 0; return body; },
  closeDialog(){ $('rpBox').classList.add('hide'); $('rpBody').textContent = ''; }
};

/* ---------- DATA: one register of everything the app keeps (questions, papers, students, marks, planner, notes, library, old sessions).
   Each module registers its data once with Store.define(name, {…}); after that the whole app uses the same calls:
     Store.save(name)  – save one kind of data (phone storage, cloud-change mark, read-only check, error message — all in one place)
     Store.loadAll()   – load everything at start          Store.on(name, fn) – run fn after that data changes
   Backups, automatic copies, full restore and two-phone sync all read this register, so a new kind of data needs adding only here. */
const Store = (() => {
  const reg = new Map(), subs = {};
  function define(name, o){
    reg.set(name, Object.assign({name, idb:name, ls:'kcc' + name[0].toUpperCase() + name.slice(1), label:name, def:() => [], readOnly:() => false, after:[]}, o));
  }
  const info = n => { const o = reg.get(n); if (!o) throw new Error('Unknown data: ' + n); return o; };
  const get = n => info(n).get();
  const set = (n, v) => info(n).set(v == null ? info(n).def() : v);
  function emit(n){ (subs[n] || []).forEach(f => { try { f(); } catch(e) { Err.log(e, 'after change · ' + n); } }); }
  function save(n){
    const o = info(n);
    if (o.readOnly()){ if (typeof roNote === 'function') roNote(); return Promise.resolve(false); }
    fbMark(); o.after.forEach(f => { try { f(); } catch(e) { Err.log(e, 'after save · ' + n); } });
    const v = o.get();
    const p = useLS ? (store(o.ls, v) ? Promise.resolve(true) : Promise.reject({name:'QuotaExceededError'})) : IDB.set(o.idb, v);
    emit(n);
    return p.then(() => true, e => { Err.log(e, 'save · ' + n); status(`Could not save ${o.label}. ${Err.text(e)}${n === 'bank' ? ' Download a backup now.' : ''}`, true); return false; });
  }
  async function loadAll(){
    for (const o of reg.values()){
      if (o.custom) continue;
      const v = useLS ? load(o.ls, null) : await IDB.get(o.idb);
      o.set(o.merge ? o.merge(v) : (v == null ? o.def() : v));
    }
  }
  const saveAll = () => Promise.all([...reg.keys()].map(save));
  const on = (n, f) => { (subs[n] = subs[n] || []).push(f); };
  return {define, info, get, set, save, saveAll, loadAll, on, names:() => [...reg.keys()]};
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
KCCAPP.mods.push("core");
