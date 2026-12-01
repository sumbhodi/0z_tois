

















































































const cardStack = document.getElementById('card-stack')
const deskEmpty = document.getElementById('desk-empty')
const mountedCards = {}

function syncEmpty() {
  
  
  
  
  
  
  
  cardStack.style.display = ''
  deskEmpty.style.display = ''
}
window.syncEmpty = syncEmpty   








window.mountGear = function (head, node) {
  if (!head || !node) return node
  const box = document.createElement('span')
  box.className = 'card-gearbox'
  
  
  
  box.addEventListener('mousedown', e => e.stopPropagation())
  box.addEventListener('click', e => e.stopPropagation())
  box.appendChild(node)
  head.appendChild(box)
  return node
}







window.makeCard = function (spec) {
  const { id, icon = '▢', title = id, skin = '', wear = '', topbar, subbar, body, jewels = false, stop = null, bottom = true, headArt = '', headArtPos = 'center', gear = null } = spec
  const card = document.createElement('section')
  card.className = 'card' + (skin ? ' ' + skin : '')
  if (wear) card.dataset.skin = wear   
  card.dataset.card = id

  const head = document.createElement('div')
  head.className = 'card-head'
  head.title = title   

  
  
  
  
  if (headArt) {
    head.classList.add('has-art')
    head.style.backgroundImage = 'url("' + headArt + '")'
    head.style.backgroundPosition = headArtPos
  }
  head.appendChild(mkIcon(icon))
  
  
  const t = document.createElement('span'); t.className = 'card-title'; t.textContent = title
  head.appendChild(t)
  const slot = document.createElement('div'); slot.className = 'card-ctrls'; if (topbar) into(slot, topbar); head.appendChild(slot)
  if (jewels) head.appendChild(htmlNode('<span class="card-jewels"><i class="cj cj-g"></i><i class="cj cj-a"></i><i class="cj cj-r"></i></span>'))
  if (stop)   head.appendChild(mkStop(card, stop))   
  
  
  if (gear)   window.mountGear(head, gear)
  card.appendChild(head)   

  
  
  
  
  if (subbar) { const sb = document.createElement('div'); sb.className = 'card-subbar'; into(sb, subbar); card.appendChild(sb) }

  const pb = document.createElement('div'); pb.className = 'card-body'
  into(pb, body)
  card.appendChild(pb)

  if (bottom) card.appendChild(mkBottom(pb, bottom))

  
  
  const rz = htmlNode('<div class="card-resize" title="drag to resize"></div>')
  card.appendChild(rz)
  wireCardResize(card, rz)
  return card
}



function wireCardResize(card, handle) {
  handle.addEventListener('mousedown', e => {
    e.preventDefault(); e.stopPropagation()
    const edge = card.dataset.edge
    if (!edge || edge === 'center') return                          
    const horizontal = (edge === 'left' || edge === 'right')
    const sign = (edge === 'left' || edge === 'top') ? 1 : -1        
    const start = horizontal ? e.clientX : e.clientY
    const startSize = horizontal ? card.offsetWidth : card.offsetHeight
    
    const D = window.OZ_DOCK, min = D && D.floor ? D.floor(horizontal) : (horizontal ? 320 : 140)
    const max = D && D.room ? D.room(card) : (horizontal ? window.innerWidth : window.innerHeight) * 0.7
    document.body.style.cursor = horizontal ? 'col-resize' : 'row-resize'
    document.body.style.userSelect = 'none'
    document.body.classList.add('resizing')                         
    const onMove = ev => {
      const delta = (horizontal ? ev.clientX : ev.clientY) - start
      
      card.style.setProperty('--ab-size', Math.max(min, Math.min(max, startSize + sign * delta)) + 'px')
      if (D && D.fit) D.fit(edge)
    }
    
    
    
    
    const onUp = () => {
      document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); document.body.style.cursor = ''; document.body.style.userSelect = ''; document.body.classList.remove('resizing')
      try { const id = card.dataset.card, px = parseInt(card.style.getPropertyValue('--ab-size'), 10); if (id && px) { const d = JSON.parse(localStorage.getItem('toto_card_size') || '{}'); d[id + ':' + (horizontal ? 'w' : 'h')] = px; localStorage.setItem('toto_card_size', JSON.stringify(d)) } } catch (_) {}
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  })
}


function mkIcon(icon) {
  if (icon && typeof icon === 'object' && icon.css) return htmlNode(`<span class="card-icon">${icon.css}</span>`)
  if (typeof icon === 'string' && /\.(png|svg|jpe?g|webp)$/i.test(icon)) return htmlNode(`<img class="card-icon-img" src="${icon}" alt="">`)
  return htmlNode(`<span class="card-icon">${icon}</span>`)
}


