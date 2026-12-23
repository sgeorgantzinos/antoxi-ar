'use strict';
// Περιστρεφόμενη κάμψη προβόλου, L = 70 mm, d = 6 mm. Έξι δοκίμια της άσκησης του εργαστηρίου.
const L = 70, R = 3, N0 = [45e3, 240e3, 8e5, 1.5e6, 2.7e6, 7.8e6], P0 = [67.5, 63.4, 58.4, 54.2, 53.5, 51.2], LIM = 1e7, Su = 290;
const base = { i: 0, P: 60, p: 0, fit: false, am: '' }, presets = { chalyvas: { t: 'Μαλακός χάλυβας, έξι δοκίμια', s: base } };
const clean = s => { const o = { ...base, ...(s && typeof s === 'object' ? s : {}) }; return { i: Math.round(num(+o.i, 0, 6, 0)), P: num(o.P, 45, 75, 60), p: num(o.p, 0, 1, 0), fit: !!o.fit, am: cleanId(o.am) }; };
const sg = P => 4 * P * L / (Math.PI * R ** 3), lg = Math.log10, r3 = v => +v.toPrecision(3);
const set = am => N0.map((n, i) => ({ P: am ? +(P0[i] * (1 + .05 * vary(am, 1) + .006 * vary(am, 20 + i))).toFixed(1) : P0[i], N: am ? r3(n * 10 ** (.08 * vary(am, 30 + i))) : n }));
function lsq(pts) { const n = pts.length, x = pts.map(q => lg(q.N)), y = pts.map(q => lg(sg(q.P))), a = x.reduce((s, v) => s + v, 0) / n, b = y.reduce((s, v) => s + v, 0) / n, m = x.reduce((s, v, i) => s + (v - a) * (y[i] - b), 0) / x.reduce((s, v) => s + (v - a) ** 2, 0); return { b: m, C: b - m * a }; }
const life = (P, am) => { const f = lsq(set(am)); return r3(10 ** ((lg(sg(P)) - f.C) / f.b)); };
const cur = s => s.i < 6 ? set(s.am)[s.i] : (n => ({ P: s.P, N: Math.min(n, LIM), run: n > LIM }))(life(s.P, s.am));
const sup = n => [...String(n)].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''), sci = n => { if (n < 1e4) return f3(Math.round(n), 4); const e = Math.floor(lg(n)); return `${f3(n / 10 ** e)}·10${sup(e)}`; };
const pic = new Pic($('#pic'), 'Μηχανή περιστρεφόμενης κάμψης και καμπύλη S–N'); let done = [], last = null;
function draw(s) {
  if (last !== s.am) { done = []; last = s.am; } const q = cur(s), end = s.p >= 1, N = s.p <= 0 ? 0 : q.N ** s.p, S = sg(q.P), id = s.i < 6 ? s.i : 'x' + s.P;
  if (end && !done.some(d => d.id === id)) done.push({ ...q, id });
  const nar = $('.fig').clientWidth < 560, H = nar ? 450 : clamp(innerHeight - 250, 400, 520), h1 = nar ? 168 : 180; pic.begin(H); const p = pic, W = p.W;
  // μηχανή
  const y = 72, xf = nar ? 88 : 150, Lp = Math.min(W - xf - (nar ? 60 : 230), 250), xe = xf + Lp, broken = end && !q.run, def = 9 * S / 230, st = STEEL, ph = N * .37 % (2 * Math.PI);
  p.e('rect', { x: 8, y: y - 32, width: xf - 40, height: 64, rx: 5, ...SOFT }); p.text(8 + (xf - 40) / 2, y + 4, xf < 100 ? 'M' : 'κινητήρας', { size: 12 }); p.e('rect', { x: xf - 32, y: y - 9, width: 14, height: 18, ...st }); p.e('rect', { x: xf - 20, y: y - 20, width: 22, height: 40, rx: 2, ...st });
  const bar = (a, b, dy, rot) => { let u = '', l = ''; for (let j = 0; j <= 16; j++) { const z = a + (b - a) * j / 16, x = xf + z * Lp, v = y - def * z * z * (3 - z) / 2 + dy + rot * (z - a) * Lp; u += `${j ? 'L' : 'M'}${x.toFixed(1)} ${(v - 9).toFixed(1)}`; l = `L${x.toFixed(1)} ${(v + 9).toFixed(1)}` + l; } p.path(u + l + 'Z', st); };
  if (broken) { bar(0, .03, 0, 0); bar(.08, 1, 6, .12); } else { bar(0, 1, 0, 0); if (N > 0) p.line(xf, y + 7 * Math.sin(ph), xe, y - def + 7 * Math.sin(ph), '#173448', 1.4); }
  const ye = broken ? y + 34 : y - def; p.e('rect', { x: xe - 9, y: ye - 17, width: 18, height: 34, rx: 3, ...SOFT }); p.arrow(xe, ye + 60, xe, ye + 20, RED, 2.6); p.text(xe - 14, ye + 50, `*P* = ${trim(q.P)} N`, { a: 'end', c: RED, size: 13 });
  p.text((xf + xe) / 2, y - 26, `*L* = ${L} mm, ∅ ${2 * R} mm`, { size: 12, c: MUT }); p.text(8, 18, `${sci(N)} κύκλοι`, { a: 'start', b: true, c: GRN, size: 17 });
  if (!nar) { const cx = W - 52, cy = 80, r = 34; p.text(cx, 22, broken ? 'επιφάνεια θραύσης' : 'διατομή', { size: 12, c: MUT }); if (broken) face(p, cx, cy, r, S); else { p.e('circle', { cx, cy, r, ...st }); const a = ph; p.e('circle', { cx: cx + r * .82 * Math.cos(a), cy: cy + r * .82 * Math.sin(a), r: 4.5, fill: RED }); p.text(cx, cy + r + 17, `*σ* = ${N ? f3(-S * Math.sin(-a)) : 0} MPa`, { size: 12, c: RED }); } }
  // S–N
  const ax = new Axes(p, { x: nar ? 42 : 56, y: h1 + 26, w: W - (nar ? 58 : 76), h: H - h1 - 26 - 42, xn: 4, xm: 7.3, yn: 140, ym: 260, xl: '*N*_f_, κύκλοι', yl: '*σ*_a_, MPa', fx: v => Number.isInteger(+v.toFixed(3)) ? '10' + sup(Math.round(v)) : '' });
  if (N >= 1e4) { p.line(ax.X(4), ax.Y(S), ax.X(lg(N)), ax.Y(S), GRN, 2); }
  if (s.fit && done.filter(d => !d.run).length > 1) { const f = lsq(done.filter(d => !d.run)), xs = [], ys = []; for (let v = 4; v <= 7.3; v += .05) { const t = 10 ** (f.C + f.b * v); if (t < 260 && t > 140) { xs.push(v); ys.push(t); } } ax.curve(xs, ys, 0, xs.length - 1, PUR, 2, '7 4'); }
  for (const d of done) { ax.dot(lg(d.N), sg(d.P), d.id === id ? RED : BLUE, 6); if (d.run) p.arrow(ax.X(lg(d.N)) + 7, ax.Y(sg(d.P)), ax.X(lg(d.N)) + 24, ax.Y(sg(d.P)), BLUE); }
  const min = N / 1500; tiles([['Φορτίο *P*, N', trim(q.P), RED], ['Κύκλοι *N*', sci(N), GRN], ['Χρόνος με 1500 στρ./λεπτό', min < 90 ? f3(min) + ' λεπτά' : min < 2880 ? f3(min / 60) + ' ώρες' : f3(min / 1440) + ' ημέρες', MUT], ['Δοκίμια που έγιναν', String(done.length), BLUE]]);
  const say = $('#say'); say.replaceChildren(); rich(say, !end ? (N ? 'Κάθε σημείο της επιφάνειας περνά από εφελκυσμό σε θλίψη μία φορά σε κάθε στροφή. Η μέτρηση των κύκλων επιταχύνεται.' : 'Διάλεξε δοκίμιο και ξεκίνα τη μηχανή. Η φορά του *P* μένει σταθερή, ενώ το δοκίμιο γυρίζει.') : q.run ? 'Δεν έσπασε ως τους 10⁷ κύκλους και η δοκιμή σταμάτησε. Το βέλος στο διάγραμμα δείχνει ότι η ζωή είναι μεγαλύτερη.' : done.length < 6 ? `Έσπασε στους ${sci(q.N)} κύκλους, στη θέση της πάκτωσης όπου η ροπή είναι μέγιστη. Συνέχισε με το επόμενο δοκίμιο.` : 'Έχεις αρκετά σημεία. Χάραξε την ευθεία και βρες τα *b* και *C*.'); sheet.sync(s.am);
}
// γραμμές αναμονής και τελική θραύση: όσο μεγαλύτερη η τάση, τόσο μεγαλύτερη η τελική περιοχή
function face(p, x, y, r, S) {
  const f = clamp((S - 150) / 110, .15, .8), id = 'cl', yy = y + r - 2 * r * (1 - f * .75); p.e('clipPath', { id }).append(p.e('circle', { cx: x, cy: y, r })); const g = p.e('g', { 'clip-path': `url(#${id})` });
  p.e('rect', { x: x - r, y: y - r, width: 2 * r, height: 2 * r, fill: '#8e9da6' }, g); p.e('circle', { cx: x, cy: y + r, r: y + r - yy, fill: '#d5e2ea' }, g); for (let k = 1; k < 6; k++) p.e('circle', { cx: x, cy: y + r, r: (y + r - yy) * k / 5.4, fill: 'none', stroke: '#6b8290', 'stroke-width': 1 }, g); p.e('circle', { cx: x, cy: y, r, fill: 'none', stroke: INK });
}
const rows = () => {
  const s = lab.state, D = set(s.am), f = lsq(D), c = D.slice(1).map((q, i) => lg(sg(q.P) / sg(D[i].P)) / lg(q.N / D[i].N)), mb = c.reduce((a, v) => a + v, 0) / 5, mC = D.slice(1).reduce((a, q, i) => a + lg(sg(q.P)) - c[i] * lg(q.N), 0) / 5;
  const b = [f.b, mb].sort((x, y) => x - y), C = [f.C, mC].sort((x, y) => x - y), S6 = [10 ** (f.C + 6 * f.b), 10 ** (mC + 6 * mb)].sort((x, y) => x - y), ln = '*σ*_a_ = 4*PL*/(π*R*³), αφού *M* = *PL* στην πάκτωση και *W* = π*R*³/4.';
  return [{ l: '*σ*_a_ στο δοκίμιο 1', u: 'MPa', v: sg(D[0].P), how: ln }, { l: '*σ*_a_ στο δοκίμιο 6', u: 'MPa', v: sg(D[5].P), how: ln }, { l: 'Κλίση *b* της ευθείας log *σ*_a_ με log *N*', lo: b[0] * 1.08, hi: b[1] * .92, how: 'Ελάχιστα τετράγωνα σε όλα τα σημεία, ή ο μέσος όρος των διαδοχικών κλίσεων.' }, { l: 'Σταθερά *C* της ευθείας', lo: C[0] * .985, hi: C[1] * 1.015, how: '*C* = log *σ*_a_ − *b* log *N*, με δεκαδικούς λογαρίθμους και τάση σε MPa.' }, { l: '*σ*_a_ για 10⁶ κύκλους', u: 'MPa', lo: S6[0] * .98, hi: S6[1] * 1.02, how: 'Βάλε *N* = 10⁶ στην ευθεία.' }, { l: `Λόγος ως προς *σ*_u_ = ${Su} MPa`, lo: S6[0] * .98 / Su, hi: S6[1] * 1.02 / Su, how: 'Διαίρεσε την προηγούμενη τάση με τη *σ*_u_.' }, { l: 'Εκθέτης *m* της καμπύλης S–N', lo: 1 / -b[0] * .92, hi: 1 / -b[1] * 1.08, how: '*m* = −1/*b*.' }];
};
const lab = new Lab({ name: 'kopwsi', state: base, clean, draw, presets, keep: () => 'chalyvas' });
const sheet = new Sheet($('#sheet'), lab, { file: 'kopwsi', cols: ['Δοκίμιο', '*P*, N', '*N*_f_, κύκλοι'], empty: 'Σπάσε και τα έξι δοκίμια και κατέγραψε φορτίο και κύκλους για το καθένα.', rows, now: () => { const s = lab.state, q = cur(s); return s.p < 1 ? null : [s.i < 6 ? String(s.i + 1) : 'δικό μου', q.P, (q.run ? '> ' : '') + f3(q.N)]; }, all: () => set(lab.state.am).map((q, i) => [i + 1, q.P, q.N]) });
const play = h('button', {}), pl = player(lab, play, { secs: 5, start: 'Ξεκίνα τη μηχανή', stop: 'Σταμάτα' });
$('#under').append(h('div', { class: 'play' }, play, h('button', { onclick: () => { pl.stop(); lab.state.i = (lab.state.i + 1) % 6; lab.state.p = 0; lab.update(); } }, 'Επόμενο δοκίμιο')));
const box = $('#controls'); lab.select(box, { label: 'Δοκίμιο', options: [...P0.map((_, i) => [i, `Δοκίμιο ${i + 1}`]), [6, 'Δικό μου φορτίο']], get: () => lab.state.i, set: v => { pl.stop(); lab.state.i = +v; lab.state.p = 0; } });
lab.slider(box, { label: 'Φορτίο *P*', unit: 'N', min: 45, max: 75, step: .5, color: RED, show: () => lab.state.i === 6, get: () => lab.state.P, set: v => { pl.stop(); lab.state.P = v; lab.state.p = 0; } });
lab.check(box, { label: 'Ευθεία ελαχίστων τετραγώνων', get: () => lab.state.fit, set: v => { lab.state.fit = v; } });
lab.start();
