










;(function () {
  const errs = []
  window.addEventListener('error', e => errs.push({
    msg: String(e.message).slice(0, 300),
    src: String(e.filename || '').split('/').slice(-2).join('/'),
    line: e.lineno || 0,
  }))
  window.addEventListener('unhandledrejection', e => errs.push({
    msg: 'unhandledrejection: ' + String((e.reason && e.reason.message) || e.reason).slice(0, 300),
  }))

  
  const WORST = /(delete|destroy|remove|drop|push|deploy|publish|save.?out|export|send|trash)/i
  function census (label) {
    const P = window.OZ_PROFILE
    return {
      label, at: Date.now(), errors: errs.slice(),
      OZ_PROFILE: P ? { name: P.name, suites: P.suites || null, greenroom: !!P.greenroom, drawer: !!P.drawer } : String(P),
      REG_agents: (window.REG && window.REG.agents) ? window.REG.agents.map(a => a.id) : 'MISSING',
      CARD_BUILDERS: window.CARD_BUILDERS ? Object.keys(window.CARD_BUILDERS).sort() : 'MISSING',
      AGENT_DATA: window.AGENT_DATA ? Object.keys(window.AGENT_DATA).length : 'MISSING',
      AGENT_BARS_has_vogel: !!(window.AGENT_BARS && window.AGENT_BARS.vogel),
      
      
      AGENT_BARS_missing: ((window.REG && window.REG.agents) || []).map(a => a.id).filter(id => !(window.AGENT_BARS && window.AGENT_BARS[id])),
      
      
      SEED_FOLLOWED: window.OZ_SEED_FOLLOWED || [], SEED_BEHIND: window.OZ_SEED_BEHIND || [], SEED_HAND: window.OZ_SEED_HAND || [],   
      TOOL_USE: window.TOOL_USE ? Object.keys(window.TOOL_USE).length : 'MISSING',
      
      
      
      OZ_LANE_wall: !!(window.OZ_LANE && window.OZ_LANE.canWrite && window.OZ_LANE.canRead),
      OZ_LANE_maze: !!(window.OZ_LANE && window.OZ_LANE.offTrack && window.OZ_LANE.pick),
      
      
      
      
      
      
      SPEND: (function () { try { const M = window.OZ_METER; if (!M || !M.spendTotals) return 'MISSING'; const t = M.spendTotals(M.spendRows(), M.prices()); Object.keys(t).forEach(k => { delete t[k].by_model }); return Object.assign({ file: M.spendFile(), prices_as_of: (M.prices() || {}).as_of || null }, t) } catch (e) { return 'error ' + e.message } })(),
      WHERE_TO_LOOK: 'port/where-to-look.md',
      RECORDERS: ['port/last-que.txt (the que\'s raw reply + the menu it was handed)', 'port/last-reply.txt (the chat phase\'s raw reply)', 'port/boot-report.json (this file)'],
      
      
      
      
      
      
      
      GOALIES: (function () {
        try {
          var L = window.OZ_LANE || {}
          return Object.keys(L).filter(function (k) {
            return typeof L[k] === 'function' && /^(sniff|kick|lint|offTrack)/.test(k)
          }).sort()
        } catch (e) { return 'organ failed: ' + e.message }
      })(),
      TOOL_IDS: window.TOOL_USE ? Object.keys(window.TOOL_USE).sort() : [],
      
      
      RAW_RECORD: (function () { try { return window.OZ_L0 ? window.OZ_L0.status() : 'OZ_L0 not loaded' } catch (e) { return 'status threw: ' + (e && e.message) } })(),
      
      
      TYPING_SENSE: (function () { try { return window.OZ_TYPING ? window.OZ_TYPING.status() : { on: false, why: 'OZ_TYPING not loaded' } } catch (e) { return 'status threw: ' + (e && e.message) } })(),
      
      
      
      
      TOOL_DEBT: (function () {
        var d = window.OZ_TOOL_DEBT || { klass: [], readback: [], broken: [] }
        var n = window.TOOL_USE ? Object.keys(window.TOOL_USE).length : 0
        return { of: n, no_klass: d.klass.length, no_readback: d.readback.length, refused: d.broken,
                 
                 
                 
                 worst: d.klass.filter(function (t) { return WORST.test(t) }) }
      })(),
      
      
      
      CONTROL_DEBT: (function () {
        try { if (!window.OZ_CONTROLS) return 'OZ_CONTROLS not loaded'; var r = window.OZ_CONTROLS.read({ max: 1 })
          return { of: r.n, unnamed: r.unnamed, worst: window.OZ_CONTROLS.unnamed(20) } } catch (e) { return 'census threw: ' + (e && e.message) }
      })(),
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      TOOLS_schema: (function () { try { return window.OZ_SCHEMA ? window.OZ_SCHEMA.census() : 'OZ_SCHEMA not loaded' } catch (e) { return 'census threw: ' + (e && e.message) } })(),
      
      
      
      
      
      
      
      
      TOOL_HOME: (function () {
        try { var tk = (window.TOOLKITS && window.TOOLKITS.tools) || {}, f = window.OZ_TOOL_FILE || {}, out = {}
          Object.keys(window.TOOL_USE || {}).forEach(function (id) { out[id] = { card: (tk[id] && tk[id].card) || null, file: f[id] || null } })
          
          Object.keys(tk).forEach(function (id) { if (!out[id] && tk[id] && tk[id].card === null) out[id] = { card: null, file: null, fence: true } })
          return out } catch (e) { return { error: e.message } }
      })(),
      CARDS: (function () {
        try {
          var M = window.OZ_CARD_MANIFEST; if (!M) return 'OZ_CARD_MANIFEST not loaded'
          var have = {}
          document.querySelectorAll('script[src], link[rel="stylesheet"][href]').forEach(function (e) { have[String(e.getAttribute('src') || e.getAttribute('href')).split('?')[0]] = 1 })
          var state = function (files) { var n = files.filter(function (f) { return have[f] }).length; return n === files.length ? 'loaded' : n ? 'PARTIAL ' + n + '/' + files.length : 'cut' }
          var out = { cards: {}, agents: {}, HELD_NOT_MADE: [] }
          Object.keys(M.cards || {}).forEach(function (d) { out.cards[d] = state(M.cards[d].files || []) })
          Object.keys(M.agents || {}).forEach(function (a) { out.agents[a] = state(M.agents[a] || []) })
          var made = window.TOOL_USE || {}, kit = (window.TOOLKITS && window.TOOLKITS.tools) || {}
          
          
          ;((window.REG && window.REG.agents) || []).forEach(function (r) {
            var rec = (window.AGENT_DATA || {})[r.id] || {}
            ;(rec.tools || []).forEach(function (t) { if (!made[t] && !(kit[t] && kit[t].card === null)) out.HELD_NOT_MADE.push(r.id + ':' + t) })
          })
          return out
        } catch (e) { return 'organ failed: ' + e.message }
      })(),
      MMMM_unbacked_paths: (function () {
        try {
          var log = JSON.parse(localStorage.getItem('toto_unbacked') || '[]') || []
          if (!log.length) return []
          return log.slice(-6).map(function (e) { return e.bot + ': ' + (e.paths || []).join(' \u00b7 ') })
        } catch (e) { return 'organ failed: ' + e.message }
      })(),
      MMMM_empty_cards: (function () {
        try {
          var tk = (window.TOOLKITS && window.TOOLKITS.tools) || {}, out = []
          var counts = {}
          Object.keys(tk).forEach(function (t) { var c = tk[t] && tk[t].card; if (c) counts[c] = (counts[c] || 0) + 1 })
          Object.keys(window.AGENT_DATA || {}).forEach(function (id) {
            var nav = (window.AGENT_DATA[id].nav) || []
            nav.forEach(function (c) { if (!counts[c]) out.push(id + ':' + c) })
          })
          return out
        } catch (e) { return 'organ failed: ' + e.message }
      })(),
      
      
      
      
      
      
      
      
      
      
      MMMM_empty_parts: (function () {
        try {
          var parts = window.OZ_CARD_PARTS || {}
          if (!Object.keys(parts).length) return []
          var tk = (window.TOOLKITS && window.TOOLKITS.tools) || {}, out = []
          Object.keys(parts).forEach(function (card) {
            var declared = parts[card] || [], counts = {}, untagged = []
            Object.keys(tk).forEach(function (t) {
              if (!tk[t] || tk[t].card !== card) return
              var pt = tk[t].part || ''
              if (pt === '*') return   
              if (!pt) { untagged.push(t); return }
              counts[pt] = (counts[pt] || 0) + 1
            })
            declared.forEach(function (pt) { if (!counts[pt]) out.push(card + ':' + pt + ' — declared, ZERO beans') })
            Object.keys(counts).forEach(function (pt) {
              if (declared.indexOf(pt) < 0) out.push(card + ':' + pt + ' — ' + counts[pt] + ' bean(s) on a section the card does not declare')
            })
            if (untagged.length) out.push(card + ': ' + untagged.length + ' bean(s) carry no part — ' + untagged.slice(0, 6).join(' '))
          })
          return out
        } catch (e) { return 'organ failed: ' + e.message }
      })(),
      
      
      
      
      MMMM_drift: (function () {
        try {
          if (!(window.compileChart && window.OZ_TOOL_MENU && window.AGENT_DATA)) return 'not loaded yet'
          var out = []
          Object.keys(window.AGENT_DATA).forEach(function (id) {
            var nav = window.AGENT_DATA[id].nav || []
            if (!nav.length) return
            var chart = window.compileChart(id) || ''
            var sect = chart.split('─── YOUR TOOLS ───')[1] || ''
            var chartIds = {}
            sect.split('\n').forEach(function (l) { var m = l.match(/^- (?:[a-z0-9-]+ )?([a-z][a-z0-9_]+) — /); if (m && m[1] !== 'attach') chartIds[m[1]] = 1 })
            var menuIds = {}
            
            
            
            window.OZ_TOOL_MENU(id, nav).forEach(function (l) { var m = l.match(/^\S+ (\S+) — /); if (m && m[1] !== 'look_up') menuIds[m[1]] = 1 })
            Object.keys(menuIds).forEach(function (t) { if (!chartIds[t]) out.push(id + ': menu has ' + t + ', chart does not') })
          })
          return out
        } catch (e) { return 'organ failed: ' + e.message }
      })(),
      
      
      
      MMMM_stale_prose: (function () {
        try {
          var use = window.TOOL_USE || {}, out = []
          var SKIP = /^(toto_|oz_|snek_|bbm_|web_search$|image_generate$)/
          Object.keys(window.AGENT_DATA || {}).forEach(function (id) {
            var a = window.AGENT_DATA[id]
            ;['persona', 'backstory', 'baked', 'role'].forEach(function (f) {
              var txt = typeof a[f] === 'string' ? a[f] : ''
              var m = txt.match(/\b[a-z]+_[a-z0-9_]+\b/g) || []
              m.forEach(function (t) { if (!use[t] && !SKIP.test(t) && out.indexOf(id + ':' + t) < 0) out.push(id + ':' + t) })
            })
          })
          return out.slice(0, 30)
        } catch (e) { return 'organ failed: ' + e.message }
      })(),
      
      
      
      SUITES_LIVE: (function () {
        try { return window.OZ_SUITE_STATE ? window.OZ_SUITE_STATE().map(function (x) {
          return x.id + ' [' + (x.ids.join(' ') || 'NO IDS') + ']' +
            ' intent=' + (x.intent ? 'open' : 'shut') + ' real=' + (x.real ? 'open' : 'shut') +
            (x.live.length ? ' live=' + x.live.join(',') : '')
        }) : 'not loaded yet' } catch (e) { return 'organ failed: ' + e.message }
      })(),
      
      
      
      
      
      
      
      
      
      MMMM_no_template: (function () {
        try {
          var use = window.TOOL_USE || {}, out = []
          Object.keys(use).forEach(function (id) {
            var clue = String((use[id] || {}).clue || '')
            var i = clue.indexOf('template:')
            if (i < 0) { out.push(id + ' — no template line'); return }
            var j = clue.indexOf('{', i); if (j < 0) { out.push(id + ' — template has no {}'); return }
            var depth = 0, k = j
            
            
            
            
            var inStr = false, esc = false
            for (; k < clue.length; k++) { var ch = clue[k]
              if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue }
              if (ch === '"') inStr = true; else if (ch === '{') depth++; else if (ch === '}') { depth--; if (!depth) break } }
            try { var t = JSON.parse(clue.slice(j, k + 1))
                  if (!t || typeof t !== 'object') out.push(id + ' — template is not an object')
                  else if (!t.tool) out.push(id + ' — template names no tool')
            } catch (e) { out.push(id + ' — template will not parse: ' + String(e.message).slice(0, 40)) }
          })
          return out
        } catch (e) { return 'organ failed: ' + e.message }
      })(),
      OZ_PORT_IN: typeof window.OZ_PORT_IN,
      HIL_pending: (() => { try { const j = JSON.parse(localStorage.getItem('toto_hil_pending') || '{}'); return Object.keys(j).map(b => b + ':' + j[b].length + ' — ' + (j[b][0] && j[b][0].label || '')) } catch (_) { return 'unreadable' } })(),   
      AIOL_seating: ((window.REG && window.REG.agents) || []).map(a => { let k = false; try { k = !!(window.pickProvider && window.pickProvider(a.id)) } catch (_) {} return a.id + (k ? ':key' : ':NOKEY') + ((window.agentIsOpen && window.agentIsOpen(a.id)) ? '+open' : '') }),
      
      
      DOM_aiol_gags: Array.from(document.querySelectorAll('.aiol-gag svg')).map(p => { const r = p.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height) }),
      
      
      
      DOM_bars: Array.from(document.querySelectorAll('.agent-bar')).map(b => { const r = b.getBoundingClientRect(); const h = b.querySelector('.ab-head'); const hr = h ? h.getBoundingClientRect() : { width: 0, height: 0 }; return (b.dataset.agent || '?') + '@' + (b.dataset.edge || '?') + (b.classList.contains('collapsed') ? '/coll' : '/open') + ' bar=' + Math.round(r.width) + 'x' + Math.round(r.height) + ' head=' + Math.round(hr.width) + 'x' + Math.round(hr.height) + ' orient=' + (b.dataset.orient || '?') }),
    }
  }
  function write (label) {
    if (window.OZ_FRAME) return   
    try {
      const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
      c && c.invoke && c.invoke('sandbox_write', { name: 'port/boot-report.json', content: JSON.stringify(census(label), null, 1) })
      
      
      
      
      
      
      
      if (window.OZ_WHERE) c && c.invoke && c.invoke('sandbox_write', { name: 'port/where-to-look.md', content: window.OZ_WHERE })
    } catch (_) {}
  }
  window.addEventListener('load', () => { write('load'); setTimeout(() => write('load+3s'), 3000) })
  
  
  window.OZ_BLACKBOX_WRITE = label => { try { setTimeout(() => write(String(label || 'event')), 60) } catch (_) {} }   
})()


















