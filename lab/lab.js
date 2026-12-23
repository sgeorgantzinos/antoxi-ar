// Κοινά εργαλεία των εργαστηρίων: αριθμοί, SVG, ρυθμιστές, παραδείγματα, κοινοποίηση.
'use strict';
const NS = 'http://www.w3.org/2000/svg';
const $ = s => document.querySelector(s);

// τρία σημαντικά ψηφία, υποδιαστολή κόμμα
function f3(v, sig = 3) {
  if (!isFinite(v)) return '–';
  if (Math.abs(v) < 5e-7) return '0';
  const d = Math.min(6, Math.max(0, sig - 1 - Math.floor(Math.log10(Math.abs(v)))));
  let s = Math.abs(v).toFixed(d);
  if (s.includes('.')) s = s.replace(/\.?0+$/, '');
  let [a, b] = s.split('.');
  if (a.length > 4) a = a.replace(/\B(?=(\d{3})+$)/g, '\u202f');
  return (v < 0 && +s !== 0 ? '\u2212' : '') + a + (b ? ',' + b : '');
}
const trim = v => String(+v.toFixed(6)).replace('.', ',').replace('-', '\u2212');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d;

// «*σ*_x_» : πλάγια και δείκτης, σε HTML ή SVG
function rich(node, str, svg) {
  let sub = false;
  for (const p of str.split(/(\*[^*]+\*|_[^_]+_)/).filter(Boolean)) {
    const it = p[0] === '*' && p.length > 2, sb = p[0] === '_' && p.length > 2;
    const t = document.createElementNS(svg ? NS : 'http://www.w3.org/1999/xhtml', svg ? 'tspan' : it ? 'i' : sb ? 'sub' : 'span');
    t.textContent = it || sb ? p.slice(1, -1) : p;
    if (svg) { if (it) t.setAttribute('class', 'i'); if (sb) { t.setAttribute('dy', 4); t.setAttribute('font-size', '10'); t.style.fontSize = '10px'; } else if (sub) t.setAttribute('dy', -4); }
    node.append(t); sub = sb;
  }
  return node;
}
function h(tag, at = {}, ...kids) {
  const e = document.createElement(tag);
  for (const k in at) if (k.startsWith('on')) e.addEventListener(k.slice(2), at[k]); else if (k === 'rich') rich(e, at[k]); else if (at[k] != null) e.setAttribute(k, at[k]);
  e.append(...kids); return e;
}

// σχεδίαση SVG σε πραγματικά pixel
class Pic {
  constructor(svg, title) { this.svg = svg; svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', title); }
  begin(H) {
    this.W = Math.max(300, this.svg.clientWidth || 600); this.H = H; this.boxes = [];
    this.svg.setAttribute('viewBox', `0 0 ${this.W} ${H}`);
    this.svg.replaceChildren(); this.g = this.svg;
    this.e('defs').innerHTML = '<linearGradient id="st" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#a9c6dc"/><stop offset="1" stop-color="#5b84a3"/></linearGradient>';
  }
  e(t, a = {}, p = this.g) { const n = document.createElementNS(NS, t); for (const k in a) if (a[k] != null) n.setAttribute(k, a[k]); p.append(n); return n; }
  line(x1, y1, x2, y2, c, w = 1.5, dash) { return this.e('line', { x1, y1, x2, y2, stroke: c, 'stroke-width': w, 'stroke-dasharray': dash }); }
  path(d, a) { return this.e('path', { fill: 'none', d, ...a }); }
  text(x, y, s, { c, a = 'middle', b, size } = {}) { const t = this.e('text', { x, y, 'text-anchor': a }); if (c) t.style.fill = c; if (b) t.style.fontWeight = 700; if (size) t.style.fontSize = size + 'px'; return rich(t, s, true); }
  // ετικέτα που παραλείπεται αν πέφτει πάνω σε άλλη
  tag(x, y, s, o = {}) {
    const w = s.replace(/[*_]/g, '').length * 7.2 + 4, l = o.a === 'start' ? x : o.a === 'end' ? x - w : x - w / 2, r = [l, y - 12, l + w, y + 3];
    if (!o.force && this.boxes.some(q => q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1])) return false;
    this.boxes.push(r); this.text(x, y, s, o); return true;
  }
  arrow(x1, y1, x2, y2, c, w = 2.2, hd = 8) {
    const l = Math.hypot(x2 - x1, y2 - y1); if (l < 1) return;
    const ux = (x2 - x1) / l, uy = (y2 - y1) / l, k = Math.min(hd, l * .7);
    this.line(x1, y1, x2 - ux * k * .8, y2 - uy * k * .8, c, w);
    this.e('path', { fill: c, d: `M${x2} ${y2}L${x2 - ux * k - uy * k * .45} ${y2 - uy * k + ux * k * .45}L${x2 - ux * k + uy * k * .45} ${y2 - uy * k - ux * k * .45}Z` });
  }
  hit(id, a) { return this.e('rect', { fill: 'transparent', 'data-drag': id, ...a }); }
}
// σύρσιμο: fn(id, x, y) σε συντεταγμένες του σχήματος
function dragging(svg, fn) {
  let id = null, off = [0, 0];
  const at = e => { const r = svg.getBoundingClientRect(), k = svg.viewBox.baseVal.width / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  svg.addEventListener('pointerdown', e => {
    const t = e.target.closest('[data-drag]'); if (!t) return;
    id = t.dataset.drag; const [x, y] = at(e); off = [x - (+t.dataset.x || x), y - (+t.dataset.y || y)];
    svg.setPointerCapture(e.pointerId); svg.classList.add('drag'); e.preventDefault();
  });
  svg.addEventListener('pointermove', e => { if (id === null) return; const [x, y] = at(e); fn(id, x - off[0], y - off[1]); });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) svg.addEventListener(k, () => { id = null; svg.classList.remove('drag'); });
}

