/*
 * The rope.
 *
 * A chain of particles integrated with Verlet steps, held together by distance
 * constraints, and pulled back toward a rest shape by a soft spring on every
 * particle. The rest shape is a blend of two drawings (shape A → shape B, by
 * `mix`), so the same rope can be a knot, a straight rule, or a loop around an
 * email address, and travel between them physically instead of being tweened.
 *
 * Drawn on a canvas in one blue. Where the knot
 * crosses itself it reads as a real knot: every point of the rope carries a
 * depth (high where the knot passes over, low where it passes under), and the
 * rope is drawn back to front in short pieces, each one first erasing a band a
 * little wider than itself. So the rope has a border everywhere, all the time;
 * it only shows where one part lies over another, whatever the rope is doing.
 * A speckled grain is then rubbed out of the ink, like oil pastel on paper.
 */

const STEP = 1 / 60

export class Rope {
  constructor({ canvas, colors, stroke = 24, gap = 4, closed = false, knotIn = 'a', grain = true }) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.colors = colors // [[color, fromFraction, toFraction], ...] along the rope
    this.stroke = stroke
    this.gap = gap
    this.closed = closed
    this.knotIn = knotIn // which drawing is the knotted one: its crossings get over / under
    this.mix = 0
    this.reveal = 1
    this.n = 0
    this.grabbed = -1
    this.pointer = null
    this.maxPull = 200
    this.acc = 0
    this.awake = true
    this.crossings = []
    this.grain = grain ? makeGrain() : null
    this.highlight = -1 // index of a colour length to emphasise
    this.breathe = 0 // px: a slow wave through the rest drawing, so the knot is never dead still
    this.clock = 0
    this.emph = []
    this.same = false // A and B are the same knot, loose and tight: closed and crossed throughout
  }

  resize(w, h) {
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    this.w = w
    this.h = h
    this.dpr = dpr
    this.canvas.width = Math.round(w * dpr)
    this.canvas.height = Math.round(h * dpr)
    this.canvas.style.width = `${w}px`
    this.canvas.style.height = `${h}px`
    this.awake = true
  }

  /** Two rest drawings with the same number of points. Keeps the particles if
   *  the count is unchanged (a resize re-targets the rope, it doesn't reset it). */
  setShapes(a, b, { reset = false } = {}) {
    const n = a.length
    this.a = a
    this.b = b || a
    const keep = !reset && this.n === n
    this.n = n
    this.rest = new Float32Array(n * 2)
    if (!keep) {
      this.pos = new Float32Array(n * 2)
      this.prev = new Float32Array(n * 2)
    }
    this.computeRest()
    if (!keep) {
      this.pos.set(this.rest)
      this.prev.set(this.rest)
    }
    this.crossings = findCrossings(this.knotIn === 'a' ? a : this.b, this.closed)
    this.computeDepth()
    this.emph = this.colors.map(() => 0)
    this.awake = true
  }

  /** Depth along the rope, carried by the particles (so it travels with the
   *  rope when it is pulled or untied): +1 where the knot passes over, -1
   *  where it passes under, easing to 0 in between over about a rope's width. */
  computeDepth() {
    // Over / under along the knotted drawing, as whole-number heights. Every place where
    // two parts of the rope touch (centrelines closer than a rope plus its border) is a
    // contact; at a crossing the knot says which part is on top, where two parts only lie
    // alongside each other the choice is fixed once. The rope is cut into pieces at the
    // contacts' edges and each piece gets a height that puts it above everything it lies
    // on: two touching parts never share a height, so the drawing order is never arbitrary.
    const { n, crossings, closed } = this
    const shape = this.knotIn === 'a' ? this.a : this.b
    const link = Math.hypot(shape[1][0] - shape[0][0], shape[1][1] - shape[0][1]) || 4
    // touching = one part's border reaches the other's ink (rope + border), with room to spare for
    // the breathing wave and small pulls
    const touch = this.stroke + Math.max(this.gap * 3, 12)
    const self = Math.ceil((this.stroke * 2) / link) // a part's own neighbours along the rope don't count
    const apart = (i, j) => (closed ? Math.min(j - i, n - (j - i)) : j - i)
    // 1. touching pairs, grouped into contacts (pairs next to each other belong together)
    const key = (i, j) => i * n + j
    const pairs = new Set()
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (apart(i, j) <= self) continue
        const dx = shape[i][0] - shape[j][0]
        const dy = shape[i][1] - shape[j][1]
        if (dx * dx + dy * dy < touch * touch) pairs.add(key(i, j))
      }
    }
    // 2. each touching pair gets an order: from the knot's nearest crossing inside its
    //    contact, or, for parts that only lie alongside, one fixed choice per contact
    const below = Array.from({ length: n }, () => [])
    const reaches = (from, to) => {
      // does `from` already lie (directly or not) on `to`?
      const st = [from]
      const vis = new Uint8Array(n)
      vis[from] = 1
      while (st.length) {
        const q = st.pop()
        if (q === to) return true
        for (const r of below[q]) if (!vis[r]) (vis[r] = 1), st.push(r)
      }
      return false
    }
    const seen = new Set()
    const groups = []
    for (const k0 of pairs) {
      if (seen.has(k0)) continue
      const group = []
      const stack = [k0]
      seen.add(k0)
      while (stack.length) {
        const k = stack.pop()
        const i = Math.floor(k / n)
        const j = k % n
        group.push([i, j])
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
          const kk = key(i + a, j + b)
          if (i + a >= 0 && j + b < n && pairs.has(kk) && !seen.has(kk)) seen.add(kk), stack.push(kk)
        }
      }
      let i0 = n, i1 = -1, j0 = n, j1 = -1
      for (const [i, j] of group) (i0 = Math.min(i0, i)), (i1 = Math.max(i1, i)), (j0 = Math.min(j0, j)), (j1 = Math.max(j1, j))
      const inside = crossings
        .map((cr) => ({ lo: Math.min(cr.over, cr.under), hi: Math.max(cr.over, cr.under), top: cr.over < cr.under }))
        .filter((x) => x.lo >= i0 - 1 && x.lo <= i1 + 1 && x.hi >= j0 - 1 && x.hi <= j1 + 1)
      groups.push({ group, inside })
    }
    // the knot's crossings first, then the parts that only lie alongside
    groups.sort((g, h) => (h.inside.length ? 1 : 0) - (g.inside.length ? 1 : 0))
    for (const { group, inside } of groups) {
      let top = null
      if (!inside.length) top = !group.some(([i, j]) => reaches(j, i)) // keep any order already implied
      for (const [i, j] of group) {
        let t = top
        if (inside.length) {
          let best = inside[0]
          for (const x of inside) if (Math.abs(i - x.lo) + Math.abs(j - x.hi) < Math.abs(i - best.lo) + Math.abs(j - best.hi)) best = x
          t = best.top
        }
        const [u, d] = t ? [i, j] : [j, i]
        if (!reaches(d, u)) below[u].push(d)
      }
    }
    // 3. heights: each point one above the highest point it lies on
    const h = new Int32Array(n).fill(-1)
    const height = (q) => {
      if (h[q] >= 0) return h[q]
      h[q] = 0
      let v = 0
      for (const r of below[q]) v = Math.max(v, height(r) + 1)
      return (h[q] = v)
    }
    const z = new Float32Array(n)
    for (let i = 0; i < n; i++) z[i] = height(i)
    this.z = z
  }

  /** Pull-through: instead of blending A into B, the rope slides along a fixed
   *  path (drawing A, then on round the page and back along the rule), so the
   *  knot comes undone the way a real one does: its free end threads back out
   *  through each crossing. The rope keeps its length, and its depth is read
   *  off the path, so each crossing keeps its over / under until the end has
   *  slipped through it. `stop` is the path point where the free end comes to
   *  rest; `drift` a sideways ease (px) while the knot is pulled. */
  setTrack(track) {
    if (!track) {
      this.track = null
      return
    }
    const { pts, stop, drift = 0 } = track
    const arc = new Float64Array(pts.length)
    for (let i = 1; i < pts.length; i++) arc[i] = arc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    // the path starts with drawing A, point for point: the knot's crossings sit at these arc lengths
    const cross = this.crossings.map((c) => ({ over: arc[c.over], under: arc[c.under] }))
    const link = arc[this.n - 1] / (this.n - 1)
    this.track = { pts, arc, cross, link, D: arc[stop], drift }
    this.zA = Float32Array.from(this.z) // over / under along the knotted drawing, which the path starts with
    this.z = new Float32Array(this.n)
    this.computeRest()
    this.awake = true
  }

  /** Over / under at `s` px along the path: the knotted drawing's profile, nothing beyond it. */
  depthAt(s) {
    const { arc } = this.track
    const last = this.n - 1
    if (s <= 0 || s >= arc[last]) return 0
    let lo = 0
    let hi = last
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1
      if (arc[m] <= s) lo = m
      else hi = m
    }
    return this.zA[s - arc[lo] < arc[hi] - s ? lo : hi]
  }

  /** A point on the path, `s` px along it. */
  trackAt(s) {
    const { pts, arc } = this.track
    let lo = 0
    let hi = arc.length - 1
    if (s <= 0) return pts[0]
    if (s >= arc[hi]) return pts[hi]
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1
      if (arc[m] <= s) lo = m
      else hi = m
    }
    const t = (s - arc[lo]) / (arc[hi] - arc[lo] || 1)
    return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t]
  }

  setMix(m) {
    if (m === this.mix) return
    // on the path, the particles are carried with the rope as it slides (any offset from
    // the hand or a wobble rides along), so the shape at a scroll position never lags
    const carry = this.track && this.rest ? this.rest.slice() : null
    this.mix = m
    if (this.rest) this.computeRest()
    if (carry) {
      for (let k = 0; k < carry.length; k++) {
        const d = this.rest[k] - carry[k]
        this.pos[k] += d
        this.prev[k] += d
      }
    }
    this.awake = true
  }

  setReveal(r) {
    this.reveal = r
    this.awake = true
  }

  computeRest() {
    const { a, b, rest, mix, n } = this
    const t = mix
    if (this.track) {
      const T = this.track
      const d = T.D * t
      const tx = T.drift * Math.sin(Math.PI * Math.min(1, t / 0.9)) ** 2
      const z = this.z
      for (let i = 0; i < n; i++) {
        const s = d + i * T.link
        const p = this.trackAt(s)
        rest[i * 2] = p[0] + tx
        rest[i * 2 + 1] = p[1]
        z[i] = this.depthAt(s)
      }
    } else {
      for (let i = 0; i < n; i++) {
        rest[i * 2] = a[i][0] + (b[i][0] - a[i][0]) * t
        rest[i * 2 + 1] = a[i][1] + (b[i][1] - a[i][1]) * t
      }
    }
    const k = this.knotIn === 'a' ? mix : 1 - mix
    const amp = this.breathe * (1 - Math.min(1, k * 3))
    if (amp > 0) {
      // along the normal, a long wave travelling round the loop
      const ring = this.isClosed()
      for (let i = 0; i < n; i++) {
        // an open rope's ends have one neighbour: don't wrap round to the far end
        const j = ring ? (i + 1) % n : Math.min(n - 1, i + 1)
        const h = ring ? (i + n - 1) % n : Math.max(0, i - 1)
        const tx = rest[j * 2] - rest[h * 2]
        const ty = rest[j * 2 + 1] - rest[h * 2 + 1]
        const l = Math.hypot(tx, ty) || 1
        const w = Math.sin(this.clock * 0.9 + (i / n) * Math.PI * 6) * amp
        rest[i * 2] += (-ty / l) * w
        rest[i * 2 + 1] += (tx / l) * w
      }
    }
  }

  /** Nearest particle to (x, y): { i, d }. */
  nearest(x, y) {
    let best = -1
    let bd = Infinity
    const lim = Math.floor(this.n * this.reveal)
    for (let i = 0; i < lim; i++) {
      const dx = this.pos[i * 2] - x
      const dy = this.pos[i * 2 + 1] - y
      const d = dx * dx + dy * dy
      if (d < bd) (bd = d), (best = i)
    }
    return { i: best, d: Math.sqrt(bd) }
  }

  /** Which coloured length a particle belongs to. */
  lengthOf(i) {
    const f = i / this.n
    return this.colors.findIndex(([, a, b]) => f >= a && f < b)
  }

  grab(i, x, y) {
    this.grabbed = i
    this.pointer = [x, y]
    this.awake = true
  }

  drag(x, y) {
    this.pointer = [x, y]
    this.awake = true
  }

  release() {
    this.grabbed = -1
    this.pointer = null
  }

  /** A small push, for life: used when the knot finishes drawing itself. */
  nudge(strength = 6) {
    for (let i = 0; i < this.n; i++) {
      const k = i * 2
      const s = Math.sin((i / this.n) * Math.PI * 6) * strength
      this.prev[k] -= s
      this.prev[k + 1] += s * 0.6
    }
    this.awake = true
  }

  update(dt) {
    this.acc = Math.min(this.acc + dt, STEP * 4)
    let stepped = false
    while (this.acc >= STEP) {
      this.acc -= STEP
      if (this.awake) this.step()
      stepped = true
    }
    // emphasis easing for the hovered colour length
    for (let c = 0; c < this.emph.length; c++) {
      const target = c === this.highlight ? 1 : 0
      const e = this.emph[c] + (target - this.emph[c]) * Math.min(1, dt * 12)
      if (Math.abs(e - this.emph[c]) > 0.001) this.awake = true
      this.emph[c] = e
    }
    return stepped
  }

  step() {
    const { pos, prev, rest, n } = this
    this.clock += STEP
    this.computeRest()
    let energy = 0
    const k = this.grabbed >= 0 ? 0.035 : 0.06
    for (let i = 0; i < n; i++) {
      const x = i * 2
      const y = x + 1
      const vx = (pos[x] - prev[x]) * 0.9
      const vy = (pos[y] - prev[y]) * 0.9
      prev[x] = pos[x]
      prev[y] = pos[y]
      pos[x] += vx + (rest[x] - pos[x]) * k
      pos[y] += vy + (rest[y] - pos[y]) * k
      energy += vx * vx + vy * vy
    }
    // the hand
    if (this.grabbed >= 0 && this.pointer) {
      const g = this.grabbed * 2
      let dx = this.pointer[0] - rest[g]
      let dy = this.pointer[1] - rest[g + 1]
      const d = Math.hypot(dx, dy)
      // soft limit: the further you pull, the harder it pulls back
      if (d > 0) {
        const lim = this.maxPull * Math.tanh(d / this.maxPull)
        dx *= lim / d
        dy *= lim / d
      }
      pos[g] = rest[g] + dx
      pos[g + 1] = rest[g + 1] + dy
    }
    // links keep their rest length (taken from the blended rest drawing)
    const closed = this.isClosed()
    const links = closed ? n : n - 1
    for (let it = 0; it < 5; it++) {
      for (let i = 0; i < links; i++) {
        const j = (i + 1) % n
        const ax = i * 2
        const bx = j * 2
        const rx = rest[bx] - rest[ax]
        const ry = rest[bx + 1] - rest[ax + 1]
        const r = Math.hypot(rx, ry)
        const dx = pos[bx] - pos[ax]
        const dy = pos[bx + 1] - pos[ax + 1]
        const d = Math.hypot(dx, dy) || 1e-6
        const diff = ((d - r) / d) * 0.5
        const wa = i === this.grabbed ? 0 : 1
        const wb = j === this.grabbed ? 0 : 1
        const s = wa + wb || 1
        pos[ax] += dx * diff * (2 * wa) / s
        pos[ax + 1] += dy * diff * (2 * wa) / s
        pos[bx] -= dx * diff * (2 * wb) / s
        pos[bx + 1] -= dy * diff * (2 * wb) / s
      }
    }
    // settle: once the rope is still and close to its drawing, stop computing
    if (this.grabbed < 0 && !this.breathe && energy < 0.002 * n) {
      let off = 0
      for (let i = 0; i < n * 2; i++) off = Math.max(off, Math.abs(pos[i] - rest[i]))
      if (off < 0.05) this.awake = false
    }
  }

  draw() {
    const { ctx, dpr, n } = this
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, this.w, this.h)
    if (!n) return
    const lim = this.n * this.reveal
    if (lim < 1) return
    ctx.lineJoin = 'round'
    ctx.lineCap = 'butt'
    const closedDraw = this.isClosed() && this.reveal >= 1

    // Back to front, in lengths. The rope is split where its depth changes
    // level (over / level / under) and otherwise every few rope-widths, so a
    // length that loops back over another length always gets a border, while
    // a single length never cuts into itself, however tightly it bends. Each
    // length erases a band (its width plus the border), then draws its ink one
    // piece longer at each end. Every length is an exact stretch of the one
    // curve through the whole rope, so the joins line up perfectly.
    const { z } = this
    const color = this.colors[0][0]
    // pieces of the curve: open ropes 1 … n-1, closed ropes 0 … n-1 (wrapping)
    const first = closedDraw ? 0 : 1
    const last = closedDraw ? n - 1 : Math.min(n - 1, Math.floor(lim))
    const tip = closedDraw ? 1 : Math.min(1, lim - Math.floor(lim)) // how much of the piece after `last`
    const level = (k) => {
      const v = z ? z[((k % n) + n) % n] : 0
      return Math.round(v)
    }
    const maxLen = Math.max(8, Math.ceil((this.stroke * 5) / this.linkLength()))
    const runs = []
    let a = first
    for (let k = first + 1; k <= last + 1; k++) {
      if (k > last || level(k) !== level(a) || k - a >= maxLen) {
        runs.push({ a, b: k - 1, lv: level(a) })
        a = k
      }
    }
    runs.sort((p, q) => p.lv - q.lv)
    const halo = this.stroke + this.gap * 2
    const partial = !closedDraw && last < n - 1 && tip > 0.001
    const overlap = Math.min(0.5, 1.5 / this.linkLength())
    for (const { a, b } of runs) {
      const end = b === last && partial ? tip : 0
      ctx.globalCompositeOperation = 'destination-out'
      // the erase overlaps its neighbours too, or the seam between two erases keeps a hairline
      // (half the ink's overlap, so the ink always covers the erase's soft edge)
      this.curve(a, b, b === last ? end : overlap / 2, '#000', halo, closedDraw || a > first ? overlap / 2 : 0)
      ctx.globalCompositeOperation = 'source-over'
      // the ink overlaps its neighbours along the rope by ~1.5px: enough to hide the join,
      // too little to reach back into a gap cut across a neighbour drawn earlier
      const lead = closedDraw || a > first ? overlap : 0
      const tail = b === last ? (partial ? tip : 0) : overlap
      this.curve(a, b, tail, color, this.stroke, lead)
    }

    if (this.grain) {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = this.grain
      ctx.fillRect(0, 0, this.w, this.h)
      ctx.globalCompositeOperation = 'source-over'
    }
  }

  /** Closed only while it is fully the knotted drawing: the moment it starts
   *  to untie, the rope opens where its ends meet. */
  isClosed() {
    if (!this.closed) return false
    if (this.same) return true
    return this.knotIn === 'a' ? this.mix < 0.01 : this.mix > 0.99
  }

  linkLength() {
    const { rest } = this
    return Math.hypot(rest[2] - rest[0], rest[3] - rest[1]) || 4
  }

  /** Draw particles [from, to) as a smooth path (midpoint quadratics). Indices wrap. */
  strokeRun(from, to, color, width, ctx = this.ctx) {
    const { pos, n } = this
    const P = (i) => {
      const k = (((Math.floor(i) % n) + n) % n) * 2
      return [pos[k], pos[k + 1]]
    }
    const frac = to - Math.floor(to)
    to = Math.floor(to)
    if (to - from < 1) return
    ctx.beginPath()
    let p0 = P(from)
    ctx.moveTo(p0[0], p0[1])
    for (let i = from + 1; i < to; i++) {
      const p1 = P(i)
      const mx = (p0[0] + p1[0]) / 2
      const my = (p0[1] + p1[1]) / 2
      ctx.quadraticCurveTo(p0[0], p0[1], mx, my)
      p0 = p1
    }
    let end = P(to - 1)
    if (frac > 0 && to < n) {
      const q = P(to)
      end = [end[0] + (q[0] - end[0]) * frac, end[1] + (q[1] - end[1]) * frac]
    }
    ctx.lineTo(end[0], end[1])
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
  }

  /** Stroke pieces [from, to] of the curve through the whole rope (plus
   *  `extra` of the piece after `to`). Piece k runs between the midpoints on
   *  either side of particle k, with that particle as its control point, so
   *  any two stretches of the rope meet with the same position and direction. */
  curve(from, to, extra, color, width, lead = 0) {
    const { ctx, pos, n } = this
    const closed = this.isClosed() && this.reveal >= 1
    const P = (i) => {
      const k = (((i % n) + n) % n) * 2
      return [pos[k], pos[k + 1]]
    }
    const mid = (i) => {
      const p = P(i)
      const q = P(i + 1)
      return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
    }
    // piece k: start, control, end
    const piece = (k) => {
      if (closed) return [mid(k - 1), P(k), mid(k)]
      const s0 = k <= 1 ? P(0) : mid(k - 1)
      if (k >= n - 1) {
        const e = P(n - 1)
        return [s0, [(s0[0] + e[0]) / 2, (s0[1] + e[1]) / 2], e]
      }
      return [s0, P(k), mid(k)]
    }
    ctx.beginPath()
    if (lead > 0 && (closed || from - 1 >= 1)) {
      // the last `lead` of the piece before (de Casteljau)
      const [p0, c, e] = piece(from - 1)
      const t = 1 - lead
      const m1 = [p0[0] + (c[0] - p0[0]) * t, p0[1] + (c[1] - p0[1]) * t]
      const c2 = [c[0] + (e[0] - c[0]) * t, c[1] + (e[1] - c[1]) * t]
      ctx.moveTo(m1[0] + (c2[0] - m1[0]) * t, m1[1] + (c2[1] - m1[1]) * t)
      ctx.quadraticCurveTo(c2[0], c2[1], e[0], e[1])
    } else {
      const [s0] = piece(from)
      ctx.moveTo(s0[0], s0[1])
    }
    for (let k = from; k <= to; k++) {
      const [, c, e] = piece(k)
      ctx.quadraticCurveTo(c[0], c[1], e[0], e[1])
    }
    if (extra > 0 && (closed || to + 1 <= n - 1)) {
      // the first `extra` of the next piece (de Casteljau)
      const [p0, c, e] = piece(to + 1)
      const t = extra
      const c1 = [p0[0] + (c[0] - p0[0]) * t, p0[1] + (c[1] - p0[1]) * t]
      const m = [c[0] + (e[0] - c[0]) * t, c[1] + (e[1] - c[1]) * t]
      const q = [c1[0] + (m[0] - c1[0]) * t, c1[1] + (m[1] - c1[1]) * t]
      ctx.quadraticCurveTo(c1[0], c1[1], q[0], q[1])
    }
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
  }

  /** A short run that may straddle two colour lengths. */
  strokeRunColoured(a, b) {
    const n = this.n
    for (let c = 0; c < this.colors.length; c++) {
      const [color, fa, fb] = this.colors[c]
      const lo = fa * n
      const hi = fb * n
      // the run, unwrapped, may cross 0 / n
      for (const shift of this.closed ? [-n, 0, n] : [0]) {
        const s = Math.max(a, lo + shift)
        const e = Math.min(b, hi + shift + 1)
        if (e - s >= 1) this.strokeRun(s, e, color, this.stroke * (1 + 0.12 * this.emph[c]))
      }
    }
  }
}

