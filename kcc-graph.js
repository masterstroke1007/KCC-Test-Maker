/* KCC Teacher Pro · module “graph” — draw a graph or a geometry figure for a question (v72; geometry marks v80)
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v80.
   The teacher types short lines (one drawing per line); the app draws a clean black-and-white picture and puts it on the
   question as its figure (the same place as a photo). The lines are kept with the figure (img.g), so “Edit figure” opens them again.
     y = x^2 - 4x + 3          graph of a function (x only; + - * / ^, brackets, sin cos tan sqrt abs log ln pi)
     A(1,0)  or  point A(1,0)  a point with its name
     line A B C A              straight lines joining points (A B C A = a closed triangle)
     dashed P Q                a dashed line
     circle O 3                circle with centre O and radius 3   ·   circle (0,0) 2.5
     curve (10,5) (20,12) …    smooth line through points with dots (ogive, frequency curve)
     label (2,5) text          words at a place   ·   label A 5 cm  (words next to point A)
     v80 geometry:  A(0,4) n   name placed above (n s e w ne nw se sw; dot = dot only; none = helper point, not shown)  ·  angle A B C 40°  arc at B (with words)
     right A B C (square mark at B) · tick A B 2 (equal-side marks) · arc O 3 0 90 · ellipse O 3 1 (or ellipse O 3 1 180 360)
     dashed arc … / dashed ellipse … · shade poly A B C | circle O 3 | sector O 3 0 90 | segment O 3 30 150 (grey, overlaps cut out)
     hide axes / hide grid / hide numbers / hide dots / step 2 / scale 2 (bigger names and lines)   (or use the switches)
   Nothing is sent anywhere; the drawing is made on this phone. */
