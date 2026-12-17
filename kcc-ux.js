/* KCC Teacher Pro · module “ux” — Easy-to-use layer: app text size, Settings in Basic / Advanced
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v54.
   S.ts = 0 Normal · 1 Large · 2 Extra large (whole app bigger)      S.setAdv = true → Settings shows every card */
const TS = [['Normal', 'Aa', 18], ['Large', 'Aa', 22], ['Extra large', 'Aa', 26]];
function applyTs(){ document.body.classList.remove('ts1', 'ts2'); if (S.ts) document.body.classList.add('ts' + S.ts); }
applyTs();
let setupReveal = n => n;   // set below; used by jumpTo() and the few direct jumps to Settings cards

/* ---------- Settings: Basic (everyday) and Advanced (everything) ---------- */
(function(){
  const sec = $('p-setup').querySelector('section'); if (!sec) return;
  // which cards are “advanced”: by id, or by their title
  const ADV_ID = ['aiKeyCard', 'dropCard', 'tcCard', 'dsCard', 'errCard'], ADV_T = ['Question history', 'App lock (PIN)', 'Automatic backup'];
  [...sec.querySelectorAll(':scope > .card')].forEach(c => { const h = c.querySelector('h2'), tt = h ? h.textContent.trim() : ''; if (ADV_ID.includes(c.id) || ADV_T.includes(tt)) c.classList.add('adv'); });
  // text-size card (Basic, at the top)
  const card = el('div', null, 'card'); card.id = 'tsCard'; card.append(el('h2', 'Text size'), el('p', 'Make the letters and buttons of the whole app bigger. Papers and PDFs do not change.', 'hint'));
  const pick = el('div', null, 'tsPick'); pick.setAttribute('role', 'radiogroup'); pick.setAttribute('aria-label', 'Text size');
  TS.forEach(([name, a, px], i) => { const b = el('button', null, (S.ts || 0) === i ? 'on' : ''); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', (S.ts || 0) === i); const big = el('b', a); big.style.fontSize = px + 'px'; b.append(big, el('span', name));
    b.onclick = () => { S.ts = i; saveS(); applyTs(); [...pick.children].forEach((x, k) => { x.classList.toggle('on', k === i); x.setAttribute('aria-checked', k === i); }); UI.toast(`Text size: ${name}`); }; pick.append(b); });
  card.append(pick);
  // Basic / Advanced switch
  const seg = el('div', null, 'seg'); seg.id = 'setSeg'; seg.setAttribute('role', 'tablist');
  const note = el('p', '', 'hint'); note.id = 'setNote';
  [['b', 'Basic'], ['a', 'Advanced (all settings)']].forEach(([v, l]) => { const b = el('button', l); b.type = 'button'; b.dataset.v = v; b.onclick = () => { S.setAdv = v === 'a'; saveS(); setMode(); }; seg.append(b); });
  sec.prepend(seg, note, card);
  function setMode(){
    const adv = !!S.setAdv; sec.classList.toggle('setBasic', !adv);
    [...seg.children].forEach(b => { b.classList.toggle('on', (b.dataset.v === 'a') === adv); b.setAttribute('aria-selected', (b.dataset.v === 'a') === adv); });
    note.textContent = adv ? 'All settings are shown. Tap “Basic” to see only the everyday ones.' : `Everyday settings only. ${sec.querySelectorAll('.card.adv').length} more (AI key, app lock, data safety, problems log, teachers…) are under “Advanced”.`;
  }
  setMode();
  // called before the app jumps to a Settings card: if that card is hidden in Basic, open Advanced first
  setupReveal = node => { try { if (node && sec.classList.contains('setBasic') && sec.contains(node) && node.closest('.card.adv')){ S.setAdv = true; saveS(); setMode(); } } catch(e) {} return node; };
})();
KCCAPP.mods.push("ux");