;(function () {
  const p = n => String(n).padStart(2, '0'), d = new Date()
  const SESSION = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes())
  const ROLL = 1200000
  let lines = [], size = 0, part = 1, n = 0, turns = 0, timer = null
  const turnOf = {}, sysOf = {}, sysSeen = {}
  
  
  
  
  
  
  
  let askNow = ''
  const askOf = {}
  const fnv = str => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) } return (h >>> 0).toString(16).padStart(8, '0') }   
  const fileName = () => 'port/outcomes-' + SESSION + (part > 1 ? '-' + part : '') + '.jsonl'
  function flush () {
    if (timer) { clearTimeout(timer); timer = null }
    try { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__); c && c.invoke && lines.length && c.invoke('sandbox_write', { name: fileName(), content: lines.join('\n') + '\n' }) } catch (_) {}
  }
  
  
  
  
  
  const SAY = { tok: 'tokens_in_estimate', turns: 'messages_sent' }
  const SAY_KIND = { end: { calls: 'model_calls', attempts: 'rounds' } }
  const LEGEND = { kind: 'legend', fields: {
    at: 'when the row was written (ISO time)', n: 'row number in this session (also: row)', turn: 'this bot\'s turn id, session#count',
    ask_id: 'the id of THEIR ask (or the rig\'s) this row belongs to: the top-level turn\'s own id', sys: 'hash of the system prompt (also: system_hash; the text is the kind sys row)',
    kind: 'what the row is: turn · end · note · fire · native · chat · que · runner · check · pick · menu · sys · grade · draft · tool_error · kick · chain · askback · done_lint · caller (28 Nov: the tool caller, one row per decision: rung · form · tool · decision · ms) · typist (its rung-2 side call, as sent and answered) · legend',
    tok: 'the input tokens, estimated as characters ÷ 4 (also: tokens_in_estimate); usage is the provider\'s own count',
    turns: 'how many messages the call sent (also: messages_sent)', extra: 'the phase rules that rode the tail of the last message',
    msgs: 'on a fire row: the call as JSON, cut at 1500 (args is the whole call); on a slim call: the messages sent, each cut at 3000',
    reply: 'the model\'s whole reply, cut at 8000 (a fire row: the tool\'s answer, cut at 4000)', menu: 'hash of the tool menu the call was handed (the kind menu row lists it); menu_n: how many tools',
    args: 'a fire row\'s whole call, as run after the gate', by: 'on a turn row: who sent it, when said (rig = the port\'s human road)',
    'end.calls': 'model calls this turn spent (also: model_calls; a confer counts as one)', 'end.attempts': 'rounds (also: rounds)',
    'grade.of': 'call = their press on a green button (verdict pressed · denied); absent = a box draft (landed · edited · copied · replaced)',
    'draft.aim': 'where the draft was asked to land (a line, "above 6"); it was `at` until 26 Nov and overwrote the row\'s time' } }
  let legendDone = false
  function put (row) {
    try {
      row = row || {}
      if (!legendDone) { legendDone = true; put(Object.assign({}, LEGEND)) }   
      const bot = String(row.bot || '')
      if (row.kind === 'turn') turnOf[bot] = SESSION + '#' + (++turns)
      if (row.kind === 'turn') { const ch = Array.isArray(row.chain) ? row.chain : []; askOf[bot] = ch.length ? (askOf[ch[ch.length - 1]] || askNow || turnOf[bot]) : turnOf[bot]; if (!ch.length) askNow = turnOf[bot] }   
      
      
      if (row.kind === 'fire' && window.OZ_DEAD_RX) row.dead = window.OZ_DEAD_RX.test(String(row.reply || '').split('\n')[0])
      
      
      
      
      const brain = (window.OZ_METER && window.OZ_METER.lastBrain && window.OZ_METER.lastBrain(bot)) || null
      const o = Object.assign({ at: new Date().toISOString(), n: ++n, row: n, turn: turnOf[bot] || '', ask_id: askOf[bot] || askNow || '', sys: sysOf[bot] || '', system_hash: sysOf[bot] || '', model: brain ? brain.model : '', provider: brain ? brain.provider : '' }, row)
      const say = Object.assign({}, SAY, SAY_KIND[o.kind] || {}); Object.keys(say).forEach(k => { if (k in o && !(say[k] in o)) o[say[k]] = o[k] })
      const line = JSON.stringify(o)
      if (size + line.length > ROLL && lines.length) { flush(); part++; lines = []; size = 0 }
      lines.push(line); size += line.length + 1
      if (!timer) timer = setTimeout(flush, 1000)
    } catch (_) {}
  }
  
  function head (bot, system) {
    try {
      const s = String(system || ''); if (!s) return
      const h = fnv(s); sysOf[bot] = h
      if (sysSeen[h]) return
      sysSeen[h] = 1; put({ kind: 'sys', bot: bot, hash: h, text: s })
    } catch (_) {}
  }
  
  
  
  
  
  const menuSeen = {}
  function menu (bot, names) {
    try {
      const list = (Array.isArray(names) ? names : []).map(String).filter(Boolean).sort(); if (!list.length) return ''
      const h = fnv(list.join('\n'))
      
      
      
      if (!menuSeen[h]) { menuSeen[h] = 1; put({ kind: 'menu', bot: bot, hash: h, menu_n: list.length, tools: list }) }
      return h
    } catch (_) { return '' }
  }
  
  
  const ids = bot => ({ turn: turnOf[String(bot || '')] || '', ask_id: askOf[String(bot || '')] || askNow || '' })
  
  window.OZ_OUTCOMES = { put: put, head: head, menu: menu, ids: ids, flush: flush, file: fileName, rows: () => lines.map(l => { try { return JSON.parse(l) } catch (_) { return null } }).filter(Boolean) }
  window.addEventListener('beforeunload', flush)
})()



