const GRAPH = (() => {
  /* ---------- safe maths expression → function of x (no eval) ---------- */
  const FN = {sin:Math.sin, cos:Math.cos, tan:Math.tan, sqrt:Math.sqrt, abs:Math.abs, log:x => Math.log10(x), ln:Math.log, exp:Math.exp, cosec:x => 1 / Math.sin(x), sec:x => 1 / Math.cos(x), cot:x => 1 / Math.tan(x)};
  function tokens(src){
    const s = String(src).replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/²/g, '^2').replace(/³/g, '^3').replace(/√/g, 'sqrt');
    const out = []; let i = 0;
    while (i < s.length){
      const c = s[i];
      if (/[0-9.]/.test(c)){ let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; const v = +s.slice(i, j); if (!isFinite(v)) throw new Error('number'); out.push({t:'n', v}); i = j; continue; }
      if (/[a-z]/i.test(c)){ let j = i; while (j < s.length && /[a-z]/i.test(s[j])) j++; let w = s.slice(i, j).toLowerCase();
        // split words like "xsin" or "2pix": known names first, then single x
        while (w){ const k = ['cosec','sqrt','sin','cos','tan','sec','cot','abs','log','exp','ln','pi','e','x'].find(n => w.startsWith(n)); if (!k) throw new Error('word ' + w); out.push(k === 'x' ? {t:'x'} : k === 'pi' ? {t:'n', v:Math.PI} : k === 'e' ? {t:'n', v:Math.E} : {t:'f', v:k}); w = w.slice(k.length); }
        i = j; continue; }
      if ('+-*/^()'.includes(c)){ out.push({t:c}); i++; continue; }
      throw new Error('sign ' + c);
    }
    // 2x, 3(x+1), x(x-1), )(, 2sin x → put in the missing ×
    const fx = []; out.forEach((tk, k) => { const p = fx[fx.length - 1]; if (p && (p.t === 'n' || p.t === 'x' || p.t === ')') && (tk.t === 'n' || tk.t === 'x' || tk.t === '(' || tk.t === 'f')) fx.push({t:'*'}); fx.push(tk); });
    return fx;
  }
  function parse(src){
    const tk = tokens(src); let p = 0;
    const peek = () => tk[p], eat = t => { if (!tk[p] || tk[p].t !== t) throw new Error('expected ' + t); p++; };
    function expr(){ let a = term(); while (peek() && (peek().t === '+' || peek().t === '-')){ const o = tk[p++].t, b = term(), l = a; a = o === '+' ? x => l(x) + b(x) : x => l(x) - b(x); } return a; }
    function term(){ let a = unary(); while (peek() && (peek().t === '*' || peek().t === '/')){ const o = tk[p++].t, b = unary(), l = a; a = o === '*' ? x => l(x) * b(x) : x => l(x) / b(x); } return a; }
    function unary(){ if (peek() && peek().t === '-'){ p++; const a = unary(); return x => -a(x); } if (peek() && peek().t === '+'){ p++; return unary(); } return power(); }
    function power(){ const a = atom(); if (peek() && peek().t === '^'){ p++; const b = unary(); return x => Math.pow(a(x), b(x)); } return a; }
    function atom(){
      const t = peek(); if (!t) throw new Error('end');
      if (t.t === 'n'){ p++; const v = t.v; return () => v; }
      if (t.t === 'x'){ p++; return x => x; }
      if (t.t === '('){ p++; const a = expr(); eat(')'); return a; }
      if (t.t === 'f'){ p++; const f = FN[t.v]; const a = peek() && peek().t === '(' ? atom() : power(); return x => f(a(x)); }
      throw new Error('unexpected ' + t.t);
    }
    const f = expr(); if (p < tk.length) throw new Error('extra'); return f;
  }
  /* ---------- the drawing lines ---------- */
  const NUM = '[-+]?\\d*\\.?\\d+', PT = new RegExp(`\\(\\s*(${NUM})\\s*,\\s*(${NUM})\\s*\\)`, 'g');
  function read(text){
    const d = {fns:[], pts:{}, order:[], lines:[], circles:[], curves:[], labels:[], arcs:[], angles:[], rights:[], ticks:[], shades:[], pos:{}, opt:{}, errs:[]};
    const ptOf = w => { const m = String(w).match(new RegExp(`^\\(\\s*(${NUM})\\s*,\\s*(${NUM})\\s*\\)$`)); if (m) return {x:+m[1], y:+m[2]}; return d.pts[w] || null; };
    String(text || '').split('\n').forEach((raw, i) => {
      const l = raw.trim(); if (!l || l.startsWith('#')) return; const n = i + 1;
      try {
        let m;
        if ((m = l.match(/^hide\s+(axes|grid|numbers|dots)$/i))){ d.opt['no' + m[1].toLowerCase()] = true; return; }
        if ((m = l.match(new RegExp(`^step\\s+(${NUM})$`, 'i')))){ d.opt.step = Math.abs(+m[1]) || null; return; }
        if ((m = l.match(new RegExp(`^scale\\s+(${NUM})$`, 'i')))){ d.opt.scale = Math.min(3, Math.max(1, +m[1] || 1)); return; }
        if ((m = l.match(/^y\s*=\s*(.+)$/i))){ d.fns.push({src:m[1], f:parse(m[1])}); return; }
        if ((m = l.match(new RegExp(`^(?:point\\s+)?([A-Za-z][A-Za-z0-9']{0,3})\\s*\\(\\s*(${NUM})\\s*,\\s*(${NUM})\\s*\\)(?:\\s+(n|s|e|w|ne|nw|se|sw|none|dot))?$`, 'i')))){ d.pts[m[1]] = {x:+m[2], y:+m[3]}; d.order.push(m[1]); if (m[4]) d.pos[m[1]] = m[4].toLowerCase(); return; }
        if ((m = l.match(new RegExp(`^(dashed\\s+)?arc\\s+(\\([^)]*\\)|[A-Za-z][A-Za-z0-9']{0,3})\\s+(${NUM})\\s+(${NUM})\\s+(${NUM})$`, 'i')))){ const c = ptOf(m[2]); if (!c) throw new Error('unknown centre'); d.arcs.push({c, rx:Math.abs(+m[3]), ry:Math.abs(+m[3]), a:+m[4], b:+m[5], dash:!!m[1]}); return; }
        if ((m = l.match(new RegExp(`^(dashed\\s+)?ellipse\\s+(\\([^)]*\\)|[A-Za-z][A-Za-z0-9']{0,3})\\s+(${NUM})\\s+(${NUM})(?:\\s+(${NUM})\\s+(${NUM}))?$`, 'i')))){ const c = ptOf(m[2]); if (!c) throw new Error('unknown centre'); d.arcs.push({c, rx:Math.abs(+m[3]), ry:Math.abs(+m[4]), a:m[5] != null ? +m[5] : 0, b:m[6] != null ? +m[6] : 360, dash:!!m[1]}); return; }
        if ((m = l.match(/^angle\s+([A-Za-z][A-Za-z0-9']{0,3})\s+([A-Za-z][A-Za-z0-9']{0,3})\s+([A-Za-z][A-Za-z0-9']{0,3})(?:\s+(.+))?$/i))){ const ps = [m[1], m[2], m[3]].map(ptOf); if (ps.some(x => !x)) throw new Error('unknown point'); d.angles.push({ps, t:(m[4] || '').slice(0, 20)}); return; }
        if ((m = l.match(/^right\s+([A-Za-z][A-Za-z0-9']{0,3})\s+([A-Za-z][A-Za-z0-9']{0,3})\s+([A-Za-z][A-Za-z0-9']{0,3})$/i))){ const ps = [m[1], m[2], m[3]].map(ptOf); if (ps.some(x => !x)) throw new Error('unknown point'); d.rights.push(ps); return; }
        if ((m = l.match(/^tick\s+([A-Za-z][A-Za-z0-9']{0,3})\s+([A-Za-z][A-Za-z0-9']{0,3})(?:\s+([123]))?$/i))){ const ps = [m[1], m[2]].map(ptOf); if (ps.some(x => !x)) throw new Error('unknown point'); d.ticks.push({ps, n:+(m[3] || 1)}); return; }
        if ((m = l.match(/^shade\s+(.+)$/i))){ const parts = m[1].split('|').map(x => x.trim()).filter(Boolean).map(x => {
            let k; const w = x.match(/\([^)]*\)|[^\s]+/g) || [];
            if (/^poly$/i.test(w[0])){ const ps = w.slice(1).map(ptOf); if (ps.length < 3 || ps.some(y => !y)) throw new Error('unknown point'); return {k:'poly', ps}; }
            if (/^circle$/i.test(w[0])){ const c = ptOf(w[1]); if (!c || !isFinite(+w[2])) throw new Error('unknown centre'); return {k:'circle', c, r:Math.abs(+w[2])}; }
            if ((k = (w[0] || '').toLowerCase()) === 'sector' || k === 'segment'){ const c = ptOf(w[1]); if (!c || [w[2], w[3], w[4]].some(y => !isFinite(+y))) throw new Error('unknown centre'); return {k, c, r:Math.abs(+w[2]), a:+w[3], b:+w[4]}; }
            throw new Error('shape'); }); d.shades.push(parts); return; }
        if ((m = l.match(/^(line|dashed)\s+(.+)$/i))){ const ws = m[2].match(/\([^)]*\)|[A-Za-z][A-Za-z0-9']{0,3}/g) || []; const ps = ws.map(ptOf); if (ps.length < 2 || ps.some(x => !x)) throw new Error('unknown point'); d.lines.push({ps, dash:/dashed/i.test(m[1])}); return; }
        if ((m = l.match(new RegExp(`^circle\\s+(\\([^)]*\\)|[A-Za-z][A-Za-z0-9']{0,3})\\s+(?:r\\s*=\\s*)?(${NUM})$`, 'i')))){ const c = ptOf(m[1]); if (!c) throw new Error('unknown centre'); d.circles.push({c, r:Math.abs(+m[2])}); return; }
        if ((m = l.match(/^curve\s+(.+)$/i))){ const ps = [...m[1].matchAll(PT)].map(x => ({x:+x[1], y:+x[2]})); if (ps.length < 2) throw new Error('need 2 points'); d.curves.push(ps); return; }
        if ((m = l.match(new RegExp(`^label\\s+\\(\\s*(${NUM})\\s*,\\s*(${NUM})\\s*\\)\\s+(.+)$`, 'i')))){ d.labels.push({x:+m[1], y:+m[2], t:m[3].slice(0, 40)}); return; }
        if ((m = l.match(/^label\s+([A-Za-z][A-Za-z0-9']{0,3})\s+(.+)$/i)) && d.pts[m[1]]){ const p = d.pts[m[1]]; d.labels.push({x:p.x, y:p.y, t:m[2].slice(0, 40), at:true}); return; }
        throw new Error('not understood');
      } catch(e) { d.errs.push(`Line ${n}: “${l.slice(0, 30)}” ${/unknown point|unknown centre/.test(e.message) ? '– a point name is not defined yet (write A(1,2) first)' : 'is not understood'}`); }
    });
    return d;
  }
  // nice range around everything that is drawn
  function range(d, o){
    const xs = [], ys = [];
    Object.values(d.pts).forEach(p => { xs.push(p.x); ys.push(p.y); });
    d.lines.forEach(l => l.ps.forEach(p => { xs.push(p.x); ys.push(p.y); }));
    d.circles.forEach(c => { xs.push(c.c.x - c.r, c.c.x + c.r); ys.push(c.c.y - c.r, c.c.y + c.r); });
    d.curves.forEach(c => c.forEach(p => { xs.push(p.x); ys.push(p.y); })); d.labels.forEach(p => { xs.push(p.x); ys.push(p.y); });
    (d.arcs || []).forEach(a => { xs.push(a.c.x - a.rx, a.c.x + a.rx); ys.push(a.c.y - a.ry, a.c.y + a.ry); });
    (d.shades || []).forEach(sh => sh.forEach(x => { if (x.ps) x.ps.forEach(p => { xs.push(p.x); ys.push(p.y); }); else { xs.push(x.c.x - x.r, x.c.x + x.r); ys.push(x.c.y - x.r, x.c.y + x.r); } }));
    let x0 = num(o.x0), x1 = num(o.x1), y0 = num(o.y0), y1 = num(o.y1);
    if (x0 == null || x1 == null || x1 <= x0){ const z = d.opt.noaxes ? [] : [0];
      if (xs.length){ const a = Math.min(...xs, ...z), b = Math.max(...xs, ...z), pad = d.opt.noaxes ? Math.max(0.3, (b - a) * 0.1) : Math.max(1, (b - a) * 0.12); x0 = Math.floor(a - pad); x1 = Math.ceil(b + pad); } else { x0 = -5; x1 = 5; } }
    if (y0 == null || y1 == null || y1 <= y0){
      const yy = ys.slice(); d.fns.forEach(fn => { for (let i = 0; i <= 200; i++){ const x = x0 + (x1 - x0) * i / 200, v = fn.f(x); if (isFinite(v) && Math.abs(v) < 1e4) yy.push(v); } });
      const z = d.opt.noaxes ? [] : [0];
      if (yy.length){ const a = Math.min(...yy, ...z), b = Math.max(...yy, ...z), pad = d.opt.noaxes ? Math.max(0.3, (b - a) * 0.1) : Math.max(1, (b - a) * 0.12); y0 = Math.floor(a - pad); y1 = Math.ceil(b + pad); } else { y0 = -5; y1 = 5; }
    }
    return {x0, x1, y0, y1};
  }
  const num = v => { if (v === '' || v == null) return null; const x = +v; return isFinite(x) ? x : null; };
  const niceStep = span => { const raw = span / 10, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
  const fmt = v => String(Math.round(v * 1000) / 1000).replace('-', '−');
  /* ---------- draw on a canvas (white, black lines – prints well) ---------- */
  function draw(text, o){
    const d = read(text), k = d.opt.scale || 1, W = 1000 / k, H = 760 / k, M = 46; // scale 2: names, numbers and lines twice as big (for a small printed figure)
    let {x0, x1, y0, y1} = range(d, o);
    let sx = (W - 2 * M) / (x1 - x0), sy = (H - 2 * M) / (y1 - y0);
    if (o.equal){ const s = Math.min(sx, sy); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; sx = sy = s; x0 = cx - (W - 2 * M) / s / 2; x1 = cx + (W - 2 * M) / s / 2; y0 = cy - (H - 2 * M) / s / 2; y1 = cy + (H - 2 * M) / s / 2; }
    const X = x => M + (x - x0) * sx, Y = y => H - M - (y - y0) * sy;
    const c = document.createElement('canvas'); c.width = 1000; c.height = 760; const g = c.getContext('2d'); g.scale(k, k);
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.lineCap = 'round'; g.lineJoin = 'round';
    const showAxes = o.axes && !d.opt.noaxes, showGrid = o.grid && !d.opt.nogrid, showNum = o.nums && !d.opt.nonumbers && showAxes;
    const stx = d.opt.step || niceStep(x1 - x0), sty = d.opt.step || niceStep(y1 - y0);
    if (showGrid){ g.strokeStyle = '#d4d4d4'; g.lineWidth = 1;
      for (let v = Math.ceil(x0 / stx) * stx; v <= x1 + 1e-9; v += stx){ g.beginPath(); g.moveTo(X(v), M / 2); g.lineTo(X(v), H - M / 2); g.stroke(); }
      for (let v = Math.ceil(y0 / sty) * sty; v <= y1 + 1e-9; v += sty){ g.beginPath(); g.moveTo(M / 2, Y(v)); g.lineTo(W - M / 2, Y(v)); g.stroke(); } }
    g.font = '22px "Cambria Math", Cambria, "Noto Serif", Georgia, serif'; g.fillStyle = '#000';
    if (showAxes){ g.strokeStyle = '#000'; g.lineWidth = 2.2; const ax = Math.min(Math.max(0, x0), x1), ay = Math.min(Math.max(0, y0), y1);
      g.beginPath(); g.moveTo(10, Y(ay)); g.lineTo(W - 10, Y(ay)); g.moveTo(X(ax), H - 10); g.lineTo(X(ax), 10); g.stroke();
      const arrow = (x, y, dx, dy) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x - dx * 14 - dy * 7, y - dy * 14 + dx * 7); g.lineTo(x - dx * 14 + dy * 7, y - dy * 14 - dx * 7); g.closePath(); g.fill(); };
      arrow(W - 10, Y(ay), 1, 0); arrow(X(ax), 10, 0, -1);
      g.font = 'italic 24px "Cambria Math", Cambria, Georgia, serif'; g.fillText('X', W - 34, Y(ay) - 12); g.fillText('Y', X(ax) + 10, 30);
      if (ax === 0 && ay === 0) g.fillText('O', X(0) - 24, Y(0) + 24);
      if (showNum){ g.font = '18px Cambria, Georgia, serif'; g.textAlign = 'center';
        for (let v = Math.ceil(x0 / stx) * stx; v <= x1 + 1e-9; v += stx){ if (Math.abs(v) < 1e-9) continue; g.beginPath(); g.moveTo(X(v), Y(ay) - 5); g.lineTo(X(v), Y(ay) + 5); g.stroke(); g.fillText(fmt(v), X(v), Y(ay) + 24); }
        g.textAlign = 'right';
        for (let v = Math.ceil(y0 / sty) * sty; v <= y1 + 1e-9; v += sty){ if (Math.abs(v) < 1e-9) continue; g.beginPath(); g.moveTo(X(ax) - 5, Y(v)); g.lineTo(X(ax) + 5, Y(v)); g.stroke(); g.fillText(fmt(v), X(ax) - 9, Y(v) + 6); }
        g.textAlign = 'left'; } }
    g.strokeStyle = '#000'; g.lineWidth = 3;
    g.save(); g.beginPath(); g.rect(M / 2, M / 2, W - M, H - M); g.clip();
    d.fns.forEach(fn => { g.beginPath(); let pen = false, last = null;
      for (let i = 0; i <= 1600; i++){ const x = x0 + (x1 - x0) * i / 1600, y = fn.f(x);
        if (!isFinite(y) || (last != null && Math.abs(y - last) > (y1 - y0) * 2)){ pen = false; last = isFinite(y) ? y : null; continue; }
        const py = Y(y); if (pen) g.lineTo(X(x), py); else { g.moveTo(X(x), py); pen = true; } last = y; }
      g.stroke(); });
    const R = Math.PI / 180;
    d.shades.forEach(sh => { g.beginPath(); sh.forEach(x => {
        if (x.k === 'poly'){ x.ps.forEach((p, i) => i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y))); g.closePath(); }
        else if (x.k === 'circle'){ g.moveTo(X(x.c.x + x.r), Y(x.c.y)); g.ellipse(X(x.c.x), Y(x.c.y), x.r * sx, x.r * sy, 0, 0, Math.PI * 2); g.closePath(); }
        else { const a = x.a * R, b = x.b * R; if (x.k === 'sector') g.moveTo(X(x.c.x), Y(x.c.y)); else g.moveTo(X(x.c.x + x.r * Math.cos(a)), Y(x.c.y + x.r * Math.sin(a)));
          g.ellipse(X(x.c.x), Y(x.c.y), x.r * sx, x.r * sy, 0, -a, -b, true); g.closePath(); } });
      g.fillStyle = '#c8c8c8'; g.fill('evenodd'); g.fillStyle = '#000'; });
    d.circles.forEach(ci => { g.beginPath(); g.ellipse(X(ci.c.x), Y(ci.c.y), ci.r * sx, ci.r * sy, 0, 0, Math.PI * 2); g.stroke(); });
    d.arcs.forEach(a => { g.setLineDash(a.dash ? [12, 9] : []); g.lineWidth = a.dash ? 2 : 3; g.beginPath(); g.ellipse(X(a.c.x), Y(a.c.y), a.rx * sx, a.ry * sy, 0, -a.a * R, -a.b * R, true); g.stroke(); });
    g.setLineDash([]); g.lineWidth = 3;
    d.lines.forEach(l => { g.setLineDash(l.dash ? [12, 9] : []); g.lineWidth = l.dash ? 2 : 3; g.beginPath(); l.ps.forEach((p, i) => i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y))); g.stroke(); });
    g.setLineDash([]); g.lineWidth = 3;
    // angle arcs, right-angle squares, equal-side ticks (sizes in pixels so they look the same in every figure)
    const ang = (P, Q) => Math.atan2(-(Y(P.y) - Y(Q.y)), X(P.x) - X(Q.x));
    g.lineWidth = 2;
    d.angles.forEach(({ps:[A, B, C], t}) => { let a1 = ang(A, B), a2 = ang(C, B); let dlt = a2 - a1; while (dlt <= -Math.PI) dlt += 2 * Math.PI; while (dlt > Math.PI) dlt -= 2 * Math.PI;
      const r = 34, bx = X(B.x), by = Y(B.y); g.beginPath(); g.arc(bx, by, r, -a1, -(a1 + dlt), dlt > 0); g.stroke();
      if (t){ const m = a1 + dlt / 2; g.font = '22px Cambria, Georgia, serif'; const w = g.measureText(t).width; g.fillText(t, bx + (r + 22) * Math.cos(m) - w / 2, by - (r + 22) * Math.sin(m) + 8); } });
    d.rights.forEach(([A, B, C]) => { const bx = X(B.x), by = Y(B.y), u = [X(A.x) - bx, Y(A.y) - by], v = [X(C.x) - bx, Y(C.y) - by], nu = Math.hypot(...u) || 1, nv = Math.hypot(...v) || 1, k = 22;
      const p1 = [bx + u[0] / nu * k, by + u[1] / nu * k], p3 = [bx + v[0] / nv * k, by + v[1] / nv * k]; g.beginPath(); g.moveTo(...p1); g.lineTo(p1[0] + v[0] / nv * k, p1[1] + v[1] / nv * k); g.lineTo(...p3); g.stroke(); });
    d.ticks.forEach(({ps:[A, B], n}) => { const ax = X(A.x), ay = Y(A.y), bx = X(B.x), by = Y(B.y), L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, mx = (ax + bx) / 2, my = (ay + by) / 2;
      for (let i = 0; i < n; i++){ const o = (i - (n - 1) / 2) * 8, cx = mx + ux * o, cy = my + uy * o; g.beginPath(); g.moveTo(cx - uy * 11, cy + ux * 11); g.lineTo(cx + uy * 11, cy - ux * 11); g.stroke(); } });
    g.lineWidth = 3;
    d.curves.forEach(ps => { const P = ps.map(p => [X(p.x), Y(p.y)]); g.beginPath(); g.moveTo(...P[0]);
      for (let i = 0; i < P.length - 1; i++){ const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2; g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]); }
      g.stroke(); P.forEach(p => { g.beginPath(); g.arc(p[0], p[1], 5, 0, Math.PI * 2); g.fill(); }); });
    g.restore();
    // points and their names (name placed away from the middle of the figure)
    const mx = Object.values(d.pts).reduce((t, p) => t + p.x, 0) / (Object.keys(d.pts).length || 1), my = Object.values(d.pts).reduce((t, p) => t + p.y, 0) / (Object.keys(d.pts).length || 1);
    g.font = 'italic 26px "Cambria Math", Cambria, Georgia, serif';
    const PO = {n:[0, -1], s:[0, 1], e:[1, 0], w:[-1, 0], ne:[1, -1], nw:[-1, -1], se:[1, 1], sw:[-1, 1]};
    Object.entries(d.pts).forEach(([nm, p]) => { const px = X(p.x), py = Y(p.y), ps = d.pos[nm]; if (ps === 'none') return; // “none”: a helper point, no dot and no name
      if (!d.opt.nodots || ps === 'dot'){ g.beginPath(); g.arc(px, py, 5.5, 0, Math.PI * 2); g.fill(); }
      if (ps === 'dot') return; // “dot”: a dot without its name
      const w = g.measureText(nm).width;
      if (ps){ const [ux, uy] = PO[ps]; g.fillText(nm, px + (ux > 0 ? 10 : ux < 0 ? -10 - w : -w / 2), py + (uy > 0 ? 30 : uy < 0 ? -12 : 9)); return; }
      const dx = p.x >= mx ? 12 : -12 - w, dy = p.y >= my ? -12 : 30; g.fillText(nm, px + dx, py + dy); });
    g.font = '22px Cambria, Georgia, serif'; d.labels.forEach(l => g.fillText(l.t, X(l.x) + (l.at ? 10 : 0), Y(l.y) + (l.at ? 26 : 0)));
    return {canvas:c, errs:d.errs, n:d.fns.length + Object.keys(d.pts).length + d.lines.length + d.circles.length + d.curves.length + d.labels.length + d.arcs.length + d.shades.length};
  }
  const EXAMPLES = {
    'Graph of a quadratic': 'y = x^2 - 4x + 3\nA(1,0)\nB(3,0)',
    'Two lines (pair of linear equations)': 'y = (6 - 2x)/3\ny = x - 3\nP(3,0)',
    'Triangle': 'A(0,4)\nB(-3,0)\nC(4,0)\nline A B C A\ndashed A (0,0)\nhide axes\nhide grid',
    'Circle with tangent': 'O(0,0)\ncircle O 3\nP(5,0)\nT(1.8,2.4)\nline O T P\ndashed O P\nhide axes\nhide grid',
    'Ogive (less than)': 'curve (10,5) (20,13) (30,25) (40,38) (50,45) (60,50)\nhide numbers',
    'Shaded segment': 'O(0,0) s\ncircle O 3\nA(-2.12,2.12)\nB(2.12,2.12)\nline A O B A\nshade segment O 3 45 135\nangle A O B 90°\nhide axes\nhide grid',
    'Cylinder': 'O(0,0) none\nellipse O 2 0.5\nP(0,4) none\nellipse P 2 0.5\nA(-2,0) none\nB(-2,4) none\nC(2,0) none\nD(2,4) none\nline A B\nline C D\nlabel (2.3,2) h\nhide axes\nhide grid\nhide dots'
  };
  return {parse, read, draw, EXAMPLES};
})();

/* ---------- the “Draw graph / figure” sheet in the question form ---------- */
(() => {
  const btn = $('fGraph'); if (!btn) return;
  const box = el('div', null, 'grSheet hide'); box.id = 'grSheet'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Draw graph or figure');
  const card = el('div', null, 'grCard'); box.append(card); document.body.append(box);
  const head = el('div', null, 'grHead'); head.append(el('b', '📐 Draw graph / figure'), UI.btn('✕', 'small', () => close(), 'close figure')); card.append(head);
  const ex = el('select'); ex.setAttribute('aria-label', 'Start from an example'); { const o = el('option', 'Start from an example…'); o.value = ''; ex.append(o); Object.keys(GRAPH.EXAMPLES).forEach(k => { const x = el('option', k); x.value = k; ex.append(x); }); }
  const ta = el('textarea'); ta.id = 'grText'; ta.rows = 6; ta.spellcheck = false; ta.setAttribute('aria-label', 'Figure lines'); ta.placeholder = 'y = x^2 - 4x + 3\nA(1,0)\nline A B';
  const help = el('details', null, 'more'); help.append(el('summary', 'How to write the lines'));
  const ul = el('ul', null, 'hint grHelp'); [
    ['y = x^2 - 4x + 3', 'graph (use x; ^ for power; sin, cos, sqrt, pi)'], ['A(2,3)', 'a point with its name'], ['line A B C A', 'join points (closed triangle)'],
    ['dashed P Q', 'dashed line'], ['circle O 3', 'circle, centre O, radius 3'], ['curve (10,5) (20,12) (30,25)', 'smooth curve through points (ogive)'],
    ['label (2,5) 2 cm', 'words at a place (or label A 5 cm, next to point A)'], ['A(0,4) n', 'name above the point (n s e w ne nw se sw)'], ['angle A B C 40°', 'angle mark at B'], ['right A B C', 'right-angle mark at B'], ['tick A B 2', 'equal-side marks'], ['arc O 3 0 90 · ellipse O 3 1', 'part of a circle / an oval (dashed arc …)'], ['shade circle O 3 | poly A B C', 'grey area (overlaps are cut out)'], ['hide axes · hide grid · hide dots · step 2', 'for geometry figures / spacing of numbers'], ['scale 2', 'names and lines twice as big, for a small figure']
  ].forEach(([a, b]) => { const li = el('li'); li.append(el('code', a), document.createTextNode(' – ' + b)); ul.append(li); }); help.append(ul);
  const sw = (lab, on) => { const l = el('label', null, 'chk'), i = el('input'); i.type = 'checkbox'; i.checked = on; l.append(i, document.createTextNode(' ' + lab)); return [l, i]; };
  const [axL, ax] = sw('Axes', true), [grL, gr] = sw('Grid (graph paper)', true), [nuL, nu] = sw('Numbers on axes', true), [eqL, eq] = sw('Same scale on both axes', true);
  const opts = el('div', null, 'grOpts'); opts.append(axL, grL, nuL, eqL);
  const rg = el('div', null, 'row grRange'); const inp = (ph, lab) => { const i = el('input'); i.type = 'text'; i.inputMode = 'decimal'; i.placeholder = ph; i.setAttribute('aria-label', lab); return i; };
  const x0 = inp('x from', 'x from'), x1 = inp('x to', 'x to'), y0 = inp('y from', 'y from'), y1 = inp('y to', 'y to'); rg.append(x0, x1, y0, y1);
  const prev = el('div', null, 'grPrev'), err = el('p', null, 'status'); err.setAttribute('aria-live', 'polite');
  const bar = el('div', null, 'bar'), use = UI.btn('Use this figure', 'main grow', () => save(), 'use figure'); bar.append(use, UI.btn('Cancel', 'small', () => close()));
  card.append(ex, ta, help, opts, el('p', 'Range (leave empty for automatic):', 'hint mt6'), rg, prev, err, bar);
  let cur = null, t = null;
  const o = () => ({axes:ax.checked, grid:gr.checked, nums:nu.checked, equal:eq.checked, x0:x0.value, x1:x1.value, y0:y0.value, y1:y1.value});
  function redraw(){
    prev.textContent = ''; cur = null;
    if (!ta.value.trim()){ err.textContent = 'Type a line above, or start from an example.'; return; }
    try { const r = GRAPH.draw(ta.value, o()); cur = r.canvas; const img = new Image(); img.alt = 'Figure preview'; img.src = r.canvas.toDataURL('image/png'); prev.append(img);
      err.textContent = r.errs.length ? r.errs.slice(0, 3).join(' · ') : r.n ? '' : 'Nothing to draw yet.'; err.classList.toggle('err', r.errs.length > 0); }
    catch(e) { Err.log(e, 'graph'); err.textContent = 'Could not draw this. Check the lines.'; }
  }
  const later = () => { clearTimeout(t); t = setTimeout(redraw, 250); };
  ta.oninput = later; [x0, x1, y0, y1].forEach(i => i.oninput = later); [ax, gr, nu, eq].forEach(i => i.onchange = redraw);
  ex.onchange = () => { const k = ex.value; if (!k) return; ta.value = GRAPH.EXAMPLES[k]; const geo = /hide axes/.test(ta.value); ax.checked = !geo; gr.checked = !geo; eq.checked = geo; ex.value = ''; redraw(); };
  function open(){
    const g = formImg && formImg.g;
    ta.value = g ? g.src : ''; const p = (g && g.o) || {}; ax.checked = p.axes !== false; gr.checked = p.grid !== false; nu.checked = p.nums !== false; eq.checked = p.equal !== false;
    x0.value = p.x0 || ''; x1.value = p.x1 || ''; y0.value = p.y0 || ''; y1.value = p.y1 || '';
    box.classList.remove('hide'); document.body.style.overflow = 'hidden'; redraw(); setTimeout(() => ta.focus(), 50);
  }
  function close(){ box.classList.add('hide'); document.body.style.overflow = ''; }
  function save(){
    if (!cur) return UI.toast('Draw something first', {err:true});
    // keep the picture small: 1000 px wide is sharp in print; PNG keeps lines crisp
    formImg = {data:cur.toDataURL('image/png'), w:cur.width, h:cur.height, size:(formImg && formImg.size) || 6, g:{src:ta.value.slice(0, 2000), o:o()}};
    showFormImg(); close(); $('fStatus').textContent = 'Figure added. Press Save to keep it with the question.'; UI.toast('Figure added to the question');
  }
  btn.onclick = open;
  box.addEventListener('click', e => { if (e.target === box) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.classList.contains('hide')) close(); });
  // the button says “Edit figure” when the figure was drawn here
  const show0 = showFormImg; showFormImg = function(){ show0(); btn.textContent = formImg && formImg.g ? '📐 Edit drawn figure' : '📐 Draw graph / figure'; };
})();
KCCAPP.mods.push("graph");