// ρυθμιστής με μπάρα και πεδίο αριθμού. Ο Lab τους συγχρονίζει όλους σε κάθε αλλαγή.
let uid = 0;
class Lab {
  constructor({ name, state, clean, draw, presets, keep = false }) {
    // keep(state): ποιο παράδειγμα μένει επιλεγμένο όσο προχωρά ένα πείραμα
    Object.assign(this, { name, clean, drawFn: draw, presets, keep, ctl: [], state: clean(state) });
  }
  slider(host, o) {
    const id = 'c' + ++uid, lim = k => typeof o[k] === 'function' ? o[k]() : o[k];
    const r = h('input', { type: 'range', id: id + 'r', step: o.step }), n = h('input', { type: 'text', inputmode: 'decimal', id });
    const lab = h('label', { for: id, rich: o.label }); r.setAttribute('aria-label', lab.textContent + ', ' + o.unit); 
    const box = h('div', { class: 'c', style: o.color ? `--k:${o.color}` : null }, lab, h('div', { class: 'n' }, n, h('span', {}, o.unit)), r);
    const put = v => { if (!isFinite(v)) return; o.set(clamp(v, lim('min'), lim('max'))); this.update(); };
    r.addEventListener('input', () => put(+r.value));
    n.addEventListener('change', () => { put(parseFloat(n.value.replace(/\s/g, '').replace(',', '.').replace('\u2212', '-'))); this.sync(true); });
    host.append(box);
    const c = { box, sync: force => {
      r.min = lim('min'); r.max = lim('max'); r.value = o.get(); r.setAttribute('aria-valuetext', trim(o.get()) + ' ' + o.unit);
      if (force || document.activeElement !== n) n.value = trim(o.dec == null ? o.get() : +o.get().toFixed(o.dec));
      if (o.show) box.hidden = !o.show();
    } };
    this.ctl.push(c); c.sync(); return c;
  }
  select(host, o) {
    const id = 'c' + ++uid, s = h('select', { id }, ...o.options.map(([v, t]) => h('option', { value: v }, t)));
    const box = h('div', { class: 'sel' }, h('label', { for: id, rich: o.label }), s);
    s.addEventListener('change', () => { o.set(s.value); this.update(); });
    host.append(box);
    const c = { box, sync: () => { s.value = o.get(); if (o.show) box.hidden = !o.show(); } }; this.ctl.push(c); c.sync(); return c;
  }
  check(host, o) {
    const i = h('input', { type: 'checkbox' }), box = h('label', { class: 'check' }, i, h('span', { rich: o.label }));
    i.addEventListener('change', () => { o.set(i.checked); this.update(); }); host.append(box);
    const c = { box, sync: () => { i.checked = !!o.get(); if (o.show) box.hidden = !o.show(); } }; this.ctl.push(c); c.sync(); return c;
  }
  drop(box) { this.ctl = this.ctl.filter(c => !box.contains(c.box)); }
  sync(force) { this.ctl.forEach(c => c.sync(force)); }
  update(preset = null) {
    this.state = this.clean(this.state); this.sync(); this.drawFn(this.state);
    this.cur = preset ?? (this.keep ? this.keep(this.state) : null); this.chips?.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === this.cur));
  }
  load(id) { this.state = this.clean(structuredClone(this.presets[id].s)); this.onload?.(); this.update(id); }
  start() {
    this.chips = $('#presets');
    const ref = (window.VIVLIO || {})[this.name] || {};
    for (const id in this.presets) this.chips.append(h('button', { 'data-p': id, 'aria-pressed': 'false', onclick: () => { this.load(id); history.replaceState(null, '', '#' + id); } }, this.presets[id].t, ...(ref[id] ? [h('small', {}, ref[id])] : [])));
    const go = () => {
      const k = location.hash.slice(1);
      if (Object.hasOwn(this.presets, k)) return this.load(k);
      if (k.startsWith('s=')) try { this.state = this.clean(JSON.parse(decodeURIComponent(k.slice(2)))); this.onload?.(); return this.update(); } catch { /* άκυρος σύνδεσμος: ανοίγει το πρώτο παράδειγμα */ }
      this.load(Object.keys(this.presets)[0]);
    };
    addEventListener('hashchange', go); go();
    let w = 0; new ResizeObserver(() => { const n = $('.fig').clientWidth; if (n !== w) { w = n; this.drawFn(this.state); } }).observe($('.fig'));
    const s = $('#share');
    s?.addEventListener('click', async () => {
      const url = location.href.split('#')[0] + '#' + (!this.keep && this.cur || 's=' + encodeURIComponent(JSON.stringify(this.state)));
      history.replaceState(null, '', url);
      try { await navigator.clipboard.writeText(url); s.textContent = 'Αντιγράφηκε'; } catch { s.textContent = 'Ο σύνδεσμος είναι στη γραμμή διευθύνσεων'; }
      setTimeout(() => { s.textContent = 'Αντιγραφή συνδέσμου'; }, 2500);
    });
  }
}
function tiles(list) { $('#tiles').replaceChildren(...list.map(([l, v, c]) => h('div', { style: c ? `--c:${c}` : null }, h('span', { rich: l }), h('b', {}, v)))); }
