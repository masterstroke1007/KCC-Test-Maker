/* KCC Teacher Pro — automatic tests of the app's pure logic.
   tools/release.py runs this inside the real app (headless browser, app fully loaded), before every release.
   If any test fails, no update is made. Nothing here is part of the app; students and teachers never load it.
   Each test: T('what it checks', () => { …eq(actual, expected)… }). Dates are fixed so tests never depend on today. */
(() => {
  const out = [];
  const T = (name, fn) => { try { fn(); out.push({name, ok:true}); } catch(e) { out.push({name, ok:false, err:String(e && e.message || e)}); } };
  const eq = (a, b, what = '') => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A !== B) throw new Error(`${what} expected ${B} but got ${A}`); };
  const ok = (v, what = 'condition') => { if (!v) throw new Error(what + ' was false'); };

  /* ---------- Aadhaar number check (Verhoeff check digit) ---------- */
  T('Aadhaar: valid numbers pass', () => { ok(aadhaarOk('234567890124'), '234567890124'); ok(aadhaarOk('987654321012'), '987654321012'); });
  T('Aadhaar: one wrong digit fails', () => { ok(!aadhaarOk('234567890125')); ok(!aadhaarOk('234567809124'), 'two digits swapped'); });
  T('Aadhaar: cannot start with 0 or 1', () => { ok(!aadhaarOk('034567890124')); ok(!aadhaarOk('134567890124')); });
  T('Aadhaar: wrong length or letters fail', () => { ok(!aadhaarOk('23456789012')); ok(!aadhaarOk('2345678901245')); ok(!aadhaarOk('23456789012A')); ok(!aadhaarOk('')); });

  /* ---------- Fees ---------- */
  const yearly = {t:'y', total:30000, n:3, first:'2026-04-10'};
  T('Fees: yearly plan splits into equal installments, one month apart', () => {
    eq(feeInst(yearly).map(x => [x.amt, x.due]), [[10000, '2026-04-10'], [10000, '2026-05-10'], [10000, '2026-06-10']]);
  });
  T('Fees: an odd total puts the remainder in the last installment', () => { eq(feeInst({t:'y', total:10000, n:3, first:'2026-04-10'}).map(x => x.amt), [3333, 3333, 3334]); });
  T('Fees: gap of 3 months between installments', () => { eq(feeInst({t:'y', total:9000, n:3, first:'2026-04-05', gap:3}).map(x => x.due), ['2026-04-05', '2026-07-05', '2026-10-05']); });
  T('Fees: payment without an installment fills installments in order', () => {
    const f = feeState({fee:yearly, pays:[{amt:12000, at:'2026-04-05'}]}, '2026-08-01');
    eq(f.inst.map(x => x.rest), [0, 8000, 10000]); eq([f.paid, f.pending, f.balance, f.extra], [12000, 18000, 18000, 0]);
  });
  T('Fees: nothing is pending before the first due date', () => {
    const f = feeState({fee:yearly, pays:[]}, '2026-04-01'); eq(f.pending, 0); eq(f.next && f.next.label, 'Installment 1'); eq(f.balance, 30000);
  });
  T('Fees: due date itself counts as overdue (pending)', () => { eq(feeState({fee:yearly, pays:[]}, '2026-04-10').pending, 10000); });
  T('Fees: payment tied to installment 3 goes there first', () => {
    const f = feeState({fee:yearly, pays:[{amt:10000, at:'2026-04-02', inst:2}]}, '2026-05-15'); eq(f.inst.map(x => x.rest), [10000, 10000, 0]); eq(f.pending, 20000);
  });
  T('Fees: overpaying an installment spills into the next one', () => {
    const f = feeState({fee:yearly, pays:[{amt:15000, at:'2026-04-02', inst:0}]}, '2026-04-20'); eq(f.inst.map(x => x.rest), [0, 5000, 10000]);
  });
  T('Fees: paying more than the year total shows as extra, balance 0', () => {
    const f = feeState({fee:yearly, pays:[{amt:31000, at:'2026-04-02'}]}, '2026-12-01'); eq([f.balance, f.extra, f.pending], [0, 1000, 0]);
  });
  T('Fees: student without a plan', () => { const f = feeState({pays:[{amt:500, at:'2026-04-02'}]}, '2026-05-01'); eq([f.plan, f.total, f.paid, f.pending], [false, 0, 500, 0]); });

  /* ---------- Maths text (TeX) ---------- */
  T('TeX: text is split into words and maths', () => { eq(TeX.split('Area $x^2$ cm'), [{t:'Area '}, {m:'x^2', d:false}, {t:' cm'}]); });
  T('TeX: \\$ stays a real dollar sign, not maths', () => { eq(TeX.split('Cost \\$5 only'), [{t:'Cost $5 only'}]); });
  T('TeX: display maths $$…$$ is marked as display', () => { eq(TeX.split('$$a+b$$').filter(p => p.m != null).map(p => p.d), [true]); });
  T('TeX: has() finds maths only when there is some', () => { ok(TeX.has('find $x$')); ok(!TeX.has('no maths here')); ok(!TeX.has('$ 5 and 6')); });
  T('TeX: fraction and square root become MathML', () => { const m = TeX.mathml('\\frac{1}{2}+\\sqrt{3}'); ok(m.includes('<mfrac>'), 'mfrac'); ok(m.includes('<msqrt>'), 'msqrt'); });
  T('TeX: powers, Greek letters and symbols', () => { const m = TeX.mathml('\\alpha^2 \\leq \\pi'); ok(m.includes('<msup>'), 'msup'); ok(m.includes('α'), 'alpha'); ok(m.includes('≤'), 'leq'); ok(m.includes('π'), 'pi'); });
  T('TeX: Word maths (OMML) for a fraction', () => { const o = TeX.omml('\\frac{a}{b}'); ok(/m:f\b/.test(o), 'm:f'); });
  T('TeX: broken maths does not crash', () => { TeX.mathml('\\frac{1'); TeX.mathml('x^'); TeX.mathml('\\unknowncommand{2}'); TeX.split('$x'); });

  /* ---------- Bulk add (typed / pasted questions) ---------- */
  const bulk = parseBulk('Q1. What is 2+2?\n(a) 3 (b) 4 (c) 5 (d) 6\nAns: (b)\nSol: 2+2=4\nbecause\nQ2: Prove that root 2 is irrational.\nTopic: Real numbers\nAns: proof');
  T('Bulk add: finds both questions', () => { eq(bulk.map(x => x.q), ['What is 2+2?', 'Prove that root 2 is irrational.']); });
  T('Bulk add: four options on one line', () => { eq(bulk[0].options, ['3', '4', '5', '6']); eq(bulk[0].answer, '(b)'); });
  T('Bulk add: solution can run over several lines', () => { eq(bulk[0].solution, '2+2=4\nbecause'); });
  T('Bulk add: Topic line is read, not part of the question', () => { eq(bulk[1].tp, 'Real numbers'); eq(bulk[1].options, []); });
  T('Bulk add: options on separate lines', () => { eq(parseBulk('Q: Pick one\n(a) red\n(b) blue\n(c) green\n(d) black')[0].options, ['red', 'blue', 'green', 'black']); });
  T('Bulk add: text before the first Q is ignored', () => { eq(parseBulk('Chapter 1 notes\nQ: Real question?').length, 1); eq(parseBulk('no questions at all').length, 0); });

  /* ---------- PDF import (plain text lines) ---------- */
  const pdf = parsePdfLines(['SECTION A', '1. If x + 2 = 5 then x is', '(a) 1 (b) 2 (c) 3 (d) 4', '2. The value of 2 + 3 is', '(a) 4 (b) 5 (c) 6 (d) 7', 'SECTION B', '3. Find the HCF of 12 and 18.', '4. Solve 2x = 8.']);
  T('PDF import: four questions found', () => { eq(pdf.length, 4); });
  T('PDF import: section headings set the section', () => { eq(pdf.map(q => q.sec), ['A', 'A', 'B', 'B']); });
  T('PDF import: MCQ options are separated from the question', () => { eq(pdf[0].q, 'If x + 2 = 5 then x is'); eq(pdf[0].options, ['1', '2', '3', '4']); });
  T('PDF import: page numbers are skipped', () => { eq(parsePdfLines(['1. What is 5 + 5?', 'Page 2 of 7', '2. What is 3 × 3?']).length, 2); });

  /* ---------- Backup safety check ---------- */
  const vb = Valid.backup({app:'kcc-test-maker', bank:[{id:'a1', q:'Q one', correct:9}, {id:'a1', q:'dup'}, {id:'bad id!', q:'x'}, {id:'a3', q:''}, {id:'a4', q:'javascript:alert(1)'}], students:[{id:'s1', name:'Riya', cls:'X'}], notes:{}});
  T('Backup check: not an object / other app is refused', () => { ok(!Valid.backup(null).ok); ok(!Valid.backup('text').ok); ok(!Valid.backup({app:'other', bank:[]}).ok); });
  T('Backup check: a file with no question bank is refused', () => { ok(!Valid.backup({app:'kcc-test-maker'}).ok); });
  T('Backup check: good file is accepted', () => { ok(vb.ok); eq(vb.j.students.length, 1); });
  T('Backup check: duplicate ids, bad ids and empty questions are left out', () => { eq(vb.j.bank.map(q => q.id), ['a1']); eq(vb.rep.drop.bank, 4); });
  T('Backup check: “javascript:” text is removed', () => { ok(vb.rep.unsafe >= 1); ok(!JSON.stringify(vb.j).includes('javascript:')); });
  T('Backup check: impossible answer number is removed', () => { eq(vb.j.bank[0].correct, undefined); });
  T('Backup check: __proto__ keys never get in', () => { const v = Valid.backup(JSON.parse('{"app":"kcc-test-maker","bank":[{"id":"q1","q":"x","__proto__":{"evil":1}}]}')); ok(v.ok); const q = v.j.bank[0]; ok(Object.getPrototypeOf(q) === Object.prototype, 'question prototype replaced'); ok(q.evil === undefined, 'evil value leaked in'); ok(({}).evil === undefined, 'all objects polluted'); });
  T('Backup check: cloud copies do not need the app name', () => { ok(Valid.backup({bank:[{id:'q1', q:'x'}]}, {cloud:true}).ok); });

  /* ---------- Two-phone merge (three-way) ---------- */
  const C = {path:'students', arr:true, id:'id'}, H = arr => { const h = {}; arr.forEach(x => h[x.id] = itemH(x)); return h; };
  const A = {id:'a', name:'Riya'}, B = {id:'b', name:'Aman'}, base = [A, B];
  T('Merge: change made only on the other phone is taken', () => { const r = merge3(C, H(base), base, [A, {id:'b', name:'Aman Verma'}], false); eq(r.out.map(x => x.name), ['Riya', 'Aman Verma']); ok(r.changed); eq(r.conf.length, 0); });
  T('Merge: change made only on this phone is kept', () => { const r = merge3(C, H(base), [{id:'a', name:'Riya S'}, B], base, false); eq(r.out.map(x => x.name), ['Riya S', 'Aman']); ok(!r.changed); });
  T('Merge: changed on both phones → this phone wins, conflict recorded', () => { const r = merge3(C, H(base), [{id:'a', name:'L'}, B], [{id:'a', name:'R'}, B], false); eq(r.out[0].name, 'L'); eq(r.conf.length, 1); eq(r.conf[0].other.name, 'R'); });
  T('Merge: with “other phone wins” the other version is kept', () => { const r = merge3(C, H(base), [{id:'a', name:'L'}, B], [{id:'a', name:'R'}, B], true); eq(r.out[0].name, 'R'); });
  T('Merge: deleted on the other phone (not changed here) is deleted', () => { const r = merge3(C, H(base), base, [A], false); eq(r.out.map(x => x.id), ['a']); });
  T('Merge: edited here but deleted there → the edited one is kept', () => { const r = merge3(C, H(base), [A, {id:'b', name:'Edited'}], [A], false); eq(r.out.map(x => x.name), ['Riya', 'Edited']); eq(r.conf.length, 1); ok(r.conf[0].deleted); });
  T('Merge: new items from both phones are all kept', () => { const r = merge3(C, H(base), [...base, {id:'c', name:'C'}], [...base, {id:'d', name:'D'}], false); eq(r.out.map(x => x.id).sort(), ['a', 'b', 'c', 'd']); });
  T('Merge: first sync on a phone keeps everything from both', () => { const r = merge3(C, null, [A], [B], false); eq(r.out.map(x => x.id).sort(), ['a', 'b']); });
  T('Merge: nothing changed → nothing to save', () => { const r = merge3(C, H(base), base, base, false); ok(!r.changed); eq(r.conf.length, 0); eq(r.out.length, 2); });

  /* ---------- Marks from photos / OMR ---------- */
  const SL = [{id:'a', name:'Riya Sharma', roll:'12'}, {id:'b', name:'Aman Verma', roll:'7'}, {id:'c', name:'Riya Singh', roll:''}];
  T('Photo marks: roll number finds the student (007 = 7)', () => { eq(scMatch(SL, '007', '').s.id, 'b'); eq(scMatch(SL, '12', 'someone else').by, 'roll'); });
  T('Photo marks: name is used when roll is missing', () => { eq(scMatch(SL, '', 'Aman V.').s.id, 'b'); eq(scMatch(SL, '', 'riya singh').s.id, 'c'); });
  T('Photo marks: two students with the same first name → asks, does not guess', () => { const m = scMatch(SL, '', 'Riya'); eq(m.s, null); eq(m.multi.map(s => s.id).sort(), ['a', 'c']); });
  T('Photo marks: full name picks the right one of two', () => { eq(scMatch(SL, '', 'Riya Sharma').s.id, 'a'); });
  T('Photo marks: the same roll no. for two students → asks', () => { const m = scMatch([{id:'x', name:'A', roll:'5'}, {id:'y', name:'B', roll:'5'}], '5', ''); eq(m.s, null); eq(m.multi.length, 2); });
  T('Photo marks: an unknown name is not guessed', () => { eq(scMatch(SL, '', 'Mohit Kumar').s, null); eq(scMatch(SL, '', '').s, null); });
  T('OMR: perspective map puts the 4 corners exactly', () => {
    const dst = [[100, 80], [900, 120], [60, 1300], [950, 1250]], m = omrHomog(OMR.corner, dst);
    OMR.corner.forEach(([x, y], i) => { const [u, v] = m(x, y); ok(Math.abs(u - dst[i][0]) < 1e-6 && Math.abs(v - dst[i][1]) < 1e-6, 'corner ' + i); });
  });
  T('OMR: score with marks per right answer and minus marking', () => {
    const o = {key:[0, 1, 2, 3, null], mk:2, neg:0.5}; eq(omrScore(o, [0, 1, 0, null, 2]), {right:2, wrong:1, marks:3.5});
    eq(omrScore({key:[0, 0], mk:1, neg:5}, [1, 1]).marks, 0, 'never below 0');
  });
  T('OMR: two circles filled = no marks and no minus', () => { eq(omrScore({key:[0, 1], mk:1, neg:1}, ['multi', 1]), {right:1, wrong:0, marks:1}); });

  /* ---------- v63: PIN reset answers, Income & expenses ---------- */
  T('Security answer: case, spaces and dots do not matter', () => { eq(VAULT.normAns(' Rohtak '), VAULT.normAns('ROHTAK')); eq(VAULT.normAns('Ram  Lal.'), VAULT.normAns('ram lal')); });
  T('Security answer: easy answers are warned (dates, numbers, short)', () => { ok(easyAnswer('12/05/1985')); ok(easyAnswer('9811000000')); ok(easyAnswer('abc')); ok(easyAnswer('5 May 1990')); ok(!easyAnswer('Dighal wala kuan')); });
  T('Expenses: month stepping across the year', () => { eq(exMonAdd('2026-01', -1), '2025-12'); eq(exMonAdd('2026-12', 1), '2027-01'); eq(exMonAdd('2026-07', -5), '2026-02'); });
  T('Expenses: by head → top 5 + “Other heads”, totals kept', () => {
    const ex = ['A','B','C','D','E','F','G'].map((c, i) => ({cat:c, amt:(7 - i) * 100})).concat([{cat:'A', amt:50}]);
    const r = exByHead(ex); eq(r.length, 6); eq(r[0].k, 'A'); eq(r[0].v, 750); eq(r[5].k, 'Other heads'); eq(r[5].v, 300); eq(r.reduce((t, x) => t + x.v, 0), 2850);
    eq(exByHead([{cat:'Rent', amt:5}, {cat:'Salary', amt:9}]).map(x => x.k), ['Salary', 'Rent']);
  });

  /* ---------- v64: LaTeX typed without $ signs, repeats, question health ---------- */
  T('Maths: LaTeX without $ signs becomes maths, words stay text', () => {
    const p = TeX.split('If A=\\begin{bmatrix}1&0\\\\0&1\\end{bmatrix}, then A^{-1} is');
    eq(p.map(x => x.m != null ? 'M' : x.t), ['If ', 'M', ', then ', 'M', ' is']); eq(p[3].m, 'A^{-1}');
    eq(TeX.split('value of |\\mathrm{adj} A|=8, then').filter(x => x.m != null).map(x => x.m), ['|\\mathrm{adj} A|=8']);
    eq(TeX.split('(i) (A+B)^{2} (ii) AB=BA')[0].t, '(i) ');
    eq(TeX.split('Plain text, no maths.'), [{t:'Plain text, no maths.'}]);
  });
  T('Maths: broken formulas are found', () => {
    eq(TeX.broken('Find $x^2'), ['a $ … $ formula is not closed']); ok(TeX.broken('\\frac{1}{2').length > 0, 'open brace'); eq(TeX.broken('If $x=\\frac12$ then'), []);
  });
  T('Repeats: same question with or without $ signs has one key', () => {
    eq(qKey({q:'The value of $\\begin{vmatrix}\\cos 75^\\circ\\end{vmatrix}$ is', options:['1','$\\frac12$']}), qKey({q:'The value of \\begin{vmatrix}\\cos75^{\\circ}\\end{vmatrix} is', options:['1','\\frac{1}{2}']}));
    ok(qKey({q:'Find x'}) !== qKey({q:'Find y'}), 'different questions');
  });
  T('Question health: wrong answer letter, missing correct option, teacher marks', () => {
    const q = {q:'What is $2+2$ here?', options:['3','4','5','6'], correct:1};
    eq(qIssues(q), {bad:[], ans:[]}); eq(qIssues({...q, answer:'(c)'}).ans.length, 1); eq(qIssues({...q, correct:null}).ans, ['no correct option is set']);
    eq(qIssues({...q, flag:'ans'}).ans[0], 'marked “wrong answer” by you'); eq(qIssues({...q, options:['3','4','4','6']}).bad, ['two options are the same']); eq(qIssues({...q, options:['$A$',"$A'$",'$n$','$n!$']}).bad, []); eq(qIssues({...q, options:['$5.958\\pi$','$59.58\\pi$','$\\{S, C\\}$','{SC}']}).bad, []); eq(qIssues({...q, options:['$\\pi$','x','$ \\pi $','y']}).bad, ['two options are the same']);
  });
  T('Marks tag: 1-mark questions skip it only when chosen', () => {
    const keep = [S.showMarks, S.mode, S.mkSkip1]; S.showMarks = true; S.mode = 'test'; S.mkSkip1 = true;
    try { eq(marksOn({marks:1}), false); eq(marksOn({marks:3}), true); S.mkSkip1 = false; eq(marksOn({marks:1}), true); S.showMarks = false; eq(marksOn({marks:3}), false); }
    finally { [S.showMarks, S.mode, S.mkSkip1] = keep; }
  });

  /* ---------- v71: school groups (KCC and schools kept apart) ---------- */
  T('Groups: one group shown, all saved; attendance keys kept apart', () => {
    const keep = {st:students, rs:results, cur:ORG.cur, rest:ORG.rest, restR:ORG.restR, orgs:S.orgs};
    try {
      S.orgs = [{id:'oT', name:'Test School'}];
      students = [{id:'k1', name:'A', cls:'X'}, {id:'s1', name:'B', cls:'X', org:'oT'}]; results = [{id:'r1', cls:'X', marks:{}}]; ORG.rest = []; ORG.restR = []; ORG.cur = '';
      orgView(''); eq(students.map(s => s.id), ['k1'], 'KCC shows'); eq(Store.get('students').length, 2, 'everything is saved');
      orgView('oT'); eq(students.map(s => s.id), ['s1'], 'school shows'); eq(results.length, 0, 'no KCC tests in the school');
      results.push({id:'r2', cls:'X', marks:{}}); eq(Store.get('results').find(r => r.id === 'r2').org, 'oT', 'a new test belongs to the school');
      eq(ck({cls:'X', org:'oT'}), 'X@oT'); eq(ck({cls:'X'}), 'X'); eq(ckCur('IX'), 'IX@oT'); eq(clsTxt('X@oT'), 'X · Test School');
      Store.set('students', [{id:'k2', name:'C', cls:'IX'}, {id:'s2', name:'D', cls:'IX', org:'oT'}]); eq(students.map(s => s.id), ['s2'], 'a restore splits again'); eq(ORG.rest.map(s => s.id), ['k2']);
      eq(stuMain().map(s => s.id), ['k2'], 'PINs / online tests: KCC only');
      orgView(null); eq(students.length, 2, 'all together'); eq(results.length, 2);
    } finally { students = keep.st; results = keep.rs; ORG.cur = keep.cur; ORG.rest = keep.rest; ORG.restR = keep.restR; S.orgs = keep.orgs; }
  });
  T('Groups: a school student counts only the school attendance', () => {
    const keep = plan.att;
    try {
      plan.att = {'X||2026-07-01':{ab:['s1']}, 'X@oT||2026-07-01':{ab:[]}, 'X@oT||2026-07-02':{ab:['s1']}};
      const k = absenceInfo({id:'s1', cls:'X'}), sc = absenceInfo({id:'s1', cls:'X', org:'oT'});
      eq([k.held, k.absDates], [1, ['2026-07-01']], 'KCC'); eq([sc.held, sc.absDates], [2, ['2026-07-02']], 'school');
    } finally { plan.att = keep; }
  });

  /* ---------- v72: graph tool maths, step marks, CBSE weightage ---------- */
  T('Graph: expressions are read safely (powers, 2x, brackets, functions)', () => {
    const f = s => GRAPH.parse(s);
    eq(f('x^2 - 4x + 3')(1), 0); eq(f('x^2 - 4x + 3')(0), 3); eq(f('2(x+1)')(2), 6); eq(f('(6 - 2x)/3')(3), 0);
    eq(Math.round(f('sin(pi/2)')(0) * 1000), 1000); eq(f('sqrt(x)')(9), 3); eq(f('-x^2')(3), -9); eq(f('x(x-1)')(3), 6);
    let bad = 0; for (const s of ['alert(1)', 'x +', '2 $ x', 'window']) { try { f(s); } catch(e) { bad++; } } eq(bad, 4, 'unsafe or broken input refused');
  });
  T('Graph: figure lines are read (points, lines, circle, curve, errors)', () => {
    const d = GRAPH.read('A(0,4)\npoint B(-3,0)\nC(4,0)\nline A B C A\ndashed A (0,0)\ncircle A 2\ncurve (1,2) (2,5) (3,7)\nline A Z\nhello');
    eq(Object.keys(d.pts), ['A','B','C']); eq(d.lines.length, 2); eq(d.lines[1].dash, true); eq(d.circles[0].r, 2); eq(d.curves[0].length, 3); eq(d.errs.length, 2);
  });
  T('Marking scheme: marks split over solution steps when none are typed', () => {
    const keep = S.msAuto; S.msAuto = true;
    try {
      const st = steps({answer:'x = 3', solution:'Line 1\nLine 2\nLine 3'}, 2); eq(st.map(x => x.m), [0.5, 1, 0.5]); eq(st.tot, 2); eq(st.auto, true);
      const five = steps({solution:'a\nb\nc\nd'}, 5); eq(five.reduce((t, x) => t + (x.m || 0), 0), 5); eq(five[3].m, 1);
      const typed = steps({solution:'a [1]\nb [1]'}, 2); eq(typed.map(x => x.m), [1, 1]); eq(!!typed.auto, false);
      const orq = steps({solution:'a\nb', alt:{q:'Q2', solution:'c\nd'}}, 2); eq(orq.reduce((t, x) => t + (x.m || 0), 0), 4, 'both choices'); eq(orq.tot, 2);
      const orTyped = steps({solution:'a [1]\nb [1]\nOR\nc [1]\nd [1]'}, 2); eq(orTyped.tot, 2, 'typed marks with an OR answer count once');
      const orBare = steps({solution:'a\nb\nOR\nc\nd'}, 2); eq(orBare.tot, 2); eq(orBare[2].m, null, 'the OR line gets no marks'); eq(orBare[4].m, 0.5);
      const orMid = steps({solution:'(i) a [1]\n(ii) b [1]\nOR\n(ii) c [1]\n(iii) d [2]'}, 4); eq(orMid.tot, 4, 'OR in the middle part');
      const orMid2 = steps({solution:'(i) a [1]\n(ii) b [1]\nc [1]\nOR\n(ii) d [2]\n(iii) e [1]'}, 4); eq(orMid2.tot, 4);
      const orAlt = steps({solution:'a [1]\nb [1]', alt:{q:'Q2', solution:'c [2]'}}, 2); eq(orAlt.tot, 2);
      S.msAuto = false; eq(steps({solution:'a\nb'}, 2).map(x => x.m), [null, 2]);
    } finally { S.msAuto = keep; }
  });
  T('Board pattern: CBSE weightage gives every Class X unit its marks', () => {
    const keep = JSON.stringify({cls:S.cls, chapters:S.chapters, preset:S.preset, secs:S.secs});
    const kb = bank; bank = CHAPTERS.X.map((ch, i) => ({id:'tw' + i, cls:'X', ch, sec:'B', marks:2, q:'Q ' + ch}));
    try { S.cls = 'X'; S.chapters = []; applyPreset('board'); const r = cbseWeightMap(); ok(r && r.map, 'map');
      eq(Object.values(r.map).reduce((t, v) => t + v, 0), 80, 'adds to 80'); ok(r.map['Areas Related to Circles'] > 0, 'no chapter left out'); }
    finally { Object.assign(S, JSON.parse(keep)); bank = kb; }
  });

  /* ---------- v73: maths spaces, Paper check one-tap fixes ---------- */
  T('Maths: a space between numbers/letters is kept ([2x 3]), normal maths unchanged', () => {
    const txt = t => TeX.mathml(t).replace(/<[^>]+>/g, '');
    const sp = t => (TeX.mathml(t).match(/<mspace/g) || []).length;
    eq(sp('[2x 3]'), 1); eq(sp('[1 2 3]'), 2); eq(sp('2 x + 3'), 0); eq(sp('x^2 3'), 0, 'exponent stays'); eq(sp('\\frac 1 2'), 0); eq(txt('\\frac 1 2'), '12');
    ok(/[\s\u2000-\u200a]/.test(TeX.omml('[2x 3]').replace(/<[^>]+>/g, '')), 'Word keeps the space');
  });
  T('Paper check: repeats are replaced by new bank questions in one tap', () => {
    const keep = {bank, paper, S:JSON.stringify({cls:S.cls, chapters:S.chapters, setMode:S.setMode, pick:S.pick})};
    try {
      S.cls = 'X'; S.chapters = []; S.setMode = 'shuffle'; S.pick = 'random';
      const mk = (i, ch) => ({id:'fx' + i, cls:'X', sec:'A', ch, marks:1, diff:'Medium', q:`Question number ${i} about ${ch}?`, options:['1','2','3','4'], correct:0});
      bank = [mk(1,'Matrices'), mk(2,'Matrices'), mk(3,'Matrices'), mk(4,'Determinants'), mk(5,'Determinants')];
      const q1 = clone(bank[0]), dupe = {...clone(bank[0]), id:'pdf9'}, q4 = clone(bank[3]);
      paper = {sets:[{label:'Set A', sections:[{key:'A', marks:1, qs:[q1, q4, dupe]}]}]};
      const a = auditPaper(), it = a.R.find(x => /same question twice/.test(x.t)); ok(it && it.fix, 'fix offered');
      const r = it.fix.run(); eq(r.rep, 1); eq(r.gone, 0);
      const ids = paper.sets[0].sections[0].qs.map(q => q.id); eq(ids.length, 3); eq(new Set(ids.map(i => bank.find(b => b.id === i) ? i : 'x')).size, 3, 'all different');
      eq(auditPaper().R.some(x => /same question twice/.test(x.t)), false, 'no repeat left');
      bank = [mk(1,'Matrices')]; paper = {sets:[{label:'Set A', sections:[{key:'A', marks:1, qs:[clone(bank[0]), {...clone(bank[0]), id:'pdf2'}]}]}]};
      const r2 = auditPaper().R.find(x => x.fix && /twice/.test(x.t)).fix.run(); eq([r2.rep, r2.gone], [0, 1], 'nothing left in the bank: removed');
    } finally { bank = keep.bank; paper = keep.paper; Object.assign(S, JSON.parse(keep.S)); }
  });

  /* ---------- v74: statements on new lines, header spelling, repeats replaced when the paper is made ---------- */
  T('Statements (i) (ii) (iii) typed in one line go on new lines', () => {
    eq(listBreak('Which is true? (i) $AB = BA$ (ii) $A+B$ (iii) none (iv) all'), 'Which is true?\n(i) $AB = BA$\n(ii) $A+B$\n(iii) none\n(iv) all');
    eq(listBreak('Only (i) and (iii)'), 'Only (i) and (iii)', 'options-like text unchanged');
    eq(listBreak('Q\n(i) a\n(ii) b\n(iii) c'), 'Q\n(i) a\n(ii) b\n(iii) c', 'already on lines');
    eq(listBreak('If $f(iii)$ and (i) x (ii) y'), 'If $f(iii)$ and (i) x (ii) y', 'needs three, outside formulas');
  });
  T('Header spelling: typos found and corrected, right words left alone', () => {
    const keep = JSON.stringify({slogan:S.slogan, chName:S.chName, topics:S.topics, testName:S.testName, title:S.title});
    try { S.slogan = 'Before a Better Version of Your Eelf'; S.chName = 'Matrix and Determinats'; S.topics = 'Matrix and Determinats'; S.testName = 'CBSE Board 2026 - M1'; S.title = 'CBSE Board 2026 - M1';
      const sp = headSpell(); eq(sp.map(x => x.w + '>' + x.fix), ['Eelf>Self', 'Determinats>Determinants']);
      fixHeadSpell(sp); eq(S.slogan, 'Before a Better Version of Your Self'); eq(S.chName, 'Matrix and Determinants'); eq(S.topics, 'Matrix and Determinants'); eq(headSpell().length, 0);
    } finally { Object.assign(S, JSON.parse(keep)); }
  });


  /* ---------- v75: one-tap full board paper, maths font, question quality ---------- */
  T('Full board paper: 80 marks, CBSE sections and weightage, new questions on the next tap', () => {
    const keep = {bank, paper, S:JSON.stringify(S), papers:papers.length};
    try {
      const chs = CBSE_UNITS.X.flatMap(u => u[1]), M = {A:1, B:2, C:3, D:5, E:4}, B = []; let n = 0;
      for (const ch of chs) for (const sec of 'ABCDE') for (let i = 0; i < (sec === 'A' ? 8 : 5); i++){ n++;
        const q = {id:'fb' + n, cls:'X', ch, sec, marks:M[sec], diff:['Easy','Medium','Medium','Hard'][n % 4], q:`${ch} ${sec} question ${n}: solve $x + ${n} = 0$.`};
        if (sec === 'A'){ q.options = ['a' + n, 'b' + n, 'c' + n, 'd' + n]; q.correct = 0; } B.push(q); }
      bank = B; paper = null; S.fbLast = {};
      fullBoard('X');
      eq(S.preset, 'board'); eq(S.cls, 'X'); eq(paperMarks(), 80, '80 marks');
      eq(paper.sets[0].sections.map(x => x.key + x.qs.length).join(' '), 'A20 B5 C6 D4 E3');
      eq(paper.sets[0].sections.filter(x => x.key !== 'A').reduce((t, x) => t + x.qs.filter(q => q.alt && q.alt.q).length, 0), 6, 'OR choices in B, C, D');
      const got = {}; paper.sets[0].sections.forEach(x => x.qs.forEach(q => got[q.ch] = (got[q.ch] || 0) + x.marks));
      eq(chs.every(c => got[c] === S.weights.map[c]), true, 'marks per chapter = CBSE weightage');
      const first = paper.sets[0].sections.flatMap(x => x.qs.map(q => q.id));
      $('savedNote').textContent = 'Saved'; fullBoard('X');
      const second = paper.sets[0].sections.flatMap(x => x.qs.map(q => q.id));
      eq(second.filter(id => first.includes(id)).length, 0, 'second paper has new questions');
    } finally { bank = keep.bank; paper = keep.paper; Object.assign(S, JSON.parse(keep.S)); papers.length = keep.papers; $('savedNote').textContent = ''; }
  });
  T('Maths in the paper font: Word letters/numbers in the text font, signs in Cambria Math', () => {
    const w = TeX.omml('2x + 3', null, 'Arial');
    ok(/<m:nor\/><\/m:rPr><w:rPr><w:rFonts w:ascii="Arial"[^>]*\/><w:i\/>/.test(w), 'x italic in Arial');
    ok(/<w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"\/><\/w:rPr><m:t xml:space="preserve">\+<\/m:t>/.test(w), '+ stays a maths sign');
    eq(/m:nor/.test(TeX.omml('2x + 3')), false, 'no font given: plain Word maths');
    eq(/mathvariant="normal">sin</.test(TeX.mathml('\\sin x')), true, 'sin upright in PDF');
    const keep = [S.font, S.mathSame]; try { S.font = 'Cambria'; eq(mathFont(), ''); S.font = 'Arial'; eq(mathFont(), 'Arial'); S.mathSame = false; eq(mathFont(), ''); } finally { [S.font, S.mathSame] = keep; }
  });
  T('Question quality: separation of strong and weak students', () => {
    const qs = [{n:1, max:2}, {n:2, max:2}, {n:3, max:1}], r = {qs, marks:{}}, ids = [];
    for (let i = 0; i < 10; i++){ const id = 'qa' + i, a = (10 - i) / 10; ids.push(id); r.marks[id] = {q:[2, Math.round(2 * a), i >= 5 ? 1 : 0]}; }
    const st = qStats(r, ids); eq(st[0].D, 0); ok(st[1].D >= 0.4, 'Q2 separates'); ok(st[2].D < 0, 'Q3 reversed');
    eq(st.map(x => qVerdict(x).t), ['Too easy', 'Good question', 'Check this question']);
    eq(qStats({qs, marks:{a:{q:[1, 1, 1]}}}, ['a'])[0].D, null, 'fewer than 6 students: not worked out');
    eq([lvFromP(80), lvFromP(50), lvFromP(20)], ['Easy', 'Medium', 'Hard']);
  });


  /* ---------- v76: question bank only file ---------- */
  T('Question bank only file: questions only, opens with Restore', () => {
    const d = bankOnlyData();
    eq(Object.keys(d).sort(), ['app', 'bank', 'kind', 'saved', 'sum']); eq(d.bank.length, bank.length);
    eq(sumOf(d), d.sum, 'fingerprint'); eq(Valid.backup(JSON.parse(JSON.stringify(d))).ok, true, 'valid backup file'); eq(JSON.stringify(d).includes('"students"'), false);
    ok(/without a solution/.test(bankCountText([{cls:'X', q:'a'}, {cls:'X', q:'b', solution:'s'}])), 'count text');
    eq(bankCountText([{cls:'X', q:'a'}, {cls:'XII', q:'b', solution:'s'}]), '2 questions (Class X: 1, Class XII: 1); 1 without a solution');
  });


  /* ---------- v77: question bank update file ---------- */
  T('Update file: changes only matching questions, keeps teacher edits, archives repeats', () => {
    const keep = bank;
    try {
      bank = [{id:'u1', cls:'X', ch:'Polynomials', sec:'B', marks:1, q:'Find zeros of $x^2-1$.', answer:'1, -1'}, {id:'u2', cls:'X', ch:'Polynomials', sec:'A', q:'Copy', options:['1','2','3','4'], correct:0}, {id:'u3', cls:'X', ch:'Polynomials', sec:'B', q:'Teacher edited', solution:'mine'}];
      const j = {kind:'bank-update', updates:[{id:'u1', set:{marks:2, solution:'Steps'}, was:{marks:1, solution:''}}, {id:'u2', archive:true}, {id:'u3', set:{solution:'new'}, was:{solution:''}}, {id:'zz', set:{marks:3}}], bank:[{id:'n1', cls:'X', ch:'Polynomials', sec:'A', q:'New one', options:['a','b','c','d'], correct:1}]};
      const P = planBankUpdate(j);
      eq([P.plan.length, P.arch, P.stale, P.miss, P.add.length], [2, 1, 1, 1, 1]);
      eq(P.plan[0][1].marks, 2); eq(P.plan[0][1].solution, 'Steps'); eq(P.plan[1][1].st, 'archived'); eq(bank[0].marks, 1, 'nothing changed before the teacher says yes');
      P.plan.forEach(([q, c]) => { for (const k of Object.keys(q)) delete q[k]; Object.assign(q, c); });
      eq(planBankUpdate(j).done, 2, 'applying again: already done');
      eq(planBankUpdate({updates:[{id:'u1', set:{st:'x', id:'evil', __proto__:{}}}]}).plan.length, 0, 'only question fields can change');
    } finally { bank = keep; }
  });
  T('Update file with chapter notes: adds key points only where the teacher has none', () => {
    const keep = notes;
    try {
      notes = {'X|Polynomials':'My own point'};
      const P = planBankUpdate({kind:'bank-update', bank:[], notes:{'X|Polynomials':'File point', 'X|Real Numbers':'HCF $\\times$ LCM', 'bad key':'x', 'XII|Matrices':'', 'XI|Sets':5}});
      eq(P.nt.map(x => x[0]), ['X|Real Numbers'], 'only the empty chapter gets the note'); eq(P.ntKept, ['X|Polynomials'], 'teacher note kept');
      notes['X|Real Numbers'] = 'HCF $\\times$ LCM'; eq(planBankUpdate({notes:{'X|Real Numbers':'HCF $\\times$ LCM'}}).nt.length, 0, 'applying again: nothing new');
    } finally { notes = keep; }
  });
  T('Board pattern: Section A takes only MCQ / A–R questions', () => {
    const keep = {bank, p:S.preset, c:S.cls, ch:S.chapters};
    try { bank = [{id:'b1', cls:'X', ch:'Polynomials', sec:'A', q:'Fill ____'}, {id:'b2', cls:'X', ch:'Polynomials', sec:'A', q:'MCQ?', options:['1','2','3','4'], correct:0}]; S.cls = 'X'; S.chapters = [];
      S.preset = 'board'; eq(eligible('A').map(q => q.id), ['b2']); S.preset = 'class20'; eq(eligible('A').length, 2);
    } finally { bank = keep.bank; S.preset = keep.p; S.cls = keep.c; S.chapters = keep.ch; }
  });
  T('Answer check: “A is true but R is false” is not read as option (a)', () => {
    const q = {q:'Assertion (A): x. Reason (R): y.', options:['Both true, R explains A', 'Both true', 'A true R false', 'A false R true'], correct:2, answer:'A is true but R is false'};
    eq(qIssues(q).ans.length, 0);
  });

  return out;
})()
