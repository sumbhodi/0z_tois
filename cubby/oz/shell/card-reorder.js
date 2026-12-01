



















































































;(function () {
  const stack = document.getElementById('card-stack')
  if (!stack) return
  const desk = document.getElementById('desk')
  const ORDER_KEY = 'toto_card_order'
  const DOCK_KEY  = 'toto_card_dock'   

  
  
  
  
  try {
    if (localStorage.getItem('toto_card_id_v') !== 'folder2injection+aiol2aioli') {
      const o = JSON.parse(localStorage.getItem(ORDER_KEY) || 'null')
      const REN = { folder: 'injection', aiol: 'aioli' }   
      if (Array.isArray(o)) localStorage.setItem(ORDER_KEY, JSON.stringify(o.map(x => REN[x] || x)))
      const d = JSON.parse(localStorage.getItem(DOCK_KEY) || 'null')
      if (d && typeof d === 'object') { Object.keys(REN).forEach(k => { if (d[k]) { d[REN[k]] = d[k]; delete d[k] } }); localStorage.setItem(DOCK_KEY, JSON.stringify(d)) }
      localStorage.setItem('toto_card_id_v', 'folder2injection+aiol2aioli')
    }
  } catch (_) {}
  const loadDocks = () => { try { return JSON.parse(localStorage.getItem(DOCK_KEY) || '{}') } catch (_) { return {} } }
  function saveDock(card) {
    if (!card || !card.dataset || !card.dataset.card) return
    const d = loadDocks(), id = card.dataset.card, edge = card.dataset.edge || 'center'
    if (edge === 'center') delete d[id]; else d[id] = edge
    try { localStorage.setItem(DOCK_KEY, JSON.stringify(d)) } catch (_) {}
  }
  function restoreDock(card) {   
    if (!card || !window.OZ_DOCK) return
    const edge = loadDocks()[card.dataset && card.dataset.card]
    if (edge && card.parentElement && card.parentElement.id === 'card-stack') window.OZ_DOCK.toWing(card, edge)
  }
  ;(function wireSaver() { if (window.OZ_DOCK) window.OZ_DOCK._save = saveDock; else setTimeout(wireSaver, 50) })()   

  
  
  const hoop = document.createElement('div'); hoop.className = 'card-hoop'; hoop.setAttribute('aria-hidden', 'true')
  hoop.innerHTML = `<svg viewBox="0 0 64 60" fill="none" stroke="currentColor" stroke-width="2"><rect x="20" y="2" width="24" height="15" rx="2"/><rect x="28" y="6" width="8" height="6" stroke-width="1.4"/><ellipse cx="32" cy="20" rx="11" ry="3.5" stroke="#ff7a3c" stroke-width="2.6"/><path d="M22 21l4 13 6 3 6-3 4-13" stroke-width="1.2" opacity=".7"/><path d="M27 22l2 13M32 22v15M37 22l-2 13" stroke-width="1" opacity=".5"/></svg>`
  document.body.appendChild(hoop)
  function overHoop(e) {
    if (!hoop.classList.contains('show') || !e) return false
    const r = hoop.getBoundingClientRect()
    return e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 10 && e.clientY <= r.bottom + 12
  }
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const HEAD_CONTROL = 'button, select, input, textarea, a[href], label, summary, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"], '
    + '[role="button"], [role="tab"], [role="link"], [role="checkbox"], [role="switch"], [role="radio"], [role="slider"], [role="menuitem"], [role="option"], [role="combobox"], [role="textbox"], '
    + '[tabindex]:not([tabindex="-1"]), [onclick], [data-deck], .card-jewels, .card-stop, .card-gearbox, .ab-bless, .ab-add, .ab-menu, .ab-map, .ab-glob, '
    + '.mc-lights, .mc-wrecker, .mc-tab, .wv-tab, iframe'
  function headControl(t, head) {
    for (let el = t && t.nodeType === 1 ? t : t && t.parentElement; el && el !== head; el = el.parentElement) { if (el.matches && el.matches(HEAD_CONTROL)) return el }
    return null
  }
  window.ozHeadControl = headControl   

  let dragging = null, down = null, justDragged = false
  const cards  = () => [...stack.querySelectorAll(':scope > .card')]
  const others = () => cards().filter(c => c !== dragging)

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  function ensureGrip(card) {   }

  
  function saveOrder() {
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(cards().map(c => c.dataset.card).filter(Boolean))) } catch (_) {}
  }
  function applyOrder() {
    if (dragging) return
    applyOrderFor(ORDER_KEY, '.card', 'card')
    applyOrderFor('toto_bot_order', '.agent-bar', 'agent')   
  }
  
  function applyOrderFor(key, sel, attr) {
    let saved; try { saved = JSON.parse(localStorage.getItem(key) || '[]') } catch (_) { saved = [] }
    if (!saved.length) return
    const els = [...stack.querySelectorAll(':scope > ' + sel)]
    const byId = {}; els.forEach(e => { if (e.dataset[attr]) byId[e.dataset[attr]] = e })
    const ordered = [], seen = new Set()
    saved.forEach(id => { const e = byId[id]; if (e) { ordered.push(e); seen.add(e) } })
    els.forEach(e => { if (!seen.has(e)) ordered.push(e) })
    obs.disconnect()
    ordered.forEach(e => stack.appendChild(e))
    obs.observe(stack, { childList: true })
  }

  
  const obs = new MutationObserver(muts => {
    let added = false
    muts.forEach(m => m.addedNodes.forEach(n => {
      if (n.nodeType !== 1 || !n.classList) return
      if (n.classList.contains('card')) { ensureGrip(n); if (!dragging) restoreDock(n); added = true }   
      else if (n.classList.contains('agent-bar')) { added = true }   
    }))
    if (added) applyOrder()
  })
  obs.observe(stack, { childList: true })
  cards().forEach(ensureGrip); applyOrder()

  
  function onMove(e) {
    if (!dragging) return
    let before = null
    for (const c of others()) {
      const r = c.getBoundingClientRect()
      if (e.clientY < r.top + r.height / 2) { before = c; break }
    }
    before ? stack.insertBefore(dragging, before) : stack.appendChild(dragging)
  }
  function onPending(e) {
    if (!down) return
    if (!dragging) {
      if (Math.abs(e.clientX - down.x) < 6 && Math.abs(e.clientY - down.y) < 6) return   
      if (down.still) { down.head = null; return }      
      dragging = down.card
      dragging.classList.add('card-dragging')
      document.body.style.cursor = 'grabbing'; document.body.style.userSelect = 'none'
      hoop.classList.add('show')   
    }
    const hot = overHoop(e)
    hoop.classList.toggle('hot', hot)
    dragging.classList.toggle('card-toss', hot)
    if (hot) { desk.classList.remove('docking'); delete desk.dataset.dockHint; return }   
    
    const edge = (window.OZ_DOCK && window.OZ_DOCK.nearestEdge(e.clientX, e.clientY)) || 'center'
    if (edge !== 'center') { desk.classList.add('docking'); desk.dataset.dockHint = edge }
    
    
    
    
    
    else if (dragging.parentElement !== stack) { desk.classList.add('docking'); desk.dataset.dockHint = 'center' }
    else { desk.classList.remove('docking'); delete desk.dataset.dockHint; onMove(e) }
  }
  function onPendingUp(e) {
    document.removeEventListener('mousemove', onPending)
    document.removeEventListener('mouseup', onPendingUp)
    desk.classList.remove('docking'); delete desk.dataset.dockHint
    
    
    if (!dragging && down && down.head) { const h = down.head; down = null; justDragged = false; try { h.click() } catch (_) {} justDragged = true; setTimeout(() => { justDragged = false }, 60); return }
    if (dragging) {
      const dunk = overHoop(e)
      const id = dragging.dataset.card
      const tEl = dragging.querySelector('.card-title'); const label = (tEl && tEl.textContent) || id
      const drop = dragging
      dragging.classList.remove('card-dragging', 'card-toss')
      document.body.style.cursor = ''; document.body.style.userSelect = ''
      hoop.classList.remove('show', 'hot')
      dragging = null
      const edge = (window.OZ_DOCK && window.OZ_DOCK.nearestEdge(e.clientX, e.clientY)) || 'center'
      if (dunk && id && window.toggleCard) { window.toggleCard(id, false); tossToast(id, label) }   
      else if (edge !== 'center' && window.OZ_DOCK) { window.OZ_DOCK.toWing(drop, edge) }            
      else {
        
        
        
        
        
        if (drop.parentElement !== stack && window.OZ_DOCK) window.OZ_DOCK.toDesk(drop)
        else if (drop.dataset.edge && drop.dataset.edge !== 'center') {
          drop.dataset.edge = 'center'
          drop.style.removeProperty('--ab-size')
          try { window.syncSolo && window.syncSolo() } catch (_) {}
          saveDock(drop)                                   
          if (window.syncEmpty) window.syncEmpty()
        }
        saveOrder()
      }
      justDragged = true; setTimeout(() => { justDragged = false }, 60)   
    }
    down = null
  }
  
  function tossToast(id, label) {
    const old = document.getElementById('card-toss-toast'); if (old) old.remove()
    const t = document.createElement('div'); t.id = 'card-toss-toast'; t.className = 'card-toss-toast'
    t.innerHTML = `<span>🏀 closed <b></b></span><button class="ctt-undo">undo</button>`
    t.querySelector('b').textContent = label
    document.body.appendChild(t)
    const close = () => t.remove()
    const tmr = setTimeout(close, 4500)
    t.querySelector('.ctt-undo').addEventListener('click', () => { clearTimeout(tmr); close(); if (window.toggleCard) window.toggleCard(id, true) })
    requestAnimationFrame(() => t.classList.add('show'))
  }
  
  
  
  document.addEventListener('mousedown', e => {
    if (e.button !== 0) return
    const head = e.target && e.target.closest && e.target.closest('.card-head, .ab-head'); if (!head) return
    if (headControl(e.target, head)) return              
    const bar = head.classList.contains('ab-head') ? head.closest('.agent-bar') : null
    if (bar) { if (typeof bar._headPress === 'function') { e.stopPropagation(); bar._headPress(e) } return }   
    const card = head.closest('.card'); if (!card || card.querySelector(':scope > .card-head') !== head) return
    e.stopPropagation()                                  
    e.preventDefault()                                   
    const home = card.parentElement
    const moves = !!home && (home === stack || home.classList.contains('zone'))   
    down = { card, head, x: e.clientX, y: e.clientY, still: !moves }
    document.addEventListener('mousemove', onPending)
    document.addEventListener('mouseup', onPendingUp)
  }, true)
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  document.addEventListener('click', e => {
    if (justDragged) { e.stopPropagation(); e.preventDefault(); justDragged = false }
  }, true)
})()
