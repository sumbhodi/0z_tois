






































;(function () {
  'use strict'

  var NAME_OK = /^[a-zA-Z0-9_-]{1,64}$/
  var OPTIONAL = /\boptional\b|\bomit\b|\bleave\b[^.]{0,12}\bout\b|\bleft out\b|\bdefault\b|\bmay be\b|\bif you (?:have|know|want)\b/i

  
  function templatesOf(clue) {
    var s = String(clue == null ? '' : clue), out = [], at = 0
    for (;;) {
      var i = s.indexOf('template:', at); if (i < 0) break
      var j = s.indexOf('{', i); if (j < 0) break
      var between = s.slice(i + 9, j)
      if (/\S/.test(between.replace(/\n/, ''))) { at = i + 9; continue }           
      var depth = 0, k = j, inStr = false, esc = false
      for (; k < s.length; k++) {
        var ch = s[k]
        if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue }
        if (ch === '"') inStr = true
        else if (ch === '{') depth++
        else if (ch === '}') { depth--; if (!depth) break }
      }
      try { var o = JSON.parse(s.slice(j, k + 1)); if (o && typeof o === 'object' && !Array.isArray(o)) out.push(o) } catch (_) {}
      at = k + 1
    }
    return out
  }

  function typeOf(v) {
    if (typeof v === 'number') return { type: 'number' }
    if (typeof v === 'boolean') return { type: 'boolean' }
    if (Array.isArray(v)) { var it = v.length ? typeOf(v[0]) : { type: 'string' }; return { type: 'array', items: it.type === 'object' ? { type: 'object' } : { type: it.type } } }
    if (v && typeof v === 'object') return { type: 'object' }
    return { type: 'string' }
  }

  
  function noteFor(key, keys, lines) {
    var esc = function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }
    var mine = new RegExp('(?:^|[\\s(/])(?:[\\w]+/)*' + esc(key) + '(?:/[\\w]+)*\\s*:\\s*')
    var others = keys.filter(function (k) { return k !== key }).map(esc)
    var next = others.length ? new RegExp('[.;,]?\\s+(?:\\(optional\\)\\s*)?(?:' + others.join('|') + ')\\s*:\\s') : null
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i], m = mine.exec(l); if (!m) continue
      var rest = l.slice(m.index + m[0].length)
      if (next) { var n = next.exec(rest); if (n) rest = rest.slice(0, n.index + 1) }
      var optional = /\(optional\)\s*$/.test(l.slice(0, m.index + 1)) || /^-\s*\(optional\)/.test(l) && l.indexOf(key) < 24
      return { text: rest.trim(), optional: optional }
    }
    return null
  }

  function enumOf(note) {
    var m = /^((?:"[^"]+"\s*\|\s*)+"[^"]+")/.exec(String(note || '')); if (!m) return null
    if (/^\s*\|/.test(note.slice(m[0].length))) return null                          
    return m[1].split('|').map(function (x) { return x.trim().replace(/^"|"$/g, '') })
  }

  
  function parse(clue) {
    var tpls = templatesOf(clue)
    if (!tpls.length) return null
    var keys = []
    tpls.forEach(function (t) { Object.keys(t).forEach(function (k) { if (k !== 'tool' && keys.indexOf(k) < 0) keys.push(k) }) })
    var lines = String(clue).split('\n').filter(function (l) { return /^\s*-\s/.test(l) })
    
    
    
    var REQ = {}, OPT = {}
    String(clue).split('\n').forEach(function (l) {
      if (!/^\s*-\s*(required|optional)\s*:/i.test(l)) return
      l.replace(/^\s*-\s*/, '').split(/\s+\u00b7\s+/).forEach(function (seg) {
        var m = /^(required|optional)\s*:\s*(.+)$/i.exec(seg.trim()); if (!m) return
        m[2].split(/[,\s]+/).map(function (x) { return x.replace(/[."'`]/g, '').trim() }).filter(Boolean).forEach(function (k) { (m[1].toLowerCase() === 'required' ? REQ : OPT)[k] = 1 })
      })
    })
    
    
    String(clue).replace(/\bpass\s+"([A-Za-z_]\w*)"/g, function (m, k) { if (!OPT[k]) REQ[k] = 1; return m })
    var props = {}, required = [], guessed = []
    keys.forEach(function (k) {
      var eg; for (var i = 0; i < tpls.length; i++) if (Object.prototype.hasOwnProperty.call(tpls[i], k)) { eg = tpls[i][k]; break }
      var p = typeOf(eg), n = noteFor(k, keys, lines), text = n ? n.text : ''
      var en = p.type === 'string' ? enumOf(text) : null
      if (en) p.enum = en
      var egText = (typeof eg === 'string' && eg.length <= 80 && !/^<.*>$/.test(eg)) ? ' e.g. ' + JSON.stringify(eg) : ''
      p.description = (text || k) + (en ? '' : egText)
      var inAll = tpls.every(function (t) { return Object.prototype.hasOwnProperty.call(t, k) })
      if (REQ[k]) required.push(k)
      else if (OPT[k]) {   }
      else if (/\brequired\b/i.test(text)) required.push(k)
      else if ((n && n.optional) || OPTIONAL.test(text)) {   }
      else { guessed.push(k); if (inAll) required.push(k) }
      props[k] = p
    })
    return { keys: keys, props: props, required: required, guessed: guessed }
  }

  var W = typeof window !== 'undefined' ? window : null
  var _memo = {}
  function of(id) {
    if (!W) return null
    var u = (W.TOOL_USE || {})[id]; if (!u) return null
    var clue = String(u.clue || '')
    if (_memo[id] && _memo[id].clue === clue && _memo[id].args === u.args) return _memo[id].out
    var kit = ((W.TOOLKITS && W.TOOLKITS.tools) || {})[id] || {}
    var parsed = parse(clue), declared = u.args && typeof u.args === 'object' ? u.args : null
    var schema = declared
      ? (declared.type === 'object' ? declared : { type: 'object', properties: declared, required: Object.keys(declared).filter(function (k) { return declared[k] && declared[k].required !== false }) })
      : parsed ? { type: 'object', properties: parsed.props, required: parsed.required }
      : { type: 'object', properties: {} }
    if (declared && declared.type !== 'object') Object.keys(schema.properties).forEach(function (k) { var c = Object.assign({}, schema.properties[k]); delete c.required; schema.properties[k] = c })
    var out = {
      name: id,
      description: [String(kit.blurb || '').trim(), clue.trim(), u.next ? 'AFTER THIS: ' + u.next : ''].filter(Boolean).join('\n\n').slice(0, 6000),
      input_schema: schema,
      part: String(u.part || kit.part || ''),   
      guessed: declared ? [] : (parsed ? parsed.guessed : []),
      why: declared ? 'declared' : parsed ? 'template' : 'none'
    }
    _memo[id] = { clue: clue, args: u.args, out: out }
    return out
  }

  
  function lookUp() {
    var live = (W && W.searchEnginesLive ? W.searchEnginesLive() : null) || ['wikipedia', 'duckduckgo']
    return { name: 'look_up', part: 'look', guessed: [], why: 'declared',
      description: 'Look something up on the free desks (no key needed). Use it only when your own tools cannot answer. Read the top result it hands back, and name your sources.',
      input_schema: { type: 'object', properties: { query: { type: 'string', description: 'what to look up, or a full https:// address to read' }, engine: { type: 'string', enum: live, description: 'which desk; left out = the first' } }, required: ['query'] } }
  }

  
  
  
  
  
  function conferWith(agentId) {
    var R = W && W.REG, P = W && W.OZ_PERM
    if (!R || !R.hasCap || !R.hasCap(agentId, 'delegate') || !W.confer) return null
    if (P && P.canDelegate && !P.canDelegate(agentId)) return null
    
    
    
    
    
    
    
    var shown = W.OZ_PROFILE && Array.isArray(W.OZ_PROFILE.agents) ? W.OZ_PROFILE.agents : null
    var who = Object.keys((W.AGENT_DATA) || {}).filter(function (b) { return b !== agentId && (!shown || shown.indexOf(b) > -1) && (!P || !P.canConfer || P.canConfer(agentId, b)) }).sort()
    if (!who.length) return null
    return { name: 'confer', part: 'confer', guessed: [], why: 'declared',
      description: 'Consult another bot and get its answer back, to use in your own reply (the human sees the consult in your bar). For a spec, a decision, a fact another bot holds. Brief it the way you would brief a colleague: what you need and why.',
      input_schema: { type: 'object', properties: { agent: { type: 'string', enum: who, description: 'which bot to consult' }, brief: { type: 'string', description: 'what you need from it, in a few lines' } }, required: ['agent', 'brief'] } }
  }

  
  function gateOff(key) { if (!key) return false; try { return (W.localStorage || localStorage).getItem(key) === '0' } catch (_) { return false } }
  function held(agentId) {
    var tools = (W && W.TOOLKITS && W.TOOLKITS.tools) || {}, a = (W && W.AGENT_DATA && W.AGENT_DATA[agentId]) || {}
    var granted = a.tools || [], nav = a.nav || []
    return Object.keys(tools).filter(function (t) {
      return tools[t] && (granted.indexOf(t) > -1 || nav.indexOf(tools[t].card) > -1)                 
        && !(W.WS_BURNED && W.WS_BURNED.is(agentId, t))
        && !gateOff(tools[t].gate)                                                                     
        && (W.TOOL_USE || {})[t] && (W.TOOL_USE[t]).run && NAME_OK.test(t)                           
    }).sort()
  }
  function forBot(agentId) {
    if (!W) return []
    var list = held(agentId).map(of).filter(Boolean)
    
    
    
    
    
    
    
    
    
    
    
    
    ;['add_note', 'edit_me', 'attach', 'second_look'].forEach(function (id) {
      if (list.some(function (s) { return s.name === id })) return
      if (W.WS_BURNED && W.WS_BURNED.is(agentId, id)) return
      if (!((W.TOOL_USE || {})[id] && W.TOOL_USE[id].run && NAME_OK.test(id))) return
      var s = of(id); if (s) list.push(s)
    })
    list.sort(function (x, y) { return x.name < y.name ? -1 : x.name > y.name ? 1 : 0 })
    if (W.searchWeb && !list.some(function (s) { return s.name === 'look_up' })) list.push(lookUp())
    
    var cf = list.some(function (s) { return s.name === 'confer' }) ? null : conferWith(agentId); if (cf) list.push(cf)
    
    return boxed(agentId, list)
  }

  
  
  
  
  
  
  
  
  
  
  function boxesKey(agentId) { return 'toto_boxes_' + agentId }
  function boxesOpened(agentId) { try { var v = JSON.parse((W.localStorage || localStorage).getItem(boxesKey(agentId)) || '[]'); return Array.isArray(v) ? v : [] } catch (_) { return [] } }
  function boxesOpen(agentId, box) { var o = boxesOpened(agentId); if (o.indexOf(box) < 0) { o.push(box); o.sort(); try { (W.localStorage || localStorage).setItem(boxesKey(agentId), JSON.stringify(o)) } catch (_) {} } return o }
  
  
  
  
  
  
  
  
  
  var LANE_OWN = { add_note: 1, edit_me: 1, attach: 1, look_up: 1, confer: 1, open_toolbox: 1, second_look: 1 }
  var POINTER_TOOLS = { note_read: 1, plan_read: 1 }   
  function recBoxes(agentId) { var b = agentId && ((W && W.AGENT_DATA && W.AGENT_DATA[agentId]) || {}).boxes; return b && typeof b === 'object' && !Array.isArray(b) ? b : null }
  function boxOf(name, agentId) {
    var rb = recBoxes(agentId)
    
    
    var laneOff = ((W && W.AGENT_DATA && W.AGENT_DATA[agentId]) || {}).lane_off
    
    
    
    
    
    if (POINTER_TOOLS[name] && ((W && W.AGENT_DATA && W.AGENT_DATA[agentId]) || {}).notes_pointers && !(W.ozPointersOn && W.ozPointersOn(agentId))) return '\u0000off'
    if (rb) { if (LANE_OWN[name]) return Array.isArray(laneOff) && laneOff.indexOf(name) > -1 ? '\u0000off' : ''; for (var k in rb) if (Array.isArray(rb[k]) && rb[k].indexOf(name) > -1) return k; return '\u0000off' }
    var u = ((W && W.TOOL_USE) || {})[name]; return (u && u.part) || ''
  }
  function openSet(agentId) {
    
    
    
    
    
    
    
    var rec = (W && W.AGENT_DATA && W.AGENT_DATA[agentId]) || {}, core = rec.open_boxes
    if (Array.isArray(rec.open_boxes_local)) { try { var pp = W.pickProvider ? W.pickProvider(agentId) : null; if (pp && pp.id === 'local') core = rec.open_boxes_local } catch (_) {} }
    return Array.isArray(core) ? core.concat(boxesOpened(agentId)) : null
  }
  function boxed(agentId, list) {
    var open = openSet(agentId); if (!open) return list
    var closed = {}
    
    var kept = list.filter(function (s) { var b = boxOf(s.name, agentId); if (b === '\u0000off') return false; if (!b || open.indexOf(b) > -1) return true; (closed[b] = closed[b] || []).push(s.name); return false })
    var names = Object.keys(closed).sort(); if (!names.length) return kept
    kept.push({ name: 'open_toolbox', part: '', guessed: [], why: 'declared',
      description: 'Open one more box of your tools, for the rest of this conversation. Closed now: ' + names.map(function (b) { return b + ' (' + closed[b].join(', ') + ')' }).join(' · ') + '. A tool from a closed box called by its name opens its box by itself.',
      input_schema: { type: 'object', properties: { name: { type: 'string', enum: names, description: 'the box to open' } }, required: ['name'] } })
    return kept
  }
  
  function closedBoxOf(agentId, name) {
    var open = openSet(agentId); if (!open) return ''
    
    var b = boxOf(name, agentId); if (!b || b === '\u0000off' || open.indexOf(b) > -1) return ''
    return held(agentId).indexOf(name) > -1 ? b : ''
  }
  function anthropic(list) { return (list || []).map(function (s) { return { name: s.name, description: s.description, input_schema: s.input_schema } }) }
  function openai(list) { return (list || []).map(function (s) { return { type: 'function', function: { name: s.name, description: s.description, parameters: s.input_schema } } }) }

  function census() {
    var ids = Object.keys((W && W.TOOL_USE) || {}), none = [], guessed = [], bad = []
    ids.forEach(function (id) {
      var s = of(id); if (!s) return
      if (!NAME_OK.test(id)) bad.push(id)
      if (s.why === 'none') none.push(id)
      s.guessed.forEach(function (k) { guessed.push(id + ':' + k) })
    })
    return { of: ids.length, none: none, guessed_count: guessed.length, guessed: guessed.slice(0, 60), badName: bad }
  }

  
  
  var API = { parse: parse, templatesOf: templatesOf, of: of, forBot: forBot, held: held, anthropic: anthropic, openai: openai, census: census, lookUp: lookUp, conferWith: conferWith,
    boxes: { opened: boxesOpened, open: boxesOpen, closedBoxOf: closedBoxOf, key: boxesKey } }
  if (W) W.OZ_SCHEMA = API
  if (typeof module !== 'undefined' && module.exports) module.exports = API
})()
