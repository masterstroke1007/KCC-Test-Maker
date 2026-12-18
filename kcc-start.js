/* KCC Teacher Pro · module “start” — First-run wizard and app start
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v63. */
/* ---------- FIRST-RUN SETUP: shown once on a new phone ---------- */
let wzAt = 1;
function wzShow(n){ wzAt = n; [1, 2, 3].forEach(i => $('wz' + i).classList.toggle('hide', i !== n)); $('wzStep').textContent = `Step ${n} of 3`; $('wzBack').style.visibility = n > 1 ? '' : 'hidden'; $('wzNext').textContent = n === 3 ? 'Start using the app' : 'Next'; $('wzStatus').textContent = ''; $('wz').scrollTop = 0; }
function openWizard(){
  $('wzInst').value = S.inst || ''; $('wzLine2').value = S.line2 || ''; $('wzTeacher').value = S.teacher || ''; $('wzPhone').value = S.phone || ''; $('wzBrand').value = S.brand || ''; $('wzLogoInfo').textContent = S.logo ? 'Logo added ✓' : '';
  const sj = $('wzSubj'); sj.textContent = ''; SUBJ_NAMES.forEach(n => { const o = el('option', n); o.value = n; sj.append(o); }); sj.value = subjNow();
  const cb = $('wzCls'); cb.textContent = ''; const mine = S.myCls || [S.cls]; ['IX','X','XI','XII'].forEach(c => { const b = el('button', 'Class ' + c); b.type = 'button'; b.dataset.v = c; if (mine.includes(c)) b.classList.add('on'); b.onclick = () => b.classList.toggle('on'); cb.append(b); });
  $('wz').classList.remove('hide'); wzShow(1);
}
$('wzLogo').onchange = e => { $('logo').onchange(e); setTimeout(() => $('wzLogoInfo').textContent = S.logo ? 'Logo added ✓' : '', 300); };
$('wzBack').onclick = () => wzShow(Math.max(1, wzAt - 1));
$('wzNext').onclick = () => {
  if (wzAt === 1){ const inst = $('wzInst').value.trim(); if (!inst) return ($('wzStatus').textContent = 'Type your school / coaching name.');
    S.inst = inst; S.line2 = $('wzLine2').value.trim(); S.teacher = $('wzTeacher').value.trim(); S.phone = $('wzPhone').value.trim(); S.brand = $('wzBrand').value.trim();
    if (!(S.headers || []).some(h => h[0] === S.inst)) S.headers = (S.headers || []).concat([[S.inst, S.line2, S.teacher]]); saveS(); brand(); return wzShow(2); }
  if (wzAt === 2){ const cls = [...$('wzCls').children].filter(b => b.classList.contains('on')).map(b => b.dataset.v); if (!cls.length) return ($('wzStatus').textContent = 'Tick at least one class.');
    S.myCls = cls; S.cls = cls[0]; try { setSubject($('wzSubj').value); } catch(e){ S.subject = $('wzSubj').value; } saveS(); return wzShow(3); }
  S.setupDone = true; saveS(); $('wz').classList.add('hide'); brand(); try { go('home'); } catch(e){} status('All set. Add your first questions in Question bank, or make a paper.');
};
$('wzLogin').onclick = () => { S.setupDone = true; saveS(); $('wz').classList.add('hide'); go('setup'); setTimeout(() => { const b = $('fbLogin') || [...document.querySelectorAll('#p-setup button')].find(x => /log in with google/i.test(x.textContent)); if (b){ hubReveal(b).scrollIntoView({behavior:'smooth', block:'center'}); } }, 250); };
if (!S.setupDone) setTimeout(openWizard, 300);
try { const n = sessionStorage.getItem('kccNote'); if (n){ sessionStorage.removeItem('kccNote'); setTimeout(() => { go('setup'); fbMsg(n); hubReveal($('fbCard')).scrollIntoView({block:'start'}); }, 900); } } catch(e) {}
// Cloud: changes are saved a minute after editing; also save at once when the app goes to the background, and on opening if anything is still pending
document.addEventListener('visibilitychange', () => { try { if (document.hidden && fbUser && fbDirty && fbS.auto !== false && !fbBusy && !viewArch){ clearTimeout(fbTimer); fbUpload(); } } catch(e){} });
setTimeout(() => { try { if (fbUser && fbDirty && fbS.auto !== false && !fbBusy) fbUpload(); } catch(e){} }, 15000);
fontsReady();
KCCAPP.mods.push("start");
