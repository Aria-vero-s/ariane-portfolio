/*
 * Rest drawings for the rope. Every drawing returns `n` points spaced evenly
 * along its length, so any two drawings can be blended point for point.
 */

/** A closed curve made of a few circular motions added together (an epicycle
 *  drawing): terms are [frequency, ax, phase x, ay, phase y]. Low frequencies
 *  give loose, loopy knots; each figure below was picked from a search for
 *  drawings with clean crossings, no near-misses and no tight kinks. */
export const epicycle = (terms) => (t) => {
  let x = 0
  let y = 0
  for (const [k, a, p, b, q] of terms) {
    x += a * Math.cos(k * t + p)
    y += b * Math.sin(k * t + q)
  }
  return [x, y]
}

/** The knot: an asymmetric trefoil — one tall lobe, one wide, one tucked —
 *  closer to a hand-tied knot than to the textbook figure. */
export function knotCurve(t) {
  return [
    Math.sin(t) + 2.1 * Math.sin(2 * t) + 0.35 * Math.cos(3 * t),
    1.25 * Math.cos(t) - 1.8 * Math.cos(2 * t) + 0.3 * Math.sin(3 * t),
  ]
}

/** Sample a closed parametric curve, fit it in a box, resample to n points
 *  evenly spaced by arc length, starting at parameter `start` (0–1). */
export function knot(n, box, { start = 0.08, curve = knotCurve, rotate = 0 } = {}) {
  const M = 2400
  let raw = []
  for (let i = 0; i < M; i++) {
    const t = ((i / M + start) % 1) * Math.PI * 2
    const [x, y] = curve(t)
    const c = Math.cos(rotate)
    const s = Math.sin(rotate)
    raw.push([x * c - y * s, x * s + y * c])
  }
  raw = fit(raw, box)
  raw.push(raw[0])
  return resample(raw, n, true)
}

/** The knots, one per chapter. Each was picked from a search over thousands of
 *  epicycle drawings for an exact number of crossings, spread apart, met at open
 *  angles, with no near-misses and no tight kinks — then chosen by eye. */
export const FIGURES = {
  // six crossings: the whole rope, tied once, generously
  hero: epicycle([[-1, 1.438, 1.073, -0.649, 3.321], [-3, -1.235, 3.141, 1.523, 2.965]]),
  // three: a leaning trefoil
  one: epicycle([[-1, -0.827, 1.257, 1.083, 5.008], [2, -1.953, 3.111, 1.65, 0.235]]),
  // four: tall, a figure-eight's two lobes
  two: epicycle([[1, 0.646, 6.147, -1.04, 3.301], [3, -1.028, 2.292, 1.082, 5.178]]),
  // five: wide, three lobes about an open middle
  three: epicycle([[2, 1.933, 4.176, -1.659, 4.002], [3, 0.564, 3.294, 0.221, 2.492]]),
}

/** A slack length of rope: a shallow sag from (x0, y) to (x1, y), with one loose
 *  loop thrown in at `at` (0–1). `vertical` turns the whole thing a quarter turn,
 *  hanging from (y, x0) down to (y, x1) — for phones. */
export function slack(n, { x0, x1, y, depth, at = 0.2, loop = 60, vertical = false }) {
  const M = 900
  const pts = []
  const w = 0.07 // the loop's share of the length
  const a = ((x1 - x0) * w * 2) / (2 * Math.PI) // forward travel per radian, inside the loop
  const b = loop / 2
  for (let i = 0; i <= M; i++) {
    const u = i / M
    let x = x0 + (x1 - x0) * u
    let yy = y + depth * 4 * u * (1 - u)
    const f = (u - at) / w
    if (Math.abs(f) < 1) {
      const phi = f * Math.PI
      // a prolate cycloid: the rope runs back on itself and over, once
      const k = Math.max(b, a * 1.25)
      x -= k * Math.sin(phi)
      yy -= k * (1 + Math.cos(phi)) * (loop / (2 * k))
    }
    pts.push(vertical ? [yy, x] : [x, yy])
  }
  return resample(pts, n, false)
}

/** The same drawing, loosened: scaled about its centre, turned, and shifted.
 *  Tightening a knot is then just a blend from this to the original — every
 *  crossing stays a crossing all the way. */
export function loosen(pts, { scale = 1.6, turn = 0, dx = 0, dy = 0 } = {}) {
  let cx = 0
  let cy = 0
  for (const [x, y] of pts) (cx += x), (cy += y)
  cx /= pts.length
  cy /= pts.length
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  return pts.map(([x, y]) => {
    const X = (x - cx) * scale
    const Y = (y - cy) * scale
    return [cx + dx + X * c - Y * s, cy + dy + X * s + Y * c]
  })
}

/* ───────────── The pretzel (ported from direction A's opening sheet) ─────────────
 * An overhand knot pulled long, like a pretzel: one lobe drawn out wide. It falls
 * in from the top edge and runs out of the right edge. Built as in A: a stretch
 * of the trefoil curve, placed and turned, warped a little so it is never
 * symmetrical, with a tail at each end, then a C2 spline through it all.
 */

