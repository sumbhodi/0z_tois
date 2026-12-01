













































































;(function () {
  'use strict'
  if (window.OZ_VERIFY) return

  
  
  function read(name) {
    try {
      var sb = window.SANDBOX || {}
      var k = String(name || '').replace(/^\.\//, '').replace(/^\/+/, '')
      var f = sb[k] || sb[k.replace(/^code\//, '')]   
      return (f && typeof f.data === 'string') ? f.data : null
    } catch (_) { return null }
  }

  
  
  
  function parses(src) {
    try { new Function(src); return true } catch (e) { return (e instanceof SyntaxError) ? false : true }
  }

  var FILE = '[\\w./-]+\\.(?:js|json|md|html|css|txt|jsonl)'

  
  
  
  function claims(text) {
    var t = String(text || ''), out = [], m, re
    re = new RegExp('(?:wrote|written|created|saved|added)\\s+(?:it\\s+)?(?:to\\s+)?[`\'"]?(' + FILE + ')', 'gi')
    while ((m = re.exec(t))) out.push({ kind: 'exists', file: m[1] })
    
    
    
    re = new RegExp('(' + FILE + ')[^\\n]{0,40}?(?:~|about |around |roughly )?\\b(\\d{1,6})\\+?\\s*(?:or so\\s*)?lines', 'gi')
    while ((m = re.exec(t))) out.push({ kind: 'lines', file: m[1], n: parseInt(m[2], 10) })
    re = new RegExp('(' + FILE + ')[^\\n]{0,60}?\\b(?:parses|compiles|no syntax errors|syntax[- ]clean)', 'gi')
    while ((m = re.exec(t))) out.push({ kind: 'parses', file: m[1] })
    
    
    
    
    
    
    
    if (/\b(?:show(?:ing|n)?|select(?:ed|ing)?|open(?:ed|ing)?|pull(?:ing|ed)?\s+(?:it\s+)?up|bring(?:ing)?\s+(?:it\s+)?up|here it is|on screen|in (?:the|your) (?:preview|card)|in binary complex)\b/i.test(t)) {
      re = new RegExp('([\\w][\\w .()\\-]{0,60}\\.(?:heic|heif|jpe?g|png|gif|webp|tiff?|bmp|svg|pdf|mov|mp4|m4a|wav|zip|csv|xlsx?|docx?|pages|numbers|key))', 'i')
      m = re.exec(t); if (m) out.push({ kind: 'shown', file: m[1].trim() })
    }
    
    var seen = {}
    return out.filter(function (c) { var k = c.kind + ':' + c.file; if (seen[k]) return false; seen[k] = 1; return true })
  }

  
  function check(list) {
    return (list || []).map(function (c) {
      
      
      if (c.kind === 'shown') {
        var w = null
        try { w = window.OZ_BC && window.OZ_BC.where && window.OZ_BC.where() } catch (_) {}
        if (!w) return Object.assign({ ok: true, actual: 'no card open to check' }, c)   
        var base = function (x) { return String(x || '').split('/').pop().toLowerCase() }
        var at = base(w.selected)
        return Object.assign({ ok: at === base(c.file), actual: at ? ('the card is showing ' + at) : ('the card is in ' + (w.cwd || '?') + ' with NOTHING selected') }, c)
      }
      var src = read(c.file)
      if (src == null) return Object.assign({ ok: false, actual: 'not on disk' }, c)
      if (c.kind === 'exists') return Object.assign({ ok: true, actual: src.split('\n').length + ' lines' }, c)
      if (c.kind === 'lines') {
        var n = src.split('\n').length
        
        return Object.assign({ ok: Math.abs(n - c.n) <= 2, actual: n + ' lines' }, c)
      }
      if (c.kind === 'parses') {
        if (!/\.js$/i.test(c.file)) return Object.assign({ ok: true, actual: 'not js — skipped' }, c)
        return Object.assign({ ok: parses(src), actual: parses(src) ? 'parses' : 'SYNTAX ERROR' }, c)
      }
      return Object.assign({ ok: true, actual: '' }, c)
    })
  }

  
  
  function report(results) {
    var bad = (results || []).filter(function (r) { return !r.ok })
    if (!bad.length) return null
    return 'VERIFY (disk check, not an opinion) — ' + bad.length + ' claim(s) do not match the filesystem:\n' +
      bad.map(function (r) {
        if (r.kind === 'exists') return '  · you said you wrote ' + r.file + ' — it is NOT on disk. Showing a code block is not saving it; use ozfile write, then ozfile read it back.'
        if (r.kind === 'lines') return '  · you said ' + r.file + ' is ' + r.n + ' lines — disk says ' + r.actual + '.'
        if (r.kind === 'parses') return '  · you said ' + r.file + ' parses — it has a SYNTAX ERROR.'
        if (r.kind === 'shown') return '  · you said you are showing ' + r.file + ' — ' + r.actual + '. Naming a file in a code block is not showing it; end your reply with the cards block so bc_show actually fires.'
        return '  · ' + r.file + ': ' + r.actual
      }).join('\n') +
      '\nCorrect the record and fix it. Do not restate the claim without a read-back.'
  }

  
  function audit(text) { return report(check(claims(text))) }

  window.OZ_VERIFY = { claims: claims, check: check, report: report, audit: audit, _read: read, _parses: parses }
})()
