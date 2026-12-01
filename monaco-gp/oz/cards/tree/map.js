















;(function () {
  'use strict'
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  
  const AT = { human: [600, 380], squiggy: [205, 165], tutor: [600, 120], sakha: [995, 165], leonardo: [205, 600], baird: [600, 640], william: [995, 600] }
  const PW = 1200, PH = 760
  let host = null, world = null, svg = null, L = null
  const VIEW_KEY = 'tois_map_view', HOMEV = { fit: true, zoom: 1, x: 0, y: 0 }
  let V = Object.assign({}, HOMEV); try { const j = JSON.parse(localStorage.getItem(VIEW_KEY) || 'null'); if (j && isFinite(j.zoom)) V = Object.assign({}, HOMEV, j) } catch (_) {}

  
  function routes () {
    const R = L.BOTS.map(b => ({ a: 'human', b: b.id, kind: 'you' }))
    
    
    const listed = (window.OZ_PROFILE && window.OZ_PROFILE.agents) || [], shown = listed.length ? listed : L.BOTS.filter(b => b.bot).map(b => b.id)
    const has = (id, cap) => { try { return !!(window.REG && window.REG.hasCap && window.REG.hasCap(id, cap)) } catch (_) { return false } }
    const up = (a, b) => { try { return !window.OZ_PERM || !window.OZ_PERM.canConfer || window.OZ_PERM.canConfer(a, b) } catch (_) { return true } }
    
    const may = a => { try { return !window.OZ_PERM || !window.OZ_PERM.canDelegate || window.OZ_PERM.canDelegate(a) } catch (_) { return true } }
    L.BOTS.filter(b => b.bot && has(b.id, 'delegate') && may(b.id)).forEach(a => L.BOTS.filter(b => b.bot && b.id !== a.id && shown.indexOf(b.id) >= 0 && up(a.id, b.id)).forEach(b => {
      const twin = R.find(r => r.kind === 'ask' && r.a === b.id && r.b === a.id)
      if (twin) twin.both = true; else R.push({ a: a.id, b: b.id, kind: 'ask' })
    }))
    return R
  }

  function box (b) {
    return '<section class="mm-box" tabindex="0" data-b="' + b.id + '" style="left:' + (AT[b.id][0] / PW * 100) + '%;top:' + (AT[b.id][1] / PH * 100) + '%" aria-label="' + esc(b.name + ', ' + b.role) + '">' +
      '<div class="mm-head">' +
        '<button class="mm-face" data-talk="' + b.id + '" aria-label="' + esc((b.bot ? 'talk to ' : 'open ') + b.name) + '" title="' + esc((b.bot ? 'talk to ' : 'open ') + b.name) + '"><img src="' + esc(b.face) + '" alt=""></button>' +
        '<div class="mm-who"><div class="mm-name">' + esc(b.name) + '</div><div class="mm-role">' + esc(b.role) + '</div></div>' +
      '</div>' +
      '<button class="mm-key" data-open="' + b.id + '" aria-label="' + esc('open ' + b.cardName) + '">' + esc(b.cardName) + '</button>' +
      '<div class="mm-leaves" role="list" aria-label="' + esc(b.name + '\'s recent work') + '"><span class="mm-none">…</span></div>' +
      
      '<div class="mm-near" hidden><div class="mm-nearbar">' +
        '<button class="mm-key" data-back="1" aria-label="back to the whole map (Esc)">◀ the map</button>' +
        (!b.bot && L.voice && L.voice[b.id] ? '<button class="mm-key" data-voice="' + b.id + '" aria-label="' + esc('talk to ' + b.name) + '">💬 talk to ' + esc(b.name) + '</button>' : '') +
        (b.bot ? '<button class="mm-key" data-talk="' + b.id + '" data-really="1" aria-label="' + esc('talk to ' + b.name) + '">💬 talk to ' + esc(b.name) + '</button>' : '') +
        '<button class="mm-key mm-go" data-open="' + b.id + '" aria-label="' + esc('keep working in ' + b.cardName) + '">open in ' + esc(b.cardName) + ' ↗</button>' +
      '</div><div class="mm-stage" role="region" aria-live="polite" aria-label="' + esc(b.name + ': the piece of work you came closer to') + '"></div></div>' +
    '</section>'
  }
  function paint () {
    unhost(); NEAR = null; NEAR_LEAF = null; host.classList.remove('closer')   
    host.innerHTML =
      '<div class="mm-view" role="toolbar" aria-label="move and zoom the map">' +
        [['zoom', 1.2, '＋', 'zoom in'], ['zoom', 1 / 1.2, '－', 'zoom out'], ['home', 0, '⌂', 'the whole map, back home']]
          .map(([v, n, g, l]) => '<button class="mm-vb" data-view="' + v + '" data-n="' + n + '" aria-label="' + l + '" title="' + l + '">' + g + '</button>').join('') + '</div>' +
      '<div class="mm-world"><svg class="mm-svg" aria-hidden="true"><g class="mm-lines"></g><g class="mm-beads"></g></svg>' +
        '<section class="mm-box mm-you" data-b="human" style="left:50%;top:50%" aria-label="you: whoever you talk to routes to the others">' +
          '<div class="mm-name">🌱 you</div><div class="mm-role">whoever you talk to asks the others</div></section>' +
        L.BOTS.map(box).join('') +
      '</div>' +
      '<div class="mm-flow" role="log" aria-live="polite" aria-label="signal flow: who asked whom"></div>'
    world = host.querySelector('.mm-world'); svg = host.querySelector('.mm-svg')
    applyView(); requestAnimationFrame(() => { lines(); if (V.fit !== false) fit() })
    L.BOTS.forEach(fill)
  }
  async function fill (b) {
    const box = host.querySelector('.mm-box[data-b="' + b.id + '"] .mm-leaves'); if (!box) return
    if (L.faceOf) L.faceOf(b.id).then(u => { const im = u && host.querySelector('.mm-box[data-b="' + b.id + '"] .mm-face img'); if (im) im.src = u })   
    let got = []; try { got = await L.READ[b.id]() } catch (_) {}
    box._leaves = got
    box.innerHTML = got.length ? got.map((l, n) => '<button class="mm-leaf" role="listitem" data-leaf="' + n + '" aria-label="' + esc(l.label + ', ' + l.sub + ', press to see it here, closer') + '" title="' + esc(l.label) + '">' +
      (l.thumb ? '<img src="' + esc(l.thumb) + '" alt="">' : '<span class="mm-ico" aria-hidden="true">' + l.emoji + '</span>') +
      '<span class="mm-lt">' + esc(l.label) + '</span><span class="mm-ls">' + esc(l.sub) + '</span></button>').join('') : '<span class="mm-none">nothing yet</span>'
    requestAnimationFrame(() => { lines(); if (V.fit !== false) fit() })   
  }

  
  
  const mid = (el) => { const w = world.getBoundingClientRect(), r = el.getBoundingClientRect(), z = V.zoom; return { x: (r.left + r.width / 2 - w.left) / z, y: (r.top + r.height / 2 - w.top) / z } }
  function lines () {
    if (!world || !world.isConnected) return
    const g = svg.querySelector('.mm-lines'), P = {}
    world.querySelectorAll('.mm-box').forEach(e => { P[e.dataset.b] = mid(e) })
    const c = P.human
    g.innerHTML = routes().map(r => {
      const a = P[r.a], b = P[r.b]; if (!a || !b) return ''
      let d
      if (r.kind === 'you') d = 'M' + a.x + ',' + a.y + ' L' + b.x + ',' + b.y
      else { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; let nx = mx - c.x, ny = my - c.y; const n = Math.hypot(nx, ny) || 1; const k = 0.35 * Math.hypot(b.x - a.x, b.y - a.y)
        const qx = mx + nx / n * k, qy = my + ny / n * k
        d = 'M' + a.x + ',' + a.y + ' Q' + qx + ',' + qy + ' ' + b.x + ',' + b.y }
      return '<path class="mm-route ' + r.kind + '" data-a="' + r.a + '" data-b="' + r.b + '" d="' + d + '"/>' +
        (r.kind === 'ask' ? midArrow(d, r.both) : '')
    }).join('')
  }
  
  function midArrow (d, both) {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); svg.appendChild(p)
    const len = p.getTotalLength(), m = p.getPointAtLength(len / 2), m2 = p.getPointAtLength(len / 2 + 1); p.remove()
    const ang = Math.atan2(m2.y - m.y, m2.x - m.x) * 180 / Math.PI
    const r = ang * Math.PI / 180, ux = Math.cos(r), uy = Math.sin(r)
    const one = (x, y, a) => '<path class="mm-arrow" d="M-7,-6 L7,0 L-7,6 z" transform="translate(' + x + ',' + y + ') rotate(' + a + ')"/>'
    return both ? one(m.x + ux * 9, m.y + uy * 9, ang) + one(m.x - ux * 9, m.y - uy * 9, ang + 180) : one(m.x, m.y, ang)
  }

  
  function routeEl (a, b) { return svg && (svg.querySelector('.mm-route[data-a="' + a + '"][data-b="' + b + '"]') || svg.querySelector('.mm-route[data-a="' + b + '"][data-b="' + a + '"]')) }
  function legs (from, to) {
    const d = routeEl(from, to); if (d) return [[d, d.dataset.a !== from]]
    const a = routeEl('human', from), b = routeEl('human', to), out = []
    if (a) out.push([a, true]); if (b) out.push([b, false]); return out
  }
  function bead (from, to, kind) {
    if (!host || host.hidden || !svg || !svg.isConnected) return
    const g = svg.querySelector('.mm-beads'), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
    c.setAttribute('r', '10'); c.setAttribute('class', 'mm-bead ' + (kind || '')); g.appendChild(c)
    ;[from, to].forEach(id => { const e = host.querySelector('.mm-box[data-b="' + id + '"]'); if (e) { e.classList.add('lit'); setTimeout(() => e.classList.remove('lit'), 2400) } })
    const Lg = legs(from, to); let i = 0, t0 = performance.now(); const MS = 650
    const step = now => {
      if (i >= Lg.length) { c.remove(); return }
      const [p, rev] = Lg[i], len = p.getTotalLength(), k = Math.min(1, (now - t0) / MS), pt = p.getPointAtLength((rev ? 1 - k : k) * len)
      c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y)
      if (k >= 1) { i++; t0 = now }
      requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }
  function say (t) { const f = host && host.querySelector('.mm-flow'); if (!f) return; const d = document.createElement('div'); d.textContent = t; f.prepend(d); while (f.children.length > 4) f.lastChild.remove() }
  function wants (id, words) {
    if (!host) return
    host.querySelectorAll('.mm-box.wants').forEach(e => { e.classList.remove('wants'); e.removeAttribute('title') })
    const e = id && host.querySelector('.mm-box[data-b="' + id + '"]'); if (e) { e.classList.add('wants'); e.setAttribute('title', words || '') }
  }

  
  
  
  
  
  
  
  
  
  let NEAR = null, NEAR_LEAF = null, FITZ = 1, NEARZ = 1, HOSTED = null
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  function unhost () { const h = HOSTED; HOSTED = null; try { if (h && window.OZ_DOCK && window.OZ_DOCK.hosted(h)) window.OZ_DOCK.out(h) } catch (_) {} }
  const boxEl = id => host.querySelector('.mm-box[data-b="' + id + '"]')
  function glide () { if (!world) return; world.classList.add('glide'); clearTimeout(glide.t); glide.t = setTimeout(() => world && world.classList.remove('glide'), 480) }
  function focusBox (el) {
    const w = world.getBoundingClientRect(), r = el.getBoundingClientRect(), z = V.zoom, W = host.clientWidth, H = host.clientHeight, TOP = 70, BOT = 68, PAD = 24
    const x0 = (r.left - w.left) / z, y0 = (r.top - w.top) / z, bw = r.width / z, bh = r.height / z
    const nz = Math.min((W - 2 * PAD) / bw, (H - TOP - BOT) / bh, 1.4)
    V = { fit: false, zoom: nz, x: (W - bw * nz) / 2 - x0 * nz, y: TOP + (H - TOP - BOT - bh * nz) / 2 - y0 * nz }; NEARZ = nz
    glide(); applyView()
  }
  function closer (id, leaf) {
    const el = boxEl(id); if (!el || id === 'human') return
    if (NEAR && NEAR !== id) { const o = boxEl(NEAR); if (o) { o.classList.remove('near'); o.querySelector('.mm-near').hidden = true } }
    NEAR = id; host.classList.add('closer'); el.classList.add('near'); el.querySelector('.mm-near').hidden = false
    host.querySelectorAll('.mm-box').forEach(b => b.classList.toggle('bg', b !== el))
    const stage = el.querySelector('.mm-stage'), bx = el.querySelector('.mm-leaves'), list = (bx && bx._leaves) || []
    bx.querySelectorAll('.mm-leaf').forEach((b, n) => b.setAttribute('aria-pressed', String(n === leaf)))
    const l = leaf != null ? list[leaf] : null, b = L.BOTS.find(x => x.id === id); NEAR_LEAF = l
    const D = window.OZ_DOCK
    if (HOSTED && HOSTED !== b.card) unhost()
    if (b.card && D && typeof D.into === 'function') {   
      
      let slot = stage.querySelector('.mm-live'); if (!slot || HOSTED !== b.card) { stage.innerHTML = '<div class="mm-live" aria-label="' + esc(b.cardName + ', the live card, here') + '"></div>'; slot = stage.firstChild }
      const was = HOSTED; HOSTED = b.card
      const el = was === b.card ? slot.firstElementChild : D.into(b.card, slot)
      
      
      
      
      
      
      
      
      if (!el) { HOSTED = null; stage.innerHTML = '<p class="mm-plain">the card did not come: open in ' + esc(b.cardName) + ' ↗</p>' }
      else if (l && l.open) {   
        const fr = el.querySelector('iframe'), go = () => { try { l.open() } catch (_) {} }
        if (fr && was !== b.card) { let done = false; const once = () => { if (!done) { done = true; go() } }; fr.addEventListener('load', once, { once: true }); setTimeout(once, 3000) } else go()
      }
    }
    else if (l && l.show) { stage.innerHTML = '<span class="mm-none">…</span>'; Promise.resolve(l.show(stage)).catch(e => { stage.textContent = 'could not show it: ' + (e && e.message) }) }
    else if (l) stage.innerHTML = '<div class="mm-note">' + esc(l.label) + '</div><p class="mm-plain">' + esc(l.sub) + '. Its own card has the rest: open in ' + esc(b.cardName) + ' ↗</p>'
    else if (L.voice && L.voice[id]) L.voice[id](stage)   
    else stage.innerHTML = '<p class="mm-plain">' + (list.length ? 'Press a piece of work on the left to see it here.' : 'Nothing here yet.') + ' The whole card: open in ' + esc(b.cardName) + ' ↗</p>'
    requestAnimationFrame(() => requestAnimationFrame(() => { lines(); focusBox(el) }))
    el.focus({ preventScroll: true })
  }
  function back () {
    if (!NEAR) return fit()
    const el = boxEl(NEAR); NEAR = null; NEAR_LEAF = null; unhost()
    host.classList.remove('closer'); host.querySelectorAll('.mm-box').forEach(b => b.classList.remove('bg'))
    if (el) { el.classList.remove('near'); el.querySelector('.mm-near').hidden = true; const st = el.querySelector('.mm-stage'); if (st) st.innerHTML = '' }
    requestAnimationFrame(() => requestAnimationFrame(() => { lines(); glide(); fit(); if (el) el.focus({ preventScroll: true }) }))
  }

  
  
  
  
  function applyView () {
    if (!world) return
    V.zoom = Math.min(2.5, Math.max(0.3, V.zoom))
    world.style.transform = 'translate(' + V.x + 'px,' + V.y + 'px) scale(' + V.zoom + ')'
    if (!NEAR) { try { localStorage.setItem(VIEW_KEY, JSON.stringify(V)) } catch (_) {} }
  }
  function extent () {   
    const w = world.getBoundingClientRect(), z = V.zoom, E = [Infinity, Infinity, -Infinity, -Infinity]
    const add = r => { E[0] = Math.min(E[0], (r.left - w.left) / z); E[1] = Math.min(E[1], (r.top - w.top) / z); E[2] = Math.max(E[2], (r.right - w.left) / z); E[3] = Math.max(E[3], (r.bottom - w.top) / z) }
    world.querySelectorAll('.mm-box').forEach(e => add(e.getBoundingClientRect()))
    const g = svg.querySelector('.mm-lines'); if (g && g.firstChild) add(g.getBoundingClientRect())
    return E
  }
  function fit () {
    if (!world || !host.clientWidth) return
    
    const E = extent(), W = host.clientWidth, H = host.clientHeight, TOP = 70, BOT = 68, PAD = 16
    const bw = E[2] - E[0], bh = E[3] - E[1]; if (!isFinite(bw) || bw <= 0) return
    const z = Math.min((W - 2 * PAD) / bw, (H - TOP - BOT) / bh, 1.15)
    V = { fit: true, zoom: z, x: (W - bw * z) / 2 - E[0] * z, y: TOP + (H - TOP - BOT - bh * z) / 2 - E[1] * z }; FITZ = z
    applyView()
  }
  function zoomAt (f, cx, cy) { const z0 = V.zoom; V.zoom = Math.min(2.5, Math.max(0.3, z0 * f)); const k = V.zoom / z0; V.x = cx - (cx - V.x) * k; V.y = cy - (cy - V.y) * k; V.fit = false; applyView() }
  function viewBy (v, n) {
    if (v === 'zoom') return zoomAt(n, host.clientWidth / 2, host.clientHeight / 2)
    if (v === 'move') { V.x += n[0]; V.y += n[1]; V.fit = false; return applyView() }
    if (NEAR) return back()
    glide(); fit()
  }
  function wire () {
    let drag = null
    host.addEventListener('pointerdown', e => { if (e.button !== 0 || e.target.closest('button, .mm-stage')) return; drag = { x: e.clientX, y: e.clientY, moved: false }; host.setPointerCapture(e.pointerId) })
    host.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return; drag.moved = true; drag.x = e.clientX; drag.y = e.clientY; viewBy('move', [dx, dy]) })
    host.addEventListener('pointerup', () => { drag = null })
    host.addEventListener('wheel', e => {
      if (e.target.closest('.mm-stage')) return   
      e.preventDefault(); const r = host.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX - r.left, e.clientY - r.top)
      
      if (NEAR && V.zoom < NEARZ * 0.8) return back()
      if (!NEAR && V.zoom > FITZ * 1.7) { const bx = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest && x.closest('.mm-box')).find(x => x && host.contains(x) && x.dataset.b !== 'human'); if (bx) closer(bx.dataset.b) }
    }, { passive: false })
    host.addEventListener('keydown', e => {
      const k = e.key, s = 40
      if (k === 'Escape' && NEAR) { e.preventDefault(); return back() }
      if (k === 'Enter' && e.target.classList && e.target.classList.contains('mm-box') && e.target.dataset.b !== 'human') { e.preventDefault(); return closer(e.target.dataset.b) }
      if (e.target.closest('.mm-stage')) return   
      if (k === 'ArrowLeft') viewBy('move', [s, 0]); else if (k === 'ArrowRight') viewBy('move', [-s, 0]); else if (k === 'ArrowUp') viewBy('move', [0, s]); else if (k === 'ArrowDown') viewBy('move', [0, -s])
      else if (k === '+' || k === '=') viewBy('zoom', 1.2); else if (k === '-' || k === '_') viewBy('zoom', 1 / 1.2); else if (k === '0') viewBy('home'); else return
      e.preventDefault()
    })
    host.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return
      if (t.dataset.view) return viewBy(t.dataset.view, +t.dataset.n)
      if (t.dataset.back) return back()
      if (t.dataset.voice) return closer(t.dataset.voice)   
      const own = t.closest('.mm-box'), id = own && own.dataset.b
      
      
      if (NEAR && id && id !== NEAR && id !== 'human') return closer(id, t.dataset.leaf != null ? +t.dataset.leaf : undefined)
      if (t.dataset.talk) return t.dataset.really ? L.talk(t.dataset.talk) : closer(t.dataset.talk)
      if (t.dataset.open) return (NEAR === t.dataset.open && NEAR_LEAF && NEAR_LEAF.open) ? NEAR_LEAF.open() : L.openOf(t.dataset.open)   
      
      if (t.dataset.leaf != null && id) return closer(id, +t.dataset.leaf)
    })
    try { new ResizeObserver(() => requestAnimationFrame(() => { lines(); if (NEAR) { const e = boxEl(NEAR); if (e) focusBox(e) } else if (V.fit !== false) fit() })).observe(host) } catch (_) {}
  }

  window.TOIS_MAP = {
    
    mount (el) {
      L = window.TOIS_LEAVES; if (!L) { el.textContent = 'the map needs tree.js (TOIS_LEAVES)'; return }
      host = el; host.tabIndex = 0; wire()   
      
      if (!window.__toisMapHeard) { window.__toisMapHeard = true
        
        window.addEventListener('tois-album', e => { const d = (e && e.detail) || {}; if (!host || !host.isConnected) return
          if (d.moved) return L.BOTS.forEach(b => { if (NEAR !== b.id) fill(b) })
          const b = L.BOTS.find(x => x.id === d.bot); if (b && NEAR !== d.bot) fill(b) })   
        
        setTimeout(() => { try { window.TOIS_ALBUM && window.TOIS_ALBUM.migrate && window.TOIS_ALBUM.migrate() } catch (_) {} }, 1500)
        L.onFlow(ev => { if (ev.from) bead(ev.from, ev.to, ev.kind); if (ev.text) say(ev.text) })
        L.onWants(wants) }
    },
    repaint () { if (host) paint() },
    bead, say, view: () => Object.assign({}, V), viewBy, routes: () => routes(), closer, back, near: () => NEAR, hosted: () => HOSTED,
  }
})()
