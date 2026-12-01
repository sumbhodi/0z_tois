





















;(function (root) {
  'use strict'

  let LAST = []   

  const norm = s => String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9%?'\- ]/g, ' ').replace(/\s+/g, ' ').trim()
  const QUESTION = /^(is|are|what|whats|what's|where|wheres|where's|which|how|hows|how's|do|does|did|can i see)\b/
  const EDGE_WORDS = [[/\b(left)\b/, 'left'], [/\b(right)\b/, 'right'], [/\b(top|up top)\b/, 'top'], [/\b(bottom|down below)\b/, 'bottom'],
    [/\b(middle|center|centre|desk|back)\b/, 'desk']]

  function oneOff(a, b) {   
    if (a === b || Math.abs(a.length - b.length) > 1) return false
    if (a.length === b.length) { const d = [...a].map((c, i) => c !== b[i] ? i : -1).filter(i => i > -1)
      return d.length === 1 || (d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]) }
    const [s, l] = a.length < b.length ? [a, b] : [b, a]
    for (let i = 0; i < l.length; i++) if (l.slice(0, i) + l.slice(i + 1) === s) return true
    return false
  }

  
  function names(world) {
    const out = []
    ;[['card', world.cards], ['bot', world.bots], ['suite', world.suites]].forEach(([kind, ids]) =>
      (ids || []).forEach(id => { const n = norm(String(id).replace(/[-_]/g, ' ')); if (n) out.push({ id, kind, n }) }))
    return out.sort((x, y) => y.n.length - x.n.length)
  }

  
  function aim(clause, world, skipped) {
    let s = ' ' + clause + ' '; const hits = []
    names(world).forEach(t => {
      const rx = new RegExp('(^|\\s)' + t.n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s|$)')
      const m = rx.exec(s)
      
      if (m && !hits.some(h => h.id === t.id)) { hits.push({ id: t.id, kind: t.kind, at: m.index, end: m.index + m[0].length }); s = s.slice(0, m.index) + ' '.repeat(m[0].length) + s.slice(m.index + m[0].length) }   
    })
    
    const STOP = /^(bigger|smaller|larger|close|right|bottom|middle|center|centre|theme|skin|focus|chunky|please|screen|everything|again|reset)$/
    s.split(' ').filter(w => w.length >= 5 && !STOP.test(w)).forEach(w => {
      const near = names(world).filter(t => !/\s/.test(t.n) && oneOff(w, t.n))
      const ids = [...new Set(near.map(t => t.id))]
      if (ids.length === 1 && !hits.some(h => h.id === ids[0])) { hits.push({ id: ids[0], kind: near[0].kind, repaired: w, at: s.indexOf(w) }); s = s.replace(w, ' ') }
      else if (ids.length > 1) skipped.push({ part: w, why: '"' + w + '" is one letter off from ' + ids.join(' and ') + ': which one? (I never guess)' })
    })
    
    if (!hits.length && /\b(it|them|that|those|this)\b/.test(s) && LAST.length && /\b(open|show|close|hide|dock|move|put|send|pin|slide|park|stick)\b/.test(s))
      LAST.forEach(id => hits.push({ id, kind: 'card', last: true, at: 0 }))
    hits.sort((x, y) => x.at - y.at)   
    return { hits, rest: s.replace(/\s+/g, ' ').trim() }
  }

  function plan(say, world) {
    world = world || {}
    const skins = (world.skins || []).map(norm)
    const heard = norm(say)
    const out = { heard, steps: [], skipped: [], ask_back: '' }
    if (!heard) { out.ask_back = 'say what to do with the screen, for example: ' + examples().slice(0, 3).join(' · '); return out }

    
    if (QUESTION.test(heard) || /\?$/.test(String(say || '').trim())) {
      if (/\b(what can|help|which tools|what tools)\b/.test(heard)) out.steps.push({ door: 'ui_help', body: { tool: 'ui_help' }, said: 'what the desk can do' })
      else out.steps.push({ door: 'ui_explain', body: { tool: 'ui_explain' }, said: 'what is on the screen (a question reads, it never acts)' })
      return out
    }

    
    
    const clauses = []
    heard.split(/\s*(?:,|;|\band then\b|\bthen\b|\balso\b|\band (?=(?:open|close|hide|show|dock|move|put|send|make|zoom|switch|turn|use|dress|reset)\b))\s*/).filter(Boolean).forEach(c => {
      const edges = new Set(EDGE_WORDS.filter(([rx]) => rx.test(c)).map(([, e]) => e))
      const verb = (/\b(dock|move|put|send|pin|slide|park|stick)\b/.exec(c) || [])[1]
      if (edges.size < 2 || !/\band\b/.test(c)) return clauses.push(c)
      c.split(/\s+and\s+/).forEach((part, i) => clauses.push(i && verb && !new RegExp('\\b' + verb + '\\b').test(part) ? verb + ' ' + part : part))   
    })
    clauses.forEach(c => {
      const before = out.steps.length
      
      
      if (NEG.test(c.replace(/\bcan'?t (read|see)\b|\bcannot (read|see)\b/g, ''))) { out.skipped.push({ part: c, why: 'there is a "not" in "' + c + '", so I did nothing with it. Say what to do.' }); return }
      const { hits, rest } = aim(c, world, out.skipped)
      const cards = hits.filter(h => h.kind !== 'skin')
      const on = !/\b(off|stop|no more|disable|turn off|without)\b/.test(rest)

      
      let z = null
      if (/\b(reset (the )?zoom|normal size|actual size|100 ?%|zoom reset)\b/.test(rest)) z = 'reset'
      else if (/\b(bigger|larger|zoom in|enlarge|grow|blow (it )?up|can'?t read|hard to read|too small)\b/.test(rest)) z = 'bigger'
      else if (/\b(smaller|zoom out|shrink|too big)\b/.test(rest) && !/\bbuttons?\b|\btargets?\b/.test(rest)) z = 'smaller'
      if (z && !/\b(buttons?|targets?)\b/.test(rest)) {
        const n = z === 'reset' ? 1 : /\ba lot\b|\bway\b|\bmuch\b|\breally\b/.test(rest) ? 3 : 1
        for (let i = 0; i < n; i++) out.steps.push({ door: 'ui_zoom', body: { tool: 'ui_zoom', dir: z }, said: 'zoom ' + z + (n > 1 ? ' (' + (i + 1) + ' of ' + n + ')' : '') })
      }

      
      if (/\b(focus mode|keyboard mode|keyboard travel|arrow keys?)\b/.test(rest)) out.steps.push({ door: 'ui_access', body: { tool: 'ui_access', mode: 'focus', on }, said: 'focus mode ' + (on ? 'on' : 'off') })
      if (/\b(chunky|fat(ter)? (buttons?|targets?)|big(ger)? (buttons?|targets?)|larger (buttons?|targets?)|(buttons?|targets?) (bigger|larger|fatter))\b/.test(rest)) out.steps.push({ door: 'ui_access', body: { tool: 'ui_access', mode: 'chunky', on }, said: 'chunky ' + (on ? 'on' : 'off') })

      
      const themeWord = /\b(theme|skin|dress|style|look|colou?rs?)\b/.test(rest)
      
      
      const sk = themeWord && skins.find(k => new RegExp('\\b' + k + '\\b').test(rest))
      if (sk) out.steps.push({ door: 'ui_skin', body: { tool: 'ui_skin', skin: sk }, said: 'theme ' + sk })
      else if (themeWord && /\b(theme|skin)\b/.test(rest)) out.skipped.push({ part: c, why: 'which theme? ' + (world.skins || []).join(' · ') })

      
      if (/\b(explain|map) (the )?(screen|desk)\b|\bi'?m lost\b|\bwhere am i\b/.test(rest)) out.steps.push({ door: 'ui_explain', body: { tool: 'ui_explain' }, said: 'map the screen' })
      if (/\b(list|show me) (the )?(desk )?tools\b/.test(rest)) out.steps.push({ door: 'ui_help', body: { tool: 'ui_help' }, said: 'the desk tools' })

      
      const edge = (EDGE_WORDS.find(([rx]) => rx.test(rest)) || [])[1]
      const moveVerb = /\b(dock|move|put|send|pin|slide|park|stick)\b/.test(rest)
      if (edge && (moveVerb || /\b(to|on|in) the\b/.test(rest)) && !z) {
        if (cards.length) cards.forEach(h => out.steps.push({ door: 'ui_dock', body: { tool: 'ui_dock', card: h.id, edge }, said: h.id + ' to ' + (edge === 'desk' ? 'the middle' : 'the ' + edge) + (h.repaired ? ' (you said "' + h.repaired + '")' : '') + (h.last ? ' (the one you just named)' : '') }))
        else out.skipped.push({ part: c, why: 'move what? name the card' })
      } else if (moveVerb && !cards.length) out.skipped.push({ part: c, why: 'move what, and where? left · right · top · bottom · the middle' })
      else if (moveVerb && !edge) out.skipped.push({ part: c, why: 'move ' + cards.map(h => h.id).join(' and ') + ' where? left · right · top · bottom · the middle' })

      
      const shut = /\b(close|hide|put away|dismiss|shut|get rid of|take away)\b/.test(rest)
      const open = /\b(open|show|pull up|bring up|bring in|launch|start|get me|i need)\b/.test(rest)
      
      
      
      let oc = cards
      if ((open || shut) && !(edge && moveVerb)) {
        const vm = (shut ? /\b(close|hide|put away|dismiss|shut|get rid of|take away)\b/ : /\b(open|show|pull up|bring up|bring in|launch|start|get me|i need)\b/).exec(' ' + c + ' ')
        const vAt = vm ? vm.index : 0
        oc.filter(h => !h.last && h.at < vAt).forEach(h => out.skipped.push({ part: h.id, why: '"' + h.id + '" comes before the verb, so I left it. Say "' + (shut ? 'close ' : 'open ') + h.id + '" if you meant it.' }))
        oc = oc.filter(h => h.last || h.at >= vAt)
        const pair = oc.find((h, i) => oc[i + 1] && !/\S/.test((' ' + c + ' ').slice(h.end, oc[i + 1].at)))
        if (pair) { const nx = oc[oc.indexOf(pair) + 1]; out.skipped.push({ part: pair.id + ' ' + nx.id, why: '"' + pair.id + ' ' + nx.id + '": the ' + pair.id + ' card, the ' + nx.id + ' card, or both? (I never guess)' }); oc = oc.filter(h => h !== pair && h !== nx) }
      }
      if ((open || shut) && !(edge && moveVerb)) {
        
        if (oc.length) oc.forEach(h => out.steps.push({ door: 'ui_open', body: { tool: 'ui_open', card: h.id, on: !shut }, said: (shut ? 'close ' : 'open ') + h.id + (h.kind === 'bot' ? ' (a bot)' : h.kind === 'suite' ? ' (a suite)' : '') + (h.repaired ? ' (you said "' + h.repaired + '")' : '') + (h.last ? ' (the one you just named)' : '') }))
        else if (cards.length) {}   
        else if (!z && !/\b(focus|chunky|tools)\b/.test(rest)) out.skipped.push({ part: c, why: (shut ? 'close' : 'open') + ' what? I know these names: ' + names(world).map(t => t.id).slice(0, 24).join(' · ') })
      }

      if (cards.length && !cards.every(h => h.last)) LAST = cards.map(h => h.id)
      if (out.steps.length === before && !out.skipped.some(k => k.part === c || c.indexOf(k.part) > -1))
        out.skipped.push({ part: c, why: cards.length ? 'what should I do with ' + cards.map(h => h.id).join(' and ') + '? open · close · dock left' : 'I did not understand "' + c + '". ' + KNOW })
    })
    if (!out.steps.length && !out.ask_back) out.ask_back = 'nothing done. ' + KNOW
    return out
  }

  const NEG = /\b(not|never|nothing|without|cannot|don'?t|doesn'?t|didn'?t|won'?t|wouldn'?t|shouldn'?t|isn'?t|aren'?t|can'?t)\b/   
  const KNOW = 'I know: open · close · dock <card> left/right/top/bottom/middle · bigger · smaller · reset zoom · theme <name> · focus mode on/off · chunky on/off · explain the screen.'
  function examples() {
    return ['open monaco', 'close the tutor', 'dock monaco on the left', 'make everything bigger', 'a lot smaller', 'reset zoom',
      'switch the theme to clinical', 'focus mode on', 'chunky off', 'open monaco, then dock it left', 'what is on the screen?']
  }
  function forget() { LAST = [] }

  const API = { plan, examples, forget, oneOff }
  root.OZ_GUI = API
  
  
  
  
  
  
  if (typeof module !== 'undefined' && module.exports) module.exports = API
})(typeof window !== 'undefined' ? window : globalThis)
