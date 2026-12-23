'use strict';
// G σε MPa· ο ορείχαλκος έχει τY = 140 MPa ως τυπική τιμή, το αλουμίνιο 276/√3, ο χυτοσίδηρος σπάει όταν η κύρια τάση φτάσει τα 207 MPa
const MAT = { chalyvas: { t: 'Χάλυβας' }, alouminio: { t: 'Αλουμίνιο 6061-T6', G: 26000, ty: 276 / Math.sqrt(3), end: 60 }, oreichalkos: { t: 'Ορείχαλκος', G: 37000, ty: 140, end: 60 }, chytosidiros: { t: 'Φαιός χυτοσίδηρος', G: 40000, tu: 207 } };
const base = { m: 'chalyvas', p: 0, u: 0, v: 'all', el: false, ep: false, am: '' };
const presets = Object.fromEntries(Object.entries(MAT).map(([k, m]) => [k, { t: m.t, s: { ...base, m: k } }]));
const clean = s => { const o = { ...base, ...(s && typeof s === 'object' ? s : {}) }; return { m: Object.hasOwn(MAT, o.m) ? o.m : 'chalyvas', p: num(o.p, 0, 1, 0), u: num(o.u, 0, 100, 0), v: o.v === 'in' ? 'in' : 'all', el: !!o.el, ep: !!o.ep, am: cleanId(o.am) }; };
const rad = Math.PI / 180;
// ελαστικό, τέλεια πλαστικό υλικό (5.21)–(5.23): T σε N·mm για γωνία φ σε rad
const epT = (f, G, ty, c, L) => { const fy = ty * L / (G * c), Tp = 2 * Math.PI * c ** 3 / 3 * ty; return f <= fy ? G * Math.PI * c ** 4 / 2 * f / L : Tp * (1 - (fy / f) ** 3 / 4); };
let SP = null;
function specimen(m, am) {
  if (SP?.key === m + '|' + am) return SP;
  const M = MAT[m], real = m === 'chalyvas', d = am ? +(6 * (1 + .02 * vary(am, 5))).toFixed(2) : 6, ks = 1 + .06 * vary(am, 6), kg = 1 + .015 * vary(am, 7), L = 50, c = d / 2, J = Math.PI * c ** 4 / 2;
  let f, T;
  if (real) { const o = METRISEIS.strepsi; f = o.f.map(v => am ? +(v * ks / kg * 6 / d).toFixed(2) : v); T = am ? o.T.map(v => +(v * ks * (d / 6) ** 3).toFixed(1)) : o.T; }
  else {
    const G = M.G * kg, ty = (M.ty || M.tu) * ks, fu = M.tu ? ty * L / (G * c) / rad : M.end; f = []; for (let a = M.tu ? .25 : .5; a < fu - .01; a += M.tu ? .25 : a < 8 ? .5 : 2) f.push(+a.toFixed(2)); f.push(+fu.toFixed(2));
    T = f.map(a => +(epT(a * rad, G, ty, c, L) / 1e3).toFixed(2));
  }
  const n = f.length, G = real ? T[0] * 1e3 * L / (f[0] * rad * J) : M.G * kg, Tu = T[n - 1], S = { key: m + '|' + am, m, real, brittle: !!M.tu, d, c, L, J, f, T, n, G, Tu, tp: 3 * Tu * 1e3 / (2 * Math.PI * c ** 3), tn: Tu * 1e3 * c / J };
  // νόμος τ = k γ^q από προσαρμογή στις μετρήσεις, μόνο για την κατανομή της τ στη διατομή
  if (real) { const q = .1885, C = 19011 * T[n - 1] / 20 / (f[n - 1] / 71.475) ** q; S.q = q; S.k = C * (q + 3) / (2 * Math.PI) * L ** q / c ** (q + 3); } else { S.q = 0; S.k = (M.ty || M.tu) * ks; }
  return SP = S;
}
const tauAt = (S, g) => Math.min(S.G * g, S.k * g ** S.q);