const trefoil = (t) => [Math.sin(t) + 2 * Math.sin(2 * t), Math.cos(t) - 2 * Math.cos(2 * t)]

/** A's sheets, in their own units, and the sheet height the name starts at.
 *  One change from A: the in-tail falls in further left and the trefoil starts a
 *  touch later (2.95, not 2.75). A's paint could layer three strands at one
 *  point; a rope with real over/under gaps can't, so the tail now crosses the
 *  left lobe cleanly instead of running alongside it into the centre. On tablet and
 *  phone the in-tail comes in a little further left and steeper, so the three strands
 *  at the top of the knot have room to weave (at least ~2.2 rope widths between
 *  crossings, as on landscape) instead of piling into one spot. */
export const PRETZEL = {
  landscape: { w: 1600, h: 1000, type: 664, o: { cx: 760, cy: 330, sx: 150, sy: 112, rot: 3.05, inTail: [[480, -90], [505, 30]], outTail: [[1180, 610], [1400, 640], [1700, 600]] } },
  tablet: { w: 1200, h: 1600, type: 1080, o: { cx: 560, cy: 520, sx: 150, sy: 160, rot: 3.05, inTail: [[242, -90], [280, 100]], outTail: [[880, 950], [1060, 1010], [1300, 1030]] } },
  phone: { w: 900, h: 1800, type: 1268, o: { cx: 430, cy: 470, sx: 132, sy: 138, rot: 3.05, inTail: [[104, -90], [142, 150]], outTail: [[690, 900], [830, 975], [1000, 1005], [1250, 1020]] } },
}

/** The pretzel's on-curve points, in sheet units. `t0`/`t1` choose how much of
 *  the trefoil is used (A: 2.75 → 2π + 2.25; here 2.95 → 2π + 2.25). */
export function pretzelPoints(o, { t0 = 2.95, t1 = Math.PI * 2 + 2.25, warpAmp = 28, seed = 4 } = {}) {
  return [...o.inTail, ...warp(sampleCurve(trefoil, t0, t1, 36, o), warpAmp, seed), ...o.outTail]
}

/** One overhand knot, tied tight in a horizontal rope: in from x0, knotted
 *  near cx (entering level at y), out to x1. Same construction as the pretzel (a stretch of the
 *  trefoil, turned so both ends leave sideways), only small and level. */
export function tiedOnce(n, { x0, x1, y, cx, size, rot = 3.2, t0 = 2.95, t1 = Math.PI * 2 + 2.25, sy = 1, seed = 4, lift = 1.9 }) {
  const o = { cx, cy: y - size * lift, sx: size, sy: size * sy, rot }
  const knot = warp(sampleCurve(trefoil, t0, t1, 36, o), size * 0.08, seed)
  const a = knot[0]
  const b = knot.at(-1)
  // the straight runs are pinned every so often, or the spline bulges to meet the knot
  const run = (from, to, yy) => {
    const k = Math.max(1, Math.round(Math.abs(to - from) / (size * 3)))
    return Array.from({ length: k }, (_, i) => [from + ((to - from) * i) / k, yy])
  }
  const inEnd = a[0] - size * 1.4
  const outAt = Math.max(b[0] + size * 1.6, b[0] + 40)
  const pts = [...run(x0, inEnd - size * 2, y), [inEnd, y], ...knot, [outAt, y + size * 0.1], ...run(outAt + size * 2.5, x1, y), [x1, y]]
  return splineRope(pts, n)
}

/** On-curve points → n points evenly spaced along the C2 spline through them,
 *  mapped by (x, y) → (ox + x·s, oy + y·s). */
export function splineRope(points, n, { s = 1, ox = 0, oy = 0 } = {}) {
  const dense = sampleSpline(points, 3).map(([x, y]) => [ox + x * s, oy + y * s])
  return resample(dense, n, false)
}

function sampleCurve(f, t0, t1, n, { cx, cy, sx, sy, rot = 0 }) {
  const c = Math.cos(rot)
  const s = Math.sin(rot)
  const out = []
  for (let i = 0; i <= n; i++) {
    const [x, y] = f(t0 + ((t1 - t0) * i) / n)
    out.push([cx + (x * c - y * s) * sx, cy + (x * s + y * c) * sy])
  }
  return out
}

/** A hand is never symmetrical: a slow, smooth warp of the whole figure. */
function warp(pts, amp, seed) {
  const nx = noise1(seed)
  const ny = noise1(seed + 7)
  return pts.map(([x, y]) => [x + amp * nx(y * 0.004 + 3), y + amp * ny(x * 0.004 + 11)])
}

