'use strict';
// KV(T) = a + (u - a)/(1 + e^-(b + cT)). Ο δομικός χάλυβας περνά από τα τρία σημεία του παραδείγματος με τις ποιότητες JR, J0, J2.
const MAT = { chalyvas: { t: 'Δομικός χάλυβας', a: 15.84, u: 150, b: -1.4647, c: .0820 }, psychros: { t: 'Χάλυβας για χαμηλές θερμοκρασίες', a: 15.84, u: 170, b: 2.6, c: .0820 }, alouminio: { t: 'Κράμα αλουμινίου', a: 28, u: 34, b: 0, c: .01 } };
const m0 = 22, g0 = 9.81, h0 = 1.39, R0 = .8, up = h => Math.acos(1 - h / R0);
const base = { m: 'chalyvas', T: 20, p: 0, cv: false, am: '' };
const presets = Object.fromEntries(Object.entries(MAT).map(([k, m]) => [k, { t: m.t, s: { ...base, m: k } }]));
const clean = s => { const o = { ...base, ...(s && typeof s === 'object' ? s : {}) }; return { m: Object.hasOwn(MAT, o.m) ? o.m : 'chalyvas', T: Math.round(num(o.T, -80, 80, 20)), p: num(o.p, 0, 1, 0), cv: !!o.cv, am: cleanId(o.am) }; };
const KV = (s, T) => { const M = MAT[s.m]; return (M.a + (M.u - M.a) / (1 + Math.exp(-(M.b + M.c * (T - 8 * vary(s.am, 8)))))) * (1 + .04 * vary(s.am, 9)); };
const rise = (s, T) => +(h0 - KV(s, T) / (m0 * g0)).toFixed(3), kv = (s, T) => m0 * g0 * (h0 - rise(s, T)); // ό,τι δείχνει το όργανο, σε χιλιοστά
const pic = new Pic($('#pic'), 'Σφύρα Charpy και διάγραμμα ενέργειας κρούσης με τη θερμοκρασία');
let done = [], last = '';
function draw(s) {
  const key = s.m + '|' + s.am, k0 = KV(s, s.T), h1 = rise(s, s.T), end = s.p >= 1; if (key !== last) { done = []; last = key; }
  if (end && !done.some(d => d[0] === s.T)) done.push([s.T, h1, kv(s, s.T)]);
  const nar = $('.fig').clientWidth < 560, H = nar ? 440 : clamp(innerHeight - 250, 360, 480); pic.begin(H);
  const p = pic, W = p.W, w1 = nar ? W : W * .46, H1 = nar ? 220 : H, r = Math.min(w1 * .3, H1 * .37), cx = w1 / 2, cy = H1 - 34 - r - 8, A0 = up(h0), A1 = up(h1), q = s.p, hit = .52;
  // γωνία: επιτάχυνση προς τα κάτω, επιβράδυνση στην άνοδο
  const a = q < hit ? A0 * Math.cos(q / hit * Math.PI / 2) : -A1 * Math.sin((q - hit) / (1 - hit) * Math.PI / 2), P = (t, l = r) => [cx + l * Math.sin(t), cy + l * Math.cos(t)];
  const fl = cy + r + 17; p.line(8, fl + 14, w1 - 8, fl + 14, INK, 1.2);
  p.path(`M${cx - 13} ${fl + 14}L${cx - 7} ${cy}H${cx + 7}L${cx + 13} ${fl + 14}`, { ...SOFT, 'fill-opacity': .7 });
  for (const e of [-1, 1]) p.e('rect', { x: cx + e * 17 - 5 - 4, y: fl - 4, width: 10, height: 18, ...SOFT, 'fill-opacity': 1 });
  const lev = (t, lab, c, side) => { const [x, y] = P(t), X = side > 0 ? w1 - (nar ? 26 : 30) : 30; p.line(x, y, X + side * 8, y, c, 1, '4 3'); p.arrow(X, fl, X, y, c, 1.5, 7); p.text(X - side * 6, side < 0 ? fl - 20 : Math.max(26, (fl + y) / 2), lab, { a: side > 0 ? 'end' : 'start', c, size: 13 }); };
  lev(A0, `*h* = ${trim(h0)} m`, MUT, 1); if (end) lev(-A1, `*h*′ = ${trim(h1)} m`, RED, -1);
  if (q > hit) p.path(`M${P(0)}A${r} ${r} 0 0 1 ${P(a)}`, { stroke: RED, 'stroke-width': 1.4, 'stroke-dasharray': '3 4' });
  const [bx, by] = P(a, r), dg = -a * 180 / Math.PI; p.line(cx, cy, bx, by, INK, 4.5); p.e('circle', { cx, cy, r: 5, fill: INK });
  p.e('path', { d: 'M-15 -9H15L12 11H-12Z', transform: `translate(${bx} ${by}) rotate(${dg})`, ...STEEL });
  // δοκίμιο: μπλε όσο πιο κρύο, κόκκινο όσο πιο ζεστό
  const col = s.T < 0 ? '#5aa7e0' : s.T > 40 ? '#e08a5a' : '#8fa9b8'; if (q < hit) p.e('rect', { x: cx - 13, y: fl - 13, width: 26, height: 8, fill: col, stroke: INK }); else for (const e of [-1, 1]) p.e('rect', { x: -6, y: -4, width: 13, height: 8, fill: col, stroke: INK, transform: `translate(${cx - 30 - 26 * (q - hit) - (e > 0 ? 22 : 0)} ${fl + 8}) rotate(${e * 24})` });
  p.text(8, 16, `Δοκίμιο στους ${trim(s.T)} °C`, { a: 'start', b: true });
  // διάγραμμα
  const x0 = (nar ? 0 : w1) + 44, y0 = nar ? H1 + 30 : 36, ax = new Axes(p, { x: x0, y: y0, w: W - x0 - 14, h: H - y0 - 42, xn: -80, xm: 80, ym: s.m === 'alouminio' ? 60 : 180, xl: '*T*, °C', yl: 'KV, J' });
  p.line(ax.x, ax.Y(27), ax.x + ax.w, ax.Y(27), PUR, 1.3, '6 4'); p.text(ax.x + ax.w, ax.Y(27) - 6, '27 J', { a: 'end', c: PUR, size: 12 });
  if (s.cv) { const xs = [], ys = []; for (let t = -80; t <= 80; t += 2) { xs.push(t); ys.push(KV(s, t)); } ax.curve(xs, ys, 0, xs.length - 1, MUT, 1.8); }
  for (const d of done) ax.dot(d[0], d[2], d[0] === s.T ? RED : BLUE, d[0] === s.T ? 6.5 : 5);
  const M = MAT[s.m], z = (k0 / (1 + .04 * vary(s.am, 9)) - M.a) / (M.u - M.a);
  tiles([['Θερμοκρασία *T*, °C', trim(s.T), TEAL], ['Ύψος πτώσης *h*, m', trim(h0), MUT], ['Ύψος ανόδου *h*′, m', end ? trim(h1) : '–', RED], ['Μάζα σφύρας *m*, kg', trim(m0), MUT]]);
  const say = $('#say'); say.replaceChildren(); rich(say, !end ? 'Διάλεξε θερμοκρασία και άφησε τη σφύρα. Το ύψος ανόδου δείχνει πόση ενέργεια έμεινε.' : s.m === 'alouminio' ? 'Το αλουμίνιο απορροφά περίπου την ίδια ενέργεια σε κάθε θερμοκρασία. Δεν έχει απότομη μετάβαση.' : z < .15 ? 'Ψαθυρή θραύση: η σφύρα ανέβηκε σχεδόν όσο έπεσε. Η επιφάνεια είναι επίπεδη και κοκκώδης.' : z > .75 ? 'Όλκιμη θραύση: το δοκίμιο παραμορφώθηκε πολύ πριν σπάσει και πήρε μεγάλο μέρος της ενέργειας.' : 'Περιοχή μετάβασης: λίγοι βαθμοί αλλάζουν πολύ την ενέργεια.'); sheet.sync(key);
}
const rows = () => {
  const s = lab.state, how = 'KV = *mg*(*h* − *h*′), με το *h*′ αυτής της θερμοκρασίας.', at = t => ({ l: `KV στους ${trim(t)} °C`, u: 'J', v: kv(s, t), tol: .03, how }); let T27 = -80; while (T27 < 80 && KV(s, T27) < 27) T27 += .5;
  return [{ l: 'Αρχική ενέργεια της σφύρας', u: 'J', v: m0 * g0 * h0, how: '*mgh*.' }, at(20), at(0), at(-20), ...(s.m === 'alouminio' ? [] : [{ l: 'Θερμοκρασία όπου KV = 27 J', u: '°C', lo: T27 - 4, hi: T27 + 4, how: 'Δοκίμασε κοντινές θερμοκρασίες ώσπου η ενέργεια να περάσει τα 27 J.' }]), { l: 'Δοκίμιο Izod του εργαστηρίου: *a*_k_', u: 'J/mm²', v: 110 / (Math.PI * 18), tol: .03, how: '*a*_k_ = *E*/*A*. Απορρόφησε 110 J στους 25 °C. Η εγκοπή βάθους 6 mm αφήνει τη μισή διατομή ∅ 12 mm.' }];
};
const lab = new Lab({ name: 'krousi', state: base, clean, draw, presets, keep: s => s.m });
const sheet = new Sheet($('#sheet'), lab, { file: 'krousi', cols: ['*T*, °C', '*h*, m', '*h*′, m'], empty: 'Άφησε τη σφύρα και κατέγραψε το ύψος ανόδου. Χρειάζεσαι τουλάχιστον τους 20, 0 και −20 °C.', rows, now: () => lab.state.p < 1 ? null : [lab.state.T, h0, rise(lab.state, lab.state.T)], all: () => { const o = []; for (let t = -80; t <= 80; t += 10) o.push([t, h0, rise(lab.state, t)]); return o; } });
const play = h('button', {}), pl = player(lab, play, { secs: 2.4, start: 'Άφησε τη σφύρα', stop: 'Σταμάτα' }); $('#under').append(h('div', { class: 'play' }, play));
lab.slider($('#under'), { label: 'Θερμοκρασία του δοκιμίου', unit: '°C', min: -80, max: 80, step: 1, color: TEAL, get: () => lab.state.T, set: v => { pl.stop(); lab.state.T = Math.round(v); lab.state.p = 0; } });
lab.check($('#controls'), { label: 'Δείξε όλη την καμπύλη', get: () => lab.state.cv, set: v => { lab.state.cv = v; } });
lab.start();
