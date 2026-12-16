import 'lenis/dist/lenis.css'
import './style.css'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { content, contact, PROJECTS } from './content.js'
import { Rope } from './rope.js'
import { line, tiedOnce, PRETZEL, splineRope, pretzelPoints, pullTrack } from './shapes.js'

gsap.registerPlugin(ScrollTrigger, SplitText)

const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const slot = (name) => $(`[data-slot="${name}"]`)
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const touchOnly = matchMedia('(hover: none)').matches
const phone = () => innerWidth < 760
const css = getComputedStyle(document.documentElement)
const BLUE = css.getPropertyValue('--blue').trim()
const WHITE = css.getPropertyValue('--paper').trim()
const smooth = (p) => p * p * (3 - 2 * p)

history.scrollRestoration = 'manual'

/* ───────────── Structure (built once; text is filled per language) ───────────── */

let lang = pickLanguage()
function pickLanguage() {
  const q = new URLSearchParams(location.search).get('lang')
  if (q === 'en' || q === 'fr') return q
  const saved = localStorage.getItem('lang')
  if (saved === 'en' || saved === 'fr') return saved
  return navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en'
}
const get = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj)

slot('email').href = `mailto:${contact.email}`
slot('email').textContent = contact.email
slot('links').innerHTML = contact.links.map(([k, v]) => `<li><a href="${v}">${k}</a></li>`).join('')

const pick = (v) => (typeof v === 'string' ? v : v[lang])

slot('projects').innerHTML = PROJECTS.map(
  (p, i) => `
  <li class="project project-${p.id}${i === 0 ? ' is-featured' : ''}" id="${p.id}">
    <figure class="shot">
      <img src="${p.image}" alt="" width="2000" height="1250" decoding="async" />
    </figure>
    <div class="caption">
      <h3 class="caption-title"></h3>
      <p class="caption-kind"></p>
      <p class="caption-text"></p>
      <ul class="caption-meta"></ul>
      <p class="caption-links"></p>
    </div>
  </li>`,
).join('')

const readMore = (what, url) =>
  `<a class="cv-link" href="${url}" target="_blank" rel="noopener" aria-label="${content[lang].readMore}: ${what}">${content[lang].readMore} ↗</a>`

const row = ([when, what, where, url]) =>
  `<li class="cv-row"><span class="cv-when">${when}</span><span class="cv-what">${what}</span><span class="cv-where">${where}${url ? readMore(what, url) : ''}</span></li>`

function render() {
  const t = content[lang]
  document.documentElement.lang = lang
  document.title = t.meta.title
  $('meta[name="description"]').content = t.meta.description
  for (const el of $$('[data-i18n]')) el.textContent = get(t, el.dataset.i18n)
  $('.bar-lang').setAttribute('aria-label', t.switchLabel)
  const mb = $('.bar-menu .visually-hidden')
  if (mb) mb.textContent = $('.bar-menu').getAttribute('aria-expanded') === 'true' ? t.menuClose : t.menuOpen
  // one line on wide screens, one title per line on phones
  slot('role').innerHTML = t.role.split(' · ').map((r) => `<span>${r}</span>`).join('<span class="role-sep" aria-hidden="true"> · </span>')
  slot('cv').href = t.cv
  slot('cv').setAttribute('download', t.cv.split('/').pop())
  slot('experience').innerHTML = t.experience.map(row).join('')
  slot('education').innerHTML = t.education.map(row).join('')
  slot('hackathons').innerHTML = t.hackathons.map(row).join('')
  slot('skills').innerHTML = t.skills.map(([k, v]) => `<div class="skill"><dt>${k}</dt><dd>${v}</dd></div>`).join('')
  $$('.project').forEach((li, i) => {
    const p = PROJECTS[i]
    const c = t.projects[p.id]
    const title = pick(p.title)
    $('.shot img', li).alt = `${t.screenshot} ${title}`
    $('.caption-title', li).textContent = title
    $('.caption-kind', li).textContent = c.kind
    $('.caption-text', li).textContent = c.text
    $('.caption-meta', li).innerHTML = [c.role, ...p.stack]
      .filter(Boolean)
      .map((x) => `<li>${x}</li>`)
      .join('')
    $('.caption-links', li).innerHTML = p.links
      .map(([k, url]) => `<a href="${url}" target="_blank" rel="noopener">${t.linkLabels[k]} ↗</a>`)
      .join('')
  })
}
render()