/** Where a closed drawing crosses itself; over / under alternate along the rope. */
function findCrossings(pts, closed) {
  const n = pts.length
  const hits = []
  const links = closed ? n : n - 1
  const seg = (i) => [pts[i], pts[(i + 1) % n]]
  for (let i = 0; i < links; i++) {
    for (let j = i + 3; j < links; j++) {
      if (closed && i === 0 && j >= n - 2) continue
      const [p, p2] = seg(i)
      const [q, q2] = seg(j)
      const t = intersect(p, p2, q, q2)
      if (t) hits.push({ i: i + t[0], j: j + t[1] })
    }
  }
  // traverse: each crossing is met twice; alternate over, under, over...
  const events = []
  hits.forEach((h, k) => events.push({ at: h.i, k }, { at: h.j, k }))
  events.sort((x, y) => x.at - y.at)
  const over = new Map()
  events.forEach((e, idx) => {
    if (idx % 2 === 0 && !over.has(e.k)) over.set(e.k, e.at)
  })
  const at = events.map((e) => e.at)
  const room = (x) => {
    let r = Infinity
    for (const a of at) {
      let d = Math.abs(a - x)
      if (closed) d = Math.min(d, n - d)
      if (d > 0.5) r = Math.min(r, d)
    }
    return r
  }
  return hits.map((h, k) => {
    const o = over.has(k) ? over.get(k) : h.j
    const u = o === h.i ? h.j : h.i
    return { over: Math.round(o), under: Math.round(u), room: room(o) }
  })
}

function intersect(p, p2, q, q2) {
  const rx = p2[0] - p[0]
  const ry = p2[1] - p[1]
  const sx = q2[0] - q[0]
  const sy = q2[1] - q[1]
  const den = rx * sy - ry * sx
  if (Math.abs(den) < 1e-9) return null
  const t = ((q[0] - p[0]) * sy - (q[1] - p[1]) * sx) / den
  const u = ((q[0] - p[0]) * ry - (q[1] - p[1]) * rx) / den
  return t >= 0 && t < 1 && u >= 0 && u < 1 ? [t, u] : null
}

/** Speckle to rub out of the ink: reads as pastel on paper, not vector. */
function makeGrain() {
  const c = document.createElement('canvas')
  c.width = c.height = 192
  const g = c.getContext('2d')
  const img = g.createImageData(192, 192)
  for (let i = 0; i < img.data.length; i += 4) {
    const r = Math.random()
    img.data[i + 3] = r < 0.18 ? 40 + Math.random() * 120 : r < 0.5 ? Math.random() * 30 : 0
  }
  g.putImageData(img, 0, 0)
  return g.createPattern(c, 'repeat')
}
