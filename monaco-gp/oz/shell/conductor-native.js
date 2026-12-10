



































;(function () {
  'use strict'
  const MAX_ROUNDS = 12
  
  
  
  
  
  
  
  
  const NATIVE_OK = { anthropic: 1, openai: 1, gemini: 1, groq: 1, mistral: 1, deepseek: 1, xai: 1, openrouter: 1, local: 1 }

  function pick(agentId) { try { return localStorage.getItem('toto_lane_' + agentId) || '' } catch (_) { return '' } }
  function lane(agentId) {
    const p = pick(agentId)
    if (p === 'text') return 'text'
    let prov = null; try { prov = window.pickProvider ? window.pickProvider(agentId) : null } catch (_) {}
    if (!prov || !window.OZ_SCHEMA) return 'text'
    if (p === 'native') return 'native'
    const rec = ((window.AGENT_DATA || {})[agentId] || {}).lane
    return (rec === 'native' && NATIVE_OK[prov.id]) ? 'native' : 'text'
  }
  const on = agentId => lane(agentId) === 'native'

  
  
  
  
  
  
  
  
  
  
  const CARD_RULES = {
    clipboard: { head: 'chart_show', tail: 'now_update' },
  }
  
  
  
  
  
  
  
  const READ_FIRST = {
    learn_write_snippet: { counts: ['class_file_read', 'read_file'],
      why: 'learn_write_snippet refused — nothing was read this turn. The sheet is built from the transcript, in the teacher\'s words: read it first with class_file_read (the transcript file under lessons/<class>/transcripts), or ask the human for the link, then call this again. A lesson listing is not a lecture.' },
  }
  const READ_COUNTS = Object.keys(READ_FIRST).reduce((m, k) => { READ_FIRST[k].counts.forEach(t => { m[t] = 1 }); return m }, {})
  const cardOf = n => ((((window.TOOLKITS && window.TOOLKITS.tools) || {})[n]) || {}).card || ''
  const HANDED = {}   

  const first = (s, n) => { const t = String(s == null ? '' : s).trim().split('\n')[0]; return t.length > n ? t.slice(0, n - 1) + '…' : t }
  const brief = input => { let j = ''; try { j = JSON.stringify(input) } catch (_) { j = String(input) } return j.length > 140 ? j.slice(0, 139) + '…' : j }

  
  async function runOne(agentId, c, mine, ui, signal, count, base, chain) {
    const P = window.CONDUCTOR_PARTS || {}, USE = window.TOOL_USE || {}, use = USE[c.name]
    const kit = ((window.TOOLKITS && window.TOOLKITS.tools) || {})[c.name] || {}
    let out = '', err = false
    let ran = null   
    try {
      if (c.input && c.input._unparsed) { out = 'the arguments did not parse as JSON: ' + c.input._unparsed; err = true }
      else if (c.name === 'look_up' && P.step) {                                    
        const q = String((c.input && c.input.query) || '').trim(), e = String((c.input && c.input.engine) || '').trim()
        out = await P.step(agentId, { card: 'web', tool: 'look_up', ref: (e ? e + ' | ' : '') + q }, {}, ui, signal, count, null, base, null)
      }
      
      
      
      else if (c.name === 'confer' && mine.indexOf('confer') > -1 && window.confer) {
        const to = String((c.input && c.input.agent) || '').trim().toLowerCase(), brief = String((c.input && c.input.brief) || '').trim()
        
        const may = (((window.OZ_SCHEMA && window.OZ_SCHEMA.conferWith && window.OZ_SCHEMA.conferWith(agentId)) || {}).input_schema || { properties: { agent: {} } }).properties.agent.enum || []
        if (!to || !brief) { out = 'confer needs "agent" (which bot) and "brief" (what you need from it).'; err = true }
        else if (may.indexOf(to) < 0) { out = 'confer: "' + to + '" is not a bot you can consult here. You can consult: ' + (may.join(' · ') || '(no one in this app)'); err = true }
        else if (window.OZ_PERM && window.OZ_PERM.canDelegate && !window.OZ_PERM.canDelegate(agentId)) { out = 'confer refused: at this tier you talk only to the human, not to other bots.'; err = true }
        else {
          count.calls++; count.acted = true
          const r = await window.confer(agentId, to, brief, ui, signal, chain)
          if (r && r.error) { out = 'confer: ' + r.error; err = true } else out = to + ' answered:\n' + ((r && r.text) || '(no reply)')
        }
      }
      
      
      else if (c.name === 'open_toolbox' && mine.indexOf('open_toolbox') > -1) {
        const B = window.OZ_SCHEMA && window.OZ_SCHEMA.boxes, want = String((c.input && c.input.name) || '').trim()
        const shut = ((window.OZ_SCHEMA.forBot(agentId).find(s => s.name === 'open_toolbox') || {}).input_schema || { properties: { name: {} } }).properties.name.enum || []
        if (!B || shut.indexOf(want) < 0) { out = 'open_toolbox: "' + want + '" is not a closed box. Closed now: ' + (shut.join(' · ') || '(none: every box is open)'); err = true }
        else {
          B.open(agentId, want)
          const inIt = Object.keys(window.TOOL_USE || {}).filter(n => (window.TOOL_USE[n] || {}).part === want && window.OZ_SCHEMA.held(agentId).indexOf(n) > -1).sort()
          out = 'opened the ' + want + ' box for this conversation: ' + inIt.join(', ') + '. They are on your menu from your next step.'
        }
      }
      else if (use && use.run && mine.indexOf(c.name) < 0 && window.OZ_SCHEMA && window.OZ_SCHEMA.boxes && window.OZ_SCHEMA.boxes.closedBoxOf(agentId, c.name)) {
        const bx = window.OZ_SCHEMA.boxes.closedBoxOf(agentId, c.name)
        window.OZ_SCHEMA.boxes.open(agentId, bx)
        ui.note('📦 opened the ' + bx + ' box for ' + c.name, 'call')
        mine.push(c.name)
        return runOne(agentId, c, mine, ui, signal, count, base, chain)
      }
      else if (!use || !use.run || mine.indexOf(c.name) < 0) {
        const near = window.OZ_LANE && window.OZ_LANE.nearTool ? window.OZ_LANE.nearTool(c.name) : ''
        out = '"' + c.name + '" is not one of your tools.' + (near && mine.indexOf(near) > -1 ? ' Did you mean ' + near + '?' : ' Your tools: ' + mine.join(' · '))
        err = true
      }
      else {
        if (ui.openCard && kit.card && kit.card !== 'webview') ui.openCard(kit.card)   
        const call = Object.assign({}, c.input || {}, { tool: c.name })
        
        
        
        
        
        
        
        
        const runAs = () => { const was = window.OZ_ACTOR; window.OZ_ACTOR = agentId; try { return use.run(call) } finally { window.OZ_ACTOR = was } }
        try { window.OZ_ACTOR = agentId; out = await P.gate(agentId, c.name, call, runAs, ui); count.acted = true }
        finally { window.OZ_ACTOR = null; ran = call }
      }
    } catch (e) { out = c.name + ' errored: ' + ((e && e.message) || e); err = true }
    out = String(out == null ? '' : out)
    
    
    
    
    
    
    if (!err && ((window.OZ_DEAD_RX && window.OZ_DEAD_RX.test(out.split('\n')[0])) || /the human DENIED/.test(out))) err = true
    if (err && use && use.clue) out += '\n\nhow ' + c.name + ' works:\n' + use.clue
    if (!err && use && use.next) out += '\n↪ AFTER THIS (' + c.name + '’s own next link): ' + use.next
    
    return { out: out.slice(0, 16000), err, ran }
  }

  
  async function loop({ agentId, base, ui, signal, count, save, chain }) {
    try { if (count) count.landed = false } catch (_) {}   
    const P = window.CONDUCTOR_PARTS || {}
    const talk = P.talk ? P.talk(agentId) : false
    
    
    let tools = talk ? [] : window.OZ_SCHEMA.forBot(agentId)                       
    let mine = tools.map(t => t.name)
    const rounds = [], changed = []
    let live, answer = '', said = ''
    
    const turnRules = { shown: {}, wrote: {}, tailed: {}, asked: false, before: '', read: false, ran: {}, writes: 0, repeats: 0 }   
    
    
    
    
    
    
    
    
    
    const CHAIN = (((window.AGENT_DATA || {})[agentId] || {}).chain) || 'desk'
    turnRules.owe = null; turnRules.chained = {}; turnRules.chainAsked = false
    
    
    
    
    
    
    const linkKey = (name, input) => { const i = input || {}; return name + ' ' + (i.agent ? '\u2192 ' + String(i.agent).toLowerCase() : JSON.stringify(i)) }
    if (!tools.length) {                                                           
      count.calls++
      const b = ui.turn('bot'); let t = ''
      
      const r = await window.engineRaw({ agentId, tag: 'chat', messages: base, onChunk: (c, isR) => { if (!isR) t += c; b.push(c) }, signal, nopace: true })
      if (r.error) { b.seal('error'); ui.note('⚠️ ' + r.error, 'out'); return { error: r.error, count } }
      b.seal('chat'); save(t); return { ok: true, text: t, count }
    }
    
    
    
    
    
    const turnPic = (() => { try { const p = window.OZ_VISION_PENDING; return p && p.agent === agentId && p.data ? p : null } catch (_) { return null } })()
    
    
    
    
    
    
    
    let seenFile = '', seenNames = []
    try {
      const snap = P.read && P.screen ? P.read(agentId, P.screen(agentId).files) : null
      if (snap && snap.text) { seenFile = 'the file on their screen, WITH LINE NUMBERS. This is the live state; trust it over memory:\n' + snap.text; seenNames = snap.names || [] }
      if (seenFile) turnRules.read = true   
    } catch (_) {}
    
    
    
    
    
    
    
    
    
    
    
    
    
    let handoff = ''; try { handoff = P.attach ? String(P.attach(agentId) || '').trim().replace('NAME the `attach` tool', 'CALL the `attach` tool') : '' } catch (_) {}
    const landing = handoff ? handoff.split('\n')[0] + '|' + String(((window.OZ_ATTACH_PENDING || {}).at) || '') : ''
    if (landing && HANDED[agentId] === landing) handoff = ''
    
    
    
    
    
    if (handoff && !mine.includes('attach')) {
      const what = (/\(they attached something THIS turn: ([^)]*)\)/.exec(handoff) || [, 'a file'])[1]
      handoff = '--- THE HAND-OFF (they attached something THIS turn: ' + what + ') ---\nSay what it is in one line. A picture rides their message (look at it if you can see); a file is in the sandbox under that name: use your own tools on it. Never pretend to have handled what you cannot see.'
      if (landing) HANDED[agentId] = landing
    }
    const tail = [seenFile, handoff].filter(Boolean).join('\n\n')
    for (let r = 1; r <= MAX_ROUNDS && count.calls < 100; r++) {
      count.calls++; count.attempts = r
      
      
      
      
      
      
      
      
      
      if (!talk && turnRules.boxOpened) { tools = window.OZ_SCHEMA.forBot(agentId); mine = tools.map(t => t.name); turnRules.boxOpened = false }
      const afterTail = turnRules.asked && !!turnRules.before
      const bubble = ui.turn(afterTail ? 'use' : 'bot'); let text = ''
      if (turnPic) window.OZ_VISION_PENDING = turnPic
      
      
      
      const res = await window.engineRaw({ agentId, tag: 'native', messages: base, tools, rounds, live, extra: tail || undefined, onChunk: (c, isR) => { if (!isR) text += c; bubble.push(c) }, signal, nopace: r <= 2 })
      if (res.error) { bubble.seal('error'); ui.note('⚠️ ' + res.error, 'out'); if (said || rounds.length) { save((said || '(the turn stopped on an error)') + '\n\n(' + res.error + ')', changed) } return { error: res.error, count } }
      bubble.seal('native')
      if (typeof res.live === 'string') live = res.live                            
      
      let calls = res.calls || []
      
      
      if (!res.stopped && !calls.length && !turnRules.kicked && text && window.OZ_LANE && window.OZ_LANE.kickProse) {
        
        
        
        
        let kp = null
        if (window.OZ_LANE.toolCaller && window.OZ_LANE.callerOn && window.OZ_LANE.callerOn(agentId)) {
          const hisNow = (() => { for (let i = base.length - 1; i >= 0; i--) if (base[i] && base[i].role === 'user' && typeof base[i].content === 'string') return base[i].content.slice(0, 2000); return '' })()
          
          
          
          const S = window.OZ_SCHEMA, shut = S && S.boxes && S.held ? S.held(agentId).filter(n => mine.indexOf(n) < 0 && S.boxes.closedBoxOf(agentId, n)) : []
          const callerTools = tools.concat(shut.map(n => S.of(n)).filter(Boolean))
          let tc = null; try { tc = await window.OZ_LANE.toolCaller({ agentId, text, names: mine.concat(shut), tools: callerTools, files: seenNames, open: seenNames[0] || '', his: hisNow, signal, budget: turnRules }) } catch (_) {}
          if (tc && tc.unsure) {
            turnRules.kicked = true
            rounds.push({ role: 'assistant', content: text })
            rounds.push({ role: 'user', content: '(the desk, not the human — the tool caller) ' + tc.unsure })
            ui.note('⌨ the tool caller: ' + tc.unsure.split(/[.:]/)[0] + ': asked once', 'call')
            continue
          }
          kp = tc && tc.call ? Object.assign({ form: tc.form }, tc.call, { rung: tc.rung }) : null
        } else kp = window.OZ_LANE.kickProse(text, mine)
        if (kp) {
          turnRules.kicked = true; turnRules.kickForm = kp.form   
          const sc = ((window.OZ_SCHEMA && window.OZ_SCHEMA.of && window.OZ_SCHEMA.of(kp.name)) || {}).input_schema || { required: [], properties: {} }
          const props = Object.keys(sc.properties || {}), need = (sc.required || []).filter(k => kp.input[k] == null || kp.input[k] === '')
          const stray = Object.keys(kp.input).filter(k => props.length && props.indexOf(k) < 0)
          try { window.OZ_OUTCOMES && window.OZ_OUTCOMES.put({ kind: 'kick', bot: agentId, tool: kp.name, form: kp.form, ran: kp.whole && !need.length && !stray.length, need, stray }) } catch (_) {}
          if (kp.whole && !need.length && !stray.length) {
            
            ui.note(kp.rung >= 2 ? '\u2328 the tool caller typed your ' + kp.name + ' call (' + (kp.rung === 3 ? 'Haiku' : 'your own model, temperature 0') + '); your words and code copied as you wrote them' : '\ud83e\udd45 kicked in: your ' + kp.name + ' call came as text (' + kp.form + '), so the desk ran it as a call', 'call')
            calls = [{ id: 'kick-' + r, name: kp.name, input: kp.input }]
            
            
            
            if (typeof kp.at === 'number') text = (text.slice(0, kp.at) + text.slice(kp.at + kp.len)).replace(/\s*<tool_call\|>\s*/g, '\n').trim()
          } else {
            rounds.push({ role: 'assistant', content: text })
            rounds.push({ role: 'user', content: '(the desk, not the human — the goalie) Your answer wrote a ' + kp.name + ' call as text, so nothing ran.' + (stray.length ? ' It has no key ' + stray.map(k => '"' + k + '"').join(', ') + '.' : '') + (need.length ? ' It needs ' + need.map(k => '"' + k + '"' + ((sc.properties[k] || {}).description ? ' (' + String(sc.properties[k].description).slice(0, 120) + ')' : '')).join(', ') + '.' : '') + ' Make it as a real tool call now.' })
            ui.note('\ud83e\udd45 the goalie: a ' + kp.name + ' call came as text with ' + (stray.length ? 'a key it does not have (' + stray.join(', ') + ')' : 'keys missing (' + need.join(', ') + ')') + ': asked once', 'call')
            continue
          }
        }
      }
      
      
      
      if (!res.stopped && !calls.length && !text.trim() && !afterTail && !turnRules.emptyAgain && r < MAX_ROUNDS) {
        turnRules.emptyAgain = true
        ui.note('\u21bb the answer came back empty (a thought marker and nothing else): asked once more', 'call')
        try { window.OZ_OUTCOMES && window.OZ_OUTCOMES.put({ kind: 'empty_retry', bot: agentId, round: r }) } catch (_) {}
        continue
      }
      
      
      
      if (r === 1 && calls.length && res.model) { try { ui.note('⚡ ' + res.model + ' · the provider’s own tool calling · ' + tools.length + ' tools' + (seenNames.length ? ' · 📖 on their screen, read: ' + seenNames.join(', ') : ''), 'pace') } catch (_) {} }
      
      if (text.trim() && !afterTail) said = text.trim()
      
      if (res.stopped || !calls.length) {
        const owed = !res.stopped && !turnRules.asked && r < MAX_ROUNDS ? Object.keys(turnRules.wrote).map(k => CARD_RULES[k].tail).find(t => !turnRules.tailed[t] && mine.indexOf(t) > -1) : null
        
        const link = !owed && CHAIN === 'nudge' && turnRules.owe && !turnRules.chained[linkKey(turnRules.owe.tool, turnRules.owe.input)] && !turnRules.chainAsked && !res.stopped && r < MAX_ROUNDS ? turnRules.owe : null
        if (link) {
          turnRules.chainAsked = true
          rounds.push({ role: 'assistant', content: text || '(done)' })
          rounds.push({ role: 'user', content: '(the desk, not the human — the chain) ' + link.from + ' landed, and its next link is ' + link.tool + '. Make that call now, with these arguments:\n' + JSON.stringify(link.input) + '\nThen answer the human.' })
          ui.note('\u26d3 chain nudge: ' + link.from + ' \u2192 ' + link.tool + ' (the desk asked once)', 'call')
          try { window.OZ_OUTCOMES && window.OZ_OUTCOMES.put({ kind: 'chain', bot: agentId, mode: 'nudge', from: link.from, to: link.tool }) } catch (_) {}
          continue
        }
        if (owed) {
          turnRules.asked = true; turnRules.before = text.trim()
          let cur = ''; try { cur = String(((window.OZ_CHART_STORE && window.OZ_CHART_STORE.read('toto_prep')) || {}).now || '') } catch (_) {}
          rounds.push({ role: 'assistant', content: text || '(done)' })
          rounds.push({ role: 'user', content: '(the desk, not the human — the forced tail) The chart changed this turn, so NOW re-folds. Call ' + owed + ' once: fold what you just did into the current NOW, same length or shorter; if nothing true changed, give it back unchanged. The current NOW:\n' + (cur || '(empty — this is the first fold; write the first NOW from what just changed)') })
          ui.note('\u26bd forced tail: ' + owed + ' \u2014 the chart changed, so NOW re-folds', 'call')
          continue
        }
        
        
        
        if (!res.stopped && !count.acted && !turnRules.brainAsked && r < MAX_ROUNDS && window.OZ_BALL && window.OZ_BALL.brainOn(agentId)) {
          turnRules.brainAsked = true
          let br = null; try { br = await window.OZ_BALL.brainEnd(agentId, text, tools.map(t => ({ name: t.name, description: t.description }))) } catch (_) {}
          if (br && br.act) {
            rounds.push({ role: 'assistant', content: text || '(done)' })
            rounds.push({ role: 'user', content: '(the desk, not the human — the second brain) Your answer says you will act, but no tool ran this turn. ' + (br.tool ? 'Make the ' + br.tool + ' call now.' : 'Make the call now, as a real tool call.') + ' If you meant to ask the human first, ask them in one line instead.' })
            ui.note('\ud83e\udde0 second brain: a promise with nothing run (' + Math.round(br.p * 100) + '%)' + (br.tool ? ', ' + br.tool + ' named' : '') + ': asked once', 'call')
            try { window.OZ_OUTCOMES && window.OZ_OUTCOMES.put({ kind: 'brain', bot: agentId, p: br.p, tool: br.tool }) } catch (_) {}
            continue
          }
        }
        answer = turnRules.asked && turnRules.before ? turnRules.before : text.trim(); break
      }
      rounds.push({ role: 'assistant', content: text, calls })
      for (const c of calls) {
        ui.note('⚙ ' + c.name + ' ' + brief(c.input), 'call')
        
        
        window.__OZ_TOOL_PICTURE = null
        
        if (c.name === 'attach' && turnPic) window.OZ_VISION_PENDING = turnPic
        
        const cc = cardOf(c.name), rule = CARD_RULES[cc]
        let headOut = ''
        if (rule && rule.head && c.name !== rule.head && !turnRules.shown[cc] && mine.indexOf(rule.head) > -1) {
          turnRules.shown[cc] = true
          const parts = (window.OZ_CARD_PARTS && window.OZ_CARD_PARTS[cc]) || [], pt = (((window.TOOL_USE || {})[c.name]) || {}).part || ''
          const tab = parts.indexOf(pt) > -1 ? pt : (parts.indexOf('prep') > -1 ? 'prep' : (parts[0] || ''))
          ui.note('\u26bd forced head: ' + rule.head + ' \u2014 opening the ' + cc + ' on "' + tab + '" so they can watch', 'call')
          const h = await runOne(agentId, { id: 'head', name: rule.head, input: tab ? { tab } : {} }, mine, ui, signal, count, base, chain)
          if (!h.err) headOut = '(\u26bd ' + rule.head + ' ran first, by the desk: the ' + cc + ' is open in front of them)\n' + h.out + '\n\n'
        }
        if (rule && c.name === rule.head) turnRules.shown[cc] = true
        
        
        const boxes0 = (window.OZ_SCHEMA && window.OZ_SCHEMA.boxes) ? window.OZ_SCHEMA.boxes.opened(agentId).join() : ''   
        
        
        
        
        
        
        
        
        
        const _t0 = Date.now()   
        const sameKey = c.name + ' ' + JSON.stringify(c.input || {}), seen = turnRules.ran[sameKey]
        
        
        
        
        
        const bare = !c.input || !Object.keys(c.input).length
        const again = !!seen && seen.writes === turnRules.writes && (!bare || seen.ranN === turnRules.ranN)
        if (again) turnRules.repeats++
        
        
        
        const pushNow = again && turnRules.repeats === 2 ? (((window.AGENT_DATA || {})[agentId] || {}).handoff === 'box'
          ? '\n\n⚠ This is the second time you asked for the same thing. Do not read it again. ACT now, one of these: call sq_draft for the file the human named (ask = what to write, from their brief), or end your answer with ONE line: `to BOX: <file> ← BRIEF Part <letter>`.'
          : '\n\n⚠ This is the second time you asked for the same thing. Do not ask again: answer the human from what you already have.') : ''
        const own = turnRules.deskMade && turnRules.deskMade[linkKey(c.name, c.input)]
          ? { out: c.name + ': already made this turn by the desk (the chain), so not made again. Its answer began: ' + turnRules.deskMade[linkKey(c.name, c.input)], err: false }
          : again
          ? { out: c.name + ': you already called this, with the same input, this turn, and nothing has changed since, so it was not called again.' + pushNow + ' What it answered then:\n' + String(seen.out).slice(0, 1500) + '\n\nAnswer the human from that now, or do something DIFFERENT (another tool, other input, or ask the human). The same call will not run again.', err: true }
          : (READ_FIRST[c.name] && !turnRules.read)
          ? { out: READ_FIRST[c.name].why, err: true }
          : await runOne(agentId, c, mine, ui, signal, count, base, chain)
        if (window.OZ_SCHEMA && window.OZ_SCHEMA.boxes && window.OZ_SCHEMA.boxes.opened(agentId).join() !== boxes0) turnRules.boxOpened = true
        const err = own.err
        let out = own.out
        if (!again) turnRules.ranN = (turnRules.ranN || 0) + 1   
        if (!again) turnRules.ran[sameKey] = { out: String(out || ''), writes: turnRules.writes, ranN: turnRules.ranN }   
        
        
        
        
        
        
        
        
        
        
        const ranArgs = (() => { try { if (!own.ran) return null; const r0 = Object.assign({}, own.ran); delete r0.tool; return JSON.stringify(r0) !== JSON.stringify(c.input || {}) ? r0 : null } catch (_) { return null } })()
        const proseKick = /^kick-/.test(String(c.id || ''))
        try { if (window.OZ_HANDS_CORPUS) window.OZ_HANDS_CORPUS.call({ bot: agentId, tool: c.name, args: c.input, argsRan: ranArgs || undefined, kicked: proseKick || !!ranArgs, kickForm: [proseKick ? turnRules.kickForm : '', ranArgs ? 'gate' : ''].filter(Boolean).join(' + ') || undefined, again: again, err: err, out: out, ms: Date.now() - _t0 }) } catch (_) {}
        if (!err) {
          const k = (((window.TOOL_USE || {})[c.name]) || {}).klass || ''
          
          if (READ_COUNTS[c.name]) turnRules.read = true
          
          
          
          
          if (k === 'write' || k === 'stage') { turnRules.landed = true; count.landed = true }
          if (k === 'write' || k === 'stage') turnRules.writes++         
          if (c.name === 'attach' && landing) HANDED[agentId] = landing   
          if (rule && k === 'write' && c.name !== rule.tail) turnRules.wrote[cc] = true
          if (rule && c.name === rule.tail) turnRules.tailed[c.name] = true
        }
        ui.note((err ? '↩ ' : '✓ ') + c.name + ' — ' + first(out, 160), err ? 'strike' : 'ran')
        if (out.indexOf('\n') > -1) ui.note(c.name + ' said, whole:\n' + out, 'ran')   
        if (!err && /^(write_file|add|find_replace|apply_edits) /.test(out)) changed.push(first(out, 200))
        try { if (err && window.OZ_OUTCOMES) window.OZ_OUTCOMES.put({ kind: 'tool_error', bot: agentId, tool: c.name, input: c.input, reply: out.slice(0, 1500) }) } catch (_) {}
        if (headOut) out = headOut + out   
        
        
        if (!err) turnRules.chained[linkKey(c.name, c.input)] = true
        const L = !err && ((window.TOOL_USE || {})[c.name] || {}).chain
        
        
        
        let linkIn = null; if (L) { try { linkIn = L.input(c.input || {}, out) } catch (_) {} }
        if (L && CHAIN !== 'bot' && mine.indexOf(L.tool) > -1 && !turnRules.chained[linkKey(L.tool, linkIn)]) {
          if (linkIn && CHAIN === 'nudge') turnRules.owe = { from: c.name, tool: L.tool, input: linkIn }
          if (linkIn && CHAIN === 'desk') {
            ui.note('\u26d3 desk chain: ' + c.name + ' \u2192 ' + L.tool + ' (the desk made the call, no model asked)', 'call')
            ui.note('⚙ ' + L.tool + ' ' + brief(linkIn), 'call')
            try { window.OZ_OUTCOMES && window.OZ_OUTCOMES.put({ kind: 'chain', bot: agentId, mode: 'desk', from: c.name, to: L.tool }) } catch (_) {}
            const k2 = await runOne(agentId, { id: (c.id || 'c') + '-chain', name: L.tool, input: linkIn }, mine, ui, signal, count, base, chain)
            
            
            turnRules.chained[linkKey(L.tool, linkIn)] = !k2.err
            if (!k2.err) { turnRules.deskMade = turnRules.deskMade || {}; turnRules.deskMade[linkKey(L.tool, linkIn)] = first(k2.out, 160) }
            ui.note((k2.err ? '↩ ' : '✓ ') + L.tool + ' — ' + first(k2.out, 160), k2.err ? 'strike' : 'ran')
            out += '\n\n\u26d3 THE DESK MADE THE NEXT LINK ITSELF (' + L.tool + '; already done, do not call it again). Its answer:\n' + k2.out
          }
        }
        
        
        
        let pic = window.__OZ_TOOL_PICTURE; window.__OZ_TOOL_PICTURE = null
        
        
        
        
        
        try {
          const vp = window.OZ_VISION_PENDING
          
          if (!pic && vp && vp !== turnPic && vp.agent === agentId && vp.data) {
            const m = /^data:([^;]+);base64,([\s\S]+)$/.exec(String(vp.data)); window.OZ_VISION_PENDING = null
            if (m && (!window.OZ_SEES || window.OZ_SEES(agentId))) pic = { file: vp.name || 'the picture', mime: m[1], data: m[2] }
          }
        } catch (_) {}
        rounds.push(Object.assign({ role: 'tool', id: c.id, name: c.name, content: out, is_error: err }, pic && !err ? { image: pic } : {}))
        if (signal && signal.aborted) break
      }
      if (signal && signal.aborted) { answer = said; break }
      
      if (turnRules.repeats >= 3) { turnRules.circled = true; ui.note('the same call kept coming back unchanged (' + turnRules.repeats + ' times) — stopping here; say what you want differently and it goes on', 'out'); answer = said || '(stopped: the same call three times with nothing changed.)'; break }
      if (r === MAX_ROUNDS) { ui.note(MAX_ROUNDS + ' rounds of tools and no last word — stopping here; say "go on" and it continues from what is on the page', 'out'); answer = said || '(stopped after ' + MAX_ROUNDS + ' rounds of tools.)' }
    }
    if (!answer) answer = said
    
    
    
    
    try {
      const dl = window.OZ_LANE && window.OZ_LANE.lintDone ? window.OZ_LANE.lintDone(answer, !!turnRules.landed) : { ok: true }
      
      
      
      
      let second = null
      if (!dl.ok && window.OZ_BALL && window.OZ_BALL.on()) { try { second = await window.OZ_BALL.second('done', answer) } catch (_) {} }
      if (!dl.ok && second && second.drop) {
        ui.note(second.receipt + ' — the goalie had read "' + dl.claim + '" as a claim', 'call')
        try { if (window.OZ_OUTCOMES) window.OZ_OUTCOMES.put({ kind: 'done_lint', bot: agentId, text: dl.claim, dropped: true, p: second.p }) } catch (_) {}
      } else if (!dl.ok) {
        ui.note('⚠ nothing was written this turn: no tool that writes landed, though the reply says "' + dl.claim + '"', 'out')
        try { if (window.OZ_OUTCOMES) window.OZ_OUTCOMES.put({ kind: 'done_lint', bot: agentId, text: dl.claim }) } catch (_) {}
      }
    } catch (_) {}
    
    
    
    
    
    try {
      const rec = (window.AGENT_DATA || {})[agentId] || {}, S = window.SQUIGGY_SKILLS, L = window.OZ_LANE
      
      
      
      
      
      let noted = false
      try {
        const notes = (L && L.kickNotes && !(signal && signal.aborted)) ? window.OZ_LANE.kickNotes(answer) : []
        if (notes.length) {
          const his = (() => { for (let i = (base || []).length - 1; i >= 0; i--) if (base[i] && base[i].role === 'user' && typeof base[i].content === 'string') return base[i].content; return '' })()
          const J = window.OZ_JOBS, job = J && J.forProject ? J.forProject(J.projectOf(his)) : null
          const brain = (window.OZ_METER && window.OZ_METER.lastBrain && window.OZ_METER.lastBrain(agentId)) || {}
          const dir = (job ? job.dir : 'pile/notes') + '/inbox', stamp = new Date().toISOString().replace(/[:.]/g, '-')
          window.SANDBOX = window.SANDBOX || {}
          notes.forEach((n, i) => {
            const f = dir + '/' + stamp + '-' + i + '-' + agentId + '-to-' + n.to + '.md'
            window.SANDBOX[f] = { kind: 'doc', ext: 'md', mime: '', data: 'to: ' + n.to + '\nfrom: ' + agentId + '\nbrain: ' + (brain.model || '') + '\njob: ' + (job ? job.dir : '') + '\nat: ' + new Date().toISOString() + '\n\n' + n.text + '\n\n--- the end of the answer it came from ---\n' + String(answer).slice(-600) + '\n' }
            try { if (window.OZ_OUTCOMES) window.OZ_OUTCOMES.put({ kind: 'note', bot: agentId, to: n.to, job: job ? job.dir : '', file: f, text: n.text.slice(0, 400) }) } catch (_) {}
            
            
            
            
            
            
            
            
            
            const oneFile = said => { const names = Object.keys(window.SANDBOX || {}).filter(k => /\.(java|html|css|js|py)$/.test(k))
              const hits = names.filter(k => said.indexOf(k) > -1 || new RegExp('\\b' + k.split('/').pop().replace(/\.\w+$/, '').replace(/[$]/g, '\\$') + '(?:\\.\\w+)?\\b').test(said))
              const pj = job && job.project ? hits.filter(k => k.split('/')[0] === job.project) : hits, L2 = pj.length ? pj : hits; return L2.length === 1 ? L2[0] : '' }
            if (n.to === 'BOX' && n.src && S) {
              const file = oneFile(n.target || n.text)
              if (!file) { ui.note('📨 to BOX ← ' + n.why + ': which file? "' + (n.target || '').slice(0, 60) + '" names no one file, so nothing moved', 'out'); noted = true }
              else if (n.src.kind === 'plan') {
                const plans = Object.keys(window.SANDBOX || {}).filter(k => /^plans\/[^/]+\/PLAN\.json$/.test(k) && (!job || String((window.SANDBOX[k] || {}).data || '').indexOf(job.project) > -1 || String((window.SANDBOX[k] || {}).data || '').indexOf(file.split('/').pop()) > -1))
                const code = plans.map(pf => window.PLAN && window.PLAN.stepCode ? window.PLAN.stepCode(pf, n.src.n, file) : '').find(Boolean) || ''
                if (code && S.offer) { S.offer(code, { file, who: 'the plan' }); ui.note('📨 to BOX ← PLAN step ' + n.src.n + ': the plan\u2019s own code for ' + file.split('/').pop() + ' is in the box (no model, read it, then ＋)', 'call') }
                else ui.note('📨 to BOX ← PLAN step ' + n.src.n + ': no code block for ' + file.split('/').pop() + ' in that step of ' + (plans[0] || 'any plan for this project'), 'out')
                noted = true
              } else if (n.src.kind === 'brief') {
                const B = job ? String(((window.SANDBOX || {})[job.dir + '/BRIEF.md'] || {}).data || '') : '', BL = B.split('\n')
                const at = BL.findIndex(l => new RegExp('\\bPart\\s+' + n.src.part + '\\b', 'i').test(l)), end = at < 0 ? -1 : BL.findIndex((l, i) => i > at && (/\bPart\s+[A-Z0-9]\b/i.test(l) || /^\s*\d+\.\s+\S/.test(l)))
                const sec = at < 0 ? '' : BL.slice(at, end < 0 ? undefined : end).join('\n').trim()
                if (!sec) { ui.note('📨 to BOX ← BRIEF Part ' + n.src.part + ': ' + (job ? 'no Part ' + n.src.part + ' in ' + job.dir + '/BRIEF.md' : 'no job folder for this project: 📁 new job first'), 'out'); noted = true }
                else { const P = window.OZ_PERM, auto = !!(P && P.rank && P.tier && P.rank(P.tier(agentId)) >= P.rank('robot'))
                  S.handoff('Write ' + file.split('/').pop() + ' exactly as their brief says. Their words, Part ' + n.src.part + ', word for word from disk:\n\n' + sec, { auto, from: agentId, file, files: [job.dir + '/NOUNS.txt', job.dir + '/DECISIONS.md'] })
                  ui.note('📨 to BOX ← BRIEF Part ' + n.src.part + (auto ? ', writing now for ' : ', waiting for your green press for ') + file.split('/').pop() + ' (their section, word for word)', 'call'); noted = true }
              } else if (n.src.kind === 'lines') {
                const P = window.OZ_PERM, auto = !!(P && P.rank && P.tier && P.rank(P.tier(agentId)) >= P.rank('robot'))
                S.handoff(n.text.replace(/^[\s\S]*?(?:←|<-)\s*/, ''), { auto, from: agentId, file, at: n.src.a + '-' + n.src.b, files: job ? [job.dir + '/NOUNS.txt', job.dir + '/DECISIONS.md'] : [] })
                ui.note('📨 to BOX ← lines ' + n.src.a + '–' + n.src.b + ' of ' + file.split('/').pop() + (auto ? ', writing now' : ', waiting for your green press'), 'call'); noted = true
              }
            } else
            if (n.to === 'BOX' && turnRules.landed) { ui.note('📨 to BOX, filed as the next step (this turn already put a draft in the box): ' + n.text.split('\n')[0].slice(0, 120), 'call'); noted = true }
            else if (n.to === 'BOX' && S && S.handoff) {
              const names = Object.keys(window.SANDBOX || {}).filter(k => /\.(java|html|css|js|py)$/.test(k)), said = n.text
              const hits = names.filter(k => said.indexOf(k) > -1 || new RegExp('\\b' + k.split('/').pop().replace(/\.\w+$/, '').replace(/[$]/g, '\\$') + '(?:\\.\\w+)?\\b').test(said))
              const proj = job && job.project ? hits.filter(k => k.split('/')[0] === job.project) : hits, one = (proj.length ? proj : hits).length === 1 ? (proj.length ? proj : hits)[0] : ''
              const P = window.OZ_PERM, auto = !!one && !!(P && P.rank && P.tier && P.rank(P.tier(agentId)) >= P.rank('robot'))
              S.handoff(n.text, { auto, from: agentId, file: one, files: job ? [job.dir + '/NOUNS.txt', job.dir + '/DECISIONS.md'] : [] })
              ui.note((auto ? '📨 to BOX, writing now for ' + one.split('/').pop() + ': ' : '📨 to BOX, waiting for your green press' + (one ? ' (' + one.split('/').pop() + ')' : ' (it names no one file)') + ': ') + n.text.split('\n')[0].slice(0, 120), 'call'); noted = true
            } else if (n.to === 'HIL') { ui.note('🙋 for you: ' + n.text, 'out'); noted = true }
            else { ui.note('📨 to ' + n.to + ' (in ' + dir + '): ' + n.text.split('\n')[0].slice(0, 120), 'call'); noted = true }
          })
        }
      } catch (_) {}
      
      
      
      if (!noted && rec.handoff === 'box' && turnRules.circled && !turnRules.landed && S && S.handoff && !(signal && signal.aborted)) {
        const his0 = (() => { for (let i = (base || []).length - 1; i >= 0; i--) if (base[i] && base[i].role === 'user' && typeof base[i].content === 'string') return base[i].content; return '' })()
        const hisW = window.OZ_JOBS && window.OZ_JOBS.hisWords ? window.OZ_JOBS.hisWords(his0) : his0
        const names = Object.keys(window.SANDBOX || {}).filter(k => /\.(java|html|css|js|py)$/.test(k) && new RegExp('\\b' + k.split('/').pop().replace(/\.\w+$/, '').replace(/[$]/g, '\\$') + '(?:\\.\\w+)?\\b').test(hisW))
        const J0 = window.OZ_JOBS, job0 = J0 && J0.forProject ? J0.forProject(J0.projectOf(his0)) : null
        if (hisW) { S.handoff(hisW, { auto: false, from: agentId, file: names.length === 1 ? names[0] : '', files: job0 ? [job0.dir + '/BRIEF.md', job0.dir + '/NOUNS.txt', job0.dir + '/DECISIONS.md'] : [] })
          ui.note('🧸 ' + (rec.name || agentId) + ' went round in circles; your own ask is waiting in the box\u2019s green' + (names.length === 1 ? ' for ' + names[0].split('/').pop() : '') + ': press it and Box Bot writes it', 'call'); noted = true
          try { if (window.OZ_OUTCOMES) window.OZ_OUTCOMES.put({ kind: 'circled', bot: agentId, file: names.length === 1 ? names[0] : '', text: hisW.slice(0, 300) }) } catch (_) {} }
      }
      if (!noted && rec.handoff === 'box' && !turnRules.landed && S && S.handoff && L && L.kickHandoff && !(signal && signal.aborted)) {
        const k = window.OZ_LANE.kickHandoff(answer)
        if (k) {
          const P = window.OZ_PERM, auto = !!(P && P.rank && P.tier && P.rank(P.tier(agentId)) >= P.rank('robot'))
          S.handoff(k.ask, { auto, from: agentId, file: k.file || '', at: k.at || '' })   
          ui.note((auto ? '⚽ handed to the box, writing now: ' : '⚽ in the box, waiting for your green press: ') + k.ask.split('\n')[0].slice(0, 120), 'call')
          try { if (window.OZ_OUTCOMES) window.OZ_OUTCOMES.put({ kind: 'handoff', bot: agentId, auto, why: k.why, ask: k.ask.slice(0, 400) }) } catch (_) {}
        }   
      }
    } catch (_) {}
    save(answer || '(no words came back)', changed)
    return { ok: true, text: answer, count }
  }

  window.OZ_NATIVE = { lane, on, loop, pick, NATIVE_OK, MAX_ROUNDS }
})()
