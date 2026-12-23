// Κοινά εργαλεία των πειραμάτων: άξονες, προσωπικό δοκίμιο, φύλλο εργασίας, εξαγωγή σε Excel.
'use strict';
const INK = 'var(--ink)', MUT = 'var(--mut)', BLUE = 'var(--reac)', RED = 'var(--load)', GRN = 'var(--int)', PUR = 'var(--mom)', TEAL = 'var(--teal)', STEEL = { fill: 'url(#st)', stroke: INK, 'stroke-width': 1.1 }, SOFT = { fill: 'var(--soft)', stroke: INK, 'stroke-width': 1.1 };

// διάγραμμα με στρογγυλές υποδιαιρέσεις
class Axes {
  constructor(p, { x, y, w, h, xm, ym, xn = 0, yn = 0, xl, yl, fx = trim, fy = trim }) {
    Object.assign(this, { p, x, y, w, h, xm, ym, xn, yn });
    const st = (m, n) => { const k = 10 ** Math.floor(Math.log10(m / n)), r = m / n / k; return k * (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10); };
    const sx = st(xm - xn, w / 62), sy = st(ym - yn, h / 42);
    for (let v = Math.ceil(xn / sx - 1e-6) * sx; v <= xm + 1e-9 * sx; v += sx) { this.p.line(this.X(v), y, this.X(v), y + h, 'var(--line)', v - xn > 1e-9 ? .7 : 0); p.text(this.X(v), y + h + 16, fx(+v.toPrecision(6)), { size: 12, c: 'var(--mut)' }); }
    for (let v = Math.ceil(yn / sy - 1e-6) * sy; v <= ym + 1e-9 * sy; v += sy) { this.p.line(x, this.Y(v), x + w, this.Y(v), 'var(--line)', v - yn > 1e-9 ? .7 : 0); if (v - yn > 1e-9) p.text(x - 6, this.Y(v) + 4, fy(+v.toPrecision(6)), { a: 'end', size: 12, c: 'var(--mut)' }); }
    p.line(x, y - 4, x, y + h, 'var(--ink)', 1.3); p.line(x, y + h, x + w + 4, y + h, 'var(--ink)', 1.3);
    p.text(x + 2, y - 10, yl, { a: 'start' }); p.text(x + w + 4, y + h + 33, xl, { a: 'end' });
  }
  X(v) { return this.x + (v - this.xn) / (this.xm - this.xn) * this.w; }
  Y(v) { return this.y + this.h - (v - this.yn) / (this.ym - this.yn) * this.h; }
  curve(xs, ys, from, to, c, w = 2.2, dash) {
    let d = ''; for (let i = from; i <= to; i++) d += `${d ? 'L' : 'M'}${this.X(xs[i]).toFixed(1)} ${this.Y(ys[i]).toFixed(1)}`;
    if (d) this.p.path(d, { stroke: c, 'stroke-width': w, 'stroke-dasharray': dash, 'stroke-linejoin': 'round' });
  }
  // ευθεία από το (x1, y1) με κλίση m, κομμένη στο πλαίσιο
  ray(x1, y1, m, c, dash = '6 4') { const x2 = Math.min(this.xm, x1 + (this.ym - y1) / m); this.p.line(this.X(x1), this.Y(y1), this.X(x2), this.Y(y1 + m * (x2 - x1)), c, 1.6, dash); }
  dot(x, y, c, r = 5) { this.p.e('circle', { cx: this.X(x), cy: this.Y(y), r, fill: c, stroke: 'var(--bg)', 'stroke-width': 1.5 }); }
}

// Από τον αριθμό μητρώου βγαίνουν πάντα οι ίδιες μικρές διαφορές: vary('860', 1) στο [-1, 1]
function vary(id, k) {
  if (!id) return 0;
  let a = 2166136261 ^ (k * 7919); for (const c of id) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  a = Math.imul(a ^ a >>> 15, a | 1); a ^= a + Math.imul(a ^ a >>> 7, a | 61);
  return ((a ^ a >>> 14) >>> 0) / 2147483648 - 1;
}
const cleanId = v => typeof v === 'string' ? v.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 14) : '';

// κίνηση της μεταβλητής p από 0 ως 1
function player(lab, btn, { secs = 12, start, stop }) {
  let on = false, t0 = 0;
  const set = v => { on = v; btn.textContent = v ? stop : start; btn.setAttribute('aria-pressed', v); };
  const step = t => { if (!on) return; const s = lab.state; s.p = Math.min(1, s.p + Math.min(.05, (t - t0) / 1000 / secs)); t0 = t; lab.update(); if (s.p >= 1) set(false); else requestAnimationFrame(step); };
  btn.addEventListener('click', () => { if (on) return set(false); if (lab.state.p >= 1) lab.state.p = 0; lab.state.u = 0; set(true); t0 = performance.now(); requestAnimationFrame(step); });
  set(false); return { stop: () => set(false) };
}

