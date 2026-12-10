










































































(function () {
  'use strict'

  var config = {
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    enabledBots: Object.keys(window.AGENT_DATA || {})
      .filter(id => { const a = window.AGENT_DATA[id]; return a && Array.isArray(a.nav) && a.nav.length > 0 })
      ,   
    
    shellBots: (window.REG && window.REG.withCap) ? window.REG.withCap('shell') : [],   
    maxHops: 3,                            
    showReads: true,
    autoFeed: false                        
  }
  
  
  window.OZ_CLIOZ_SYSTEM =
    'You have a shell — write commands in a ```sh code block; they run sandboxed in ~/Documents/0z/monaco-gp/sandbox.\n' +
    'FILES (on disk): read = `cat -n path` · list = `ls -la` · search = `grep -n "text" path` · ' +
    'create/overwrite = `cat > path <<\'EOF\'` … `EOF` · quick edit = `sed -i \'\' \'s/old/new/\' path`.\n' +
    'For APP DATA (not files), use any `oz*` app commands listed below.\n' +
    'Read-only commands run on request; writes / risky commands need the human\'s OK first. ' +
    'After the commands run, read the results that come back and continue.\n' +
    '(You also still have your regular JSON tools — use whichever fits; the shell is the general path.)'

  var hops = {}                            
  var realExec = false                     

  function enabled(id) { return config.enabledBots.indexOf(id) > -1 }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') }
  function barKey(bar, id) { try { return (id || '') + ':' + ((bar && bar.dataset && bar.dataset.agent) || '') } catch (_) { return id || 'x' } }
  function log() { try { console.log.apply(console, ['[clioz]'].concat([].slice.call(arguments))) } catch (_) {} }

  
  function wrapRunTurn() {
    if (!window.runTurn || window.runTurn._clioz) return false
    var orig = window.runTurn
    var wrapped = function (bar, id, text, opts) {
      
      
      
      
      
      try { if (!(opts && opts.clioz)) hops[barKey(bar, id)] = 0 } catch (_) {}
      var p = orig(bar, id, text, opts)
      if (p && p.then) p.then(function (res) {
        try { if (res && res.text && !res.error && enabled(id) && window.OZ_CLI) onReply(bar, id, res.text) } catch (e) { log('onReply failed', e) }
      }, function () {})
      return p
    }
    for (var k in orig) { if (Object.prototype.hasOwnProperty.call(orig, k)) { try { wrapped[k] = orig[k] } catch (_) {} } }
    wrapped._clioz = true
    window.runTurn = wrapped
    return true
  }

  
  
  
  
  
  
  function onReply(bar, id, text) {
    var planned = window.OZ_CLI.plan(text)
    if (!planned || !planned.length) return
    uiFor(bar, id, true)   
    var perm = window.OZ_PERM
    var granted = function (p) { return p.klass !== 'denied' && (!perm || perm.grants(id, p.klass)) }
    var transcript = [], feedTimer = null

    function scheduleFeed() {   
      if (feedTimer) clearTimeout(feedTimer)
      
      
      
      feedTimer = setTimeout(function () { var batch = transcript.splice(0); if (batch.some(function (t) { return !t.waiting })) feedBack(bar, id, batch) }, 700)
    }

    function runOne(p) {
      return Promise.resolve(window.OZ_CLI.run(p.cmd, { klass: p.klass, confirmed: true, confirmedCmd: p.cmd })).then(function (rec) {
        var line = rec && rec.blocked ? '⛔ ' + (rec.reason || 'blocked')
          : rec && rec.refusedByHuman ? '↩ declined'
          : (rec && (rec.stdout || '(no output)')) + (rec && rec.dryRun ? ' · dry-run' : '')
        resultBar(bar, id, p.cmd, line)
        var entry = { cmd: p.cmd, klass: p.klass, line: line }
        
        
        try { var ot = window.OZ_LANE && window.OZ_LANE.offTrack(p.cmd, rec); if (ot && ot.offTrack) entry.coach = ot.advice } catch (_) {}
        transcript.push(entry); scheduleFeed()
      }, function (err) { log('run failed', err) })
    }

    planned.forEach(function (p) {
      if (p.klass === 'denied') { resultBar(bar, id, p.cmd, '⛔ blocked — denylist / sandbox escape'); transcript.push({ cmd: p.cmd, klass: 'denied', line: '⛔ blocked' }); scheduleFeed(); return }
      
      
      var lint = null; try { lint = window.OZ_LANE && window.OZ_LANE.lintCli(p.cmd) } catch (_) {}
      if (lint && !lint.ok) {
        resultBar(bar, id, p.cmd, '🧭 held — ' + (lint.issues[0] || 'off track') + (lint.tryLane ? ' · try the ' + lint.tryLane.toUpperCase() + ' lane' : ''))
        transcript.push({ cmd: p.cmd, klass: p.klass, line: '(held — not run)', coach: lint.advice }); scheduleFeed(); return
      }
      
      
      
      
      
      
      
      
      
      
      var irrev = irreversible(p.cmd)
      if (granted(p) && !irrev) { runOne(p); return }                                  
      if (!window.OZ_HIL) return
      var words = window.OZ_CLI.inWords ? window.OZ_CLI.inWords(p.cmd, p.klass) : p.cmd
      window.OZ_HIL.ask(id, { label: words, cmd: p.cmd, irreversible: irrev, run: function () { runOne(p) },
                             deny: function () { resultBar(bar, id, p.cmd, '↩ declined'); transcript.push({ cmd: p.cmd, klass: p.klass, line: '↩ declined by the human (red button) — not run' }); scheduleFeed() } })
      var who = (window.AGENT_DATA && window.AGENT_DATA[id] && window.AGENT_DATA[id].name) || id
      
      var why = /no undo$/.test(words) ? '' : irrev ? ' · no undo' : ' (above your dial: ' + ((window.OZ_PERM && window.OZ_PERM.label) ? window.OZ_PERM.label(window.OZ_PERM.tier(id)) : '?') + ')'
      try { var ui = uiFor(bar, id); if (ui) ui.note('🟢 ' + who + ' is waiting on your green button to ' + words + why, 'out') } catch (_) {}
      transcript.push({ cmd: p.cmd, klass: p.klass, line: '(waiting on the human\'s green button — NOT run yet; carry on with the rest, it will come back when pressed)', waiting: true }); scheduleFeed()
    })
  }

  function streamOf(bar) {
    try { return bar.querySelector('.msg-stream') || bar.querySelector('.convo') || bar } catch (_) { return bar }
  }

  function espOnFor(id) { try { return localStorage.getItem('toto_esp_' + id) === '1' } catch (_) { return false } }

  
  
  
  
  
  
  
  
  
  
  
  var uis = {}
  function uiFor(bar, id, fresh) {
    var k = barKey(bar, id)
    if (!fresh && uis[k]) return uis[k]
    var screen = null, stream = null
    try { screen = bar.querySelector('.convo-screen'); stream = bar.querySelector('.msg-stream') } catch (_) {}
    if (!screen || !stream || !window.chatUI) return (uis[k] = null)
    return (uis[k] = window.chatUI(screen, stream, id))
  }
  function resultBar(bar, id, cmd, line) {
    var ui = uiFor(bar, id)
    if (ui) { ui.note('🖥 $ ' + cmd + '\n' + String(line), 'ran'); return }
    
    var stream = null; try { stream = bar.querySelector('.convo-screen') } catch (_) {}
    if (!stream || !stream.appendChild) return
    var wrap = document.createElement('div'); wrap.className = 'msg msg-inj esp-bar cz-result'
    var head = document.createElement('button'); head.className = 'inj-head esp-head'
    var body = document.createElement('pre'); body.className = 'inj-body esp-body'; body.textContent = String(line); body.hidden = !espOnFor(id)
    var short = cmd.length > 48 ? cmd.slice(0, 46) + '…' : cmd
    var label = function () { head.textContent = '🖥 ' + short + (body.hidden ? '' : ' ▾') }
    head.addEventListener('click', function (e) { e.stopPropagation(); body.hidden = !body.hidden; label() })
    wrap._reLabel = label; label(); wrap.append(head, body)
    
    stream.insertBefore(wrap, stream.querySelector('.msg-stream'))
    try { var sc = bar.querySelector('.convo-screen'); if (sc) (window.ozFollow ? ozFollow(sc) : (sc.scrollTop = sc.scrollHeight)) } catch (_) {}
  }

  
  function feedBack(bar, id, transcript) {
    if (!transcript.length || !window.runTurn) return
    var key = barKey(bar, id)
    hops[key] = (hops[key] || 0) + 1
    if (hops[key] > config.maxHops) { log('maxHops reached for', key, '— not feeding back'); return }
    var body = '[clioz] ran:\n' + transcript.map(function (t) {
      var s = '$ ' + t.cmd + '\n' + t.line
      if (t.coach) s += '\n↪ ' + t.coach   
      return s
    }).join('\n')
    
    window.runTurn(bar, id, body, { echo: false, clioz: true })
  }

  
  
  
  
  
  
  var IRREV = /\b(push|commit|submit|publish|post|repost|send|tweet|comment|reply all|buy|pay|purchase|order|delete|remove|discard|archive|withdraw|report|decline|connect|confirm|check ?out|sign|agree|accept|unsubscribe|save|apply)\b/i
  function verbsOf(cmd) {
    var line = String(cmd || '').split('\n')[0]
    return line.split(/&&|\|\||;|\|/).map(function (g) {
      var w = g.trim().split(/\s+/).filter(Boolean), v = (w[0] || '').replace(/^.*\//, '')
      if (/^(rm|rmdir|unlink|shred)$/.test(v)) return 'delete'
      if (/^(git|npm|gh|yarn|pnpm|cargo)$/.test(v)) return v + ' ' + (w[1] || '')
      if (v === 'curl' && /\s-X\s*(POST|PUT|PATCH|DELETE)\b|\s(-d|--data\S*|-F|--form)\s/i.test(' ' + g + ' ')) return 'send'
      return v
    }).join(' ')
  }
  function irreversible(cmd) { return IRREV.test(verbsOf(cmd)) }

  
  
  function installExecutor() {
    try {
      if (!window.OZ_CLI || !window.OZ_CLI.setExecutor) return
      var core = window.__TAURI__ && window.__TAURI__.core
      if (!core || !core.invoke) return                 
      window.OZ_CLI.setExecutor(function (cmd) { return core.invoke('run_cli', { cmd: cmd }) }, { rustGuard: true })
      realExec = true
      log('real executor installed (rust run_cli, sandboxed)')
    } catch (e) { log('installExecutor failed', e) }
  }

  
  function boot() { installExecutor(); if (!wrapRunTurn()) setTimeout(boot, 400) }
  try {
    if (typeof document !== 'undefined' && document.addEventListener) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot()
    }
  } catch (_) {}

  window.OZ_CLIOZ = {
    config: config,
    onReply: onReply,                 
    feedBack: feedBack,
    hasShell: function () { return realExec },   
    _wrap: wrapRunTurn,
    _hops: function () { return hops }
  }
})()
