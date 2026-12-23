'use strict';
const V = { load: 'var(--load)', reac: 'var(--reac)', mom: 'var(--mom)', int: 'var(--int)', ink: 'var(--ink)', mut: 'var(--mut)', teal: 'var(--teal)' };
// Πίνακας Β.1 και Β.3: Iz σε cm⁴, Wz σε cm³
const SEC = { 'IPE 160': [869, 109], 'IPE 180': [1317, 146], 'IPE 200': [1943, 194], 'IPE 220': [2772, 252], 'IPE 240': [3892, 324], 'IPE 270': [5790, 429], 'IPE 300': [8356, 557], 'IPE 330': [11770, 713], 'IPE 360': [16270, 904], 'IPE 400': [23130, 1156], 'IPE 500': [48200, 1928], 'HEB 200': [5696, 570], 'HEB 240': [11260, 938], 'HEB 300': [25170, 1678] };
const MAT = { steel: ['Χάλυβας, E = 200 GPa', 200], alu: ['Αλουμίνιο, E = 70 GPa', 70], wood: ['Ξύλο, E = 11 GPa', 11], conc: ['Σκυρόδεμα C25/30, E = 31 GPa', 31] };
const TYPES = { ss: 'Άρθρωση και κύλιση', fo: 'Πρόβολος, πάκτωση στο A', fr: 'Πάκτωση στο A, κύλιση στο B', ff: 'Αμφίπακτη' };
const P = (P, x, ang = 90) => ({ t: 'P', P, x, ang }), W = (w1, a, b, w2 = w1) => ({ t: 'w', w1, w2, a, b }), C = (C, x) => ({ t: 'C', C, x });
const base = { type: 'ss', L: 6, xa: 0, xb: 6, sec: 'IPE 240', mat: 'steel', b: 100, h: 240, cut: 2, loads: [] };
const presets = {
  proexon: { t: 'Προέχον άκρο', s: { ...base, L: 8, cut: 2.6, loads: [W(10, 0, 6), P(12, 8)] } },
  zevgos: { t: 'Φορτίο και ζεύγος', s: { ...base, cut: 4.5, loads: [W(8, 0, 3), C(18, 4.5)] } },
  velos: { t: 'Βέλος με δύο φορτία', s: { ...base, L: 8, xb: 8, sec: 'IPE 330', cut: 4, loads: [W(12, 2, 5), P(20, 6)] } },
  vrachionas: { t: 'Οριζόντια δύναμη', s: { ...base, L: 4, xb: 4, cut: 2.5, loads: [P(8, 2.5, 0), C(4, 2.5)] } },
  fterougio: { t: 'Πτέρυγα αεροσκάφους', s: { ...base, type: 'fo', L: 5, cut: 2.5, loads: [W(-6, 0, 5, 0)] } },
  anypsosi: { t: 'Ανύψωση δοκού', s: { ...base, L: 12, xa: 2.5, xb: 9.5, sec: 'rect', mat: 'conc', b: 400, h: 500, cut: 6, loads: [W(5, 0, 12)] } },
  pakt: { t: 'Πάκτωση και κύλιση', s: { ...base, type: 'fr', cut: 3, loads: [W(12, 0, 6)] } },
  amfipakti: { t: 'Αμφίπακτη δοκός', s: { ...base, type: 'ff', L: 5, xb: 5, sec: 'IPE 200', cut: 2, loads: [P(30, 2)] } }
};
const r2 = v => Math.round(v * 20) / 20;
function clean(s) {
  const o = { ...base, ...(s && typeof s === 'object' ? s : {}) };
  const L = r2(num(o.L, 1, 15, 6)), type = Object.hasOwn(TYPES, o.type) ? o.type : 'ss';
  let xa = type === 'ss' ? r2(num(o.xa, 0, L - .5, 0)) : 0, xb = type === 'ss' ? r2(num(o.xb, xa + .5, L, L)) : L;
  return {
    type, L, xa, xb, sec: Object.hasOwn(SEC, o.sec) || o.sec === 'rect' ? o.sec : 'IPE 240', mat: Object.hasOwn(MAT, o.mat) ? o.mat : 'steel',
    b: num(o.b, 20, 1000, 100), h: num(o.h, 20, 1500, 240), cut: r2(num(o.cut, 0, L, L / 2)),
    loads: (Array.isArray(o.loads) ? o.loads : []).slice(0, 6).map(q => {
      if (q?.t === 'P') return { t: 'P', P: num(q.P, -100, 100, 10), x: r2(num(q.x, 0, L, L / 2)), ang: num(q.ang, 0, 180, 90) };
      if (q?.t === 'C') return { t: 'C', C: num(q.C, -100, 100, 10), x: r2(num(q.x, 0, L, L / 2)) };
      if (q?.t === 'w') { const a = r2(num(q.a, 0, L - .1, 0)); return { t: 'w', w1: num(q.w1, -50, 50, 5), w2: num(q.w2, -50, 50, 5), a, b: r2(num(q.b, a + .1, L, L)) }; }
    }).filter(Boolean)
  };
}
const props = s => s.sec === 'rect' ? [s.b * s.h ** 3 / 12e4, s.b * s.h ** 2 / 6e3] : SEC[s.sec];
function solve(s) {
  const [Iz, Wz] = props(s), EI = MAT[s.mat][1] * Iz / 100;
  const fx = x => ({ x, kind: 'fixed' }), supports = { ss: [{ x: s.xa, kind: 'pin' }, { x: s.xb, kind: 'roller' }], fo: [fx(0)], fr: [fx(0), { x: s.L, kind: 'roller' }], ff: [fx(0), fx(s.L)] }[s.type];
  const r = mech.beam({ L: s.L, supports, loads: s.loads, EI }); r.sig = Math.abs(r.Mm.y) * 1e3 / Wz; return r;
}

