




































































































(function () {
  'use strict'
  if (window.OZ_CLI) return

  
  var config = {
    sandboxDir: '~/Documents/0z/monaco-gp/sandbox',
    autoRun: false,          
    maxPerReply: 20,         
    killSwitch: false,       
    agentId: null,           
    
    
    
    denylist: [
      /\brm\s+(-[a-z]*\s+)*-[a-z]*r[a-z]*f|\brm\s+(-[a-z]*\s+)*-[a-z]*f[a-z]*r/i, 
      /\brm\s+(-[a-z]*\s+)*-[a-z]*r[a-z]*\s+(\/|~|\$\{?HOME)/i,                    
      /\bsudo\b/i, /\bdoas\b/i,                                                    
      /\bdd\b[^|]*\bof=/i,                                                         
      /\bmkfs\b/i, /\bfdisk\b/i, /\bnewfs\b/i,                                     
      /:\s*\(\s*\)\s*\{.*\}\s*;?\s*:/,                                             
      /\|\s*(sudo\s+)?(sh|bash|zsh|fish|python[0-9.]*|node|perl|ruby)\b/i,         
      /\b(curl|wget|fetch)\b[^|]*\|\s*\w/i,                                        
      />\s*\/dev\/(?!null\b)/i,                                                    
      /\bchmod\b\s+(-[a-zR]+\s+)*[0-7]*\s*\/(?!.*totoII\/sandbox)/i,               
      /\bchown\b\s+.*\s+\/(?!.*totoII\/sandbox)/i,                                 
      /\bkill\s+-9\s+1\b/i, /\bkillall\b/i,                                        
      /\b(shutdown|reboot|halt|poweroff)\b/i,                                      
      /\bgit\s+push\b.*(--force\b|-f\b|--mirror\b)/i,                              
      /\bgit\s+.*--hard\b/i,                                                       
      /\beval\b/i, /\bexec\b/i,                                                    
      
      /\bfind\b[\s\S]*\s-(delete|exec|execdir|ok|okdir|fprint|fprintf)\b/i
      
      
    ],
    readAllowlist: [
      'ls', 'cat', 'pwd', 'echo', 'head', 'tail', 'grep', 'egrep', 'fgrep',
      'find', 'wc', 'file', 'stat', 'which', 'date', 'env', 'sort', 'uniq',
      'diff', 'tree', 'du', 'df'
    ],
    gitReadSubs: ['status', 'log', 'diff', 'show', 'branch', 'remote', 'blame'],
    writeAllowlist: ['mkdir', 'touch', 'mv', 'cp', 'tee', 'rmdir', 'ln'],
    gitWriteSubs: ['add', 'commit', 'init', 'checkout', 'switch', 'stash', 'mv', 'rm']
  }

  
  function killed() {
    if (config.killSwitch) return true
    try {
      if (window.WS_BURNED && config.agentId && window.WS_BURNED.is(config.agentId, 'run_cli')) return true
    } catch (_) {}
    return false
  }

  function firstToken(cmd) {
    var m = String(cmd).trim().match(/^([^\s]+)/)
    return m ? m[1] : ''
  }

  
  
  
  
  function normalize(cmd) {
    var s = String(cmd)
    s = s.replace(/\$\{IFS\}/g, ' ').replace(/\$IFS\b/g, ' ')  
    s = s.replace(/\$\{(\w+)\}/g, '$$$1')                       
    return s
  }

  
  function hasSubstitution(cmd) {
    return /\$\(|`|<\(|>\(/.test(String(cmd))                    
  }
  
  function hasExpansion(cmd) {
    var s = String(cmd)
    if (hasSubstitution(s)) return true
    if (/\$\{[^}]*\}/.test(s)) return true                       
    if (/\$'/.test(s)) return true                               
    if (/\$[A-Za-z_]\w*/.test(s)) return true                    
    return false
  }

  function stripQuotes(s) {
    return String(s).replace(/'([^']*)'/g, ' $1 ').replace(/"([^"]*)"/g, ' $1 ')
  }

  
  function targetEscapes(tok) {
    if (!tok) return false
    var t = String(tok).replace(/^['"]+|['"]+$/g, '')
    if (t === '/dev/null' || /^\/dev\/null(\/|$)/.test(t)) return false
    if (/^\//.test(t)) return true                              
    if (/^~($|\/)/.test(t)) return true                        
    if (/\.\.(\/|$)/.test(t)) return true                      
    if (/^\$\{?HOME\b/.test(t)) return true                     
    if (/^-C\//.test(t)) return true                            
    return false
  }

  
  
  
  
  function escapesSandbox(cmd) {
    var raw = normalize(cmd)
    var s = stripQuotes(raw)
    var m

    
    var redir = /(?:^|[^\d\w&])[<>]{1,2}\s*([^\s;&|)]+)/g
    while ((m = redir.exec(s)) !== null) {
      if (targetEscapes(m[1])) return true
    }
    
    if (/\$\{?HOME\b/.test(raw)) return true
    
    
    
    
    
    
    
    if (/(^|[^\w.])\.\.(\/|\s|$|'|")/.test(s)) {
      var cdm = /^\s*cd\s+([^\s;&|]+)\s*(?:&&|;)/.exec(s), cds = (s.match(/(^|[;&|]\s*)cd\s/g) || []).length
      var depth = (cdm && cds === 1 && !/^[\/~$]/.test(cdm[1]) && !/(^|\/)\.\.(\/|$)/.test(cdm[1])) ? cdm[1].replace(/\/+$/, '').split('/').filter(function (x) { return x && x !== '.' }).length : 0
      var worst = 0, up = /(?:^|[^\w.])((?:\.\.(?:\/|(?=[\s'"]|$)))+)/g, um
      while ((um = up.exec(s)) !== null) worst = Math.max(worst, (um[1].match(/\.\./g) || []).length)
      if (!depth || worst > depth) return true
    }
    
    if (/(^|[^\w.\-])~($|\/)/.test(s)) return true
    
    
    var absScan = /(^|[^\w.\-])(\/(?!dev\/null(\/|\s|$|'|"))[^\s;&|)'"<>]*)/g
    if (absScan.test(s)) return true
    
    if (/(^|\s)-{1,2}[A-Za-z][\w-]*=?\/(?!dev\/null(\/|\s|$))/.test(s)) return true

    return false
  }

  
  
  
  
  function heredocMarker(line) {
    var m = String(line).match(/<<-?\s*(?:'([A-Za-z_]\w*)'|"([A-Za-z_]\w*)"|([A-Za-z_]\w*))/)
    return m ? (m[1] || m[2] || m[3]) : null
  }
  function joinHeredoc(lines, startIdx, marker) {
    var buf = lines[startIdx].replace(/\r$/, ''), i = startIdx
    while (i + 1 < lines.length) {
      i++
      var ln = lines[i].replace(/\r$/, '')
      buf += '\n' + ln
      if (ln.trim() === marker) break
    }
    return { cmd: buf, next: i }
  }
  function stripHeredocBody(cmd) {
    var s = String(cmd)
    if (s.indexOf('<<') === -1) return s
    var lines = s.split('\n'), out = [], i = 0
    while (i < lines.length) {
      out.push(lines[i])
      var mk = heredocMarker(lines[i])
      if (mk) { i++; while (i < lines.length && lines[i].trim() !== mk) i++; if (i < lines.length) out.push(lines[i]) }
      i++
    }
    return out.join('\n')
  }

  
  function classify(cmd, inChain) {   
    var s = String(cmd).trim()
    if (!s) return 'read'
    
    
    
    try { if (window.OZ_APP_CLI && window.OZ_APP_CLI.has(s) && window.OZ_APP_CLI.klassOf) return window.OZ_APP_CLI.klassOf(s) } catch (_) {}
    
    var scan = stripHeredocBody(s)
    var norm = normalize(scan)

    
    for (var i = 0; i < config.denylist.length; i++) {
      if (config.denylist[i].test(scan) || config.denylist[i].test(norm)) return 'denied'
    }
    
    if (hasSubstitution(scan)) return 'denied'
    
    
    if (!inChain && escapesSandbox(scan)) return 'denied'

    
    var expanded = hasExpansion(scan)

    
    
    
    
    
    if (/&&|;|\|/.test(norm)) {
      var segs = norm.split(/&&|\|\||;|\|/).map(function (g) { return g.trim() }).filter(Boolean)
      if (segs.length > 1) {
        var RANK = { read: 0, write: 1, sharp: 2, denied: 3 }, worst = 'read'
        segs.forEach(function (g, k) {
          var c = (k === 0 && /^cd\s+[^\s]+$/.test(g)) || /^(javac|java)\s+(-version|--version)(\s+2>&1)?$/.test(g) ? 'read' : classify(g, true)
          if ((RANK[c] || 0) > RANK[worst]) worst = c
        })
        return worst === 'read' && expanded ? 'sharp' : worst
      }
    }

    var tok = firstToken(norm)

    
    if (tok === 'git') {
      var sub = (norm.match(/^git\s+([^\s]+)/) || [])[1]
      if (sub && config.gitReadSubs.indexOf(sub) !== -1) return expanded ? 'sharp' : 'read'
      if (sub && config.gitWriteSubs.indexOf(sub) !== -1) return 'write'
      return 'sharp'
    }
    if (tok === 'node' && /\s--check\b/.test(norm)) return expanded ? 'sharp' : 'read'
    if (config.readAllowlist.indexOf(tok) !== -1) {
      
      if (/(^|[^>])>>?\s*[^>|&\s]/.test(norm)) return 'write'
      return expanded ? 'sharp' : 'read'
    }

    
    if (config.writeAllowlist.indexOf(tok) !== -1) return 'write'
    if (/>>?\s*[^>|&\s]/.test(norm)) return 'write'

    
    return 'sharp'
  }

  
  
  function joinContinuations(lines, startIdx) {
    var buf = lines[startIdx].replace(/\r$/, '')
    var i = startIdx
    while (/\\\s*$/.test(buf) && i + 1 < lines.length) {
      buf = buf.replace(/\\\s*$/, ' ')
      i++
      buf += lines[i].replace(/\r$/, '')
    }
    return { cmd: buf, next: i }
  }

  function plan(text) {
    var out = []
    var seen = 0
    var src = String(text || '')

    var fence = /```(?:sh|bash|console|shell)\s*\n([\s\S]*?)```/gi
    var fm
    while ((fm = fence.exec(src)) !== null) {
      var lines = fm[1].split('\n')
      for (var i = 0; i < lines.length; i++) {
        var rawLine = lines[i].replace(/\r$/, '')
        var probe = rawLine.trim()
        if (!probe) continue
        if (probe[0] === '#') continue
        if (/^[>+]\s+/.test(probe) && !/\\\s*$/.test(rawLine)) continue  

        
        
        var hmark = heredocMarker(rawLine)
        if (hmark) {
          var hj = joinHeredoc(lines, i, hmark)
          i = hj.next
          var hcmd = hj.cmd.trim()
          if (hcmd) { if (seen >= config.maxPerReply) break; out.push({ cmd: hcmd, source: 'fence', klass: classify(hcmd) }); seen++ }
          continue
        }

        var joined = joinContinuations(lines, i)
        i = joined.next
        var line = joined.cmd.trim()
        if (/^\$\s+/.test(line)) line = line.replace(/^\$\s+/, '')
        if (!line) continue
        if (seen >= config.maxPerReply) break
        out.push({ cmd: line, source: 'fence', klass: classify(line) })
        seen++
      }
      if (seen >= config.maxPerReply) break
    }

    var noFences = src.replace(/```[\s\S]*?```/g, '')
    var ilines = noFences.split('\n')
    for (var j = 0; j < ilines.length; j++) {
      var ilRaw = ilines[j].replace(/\r$/, '')
      var m = ilRaw.match(/^\s*\$\s+(.+)$/)
      if (!m) continue
      var jj = j, acc = m[1]
      while (/\\\s*$/.test(acc) && jj + 1 < ilines.length) {
        acc = acc.replace(/\\\s*$/, ' ')
        jj++
        acc += ilines[jj].replace(/\r$/, '')
      }
      j = jj
      var c = acc.trim()
      if (!c) continue
      if (seen >= config.maxPerReply) break
      out.push({ cmd: c, source: 'inline', klass: classify(c) })
      seen++
    }

    return out
  }

  
  
  
  
  
  
  var executor = function dryRun(cmd) {
    return { cmd: cmd, stdout: '(dry-run)', stderr: '', exit: 0, dryRun: true }
  }
  var executorIsReal = false
  function setExecutor(fn, meta) {
    if (typeof fn !== 'function') return false
    meta = meta || {}
    if (meta.dryRun === true) { executor = fn; executorIsReal = false; return true }
    if (!meta.rustGuard) {
      log('REFUSED setExecutor: real executor requires { rustGuard:true } (bolts.rs run_cli w/ is_denied+canonicalize). staying dry-run.')
      return false
    }
    executor = fn; executorIsReal = true
    log('installed REAL executor (rustGuard asserted)')
    return true
  }

  
  
  
  
  
  function confirmHuman(cmd, klass) {
    try {
      if (window.OZ_HIL && window.OZ_HIL.ask) {
        var who = (typeof window.OZ_ACTOR === 'string' && window.OZ_ACTOR) || 'toto'
        return new Promise(function (resolve) {
          
          
          
          window.OZ_HIL.ask(who, {
            label: inWords(cmd, klass), cmd: cmd, irreversible: klass === 'sharp',
            run: function () { resolve(true) }, deny: function () { resolve(false) },
          })
        })
      }
    } catch (_) {}
    var msg = 'super-super-are-you-sure? oz wants to run a ' + klass.toUpperCase() +
      ' command in ' + config.sandboxDir + ':\n\n    ' + cmd + '\n\nRun it?'
    try {
      if (typeof window.ozConfirm === 'function') return window.ozConfirm(msg)
    } catch (_) {}
    return false 
  }

  
  
  
  
  
  
  function run(cmd, opts) {
    opts = opts || {}
    var klass = opts.klass || classify(cmd)
    var rec = { cmd: cmd, klass: klass, ran: false, exit: null, stdout: '', blocked: false, refusedByHuman: false }

    if (killed()) {
      rec.blocked = true; rec.reason = 'killSwitch'
      log('BLOCK (killSwitch): ' + cmd)
      return Promise.resolve(rec)
    }
    if (klass === 'denied') {
      rec.blocked = true; rec.reason = 'denied'
      log('BLOCK (denied): ' + cmd)
      return Promise.resolve(rec)
    }

    var boundConfirm = (opts.confirmed === true && opts.confirmedCmd === cmd)

    var needsHuman
    if (klass === 'read') {
      
      
      var plainRead = !/[|;&<>]|&&|\|\|/.test(String(cmd))
      needsHuman = !(config.autoRun && plainRead)
    } else {
      needsHuman = true 
    }
    if (boundConfirm) { needsHuman = false; rec.confirmedBypass = true; log('CONFIRMED-BYPASS (bound): ' + cmd) }

    var gate = needsHuman ? Promise.resolve(confirmHuman(cmd, klass)) : Promise.resolve(true)

    return gate.then(function (ok) {
      if (!ok) {
        rec.refusedByHuman = true
        log('REFUSED by human: ' + cmd)
        return rec
      }
      return Promise.resolve(executor(cmd, { sandboxDir: config.sandboxDir, klass: klass })).then(function (res) {
        res = res || {}
        rec.ran = true
        rec.exit = (typeof res.exit === 'number') ? res.exit : 0
        rec.stdout = res.stdout || ''
        rec.stderr = res.stderr || ''
        if (res.dryRun) rec.dryRun = true
        log('RAN (exit ' + rec.exit + '): ' + cmd)
        return rec
      }, function (err) {
        rec.ran = true; rec.exit = -1; rec.stderr = String(err && err.message || err)
        log('ERROR: ' + cmd + ' → ' + rec.stderr)
        return rec
      })
    })
  }

  
  
  
  function proposeFromReply(text, opts) {
    opts = opts || {}
    var approvals = opts.approvals || {}
    var steps = plan(text)
    var commands = []
    var chain = Promise.resolve()
    steps.forEach(function (step) {
      chain = chain.then(function () {
        var runOpts = { klass: step.klass }
        if (approvals[step.cmd] === true) { runOpts.confirmed = true; runOpts.confirmedCmd = step.cmd }
        return run(step.cmd, runOpts).then(function (rec) { commands.push(rec) })
      })
    })
    return chain.then(function () { return { commands: commands } })
  }

  
  
  
  
  
  function inWords(cmd, klass) {
    var line = stripHeredocBody(String(cmd || '')).trim().split('\n')[0]
    var cut = /\s*(?:&&|\|\||;|\|)\s*/.exec(line), head = cut ? line.slice(0, cut.index) : line   
    var w = head.split(/\s+/).filter(Boolean), v = (w[0] || '').replace(/^.*\//, '')
    var plain = w.slice(1).filter(function (x) { return !/^[-<>|&;]/.test(x) && x !== 'EOF' && !/^['"]?EOF['"]?$/.test(x) })
    var obj = plain.length ? plain[plain.length - 1].replace(/^['"]|['"]$/g, '') : ''
    var redir = /(?:^|\s)>>?\s*(\S+)/.exec(head), to = redir ? redir[1].replace(/^['"]|['"]$/g, '') : ''
    var say = {
      cat: to ? 'write the file ' + to : 'show ' + (obj || 'a file'), tee: 'write the file ' + (obj || to),
      echo: to ? 'write a line into ' + to : 'print a line', printf: to ? 'write into ' + to : 'print a line',
      sed: /\s-i\b/.test(head) ? 'edit ' + (obj || 'a file') + ' in place' : 'show part of ' + (obj || 'a file'),
      rm: 'delete ' + (obj || 'a file'), rmdir: 'delete the folder ' + obj, mv: 'move or rename ' + (plain[0] || '') + (plain[1] ? ' to ' + plain[1] : ''),
      cp: 'copy ' + (plain[0] || '') + (plain[1] ? ' to ' + plain[1] : ''), mkdir: 'make the folder ' + obj, touch: 'make the empty file ' + obj,
      ls: 'list ' + (obj || 'the folder'), grep: 'search ' + (obj || 'the files'), find: 'find files', wc: 'count ' + (obj || 'lines'),
      head: 'show the top of ' + obj, tail: 'show the end of ' + obj, chmod: 'change who can run ' + obj, cd: 'go into ' + obj,
      javac: 'compile ' + (obj || 'the Java'), java: 'run ' + (obj || 'the Java program'), node: 'run ' + (obj || 'a script'), python3: 'run ' + (obj || 'a script'),
      git: 'git ' + (w[1] || ''), npm: 'npm ' + (w[1] || ''), curl: 'fetch ' + (obj || 'a web address'),
    }[v]
    if (!say && /^oz\w+$/.test(v)) say = 'use the ' + v.slice(2) + ' app' + (w[1] ? ': ' + w[1] : '')
    if (!say) say = 'run ' + (v || 'a command')
    var chain = cut ? ' (and more, chained)' : ''
    var tier = klass === 'sharp' ? ' · no undo' : klass === 'write' ? ' · changes files' : ''
    return say.replace(/\s+$/, '') + chain + tier
  }

  
  function transcriptToContext(t) {
    if (!t || !t.commands) return ''
    var lines = ['[cli-harness results]']
    t.commands.forEach(function (c) {
      var status = c.blocked ? ('BLOCKED(' + (c.reason || 'denied') + ')')
        : c.refusedByHuman ? 'REFUSED(human)'
          : c.ran ? ('exit=' + c.exit) : 'skipped'
      lines.push('$ ' + c.cmd + '  → ' + status)
      if (c.ran && c.stdout) lines.push(String(c.stdout).slice(0, 4000))
      if (c.ran && c.stderr) lines.push('(stderr) ' + String(c.stderr).slice(0, 1000))
    })
    return lines.join('\n')
  }

  function log(m) {
    try {
      window.OZ_CLI._log.push({ t: Date.now(), m: m })
      if (window.OZ_CLI._log.length > 500) window.OZ_CLI._log.shift()
    } catch (_) {}
    try { if (window.OZ_CLI.config.verbose) console.log('[OZ_CLI] ' + m) } catch (_) {}
  }

  
  window.OZ_CLI = {
    config: config,
    classify: classify,
    plan: plan,
    proposeFromReply: proposeFromReply,
    run: run,
    setExecutor: setExecutor,
    transcriptToContext: transcriptToContext,
    inWords: inWords,                  
    _log: [],
    _escapesSandbox: escapesSandbox,   
    _normalize: normalize,             
    _isReal: function () { return executorIsReal }
  }
})()


if (typeof module !== 'undefined' && module.exports) {
  if (typeof window === 'undefined') { global.window = {} }
  module.exports = { install: function () { return window.OZ_CLI } }
}