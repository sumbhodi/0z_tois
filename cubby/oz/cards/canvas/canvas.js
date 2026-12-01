















;(function () {
  'use strict'
  
  
  
  
  
  let HOST = '', CANVAS = ''
  const school = h => { HOST = String(h || '').toLowerCase(); CANVAS = HOST ? 'https://' + HOST + '/' : '' }
  const schoolAsk = () => { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
    return c && c.invoke ? c.invoke('inside_pages', { act: 'list' }).then(o => { school(o && o.home); return HOST }).catch(() => HOST) : Promise.resolve(HOST) }
  window.CUBBY_CANVAS_HOST = () => HOST   
  schoolAsk()
  function open () {
    const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
    if (!CANVAS) return   
    if (c && c.invoke) return c.invoke('open_url', { url: CANVAS }).catch(() => window.open(CANVAS, '_blank'))   
    window.open(CANVAS, '_blank')   
  }
  window.CARD_BUILDERS = window.CARD_BUILDERS || {}
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const VIEW = 'inside_view'
  const core = () => (window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)) || null
  const OVERLAYS = '.sg-overlay, [role="dialog"][aria-modal="true"], dialog[open]'
  
  
  
  
  
  
  function hostView (card, pane, fallback, bar) {
    const c = core(); if (!c || !c.invoke) { if (bar) bar.hidden = true; return }
    const btn = a => bar && bar.querySelector('[data-nav="' + a + '"]')
    
    
    
    
    
    
    
    let loading = false, fast = 0
    const seen = o => {   
      if (!bar || !o) return o
      const on = !!o.shown && state === 'shown'
      btn('back').disabled = !(on && o.canGoBack); btn('forward').disabled = !(on && o.canGoForward); btn('reload').disabled = !on
      loading = on && o.loading === true
      const r = btn('reload')
      if (r && r.dataset.loading !== String(loading)) {
        r.dataset.loading = String(loading); r.textContent = loading ? '✕' : '↻'
        r.setAttribute('aria-label', loading ? 'stop loading the Canvas page' : 'reload the Canvas page'); r.title = loading ? 'stop' : 'reload'
      }
      clearTimeout(fast); if (loading) fast = setTimeout(ask, 400)   
      return o
    }
    const ask = () => { if (state === 'shown' && !dead) c.invoke(VIEW, { act: 'state' }).then(seen).catch(() => {}) }
    const press = a => {
      if (state !== 'shown' || dead) return
      const act = a === 'reload' && loading ? 'stop' : a
      c.invoke(VIEW, { act }).then(seen).catch(e => { if (bar) bar.setAttribute('data-err', String((e && e.message) || e)) })
      setTimeout(ask, 300)   
    }
    if (bar) bar.addEventListener('click', e => { const b = e.target.closest('[data-nav]'); if (b && !b.disabled) press(b.dataset.nav) })
    const tick = setInterval(ask, 3000); window.addEventListener('focus', ask)
    let state = 'never', last = '', dead = false, raf = 0, mounted = false   
    let goes = 0   
    
    
    const LIVE = { test: u => /^https:\/\/login\.microsoftonline\.com(\/|$)/i.test(u) || (!!HOST && (u === 'https://' + HOST || String(u).startsWith('https://' + HOST + '/'))) }
    let want = ''   
    const covered = () => Array.from(document.querySelectorAll(OVERLAYS)).some(o => !card.contains(o) && o.getClientRects().length)
    
    
    
    
    
    
    
    
    
    const clips = el => { const cs = getComputedStyle(el); return cs.overflowX !== 'visible' || cs.overflowY !== 'visible' }
    const rect = () => {
      if (!pane.isConnected || card.classList.contains('collapsed') || covered()) return null
      const r = pane.getBoundingClientRect()
      let L = r.left, T = r.top, R = r.right, B = r.bottom
      L = Math.max(L, 0); T = Math.max(T, 0); R = Math.min(R, window.innerWidth); B = Math.min(B, window.innerHeight)
      for (let a = pane.parentElement; a && a !== document.body; a = a.parentElement) {   
        if (!clips(a)) continue
        const q = a.getBoundingClientRect(); L = Math.max(L, q.left); T = Math.max(T, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom)
      }
      
      document.querySelectorAll('.agent-bar, .card').forEach(o => {
        if (o === card || card.contains(o) || o.contains(card) || !o.getClientRects().length) return
        const q = o.getBoundingClientRect()
        if (q.right <= L || q.left >= R || q.bottom <= T || q.top >= B) return   
        const cut = { right: R - Math.max(L, q.left), left: Math.min(R, q.right) - L, bottom: B - Math.max(T, q.top), top: Math.min(B, q.bottom) - T }
        const side = Object.keys(cut).filter(k => (k === 'right' ? q.left > L : k === 'left' ? q.right < R : k === 'bottom' ? q.top > T : q.bottom < B))
          .sort((x, y) => cut[x] - cut[y])[0]   
        if (side === 'right') R = Math.max(L, q.left); else if (side === 'left') L = Math.min(R, q.right)
        else if (side === 'bottom') B = Math.max(T, q.top); else if (side === 'top') T = Math.min(B, q.bottom)
        else { R = L }   
      })
      if (R - L < 4 || B - T < 4) return null
      return { x: Math.round(L), y: Math.round(T), w: Math.floor(R - L), h: Math.floor(B - T) }   
    }
    const fail = e => { dead = true; card._dead = true; stop(); if (bar) bar.hidden = true; fallback.hidden = false; fallback.querySelector('.cv-why').textContent = 'Canvas could not show in this card (' + ((e && e.message) || e) + '), so it opens in its own window.' }
    const send = () => {
      raf = 0; if (dead) return
      if (!pane.isConnected) { if (!mounted) return setTimeout(kick, 100); if (state === 'shown') c.invoke(VIEW, { act: 'hide' }).catch(() => {}); return stop() }   
      mounted = true
      if (performance.now() < 2700) return setTimeout(kick, 2700 - performance.now())   
      const r = rect(), key = r ? [r.x, r.y, r.w, r.h].join(',') : 'hide'
      if (key === last) return; last = key
      if (!r) { if (state === 'shown') { state = 'hidden'; c.invoke(VIEW, { act: 'hide' }).then(seen).catch(() => {}) } return }
      if (state === 'shown') return c.invoke(VIEW, Object.assign({ act: 'place' }, r)).then(seen).catch(fail)
      const first = state === 'never'; state = 'shown'
      
      
      
      
      
      
      
      
      
      const show = url => c.invoke(VIEW, Object.assign({ act: 'show' }, url ? { url } : {}, r)).then(o => { if (o && o.shown === false) fail(new Error('the view did not show')); else seen(o) }).catch(fail)
      if (want || !first) { const url = want; want = ''; return show(url) }
      const n = goes
      
      
      schoolAsk().then(() => c.invoke(VIEW, { act: 'state' })).then(o => LIVE.test(String((o && o.url) || ''))).catch(() => false).then(keep => show(goes !== n || keep ? '' : CANVAS))
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(send) }
    
    card._go = url => { if (dead) return false; goes++; want = String(url || ''); if (state === 'shown') { const u = want; want = ''; c.invoke(VIEW, { act: 'show', url: u }).then(seen).catch(fail) } else kick(); return true }
    const ro = new ResizeObserver(kick); ro.observe(pane)
    const io = new IntersectionObserver(kick); io.observe(pane)
    const mo = new MutationObserver(kick); mo.observe(card, { attributes: true, attributeFilter: ['class', 'hidden', 'style'] })
    
    
    
    const mb = new MutationObserver(recs => { if (recs.some(m => m.type === 'childList' && m.target.matches && m.target.matches('.zone, #card-stack, #desk'))) watchDesk(); kick() }); mb.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'hidden', 'class', 'style'] })
    
    
    const rd = new ResizeObserver(kick)
    function watchDesk () { rd.disconnect(); document.querySelectorAll('.zone, #card-stack, .agent-bar, #desk > *').forEach(el => rd.observe(el)) }
    watchDesk()
    window.addEventListener('scroll', kick, true); window.addEventListener('resize', kick)
    function stop () { clearInterval(tick); window.removeEventListener('focus', ask); ro.disconnect(); io.disconnect(); mo.disconnect(); mb.disconnect(); rd.disconnect(); window.removeEventListener('scroll', kick, true); window.removeEventListener('resize', kick) }
    kick()
  }
  function toLeftWing (card) {
    let done = false; try { done = localStorage.getItem('cubby_canvas_winged') === '1' } catch (_) {}
    if (done) return
    let tries = 0
    const look = () => {
      const stack = document.getElementById('card-stack')
      if (!card.isConnected) { if (++tries < 50) setTimeout(look, 100); return }
      if (stack && stack.contains(card) && window.OZ_DOCK && window.OZ_DOCK.toWing) window.OZ_DOCK.toWing(card, 'left')
      try { localStorage.setItem('cubby_canvas_winged', '1') } catch (_) {}
    }
    setTimeout(look, 0)
  }
  
  
  
  
  
  
  
  
  
  
  
  
  
  window.CUBBY_CANVAS_QUIET = () => !!(window.ozBotHandsOff && window.ozBotHandsOff())
  window.CUBBY_CANVAS_GO = (url, fromEvent) => {
    url = String(url || CANVAS)
    const q = id => document.querySelector('.card[data-card="' + id + '"]')
    if (window.CUBBY_CANVAS_QUIET()) {
      const c = core(), card0 = q('canvas')
      if (card0 && card0.isConnected && !card0.classList.contains('collapsed') && !card0._dead && typeof card0._go === 'function' && card0._go(url)) return true   
      if (c && c.invoke) { c.invoke(VIEW, { act: 'load', url }).catch(() => {}); return true }
      return false
    }
    const bear = q('bear'), bearOpen = !!(bear && bear.isConnected && !bear.classList.contains('collapsed'))
    let card = q('canvas')
    if (!card || !card.isConnected || card.classList.contains('collapsed')) { if (window.toggleCard) window.toggleCard('canvas', true, {}) }
    card = q('canvas')
    const stack = document.getElementById('card-stack')
    if (card && stack && stack.contains(card) && window.OZ_DOCK && window.OZ_DOCK.toWing) window.OZ_DOCK.toWing(card, 'left')
    if (bearOpen) { const b = q('bear'); if (b && b.classList.contains('collapsed') && window.expandCard) window.expandCard(b) }
    if (card && window.OZ_HULL && window.OZ_HULL.scrollTo) { try { window.OZ_HULL.scrollTo(card) } catch (_) {} }
    if (card && typeof card._go === 'function' && card._go(url)) return true
    if (fromEvent) return false   
    const c = core(); if (c && c.invoke) c.invoke('open_url', { url }).catch(() => window.open(url, '_blank')); else window.open(url, '_blank')
    return false
  }
  
  
  
  
  
  let taking = '', takingAt = 0
  window.addEventListener('oz-inside-open', ev => {
    const url = ev && ev.detail && ev.detail.url
    if (!url || !core()) return
    const P = window.OZ_PROFILE, onProfile = !P || !P.cards || P.cards.indexOf('canvas') >= 0
    const card = document.querySelector('.card[data-card="canvas"]')
    if (!onProfile || !window.toggleCard || (card && card._dead)) return
    if (url === taking && performance.now() - takingAt < 2000) return
    ev.preventDefault(); taking = url; takingAt = performance.now()
    try { window.CUBBY_CANVAS_GO(url, true) } catch (_) {}
  })
  
  
  
  window.CUBBY_CANVAS_SEALED = null
  window.addEventListener('oz-inside-sealed', ev => {
    const row = ev && ev.detail; if (!row) return
    window.CUBBY_CANVAS_SEALED = Object.assign({ seen: Date.now() }, row)
    const b = document.querySelector('.card[data-card="canvas"] .cv-seal'), say = b && b.querySelector('.cv-seal-say')
    if (!b || !say) return
    say.textContent = 'Stopped before it left your Mac: ' + (row.what || 'a submit') + '. That press is yours alone. If it was your own click, press it again ' +
      'in the card now, or open this page in Chrome and do it there.'
    b.hidden = false
  })
  
  
  const CANVAS_PAGES = { list: [] }
  function pagesLoad () {
    const c = core(); if (!c || !c.invoke) return Promise.resolve(CANVAS_PAGES.list)
    return c.invoke('inside_pages', { act: 'list' }).then(r => { CANVAS_PAGES.list = (r && r.pages) || []; window.dispatchEvent(new CustomEvent('cubby-canvas-pages')); return CANVAS_PAGES.list }).catch(() => CANVAS_PAGES.list)
  }
  const BIG = 'font-size:20px;min-height:56px;padding:8px 18px;border-radius:12px;cursor:pointer'   
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  window.CARD_BUILDERS.canvas = function buildCanvas () {
    const body = document.createElement('div'); body.className = 'mw-host cv-host'; body.setAttribute('role', 'region'); body.setAttribute('aria-label', 'Canvas, in this card')
    
    
    
    
    
    
    
    
    const bar = document.createElement('div'); bar.className = 'cv-bar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Canvas page')
    bar.addEventListener('mousedown', e => e.stopPropagation())
    bar.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation() })   
    bar.innerHTML = '' +
      
      '<button class="mw-act cv-nav" type="button" data-nav="back" disabled aria-label="back a page in Canvas" title="back">←</button>' +
      '<button class="mw-act cv-nav" type="button" data-nav="forward" disabled aria-label="forward a page in Canvas" title="forward">→</button>' +
      '<button class="mw-act cv-nav" type="button" data-nav="reload" data-loading="false" disabled aria-label="reload the Canvas page" title="reload">↻</button>' +
      
      '<span class="cv-who" role="status" aria-live="polite"></span>'
    bar.addEventListener('click', e => e.stopPropagation())   
    
    
    
    
    
    
    body.innerHTML = '<form class="cv-school mw-card" hidden style="padding:12px 14px;margin:0 0 8px;font-size:20px;line-height:1.4">' +
      '<label style="display:block;margin:0 0 8px">Your school\'s Canvas address <input class="cv-school-in" type="url" required placeholder="https://yourschool.instructure.com" autocomplete="url" spellcheck="false" style="font-size:20px;min-height:48px;width:100%;box-sizing:border-box"></label>' +
      '<button class="mw-act yes" type="submit" style="font-size:22px;min-height:56px;padding:10px 28px">Open my Canvas</button> ' +
      '<span class="cv-school-say" role="status"></span></form>' +
      
      
      
      
      
      '<div class="cv-tabs" role="tablist" aria-label="your pages" style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px"></div>' +
      '<form class="cv-add mw-card" hidden style="padding:12px 14px;margin:0 0 8px;font-size:20px"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' +
        '<label>Name <input name="name" required maxlength="40" placeholder="School portal" style="font-size:20px;min-height:48px;width:9em"></label>' +
        '<label>Address <input name="url" required type="url" placeholder="https://portal.yourschool.edu/" spellcheck="false" style="font-size:20px;min-height:48px;width:18em"></label>' +
        '<button type="submit" class="mw-act yes" style="font-size:22px;min-height:56px;padding:10px 28px">Add this page</button>' +
        '<span class="cv-add-say" role="status" aria-live="polite"></span>' +
        '<div class="cv-mine" style="flex-basis:100%"></div>' +
      '</div></form>' +
      '<div class="cv-seal mw-card" role="alert" hidden style="padding:12px 14px;margin:0 0 8px;font-size:18px;line-height:1.4">' +
      '<p class="cv-seal-say" style="margin:0 0 10px"></p>' +
      '<button class="mw-act yes" type="button" data-do="chrome" style="font-size:22px;min-height:56px;padding:10px 28px">Open this page in Chrome</button> ' +
      '<button class="mw-act" type="button" data-do="seal-x" aria-label="hide this message" title="hide" style="font-size:20px;min-height:56px;min-width:56px">✕</button>' +
      '</div>' +
      '<div class="cv-pane" style="position:relative;width:100%;height:calc(100vh - 200px);min-height:440px">' +
      '<div class="mw-card cv-fallback" style="padding:16px"' + (core() ? ' hidden' : '') + '>' +
      '<button class="mw-act yes" type="button" data-do="canvas" style="font-size:22px;min-height:56px;padding:10px 28px">Canvas</button>' +
      '<p class="mw-mark cv-why" style="margin-top:12px">Opens your school\'s Canvas in Cubby\'s own window. You sign in there yourself; Cubby keeps that sign-in apart from Chrome. ' +
      'Links to Canvas from your notes open there too.</p></div></div>'
    
    
    const schoolForm = body.querySelector('.cv-school')
    schoolAsk().then(h => { schoolForm.hidden = !!h })
    schoolForm.addEventListener('submit', e => {
      e.preventDefault()
      const say = schoolForm.querySelector('.cv-school-say'), raw = schoolForm.querySelector('.cv-school-in').value.trim(), c = core()
      let u; try { u = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw) } catch (_) { say.textContent = 'That is not a web address.'; return }
      if (!c || !c.invoke) { say.textContent = 'Canvas opens in the app only.'; return }
      c.invoke('inside_pages', { act: 'add', name: 'Canvas', url: 'https://' + u.hostname + '/' })
        .then(o => { school(o && o.home); if (!HOST) throw new Error('that address names no school (like yourschool.instructure.com)'); schoolForm.hidden = true; pagesLoad(); window.CUBBY_CANVAS_GO(CANVAS) })   
        .catch(err => { say.textContent = String((err && err.message) || err) })
    })
    body.addEventListener('click', e => {
      if (e.target.closest('[data-do="canvas"]')) open()
      if (e.target.closest('[data-do="seal-x"]')) { const b = body.querySelector('.cv-seal'); if (b) b.hidden = true }
      if (e.target.closest('[data-do="chrome"]')) { const c = core(); if (c && c.invoke) c.invoke(VIEW, { act: 'chrome' }).catch(err => { const say = body.querySelector('.cv-seal-say'); if (say) say.textContent = String((err && err.message) || err) }) }
    })
    
    
    
    
    
    
    
    
    const card = window.makeCard({ id: 'canvas', icon: 'cards/canvas/canvas-sail-cut.png', title: 'CANVAS', skin: 'p-mywork', topbar: bar, body, bottom: false })
    
    hostView(card, body.querySelector('.cv-pane'), body.querySelector('.cv-fallback'), bar)
    
    
    const tabs = body.querySelector('.cv-tabs'), form = body.querySelector('.cv-add')
    let on = ''   
    const paintTabs = () => {
      const pages = CANVAS_PAGES.list
      tabs.innerHTML = pages.map(p => '<button type="button" role="tab" class="mw-act cv-tab" data-url="' + esc(p.url) + '" aria-selected="' + (p.url === on) + '" title="' + esc(p.url) + '" style="' + BIG + (p.url === on ? ';font-weight:700;outline:3px solid currentColor' : '') + '">' + esc(p.name) + '</button>').join('') +
        '<button type="button" class="mw-act cv-plus" aria-label="add a page" aria-expanded="' + !form.hidden + '" title="add a page" style="' + BIG + '">＋</button>'
      const mine = pages.filter(p => p.from === 'added')
      body.querySelector('.cv-mine').innerHTML = mine.length ? 'Pages you added: ' + mine.map(p => '<button type="button" class="mw-act cv-drop" data-url="' + esc(p.url) + '" aria-label="remove the page ' + esc(p.name) + '" title="remove" style="' + BIG + '">' + esc(p.name) + ' ✕</button>').join(' ') : ''
    }
    window.addEventListener('cubby-canvas-pages', paintTabs)
    const said = t => { body.querySelector('.cv-add-say').textContent = t }
    body.addEventListener('click', e => {
      const t = e.target.closest('.cv-tab'); if (t) { on = t.dataset.url; paintTabs(); if (card._go) card._go(t.dataset.url) }
      if (e.target.closest('.cv-plus')) { form.hidden = !form.hidden; paintTabs(); if (!form.hidden) form.querySelector('input[name="name"]').focus() }
      const d = e.target.closest('.cv-drop')
      if (d) { const c = core(); if (c && c.invoke) c.invoke('inside_pages', { act: 'remove', url: d.dataset.url }).then(() => pagesLoad()).then(() => said('Removed.')).catch(err => said(String((err && err.message) || err))) }
    })
    form.addEventListener('submit', e => {
      e.preventDefault()
      const c = core(); if (!c || !c.invoke) return said('Pages open in the Cubby app only.')
      const name = form.elements.namedItem('name').value, url = form.elements.namedItem('url').value
      c.invoke('inside_pages', { act: 'add', name, url }).then(() => pagesLoad()).then(() => {
        said('Added "' + name.trim() + '". Sakha can read it now.'); form.reset()
        const p = CANVAS_PAGES.list.filter(x => x.name.toLowerCase() === name.trim().toLowerCase())[0]; if (p && card._go) { on = p.url; paintTabs(); card._go(p.url) }
      }).catch(err => said(String((err && err.message) || err)))
    })
    paintTabs(); pagesLoad()
    toLeftWing(card)
    return card
  }

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const READ = 'inside_read'
  
  
  
  
  
  
  
  
  
  const CAP = 30000
  const FILLER = new Set(['Click to test a different score', 'Details', 'Submission Progress Status', 'Print Grades', 'Apply', 'Arrange By',
    'Apply filters. Note: clicking this button will cause the page to reload.'])
  const tidy = t => String(t || '').split('\n').map(l => l.replace(/[\t ]+/g, ' ').trim())
    .filter(l => l && !FILLER.has(l) && !/^\d{1,2}$/.test(l) && !/^You can view your grades based on What-If scores/.test(l))
  let last = null     
  const MT = window.makeTool
  if (MT) MT({ id: 'canvas_read', need: 'optional: from', card: 'canvas', klass: 'read',
    readback: () => last ? 'the Canvas window showed "' + last.title + '" (' + last.url + '), read only: nothing typed, clicked or kept' : 'the Canvas window has not been read yet',
    blurb: 'read the page open in Cubby\'s Canvas window: its title and its text. Read only.',   
    clue: `read what is open in their Canvas window (Cubby's own window, where they signed in), to check THEIR answer after they have tried.
template: { "tool": "canvas_read" } · { "tool": "canvas_read", "from": 400 }
- no arguments: it reads the page they have open. If nothing is open, ask them to open the question in Canvas first (the Canvas tile, the sail).
- "from": optional, a line number. A very long page is cut and says "cut at line N of M"; call again with "from": N for the rest.
- read only: it never types, clicks, submits or answers anything there.
- on a quiz they are taking it also prints THEIR ANSWERS (picked, and typed exactly, in quotes): check those by their ladder. On other pages, ask for their pick.`,
    
    
    strike: async call => {
      const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
      if (!c || !c.invoke) return 'canvas_read: this needs the Cubby app (no Canvas window in a plain browser).'
      let r
      try { r = await c.invoke(READ, {}) } catch (e) { return 'canvas_read: the Canvas window could not be read (' + ((e && e.message) || e) + '). Is it open? Press the Canvas tile (the sail).' }
      if (!r || (!r.title && !r.text)) return 'canvas_read: no Canvas page is open. Ask them to open the question in Canvas (the Canvas tile, the sail), then try again.'
      const title = String(r.title || '').trim(), url = String(r.url || ''), text = String(r.text || '')
      
      last = { title: title || '(no title)', url }
      learnCourse(url, title)   
      
      
      
      
      const lines = tidy(text), from = Math.max(0, Math.min(lines.length, parseInt((call && call.from) || 0, 10) || 0))
      let n = from, used = 0; while (n < lines.length && used + lines[n].length + 1 <= CAP) { used += lines[n].length + 1; n++ }
      const body = (from ? '(from line ' + from + ' of ' + lines.length + ')\n' : '') + lines.slice(from, n).join('\n') +
        (n < lines.length ? '\n… CUT at line ' + n + ' of ' + lines.length + ': the rest is not in this read. Call canvas_read with "from": ' + n + ' for it.' : '')
      
      
      
      
      
      
      const A = Array.isArray(r.answers) ? r.answers : null
      const ans = A ? '\n\nTHEIR ANSWERS ON THIS PAGE, as it stands now (picked = boxes or dropdowns; typed = exactly as typed, in quotes):\n' +
        A.map(q => 'Q' + q.n + (q.question ? ' — ' + String(q.question).slice(0, 120) : '') + '\n   ' +
          ((q.picked || []).length ? 'picked: ' + q.picked.map(x => '[' + x + ']').join(' + ') : '') +
          ((q.picked || []).length && (q.typed || []).length ? ' · ' : '') +
          ((q.typed || []).length ? 'typed: ' + q.typed.map(x => JSON.stringify(String(x))).join(' · ') : '') +
          (!(q.picked || []).length && !(q.typed || []).length ? 'nothing picked or typed yet' : '')).join('\n') : ''
      
      
      
      
      
      
      const F = Array.isArray(r.frames) ? r.frames : [], readF = F.filter(f => f.state === 'read'), badF = F.filter(f => f.state !== 'read' && f.state !== 'empty')
      const host = f => { try { return new URL(f.origin || f.url).hostname || f.origin } catch (_) { return f.origin || f.url || 'another site' } }
      const WHY = { loading: 'did not finish loading in 4 seconds', 'sign-in': 'shows a sign-in form, which is never read', error: 'could not be read' }
      const frameLine = badF.length ? '\n\n(frames: ' + badF.map(f => 'the part of this page from ' + host(f) + ' ' + (WHY[f.state] || f.state) + (f.why ? ' (' + f.why + ')' : '')).join('; ') +
        (readF.length ? '' : '. That part is not in this read: tell them so, and ask them to wait for it to show (or press Reload in the card), then call canvas_read ONCE more. Do not walk to other pages looking for it.') + ')'
        : (readF.length ? '\n\n(this read includes ' + readF.length + ' frame' + (readF.length > 1 ? 's' : '') + ' drawn inside the page: ' + readF.map(host).join(' · ') + '; each starts at its "── frame from" line)' : '')
      return 'canvas_read: "' + (title || '(no title)') + '"\n' + url + (r.cut ? '\n(the window cut a very long page)' : '') + '\n\n' + body + ans + frameLine +
        (A ? '' : '\n\n(this page shows the question\'s words, not their answers: ask them for their pick if they have not said it)')
    } })

  
  
  
  
  
  
  
  let ctlLast = null
  if (MT) MT({ id: 'canvas_controls', need: 'optional: role', card: 'canvas', klass: 'read',
    readback: () => ctlLast ? 'read ' + ctlLast.n + ' controls on "' + ctlLast.title + '" (' + ctlLast.url + '); pressed nothing, no field value read' : 'the Canvas page\'s controls have not been read yet',
    blurb: 'list every button, link, tab and field on the Canvas page, by role and name, the way a screen reader says them. Read only: presses nothing, never reads a field\'s value.',
    clue: `read the controls on their Canvas page BEFORE you choose where to go: every button, link, tab and field, by its role and its name.
template: { "tool": "canvas_controls" } · { "tool": "canvas_controls", "role": "link" }
- no arguments: all of them. "role": only one kind (link · button · tab · textbox · checkbox · combobox).
- then go by the EXACT name you read: { "tool": "canvas_go", "name": "<a link's name>" }. Never by position, never a guess.
- read only: it presses nothing. A field says "filled" or "empty", never what is in it. "wet" means a secret field: theirs alone.
- a button (Submit, Start Quiz, Post Reply) is theirs to press: say its name and where it is, and let them press it.`,
    strike: async call => {
      const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
      if (!c || !c.invoke) return 'canvas_controls: this needs the Cubby app (no Canvas card in a plain browser).'
      let r; try { r = await c.invoke('controls_read', { where: 'inside', max: 600 }) } catch (e) { return 'canvas_controls: the Canvas page could not be read (' + ((e && e.message) || e) + ').' }
      if (!r) return 'canvas_controls: no Canvas page is open. Open one with canvas_go first.'
      const want = call && call.role ? String(call.role).toLowerCase() : '', rows = (r.controls || []).filter(x => !want || x.role === want)
      ctlLast = { n: rows.length, title: r.title || '(no title)', url: r.url || '' }
      const line = x => x.role + ' · ' + (x.name || '(no name)') + (x.state ? ' · ' + x.state : '') + (x.wet ? ' · wet (theirs alone)' : '')
      return 'canvas_controls: "' + (r.title || '(no title)') + '"\n' + r.url + '\n' + rows.length + (want ? ' ' + want + '(s)' : ' controls') + (r.cut ? ' (the page has more than 600; these are the first)' : '') +
        (r.unnamed ? ' · ' + r.unnamed + ' with no name (a screen reader cannot say them either)' : '') + '\n\n' + rows.map(line).join('\n') +
        '\n\nGo by a link\'s exact name: { "tool": "canvas_go", "name": "…" }. Buttons are theirs to press.'
    } })

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const SEAL_WORDS = /\b(push|commit|submit|publish|post|repost|send|tweet|comment|reply all|buy|pay|purchase|order|delete|remove|discard|archive|withdraw|report|decline|connect|confirm|check ?out|sign|agree|accept|unsubscribe|save|apply|start|take|begin|resume|attempt|turn in|upload)\b/i
  const SEAL_PAGE = /\/courses\/\d+\/(quizzes|assignments)\/\d+(\/|$)/
  const sealSays = (what) => what + ' is the human\'s press, not yours: tell them where the button is and let them press it.'
  
  let sealHeard = ''
  function sealLine (st) {
    const row = (st && st.sealed) || window.CUBBY_CANVAS_SEALED; if (!row || !row.at || row.at === sealHeard) return ''
    sealHeard = row.at
    return '\n⛔ refused at the network, before it left the Mac (' + (row.method || 'POST') + ' ' + (row.path || '') + '): ' + sealSays(row.what || 'that')
  }
  const NAV = [
    /^\/$/, /^\/courses\/?$/, /^\/grades\/?$/, /^\/calendar\/?$/,
    /^\/courses\/\d+\/?$/,
    /^\/courses\/\d+\/(modules|assignments|grades|pages|announcements|files|quizzes|discussion_topics)\/?$/,
    /^\/courses\/\d+\/assignments\/syllabus\/?$/,
    /^\/courses\/\d+\/(assignments|quizzes|discussion_topics|announcements)\/\d+\/?$/,
    /^\/courses\/\d+\/pages\/[A-Za-z0-9_%.-]+\/?$/,
    /^\/courses\/\d+\/files\/\d+(\/preview)?\/?$/,
    /^\/courses\/\d+\/files\/folder\/[A-Za-z0-9_%./-]*$/,
    /^\/courses\/\d+\/modules\/items\/\d+\/?$/,
    
    /^\/courses\/\d+\/external_tools\/\d+\/?$/,                 
    /^\/courses\/\d+\/assignments\/\d+\/submissions\/\d+\/?$/,  
    /^\/courses\/\d+\/quizzes\/\d+\/history\/?$/,                
  ]
  const PLACES = { home: '/', courses: '/courses', 'all grades': '/grades', calendar: '/calendar', course: '', modules: '/modules',
    assignments: '/assignments', grades: '/grades', pages: '/pages', announcements: '/announcements', syllabus: '/assignments/syllabus',
    files: '/files', quizzes: '/quizzes', discussions: '/discussion_topics' }
  function navOk (raw) {
    if (!HOST) return { ok: false, why: 'no school Canvas address yet: ask them to type it once in the Canvas card (the box at its top)' }   
    let u; try { u = new URL(String(raw || ''), CANVAS) } catch (_) { return { ok: false, why: 'not an address' } }
    if (u.protocol !== 'https:' || u.hostname !== HOST) return { ok: false, why: 'only ' + HOST + ' (this is ' + (u.hostname || u.protocol) + ')' }
    const path = u.pathname.replace(/\/{2,}/g, '/')
    
    
    
    
    
    
    
    if (!NAV.some(re => re.test(path))) return { ok: false, why: 'that page is not on the walk list (' + path + '): the walk reads Canvas, it never submits, takes, edits, replies or downloads' }
    const mi = u.searchParams.get('module_item_id')
    return { ok: true, url: 'https://' + HOST + path + (mi && /^\d+$/.test(mi) ? '?module_item_id=' + mi : '') }
  }
  window.CUBBY_CANVAS_NAV_OK = navOk   
  
  
  const COURSES_KEY = 'cubby_canvas_courses'
  
  
  
  
  
  
  
  
  
  const BAD = /suspended|not found|unauthori[sz]ed|access denied|page error|log ?in|sign ?in|forbidden|error/i
  function courses () {
    let all = {}; try { all = JSON.parse(localStorage.getItem(COURSES_KEY) || '{}') || {} } catch (_) { all = {} }
    let healed = false; Object.keys(all).forEach(id => { if (!/^\d{5,}$/.test(id) || BAD.test(all[id])) { delete all[id]; healed = true } })
    if (healed) { try { localStorage.setItem(COURSES_KEY, JSON.stringify(all)) } catch (_) {} }
    return all
  }
  
  
  const COURSE_TOP = /\/courses\/\d{5,}(\/(modules|assignments|grades|announcements|pages|files|quizzes|discussion_topics|assignments\/syllabus))?\/?$/
  function learnCourse (url, title, name) {
    const m = /\/courses\/(\d{5,})/.exec(String(url || '')); if (!m) return
    let n = String(name || '').trim()
    if (!n) {
      let path = ''; try { path = new URL(String(url), CANVAS).pathname } catch (_) { return }
      if (!COURSE_TOP.test(path)) return
      const t = String(title || '').trim(); n = t.indexOf(': ') >= 0 ? t.slice(t.lastIndexOf(': ') + 2) : t
    }
    if (!n || /^(dashboard|courses?|canvas|log ?in)$/i.test(n) || BAD.test(n)) return
    const all = courses(), had = all[m[1]] || ''
    if (had && squash(had).indexOf(squash(n)) >= 0) return
    all[m[1]] = (had ? had + ' / ' + n : n).slice(0, 160)   
    try { localStorage.setItem(COURSES_KEY, JSON.stringify(all)) } catch (_) {}
  }
  
  
  
  let seeded = null
  function seedFromBear () {
    if (seeded) return seeded
    seeded = (async () => {
      if (typeof fetch !== 'function') return 0
      const B = 'cards/bear/book/', slugs = new Set()
      for (const idx of ['fall26.html', 'degree.html']) {
        try { const t = await (await fetch(B + idx)).text(); (t.match(/href="([a-z0-9]+)\.html/g) || []).forEach(h => slugs.add(h.slice(6, -5))) } catch (_) {}
      }
      ;['fall26', 'degree'].forEach(x => slugs.delete(x))
      let n = 0
      for (const slug of slugs) {
        try {
          const p = await (await fetch(B + 'pack-' + slug + '.json')).json(), count = {}
          ;(JSON.stringify(p).match(/instructure\.com\/courses\/(\d{5,})/g) || []).forEach(u => { const id = u.split('/').pop(); count[id] = (count[id] || 0) + 1 })
          const top = Object.keys(count).sort((a, b) => count[b] - count[a])[0]
          if (top && count[top] >= 3) { learnCourse('/courses/' + top, '', [p.class || p.clsname || slug, p.code].filter(Boolean).join(' · ')); n++ }
        } catch (_) {}
      }
      return n
    })()
    return seeded
  }
  const squash = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '')
  
  
  
  const MENU_WORD = /^(home|courses?|dashboard|modules|assignments|grades|syllabus|announcements|pages|files|quizzes|discussions|people|calendar|inbox|help|account|groups|zoom|outcomes|collaborations)$/i
  function learnLinks (links) {
    if (!Array.isArray(links)) return
    links.forEach(l => { const h = String((l && l.href) || ''), t = String((l && l.text) || '').trim()
      if (/^https:\/\/[^/]+\/courses\/\d{5,}\/?$/.test(h) && t.length >= 4 && !MENU_WORD.test(t)) learnCourse(h, '', t) })
  }
  function findCourse (want, nowUrl) {
    const all = courses(), w = String(want == null ? '' : want).trim()
    if (!w) { const m = /\/courses\/(\d+)/.exec(String(nowUrl || '')); return m ? { id: m[1] } : { err: 'which course? Give "course" (its name or number), or go "to": "courses" first.' } }
    
    if (/^\d{5,}$/.test(w)) return { id: w }
    const hits = Object.keys(all).filter(id => squash(all[id]).indexOf(squash(w)) >= 0)
    if (hits.length === 1) return { id: hits[0] }
    if (hits.length > 1) return { err: '"' + w + '" matches more than one course: ' + hits.map(id => all[id] + ' (' + id + ')').join(' · ') + '. Say which.' }
    return { err: 'no course called "' + w + '" seen yet' + (Object.keys(all).length ? ' (seen: ' + Object.keys(all).map(id => all[id] + ' (' + id + ')').join(' · ') + ')' : '') +
      '. Go "to": "courses" and read the list (canvas_read), or give the course number from its address.' }
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  function walkLine (text) {   
    const el = document.querySelector('.card[data-card="canvas"] .cv-who'); if (el) el.textContent = text
  }
  let went = null   
  async function settle (c, before) {   
    const quiet = !!(window.CUBBY_CANVAS_QUIET && window.CUBBY_CANVAS_QUIET())   
    let st = null
    for (let i = 0; i < 40; i++) {
      await sleep(i ? 400 : 300)
      try { st = await c.invoke(VIEW, { act: 'state' }) } catch (_) { st = null; continue }
      
      if (st && (st.shown || quiet) && st.url && st.loading !== true && (st.url !== before || i >= 4)) break
    }
    
    
    let r = null; try { r = await c.invoke(READ, { links: true }) } catch (e) { return { url: (st && st.url) || '', title: '', why: String((e && e.message) || e) } }
    if (r) { learnCourse(r.url, r.title); learnLinks(r.links) }
    return { url: (r && r.url) || (st && st.url) || '', title: (r && r.title) || '', links: r && r.links }
  }
  if (MT) MT({ id: 'canvas_go', need: 'optional: to, course, name, url', card: 'canvas', klass: 'read',
    readback: () => went ? 'the Canvas card shows "' + (went.title || '(no title yet)') + '" (' + went.url + '); Sakha moved it there and pressed nothing on the page' : 'Sakha has not moved the Canvas card yet',
    blurb: 'walk their Canvas in the Canvas card: go to a course, its modules, assignments, grades, pages, announcements or syllabus, open one item, go back. It never submits, takes, edits or posts.',
    
    
    
    
    
    
    clue: `walk their Canvas in the Canvas card (they watch it move), then read the page with canvas_read.
ONE CALL gets you there; do not go to "courses" or "home" first when the course is known:
  their grades in a class:        { "tool": "canvas_go", "to": "grades", "course": "MATH 1050" }
  that class's assignments list:  { "tool": "canvas_go", "to": "assignments", "course": "MATH 1050" }
  one assignment:                 from that list, { "tool": "canvas_go", "name": "Lab 7" }  (or read_card's "canvas: <link>", then "url")
  back a page:                    { "tool": "canvas_go", "to": "back" }
- "course": the class's name as they say it ("MATH 1050", "1430", "web"). Courses come from their bear and from Canvas's own course links. Unsure? call canvas_go with NO arguments: it lists the places and every course it knows. A course it does not know yet (a new semester): go "to": "courses" ONCE, and every course on that list is known after.
- "name": the words of a link on the page showing now (an assignment, a module item, a course on the Dashboard). Two links match: it asks which; use the fuller words.
- "to": home (the Dashboard: course cards, and the To Do list of what is due soon) · courses · all grades · calendar · course (its home page) · modules (everything, week by week) · assignments (by due date) · grades · syllabus · announcements · pages · files · quizzes · discussions · back · forward
- "url": a Canvas address from read_card, their notes, or a page you read. It must be on their own school's Canvas.
- never guess a course number: a wrong one opens an error page ("Institution Suspended", "Page Not Found"). Go back and use "course" by name.
- if it lands on the sign-in page, stop and tell them: "Canvas wants you to sign in, in the Canvas card." You never type there.
- a course TOOL page (Simple Syllabus and the like) opens by its name from the course menu: { "tool": "canvas_go", "name": "Simple Syllabus" }, then canvas_read (it reads the tool's frame too).
- it only LOADS pages. It cannot press Submit, Start, Take, Post or Reply, and refuses a quiz's take page, editing, submitting and downloads. Starting and submitting are THEIR press, always.
- to put what you found into their notes, use tweak_lesson; a new card for an assignment, stage_card (both wait for their press).`,
    strike: async call => {
      call = call || {}
      const c = core(); if (!c || !c.invoke) return 'canvas_go: this needs the Cubby app (no Canvas card in a plain browser).'
      const to = String(call.to || '').toLowerCase().trim()
      try { await Promise.race([seedFromBear(), sleep(4000)]) } catch (_) {}   
      let now = '', st0 = null; try { st0 = await c.invoke(VIEW, { act: 'state' }); now = (st0 && st0.url) || '' } catch (_) {}
      if (!to && !call.name && !call.url && call.course == null) {
        const all = courses()
        return 'canvas_go: places — ' + Object.keys(PLACES).concat(['back', 'forward']).join(' · ') + '\ncourses seen: ' +
          (Object.keys(all).length ? Object.keys(all).map(id => all[id] + ' (' + id + ')').join(' · ') : 'none yet (go "to": "courses" and read it)') +
          (now ? '\nshowing now: ' + now : '')
      }
      if (to === 'back' || to === 'forward') {
        if (!st0) return 'canvas_go: the Canvas card is not showing, so there is nothing to go ' + to + ' to. Open it with a place first.'
        if (!(to === 'back' ? st0.canGoBack : st0.canGoForward)) return 'canvas_go: nothing to go ' + to + ' to.'
        try { await c.invoke(VIEW, { act: to }) } catch (e) { return 'canvas_go: could not go ' + to + ' (' + ((e && e.message) || e) + ').' }
        walkLine('Sakha → ' + to)
        went = await settle(c, now)
        return 'canvas_go: went ' + to + ' → "' + (went.title || '(no title)') + '" ' + went.url + '\nRead it with canvas_read.'
      }
      let target = '', label = ''
      if (call.url) { target = String(call.url); label = 'a Canvas link' }
      else if (call.name) {
        let r = null; try { r = await c.invoke(READ, { links: true }) } catch (e) { return 'canvas_go: could not read the page for its links (' + ((e && e.message) || e) + ').' }
        const L = r && Array.isArray(r.links) ? r.links : null
        
        
        
        if (!L) return 'canvas_go: this Cubby\'s Canvas card did not hand over the page\'s links (an older app), so "name" cannot open one here. Use "to" + "course" (courses known: ' +
          (Object.keys(courses()).map(id => courses()[id] + ' = ' + id).join(' · ') || 'none yet') + '), or a "url" from their notes or from canvas_read.'
        learnLinks(L)
        
        let onPage = ''; try { onPage = new URL(String((r && r.url) || now)).pathname } catch (_) {}
        if (SEAL_PAGE.test(onPage) && SEAL_WORDS.test(String(call.name))) return 'canvas_go: refused, "' + call.name + '": ' + sealSays('starting or submitting')
        const w = squash(call.name), same = L.filter(l => squash(l.text) === w), part = same.length ? same : L.filter(l => squash(l.text).indexOf(w) >= 0)
        const okOnes = part.filter(l => navOk(l.href).ok)
        if (!okOnes.length) return 'canvas_go: no link called "' + call.name + '" on this page that the walk may open' + (part.length ? ' (' + part.length + ' found, but each is off the walk list: ' + navOk(part[0].href).why + ')' : '') + '.'
        const uniq = Array.from(new Map(okOnes.map(l => [navOk(l.href).url, l])).values())
        if (uniq.length > 1) return 'canvas_go: "' + call.name + '" matches ' + uniq.length + ' links: ' + uniq.slice(0, 8).map(l => '"' + String(l.text).trim().slice(0, 60) + '"').join(' · ') + '. Say which.'
        if (SEAL_PAGE.test(onPage) && SEAL_WORDS.test(String(uniq[0].text))) return 'canvas_go: refused, "' + String(uniq[0].text).trim().slice(0, 60) + '": ' + sealSays('starting or submitting')
        target = uniq[0].href; label = '"' + String(uniq[0].text).trim().slice(0, 60) + '"'
        
      } else {
        if (!(to in PLACES)) return 'canvas_go: "' + to + '" is not a place. Places: ' + Object.keys(PLACES).concat(['back', 'forward']).join(' · ') + '.'
        const p = PLACES[to]
        if (to === 'home' || to === 'courses' || to === 'all grades' || to === 'calendar') { target = CANVAS.replace(/\/$/, '') + p; label = to }
        else {
          const f = findCourse(call.course, now); if (f.err) return 'canvas_go: ' + f.err
          target = CANVAS + 'courses/' + f.id + p; label = to + ' · ' + (courses()[f.id] || 'course ' + f.id)
        }
      }
      const ok = navOk(target)
      if (!ok.ok) return 'canvas_go: refused, ' + ok.why + '.'
      walkLine('Sakha → ' + label)
      const shown = window.CUBBY_CANVAS_GO ? window.CUBBY_CANVAS_GO(ok.url) : false
      if (!shown) return 'canvas_go: the Canvas card could not show it here, so it opened in Cubby\'s Canvas window: ' + ok.url
      went = await settle(c, now)
      if (went.why) return 'canvas_go: went to ' + ok.url + ', but the page could not be read (' + went.why + '). If it is the sign-in page, they sign in in the card themselves.'
      
      let st1 = null; try { st1 = await c.invoke(VIEW, { act: 'state' }) } catch (_) {}
      return 'canvas_go: went to ' + label + ' → "' + (went.title || '(no title)') + '" ' + went.url + '\nRead it with canvas_read.' + sealLine(st1)
    } })

  
  
  
  const GET = 'inside_get'
  const when = iso => { if (!iso) return 'no date'; try { const d = new Date(iso); return d.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) } catch (_) { return String(iso) } }
  const courseName = id => (courses()[id] || ('course ' + id))
  async function apiGet (c, path, query) {
    const r = await c.invoke(GET, { path, query })
    if (r && r.signedOut) throw new Error('Canvas wants them to sign in, in the Canvas card (they type it themselves)')
    if (!r || r.json == null) throw new Error('Canvas did not answer with data (' + ((r && r.status) || 'no answer') + ')')
    return r.json
  }
  let dueLast = null
  if (MT) MT({ id: 'canvas_due', need: 'optional: course', card: 'canvas', klass: 'read',
    readback: () => dueLast ? 'read their Canvas to-do (' + dueLast.todo + ') and missing (' + dueLast.missing + ') off Canvas\'s own API' + (dueLast.course ? ', ' + dueLast.course : '') + '; nothing opened or pressed' : 'their Canvas to-do has not been read yet',
    blurb: 'what is due soon and what is missing, across their Canvas courses (or one course), with due dates and links. Read only.',
    clue: `what is due and what is missing on their Canvas, straight from Canvas (no page walking).
template: { "tool": "canvas_due" } · { "tool": "canvas_due", "course": "MATH 1050" }
- no arguments: every course. "course": one class, by its name as they say it.
- each line: due date · course · name · points · its Canvas address (open it with canvas_go "url" if they want to look).
- read only: it never opens, starts or submits anything. Starting a quiz and submitting work are THEIR press, always.`,
    strike: async call => {
      const c = core(); if (!c || !c.invoke) return 'canvas_due: this needs the Cubby app.'
      try { await Promise.race([seedFromBear(), sleep(4000)]) } catch (_) {}
      let only = ''; if (call && call.course != null && String(call.course).trim()) { const f = findCourse(call.course, ''); if (f.err) return 'canvas_due: ' + f.err; only = f.id }
      let todo, missing
      try { todo = await apiGet(c, '/api/v1/users/self/todo', { per_page: 100 }); missing = await apiGet(c, '/api/v1/users/self/missing_submissions', { per_page: 100 }) }
      catch (e) { return 'canvas_due: ' + ((e && e.message) || e) + '.' }
      const T0 = (Array.isArray(todo) ? todo : []).map(t => { const a = t.assignment || t.quiz || {}; return { due: a.due_at, cid: String(a.course_id || t.course_id || ''), name: a.name || a.title || t.type, pts: a.points_possible, url: a.html_url || t.html_url, kind: t.type === 'grading' ? 'to grade' : 'to do' } })
      const M0 = (Array.isArray(missing) ? missing : []).map(a => ({ due: a.due_at, cid: String(a.course_id || ''), name: a.name, pts: a.points_possible, url: a.html_url, kind: 'MISSING' }))
      const rows = T0.concat(M0).filter(r => !only || r.cid === only).sort((a, b) => String(a.due || '9').localeCompare(String(b.due || '9')))
      dueLast = { todo: T0.length, missing: M0.length, course: only ? courseName(only) : '' }
      if (!rows.length) return 'canvas_due: nothing due and nothing missing' + (only ? ' in ' + courseName(only) : '') + ', says Canvas.'
      return 'canvas_due: ' + rows.length + ' item(s)' + (only ? ' in ' + courseName(only) : '') + ', soonest first (Canvas\'s own to-do and missing lists)\n\n' +
        rows.map(r => r.kind + ' · due ' + when(r.due) + ' · ' + courseName(r.cid) + ' · ' + r.name + (r.pts != null ? ' · ' + r.pts + ' pts' : '') + (r.url ? '\n   ' + r.url : '')).join('\n')
    } })

  let quizLast = null
  if (MT) MT({ id: 'canvas_quiz', need: 'optional: course, quiz, url', card: 'canvas', klass: 'read',
    readback: () => quizLast ? 'read the settings of "' + quizLast + '" off Canvas\'s API; it was not started, nothing pressed' : 'no quiz settings read yet',
    blurb: 'a Canvas quiz\'s SETTINGS before it starts: time limit, attempts, question count, points, due and lock times, access code or not. Or a course\'s quiz list. Never starts one.',
    clue: `read a quiz's settings BEFORE they start it, so they know what they are walking into. It never starts it.
template: { "tool": "canvas_quiz", "course": "MATH 1050" }   (that class's quizzes: names, ids, due dates)
          { "tool": "canvas_quiz", "course": "MATH 1050", "quiz": 77 }   ·   { "tool": "canvas_quiz", "url": "https://yourschool.instructure.com/courses/123456/quizzes/77" }
- it shows: time limit · attempts allowed · questions · points · due / opens / closes · access code needed (never the code) · one question at a time · can go back.
- the QUESTIONS are not shown before a start (Canvas hides them); never try to start it to see them. Starting is THEIR press.
- a New Quiz (one that lives on an assignment page) is not in this list: open its assignment with canvas_go and read the page.`,
    strike: async call => {
      call = call || {}
      const c = core(); if (!c || !c.invoke) return 'canvas_quiz: this needs the Cubby app.'
      try { await Promise.race([seedFromBear(), sleep(4000)]) } catch (_) {}
      let cid = '', qid = ''
      if (call.url) { const m = /\/courses\/(\d+)\/quizzes\/(\d+)/.exec(String(call.url)); if (!m) return 'canvas_quiz: that address is not a Canvas quiz (…/courses/<id>/quizzes/<id>).'; cid = m[1]; qid = m[2] }
      else {
        let now = ''; try { const st = await c.invoke(VIEW, { act: 'state' }); now = (st && st.url) || '' } catch (_) {}
        const f = findCourse(call.course, now); if (f.err) return 'canvas_quiz: ' + f.err; cid = f.id
        if (call.quiz != null && /^\d+$/.test(String(call.quiz).trim())) qid = String(call.quiz).trim()
        else if (call.quiz != null) {
          let L; try { L = await apiGet(c, '/api/v1/courses/' + cid + '/quizzes', { per_page: 100 }) } catch (e) { return 'canvas_quiz: ' + ((e && e.message) || e) + '.' }
          const w = squash(call.quiz), hit = (L || []).filter(q => squash(q.title).indexOf(w) >= 0)
          if (hit.length !== 1) return 'canvas_quiz: ' + (hit.length ? '"' + call.quiz + '" matches ' + hit.length + ': ' + hit.slice(0, 8).map(q => '"' + q.title + '" (' + q.id + ')').join(' · ') + '. Say which.' : 'no quiz called "' + call.quiz + '" in ' + courseName(cid) + '.')
          qid = String(hit[0].id)
        }
      }
      if (!qid) {
        let L; try { L = await apiGet(c, '/api/v1/courses/' + cid + '/quizzes', { per_page: 100 }) } catch (e) { return 'canvas_quiz: ' + ((e && e.message) || e) + '.' }
        if (!Array.isArray(L) || !L.length) return 'canvas_quiz: ' + courseName(cid) + ' has no Classic Quizzes Canvas will list (a New Quiz lives on an assignment page: canvas_go "to": "assignments").'
        return 'canvas_quiz: ' + L.length + ' quiz(zes) in ' + courseName(cid) + '\n\n' + L.map(q => '"' + q.title + '" (' + q.id + ') · due ' + when(q.due_at) + (q.time_limit ? ' · ' + q.time_limit + ' min' : '') + (q.locked_for_user ? ' · locked' : '')).join('\n') +
          '\n\nOne quiz\'s settings: { "tool": "canvas_quiz", "course": "' + String(call.course || cid) + '", "quiz": <id> }'
      }
      let q; try { q = await apiGet(c, '/api/v1/courses/' + cid + '/quizzes/' + qid) } catch (e) { return 'canvas_quiz: ' + ((e && e.message) || e) + '.' }
      quizLast = q.title || ('quiz ' + qid)
      const yes = b => b ? 'yes' : 'no'
      return 'canvas_quiz: "' + quizLast + '" · ' + courseName(cid) + '\nhttps://' + HOST + '/courses/' + cid + '/quizzes/' + qid + '\n\n' + [
        'time limit: ' + (q.time_limit ? q.time_limit + ' minutes (the clock starts when THEY press Take the Quiz)' : 'none'),
        'attempts allowed: ' + (q.allowed_attempts === -1 ? 'unlimited' : (q.allowed_attempts || 1)),
        'questions: ' + (q.question_count != null ? q.question_count : '?') + ' · points: ' + (q.points_possible != null ? q.points_possible : '?'),
        'due: ' + when(q.due_at) + ' · opens: ' + when(q.unlock_at) + ' · closes: ' + when(q.lock_at),
        'access code needed: ' + yes(q.has_access_code) + (q.has_access_code ? ' (the code is on their instructions page; it is theirs to type)' : ''),
        'one question at a time: ' + yes(q.one_question_at_a_time) + ' · can go back: ' + yes(!q.cant_go_back) + ' · shuffled answers: ' + yes(q.shuffle_answers),
        'LockDown Browser: ' + yes(q.require_lockdown_browser) + (q.ip_filter ? ' · address filter: yes' : ''),
        q.locked_for_user ? 'locked for them now' + (q.lock_explanation ? ': ' + String(q.lock_explanation).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200) : '') : 'open for them now',
      ].join('\n') + '\n\nThe questions show only after a start, and starting is their press.'
    } })

  
  
  
  
  let pageAddLast = null
  if (MT) MT({ id: 'canvas_page_add', need: 'required: name, url', card: 'canvas', klass: 'write',
    readback: () => pageAddLast ? 'added "' + pageAddLast.name + '" (' + pageAddLast.url + ') to the Canvas card\'s pages, on their press; it is a tab now and canvas_read reads it when it is open' : 'no page added yet',
    blurb: 'add a page to the Canvas card (a name for its tab and its https address): their school\'s other sites, opened in the card and readable with canvas_read. Waits for their press.',
    clue: `add a page to the Canvas card, when THEY ask for one ("add my school portal", "put the textbook site in there").
template: { "tool": "canvas_page_add", "name": "Portal", "url": "https://portal.yourschool.edu/" }
- "name": the tab's word, short, their word for it. "url": https only.
- it waits for their green press. After it, the page is a tab in the Canvas card and opens there; canvas_read reads it.
- their school's Canvas itself is the box at the top of the card, not this.
- they can also add one themselves with the card's ＋. They sign in on the page themselves; you never type a password.`,
    strike: async call => {
      call = call || {}
      const c = core(); if (!c || !c.invoke) return 'canvas_page_add: this needs the Cubby app.'
      try { await c.invoke('inside_pages', { act: 'add', name: call.name, url: call.url }) } catch (e) { return 'canvas_page_add: ' + ((e && e.message) || e) + '.' }
      await pagesLoad()
      const p = CANVAS_PAGES.list.filter(x => x.name.toLowerCase() === String(call.name || '').trim().toLowerCase())[0]
      pageAddLast = p ? { name: p.name, url: p.url } : { name: String(call.name), url: String(call.url) }
      try { window.CUBBY_CANVAS_GO(pageAddLast.url) } catch (_) {}
      return 'canvas_page_add: "' + pageAddLast.name + '" is a tab in the Canvas card now (' + pageAddLast.url + '), open there. Read it: { "tool": "canvas_read" }.'
    } })
})()
