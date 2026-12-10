





;(function () {
  'use strict'
  const leoDoor = () => 'http://127.0.0.1:' + (window.ozSeat ? 8898 : 8798) + '/app/'
  function note (card, text) { const b = card && card.querySelector('.card-body, .card-content') || card; if (!b) return; const p = document.createElement('p'); p.className = 'app-note'; p.style.cssText = 'margin:8px 12px;color:#b3b6ba;font:14px/1.4 system-ui'; p.textContent = text; b.prepend(p) }
  window.CARD_BUILDERS = window.CARD_BUILDERS || {}
  window.CARD_BUILDERS.leopage = function () {
    const card = window.appCard({ id: 'leopage', icon: 'cards/tree/faces/leonardo.png', title: '0z Leonardo', src: leoDoor() })
    fetch(leoDoor() + 'index.html', { cache: 'no-store' }).then(r => { if (!r.ok) throw 0 }).catch(() => note(card, '0z Leonardo is not open, so his page is not here. Open 0z Leonardo (tois never starts his engine or a second one); this card shows his page while he runs.'))
    return card
  }
  
  
  
  const FRAMES = { gp: '0z Monaco', cubby: 'Cubby', ttt: 'Tip Tap Type' }
  
  const FACES = { gp: 'cards/monaco/assets/GP.png', cubby: 'agents/sakha/sakha.png', ttt: 'cards/tiptap/assets/typewriter.png' }
  Object.keys(FRAMES).forEach(app => {
    window.CARD_BUILDERS['app-' + app] = function () {
      
      
      const card = window.appCard({ id: 'app-' + app, icon: FACES[app], title: FRAMES[app], src: 'index.html?app=' + app, bottom: false })
      const f = card.querySelector('iframe'); if (f) { f.setAttribute('title', FRAMES[app] + ', the whole app'); f.setAttribute('allow', 'clipboard-read; clipboard-write; microphone') }
      
      
      
      
      const src = f && f.getAttribute('src'); if (f) f.removeAttribute('src')
      setTimeout(() => {
        try {
          const others = [...document.querySelectorAll('#card-stack > .card[data-card^="app-"]')].filter(c => c !== card)
          
          
          
          if (card.parentElement && card.parentElement.id === 'card-stack') { try { window.expandCard(card) } catch (_) {} }
          if (false && others.length && card.parentElement && card.parentElement.id === 'card-stack' && window.OZ_DOCK) {
            window.OZ_DOCK.toWing(card, 'right')
            
            
            card.classList.remove('collapsed')
            let px = 0; try { px = (JSON.parse(localStorage.getItem('toto_card_size') || '{}'))[card.dataset.card + ':w'] || 0 } catch (_) {}
            if (!px) card.style.setProperty('--ab-size', Math.round(window.innerWidth * 0.46) + 'px')
            try { window.dispatchEvent(new Event('resize')) } catch (_) {}
          }
        } catch (_) {}
        if (f && src) f.setAttribute('src', src)
      }, 0)
      return card
    }
  })
  
  
  
  
  
  if (window.parent === window) {
    const css = document.createElement('style')
    css.textContent = '.card[data-card^="app-"]:not(.collapsed) > .card-head{display:none}'
    ;(document.head || document.documentElement).appendChild(css)
  }
  
  
  if (window.parent === window) {
    
    
    const PULL_KEY = 'tois_pulled'
    const FROM = (() => { try { const o = JSON.parse(localStorage.getItem(PULL_KEY) || '{}'); return o && typeof o === 'object' ? o : {} } catch (_) { return {} } })()
    const keep = () => { try { localStorage.setItem(PULL_KEY, JSON.stringify(FROM)) } catch (_) {} }
    let LAST = null   
    const frameOf = app => { const f = document.querySelector('.card[data-card="app-' + app + '"] iframe'); return f && f.contentWindow }
    
    
    
    
    const isBotW = id => !!(window.AGENT_BARS && window.AGENT_BARS[id])
    const elOf = id => isBotW(id) ? document.querySelector('.agent-bar[data-agent="' + id + '"]') : document.querySelector('#desk .card[data-card="' + id + '"]')
    const headOf = id => { const el = elOf(id); return el && el.querySelector(isBotW(id) ? ':scope > .ab-head' : ':scope > .card-head') }
    const setOnW = (id, on) => { try { if (isBotW(id)) window.toggleAgent && window.toggleAgent(id, on); else window.toggleCard && window.toggleCard(id, on) } catch (_) {} }
    const nameOf = id => { if (isBotW(id)) return ((window.AGENT_DATA || {})[id] || {}).name || id; const t = document.querySelector('.card[data-card="' + id + '"] .card-title'); return (t && t.textContent.trim()) || id }
    function allowCard (id) { const P = window.OZ_PROFILE; if (P && Array.isArray(P.cards) && P.cards.indexOf(id) < 0) P.cards.push(id) }
    Object.keys(FROM).forEach(id => { if (!isBotW(id)) allowCard(id) })   
    function home (id) {
      const app = FROM[id]; if (!app) return
      
      delete FROM[id]; keep(); setOnW(id, false)
      const w = frameOf(app); if (w) w.postMessage({ tois: 1, back: id }, '*')
      setTimeout(ensureDesk, 50)
    }
    
    function closeOut (id) {
      const app = FROM[id]; delete FROM[id]; keep(); setOnW(id, false)
      const w = app && frameOf(app); if (w) w.postMessage({ tois: 1, unmark: id }, '*')
      setTimeout(ensureDesk, 50)
    }
    
    
    
    function ensureDesk () {
      const st = document.getElementById('card-stack'); if (!st) return
      const kids = [...st.children].filter(k => k.classList && (k.classList.contains('card') || k.classList.contains('agent-bar')))
      if (kids.length && !kids.some(k => !k.classList.contains('collapsed'))) { const app = kids.find(k => /^app-/.test(k.dataset.card || '')) || kids[0]; try { window.expandCard(app) } catch (_) {} }
    }
    
    
    
    
    
    async function insideNow () {
      try { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__); const o = c && await c.invoke('inside_view', { act: 'state' }); let u = o && o.url || ''; try { const home = window.CUBBY_CANVAS_HOST && window.CUBBY_CANVAS_HOST(); if (!home || new URL(u).hostname !== home) u = '' } catch (_) { u = '' } return u } catch (_) { return '' }   
    }
    
    function cardOut (id, edge) {
      allowCard(id)
      if (edge) { try { const D = JSON.parse(localStorage.getItem('toto_card_dock') || '{}'); D[id] = edge; localStorage.setItem('toto_card_dock', JSON.stringify(D)) } catch (_) {} }
      const had = focusApp()   
      const page = id === 'canvas' ? insideNow() : null   
      setOnW(id, true)
      if (page) page.then(u => { const c = elOf(id); if (u && c && typeof c._go === 'function') c._go(u) })
      setTimeout(() => {
        const c = elOf(id)
        if (c && edge && c.dataset.edge !== edge && window.OZ_DOCK) window.OZ_DOCK.toWing(c, edge)
        if (c && c.parentElement && c.parentElement.id !== 'card-stack') { c.classList.remove('collapsed'); roomFor(c, c.dataset.edge); if (window.OZ_PROFILE && window.OZ_PROFILE.stackWings && window.ozWingStack) { try { window.ozWingStack(c) } catch (_) {} } if (had && cardOf(had)) { try { window.expandCard(cardOf(had)) } catch (_) {} } }   
        armHome(id); follow(); ensureDesk()
      }, 350)
    }
    function armHome (id) {
      
      const bar = elOf(id), head0 = headOf(id); if (!head0 || head0.querySelector('.tois-home')) return
      const head = isBotW(id) ? head0 : (head0.querySelector('.card-ctrls') || head0)
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tois-home'; b.textContent = '⇲'
      b.title = 'send ' + nameOf(id) + ' back into ' + (FRAMES[FROM[id]] || 'its app'); b.setAttribute('aria-label', b.title)
      
      b.style.cssText = 'margin-left:6px;flex:0 0 auto;width:var(--hit);height:var(--hit);min-width:var(--hit);font-size:26px;line-height:1;border-radius:12px;border:2px solid #efc06a;background:rgba(239,192,106,.18);color:#efc06a;cursor:pointer'
      b.addEventListener('mousedown', e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); home(id) })
      head.appendChild(b)
      armPin(id, head)
      if (!isBotW(id)) {   
        const x = document.createElement('button'); x.type = 'button'; x.className = 'tois-close'; x.textContent = '✕'
        x.title = 'close ' + nameOf(id); x.setAttribute('aria-label', x.title)
        x.style.cssText = b.style.cssText
        x.addEventListener('mousedown', e => e.stopPropagation()); x.addEventListener('click', e => { e.stopPropagation(); closeOut(id) })
        head.appendChild(x)
        
        
        head0.title = nameOf(id) + ': press to fold · double-press for full screen · drag to move'
      }
      bar.classList.add('tois-pulled')   
    }
    
    
    
    
    const PIN_KEY = 'tois_pins'
    const pins = () => { try { return JSON.parse(localStorage.getItem(PIN_KEY) || '{}') || {} } catch (_) { return {} } }
    function setPin (id, on) { const P = pins(); if (on) P[id] = 1; else delete P[id]; try { localStorage.setItem(PIN_KEY, JSON.stringify(P)) } catch (_) {} paintPin(id) }
    function paintPin (id) {
      
      const el = elOf(id), b = el && el.querySelector('.tois-pin'); if (!b) return
      const on = !!pins()[id]
      
      
      if (on) el.dataset.pinned = '1'; else delete el.dataset.pinned
      b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', (on ? 'unpin ' : 'pin ') + nameOf(id) + (on ? ' (stays put)' : ' (follows ' + (FRAMES[FROM[id]] || 'its app') + ')'))
      b.title = b.getAttribute('aria-label'); b.style.opacity = on ? '1' : '.55'; b.style.background = on ? 'rgba(239,192,106,.45)' : 'rgba(239,192,106,.12)'
    }
    function armPin (id, head) {
      if (head.querySelector('.tois-pin')) return
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tois-pin'; b.textContent = '📌'
      b.style.cssText = 'margin-left:6px;flex:0 0 auto;width:var(--hit);height:var(--hit);min-width:var(--hit);font-size:24px;line-height:1;border-radius:12px;border:2px solid #efc06a;color:#efc06a;cursor:pointer'
      b.addEventListener('mousedown', e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); setPin(id, !pins()[id]); follow() })
      head.appendChild(b); paintPin(id)
    }
    
    
    let FOCUS = ''
    function focusApp () { const c = document.querySelector('#card-stack > .card[data-card^="app-"]:not(.collapsed)'); return c ? c.dataset.card.replace(/^app-/, '') : '' }
    function follow () {
      FOCUS = focusApp(); if (!FOCUS) return
      const P = pins()
      Object.keys(FROM).forEach(id => {
        if (P[id]) return
        
        const bar = elOf(id); if (!bar) return
        if (!isBotW(id) && !(bar.parentElement && bar.parentElement.dataset && bar.parentElement.dataset.edge)) return   
        const want = FROM[id] !== FOCUS
        if (bar.classList.contains('collapsed') !== want) { bar.classList.toggle('collapsed', want); try { window.syncSolo && window.syncSolo() } catch (_) {} }
        
        
        if (!want && window.OZ_PROFILE && window.OZ_PROFILE.stackWings && window.ozWingStack && bar.parentElement && bar.parentElement.dataset.edge) { try { window.ozWingStack(bar) } catch (_) {} }
      })
      try { window.OZ_DOCK.fit && window.OZ_DOCK.fit() } catch (_) {}
    }
    document.addEventListener('DOMContentLoaded', () => {
      const stack = document.getElementById('card-stack'); if (!stack) return
      
      new MutationObserver(() => { if (focusApp() !== FOCUS) follow() }).observe(stack, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
    })
    
    
    
    
    const RET_KEY = 'tois_return'
    const returns = () => { try { return JSON.parse(localStorage.getItem(RET_KEY) || '{}') || {} } catch (_) { return {} } }
    const setReturns = R => { try { localStorage.setItem(RET_KEY, JSON.stringify(R)) } catch (_) {} }
    function appClosed (app) {
      const P = pins(), R = returns()
      Object.keys(FROM).forEach(id => {
        if (FROM[id] !== app || P[id]) return
        delete FROM[id]; setOnW(id, false); (R[app] = R[app] || []).indexOf(id) < 0 && R[app].push(id)
      })
      keep(); setReturns(R)
    }
    document.addEventListener('DOMContentLoaded', () => {
      const desk = document.getElementById('desk'); if (!desk) return
      new MutationObserver(ms => ms.forEach(m => m.removedNodes.forEach(n => {
        if (n.nodeType === 1 && n.classList && n.classList.contains('card') && /^app-/.test(n.dataset.card || '') && !document.querySelector('.card[data-card="' + n.dataset.card + '"]'))
          setTimeout(() => { if (!cardOf(n.dataset.card.replace(/^app-/, ''))) appClosed(n.dataset.card.replace(/^app-/, '')) }, 50)   
      }))).observe(desk, { childList: true, subtree: true })
    })
    
    
    
    const fullCss = document.createElement('style')
    fullCss.textContent = '.agent-bar.tois-pulled:not(.collapsed) > .ab-head{flex-wrap:wrap;row-gap:6px;height:auto}' + '.card.tois-pulled:not(.collapsed) > .card-head{flex-wrap:wrap;row-gap:6px;height:auto}' + '.card.tois-full{position:fixed!important;left:0!important;top:0!important;right:0!important;bottom:0!important;width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;z-index:9000!important;margin:0!important}.card.tois-full[data-card^="app-"] > .card-head{display:none}'
    ;(document.head || document.documentElement).appendChild(fullCss)
    function fullApp (app) { fullEl(cardOf(app)) }
    
    
    let firstPress = null, swallow = 0
    
    ;['mouseup', 'click'].forEach(t => window.addEventListener(t, e => { if (swallow > 0) { swallow--; e.preventDefault(); e.stopImmediatePropagation() } }, true))
    window.addEventListener('mousedown', e => {
      if (e.button !== 0) return
      const f = firstPress; firstPress = null
      if (f && Date.now() - f.t < 350 && Math.abs(e.clientX - f.x) < 10 && Math.abs(e.clientY - f.y) < 10) {
        e.preventDefault(); e.stopImmediatePropagation(); swallow = 2; fullEl(f.card); return
      }
      const head = e.target.closest && e.target.closest('.card.tois-pulled > .card-head')
      if (head && !e.target.closest('button, input, select, textarea, a')) firstPress = { t: Date.now(), x: e.clientX, y: e.clientY, card: head.parentElement }
    }, true)
    function fullEl (card) {   
      if (!card) return
      const on = !card.classList.contains('tois-full')
      document.querySelectorAll('.card.tois-full').forEach(c => c.classList.remove('tois-full'))
      if (on) { card.classList.remove('collapsed'); card.classList.add('tois-full') }
      else { card.classList.remove('collapsed'); setTimeout(follow, 0) }   
      LAST = { full: on ? card.dataset.card : '', at: Date.now() }
      try { window.dispatchEvent(new Event('resize')) } catch (_) {}
    }
    window.addEventListener('keydown', e => { if (e.key === 'Escape') { const c = document.querySelector('.card.tois-full'); if (c) { c.classList.remove('tois-full'); try { window.dispatchEvent(new Event('resize')) } catch (_) {} } } })
    
    
    
    
    
    
    
    
    function edgeAt (src, d) {
      const f = [...document.querySelectorAll('.card[data-card^="app-"] iframe')].find(x => x.contentWindow === src); if (!f) return 'right'
      const r = f.getBoundingClientRect(), x = r.left + d.x * (r.width / (d.w || r.width)), y = r.top + d.y * (r.height / (d.h || r.height))
      const desk = document.getElementById('desk'), R = desk ? desk.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight }
      let edge = 'center'; try { edge = window.OZ_DOCK.nearestEdge(x, y) } catch (_) {}
      if (edge !== 'center') return edge
      const dist = { left: x - R.left, right: R.right - x, top: y - R.top, bottom: R.bottom - y }
      return ['left', 'right', 'top', 'bottom'].reduce((a, b) => dist[a] <= dist[b] ? a : b)
    }
    
    
    function showDrop (id, edge, text) {
      const desk = document.getElementById('desk'); let box = document.getElementById('tois-drop')
      if (!id || !edge) { if (desk) { desk.classList.remove('docking'); delete desk.dataset.dockHint } if (box) { box.hidden = true; box.style.display = 'none' } return }   
      if (desk) { desk.classList.add('docking'); desk.dataset.dockHint = edge }
      if (!box) {
        box = document.createElement('div'); box.id = 'tois-drop'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite')
        box.style.cssText = 'position:fixed;z-index:99999;pointer-events:none;border:4px dashed #efc06a;border-radius:16px;background:rgba(239,192,106,.18);display:flex;align-items:center;justify-content:center;font:600 22px system-ui;color:#fff;text-shadow:0 1px 3px #000'
        document.body.appendChild(box)
      }
      const R = (desk || document.body).getBoundingClientRect(), side = edge === 'left' || edge === 'right'
      let w = side ? Math.max(320, R.width * 0.36) : R.width, h = side ? R.height : Math.max(160, R.height * 0.32)
      let L = edge === 'right' ? R.right - w : R.left, T = edge === 'bottom' ? R.bottom - h : R.top
      if (edge === 'center') { w = R.width * 0.5; h = R.height * 0.6; L = R.left + R.width * 0.25; T = R.top + R.height * 0.2 }
      box.style.left = L + 'px'; box.style.top = T + 'px'
      box.style.width = w + 'px'; box.style.height = h + 'px'
      box.textContent = text || ('let go: ' + nameOf(id) + ' out here'); box.hidden = false; box.style.display = 'flex'
    }
    function allow (id) { const P = window.OZ_PROFILE; if (P && Array.isArray(P.agents) && P.agents.indexOf(id) < 0) P.agents.push(id) }
    window.addEventListener('message', e => {
      const d = e.data || {}; if (!d.tois || !d.app) return
      if (frameOf(d.app) !== e.source) return   
      
      
      
      if (d.hover !== undefined) { if (d.hover) { dragLive(true, frameEl(e.source)); showDrop(d.hover, edgeAt(e.source, d)) } else { showDrop(''); endLive() } }
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      else if (d.pull) {
        endLive()   
        
        const edge = d.edge || (d.x !== undefined ? edgeAt(e.source, d) : '')   
        if (d.kind === 'card' || (!isBotW(d.pull) && d.kind !== 'bot')) {   
        const edge = d.edge || (d.x !== undefined ? edgeAt(e.source, d) : '')
        FROM[d.pull] = d.app; keep(); showDrop('')
        LAST = { card: d.pull, app: d.app, point: d.x !== undefined ? [d.x, d.y] : null, edge: edge || '(its remembered place)', at: Date.now() }
        cardOut(d.pull, edge)
        return
      }
        FROM[d.pull] = d.app; keep(); allow(d.pull); showDrop('')
        LAST = { bot: d.pull, app: d.app, point: d.x !== undefined ? [d.x, d.y] : null, edge: edge || '(its remembered wing)', at: Date.now() }   
        if (edge) { try { const G = JSON.parse(localStorage.getItem('toto_geo') || '{}'); G[d.pull] = Object.assign({}, G[d.pull], { edge, collapsed: false }); localStorage.setItem('toto_geo', JSON.stringify(G)) } catch (_) {} }
        try { window.toggleAgent && window.toggleAgent(d.pull, true) } catch (err) { LAST.err = String(err) }
        setTimeout(() => {
          const bar = document.querySelector('.agent-bar[data-agent="' + d.pull + '"]')
          LAST.found = !!bar; LAST.now = bar && bar.parentElement && bar.parentElement.dataset.edge
          armHome(d.pull)
        }, 300)
      }
      else if (d.home) home(d.home)
      else if (d.full) fullApp(d.app)                                                         
      else if (d.fold) foldApp(d.app)                                                         
      else if (d.appdrag) appDrag(d.app, e.source, d)                                         
      
      else if (d.hello) {
        Object.keys(FROM).forEach(id => { if (FROM[id] === d.app) e.source.postMessage({ tois: 1, out: id }, '*') })   
        const R = returns(); (R[d.app] || []).forEach(id => e.source.postMessage({ tois: 1, back: id }, '*')); if (R[d.app]) { delete R[d.app]; setReturns(R) }
      }
    })
    
    
    
    
    
    
    
    
    
    let LIVE = false
    function dragLive (on, except) {
      LIVE = !!on
      if (!on) { document.documentElement.classList.remove('tois-nosel') }
      document.querySelectorAll('#desk iframe, .card iframe').forEach(f => { f.style.pointerEvents = (on && f !== except) ? 'none' : '' })
    }
    
    
    window.addEventListener('mousedown', e => {
      if (e.button !== 0) return
      dragLive(true)
      if (e.target.closest && e.target.closest('.card-head, .ab-head') && !e.target.closest('input, textarea, [contenteditable]')) document.documentElement.classList.add('tois-nosel')
    }, true)
    { const ns = document.createElement('style'); ns.textContent = 'html.tois-nosel, html.tois-nosel *{user-select:none!important;-webkit-user-select:none!important}'; (document.head || document.documentElement).appendChild(ns) }
    const endLive = () => { if (LIVE) dragLive(false) }
    window.addEventListener('mouseup', endLive, true)
    window.addEventListener('blur', endLive)
    window.addEventListener('keydown', e => { if (e.key === 'Escape') endLive() }, true)
    
    window.addEventListener('mousemove', e => { if (LIVE && !e.buttons) endLive() }, true)
    const frameEl = src => [...document.querySelectorAll('.card iframe')].find(x => x.contentWindow === src)

    
    
    
    const cardOf = app => document.querySelector('.card[data-card="app-' + app + '"]')
    const pointIn = (src, d) => { const f = [...document.querySelectorAll('.card[data-card^="app-"] iframe')].find(x => x.contentWindow === src); if (!f) return null; const r = f.getBoundingClientRect(); return { x: r.left + d.x * (r.width / (d.w || r.width)), y: r.top + d.y * (r.height / (d.h || r.height)) } }
    
    function roomFor (card, edge) {
      if (!edge || edge === 'center') return
      const ax = (edge === 'top' || edge === 'bottom') ? 'h' : 'w'; let px = 0
      try { px = (JSON.parse(localStorage.getItem('toto_card_size') || '{}'))[card.dataset.card + ':' + ax] || 0 } catch (_) {}
      const desk = document.getElementById('desk'), R = desk ? desk.getBoundingClientRect() : { width: innerWidth, height: innerHeight }
      card.style.setProperty('--ab-size', (px || Math.round(ax === 'h' ? R.height * 0.42 : R.width * 0.46)) + 'px')
    }
    function placeApp (card, edge) {
      if (!card || !window.OZ_DOCK) return
      if (edge === 'center') { if (!(card.parentElement && card.parentElement.id === 'card-stack')) window.OZ_DOCK.toDesk(card); try { window.expandCard(card) } catch (_) {} }
      else { if (card.dataset.edge !== edge || (card.parentElement && card.parentElement.id === 'card-stack')) window.OZ_DOCK.toWing(card, edge); card.classList.remove('collapsed'); roomFor(card, edge) }
      setFolded(card.dataset.card.replace(/^app-/, ''), false)
      try { window.dispatchEvent(new Event('resize')) } catch (_) {}
      setTimeout(ensureDesk, 50)   
    }
    
    
    
    const FOLD_KEY = 'tois_folded'
    const folded = () => { try { return JSON.parse(localStorage.getItem(FOLD_KEY) || '{}') || {} } catch (_) { return {} } }
    const setFolded = (app, on) => { const f = folded(); if (on) f[app] = 1; else delete f[app]; try { localStorage.setItem(FOLD_KEY, JSON.stringify(f)) } catch (_) {} }
    function foldApp (app) {
      const card = cardOf(app); if (!card) return
      setFolded(app, !card.classList.contains('collapsed'))
      if (card.classList.contains('collapsed')) { if (card.parentElement && card.parentElement.id === 'card-stack') { try { window.expandCard(card) } catch (_) { card.classList.remove('collapsed') } } else card.classList.remove('collapsed') }
      
      
      else {
        const desk = card.parentElement && card.parentElement.id === 'card-stack'
        const next = desk && [...card.parentElement.querySelectorAll(':scope > .card[data-card^="app-"]')].find(c => c !== card)
        if (next) { try { window.expandCard(next) } catch (_) { card.classList.add('collapsed') } } else card.classList.add('collapsed')
      }
      try { window.OZ_DOCK.fit && window.OZ_DOCK.fit() } catch (_) {}
      try { window.dispatchEvent(new Event('resize')) } catch (_) {}
    }
    let dragEdge = ''
    function appDrag (app, src, d) {
      const p = pointIn(src, d); if (!p) return
      if (d.appdrag === 'cancel') { dragEdge = ''; showDrop(''); endLive(); return }
      if (d.appdrag === 'move') dragLive(true, frameEl(src))
      let edge = 'center'; try { edge = window.OZ_DOCK.nearestEdge(p.x, p.y) } catch (_) {}
      if (d.appdrag === 'move') { dragEdge = edge; showDrop('app', edge, 'let go: ' + (FRAMES[app] || app) + (edge === 'center' ? ' on the desk' : ' in the ' + edge + ' wing')); return }
      showDrop(''); dragEdge = ''; endLive()
      LAST = { app, point: [d.x, d.y], edge, moved: 'the whole app', at: Date.now() }
      placeApp(cardOf(app), edge)
    }

    
    
    
    
    
    
    
    const wait = ms => new Promise(r => setTimeout(r, ms))
    async function frameReady (app, ms) { const t0 = Date.now(); while (Date.now() - t0 < (ms || 15000)) { const w = frameOf(app); try { if (w && w.TOIS_FRAME && w.toggleCard && w.document.readyState === 'complete') return w } catch (_) {} await wait(200) } return null }
    function pullTo (bot, edge, app) {   
      app = app || FROM[bot] || ({ tutor: 'gp', squiggy: 'gp', archie: 'gp', sakha: 'cubby', baird: 'ttt' })[bot]
      
      
      if (FROM[bot]) {
        const bar = document.querySelector('.agent-bar[data-agent="' + bot + '"]')
        if (!bar) { reopen(bot, edge); return }
        if (bar.parentElement && bar.parentElement.dataset.edge !== edge) { bar.classList.remove('collapsed'); window.OZ_DOCK.toWing(bar, edge) }
        return
      }
      const w = frameOf(app); if (w) w.postMessage({ tois: 1, pullReq: bot, edge }, '*')
    }
    
    
    function reopen (bot, edge) {
      if (edge) { try { const G = JSON.parse(localStorage.getItem('toto_geo') || '{}'); G[bot] = Object.assign({}, G[bot], { edge, collapsed: false }); localStorage.setItem('toto_geo', JSON.stringify(G)) } catch (_) {} }
      allow(bot); try { window.toggleAgent && window.toggleAgent(bot, true) } catch (_) {}
      setTimeout(() => armHome(bot), 300)
    }
    function showOne (w, ids) {   
      
      
      
      try { const D = JSON.parse(w.localStorage.getItem('toto_card_dock') || '{}'); ids.forEach(id => { delete D[id] }); w.localStorage.setItem('toto_card_dock', JSON.stringify(D)) } catch (_) {}
      ids.forEach(id => { try { if (!w.cardIsOpen(id)) w.toggleCard(id, true) } catch (_) {} })
      ids.forEach(id => { const c = w.document.querySelector('.card[data-card="' + id + '"]'); if (c && c.parentElement && c.parentElement.id !== 'card-stack' && w.OZ_DOCK) w.OZ_DOCK.toDesk(c) })
      const first = w.document.querySelector('.card[data-card="' + ids[0] + '"]'); if (first) { try { w.expandCard(first) } catch (_) {} }
    }
    function litApps () { document.querySelectorAll('#topbar .tb-suite').forEach(b => { const s = b._suite; if (s && (s.id === 'gp' || s.id === 'cubby')) b.classList.add('active') }) }
    async function lab () {
      LAST = { preset: 'lab', at: Date.now() }
      ;['gp', 'cubby'].forEach(id => { try { window.toggleSuite(id, true) } catch (_) {} }); litApps()
      await wait(500)
      
      
      placeApp(cardOf('cubby'), 'center'); placeApp(cardOf('gp'), 'center')
      Object.keys(FROM).forEach(id => { if (id !== 'tutor' && id !== 'sakha') home(id) })
      const gp = await frameReady('gp'), cb = await frameReady('cubby')
      if (cb) showOne(cb, ['bear', 'canvas'])
      if (gp) showOne(gp, ['monaco', 'plan'])
      await wait(900)
      if (cb) showOne(cb, ['bear', 'canvas'])
      if (gp) showOne(gp, ['monaco', 'plan'])
      pullTo('tutor', 'left', 'gp'); await wait(600); pullTo('sakha', 'right', 'cubby')
      await wait(800); LAST.done = Object.assign({}, FROM); follow()
    }
    async function swapRight () {   
      if (FROM.sakha) { home('sakha'); await wait(400); pullTo('squiggy', 'right', 'gp') }
      else { if (FROM.squiggy) { home('squiggy'); await wait(400) } pullTo('sakha', 'right', 'cubby') }
    }
    
    function moveTiles () {
      const bar = document.getElementById('topbar'); if (!bar || bar.querySelector('.tois-move')) return
      const last = [...bar.querySelectorAll('.tb-suite')].pop(); if (!last) return
      const mk = (glyph, label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tb-btn tois-move'; b.textContent = glyph; b.title = label; b.setAttribute('aria-label', label); b.style.cssText = 'font-size:26px;min-width:var(--hit);min-height:var(--hit)'; b.addEventListener('click', e => { e.stopPropagation(); fn() }); return b }
      const tiles = [
        
        
        mk('⇄', 'swap Sakha and Squiggy in the right wing', swapRight),
        
        mk('⇩', 'fold or unfold Cubby, so Monaco has the room', () => foldApp('cubby')),
      ]
      tiles.reverse().forEach(t => last.after(t))
    }
    document.addEventListener('DOMContentLoaded', () => setTimeout(moveTiles, 0))
    
    window.addEventListener('load', () => setTimeout(() => {
      
      
      let done = ''; try { done = localStorage.getItem('tois_setup_v2') || '' } catch (_) {}
      if (!done) { try { localStorage.setItem('tois_setup_v2', String(Date.now())) } catch (_) {} lab() }
      
      
      Object.keys(FROM).forEach(id => { if (elOf(id)) armHome(id); else if (isBotW(id)) reopen(id); else cardOut(id, '') })   
      Object.keys(FROM).forEach(id => { const c = !isBotW(id) && elOf(id); if (c && c.parentElement && c.parentElement.dataset.edge) { c.classList.remove('collapsed'); roomFor(c, c.dataset.edge) } })   
      const F = folded()
      document.querySelectorAll('.card[data-card^="app-"]').forEach(c => { const app = c.dataset.card.replace(/^app-/, ''); if (c.parentElement && c.parentElement.id !== 'card-stack') { c.classList.toggle('collapsed', !!F[app]); if (!F[app]) roomFor(c, c.dataset.edge) } })
      try { window.dispatchEvent(new Event('resize')) } catch (_) {}
      setTimeout(follow, 400)   
    }, 1500))

    
    
    
    
    try {
      const P = window.OZ_PROFILE || {}, key = 'toto_layout' + (P.name ? ':' + P.name : ''), L = JSON.parse(localStorage.getItem(key) || 'null')
      if (L && Array.isArray(L.active)) {
        
        const bots = new Set(P.agents || []), kept = L.active.filter(id => !bots.has(id) || FROM[id])
        if (kept.length !== L.active.length) { L.active = kept; localStorage.setItem(key, JSON.stringify(L)) }
      }
    } catch (_) {}
    
    
    window.TOIS_APPS = { live: () => LIVE, pulled: () => Object.assign({}, FROM), home, allow, lastDrop: () => LAST, faces: FACES, names: FRAMES, setup: lab, swapRight, foldApp, fullApp, fullEl, pullTo, placeApp, pins, setPin, focus: focusApp, follow, closeOut, returns }
  }
  window.CARD_BUILDERS.aimpanel = function () {
    return window.appCard({ id: 'aimpanel', icon: 'cards/tree/faces/william.svg', title: 'Aim · William', src: 'http://127.0.0.1:8793/' })
  }
})()
