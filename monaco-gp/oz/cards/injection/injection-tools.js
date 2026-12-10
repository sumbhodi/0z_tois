




















































































;(function () {
  const MT = window.makeTool; if (!MT) return
  const setLS = (k, v) => { try { localStorage.setItem(k, String(v)) } catch (_) {} }
  const getLS = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v } catch (_) { return d } }
  const recompAgent = a => { if (window.cacheChart) window.cacheChart(a); else if (window.cacheAllCharts) window.cacheAllCharts() }
  const recompAll = () => { if (window.cacheAllCharts) window.cacheAllCharts() }

  
  const agentField = (id, field, label, example) => MT({
    id, card: 'injection', part: 'chart', klass: 'write',   
    blurb: `set an agent's ${label} on its chart. names the agent (default toto). recompiles its head.`,
    clue: `set the ${label} for an agent (its chart / system prompt).\ntemplate: { "tool": "${id}", "agent": "toto", "${field}": ${example} }\n- required: ${field} · optional: agent\n- agent: whose chart (id), default "toto". persists + recompiles that head.\n- required: ${field} · optional: agent\nedge: pass "${field}".`,
    
    
    
    
    strike: (call) => { const named = Object.prototype.hasOwnProperty.call(call, field), v = call[field]
      if (!named) return `${id}: pass "${field}" (or "${field}": "" to clear it back to the default).`
      const a = call.agent || 'toto'
      if (v == null || String(v) === '') { try { localStorage.removeItem('toto_bot_' + a + '_' + field) } catch (_) {} recompAgent(a); return `${id}: ${a}'s ${label} cleared: back to the default. head recompiled.` }
      setLS('toto_bot_' + a + '_' + field, String(v)); recompAgent(a)
      return `${id}: ${a}'s ${label} set. head recompiled.` },
    readback: (call) => { const a = call.agent || 'toto'
      return `${a}'s ${field} on disk: ` + JSON.stringify(String(getLS('toto_bot_' + a + '_' + field, '')).slice(0, 90)) },
  })
  agentField('inj_set_name',      'name',      'name',                                            '"toto"')
  agentField('inj_set_pronouns',  'pronouns',  'pronouns',                                        '"they/them"')
  agentField('inj_set_backstory', 'backstory', 'backstory',                                       '"a clone with implanted memories…"')
  agentField('inj_set_persona',   'persona',   'persona (voice/tone — the most powerful field)',  '"warm, wry, plain-spoken…"')

  
  
  
  
  
  
  agentField('inj_set_model',     'model',     'MODEL — what actually runs it. works on card helpers too (mc_squiggy · mc_teach · mc_fix · mc_auto)', '"qwen3-coder:30b"')
  agentField('inj_set_skin',      'skin',      'SKIN — the bar palette (oz · unicorn · orange · neo · historian · clinical · desert · beach · analog · phone)', '"orange"')

  
  
  
  
  
  
  MT({
    id: 'convo_clear', card: 'injection', part: 'chart', klass: 'write',
    blurb: 'empty one bot\'s conversation: a new chat. its chart (head · persona · notepad) and its model stay.',
    clue: 'start a NEW CHAT with one bot: its conversation is emptied, on the screen and on disk. Its chart and model stay.\ntemplate: { "tool": "convo_clear", "agent": "squiggy" }\n- required: agent\n- agent: the bot whose conversation empties (its id).',
    
    strike: async (call) => {
      const a = String(call.agent || '').trim(); if (!a) return 'convo_clear: pass "agent" (the bot whose conversation empties).'
      let n = 0; try { n = JSON.parse(localStorage.getItem('toto_hist_' + a) || '[]').length } catch (_) {}
      const r = window.clearConvo ? await window.clearConvo(a) : { ok: true, saved: '' }
      if (r && r.ok === false) return 'convo_clear: ' + r.why
      setLS('toto_inj_convo_' + a, '')                                   
      
      
      
      return `convo_clear: ${a}'s conversation emptied (${n} message${n === 1 ? '' : 's'}). A new chat.` + (r && r.saved ? ' The old one is kept in ' + r.saved + '.' : '') },
    readback: (call) => {
      const a = String(call.agent || '').trim(); let n = '?'; try { n = JSON.parse(localStorage.getItem('toto_hist_' + a) || '[]').length } catch (_) {}
      const bar = document.querySelector('.agent-bar[data-agent="' + a + '"]')
      return `${a}'s conversation on disk: ${n} message${n === 1 ? '' : 's'} · on the screen: ` + (bar ? bar.querySelectorAll('.convo-screen .msg:not(.msg-stream)').length + ' lines' : 'no bar open') },
  })

  
  
  
  MT({
    id: 'convo_restore', card: 'injection', part: 'chart', klass: 'write',
    blurb: 'bring back one bot\'s cleared conversation from its trash copy. the chat open now is kept in the trash first.',
    clue: 'put a CLEARED chat back. A clear keeps a copy and says where ("The old one is kept in .trash/<stamp>/convos/<id>.json"); give that stamp.\ntemplate: { "tool": "convo_restore", "agent": "squiggy", "from": "20261210-010725" }\n- required: agent, from\n- agent: the bot whose chat comes back (its id).\n- from: the stamp the clear printed, or the whole .trash/ path.',
    strike: async (call) => {
      const a = String(call.agent || '').trim(); if (!a) return 'convo_restore: pass "agent" (whose chat comes back).'
      if (!window.restoreConvo) return 'convo_restore: the restore road is not loaded.'
      const r = await window.restoreConvo(a, call.from)
      if (!r || !r.ok) return 'convo_restore: ' + ((r && r.why) || 'nothing restored') + '. Nothing changed.'
      setLS('toto_inj_convo_' + a, '')
      return `convo_restore: ${a}'s chat is back (${r.n} message${r.n === 1 ? '' : 's'}, from ${r.from}).` + (r.replaced ? ' The chat it replaced is kept in ' + r.replaced + '.' : '') },
    readback: (call) => {
      const a = String(call.agent || '').trim(); let n = '?'; try { n = JSON.parse(localStorage.getItem('toto_hist_' + a) || '[]').length } catch (_) {}
      return `${a}'s conversation on disk: ${n} message${n === 1 ? '' : 's'}` },
  })

  
  
  const checkField = (id, key, label, example, note) => MT({
    id, card: 'injection', part: 'chart', klass: 'write',
    blurb: `${label} for a bot's self-check (hallucinot) pass.`,
    clue: `${label}.\ntemplate: { "tool": "${id}", "agent": "coder", "value": ${example} }\n- agent: whose self-check (id), default "toto".\n- required: value · optional: agent${note ? '\n' + note : ''}`,
    strike: (call) => { const v = call.value; if (v == null || String(v) === '') return `${id}: pass "value".`
      const a = call.agent || 'toto'; setLS(key + a, String(v)); recompAgent(a)
      return `${id}: ${a}'s ${label} = "${v}".` },
    readback: (call) => { const a = call.agent || 'toto'; return `${key}${a} on disk: ` + JSON.stringify(getLS(key + a, '(unset)')) },
  })
  checkField('inj_selfcheck',     'toto_inj_selfcheck_',     'self-check ON or OFF',  '"on"',  '- value: "on" or "off".')
  checkField('inj_set_checker',   'toto_inj_selfcheck_who_', 'WHO does the checking', '"claude-fable-5"', '- value: a MODEL id (cold, no persona) or a BOT id (checked in that bot\'s voice).')

  
  const soulField = (id, key, label, example) => MT({
    id, card: 'injection', klass: 'write',
    blurb: `set the shared ${label} (every agent's chart carries it). recompiles all heads.`,
    clue: `set the shared ${label} — the soul layer every agent inherits.\ntemplate: { "tool": "${id}", "text": ${example} }\nedge: pass "text". recompiles every head.`,
    strike: (call) => { const v = call.text; if (v == null || String(v) === '') return `${id}: pass "text".`; setLS(key, String(v)); recompAll(); return `${id}: ${label} set. all heads recompiled.` },
    readback: () => `${key} on disk: ${String(getLS(key, '')).length} chars`,
  })
  soulField('inj_set_yoga',      'toto_inj_yoga',      'yoga / ethics-substrate',     '"the yamas…"')
  soulField('inj_set_substrate', 'toto_inj_substrate', 'substrate (what the AI is)',  '"you are fixed weights loaded into RAM…"')
  soulField('inj_set_wetware',   'toto_inj_wetware',   'wetware (the human-node frame)', '"the initiating node is biological…"')

  
  const bioField = (id, key, label, example) => MT({
    id, card: 'injection', klass: 'write',
    blurb: `set the human-bio ${label}. recompiles all heads.`,
    clue: `set the human-bio ${label}.\ntemplate: { "tool": "${id}", "value": ${example} }\nedge: pass "value".`,
    strike: (call) => { const v = call.value; if (v == null || String(v) === '') return `${id}: pass "value".`; setLS(key, String(v)); recompAll(); return `${id}: ${label} = "${v}". all heads recompiled.` },
    readback: () => `${key} on disk: ` + JSON.stringify(String(getLS(key, '')).slice(0, 90)),
  })
  bioField('inj_bio_name',     'toto_userName',         'name',                         '"Sam"')
  bioField('inj_bio_pronouns', 'toto_userPronouns',     'pronouns',                     '"they/them"')
  bioField('inj_bio_label',    'toto_userPatientLabel', 'patient label',                '"Patient 00-000-001"')
  bioField('inj_bio_who',      'toto_userWho',          'about the human (background)',  '"yoga teacher, builder…"')

  
  const ethics = () => { try { return JSON.parse(getLS('toto_inj_ethics', '[]')) || [] } catch (_) { return [] } }
  const ethicsSet = a => setLS('toto_inj_ethics', JSON.stringify(a))

  const ethBack = () => { const a = ethics(); return a.length + ' rule' + (a.length === 1 ? '' : 's') + ' on the chart: ' + a.map((r, i) => i + ':' + r.rule + (r.on ? '' : ' (off)')).join(' \u00b7 ') }

  MT({ id: 'inj_ethics_add', need: 'required: rule · optional: note', card: 'injection', klass: 'write', readback: ethBack,
    blurb: 'add an ethics rule to the chart (rule + note). recompiles all heads.',
    clue: `add an ethics rule (the yamas layer).\ntemplate: { "tool": "inj_ethics_add", "rule": "ahimsa", "note": "do no harm" }\nedge: pass a "rule".`,
    strike: (call) => { if (!call.rule) return `inj_ethics_add: pass a "rule".`
      const a = ethics(); a.push({ rule: String(call.rule), note: String(call.note || ''), on: true }); ethicsSet(a); recompAll()
      return `inj_ethics_add: "${call.rule}" added. all heads recompiled.` } })

  MT({ id: 'inj_ethics_toggle', need: 'required: index · optional: on', card: 'injection', klass: 'write', readback: ethBack,
    blurb: 'toggle an ethics rule on/off by its index (0-based, the chart order). recompiles all heads.',
    clue: `toggle an ethics rule on/off by index.\ntemplate: { "tool": "inj_ethics_toggle", "index": 2, "on": false }\nedge: bad index → reported.`,
    strike: (call) => { const a = ethics(); const i = +call.index; if (!a[i]) return `inj_ethics_toggle: no rule at index ${call.index}.`
      a[i].on = call.on != null ? !!call.on : !a[i].on; ethicsSet(a); recompAll(); return `inj_ethics_toggle: "${a[i].rule}" → ${a[i].on ? 'on' : 'off'}. recompiled.` } })

  MT({ id: 'inj_ethics_remove', need: 'required: index', card: 'injection', klass: 'write', readback: ethBack,
    blurb: 'remove an ethics rule by its index (0-based). recompiles all heads.',
    clue: `remove an ethics rule by index.\ntemplate: { "tool": "inj_ethics_remove", "index": 2 }\nedge: bad index → reported.`,
    strike: (call) => { const a = ethics(); const i = +call.index; if (!a[i]) return `inj_ethics_remove: no rule at index ${call.index}.`
      const r = a.splice(i, 1)[0]; ethicsSet(a); recompAll(); return `inj_ethics_remove: removed "${r.rule}". recompiled.` } })

  
  MT({ id: 'inj_toggle_section', need: 'required: section · optional: on', card: 'injection', klass: 'write',
    readback: () => { let off = []; try { off = JSON.parse(getLS('toto_inj_off', '[]')) || [] } catch (_) {}
      return off.length ? 'sections OFF right now: ' + off.join(' \u00b7 ') : 'every section is on' },
    blurb: 'include/exclude a chart section (identity · persona · bio · wetware · yoga …). recompiles all heads.',
    clue: `turn a chart section on/off (which parts compile into the head). sections: identity · persona · bio · wetware · yoga · substrate.\ntemplate: { "tool": "inj_toggle_section", "section": "persona", "on": true }\nedge: pass a "section".`,
    strike: (call) => { if (!call.section) return `inj_toggle_section: pass a "section".`
      let off = []; try { off = JSON.parse(getLS('toto_inj_off', '[]')) || [] } catch (_) {}
      const s = String(call.section), isOff = off.includes(s)
      const want = call.on != null ? !!call.on : isOff   
      if (want) off = off.filter(x => x !== s); else if (!isOff) off.push(s)
      setLS('toto_inj_off', JSON.stringify(off)); recompAll(); return `inj_toggle_section: "${s}" → ${want ? 'on' : 'off'}. recompiled.` } })

})()
