// Μηχανική των εργαστηρίων, χωρίς γραφικά. Τρέχει στον browser και στο Node.
// Πρόσημα του βιβλίου: M > 0 εφελκύει την κάτω ίνα, Q > 0 δεξιόστροφα, N > 0 εφελκυσμός,
// v > 0 προς τα πάνω, σ > 0 εφελκυσμός, στροφή θ > 0 αριστερόστροφα.
(function (root) {
'use strict';
const EPS = 1e-9;

function linsolve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) {
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
}

// Συναρτήσεις ιδιομορφίας. Όρος {c, a, n}: c<x-a>^n. side: -1 ακριβώς αριστερά, +1 ακριβώς δεξιά.
const on = (x, a, side) => side < 0 ? x > a + EPS : x >= a - EPS;
const val = (t, x, side = 1) => t.reduce((s, q) => on(x, q.a, side) ? s + q.c * (q.n ? Math.pow(Math.max(x - q.a, 0), q.n) : 1) : s, 0);
const dif = t => t.filter(q => q.n > 0).map(q => ({ c: q.c * q.n, a: q.a, n: q.n - 1 }));
const int = t => t.map(q => ({ c: q.c / (q.n + 1), a: q.a, n: q.n + 1 }));

// Δοκός. Μονάδες kN, m. EI σε kN·m².
// supports: [{x, kind: 'pin' | 'roller' | 'fixed'}]
// loads: {t:'P', P, x, ang} (ang από τον άξονα x, 90 = κάθετα προς τα κάτω)
//        {t:'w', w1, w2, a, b} θετικό προς τα κάτω, {t:'C', C, x} θετικό δεξιόστροφο
function beam({ L, supports, loads, EI }) {
  const m = [], H = [];
  for (const q of loads) {
    if (q.t === 'P') {
      const r = q.ang * Math.PI / 180;
      m.push({ c: -q.P * Math.sin(r), a: q.x, n: 1 });
      const h = q.P * Math.cos(r);
      if (Math.abs(h) > 1e-6) H.push({ h, x: q.x });
    } else if (q.t === 'C') m.push({ c: q.C, a: q.x, n: 0 });
    else if (q.b - q.a > EPS) {
      const k = (q.w2 - q.w1) / (q.b - q.a);
      m.push({ c: -q.w1 / 2, a: q.a, n: 2 }, { c: -k / 6, a: q.a, n: 3 }, { c: q.w2 / 2, a: q.b, n: 2 }, { c: k / 6, a: q.b, n: 3 });
    }
  }
  const un = [];
  for (const s of supports) {
    un.push({ a: s.x, n: 1, s });
    if (s.kind === 'fixed') un.push({ a: s.x, n: 0, s });
  }
  const N = un.length + 2, A = [], b = [];
  // άγνωστοι: αντιδράσεις, C1, C2. Συνθήκες: Q(L+) = 0, M(L+) = 0, v = 0, θ = 0 στις στηρίξεις
  const row = (f, rhs) => { A.push(f); b.push(rhs); };
  row([...un.map(u => u.n === 1 ? 1 : 0), 0, 0], -val(dif(m), L));
  row([...un.map(u => u.n === 1 ? L - u.a : 1), 0, 0], -val(m, L));
  const mt = int(m), mv = int(mt);
  for (const s of supports) {
    row([...un.map(u => val(int(int([{ c: 1, a: u.a, n: u.n }])), s.x)), s.x, 1], -val(mv, s.x));
    if (s.kind === 'fixed') row([...un.map(u => val(int([{ c: 1, a: u.a, n: u.n }]), s.x)), 1, 0], -val(mt, s.x));
  }
  const sol = linsolve(A, b);
  if (!sol) return null;
  const mm = [...m, ...un.map((u, i) => ({ c: sol[i], a: u.a, n: u.n }))];
  const qq = dif(mm), tt = int(mm), vv = int(tt), C1 = sol[N - 2], C2 = sol[N - 1];
  const reac = supports.map(s => ({ ...s, R: 0, M: 0, H: 0 }));
  un.forEach((u, i) => { reac[supports.indexOf(u.s)][u.n ? 'R' : 'M'] = sol[i]; });

  // αξονική: την παίρνει η άρθρωση ή η πάκτωση. Με δύο πακτώσεις μοιράζεται ανάλογα με τη δυσκαμψία
  const hold = reac.filter(s => s.kind !== 'roller');
  if (hold.length === 1) hold[0].H = -H.reduce((s, q) => s + q.h, 0);
  else if (hold.length === 2) {
    const [p, q] = hold, l = q.x - p.x;
    p.H = -H.reduce((s, f) => s + f.h * (q.x - f.x) / l, 0);
    q.H = -H.reduce((s, f) => s + f.h * (f.x - p.x) / l, 0);
  }
  const nn = [...H.map(f => ({ c: -f.h, a: f.x, n: 0 })), ...hold.map(s => ({ c: -s.H, a: s.x, n: 0 }))];
  const f = {
    N: (x, s) => val(nn, x, s), Q: (x, s) => val(qq, x, s), M: (x, s) => val(mm, x, s),
    th: x => (val(tt, x) + C1) / EI * 1000, v: x => (val(vv, x) + C1 * x + C2) / EI * 1000 // mrad, mm
  };
  const cuts = [...new Set([0, L, ...mm.map(t => t.a), ...nn.map(t => t.a)].map(x => Math.min(L, Math.max(0, +x.toFixed(9)))))].sort((p, q) => p - q);
  return { ...f, L, cuts, reac, hasN: H.length > 0, ...extremes(f, cuts, qq, L) };
}

function extremes(f, cuts, qq, L) {
  const pts = { N: [], Q: [], M: [] };
  for (const x of cuts) for (const s of [-1, 1]) {
    if ((x === 0 && s < 0) || (Math.abs(x - L) < EPS && s > 0)) continue;
    for (const k of ['N', 'Q', 'M']) pts[k].push({ x, y: f[k](x, s) });
  }
  const zeros = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], b = cuts[i + 1], h = b - a;
    // Q είναι το πολύ δευτέρου βαθμού σε κάθε τμήμα: ακριβείς ρίζες από τρεις τιμές
    const y0 = f.Q(a, 1), y2 = f.Q(b, -1), y1 = f.Q((a + b) / 2, 1);
    const A = 2 * (y0 - 2 * y1 + y2), B = -3 * y0 + 4 * y1 - y2, C = y0;
    const r = [];
    const big = Math.max(Math.abs(y0), Math.abs(y1), Math.abs(y2), 1e-12);
    if (Math.abs(A) < 1e-9 * big) { if (Math.abs(B) > 1e-9 * big) r.push(-C / B); }
    else { const D = B * B - 4 * A * C; if (D >= 0) r.push((-B + Math.sqrt(D)) / (2 * A), (-B - Math.sqrt(D)) / (2 * A)); }
    for (const t of r) if (t > 1e-7 && t < 1 - 1e-7) { const x = a + t * h; zeros.push(x); pts.M.push({ x, y: f.M(x, 1) }); }
    if (Math.abs(A) > 1e-9 * big) { const t = -B / (2 * A); if (t > 1e-7 && t < 1 - 1e-7) pts.Q.push({ x: a + t * h, y: f.Q(a + t * h, 1) }); }
  }
  const top = l => l.reduce((p, q) => Math.abs(q.y) > Math.abs(p.y) + 1e-9 ? q : p, { x: 0, y: 0 });
  let vm = { x: 0, y: 0 };
  const n = 400;
  for (let i = 0; i <= n; i++) { const x = L * i / n, y = f.v(x); if (Math.abs(y) > Math.abs(vm.y)) vm = { x, y }; }
  let lo = Math.max(0, vm.x - L / n), hi = Math.min(L, vm.x + L / n);
  for (let i = 0; i < 50; i++) { const p = lo + (hi - lo) / 3, q = hi - (hi - lo) / 3; if (Math.abs(f.v(p)) < Math.abs(f.v(q))) lo = p; else hi = q; }
  const xm = (lo + hi) / 2; if (Math.abs(f.v(xm)) > Math.abs(vm.y)) vm = { x: xm, y: f.v(xm) };
  return { pts, zeros, Mm: top(pts.M), Qm: top(pts.Q), Nm: top(pts.N), vm };
}

