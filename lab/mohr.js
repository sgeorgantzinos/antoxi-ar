'use strict';
const V = { t: 'var(--reac)', c: 'var(--load)', s: 'var(--int)', ink: 'var(--ink)', mut: 'var(--mut)', m: 'var(--mom)' };
const presets = {
  strofi: { t: 'Στροφή 30°', s: { sx: 80, sy: -40, txy: 30, th: 30 } }, kyrios: { t: 'Κύριες τάσεις', s: { sx: -20, sy: 60, txy: 30, th: 71.565 } },
  arnitiki: { t: 'Αρνητική διάτμηση', s: { sx: 70, sy: 10, txy: -40, th: 20 } }, efelkysmos: { t: 'Απλός εφελκυσμός', s: { sx: 100, sy: 0, txy: 0, th: 30 } },
  diatmisi: { t: 'Καθαρή διάτμηση', s: { sx: 0, sy: 0, txy: 60, th: 0 } }, diaxonikos: { t: 'Ίσος διαξονικός', s: { sx: 80, sy: 80, txy: 0, th: 25, three: true } }
};
const clean = s => ({ sx: num(s?.sx, -200, 200, 80), sy: num(s?.sy, -200, 200, -40), txy: num(s?.txy, -200, 200, 30), th: num(s?.th, -90, 90, 30), three: !!s?.three });
const pic = new Pic($('#pic'), 'Στοιχείο με τάσεις και κύκλος Mohr');
let geo = null;
function draw(s) {
  const r = mech.plane(s); for (const k of ['sx1', 'sy1', 't1']) if (Math.abs(r[k]) < .02) r[k] = 0; // υπόλοιπο από στρογγυλεμένη γωνία
  const W0 = $('.fig').clientWidth, narrow = W0 < 560, H = narrow ? 262 : Math.min(460, innerHeight - 170);
  pic.begin(Math.max(250, H)); const p = pic, W = p.W;
  const we = narrow ? W * .4 : W * .4; element(s, r, we / 2, pic.H * .5, Math.min(we * (narrow ? .21 : .19), pic.H * .17), narrow);
  // κύκλος
  const x0 = we + 14, w = W - x0 - 8, pts = [r.s1, r.s2, 0], lo = Math.min(...pts), hi = Math.max(...pts), R = Math.max(r.R, s.three ? r.tabs : 0, 5);
  const sc = Math.min((w - (narrow ? 34 : 70)) / Math.max(hi - lo, 2 * r.R, 10), (pic.H - 70) / (2 * R)), mid = (Math.min(lo, r.sm - r.R) + Math.max(hi, r.sm + r.R)) / 2;
  const cx = v => x0 + w / 2 + (v - mid) * sc, cy = t => pic.H / 2 + t * sc, C = cx(r.sm), Rp = r.R * sc;
  geo = { cx: C, cy: cy(0), phiX: Math.atan2(-s.txy, (s.sx - s.sy) / 2) };
  p.arrow(x0 - 4, cy(0), x0 + w + 4, cy(0), V.ink, 1.1, 7); p.text(x0 + w + 2, cy(0) - 17, '*σ*', { a: 'end' });
  p.arrow(cx(0), 12, cx(0), pic.H - 6, V.ink, 1.1, 7); p.text(cx(0) + 8, pic.H - 6, '*τ*', { a: 'start' });
  if (s.three) for (const [a, b] of [[r.s1, 0], [0, r.s2]]) if (Math.abs(a - b) > 1e-6) p.e('circle', { cx: cx((a + b) / 2), cy: cy(0), r: Math.abs(a - b) / 2 * sc, fill: 'none', stroke: V.m, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' });
  p.e('circle', { cx: C, cy: cy(0), r: Math.max(Rp, 2.5), fill: V.t, 'fill-opacity': .09, stroke: V.t, 'stroke-width': 2.2 });
  p.line(cx(s.sx), cy(s.txy), cx(s.sy), cy(-s.txy), V.mut, 1.3, '5 4');
  p.line(cx(r.sx1), cy(r.t1), cx(r.sy1), cy(-r.t1), V.ink, 1.8);
  const dot = (x, y, c, q = 4) => p.e('circle', { cx: cx(x), cy: cy(y), r: q, fill: c, stroke: 'var(--bg)', 'stroke-width': 1.2 });
  if (r.R > 1e-6 && Math.abs(s.th) > .5) { // τόξο 2θ
    const q = Math.max(18, Rp * .34), a0 = geo.phiX, a1 = a0 + 2 * s.th * Math.PI / 180, P = a => [C + q * Math.cos(a), cy(0) - q * Math.sin(a)];
    p.path(`M${P(a0)}A${q} ${q} 0 ${Math.abs(s.th) > 90 ? 1 : 0} ${s.th > 0 ? 0 : 1} ${P(a1)}`, { stroke: V.m, 'stroke-width': 2 });
    const am = (a0 + a1) / 2; p.tag(C + (q + 15) * Math.cos(am), cy(0) - (q + 13) * Math.sin(am) + 4, '2*θ*', { c: V.m, force: true });
  }
  dot(s.sx, s.txy, V.mut); dot(s.sy, -s.txy, V.mut); dot(r.sm, 0, V.ink, 3); dot(r.s1, 0, V.t); dot(r.s2, 0, V.t);
  const lab1 = (x, y, t, o = {}) => { const a = Math.atan2(cy(y) - cy(0), cx(x) - C), out = 11; return p.tag(cx(x) + out * Math.cos(a), cy(y) + out * Math.sin(a) + 4 + (Math.sin(a) > .3 ? 5 : 0), t, { a: Math.cos(a) > .35 ? 'start' : Math.cos(a) < -.35 ? 'end' : 'middle', ...o }); };
  if (r.R > 1e-6) {
    if (Math.abs(s.th) > 4) lab1(s.sx, s.txy, '*X*', { c: V.mut }); if (Math.abs(s.th) > 4) lab1(s.sy, -s.txy, '*Y*', { c: V.mut });
    lab1(r.sx1, r.t1, '*X*′', { b: 1, force: true }); lab1(r.sy1, -r.t1, '*Y*′', { b: 1 });
    const e1 = { c: V.t, a: Math.abs(cx(r.s1) - cx(0)) < 6 ? 'start' : 'end' }, x1 = cx(r.s1) + (e1.a === 'start' ? 8 : -7), t1 = `*σ*_1_=${f3(r.s1)}`; p.tag(x1, cy(0) - 7, t1, e1) || p.tag(x1, cy(0) + 17, t1, e1); p.tag(cx(r.s2) + 7, cy(0) + 17, `*σ*_2_=${f3(r.s2)}`, { c: V.t, a: 'start' });
    p.tag(C + 6, cy(r.R) + 16, `*τ*_max_=${f3(r.R)}`, { c: V.s, a: 'middle' });
  } else p.tag(C + 8, cy(0) - 16, 'ο κύκλος γίνεται σημείο', { force: true, a: 'end' });
  p.e('circle', { cx: cx(r.sx1), cy: cy(r.t1), r: 8, fill: '#F2A541', stroke: V.ink, 'stroke-width': 1.6 });
  if (r.R > 1e-6) p.hit('X', { x: cx(r.sx1) - 26, y: cy(r.t1) - 26, width: 52, height: 52, 'data-x': cx(r.sx1), 'data-y': cy(r.t1) });
  tiles([['*σ*_x′_, MPa', f3(r.sx1), r.sx1 < 0 ? V.c : V.t], ['*σ*_y′_, MPa', f3(r.sy1), r.sy1 < 0 ? V.c : V.t], ['*τ*_x′y′_, MPa', f3(r.t1), V.s], ['*σ*_1_, MPa', f3(r.s1), V.t], ['*σ*_2_, MPa', f3(r.s2), V.t], ['*τ*_max_ στο επίπεδο, MPa', f3(r.R), V.s], ['Απόλυτη *τ*_abs_, MPa', f3(r.tabs), V.m]]);
  const say = $('#say'); say.replaceChildren();
  rich(say, r.tp === null ? 'Όλα τα επίπεδα που είναι κάθετα στο έλασμα έχουν την ίδια ορθή τάση και καθόλου διάτμηση.' : `Η *σ*_1_ δρα στη γωνία *θ*_p1_ = ${f3(r.tp)}° από τον άξονα *x*. ` + (Math.abs(r.t1) < Math.max(.12, r.R * .004) ? 'Τώρα το στοιχείο είναι στις κύριες διευθύνσεις, γι’ αυτό δεν έχει διάτμηση.' : `Έλεγχος: ${f3(r.sx1)} ${r.sy1 < 0 ? '−' : '+'} ${f3(Math.abs(r.sy1))} = ${f3(s.sx + s.sy)} MPa, όσο και πριν τη στροφή.`) + (r.tabs > r.R * 1.0001 ? ' Οι δύο κύριες τάσεις είναι ομόσημες, άρα η απόλυτα μέγιστη διατμητική τάση εμφανίζεται έξω από το επίπεδο.' : ''));
}
function element(s, r, x, y, a, narrow) {
  const p = pic, big = Math.max(Math.abs(r.s1), Math.abs(r.s2), 1), ang = s.th * Math.PI / 180;
  p.e('rect', { x: x - a, y: y - a, width: 2 * a, height: 2 * a, fill: 'none', stroke: V.mut, 'stroke-width': 1.2, 'stroke-dasharray': '4 4' });
  const u = (t, n) => [x + t * Math.cos(ang) - n * Math.sin(ang), y - t * Math.sin(ang) - n * Math.cos(ang)]; // τοπικά x′, y′ προς οθόνη
  p.path('M' + [[-a, -a], [a, -a], [a, a], [-a, a]].map(q => u(...q)).join('L') + 'Z', { fill: '#7fa9c4', 'fill-opacity': .4, stroke: V.ink, 'stroke-width': 1.6 });
  const L = v => a * (.3 + .5 * Math.abs(v) / big), arrow = (q, w, c) => p.arrow(...u(...q), ...u(...w), c, 2.4, 8);
  for (const g of [1, -1]) {
    for (const [v, f] of [[r.sx1, (t, n) => [t, n]], [r.sy1, (t, n) => [n, t]]]) if (Math.abs(v) > big * .004) { const i = g * (a + 5), o = g * (a + 5 + L(v)); v > 0 ? arrow(f(i, 0), f(o, 0), V.t) : arrow(f(o, 0), f(i, 0), V.c); }
    if (Math.abs(r.t1) > big * .004) { const k = Math.sign(r.t1) * g, d = g * (a - 6), e = a * .72; arrow([d, -k * e], [d, k * e], V.s); arrow([-k * e, d], [k * e, d], V.s); }
  }
  const far = v => a + 5 + L(v) + (narrow ? 13 : 17), put = (q, t, c) => { const z = u(...q); p.tag(clamp(z[0], 16, pic.W * .42), z[1] + 4, t, { c, force: true }); };
  if (Math.abs(r.sx1) > big * .004) put([far(r.sx1), 0], f3(r.sx1), r.sx1 < 0 ? V.c : V.t); if (Math.abs(r.sy1) > big * .004) put([0, far(r.sy1)], f3(r.sy1), r.sy1 < 0 ? V.c : V.t);
  const lx = u(a * .5, 0), ly = u(0, a * .5); p.line(x, y, ...lx, V.ink, 1.3); p.line(x, y, ...ly, V.ink, 1.3); const tx = u(a * .5 + 1, -9), ty = u(9, a * .5 - 2); p.text(tx[0], tx[1] + 4, '*x*′', { size: 12 }); p.text(ty[0], ty[1] + 4, '*y*′', { size: 12 });
  p.text(x, 16, `*θ* = ${f3(s.th)}°`, { c: V.m, b: 1 });
  p.text(x, pic.H - 6, 'τάσεις σε MPa', { c: V.mut, size: 12 });
}
const lab = new Lab({ name: 'mohr', state: presets.strofi.s, clean, draw, presets }), S = k => ({ get: () => lab.state[k], set: v => { lab.state[k] = v; } });
lab.slider($('#under'), { label: 'Γωνία *θ* του στοιχείου', unit: '°', min: -90, max: 90, step: .5, dec: 2, color: 'var(--mom)', ...S('th') });
const quick = h('div', { class: 'chips', style: 'margin-top:14px' }), th = f => () => { const r = mech.plane(lab.state); let t = f(r); if (t > 90) t -= 180; if (t <= -90) t += 180; lab.state.th = +t.toFixed(4); lab.update(); };
quick.append(h('button', { onclick: th(() => 0) }, 'Αρχική θέση'), h('button', { onclick: th(r => r.tp ?? 0) }, 'Κύριες τάσεις'), h('button', { onclick: th(r => (r.tp ?? 45) - 45) }, 'Μέγιστη διάτμηση'));
const box = $('#controls'); box.append(quick, h('h2', {}, 'Τάσεις στους άξονες x, y'));
lab.slider(box, { label: '*σ*_x_', unit: 'MPa', min: -200, max: 200, step: 1, ...S('sx') }); lab.slider(box, { label: '*σ*_y_', unit: 'MPa', min: -200, max: 200, step: 1, ...S('sy') }); lab.slider(box, { label: '*τ*_xy_', unit: 'MPa', min: -200, max: 200, step: 1, color: 'var(--int)', ...S('txy') });
lab.check(box, { label: 'Δείξε τους τρεις κύκλους, με *σ*_3_ = 0', ...S('three') });
dragging($('#pic'), (id, x, y) => { let t = (Math.atan2(geo.cy - y, x - geo.cx) - geo.phiX) * 90 / Math.PI; while (t > 90) t -= 180; while (t <= -90) t += 180; lab.state.th = Math.round(t * 2) / 2; lab.update(); });
lab.start();