// Φύλλο εργασίας. rows() → [{ l, u, v | lo+hi, tol, how }], cols: επικεφαλίδες, now(): τρέχουσα μέτρηση, all(): όλες
class Sheet {
  constructor(host, lab, o) {
    Object.assign(this, { lab, o, key: null, rec: [] });
    this.id = h('input', { type: 'text', id: 'am', autocomplete: 'off', maxlength: 14 });
    this.id.addEventListener('change', () => { lab.state.am = cleanId(this.id.value); lab.state.p = 0; lab.update(); });
    this.tbl = h('div', { class: 'scroll' }); this.res = h('div', { class: 'res' }); this.msg = h('p', { class: 'say', 'aria-live': 'polite', hidden: '' });
    this.show = h('button', { onclick: () => this.solve() }, 'Δείξε τη λύση');
    host.append(h('h2', {}, 'Φύλλο εργασίας'),
      h('div', { class: 'am' }, h('label', { for: 'am' }, 'Αριθμός μητρώου, για δικό σου δοκίμιο'), this.id),
      h('p', { class: 'note' }, 'Κάθε αριθμός δίνει λίγο διαφορετικές διαστάσεις και αντοχές. Χωρίς αριθμό δουλεύεις με το δοκίμιο αναφοράς. Τίποτα δεν αποστέλλεται.'),
      h('h3', {}, 'Μετρήσεις'), this.tbl,
      h('div', { class: 'chips noprint' }, o.now ? h('button', { onclick: () => this.add() }, o.add || 'Κατέγραψε την ένδειξη') : '', o.all ? h('button', { onclick: () => this.csv() }, 'Όλες οι μετρήσεις για Excel') : ''),
      h('h3', {}, 'Αποτελέσματα'), this.res,
      h('div', { class: 'chips noprint' }, h('button', { onclick: () => this.check() }, 'Έλεγξε τις απαντήσεις'), this.show, h('button', { onclick: () => print() }, 'Εκτύπωση')), this.msg);
  }
  // καλείται σε κάθε σχεδίαση· αδειάζει το φύλλο όταν αλλάξει το δοκίμιο
  sync(key) {
    if (document.activeElement !== this.id) this.id.value = this.lab.state.am || '';
    this.show.hidden = !!this.lab.state.am;
    if (key === this.key) return; this.key = key; this.rec = []; this.msg.hidden = true; this.table();
    this.rows = this.o.rows().map((r, i) => { const inp = h('input', { type: 'text', inputmode: 'decimal', id: 'r' + i, autocomplete: 'off' }), out = h('span', { class: 'out' }); return { ...r, inp, out, el: h('div', { class: 'r' }, h('label', { for: 'r' + i, rich: r.l }), h('div', { class: 'n' }, inp, h('span', {}, r.u || '')), out) }; });
    this.res.replaceChildren(...this.rows.map(r => r.el));
  }
  table() {
    this.tbl.replaceChildren(this.rec.length ? h('table', {}, h('thead', {}, h('tr', {}, ...this.o.cols.map(c => h('th', { rich: c })))), h('tbody', {}, ...this.rec.map(r => h('tr', {}, ...r.map(v => h('td', {}, typeof v === 'number' ? f3(v, 4) : v)))))) : h('p', { class: 'note' }, this.o.empty));
  }
  add() { const r = this.o.now(); if (!r) return; if (this.o.many) this.rec = r; else this.rec.push(r); this.table(); }
  csv() {
    const cell = v => typeof v === 'number' ? String(v).replace('.', ',') : v, plain = s => s.replace(/[*_]/g, '');
    const txt = '\ufeff' + [this.o.cols.map(plain), ...this.o.all()].map(r => r.map(cell).join(';')).join('\r\n');
    const a = h('a', { href: URL.createObjectURL(new Blob([txt], { type: 'text/csv' })), download: this.o.file + '.csv' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  check() {
    let ok = 0, n = 0;
    for (const r of this.rows) {
      const s = r.inp.value.replace(/\s/g, '').replace(',', '.').replace('\u2212', '-'), x = parseFloat(s); r.el.className = 'r';
      if (!s || !isFinite(x)) { r.out.textContent = ''; continue; }
      n++; const [lo, hi] = Sheet.range(r), good = v => v >= lo && v <= hi;
      if (good(x)) { ok++; r.el.classList.add('ok'); r.out.textContent = 'Σωστό'; continue; }
      r.el.classList.add('no'); const k = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].find(e => good(x * 10 ** e));
      r.out.replaceChildren(); rich(r.out, good(-x) ? 'Έλεγξε το πρόσημο.' : k ? 'Τα ψηφία είναι σωστά, οι μονάδες όχι.' : r.how);
    }
    this.msg.hidden = false; this.msg.textContent = n ? `Σωστά ${ok} από ${this.rows.length}.` : 'Συμπλήρωσε πρώτα μία τουλάχιστον τιμή.';
  }
  solve() { for (const r of this.rows) { r.el.className = 'r sol'; r.out.replaceChildren(); const [lo, hi] = Sheet.range(r); rich(r.out, (r.lo !== undefined ? `Από ${f3(lo)} ως ${f3(hi)}. ` : `${f3(r.v)}. `) + r.how); } }
  static range(r) { return r.lo !== undefined ? [r.lo, r.hi] : [r.v - Math.abs(r.v) * (r.tol || .015), r.v + Math.abs(r.v) * (r.tol || .015)]; }
}
