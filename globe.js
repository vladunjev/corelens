/* Interactive globe: canvas + d3 orthographic projection.
   Drag to rotate, wheel or pinch to zoom, click a mine to select it. */
(function () {
  const RAD = Math.PI / 180;
  const CELL = 0.012; // claim block size in degrees of latitude (about 1.3 km)
  const ACCENT = '214,174,90';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  class Globe {
    constructor(host, opts) {
      this.host = host;
      this.o = Object.assign({ wheel: true, spin: true, minK: 0.85, maxK: 1400, pad: 26, autoResume: 0,
        onSelect() {}, onHover() {}, onView() {}, onSpin() {} }, opts);
      this.canvas = document.createElement('canvas');
      this.canvas.tabIndex = 0;
      this.canvas.setAttribute('role', 'img');
      this.canvas.setAttribute('aria-label', this.o.label || 'Globe showing mine locations. Arrow keys rotate, plus and minus zoom.');
      host.prepend(this.canvas);
      this.ctx = this.canvas.getContext('2d');
      this.proj = d3.geoOrthographic().clipAngle(90).precision(0.4);
      this.path = d3.geoPath(this.proj, this.ctx);
      this.rot = this.o.rot || [100, -22]; this.k = 1;
      this.mines = []; this.sel = null; this.hov = null; this.pts = [];
      this.spin = this.o.spin; this.resumeAt = 0; this.fly = null; this.dirty = true; this.last = 0;
      this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.grat = d3.geoGraticule10();
      this.geo = null;
      new ResizeObserver(() => this.resize()).observe(host);
      this.resize(); this.bind();
      const loop = t => { if (this.dead) return; this.tick(t); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }

    setGeo(lo, hi) { this.geo = { lo, hi: hi || (this.geo && this.geo.hi) }; this.dirty = true; }
    setMines(m) { this.mines = m; this.dirty = true; }
    setFocus(props) { this.focus = props && props.length ? props : null; this.dirty = true; }
    setFacilities(f) { this.fac = f || []; this.dirty = true; }
    select(id) { this.sel = id; this.dirty = true; }
    setSpin(on) { this.spin = on; this.o.onSpin(on); }

    resize() {
      const w = this.host.clientWidth, h = this.host.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = w; this.h = h; this.dpr = dpr;
      this.canvas.width = w * dpr; this.canvas.height = h * dpr;
      this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
      this.baseR = Math.max(60, Math.min(w, h) / 2 - this.o.pad);
      this.dirty = true;
    }

    tick(t) {
      const dt = Math.min(64, t - this.last); this.last = t;
      if (!this.host.offsetParent || !this.w) return;
      if (this.fly) {
        const f = this.fly, p = clamp((t - f.t0) / f.dur, 0, 1), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        this.rot = [f.r0[0] + f.dl * e, f.r0[1] + (f.r1[1] - f.r0[1]) * e];
        this.k = Math.exp(f.l0 + (f.l1 - f.l0) * e - Math.sin(Math.PI * e) * f.hop);
        if (p >= 1) this.fly = null;
        this.dirty = true;
      } else if (this.spin && !this.drag && this.sel == null && !this.reduced && this.k < 3 && t > this.resumeAt) {
        this.rot[0] += dt * 0.005; this.dirty = true;
      }
      if (this.dirty) { this.dirty = false; this.draw(); }
    }

    flyTo(lon, lat, k, dur) {
      const r1 = [-lon, -lat];
      let dl = (r1[0] - this.rot[0]) % 360; if (dl > 180) dl -= 360; if (dl < -180) dl += 360;
      const l0 = Math.log(this.k), l1 = Math.log(clamp(k, this.o.minK, this.o.maxK));
      if (this.reduced) { this.rot = r1; this.k = Math.exp(l1); this.dirty = true; return; }
      const dist = d3.geoDistance([-this.rot[0], -this.rot[1]], [lon, lat]);
      const hop = dist > 0.15 ? Math.max(0, Math.min(l0, l1) - Math.log(1.4)) : 0;
      this.fly = { t0: performance.now(), dur: dur || 1700, r0: this.rot.slice(), r1, dl, l0, l1, hop };
    }
    flyToMine(m, dur) { // zoom until the outline fills about a third of the view
      if (!m.cells || !m.cells.length) return this.flyTo(m.lon, m.lat, 9, dur);
      const span = k => { const v = m.cells.map(c => c[k]); return Math.max(...v) - Math.min(...v) + 1; };
      const k = 0.34 * Math.min(this.w, this.h) / (Math.max(span(0), span(1)) * CELL * RAD * this.baseR);
      this.flyTo(m.lon, m.lat, k, dur);
    }
    zoomBy(f) { this.fly = null; this.k = clamp(this.k * f, this.o.minK, this.o.maxK); this.dirty = true; }
    reset() { this.flyTo(-this.rot[0], 20, 1, 1100); }

    bind() {
      const c = this.canvas, ptrs = new Map();
      let start = null, pinch = null, moved = 0;
      const pos = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      c.addEventListener('pointerdown', e => {
        c.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, pos(e)); this.fly = null; moved = 0;
        if (ptrs.size === 1) { start = { p: pos(e), rot: this.rot.slice() }; this.drag = true; }
        if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: this.k }; }
      });
      c.addEventListener('pointermove', e => {
        const p = pos(e);
        if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, p);
        if (ptrs.size === 2 && pinch) {
          const [a, b] = [...ptrs.values()];
          this.k = clamp(pinch.k * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d, this.o.minK, this.o.maxK);
          moved = 99; this.dirty = true; return;
        }
        if (this.drag && start && ptrs.size === 1) {
          const dx = p[0] - start.p[0], dy = p[1] - start.p[1], deg = 1 / (this.baseR * this.k * RAD);
          moved = Math.max(moved, Math.hypot(dx, dy));
          this.rot = [start.rot[0] + dx * deg, clamp(start.rot[1] - dy * deg, -88, 88)];
          this.dirty = true; this.o.onHover(null); return;
        }
        const hit = this.hit(p[0], p[1]);
        if ((hit && hit.id) !== this.hov) { this.hov = hit ? hit.id : null; this.dirty = true; }
        c.style.cursor = hit ? 'pointer' : 'grab';
        this.o.onHover(hit, e.clientX, e.clientY);
      });
      const up = e => {
        const was = ptrs.size; ptrs.delete(e.pointerId);
        if (was === 1 && this.drag) {
          this.drag = false;
          if (moved < 5) { const p = pos(e), hit = this.hit(p[0], p[1]); this.o.onSelect(hit || null); }
          else if (this.o.autoResume) this.resumeAt = performance.now() + this.o.autoResume;
          else if (this.spin) this.setSpin(false);
        }
        if (ptrs.size < 2) pinch = null;
        if (ptrs.size === 1) start = { p: [...ptrs.values()][0], rot: this.rot.slice() };
      };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
      c.addEventListener('pointerleave', () => { if (this.hov) { this.hov = null; this.dirty = true; } this.o.onHover(null); });
      if (this.o.wheel) c.addEventListener('wheel', e => { e.preventDefault(); this.zoomBy(Math.exp(-e.deltaY * 0.0018)); }, { passive: false });
      c.addEventListener('dblclick', () => this.o.wheel && this.zoomBy(2));
      c.addEventListener('keydown', e => {
        const s = 12 / Math.sqrt(this.k);
        const m = { ArrowLeft: [s, 0], ArrowRight: [-s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
        if (m) { this.rot = [this.rot[0] + m[0], clamp(this.rot[1] + m[1], -88, 88)]; this.fly = null; this.dirty = true; e.preventDefault(); }
        else if (e.key === '+' || e.key === '=') this.zoomBy(1.5);
        else if (e.key === '-') this.zoomBy(1 / 1.5);
      });
    }

    drawLinks() { // dotted lines from each chosen property to its nearest town, city, port, airport and power plant
      const ctx = this.ctx, center = [-this.rot[0], -this.rot[1]], vis = p => d3.geoDistance(p, center) < 1.5, labels = [];
      const STY = { town: ['#e8ecf2', 'dot'], city: ['#e8ecf2', 'dot'], port: ['#4fd1c5', 'sq'], airport: ['#8ab4ff', 'tri'], power: ['#f2c94c', 'dia'] };
      const mark = (q, kind, col, s) => { ctx.fillStyle = col; ctx.beginPath();
        if (kind === 'sq') ctx.rect(q[0] - s, q[1] - s, 2 * s, 2 * s);
        else if (kind === 'tri') { ctx.moveTo(q[0], q[1] - s * 1.3); ctx.lineTo(q[0] + s * 1.2, q[1] + s); ctx.lineTo(q[0] - s * 1.2, q[1] + s); ctx.closePath(); }
        else if (kind === 'dia') { ctx.moveTo(q[0], q[1] - s * 1.4); ctx.lineTo(q[0] + s * 1.4, q[1]); ctx.lineTo(q[0], q[1] + s * 1.4); ctx.lineTo(q[0] - s * 1.4, q[1]); ctx.closePath(); }
        else if (kind === 'fac') { ctx.rect(q[0] - s * 1.3, q[1] - s * 1.3, 2.6 * s, 2.6 * s); }
        else ctx.arc(q[0], q[1], s, 0, 7);
        ctx.fill(); ctx.strokeStyle = '#0a0d12'; ctx.lineWidth = 1.5; ctx.stroke(); };
      ctx.save(); ctx.lineCap = 'round';
      const seg = (from, to, col, dash, km) => { if (!vis(from) || !vis(to)) return null; const a = this.proj(from), b = this.proj(to); if (!a || !b) return null;
        ctx.setLineDash(dash); ctx.strokeStyle = col; ctx.globalAlpha = 0.65; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.globalAlpha = 1; ctx.setLineDash([]);
        if (km != null && Math.hypot(b[0] - a[0], b[1] - a[1]) > 80) labels.push([km + ' km', (a[0] + b[0]) / 2 + 5, (a[1] + b[1]) / 2, 'rgba(232,236,242,.7)']); return b; };
      const seen = new Set();
      for (const m of this.focus || []) for (const [k, lat, lon, name, km] of m.links || []) {
        const [col, kind] = STY[k] || STY.town, b = seg([m.lon, m.lat], [lon, lat], col, [2, 4], km); if (!b) continue;
        const key = k + name; if (seen.has(key)) continue; seen.add(key); mark(b, kind, col, 3.4); labels.push([name, b[0] + 8, b[1] - 7, 'rgba(232,236,242,.9)']);
      }
      for (const f of this.fac || []) { // smelters, refineries and plants the chosen company owns or sends product to
        if (!vis([f.lon, f.lat])) continue;
        for (const m of (this.focus || []).filter(m => f.mines.includes(m.id))) seg([m.lon, m.lat], [f.lon, f.lat], '#ff8a5c', [6, 4], f.km ? f.km[m.id] : null);
        const q = this.proj([f.lon, f.lat]); if (!q) continue; mark(q, 'fac', '#ff8a5c', 3.6); labels.push([f.name, q[0] + 9, q[1] - 8, 'rgba(255,190,160,.95)']);
      }
      ctx.font = '500 12px Barlow, system-ui, sans-serif'; ctx.textBaseline = 'middle';
      for (const [t, x, y, c] of labels) { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,13,18,.85)'; ctx.strokeText(t, x, y); ctx.fillStyle = c; ctx.fillText(t, x, y); }
      ctx.restore();
    }

    hit(x, y) {
      let best = null, bd = 1e9;
      for (const p of this.pts) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < Math.max(p.r + 7, 13) && d < bd) { bd = d; best = p.m; }
      }
      return best;
    }

    draw() {
      const { ctx, w, h, dpr } = this, R = this.baseR * this.k, cx = w / 2, cy = h / 2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      this.proj.translate([cx, cy]).scale(R).rotate([this.rot[0], this.rot[1]]).clipExtent([[-2, -2], [w + 2, h + 2]]);
      const path = this.path, sphere = { type: 'Sphere' };

      if (this.k < 2.2) { // atmosphere
        const g = ctx.createRadialGradient(cx, cy, R * 0.97, cx, cy, R * 1.16);
        g.addColorStop(0, 'rgba(86,146,226,.30)'); g.addColorStop(0.35, 'rgba(86,146,226,.10)'); g.addColorStop(1, 'rgba(86,146,226,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.16, 0, 7); ctx.fill();
      }
      const og = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.05, cx, cy, R);
      og.addColorStop(0, '#172335'); og.addColorStop(1, '#0b1119');
      ctx.fillStyle = og; ctx.beginPath(); path(sphere); ctx.fill();

      // graticule: global when zoomed out, local and finer when zoomed in
      let grat = this.grat;
      if (this.k >= 5) {
        const step = this.k < 20 ? 2 : this.k < 80 ? 0.5 : 0.1, lon = -this.rot[0], lat = -this.rot[1];
        const span = step * 14, snap = v => Math.round(v / step) * step;
        grat = d3.geoGraticule().extent([[snap(lon) - span, clamp(snap(lat) - span, -88, 88)], [snap(lon) + span, clamp(snap(lat) + span, -88, 88)]])
          .step([step, step]).precision(step / 4)();
      }
      ctx.strokeStyle = this.k >= 5 ? 'rgba(226,232,244,.1)' : 'rgba(226,232,244,.055)'; ctx.lineWidth = 1; ctx.beginPath(); path(grat); ctx.stroke();

      if (this.geo) {
        const g = this.k >= 3 && this.geo.hi ? this.geo.hi : this.geo.lo;
        ctx.fillStyle = '#273242'; ctx.beginPath(); path(g.land); ctx.fill();
        ctx.strokeStyle = 'rgba(226,232,244,.10)'; ctx.lineWidth = 0.7; ctx.beginPath(); path(g.borders); ctx.stroke();
        ctx.strokeStyle = 'rgba(226,232,244,.28)'; ctx.lineWidth = 0.9; ctx.beginPath(); path(g.land); ctx.stroke();
      }
      if (this.k < 6) { // light from the upper left, limb falls into shadow
        const sg = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.1, cx, cy, R);
        sg.addColorStop(0, 'rgba(255,255,255,.07)'); sg.addColorStop(0.55, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,.5)');
        ctx.fillStyle = sg; ctx.beginPath(); path(sphere); ctx.fill();
      }
      ctx.strokeStyle = `rgba(${ACCENT},.45)`; ctx.lineWidth = 1; ctx.beginPath(); path(sphere); ctx.stroke();

      // map shows mine locations only; distances live in the side panel

      // mines and their outlines
      const center = [-this.rot[0], -this.rot[1]], cellPx = R * CELL * RAD, pts = [], P = (lon, lat) => this.proj([lon, lat]);
      const labels = [];
      for (const m of this.mines) {
        if (d3.geoDistance([m.lon, m.lat], center) > 1.52) continue;
        const p = P(m.lon, m.lat);
        if (p[0] < -200 || p[1] < -200 || p[0] > w + 200 || p[1] > h + 200) continue;
        const sel = m.id === this.sel, hov = m.id === this.hov;
        if (cellPx >= 2.2 && m.cells && m.cells.length) {
          const a = clamp((cellPx - 2.2) / 5, 0, 1), dLon = CELL / Math.cos(m.lat * RAD);
          const corner = (i, j) => P(m.lon + (i - 0.5) * dLon, m.lat + (j - 0.5) * CELL);
          ctx.fillStyle = `rgba(${ACCENT},${(sel ? 0.26 : 0.13) * a})`;
          ctx.beginPath();
          for (const [i, j] of m.cells) {
            const q = [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)];
            ctx.moveTo(q[0][0], q[0][1]); for (let n = 1; n < 4; n++) ctx.lineTo(q[n][0], q[n][1]); ctx.closePath();
          }
          ctx.fill();
          if (cellPx > 14) { // internal block lines
            ctx.strokeStyle = `rgba(${ACCENT},.16)`; ctx.lineWidth = 1; ctx.stroke();
          }
          ctx.beginPath();
          for (const [i, j] of m.cells) {
            const e = [[0, -1, [i, j], [i + 1, j]], [1, 0, [i + 1, j], [i + 1, j + 1]], [0, 1, [i + 1, j + 1], [i, j + 1]], [-1, 0, [i, j + 1], [i, j]]];
            for (const [di, dj, a0, b0] of e) {
              if (m.cellSet.has((i + di) + ',' + (j + dj))) continue;
              const s = corner(a0[0], a0[1]), t = corner(b0[0], b0[1]);
              ctx.moveTo(s[0], s[1]); ctx.lineTo(t[0], t[1]);
            }
          }
          ctx.save();
          if (sel) { ctx.shadowColor = `rgba(${ACCENT},.9)`; ctx.shadowBlur = 14; }
          ctx.strokeStyle = `rgba(${ACCENT},${(sel ? 1 : 0.75) * a})`; ctx.lineWidth = sel ? 2.4 : 1.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          ctx.stroke(); ctx.restore();
        }
        const r = cellPx >= 8 ? 4.5 : m.r;
        ctx.beginPath(); ctx.arc(p[0], p[1], r + 2, 0, 7); ctx.fillStyle = '#0a0d12'; ctx.fill();
        ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7);
        if (m.stage === 'Operating') { ctx.fillStyle = `rgb(${ACCENT})`; ctx.fill(); }
        else { ctx.fillStyle = '#0a0d12'; ctx.fill(); ctx.strokeStyle = `rgb(${ACCENT})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1], r - 1, 0, 7); ctx.stroke(); }
        if (sel || hov) {
          ctx.beginPath(); ctx.arc(p[0], p[1], r + 7, 0, 7);
          ctx.strokeStyle = sel ? `rgb(${ACCENT})` : 'rgba(232,236,242,.8)'; ctx.lineWidth = 1.5; ctx.stroke();
        }
        if (sel || hov || cellPx >= 3.5) labels.push([m.name, p[0] + r + 11, p[1]]);
        pts.push({ m, x: p[0], y: p[1], r });
      }
      ctx.font = '600 14px "Barlow Condensed", "Arial Narrow", sans-serif'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      for (const [t, x, y] of labels) {
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,13,18,.9)'; ctx.strokeText(t.toUpperCase(), x, y);
        ctx.fillStyle = '#e8ecf2'; ctx.fillText(t.toUpperCase(), x, y);
      }
      this.pts = pts;
      this.o.onView({ lon: ((center[0] + 540) % 360) - 180, lat: center[1], kmPerPx: 6371 / R, k: this.k });
    }
  }
  window.Globe = Globe;
})();
