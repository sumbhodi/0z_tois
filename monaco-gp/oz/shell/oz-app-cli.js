























































































;(function () {
  'use strict'

  
  

  function argv(line) {
    var out = [], re = /"([^"]*)"|'([^']*)'|(\S+)/g, m
    while ((m = re.exec(String(line || '')))) {
      out.push(m[1] != null ? m[1] : m[2] != null ? m[2] : m[3])
    }
    return out
  }

  
  

  function parse(tokens) {
    var pos = [], flags = {}
    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i]
      if (t.slice(0, 2) === '--') {
        var k = t.slice(2)
        var next = tokens[i + 1]
        flags[k] = (next != null && next.slice(0, 2) !== '--') ? tokens[++i] : true
      } else {
        pos.push(t)
      }
    }
    return { _: pos, flags: flags }
  }

  

  function flag(a, key) {
    var v = a.flags[key]
    return (v != null && v !== true) ? String(v) : ''
  }

  

  var progs = {}   

  function makeApp(spec) {
    progs[spec.name] = spec
    return spec.name
  }

  function has(line) {
    return !!progs[argv(line)[0]]
  }

  
  
  
  
  
  function splitHeredoc(line) {
    var s = String(line == null ? '' : line)
    var nl = s.indexOf('\n')
    if (nl === -1) return { header: s, body: null }
    var first = s.slice(0, nl)
    var m = first.match(/<<-?\s*(?:'([A-Za-z_]\w*)'|"([A-Za-z_]\w*)"|([A-Za-z_]\w*))/)
    if (!m) return { header: s, body: null }
    var marker = m[1] || m[2] || m[3]
    var header = first.replace(/<<-?\s*(?:'[A-Za-z_]\w*'|"[A-Za-z_]\w*"|[A-Za-z_]\w*)\s*/, '').replace(/\s+$/, '')
    var rest = s.slice(nl + 1).split('\n'), body = []
    for (var i = 0; i < rest.length; i++) { if (rest[i].trim() === marker) break; body.push(rest[i]) }
    return { header: header, body: body.join('\n') }
  }

  function help(prog) {
    return prog.name + ' — ' + (prog.blurb || '') + '\n  subcommands: ' + Object.keys(prog.subs).join(' · ')
  }

  function run(line) {
    var hd = splitHeredoc(line)                      
    var t = argv(hd.header), prog = progs[t[0]]
    if (!prog) return t[0] + ': unknown oz command'
    var sub = t[1], entry = prog.subs[sub]
    if (!sub || sub === 'help' || !entry) return help(prog)
    var a = parse(t.slice(2))
    if (hd.body != null) { a.flags.content = hd.body; a._.push(hd.body) }   
    try {
      var out = entry(a)
      return String(out == null ? '' : out)
    } catch (e) {
      return prog.name + ' ' + sub + ': ' + ((e && e.message) || e)
    }
  }

  
  

  function klassOf(line) {
    return argv(line)[1] === 'read' ? 'read' : 'write'
  }

  

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  var CAP_LANES = { ozfile: 'file', ozforge: 'forge' }
  function owners() {
    var m = {}, D = window.AGENT_DATA || {}, k
    for (k in CAP_LANES) m[k] = (window.REG && window.REG.withCap) ? window.REG.withCap(CAP_LANES[k]) : []
    m.ozimage = []
    Object.keys(D).forEach(function (id) {
      ((D[id] && D[id].cli) || []).forEach(function (lane) { (m[lane] = m[lane] || []).push(id) })
    })
    return m
  }
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  

  function clues(botId) {
    var keys = Object.keys(progs)
    var OWNERS = owners()   
    if (botId) keys = keys.filter(function (n) { var o = OWNERS[n]; return !o || o.indexOf(botId) > -1 })
    if (botId && window.WS_BURNED) keys = keys.filter(function (n) { return !window.WS_BURNED.is(botId, n) })   
    var body = keys.map(function (n) { return progs[n].clue }).filter(Boolean).join('\n\n')
    if (!body) return ''
    
    
    return 'To run an app command, write it in a ```sh code block — it runs IN THE APP (not the shell), so it ' +
      'works even in the web build with no CLI. these are your app-DATA commands:\n\n' + body
  }

  window.OZ_APP_CLI = {
    makeApp: makeApp, run: run, has: has, klassOf: klassOf, clues: clues,
    argv: argv, parse: parse, flag: flag, names: function () { return Object.keys(progs) }
  }

  
  
  
  

  function wireOzCli() {
    var CLI = window.OZ_CLI
    if (!CLI) return false
    if (CLI._appWired) return true
    var origClassify = CLI.classify, origRun = CLI.run
    CLI.classify = function (cmd) { return has(cmd) ? klassOf(cmd) : origClassify.call(CLI, cmd) }
    CLI.run = function (cmd, opts) {
      if (!has(cmd)) return origRun.call(CLI, cmd, opts)
      return Promise.resolve({ cmd: cmd, klass: klassOf(cmd), ran: true, exit: 0, stdout: run(cmd), stderr: '', blocked: false, refusedByHuman: false, app: true })
    }
    CLI._appWired = true
    return true
  }

  if (!wireOzCli() && typeof setInterval !== 'undefined') {
    var wait = setInterval(function () { if (wireOzCli()) clearInterval(wait) }, 300)
  }

})()
