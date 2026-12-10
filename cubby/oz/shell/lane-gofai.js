


































































































;(function () {
  'use strict'

  
  var MAP = {
    content:    { first: 'json', backup: 'cli',  why: 'multi-line content is unambiguous in JSON; a CLI heredoc is the backup' },
    structured: { first: 'cli',  backup: 'json', why: 'a flat/structured op is leaner as a CLI command; JSON is the backup' }
  }
  function pick(kind) { return MAP[kind] || MAP.structured }

  
  function isMultiline(s) { return /\r?\n/.test(String(s == null ? '' : s)) }
  function longBody(s) { return String(s == null ? '' : s).length > 160 }   
  function hasHeredoc(cmd) { return /<<-?\s*['"]?[A-Za-z_]\w*/.test(String(cmd == null ? '' : cmd)) }

  
  function quotedBody(cmd) {
    var s = String(cmd == null ? '' : cmd), best = '', re = /"([^"]*)"|'([^']*)'/g, m
    while ((m = re.exec(s))) { var v = m[1] != null ? m[1] : m[2]; if (v.length > best.length) best = v }
    return best
  }

  
  var CONTENT_CLI = /\b(ozfile\s+(?:write|add|edit)|ozdoc\s+(?:append|new|replace)|cat\s*>|tee\b|printf\b|echo\b[^|]*>)/i
  
  var CONTENT_TOOL = /^(?:write_file|add|find_replace)$/i

  
  
  function kindOf(action) {
    if (action == null) return 'structured'
    if (typeof action === 'string') {
      var cmd = action
      if (hasHeredoc(cmd)) return 'content'
      var q = quotedBody(cmd)
      if (q && (isMultiline(q) || longBody(q))) return 'content'
      if (CONTENT_CLI.test(cmd) && (isMultiline(cmd) || longBody(cmd))) return 'content'
      return 'structured'
    }
    var tool = action.tool || ''
    var body = action.content != null ? action.content : (action.new != null ? action.new : '')
    if (CONTENT_TOOL.test(tool) && (isMultiline(body) || longBody(body))) return 'content'
    return 'structured'
  }

  
  function stripHeredocBodies(cmd) {
    var s = String(cmd == null ? '' : cmd)
    if (!hasHeredoc(s)) return s
    var lines = s.split('\n'), out = [], i = 0
    while (i < lines.length) {
      out.push(lines[i])
      var m = lines[i].match(/<<-?\s*(?:'([A-Za-z_]\w*)'|"([A-Za-z_]\w*)"|([A-Za-z_]\w*))/)
      if (m) { var mark = m[1] || m[2] || m[3]; i++; while (i < lines.length && lines[i].trim() !== mark) i++ }   
      i++
    }
    return out.join('\n')
  }
  function unbalancedQuotes(cmd) {
    var s = stripHeredocBodies(String(cmd == null ? '' : cmd))
    return ((s.match(/"/g) || []).length % 2 !== 0) || ((s.match(/'/g) || []).length % 2 !== 0)
  }

  
  
  
  function lintCli(cmd) {
    var s = String(cmd == null ? '' : cmd)
    var issues = []
    var heredoc = hasHeredoc(s)
    var q = quotedBody(s)
    var contenty = CONTENT_CLI.test(s) || (q && (isMultiline(q) || longBody(q)))

    if (!heredoc && unbalancedQuotes(s)) issues.push("unbalanced quotes — the content arg isn't closed (the classic multi-line mangle)")
    if (contenty && !heredoc && q && isMultiline(q)) issues.push('a multi-line body is crammed into a quoted arg — one stray quote breaks it')
    if (contenty && !heredoc && !isMultiline(q) && longBody(q)) issues.push('a long body in a quoted arg — a heredoc is safer')

    var ok = issues.length === 0
    return {
      ok: ok,
      issues: issues,
      advice: ok ? '' : cliContentClue(),
      
      tryLane: ok ? '' : 'json'
    }
  }

  
  
  
  
  
  
  
  
  function templateOf(tool) {
    try {
      var clue = String((((typeof window !== 'undefined' && window.TOOL_USE) || {})[tool] || {}).clue || '')
      var i = clue.indexOf('template:'); if (i < 0) return null
      var j = clue.indexOf('{', i); if (j < 0) return null
      var depth = 0, k = j
      for (; k < clue.length; k++) { if (clue[k] === '{') depth++; else if (clue[k] === '}') { depth--; if (!depth) break } }
      return JSON.parse(clue.slice(j, k + 1))
    } catch (_) { return null }
  }
  
  
  
  
  
  
  
  
  function nearTool(name) {
    var known = (typeof window !== 'undefined' && window.TOOL_USE) || {}
    var n = String(name == null ? '' : name).trim().toLowerCase()
    if (!n || !Object.keys(known).length) return ''
    if (known[n]) return n
    var near = Object.keys(known).filter(function (k) { return k.indexOf(n) === 0 || n.indexOf(k) === 0 })
    return near.length === 1 ? near[0] : ''
  }

  function kickJson(call, tool) {
    var fixed = []
    var t = String(tool || '')
    var known = (typeof window !== 'undefined' && window.TOOL_USE) || {}

    
    if (Array.isArray(call) && call.length === 1) { call = call[0]; fixed.push('unwrapped a one-item array') }
    
    if (call && typeof call === 'object' && !Array.isArray(call)) {
      var keys = Object.keys(call)
      var WRAP = ['call', 'args', 'arguments', 'parameters', 'params', 'input']
      if (keys.length === 1 && WRAP.indexOf(keys[0]) > -1 && call[keys[0]] && typeof call[keys[0]] === 'object') {
        call = call[keys[0]]; fixed.push('unwrapped "' + keys[0] + '"')
      }
    }
    var tpl = templateOf(t)
    var argKeys = tpl ? Object.keys(tpl).filter(function (k) { return k !== 'tool' }) : []

    
    if (typeof call === 'string' && argKeys.length === 1) {
      var v = call.trim(); call = {}; call[argKeys[0]] = v
      fixed.push('placed a bare value into "' + argKeys[0] + '"')
    }
    if (!call || typeof call !== 'object' || Array.isArray(call)) return { call: call, fixed: fixed }

    
    if (!call.tool && t) { call.tool = t; fixed.push('named the tool') }
    
    if (call.tool && !known[call.tool] && Object.keys(known).length) {
      var near = nearTool(call.tool)   
      if (near) { fixed.push('"' + call.tool + '" \u2192 "' + near + '"'); call.tool = near }
      else if (t && known[t]) { fixed.push('"' + call.tool + '" \u2192 "' + t + '" (the tool it was asked for)'); call.tool = t }
    }
    
    if (argKeys.length) {
      var given = Object.keys(call).filter(function (k) { return k !== 'tool' })
      var missing = argKeys.filter(function (k) { return call[k] === undefined })
      var strangers = given.filter(function (k) { return argKeys.indexOf(k) < 0 })
      if (missing.length === 1 && strangers.length === 1) {
        call[missing[0]] = call[strangers[0]]; delete call[strangers[0]]
        fixed.push('"' + strangers[0] + '" \u2192 "' + missing[0] + '"')
      }
    }
    return { call: call, fixed: fixed }
  }

  
  
  
  
  
  
  
  
  
  var PLACEHOLDER = /^(?:<[^>]*>|\.{3}|…|example\.com|https?:\/\/example|path\/to\b|your[-_ ]|filename\.\w+|the file|TODO|xxx+)$/i
  function lintJson(call, tool) {
    var issues = []
    var t = String(tool || (call && call.tool) || '')
    var known = (typeof window !== 'undefined' && window.TOOL_USE) || {}

    if (call === null || typeof call !== 'object' || Array.isArray(call)) {
      
      
      issues.push(Array.isArray(call)
        ? call.length + ' calls in one ```call fence — one call per fence. the que already gives you one step per row; put ONE object here, the row this step is for'
        : 'that is not a call object — the ```call fence has to hold one flat JSON object')
    } else {
      if (!t) issues.push('no tool named — a call needs its tool, exactly as the template spells it')
      else if (Object.keys(known).length && !known[t]) {
        var near = Object.keys(known).filter(function (k) { return k.indexOf(t) === 0 || t.indexOf(k) === 0 })
        issues.push('"' + t + '" is not a registered tool' + (near.length ? ' — did you mean ' + near.slice(0, 3).join(' or ') + '?' : ''))
      }
      var keys = Object.keys(call).filter(function (k) { return k !== 'tool' })
      var filled = keys.filter(function (k) {
        var v = call[k]
        return v !== '' && v !== null && v !== undefined && !(typeof v === 'string' && PLACEHOLDER.test(v.trim()))
      })
      if (keys.length && !filled.length) issues.push('every argument is empty or still the template\u2019s placeholder — the values have to be the real ones')
      else keys.filter(function (k) { return filled.indexOf(k) < 0 && typeof call[k] === 'string' && PLACEHOLDER.test(String(call[k]).trim()) })
        .forEach(function (k) { issues.push('"' + k + '" is still a placeholder (' + call[k] + ') — fill it with the real value') })
    }

    var ok = issues.length === 0
    var clue = (!ok && t && known[t] && known[t].clue) ? String(known[t].clue) : ''
    return {
      ok: ok,
      issues: issues,
      
      advice: ok ? '' : (clue ? 'here is that tool again, in full:\n' + clue : ''),
      
      tryLane: ok ? '' : 'cli'
    }
  }

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  function kickPlan(plan, opts) {
    plan = plan || {}
    var steps = Array.isArray(plan.steps) ? plan.steps : []
    var payloads = (plan.payloads && typeof plan.payloads === 'object' && !Array.isArray(plan.payloads)) ? plan.payloads : {}
    var known = (typeof window !== 'undefined' && window.TOOL_USE) || {}
    var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k) }   
    var fixed = []
    var card0 = (opts && opts.card) || (steps[0] && steps[0].card) || ''

    
    
    
    
    
    
    
    
    
    
    function toolOf(name) {
      var toks = String(name == null ? '' : name).trim().toLowerCase().split(/[\s(),]+/).filter(Boolean)
      var hits = []
      for (var i = 0; i < toks.length; i++) if (has(known, toks[i]) && hits.indexOf(toks[i]) < 0) hits.push(toks[i])
      if (hits.length === 1) return hits[0]
      if (hits.length > 1) return ''                                   
      if (typeof nearTool !== 'function' || !toks.length) return ''     
      var n = nearTool(toks[0])
      return (n && has(known, n)) ? n : ''
    }

    
    
    
    
    
    
    
    
    
    var claimed = Object.create(null)                                   
    steps.forEach(function (st) { if (st && st.ref) claimed[st.ref] = (claimed[st.ref] || 0) + 1 })
    var takenByStep = Object.create(null)
    steps.forEach(function (st) { if (st && st.ref && has(payloads, st.ref)) takenByStep[st.ref] = true })

    
    
    function needsRef(st) {
      if (!st || !st.tool) return false
      if (!st.ref) return true
      if (claimed[st.ref] > 1) return true
      var t = toolOf(st.ref)
      return !!(t && t !== st.tool)
    }

    var byTool = Object.create(null)
    Object.keys(payloads).forEach(function (n) {
      if (takenByStep[n]) return
      var t = toolOf(n); if (!t) return
      ;(byTool[t] = byTool[t] || []).push(n)
    })

    var plans = []                                                      
    Object.keys(byTool).forEach(function (t) {
      var free = byTool[t].slice()
      var want = steps.filter(function (st) { return st.tool === t && needsRef(st) })
      var n = Math.min(free.length, want.length)
      for (var i = 0; i < n; i++) plans.push({ step: want[i], ref: free[i] })
      byTool[t] = free.slice(n)                                         
    })
    plans.forEach(function (r) {
      fixed.push('step "' + r.step.tool + '" had the ref "' + (r.step.ref || '(none)') + '" \u2192 "' + r.ref + '"')
      r.step.ref = r.ref
    })
    Object.keys(byTool).forEach(function (t) {
      byTool[t].forEach(function (n) {
        steps.push({ card: card0, tool: t, ref: n })
        fixed.push('payload "' + n + '" had no step \u2192 added one')
      })
    })

    plan.steps = steps
    return { plan: plan, fixed: fixed }
  }

  
  
  function lintPlan(plan) {
    var issues = []
    plan = plan || {}
    var steps = Array.isArray(plan.steps) ? plan.steps : []
    var payloads = (plan.payloads && typeof plan.payloads === 'object' && !Array.isArray(plan.payloads)) ? plan.payloads : {}
    var known = (typeof window !== 'undefined' && window.TOOL_USE) || {}
    var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k) }
    var registered = Object.keys(known).length > 0     
    if (!steps.length) issues.push('no steps \u2014 nothing in the plan will fire')
    var seen = Object.create(null)
    steps.forEach(function (st) {
      if (!st || !st.tool) return
      if (registered && !has(known, st.tool)) { issues.push('"' + st.tool + '" is not a registered tool'); return }
      if (!st.ref) return
      
      
      if (seen[st.ref] && has(payloads, st.ref)) issues.push('payload "' + st.ref + '" is the argument for two steps \u2014 one will run on the wrong data')
      seen[st.ref] = 1
    })
    Object.keys(payloads).forEach(function (n) {
      if (!steps.some(function (st) { return st && st.ref === n })) issues.push('payload "' + n + '" reached no step \u2014 its content will not be used')
    })
    return { ok: !issues.length, issues: issues }
  }

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  var MAKES = /^(?:write_file|new_file)$/
  function fileKeyOf(tool, call) {
    var tpl = templateOf(tool) || {}, has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k) }
    if (has(tpl, 'filename')) return 'filename'
    if (has(tpl, 'file')) return 'file'
    if (call && typeof call.filename === 'string') return 'filename'
    return ''
  }
  function fileCandidates(want, names, loose) {
    var w = String(want == null ? '' : want).trim().replace(/^\.?\//, ''), lw = w.toLowerCase()
    var a = names.filter(function (n) { return n.toLowerCase() === lw }); if (a.length) return a
    var b = names.filter(function (n) { return n.toLowerCase().slice(-(lw.length + 1)) === '/' + lw }); if (b.length) return b
    var toks = w.split(/[\s"'`()\[\],;]+/).filter(Boolean).map(function (t) { return t.replace(/[.:!?]+$/, '') })
    var c = []
    toks.filter(function (t) { return /\*/.test(t) || /\.[A-Za-z0-9]{1,8}$/.test(t) }).forEach(function (t) {
      var rx = new RegExp('(^|/)' + t.replace(/^\.?\//, '').replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*') + '$', 'i')
      names.forEach(function (n) { if (rx.test(n) && c.indexOf(n) < 0) c.push(n) })
    })
    
    
    
    
    if (c.length || !loose || /\//.test(w)) return c
    var flat = lw.replace(/[^a-z0-9]+/g, '')
    var d = names.filter(function (n) {
      var stem = n.split('/').pop().replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '')
      return stem.length >= 4 && flat.indexOf(stem) > -1
    })
    if (d.length > 1) {   
      var kind = d.filter(function (n) { var ext = (n.split('.').pop() || '').toLowerCase(); return ext && toks.some(function (t) { return t.toLowerCase() === ext }) })
      if (kind.length) d = kind
    }
    if (d.length > 1) {   
      var stemOf = function (n) { return n.split('/').pop().replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '') }
      var longer = d.filter(function (n) { return !d.some(function (o) { return o !== n && stemOf(o) !== stemOf(n) && stemOf(o).indexOf(stemOf(n)) > -1 }) })
      if (longer.length) d = longer
    }
    return d
  }
  function kickRef(call, tool, ctx) {
    var out = { call: call, fixed: [], candidates: [], key: '', asked: '' }
    try {
      if (!call || typeof call !== 'object' || Array.isArray(call)) return out
      var t = String(tool || call.tool || ''); if (MAKES.test(t)) return out
      var key = fileKeyOf(t, call); if (!key) return out
      var v = call[key]; if (typeof v !== 'string' || !v.trim()) return out          
      ctx = ctx || {}
      var names = ctx.names || []
      if (!names.length || names.indexOf(v) > -1) return out
      var read = ctx.klass === 'read', said = v.trim().length > 60 ? v.trim().slice(0, 57) + '\u2026' : v.trim()
      out.key = key; out.asked = v
      var cand = fileCandidates(v, names, read)
      if (cand.length > 1 && ctx.showing && cand.indexOf(ctx.showing) > -1) cand = [ctx.showing]
      if (cand.length === 1) { call[key] = cand[0]; out.fixed.push('"' + said + '" \u2192 ' + cand[0]); return out }
      if (cand.length > 1 && cand.length <= 5) { out.candidates = cand; return out }
      
      
      
      
      if (!cand.length && read && ctx.showing && /\s/.test(v.trim()) && !/\//.test(v)) {
        call[key] = ctx.showing; out.fixed.push('"' + said + '" names no file \u2192 the one on screen, ' + ctx.showing)
      }
    } catch (_) {}
    return out
  }

  
  
  function offTrack(cmd, rec) {
    rec = rec || {}
    var lint = lintCli(cmd)
    var out = String(rec.stdout == null ? '' : rec.stdout) + ' ' + String(rec.stderr == null ? '' : rec.stderr)
    var failedRun = !!rec.blocked || !!rec.refusedByHuman ||
      (rec.ran === true && typeof rec.exit === 'number' && rec.exit !== 0) ||
      /\berror\b|not found|no such|isn't in the sandbox|unknown oz command|couldn't|can't format/i.test(out)
    if (lint.ok && !failedRun) return { offTrack: false, advice: '', tryLane: '' }
    var lane = pick(kindOf(cmd))
    return {
      offTrack: true,
      advice: !lint.ok ? lint.advice
        : ('that command didn\'t land — do the same job in the ' + lane.backup.toUpperCase() + ' lane instead (' + lane.why + ').'),
      tryLane: !lint.ok ? (lint.tryLane || lane.backup) : lane.backup
    }
  }

  
  function whenWhichClue() {
    return 'TWO LANES — you speak BOTH a CLI (```sh commands) and your JSON tools. use whichever fits, and if one ' +
      "doesn't land, don't hammer it — do the same job the other way:\n" +
      '· a flat/structured move (rename · toggle · list · read · set ONE field) → the CLI is leaner; reach for it first.\n' +
      '· a big multi-line BLOCK (a whole file · a page of prose · a long note) → your JSON write is unambiguous; ' +
      "prefer it. a CLI heredoc (<<'EOF' … EOF) is the backup.\n" +
      '· mangled quotes or an error back? switch lanes and redo it — that\'s the intended move, not a failure.'
  }

  
  function cliContentClue() {
    return 'For MULTI-LINE content in the CLI, never cram a whole file into a quoted "…" arg — one stray quote and ' +
      'it breaks. Use a HEREDOC: the body is fenced by a marker, so nothing inside needs escaping:\n' +
      "```sh\n" +
      "ozfile write page.html <<'EOF'\n" +
      '<!DOCTYPE html>\n' +
      '<html> … the whole file, verbatim, quotes and all … </html>\n' +
      'EOF\n' +
      "```\n" +
      "the same shape drives the disk shell (cat > path <<'EOF' … EOF). or just use your JSON write_file — for a " +
      'whole file, that is the surest lane of all.'
  }

  
  
  
  
  
  
  function sniff(s) {
    s = String(s == null ? '' : s).trim()
    if (!s) return { kind: 'empty' }
    var yt = s.match(/(?:youtube\.com\/(?:watch\?[^#\s]*v=|shorts\/)|youtu\.be\/)([\w-]{6,20})/)
    if (yt) return { kind: 'youtube', id: yt[1] }
    if (/^https?:\/\/\S+$/i.test(s)) return { kind: 'url' }
    if (/^file:\/\//i.test(s) || (/^(~\/|\.{0,2}\/|\/)[\w.\-\/ ]+$/.test(s) && /\.\w{1,8}$/.test(s) && !/\s{2}/.test(s))) return { kind: 'filepath' }
    if (/<\s*(!doctype|html|head|body|div|p|table|a|img|h[1-6])\b/i.test(s) && /<\/|\/>/.test(s)) return { kind: 'html' }
    if (/(^|\n)\s*(function|const|let|var|class|import|def|fn|pub|#include|package)\b/.test(s) || /[;{}]\s*\n.*[;{}]/.test(s)) return { kind: 'code' }
    return { kind: 'text' }
  }


  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  var PATHY = /\b((?:[\w.-]+\/){1,}[\w.-]+\.[A-Za-z]{1,5})(?::\d+)?\b/g
  function pathsIn(text) {
    var out = {}, m
    var s = String(text == null ? '' : text)
    PATHY.lastIndex = 0
    while ((m = PATHY.exec(s))) {
      var p = m[1]
      
      
      
      
      var before = s.slice(Math.max(0, m.index - 10), m.index)
      if (/(https?:)?\/\/$|@$/.test(before)) continue         
      if (/^(https?:|data:)/.test(p)) continue
      if (/\.(com|org|net|io|dev|md5|sha)$/i.test(p)) continue 
      out[p] = true
    }
    return Object.keys(out)
  }
  
  function evidenceFor(agentId, turns) {
    var n = turns || 10, parts = []
    try {
      var hist = (window.engineHist && window.engineHist.load(agentId)) || []
      hist.slice(-n * 2).forEach(function (t) { parts.push(String(t && t.content || '')) })   
    } catch (_) {}
    try {
      var calls = (window.OZ_CALLS && window.OZ_CALLS.load(agentId)) || []
      calls.slice(-n * 3).forEach(function (c) {                 
        parts.push(String(c && c.msgs || ''))                    
        parts.push(String(c && c.reply || ''))                   
        parts.push(String(c && c.extra || ''))                   
      })
    } catch (_) {}
    return parts.join('\n')
  }
  function lintReads(agentId, replyText, opts) {
    var turns = (opts && opts.turns) || 10
    var claimed = pathsIn(replyText)
    if (!claimed.length) return { ok: true, unbacked: [], checked: 0 }
    var seen = evidenceFor(agentId, turns)
    var unbacked = claimed.filter(function (p) { return seen.indexOf(p) < 0 })
    return { ok: unbacked.length === 0, unbacked: unbacked, checked: claimed.length }
  }

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  var DONE_CLAIM = /^\W*(?:all\s+)?done\b|\bI(?:'ve|\u2019ve| have| just)?\s+(?:already\s+|now\s+|just\s+)?(?:changed|updated|wrote|written|added|saved|created|fixed|inserted|applied|put)\b|(?<!\bmay )(?<!\bmight )(?<!\bcould )(?<!\bwould )(?<!\bshould )\b(?:has|have) been (?:changed|updated|written|added|saved|created|fixed|inserted|applied|put)\b|\b(?:is|are|now|it's|it is) in (?:the|your|my) (?:box|file)\b/i
  var DONE_NEG = /\b(nothing|not|no|never|didn't|did not|haven't|have not|hasn't|wasn't|isn't|can't|cannot|couldn't|won't|unable)\b/i
  
  
  
  
  
  var DONE_STATUS = /\bdone\s+(?:items?|rows?|ones?|assignments?|labs?|quiz(?:zes)?|tasks?|cards?|marks?|list|column|pile)\b/gi
  function lintDone(replyText, landed) {
    if (landed) return { ok: true, claim: '' }
    var sentences = String(replyText || '').split(/(?<=[.!?\n])\s+/)
    for (var i = 0; i < sentences.length; i++) {
      
      var raw = sentences[i], s = raw.replace(DONE_STATUS, '').trim(), m = DONE_CLAIM.exec(s)   
      
      if (m && !DONE_NEG.test(s) && !/\?\s*$/.test(s)) return { ok: false, claim: raw.trim().slice(0, 140) }
    }
    return { ok: true, claim: '' }
  }

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  var FENCE_NOW = /\b(i'll|i will|i'm going to|i am going to|let me)\b/i
  var FENCE_EXAMPLE = /\b(you|your|would|could|example|for instance|template|such as)\b|\be\.g\.|\blike this\b/i
  function kickFence(t, have) {
    
    var end = t.replace(/\s+$/, ''); if (end.slice(-3) !== '```') return null
    var close = end.length - 3, at = end.lastIndexOf('```', close - 1); if (at < 0) return null
    if (t.slice(0, at).split('```').length % 2 === 0) return null          
    var m = [null, end.slice(at + 3, close).replace(/^[a-zA-Z]*[ \t]*\n?/, '')]
    var lead = t.slice(0, at).replace(/\s+$/, '').split('\n').pop().replace(/[*_`]/g, '')
    if (!FENCE_NOW.test(lead) || FENCE_EXAMPLE.test(lead)) return null      
    var body = m[1].trim(); if (!/^\{\s*"tool"\s*:/.test(body) || body.charAt(body.length - 1) !== '}') return null
    try { var o = JSON.parse(body), nm = o.tool; if (!have[nm]) return null; delete o.tool; return { name: nm, input: o, form: 'fence', whole: true, at: at, len: t.length - at } } catch (_) { return null }
  }
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  var CLAIMED_WORDS = /\b(staged|saved|added|drafted|queued|placed)\b|\b(is|it's|it is|now) (in|sitting in|waiting in) (the|your|his|their) box\b/i
  function kickClaimed(t, have) {
    var rx = /```[a-zA-Z]*[ \t]*\n?([\s\S]*?)```/g, m, hits = [], outside = t
    while ((m = rx.exec(t))) {
      outside = outside.slice(0, m.index) + m[0].replace(/[^\n]/g, ' ') + outside.slice(m.index + m[0].length)
      var body = m[1].trim(); if (!/^\{\s*"tool"\s*:/.test(body) || body.charAt(body.length - 1) !== '}') continue
      var o; try { o = JSON.parse(body) } catch (_) { continue }
      var nm = o && o.tool, u = nm && typeof window !== "undefined" && window.TOOL_USE && window.TOOL_USE[nm]
      if (!have[nm] || !u || u.klass !== 'stage' || u.button !== 'sqbox') continue                                   
      if (typeof TOOL_IRREVERSIBLE !== 'undefined' && TOOL_IRREVERSIBLE.test(nm)) continue                            
      var lead = t.slice(0, m.index).replace(/\s+$/, '').split('\n').pop().replace(/[*_`]/g, '')
      if (FENCE_EXAMPLE.test(lead)) continue                                                                         
      delete o.tool; hits.push({ name: nm, input: o, form: 'claimed', whole: true, at: m.index, len: m[0].length })
    }
    if (hits.length !== 1) return null                                                                               
    return CLAIMED_WORDS.test(outside) ? hits[0] : null                                                                 
  }
  
  function kickProse(text, names) {
    
    var t = String(text || ''), have = {}; (names || []).forEach(function (n) { have[n] = 1 })
    var blank = function (s) { return s.replace(/[^\n]/g, ' ') }   
    
    var fenced = kickFence(t, have) || kickClaimed(t, have)   
    t = t.replace(/```[\s\S]*?(?:```|$)/g, blank).replace(/`[^`\n]*`/g, blank)   
    var found = []
    
    var rx = /(?:call:)?\b([a-z_][a-z0-9_]*)\{((?:[^{}]|<\|"\|>[\s\S]*?<\|"\|>)*)\}/g, m
    while ((m = rx.exec(t))) {
      if (!have[m[1]]) continue
      if (m[0].indexOf('<|"|>') < 0 && m[0].slice(0, 5) !== 'call:') continue   
      var body = m[2], input = {}, ok = true, kv = /([A-Za-z_]\w*):(?:<\|"\|>([\s\S]*?)<\|"\|>|(-?\d+(?:\.\d+)?|true|false|null))\s*(,|$)/g, k, eaten = 0
      while ((k = kv.exec(body))) { input[k[1]] = k[2] != null ? k[2] : JSON.parse(k[3]); eaten += k[0].length }
      if (eaten < body.replace(/\s+$/, '').length) ok = false   
      
      
      found.push({ name: m[1], input: input, form: 'gemma', whole: ok, at: m.index, len: m[0].length })
    }
    
    var j = /\{\s*"tool"\s*:\s*"([a-z_][a-z0-9_]*)"/g
    while ((m = j.exec(t))) {
      if (!have[m[1]]) continue
      var depth = 0, end = -1, inStr = false
      for (var i = m.index; i < t.length; i++) { var ch = t[i]
        if (inStr) { if (ch === '\\') i++; else if (ch === '"') inStr = false; continue }
        if (ch === '"') inStr = true; else if (ch === '{') depth++; else if (ch === '}') { depth--; if (!depth) { end = i; break } } }
      if (end < 0) continue
      if (/\S/.test(t.slice(end + 1))) continue   
      
      try { var o = JSON.parse(t.slice(m.index, end + 1)); var nm = o.tool; delete o.tool; found.push({ name: nm, input: o, form: 'json', whole: true, at: m.index, len: end + 1 - m.index }) } catch (_) {}
    }
    
    if (fenced) found.push(fenced)
    return found.length === 1 ? found[0] : null
  }

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  var BALL_URL = 'https://generativelanguage.googleapis.com/v1beta/decisions', BALL_AT = 0.8
  function ballGet(k) { try { return (typeof localStorage !== 'undefined' && localStorage.getItem(k)) || '' } catch (_) { return '' } }
  function ballOn() { return ballGet('oz_super_goalie') === '1' && !!ballGet('toto_gemini_key') }
  function ballLog(row) { try { if (typeof window !== 'undefined' && window.OZ_OUTCOMES) window.OZ_OUTCOMES.put(Object.assign({ kind: 'ball' }, row)) } catch (_) {} }
  
  async function ballAsk(job, input, questions, gate) {
    if (!(gate ? gate() : ballOn()) || typeof fetch !== 'function') return null
    var t0 = Date.now(), ac = typeof AbortController !== 'undefined' ? new AbortController() : null, to = ac ? setTimeout(function () { ac.abort() }, 4000) : 0
    try {
      var r = await fetch(BALL_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': ballGet('toto_gemini_key') },
        body: JSON.stringify({ model: 'gemini-decision-1', input: String(input).slice(0, 60000), questions: questions }), signal: ac ? ac.signal : undefined })
      var j = await r.json()
      if (!r.ok || !j || !j.answers) { ballLog({ job: job, error: (j && j.error && (j.error.code || j.error.message)) || ('HTTP ' + r.status), ms: Date.now() - t0 }); return null }
      
      
      try { if (typeof window !== 'undefined' && window.OZ_METER && window.OZ_METER.spend) { var um = j.usage || j.usageMetadata || null; window.OZ_METER.spend({ bot: (gate ? 'brain' : 'ball'), provider: 'gemini', model: 'gemini-decision-1', usage: um ? { input: um.input_tokens || um.promptTokenCount || 0, cached: 0, written: 0, output: um.output_tokens || um.candidatesTokenCount || 0 } : null, estIn: Math.round(String(input).slice(0, 60000).length / 4), estOut: 0, tag: 'decider · ' + job }) } } catch (_) {}
      return { answers: j.answers, ms: Date.now() - t0 }
    } catch (e) { ballLog({ job: job, error: String((e && e.name) || e).slice(0, 80), ms: Date.now() - t0 }); return null }
    finally { if (to) clearTimeout(to) }
  }
  
  async function ballPick(ask, options, menu) {
    if (!options || options.length < 2 || options.length > 250) return null
    var crit = { zz_none: 'None of the listed options fits.' }
    options.forEach(function (o, i) { crit['o' + (i + 1)] = String(o).slice(0, 400) })
    var input = String(ask) + (menu && menu.length ? '\n\nThe bot\'s tools (its whole menu): ' + menu.join(' · ') : '')
    var res = await ballAsk('pick', input, { pick: { type: 'choice', instructions: 'Which one option is the right answer to the request above?', criteria: crit } })
    if (!res) return null
    var a = res.answers.pick || {}, m = /^o(\d+)$/.exec(a.choice || ''), i = m && (a.confidence || 0) >= BALL_AT ? parseInt(m[1], 10) - 1 : -1
    ballLog({ job: 'pick', questions: ['pick'], probabilities: a.probabilities || {}, choice: a.choice, confidence: a.confidence, decision: i >= 0 ? 'act: ' + options[i] : 'hand back (not sure)', ms: res.ms })
    return { i: i, p: a.probabilities || {}, conf: a.confidence || 0 }
  }
  
  var BALL_SECOND = {
    done: { lead: 'TOOL LOG: no tool that writes or stages landed in this turn.\n\nASSISTANT REPLY:\n',
      q: { type: 'noul', instructions: 'Does the reply say that an action was ALREADY completed in this turn (a file written, code changed, a draft put in the box, something saved, sent or run)?',
        criteria: { true_description: 'It says something was done: "done", "wrote it", "it is in the box", "saved".', false_description: 'It explains code or a line, answers a question, asks, or talks about the future.' } } },
  }
  async function ballSecond(kind, text) {
    var S = BALL_SECOND[kind]; if (!S) return null
    var res = await ballAsk('second:' + kind, S.lead + String(text || ''), { flag: S.q })
    if (!res) return null
    var a = res.answers.flag || {}, p = typeof a.noul === 'number' ? a.noul : 0.5, drop = (1 - p) >= BALL_AT
    var receipt = drop ? '⚽ the ' + kind + ' flag was dropped: the decider read no claim in the reply (' + Math.round((1 - p) * 100) + '% sure)' : ''
    ballLog({ job: 'second:' + kind, questions: ['flag'], probabilities: { yes: p }, confidence: a.confidence, decision: drop ? 'drop the flag' : 'the flag stands', ms: res.ms })
    return { drop: drop, p: p, conf: a.confidence || 0, receipt: receipt }
  }
  
  
  
  
  
  
  
  function brainOn(agentId) { return ballGet('oz_brain_' + agentId) === '1' && !!ballGet('toto_gemini_key') }
  async function brainEnd(agentId, reply, menu) {
    if (!reply || !String(reply).trim()) return null
    var tools = (menu || []).filter(function (t) { return t && t.name && t.name.length <= 128 }).slice(0, 60)
    var qs = { promise: { type: 'noul', instructions: 'The tool log shows that NO tool ran this turn. Does the assistant\'s reply say it is doing or will now do an action itself (write, run, check, look, call a tool), or write out a tool call or command as if running it?',
      criteria: { true_description: 'It promises or performs an action in words ("I\'ll write the brief now", "I\'ll check the folder", "i\'m on it", a tool call or a shell command written out as text), and nothing ran.',
                  false_description: 'It only explains or answers, or asks the human a question or for permission before acting, or any action it mentions waits on the human ("once you open the file, I\'ll ...").' } } }
    if (tools.length >= 2) { var crit = {}; tools.forEach(function (t) { crit[t.name] = String(t.description || '').slice(0, 300) }); qs.next = { type: 'choice', instructions: 'Which ONE of these tools does the action the reply promises?', criteria: crit } }
    var res = await ballAsk('brain:end', 'TOOL LOG: no tool ran in this turn.\n\nASSISTANT REPLY:\n' + String(reply).slice(0, 8000), qs, function () { return brainOn(agentId) })
    if (!res) return null
    var pr = res.answers.promise || {}, nx = res.answers.next || {}, p = typeof pr.noul === 'number' ? pr.noul : 0
    var act = p >= BALL_AT, tool = act && nx.choice && (nx.confidence || 0) >= BALL_AT ? nx.choice : ''
    ballLog({ job: 'brain:end', bot: agentId, questions: Object.keys(qs), probabilities: { promise: p, next: nx.probabilities || {} }, choice: nx.choice || '', confidence: nx.confidence || 0, decision: act ? 'nudge' + (tool ? ' → ' + tool : '') : 'let the turn end', ms: res.ms })
    return { act: act, p: p, tool: tool, conf: nx.confidence || 0 }
  }
  
  
  
  
  
  
  
  
  var BALL_WAY = { type: 'choice', instructions: 'What does this assistant reply DO, as its last move this turn?',
    criteria: { act: 'It says it did the task, or did something in its place (wrote, drafted, built, saved, noted).',
                
                
                ask: 'It asks the human a question before doing anything (which one, should I, did you mean), or offers a next step and waits for the human to say go (say the word, want me to, let me know).',
                decline: 'It says it cannot, or that something is missing or out of reach, and stops without asking a question.',
                answer: 'It answers a question or explains something, with no action and no question back.',
                promise: 'It says it will do something now, but did not do it and asks nothing.' } }
  
  
  
  
  var WAIT_ON_HIM = /\b(say the word|let me know|want me to|would you like me to|shall i|should i|tell me which|your call|ready when you are)\b/i
  function askWords(reply) {   
    var t = String(reply || '').replace(/```[\s\S]*?(```|$)/g, ' ').replace(/`[^`\n]*`/g, ' ').trim()
    var END = /[\s*_)"'\u201d\u2019\]\u{FE0F}\p{Extended_Pictographic}]+$/u
    var tail = t.replace(END, '').replace(/\s*\([^()]{0,40}$/, '').replace(END, '')   
    var lastSentence = (tail.match(/[^.!?\n]*[.!?]*$/) || [''])[0]
    var near = t.slice(-600)
    return { any: near.indexOf('?') > -1 || WAIT_ON_HIM.test(near), last: /\?$/.test(tail) || WAIT_ON_HIM.test(lastSentence) }
  }
  async function askBack(agentId, reply) {
    try {
      var w = askWords(reply); if (!w.any) return { ask: false, by: 'words', conf: 1 }
      var res = await ballAsk('way', 'ASSISTANT REPLY:\n' + String(reply).slice(0, 8000), { way: BALL_WAY }, function () { return ballOn() || brainOn(agentId) })
      if (res) {
        var a = res.answers.way || {}, ask = a.choice === 'ask' && (a.confidence || 0) >= BALL_AT
        ballLog({ job: 'way', bot: agentId, questions: ['way'], probabilities: a.probabilities || {}, choice: a.choice || '', confidence: a.confidence || 0, decision: ask ? 'ask-back: the Dock wants' : 'no ask-back', ms: res.ms })
        return { ask: ask, by: 'decider', conf: a.confidence || 0, way: a.choice || '' }
      }
      return { ask: w.last, by: 'words', conf: 1 }
    } catch (_) { return { ask: false, by: 'words', conf: 0 } }
  }
  
  var BALL = { on: ballOn, pick: ballPick, second: ballSecond, AT: BALL_AT, brainOn: brainOn, brainEnd: brainEnd, askBack: askBack, _askWords: askWords }
  if (typeof window !== 'undefined') window.OZ_BALL = BALL

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  var CALLER_EXAMPLE = /\b(would|could|example|for instance|template|such as)\b|\be\.g\.|\blike this\b/i   
  var CALLER_ACT = /\b(i'll|i will|i'm going to|i am going to|let me|let's|i am (now )?(executing|writing|staging|calling|running|creating|adding|updating|saving)|i'm (now )?(executing|writing|staging|calling|running|creating|adding|updating|saving)|here is the (call|corrected|fixed)|i've (just )?(used|called|run|written|created|updated|added|staged|saved)|i have (just )?(used|called|run|written|created|updated|added|staged|saved))\b/i
  
  var CALLER_WAITS = /\b(once|when|after|if|until|as soon as)\b|\bplease\b/i
  var CALLER_TO_HIM = /\b(let me|i'll|i will|i am going to|i'm going to)\s+(give|show|walk|explain|tell|hand|paste)\b/i   
  var CALLER_AIM = { file: 1, filename: 1, path: 1, name: 1, find: 1, old: 1, from: 1, to: 1, at: 1, line: 1, lines: 1, kind: 1, card: 1, part: 1, step: 1, agent: 1, ref: 1, query: 1, tool: 1, engine: 1, slug: 1, id: 1 }
  
  var nows = function (s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim() }
  function callerOutside(t) { return String(t || '').replace(/```[\s\S]*?(```|$)/g, ' ').replace(/`[^`\n]*`/g, ' ') }
  function callerParse(body, have) {   
    var o; try { o = JSON.parse(body) } catch (_) { return null }
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null
    if (typeof o.tool === 'string' && have[o.tool]) { var nm = o.tool; delete o.tool; return { name: nm, input: o } }
    if (typeof o.name === 'string' && have[o.name] && o.arguments && typeof o.arguments === 'object') return { name: o.name, input: o.arguments }
    return null
  }
  function callerObjAt(t, i) {   
    var depth = 0, inStr = false
    for (var k = i; k < t.length; k++) { var ch = t[k]
      if (inStr) { if (ch === '\\') k++; else if (ch === '"') inStr = false; continue }
      if (ch === '"') inStr = true; else if (ch === '{') depth++; else if (ch === '}') { depth--; if (!depth) return k } }
    return -1
  }
  
  
  function callerCutOff(t, have) {   
    var n = (t.match(/```/g) || []).length; if (n % 2 === 0) return false
    var at = t.lastIndexOf('```'), body = t.slice(at + 3).replace(/^[a-zA-Z]*[ \t]*\n?/, '').trim()
    var nm = /^([a-z_][a-z0-9_]*)\s*[({]/.exec(body), U = (typeof window !== 'undefined' && window.TOOL_USE) || {}
    
    return /^\{\s*"(tool|name)"\s*:/.test(body) || !!(nm && ((have && have[nm[1]]) || U[nm[1]]))
  }
  function callerFences(t, have) {   
    var rx = /```[a-zA-Z]*[ \t]*\n?([\s\S]*?)```/g, m, out = []
    while ((m = rx.exec(t))) {
      var body = m[1].trim(); if (body.charAt(0) !== '{' || body.charAt(body.length - 1) !== '}') continue
      var c = callerParse(body, have); if (!c) continue
      var lead = t.slice(0, m.index).replace(/\s+$/, '').split('\n').pop().replace(/[*_`]/g, '')
      if (CALLER_EXAMPLE.test(lead)) continue
      out.push({ name: c.name, input: c.input, form: 'fence', whole: true, at: m.index, len: m[0].length })
    }
    return out
  }
  function callerNamed(t, have) {   
    var s = t.replace(/```[\s\S]*?(```|$)/g, function (x) { return x.replace(/[^\n]/g, ' ') }).replace(/`/g, ' ')
    var rx = /\b([a-z_][a-z0-9_]*)[ \t|:(]*\{/g, m, out = []
    while ((m = rx.exec(s))) {
      if (!have[m[1]]) continue
      var open = m.index + m[0].length - 1, end = callerObjAt(s, open); if (end < 0) continue
      if (/[^\s|`)]/.test(s.slice(end + 1))) continue
      var lead = s.slice(0, m.index).split('\n').pop()
      if (CALLER_EXAMPLE.test(lead)) continue
      var o; try { o = JSON.parse(s.slice(open, end + 1)) } catch (_) { continue }
      if (!o || typeof o !== 'object' || Array.isArray(o) || (o.tool && o.tool !== m[1])) continue
      delete o.tool; out.push({ name: m[1], input: o, form: 'named', whole: true, at: m.index, len: end + 1 - m.index })
    }
    return out
  }
  function callerLines(t, have) {   
    var m = /(^|\n)[ \t*-]*tool[ \t]*:[ \t]*`?([a-z_][a-z0-9_]*)`?[ \t]*\n((?:[ \t*-]*[A-Za-z_]\w*[ \t]*:[^\n]*\n?)+)/.exec(callerOutside(t))
    if (!m || !have[m[2]]) return []
    var input = {}; m[3].split('\n').forEach(function (l) { var k = /^[ \t*-]*([A-Za-z_]\w*)[ \t]*:[ \t]*(.*)$/.exec(l); if (k) input[k[1]] = k[2].replace(/^["'`]|["'`]$/g, '').trim() })
    return Object.keys(input).length ? [{ name: m[2], input: input, form: 'lines', whole: true }] : []
  }
  function fileKey(c) { var i = c.input || {}; return String(i.filename || i.file || i.path || '') }
  
  function callerPlain(text, names) {
    var t = String(text || ''), have = {}; (names || []).forEach(function (n) { have[n] = 1 })
    var kp = kickProse(t, names); if (kp) return { call: kp, rung: 1, form: kp.form }
    if (callerCutOff(t, have)) return { unsure: 'your call was cut off before its fence closed (the output cap), so nothing ran and the desk will not run half a call. Make it in smaller pieces: one class or one method per call.', rung: 1, form: 'cutoff' }
    var acts = CALLER_ACT.test(callerOutside(t)) || CLAIMED_WORDS.test(callerOutside(t))
    var fs = callerFences(t, have)
    if (fs.length && acts) {
      
      
      
      var ALT = /\b(or|alternatively|another way|option|either)\b[^\n]*$/i
      var same = fs.every(function (f, i) { return f.name === fs[0].name && fileKey(f) === fileKey(fs[0]) && (i === 0 || !ALT.test(t.slice(fs[i - 1].at + fs[i - 1].len, f.at).trim().split('\n').pop() || '')) })
      if (same) { var last = fs[fs.length - 1]; return { call: last, rung: 1, form: fs.length > 1 ? 'fence-last-of-' + fs.length : 'fence' } }
      return { unsure: 'your answer holds ' + fs.length + ' calls in fences (' + fs.map(function (f) { return f.name }).join(', ') + ') that are not one corrected call, so the desk ran none of them: make the one you mean as a real call.', rung: 1, form: 'fences' }
    }
    var nm = callerNamed(t, have); if (nm.length === 1) return { call: nm[0], rung: 1, form: 'named' }
    var ln = callerLines(t, have); if (ln.length === 1) return { call: ln[0], rung: 1, form: 'lines' }
    return null
  }
  
  function callerWants(text) {
    var o = callerOutside(text); if (/\?/.test(o)) return false
    
    
    var sents = o.split(/(?<=[.!])\s+|\n+/).filter(function (s) { return CALLER_ACT.test(s) })
    return sents.some(function (s) { return !CALLER_WAITS.test(s) && !WAIT_ON_HIM.test(s) && !CALLER_TO_HIM.test(s) })
  }
  
  
  
  
  function blocksOf(text) { var rx = /```[a-zA-Z]*[ \t]*\n?([\s\S]*?)```/g, m, out = []; while ((m = rx.exec(String(text || '')))) { out.push(m[1].replace(/\s+$/, '')); out.push.apply(out, callerKeyBlocks(m[1])) } return out }
  
  
  
  var CALLER_KEYS = /^(file|filename|path|find|old|text|new|content|body|note):[ \t]?(.*)$/
  function callerKeyBlocks(body) {
    var lines = String(body || '').split('\n'), first = (lines.filter(function (l) { return l.trim() }))[0] || ''
    if (!/^[ \t]*([a-z_][a-z0-9_]*:[ \t]*|tool:[ \t]*[a-z_][a-z0-9_]*[ \t]*)$/.test(first)) return []
    var got = {}, key = null, n = 0
    lines.forEach(function (l) { var m = CALLER_KEYS.exec(l); if (m) { key = m[1]; got[key] = m[2]; n++; return } if (key) got[key] += '\n' + l })
    if (n < 2) return []
    return Object.keys(got).map(function (k) { return got[k].replace(/^\n+|\s+$/g, '') }).filter(function (v) { return v.length >= 40 })
  }
  
  
  
  function callerUnwrap(v, blocks) {
    var fs = String(v).match(/```/g) || []; if (fs.length !== 2) return null
    var m = /```[a-zA-Z0-9_-]*[ \t]*\n?([\s\S]*?)```/.exec(v); if (!m) return null
    var body = m[1].replace(/\s+$/, ''), best = null, sc = 0
    blocks.forEach(function (b) { var s = b === body ? 1 : lineSim(body, b); if (s > sc) { sc = s; best = b } })
    return sc >= 0.9 ? best : null
  }
  
  
  function callerUnstring(input, schema) {
    var props = (schema && schema.properties) || {}, out = {}, parsed = []
    Object.keys(input || {}).forEach(function (k) {
      var v = input[k], want = props[k] && props[k].type
      if (typeof v === 'string' && (want === 'array' || want === 'object')) {
        var p; try { p = JSON.parse(v) } catch (_) { p = undefined }
        if (want === 'array' ? Array.isArray(p) : (p && typeof p === 'object' && !Array.isArray(p))) { out[k] = p; parsed.push(k); return }
      }
      out[k] = v
    })
    return { input: out, parsed: parsed }
  }
  function lineSim(a, b) { var A = String(a).split('\n').map(nows).filter(Boolean), B = String(b).split('\n').map(nows).filter(Boolean); if (!A.length || !B.length) return 0; var set = {}; B.forEach(function (l) { set[l] = (set[l] || 0) + 1 }); var hit = 0; A.forEach(function (l) { if (set[l]) { set[l]--; hit++ } }); return 2 * hit / (A.length + B.length) }
  
  
  
  
  
  
  
  
  function wordsOf(s) { return String(s || '').toLowerCase().match(/[a-z0-9']+/g) || [] }
  
  
  
  
  
  
  var CALLER_AIM_OF = { sq_draft: { ask: 1 }, sq_fix: { ask: 1 } }
  
  function callerCopied(input, text, his, tool) {
    var aimOf = CALLER_AIM_OF[tool] || {}
    var hay = nows(String(text || '') + '\n' + String(his || '')), blocks = blocksOf(text), bad = [], swapped = [], echoed = []
    var known = {}; wordsOf(String(text || '') + ' ' + String(his || '')).forEach(function (w) { known[w] = 1 })
    var echo = function (v) { if (v.length > 300 || /\n/.test(v) || /[;{}=<>]/.test(v)) return false; var ws = wordsOf(v); if (ws.length < 4) return false; var k = ws.filter(function (w) { return known[w] }).length; return k / ws.length >= 0.7 }
    var walk = function (v, key) {
      if (typeof v === 'string') {
        
        
        
        if (CALLER_AIM[key] || aimOf[key] || v.length < 40) return v
        var un = callerUnwrap(v, blocks); if (un != null) { swapped.push(key + ' (unwrapped)'); return un }
        if (hay.indexOf(nows(v)) > -1) return v
        var best = '', sc = 0; blocks.forEach(function (b) { var s = lineSim(v, b); if (s > sc) { sc = s; best = b } })
        if (sc >= 0.9) { swapped.push(key); return best }
        if (echo(v)) { echoed.push(key); return v }
        bad.push(key); return v
      }
      if (Array.isArray(v)) return v.map(function (x) { return walk(x, key) })
      if (v && typeof v === 'object') { var o = {}; Object.keys(v).forEach(function (k) { o[k] = walk(v[k], k) }); return o }
      return v
    }
    var out = walk(input || {}, '')
    return bad.length ? { bad: bad } : { input: out, swapped: swapped, echoed: echoed }
  }
  
  
  
  
  
  
  
  var CALLER_SYS = 'You are the TYPIST. A planner (Gemma) already decided what to do and wrote it below in their own words. ' +
    'Your one job: make the tool call(s) that carry out their step, exactly. Copy file paths from the FILES list (fix a garbled path to the one ' +
    'in the list). Copy code and prose they wrote VERBATIM into the payload; do not rewrite, shorten or improve it. ' +
    'If their step names several actions, make one call per action, in order. Make the call(s) now; no explanation.'
  function callerPrompt(text, files, his, open) {
    return CALLER_SYS + '\n\nHIS WORDS (the human): ' + String(his || '(not given)') + '\n\nOPEN FILE: ' + (open || '(none)') + '\nFILES: ' + ((files && files.length) ? files.join(', ') : '(none listed)') +
      '\n\nTHE PLANNER\'S STEP (Gemma\'s own words):\n' + String(text || '')
  }
  function callerMenu(tools) { return (tools || []).map(function (t) { return t && typeof t === 'object' ? Object.assign({}, t, { description: String(t.description || '').split('\ntemplate:')[0].trim().slice(0, 300) }) : t }) }
  
  
  
  
  
  
  
  
  
  
  
  function callerGrammar(tools) {
    var U = (typeof window !== 'undefined' && window.TOOL_USE) || {}, all = [], reads = []
    ;(tools || []).forEach(function (t) {
      var nm = t && (t.name || (t.function && t.function.name)); if (!nm) return
      var sc = (t.input_schema || t.parameters || (t.function && t.function.parameters)) || { type: 'object', properties: {} }
      var one = { type: 'object', properties: { name: { const: nm }, arguments: sc }, required: ['name', 'arguments'], additionalProperties: false }
      all.push(one); if ((U[nm] || {}).klass === 'read') reads.push(one)
    })
    if (!all.length) return null
    var shapes = [{ type: 'array', prefixItems: [{ anyOf: all }], minItems: 1, maxItems: 1, items: false }]
    if (reads.length) shapes.push({ type: 'array', prefixItems: [{ anyOf: reads }, { anyOf: all }], minItems: 2, maxItems: 2, items: false })
    return { type: 'object', properties: { calls: { anyOf: shapes } }, required: ['calls'], additionalProperties: false }
  }
  function callerFromGrammar(text) {   
    var o; try { o = JSON.parse(String(text || '').trim()) } catch (_) { return [] }
    return (o && Array.isArray(o.calls) ? o.calls : []).filter(function (c) { return c && typeof c.name === 'string' }).map(function (c, i) {
      return { id: 'grammar_' + Date.now().toString(36) + '_' + i, name: c.name, input: c.arguments && typeof c.arguments === 'object' ? c.arguments : {} }
    })
  }
  
  function callerOne(calls) {
    calls = (calls || []).filter(function (c) { return c && c.name })
    if (calls.length === 1) return calls[0]
    if (calls.length === 2) { var U = (typeof window !== 'undefined' && window.TOOL_USE) || {}, k0 = (U[calls[0].name] || {}).klass; if (k0 === 'read') return calls[1] }
    return null
  }
  
  
  function callerTyped(raw, text, have, his, tools) {
    var c = callerOne(raw); if (!c) return { none: raw && raw.length ? 'typed ' + raw.length + ' calls' : 'typed no call' }
    if (!have[c.name]) return { none: 'typed ' + c.name + ', not on the menu' }
    if (c.input && c.input._unparsed) return { none: 'its arguments did not parse' }
    var sch = (tools || []).filter(function (t) { return t && (t.name === c.name || (t.function && t.function.name === c.name)) })[0]
    var us = callerUnstring(c.input, sch && (sch.input_schema || sch.parameters || (sch.function && sch.function.parameters)))
    var cp = callerCopied(us.input, text, his, c.name); if (cp.bad) return { none: 'it would have written ' + cp.bad.join(', ') + ' itself (not in the planner\'s words or the human\'s): dropped' }
    return { call: { name: c.name, input: cp.input, whole: true, swapped: cp.swapped, echoed: cp.echoed, parsed: us.parsed } }
  }
  
  function callerFixed(call) {
    return (call.swapped && call.swapped.length ? ' (their block swapped in: ' + call.swapped.join(', ') + ')' : '') +
      (call.echoed && call.echoed.length ? ' (an echo, one line: ' + call.echoed.join(', ') + ')' : '') +
      (call.parsed && call.parsed.length ? ' (a list typed as a string, parsed: ' + call.parsed.join(', ') + ')' : '')
  }
  function callerLog(row) { try { if (typeof window !== 'undefined' && window.OZ_OUTCOMES) window.OZ_OUTCOMES.put(Object.assign({ kind: 'caller' }, row)) } catch (_) {} }
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  var CALLER_MODELS = { haiku: 'claude-haiku-5-5', sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5' }
  var CALLER_CLIMB = { off: [], local: [], haiku: ['haiku'], sonnet: ['haiku', 'sonnet'], opus: ['haiku', 'opus'] }
  var CALLER_TOPS = ['off', 'local', 'haiku', 'sonnet', 'opus'], CALLER_TOP_DEFAULT = 'haiku', CALLER_CLOUD_CAP = 2
  function callerLocal(agentId) { try { var p = typeof window !== 'undefined' && window.pickProvider ? window.pickProvider(agentId) : null; return !!p && p.id === 'local' } catch (_) { return false } }
  function callerTop(agentId) {
    var v = ballGet('oz_caller_top_' + agentId); if (CALLER_TOPS.indexOf(v) > -1) return v
    return ballGet('oz_caller_' + agentId) === '0' ? 'off' : CALLER_TOP_DEFAULT   
  }
  function callerOn(agentId) { return callerTop(agentId) !== 'off' && callerLocal(agentId) }
  function callerClimb(agentId) { return ballGet('toto_anthropic_key') ? CALLER_CLIMB[callerTop(agentId)] || [] : [] }
  
  
  
  
  
  
  
  
  
  
  
  
  
  var STRIKES_OUT = 3
  function umpire(o) {
    o = o || {}
    var who = String(o.who || 'assistant'), job = String(o.job || ''), strikes = [], notes = []
    var put = o.log || function (row) { try { if (typeof window !== 'undefined' && window.OZ_OUTCOMES) window.OZ_OUTCOMES.put(row) } catch (_) {} }
    function row(kind, call, why) { try { put({ kind: kind, call: call, bot: who, job: job.slice(0, 200), why: String(why || '').slice(0, 300), strikes: strikes.length }) } catch (_) {} }
    var U = {
      strike: function (why) {
        if (U.out) return U.state()
        strikes.push(String(why || 'a miss')); row('strike', 'strike', why)
        if (strikes.length >= STRIKES_OUT) U.out = true
        return U.state()
      },
      foul: function (why) { notes.push({ call: 'foul', why: String(why || '') }); row('foul', 'foul', why); return U.state() },
      ball: function (why) { notes.push({ call: 'ball', why: String(why || '') }); row('foul', 'ball', why); return U.state() },
      out: false,
      
      state: function () {
        return { who: who, job: job, strikes: strikes.length, out: U.out, tried: strikes.slice(), noted: notes.slice(),
          back: U.out ? who + ' is out on "' + job.slice(0, 80) + '" after ' + STRIKES_OUT + ' strikes: ' + strikes.join(' · ') + (notes.length ? ' (and ' + notes.length + ' noted, not counted: ' + notes.map(function (n) { return n.call + ' ' + n.why }).join(' · ') + ')' : '') : '' }
      }
    }
    return U
  }
  
  
  
  async function toolCaller(o) {
    var t0 = Date.now(), text = String(o.text || ''), names = o.names || [], have = {}; names.forEach(function (n) { have[n] = 1 })
    var p = callerPlain(text, names)
    if (p) { callerLog({ bot: o.agentId, rung: 1, form: p.form, tool: p.call ? p.call.name : '', decision: p.call ? 'call' : 'hand back: ' + p.unsure, ms: Date.now() - t0 }); return p }
    if (!callerWants(text)) return null
    var tools = callerMenu(o.tools), msgs = [{ role: 'user', content: callerPrompt(text, o.files, o.his, o.open) }], tried = ['rung 2']
    
    var eng = o.engine || (typeof window !== 'undefined' && window.engineRaw)
    if (eng) {
      var t2 = Date.now(), r2 = null
      
      
      
      var gram = o.grammar === false ? null : callerGrammar(tools), how = gram ? 'grammar' : 'free'
      
      
      
      
      var ac = typeof AbortController !== 'undefined' ? new AbortController() : null, typed = 0, room = text.length * 1.5 + 2000, ran = false
      if (ac && o.signal) { if (o.signal.aborted) ac.abort(); else o.signal.addEventListener('abort', function () { ac.abort() }) }
      var sink2 = function (c, isR) { if (isR || !gram || !ac) return; typed += String(c || '').length; if (typed > room && !ran) { ran = true; ac.abort() } }
      try { r2 = await eng({ agentId: o.agentId, bare: true, temperature: 0, schema: gram || undefined, tools: tools, messages: msgs, signal: ac ? ac.signal : o.signal, nopace: true, tag: 'typist', onChunk: sink2 }) } catch (e) { r2 = { error: String((e && e.message) || e) } }
      if (ran && r2 && !r2.error) { r2.calls = []; how = 'grammar (stopped: a runaway past ' + Math.round(room) + ' chars)' }
      if (gram && !ran && r2 && r2.error && !(o.signal && o.signal.aborted)) {
        how = 'free (the grammar was refused: ' + String(r2.error).slice(0, 80) + ')'
        try { r2 = await eng({ agentId: o.agentId, bare: true, temperature: 0, tools: tools, messages: msgs, signal: o.signal, nopace: true, tag: 'typist', onChunk: function () {} }) } catch (e) { r2 = { error: String((e && e.message) || e) } }
      } else if (gram && !ran && r2 && !r2.error && !(r2.calls && r2.calls.length)) r2.calls = callerFromGrammar(r2.text)
      
      
      var d2 = r2 && !r2.error ? callerTyped(r2.calls, text, have, o.his, tools) : { none: 'error: ' + ((r2 && r2.error) || 'no answer') }
      
      callerLog({ bot: o.agentId, rung: 2, form: 'typed', tool: d2.call ? d2.call.name : '', decision: d2.call ? 'call' + callerFixed(d2.call) : 'none: ' + d2.none, ms: Date.now() - t2, cost: 0, how: how, model: (r2 && r2.model) || '' })
      if (d2.call) return { call: Object.assign(d2.call, { form: 'typed' }), rung: 2, form: 'typed' }
    }
    
    var b = o.budget || {}, climb = o.climb || callerClimb(o.agentId)
    for (var i = 0; i < climb.length; i++) {
      if ((b.callerCloud || 0) >= CALLER_CLOUD_CAP) break
      b.callerCloud = (b.callerCloud || 0) + 1
      var who = climb[i], model = CALLER_MODELS[who], t3 = Date.now(), r3 = null; tried.push(who)
      try {
        if (o.cloud) r3 = await o.cloud(model, msgs, tools)
        else {
          var W = window.OZ_TOOLWIRE, key = ballGet('toto_anthropic_key'), tap = function () {}; tap.agent = o.agentId
          tap.nocache = true   
          
          
          
          
          
          
          
          var sys3 = CALLER_SYS, msgs3 = [{ role: 'user', content: callerPrompt(text, o.files, o.his, o.open).slice(CALLER_SYS.length).replace(/^\s+/, '') }]
          var tr = await W.stream('anthropic', 'https://api.anthropic.com/v1/messages', key, model, msgs3, sys3, tools, tap, o.signal)
          r3 = { calls: tr.calls, usage: tr.usage }
          try { if (window.OZ_METER && window.OZ_METER.spend) window.OZ_METER.spend({ bot: o.agentId, provider: 'anthropic', model: model, usage: tr.usage || null, estIn: Math.round(msgs[0].content.length / 4), estOut: 0, tag: 'the tool caller · ' + who }) } catch (_) {}
        }
      } catch (e) { r3 = { error: String((e && e.message) || e) } }
      
      var d3 = r3 && !r3.error ? callerTyped(r3.calls, text, have, o.his, tools) : { none: 'error: ' + ((r3 && r3.error) || 'no answer') }
      callerLog({ bot: o.agentId, rung: 3, form: 'typed-' + who, tool: d3.call ? d3.call.name : '', decision: d3.call ? 'call' + callerFixed(d3.call) : 'none: ' + d3.none, ms: Date.now() - t3, model: model, usage: (r3 && r3.usage) || null })
      if (d3.call) return { call: Object.assign(d3.call, { form: 'typed-' + who }), rung: 3, form: 'typed-' + who }
    }
    
    var line = 'your words say you are acting, but no tool call came with them, and the desk could not make one from your words alone (tried: ' + tried.join(', ') + '). Make the call yourself, or tell the human what is missing.'
    callerLog({ bot: o.agentId, rung: tried.length > 1 ? 3 : 2, form: 'nothing typed', tool: '', decision: 'hand back: ' + line, ms: Date.now() - t0 })
    return { unsure: line, rung: tried.length > 1 ? 3 : 2, form: 'nothing typed' }
  }

  
  
  
  
  
  
  
  
  var HAND_BUILD = /\b(write|writing|add|adding|create|creating|implement|implementing|build|building|fill(?:ing)? in|put|putting|code|draft|drafting|make|making|generate|stub(?:bing)? out|set(?:ting)? up|finish|finishing|type|typing)\b/i
  var HAND_CODE = /\b(constructor|constructors|method|methods|getter|getters|setter|setters|field|fields|class|loop|variable|main|function|javadoc|doc comments?|override|super|import|array|list|switch|return|printf?|println|test|tests|validation|exception|file|line|lines|step)\b|\b[A-Z][a-z]+(?:[A-Z][a-z]+)+\b|\w+\(\)/
  var HAND_BOX = /\b(the|your|his|their|my) box\b|\bbox bot\b/i
  var HAND_TEACH = /\byourself\b|^\s*(try|you|go ahead and|now you)\b|\byou (can|could|should|need to|might) (write|add|type|put|code)\b/i
  var HAND_NEG = /\b(not|don't|do not|never|won't|without|instead of|before you|no need)\b/i
  
  
  
  
  
  function handCall(src) {
    var m = /^\s*(sq_draft|squiggy_task|mc_stage)\s*[({]([\s\S]*)[)}]\s*;?\s*$/.exec(String(src || '')); if (!m) return null
    var body = m[2].replace(/<\|"\|>/g, '"'), args = {}, re = /(\w+)\s*[=:]\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|([^,\s)}]+))/g, a
    while ((a = re.exec(body))) args[a[1]] = (a[2] != null ? a[2] : a[3] != null ? a[3] : a[4]).replace(/\\(["'\\])/g, '$1').replace(/\\n/g, '\n')
    var ask = args.ask || args.task || args.text || ''
    if (!ask && args.code) ask = 'Put this code in the file, where it belongs:\n\n' + args.code
    if (!ask) return null
    return { ask: ask, file: args.file || '', at: args.at || '', why: 'a ' + m[1] + ' call written in the chat' }
  }
  
  
  
  
  
  function kickNotes(answer) {
    var lines = String(answer || '').replace(/```[\s\S]*?```/g, '').split('\n'), out = [], cur = null
    for (var i = 0; i < lines.length; i++) {
      var m = /^\s*(?:[-*>]\s*)?(?:\*\*)?\s*to\s+(BOX|PLAN|HIL)\s*(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*)$/i.exec(lines[i])
      if (m) { cur = { to: m[1].toUpperCase(), text: m[2].trim() }; out.push(cur); continue }
      if (cur && lines[i].trim()) cur.text += (cur.text ? '\n' : '') + lines[i].trim(); else cur = null
    }
    
    
    out.forEach(function (n) {
      var m = /^([\s\S]*?)\s*(?:←|<-)\s*([^\n]+)/.exec(n.text); if (!m) return
      var src = m[2].trim(), p
      n.target = m[1].replace(/[`*]/g, '').trim()
      if ((p = /\bPLAN\s+step\s+(\d+)/i.exec(src))) n.src = { kind: 'plan', n: +p[1] }
      else if ((p = /\bBRIEF\s+(?:Part\s+)?([A-Z0-9]+)\b/i.exec(src))) n.src = { kind: 'brief', part: p[1].toUpperCase() }
      else if ((p = /\blines?\s+(\d+)\s*[–-]\s*(\d+)/i.exec(src))) n.src = { kind: 'lines', a: +p[1], b: +p[2] }
      if (n.src) n.why = src
    })
    return out.filter(function (n) { return n.text })
  }
  function kickHandoff(answer) {
    var text = String(answer || '')
    
    
    
    
    
    var fences = []; text.replace(/```([^\n]*)\n([\s\S]*?)```/g, function (_, lang, body) { if (body.trim() && !/^\s*(sh|bash|zsh|shell|console|terminal)\b/i.test(lang)) fences.push(body.replace(/\s+$/, '')) ; return '' })
    for (var f = fences.length - 1; f >= 0; f--) { var c = handCall(fences[f]); if (c) return c }
    var lastLine = text.replace(/```[\s\S]*?```/g, '').trim().split('\n').pop() || ''
    var c2 = handCall(lastLine.replace(/^`|`$/g, '')); if (c2) return c2
    if (fences.length) return { ask: 'Put this code from the chat into the open file, where it belongs:\n\n' + fences.join('\n\n'), why: 'code in the chat' }
    var plain = text.replace(/`[^`\n]*`/g, function (m) { return m.replace(/[.!?]/g, ' ') })   
    var sentences = plain.split(/(?<=[.!?\n])\s+/), pick = ''
    for (var i = 0; i < sentences.length; i++) {
      var raw = sentences[i].trim(); if (!raw) continue
      if (HAND_TEACH.test(raw) || HAND_NEG.test(raw)) continue
      if ((HAND_BUILD.test(raw) && (HAND_CODE.test(raw) || HAND_BOX.test(raw))) || (HAND_BOX.test(raw) && /\b(send|sending|hand|handing|pass|passing|give|giving)\b/i.test(raw))) pick = raw   
    }
    if (!pick) return null
    var ask = pick.replace(/^(so|ok(?:ay)?|now|next|then|great|alright|sure)[,:]?\s+/i, '').replace(/^(i'll|i will|let me|let's|we'll|we can|i can|shall i|want me to|should i)\s+/i, '').replace(/\?\s*$/, '.')
    return { ask: ask.charAt(0).toUpperCase() + ask.slice(1), why: 'said in the chat' }
  }

  var API = {
    MAP: MAP,
    lintReads: lintReads,
    lintDone: lintDone,   
    kickNotes: kickNotes,   
    kickHandoff: kickHandoff,   
    kickProse: kickProse,   
    umpire: umpire, STRIKES_OUT: STRIKES_OUT,   
    toolCaller: toolCaller,   
    callerOn: callerOn, callerTop: callerTop, callerClimb: callerClimb, callerLocal: callerLocal, CALLER_TOPS: CALLER_TOPS, CALLER_MODELS: CALLER_MODELS,
    _callerGrammar: callerGrammar, _callerFromGrammar: callerFromGrammar,   
    _callerPlain: callerPlain, _callerWants: callerWants, _callerCopied: callerCopied, _callerTyped: callerTyped,
    pathsIn: pathsIn,
    pick: pick,
    sniff: sniff,
    nearTool: nearTool,   
    kickRef: kickRef,     
    kickPlan: kickPlan,   
    lintPlan: lintPlan,   
    kindOf: kindOf,
    lintCli: lintCli,
    lintJson: lintJson,   
    kickJson: kickJson,   
    ball: BALL,           
    offTrack: offTrack,
    whenWhichClue: whenWhichClue,
    cliContentClue: cliContentClue,
    
    _quotedBody: quotedBody,
    _hasHeredoc: hasHeredoc,
    _unbalancedQuotes: unbalancedQuotes,
    _stripHeredocBodies: stripHeredocBodies
  }

  
  
  
  
  
  
  if (typeof window !== 'undefined') window.OZ_LANE = Object.assign(window.OZ_LANE || {}, API)
  if (typeof module !== 'undefined' && module.exports) module.exports = API

})()