window.setJewel = function (card, state) {   
  if (!card) return
  card.querySelectorAll('.cj').forEach(j => j.classList.remove('lit', 'blink'))
  const g = card.querySelector('.cj-g'), a = card.querySelector('.cj-a'), stop = card.querySelector('.card-stop')
  if (state === 'running') { g && g.classList.add('lit', 'blink'); stop && (stop.disabled = false) }
  else if (state === 'waiting') { a && a.classList.add('lit'); stop && (stop.disabled = false) }
  else if (state === 'done') { g && g.classList.add('lit'); stop && (stop.disabled = true) }
  else { stop && (stop.disabled = true) }
  if (stop) stop.classList.toggle('armed', !stop.disabled)   
}



function mkStop(card, handler) {
  const b = htmlNode('<button class="card-stop" title="stop — keep what\'s done"><svg class="stop-glyph" viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M7.9 2h8.2L22 7.9v8.2L16.1 22H7.9L2 16.1V7.9z"/></svg></button>')
  b.addEventListener('mousedown', e => e.stopPropagation())   
  b.addEventListener('click', e => {
    e.stopPropagation()
    
    const bot = card.dataset && card.dataset.agent
    if (bot && window.OZ_HIL && window.OZ_HIL.count && window.OZ_HIL.count(bot) > 0) { window.OZ_HIL.deny(bot); return }
    handler(card)
  })
  return b
}


function mkBottom(body, look) {
  const bar = document.createElement('div')
  bar.className = 'card-bottom'; bar.title = 'drag to resize'
  if (typeof look === 'string' && /\.(png|svg|jpe?g|webp)$/i.test(look)) bar.style.backgroundImage = `url('${look}')`
  bar.addEventListener('mousedown', e => {
    e.preventDefault(); e.stopPropagation()
    
    
    
    const scroller = body.closest('#card-stack') || document.scrollingElement || document.documentElement
    const sy = e.clientY, sh = body.offsetHeight, startScroll = scroller.scrollTop
    let lastY = e.clientY, curH = sh, raf = 0
    document.body.style.userSelect = 'none'
    document.body.classList.add('resizing')   
    
    const target = () => Math.max(120, sh + (lastY - sy) + (scroller.scrollTop - startScroll))
    const tick = () => {                       
      
      
      const r = scroller.getBoundingClientRect(), margin = 44, MAX = 7, RAMP = 0.14
      const below = lastY - (r.bottom - margin), above = (r.top + margin) - lastY
      if (below > 0) scroller.scrollTop += Math.min(MAX, below * RAMP)
      else if (above > 0 && scroller.scrollTop > 0) scroller.scrollTop -= Math.min(MAX, above * RAMP)
      
      
      
      
      const STEP = 10
      curH += Math.max(-STEP, Math.min(STEP, target() - curH))
      body.style.height = curH + 'px'
      raf = requestAnimationFrame(tick)
    }
    const move = ev => { lastY = ev.clientY }   
    const up = () => { cancelAnimationFrame(raf); document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); document.body.style.userSelect = ''; document.body.classList.remove('resizing') }
    document.addEventListener('mousemove', move); document.addEventListener('mouseup', up)
    raf = requestAnimationFrame(tick)
  })
  return bar
}
window.OZ_CARD_BOTTOM = mkBottom   




window.printDoc = function (html) {
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
  if (c && c.invoke) {
    c.invoke('print_sheet', { html }).catch(() => { printDocFrame(html) })
    return
  }
  printDocFrame(html)
}
function printDocFrame(html) {
  let f = document.getElementById('toto-print-frame'); if (f) f.remove()
  f = document.createElement('iframe'); f.id = 'toto-print-frame'
  f.style.cssText = 'position:fixed;left:-10000px;top:0;width:800px;height:1120px;border:0;'
  document.body.appendChild(f)
  const d = f.contentWindow.document; d.open(); d.write(html); d.close()
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print() } catch (_) {} }, 350)
}


function htmlNode(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild }
function into(parent, content) {
  if (!content) return
  if (typeof content === 'string') parent.innerHTML = content
  else if (Array.isArray(content)) content.forEach(c => parent.appendChild(c))
  else parent.appendChild(content)
}


function buildPlaceholder(id, meta) {
  meta = meta || {}
  return window.makeCard({ id, icon: meta.img || meta.icon || '▢', title: meta.label || id, body: '<div class="card-soon">coming soon</div>', bottom: false })
}

window.CARD_BUILDERS = window.CARD_BUILDERS || {}   

