function rng(seed) {
  let s = seed >>> 0 || 1
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

/** Smooth 1D value noise in [-1, 1]. */
function noise1(seed) {
  const r = rng(seed)
  const v = Array.from({ length: 512 }, () => r() * 2 - 1)
  return (x) => {
    const i = Math.floor(x)
    const f = x - i
    const a = v[((i % 512) + 512) % 512]
    const b = v[(((i + 1) % 512) + 512) % 512]
    const t = f * f * (3 - 2 * f)
    return a + (b - a) * t
  }
}

/** Samples a natural C2 cubic spline through pts, about every `step` units. */
function sampleSpline(pts, step = 2) {
  const n = pts.length - 1
  const h = []
  for (let i = 0; i < n; i++) h.push(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) || 1e-6)
  const second = (c) => {
    const a = new Float64Array(n + 1)
    const b = new Float64Array(n + 1)
    const cc = new Float64Array(n + 1)
    const d = new Float64Array(n + 1)
    b[0] = b[n] = 1
    for (let i = 1; i < n; i++) {
      a[i] = h[i - 1]
      b[i] = 2 * (h[i - 1] + h[i])
      cc[i] = h[i]
      d[i] = 6 * ((pts[i + 1][c] - pts[i][c]) / h[i] - (pts[i][c] - pts[i - 1][c]) / h[i - 1])
    }
    for (let i = 1; i <= n; i++) {
      const m = a[i] / b[i - 1]
      b[i] -= m * cc[i - 1]
      d[i] -= m * d[i - 1]
    }
    const M = new Float64Array(n + 1)
    M[n] = d[n] / b[n]
    for (let i = n - 1; i >= 0; i--) M[i] = (d[i] - cc[i] * M[i + 1]) / b[i]
    return M
  }
  const Ms = [second(0), second(1)]
  const out = []
  for (let i = 0; i < n; i++) {
    const k = Math.max(2, Math.ceil(h[i] / step))
    for (let j = 0; j < k; j++) {
      const u = (j / k) * h[i]
      const H = h[i]
      out.push(
        [0, 1].map((c) => {
          const M = Ms[c]
          return (
            (M[i] * (H - u) ** 3) / (6 * H) +
            (M[i + 1] * u ** 3) / (6 * H) +
            (pts[i][c] / H - (M[i] * H) / 6) * (H - u) +
            (pts[i + 1][c] / H - (M[i + 1] * H) / 6) * u
          )
        }),
      )
    }
  }
  out.push([...pts[n]])
  return out
}

/** A straight rule from x0 to x1 at height y. */
/** The path for a pull-through: drawing A, then on from its out-tail (which
 *  leaves the page) to `out`, down to the rule's height `y`, and back along the
 *  rule, right to left, far past the page. `stop` is the index of the rule's
 *  right end, where the rope's free end comes to rest. */
export function pullTrack(A, { out, y, right, far }) {
  const end = A.at(-1)
  const step = Math.hypot(A[1][0] - A[0][0], A[1][1] - A[0][1]) / 3
  const pts = A.map((p) => [p[0], p[1]])
  let last = end
  let stop = 0
  for (const q of [[out, end[1]], [out, y], [right, y], [-far, y]]) {
    const k = Math.max(1, Math.ceil(Math.hypot(q[0] - last[0], q[1] - last[1]) / step))
    for (let j = 1; j <= k; j++) pts.push([last[0] + ((q[0] - last[0]) * j) / k, last[1] + ((q[1] - last[1]) * j) / k])
    if (q[0] === right && q[1] === y) stop = pts.length - 1
    last = q
  }
  return { pts, stop }
}

export function line(n, x0, x1, y) {
  const out = []
  for (let i = 0; i < n; i++) out.push([x0 + ((x1 - x0) * i) / (n - 1), y])
  return out
}

/* ───────────── helpers ───────────── */

function fit(pts, { x, y, w, h }) {
  let mnx = Infinity
  let mny = Infinity
  let mxx = -Infinity
  let mxy = -Infinity
  for (const [px, py] of pts) {
    mnx = Math.min(mnx, px)
    mxx = Math.max(mxx, px)
    mny = Math.min(mny, py)
    mxy = Math.max(mxy, py)
  }
  const s = Math.min(w / (mxx - mnx), h / (mxy - mny))
  const ox = x + w / 2 - ((mnx + mxx) / 2) * s
  const oy = y + h / 2 - ((mny + mxy) / 2) * s
  return pts.map(([px, py]) => [ox + px * s, oy + py * s])
}

function resample(pts, n, closed) {
  const L = [0]
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const total = L.at(-1)
  const out = []
  const count = closed ? n : n - 1
  let j = 0
  for (let i = 0; i < n; i++) {
    const target = (total * i) / count
    while (j < L.length - 2 && L[j + 1] < target) j++
    const t = (target - L[j]) / (L[j + 1] - L[j] || 1)
    out.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t])
  }
  return out
}

function catmull(p, steps) {
  const out = []
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(0, i - 1)]
    const p1 = p[i]
    const p2 = p[i + 1]
    const p3 = p[Math.min(p.length - 1, i + 2)]
    for (let s = 0; s < steps; s++) {
      const t = s / steps
      const t2 = t * t
      const t3 = t2 * t
      out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)))
    }
  }
  out.push(p.at(-1))
  return out
}