const pic = new Pic($('#pic'), 'Ράβδος σε στρέψη, κατανομή διατμητικής τάσης και διάγραμμα ροπής και γωνίας');
let seen = 0, last = '';
function draw(s) {
  const S = specimen(s.m, s.am), i = Math.round(s.p * S.n), end = i === S.n, broken = end && (S.brittle || S.real), un = broken ? 0 : s.u / 100; // i = 0: πριν από την πρώτη ένδειξη
  if (last !== S.key) { seen = 0; last = S.key; } seen = Math.max(seen, i);
  const Tm0 = i ? S.T[i - 1] : 0, f0 = i ? S.f[i - 1] : 0, T = Tm0 * (1 - un), f = f0 - Tm0 * un * 1e3 * S.L / (S.G * S.J) / rad;
  const nar = $('.fig').clientWidth < 560, H = nar ? 372 : clamp(innerHeight - 250, 400, 520); pic.begin(H);
  const p = pic, W = p.W, hs = nar ? 112 : 136; shaft(p, S, { f, T, broken, W, hs, nar });
  const wc = nar ? W * .35 : W * .31, el = s.v === 'in'; section(p, S, { f0, T0: Tm0, un, x: wc / 2, y: hs + (H - hs) / 2 + 2, R: Math.min(wc / 2 - 14, (H - hs) / 2 - 46), W: wc, H });
  const fm = el ? Math.min(10, S.f[S.n - 1] * 1.1) : S.f[S.n - 1] * 1.06, upto = to => { let j = to; while (j > 0 && S.f[j - 1] > fm) j--; return j; };
  const Tm = Math.max(...S.T.slice(0, upto(S.n))) * (s.ep ? 1.32 : 1.12), x0 = wc + (nar ? 34 : 56), ax = new Axes(p, { x: x0, y: hs + 32, w: W - x0 - 14, h: H - hs - 32 - 42, xm: fm, ym: Math.min(Tm, S.Tu * 1.12), xl: '*φ*, μοίρες', yl: '*T*, N·m' });
  const xs = [0, ...S.f], ys = [0, ...S.T];
  if (seen > 1) ax.curve(xs, ys, 1, upto(seen), MUT, 1); if (i > 0) { ax.curve(xs, ys, 0, 1, GRN, 1.4, '4 4'); ax.curve(xs, ys, 1, upto(i), GRN, 2.2); }
  if (el || S.n < 60) for (let j = 1; j <= upto(seen); j++) p.e('circle', { cx: ax.X(xs[j]), cy: ax.Y(ys[j]), r: 2.4, fill: GRN });
  if (s.el && seen > 0) ax.ray(0, 0, S.G * S.J * rad / S.L / 1e3, TEAL);
  if (s.ep && !S.brittle && seen === S.n) {
    const xx = [], yy = []; for (let j = 0; j <= 120; j++) { xx.push(fm * j / 120); yy.push(epT(fm * j / 120 * rad, S.G, S.tp, S.c, S.L) / 1e3); } ax.curve(xx, yy, 0, 120, PUR, 2, '7 4');
    const Ty = S.Tu * .75; ax.dot(S.tp * S.L / (S.G * S.c) / rad, Ty, PUR); p.text(ax.X(S.tp * S.L / (S.G * S.c) / rad) + 9, ax.Y(Ty) + 16, `*T*_Y_ = ${f3(Ty)}`, { a: 'start', c: PUR });
  }
  if (un > 0 && f0 <= fm) p.line(ax.X(f0), ax.Y(Tm0), ax.X(f), ax.Y(T), TEAL, 2, '5 3');
  if (f <= fm) ax.dot(f, T, un > 0 ? TEAL : RED, 5.5);
  const g = S.c * f0 * rad / S.L;
  tiles([['Ροπή στρέψης *T*, N·m', f3(T), GRN], ['Γωνία *φ*, μοίρες', f3(f), TEAL], ['Μέγιστη *γ* = *cφ*/*L*, rad', un > 0 ? '–' : f3(g), PUR], ['*τ* = 16*T*/(π*d*³), MPa', un > 0 ? '–' : f3(T * 1e3 * S.c / S.J), RED], ...(un > 0 ? [['*φ*_παρ_ που μένει, μοίρες', f3(Math.max(0, f0 - Tm0 * 1e3 * S.L / (S.G * S.J) / rad)), TEAL]] : [])]);
  const say = $('#say'); say.replaceChildren(); rich(say, talk(S, s, i, end, broken, un, f0)); sheet.sync(S.key);
}
function talk(S, s, i, end, broken, un, f0) {
  if (s.ep && seen < S.n) return 'Η σύγκριση με το ιδεατό υλικό θέλει την τελική ροπή. Τελείωσε πρώτα το πείραμα.';
  if (s.ep && S.real && end) return 'Η διακεκομμένη είναι το ελαστικό, τέλεια πλαστικό υλικό με την ίδια τελική ροπή. Οι μετρήσεις φεύγουν από την ευθεία πολύ πριν από την *T*_Y_, επειδή το υλικό κρατύνεται.';
  if (un > 0) return 'Η αποφόρτιση είναι ελαστική, με την αρχική κλίση. Όση στροφή δεν επιστρέφει είναι μόνιμη.';
  if (i === 0) return `Ράβδος με *d* = ${trim(S.d)} mm και *L* = ${trim(S.L)} mm. Οι γραμμές στην επιφάνεια είναι ακόμη ευθείες. Ξεκίνα το πείραμα.`;
  if (broken) return S.brittle ? 'Έσπασε σε έλικα 45°, εκεί που η κύρια εφελκυστική τάση είναι μέγιστη. Ένα κομμάτι κιμωλίας σπάει με τον ίδιο τρόπο.' : `Τέλος των μετρήσεων στα ${f3(S.Tu)} N·m και στις ${f3(f0)} μοίρες. Το όλκιμο υλικό κόβεται σε επίπεδο κάθετο στον άξονα, εκεί που η διατμητική τάση είναι μέγιστη.`;
  if (end) return 'Η ροπή δεν αυξάνεται πια, ενώ η γωνία μεγαλώνει ελεύθερα. Η διατομή έφτασε στην πλαστική ροπή *T*_p_.';
  if (S.brittle) return 'Ροπή και γωνία αυξάνονται ανάλογα ως τη θραύση.';
  if (S.real) return i === 1 ? 'Η πρώτη καταγραφή. Από εδώ θα υπολογίσεις το *G*, με την παραδοχή ότι το υλικό είναι ακόμη ελαστικό.' : Math.max(...S.T.slice(0, i)) - S.T[i - 1] >= 1 ? 'Εδώ η ένδειξη της ροπής πέφτει για λίγο. Έτσι καταγράφηκε στο πείραμα και δεν τη διορθώσαμε.' : 'Η καμπύλη έφυγε από την αρχική ευθεία. Η διαρροή ξεκινά από την επιφάνεια και προχωρά προς το κέντρο.';
  return S.G * S.c * f0 * rad / S.L < S.k ? 'Ελαστική περιοχή: η *τ* μεγαλώνει γραμμικά από το κέντρο ως την επιφάνεια.' : 'Η επιφάνεια διέρρευσε. Μένει ένας ελαστικός πυρήνας που μικραίνει.';
}
function shaft(p, S, { f, T, broken, W, hs, nar }) {
  const x0 = nar ? 44 : 70, x1 = W - (nar ? 74 : 120), cy = 18 + (hs - 18) / 2, r = nar ? 25 : 31, L = x1 - x0, gap = broken ? 8 : 0, e = r * .3, mid = .56, N = 60;
  p.e('rect', { x: x0 - 26, y: cy - r - 13, width: 26, height: 2 * r + 26, rx: 3, fill: 'var(--soft)', stroke: INK });
  const hx = a => S.brittle && broken ? Math.sin(a) : 0; // έλικα της ρωγμής, ανάπτυγμα στην ορατή πλευρά
  const X = z => x0 + z * L + (z > mid ? gap : 0);
  const edge = dx => { let d = ''; for (let j = 0; j <= 20; j++) { const y = -r + 2 * r * j / 20; d += `L${(x0 + mid * L + dx + hx(Math.asin(clamp(y / r, -1, 1))) * r * 1.35).toFixed(1)} ${(cy + y).toFixed(1)}`; } return d; };
  const st = { fill: 'url(#st)', stroke: INK, 'stroke-width': 1.2 };
  if (broken) { p.path(`M${x0} ${cy + r}V${cy - r}${edge(0)}Z`, st); p.path(`M${x1 + gap} ${cy + r}V${cy - r}${edge(gap)}Z`, st); } else p.e('rect', { x: x0, y: cy - r, width: L, height: 2 * r, ...st });
  const end = x1 + gap, tw = f * rad;
  for (let a = 0; a < 12; a++) { const a0 = a * Math.PI / 6 + .12; let d = '', on = false;
    for (let j = 0; j <= N; j++) { const z = j / N, al = a0 + tw * z, vis = Math.cos(al) > 0; if (broken && Math.abs(z - mid) < .02) { on = false; continue; } if (vis) d += `${on ? 'L' : 'M'}${X(z).toFixed(1)} ${(cy + r * Math.sin(al)).toFixed(1)}`; on = vis; }
    if (d) p.path(d, { stroke: a === 0 ? RED : '#173448', 'stroke-width': a === 0 ? 2.4 : .9, 'stroke-opacity': a === 0 ? 1 : .55 }); }
  for (let z = .1; z < 1; z += .1) if (!(broken && Math.abs(z - mid) < .09)) p.path(`M${X(z)} ${cy - r}A${e} ${r} 0 0 1 ${X(z)} ${cy + r}`, { stroke: '#173448', 'stroke-width': .8, 'stroke-opacity': .45 });
  p.e('ellipse', { cx: end, cy, rx: e, ry: r, fill: '#c9dbe8', stroke: INK, 'stroke-width': 1.2 });
  const pt = a => [end + e * Math.cos(a), cy + r * Math.sin(a)], A = pt(.12), B = pt(.12 + tw); p.line(end, cy, ...A, '#566a74', 1.2, '3 3'); p.line(end, cy, ...B, RED, 2.4);
  if (T > 0) { const ax = end + (nar ? 24 : 34); p.path(`M${ax} ${cy - r - 4}A${e + 6} ${r + 4} 0 0 1 ${ax} ${cy + r + 4}`, { stroke: GRN, 'stroke-width': 2.6 }); p.arrow(ax + 5, cy + r + 2, ax - 5, cy + r + 6, GRN, 2.6, 9); }
  p.text(W - 4, 14, `${f3(T)} N·m`, { a: 'end', b: true, c: GRN, size: 15 }); p.text(4, 14, `*φ* = ${f3(f)}°`, { a: 'start', b: true, c: RED, size: 15 });
  if (!nar) p.text((x0 + x1) / 2, cy + r + 18, `*L* = ${trim(S.L)} mm, ∅ ${trim(S.d)} mm`, { size: 12, c: MUT });
}
function section(p, S, { f0, T0, un, x, y, R }) {
  const g = r => S.c * r * f0 * rad / S.L, ts = tauAt(S, g(1)), rel = un * T0 * 1e3 * S.c / S.J, tau = r => tauAt(S, g(r)) - rel * r, yl = f0 > 0 && S.G * g(1) > S.k * g(1) ** S.q ? (S.k / S.G) ** (1 / (1 - S.q)) / g(1) : 1;
  p.e('circle', { cx: x, cy: y, r: R, fill: yl < 1 && !S.brittle ? '#F2A541' : '#7fa9c4', 'fill-opacity': yl < 1 && !S.brittle ? .45 : .4, stroke: INK, 'stroke-width': 1.4 });
  if (yl < 1 && !S.brittle) p.e('circle', { cx: x, cy: y, r: R * yl, fill: '#7fa9c4', 'fill-opacity': .75, stroke: INK, 'stroke-width': .9, 'stroke-dasharray': '4 3' });
  p.line(x, y, x, y - R, INK, 1); const m = Math.max(S.brittle ? S.k : S.k * (S.c * S.f[S.n - 1] * rad / S.L) ** S.q, 1), k = R * .8 / m;
  if (f0 > 0) { let d = `M${x} ${y}`; for (let j = 1; j <= 40; j++) d += `L${(x + tau(j / 40) * k).toFixed(1)} ${(y - R * j / 40).toFixed(1)}`; p.path(d + `L${x} ${y - R}Z`, { fill: RED, 'fill-opacity': .15, stroke: RED, 'stroke-width': 2 });
    for (let j = 1; j <= 5; j++) { const v = tau(j / 5) * k; if (Math.abs(v) > 6) p.arrow(x, y - R * j / 5, x + v, y - R * j / 5, RED, 1.3, 6); }
    p.text(x, y + R + 18, `*τ*(*c*) = ${f3(ts - rel)} MPa`, { size: 12, c: RED }); }
  p.text(x, y - R - 12, un >= 1 ? 'παραμένουσα *τ*' : yl < 1 && !S.brittle ? 'διαρροή' : 'διατομή, *τ*', { size: 12, c: yl < 1 && !S.brittle && un < 1 ? 'var(--supl)' : MUT });
}
const rows = () => {
  const S = SP, j = [{ l: 'Πολική ροπή αδράνειας *J*', u: 'mm⁴', v: S.J, how: '*J* = π*c*⁴/2 με *c* = *d*/2.' }, { l: 'Μέγιστη *γ* στην πρώτη ένδειξη', u: 'rad', v: S.c * S.f[0] * rad / S.L, tol: .02, how: '*γ* = *cφ*/*L*, με τη *φ* σε rad.' }, { l: 'Δυστρεψία *GJ*, πρώτη ένδειξη', u: 'N·m²', v: S.G * S.J / 1e6, tol: .04, how: '*GJ* = *TL*/*φ*. Τα 10⁶ N·mm² είναι 1 N·m².' }, { l: 'Μέτρο διάτμησης *G*', u: 'GPa', v: S.G / 1e3, tol: .04, how: '*G* = *TL*/(*Jφ*).' }];
  if (S.brittle) return [...j, { l: 'Ροπή θραύσης', u: 'N·m', v: S.Tu, how: 'Η τελευταία ένδειξη.' }, { l: '*τ* στην επιφάνεια στη θραύση', u: 'MPa', v: S.tn, how: '*τ* = 16*T*/(π*d*³), αφού το υλικό έμεινε ελαστικό.' }, { l: 'Κύρια εφελκυστική τάση στις 45°', u: 'MPa', v: S.tn, how: 'Στην καθαρή διάτμηση *σ*_1_ = *τ*.' }];
  return [...j, { l: '*τ*_Y_ από την τελική ροπή', u: 'MPa', v: S.tp, tol: .02, how: '*τ*_Y_ = 3*T*_p_/(2π*c*³), με *T*_p_ την τελική ροπή.' }, { l: 'Ροπή πρώτης διαρροής *T*_Y_', u: 'N·m', v: S.Tu * .75, how: '*T*_Y_ = ¾ *T*_p_ για συμπαγή κυκλική διατομή.' }, { l: 'Στροφή εκείνη τη στιγμή *φ*_Y_', u: 'μοίρες', v: S.tp * S.L / (S.G * S.c) / rad, tol: .04, how: '*φ*_Y_ = *τ*_Y_*L*/(*Gc*), σε μοίρες.' }];
};
const lab = new Lab({ name: 'strepsi', state: base, clean, draw, presets, keep: s => s.m }), S_ = k => ({ get: () => lab.state[k], set: v => { lab.state[k] = v; } });
const sheet = new Sheet($('#sheet'), lab, { file: 'strepsi', cols: ['*φ*, μοίρες', '*T*, N·m'], empty: 'Σταμάτα το πείραμα όπου θέλεις και κατέγραψε την ένδειξη. Χρειάζεσαι σίγουρα την πρώτη και την τελευταία.', rows, now: () => { const i = Math.round(lab.state.p * SP.n); return i ? [SP.f[i - 1], SP.T[i - 1]] : null; }, all: () => SP.f.map((v, i) => [v, SP.T[i]]) });
const play = h('button', {}), pl = player(lab, play, { secs: 14, start: 'Ξεκίνα το πείραμα', stop: 'Σταμάτα' }), go = d => { pl.stop(); lab.state.u = 0; lab.state.p = clamp((Math.round(lab.state.p * SP.n) + d) / SP.n, 0, 1); lab.update(); };
$('#under').append(h('div', { class: 'play' }, play, h('button', { onclick: () => go(-1) }, 'Προηγούμενη'), h('button', { onclick: () => go(1) }, 'Επόμενη ένδειξη')));
lab.slider($('#under'), { label: 'Πρόοδος του πειράματος', unit: '%', min: 0, max: 100, step: .1, dec: 1, color: GRN, get: () => lab.state.p * 100, set: v => { pl.stop(); lab.state.p = v / 100; lab.state.u = 0; } });
const box = $('#controls'); lab.select(box, { label: 'Τι δείχνει το διάγραμμα', options: [['all', 'Όλο το πείραμα'], ['in', 'Μόνο την αρχή']], ...S_('v') });
lab.check(box, { label: 'Αρχική ελαστική ευθεία', ...S_('el') }); lab.check(box, { label: 'Σύγκριση με ελαστικό, τέλεια πλαστικό υλικό', show: () => lab.state.m === 'chalyvas', ...S_('ep') });
lab.slider(box, { label: 'Αποφόρτιση στο σημείο που βρίσκεσαι', unit: '%', min: 0, max: 100, step: 1, color: TEAL, show: () => lab.state.p > 0 && (lab.state.p < 1 || !!MAT[lab.state.m].ty), ...S_('u') });
lab.start();