function botHandsOff() {
  const a = window.OZ_ACTOR
  if (!a || typeof a !== 'string') return false
  try { const ev = window.event; if (ev && ev.isTrusted && ev !== window.OZ_GRANT_EVENT) return false } catch (_) {}
  const agents = (window.REG && window.REG.agents) || []
  if (!agents.some(x => x && x.id === a)) return false
  try { return localStorage.getItem('toto_bot_' + a + '_watch') !== '1' } catch (_) { return true }
}
window.ozBotHandsOff = botHandsOff


window.toggleCard = function (id, on, meta) {
  
  
  
  
  
  
  const RETIRED_CARDS = { webview: 'chromebox' }
  if (RETIRED_CARDS[id]) id = RETIRED_CARDS[id]
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  var _P = window.OZ_PROFILE
  
  
  
  
  
  
  
  
  if (on && _P && _P.cards && id !== 'gear' && id !== 'setup' && id !== 'fupm' && id !== 'commons' && _P.cards.indexOf(id) < 0) return false

  
  
  
  
  
  
  if (window.CARD_DOORS && typeof window.CARD_DOORS[id] === 'function') {
    try { window.CARD_DOORS[id](!!on, meta) } catch (_) {}
    if (window.markActive) window.markActive(id, on)
    return true
  }

  
  
  
  
  
  
  const _quiet = on && !(meta && meta.hosting) && botHandsOff()
  if (_quiet && mountedCards[id] && !(window.OZ_DOCK && window.OZ_DOCK.hosted && window.OZ_DOCK.hosted(mountedCards[id]))) { if (window.markActive) window.markActive(id, true); return true }
  if (on && mountedCards[id] && window.OZ_DOCK && window.OZ_DOCK.hosted && window.OZ_DOCK.hosted(mountedCards[id])) {
    mountedCards[id].classList.remove('collapsed')
  } else if (on && mountedCards[id]) {
    expandOnly(mountedCards[id]); if (window.OZ_HULL) window.OZ_HULL.scrollTo(mountedCards[id])                         
  } else if (on) {
    
    
    
    
    if (!window.CARD_BUILDERS[id] && window.OZ_LAZY && window.OZ_LAZY.covers(id)) {
      window.OZ_LAZY.need(id).then(function () {
        if (!window.CARD_BUILDERS[id]) return                       
        const seat = mountedCards[id]
        if (!seat || !seat.isConnected) return                      
        seat.remove(); delete mountedCards[id]
        window.toggleCard(id, true, meta)
      }).catch(function () {})                                      
    }
    const el = window.CARD_BUILDERS[id] ? window.CARD_BUILDERS[id]() : buildPlaceholder(id, meta)
    mountedCards[id] = el
    cardStack.insertBefore(el, cardStack.firstChild)     
    cardStack.scrollTop = 0
    const head = el.querySelector('.card-head')
    if (head) head.addEventListener('click', () => {     
      if (el.classList.contains('collapsed')) { expandOnly(el); if (window.OZ_HULL) window.OZ_HULL.scrollTo(el) }
      else el.classList.add('collapsed')
      if (window.syncSolo) window.syncSolo()             
    })
    
    
    
    if (meta && meta.hosting) el.classList.remove('collapsed')
    else if (_quiet) el.classList.add('collapsed')   
    else {
    expandOnly(el)                                       
    if (window.OZ_HULL) window.OZ_HULL.scrollTo(el)   
    }
  } else if (!on && mountedCards[id]) {
    const wasOpen = !mountedCards[id].classList.contains('collapsed')
    const hadFocus = mountedCards[id].contains(document.activeElement)   
    mountedCards[id].remove(); delete mountedCards[id]
    if (wasOpen) { const next = Object.values(mountedCards)[0]; if (next) expandOnly(next) }   
    
    
    if (hadFocus || document.activeElement === document.body) {
      const trig = document.querySelector(`.tb-btn[data-card="${id}"]`) ||
                   (Object.values(mountedCards)[0] && Object.values(mountedCards)[0].querySelector('.card-head'))
      if (trig) { if (!trig.hasAttribute('tabindex') && !trig.matches('button, a[href]')) trig.setAttribute('tabindex', '-1'); trig.focus({ preventScroll: true }) }
    }
  }
  if (window.markActive) window.markActive(id, on)   
  syncEmpty()
}



function expandOnly(el) {
  if (botHandsOff()) return   
  
  
  const stack = document.getElementById('card-stack')
  
  if (!stack || !stack.contains(el)) { el.classList.remove('collapsed'); wingOne(el); return }   
  
  Array.from(stack.children).forEach(c => { if (c.classList.contains('card') || c.classList.contains('agent-bar')) c.classList.toggle('collapsed', c !== el) })
  if (window.OZ_A11Y && window.OZ_A11Y.restoreFocus) window.OZ_A11Y.restoreFocus(el)   
}
window.expandCard = expandOnly