/* ───────────── Scroll: one clock for Lenis, GSAP and the ropes ───────────── */

const lenis = reduced ? null : new Lenis({ lerp: 0.1 })
if (lenis) {
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.lagSmoothing(0)
}
function scrollTo(target, opts = {}) {
  const el = typeof target === 'string' ? $(target) : target
  if (!el) return
  const offset = el.matches('.chapter, .project') && el.id !== 'index' ? -96 : 0
  // the hero is pinned while the knot unties: its place in the page is where the untie ends,
  // so "top" means the very top, where the knot is still tied
  const to = el.id === 'top' ? 0 : el
  // The intro with the CV button sits right under the name: stop where the knot has untied and the whole name
  // shows just below the bar, with its rule, rather than with the name scrolled away
  if (el.id === 'cv') return scrollToY(introStop(), opts)
  if (lenis) lenis.scrollTo(to, { duration: 1.9, easing: (x) => 1 - Math.pow(1 - x, 4), offset, ...opts })
  else window.scrollTo(0, to === 0 ? 0 : el.getBoundingClientRect().top + scrollY + offset)
}

function scrollToY(y, opts = {}) {
  if (lenis) lenis.scrollTo(y, { duration: 1.9, easing: (x) => 1 - Math.pow(1 - x, 4), ...opts })
  else window.scrollTo(0, y)
}
/** The scroll position where the hero's knot is untied and its name's top meets the bar. */
let heroPin = null
function introStop() {
  const pinned = heroPin ? heroPin.end - heroPin.start : 0
  const below = $('.name').offsetTop - $('.bar').offsetHeight - (phone() ? 6 : 10)
  return Math.round(pinned + Math.max(0, below))
}

/* ───────────── Ropes ───────────── */

