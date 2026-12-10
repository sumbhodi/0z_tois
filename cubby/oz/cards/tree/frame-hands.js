















;(function () {
  'use strict'
  
  
  
  
  
  
  
  
  
  
  
  const app = window.OZ_FRAME
  if (!app) return   

  
  const OUT = new Set()

  
  
  
  
  
  
  
  
  ;(function () {
    const T = window.__TAURI__; const C = T && (T.core || T); if (!C || typeof C.invoke !== 'function') return
    const raw = C.invoke.bind(C)
    const VIEWERS = ['canvas']   
    const invoke = (cmd, args) => {
      if (cmd !== 'inside_view' || !args) return raw(cmd, args)
      const act = args.act
      if (VIEWERS.some(id => OUT.has(id)) && (act === 'show' || act === 'place' || act === 'hide')) return Promise.resolve({ shown: true, url: '', bounds: null, dropped: 'this app\'s Canvas is out in a wing' })
      if (args.x == null || args.y == null || args.w == null || args.h == null) return raw(cmd, args)
      let fr; try { fr = window.frameElement.getBoundingClientRect() } catch (_) { return raw(cmd, args) }
      const k = fr.width / (window.innerWidth || fr.width)
      let L = fr.left + args.x * k, Tp = fr.top + args.y * k, R = L + args.w * k, B = Tp + args.h * k
      L = Math.max(L, fr.left); Tp = Math.max(Tp, fr.top); R = Math.min(R, fr.right); B = Math.min(B, fr.bottom)   
      const w = Math.floor(R - L), h = Math.floor(B - Tp)
      return raw(cmd, Object.assign({}, args, { x: Math.round(L), y: Math.round(Tp), w: w > 3 ? w : 0, h: h > 3 ? h : 0 }))
    }
    window.__TAURI__ = Object.assign({}, T, { core: Object.assign({}, T.core || {}, { invoke }) }, T.core ? {} : { invoke })
  })()
  
  
  
  function ensureDesk () {
    const st = document.getElementById('card-stack'); if (!st) return
    const kids = [...st.children].filter(k => k.classList && (k.classList.contains('card') || k.classList.contains('agent-bar')))
    if (kids.length && !kids.some(k => !k.classList.contains('collapsed'))) { try { window.expandCard(kids[0]) } catch (_) {} }
  }
  const post = msg => { try { window.parent.postMessage(Object.assign({ tois: 1, app }, msg), '*') } catch (_) {} }
  const tile = id => document.querySelector('#topbar .tb-btn[data-card="' + id + '"], .topbar .tb-btn[data-card="' + id + '"]')
  
  
  
  
  const isBot = id => !!(window.AGENT_BARS && window.AGENT_BARS[id])
  const nameOf = id => { if (isBot(id)) return ((window.AGENT_DATA || {})[id] || {}).name || id; const t = document.querySelector('.card[data-card="' + id + '"] .card-title'); return (t && t.textContent.trim()) || id }
  const setOn = (id, on) => { try { if (isBot(id)) window.toggleAgent && window.toggleAgent(id, on); else window.toggleCard && window.toggleCard(id, on) } catch (_) {} }
  
  
  function mark (id, out) {
    if (out) OUT.add(id); else OUT.delete(id)
    const t = tile(id); if (!t) return
    if (out && t.dataset.toisName === undefined) t.dataset.toisName = t.getAttribute('aria-label') || nameOf(id)
    t.classList.toggle('tois-out', out)
    const own = t.dataset.toisName || nameOf(id)
    t.setAttribute('aria-label', out ? own + ' (out in a wing: press to bring back)' : own)
    if (!out) delete t.dataset.toisName
  }
  
  
  
  function pullOut (id, where) { setOn(id, false); mark(id, true); post(Object.assign({ pull: id, kind: isBot(id) ? 'bot' : 'card' }, where || {})); setTimeout(ensureDesk, 200) }
  function arm (bar) {
    if (!bar || bar.querySelector('.tois-pull')) return
    const id = bar.dataset.agent, head = bar.querySelector('.ab-head'); if (!id || !head) return
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tois-pull'; b.textContent = '⇱'
    
    
    b.title = 'pull ' + nameOf(id) + ' out (or drag the bar out of this app)'; b.setAttribute('aria-label', 'pull ' + nameOf(id) + ' out')
    b.addEventListener('mousedown', e => e.stopPropagation())
    b.addEventListener('click', e => { e.stopPropagation(); pullOut(id) })
    head.appendChild(b)
  }
  
  function armCard (card) {
    if (!card || !card.dataset || !card.dataset.card || /^app-/.test(card.dataset.card)) return
    const head = card.querySelector(':scope > .card-head'); if (!head || head.querySelector('.tois-pull')) return
    const id = card.dataset.card
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tois-pull'; b.textContent = '⇱'
    b.title = 'pop ' + nameOf(id) + ' out (or drag its head out of this app)'; b.setAttribute('aria-label', 'pop ' + nameOf(id) + ' out')
    b.addEventListener('mousedown', e => e.stopPropagation())
    b.addEventListener('click', e => { e.stopPropagation(); pullOut(id) })
    ;(head.querySelector('.card-ctrls') || head).appendChild(b)
  }
  
  
  
  
  
  
  
  
  const botOf = el => {
    const head = el.closest && el.closest('.agent-bar .ab-head'); if (head) { if (el.closest('button, .ab-add, .ab-menu, .ab-map, .ab-glob, .card-stop, input, textarea')) return ''; return head.closest('.agent-bar').dataset.agent || '' }
    const ch = el.closest && el.closest('.card[data-card] > .card-head')
    if (ch) { if (el.closest('button, select, input, textarea, a, .card-stop, .card-jewels')) return ''; const id = ch.parentElement.dataset.card; return /^app-/.test(id) ? '' : id }
    const t = el.closest && el.closest('.tb-btn[data-card]'), id = t && t.dataset.card
    if (!id || OUT.has(id) || t.classList.contains('tois-handle')) return ''
    const P = window.OZ_PROFILE || {}
    return (isBot(id) || (Array.isArray(P.cards) && P.cards.indexOf(id) > -1)) ? id : ''
  }
  
  
  
  const outside = (x, y) => {
    if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return true
    try { const r = window.frameElement.getBoundingClientRect(), k = r.width / (window.innerWidth || r.width), X = r.left + x * k, Y = r.top + y * k, W = window.parent.innerWidth, H = window.parent.innerHeight; return X <= 8 || Y <= 8 || X >= W - 8 || Y >= H - 8 } catch (_) { return false }
  }
  document.addEventListener('mousedown', e => {
    if (e.button !== 0) return
    const id = botOf(e.target); if (!id) return
    let away = false
    const where = ev => ({ x: ev.clientX, y: ev.clientY, w: window.innerWidth, h: window.innerHeight })
    const move = ev => {
      const now = outside(ev.clientX, ev.clientY)
      if (now) post(Object.assign({ hover: id }, where(ev)))
      else if (away) post({ hover: '' })
      away = now
    }
    const up = ev => {
      document.removeEventListener('mousemove', move, true); document.removeEventListener('mouseup', up, true)
      if (!outside(ev.clientX, ev.clientY)) { if (away) post({ hover: '' }); return }
      post({ hover: '' })
      setTimeout(() => pullOut(id, where(ev)), 0)   
    }
    document.addEventListener('mousemove', move, true); document.addEventListener('mouseup', up, true)
  }, true)

  
  
  
  
  
  let pressT = 0   
  const NOT_HANDLE = '.tb-btn:not(.tois-handle), button:not(.tois-handle), select, input, textarea, a, label, [contenteditable], .tb-trigger, .tb-skinseat *'
  function handle () {
    const bar = document.getElementById('topbar'); if (!bar || bar.querySelector('.tois-handle')) return
    let face = '', name = app; try { const T = window.parent.TOIS_APPS; face = (T.faces || {})[app] || ''; name = (T.names || {})[app] || app } catch (_) {}
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tb-btn tois-handle'
    
    b.title = name + ': press to fold or unfold · double-press for full screen · drag to move it to the desk or a wing'
    b.setAttribute('aria-label', name + ': fold or unfold; double-press for full screen; drag to move')
    b.innerHTML = face ? '<img alt="" src="' + face + '" style="width:36px;height:36px;object-fit:contain;pointer-events:none">' : '▤'
    b.style.cssText = 'cursor:grab;min-width:var(--hit);min-height:var(--hit);margin-right:6px'
    bar.insertBefore(b, bar.firstChild)
    bar.addEventListener('mousedown', e => {
      if (e.button !== 0) return
      const onHandle = !!(e.target.closest && e.target.closest('.tois-handle'))
      if (!onHandle && e.target.closest && e.target.closest(NOT_HANDLE)) return
      e.preventDefault()
      const sx = e.clientX, sy = e.clientY; let moved = false
      const at = ev => ({ x: ev.clientX, y: ev.clientY, w: window.innerWidth, h: window.innerHeight })
      const move = ev => {
        if (!moved && (Math.abs(ev.clientX - sx) > 6 || Math.abs(ev.clientY - sy) > 6)) { moved = true; document.documentElement.style.cursor = 'grabbing' }
        if (moved) post(Object.assign({ appdrag: 'move' }, at(ev)))
      }
      const up = ev => {
        document.removeEventListener('mousemove', move, true); document.removeEventListener('mouseup', up, true); document.documentElement.style.cursor = ''
        
        
        
        if (moved) { post(Object.assign({ appdrag: 'end' }, at(ev))); return }
        if (!onHandle) { post({ fold: 1 }); return }
        if (pressT) { clearTimeout(pressT); pressT = 0; post({ full: 1 }); return }
        pressT = setTimeout(() => { pressT = 0; post({ fold: 1 }) }, 280)
      }
      document.addEventListener('mousemove', move, true); document.addEventListener('mouseup', up, true)
    })
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); post({ fold: 1 }) } })   
  }

  
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('.tb-btn[data-card]'); if (!t || !OUT.has(t.dataset.card)) return
    e.preventDefault(); e.stopImmediatePropagation(); post({ home: t.dataset.card })
  }, true)
  window.addEventListener('message', e => {
    const d = e.data || {}; if (!d.tois || e.source !== window.parent) return
    
    if (d.back) { mark(d.back, false); setOn(d.back, true) }   
    if (d.unmark) mark(d.unmark, false)   
    
    
    
    
    if (d.out) { setOn(d.out, false); mark(d.out, true) }
    
    if (d.pullReq && !OUT.has(d.pullReq)) pullOut(d.pullReq, d.edge ? { edge: d.edge } : null)
  })
  document.addEventListener('DOMContentLoaded', () => {
    const css = document.createElement('style')
    
    css.textContent = '.tois-pull{margin-left:6px;flex:0 0 auto;width:var(--hit);height:var(--hit);min-width:var(--hit);font-size:26px;line-height:1;border-radius:12px;border:2px solid #efc06a;background:rgba(239,192,106,.18);color:#efc06a;cursor:pointer}' +
      '.tois-pull:hover{background:rgba(239,192,106,.35)}' +
      '.tois-pull:focus-visible,.tois-home:focus-visible{outline:3px solid #efc06a;outline-offset:2px}' +
      '.tb-btn.tois-out{outline:2px dashed #efc06a;outline-offset:-3px;opacity:.75}' +
      '.agent-bar:not(.collapsed) > .ab-head:has(.tois-pull){flex-wrap:wrap;row-gap:6px;height:auto}' +
      '.card:not(.collapsed) > .card-head:has(.tois-pull){flex-wrap:wrap;row-gap:6px;height:auto}'   
    document.head.appendChild(css)
    document.querySelectorAll('.agent-bar').forEach(arm); document.querySelectorAll('.card[data-card]').forEach(armCard)
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; if (n.classList && n.classList.contains('agent-bar')) arm(n); if (n.classList && n.classList.contains('card')) armCard(n); n.querySelectorAll && n.querySelectorAll('.agent-bar').forEach(arm); n.querySelectorAll && n.querySelectorAll('.card[data-card]').forEach(armCard) })))
      .observe(document.body, { childList: true, subtree: true })
    window.TOIS_FRAME = { app, pullOut, out: () => [...OUT], mark }
    handle()
    post({ hello: 1 })   
  })
})()
