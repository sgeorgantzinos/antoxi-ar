'use strict';
const V = { t: 'var(--reac)', c: 'var(--load)', s: 'var(--int)', ink: 'var(--ink)', mut: 'var(--mut)', m: 'var(--mom)', teal: 'var(--teal)' };
const cm = (A, Iz, Iy = Iz) => [A * 100, Iz * 1e4, Iy * 1e4];
// Πίνακες 16.1 και Β.1 έως Β.4: A σε cm², Iz και Iy σε cm⁴
const SEC = { 'HEA 160': cm(38.8, 1673, 616), 'HEA 200': cm(53.8, 3692, 1336), 'HEA 240': cm(76.8, 7763, 2769), 'HEB 160': cm(54.3, 2492, 889), 'HEB 200': cm(78.1, 5696, 2003), 'HEB 240': cm(106, 11260, 3923), 'IPE 200': cm(28.5, 1943, 142), 'IPE 240': cm(39.1, 3892, 284), 'IPE 300': cm(53.8, 8356, 604), 'Σωλήνας 48,3 × 3,2': cm(4.53, 11.6), 'Σωλήνας 60,3 × 3,2': cm(5.74, 23.5), 'Σωλήνας 114,3 × 5': cm(17.2, 257), 'Σωλήνας 168,3 × 5': cm(25.7, 856) };
const MAT = { s235: { t: 'Χάλυβας S235', E: 2e5, sy: 235, sa: 188 }, s355: { t: 'Χάλυβας S355', E: 2e5, sy: 355, sa: 284 }, alu: { t: 'Αλουμίνιο, σαν = 150 MPa', E: 7e4, sa: 150 }, wood: { t: 'Ξύλο, σαν = 12 MPa', E: 11e3, sa: 12 } };
const ENDS = { fo: 'Πάκτωση, ελεύθερο (β = 2)', pp: 'Άρθρωση, άρθρωση (β = 1)', fp: 'Πάκτωση, άρθρωση (β = 0,7)', ff: 'Πάκτωση, πάκτωση (β = 0,5)', fs: 'Πάκτωση, ολίσθηση (β = 1)' };
const base = { sec: 'HEA 200', b: 100, h: 100, mat: 's235', L: 4, ez: 'pp', ey: 'pp', brace: 0, P: 100 };
const presets = {
  istos: { t: 'Ιστός δεξαμενής', s: { ...base, sec: 'Σωλήνας 114,3 × 5', L: 6.5, ez: 'fo', ey: 'fo', P: 10 } },
  mikida: { t: 'Υποστύλωμα με μηκίδα', s: { ...base, L: 8, brace: 1, P: 600 } },
  charakas: { t: 'Χάρακας', s: { ...base, sec: 'rect', b: 1, h: 25, L: .3, P: .05 } },
  diostiras: { t: 'Διωστήρας', s: { ...base, sec: 'rect', b: 10, h: 24, L: .7, ey: 'ff', P: 20 } },
  kontos: { t: 'Κοντός σωλήνας', s: { ...base, sec: 'Σωλήνας 60,3 × 3,2', L: 1.2, P: 100 } }, xylo: { t: 'Ξύλινο υποστύλωμα', s: { ...base, sec: 'rect', b: 140, h: 140, mat: 'wood', P: 60 } }
};
function clean(s) {
  const o = { ...base, ...(s && typeof s === 'object' ? s : {}) }, key = (m, v, d) => Object.hasOwn(m, v) ? v : d, ey = key(ENDS, o.ey, 'pp');
  return { sec: o.sec === 'rect' ? 'rect' : key(SEC, o.sec, 'HEA 200'), b: num(o.b, 1, 500, 100), h: num(o.h, 1, 500, 100), mat: key(MAT, o.mat, 's235'), L: num(o.L, .1, 15, 4), ez: key(ENDS, o.ez, 'pp'), ey, brace: ey === 'pp' ? Math.round(num(o.brace, 0, 3, 0)) : 0, P: num(o.P, 0, 5000, 100) };
}
function solve(s) {
  let A, iz, iy; if (s.sec === 'rect') { A = s.b * s.h; iz = s.h / Math.sqrt(12); iy = s.b / Math.sqrt(12); } else { const q = SEC[s.sec]; A = q[0]; iz = Math.sqrt(q[1] / A); iy = Math.sqrt(q[2] / A); }
  const m = MAT[s.mat], r = mech.buckle({ E: m.E, sy: m.sy, sa: m.sa, A, iz, iy, L: s.L * 1e3, ez: s.ez, ey: s.ey, brace: s.brace });
  r.A = A; r.m = m; r.sig = s.P * 1e3 / A; r.same = Math.abs(iz - iy) < 1e-9 && s.ez === s.ey && !s.brace;
  // όριο για την εικόνα: Euler όπου ισχύει, αλλιώς Johnson για χάλυβα ή σαν για τα άλλα υλικά
  r.cap = r.valid ? r.PE : m.sy ? r.PD : m.sa * A / 1e3; return r;
}
const pic = new Pic($('#pic'), 'Υποστύλωμα και καμπύλη κρίσιμης τάσης ως προς τη λυγηρότητα');
function draw(s) {
  const r = solve(s), narrow = $('.fig').clientWidth < 560, H = narrow ? 286 : clamp(innerHeight - 190, 360, 500); pic.begin(H);
  const wc = pic.W * (narrow ? .33 : .32); column(s, r, wc, H); curve(s, r, wc + (narrow ? 34 : 56), pic.W - 12, H, narrow);
  tiles([['Λυγηρότητα *λ*', f3(r.lam), V.t], ['Όριο του Euler *λ*_ορ_', f3(r.lor)], [r.valid ? 'Κρίσιμο φορτίο *P*_κρ_, kN' : 'Τύπος Euler, δεν ισχύει, kN', f3(r.PE), r.valid ? V.c : V.mut], ...(r.m.sy ? [['Αντοχή σχεδιασμού, kN', f3(r.PD), V.s]] : [['Όριο αναλογίας *σ*_αν_ *A*, kN', f3(r.m.sa * r.A / 1e3), V.s]]), ['Τάση *P*/*A*, MPa', f3(r.sig), V.teal], ['*P*_κρ_/*P*', r.valid && s.P > 0 ? f3(r.PE / s.P) : '–', V.teal]]);
  const say = $('#say'); say.replaceChildren(); const ax = r.same ? 'προς οποιαδήποτε διεύθυνση' : `γύρω από τον άξονα *${r.axis}*`; let m;
  if (r.valid) m = s.P >= r.PE ? `Η ράβδος λυγίζει ${ax}, ελαστικά, ενώ η τάση είναι μόνο ${f3(r.sE)} MPa.` : r.m.sy && s.P >= r.PD ? `Κάτω από το θεωρητικό φορτίο, αλλά πάνω από την παραβολή του Johnson. Μια πραγματική ράβδος με ατέλειες δεν είναι ασφαλής εδώ.` : `Η ράβδος μένει ίσια. Αν το φορτίο φτάσει τα ${f3(r.PE)} kN, θα λυγίσει ${ax}.`;
  else m = `Η λυγηρότητα είναι κάτω από το *λ*_ορ_, άρα ο Euler δεν ισχύει. ` + (r.m.sy ? (s.P >= r.PD ? `Το φορτίο ξεπερνά την αντοχή κατά Johnson, ${f3(r.PD)} kN. Η ράβδος αστοχεί αφού μέρος της διατομής έχει διαρρεύσει.` : `Η παραβολή του Johnson δίνει ${f3(r.PD)} kN, και το *σ*_Y_ *A* = ${f3(r.PY)} kN είναι το άνω όριο.`) : (s.P >= r.cap ? 'Η τάση ξεπέρασε το όριο αναλογίας, και οι τύποι του κεφαλαίου δεν καλύπτουν αυτή την περιοχή.' : 'Χρειάζεται η μέθοδος του κανονισμού για το υλικό.'));
  if (!r.same) m += ` Για τους δύο άξονες *λ*_z_ = ${f3(r.lz)} και *λ*_y_ = ${f3(r.ly)}.`;
  rich(say, m);
}
function column(s, r, w, H) {
  const p = pic, e = r.axis === 'y' ? s.ey : s.ez, br = r.axis === 'y' ? s.brace : 0, x = w * .5, yt = 58, yb = H - 34, L = yb - yt, bent = s.P >= r.cap && s.P > 0, amp = w * (e === 'fo' ? .3 : .24), Y = t => yb - t * L;
  const d = a => 'M' + Array.from({ length: 61 }, (_, i) => `${x + a * mech.mode(e, i / 60, br)} ${Y(i / 60)}`).join('L');
  p.path(d(amp), { stroke: V.mut, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' });
  p.path(d(bent ? amp : 0), { stroke: '#35566e', 'stroke-width': 11, 'stroke-linecap': 'butt' }); p.path(d(bent ? amp : 0), { stroke: '#8fb3cc', 'stroke-width': 8 });
  const o = { fill: 'var(--sup)', stroke: 'var(--supl)', 'stroke-width': 1.2 }, tx = x + (bent ? amp * mech.mode(e, 1, br) : 0);
  if (e === 'pp') p.e('path', { d: `M${x} ${yb}L${x - 11} ${yb + 14}H${x + 11}Z`, ...o }); else p.e('rect', { x: x - 20, y: yb, width: 40, height: 9, ...o });
  if (e === 'pp' || e === 'fp') { p.e('circle', { cx: tx, cy: yt, r: 5, ...o }); for (const g of [-1, 1]) p.line(tx + g * 13, yt - 9, tx + g * 13, yt + 9, 'var(--supl)', 3); }
  if (e === 'ff') { p.e('rect', { x: tx - 16, y: yt - 6, width: 32, height: 9, ...o }); for (const g of [-1, 1]) p.line(tx + g * 20, yt - 12, tx + g * 20, yt + 9, 'var(--supl)', 3); }
  if (e === 'fs') p.e('rect', { x: tx - 16, y: yt - 6, width: 32, height: 9, ...o });
  for (const t of mech.infl(e, br)) { const xx = x + (bent ? amp : 0) * mech.mode(e, t, br); p.e('circle', { cx: xx, cy: Y(t), r: 4.5, fill: 'var(--bg)', stroke: V.m, 'stroke-width': 2 }); if (br) { p.line(xx + 7, Y(t), xx + 24, Y(t), 'var(--supl)', 3); } }
  p.arrow(tx, yt - 38, tx, yt - 9, V.c, 3, 9); p.text(tx, yt - 43, f3(s.P) + ' kN', { c: V.c });
  p.text(x, H - 6, r.same ? 'κάθε διεύθυνση' : `λυγισμός γύρω από *${r.axis}*`, { size: 12, c: V.mut });
}
function curve(s, r, x0, x1, H, narrow) {
  const p = pic, m = r.m, lm = Math.max(200, Math.ceil(r.lam * 1.12 / 50) * 50), smax = Math.max((m.sy || m.sa * 1.4) * 1.45), y0 = H - 34, yt = 24, X = l => x0 + l / lm * (x1 - x0), Y = v => y0 - v / smax * (y0 - yt), E = l => Math.PI ** 2 * m.E / l ** 2, path = (f, a, b) => 'M' + Array.from({ length: 81 }, (_, i) => { const l = a + (b - a) * i / 80; return `${X(l)} ${Y(f(l))}`; }).join('L');
  p.e('rect', { x: X(r.lor), y: Y(m.sa), width: X(lm) - X(r.lor), height: y0 - Y(m.sa), fill: V.s, 'fill-opacity': .1 });
  p.arrow(x0, y0, x1 + 8, y0, V.ink, 1.2, 7); p.arrow(x0, y0, x0, yt - 12, V.ink, 1.2, 7); p.text(x1 + 6, y0 - 7, '*λ*', { a: 'end' }); p.text(x0 + 8, yt - 4, '*σ*_κρ_, MPa', { a: 'start' });
  const l0 = Math.PI * Math.sqrt(m.E / smax); p.path(path(E, l0, r.lor), { stroke: V.c, 'stroke-width': 1.8, 'stroke-dasharray': '5 4' }); p.path(path(E, r.lor, lm), { stroke: V.c, 'stroke-width': 2.4 });
  if (m.sy) { p.line(x0, Y(m.sy), X(Math.PI * Math.sqrt(m.E / m.sy)), Y(m.sy), V.ink, 1.3); p.text(x0 - 4, Y(m.sy) + 4, String(m.sy), { a: 'end', size: 12 }); p.path(path(r.john, 0, r.lc), { stroke: V.s, 'stroke-width': 2.4 }); if (X(r.lc) - x0 > 60) p.tag(x0 + 6, Y(m.sa) + 17, 'Johnson', { c: V.s, a: 'start' }); }
  p.line(x0, Y(m.sa), X(r.lor), Y(m.sa), V.mut, 1, '4 3'); p.text(x0 - 4, Y(m.sa) + 4, String(m.sa), { a: 'end', size: 12, c: V.mut }); p.line(X(r.lor), Y(m.sa), X(r.lor), y0, V.mut, 1, '4 3'); p.tag(X(r.lor), y0 + 15, `*λ*_ορ_=${Math.floor(r.lor + .05)}`, { c: V.mut, force: true });
  p.tag(X(l0) + 10, yt + 22, 'Euler', { c: V.c, a: 'start' });
  const lx = X(r.lam), cs = r.valid ? r.sE : m.sy ? r.sD : m.sa, bad = r.sig >= cs, ys = Y(Math.min(r.sig, smax));
  p.line(lx, y0, lx, ys, V.teal, 7).setAttribute('opacity', .55); p.e('circle', { cx: lx, cy: Y(Math.min(cs, smax)), r: 6, fill: r.valid ? V.c : V.s, stroke: 'var(--bg)', 'stroke-width': 1.6 }); p.e('circle', { cx: lx, cy: ys, r: 6, fill: bad ? V.c : V.teal, stroke: V.ink, 'stroke-width': 1.4 });
  if (r.sig > smax) p.tag(lx, yt + 8, '↑', { force: true });
  if (r.sig > 0) p.tag(lx + (lx > x1 - 60 ? -10 : 10), ys + (ys < Y(cs) || ys > y0 - 16 ? -10 : 14), `*P*/*A*=${f3(r.sig)}`, { c: V.teal, a: lx > x1 - 60 ? 'end' : 'start', force: true });
  p.tag(lx, y0 + 15, f3(r.lam), { b: 1 }); if (!narrow) p.text((x0 + x1) / 2, H - 2, 'η πράσινη περιοχή είναι εκεί που ισχύει ο Euler', { size: 12, c: V.mut });
}
const lab = new Lab({ name: 'lygismos', state: presets.istos.s, clean, draw, presets }), S = k => ({ get: () => lab.state[k], set: v => { lab.state[k] = v; } }), box = $('#controls'), rc = () => lab.state.sec === 'rect';
// ρυθμιστής φορτίου ως ποσοστό του ορίου, ώστε να έχει την ίδια αίσθηση από τον χάρακα ως το υποστύλωμα
let top0 = 1;
const span = () => { const c = solve(lab.state).cap * 1.5, e = 10 ** Math.floor(Math.log10(c)); return Math.min(5000, Math.ceil(c / e) * e); };
const pc = lab.slider($('#under'), { label: 'Φορτίο *P*', unit: 'kN', min: 0, max: () => Math.max(top0 = span(), lab.state.P), step: 'any', color: 'var(--load)', get: () => +lab.state.P.toPrecision(4), set: v => { const e = 10 ** Math.floor(Math.log10(top0) - 2); lab.state.P = +(Math.round(v / e) * e).toPrecision(6); } });
$('#under').append(h('div', { class: 'chips' }, h('button', { onclick: () => { lab.state.P = +(solve(lab.state).cap * 1.001).toPrecision(5); lab.update(); } }, 'Πήγαινε στο κρίσιμο')));
box.append(h('h2', {}, 'Ράβδος'));
lab.slider(box, { label: 'Μήκος *L*', unit: 'm', min: .1, max: 15, step: .05, ...S('L') });
lab.select(box, { label: 'Διατομή', options: [...Object.keys(SEC).map(k => [k, k]), ['rect', 'Ορθογωνική b × h']], ...S('sec') });
lab.slider(box, { label: 'Πλάτος *b* (κάμψη γύρω από *y*)', unit: 'mm', min: 1, max: 500, step: 1, show: rc, ...S('b') }); lab.slider(box, { label: 'Ύψος *h* (κάμψη γύρω από *z*)', unit: 'mm', min: 1, max: 500, step: 1, show: rc, ...S('h') });
lab.select(box, { label: 'Υλικό', options: Object.entries(MAT).map(([k, v]) => [k, v.t]), ...S('mat') });
box.append(h('h2', {}, 'Στηρίξεις'));
lab.select(box, { label: 'Λυγισμός γύρω από τον *y* (βάση, κορυφή)', options: Object.entries(ENDS), ...S('ey') }); lab.select(box, { label: 'Λυγισμός γύρω από τον *z* (βάση, κορυφή)', options: Object.entries(ENDS), ...S('ez') });
lab.slider(box, { label: 'Μηκίδες για τον άξονα *y*', unit: '', min: 0, max: 3, step: 1, show: () => lab.state.ey === 'pp', ...S('brace') });
lab.start();