/** Every rope on the page, with the element whose visibility wakes it. */
const ropes = []
function addRope(el, opts) {
  const rope = new Rope({ canvas: $('canvas.rope', el), colors: [[opts.color || BLUE, 0, 1]], ...opts })
  rope.visible = false
  rope.el = el
  ropes.push(rope)
  new IntersectionObserver((entries) => {
    for (const e of entries) {
      rope.visible = e.isIntersecting
      rope.awake = true
    }
  }).observe(el)
  return rope
}
const size = (el) => [el.clientWidth, el.clientHeight]
/** Width of a line of text's ink, measured on its letters, not its box. */
function inkWidth(el) {
  const r = document.createRange()
  r.selectNodeContents(el)
  const rects = [...r.getClientRects()]
  if (!rects.length) return el.getBoundingClientRect().width
  return Math.max(...rects.map((q) => q.right)) - Math.min(...rects.map((q) => q.left))
}
const rel = (el, base) => {
  const r = el.getBoundingClientRect()
  const b = base.getBoundingClientRect()
  return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height }
}
/** Where a line of text's baseline and capital height sit, relative to `base`. */
function textLine(el, base) {
  const c = getComputedStyle(el)
  const ctx = (textLine.ctx ||= document.createElement('canvas').getContext('2d'))
  ctx.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`
  const m = ctx.measureText('H')
  const r = rel(el, base)
  // the line box centres the font's own height (ascent + descent) in it
  const top = r.y + (r.h - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2
  const baseline = top + m.fontBoundingBoxAscent
  return { base: baseline, cap: baseline - m.actualBoundingBoxAscent }
}
const margin = () => Math.max(20, Math.min(72, innerWidth * 0.044))
/** Canvases that bleed to the page edges: their size is the element's plus the
 *  page margins (set in CSS as --m), and coordinates are measured from them. */
function bleed(el, rope) {
  const m = parseFloat(getComputedStyle(el.closest('.chapter')).paddingLeft) || 0
  const W = el.clientWidth + m * 2
  const H = el.clientHeight
  rope.resize(W, H)
  rope.canvas.style.left = `${-m}px`
  return { W, H, m }
}

/** Pull: press on a rope (mouse or finger) and drag it; it springs back.
 *  A touch that misses the rope is left to scroll the page. */
function pullable(rope, el, { onTap } = {}) {
  if (reduced) return
  const L = (e) => {
    const r = rope.canvas.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const reach = () => rope.stroke * 0.5 + (touchOnly ? 18 : 10)
  const near = (x, y) => rope.reveal > 0.98 && rope.nearest(x, y).d < reach()
  let held = null
  const press = (x, y) => {
    held = { x, y, moved: false }
    rope.grab(rope.nearest(x, y).i, x, y)
    el.classList.add('is-pulling')
  }
  const move = (x, y) => {
    if (Math.hypot(x - held.x, y - held.y) > 6) held.moved = true
    rope.drag(x, y)
  }
  const up = () => {
    if (!held) return
    const tap = !held.moved
    held = null
    rope.release()
    el.classList.remove('is-pulling')
    if (tap) onTap?.()
  }
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    const [x, y] = L(e)
    if (held) return move(x, y)
    const on = !onText(e) && near(x, y)
    el.classList.toggle('is-grab', on)
    if (rope.highlight !== (on ? 0 : -1)) (rope.highlight = on ? 0 : -1), (rope.awake = true)
  })
  el.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse' || held) return
    el.classList.remove('is-grab')
    rope.highlight = -1
    rope.awake = true
  })
  // a press on a link or the address is for it, never for the rope running past it
  const onText = (e) => e.target.closest?.('a, button')
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || onText(e)) return
    const [x, y] = L(e)
    if (!near(x, y)) return
    e.preventDefault()
    el.setPointerCapture(e.pointerId)
    press(x, y)
  })
  el.addEventListener('pointerup', (e) => e.pointerType === 'mouse' && up())
  el.addEventListener('pointercancel', up)
  el.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1 || onText(e)) return
      const [x, y] = L(e.touches[0])
      if (!near(x, y)) return
      e.preventDefault()
      press(x, y)
    },
    { passive: false },
  )
  el.addEventListener(
    'touchmove',
    (e) => {
      if (!held) return
      e.preventDefault()
      move(...L(e.touches[0]))
    },
    { passive: false },
  )
  el.addEventListener('touchend', up)
}

/* Hero — the whole rope, tied once; it unties into the rule beneath the name. */
const hero = $('.hero')
const heroRope = addRope(hero, { closed: false, knotIn: 'a' })
function layoutHero() {
  const [W, H] = size(hero)
  heroRope.resize(W, H)
  const m = margin()
  // Direction A's opening knot, on A's own sheet (landscape, tablet or phone),
  // scaled so the whole drawing sits above the type: blue rope over blue
  // letters would read as a blot.
  const v = phone() ? PRETZEL.phone : W / H < 0.9 ? PRETZEL.tablet : PRETZEL.landscape
  const n1 = rel($('.name-1'), hero)
  const roleR = rel($('.role'), hero)
  const landscape = v === PRETZEL.landscape
  const typeTop = Math.min(roleR.y, n1.y)
  const gap = Math.max(16, H * 0.03)
  const n = phone() ? 190 : 260
  const width = v === PRETZEL.phone ? 50 : v === PRETZEL.tablet ? 60 : 56
  // the drawing's lowest point (its out-tail leaves the page, so only what is on it counts)
  let pts = pretzelPoints(v.o)
  let unit = splineRope(pts, n)
  const low = Math.max(...unit.filter(([x]) => x < v.w).map(([, y]) => y))
  // a phone's knot keeps some air at the sides, as the tablet's does
  const fitW = (W / v.w) * (v === PRETZEL.phone ? 0.92 : 1)
  const fitH = (typeTop - gap) / (low + width * 0.45)
  let sc = Math.min(fitW, fitH)
  let ox = (W - v.w * sc) / 2
  // On tablets the knot's right lobe can reach behind the menu's links: slide the knot left,
  // just clear of them, and shrink it only if that would push it off the left edge.
  if (v !== PRETZEL.phone) {
    const navLeft = rel($('.bar-nav'), hero).x - 24
    const barH = $('.bar').offsetHeight
    const body = unit.filter(([, y]) => y > v.o.inTail[1][1])
    const left = Math.min(...body.map(([x]) => x)) - width / 2
    let shift = 0
    for (let i = 0; i < 30; i++) {
      ox = (W - v.w * sc) / 2
      const high = body.filter(([, y]) => (y - width / 2) * sc < barH).map(([x]) => ox + (x + width / 2) * sc)
      shift = Math.max(0, Math.max(0, ...high) - navLeft)
      if (!shift || ox + left * sc - shift >= 20) break
      sc *= 0.97
    }
    ox -= shift
  }
  // The out-tail always leaves the page on the right, however much room the drawing has beside it.
  const [endX, endY] = pts[pts.length - 1]
  const edge = (W - ox) / sc + width * 2
  if (endX < edge) {
    pts = [...pts.slice(0, -1), [edge, endY]]
    unit = splineRope(pts, n)
  }
  // A phone's knot is held by the width, which leaves room above the type: centre it
  // between the bar and the type rather than up against the bar, its in-tail reaching
  // further up so it still comes in from off the page.
  let oy = 0
  if (v === PRETZEL.phone) {
    const bar = $('.bar').offsetHeight
    const top = Math.min(...unit.filter(([, y]) => y > v.o.inTail[1][1]).map(([, y]) => y)) - width * 0.45
    const room = typeTop - gap - bar - (low + width * 0.45 - top) * sc
    oy = Math.max(0, bar + room / 2 - top * sc)
    if (oy > 0) {
      // the tail's first point, moved up along its own line
      const [[x0, y0], [x1, y1]] = v.o.inTail
      const up = oy / sc
      pts = [[x0 + ((x0 - x1) / (y1 - y0)) * up, y0 - up], ...pts.slice(1)]
      unit = splineRope(pts, n)
    }
  }
  const A = unit.map(([x, y]) => [ox + x * sc, oy + y * sc])
  heroRope.stroke = Math.max(12, width * sc * 0.85)
  heroRope.gap = heroRope.stroke * 0.22
  const span = Math.min(W, typeTop)
  heroRope.maxPull = span * 0.28
  // the canvas reaches below the hero by a full pull, so a rope pulled down past the
  // bottom of the screen-high hero is drawn whole instead of cut off
  heroRope.resize(W, H + Math.ceil(heroRope.maxPull * 1.6 + heroRope.stroke * 2)) // a quick pull swings further
  heroRope.breathe = reduced ? 0 : span * 0.004
  const nr = rel($('.name-2'), hero)
  const y = Math.min(H - 14, nr.y + nr.h + H * 0.03)
  heroRope.closed = false
  heroRope.setShapes(A, line(n, m, W - m, y))
  // it unties by being pulled through: out past the right edge and back in along the rule,
  // its free end coming to rest just past the right edge, so the rule spans the full width
  const out = Math.max(A[n - 1][0], W) + heroRope.stroke * 4
  heroRope.setTrack({ ...pullTrack(A, { out, y, right: W + heroRope.stroke * 2, far: W * 6 }), drift: W * 0.1 })
  if (reduced) still(heroRope, 0)
}
pullable(heroRope, hero)

/* Contact — the rope's end, thrown round the address. */
const contactEl = $('.contact')
// .is-inverted on the section (index.html) turns it blue with a white rope, as one with the footer
const contactRope = addRope(contactEl, { closed: false, knotIn: 'a', color: contactEl.classList.contains('is-inverted') ? '#ffffff' : BLUE })
function layoutContact() {
  const [W, H] = size(contactEl)
  contactRope.resize(W, H)
  const m = margin()
  const er = rel(slot('email'), contactEl)
  const em = parseFloat(getComputedStyle(slot('email')).fontSize)
  contactRope.gap = 0
  contactRope.maxPull = phone() ? 60 : 140
  const n = phone() ? 170 : 240
  let shape
  {
    // The address is written on the rope, like on a ruled line, and the rope ties
    // itself once just after its last letter: the hero's knot again, small, as a
    // flourish closing the signature.
    // smaller on phones, where the address takes most of the width
    const size = phone() ? Math.max(11, em * 0.6) : Math.max(12, Math.min(30, em * 0.9))
    contactRope.stroke = Math.max(7, size * 0.34)
    // build it at the origin (the line at y = 0), measure the knot, then move it in place
    const probe = tiedOnce(n, { x0: -W, x1: W, y: 0, cx: 0, size })
    const kn = probe.filter(([x]) => Math.abs(x) < size * 6)
    const kx0 = Math.min(...kn.map(([x]) => x))
    const kx1 = Math.max(...kn.map(([x]) => x))
    const textEnd = er.x + inkWidth(slot('email'))
    const dx = Math.min(textEnd + size * 0.8 - kx0, W - m * 0.5 - kx1)
    // the line runs halfway between the address's baseline and the top of the links'
    // capitals: the same gap above and below the rope, as the eye measures it
    const dy = (textLine(slot('email'), contactEl).base + textLine($('.links a'), contactEl).cap) / 2
    shape = tiedOnce(n, { x0: -30 - dx, x1: W + 30 - dx, y: 0, cx: 0, size }).map(([x, y]) => [x + dx, y + dy])
  }
  contactRope.gap = contactRope.stroke * 0.24
  // as in the hero: room below for a pull (a quick one swings further than the pull
  // itself), down over the footer to the very end of the page, and no further, or the
  // canvas would add blank space below the footer
  contactRope.resize(W, H + $('.foot').offsetHeight)
  // where the knot is along the rope (as fractions of its length): the throw slows there
  const off = shape.map(([, y]) => Math.abs(y - shape[0][1]) > contactRope.stroke * 0.8)
  const k0 = off.indexOf(true)
  const k1 = off.lastIndexOf(true)
  contactRope.knotSpan = k0 < 0 ? null : [Math.max(0, k0 - 6) / n, Math.min(n, k1 + 6) / n]
  contactRope.setShapes(shape, null)
  contactRope.setMix(0)
  if (reduced) still(contactRope, 0)
}
pullable(contactRope, contactEl)

/* ───────────── Text reveals (re-split when the language changes) ───────────── */

const splits = new Map()
const played = new Set()
const REVEAL = [
  ['.chapter-title', 'words'],
  ['.pitch', 'lines'],
  ['.bio', 'lines'],
]
function splitAll() {
  if (reduced) return
  for (const [sel, by] of REVEAL) {
    for (const el of $$(sel)) {
      const prev = splits.get(el)
      prev?.trigger?.kill()
      prev?.split.revert()
      const split = SplitText.create(el, { type: by === 'words' ? 'lines,words' : 'lines', mask: 'lines', linesClass: 'tl' })
      const parts = by === 'words' ? split.words : split.lines
      const rec = { split }
      splits.set(el, rec)
      if (played.has(el)) continue
      gsap.set(parts, { yPercent: by === 'words' ? 135 : 112 }) // words: far enough to hide an accent too
      rec.trigger = ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () => {
          played.add(el)
          gsap.to(parts, { yPercent: 0, duration: by === 'words' ? 1.15 : 1.3, ease: 'power4.out', stagger: by === 'words' ? 0.06 : 0.09 })
        },
      })
    }
  }
}

/* ───────────── Choreography ───────────── */

function scrollScenes() {
  // The knot unties as you leave it, into the rule under the name.
  heroPin = ScrollTrigger.create({
    trigger: hero,
    start: 'top top',
    end: () => `+=${Math.round(innerHeight * (phone() ? 0.7 : 0.9))}`,
    pin: true,
    onUpdate: (self) => heroRope.setMix(smooth(self.progress)),
  })
  gsap.to('.role', {
    autoAlpha: 0,
    y: -24,
    ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: () => `+=${innerHeight * 0.3}`, scrub: true },
  })
  // the bar takes a white ground once the hero is behind you
  ScrollTrigger.create({
    trigger: '.about',
    start: 'top 80px',
    // never 'leaves': at the very bottom of the page the bar keeps its ground
    end: () => `+=${document.documentElement.scrollHeight}`,
    onToggle: (self) => $('.bar').classList.toggle('is-solid', self.isActive),
  })
  // Projects: the screenshot is uncovered from below, then the caption follows.
  for (const li of $$('.project')) {
    gsap.fromTo(
      $('.shot', li),
      { clipPath: 'inset(100% 0% 0% 0%)' },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 1.4,
        ease: 'expo.inOut',
        scrollTrigger: { trigger: li, start: 'top 85%', once: true },
      },
    )
    gsap.fromTo(
      $('.shot img', li),
      { scale: 1.08 },
      { scale: 1, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: li, start: 'top 85%', once: true } },
    )
    gsap.from($$('.caption > *', li), {
      y: 24,
      autoAlpha: 0,
      duration: 1,
      ease: 'power3.out',
      stagger: 0.06,
      scrollTrigger: { trigger: $('.caption', li), start: 'top 90%', once: true },
    })
  }

  // About: the button, once the paragraph is read.
  gsap.from('.cv-button', {
    y: 24,
    autoAlpha: 0,
    duration: 1,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.cv-button', start: 'top 92%', once: true },
  })

  // Background: the record comes in block by block.
  gsap.from('.cv-block', {
    y: 30,
    autoAlpha: 0,
    duration: 1,
    ease: 'power3.out',
    stagger: 0.1,
    scrollTrigger: { trigger: '.cv', start: 'top 85%', once: true },
  })

  // Contact: the rope is thrown along the address once it comes into view. Played in
  // time, not tied to the scroll: the space left below the address is too short for a
  // scroll-paced throw, which raced through the knot.
  // The pace: the straight rope goes quickly, the knot slowly, with the speed easing
  // from one to the other (no jolt), and the very end settling instead of stopping dead.
  const PACE = { straight: 0.4, knot: 1.1 } // seconds for the rope before the knot (and after it), and for the knot
  const tie = { v: 0 }
  contactRope.setReveal(0)
  let table = null // drawn fraction of the rope at evenly spaced moments of the throw
  let tableFor = null
  const paceTable = () => {
    const span = contactRope.knotSpan || [0.5, 0.5]
    if (table && tableFor === span) return table
    const [a, b] = span
    const fast = (a + (1 - b)) / (PACE.straight * 2)
    const slow = (b - a) / PACE.knot || fast
    const ramp = 0.05 // the speed changes over this much of the rope at each side of the knot
    const step = (e0, e1, x) => {
      const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
      return t * t * (3 - 2 * t)
    }
    const K = 600
    const time = new Float32Array(K + 1) // time to draw up to fraction k / K
    for (let k = 1; k <= K; k++) {
      const r = (k - 0.5) / K
      const inKnot = step(a - ramp, a + ramp, r) * (1 - step(b - ramp, b + ramp, r))
      let v = fast + (slow - fast) * inKnot
      v *= 0.45 + 0.55 * (1 - step(0.96, 1, r)) // the last few centimetres settle
      time[k] = time[k - 1] + 1 / K / v
    }
    // invert: at each moment, how much of the rope is drawn
    const M = 400
    table = new Float32Array(M + 1)
    for (let m = 0, k = 0; m <= M; m++) {
      const t = (m / M) * time[K]
      while (k < K && time[k + 1] < t) k++
      const f = time[k + 1] > time[k] ? (t - time[k]) / (time[k + 1] - time[k]) : 0
      table[m] = Math.min(1, (k + Math.min(1, f)) / K)
    }
    table.duration = time[K]
    tableFor = span
    return table
  }
  const paced = (u) => {
    const T = paceTable()
    const x = u * (T.length - 1)
    const i = Math.min(T.length - 2, Math.floor(x))
    return T[i] + (T[i + 1] - T[i]) * (x - i)
  }
  const throwRope = gsap.to(tie, {
    v: 1,
    duration: paceTable().duration,
    ease: 'none',
    paused: true,
    onUpdate: () => contactRope.setReveal(paced(tie.v)),
  })
  // the knot's place along the rope changes with the layout: keep the throw's length in step
  ScrollTrigger.addEventListener('refresh', () => throwRope.duration(paceTable().duration))
  ScrollTrigger.create({
    trigger: slot('email'),
    // once the address is well on screen, and always before the very bottom of the page
    start: () => Math.min(rel(slot('email'), document.body).y + slot('email').offsetHeight - innerHeight * 0.9, ScrollTrigger.maxScroll(window) - 2),
    end: 'max',
    onEnter: () => throwRope.timeScale(1).play(),
    onLeaveBack: () => throwRope.timeScale(2).reverse(),
  })
}

function chapterIndex() {
  const links = $$('.bar-nav a')
  for (const sec of $$('.chapter')) {
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (self) => {
        const link = links.find((a) => a.dataset.chapter === sec.dataset.chapter)
        if (self.isActive) for (const a of links) a.setAttribute('aria-current', a === link)
        else link.setAttribute('aria-current', 'false')
      },
    })
  }
}

function intro() {
  const split = SplitText.create('.name span', { type: 'chars', mask: 'chars' })
  const tl = gsap.timeline()
  heroRope.setReveal(0)
  tl.to(heroRope, {
    reveal: 1,
    duration: 2.3,
    ease: 'power2.inOut',
    onUpdate: () => (heroRope.awake = true),
    onComplete: () => heroRope.nudge(phone() ? 3 : 5),
  })
  tl.from(split.chars, { yPercent: 105, duration: 1.2, ease: 'power4.out', stagger: 0.035 }, 0.45)
  tl.from(['.bar > *', '.role'], { autoAlpha: 0, y: -10, duration: 0.9, ease: 'power3.out', stagger: 0.06 }, 1.5)
}

/* ───────────── Loop ───────────── */

let last = performance.now()
gsap.ticker.add((time) => {
  if (lenis) lenis.raf(time * 1000)
  const now = performance.now()
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  for (const r of ropes) {
    if (!r.visible || !r.n) continue
    const wasAwake = r.awake
    r.update(dt)
    if (wasAwake || r.awake) r.draw()
  }
})

/* ───────────── Layout ───────────── */

/** Reduced motion: still drawings, each in its final state. */
function still(rope, mix) {
  rope.setMix(mix)
  rope.pos.set(rope.rest)
  rope.prev.set(rope.rest)
  rope.draw()
}

function layout() {
  layoutHero()
  layoutContact()
}

let resizeTimer = 0
let lastW = innerWidth
addEventListener('resize', () => {
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    // phones fire resize when the toolbar slides; only a width change re-lays out
    if (touchOnly && innerWidth === lastW) return
    lastW = innerWidth
    ScrollTrigger.refresh()
    layout()
  }, 150)
})
// The page's size can change without a resize event (a scrollbar appearing, fonts
// settling, a line more or less after a language switch, a style change): re-measure
// whenever <main> changes width or height. Scroll positions are measured once, so
// without this the end of the page ("max") would be left where it was, and the
// contact rope, drawn up to the very bottom, would stop partway along.
let mainW = 0
let mainH = 0
new ResizeObserver(([e]) => {
  const w = Math.round(e.contentRect.width)
  const h = Math.round(e.contentRect.height)
  if (!mainW || (w === mainW && h === mainH)) return void ((mainW = w), (mainH = h))
  mainW = w
  mainH = h
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    ScrollTrigger.refresh()
    layout()
  }, 100)
}).observe($('main'))
ScrollTrigger.addEventListener('refresh', () => {
  layoutHero()
  layoutContact()
})

/* ───────────── Interactions ───────────── */

/* Phones: the menu panel. */
const bar = $('.bar')
const menu = $('#menu')
const menuBtn = $('.bar-menu')
const menuLabel = $('.bar-menu .visually-hidden')
let menuOpen = false
function setMenu(open, { focus = true } = {}) {
  if (open === menuOpen) return
  menuOpen = open
  const t = content[lang]
  menuBtn.setAttribute('aria-expanded', String(open))
  menuLabel.textContent = open ? t.menuClose : t.menuOpen
  bar.classList.toggle('is-open', open)
  if (open) {
    menu.hidden = false
    requestAnimationFrame(() => menu.classList.add('is-open'))
    lenis?.stop()
    if (focus) $('a', menu).focus({ preventScroll: true })
  } else {
    menu.classList.remove('is-open')
    lenis?.start()
    setTimeout(() => !menuOpen && (menu.hidden = true), reduced ? 0 : 700)
    if (focus) menuBtn.focus({ preventScroll: true })
  }
}
menuBtn.addEventListener('click', () => setMenu(!menuOpen))
addEventListener('keydown', (e) => e.key === 'Escape' && menuOpen && setMenu(false))
matchMedia('(min-width: 760px)').addEventListener('change', (e) => e.matches && setMenu(false, { focus: false }))

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]')
  if (!a) return
  const target = $(a.getAttribute('href'))
  if (!target) return
  e.preventDefault()
  if (menuOpen) setMenu(false, { focus: false })
  scrollTo(target)
})

$('.bar-lang').addEventListener('click', () => {
  lang = lang === 'en' ? 'fr' : 'en'
  localStorage.setItem('lang', lang)
  for (const { split, trigger } of splits.values()) {
    trigger?.kill()
    split.revert()
  }
  render()
  layoutContact()
  splitAll()
  ScrollTrigger.refresh()
})

/* ───────────── Boot ───────────── */

async function boot() {
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))])
  layout()
  document.documentElement.classList.add('is-ready')
  if (reduced) {
    chapterIndex()
    return
  }
  scrollScenes()
  chapterIndex()
  splitAll()
  ScrollTrigger.refresh()
  layout()
  intro()
}
boot()

if (import.meta.env.DEV) window.__dbg = { lenis, ropes, heroRope, contactRope, ScrollTrigger }
