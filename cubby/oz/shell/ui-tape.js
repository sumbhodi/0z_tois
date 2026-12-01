
























;(function () {
  'use strict'
  
  
  
  if (window.OZ_DEVTOOLS !== '1') { window.OZ_TAPE = { off: true, dump: function () { return [] } }; return }
  var TAPE = [], MAX = 400, timer = null
  var LANE = [], LMAX = 200, ltimer = null

  function desk() {
    try {
      
      
      
      
      return { cards: [].slice.call(document.querySelectorAll('.card[data-card]')).map(function (c) { return c.dataset.card }),
        bars: [].slice.call(document.querySelectorAll('.agent-bar[data-agent]')).map(function (b) { return b.dataset.agent }),
        
        
        
        rows: [].slice.call(document.querySelectorAll('.subbar-row[data-drawer]')).map(function (r) {
          return r.dataset.drawer + '=' + [].slice.call(r.querySelectorAll('.tb-btn[data-card]'))
            .map(function (b) { return b.dataset.card }).join(',')
        }),
        suites: (window.OZ_SUITE_STATE ? window.OZ_SUITE_STATE() : []).map(function (x) {
          return x.id + (x.intent ? '+I' : '-I') + (x.real ? '+R' : '-R') + (x.live.length ? '(' + x.live.join(',') + ')' : '')
        }) }
    } catch (e) { return { err: String(e && e.message) } }
  }
  function push(row) {
    row.at = new Date().toLocaleTimeString()
    TAPE.push(row); if (TAPE.length > MAX) TAPE.shift()
    if (timer) return
    timer = setTimeout(function () {
      timer = null
      try {
        var c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
        c && c.invoke && c.invoke('sandbox_write', {
          name: 'port/ui-tape.jsonl',
          content: TAPE.map(function (r) { return JSON.stringify(r) }).join('\n') + '\n',
        })
      } catch (_) {}
    }, 120)   
  }

  
  
  
  
  
  
  
  
  
  
  
  
  function lpush(row) {
    row.at = new Date().toLocaleTimeString()
    LANE.push(row); if (LANE.length > LMAX) LANE.shift()
    if (ltimer) return
    ltimer = setTimeout(function () {
      ltimer = null
      try {
        var c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
        c && c.invoke && c.invoke('sandbox_write', {
          name: 'port/bot-tape.jsonl',
          content: LANE.map(function (r) { return JSON.stringify(r) }).join('\n') + '\n',
        })
      } catch (_) {}
    }, 150)
  }
  
  
  
  
  
  
  function tapTheLane () {
    try {
      var core = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
      if (!core || typeof core.invoke !== 'function' || core.invoke.__taped) return
      var orig = core.invoke.bind(core)
      var wrapped = function (cmd, args) {
        try {
          if (cmd === 'sandbox_write' && args && /^port\/last-/.test(String(args.name || ''))) {
            var body = String(args.content == null ? '' : args.content)
            lpush({ phase: String(args.name).replace(/^port\/last-|\.txt$/g, ''),
                    chars: body.length,
                    text: body.length > 3000 ? body.slice(0, 3000) + '\n…[' + (body.length - 3000) + ' more]' : body })
          }
        } catch (_) {}
        return orig(cmd, args)
      }
      wrapped.__taped = true
      core.invoke = wrapped
    } catch (_) {}
  }
  tapTheLane()                                                              
  window.addEventListener('load', function () { tapTheLane(); setTimeout(tapTheLane, 400) })   

  
  document.addEventListener('click', function (e) {
    try {
      var b = e.target && e.target.closest && e.target.closest('button, .tb-btn, .tb-suite, .tb-trigger')
      if (!b) return
      push({ t: 'click',
        cls: b.className || '',
        card: (b.dataset && b.dataset.card) || '',
        trigger: (b.dataset && b.dataset.trigger) || '',
        suite: (b._suite && b._suite.id) || '',
        title: (b.title || '').slice(0, 60),
        before: desk() })
    } catch (_) {}
  }, true)

  
  function wrap(name) {
    var orig = window[name]
    if (typeof orig !== 'function' || orig.__taped) return
    var w = function () {
      var args = [].slice.call(arguments)
      var before = desk(), out, threw = null
      try { out = orig.apply(this, args) } catch (err) { threw = String((err && err.message) || err) }
      push({ t: name,
        args: args.map(function (a) { return (a && typeof a === 'object') ? (a.id || '[obj]') : a }),
        ret: (out && typeof out === 'object') ? '[obj]' : out,
        threw: threw,
        before: before, after: desk() })
      if (threw) throw new Error(threw)
      return out
    }
    w.__taped = true
    window[name] = w
  }
  function arm() { ['toggleCard', 'toggleAgent', 'toggleSuite', 'markActive'].forEach(wrap) }
  window.addEventListener('load', function () { setTimeout(arm, 400) })   

  window.OZ_TAPE = {
    lane: function () { return LANE },
    dump: function () { return TAPE },
    clear: function () { TAPE = []; push({ t: 'mark', note: 'tape cleared' }); return 'cleared' },
    mark: function (note) { push({ t: 'mark', note: String(note || '') }); return 'marked' },
    arm: arm,
  }
})()
