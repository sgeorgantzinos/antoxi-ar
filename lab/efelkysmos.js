'use strict';
const NAMES = { chalyvas: 'Μαλακός χάλυβας', alouminio: 'Αλουμίνιο 6061-T6', chytosidiros: 'Φαιός χυτοσίδηρος' };
const base = { m: 'chalyvas', p: 0, u: 0, v: 'se', a: .0004, b: .0012, off: false, tr: false, am: '' };
const presets = { chalyvas: { t: 'Μαλακός χάλυβας', s: base }, alouminio: { t: 'Αλουμίνιο 6061-T6', s: { ...base, m: 'alouminio' } }, chytosidiros: { t: 'Φαιός χυτοσίδηρος', s: { ...base, m: 'chytosidiros' } } };
const clean = s => { const o = { ...base, ...(s && typeof s === 'object' ? s : {}) }; return { m: Object.hasOwn(NAMES, o.m) ? o.m : 'chalyvas', p: num(o.p, 0, 1, 0), u: num(o.u, 0, 100, 0), v: ['se', 'fd', 'el'].includes(o.v) ? o.v : 'se', a: num(o.a, 0, .02, .0004), b: num(o.b, 0, .02, .0012), off: !!o.off, tr: !!o.tr, am: cleanId(o.am) }; };

// Χυτοσίδηρος: ιδεατή καμπύλη ε = σ/E + 0,0025 (σ/σu)³ με E = 100 GPa, σu = 207 MPa (Πίνακας 3.1)
function castIron() {
  const de = [], F = [], A = Math.PI * 25; for (let i = 0; i <= 110; i++) { const s = 207 * i / 110; de.push(+(50 * (s / 1e5 + .0025 * (s / 207) ** 3)).toFixed(5)); F.push(Math.round(s * A)); }
  return { d0: 10, L0: 50, Le: 50, df: 9.99, Lf: 50.13, de, F };
}
let SP = null;
function specimen(m, am) {
  if (SP?.key === m + '|' + am) return SP;
  const o = m === 'chytosidiros' ? castIron() : METRISEIS[m], ks = 1 + .06 * vary(am, 1), ke = ks * (1 + .012 * vary(am, 2)), d0 = am ? +(o.d0 * (1 + .025 * vary(am, 3))).toFixed(2) : o.d0;
  const A0 = Math.PI * d0 * d0 / 4, kF = ks * (d0 / o.d0) ** 2, Lf = am ? +(o.L0 + (o.Lf - o.L0) * ke).toFixed(2) : o.Lf, df = am ? +(o.df * d0 / o.d0 * (m === 'chytosidiros' ? 1 : 1 + .03 * vary(am, 4))).toFixed(2) : o.df;
  const de = am ? o.de.map(v => +(v * ke).toFixed(5)) : o.de, F = am ? o.F.map(v => Math.round(v * kF)) : o.F, e = de.map(v => v / o.Le), s = F.map(v => v / A0), n = F.length - 1;
  const im = s.indexOf(Math.max(...s)), su = s[im];
  // E με ελάχιστα τετράγωνα στο ευθύγραμμο τμήμα
  let k = 0, sx = 0, sy = 0, sxx = 0, sxy = 0; const hi = m === 'chalyvas' ? 300 * ks : m === 'alouminio' ? 180 * ks : 45;
  for (let i = 0; i < im && s[i] < hi; i++) if (s[i] > hi * .12) { k++; sx += e[i]; sy += s[i]; sxx += e[i] * e[i]; sxy += e[i] * s[i]; }
  const E = (k * sxy - sx * sy) / (k * sxx - sx * sx), Af = Math.PI * df * df / 4;
  let ut = 0; for (let i = 1; i <= n; i++) ut += (s[i] + s[i - 1]) / 2 * (e[i] - e[i - 1]);
  const S = { key: m + '|' + am, m, d0, df, L0: o.L0, Lf, Le: o.Le, de, F, e, s, n, im, su, E, A0, Af, ut, sf: F[n] / Af, ef: Lf / o.L0 - 1, psi: 1 - Af / A0, brittle: m === 'chytosidiros', ks };
  S.s02 = cross(S, .002, E); return SP = S;
}
// τομή της καμπύλης με την παράλληλη από το (x0, 0)
function cross(S, x0, E) { for (let i = 1; i <= S.n; i++) if (S.e[i] > x0 && S.s[i] <= E * (S.e[i] - x0)) return { e: S.e[i], s: S.s[i] }; return null; }
const near = (S, x, to) => { let b = 0; for (let i = 0; i <= Math.min(to, S.im); i++) if (Math.abs(S.e[i] - x) < Math.abs(S.e[b] - x)) b = i; return b; };

