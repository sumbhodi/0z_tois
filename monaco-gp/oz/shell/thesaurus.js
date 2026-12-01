






















;(function () {
  const DEFAULTS = {
    
    
    
    
    
    
    
    look_up:            ['look up', 'look it up', 'look that up', 'web search', 'search the web', 'google it', 'google that', 'google this', 'google for', 'search google', 'search online', 'look online', 'search the internet', 'latest news on', 'current price', 'who won', 'what year did', 'is it true that'],
    
    yt_transcript:      ['youtube', 'youtu.be', 'transcript', 'lecture video', 'watch this'],
    learn_write_snippet:['sheet', 'cheat sheet', 'study sheet', 'key sheet', 'next quiz is', 'quiz tomorrow', 'make me the sheet'],
    class_file_write:   ['syllabus', 'file this under', 'assignment page', 'rubric'],
    
    
    prep_open:          ['prep sheet', 'seeing my therapist', 'appointment tomorrow', 'doctor tomorrow', 'start a prep'],
    prep_write:         ['add to the prep', 'bring up at the appointment', 'ask the doctor about'],
    transcript_clean:   ['appointment recording', 'clean this chunk', 'transcript chunk'],   
    transcript_notes:   ['notes page', 'recording has ended', 'finish the notes', 'calls to action'],
    
    food_save:          ['i ate', 'i just had', 'log it', 'log my', 'calories', 'for breakfast', 'for lunch', 'for dinner'],
    sleep_read:         ['my sleep', 'slept', 'sleep has been', 'how did i sleep'],
    exercise_read:      ['my exercise', 'i exercised', 'worked out', 'how much have i moved'],   
    exercise_save:      ['i ran', 'i lifted', 'workout', 'i walked', 'i biked'],
    
    tt_jump:            ['take me to', 'time travel', 'jump to', 'go back to the year', 'flip the clock'],
    alarm_draft:        ['set an alarm', 'wake me', 'alarm for'],
    timer_draft:        ['set a timer', 'timer for'],
    
    write_file:         ['make me a page', 'build a page', 'write a file', 'make a file', 'create a page'],
    preview:            ['show me the page', 'preview it', 'open it in the preview', 'let me see it'],
    ui_open:            ['open the', 'pull up the', 'show me the card', 'bring up the'],
    
    vault_list:         ['what is in the safe', 'what is in the vault', 'what would the vault pack', 'what is backed up'],
    vault_peek:         ['peek in the safe', 'what is in that box', 'what is in the box'],
    vault_save_out:     ['back up my settings', 'take my settings with me', 'export my settings', 'move my settings', 'put this in the safe', 'lock this away'],
    
    psv_read:           ['read this article', 'read this for me', 'what does this say', 'summarize this link'],
    feed_read:          ['what is in the paper', 'headlines', 'what is flowing', 'the wires'],
  }
  
  const TOKENS = { look_up: ['google', 'internet', 'website', 'online', 'lookup', 'search'] }
  
  
  
  const pasted = s => { const t = String(s == null ? '' : s); return t.length > 280 || t.split('\n').filter(l => l.trim()).length > 3 }
  
  
  const norm = s => ' ' + String(s == null ? '' : s).toLowerCase().replace(/[’']/g, "'").replace(/[.,:;!?()\[\]"“”—–]+/g, ' ').replace(/\s+/g, ' ') + ' '
  let cache = null, cacheAt = 0
  function table() {
    
    if (cache && Date.now() - cacheAt < 1000) return cache
    const out = {}
    Object.keys(DEFAULTS).forEach(k => { out[k] = DEFAULTS[k].slice() })
    try {
      const f = window.SANDBOX && window.SANDBOX['thesaurus.json']
      if (f && typeof f.data === 'string' && f.data.trim()) {
        const j = JSON.parse(f.data)
        Object.keys(j || {}).forEach(k => { if (Array.isArray(j[k])) out[k] = j[k].map(String) })
      }
    } catch (_) {}
    cache = out; cacheAt = Date.now(); return out
  }
  
  
  
  function hits(text, opts) {
    const t = norm(text), tb = table(), out = [], tok = !!(opts && opts.tokens), paste = !tok && pasted(text)
    Object.keys(tb).forEach(tool => {
      if (tool === 'look_up' && paste) return
      let best = null, at = -1
      ;(tok && TOKENS[tool] ? tb[tool].concat(TOKENS[tool]) : tb[tool]).forEach(p => { const i = t.indexOf(norm(p).trim().length ? ' ' + norm(p).trim() + ' ' : '§'); if (i > -1 && (!best || p.length > best.length)) { best = p; at = i } })
      if (best) out.push({ tool, phrase: best, at })
    })
    out.sort((a, b) => a.at - b.at)
    return out
  }
  
  function reachable(agentId, tool) {
    if (tool === 'look_up') return !!window.searchWeb
    const a = (window.AGENT_DATA && window.AGENT_DATA[agentId]) || {}
    const granted = a.tools || []
    if (granted.includes(tool)) return true
    
    const u = window.TOOL_USE && window.TOOL_USE[tool], tk = window.TOOLKITS && window.TOOLKITS.tools && window.TOOLKITS.tools[tool]
    const card = (tk && tk.card) || (u && u.card)
    const own = [...(a.nav || []), ...(Array.isArray(a.also) ? a.also : [])]
    return !!(card && (a.also === 'all' || own.includes(card)))
  }
  
  function tell(agentId, text) {
    const h = hits(text).filter(x => reachable(agentId, x.tool)).slice(0, 2)
    if (!h.length) return ''
    const line = h.map(x => `'${x.phrase}' → ${x.tool === 'look_up' ? 'web look_up' : x.tool}`).join(' · ')
    
    
    
    return `(the thesaurus heard ${line} — on your menu. the human asking IS the go-ahead: if that is the act, plan it this turn; do not ask whether to. say why not only if you will not)`
  }
  
  function spoke(agentId, text) { return hits(text).filter(x => reachable(agentId, x.tool)) }
  
  function tool(phrase, agentId) {
    
    const h = hits(' ' + phrase + ' ', { tokens: true }).filter(x => !agentId || reachable(agentId, x.tool))
    return h.length === 1 ? h[0].tool : ''
  }
  window.OZ_THESAURUS = { hits, tell, spoke, tool, table, DEFAULTS, TOKENS, pasted }
  
  
  
  try {
    if (window.makeTool) window.makeTool({ id: 'thesaurus_add', need: 'required: for, phrase', card: null, klass: 'write',
      readback: call => { try { const t = table(); const k = String((call && (call['for'] || call.target)) || '')   
        
        return k && t[k] ? k + ' now answers to ' + t[k].length + ' phrase(s): ' + t[k].slice(-4).join(' · ') : 'nothing on file for that tool' } catch (_) { return 'could not re-read the thesaurus' } },
      blurb: 'teach the thesaurus one phrase → one tool, after a use the human confirmed. it appends to sandbox/thesaurus.json; the human can prune it.',
      clue: 'add a trigger phrase for a tool.\ntemplate: { "tool": "thesaurus_add", "for": "look_up", "phrase": "what is the latest on" }\n- only after the human used those words and the tool was the right answer. never guess a phrase.',
      strike: call => {
        const k = String((call && (call['for'] || call.target)) || '').trim(), ph = String((call && call.phrase) || '').trim().toLowerCase()
        if (!k || !ph) return 'thesaurus_add: pass "for" (the tool) and "phrase".'
        if (k !== 'look_up' && !(window.TOOL_USE && window.TOOL_USE[k])) return 'thesaurus_add: "' + k + '" is not a registered tool — nothing added.'
        let j = {}; try { const f = window.SANDBOX && window.SANDBOX['thesaurus.json']; if (f && typeof f.data === 'string' && f.data.trim()) j = JSON.parse(f.data) } catch (_) { j = {} }
        const cur = Array.isArray(j[k]) ? j[k] : (DEFAULTS[k] || []).slice()
        if (cur.map(x => String(x).toLowerCase()).includes(ph)) return 'thesaurus_add: "' + ph + '" already points at ' + k + '.'
        cur.push(ph); j[k] = cur
        if (window.SANDBOX) window.SANDBOX['thesaurus.json'] = { kind: 'doc', ext: 'json', mime: '', data: JSON.stringify(j, null, 2) + '\n' }
        cache = null
        return 'thesaurus_add: "' + ph + '" → ' + k + ' (sandbox/thesaurus.json, ' + cur.length + ' phrases for it now).'
      } })
  } catch (_) {}
})()