function wingStack(el) {
  const zone = el.parentElement
  if (!zone || !zone.classList || !zone.classList.contains('zone')) return
  Array.from(zone.children).forEach(o => {
    if (o === el || !o.classList || !(o.classList.contains('card') || o.classList.contains('agent-bar'))) return
    if (o.dataset.pinned === '1' || o.dataset.thin === '1') return
    o.classList.add('collapsed')
  })
  if (window.syncSolo) window.syncSolo()
}
window.ozWingStack = wingStack
function wingOne(el) {
  if (el && el.classList && !el.classList.contains('collapsed') && window.OZ_PROFILE && window.OZ_PROFILE.stackWings) return wingStack(el)
  if (!el || !el.classList || !el.classList.contains('agent-bar') || el.classList.contains('collapsed')) return
  const zone = el.parentElement, edge = zone && zone.dataset && zone.dataset.edge
  if (edge !== 'left' && edge !== 'right') return
  Array.from(zone.children).forEach(o => { if (o !== el && o.classList && o.classList.contains('agent-bar')) o.classList.add('collapsed') })
  if (window.syncSolo) window.syncSolo()
}
window.ozWingOne = wingOne

window.cardIsOpen = id => !!mountedCards[id]   









window.sandboxResolve = function (page, ref) {   
  let r = String(ref).split(/[?#]/)[0]
  const dir = page && String(page).includes('/') ? String(page).slice(0, String(page).lastIndexOf('/') + 1) : ''
  const out = []
  for (const part of (r.startsWith('/') ? r.slice(1) : dir + r).split('/')) {
    if (part === '..') out.pop(); else if (part !== '.' && part !== '') out.push(part)
  }
  return out.join('/')
}
window.bundleSandbox = function (html, page) {
  const sb = window.SANDBOX || {}
  const get = ref => { const n = String(ref).split(/[?#]/)[0].split('/').pop(); const e = sb[window.sandboxResolve(page, ref)] || sb[n] || sb[ref] || sb[String(ref).replace(/^\.?\//, '')]; return e && typeof e.data === 'string' ? e : null }
  
  
  
  
  const assetUrl = e => /^\s*</.test(e.data) ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(e.data)
    : /^(https?:|data:|blob:)/i.test(e.data) ? e.data : new URL(e.data, document.baseURI).href
  return String(html)
    
    
    .replace(/<link\b[^>]*?href=["']([^"']+\.css)["'][^>]*>/gi, (m, href) => {
      const e = get(href); if (!e) return m
      const sheet = window.sandboxResolve(page, href)
      const css = e.data.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (u, q, ref) => /^(https?:|data:|blob:|\/|#)/i.test(ref) ? u : 'url("/' + window.sandboxResolve(sheet, ref) + '")')
      return '<style>\n' + css + '\n</style>'
    })
    
    
    
    
    
    .replace(/<script\b([^>]*?)src=["']([^"']+\.js)["']([^>]*)>\s*<\/script>/gi, (m, pre, src, post) => { const e = get(src); if (!e) return m
      return /\bdefer\b/i.test(pre + post) ? '<script defer src="data:text/javascript;charset=utf-8,' + encodeURIComponent(e.data) + '"><\/script>' : '<script>\n' + e.data + '\n<\/script>' })
    .replace(/(<img\b[^>]*?src=)["']([^"']+)["']/gi, (m, pre, src) => { if (/^(https?:|data:)/i.test(src)) return m; const e = get(src); return e ? pre + '"' + assetUrl(e) + '"' : m })
    
    .replace(/url\(\s*(['"]?)([^'")]+\.(?:png|jpe?g|gif|webp|svg|woff2?|ttf|otf))\1\s*\)/gi, (m, q, ref) => { if (/^(https?:|data:)/i.test(ref)) return m; const e = get(ref); return e ? 'url("' + assetUrl(e) + '")' : m })
    
    
    .replace(/<iframe\b([^>]*?)\ssrc=["']([^"']+\.html?)["']([^>]*)>/gi, (m, pre, src, post) => {
      if (/^(https?:|data:)/i.test(src)) return m
      const e = get(src); if (!e) return m
      const inner = window.bundleSandbox(e.data, window.sandboxResolve(page, src)).replace(/&/g, '&amp;').replace(/"/g, '&quot;')   
      return '<iframe' + pre + post + ' srcdoc="' + inner + '">'
    })
}

syncEmpty()   
