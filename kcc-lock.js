/* KCC Teacher Pro · module “lock” — App lock (PIN), erase phone
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v56. */
/* ---------- APP LOCK (PIN): 6-digit PIN, data encrypted with it (see VAULT), wrong tries remembered even after closing the app ---------- */
const LOCK_KEY = 'kccLock', FAIL_KEY = 'kccLockFails', PIN_LEN = 6;
let lockCfg = VAULT.cfg, hiddenAt = 0, pinBuf = '', pinMode = 'unlock', pinFirst = '', pinNext = null, pinForced = false, pinBusy = false, lastAct = Date.now();
let fails = Object.assign({n:0, until:0}, load(FAIL_KEY, {}));
async function sha(t){ const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const pinLen = () => pinMode === 'set' || pinMode === 'confirm' ? PIN_LEN : (lockCfg && lockCfg.len) || 4;
const lockShown = () => !$('lockScr').classList.contains('hide');
function weakPin(p){
  return /^(\d)\1+$/.test(p) || '0123456789012'.includes(p) || '9876543210987'.includes(p) || /^(\d\d)\1+$/.test(p) || /^(\d{3})\1$/.test(p) || /^(\d)\1(\d)\2(\d)\3$/.test(p)
    || ['123123','112233','121212','696969','147258','159753','789456','456123','102030','111222','999000'].includes(p)
    || (S.phone && String(S.phone).replace(/\D/g, '').slice(-6) === p);
}
function showLock(mode, note){
  pinMode = mode; pinBuf = ''; if (mode === 'set') pinFirst = '';
  $('lockScr').classList.remove('hide'); document.body.classList.add('locked');
  const lg = document.querySelector('.lklogo'); if (S.logo && !lg.querySelector('img')){ lg.textContent = ''; const i = new Image(); i.src = S.logo.data; i.alt = ''; lg.append(i); lg.style.background = '#fff'; }
  $('lkTitle').textContent = mode === 'set' ? 'Choose a new 6-digit PIN' : mode === 'confirm' ? 'Type the new PIN again' : mode === 'verify' ? 'Enter your current PIN' : 'Enter PIN';
  $('lkCancel').classList.toggle('hide', mode === 'unlock' || pinForced); $('lkForgot').classList.toggle('hide', mode !== 'unlock');
  $('lkRec').classList.add('hide'); $('lkWipe').classList.add('hide'); $('lkMsg').textContent = note || ''; drawDots();
}
function hideLock(){ $('lockScr').classList.add('hide'); document.body.classList.remove('locked'); document.documentElement.classList.remove('lk'); pinForced = false; lastAct = Date.now(); }
function drawDots(){ $('lkDots').textContent = ''; for (let i = 0; i < pinLen(); i++) $('lkDots').append(el('i', null, i < pinBuf.length ? 'on' : '')); }
const lkMsg = t => { $('lkMsg').textContent = t; };
function shake(){ $('lkDots').classList.add('shake'); setTimeout(() => $('lkDots').classList.remove('shake'), 400); }
function badTry(){
  fails.n++; if (fails.n >= 5) fails.until = Date.now() + 30000 * Math.pow(2, Math.min(fails.n - 5, 6));   // 30 s, 1 min, 2 min … up to 32 min
  store(FAIL_KEY, fails); shake();
  lkMsg(fails.n >= 5 ? `Wrong PIN ${fails.n} times. Wait ${Math.ceil((fails.until - Date.now()) / 1000)} seconds.` : `Wrong PIN. Try again.${fails.n >= 3 ? ` (${5 - fails.n} tries left before a wait)` : ''}`);
}
const goodTry = () => { fails = {n:0, until:0}; store(FAIL_KEY, fails); };
// recovery code: copy it, or print a slip with the code in big letters (I/1, O/0 are never used in it)
function recSlip(){
  const rc = $('recCode').textContent.trim(); if (!rc) return;
  const big = escH(rc).replace(/(.{4})(?=.)/g, '$1 ');
  printReport(`<div style="max-width:150mm;margin:10mm auto;border:1.5pt dashed #142B49;border-radius:4mm;padding:8mm;font-family:Inter,Arial,sans-serif">
    <div style="font-size:12pt;font-weight:700">${escH(S.inst || brandTxt())} · KCC Teacher Pro</div>
    <h1 style="font-size:18pt;margin:4mm 0 2mm">App lock – recovery code</h1>
    <div style="font:700 26pt/1.3 'Courier New',monospace;letter-spacing:2pt;border:1pt solid #142B49;border-radius:3mm;padding:4mm;text-align:center;margin:4mm 0">${big}</div>
    <p style="font-size:11pt;margin:2mm 0">Made on ${fullDate(ymd())}${S.teacher ? ' for ' + escH(S.teacher) : ''}.</p>
    <p style="font-size:11pt;margin:2mm 0"><b>If you forget the app PIN:</b> open the app → tap “Forgot PIN?” → type this code (spaces do not matter).</p>
    <p style="font-size:10pt;margin:2mm 0;color:#555">Keep this slip at home, away from the phone. Anyone with this code and the phone can open the app.</p></div>`, 'Recovery-code');
}
$('recPrint').onclick = recSlip;
$('recCopy').onclick = async () => {
  try { await navigator.clipboard.writeText($('recCode').textContent.trim()); UI.toast('Code copied. Paste it somewhere safe off this phone (e.g. email it to yourself), then copy something else so it leaves the clipboard.', {ms:7000}); }
  catch(e) { UI.toast('This phone did not allow copying. Write the code down or use “Print / PDF slip”.', {err:true}); }
};
function showRec(rc, title){ $('recBox').classList.remove('hide'); $('recCode').textContent = rc; $('recTitle').textContent = title || 'Your recovery code:'; go('setup'); setTimeout(() => setupReveal($('recBox')).scrollIntoView({behavior:'smooth', block:'center'}), 80); }
async function pinDone(){
  if (pinBusy) return; const p = pinBuf; pinBuf = ''; drawDots();
  if (pinMode === 'set'){
    if (weakPin(p)) { shake(); return lkMsg('That PIN is too easy to guess (like 123456, 111111 or your phone number). Choose another.'); }
    pinFirst = p; return showLock('confirm');
  }
  if (pinMode === 'confirm'){
    if (p !== pinFirst){ lkMsg('The two PINs are different. Start again.'); pinFirst = ''; return setTimeout(() => showLock('set', ''), 900); }
    pinBusy = true; const first = !VAULT.enc;
    lkMsg(first ? 'Locking your data… keep the app open.' : 'Saving the new PIN…');
    try {
      const rc = await VAULT.setPin(p, (i, n) => { if (first) lkMsg(`Locking your data… ${Math.round(i * 100 / n)}%`); });
      lockCfg = VAULT.cfg; await aiKeyMove(); goodTry(); hideLock(); fillLockUI();
      $('pinStatus').textContent = first ? 'App lock is ON. Everything saved in the app on this phone is now encrypted with your PIN.' : 'PIN changed ✓';
      showRec(rc, first ? 'Your recovery code:' : 'Your NEW recovery code (the old one no longer works):');
    } catch(e) { lkMsg('Could not save the PIN: ' + Err.show('app lock · set PIN', e, null)); }
    finally { pinBusy = false; }
    return;
  }
  if (Date.now() < fails.until){ return lkMsg(`Too many wrong tries. Wait ${Math.ceil((fails.until - Date.now()) / 1000)} seconds.`); }
  pinBusy = true; lkMsg('Checking…');
  let ok = false;
  try { ok = lockCfg && lockCfg.v === 2 ? await VAULT.tryPin(p) : !!(lockCfg && await sha(lockCfg.salt + p) === lockCfg.hash); } catch(e) { ok = false; }
  pinBusy = false;
  if (!ok) return badTry();
  goodTry(); lkMsg('');
  if (pinMode === 'verify'){ const f = pinNext; pinNext = null; return f && f(p); }
  if (lockCfg.v !== 2){ pinForced = true; return showLock('set', 'Security update: choose a new 6-digit PIN. After this, your data on this phone is kept encrypted.'); }
  hideLock();
}
function pinKey(k){ if (pinBusy) return; if (k === 'del') pinBuf = pinBuf.slice(0, -1); else if (k && pinBuf.length < pinLen()) pinBuf += k; drawDots(); if (pinBuf.length === pinLen()) setTimeout(pinDone, 120); }
$('lkPad').onclick = e => { const b = e.target.closest('button'); if (b) pinKey(b.dataset.k); };
document.addEventListener('keydown', e => { if (!lockShown() || $('lkRec').contains(e.target)) return; if (/^\d$/.test(e.key)) pinKey(e.key); else if (e.key === 'Backspace') pinKey('del'); });
$('lkCancel').onclick = () => { pinNext = null; if (pinForced) return; hideLock(); fillLockUI(); };
$('lkForgot').onclick = () => { $('lkRec').classList.remove('hide'); $('lkRecIn').focus(); };
$('lkRecGo').onclick = async () => {
  const v = $('lkRecIn').value;
  if (Date.now() < fails.until) return lkMsg(`Too many wrong tries. Wait ${Math.ceil((fails.until - Date.now()) / 1000)} seconds.`);
  if (!lockCfg) return;
  lkMsg('Checking…');
  if (lockCfg.v === 2){
    if (!(await VAULT.tryRec(v))) return badTry();
    goodTry(); $('lkRecIn').value = ''; pinForced = true; return showLock('set', 'Recovery code accepted ✓ Now choose a new 6-digit PIN.');
  }
  if (await sha(lockCfg.salt + VAULT.normRec(v)) === lockCfg.rec){ goodTry(); $('lkRecIn').value = ''; pinForced = true; return showLock('set', 'Recovery code accepted ✓ Now choose a new 6-digit PIN.'); }
  badTry();
};
$('lkWipeShow').onclick = () => $('lkWipe').classList.toggle('hide');
$('lkWipeGo').onclick = () => { const b = $('lkWipeGo'); if (!UI.sure(b, 'Tap again: erase everything on this phone')) return; eraseThisPhone(true, 'Erased. Log in with Google in Settings → Cloud backup to bring your data back.'); };
function fillLockUI(){
  const on = !!lockCfg, v2 = on && lockCfg.v === 2;
  $('pinSet').textContent = on ? 'Change PIN' : 'Set a PIN'; $('pinOff').classList.toggle('hide', !on); $('lockAfterRow').classList.toggle('hide', !on); $('pinNow').classList.toggle('hide', !on);
  $('pinState').textContent = !on ? 'App lock is off. Your data on this phone is not encrypted.' : v2 ? 'App lock is ON · data on this phone is encrypted 🔒' : 'App lock is ON, but with an old 4-digit PIN and no encryption. Tap “Change PIN” to upgrade.';
  if (on){ $('lockAfter').value = String(lockCfg.after ?? 1); $('lockIdle').value = String(lockCfg.idle ?? 5); }
}
// changing or removing the PIN always asks for the current PIN first
function needPin(then){ if (!lockCfg) return then(); pinNext = then; showLock('verify'); }
$('pinSet').onclick = () => { $('recBox').classList.add('hide'); needPin(() => showLock('set')); };
$('pinOff').onclick = () => needPin(async () => {
  pinForced = true; showLock('verify', ''); pinBusy = true; lkMsg('Removing the lock… keep the app open.');
  try { await VAULT.off((i, n) => lkMsg(`Removing the lock… ${Math.round(i * 100 / n)}%`)); lockCfg = null; await aiKeyMove(); hideLock(); fillLockUI(); $('pinStatus').textContent = 'PIN removed. Data on this phone is no longer encrypted.'; }
  catch(e) { lkMsg('Could not remove the lock: ' + Err.show('app lock · remove', e, null)); }
  finally { pinBusy = false; }
});
$('pinNow').onclick = () => { if (lockCfg) showLock('unlock'); };
$('lockAfter').onchange = () => { if (!lockCfg) return; lockCfg.after = +$('lockAfter').value; VAULT.saveCfg(); };
$('lockIdle').onchange = () => { if (!lockCfg) return; lockCfg.idle = +$('lockIdle').value; VAULT.saveCfg(); };
$('recDone').onclick = () => $('recBox').classList.add('hide');
document.addEventListener('visibilitychange', () => {
  if (document.hidden){ hiddenAt = Date.now(); return; }
  if (lockCfg && hiddenAt && Date.now() - hiddenAt >= (lockCfg.after ?? 1) * 60000 && !lockShown()) showLock('unlock');
  hiddenAt = 0; autoSnap(); backupDueCheck();
});
// lock when the app is left open but not used
for (const t of ['pointerdown', 'keydown', 'wheel', 'touchmove']) document.addEventListener(t, () => { lastAct = Date.now(); }, {passive:true, capture:true});
setInterval(() => { if (lockCfg && lockCfg.idle && !document.hidden && !lockShown() && Date.now() - lastAct >= lockCfg.idle * 60000) showLock('unlock'); }, 15000);
if (lockCfg) showLock('unlock');
// erase everything this app keeps on this phone (questions, students, marks, settings, AI key, login) and start fresh
async function eraseThisPhone(keepCloudCfg, note){
  const cfg = keepCloudCfg ? load(FB_KEY, {}).cfg : null;
  try { if (window.firebase && firebase.apps.length) await firebase.auth().signOut(); } catch(e) {}
  await RAWDB.close();
  await new Promise(ok => { try { const r = indexedDB.deleteDatabase('kccTestMaker'); r.onsuccess = r.onerror = r.onblocked = () => ok(); } catch(e) { ok(); } });
  await new Promise(ok => { try { const r = indexedDB.deleteDatabase('firebaseLocalStorageDb'); r.onsuccess = r.onerror = r.onblocked = () => ok(); } catch(e) { ok(); } });
  try { localStorage.clear(); sessionStorage.clear(); } catch(e) {}
  try { if (cfg) localStorage.setItem(FB_KEY, JSON.stringify({cfg, auto:true})); if (note) sessionStorage.setItem('kccNote', note); localStorage.setItem('kccSettings', JSON.stringify({setupDone:!!cfg})); } catch(e) {}
  location.replace(location.href.split('#')[0]);
}
KCCAPP.mods.push("lock");