// Επίπεδη ένταση, MPa και μοίρες
function plane({ sx, sy, txy, th = 0 }) {
  const sm = (sx + sy) / 2, d = (sx - sy) / 2, R = Math.hypot(d, txy), a = 2 * th * Math.PI / 180;
  const x1 = sm + d * Math.cos(a) + txy * Math.sin(a), t1 = -d * Math.sin(a) + txy * Math.cos(a);
  const s1 = sm + R, s2 = sm - R;
  const tp = R < 1e-9 ? null : Math.atan2(txy, d) * 90 / Math.PI;
  const o = [s1, s2, 0];
  return { sm, R, sx1: x1, sy1: 2 * sm - x1, t1, s1, s2, tp, tabs: (Math.max(...o) - Math.min(...o)) / 2 };
}

// Διατομές, mm. y από την κάτω όψη στο rects, από το κέντρο βάρους σε ό,τι επιστρέφεται.
function section(s) {
  if (s.k === 'circ' || s.k === 'tube') {
    const R = s.d / 2, r = s.k === 'tube' ? R - s.t : 0, P = Math.PI;
    const A = P * (R * R - r * r), Iz = P * (R ** 4 - r ** 4) / 4;
    const w = (y, q) => Math.abs(y) < q ? 2 * Math.sqrt(q * q - y * y) : 0, S = (y, q) => Math.abs(y) < q ? 2 / 3 * (q * q - y * y) ** 1.5 : 0;
    return fin({ A, Iz, Iy: Iz, ct: R, cb: R, h: s.d, bmax: s.d, width: y => w(y, R) - w(y, r), S: y => S(y, R) - S(y, r), edges: [-R, R], R, r });
  }
  let q; // [πλάτος, από, έως, πρόσημο]
  if (s.k === 'rect') q = [[s.b, 0, s.h, 1]];
  if (s.k === 'I') q = [[s.b, 0, s.tf, 1], [s.tw, s.tf, s.h - s.tf, 1], [s.b, s.h - s.tf, s.h, 1]];
  if (s.k === 'T') q = s.flip ? [[s.b, 0, s.tf, 1], [s.tw, s.tf, s.h, 1]] : [[s.tw, 0, s.h - s.tf, 1], [s.b, s.h - s.tf, s.h, 1]];
  if (s.k === 'box') q = [[s.b, 0, s.h, 1], [s.b - 2 * s.t, s.t, s.h - s.t, -1]];
  let A = 0, Sy = 0, Iz = 0, Iy = 0;
  for (const [b, u, v, g] of q) { A += g * b * (v - u); Sy += g * b * (v * v - u * u) / 2; }
  const yb = Sy / A;
  for (const [b, u, v, g] of q) { Iz += g * b * ((v - yb) ** 3 - (u - yb) ** 3) / 3; Iy += g * (v - u) * b ** 3 / 12; }
  const width = (y, side = 1) => { const e = y + yb + side * 1e-7; return q.reduce((t, [b, u, v, g]) => e > u && e < v ? t + g * b : t, 0); };
  const S = y => { const e = y + yb; return q.reduce((t, [b, u, v, g]) => { const l = Math.max(u, e); return l < v ? t + g * b * (v - l) * ((v + l) / 2 - yb) : t; }, 0); };
  const edges = [...new Set(q.flatMap(r => [r[1], r[2]]))].sort((a, b) => a - b).map(e => e - yb);
  return fin({ A, Iz, Iy, ct: s.h - yb, cb: yb, h: s.h, bmax: s.b, width, S, edges, rects: q.map(([b, u, v, g]) => [b, u - yb, v - yb, g]) });
}
function fin(o) {
  o.Wt = o.Iz / o.ct; o.Wb = o.Iz / o.cb; o.W = Math.min(o.Wt, o.Wb);
  o.iz = Math.sqrt(o.Iz / o.A); o.iy = Math.sqrt(o.Iy / o.A);
  o.sig = (y, M, N = 0) => N * 1e3 / o.A - M * 1e6 * y / o.Iz;                 // M σε kN·m, N σε kN, MPa
  o.tau = (y, Q, side = 1) => { const b = o.width(y, side); return b > 1e-6 ? Q * 1e3 * o.S(y) / (o.Iz * b) : 0; };
  return o;
}