const pic = new Pic($('#pic'), 'Δοκός με φορτία και διαγράμματα N, Q, M και βέλους');
let ghost = null, X = x => x, Xi = x => x;
function draw(s) {
  const r = solve(s), narrow = $('.fig').clientWidth < 560, big = !narrow && innerHeight > 800;
  const hs = narrow ? { b: 114, N: 44, Q: 58, M: 72, v: 44 } : big ? { b: 150, N: 88, Q: 124, M: 160, v: 96 } : { b: 128, N: 66, Q: 88, M: 112, v: 64 };
  const showN = r.hasN || ghost?.hasN, gap = narrow ? 13 : 20;
  const rows = [...(showN ? ['N'] : []), 'Q', 'M', 'v'];
  pic.begin(hs.b + rows.reduce((t, k) => t + hs[k] + gap, 0) + 6);
  const ml = narrow ? 44 : 62, mr = narrow ? 26 : 40, w = pic.W - ml - mr;
  X = x => ml + x / s.L * w; Xi = p => (p - ml) / w * s.L;
  const xc = X(s.cut), bot = pic.H - 10;
  pic.line(xc, 14, xc, bot, V.teal, 1.6, '5 4'); // τομή
  drawBeam(s, r, hs.b);
  let y = hs.b;
  for (const k of rows) { diagram(k, s, r, y + gap / 2, hs[k], narrow); y += hs[k] + gap; }
  pic.hit('cut', { x: xc - 15, y: hs.b, width: 30, height: y - hs.b, 'data-x': xc });
  drawHandles(s, r);
  const jump = k => { const a = r[k](s.cut, s.cut <= 0 ? 1 : -1), b = r[k](s.cut, s.cut >= s.L ? -1 : 1); return Math.abs(a - b) > 1e-6 ? `${f3(a)} | ${f3(b)}` : f3(b); };
  tiles([...(showN ? [['*N* στην τομή, kN', jump('N'), V.int]] : []), ['*Q* στην τομή, kN', jump('Q'), V.int], ['*M* στην τομή, kN·m', jump('M'), V.mom], ['*v* στην τομή, mm', f3(r.v(s.cut)), V.teal], ['Μέγιστη |*M*|, kN·m', f3(Math.abs(r.Mm.y)), V.mom], ['Μέγιστο |*v*|, mm', f3(Math.abs(r.vm.y)), V.teal], ['Μέγιστη |*σ*| κάμψης, MPa', f3(r.sig), V.reac]]);
  const say = $('#say'); say.replaceChildren();
  const up = r.reac.find(q => q.R < -1e-6 && q.kind === 'roller');
  if (!s.loads.length) rich(say, 'Η δοκός είναι αφόρτιστη. Πρόσθεσε μια δύναμη, ένα κατανεμημένο φορτίο ή ένα ζεύγος.');
  else {
    const two = s.cut > 0 && s.cut < s.L && ['N', 'Q', 'M'].some(k => Math.abs(r[k](s.cut, -1) - r[k](s.cut, 1)) > 1e-6);
    const nr = Math.abs(r.Mm.y) < 1e-6 ? 'Η δοκός δεν κάμπτεται.' : `Η μέγιστη |*M*| είναι στο *x* = ${f3(r.Mm.x)} m, όπου εφελκύεται η ${r.Mm.y > 0 ? 'κάτω' : 'πάνω'} ίνα.`;
    rich(say, nr + (r.vm.y ? ` Το μέγιστο βέλος είναι στο *x* = ${f3(r.vm.x)} m.` : '') + (up ? ' Η κύλιση στο B τραβά τη δοκό προς τα κάτω, άρα θέλει αγκύρωση.' : '') + (two ? ' Στην τομή υπάρχει άλμα, γι’ αυτό γράφονται δύο τιμές: αριστερά | δεξιά.' : '') + (r.sig > 235 && s.mat === 'steel' ? ' Η τάση ξεπερνά τη *σ*_Y_ = 235 MPa του S235, και οι τύποι δεν ισχύουν πια.' : ''));
  }
  for (const c of document.querySelectorAll('[data-w0]')) c.hidden = s.loads.length >= 6;
}
let yb = 0;
function drawBeam(s, r, H) {
  const p = pic, bh = 11; yb = H - 47;
  const maxP = Math.max(1, ...s.loads.filter(q => q.t === 'P').map(q => Math.abs(q.P))), maxw = Math.max(1, ...s.loads.filter(q => q.t === 'w').flatMap(q => [Math.abs(q.w1), Math.abs(q.w2)]));
  // κατανεμημένα πρώτα, κάτω από τις δυνάμεις
  for (const q of s.loads) if (q.t === 'w') {
    const a = X(q.a), b = X(q.b), k = 26 / maxw, up = q.w1 + q.w2 < 0, sd = up ? 1 : -1, e = yb + sd * (bh / 2 + 1), n = Math.max(2, Math.round((b - a) / 17));
    const yy = t => e + sd * Math.abs(q.w1 + (q.w2 - q.w1) * t) * k;
    p.path(`M${a} ${e}L${a} ${yy(0)}` + Array.from({ length: 12 }, (_, i) => `L${a + (b - a) * (i + 1) / 12} ${yy((i + 1) / 12)}`).join('') + `L${b} ${e}Z`, { fill: V.load, 'fill-opacity': .12, stroke: V.load, 'stroke-width': 1.2 });
    for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, val = q.w1 + (q.w2 - q.w1) * i / n; if (Math.abs(val) * k > 5) { const s2 = val < 0 ? 1 : -1; if (s2 === sd) p.arrow(x, yy(i / n), x, e, V.load, 1.2, 6); } }
    const lab = Math.abs(q.w1 - q.w2) < 1e-9 ? f3(Math.abs(q.w1)) : q.w1 * q.w2 >= 0 ? `${f3(Math.abs(q.w1))} έως ${f3(Math.abs(q.w2))}` : `${f3(q.w1)} έως ${f3(q.w2)}`;
    p.tag((a + b) / 2, up ? e + 43 : e - 32, lab + ' kN/m', { c: V.load });
  }
  p.e('rect', { x: X(0), y: yb - bh / 2, width: X(s.L) - X(0), height: bh, fill: 'url(#st)', stroke: '#35566e', 'stroke-width': 1 });
  for (const q of r.reac) support(q, s.L);
  for (const q of s.loads) {
    const x = X(q.x);
    if (q.t === 'P' && q.P) {
      const a = q.ang * Math.PI / 180, l = 24 + 20 * Math.abs(q.P) / maxP, g = Math.sign(q.P), ux = Math.cos(a) * g, uy = Math.sin(a) * g, y0 = yb - (Math.abs(uy) < .05 ? 0 : Math.sign(uy) * (bh / 2 + 1));
      if (Math.abs(uy) < .05) p.arrow(x, y0, x + ux * l, y0, V.load, 3); else p.arrow(x - ux * l, y0 - uy * l, x, y0, V.load, 2.6, 9);
      const flat = Math.abs(uy) < .05, tx = flat ? x + ux * l / 2 : x - ux * l, ty = flat ? yb + 25 : y0 - uy * l;
      const at = x > pic.W - 70 ? 'end' : x < 70 ? 'start' : 'middle';
      p.tag(tx, uy < -.05 ? ty + 14 : ty - 4, f3(Math.abs(q.P)) + ' kN', { c: V.load, a: at, force: true });
    }
    if (q.t === 'C' && q.C) {
      const R = 15, cw = q.C > 0, a0 = 150 * Math.PI / 180, a1 = 20 * Math.PI / 180, pt = a => [x + R * Math.cos(a), yb - R * Math.sin(a)];
      const [f, t] = cw ? [a0 + .6, a1 - .5] : [a1 - .6, a0 + .5], A = pt(f), B = pt(t);
      p.path(`M${A[0]} ${A[1]}A${R} ${R} 0 1 ${cw ? 1 : 0} ${B[0]} ${B[1]}`, { stroke: V.mom, 'stroke-width': 2.4 });
      const d = cw ? t - Math.PI / 2 : t + Math.PI / 2, ux = Math.cos(d), uy = -Math.sin(d);
      p.e('path', { fill: V.mom, d: `M${B[0] + ux * 8} ${B[1] + uy * 8}L${B[0] - uy * 5} ${B[1] + ux * 5}L${B[0] + uy * 5} ${B[1] - ux * 5}Z` });
      p.tag(x, yb - 22, f3(Math.abs(q.C)) + ' kN·m', { c: V.mom, a: x > pic.W - 70 ? 'end' : x < 70 ? 'start' : 'middle', force: true });
    }
  }
}
function support(q, L) {
  const p = pic, x = X(q.x), y = yb + 6, left = q.x < 1e-9, name = q === undefined ? '' : (lab.state.type === 'fo' ? 'A' : q.x === Math.min(...sup(lab.state)) ? 'A' : 'B');
  const o = { fill: 'var(--sup)', stroke: 'var(--supl)', 'stroke-width': 1.2 };
  let ry = y + 17;
  if (q.kind === 'fixed') {
    const d = left ? -9 : 0; p.e('rect', { x: x + d, y: yb - 20, width: 9, height: 40, ...o }); ry = yb + 21;
    if (Math.abs(q.M) > 1e-6) p.tag(left ? x - 12 : x + 12, yb - 48, f3(Math.abs(q.M)) + ' kN·m', { c: V.reac, a: left ? 'start' : 'end' });
  } else {
    if (q.kind === 'pin') p.e('path', { d: `M${x} ${y}L${x - 10} ${y + 14}H${x + 10}Z`, ...o }); else p.e('circle', { cx: x, cy: y + 7, r: 7, ...o });
    p.line(x - 14, y + 15, x + 14, y + 15, 'var(--supl)', 1.6);
  }
  p.text(x + (q.kind === 'fixed' ? (left ? -18 : 18) : -20), yb + 17, name, { b: 1 });
  if (Math.abs(q.R) > 1e-6) {
    q.R > 0 ? p.arrow(x, ry + 21, x, ry + 1, V.reac, 2.2, 7) : p.arrow(x, ry + 1, x, ry + 21, V.reac, 2.2, 7);
    const end = x > p.W - 80; p.tag(x + (end ? -7 : 7), ry + 16, f3(Math.abs(q.R)) + ' kN', { c: V.reac, a: end ? 'end' : 'start', force: true });
  }
  if (Math.abs(q.H) > 1e-6) {
    const sx = left ? x - (q.kind === 'fixed' ? 9 : 1) : x + 1; const len = 24, g = Math.sign(q.H), o2 = left ? -1 : 1;
    g === o2 ? p.arrow(sx, yb, sx + o2 * len, yb, V.reac, 2.2, 7) : p.arrow(sx + o2 * len, yb, sx, yb, V.reac, 2.2, 7);
    p.tag(sx + o2 * 4, yb - 9, f3(Math.abs(q.H)) + ' kN', { c: V.reac, a: left ? (x < 60 ? 'middle' : 'end') : 'middle' });
  }
}
const sup = s => ({ ss: [s.xa, s.xb], fo: [0], fr: [0, s.L], ff: [0, s.L] })[s.type];
function drawHandles(s, r) {
  if (s.type === 'ss') { for (const [k, x] of [['xa', s.xa], ['xb', s.xb]]) pic.hit(k, { x: X(x) - 20, y: yb + 4, width: 40, height: 40, 'data-x': X(x) }); }
  s.loads.forEach((q, i) => {
    if (q.t === 'w') pic.hit('w' + i, { x: X(q.a), y: yb - 38, width: X(q.b) - X(q.a), height: 42, 'data-x': X(q.a) });
  });
  s.loads.forEach((q, i) => {
    if (q.t === 'w') for (const e of ['a', 'b']) pic.hit(e + i, { x: X(q[e]) - (e === 'a' ? 8 : 14), y: yb - 38, width: 22, height: 42, 'data-x': X(q[e]) });
    else pic.hit('x' + i, { x: X(q.x) - 20, y: yb - 58, width: 40, height: 62, 'data-x': X(q.x) });
  });
}
function diagram(k, s, r, y0, H, narrow) {
  const p = pic, all = [r, ghost].filter(Boolean), dir = k === 'M' ? 1 : -1, c = k === 'M' ? V.mom : k === 'v' ? V.teal : V.int; // οθόνη: +1 προς τα κάτω
  const ex = q => k === 'v' ? [q.vm.y] : q.pts[k].map(t => t.y);
  let hi = 0, lo = 0; for (const q of all) for (const y of ex(q)) { hi = Math.max(hi, y * dir); lo = Math.min(lo, y * dir); }
  if (k === 'v') for (const q of all) for (let i = 0; i <= 60; i++) { const y = q.v(q.L * i / 60) * dir; hi = Math.max(hi, y); lo = Math.min(lo, y); }
  const span = hi - lo || 1, pad = 14, z = y0 + pad + (H - 2 * pad) * (hi - lo > 1e-9 ? -lo / span : .5), sc = (H - 2 * pad) / span, Y = v => z + v * dir * sc;
  const curve = q => {
    if (k === 'v') return 'M' + Array.from({ length: 121 }, (_, i) => { const x = q.L * i / 120; return `${X(x)} ${Y(q.v(x))}`; }).join('L');
    let d = `M${X(0)} ${z}`;
    for (let i = 0; i + 1 < q.cuts.length; i++) { const a = q.cuts[i], b = q.cuts[i + 1]; for (let j = 0; j <= 16; j++) { const x = a + (b - a) * j / 16; d += `L${X(x)} ${Y(q[k](x, j === 16 ? -1 : 1))}`; } }
    return d + `L${X(q.L)} ${z}`;
  };
  if (k !== 'v') {
    p.path(curve(r) + 'Z', { fill: c, 'fill-opacity': .13, stroke: 'none' });
    const n = Math.round((X(s.L) - X(0)) / 13);
    for (let i = 1; i < n; i++) { const x = s.L * i / n, v = r[k](x, 1); if (Math.abs(v * sc) > 2) p.line(X(x), z, X(x), Y(v), c, .7).setAttribute('opacity', .45); }
  }
  p.line(X(0), z, X(s.L) + 14, z, V.ink, 1.1, k === 'v' ? '4 3' : null);
  if (ghost && ghost.L <= s.L + 1e-9) p.path(curve(ghost), { stroke: V.mut, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' });
  p.path(curve(r), { stroke: c, 'stroke-width': 2.2, 'stroke-linejoin': 'round' });
  p.text(X(0) - (narrow ? 14 : 20), z - 1, `*${k}*`, { a: 'end', c }); p.text(X(0) - (narrow ? 6 : 8), z + 14, k === 'M' ? 'kN·m' : k === 'v' ? 'mm' : 'kN', { a: 'end', size: 11, c: V.mut });
  const pts = k === 'v' ? [{ x: r.vm.x, y: r.vm.y }] : r.pts[k];
  for (const t of pts.filter(t => Math.abs(t.y) > Math.max(1e-6, .015 * Math.max(...pts.map(q => Math.abs(q.y))))).sort((a, b) => Math.abs(b.y) - Math.abs(a.y))) {
    const down = t.y * dir > 0, x = X(t.x); p.tag(clamp(x, X(0) + 4, X(s.L) - 4), Y(t.y) + (down ? 13 : -4), f3(t.y), { c, a: t.x < s.L * .03 ? 'start' : t.x > s.L * .97 ? 'end' : 'middle' });
  }
  const cy = k === 'v' ? r.v(s.cut) : r[k](s.cut, s.cut >= s.L ? -1 : 1); p.e('circle', { cx: X(s.cut), cy: Y(cy), r: 3.6, fill: V.teal, stroke: 'var(--bg)', 'stroke-width': 1.2 });
}

const lab = new Lab({ name: 'dokos', state: presets.proexon.s, clean, draw, presets });
const S = k => ({ get: () => lab.state[k], set: v => { lab.state[k] = v; } });
lab.slider($('#under'), { label: 'Τομή στο *x*', unit: 'm', min: 0, max: () => lab.state.L, step: .05, color: 'var(--teal)', ...S('cut') });
const box = $('#controls'), loadsBox = h('div', { id: 'loads' });
box.append(h('h2', {}, 'Φορτία'), loadsBox);
const add = h('div', { class: 'chips', 'data-w0': '' });
for (const [t, mk] of [['+ Δύναμη', L => P(10, r2(L / 2))], ['+ Κατανεμημένο', L => W(5, 0, L)], ['+ Ζεύγος', L => C(10, r2(L / 2))]]) add.append(h('button', { onclick: () => { lab.state.loads.push(mk(lab.state.L)); build(); lab.update(); } }, t));
box.append(add, h('h2', {}, 'Δοκός'));
function build() {
  lab.drop(loadsBox); loadsBox.replaceChildren();
  lab.state.loads.forEach((q, i) => {
    const Q = () => lab.state.loads[i], G = k => ({ get: () => Q()?.[k] ?? 0, set: v => { Q()[k] = v; } }), L = () => lab.state.L, col = q.t === 'C' ? V.mom : V.load;
    const d = h('div', { class: 'load', style: `--k:${col}` }, h('h3', {}, { P: 'Δύναμη', w: 'Κατανεμημένο φορτίο', C: 'Ζεύγος' }[q.t], h('button', { 'aria-label': 'Αφαίρεση φορτίου', onclick: () => { lab.state.loads.splice(i, 1); build(); lab.update(); } }, 'Αφαίρεση')));
    loadsBox.append(d); const c = { color: col };
    if (q.t === 'P') { lab.slider(d, { label: 'Μέγεθος *P*, θετικό προς τα κάτω', unit: 'kN', min: -100, max: 100, step: .5, ...c, ...G('P') }); lab.slider(d, { label: 'Θέση', unit: 'm', min: 0, max: L, step: .05, ...c, ...G('x') }); lab.slider(d, { label: 'Γωνία με τον άξονα *x*', unit: '°', min: 0, max: 180, step: 5, ...c, ...G('ang') }); }
    if (q.t === 'C') { lab.slider(d, { label: 'Μέγεθος *C*, θετικό δεξιόστροφα', unit: 'kN·m', min: -100, max: 100, step: .5, ...c, ...G('C') }); lab.slider(d, { label: 'Θέση', unit: 'm', min: 0, max: L, step: .05, ...c, ...G('x') }); }
    if (q.t === 'w') {
      lab.slider(d, { label: '*w* αριστερά, θετικό προς τα κάτω', unit: 'kN/m', min: -50, max: 50, step: .5, ...c, get: () => Q()?.w1 ?? 0, set: v => { const o = Q(); if (Math.abs(o.w1 - o.w2) < 1e-9) o.w2 = v; o.w1 = v; } });
      lab.slider(d, { label: '*w* δεξιά', unit: 'kN/m', min: -50, max: 50, step: .5, ...c, ...G('w2') });
      lab.slider(d, { label: 'Αρχή', unit: 'm', min: 0, max: () => (Q()?.b ?? 1) - .1, step: .05, ...c, ...G('a') }); lab.slider(d, { label: 'Τέλος', unit: 'm', min: () => (Q()?.a ?? 0) + .1, max: L, step: .05, ...c, ...G('b') });
    }
  });
}
lab.onload = build;
const ss = () => lab.state.type === 'ss';
lab.select(box, { label: 'Στηρίξεις', options: Object.entries(TYPES), ...S('type') });
lab.slider(box, { label: 'Μήκος *L*', unit: 'm', min: 1, max: 15, step: .1, get: () => lab.state.L, set: v => { const s = lab.state, end = Math.abs(s.xb - s.L) < 1e-9; for (const q of s.loads) if (q.t === 'w' && Math.abs(q.b - s.L) < 1e-9) q.b = v; s.L = v; if (end) s.xb = v; } });
lab.slider(box, { label: 'Θέση της στήριξης A', unit: 'm', min: 0, max: () => lab.state.xb - .5, step: .05, show: ss, ...S('xa') });
lab.slider(box, { label: 'Θέση της στήριξης B', unit: 'm', min: () => lab.state.xa + .5, max: () => lab.state.L, step: .05, show: ss, ...S('xb') });
lab.select(box, { label: 'Διατομή', options: [...Object.keys(SEC).map(k => [k, k]), ['rect', 'Ορθογωνική b × h']], ...S('sec') });
const rc = () => lab.state.sec === 'rect';
lab.slider(box, { label: 'Πλάτος *b*', unit: 'mm', min: 20, max: 1000, step: 5, show: rc, ...S('b') });
lab.slider(box, { label: 'Ύψος *h*', unit: 'mm', min: 20, max: 1500, step: 5, show: rc, ...S('h') });
lab.select(box, { label: 'Υλικό', options: Object.entries(MAT).map(([k, v]) => [k, v[0]]), ...S('mat') });
const gb = h('button', { 'aria-pressed': 'false', onclick: () => { ghost = ghost ? null : solve(lab.state); gb.setAttribute('aria-pressed', !!ghost); gb.textContent = ghost ? 'Σβήσε τη σύγκριση' : 'Κράτα ως σύγκριση'; draw(lab.state); } }, 'Κράτα ως σύγκριση');
$('#acts').prepend(gb);
dragging($('#pic'), (id, x) => {
  const v = Xi(x), s = lab.state, i = +id.slice(1), q = s.loads[i];
  if (id === 'cut') s.cut = v; else if (id === 'xa') s.xa = Math.min(v, s.xb - .5); else if (id === 'xb') s.xb = v;
  else if (!q) return; else if (id[0] === 'x') q.x = v; else if (id[0] === 'a') q.a = Math.min(v, q.b - .1); else if (id[0] === 'b') q.b = v;
  else { const l = q.b - q.a; q.a = clamp(v, 0, s.L - l); q.b = q.a + l; }
  lab.update(id === 'cut' ? lab.cur : null);
});
lab.start();
