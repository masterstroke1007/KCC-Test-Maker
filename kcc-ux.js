/* KCC Teacher Pro · module “ux” — Easy-to-use layer: app text size, icon hubs (Settings, Question bank tools, My papers)
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v63.
   S.ts = 0 Normal · 1 Large · 2 Extra large (whole app bigger) */
const TS = [['Normal', 'Aa', 18], ['Large', 'Aa', 22], ['Extra large', 'Aa', 26]];
function applyTs(){ document.body.classList.remove('ts1', 'ts2'); if (S.ts) document.body.classList.add('ts' + S.ts); }
applyTs();
let setupReveal = n => n;   // set below; used by jumpTo() and the few direct jumps to Settings cards

/* ---------- ICON HUB: a long page becomes one block of icons; tapping an icon opens only that part (← back to the icons).
   Used on Settings, Question bank (tools) and My papers. Every part keeps working exactly as before — it is only shown or hidden. ---------- */
const HUBS = [];
function makeHub(o){   // o = {id, section, before (node the icons go before), title, items:[{card, ic, label, go?, badge?()}], open?}
  const grid = el('div', null, 'hubGrid'); grid.id = o.id; grid.setAttribute('role', 'toolbar'); grid.setAttribute('aria-label', o.title);
  const hub = {o, grid, cur:null, tiles:[]};
  o.items = o.items.filter(x => x.card);
  o.items.forEach(it => {
    it.card.classList.add('hubCard', 'hubOff');
    const b = el('button', null, 'hubTile'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    b.append(el('span', it.ic, 'hi'), el('span', it.label, 'hl')); const bd = el('span', '', 'hb hide'); b.append(bd);
    b.onclick = () => { if (it.go && hub.cur !== it) return it.go(); hubOpen(hub, hub.cur === it ? null : it); };
    hub.tiles.push({it, b, bd}); grid.append(b);
  });
  o.before.before(grid); HUBS.push(hub); hubBadges(hub);
  if (o.open) hubOpen(hub, o.items.find(x => x.card === o.open) || null, true);
  return hub;
}
function hubOpen(hub, it, quiet){
  hub.cur = it;
  hub.tiles.forEach(t => { const on = t.it === it; t.b.classList.toggle('on', on); t.b.setAttribute('aria-pressed', on); t.it.card.classList.toggle('hubOff', !on); });
  hub.grid.classList.toggle('picked', !!it);
  if (!it) return;
  const c = it.card; hub.grid.after(c);   // the open part sits right under the icons
  if (!c.querySelector(':scope > .hubBack')){ const bk = el('button', '← ' + hub.o.title, 'hubBack small'); bk.type = 'button'; bk.onclick = () => { hubOpen(hub, null); hub.grid.scrollIntoView({block:'nearest'}); }; c.prepend(bk); }
  if (c.classList.contains('fold') && !c.classList.contains('open')){ const h = c.querySelector(':scope > h2'); if (h) h.click(); }
  if (!quiet) setTimeout(() => hub.grid.scrollIntoView({block:'start', behavior:'smooth'}), 30);
}
function hubBadges(hub){ hub.tiles.forEach(t => { let v = ''; try { v = t.it.badge ? t.it.badge() : ''; } catch(e) {} t.bd.textContent = v || ''; t.bd.classList.toggle('hide', !v); }); }
// another screen jumps to a part that sits behind an icon → open that icon first
function hubReveal(node){ try { for (const h of HUBS){ const it = h.o.items.find(x => x.card.contains(node)); if (it && h.cur !== it) hubOpen(h, it, true); } } catch(e) {} return node; }
setupReveal = hubReveal;
document.addEventListener('visibilitychange', () => { if (!document.hidden) HUBS.forEach(hubBadges); });

(function(){
  const card = (sec, idOrTitle) => { const c = sec.querySelector('#' + CSS.escape(idOrTitle)); if (c) return c.closest('.card'); const h = [...sec.querySelectorAll('.card > h2')].find(x => x.textContent.trim().startsWith(idOrTitle)); return h ? h.closest('.card') : null; };
  /* ---- Settings ---- */
  const sec = $('p-setup').querySelector('section');
  if (sec){
    const ts = el('div', null, 'card'); ts.id = 'tsCard'; ts.append(el('h2', 'Text size'), el('p', 'Make the letters and buttons of the whole app bigger. Papers and PDFs do not change.', 'hint'));
    const pick = el('div', null, 'tsPick'); pick.setAttribute('role', 'radiogroup'); pick.setAttribute('aria-label', 'Text size');
    TS.forEach(([name, a, px], i) => { const b = el('button', null, (S.ts || 0) === i ? 'on' : ''); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', (S.ts || 0) === i); const big = el('b', a); big.style.fontSize = px + 'px'; b.append(big, el('span', name));
      b.onclick = () => { S.ts = i; saveS(); applyTs(); [...pick.children].forEach((x, k) => { x.classList.toggle('on', k === i); x.setAttribute('aria-checked', k === i); }); UI.toast(`Text size: ${name}`); }; pick.append(b); });
    ts.append(pick); sec.prepend(ts);
    const days = () => S.lastBackup ? Math.floor((Date.now() - S.lastBackup) / 864e5) : null;
    makeHub({id:'hubSet', section:sec, before:ts, title:'Settings', items:[
      {card:card(sec, 'Paper header'), ic:'🏫', label:'Header'},
      {card:card(sec, 'Cover page'), ic:'🖼️', label:'Cover page'},
      {card:card(sec, 'sbCard'), ic:'📚', label:'Subject'},
      {card:ts, ic:'🔤', label:'Text size'},
      {card:card(sec, 'fbCard'), ic:'☁️', label:'Cloud'},
      {card:card(sec, 'Backup'), ic:'💾', label:'Backup', badge:() => { const d = days(); return d == null ? '!' : d >= 7 ? d + 'd' : ''; }},
      {card:card(sec, 'Automatic backup'), ic:'⏱️', label:'Auto backup'},
      {card:card(sec, 'App lock (PIN)'), ic:'🔒', label:'App lock'},
      {card:card(sec, 'dsCard'), ic:'🛡️', label:'Data safety'},
      {card:card(sec, 'aiKeyCard'), ic:'🤖', label:'AI key', badge:() => (typeof aiKey === 'function' && !aiKey()) ? 'set' : ''},
      {card:card(sec, 'dropCard'), ic:'✂️', label:'Removed topics'},
      {card:card(sec, 'Question history'), ic:'🕘', label:'Q. history'},
      {card:card(sec, 'tcCard'), ic:'👩‍🏫', label:'Teachers', go:() => { try { openTeachers(); } catch(e) { Err.show('teachers', e); } }},
      {card:card(sec, 'errCard'), ic:'🐞', label:'Problems', badge:() => { const l = Err.list(); return l.length && Date.now() - l[0].at < 864e5 ? String(l.length) : ''; }}
    ]});
  }
  /* ---- Question bank: the tools under the browse list ---- */
  const bk = $('p-bank'), qbx = $('qbx');
  if (bk && qbx){
    const jb = bk.querySelector(':scope > nav.jump'); if (jb) jb.classList.add('hide');   // the old jump links: the icons replace them
    makeHub({id:'hubBank', section:bk, before:qbx, title:'Question bank', items:[
      {card:card(bk, 'Add a question'), ic:'➕', label:'Add'},
      {card:card(bk, 'pdfCard'), ic:'📄', label:'PDF / Word'},
      {card:card(bk, 'aiCard'), ic:'🤖', label:'AI helper'},
      {card:card(bk, 'Paste many at once'), ic:'📋', label:'Paste many'},
      {card:card(bk, 'fdCard'), ic:'📁', label:'Folders'},
      {card:card(bk, 'bankCount'), ic:'💾', label:'Bank'}
    ]});
  }
  /* ---- My papers ---- */
  const pp = $('p-papers') && $('p-papers').querySelector('section');
  if (pp){
    const mine = card(pp, 'My papers'); if (mine && $('pList')) mine.append($('pList'));   // the list belongs inside its card so it hides with it
    makeHub({id:'hubPapers', section:pp, before:pp.firstElementChild, title:'Papers', open:mine, items:[
      {card:mine, ic:'🗂️', label:'My papers'},
      {card:card(pp, 'lvCard'), ic:'📘', label:'Level tests'},
      {card:card(pp, 'spCard'), ic:'🌐', label:'Student portal'},
      {card:card(pp, 'lbCard'), ic:'📚', label:'Paper library'}
    ]});
  }
})();
KCCAPP.mods.push("ux");