// Λυγισμός. mm, MPa. ends: πάκτ.-ελεύθ., άρθρ.-άρθρ., πάκτ.-άρθρ., πάκτ.-πάκτ., πάκτ.-ολίσθηση
const BETA = { fo: 2, pp: 1, fp: 0.7, ff: 0.5, fs: 1 };
function buckle({ E, sy, sa, A, iz, iy, L, ez, ey, brace = 0 }) {
  const Lz = BETA[ez] * L, Ly = ey === 'pp' ? L / (brace + 1) : BETA[ey] * L;
  const lz = Lz / iz, ly = Ly / iy, axis = ly >= lz - 1e-9 ? 'y' : 'z', lam = Math.max(lz, ly);
  const eul = l => Math.PI ** 2 * E / l ** 2, lor = Math.PI * Math.sqrt(E / sa);
  const o = { Lz, Ly, lz, ly, lam, axis, lor, sE: eul(lam), PE: eul(lam) * A / 1e3, PEz: eul(lz) * A / 1e3, PEy: eul(ly) * A / 1e3, valid: lam >= lor };
  if (sy) {
    o.lc = Math.sqrt(2 * Math.PI ** 2 * E / sy);
    o.john = l => l <= o.lc ? sy * (1 - 0.5 * (l / o.lc) ** 2) : eul(l);
    o.sD = o.john(lam); o.PD = o.sD * A / 1e3; o.PY = sy * A / 1e3;
  }
  return o;
}
const K45 = 4.493409457909064;
function mode(e, t, brace = 0) { // πλευρική μετατόπιση στη θέση t = x/L από τη βάση, μέγιστο περίπου 1
  if (e === 'fo') return 1 - Math.cos(Math.PI * t / 2);
  if (e === 'pp') return Math.sin((brace + 1) * Math.PI * t);
  if (e === 'fp') return ((1 - t) - Math.cos(K45 * t) + Math.sin(K45 * t) / K45) / 1.4028;
  if (e === 'ff') return (1 - Math.cos(2 * Math.PI * t)) / 2;
  return (1 - Math.cos(Math.PI * t)) / 2;
}
const infl = (e, brace = 0) => ({ fo: [], pp: Array.from({ length: brace }, (_, i) => (i + 1) / (brace + 1)), fp: [(K45 - Math.PI) / K45], ff: [0.25, 0.75], fs: [0.5] })[e];

const api = { beam, plane, section, buckle, mode, infl, BETA };
if (typeof module !== 'undefined') module.exports = api; else root.mech = api;
})(typeof self !== 'undefined' ? self : this);
