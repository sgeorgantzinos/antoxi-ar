'use strict';
const V = { t: 'var(--reac)', c: 'var(--load)', s: 'var(--int)', ink: 'var(--ink)', mut: 'var(--mut)', m: 'var(--mom)', teal: 'var(--teal)' };
const KIND = { rect: 'Ορθογώνιο', I: 'Διπλό Τ', T: 'Ταυ', box: 'Κιβώτιο', circ: 'Κύκλος', tube: 'Σωλήνας' };
const base = { k: 'rect', b: 100, h: 250, tw: 40, tf: 40, t: 10, d: 150, flip: false, M: 15, N: 0, Q: 0, y: 0 };
const presets = {
  orthogonio: { t: 'Ξύλινη δοκός', s: { ...base, M: 15.19, Q: 0, y: .8 } }, taf: { t: 'Χυτοσίδηρος, Τ', s: { ...base, k: 'T', b: 160, h: 200, M: 12.4, y: 0 } },
  sanida: { t: 'Διάτμηση σε ορθογώνιο', s: { ...base, b: 120, h: 240, M: 0, Q: 12, y: .75 } },
  kollisi: { t: 'Κολλημένο Τ', s: { ...base, k: 'T', b: 200, h: 200, M: 0, Q: 8, y: .8 } }, diplotaf: { t: 'IPE 300, διάτμηση', s: { ...base, k: 'I', b: 150, h: 300, tw: 7.1, tf: 10.7, M: 60, Q: 180, y: .5 } }
};
function clean(s) {
  const o = { ...base, ...(s && typeof s === 'object' ? s : {}) }, k = Object.hasOwn(KIND, o.k) ? o.k : 'rect';
  const b = num(o.b, 10, 600, 100), h = num(o.h, 10, 800, 250), d = num(o.d, 10, 600, 150);
  return { k, b, h, d, tw: num(o.tw, 1, 300, 40), tf: num(o.tf, 1, 300, 40), t: num(o.t, 1, 250, 10), flip: !!o.flip, M: num(o.M, -500, 500, 15), N: num(o.N, -2000, 2000, 0), Q: num(o.Q, -500, 500, 0), y: num(o.y, 0, 1, 0) };
}
// όσα πάχη δεν χωρούν στο σχήμα περιορίζονται μόνο στον υπολογισμό, ώστε να επιστρέφουν όταν χωρέσουν
const eff = s => ({ ...s, tw: Math.min(s.tw, s.b), tf: Math.min(s.tf, s.k === 'I' ? s.h * .49 : s.h * .95), t: Math.min(s.t, s.k === 'tube' ? s.d * .49 : Math.min(s.b, s.h) * .49) });
const pic = new Pic($('#pic'), 'Διατομή με διαγράμματα ορθής και διατμητικής τάσης');
let ghost = null, G = null;
const calc = s => { const e = eff(s), q = mech.section(e); return { s: e, q }; };
function draw(s) {
  const { s: e, q } = calc(s), narrow = $('.fig').clientWidth < 560, H = narrow ? 270 : clamp(innerHeight - 210, 340, 480); pic.begin(H);
  const p = pic, W = p.W, showT = Math.abs(s.Q) > 1e-9, ws = W * (narrow ? .36 : .38), wd = (W - ws) / (showT ? 2 : 1), hh = H - 74, all = [q, ghost?.q].filter(Boolean);
  const sc = Math.min(hh / Math.max(...all.map(x => x.h)), (ws - 26) / Math.max(...all.map(x => x.bmax))), y0 = 40 + hh / 2, top = y0 - q.h * sc / 2, Y = y => top + (q.ct - y) * sc, X = ws / 2;
  G = { inv: v => clamp((q.ct - (v - top) / sc + q.cb) / q.h, 0, 1) };
  const yp = s.y * q.h - q.cb;
  // διατομή
  const fill = { fill: '#7fa9c4', 'fill-opacity': .5, stroke: V.ink, 'stroke-width': 1.5, 'fill-rule': 'evenodd' };
  const shape = (g, yy) => g.q.R ? ring(X, yy(0), g.q.R * sc, g.q.r * sc) : outline(g.s, g.q, X, yy, sc);
  p.path(shape({ s: e, q }, Y), fill);
  p.text(X, H - 8, dims(e), { c: V.mut, size: 12 }); p.text(X, 16, 'διατομή, mm', { c: V.mut, size: 12 });
  // σ
  const st = q.sig(q.ct, s.M, s.N), sb = q.sig(-q.cb, s.M, s.N), gs = ghost ? [ghost.q.sig(ghost.q.ct, s.M, s.N), ghost.q.sig(-ghost.q.cb, s.M, s.N)] : [], ms = Math.max(Math.abs(st), Math.abs(sb), ...gs.map(Math.abs), 1e-9);
  const sx = ws + wd / 2, ks = (wd / 2 - (narrow ? 12 : 34)) / ms, tY = Y(q.ct), bY = Y(-q.cb);
  p.text(sx, 16, '*σ*, MPa', { c: V.ink });
  const y00 = Math.abs(s.M) > 1e-9 ? s.N * 1e3 * q.Iz / (q.A * s.M * 1e6) : null; // σ = 0
  const parts = y00 !== null && y00 > -q.cb && y00 < q.ct ? [[-q.cb, y00], [y00, q.ct]] : [[-q.cb, q.ct]];
  for (const [a, b] of parts) { const sa = q.sig(a, s.M, s.N), sb2 = q.sig(b, s.M, s.N), c = sa + sb2 < 0 ? V.c : V.t; if (Math.abs(sa) + Math.abs(sb2) < 1e-9) continue; p.path(`M${sx} ${Y(a)}L${sx + sa * ks} ${Y(a)}L${sx + sb2 * ks} ${Y(b)}L${sx} ${Y(b)}Z`, { fill: c, 'fill-opacity': .14, stroke: c, 'stroke-width': 2 });
    const n = Math.max(2, Math.round((Y(a) - Y(b)) / 15)); for (let i = 1; i < n; i++) { const y = a + (b - a) * i / n, v = q.sig(y, s.M, s.N) * ks; if (Math.abs(v) > 7) v > 0 ? p.arrow(sx, Y(y), sx + v, Y(y), c, 1, 5) : p.arrow(sx + v, Y(y), sx, Y(y), c, 1, 5); } }
  p.line(sx, tY - 6, sx, bY + 6, V.ink, 1.3);
  if (ghost) { const gt = y0 - ghost.q.h * sc / 2, gb = y0 + ghost.q.h * sc / 2; p.path(`M${sx} ${gb}L${sx + gs[1] * ks} ${gb}L${sx + gs[0] * ks} ${gt}L${sx} ${gt}`, { stroke: V.mut, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }); p.path(shape(ghost, y => gt + (ghost.q.ct - y) * sc), { stroke: V.mut, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }); }
  p.tag(clamp(sx + st * ks, ws + 24, W - 24), tY - 5, f3(st), { c: st < 0 ? V.c : V.t, force: true }); p.tag(clamp(sx + sb * ks, ws + 24, W - 24), bY + 15, f3(sb), { c: sb < 0 ? V.c : V.t, force: true });
  // τ
  if (showT) {
    const tx = ws + wd + (narrow ? 14 : 30), n = 160, ys = [], g = Math.sign(s.Q);
    for (let i = 0; i + 1 < q.edges.length; i++) for (let j = 0; j <= n / 4; j++) { const y = q.edges[i] + (q.edges[i + 1] - q.edges[i]) * j / (n / 4); ys.push([y, g * q.tau(y, s.Q, j === n / 4 ? -1 : 1)]); }
    const mt = Math.max(...ys.map(t => t[1]), 1e-9), kt = (wd - (narrow ? 34 : 90)) / mt, tm = ys.reduce((a, b) => b[1] > a[1] ? b : a), at0 = q.tau(0, Math.abs(s.Q));
    p.path(`M${tx} ${Y(ys[0][0])}` + ys.map(t => `L${tx + t[1] * kt} ${Y(t[0])}`).join('') + `L${tx} ${Y(q.ct)}Z`, { fill: V.s, 'fill-opacity': .14, stroke: V.s, 'stroke-width': 2 });
    p.line(tx, tY - 6, tx, bY + 6, V.ink, 1.3); p.text(tx + (wd - 40) / 2, 16, '|*τ*|, MPa', {});
    const v = at0 >= tm[1] * .999 ? [0, at0] : tm; p.tag(Math.min(tx + v[1] * kt, W - 4), Y(v[0]) + (Math.abs(Y(v[0]) - 11 - Y(yp)) < 13 && yp > v[0] ? 17 : -7), f3(v[1]), { c: V.s, a: 'end', force: true });
  }
  // άξονας κέντρου βάρους, σημείο μηδενισμού και ίνα ανάγνωσης
  p.line(4, Y(0), W - 4, Y(0), V.ink, 1.1, '9 3 2 3');
  const off = y00 !== null && Math.abs(y00) > q.h * .004 && y00 > -q.cb && y00 < q.ct;
  p.tag(6, Y(0) - 4, off ? 'Κ.Β.' : 'Ο.Α.', { a: 'start', size: 12, force: true });
  if (off) { p.line(4, Y(y00), sx + 14, Y(y00), V.m, 1.4, '5 3'); p.tag(6, Y(y00) + (y00 > 0 ? -4 : 14), 'Ο.Α.', { a: 'start', c: V.m, size: 12, force: true }); }
  p.line(8, Y(yp), W - 6, Y(yp), V.teal, 1.6); p.e('circle', { cx: ws, cy: Y(yp), r: 7, fill: V.teal, stroke: 'var(--bg)', 'stroke-width': 1.5 }); p.hit('y', { x: 0, y: Y(yp) - 16, width: W, height: 32, 'data-y': Y(yp) });
  const inner = q.edges.slice(1, -1).find(v => Math.abs(v - yp) < 1e-4 * q.h), tv = inner !== undefined ? [q.tau(inner, s.Q, 1), q.tau(inner, s.Q, -1)] : [q.tau(yp, s.Q, yp > 0 ? -1 : 1)];
  tiles([['*σ* στην ίνα, MPa', f3(q.sig(yp, s.M, s.N)), V.teal], ...(showT ? [['*τ* στην ίνα, MPa', tv.length > 1 && Math.abs(tv[0] - tv[1]) > 1e-9 ? `${f3(Math.abs(tv[0]))} | ${f3(Math.abs(tv[1]))}` : f3(Math.abs(tv[0])), V.teal]] : []), ['Μέγιστη |*σ*|, MPa', f3(Math.max(Math.abs(st), Math.abs(sb))), Math.abs(st) > Math.abs(sb) ? (st < 0 ? V.c : V.t) : (sb < 0 ? V.c : V.t)], ['*I*_z_, 10⁶ mm⁴', f3(q.Iz / 1e6)], ['*W*_z_, 10³ mm³', f3(q.W / 1e3)], ['*A*, mm²', f3(q.A)], ['Αξιοποίηση *W*_z_/(*A h*)', f3(q.W / (q.A * q.h), 2)]]);
  const say = $('#say'); say.replaceChildren(); const sym = Math.abs(q.ct - q.cb) < 1e-6;
  let m = `Η ίνα ανάγνωσης είναι στο *y* = ${f3(yp)} mm από το κέντρο βάρους. `;
  if (ghost) { const a = Math.max(Math.abs(st), Math.abs(sb)), b = Math.max(...gs.map(Math.abs)); m += `Σε σχέση με τη διακεκομμένη: υλικό ${pct(q.A / ghost.q.A)}, *W*_z_ ${pct(q.W / ghost.q.W)}${b > 1e-9 ? `, μέγιστη τάση ${pct(a / b)}` : ''}. `; }
  else if (!sym) m += `Το κέντρο βάρους απέχει ${f3(q.cb)} mm από την κάτω όψη και ${f3(q.ct)} από την επάνω, γι’ αυτό οι ακραίες τάσεις δεν είναι ίσες. `;
  if (y00 !== null && s.N && !off && Math.abs(y00) > q.h * .004) m += `Όλη η διατομή ${s.N < 0 ? 'θλίβεται' : 'εφελκύεται'}. `;
  if (showT && s.k === 'tube') m += 'Στον σωλήνα ο τύπος *τ* = *QS*/(*I b*) είναι ακριβής μόνο στον άξονα του κέντρου βάρους. ';
  if (tv.length > 1 && showT) m += 'Στην ένωση αλλάζει το πλάτος, άρα η *τ* έχει δύο τιμές: επάνω | κάτω. ';
  rich(say, m);
}
const pct = r => { const d = Math.round((r - 1) * 100); return d === 0 ? 'ίδιο' : (d > 0 ? '+' : '−') + Math.abs(d) + ' %'; };
const ring = (x, y, R, r) => { const c = q => `M${x - q} ${y}a${q} ${q} 0 1 0 ${2 * q} 0a${q} ${q} 0 1 0 ${-2 * q} 0Z`; return c(R) + (r > 0 ? c(r) : ''); };
function outline(s, q, X, Y, k) {
  const y = v => Y(v - q.cb), b = s.b * k / 2, w = s.tw * k / 2, R = (l, u, v) => `M${X - l} ${y(u)}H${X + l}V${y(v)}H${X - l}Z`;
  if (s.k === 'rect') return R(b, 0, s.h);
  if (s.k === 'box') return R(b, 0, s.h) + R(b - s.t * k, s.t, s.h - s.t);
  if (s.k === 'I') return `M${X - b} ${y(0)}H${X + b}V${y(s.tf)}H${X + w}V${y(s.h - s.tf)}H${X + b}V${y(s.h)}H${X - b}V${y(s.h - s.tf)}H${X - w}V${y(s.tf)}H${X - b}Z`;
  const f = s.flip, e = f ? 0 : s.h, j = f ? s.tf : s.h - s.tf, o = f ? s.h : 0; return `M${X - b} ${y(e)}H${X + b}V${y(j)}H${X + w}V${y(o)}H${X - w}V${y(j)}H${X - b}Z`;
}
const dims = s => ({ rect: `${trim(s.b)} × ${trim(s.h)}`, I: `h ${trim(s.h)}, b ${trim(s.b)}`, T: `h ${trim(s.h)}, b ${trim(s.b)}`, box: `${trim(s.b)} × ${trim(s.h)} × ${trim(s.t)}`, circ: `∅ ${trim(s.d)}`, tube: `∅ ${trim(s.d)} × ${trim(s.t)}` })[s.k];
const lab = new Lab({ name: 'diatomi', state: presets.orthogonio.s, clean, draw, presets }), S = k => ({ get: () => lab.state[k], set: v => { lab.state[k] = v; } }), is = (...k) => () => k.includes(lab.state.k);
const box = $('#controls'); box.append(h('h2', {}, 'Εντατικά μεγέθη'));
lab.slider(box, { label: 'Ροπή κάμψης *M*', unit: 'kN·m', min: -500, max: 500, step: .5, color: 'var(--mom)', ...S('M') }); lab.slider(box, { label: 'Τέμνουσα *Q*', unit: 'kN', min: -500, max: 500, step: 1, color: 'var(--int)', ...S('Q') }); lab.slider(box, { label: 'Αξονική *N*, στο κέντρο βάρους', unit: 'kN', min: -2000, max: 2000, step: 5, color: 'var(--int)', ...S('N') });
box.append(h('h2', {}, 'Διατομή')); lab.select(box, { label: 'Σχήμα', options: Object.entries(KIND), get: () => lab.state.k, set: v => { lab.state.k = v; if (v === 'I' && lab.state.tw > lab.state.b / 3) Object.assign(lab.state, { tw: 8, tf: 12 }); } });
lab.slider(box, { label: 'Συνολικό ύψος *h*', unit: 'mm', min: 10, max: 800, step: 5, show: is('rect', 'I', 'T', 'box'), ...S('h') }); lab.slider(box, { label: 'Πλάτος *b*', unit: 'mm', min: 10, max: 600, step: 5, show: is('rect', 'I', 'T', 'box'), ...S('b') });
lab.slider(box, { label: 'Πάχος κορμού *t*_w_', unit: 'mm', min: 1, max: () => Math.min(300, lab.state.b), step: .1, show: is('I', 'T'), ...S('tw') }); lab.slider(box, { label: 'Πάχος πέλματος *t*_f_', unit: 'mm', min: 1, max: () => Math.min(300, Math.floor(lab.state.h * (lab.state.k === 'I' ? .49 : .95))), step: .1, show: is('I', 'T'), ...S('tf') });
lab.slider(box, { label: 'Διάμετρος *d*', unit: 'mm', min: 10, max: 600, step: 1, show: is('circ', 'tube'), ...S('d') }); lab.slider(box, { label: 'Πάχος τοιχώματος *t*', unit: 'mm', min: 1, max: () => Math.floor((lab.state.k === 'tube' ? lab.state.d : Math.min(lab.state.b, lab.state.h)) * .49), step: .5, show: is('box', 'tube'), ...S('t') });
lab.check(box, { label: 'Πέλμα κάτω (ανάποδο Τ)', show: is('T'), ...S('flip') });
const gb = h('button', { 'aria-pressed': 'false', onclick: () => { ghost = ghost ? null : calc(lab.state); gb.setAttribute('aria-pressed', !!ghost); gb.textContent = ghost ? 'Σβήσε τη σύγκριση' : 'Κράτα ως σύγκριση'; draw(lab.state); } }, 'Κράτα ως σύγκριση');
$('#acts').prepend(gb);
lab.slider($('#under'), { label: 'Ίνα ανάγνωσης, από την κάτω όψη', unit: 'mm', min: 0, max: () => { const s = lab.state; return s.k === 'circ' || s.k === 'tube' ? s.d : s.h; }, step: 1, color: 'var(--teal)', get: () => { const s = lab.state; return +(s.y * (s.k === 'circ' || s.k === 'tube' ? s.d : s.h)).toFixed(2); }, set: v => { const s = lab.state; s.y = v / (s.k === 'circ' || s.k === 'tube' ? s.d : s.h); } });
dragging($('#pic'), (id, x, y) => { let v = G.inv(y); const q = calc(lab.state).q; for (const e of q.edges) if (Math.abs((e + q.cb) / q.h - v) < .012) v = (e + q.cb) / q.h; if (Math.abs(q.cb / q.h - v) < .012) v = q.cb / q.h; lab.state.y = v; lab.update(lab.cur); });
lab.start();