const pic = new Pic($('#pic'), 'Δοκίμιο στη μηχανή εφελκυσμού και διάγραμμα');
let G = null, seen = 0, last = '';
function draw(s) {
  const S = specimen(s.m, s.am), i = Math.round(s.p * S.n), broken = i === S.n, un = broken ? 0 : s.u / 100;
  if (last !== S.key) { seen = 0; last = S.key; } seen = Math.max(seen, i);
  const F = S.F[i] * (1 - un), sig = S.s[i] * (1 - un), eps = S.e[i] - S.s[i] * un / S.E, de = eps * S.Le;
  const nar = $('.fig').clientWidth < 560, H = nar ? 330 : clamp(innerHeight - 250, 360, 500); pic.begin(H);
  const p = pic, W = p.W, ws = nar ? W * .31 : W * .3;
  machine(p, S, { i, de, F, broken, ws, H, nar });
  // διάγραμμα
  const fd = s.v === 'fd', el = s.v === 'el', tr = s.tr && !fd && !el && !S.brittle, xs = fd ? S.de : S.e, ys = fd ? S.F.map(v => v / 1e3) : S.s;
  const xm = el ? (S.brittle ? .005 : S.m === 'chalyvas' ? .006 : .01) : tr && broken ? Math.log(S.A0 / S.Af) * 1.06 : Math.max(...xs) * 1.05, ym = tr && broken ? S.sf * 1.08 : (el && S.m === 'chalyvas' ? S.su : Math.max(...ys)) * 1.12;
  const x0 = ws + (nar ? 44 : 62), ax = new Axes(p, { x: x0, y: 34, w: W - x0 - 14, h: H - 34 - 44, xm, ym, xl: fd ? '*δ*, mm' : '*ε*', yl: fd ? '*F*, kN' : '*σ*, MPa' });
  const lim = to => { let j = to; while (j > 0 && xs[j] > xm) j--; return j; };
  ax.curve(xs, ys, 0, lim(seen), MUT, 1.2); ax.curve(xs, ys, 0, lim(i), BLUE, 2.4);
  if (tr) {
    const te = S.e.map(v => Math.log(1 + v)), ts = S.s.map((v, j) => v * (1 + S.e[j])); ax.curve(te, ts, 0, Math.min(i, S.im), PUR, 2.4);
    if (broken) { p.line(ax.X(te[S.im]), ax.Y(ts[S.im]), ax.X(Math.log(S.A0 / S.Af)), ax.Y(S.sf), PUR, 1.8, '6 4'); ax.dot(Math.log(S.A0 / S.Af), S.sf, PUR); p.text(ax.X(Math.log(S.A0 / S.Af)) - 12, ax.Y(S.sf) - 2, '*F*_f_/*A*_f_', { a: 'end', c: PUR }); }
    if (S.e[i] > .02) p.text(ax.X(te[Math.min(i, S.im)] * .55), ax.Y(ts[Math.min(i, S.im)]) - 8, 'αληθής', { c: PUR });
  }
  G = null; let AB = null;
  if (el && seen > 8) {
    const ia = near(S, s.a, seen), ib = near(S, s.b, seen); AB = [ia, ib]; const m = (S.s[ib] - S.s[ia]) / (S.e[ib] - S.e[ia]);
    if (ia !== ib && m > 0) { const c = S.e[ia] - S.s[ia] / m; ax.ray(Math.max(0, c), c < 0 ? -c * m : 0, m, TEAL);
      if (s.off) { ax.ray(.002, 0, m, PUR); const q = cross(S, .002, m); if (q && near(S, q.e, seen) < seen && q.e < xm) { ax.dot(q.e, q.s, PUR); p.text(ax.X(q.e) + 8, ax.Y(q.s) + 20, `*σ*_0,2_ = ${f3(q.s)} MPa`, { a: 'start', c: PUR }); } } }
    for (const [k, j] of [['a', ia], ['b', ib]]) { ax.dot(S.e[j], S.s[j], TEAL, 7); p.text(ax.X(S.e[j]) + 12, ax.Y(S.s[j]) + 6, k === 'a' ? 'A' : 'B', { a: 'start', b: true, c: TEAL }); p.hit(k, { x: ax.X(S.e[j]) - 20, y: ax.Y(S.s[j]) - 22, width: 40, height: 44, 'data-x': ax.X(S.e[j]), 'data-y': ax.Y(S.s[j]) }); }
    G = x => (x - ax.x) / ax.w * xm;
  }
  const px = fd ? de : eps, py = fd ? F / 1e3 : sig;
  if (un > 0) p.line(ax.X(xs[i]), ax.Y(ys[i]), ax.X(px), ax.Y(py), GRN, 2, '5 3');
  if (px <= xm) ax.dot(px, py, un > 0 ? GRN : RED, 5.5);
  if (broken && !el) p.text(ax.X(xs[S.n]) - 6, ax.Y(ys[S.n]) + (S.brittle ? 40 : 20), 'θραύση', { a: 'end', c: RED });
  tiles([['Δύναμη *F*, kN', f3(F / 1e3, 4), GRN], ['Μηκυνσιόμετρο *δ*, mm', f3(de, 4), TEAL], ...(AB ? AB.flatMap((j, k) => [[`*ε* στο ${'AB'[k]}`, f3(S.e[j]), TEAL], [`*σ* στο ${'AB'[k]}, MPa`, f3(S.s[j]), TEAL]]) : [['Συμβατική τάση *σ*, MPa', f3(sig), BLUE], ['Συμβατική *ε*', f3(eps), BLUE]]), ...(un > 0 ? [['*ε*_πλ_ που μένει', f3(S.e[i] - S.s[i] / S.E), GRN]] : [])]);
  const say = $('#say'); say.replaceChildren(); rich(say, talk(S, s, i, broken, un, AB)); sheet.sync(S.key);
}
function talk(S, s, i, broken, un, AB) {
  const e = S.e[i];
  if (AB) return 'Σύρε τα A και B ώστε να ορίζουν το ευθύγραμμο τμήμα και υπολόγισε την κλίση *E* = Δ*σ*/Δ*ε*. Όσο πιο μακριά απέχουν, τόσο λιγότερο μετρά το σφάλμα ανάγνωσης.';
  if (s.v === 'el') return 'Προχώρησε λίγο τη φόρτιση, για να εμφανιστούν τα σημεία A και B στην αρχή της καμπύλης.';
  if (broken) return S.brittle ? 'Έσπασε χωρίς λαιμό και χωρίς προειδοποίηση. Η επιφάνεια είναι επίπεδη και κάθετη στη δύναμη.' : `Το δοκίμιο έσπασε. Ενώνεις τα δύο κομμάτια και μετράς *L*_f_ = ${trim(S.Lf)} mm ανάμεσα στα σημάδια και διάμετρο λαιμού *d*_f_ = ${trim(S.df)} mm.`;
  if (un > 0) return e > .004 || S.m === 'alouminio' && e > .0045 ? 'Η αποφόρτιση γίνεται πάνω σε ευθεία παράλληλη με την αρχική. Το ελαστικό μέρος επιστρέφει, το πλαστικό μένει.' : 'Είσαι ακόμη στην ελαστική περιοχή. Το δοκίμιο γυρίζει στο αρχικό του μήκος.';
  if (i === 0) return `Δοκίμιο με *d*_0_ = ${trim(S.d0)} mm και σημάδια σε απόσταση *L*_0_ = ${trim(S.L0)} mm. Το μηκυνσιόμετρο μετρά πάνω σε μήκος ${trim(S.Le)} mm. Ξεκίνα τη δοκιμή.`;
  if (S.brittle) return 'Η καμπύλη γέρνει λίγο, αλλά δεν υπάρχει διαρροή.';
  if (i > S.im) return 'Πέρασες τη μέγιστη δύναμη. Η παραμόρφωση μαζεύεται στον λαιμό και η δύναμη πέφτει.';
  if (S.m === 'chalyvas') return e < .0018 ? 'Ελαστική περιοχή: δύναμη και επιμήκυνση αυξάνονται ανάλογα.' : e < .038 ? 'Διαρροή: το δοκίμιο μακραίνει, ενώ η δύναμη ανεβοκατεβαίνει χωρίς να αυξάνεται. Κράτα τη χαμηλότερη στάθμη.' : 'Κράτυνση: το υλικό δυναμώνει και η δύναμη ανεβαίνει ξανά.';
  return e < .0035 ? 'Ελαστική περιοχή: δύναμη και επιμήκυνση αυξάνονται ανάλογα.' : 'Η καμπύλη γέρνει χωρίς οριζόντιο τμήμα. Το όριο διαρροής θα βγει με την παράλληλη από το 0,2 %.';
}
function machine(p, S, { i, de, F, broken, ws, H, nar }) {
  const cx = ws / 2 + (nar ? 4 : 10), top = 58, k = (H - 170) / (S.Le * 1.3 + 14), kd = k * (S.d0 > 8 ? 1.15 : 1.7), y0 = top + 24, gap = broken ? 9 : 0, L = S.Le + de, y1 = y0 + L * k + gap, bx = Math.min(ws / 2 - 8, nar ? 74 : 88);
  const st = STEEL, fr = SOFT;
  p.e('rect', { x: cx - bx, y: 34, width: 7, height: H - 60, ...fr }); p.e('rect', { x: cx + bx - 7, y: 34, width: 7, height: H - 60, ...fr });
  p.e('rect', { x: cx - bx - 5, y: 26, width: 2 * bx + 10, height: 15, rx: 2, ...fr }); p.e('rect', { x: cx - bx - 9, y: H - 26, width: 2 * bx + 18, height: 13, rx: 2, ...fr });
  const g = S.d0 * kd * .5, wide = g * 1.75, grip = (y, s) => { p.path(`M${cx - wide - 5} ${y}L${cx - wide - 9} ${y - s * 20}H${cx + wide + 9}L${cx + wide + 5} ${y}Z`, { fill: 'var(--soft)', stroke: INK, 'stroke-width': 1.1 }); };
  // κάτω ζύγωμα που κινείται
  p.e('rect', { x: cx - bx + 7, y: y1 + 34, width: 2 * bx - 14, height: 13, ...fr });
  const im = S.im, eu = Math.min(S.e[i], S.e[im]), du = S.d0 / Math.sqrt(1 + (S.brittle ? 0 : eu)), t = i > im ? (i - im) / (S.n - im) : 0, dn = du + (S.df - du) * t ** 1.4, c = L * .55, w = S.d0 * 1.05;
  const R = z => kd / 2 * (du - (du - dn) * Math.exp(-(((z - c) / w) ** 2))), half = (a, b, dy, cut) => {
    const l = [], r = [], n = 34; for (let j = 0; j <= n; j++) { const z = a + (b - a) * j / n, y = y0 + z * k + dy; l.push(`${(cx - R(z)).toFixed(1)} ${y.toFixed(1)}`); r.unshift(`${(cx + R(z)).toFixed(1)} ${y.toFixed(1)}`); }
    const rr = R(c), e = !cut || S.brittle ? '' : cut > 0 ? `L${cx - rr * .45} ${y0 + b * k + dy + 5}L${cx + rr * .45} ${y0 + b * k + dy + 5}` : `L${cx + rr * .45} ${y0 + a * k + dy + 5}L${cx - rr * .45} ${y0 + a * k + dy + 5}`;
    p.path('M' + l.join('L') + (cut > 0 ? e : '') + 'L' + r.join('L') + (cut < 0 ? e : '') + 'Z', st);
  };
  const head = (y, s) => p.path(`M${cx - wide} ${y - s * 18}H${cx + wide}V${y - s * 6}Q${cx + g} ${y - s * 5} ${cx + g} ${y}H${cx - g}Q${cx - g} ${y - s * 5} ${cx - wide} ${y - s * 6}Z`, st);
  grip(y0 - 7, 1); head(y0, 1); grip(y1 + 7, -1); head(y1, -1);
  p.line(cx, 41, cx, y0 - 27, INK, 5); p.line(cx, y1 + 27, cx, y1 + 34, INK, 5);
  if (broken) { half(0, c, 0, 1); half(c, L, gap, -1); } else half(0, L, 0, 0);
  // μηκυνσιόμετρο
  const ex = cx - Math.max(g + 12, 24), ya = y0 + 3, yb = y1 - 3; p.path(`M${cx - g} ${ya}H${ex}V${yb}H${cx - g}`, { stroke: TEAL, 'stroke-width': 2 }); p.e('circle', { cx: ex, cy: (ya + yb) / 2, r: 7, fill: 'var(--bg)', stroke: TEAL, 'stroke-width': 2 }); p.line(ex, (ya + yb) / 2, ex + 5 * Math.sin(de * 9), (ya + yb) / 2 - 5 * Math.cos(de * 9), TEAL, 1.6);
  if (F > 0 && !broken) { const a = 8 + 20 * F / Math.max(...S.F); p.arrow(cx, y1 + 48, cx, y1 + 50 + a, GRN, 2.6); }
  p.text(cx, 16, `${f3(F / 1e3, 4)} kN`, { b: true, c: GRN, size: 15 });
  const tx = cx + g + 9; if (broken && !S.brittle) { p.text(tx, y0 + c * k + gap / 2 + 4, trim(S.df), { a: 'start', size: 12, c: RED }); } else if (!nar) p.text(tx, y0 + L * k * .3, `∅ ${trim(S.d0)}`, { a: 'start', size: 12 });
}
const rows = () => {
  const S = SP, k = S.ks, r = [{ l: 'Αρχικό εμβαδόν *A*_0_', u: 'mm²', v: S.A0, how: '*A*_0_ = π*d*_0_²/4.' }, { l: 'Μέτρο ελαστικότητας *E*', u: 'GPa', v: S.E / 1e3, tol: .05, how: '*E* = Δ*σ*/Δ*ε* από δύο απομακρυσμένα σημεία του ευθύγραμμου τμήματος.' }];
  if (S.brittle) return [...r.map((q, i) => i ? { ...q, lo: S.E / 1e3 * .88, hi: S.E / 1e3 * 1.05 } : q), { l: 'Εφελκυστική αντοχή *σ*_u_', u: 'MPa', v: S.su, how: '*σ*_u_ = *F*_max_/*A*_0_.' }, { l: 'Παραμόρφωση στη θραύση', u: '%', v: S.e[S.n] * 100, tol: .03, how: '*ε* = *δ*/*L*_e_ από την τελευταία ένδειξη του μηκυνσιομέτρου, επί 100.' }];
  const sy = S.m === 'chalyvas' ? { l: 'Κατώτερο όριο διαρροής *σ*_Y_', u: 'MPa', lo: 372 * k, hi: 412 * k, how: 'Η χαμηλή στάθμη της τάσης στη διαρροή, πριν αρχίσει η κράτυνση.' } : { l: 'Συμβατικό όριο διαρροής *σ*_0,2_', u: 'MPa', v: S.s02.s, tol: .02, how: 'Παράλληλη προς την αρχική ευθεία από το *ε* = 0,002.' };
  const a = sy.lo ?? sy.v * .97, b = sy.hi ?? sy.v * 1.03, ap = q => (q + S.su) / 2 * S.ef;
  return [...r, sy, { l: 'Εφελκυστική αντοχή *σ*_u_', u: 'MPa', v: S.su, how: '*σ*_u_ = *F*_max_/*A*_0_.' }, { l: 'Επιμήκυνση θραύσης *ε*_f_', u: '%', v: S.ef * 100, tol: .02, how: '*ε*_f_ = (*L*_f_ − *L*_0_)/*L*_0_, με το μήκος ανάμεσα στα σημάδια.' }, { l: 'Μείωση διατομής *ψ*', u: '%', v: S.psi * 100, tol: .02, how: '*ψ* = (*A*_0_ − *A*_f_)/*A*_0_.' }, { l: 'Αληθής τάση στη θραύση', u: 'MPa', v: S.sf, tol: .02, how: 'Τελευταία δύναμη διά *A*_f_, το εμβαδόν του λαιμού.' },
    { l: 'Μέτρο ελαστικής ενέργειας *u*_r_', u: 'MJ/m³', lo: a * a / (2 * S.E * 1.05), hi: b * b / (2 * S.E * .95), how: '*u*_r_ = *σ*_Y_²/(2*E*). Σε N και mm βγαίνει σε MPa, που είναι ίσα με MJ/m³.' }, { l: 'Δυσθραυστότητα *u*_t_', u: 'MJ/m³', lo: Math.min(S.ut, ap(a)) * .97, hi: Math.max(S.ut, ap(b)) * 1.03, how: '*u*_t_ ≈ (*σ*_Y_ + *σ*_u_)/2 · *ε*_f_, ή το εμβαδόν κάτω από την καμπύλη.' }];
};
const lab = new Lab({ name: 'efelkysmos', state: base, clean, draw, presets, keep: s => s.m }), S_ = k => ({ get: () => lab.state[k], set: v => { lab.state[k] = v; } });
const sheet = new Sheet($('#sheet'), lab, { file: 'efelkysmos', cols: ['*δ*, mm', '*F*, N'], empty: 'Σταμάτα τη φόρτιση όπου θέλεις και κατέγραψε την ένδειξη. Για το πλήρες διάγραμμα κατέβασε όλες τις μετρήσεις.', rows, now: () => { const i = Math.round(lab.state.p * SP.n); return [SP.de[i], SP.F[i]]; }, all: () => SP.de.map((v, i) => [v, SP.F[i]]) });
const play = h('button', {}), pl = player(lab, play, { secs: 14, start: 'Ξεκίνα τη δοκιμή', stop: 'Σταμάτα' });
$('#under').append(h('div', { class: 'play' }, play));
lab.slider($('#under'), { label: 'Πρόοδος της δοκιμής', unit: '%', min: 0, max: 100, step: .1, dec: 1, color: GRN, get: () => lab.state.p * 100, set: v => { pl.stop(); lab.state.p = v / 100; lab.state.u = 0; } });
const box = $('#controls'); lab.select(box, { label: 'Τι δείχνει το διάγραμμα', options: [['se', 'Τάση και παραμόρφωση'], ['el', 'Η αρχή της καμπύλης, για το E'], ['fd', 'Δύναμη και επιμήκυνση']], ...S_('v') });
lab.check(box, { label: 'Παράλληλη από το 0,2 %', show: () => lab.state.v === 'el' && lab.state.m !== 'chytosidiros', ...S_('off') }); lab.check(box, { label: 'Αληθές διάγραμμα', show: () => lab.state.v === 'se' && lab.state.m !== 'chytosidiros', ...S_('tr') });
lab.slider(box, { label: 'Αποφόρτιση στο σημείο που βρίσκεσαι', unit: '%', min: 0, max: 100, step: 1, color: GRN, show: () => lab.state.p > 0 && lab.state.p < 1, ...S_('u') });
dragging($('#pic'), (id, x) => { if (G && (id === 'a' || id === 'b')) { lab.state[id] = clamp(G(x), 0, .02); lab.update(); } });
lab.start();