;(function () {
  const p = n => String(n).padStart(2, '0'), d = new Date()
  const SESSION = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes())
  const ROLL = 1200000
  let lines = [], size = 0, part = 1, timer = null
  const seenTool = {}
  
  
  
  
  
  
  const prevOf = {}
  const fnv = str => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) } return (h >>> 0).toString(16).padStart(8, '0') }   
  const fileName = () => 'port/hands-corpus-' + SESSION + (part > 1 ? '-' + part : '') + '.jsonl'
  
  const WET_NAME = /\b(pass ?word|passcode|pass ?phrase|ssn|social security|tax ?id|account ?(?:number|no|num)|routing|iban|swift|card ?(?:number|no|num)|credit card|cvv|cvc|csc|security code|pin|otp|one ?time (?:code|password)|verification code)\b/i
  
  const TOKEN = /\b(?:sk|pk|rk)-[\w-]{12,}|\b(?:ghp|gho|ghs|ghu|github_pat|glpat|xox[abprs])[_-][\w-]{12,}|\bAKIA[0-9A-Z]{16}\b|\bAIza[\w-]{30,}|\beyJ[\w-]{6,}\.[\w-]{6,}\.[\w-]{6,}|[A-Za-z0-9+/=_-]{40,}/g
  const spaced = s => String(s == null ? '' : s).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[^A-Za-z0-9]+/g, ' ')
  const cleanStr = v => { let t = String(v).replace(TOKEN, m => '[key-shaped, ' + m.length + ' ch]'); return t.length > 4000 ? t.slice(0, 4000) + ' …[cut at 4000 of ' + t.length + ' ch]' : t }
  const clean = (v, depth) => {
    if (v == null || typeof v === 'number' || typeof v === 'boolean') return v
    if (typeof v === 'string') return cleanStr(v)
    if ((depth || 0) > 4) return '[deeper than 4]'
    if (Array.isArray(v)) return v.slice(0, 200).map(x => clean(x, (depth || 0) + 1))
    if (typeof v === 'object') { const o = {}; for (const k of Object.keys(v).slice(0, 100)) o[k] = WET_NAME.test(spaced(k)) ? '[wet]' : clean(v[k], (depth || 0) + 1); return o }
    return String(v)
  }
  function flush () {
    if (timer) { clearTimeout(timer); timer = null }
    try { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__); c && c.invoke && lines.length && c.invoke('sandbox_write', { name: fileName(), content: lines.join('\n') + '\n' }) } catch (_) {}
  }
  function line (row) {
    const l = JSON.stringify(Object.assign({ at: new Date().toISOString() }, row))
    if (size + l.length > ROLL && lines.length) { flush(); part++; lines = []; size = 0 }
    lines.push(l); size += l.length + 1
    if (!timer) timer = setTimeout(flush, 1000)
  }
  
  
  
  function call (r) {
    try {
      r = r || {}; const tool = String(r.tool || ''), bot = String(r.bot || '')
      let hash = ''
      try {
        const sc = window.OZ_SCHEMA && window.OZ_SCHEMA.forBot ? (window.OZ_SCHEMA.forBot(bot).find(x => x.name === tool) || null) : null
        const clue = (((window.TOOL_USE || {})[tool]) || {}).clue || ''
        const tut = { description: sc ? sc.description : '', input_schema: sc ? sc.input_schema : null, clue: clue }
        hash = fnv(JSON.stringify(tut))
        if (!seenTool[hash]) { seenTool[hash] = 1; line({ kind: 'tool', tool: tool, hash: hash, offered: !!sc, tutorial: tut }) }
      } catch (_) {}
      const first = String(r.out == null ? '' : r.out).split('\n')[0]
      const id0 = (window.OZ_OUTCOMES && window.OZ_OUTCOMES.ids) ? window.OZ_OUTCOMES.ids(bot) : { turn: '' }   
      const pv = prevOf[bot] && id0.turn && prevOf[bot].turn === id0.turn ? prevOf[bot] : null
      prevOf[bot] = { turn: id0.turn, step: pv ? pv.step + 1 : 1, tool: tool, result: r.err ? 'error' : 'ok', first_line: cleanStr(first).slice(0, 200) }
      
      const id = (window.OZ_OUTCOMES && window.OZ_OUTCOMES.ids) ? window.OZ_OUTCOMES.ids(bot) : { turn: '', ask_id: '' }
      
      line({ kind: 'call', turn: id.turn, ask_id: id.ask_id, bot: bot, strip: (window.OZ_PROFILE && window.OZ_PROFILE.name) || 'desk', tool: tool, tutorial: hash, tutorial_hash: hash, args: clean(r.args || {}),
        
        args_ran: r.argsRan ? clean(r.argsRan) : undefined,   
        kicked: !!r.kicked, kick_form: r.kickForm || undefined, again: !!r.again, verdict: r.err ? cleanStr(first).slice(0, 300) : 'ok', result: r.err ? 'error' : 'ok', ms: r.ms,
        step: prevOf[bot].step, previous: pv ? { tool: pv.tool, result: pv.result, first_line: pv.first_line } : null })
    } catch (_) {}
  }
  window.OZ_HANDS_CORPUS = { call: call, flush: flush, file: fileName, rows: () => lines.map(l => { try { return JSON.parse(l) } catch (_) { return null } }).filter(Boolean) }
  window.addEventListener('beforeunload', flush)
})()
