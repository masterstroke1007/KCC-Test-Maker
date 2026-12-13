/* KCC Teacher Pro · module “math” — LaTeX → MathML / Word equations
   Part of the app: loaded by index.html in a fixed order; all modules share one scope. Version v39. */
/* ---------- Maths: type LaTeX between $ signs. Shown as MathML on screen/PDF and as real Word equations (OMML) in .docx ---------- */
const TeX = (() => {
  const SYM = {times:'×',div:'÷',pm:'±',mp:'∓',cdot:'·',le:'≤',leq:'≤',ge:'≥',geq:'≥',ne:'≠',neq:'≠',approx:'≈',equiv:'≡',sim:'∼',simeq:'≃',cong:'≅',propto:'∝',parallel:'∥',perp:'⊥',angle:'∠',triangle:'△',circ:'∘',degree:'°',therefore:'∴',because:'∵',in:'∈',notin:'∉',ni:'∋',subset:'⊂',subseteq:'⊆',supset:'⊃',supseteq:'⊇',cup:'∪',cap:'∩',setminus:'∖',to:'→',rightarrow:'→',leftarrow:'←',gets:'←',Rightarrow:'⇒',implies:'⇒',Leftarrow:'⇐',Leftrightarrow:'⇔',iff:'⇔',leftrightarrow:'↔',longrightarrow:'⟶',mapsto:'↦',forall:'∀',exists:'∃',neg:'¬',lnot:'¬',land:'∧',lor:'∨',wedge:'∧',vee:'∨',ast:'∗',star:'⋆',mid:'∣',nmid:'∤',ldots:'…',cdots:'⋯',dots:'…',vdots:'⋮',ddots:'⋱',prime:'′',nabla:'∇',partial:'∂',langle:'⟨',rangle:'⟩',lfloor:'⌊',rfloor:'⌋',lceil:'⌈',rceil:'⌉',gt:'>',lt:'<',colon:':',square:'□',checkmark:'✓',ll:'≪',gg:'≫',uparrow:'↑',downarrow:'↓',bot:'⊥',top:'⊤',oplus:'⊕',otimes:'⊗',bullet:'•','|':'‖','{':'{','}':'}','%':'%','#':'#','&':'&','_':'_',lbrace:'{',rbrace:'}',vert:'|',Vert:'‖'};
  const ID = {alpha:'α',beta:'β',gamma:'γ',delta:'δ',epsilon:'ϵ',varepsilon:'ε',zeta:'ζ',eta:'η',theta:'θ',vartheta:'ϑ',iota:'ι',kappa:'κ',lambda:'λ',mu:'μ',nu:'ν',xi:'ξ',pi:'π',varpi:'ϖ',rho:'ρ',sigma:'σ',varsigma:'ς',tau:'τ',upsilon:'υ',phi:'ϕ',varphi:'φ',chi:'χ',psi:'ψ',omega:'ω',ell:'ℓ',hbar:'ℏ'};
  const UP = {Gamma:'Γ',Delta:'Δ',Theta:'Θ',Lambda:'Λ',Xi:'Ξ',Pi:'Π',Sigma:'Σ',Upsilon:'Υ',Phi:'Φ',Psi:'Ψ',Omega:'Ω',infty:'∞',emptyset:'∅',varnothing:'∅',aleph:'ℵ'};
  const FN = new Set(['sin','cos','tan','cot','sec','csc','cosec','log','ln','lg','exp','lim','max','min','sup','inf','arg','det','gcd','lcm','hcf','sinh','cosh','tanh','coth','arcsin','arccos','arctan','deg','dim','ker','Pr']);
  const LIMFN = new Set(['lim','max','min','sup','inf','det','gcd','Pr']);
  const BIG = {sum:'∑',prod:'∏',coprod:'∐',int:'∫',iint:'∬',iiint:'∭',oint:'∮',bigcup:'⋃',bigcap:'⋂'};
  const INTS = new Set(['∫','∬','∭','∮']);
  const ACC = {vec:'vec',hat:'hat',widehat:'hat',bar:'bar',overline:'bar',tilde:'tilde',widetilde:'tilde',dot:'dot',ddot:'ddot',overrightarrow:'arrow',overleftrightarrow:'arrow2',underline:'under',overleftarrow:'larrow'};
  const BB = {R:'ℝ',N:'ℕ',Z:'ℤ',Q:'ℚ',C:'ℂ',P:'ℙ'};
  const SP = {',':'thin',':':'med','>':'med',';':'thick',' ':'thick',quad:'quad',qquad:'qquad',enspace:'med',thinspace:'thin'};
  const IGNORE = new Set(['displaystyle','textstyle','limits','nolimits','big','Big','bigg','Bigg','bigl','bigr','Bigl','Bigr','biggl','biggr','Biggl','Biggr','!','left.','nonumber','notag','middle']);
  const OPEN = new Set(['(','[','{','⟨','|','‖','⌊','⌈']);
  const REL = new Set(['=','<','>','≤','≥','≠','≈','≡','∼','≃','≅','∝','→','⇒','⇔','⇐','←','↔',',',';','∈','⊂','⊆']);

  function tokenize(s){
    const t = []; let i = 0;
    while (i < s.length){
      const c = s[i];
      if (c === '\\'){
        let j = i + 1;
        if (/[a-zA-Z]/.test(s[j] || '')){ while (j < s.length && /[a-zA-Z]/.test(s[j])) j++; t.push({c:s.slice(i + 1, j), p:i}); i = j; }
        else { t.push({c:s[j] || '', p:i}); i = j + 1; }
        continue;
      }
      if (/\s/.test(c)){ i++; continue; }
      if (/[0-9.]/.test(c)){ let j = i; while (j < s.length && /[0-9]/.test(s[j])) j++; if (s[j] === '.' && /[0-9]/.test(s[j + 1] || '')){ j++; while (j < s.length && /[0-9]/.test(s[j])) j++; } if (j === i) j++; t.push({n:s.slice(i, j), p:i}); i = j; continue; }
      t.push({ch:c, p:i}); i++;
    }
    return t;
  }
  function parse(src){
    const S0 = String(src), T = tokenize(S0); let p = 0;
    const peek = () => T[p], next = () => T[p++];
    const isC = (tk, c) => tk && tk.c === c, isCh = (tk, c) => tk && tk.ch === c;
    function group(){ // {...} or single atom
      const tk = peek(); if (!tk) return {k:'row', c:[]};
      if (tk.n != null && tk.n.length > 1 && /^[0-9]/.test(tk.n)){ const v = tk.n[0]; tk.n = tk.n.slice(1); tk.p++; return {k:'n', v}; } // \frac12, x^23
      if (isCh(tk, '{')){ next(); const r = row(x => isCh(x, '}')); next(); return r; }
      return atom() || {k:'row', c:[]};
    }
    function optArg(){ if (!isCh(peek(), '[')) return null; next(); const r = row(x => isCh(x, ']')); next(); return r; }
    function rawText(){ // \text{...}: exact source, spaces kept
      if (!isCh(peek(), '{')) return ''; const from = next().p + 1; let depth = 1, to = S0.length;
      while (p < T.length){ const tk = next(); if (isCh(tk, '{')) depth++; if (isCh(tk, '}') && !--depth){ to = tk.p; break; } }
      return S0.slice(from, to).replace(/\\([{}%$&#_ ])/g, '$1');
    }
    function delim(){ const tk = next(); if (!tk) return ''; if (tk.ch) return tk.ch === '.' ? '' : tk.ch; if (tk.c === '.') return ''; return SYM[tk.c] || ({lvert:'|',rvert:'|',lVert:'‖',rVert:'‖'})[tk.c] || ''; }
    function env(){
      const name = rawText().trim(); if (/^array$/.test(name) && isCh(peek(), '{')) rawText();
      const rows = [[]]; let cell = [];
      const stop = x => isC(x, 'end') || isC(x, '\\') || isCh(x, '&');
      while (p < T.length){
        const r = row(stop); cell = r;
        const tk = next();
        rows[rows.length - 1].push(cell);
        if (!tk || isC(tk, 'end')){ rawText(); break; }
        if (isC(tk, '\\')) rows.push([]);
      }
      if (rows.length > 1 && rows[rows.length - 1].length === 1 && !rows[rows.length - 1][0].c.length) rows.pop();
      const F = {pmatrix:['(',')'],bmatrix:['[',']'],Bmatrix:['{','}'],vmatrix:['|','|'],Vmatrix:['‖','‖'],cases:['{',''],rcases:['','}']}[name.replace('*','')] || ['',''];
      return {k:'mat', rows, l:F[0], r:F[1], align:/cases|align|array/.test(name) ? 'l' : 'c'};
    }
    function atom(){
      const tk = next(); if (!tk) return null;
      if (tk.n != null) return {k:'n', v:tk.n};
      if (tk.ch != null){
        const c = tk.ch;
        if (c === '{'){ const r = row(x => isCh(x, '}')); next(); return r; }
        if (/[a-zA-Z]/.test(c)) return {k:'i', v:c};
        if (c === '-') return {k:'o', v:'−'};
        if (c === "'") return {k:'o', v:'′'};
        if (c === '*') return {k:'o', v:'∗'};
        if (c === '~') return {k:'sp', w:'thick'};
        return {k:'o', v:c};
      }
      const c = tk.c;
      if (c === 'frac' || c === 'dfrac' || c === 'tfrac' || c === 'cfrac'){ const n = group(), d = group(); return {k:'frac', n, d}; }
      if (c === 'binom' || c === 'dbinom' || c === 'tbinom'){ const n = group(), d = group(); return {k:'frac', n, d, binom:true}; }
      if (c === 'sqrt'){ const deg = optArg(); return {k:'sqrt', e:group(), deg}; }
      if (c === 'text' || c === 'textrm' || c === 'mbox' || c === 'textit' || c === 'textbf') return {k:'t', v:rawText()};
      if (c === 'mathrm' || c === 'operatorname' || c === 'mathbf' || c === 'boldsymbol' || c === 'bf' || c === 'rm'){ const g = group(); return {k:'up', e:g}; }
      if (c === 'mathbb'){ const s = rawText(); return {k:'i', v:[...s].map(x => BB[x] || x).join(''), up:true}; }
      if (c === 'mathcal' || c === 'mathit') return group();
      if (c in ACC) return {k:'acc', a:ACC[c], e:group()};
      if (c === 'overset' || c === 'stackrel'){ const o = group(), b = group(); return {k:'uo', b, over:o}; }
      if (c === 'underset'){ const u = group(), b = group(); return {k:'uo', b, under:u}; }
      if (c === 'left'){ const l = delim(); const e = row(x => isC(x, 'right')); next(); const r = delim(); return {k:'fence', l, r, e}; }
      if (c === 'right') return null;
      if (c === 'begin') return env();
      if (c in SP) return {k:'sp', w:SP[c]};
      if (IGNORE.has(c)) return {k:'row', c:[]};
      if (c in BIG) return {k:'o', v:BIG[c], big:true};
      if (FN.has(c)) return {k:'fn', v:c};
      if (c in ID) return {k:'i', v:ID[c]};
      if (c in UP) return {k:'i', v:UP[c], up:true};
      if (c in SYM) return {k:'o', v:SYM[c]};
      if (c === '\\') return {k:'sp', w:'thick'};
      if (c === '$') return {k:'o', v:'$'};
      return {k:'t', v:c};
    }
    function row(stop){
      const c = [];
      while (p < T.length && !stop(peek())){
        if (isCh(peek(), '}') || isC(peek(), 'right') || isC(peek(), 'end')){ if (stop === END) { next(); continue; } break; }
        let a = atom(); if (!a) continue;
        // scripts
        let sub = null, sup = null;
        for (;;){
          const tk = peek();
          if (isCh(tk, '^')){ next(); sup = group(); continue; }
          if (isCh(tk, '_')){ next(); sub = group(); continue; }
          if (isCh(tk, "'")){ next(); sup = sup ? {k:'row', c:[sup, {k:'o', v:'′'}]} : {k:'o', v:'′'}; continue; }
          break;
        }
        if (sub || sup){
          const lim = (a.k === 'o' && a.big && !INTS.has(a.v)) || (a.k === 'fn' && LIMFN.has(a.v));
          a = lim ? {k:'uo', b:a, under:sub, over:sup} : {k:'scr', b:a, sub, sup};
        }
        c.push(a);
      }
      return {k:'row', c:space(c)};
    }
    const END = () => false;
    return row(END);
  }
  const core = n => n.k === 'scr' || n.k === 'uo' ? core(n.b) : n;
  function space(c){ // thin space after sin, cos, log, lim ... unless a bracket follows
    const out = [];
    c.forEach((n, i) => {
      out.push(n); const nx = c[i + 1];
      if (core(n).k === 'fn' && nx && nx.k !== 'sp' && nx.k !== 'fence' && nx.k !== 'mat' && !(nx.k === 'o' && OPEN.has(nx.v)) && !(nx.k === 'scr' && nx.b.k === 'o')) out.push({k:'sp', w:'thin'});
    });
    return out;
  }
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /* ----- MathML for screen and PDF ----- */
  const SPW = {thin:'0.17em', med:'0.22em', thick:'0.28em', quad:'1em', qquad:'2em'};
  const ACCM = {vec:['→', false], hat:['^', false], bar:['‾', true], tilde:['~', false], dot:['˙', false], ddot:['¨', false], arrow:['→', true], arrow2:['↔', true], larrow:['←', true]};
  function mml(n){
    const R = x => x.k === 'row' ? `<mrow>${x.c.map(mml).join('')}</mrow>` : mml(x);
    switch (n.k){
      case 'row': return n.c.length === 1 ? mml(n.c[0]) : `<mrow>${n.c.map(mml).join('')}</mrow>`;
      case 'i': return n.up || [...n.v].length > 1 ? `<mi mathvariant="normal">${esc(n.v)}</mi>` : `<mi>${esc(n.v)}</mi>`;
      case 'fn': return `<mi>${esc(n.v)}</mi>`;
      case 'n': return `<mn>${esc(n.v)}</mn>`;
      case 'o': if (n.v === '|' || n.v === '‖') return `<mo stretchy="false" lspace="0" rspace="0">${n.v}</mo>`; return n.big ? `<mo largeop="true" movablelimits="${INTS.has(n.v) ? 'false' : 'true'}">${esc(n.v)}</mo>` : OPEN.has(n.v) || /[)\]}⟩⌋⌉]/.test(n.v) ? `<mo stretchy="false">${esc(n.v)}</mo>` : `<mo>${esc(n.v)}</mo>`;
      case 't': return `<mtext>${esc(n.v.replace(/ /g, ' '))}</mtext>`;
      case 'up': return upright(n.e, mml);
      case 'sp': return `<mspace width="${SPW[n.w]}"/>`;
      case 'frac': return n.binom ? `<mrow><mo>(</mo><mfrac linethickness="0">${R(n.n)}${R(n.d)}</mfrac><mo>)</mo></mrow>` : `<mfrac>${R(n.n)}${R(n.d)}</mfrac>`;
      case 'sqrt': return n.deg ? `<mroot>${R(n.e)}${R(n.deg)}</mroot>` : `<msqrt>${R(n.e)}</msqrt>`;
      case 'scr': return n.sub && n.sup ? `<msubsup>${R(n.b)}${R(n.sub)}${R(n.sup)}</msubsup>` : n.sub ? `<msub>${R(n.b)}${R(n.sub)}</msub>` : `<msup>${R(n.b)}${R(n.sup)}</msup>`;
      case 'uo': return n.under && n.over ? `<munderover>${R(n.b)}${R(n.under)}${R(n.over)}</munderover>` : n.under ? `<munder>${R(n.b)}${R(n.under)}</munder>` : `<mover>${R(n.b)}${R(n.over)}</mover>`;
      case 'acc': { if (n.a === 'under') return `<mrow style="border-bottom:0.065em solid;padding-bottom:0.08em">${mml(n.e)}</mrow>`; if (n.a === 'bar') return `<mrow style="border-top:0.065em solid;padding-top:0.1em">${mml(n.e)}</mrow>`; const [ch, st] = ACCM[n.a]; return `<mover accent="true">${R(n.e)}<mo stretchy="${st}">${ch}</mo></mover>`; }
      case 'fence': return `<mrow>${n.l ? `<mo fence="true" stretchy="true">${esc(n.l)}</mo>` : ''}${R(n.e)}${n.r ? `<mo fence="true" stretchy="true">${esc(n.r)}</mo>` : ''}</mrow>`;
      case 'mat': {
        const al = n.align === 'l' ? ' style="text-align:left;padding-right:1em"' : '';
        const t = `<mtable>${n.rows.map(r => `<mtr>${r.map(c => `<mtd${al}>${R(c)}</mtd>`).join('')}</mtr>`).join('')}</mtable>`;
        return `<mrow>${n.l ? `<mo fence="true" stretchy="true">${esc(n.l)}</mo>` : ''}${t}${n.r ? `<mo fence="true" stretchy="true">${esc(n.r)}</mo>` : ''}</mrow>`;
      }
    }
    return '';
  }
  function upright(e, f){ // \mathrm{...}: letters upright
    const walk = x => x.k === 'i' ? {...x, up:true} : x.k === 'row' ? {k:'row', c:x.c.map(walk)} : x;
    return f(walk(e));
  }
  const mathml = (src, display) => `<math${display ? ' display="block"' : ''} displaystyle="true">${mml(parse(src))}</math>`;

  /* ----- OMML (Word equations) ----- */
  const CHR = {vec:'⃗', hat:'̂', tilde:'̃', dot:'̇', ddot:'̈'};
  function omml(src, sz){
    const wr = sz ? `<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr>` : '<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr>';
    const run = (t, sty) => `<m:r>${sty ? `<m:rPr><m:sty m:val="${sty}"/></m:rPr>` : ''}${wr}<m:t xml:space="preserve">${esc(t)}</m:t></m:r>`;
    const SPC = {thin:' ', med:' ', thick:' ', quad:' ', qquad:'  '};
    const isNary = n => (n.k === 'o' && n.big) || ((n.k === 'scr' || n.k === 'uo') && n.b.k === 'o' && n.b.big);
    function seq(list){
      let out = '';
      for (let i = 0; i < list.length; i++){
        const n = list[i];
        if (isNary(n)){
          const op = n.k === 'o' ? n : n.b, sub = n.k === 'o' ? null : n.k === 'scr' ? n.sub : n.under, sup = n.k === 'o' ? null : n.k === 'scr' ? n.sup : n.over;
          const body = []; let j = i + 1;
          while (j < list.length && !(list[j].k === 'o' && REL.has(list[j].v))) body.push(list[j++]);
          i = j - 1;
          out += `<m:nary><m:naryPr><m:chr m:val="${op.v}"/><m:limLoc m:val="${INTS.has(op.v) ? 'subSup' : 'undOvr'}"/>${sub ? '' : '<m:subHide m:val="1"/>'}${sup ? '' : '<m:supHide m:val="1"/>'}</m:naryPr><m:sub>${sub ? X(sub) : ''}</m:sub><m:sup>${sup ? X(sup) : ''}</m:sup><m:e>${seq(body)}</m:e></m:nary>`;
          continue;
        }
        out += X(n);
      }
      return out;
    }
    function X(n){
      switch (n.k){
        case 'row': return seq(n.c);
        case 'i': return run(n.v, n.up || [...n.v].length > 1 ? 'p' : '');
        case 'fn': return run(n.v, 'p');
        case 'n': return run(n.v);
        case 'o': return run(n.v);
        case 't': return `<m:r><m:rPr><m:nor/></m:rPr>${wr.replace(/Cambria Math/g, 'Cambria')}<m:t xml:space="preserve">${esc(n.v)}</m:t></m:r>`;
        case 'up': return upright(n.e, X);
        case 'sp': return run(SPC[n.w]);
        case 'frac': return n.binom ? `<m:d><m:dPr><m:begChr m:val="("/><m:endChr m:val=")"/></m:dPr><m:e><m:f><m:fPr><m:type m:val="noBar"/></m:fPr><m:num>${X(n.n)}</m:num><m:den>${X(n.d)}</m:den></m:f></m:e></m:d>` : `<m:f><m:num>${X(n.n)}</m:num><m:den>${X(n.d)}</m:den></m:f>`;
        case 'sqrt': return n.deg ? `<m:rad><m:deg>${X(n.deg)}</m:deg><m:e>${X(n.e)}</m:e></m:rad>` : `<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${X(n.e)}</m:e></m:rad>`;
        case 'scr': return n.sub && n.sup ? `<m:sSubSup><m:e>${X(n.b)}</m:e><m:sub>${X(n.sub)}</m:sub><m:sup>${X(n.sup)}</m:sup></m:sSubSup>` : n.sub ? `<m:sSub><m:e>${X(n.b)}</m:e><m:sub>${X(n.sub)}</m:sub></m:sSub>` : `<m:sSup><m:e>${X(n.b)}</m:e><m:sup>${X(n.sup)}</m:sup></m:sSup>`;
        case 'uo': {
          let s = X(n.b);
          if (n.under) s = `<m:limLow><m:e>${s}</m:e><m:lim>${X(n.under)}</m:lim></m:limLow>`;
          if (n.over) s = `<m:limUpp><m:e>${s}</m:e><m:lim>${X(n.over)}</m:lim></m:limUpp>`;
          return s;
        }
        case 'acc':
          if (n.a === 'bar' || n.a === 'under') return `<m:bar><m:barPr><m:pos m:val="${n.a === 'bar' ? 'top' : 'bot'}"/></m:barPr><m:e>${X(n.e)}</m:e></m:bar>`;
          if (n.a === 'arrow' || n.a === 'arrow2' || n.a === 'larrow') return `<m:groupChr><m:groupChrPr><m:chr m:val="${n.a === 'arrow' ? '→' : n.a === 'arrow2' ? '↔' : '←'}"/><m:pos m:val="top"/><m:vertJc m:val="bot"/></m:groupChrPr><m:e>${X(n.e)}</m:e></m:groupChr>`;
          return `<m:acc><m:accPr><m:chr m:val="${CHR[n.a]}"/></m:accPr><m:e>${X(n.e)}</m:e></m:acc>`;
        case 'fence': return `<m:d><m:dPr><m:begChr m:val="${esc(n.l)}"/><m:endChr m:val="${esc(n.r)}"/></m:dPr><m:e>${X(n.e)}</m:e></m:d>`;
        case 'mat': {
          const cols = Math.max(1, ...n.rows.map(r => r.length));
          const m = `<m:m><m:mPr><m:mcs><m:mc><m:mcPr><m:count m:val="${cols}"/><m:mcJc m:val="${n.align === 'l' ? 'left' : 'center'}"/></m:mcPr></m:mc></m:mcs></m:mPr>${n.rows.map(r => `<m:mr>${Array.from({length:cols}, (_, i) => `<m:e>${r[i] ? X(r[i]) : ''}</m:e>`).join('')}</m:mr>`).join('')}</m:m>`;
          return n.l || n.r ? `<m:d><m:dPr><m:begChr m:val="${esc(n.l)}"/><m:endChr m:val="${esc(n.r)}"/></m:dPr><m:e>${m}</m:e></m:d>` : m;
        }
      }
      return '';
    }
    return `<m:oMath>${X(parse(src))}</m:oMath>`;
  }

  /* ----- rough printed width in characters (for laying out options and marks) ----- */
  function wid(n){
    switch (n.k){
      case 'row': return n.c.reduce((t, x) => t + wid(x), 0);
      case 'i': return [...n.v].length * 1.15;
      case 'n': case 'fn': case 't': return [...n.v].length;
      case 'o': return n.big ? 1.6 : /[=<>≤≥≠≈≡≅∼∥⊥∈⊂→⇒⇔]/.test(n.v) ? 2.8 : /[+−×÷±·∪∩]/.test(n.v) ? 2.3 : 1.2;
      case 'up': return wid(n.e);
      case 'sp': return n.w === 'quad' ? 2 : n.w === 'qquad' ? 4 : 0.3;
      case 'frac': return Math.max(wid(n.n), wid(n.d)) * 0.85 + 0.6;
      case 'sqrt': return wid(n.e) + 1 + (n.deg ? 0.5 : 0);
      case 'scr': return wid(n.b) + Math.max(n.sub ? wid(n.sub) : 0, n.sup ? wid(n.sup) : 0) * 0.7;
      case 'uo': return Math.max(wid(n.b), n.under ? wid(n.under) * 0.7 : 0, n.over ? wid(n.over) * 0.7 : 0);
      case 'acc': return wid(n.e);
      case 'fence': return wid(n.e) + 2;
      case 'mat': { const cols = Math.max(1, ...n.rows.map(r => r.length)); let w = 2; for (let i = 0; i < cols; i++) w += Math.max(...n.rows.map(r => r[i] ? wid(r[i]) : 0)) + 1.5; return w; }
    }
    return 1;
  }
  // Split "text $maths$ text" into parts. \$ is a plain dollar sign. Maths stays on one line.
  function split(s){
    const out = [], re = /\\\$|\$\$([^$\n]+)\$\$|\$([^$\n]+)\$/g; let last = 0, m, buf = '';
    s = String(s == null ? '' : s);
    while ((m = re.exec(s))){
      buf += s.slice(last, m.index); last = re.lastIndex;
      if (m[0] === '\\$'){ buf += '$'; continue; }
      if (buf) out.push({t:buf}); buf = '';
      out.push({m:m[1] != null ? m[1] : m[2], d:m[1] != null});
    }
    buf += s.slice(last); if (buf) out.push({t:buf});
    return out;
  }
  const has = s => /\$[^$\n]+\$/.test(String(s || ''));
  const width = s => split(s).reduce((t, p) => t + (p.m != null ? Math.ceil(wid(parse(p.m))) : p.t.length), 0);
  // plain text for searching and duplicate checks
  return {parse, mathml, omml, split, has, width, mml};
})();

const escH = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function mh(text){ return TeX.split(text).map(p => { if (p.m == null) return escH(p.t); try { return TeX.mathml(p.m, p.d); } catch(e) { return escH('$' + p.m + '$'); } }).join(''); }
function mx(text){ const t = document.createElement('template'); t.innerHTML = mh(text); return t.content; }
function elM(tag, text, cls){ const e = el(tag, null, cls); e.append(mx(text)); return e; }
KCCAPP.mods.push("math");
