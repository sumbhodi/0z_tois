
















































































(function () {
  'use strict'

  var GREEN_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>'
  window.OZ_BLESS_SVG = GREEN_SVG   

  
  var pending = {}   
  var seq = 0
  function list(bot) { return pending[bot] || (pending[bot] = []) }

  
  
  var PKEY = 'toto_hil_pending'
  function savePending() {
    try {
      var out = {}
      for (var bot in pending) {
        var arr = (pending[bot] || []).filter(function (e) { return e.persist })
          .map(function (e) { return { label: e.label, cmd: e.cmd || '', irreversible: !!e.irreversible, presses: e.presses || 0, persist: e.persist } })   
        if (arr.length) out[bot] = arr
      }
      localStorage.setItem(PKEY, JSON.stringify(out))
    } catch (_) {}
  }
  function runGrant(p) {   
    try {
      window.OZ_ACTOR = p.bot
      
      
      if (p.stack && p.stack.files && window.TOOL_USE && window.TOOL_USE.write_file) {
        for (var name in p.stack.files) { try { window.TOOL_USE.write_file.run({ filename: name, content: p.stack.files[name], kind: 'code' }) } catch (_) {} }
      }
      var use = window.TOOL_USE && window.TOOL_USE[p.tool]; if (use && use.run) use.run(p.call)
    } catch (_) {} finally { window.OZ_ACTOR = null }
  }
  function restorePending() {
    try {
      var saved = JSON.parse(localStorage.getItem(PKEY) || '{}')
      for (var bot in saved) (saved[bot] || []).forEach(function (e) {
        if (!e || !e.persist) return
        var id = ++seq
        list(bot).push({ id: id, label: e.label || 'needs your OK', cmd: e.cmd || '', irreversible: !!e.irreversible, presses: e.presses || 0,
                         persist: e.persist, run: (function (p) { return function () { runGrant(p) } })(e.persist) })
      })
    } catch (_) {}
  }

  var OZ_HIL = {
    
    
    
    ask: function (bot, spec) {
      var id = ++seq
      list(bot).push({ id: id, label: (spec && spec.label) || 'needs your OK', cmd: (spec && spec.cmd) || '', run: (spec && spec.run) || function () {},
                       deny: (spec && spec.deny) || null,   
                       irreversible: !!(spec && spec.irreversible), presses: 0, persist: (spec && spec.persist) || null })   
      savePending(); refresh(bot)
      return { id: id, resolve: function () { OZ_HIL.resolve(bot, id) }, cancel: function () { OZ_HIL.cancel(bot, id) } }
    },
    
    peek: function (bot) { return list(bot).map(function (e) { return e.label }) },
    
    
    all: function (bot) { return list(bot).map(function (e) { return { id: e.id, label: e.label, persist: e.persist || null } }) },
    bots: function () { return Object.keys(pending).filter(function (b) { return (pending[b] || []).length }) },
    
    resolve: function (bot, id) {
      var l = pending[bot]; if (!l || !l.length) return
      var i = id == null ? 0 : l.findIndex(function (e) { return e.id === id })
      if (i < 0) return
      var e = l[i]
      
      if (e.irreversible && e.presses < 2) {
        e.presses++
        e.label = e.presses === 1 ? '⚠️ ARE YOU SURE? — this CANNOT be undone. press again.'
                                   : '✍️ SIGN THE WAIVER — last chance, no undo. press once more.'
        savePending(); refresh(bot); return   
      }
      l.splice(i, 1); savePending(); refresh(bot)
      try { window.OZ_GRANT_EVENT = window.event || null } catch (_) {}   
      try { e.run() } catch (_) {}
    },
    
    
    deny: function (bot, id) {
      var l = pending[bot]; if (!l || !l.length) return
      var i = id == null ? 0 : l.findIndex(function (e) { return e.id === id })
      if (i < 0) return
      var e = l.splice(i, 1)[0]; savePending(); refresh(bot)
      try { if (e.deny) e.deny() } catch (_) {}
    },
    
    cancel: function (bot, id) {
      var l = pending[bot]; if (!l) return
      var i = id == null ? 0 : l.findIndex(function (e) { return e.id === id })
      if (i < 0) return
      l.splice(i, 1); savePending(); refresh(bot)
    },
    count: function (bot) { return (pending[bot] || []).length },
    next: function (bot) { var l = pending[bot]; return l && l[0] }
  }
  window.OZ_HIL = OZ_HIL
  setTimeout(dockSync, 0)   
  restorePending()   

  
  function barOf(bot) {
    try { var q = window.CSS && CSS.escape ? CSS.escape(bot) : String(bot).replace(/"/g, '\\"'); return document.querySelector('.agent-bar[data-agent="' + q + '"]') } catch (_) { return null }
  }
  
  
  
  
  var dockSent = ''
  
  
  var frameWants = {}
  if (!window.OZ_FRAME) window.addEventListener('message', function (e) { var d = e.data; if (!d || !d.ozFrameWants || e.origin !== location.origin) return; frameWants[String(d.app || '')] = d.ozFrameWants; dockSync() })
  else window.addEventListener('pagehide', function () { try { window.parent.postMessage({ ozFrameWants: { wants: 0, who: '', why: 'done' }, app: window.OZ_FRAME }, location.origin) } catch (_) {} })
  
  
  
  
  var askBacks = {}
  OZ_HIL.askBack = function (bot, on, line) {
    if (!bot) return
    if (on) askBacks[bot] = { ts: Date.now(), line: String(line || '').slice(-200) }; else if (askBacks[bot]) delete askBacks[bot]; else return
    dockSync()
  }
  OZ_HIL.askBacks = function () { return Object.keys(askBacks) }
  
  
  
  
  var dones = {}
  OZ_HIL.doneBack = function (bot, on) {
    if (!bot) return
    if (on) dones[bot] = Date.now(); else if (dones[bot]) delete dones[bot]; else return
    dockSync()
  }
  OZ_HIL.doneBacks = function () { return Object.keys(dones) }
  function donesSeen() { if (Object.keys(dones).length) { dones = {}; dockSync() } }
  try { window.addEventListener('focus', donesSeen); document.addEventListener('visibilitychange', function () { if (!document.hidden && document.hasFocus()) donesSeen() }) } catch (_) {}
  function dockSync() {
    try {
      var n = 0, who = '', why = 'needs'
      for (var b in pending) { var k = (pending[b] || []).length; if (k && !who) who = b; n += k }
      for (var a in askBacks) { if (!who) who = a; n += 1 }
      if (!n) why = 'done'
      for (var d in dones) { if (!who) who = d; n += 1 }
      
      
      
      var mine = { wants: n, who: who, why: why }
      for (var fa in frameWants) { var fw = frameWants[fa]; if (!fw || !fw.wants) continue; if (!who) who = fw.who; if (fw.why === 'needs') why = 'needs'; n += fw.wants }
      
      var key = n + '|' + who + '|' + why; if (key === dockSent) return; dockSent = key
      if (window.OZ_FRAME) { try { window.parent.postMessage({ ozFrameWants: mine, app: window.OZ_FRAME }, location.origin) } catch (_) {} }
      
      var c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__); if (!window.OZ_FRAME && c && c.invoke) c.invoke('dock_state', { wants: n, who: who, why: why }).catch(function () {})
      
      
      try { window.dispatchEvent(new CustomEvent('oz-wants', { detail: { wants: n, who: who, why: why, at: Date.now() } })) } catch (_) {}
    } catch (_) {}
  }
  function refresh(bot) {
    dockSync()   
    try {
      var bar = barOf(bot); if (!bar) return
      var n = OZ_HIL.count(bot), nx = OZ_HIL.next(bot)
      var b = bar.querySelector('.ab-bless')
      if (b) {
        b.classList.toggle('armed', n > 0)
        b.setAttribute('data-n', n > 1 ? String(n) : '')
        
        
        
        var tip = n
          ? (nx ? 'press to ' + nx.label + (nx.cmd ? '\n\n$ ' + nx.cmd : '') : 'the bot is waiting on you — press to allow') + (n > 1 ? '\n(+' + (n - 1) + ' more waiting)' : '')
          : 'nothing needs you right now'
        b.title = tip
        b.setAttribute('data-tip', n ? tip : '')
        if (tipEl && !tipEl.hidden && document.activeElement === b) blessTip(b)   
        b.setAttribute('aria-label', n && nx ? 'allow: ' + nx.label + (n > 1 ? ', ' + (n - 1) + ' more waiting' : '') : 'nothing needs you right now')
      }
      
      var stop = bar.querySelector('.card-stop')
      if (stop) { stop.classList.toggle('deny-armed', n > 0); if (n > 0) stop.title = 'DENY this ask — the bot is told no + moves on' }
    } catch (_) {}
  }
  window.OZ_HIL_refresh = refresh

  
  
  
  var tipEl = null
  function blessTip(b) {
    try {
      var t = b && b.getAttribute('data-tip')
      if (!t) { if (tipEl) tipEl.hidden = true; return }
      if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'ab-bless-tip'; tipEl.setAttribute('role', 'tooltip'); tipEl.id = 'ab-bless-tip'; document.body.appendChild(tipEl) }
      tipEl.textContent = t; tipEl.hidden = false; b.setAttribute('aria-describedby', 'ab-bless-tip')
      var r = b.getBoundingClientRect(), h = tipEl.offsetHeight, w = tipEl.offsetWidth
      var top = r.bottom + 6 + h <= window.innerHeight ? r.bottom + 6 : Math.max(4, r.top - 6 - h)
      tipEl.style.top = top + 'px'; tipEl.style.left = Math.max(4, Math.min(window.innerWidth - w - 4, r.right - w)) + 'px'
    } catch (_) {}
  }
  OZ_HIL._tip = function () { return tipEl && !tipEl.hidden ? tipEl.textContent : '' }   
  function mkBless(bar) {
    try {
      if (!bar || bar._blessWired || !bar.classList || !bar.classList.contains('agent-bar')) return
      var head = bar.querySelector('.ab-head'); if (!head) return
      var bot = ''; try { bot = bar.dataset && bar.dataset.agent } catch (_) {}
      if (!bot) return
      bar._blessWired = true
      var b = document.createElement('button')
      b.className = 'ab-bless'; b.type = 'button'; b.setAttribute('data-n', ''); b.title = 'nothing needs you right now'
      b.innerHTML = GREEN_SVG
      b.addEventListener('mousedown', function (e) { e.stopPropagation() })                 
      b.addEventListener('click', function (e) { e.stopPropagation(); OZ_HIL.resolve(bot) }) 
      
      b.addEventListener('focus', function () { try { if (b.matches(':focus-visible')) blessTip(b) } catch (_) { blessTip(b) } })
      b.addEventListener('blur', function () { blessTip(null) })
      var jewels = head.querySelector('.card-jewels')                                        
      if (jewels) head.insertBefore(b, jewels)
      else { var stop = head.querySelector('.card-stop'); if (stop) head.insertBefore(b, stop); else head.appendChild(b) }
      refresh(bot)
    } catch (_) {}
  }
  
  
  
  
  function watchOn(bot) { try { return localStorage.getItem('toto_bot_' + bot + '_watch') === '1' } catch (_) { return false } }
  function paintWatch(w, bot) {
    var on = watchOn(bot)
    w.setAttribute('aria-pressed', String(on)); w.classList.toggle('on', on)
    w.title = on ? '👁 watch it work: ON. Any card ' + bot + ' touches opens and comes to the front. Press to turn off.' : '👁 watch it work: off. ' + bot + ' works without opening or unfolding a card. Press to watch.'
    w.setAttribute('aria-label', 'watch ' + bot + ' work: ' + (on ? 'on' : 'off'))
  }
  function mkWatch(bar) {
    try {
      if (!bar || bar._watchWired || !bar.classList || !bar.classList.contains('agent-bar')) return
      var head = bar.querySelector('.ab-head'), bot = bar.dataset && bar.dataset.agent
      if (!head || !bot) return
      bar._watchWired = true
      var w = document.createElement('button'); w.type = 'button'; w.className = 'ab-watch'; w.textContent = '👁'
      w.addEventListener('mousedown', function (e) { e.stopPropagation() })
      w.addEventListener('click', function (e) { e.stopPropagation(); var on = !watchOn(bot)
        if (window.ozSwitchFlip) window.ozSwitchFlip('watch', bot, on); else { try { localStorage.setItem('toto_bot_' + bot + '_watch', on ? '1' : '0') } catch (_) {} }
        paintWatch(w, bot) })
      
      
      w.dataset.bot = bot
      if (!window._ozWatchHeard) { window._ozWatchHeard = true
        window.addEventListener('oz-switch', function (ev) { var d = ev.detail; if (!d || d.kind !== 'watch') return
          document.querySelectorAll('.ab-watch').forEach(function (b) { if (b.dataset.bot === d.bot) paintWatch(b, d.bot) }) }) }
      var bless = head.querySelector('.ab-bless'), jewels = head.querySelector('.card-jewels')
      if (bless) head.insertBefore(w, bless); else if (jewels) head.insertBefore(w, jewels); else head.appendChild(w)
      paintWatch(w, bot)
    } catch (_) {}
  }
  
  function scan() { try { document.querySelectorAll('.agent-bar').forEach(function (b) { mkBless(b); mkWatch(b) }) } catch (_) {} }

  if (document.readyState !== 'loading') scan(); else document.addEventListener('DOMContentLoaded', scan)
  try { new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true }) } catch (_) {}
})()
