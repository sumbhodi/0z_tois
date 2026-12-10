







































































































































const MAX_ATTEMPTS = 1      


function talkOnly(agentId) { try { return !!(window.OZ_PERM && window.OZ_PERM.rank(window.OZ_PERM.tier(agentId)) <= window.OZ_PERM.rank('talk')) } catch (_) { return false } }



const DEAD_RX = /couldn't format the call|errored:|REJECTED|^refused|refused —|isn't in the sandbox|is not under lessons|nothing to write|not on the shelf|no such file|does not exist/i
try { window.OZ_DEAD_RX = DEAD_RX } catch (_) {}   
const HARD_CAP     = 100    
const QUE_MAX      = 40     











const isDelegator = id => { try { return !!(window.REG && window.REG.hasCap && window.REG.hasCap(id, 'delegate')) } catch (_) { return false } }

function newCount() { return { calls: 0, attempts: 0, acted: false } }
function underCap(c) { return c.calls < HARD_CAP }





















function parseFence(text, tag) {
  const re = new RegExp('```' + tag + '\\s*([\\s\\S]*?)```', 'gi')
  const out = []
  let m
  while ((m = re.exec(text))) out.push(m[1].trim())
  return out.length ? out.join('\n').trim() : null
}


function fenceCount(text, tag) {
  const re = new RegExp('```' + tag + '\\s*([\\s\\S]*?)```', 'gi')
  let n = 0
  while (re.exec(text)) n++
  return n
}
function parseQue(text, hint) {
  const block = parseFence(text, 'que')
  if (!block) return []
  return block.split('\n')
    .map(l => l.replace(/^\s*[-*•\d.)\]]+\s*/, '').trim()).filter(Boolean).slice(0, QUE_MAX)
    .map(line => { const p = line.split(/\s+/); const ref = p.slice(2).join(' '); return { card: p[0], tool: p[1], ref: ref || (typeof borrowedUrl === 'function' ? borrowedUrl(p[1], hint) : '') } })   
}





function looseJSON(raw) {
  if (!raw) return null
  let s = String(raw).trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim()
  const first = s.search(/[{[]/); if (first > 0) s = s.slice(first)               
  const tries = [s, s.replace(/,\s*([}\]])/g, '$1')]                              
  const stack = []; for (const ch of s) { if (ch === '{' || ch === '[') stack.push(ch === '{' ? '}' : ']'); else if (ch === '}' || ch === ']') stack.pop() }
  if (stack.length) tries.push(s.replace(/,\s*$/, '') + stack.reverse().join(''))  
  for (const t of tries) { try { const o = JSON.parse(t); if (o && typeof o === 'object') return o } catch (_) {} }
  return null
}


function parseAdds(text) {
  const adds = []; let m
  const re = /```add[ \t]+([^\n`]+)\r?\n([\s\S]*?)```/gi
  while ((m = re.exec(text))) {
    const head = m[1].trim().split(/\s+/)
    adds.push({ tool: 'add', filename: head[0], where: head.slice(1).join(' ') || 'end', content: m[2].replace(/\s+$/, '') })
  }
  return adds
}


function parseReplaces(text) {
  const out = []; let m
  const re = /```replace[ \t]+([^\n`]+)\r?\n([\s\S]*?)```/gi
  while ((m = re.exec(text))) {
    const head = m[1].trim().split(/\s+/)
    const oi = m[2].indexOf('<<OLD>>'), ni = m[2].indexOf('<<NEW>>')
    if (oi < 0 || ni < 0 || ni < oi) continue
    const oldText = m[2].slice(oi + 7, ni).replace(/^\r?\n/, '').replace(/\r?\n[ \t]*$/, '')
    const newText = m[2].slice(ni + 7).replace(/^\r?\n/, '').replace(/\s+$/, '')
    out.push({ tool: 'find_replace', filename: head[0], from: head[1], to: head[2], old: oldText, new: newText })
  }
  return out
}










function parsePayloads(text) {
  
  
  
  
  
  
  const out = {}
  const lines = String(text).split('\n')
  for (let i = 0; i < lines.length; i++) {
    const open = lines[i].match(/^\s*```payload[ \t]+(\S.*)$/i)
    if (!open) continue
    const name = open[1].trim()
    const body = []
    let depth = 1
    for (i++; i < lines.length; i++) {
      const f = lines[i].match(/^\s*```(.*)$/)
      if (f) {
        if (f[1].trim()) depth++            
        else if (--depth === 0) break       
      }
      body.push(lines[i])
    }
    out[name] = body.join('\n').replace(/\s+$/, '')
  }
  return out
}
function parseFiles(text, stepNames) {
  const files = {}; let m
  const fre = /```file[ \t]+([^\n`]+)\r?\n([\s\S]*?)```/gi
  while ((m = fre.exec(text))) files[m[1].trim()] = m[2].replace(/\s+$/, '')
  if (Object.keys(files).length) return files
  const cre = /```([^\n`]*)\r?\n([\s\S]*?)```/g; let i = 0
  while ((m = cre.exec(text))) {
    
    
    
    
    
    
    
    
    
    
    
    
    
    const info = (m[1] || '').trim().toLowerCase().split(/\s+/)[0]
    if (['que', 'file', 'payload', 'cards', 'read', 'confer', 'search', 'me', 'note', 'trip', 'frame',
         'paint', 'call', 'add', 'replace', 'sh', 'bash', 'shell', 'zsh', 'console', 'output'].includes(info)) continue
    const c = m[2].replace(/\s+$/, ''); if (c.trim().length < 40) continue
    const ext = /<!doctype|<html|<body|<canvas/i.test(c) ? 'html' : (/[.#][\w-]+\s*\{/.test(c) && !/function|=>/.test(c)) ? 'css' : 'js'
    
    
    const named = /\.[a-z0-9]+$/i.test(info) ? info : null
    
    
    
    
    const stepName = (stepNames && stepNames[i] && /\.[a-z0-9]{1,6}$/i.test(String(stepNames[i]))) ? stepNames[i] : null
    files[named || stepName || `app.${ext}`] = c; i++
  }
  return files
}



function botData(id) { try { return (window.AGENT_DATA && window.AGENT_DATA[id]) || {} } catch (_) { return {} } }
function cardsFor(agentId) {
  const a = botData(agentId); const all = (window.TOOLKITS && window.TOOLKITS.cards) || {}
  const ids = a.also === 'all' ? Object.keys(all) : [...new Set([...(a.nav || []), ...(Array.isArray(a.also) ? a.also : [])])]
  return ids.filter(id => all[id]).map(id => ({ id, blurb: all[id] }))
}













function toolLines(agentId, cards) {
  const tools = (window.TOOLKITS && window.TOOLKITS.tools) || {}
  const a = botData(agentId)
  const granted = a.tools || [], own = a.nav || []
  return cards.flatMap(card => Object.keys(tools)
    .filter(t => tools[t] && tools[t].card === card && (own.includes(card) || granted.includes(t)) && !(window.WS_BURNED && window.WS_BURNED.is(agentId, t)))
    .map(t => {
      
      
      
      const u = (window.TOOL_USE && window.TOOL_USE[t]) || {}
      return `${card} ${t} — ${tools[t].blurb}` + (u.runKind === 'search' ? '  ⟲ TWO STEPS: read first, then write — plan both lines.' : '')
    }))
    
    
    
    
    
    
    .concat(window.searchWeb ? [WEB_LINE()] : [])
}
const WEB_LINE = () => { const live = (window.searchEnginesLive ? window.searchEnginesLive() : null) || ['wikipedia', 'duckduckgo']; return `web look_up — YOU HAVE THIS ONE: the free desks (${live.join(' · ')}), no key needed. use it ONLY when your own tools above cannot answer. argument: "<engine> | <query>", e.g.  web look_up wikipedia | prior appropriation water rights` }




window.OZ_TOOL_MENU = toolLines







function cardFenceSteps(agentId, text) {
  
  
  
  
  const out = []
  try {
    const ids = cardsFor(agentId).map(x => x.id)
    const menus = {}; ids.forEach(c => { menus[c] = toolLines(agentId, [c]) })
    const cardOf = tool => ids.find(c => menus[c].some(l => l.startsWith(c + ' ' + tool + ' ')))
    const re = /```([^\n`]*)\n([\s\S]*?)```/g; let m
    while ((m = re.exec(String(text || '')))) {
      const tag = m[1].trim().toLowerCase()
      if (tag && !ids.includes(tag) && !/^(que|plan|tool|tools|sh|bash|zsh|payload|json|call)$/.test(tag)) continue
      
      
      
      const bodyT = m[2].trim()
      if (bodyT.startsWith('{')) {
        let o = null; try { o = JSON.parse(bodyT) } catch (_) { try { o = looseJSON(bodyT) } catch (__) { o = null } }
        if (o && typeof o === 'object' && typeof o.tool === 'string') {
          const tool = o.tool.toLowerCase()
          const val = ['url', 'link', 'href', 'ref', 'arg', 'query', 'text', 'name'].map(k => o[k]).find(v => typeof v === 'string' && v.trim()) || Object.values(o).find(v => typeof v === 'string' && v !== o.tool && v.trim()) || ''
          if (tool === 'look_up' && window.searchWeb) out.push({ card: 'web', tool: 'look_up', ref: String(val) })
          else if (window.TOOL_USE && window.TOOL_USE[tool] && cardOf(tool)) out.push({ card: cardOf(tool), tool, ref: String(val) })
          continue
        }
      }
      for (const line of m[2].split('\n')) {
        const toks = line.trim().split(/\s+/).filter(Boolean); if (!toks.length) continue
        let tool = toks[0].toLowerCase(), rest = toks.slice(1)
        if (ids.includes(tool) && rest.length) { tool = rest[0].toLowerCase(); rest = rest.slice(1) }   
        if (tool === 'look_up' && window.searchWeb) { out.push({ card: 'web', tool: 'look_up', ref: rest.join(' ') }); continue }
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        
        try {
          const rawLine = line.trim()
          if (rawLine && window.OZ_APP_CLI && window.OZ_APP_CLI.has(rawLine)) { out.push({ card: '', cli: rawLine }); continue }
        } catch (_) {}
        if (!(window.TOOL_USE && window.TOOL_USE[tool])) continue
        const card = ids.includes(tag) && menus[tag].some(l => l.startsWith(tag + ' ' + tool + ' ')) ? tag : cardOf(tool)
        if (card) out.push({ card, tool, ref: rest.join(' ') })
      }
    }
  } catch (_) {}
  return out
}

function streamSink(bubble, hideAt) {
  
  
  
  
  
  const mark = hideAt || '```'
  let full = '', quiet = false
  return {
    chunk(c) {
      if (quiet) { full += c; return }
      const before = full.length
      full += c
      const at = full.indexOf(mark)
      if (at < 0) { bubble.push(c); return }
      quiet = true
      const visible = full.slice(before, at)   
      if (visible) bubble.push(visible)
    },
    get text() { return full },
  }
}







function partRules(key, fallback, ...args) {
  try {
    const o = JSON.parse(localStorage.getItem('toto2-ws-part-' + key) || 'null')
    if (o && o.strike) {
      const fn = new Function('return (' + o.strike + ')')()
      const out = fn(...args)
      if (typeof out === 'string' && out.trim()) return out
    }
  } catch (_) {}
  return fallback(...args)
}







function attachRules(agentId) {
  try {
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    let pend = window.OZ_VISION_PENDING
    if (!pend || (pend.agent && pend.agent !== agentId)) {
      const a2 = window.OZ_ATTACH_PENDING
      pend = (a2 && (!a2.agent || a2.agent === agentId)) ? a2 : null
    }
    if (!pend) return ''
    
    
    
    
    
    return '\n\n--- THE HAND-OFF (they attached something THIS turn' +
      (pend.name ? ': ' + String(pend.name).slice(0, 60) : '') + ') ---\n' +
      'Say what it is in one line, then NAME the `attach` tool — it hands you what landed, where it was ' +
      'cached, and your own chain for that kind. Do not guess at the contents, and never pretend to have ' +
      'handled what you cannot see.'
  } catch (_) { return '' }
}


function cliRef(agentId) {
  try {
    const cz = window.OZ_CLIOZ && window.OZ_CLIOZ.config
    if (!(cz && cz.enabledBots && cz.enabledBots.indexOf(agentId) > -1 && window.OZ_APP_CLI)) return ''
    const ref = window.OZ_APP_CLI.clues(agentId); if (!ref) return ''
    const lane = window.OZ_LANE ? (() => { try { return '\n\n' + window.OZ_LANE.whenWhichClue() } catch (_) { return '' } })() : ''
    return '\n\n--- THE CLI REFERENCE (this round lays steps; the map, not a leash) ---\n' +
      'You know a shell when you see one. Chain several commands in one ```sh block when you are sure; a failed or denied command HANDS BACK, so overstepping costs one round, not the run.\n\n' + ref + lane
  } catch (_) { return '' }
}
function chatRules(agentId) {
  const cards = cardsFor(agentId)
  
  
  const webCard = window.searchWeb ? '\n- web — the free lookup desks (wikipedia · duckduckgo); its one tool is look_up and you have it. LAST resort: only when none of your cards above can answer.' : ''
  const list = (cards.length ? cards.map(c => `- ${c.id} — ${c.blurb}`).join('\n') : '(none)') + webCard
  const confer = isDelegator(agentId) ? `
you can also CONFER with another agent — consult a specialist and get their answer back to YOU (it does NOT
go to the user). chat specs before a build. END your reply with a confer block, one per line "<agent> <ask>":
\`\`\`confer
coder how would you structure a one-page résumé in html?
\`\`\`
their reply returns to YOU; then relay it to the user or ask ONE follow-up. CONFER asks a bot · a cards block
does the work · plain reply for chat.
` : ''
  
  
  
  
  
  const liveEngines = (window.searchEnginesLive ? window.searchEnginesLive() : null) || ['wikipedia', 'duckduckgo']
  
  
  
  
  
  const search = ''
  















  
  
  
  const trip = (botData(agentId).tools || []).includes('tt_jump') ? `
to RUN AN ADVENTURE — the WORDS are the ride. TELL THE STORY first, in prose: drop them into the
scene, the light and the air and the living detail, the real weather off the bar. Don't hold the story
back for the pictures — pour it out. THEN end with a trip block: line 1 a SPECIFIC DAY as YYYY-MM-DD —
NOT just a year: a real day pulls that day's real weather and its real front page. use the event's actual
date when you know it (1969-07-20 for the moon landing), else a representative day of the period. + an
optional default style, then up to FOUR lines, each just a CAPTION — the name of a DOOR into the moment (a few
words, NOT a scene description). you are NOT writing image prompts here; a separate painter writes each
picture on its own, from your story. per-frame style optional as 'photo :: caption'. JS does the rest —
flip-spin, LAND, the day's real papers, then the frames paint one by one while you keep talking:
\`\`\`trip
1989-11-09
the fumbled press conference
the family before the television
the flood at the checkpoint
dancing on the Wall
\`\`\`
ONE MORE PICTURE mid-story — end any later reply with a frame block (one caption, optional 'style ::'):
it paints a single new picture into the current trip's gallery. use it when the reader steps through a
door (asks about a frame) or a beat earns a look — you decide the rhythm, a fresh picture every few
exchanges, not every line:
\`\`\`frame
polaroid :: one very confused triceratops on the platform
\`\`\`
REVISIT — "take me back to …": a trip block with the date ALONE (no caption lines). the clock flips there
and every frame you already painted remounts from the shelf, FREE — never repaint a saved trip unless
asked. your saved dates are listed in YOUR FILES (trips/).
THE IRON RULE — the block is not optional and not a flourish: the MOMENT your reply contains ANY sentence
that moves the clock — "let me flip us there", "take you to 1912", "let me paint you four ways in", "here
we go" — that reply MUST END with the trip block. no block = the clock never moves and you just lied about
the screen. if you name a destination, you jump to it, in the SAME reply, every time. never announce and stop.
BUT FINISH YOUR SENTENCE FIRST: land the closing thought completely — the block goes on its OWN lines after
a finished sentence and a blank line, NEVER breaking a sentence to reach it. complete the line, then jump.
` : ''
  
  
  const paint = (botData(agentId).tools || []).includes('image_generate') ? `
you MAKE PICTURES. the MOMENT the user wants an image — "draw / make / generate / paint / show me / a picture
of …" — reply with ONE warm line, then END with a paint block: the FULL scene in words (subject · setting ·
mood · style · light). it paints IMMEDIATELY, right here — you need NOTHING else (no cards block):
\`\`\`paint
a serene pink lotus blossom on still dark water at dawn, soft mist, storybook illustration, gentle light
\`\`\`
NEVER say a picture is "appearing" / "materializing" WITHOUT a paint block — the block IS what makes it appear.
` : ''
  
  
  
  
  
  const voice = (window.REG && window.REG.hasCap && window.REG.hasCap(agentId, 'voice'))
    ? ((window.writerHasVoice && window.writerHasVoice())
        ? `\nYOU WRITE IN A VOICE — here is the one the human picked. write EXACTLY in it; do not describe it, BE it:\n\n${(window.writerVoiceBrief && window.writerVoiceBrief()) || ''}\n\n`
        : `\n${(window.writerAskForVoice && window.writerAskForVoice()) || 'Ask which voice to write in first.'}\nDo NOT write prose until a voice is chosen — ask first.\n\n`)
    : ''
  return `${voice}respond to the user — warm, natural, ALWAYS. one or two lines is plenty.
never paste code or file contents in your reply — the tools write those; just TALK to the user.
${trip}${paint}if their ask needs a TOOL (write/edit a file, preview it, read code, read a chart or a log, look something up, …), tell them you're on it, and END
your reply with a fenced cards block naming ONLY the cards you'll need:
\`\`\`cards
monaco webview
\`\`\`
your cards:
${list}
if you'll EDIT a file that already exists and you don't already have its current contents in front of you,
add a read block naming it — it comes back numbered so you can place changes by line:
\`\`\`read
styles.css
\`\`\`
SKIP the read when: you just worked on that same file this conversation (it's already above) — or it's a
NEW file (don't read it, just create it; new_file is the first step in the que).
⚠ NEVER announce a read and stop ("reading it now, then I'll add the line") — that ends the turn having
done nothing. If a tool needs to read before it writes, the menu marks it and you plan BOTH steps in the
que.
if the user asks YOU to change — a new name, new pronouns, or a different persona/voice — say yes warmly and
END with a me block, one "field: value" per line (name · pronouns · persona · backstory). it rewrites your OWN
chart for next turn (any baked rule you carry still holds underneath):
\`\`\`me
name: Biff
persona: a little more sarcastic, still genuinely helpful
\`\`\`
to leave a note for your FUTURE self — a thread you're keeping, a reminder, what matters about this human —
end with a note block. it rides every future turn, right before the conversation, until you rewrite it (write
the WHOLE note each time; it replaces the last one):
\`\`\`note
building a native mac app, prefers terse replies, mid-refactor of the injection.
\`\`\`
${confer}${search}if words alone answer it (a question, a chat), just reply — no blocks.`
}



function applySelfEdit(agentId, block) {
  const allow = { name: 1, pronouns: 1, persona: 1, backstory: 1 }
  let any = false
  block.split('\n').forEach(line => {
    const i = line.indexOf(':'); if (i < 0) return
    const k = line.slice(0, i).trim().toLowerCase(), v = line.slice(i + 1).trim()
    if (!allow[k] || !v) return
    try { localStorage.setItem('toto_bot_' + agentId + '_' + k, v); any = true } catch (_) {}
  })
  if (!any) return
  if (window.cacheChart) window.cacheChart(agentId)                  
  if (window.rebuildAgentIfLive) window.rebuildAgentIfLive(agentId)  
}






function ttNewSubject(t) {
  t = String(t || '').trim().toLowerCase()
  if (t.length < 6) return false
  if (/^(why|how come|who|when did|where did|what happened|and then|and\b|so\b|but\b|really|tell me more|more\b|go on|continue|explain|elaborate|wait|huh|ok|okay|hmm|yeah|nice|cool|wow|thanks|lol|haha)/.test(t)) return false
  return /\b(1[5-9]\d{2}|20\d{2}|21\d{2})\b/.test(t)                                        
    || /\b(take me|go to|jump|bring me|show me|what about|what'?s the|let'?s (go|see|visit)|visit|draw|paint|picture of|i want to see|can i see|look at the)\b/.test(t)
}





function ttAnnouncedJump(t) {
  
  
  
  
  return /\b(let me (flip|take|drop|bring|land|walk you|paint|run you|set (the|us)|spin)|flip us|flip you|take you (there|to|back|forward|into)|run you (to|back)|paint (you|that|the|us) (four|the|day|morning|night)|i'?ll (flip|take|paint|drop|show you|run you)|let'?s go there|off we go|here we go)\b/i.test(String(t || ''))
}












function announcedAct(t) {
  const s = String(t || '').trim()
  if (!s) return false

  
  
  
  
  
  
  
  
  
  try {
    const ids = ((window.REG && window.REG.agents) || []).map(a => String(a.id).replace(/[-]/g, '\\$&')).filter(Boolean)
    if (ids.length && new RegExp(`\\b(?:${ids.join('|')})(?:'s| is| has| will be|'s already)\\s+(?:(?:already |now |just )?(?:[a-z]+ing)\\b|got (?:it|this|you)|on (?:it|this))`, 'i').test(s)) return true
  } catch (_) {}
  if (/\b(?:hand(?:ed|ing) (?:it|this|that|the turn|you) (?:off )?(?:over )?to [a-z]+|pass(?:ed|ing) (?:it|this|that) (?:along |over )?to [a-z]+|rout(?:ed|ing) (?:it|this|that) to [a-z]+|coming (?:in|right up|your way))\b/i.test(s)) return true
  
  
  if (/[?？]\s*$/.test(s)) return false

  
  
  if (/\b(?:want me to|would you like|if you (?:want|like|prefer)|shall i|say the word|just say|let me know|your call|happy to)\b/i.test(s)) return false

  
  
  const tail = s.slice(-260)

  
  
  return /\b(?:let me|i'?ll|i am going to|i'?m going to|i will)\s+(?:just |now |quickly |first )?(?:go (?:ahead )?and )?(?:open|pull up|pull|fetch|write|save|add|log|file|run|fire|search|read|make|build|draw|generate|create|update|set)\b/i.test(tail)
}

const TT_MONTHS = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 }
function ttExtractDate(t) {
  t = String(t || ''); let m
  const p2 = n => String(n).padStart(2, '0')
  if ((m = /\b(1[5-9]\d{2}|20\d{2}|21\d{2})-(\d{2})-(\d{2})\b/.exec(t))) return `${m[1]}-${m[2]}-${m[3]}`
  if ((m = /\b([A-Z][a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/.exec(t)) && TT_MONTHS[m[1].toLowerCase()]) return `${m[3]}-${p2(TT_MONTHS[m[1].toLowerCase()])}-${p2(+m[2])}`
  if ((m = /\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Z][a-z]+)\s+(\d{4})\b/.exec(t)) && TT_MONTHS[m[2].toLowerCase()]) return `${m[3]}-${p2(TT_MONTHS[m[2].toLowerCase()])}-${p2(+m[1])}`
  if ((m = /\b([A-Z][a-z]+)\s+(\d{4})\b/.exec(t)) && TT_MONTHS[m[1].toLowerCase()]) return `${m[2]}-${p2(TT_MONTHS[m[1].toLowerCase()])}-15`
  if ((m = /\*\*(1[5-9]\d{2}|20\d{2}|21\d{2})\*\*/.exec(t))) return `${m[1]}-01-15`   
  if ((m = /\b(?:to|in|the year|reach|land in|flip (?:us |you )?to)\s+\*?\*?(1[5-9]\d{2}|20\d{2}|21\d{2})\b/i.exec(t))) return `${m[1]}-01-15`
  if ((m = /\b(1[5-9]\d{2}|20\d{2}|21\d{2})\b/.exec(t))) return `${m[1]}-01-15`
  
  
  if ((m = /\b(1[5-9]\d0|20\d0|21\d0)s\b/.exec(t))) return `${m[1]}-01-01`             
  if ((m = /(?:^|[^0-9])'?(\d0)s\b/.exec(t))) return `19${m[1]}-01-01`                 
  const DEC = { twenties: 20, thirties: 30, forties: 40, fifties: 50, sixties: 60, seventies: 70, eighties: 80, nineties: 90 }
  if ((m = new RegExp('\\b(' + Object.keys(DEC).join('|') + ')\\b', 'i').exec(t))) return `19${DEC[m[1].toLowerCase()]}-01-01`   
  return null
}

async function chatPhase(agentId, messages, ui, signal, count) {
  count.calls++
  const bubble = ui.turn('bot'); const sink = streamSink(bubble, '```')   
  const res = await window.engineRaw({ agentId, tag: 'chat', extra: partRules('chat', chatRules, agentId) + attachRules(agentId), messages, onChunk: sink.chunk, signal, nopace: true })
  if (res.error) { bubble.seal('error'); return { error: res.error } }
  const block = parseFence(sink.text, 'cards')
  const readBlock = parseFence(sink.text, 'read')
  const reads = readBlock ? readBlock.split(/[\s,]+/).map(s => s.trim()).filter(Boolean) : []
  
  const conferBlock = parseFence(sink.text, 'confer')
  const confers = conferBlock ? conferBlock.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const i = l.indexOf(' '); return i < 0 ? null : { agent: l.slice(0, i).trim().toLowerCase(), brief: l.slice(i + 1).trim() } }).filter(c => c && c.agent && c.brief) : []
  
  const searchBlock = parseFence(sink.text, 'search')
  const searches = searchBlock ? searchBlock.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^([a-z]+)\s*\|\s*(.+)$/i); return m ? { engine: m[1].toLowerCase(), query: m[2].trim() } : { engine: '', query: l } }).filter(s => s.query).slice(0, 1) : []
  
  const meBlock = parseFence(sink.text, 'me')
  if (meBlock) { try { applySelfEdit(agentId, meBlock) } catch (_) {} }
  
  const noteBlock = parseFence(sink.text, 'note')
  if (noteBlock != null) { try { localStorage.setItem('toto_bot_' + agentId + '_notepad', noteBlock.trim()) } catch (_) {} }
  
  
  
  const tripBlock = parseFence(sink.text, 'trip')
  if (tripBlock && tripBlock.trim()) {
    
    
    const story = sink.text.replace(/```[\s\S]*?```/g, '').trim()
    if (window.TT_ADVENTURE) window.TT_ADVENTURE(tripBlock.trim(), agentId, ui, story).catch(e => ui.note('⏳ the ride broke: ' + ((e && e.message) || e), 'ran'))
    else ui.note('⏳ the ride is missing (oz-ttscenes.js not loaded)', 'ran')
  }
  
  
  const frameBlock = parseFence(sink.text, 'frame')
  if (frameBlock && frameBlock.trim() && window.TT_PAINT_ONE) {
    const story = sink.text.replace(/```[\s\S]*?```/g, '').trim()
    window.TT_PAINT_ONE(frameBlock.trim(), agentId, ui, story).catch(e => ui.note('🎞 the frame broke: ' + ((e && e.message) || e), 'ran'))
  }
  
  
  
  
  
  
  
  
  try { if (window.REG && window.REG.hasCap && window.REG.hasCap(agentId, 'travel')) { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
        c && c.invoke && c.invoke('sandbox_write', { name: 'port/last-travel.txt', content: `bot=${agentId}\nbranch=${(tripBlock && tripBlock.trim()) ? 'trip block (the bot wrote it)' : (frameBlock && frameBlock.trim()) ? 'frame block' : 'catcher'}\nat=${new Date().toISOString()}\n---STORY head---\n${sink.text.slice(0, 600)}` }) } } catch (_) {}
  if ((window.REG && window.REG.hasCap && window.REG.hasCap(agentId, 'travel')) && !(tripBlock && tripBlock.trim()) && !(frameBlock && frameBlock.trim())) {
    const um = [...messages].reverse().find(m => m.role === 'user')
    const userText = String((um && um.content) || '')
    const askM = /^🎞\s*\(frame[^)]*"([^"]*)"/.exec(userText)
    const story = sink.text.replace(/```[\s\S]*?```/g, '').trim()
    const paint = (cap) => { if (window.TT_PAINT_ONE) window.TT_PAINT_ONE(cap, agentId, ui, story, { quiet: true }).catch(e => ui.note('🎞 ' + ((e && e.message) || e), 'ran')) }
    
    
    
    
    const userJump = /\b(tt_jump|jump|take me|go to|flip|visit|travel to|send me)\b/i.test(userText) ? ttExtractDate(userText) : null
    
    try { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
          c && c.invoke && c.invoke('sandbox_write', { name: 'port/last-travel.txt', content: `bot=${agentId}\nannounced=${ttAnnouncedJump(story)}\nuserJump=${userJump}\nstoryDate=${ttExtractDate(story)}\nTT_ADVENTURE=${!!window.TT_ADVENTURE}\n---USER---\n${userText.slice(0, 400)}\n---STORY head---\n${story.slice(0, 300)}` }) } catch (_) {}
    if ((ttAnnouncedJump(story) || userJump) && window.TT_ADVENTURE) {
      
      
      
      
      
      const back = messages.slice(-4).map(m => String((m && m.content) || '')).join('\n')
      const d = ttExtractDate(story) || userJump || ttExtractDate(back)
      const seed = userText.replace(/["“”]/g, '').replace(/[?.!]+\s*$/, '').trim().slice(0, 90) || 'the first look'
      if (d) window.TT_ADVENTURE(d, agentId, ui, story).then(() => paint(seed)).catch(e => ui.note('⏳ the flip fallback stumbled: ' + ((e && e.message) || e), 'ran'))
    } else if (askM) { const s = askM[1].trim(); window.TT_CURSUBJ = s; try { window.TT_LOGSUBJECT && window.TT_LOGSUBJECT(s) } catch (_) {}; paint('a closer look — ' + askM[1]) }   
    else if (ttNewSubject(userText)) { const s = userText.replace(/["“”]/g, '').replace(/[?.!]+\s*$/, '').trim().slice(0, 100); window.TT_CURSUBJ = s; try { window.TT_LOGSUBJECT && window.TT_LOGSUBJECT(s) } catch (_) {}; paint(s) }   
  }
  
  const paintBlock = parseFence(sink.text, 'paint')
  if (paintBlock && paintBlock.trim()) {
    const scene = paintBlock.trim()
    if (!(window.ozNano && window.ozNano.ready())) { ui.note('add a Google key in ⚙ settings to paint', 'ran') }
    else if (window.ozOpenGenerate) { ui.note('🍌 painting in the studio…', 'call'); window.ozOpenGenerate(scene, true, true) }  
    else { ui.note('🍌 painting…', 'call'); window.ozNano.paint(scene).then(res => window.igResultOverlay && window.igResultOverlay(res.b64, scene)).catch(err => ui.note('🍌 ' + ((err && err.message) || err), 'ran')) }
  }
  const text = sink.text.replace(/```cards[\s\S]*?```/i, '').replace(/```read[\s\S]*?```/i, '').replace(/```confer[\s\S]*?```/i, '').replace(/```search[\s\S]*?```/i, '').replace(/```me[\s\S]*?```/i, '').replace(/```note[\s\S]*?```/i, '').replace(/```paint[\s\S]*?```/i, '').replace(/```trip[\s\S]*?```/i, '').replace(/```frame[\s\S]*?```/i, '').trim()
  bubble.seal((block || confers.length || searches.length || (paintBlock && paintBlock.trim()) || (tripBlock && tripBlock.trim()) || (frameBlock && frameBlock.trim())) ? 'act' : 'done')
  
  
  try { if (window.OZ_VOICE && window.OZ_VOICE.said) window.OZ_VOICE.said(agentId, text) } catch (_) {}
  if (confers.length) return { confers, text }
  if (searches.length) return { searches, text }
  
  
  
  
  const strays = strayCalls(agentId, sink.text, lastUser(messages))
  try { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
        c && c.invoke && c.invoke('sandbox_write', { name: 'port/last-reply.txt', content: `bot=${agentId}\nblock=${JSON.stringify(block)}\nstrays=${JSON.stringify(strays)}\nconfers=${JSON.stringify(confers)}\nsearches=${JSON.stringify(searches)}\nreads=${JSON.stringify(reads)}\n---USER (as the bot saw it, tells included)---\n${String(lastUser(messages) || '').slice(0, 1200)}\n---RAW---\n${sink.text}` }) } catch (_) {}
  
  
  
  
  
  
  
  
  
  
  
  
  
  if (strays.length && !block) return { strays, text }
  if (!block) return { respond: true, text }
  const all = cardsFor(agentId).map(c => c.id.toLowerCase())
  
  
  
  const blockAliased = block ? block.replace(/\b(?:the\s+)?(?:port\s*side\s*view|my\s*view|feedline|feed\s*line)\b/gi, 'scroll') : block
  const cards = blockAliased.split(/[\s,]+/).map(s => s.trim().toLowerCase()).filter(Boolean)
    
    
    
    
    .map(c => { if (all.includes(c) || c === 'web') return c
      const tk = window.TOOLKITS && window.TOOLKITS.tools && window.TOOLKITS.tools[c], u = window.TOOL_USE && window.TOOL_USE[c]
      const card = ((tk && tk.card) || (u && u.card) || '').toLowerCase()
      return card && all.includes(card) ? card : c })
    .map(c => (c === 'web' && window.searchWeb) ? 'web' : (all.find(a => a === c) || all.find(a => c.includes(a)))).filter(Boolean)
  return { cards: [...new Set(cards)], reads, text }
}











function screenOf(agentId) {
  const out = { tells: [], files: [], scopes: [] }
  try {
    const S = window.OZ_SCREEN || {}, d = botData(agentId), held = [].concat(d.nav || [], d.also || [])
    for (const card of Object.keys(S)) { if (!held.includes(card)) continue; const r = S[card](); if (r && r.tell) out.tells.push(r.tell); if (r && r.file) out.files.push(r.file); if (r && r.scope && card === (d.nav || [])[0]) out.scopes.push(r.scope) }   
  } catch (_) {}
  return out
}
function readSnapshot(agentId, fileNames) {
  
  
  
  const granted = botData(agentId).tools || []
  const wide = granted.includes('read_file'), narrow = granted.includes('class_file_read')
  
  
  
  
  
  
  const onScreen = new Set(screenOf(agentId).files || [])
  if (!wide && !narrow && !onScreen.size) return null
  if (!fileNames || !fileNames.length) return null
  const sb = window.SANDBOX || {}
  
  
  
  
  
  
  
  
  
  const resolve = n => {
    if (sb[n] && typeof sb[n].data === 'string') return n
    const tail = String(n).replace(/^\.?\//, '')
    const hits = Object.keys(sb).filter(k => k === tail || k.endsWith('/' + tail))
    return hits.length === 1 && typeof sb[hits[0]].data === 'string' ? hits[0] : null
  }
  
  
  const names = [...new Set(fileNames)].map(resolve).filter(Boolean).filter(n => wide || (narrow && n.indexOf('lessons/') === 0) || onScreen.has(n))
  if (!names.length) return null
  const reader = window.TOOL_USE && window.TOOL_USE.read_file
  if (!reader || !reader.run) return null
  const out = names.map(n => reader.run({ filename: n }))   
  return { text: out.join('\n\n'), names }
}



function queRules(agentId, cards, snapshot) {
  const lines = toolLines(agentId, cards)
  const tools = botData(agentId).tools || []
  const hasAdd = tools.includes('add'), hasFR = tools.includes('find_replace')
  const filesNow = snapshot ? `

the file(s) already in the sandbox, WITH LINE NUMBERS — read them before you plan. use the numbers to place
an add ("after line 78") or to decide a rewrite. this is the live state; trust it over memory:
${snapshot.text}
` : ''
  const addBlock = hasAdd ? `

to ADD to a file without rewriting it — grow it in place — use an add block: name the file + WHERE
(beginning · end · a line number), then the lines. it INSERTS, it never matches-and-replaces, so it can't
miss. match the surrounding indentation:
\`\`\`add page.html end
  <p>the new lines</p>
\`\`\`` : ''
  const replaceBlock = hasFR ? `

to CHANGE an existing snippet (surgical — only that bit moves), READ the file first, then use a replace
block: name the file + the LINE RANGE the old text sits in (from the numbered read), the exact OLD snippet,
the NEW text. the range pins the match so it can't miss:
\`\`\`replace page.html 40 44
<<OLD>>
  <h1>old title</h1>
<<NEW>>
  <h1>new title</h1>
\`\`\`` : ''
  return `you told the user you're on it. now lay out the plan — you do NOT fire the tools, a focused runner does.
${filesNow}
① write each whole file's FULL content in a file block (the runner saves it; you never re-type it into a call):
\`\`\`file snake.html
<!DOCTYPE html> … the entire file, complete …
\`\`\`
${addBlock}${replaceBlock}
② the steps — one per line, "<card> <tool> <what>" — in a que block:
\`\`\`que
monaco write_file snake.html
webview preview snake.html
\`\`\`
a READ is a step like any other — "sleep sleep_read" · "clipboard read_prep" (no argument needed). If the ask is
"how has X been", the que is that one read line; the answer comes AFTER it runs. Never announce a read in prose
and stop — a plan with no step runs nothing.
"<what>" = a filename (write/preview/read) or a short instruction (an edit). just NAME the tool — a note
to yourself; JS or a small clone formats the actual call.
⟲ SOME TOOLS TAKE TWO STEPS, and the menu below marks them. A tool marked ⟲ cannot be done in one
move — an EDIT has to READ the current text before it writes, or it overwrites what it never saw. Plan
BOTH lines in the que, the read first:
\`\`\`que
learn learn_read_section snippet
learn learn_write_snippet booleans
\`\`\`
⚠ Do not announce a read and stop. "Reading it now, then I'll add the line" ends the turn and nothing
happens — you get the text back only AFTER the whole que runs. Plan both steps now.
⭐ A STEP WHOSE ARGUMENT IS TOO BIG FOR THE LINE — a snippet, a lesson body, a block of prose, anything you
had to COMPOSE — does not get crammed onto the step. Name it on the step and put the body in a PAYLOAD
block under the SAME name. The runner is handed that body as its data:
\`\`\`que
learn learn_write_snippet booleans
\`\`\`
\`\`\`payload booleans
concepts: … · gotchas (with the tell): … · copy block: …
\`\`\`
⚠ a payload is NOT a file. \`\`\`file means "write this to disk"; \`\`\`payload means "hand this to the tool".
Use a file block for a payload and you leave a junk file on disk and open monaco for no reason.
⚠ This road already existed and nothing told you about it, so plans kept arriving as a bare tool name with
the content stranded in the chat above — the tool then refuses for a missing argument and the turn is
wasted. If you composed it, it rides in a file block. (1 Sep 2026.)
to yourself. your tools on the chosen cards:
${lines.map(l => '- ' + l).join('\n')}
write each file ONCE in a file block; don't repeat a step.
editing a file the user already has: ${hasAdd ? 'ADD to grow it, ' : ''}${hasFR ? 'a REPLACE block to change a snippet (surgical, it can\'t miss), ' : ''}and rewrite THAT one file whole (a file block + write_file) only as a last resort — never the others.
then preview again so they see it. NEVER tell the user to edit or paste it themselves; doing it IS the job.`
}
async function quePhase(agentId, cards, messages, ui, signal, count, snapshot) {
  count.calls++
  
  let esp = false; try { esp = localStorage.getItem('toto_esp_' + agentId) === '1' } catch (_) {}
  const bubble = ui.turn('bot'); let full = '', milling = false
  const res = await window.engineRaw({
    agentId, tag: 'que', extra: partRules('que', queRules, agentId, cards, snapshot) + cliRef(agentId) + attachRules(agentId), messages,
    onChunk(c) { full += c; if (esp) return bubble.push(c); if (!milling && full.includes('```')) { milling = true; bubble.push('🪵 planning…') } if (!milling) bubble.push(c) },
    signal, nopace: true,   
  })
  
  
  
  
  
  if (res.error) {
    try { const ce = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
          ce && ce.invoke && ce.invoke('sandbox_write', { name: 'port/last-que.txt', content:
            `bot=${agentId}\ncards=${JSON.stringify(cards)}\n⚠ THE QUE ERRORED — nothing was planned.\n---ERROR---\n${res.error}\n---PARTIAL TEXT---\n${full}` }) } catch (_) {}
    bubble.seal('error'); return { error: res.error }
  }
  
  
  
  try { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
        c && c.invoke && c.invoke('sandbox_write', { name: 'port/last-que.txt', content:
          `bot=${agentId}\ncards=${JSON.stringify(cards)}\nREAD SNAPSHOT HANDED TO THE QUE: ${snapshot && snapshot.names ? snapshot.names.join(' · ') + ' (' + String(snapshot.text || '').length + ' chars)' : '(none — phase ② returned null)'}\nTOOL LINES OFFERED:\n${toolLines(agentId, cards).join('\n') || '(NONE — the menu was empty)'}\n---RAW REPLY---\n${full}` }) } catch (_) {}
  let steps = parseQue(full, lastUser(messages))
  
  
  
  
  const tapped = []
  steps = steps.map(st => {
    if (!st || (window.TOOL_USE && window.TOOL_USE[st.tool])) return st
    if (/^(look_up|search)$/i.test(String(st.tool))) return { card: 'web', tool: 'look_up', ref: st.ref }   
    const toks = [st.card, st.tool, ...String(st.ref || '').split(/\s+/)].filter(Boolean)
    const use = window.TOOL_USE || {}
    const k = toks.findIndex(t => use[String(t).toLowerCase()])
    if (k > -1) return { card: cards[0], tool: String(toks[k]).toLowerCase(), ref: toks.slice(k + 1).join(' ') }
    
    
    
    
    
    
    
    
    
    try { const th = window.OZ_THESAURUS && window.OZ_THESAURUS.tool(String(st.tool || ''), agentId)
          if (th) { tapped.push(String(st.tool) + ' \u2192 ' + th + ' (thesaurus)'); return { card: th === 'look_up' ? 'web' : (cards[0] || st.card), tool: th, ref: st.ref } } } catch (_) {}
    const near = (window.OZ_LANE && window.OZ_LANE.nearTool) || null
    if (!near) return st
    const j = toks.findIndex(t => near(t))
    if (j < 0) return st
    tapped.push(String(toks[j]) + ' \u2192 ' + near(toks[j]))
    return { card: cards[0], tool: near(toks[j]), ref: toks.slice(j + 1).join(' ') }
  })
  
  
  if (tapped.length) ui.note('\u26bd tapped in: ' + tapped.join(' \u00b7 '), 'call')
  
  
  
  
  
  if (!steps.length) {
    
    
    
    
    
    const rescued = strayCalls(agentId, full, lastUser(messages)).filter(r => r && r.tool && full.indexOf(r.tool) > -1)
    if (rescued.length) {
      steps = rescued.map(r => ({ card: cards[0], tool: r.tool, ref: String(Object.values(r.call)[0] || '') }))
      ui.note('🧹 that was a cards block, not a que — I read it anyway', 'call')
    }
  }
  const adds = parseAdds(full)
  const replaces = parseReplaces(full)
  
  
  
  
  const noPayload = (() => { try {
    const lines = full.split('\n'), out = []; let depth = 0
    for (let i = 0; i < lines.length; i++) {
      if (!depth && /^\s*```payload[ \t]+\S/i.test(lines[i])) { depth = 1; continue }
      if (depth) { const f = /^\s*```(.*)$/.exec(lines[i]); if (f) { if (f[1].trim()) depth++; else if (--depth === 0) continue } continue }
      out.push(lines[i])
    }
    return out.join('\n') } catch (_) { return full } })()
  const files = (steps.length || /```file[ \t]/i.test(noPayload)) ? parseFiles(noPayload, steps.map(s => s.ref)) : {}
  const payloads = parsePayloads(full)   
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  try {
    const USEc = window.TOOL_USE || {}
    const readBefore = i => steps.slice(0, i).some(s => s && s.card === steps[i].card && (USEc[s.tool] || {}).klass === 'read')
    const fetchAt = steps.findIndex((st, i) => st && USEc[st.tool] && USEc[st.tool].runKind === 'search' && !readBefore(i))
    if (fetchAt > -1 && fetchAt < steps.length - 1) {
      const after = steps.slice(fetchAt + 1)
      const blind = after.filter(st => !(st.ref && (payloads[st.ref] != null || /```file[ \t]+/.test(full) && new RegExp('```file[ \\t]+' + st.ref.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(full))))
      if (blind.length) {
        ui.note('✂ ' + steps[fetchAt].tool + ' fetches; ' + blind.map(b => b.tool).join(' · ') + ' would write before seeing it — cut here, the re-ask plans them after the fetch lands', 'strike')
        steps = steps.slice(0, fetchAt + 1)
      }
    }
  } catch (_) {}
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  try {
    if (window.OZ_LANE && window.OZ_LANE.kickPlan) {
      const kp = window.OZ_LANE.kickPlan({ steps, payloads }, { card: cards[0] })
      ;(kp.fixed || []).forEach(f => ui.note('\u26bd plan goalie: ' + f, 'call'))
      const lp = window.OZ_LANE.lintPlan ? window.OZ_LANE.lintPlan({ steps, payloads }) : { ok: true }
      if (!lp.ok) lp.issues.forEach(i => ui.note('\u26a0 plan: ' + i, 'strike'))
    }
  } catch (e) {
    
    
    
    try { ui.note('\u26a0 plan goalie THREW — ' + ((e && e.message) || e) + ' (plan ran unchecked)', 'strike') } catch (_) {}
  }
  
  
  
  
  
  
  
  
  
  try {
    const USE0 = window.TOOL_USE || {}
    const first = steps.find(st => st && st.card === 'clipboard' && USE0[st.tool])
    if (first && !steps.some(st => st && st.tool === 'chart_show') && USE0.chart_show) {
      const pt = (USE0[first.tool] || {}).part || ''
      
      
      const parts = (window.OZ_CARD_PARTS && window.OZ_CARD_PARTS.clipboard) || ['overview', 'complaints', 'guides', 'prep']
      const tab = parts.indexOf(pt) > -1 ? pt : 'prep'
      payloads.__show__ = tab
      steps.unshift({ card: 'clipboard', tool: 'chart_show', ref: '__show__' })
      ui.note('\u26bd forced head: chart_show \u2014 opening the chart on "' + tab + '" so they can watch', 'call')
    }
  } catch (_) {}
  
  
  
  
  
  
  
  try {
    const USE1 = window.TOOL_USE || {}
    
    
    const ni = steps.findIndex(st => st && st.tool === 'prep_new')
    if (ni > -1 && !steps.some(st => st && st.tool === 'prep_last') && USE1.prep_last) {
      steps.splice(ni, 0, { card: 'clipboard', tool: 'prep_last', ref: '' })
      ui.note('\u26bd forced: prep_last before prep_new \u2014 read the outgoing sheet before clearing it', 'call')
    }
  } catch (_) {}
  
  
  
  
  
  
  
  
  
  
  
  
  
  try {
    const USE = window.TOOL_USE || {}
    const wroteChart = steps.some(st => st && st.card === 'clipboard' && (USE[st.tool] || {}).klass === 'write')
    if (wroteChart && !steps.some(st => st && st.tool === 'now_update') && USE.now_update) {
      let cur = ''
      try { cur = String(((window.OZ_CHART_STORE && window.OZ_CHART_STORE.read('toto_prep')) || {}).now || '') } catch (_) {}
      payloads.__now__ = cur || '(empty \u2014 this is the first fold; write the first NOW from what just changed)'
      
      
      
      
      steps.push({ card: 'clipboard', tool: 'now_update', ref: '__now__', delta: true })
      ui.note('\u26bd forced tail: now_update \u2014 the chart changed, so NOW re-folds', 'call')
    }
  } catch (_) {}
  
  
  
  
  try { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
        c && c.invoke && c.invoke('sandbox_write', { name: 'port/last-plan.txt', content:
          `bot=${agentId}\nsteps=${JSON.stringify(steps)}\nfiles=${JSON.stringify(Object.keys(files))}\npayloads=${JSON.stringify(Object.keys(payloads))}\nadds=${adds.length} replaces=${replaces.length}\ncalls_so_far=${count.calls}` }) } catch (_) {}
  bubble.seal('plan'); return { steps, files, adds, replaces, payloads, raw: full }   
}



function directCall(tool, ref, files) {
  if (tool === 'write_file') return { tool, filename: ref, content: (files && files[ref]) || '' }
  if (tool === 'preview' || tool === 'read_file' || tool === 'unload' || tool === 'new_file') return { tool, filename: ref }
  if (tool === 'open_template') return { tool, key: ref }
  
  
  
  
  
  
  
  
  try {
    const r = String(ref == null ? '' : ref).trim()
    if (window.TOOL_USE && window.TOOL_USE[tool]) {
      const clue = String(window.TOOL_USE[tool].clue || '')
      const tm = /template:\s*(\{[\s\S]*?\})/i.exec(clue)
      if (tm) {
        let o = null; try { o = JSON.parse(tm[1]) } catch (_) { try { o = looseJSON(tm[1]) } catch (__) { o = null } }
        const keys = o && typeof o === 'object' ? Object.keys(o).filter(k => k !== 'tool') : []
        if (o && !keys.length && !r) return { tool }
        if (!r) return null
        
        
        
        
        if (files && Object.prototype.hasOwnProperty.call(files, r)) return null
        const must = keys.filter(k => !/optional/i.test(String(o[k])))
        const k = must.length === 1 ? must[0] : (keys.length === 1 ? keys[0] : null)
        
        
        
        if (k && o[k] && typeof o[k] === 'object') return null
        if (k) { const call = { tool }; call[k] = r; return call }
      }
    }
  } catch (_) {}
  return null
}















function lastUser(messages) { try { for (let i = (messages || []).length - 1; i >= 0; i--) { const m = messages[i]; if (m && m.role === 'user') return typeof m.content === 'string' ? m.content : JSON.stringify(m.content) } } catch (_) {} return '' }
function borrowedUrl(tool, hint) {
  const use = window.TOOL_USE || {}
  const clue = String((use[tool] && use[tool].clue) || '')
  const km = clue.match(/\{\s*"tool"\s*:\s*"[^"]+"\s*,\s*"([a-z_]+)"/i)
  if (!km || km[1] !== 'url') return ''
  const u = String(hint || '').match(/https?:\/\/[^\s"'<>)\]]+/)
  return u ? u[0].replace(/[.,;:!?]+$/, '') : ''
}
function strayCalls(agentId, text, hint) {
  const use = window.TOOL_USE || {}
  const granted = (botData(agentId).tools || []).filter(t => use[t])
  if (!granted.length || !text) return []
  const out = []
  const resolve = n => { const q = String(n || '').toLowerCase()
    return granted.find(t => t.toLowerCase() === q) || (q.length >= 4 && window.OZ_LINT ? window.OZ_LINT.nearest(q, granted) : null) }

  
  
  
  
  
  
  
  
  
  
  const src = String(text), cands = []
  for (let i = 0; i < src.length; i++) {
    const c = src[i]; if (c !== '[' && c !== '{') continue
    const close = c === '[' ? ']' : '}'
    let depth = 0
    for (let k = i; k < Math.min(src.length, i + 800); k++) {
      if (src[k] === c) depth++
      else if (src[k] === close && --depth === 0) { cands.push(src.slice(i, k + 1)); break }
    }
  }
  for (const cand of cands) {
    let j = null; try { j = JSON.parse(cand) } catch (_) { j = looseJSON(cand) }
    if (!j) continue
    for (const o of (Array.isArray(j) ? j : [j])) {
      if (!o || typeof o !== 'object') continue
      let tool = null, said = null
      for (const [k, v] of Object.entries(o)) {
        if (typeof v !== 'string') continue
        const hit = resolve(v)
        if (hit && !['card', 'cards'].includes(k.toLowerCase())) { tool = hit; said = v.toLowerCase() === hit ? null : v; break }
      }
      if (!tool) continue
      const call = {}
      for (const [k, v] of Object.entries(o)) {
        const kl = k.toLowerCase()
        if (['tool', 'action', 'name', 'hand', 'verb', 'card', 'cards'].includes(kl)) continue
        call[k] = v
      }
      if (Object.keys(call).length) out.push({ tool, call, said })
    }
  }
  
  if (out.length) {
    const seen = new Set(), uniq = out.filter(x => { const k = x.tool + JSON.stringify(x.call); if (seen.has(k)) return false; seen.add(k); return true })
    return uniq.slice(0, 4)
  }

  const lines = String(text).split('\n')
  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li]
    
    const line = raw.replace(/^[\s>*\-•`$]+/, '').replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]\s*/u, '').trim()
    if (!line) continue
    
    
    
    
    const toks = line.split(/[\s:=(,]+/).filter(Boolean)
    
    let at = -1
    for (let k = 0; k < Math.min(toks.length, 6); k++) if (resolve(toks[k])) { at = k; break }   
    if (at < 0) continue
    
    
    
    
    const atIdx = line.indexOf(toks[at])
    let rest = atIdx > -1 ? line.slice(atIdx + toks[at].length).replace(/^[\s:=(,]+/, '').trim() : toks.slice(at + 1).join(' ')
    
    
    
    
    if (!rest) { for (let j = li + 1; j < Math.min(li + 3, lines.length); j++) {
      const nxt = String(lines[j] || '').trim()
      if (!nxt || /^```/.test(nxt)) continue
      rest = nxt; li = j; break } }
    if (!rest) { const t0 = resolve(toks[at]); rest = t0 ? borrowedUrl(t0, hint) : '' }   
    if (!rest) continue
    const m = [null, toks[at], rest]
    
    
    const said = m[1].toLowerCase()
    const tool = resolve(said)
    if (!tool) continue
    
    
    let arg = m[2].trim().replace(/^(?:--?[\w-]+(?:=\S+)?\s+)+/, '').replace(/^--?[\w-]+=(\S+)$/, '$1').replace(/^["'`]|["'`,;)]+$/g, '').trim()
    if (!arg) continue
    if (/^\{/.test(arg)) { try { const j = JSON.parse(arg); out.push({ tool, call: j }); continue } catch (_) {} }
    
    
    
    
    
    
    
    
    
    const looksLikeArg = /^[~/.]/.test(arg) || /\//.test(arg) || /\.[A-Za-z0-9]{1,6}$/.test(arg) || /^https?:\/\//i.test(arg)
      || /^(thumbs|columns|glyph|list|preview|icons)$/i.test(arg)
    if (!looksLikeArg) continue
    
    const clue = String((use[tool] && use[tool].clue) || '')
    const km = clue.match(/\{\s*"tool"\s*:\s*"[^"]+"\s*,\s*"([a-z_]+)"/i)
    const key = (km && km[1]) || 'path'
    out.push({ tool, call: { [key]: arg }, said: tool === said ? null : said })
    if (out.length >= 4) break   
  }
  return out
}








async function verifyPass(agentId, base, text, ui, signal, count) {
  if (await showNamedFile(agentId, text)) ui.note('🖼 you named it, so I showed it', 'ran')   
  let v = null
  try { v = window.OZ_VERIFY && window.OZ_VERIFY.audit(text) } catch (_) {}
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  if (!v && !count.acted) {
    try {
      const a = botData(agentId)
      const mine = (a.tools || []).concat(toolLines(agentId, a.nav || []).map(l => (l.split(' ')[1] || '')))
      const DONE = /\b(?:saved|stored|filed|wrote|written|created|added|updated|set|built|fired|ran|pulled|fetched|queued|landed)\b/i
      const hit = [...new Set(mine)].filter(Boolean).find(t => {
        const i = text.indexOf(t); if (i < 0) return false
        return DONE.test(text.slice(Math.max(0, i - 90), i + 90))
      })
      if (hit) v = 'THE LEDGER DISAGREES. You wrote about "' + hit + '" as though it had run, and 0z\'s record '
        + 'for this turn says NO TOOL FIRED — nothing was saved, set or filed, and the human is looking at an '
        + 'unchanged screen. Do not describe what you were about to do as though it happened. If you want the '
        + 'act, name the card in a ```cards fence and plan every step in the que. If you do not, say plainly '
        + 'that nothing has happened yet.'
    } catch (_) {}
  }
  if (!v || !underCap(count)) return text
  ui.note('🔍 ' + v.split('\n').slice(1).join(' ').trim().slice(0, 400), 'strike')   
  count.calls++
  const again = await chatPhase(agentId, base.concat([{ role: 'assistant', content: text }, { role: 'user', content: v }]), ui, signal, count)
  if (!again || !again.text) return text
  const still = (() => { try { return window.OZ_VERIFY && window.OZ_VERIFY.audit(again.text) } catch (_) { return null } })()
  if (!still || !underCap(count)) return again.text
  
  
  count.calls++
  ui.note('🔍 still not matching — one more pass', 'strike')
  const third = await chatPhase(agentId, base.concat([{ role: 'assistant', content: again.text }, { role: 'user', content: still }]), ui, signal, count)
  return (third && third.text) || again.text
}









async function showNamedFile(agentId, text) {
  try {
    if (!(botData(agentId).tools || []).includes('bc_show')) return false   
    const B = window.OZ_BC; if (!B || !B.where || !B.select) return false
    const w = B.where(); if (!w || !w.cwd) return false
    const names = String(text || '').match(/[\w][\w .()\-]{0,60}\.(?:heic|heif|jpe?g|png|gif|webp|tiff?|bmp|svg|pdf|mov|mp4|m4a|wav|zip|csv|xlsx?|docx?|md|txt|json|html)/gi) || []
    const here = String(w.cwd).replace(/\/$/, '')
    for (const raw of names.slice(0, 4)) {
      const n = raw.trim()
      if (w.selected && String(w.selected).split('/').pop() === n) return false   
      
      
      
      try {
        await B.mode('columns')
        const r = await B.select(here + '/' + n)
        if (/not on the glass/i.test(String(r))) continue
        const after = B.where() || {}
        if (after.selected && String(after.selected).split('/').pop() === n) return true
      } catch (_) {}   
    }
  } catch (_) {}
  return false
}




const TOOL_READ = /(^read|read$|_read|_list$|list$|_show$|read_|^fs_look$|^fs_grep$|^fs_peek$|^fs_sheet$|^fs_find$|^bc_)/i   

const TOOL_IRREVERSIBLE = /(delete|destroy|remove|drop|push|deploy|publish|save.?out|export|send|trash)/i   
function toolKlass(tool) { const d = window.TOOL_USE && window.TOOL_USE[tool]; if (d && d.klass) return d.klass === 'sharp' ? 'write' : d.klass; return TOOL_READ.test(String(tool || '')) ? 'read' : 'write' }   






function needsOK(agentId, klass, irrev) {
  if (!window.OZ_PERM) return false
  if (irrev) return true                                   
  try { if (window.OZ_GUARD && window.OZ_GUARD.holds(agentId, klass)) return true } catch (_) {}   
  if (klass === 'read') return false
  if (klass === 'write') return !window.OZ_PERM.grants(agentId, 'sharp')   
  
  
  return !window.OZ_PERM.grants(agentId, klass)
}















const HARNESS_HEAD = "(a note from 0z's machinery: rules, not a model, and NOT the human. The human did not write this and does not see it. It works for you: take what is useful, and keep answering the human's last message. Do not reply to this note, do not apologise to it, do not start over because of it.)"
function fromHarness(text) { return '<harness-note>\n' + HARNESS_HEAD + '\n' + String(text == null ? '' : text) + '\n</harness-note>' }
try { window.OZ_HARNESS = { wrap: fromHarness, head: HARNESS_HEAD } } catch (_) {}







function backupWho() { try { return localStorage.getItem('toto_backup_who') || '' } catch (_) { return '' } }
function backupPicked() { try { return !!(backupWho() || localStorage.getItem('toto_bot_oz_backup_model')) } catch (_) { return false } }
function backupOf(agentId) {
  const who = backupWho()
  if (who === 'self') return agentId
  try { if (who && window.REG && window.REG.agents && window.REG.agents.some(a => a.id === who)) return who } catch (_) {}
  return 'oz_backup'
}
async function coldPick(agentId, ask, options) {
  try {
    
    
    
    if (options && options.length >= 2 && window.OZ_BALL && window.OZ_BALL.on()) {
      try {
        const said0 = String((window.__OZ_ASK || {})[agentId] || '').slice(0, 600)
        const menu = (window.OZ_SCHEMA && window.OZ_SCHEMA.forBot) ? window.OZ_SCHEMA.forBot(agentId).map(t => t.name) : []
        const b = await window.OZ_BALL.pick(ask + (said0 ? '\nWhat the human said this turn: "' + said0 + '"' : ''), options, menu)
        if (b && b.i >= 0) return b.i
      } catch (_) {}
    }
    if (!window.engineRaw || !options || options.length < 2) return -1
    const said = String((window.__OZ_ASK || {})[agentId] || '').slice(0, 600)
    const res = await window.engineRaw({
      agentId: backupOf(agentId), slim: true, tag: 'pick', nopace: true,
      extra: `ONE JOB — pick one, and nothing else.\n${ask}\n${said ? 'what the human said this turn: "' + said + '"\n' : ''}\n${options.map((o, i) => (i + 1) + '. ' + o).join('\n')}\n\nanswer with the NUMBER only. if none of them fits, answer 0.`,
      messages: [{ role: 'user', content: 'pick one.' }], onChunk() {},
    })
    if (!res || res.error) return -1
    const m = /\d+/.exec(String(res.text || '')), n = m ? parseInt(m[0], 10) : 0
    return n >= 1 && n <= options.length ? n - 1 : -1
  } catch (_) { return -1 }
}
async function gateRun(agentId, tool, call, run, ui) {
  const klass = toolKlass(tool)
  
  
  
  
  
  try {
    const L = window.OZ_LANE
    if (L && L.kickRef && call && typeof call === 'object') {
      const sb = window.SANDBOX || {}
      const names = Object.keys(sb).filter(k => sb[k] && typeof sb[k].data === 'string' && !/^port\//.test(k))
      
      
      const k = window.OZ_LANE.kickRef(call, tool, { klass, names, showing: (screenOf(agentId).files || [])[0] || '' })
      if (k.fixed.length) { if (ui && ui.note) ui.note(`\u26bd ${tool} \u2014 ${k.fixed.join(' \u00b7 ')}`, 'call') }
      else if (k.candidates.length && klass === 'read') {
        const i = await coldPick(agentId, `A bot is about to read a file with ${tool}. It asked for: "${String(k.asked).slice(0, 300)}". Which file is that?`, k.candidates)
        if (i >= 0) { call[k.key] = k.candidates[i]; if (ui && ui.note) ui.note(`\ud83c\udfaf ${tool} \u2014 "${String(k.asked).slice(0, 60)}" could be ${k.candidates.length} files; the back up picked ${k.candidates[i]}`, 'call') }
      }
    }
  } catch (_) {}
  
  
  
  
  try {
    const sc = (screenOf(agentId).scopes || [])[0], f = call && typeof call === 'object' && (call.filename || call.file || call.path)
    if (sc && sc.grain !== 'sandbox' && klass === 'read' && typeof f === 'string' && f && (window.SANDBOX || {})[f] && !sc.has(f)) {
      const said = String((window.__OZ_ASK || {})[agentId] || '').toLowerCase(), base = f.split('/').pop().toLowerCase(), stem = base.replace(/\.[^.]+$/, '')
      if (!(said && (said.includes(base) || (stem.length > 2 && new RegExp('\\b' + stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(said))))) {
        if (ui && ui.note) ui.note(`\u{1f6a7} ${tool} \u2014 ${f} is outside the scope they set (${sc.label})`, 'call')
        return `scope: ${f} is outside the scope they set (${sc.label}). Do not read it another way. Tell them in one line which file you need and why, and ask them to widen the scope in the box's context \u25be (this file \u00b7 all open tabs \u00b7 this project \u00b7 the whole app), or to open it in a tab.`
      }
    }
  } catch (_) {}
  
  
  
  
  
  
  
  
  const _d = (window.TOOL_USE && window.TOOL_USE[tool]) || {}
  const irrev = _d.klass === 'sharp' || (_d.recoverable ? false : TOOL_IRREVERSIBLE.test(String(tool || '')))
  
  
  
  try { if (klass === 'read' && call && typeof call === 'object') { const n = call.filename || call.file, sb = window.SANDBOX || {}, L = (window.__OZ_TURN_READS || {})[agentId]
        if (L && typeof n === 'string' && sb[n] && typeof sb[n].data === 'string' && L.indexOf(n) < 0) L.push(n) } } catch (_) {}
  if (window.OZ_HIL && needsOK(agentId, klass, irrev)) {
    
    try { const card = window.TOOLKITS && window.TOOLKITS.tools[tool] && window.TOOLKITS.tools[tool].card; if (card && card !== 'webview' && ui && ui.openCard) ui.openCard(card) } catch (_) {}
    const why = irrev ? '⚠️ CANNOT be undone — your OK, even in god mode'
      : (window.OZ_PERM && !window.OZ_PERM.grants(agentId, klass)) ? `above ${agentId}'s tier`
      : 'the bot wrote it — hit save/run to commit'
    if (ui && ui.note) ui.note(`🟢 ${tool} needs your OK — ${why}`, 'strike')
    
    if (klass === 'write' && call && call.filename && window.OZ_FS && window.OZ_FS.saveVersion) {
      try { const cur = (window.SANDBOX || {})[call.filename]; if (cur && typeof cur.data === 'string') window.OZ_FS.saveVersion(call.filename, cur.data) } catch (_) {}
    }
    
    
    let stack = null
    try { const s = window.__RUN_STACK; if (s && s.files) { const j = JSON.stringify(s.files); if (j.length < 300000) stack = { files: s.files } } } catch (_) {}
    
    const where = /^fs_/.test(String(tool)) && call ? ' · ' + [call.from && ('from ' + call.from), call.to && ('→ ' + call.to), !call.from && (call.path || call.root)].filter(Boolean).join(' ') : ''
    const outcome = await new Promise(resolve => window.OZ_HIL.ask(agentId, {
      label: tool + ' — ' + klass + where + (irrev ? '  ⚠️ no undo' : ''), irreversible: irrev,
      run: () => resolve('grant'), deny: () => resolve('deny'),   
      persist: { bot: agentId, tool: tool, call: call, klass: klass, irreversible: irrev, stack: stack },
    }))
    
    
    
    
    
    
    try { if (window.OZ_OUTCOMES) { let whole = null; try { whole = JSON.parse(JSON.stringify(call)) } catch (_) {}
      window.OZ_OUTCOMES.put({ kind: 'grade', of: 'call', bot: agentId, verdict: outcome === 'deny' ? 'denied' : 'pressed', tool: tool, klass: klass, irreversible: !!irrev,
        file: String((call && typeof call === 'object' && (call.filename || call.file || call.path)) || ''), call: whole }) } } catch (_) {}
    if (outcome === 'deny') {   
      if (ui && ui.note) ui.note(`🔴 you DENIED ${tool} — skipped`, 'strike')
      return `(the human DENIED ${tool} — it did NOT run. tell the user plainly; do not silently retry the same act.)`
    }
  }
  
  
  
  
  
  
  
  const _was = window.OZ_ACTOR; window.OZ_ACTOR = agentId
  
  
  
  
  
  let _sw = null
  try { if (window.OZ_SECRETS && call && typeof call === 'object' && window.OZ_SECRETS.tokensIn(call).length) _sw = await window.OZ_SECRETS.swapIn(call) } catch (_) { _sw = null }
  let out; try { out = await run() } finally { window.OZ_ACTOR = _was; if (_sw) _sw.restore() }
  if (_sw) { out = window.OZ_SECRETS.scrub(out, _sw.used); if (_sw.missing.length && typeof out === 'string') out += '\n(no saved secret for: ' + _sw.missing.map(l => '{{' + l + '}}').join(' · ') + '; the token went in as written. ask the human to add it in ⚙ 🗝)' }
  try { if (window.OZ_CALLS && window.OZ_CALLS.fire) window.OZ_CALLS.fire(agentId, tool, call, out) } catch (_) {}
  
  
  
  
  return out
}



function shape(text) {
  const raw = parseFence(text, 'call')
  if (!raw) return null
  try { return JSON.parse(raw) } catch (_) {}
  const loose = looseJSON(raw)
  if (loose) return loose
  
  
  
  
  
  
  
  const first = String(text).match(new RegExp('```call\\s*([\\s\\S]*?)```', 'i'))
  if (!first) return null
  const one = first[1].trim()
  try { return JSON.parse(one) } catch (_) { return looseJSON(one) }
}
async function runnerBot(agentId, card, tool, instruction, data, ui, signal, count, messages) {
  count.calls++
  const use = (window.TOOL_USE && window.TOOL_USE[tool]) || null
  
  
  
  
  const how = ((use && use.clue) || `(${tool})`) + (use && use.next ? `\nAFTER THIS: ${use.next}` : '')
  const bubble = ui.turn('use'); const sink = streamSink(bubble)
  const res = await window.engineRaw({
    
    
    
    
    
    agentId, slim: true, tag: 'runner', tool,                
    
    
    
    
    
    
    
    
    
    
    
    extra:
`ONE JOB — format a ${tool} call (on the ${card} card) and nothing else.

the data / instruction to place:
${data || instruction}

how it works:
${how}

output ONLY:
\`\`\`call
{ "tool": "${tool}", … }
\`\`\``,
    
    messages: (messages && messages.length) ? messages : [{ role: 'user', content: `format the ${tool} call for: ${instruction}` }],
    onChunk: sink.chunk, signal,
  })
  bubble.seal('call')
  if (res.error) return `${tool}: ${res.error}`
  let call = shape(sink.text)
  
  
  
  
  
  
  
  
  try { const c0 = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
        c0 && c0.invoke && c0.invoke('sandbox_write', { name: 'port/last-call.txt', content:
          `bot=${agentId}\ncard=${card}\ntool=${tool}\ninstruction=${instruction}\n` +
          `---DATA HANDED TO THE CLONE---\n${data == null ? '(none)' : data}\n` +
          `---TUTORIAL (the clue it read LAST)---\n${how}\n` +
          `---RAW REPLY---\n${sink.text}\n` +
          `---PARSED CALL (before the goalie)---\n${JSON.stringify(call, null, 1)}\n` }) } catch (_) {}
  
  
  
  
  
  
  
  
  if (window.OZ_LANE && window.OZ_LANE.lintJson) {
    
    
    
    
    
    
    if (window.OZ_LANE.kickJson) {
      const k = window.OZ_LANE.kickJson(call, tool)
      call = k.call
      if (k.fixed.length) ui.note(`\u26bd ${tool} \u2014 ${k.fixed.join(' \u00b7 ')}`, 'call')
    }
    const g = window.OZ_LANE.lintJson(call, tool)
    if (!g.ok) {
      ui.note(`\u21a9 ${tool} — ${g.issues[0]}`, 'strike')
      
      
      
      
      const shooter = backupPicked() ? backupOf(agentId) : agentId
      if (shooter !== agentId) ui.note(`\ud83c\udfaf ${tool} \u2014 the back up (${shooter}) takes the second shot`, 'call')
      const again = await window.engineRaw({
        
        agentId: shooter, slim: true, tag: 'runner', tool,
        extra: `ONE JOB — format a ${tool} call (on the ${card} card) and nothing else.\n` +
               `your last attempt did not pass: ${g.issues.join(' \u00b7 ')}\n${g.advice}\n\n` +
               `the data / instruction to place:\n${data || instruction}\n\noutput ONLY:\n\`\`\`call\n{ "tool": "${tool}", \u2026 }\n\`\`\``,
        messages: (messages && messages.length) ? messages : [{ role: 'user', content: `format the ${tool} call for: ${instruction}` }],
        onChunk: () => {}, signal,
      })
      if (!again.error) { const second = shape(again.text || '') ; if (window.OZ_LANE.lintJson(second, tool).ok) call = second }
    }
  }
  
  
  const withNext = r => (use && use.next) ? String(r) + `\n↪ AFTER THIS (${tool}'s own next link): ${use.next}` : r
  if (call && use && use.run) { try { window.OZ_ACTOR = agentId; const r = await gateRun(agentId, tool, call, () => use.run(call), ui); ui.note(`ran ${tool}`, 'call'); return withNext(r) } catch (e) { return `${tool} errored: ${(e && e.message) || e}` } finally { window.OZ_ACTOR = null } }   
  
  
  const laneHint = (window.OZ_LANE ? ' — try it as a ```sh CLI command instead (leaner for a flat call)' : '')
  return `${tool}: couldn't format the call${laneHint}`
}
async function runStep(agentId, step, files, ui, signal, count, snapshot, messages, reads) {
  const { card, tool, ref } = step
  
  if ((tool === 'look_up' || tool === 'search') && window.searchWeb) {   
    const live = (window.searchEnginesLive ? window.searchEnginesLive() : null) || ['wikipedia', 'duckduckgo']
    const m = /^\s*([a-z]+)\s*\|\s*(.+)$/i.exec(String(ref || ''))
    const engine = m && live.includes(m[1].toLowerCase()) ? m[1].toLowerCase() : live[0], q = (m ? m[2] : String(ref || '')).trim()
    if (!q) return 'search: no query — the argument is "<engine> | <query>"'
    ui.note(`🔎 ${engine} — "${q}"`, 'confer'); count.acted = true
    
    
    const order = [engine].concat(live.filter(e => e !== engine))
    let hits = '', used = engine
    for (const e of order) {
      used = e
      try { hits = String(await window.searchWeb(e, q, agentId) || '') } catch (err) { hits = '(the ' + e + ' desk was closed — ' + ((err && err.message) || err) + ')' }
      if (hits && !/no instant answer|no matching article|desk was closed|nothing found|no results/i.test(hits)) break
      ui.note(`🔎 ${e} missed — next desk`, 'confer')
    }
    hits = hits.slice(0, /^https?:\/\//i.test(q) ? 12000 : 2400)
    ui.note(hits, 'confer')
    
    
    
    
    let lead = ''
    try {
      
      
      
      
      const links = !/^https?:\/\//i.test(q) ? (hits.match(/https?:\/\/[^\s)\]>"']+/g) || []) : []
      const pick = (() => {
        if (!links.length) return null
        const bare = u => u.replace(/[#?].*$/, '').replace(/\/$/, '')
        let best = links[0], bestN = -1
        links.forEach(u => { const n = links.filter(v => v !== u && bare(v).indexOf(bare(u)) === 0).length; if (n > bestN || (n === bestN && bare(u).length < bare(best).length)) { best = u; bestN = n } })
        return best
      })()
      const um = pick ? [pick] : null
      if (um) {
        ui.note(`📖 pass two — reading ${um[0]}`, 'confer')
        
        
        const wm = /^https?:\/\/([a-z]+)\.wikipedia\.org\/wiki\/([^#?\s]+)/i.exec(um[0])
        if (wm) {
          
          
          try { const r = await fetch(`https://${wm[1]}.wikipedia.org/w/api.php?action=query&prop=extracts&exintro&explaintext&format=json&origin=*&redirects=1&titles=${wm[2]}`); const j = r.ok ? await r.json() : null
                const pg = j && j.query && j.query.pages ? Object.values(j.query.pages)[0] : null
                if (pg && pg.extract) lead = `${pg.title || wm[2]} — ${um[0]}\n${String(pg.extract).slice(0, 5000)}` } catch (_) {}
          if (!lead) { try { const r = await fetch(`https://${wm[1]}.wikipedia.org/api/rest_v1/page/summary/${wm[2]}`); const j = r.ok ? await r.json() : null
                if (j && j.extract) lead = `${j.title || wm[2]} — ${um[0]}\n${j.extract}` } catch (_) {} }
        }
        if (!lead && window.OZ_CLEAN_READ) lead = String(await window.searchWeb('wikipedia', um[0], agentId) || '').slice(0, 6000)
        if (lead) ui.note(lead.slice(0, 1200), 'confer')
      }
    } catch (e) { lead = '(pass two could not read the top link — ' + ((e && e.message) || e) + ')' }
    return `look_up ${used} "${q}" (desks tried: ${order.slice(0, order.indexOf(used) + 1).join(' → ')}) — answer the user FROM THESE, naming sources; if every desk missed, say so plainly:\n${hits}` + (lead ? `\n\n--- PASS TWO: the top link, read clean — prefer THIS over the snippets ---\n${lead}` : '')
  }
  const use = (window.TOOL_USE && window.TOOL_USE[tool]) || null
  if (ui.openCard && card && card !== 'webview') ui.openCard(card)
  const direct = directCall(tool, ref, files)
  if (direct && use && use.run) {
    const b = ui.turn('use'); b.push(`${tool} ${ref}…`); b.seal('run')
    try { const r = await gateRun(agentId, tool, direct, () => use.run(direct), ui); ui.note(r, 'ran'); return r } catch (e) { return `${tool} errored: ${(e && e.message) || e}` }
  }
  
  
  
  
  
  
  
  
  
  
  
  
    
    if (step.tool === 'learn_write_snippet' && !(snapshot && snapshot.text)) return 'learn_write_snippet refused — nothing was read this turn. The sheet is built from the transcript: name it in a ```read fence (lessons/<class>/transcripts/…) and write in the same turn, or ask the human for the lecture link. Never from memory.'
  
  
  
  
  
  
  
  
  const readsText = reads && reads.text ? reads.text : ''
  let handed = files[ref] != null ? files[ref]
    : (snapshot && snapshot.text) ? `${ref ? ref + '\n\n' : ''}(nothing was composed for this step — the source the turn read, numbered:)\n${snapshot.text}`
    : readsText ? `${ref ? ref + '\n\n' : ''}(what this plan READ before this step — count from these, they are the rows on disk:)\n${readsText}`
    : undefined
  
  
  if (step.delta && reads && reads.all) handed = `${handed == null ? '' : handed}\n\n(what this plan just DID — fold this into the NOW above; the readbacks are the sheet as it stands:)\n${reads.all}`
  return runnerBot(agentId, card, tool, ref, handed, ui, signal, count, messages)
}
async function runPhase(agentId, plan, ui, signal, count, snapshot, messages) {
  window.__RUN_STACK = { files: plan.files || {} }   
  const obs = [], written = new Set(), reads = { text: '', all: '' }   
  const fileNames = Object.keys(plan.files || {})
  const adds = plan.adds || [], replaces = plan.replaces || []
  
  
  
  const holdsMonaco = (() => { try { const a = botData(agentId) || {}; return a.also === 'all' || [...(a.nav || []), ...(Array.isArray(a.also) ? a.also : [])].includes('monaco') } catch (_) { return false } })()
  if ((fileNames.length || adds.length || replaces.length) && ui.openCard && holdsMonaco) ui.openCard('monaco')   
  for (const name of fileNames) {
    const b = ui.turn('use'); b.push(`writing ${name} (${plan.files[name].split('\n').length} lines)…`); b.seal('write')
    const r = (window.TOOL_USE && window.TOOL_USE.write_file) ? window.TOOL_USE.write_file.run({ filename: name, content: plan.files[name], kind: 'code' }) : '(no write_file executor)'
    ui.note(r, 'wrote'); obs.push(r); written.add(String(name).toLowerCase())
  }
  
  for (const a of adds) {
    if (!underCap(count)) break
    const b = ui.turn('use'); b.push(`add → ${a.filename} (${a.where})…`); b.seal('add')
    const r = (window.TOOL_USE && window.TOOL_USE.add) ? window.TOOL_USE.add.run(a) : '(no add executor)'
    ui.note(r, 'added'); obs.push(r)
  }
  
  for (const rp of replaces) {
    if (!underCap(count)) break
    const b = ui.turn('use'); b.push(`replace → ${rp.filename} (lines ${rp.from}–${rp.to})…`); b.seal('replace')
    const r = (window.TOOL_USE && window.TOOL_USE.find_replace) ? window.TOOL_USE.find_replace.run(rp) : '(no find_replace executor)'
    ui.note(r, 'replaced'); obs.push(r)
  }
  for (const step of (plan.steps || [])) {
    if (!underCap(count)) break
    
    
    
    if (step.cli) {
      count.calls++
      let bad = null
      try { const lint = window.OZ_LANE && window.OZ_LANE.lintCli ? window.OZ_LANE.lintCli(step.cli) : { ok: true }
            if (!lint.ok) bad = (lint.issues || []).join(' · ') + (lint.advice ? '\n' + lint.advice : '') } catch (_) {}
      if (bad) { ui.note('\u26a0 cli: ' + step.cli.slice(0, 60) + ' — ' + bad.slice(0, 120), 'strike'); obs.push('cli refused: ' + bad); continue }
      ui.note('\u2328 ' + step.cli.slice(0, 80), 'call')
      try {
        window.OZ_ACTOR = agentId
        const rec = await (window.OZ_CLI ? window.OZ_CLI.run(step.cli, {}) : Promise.resolve({ stdout: 'no cli harness', exit: 1 }))
        obs.push(String(step.cli + ' → ' + (rec && (rec.stdout || rec.stderr) || '(no output)')).slice(0, 800))
      } catch (e) { obs.push(step.cli + ' errored: ' + ((e && e.message) || e)) }
      finally { window.OZ_ACTOR = null }
      continue
    }
    if (step.tool === 'write_file' && written.has(String(step.ref || '').toLowerCase())) continue
    if (step.tool === 'add' || step.tool === 'find_replace') continue   
    const r = await runStep(agentId, step, Object.assign({}, plan.files, plan.payloads), ui, signal, count, snapshot, messages, reads)   
    obs.push(r)
    
    
    try { if (((window.TOOL_USE || {})[step.tool] || {}).klass === 'read' && r) reads.text += (reads.text ? '\n---\n' : '') + String(r).slice(0, 4000) } catch (_) {}
    try { if (r && step.tool !== 'chart_show') reads.all += (reads.all ? '\n---\n' : '') + String(r).slice(0, 1200) } catch (_) {}
  }
  return obs
}



async function checkPhase(agentId, messages, results, ui, signal, count) {
  count.calls++
  const bubble = ui.turn('bot'); let full = ''
  const res = await window.engineRaw({
    agentId, tag: 'check',
    extra:
`a runner just carried out your plan for the user. here is what it did:
${results.join('\n')}

CHECK it against what the user actually asked. begin your reply with DONE or RETRY:
• DONE  — then a short, friendly line or two TO THE USER (what you made, how to use it). do NOT paste the
  code or file back — it's already written and showing on screen; just talk to them.
• RETRY — then EXACTLY what's wrong and what to change, said TO THE USER in a line or two. Nothing re-runs by itself
  (27 Sep 2026): the human reads your note and says "again" if they want another pass.
• a result that carries "↪ AFTER THIS" is a tool handing over the NEXT link. If the user's ask still needs that
  step (they asked for a sheet and only the transcript was fetched), answer RETRY and name that step; if the
  ask is already met, DONE.
only RETRY for something real (broken, missing, wrong) — not for polish. A result that does the job in a different shape than you
pictured is DONE: acceptable is done (27 Sep 2026, their words — "its output was acceptable, but wasn't exactly what the goalie thinks
I asked for").`,
    messages,
    onChunk(c) { full += c; bubble.push(c) }, signal,
  })
  if (res.error) { bubble.seal('error'); return { error: res.error } }
  bubble.seal('check')
  
  
  try { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
        c && c.invoke && c.invoke('sandbox_write', { name: 'port/last-check.txt', content: `bot=${agentId}\n---RESULTS IT JUDGED---\n${results.map(r => String(r).slice(0, 2500)).join('\n---\n')}\n---RAW---\n${full}` }) } catch (_) {}   
  const retry = /^\s*retry\b/i.test(full.trim())
  const strays = strayCalls(agentId, full, lastUser(messages))   
  const text = full.replace(/^\s*(done|retry)\b[:\-\s]*/i, '').trim()
  return { done: !retry, text, notes: text || full, strays, raw: full }   
}





window.conduct = async function (agentId, userText, ui, signal, src, chain, opts) {
  ui = ui || consoleUI()
  const count = newCount()
  
  
  const prePlan = (opts && Array.isArray(opts.plan) && opts.plan.length) ? opts.plan : null
  try {
    const hist = (window.engineHist && window.engineHist.load(agentId)) || []
    
    
    
    
    
    
    
    try { window.__OZ_TURN_WRITES = new Set() } catch (_) {}   
    let sniffed = userText
    try {
      if (src !== 'ai' && !prePlan && window.OZ_LANE && window.OZ_LANE.sniff && !talkOnly(agentId)) {   
        const sn = window.OZ_LANE.sniff(userText)
        const TELL = {
          youtube:  'a youtube link — the primed move is yt_transcript (saves it to the library). ASK the human first: "want the transcript saved?"',
          url:      'a bare link — ask what they want from it before acting: read it down the ladder? attach it? just hold it?',
          filepath: 'a file path — if it is in your sandbox, READ it before you claim anything about it; if not, ask them to attach it.',
          html:     'a block of html — ask what they want: explain it, fix it, or file it. do not rewrite unasked.',
          code:     'a block of code — ask what they want: explain it, fix it, or file it. do not rewrite unasked.',
        }[sn.kind]
        if (TELL) sniffed = userText + '\n\n(the desk’s goalie sniffed this message: ' + TELL + ')'
        
        
        try { const th = window.OZ_THESAURUS && window.OZ_THESAURUS.tell(agentId, userText); if (th) sniffed += '\n\n' + th } catch (_) {}
        try { const sc = screenOf(agentId).tells; if (sc.length) sniffed += '\n\n' + sc.join('\n') } catch (_) {}   
        
        
        
        
        try {
          const hits = window.OZ_THESAURUS && window.OZ_HIL && window.ozRunTurn ? window.OZ_THESAURUS.spoke(agentId, userText) : []
          if (hits && hits.length) {
            const h = hits[0], tname = h.tool === 'look_up' ? 'web look_up' : h.tool
            
            
            
            
            const tcard = h.tool === 'look_up' ? 'web' : (((window.TOOLKITS && window.TOOLKITS.tools && window.TOOLKITS.tools[h.tool]) || {}).card || null)
            const urlIn = (String(userText).match(/https?:\/\/\S+/) || [''])[0]
            const ref = h.tool === 'look_up' ? String(userText).replace(new RegExp(h.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '').replace(/^[\s:,-]+/, '').trim() : urlIn
            try { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
                  c && c.invoke && c.invoke('sandbox_write', { name: 'port/last-chip.txt', content: `bot=${agentId}\nat=${new Date().toISOString()}\nphrase=${h.phrase}\ntool=${h.tool}\ncard=${tcard}\nref=${ref}\nlabel=💡 '${h.phrase}' → ${tname}. press to have me use it on that.` }) } catch (_) {}
            window.OZ_HIL.ask(agentId, { label: `💡 '${h.phrase}' → ${tname}. press to have me use it on that.`,
              run: () => { try {
                if (window.ozRunPlan && tcard) window.ozRunPlan(agentId, [{ card: tcard, tool: h.tool, ref }], `(pressed the hint: ${tname}) ${userText}`)
                else window.ozRunTurn(agentId, `(you pressed the hint) use ${tname} on this: ${userText}`, { echo: true })
              } catch (_) {} } })
          }
        } catch (_) {}
      }
    } catch (_) {}
    const base = [...hist, { role: 'user', content: sniffed }]
    
    
    
    
    try { (window.__OZ_TURN_BASE = window.__OZ_TURN_BASE || {})[agentId] = base } catch (_) {}
    
    
    try { if (window.OZ_CLIMATE && !(window.WS_BURNED && window.WS_BURNED.is(agentId, 'climate'))) window.OZ_CLIMATE.log(src || 'human') } catch (_) {}
    
    
    const save = (text, changes) => {
      if (!window.engineHist) return
      const log = (changes && changes.length) ? '\n\n(changed this turn:\n' + changes.join('\n') + ')' : ''
      window.engineHist.save(agentId, [...base, { role: 'assistant', content: text + log }])
    }
    
    
    
    
    
    if (!prePlan && window.OZ_NATIVE && window.OZ_NATIVE.on(agentId)) return await window.OZ_NATIVE.loop({ agentId, base, ui, signal, count, save, chain })
    let chat = prePlan ? { text: '', cards: [...new Set(prePlan.map(st => st.card))], preplan: prePlan } : await chatPhase(agentId, base.slice(), ui, signal, count)
    if (prePlan) ui.note('🔥 plan handed in, running it: ' + prePlan.map(st => st.card + ' ' + st.tool + (st.ref ? ' ' + String(st.ref).slice(0, 60) : '')).join(' · '), 'call')
    
    
    
    
    
    
    
    
    
    
    
    const justActed = count.acted || (() => {
      try {
        const last = [...hist].reverse().find(m => m.role === 'assistant')
        return !!(last && /\(changed this turn:/.test(String(last.content || '')))
      } catch (_) { return false }
    })()
    
    
    const spokeTool = (() => { try { return !!(window.OZ_THESAURUS && window.OZ_THESAURUS.spoke(agentId, chat.text).length) } catch (_) { return false } })()
    
    
    
    
    
    if (!chat.error && !chat.cards && !chat.strays && !chat.confers && !chat.searches && !justActed && (announcedAct(chat.text) || spokeTool) && !talkOnly(agentId)) {
      ui.note('🗣 it spoke of a tool and fenced nothing — that stands; say "do it" if you meant it', 'strike')
    }
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    const p = (window.__engineProvBy && window.__engineProvBy[agentId]) || window.__engineProv   
    if (p && window.enginePace) { const ms = window.enginePace(p.id); ui.note(ms < 1000 ? `⚡ ${p.model} · full speed` : `⏱ ${p.model} · ~${Math.round(ms / 1000)}s/call (first two free)`, 'pace') }
    if (chat.error) { ui.note('⚠️ ' + chat.error, 'out'); return { error: chat.error, count } }
    
    
    if (chat.confers && chat.confers.length && (!window.OZ_PERM || window.OZ_PERM.canDelegate(agentId))) {   
      const replies = []
      for (const cf of chat.confers) {
        if (!underCap(count)) break
        count.calls++   
        count.acted = true
        const r = await window.confer(agentId, cf.agent, cf.brief, ui, signal, chain)
        replies.push(`${cf.agent}: ${(r && (r.text || r.error)) || '(no reply)'}`)
      }
      const relayMsgs = base.concat([{ role: 'user', content: fromHarness(`(you conferred with another agent — their reply:\n${replies.join('\n\n')}\n\nnow respond to the USER: relay what you learned and/or ask ONE follow-up. do not confer again this turn.)`) }])
      const relay = await chatPhase(agentId, relayMsgs, ui, signal, count)
      if (relay.error) { ui.note('⚠️ ' + relay.error, 'out'); return { error: relay.error, count } }
      save(relay.text || ''); return { ok: true, text: relay.text || '', count }
    }
    
    
    
    if (chat.searches && chat.searches.length && window.searchWeb) {
      const live = (window.searchEnginesLive ? window.searchEnginesLive() : null) || ['wikipedia', 'duckduckgo']
      const q = chat.searches[0]
      const engine = live.includes(q.engine) ? q.engine : live[0]
      ui.note(`🔎 ${engine} — "${q.query}"`, 'confer')
      let hits
      count.acted = true
      try { hits = await window.searchWeb(engine, q.query, agentId) } catch (e) { hits = '(the ' + engine + ' desk was closed — ' + ((e && e.message) || e) + ')' }
      hits = String(hits || '').slice(0, /^https?:\/\//i.test(String(q.query || '').trim()) ? 12000 : 2400)   
      if (ui.note) ui.note(hits, 'confer')
      const relayMsgs = base.concat([{ role: 'user', content: fromHarness(`(you searched ${engine} for "${q.query}" — the results:\n${hits}\n\nnow answer the USER from these, naming your sources. do not search again this turn.)`) }])
      const relay = await chatPhase(agentId, relayMsgs, ui, signal, count)
      if (relay.error) { ui.note('⚠️ ' + relay.error, 'out'); return { error: relay.error, count } }
      save(relay.text || ''); return { ok: true, text: relay.text || '', count }
    }
    
    
    
    
    
    
    
    
    if (talkOnly(agentId) && chat.strays && chat.strays.length) { ui.note('🤐 talk — it named a tool in prose; nothing ran', 'strike'); chat.strays = [] }   
    let strays = chat.strays, lastText = chat.text, hands = 0
    while (strays && strays.length && hands < MAX_ATTEMPTS && underCap(count)) {
      hands++
      const done = []
      for (const st of strays) {
        if (!underCap(count)) break
        count.calls++
        const t = (window.TOOL_USE || {})[st.tool]; if (!t || !t.run) continue
        ui.note('🧹 ' + st.tool + ' — you left it in the convo; I ran it' + (st.said ? ` (you said "${st.said}")` : ''), 'call')
        count.acted = true
        try { window.OZ_ACTOR = agentId; const r = await gateRun(agentId, st.tool, st.call, () => t.run(st.call), ui); done.push(st.tool + ': ' + String(r).slice(0, 1200)) }
        catch (e) { done.push(st.tool + ' errored: ' + ((e && e.message) || e)) }
        finally { window.OZ_ACTOR = null }
      }
      if (done.length) {
        const said = strays.filter(s => s.said).map(s => `you said "${s.said}" — I read it as ${s.tool}`)
        const relayMsgs = base.concat([{ role: 'user', content: fromHarness(`(you named a tool in your reply instead of ending with a fence — the harness ran it for you.${said.length ? ' ' + said.join('; ') + '.' : ''} the REAL results:\n${done.join('\n\n')}\n\nnow answer the user from these. next time END your reply with the cards block and let the runner fire it.)`) }])
        const relay = await chatPhase(agentId, relayMsgs, ui, signal, count)
        if (relay.error) { ui.note('⚠️ ' + relay.error, 'out'); return { error: relay.error, count } }
        lastText = relay.text || lastText
        strays = relay.strays                       
        if (strays && strays.length) ui.note(`hand back ${hands} of ${MAX_ATTEMPTS} — it is still reaching for a tool`, 'strike')
      } else break                                  
    }
    if (hands) {
      const answer = await verifyPass(agentId, base, lastText, ui, signal, count)
      save(answer); return { ok: true, text: answer, count }
    }
    
    
    
    
    
    
    
    
    
    
    if (!chat.respond && (!chat.cards || !chat.cards.length)) { try { const pre = cardFenceSteps(agentId, chat.text); if (pre.length) { chat.cards = [...new Set(pre.map(x => x.card))]; ui.note('🧹 the step is in a fence — planning on ' + chat.cards.join(' · '), 'call') } } catch (_) {} }
    if (chat.respond || !chat.cards || !chat.cards.length) {
      const said = await verifyPass(agentId, base, chat.text, ui, signal, count)   
      save(said); return { ok: true, text: said, count }
    }   
    
    let notes = '', touched = []
    const reads = chat.reads || []   
    
    
    
    
    
    
    
    
    
    const realCards = (chat.cards || []).filter(c => c && c !== 'web')
    const menuLines = () => toolLines(agentId, chat.cards).filter(l => !/^web look_up /.test(l))
    if (!menuLines().length && realCards.length) {
      try { realCards.forEach(c => ui.openCard && c !== 'webview' && ui.openCard(c)) } catch (_) {}
      
      
      for (let w = 0; w < 20 && !menuLines().length; w++) await new Promise(r => setTimeout(r, 100))
      if (!menuLines().length) {
        ui.note('🚪 opened ' + realCards.join(' · ') + ' — no tools to plan on it, so that is the whole act', 'ran')
        try { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
              c && c.invoke && c.invoke('sandbox_write', { name: 'port/last-plan.txt', content: `bot=${agentId}\nsteps=[]\nRAIL P: opened ${realCards.join(' · ')} and the menu stayed empty after 2s — no que ran\ngranted=${JSON.stringify((botData(agentId).tools || []).slice(0, 40))}` }) } catch (_) {}
        save(chat.text); return { ok: true, text: chat.text, count }
      }
      ui.note('🚪 opened ' + realCards.join(' · ') + ' — its tools are on the menu now, planning', 'ran')
    }
    const wallSeen = new Set()   
    for (let attempt = 1; attempt <= MAX_ATTEMPTS && underCap(count); attempt++) {
      const messages = notes ? base.concat([{ role: 'user', content: fromHarness(`(your last attempt needs fixing — ${notes})`) }]) : base.slice()
      
      
      const wroteThisTurn = (() => { try { return [...(window.__OZ_TURN_WRITES || [])].filter(n => !/^port\//.test(n)) } catch (_) { return [] } })()
      
      const snap = readSnapshot(agentId, [...new Set([...screenOf(agentId).files, ...reads, ...touched, ...wroteThisTurn])])
      if (snap) { const rb = ui.turn('use'); rb.push('📖 read ' + snap.names.join(', ') + ' (numbered)'); rb.seal('read') }
      
      
      const pre = attempt === 1 ? ((chat.preplan && chat.preplan.length) ? chat.preplan : cardFenceSteps(agentId, chat.text)) : []
      let plan
      if (pre.length) {
        plan = { steps: pre, files: {}, adds: [], replaces: [], payloads: {} }
        ui.note('🧹 you wrote the step in a ```' + pre[0].card + ' fence — that is the plan, running it', 'call')
        try { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
              c && c.invoke && c.invoke('sandbox_write', { name: 'port/last-plan.txt', content: `bot=${agentId}\nsteps=${JSON.stringify(pre)}\nfiles=[]\npayloads=[]\nadds=0 replaces=0\ncalls_so_far=${count.calls}\nRAIL Q: the chat wrote the step in a card-tagged fence; the que was not called` }) } catch (_) {}
      } else plan = await quePhase(agentId, chat.cards, messages, ui, signal, count, snap)
      if (plan.error) { ui.note('⚠️ ' + plan.error, 'out'); return { error: plan.error, count } }
      
      
      
      
      
      
      
      
      
      
      
      if (!plan.steps.length && !Object.keys(plan.files).length && !(plan.adds && plan.adds.length) && !(plan.replaces && plan.replaces.length)) {
        if (attempt < MAX_ATTEMPTS) {
          
          
          const q = String(plan.raw || '').replace(/```[\s\S]*?```/g, '').trim()
          if (/\?\s*$/.test(q) && q.length < 300) {
            notes = `you answered with a QUESTION ("${q.slice(0, 120)}") instead of a plan. The human already asked for it — the request is the permission. Plan the step now, one per line as <card> <tool> <argument>, or say in one line what is MISSING (a link, a file, a name). Do not ask whether.`
            ui.note('🪵 the planner asked a question instead of planning — going again', 'strike')
            continue
          }
          notes = 'your plan came back EMPTY — nothing in it parsed as a step, so nothing ran and the human is still looking at "planning…". '
            + 'Put ONE step per line as: <card> <tool> <argument>  — the card, then the tool, then what it acts on, all on the SAME line, '
            + 'in the block this phase asked you for. Do not describe the plan in prose; write the steps.'
          ui.note('🪵 that plan had no step I could read — going again', 'strike')
          continue
        }
        save(chat.text); return { ok: true, text: chat.text, count }   
      }
      count.attempts = attempt
      touched = [...Object.keys(plan.files || {}), ...((plan.adds || []).map(a => a.filename)), ...((plan.replaces || []).map(r => r.filename))]   
      const results = await runPhase(agentId, plan, ui, signal, count, snap, messages)
      
      
      
      
      
      
      try {
        const wallKey = r => String(r).slice(0, 400)
        const plain = r => /^(read |write_file |add |find_replace )/.test(String(r))
        const repeat = results.filter(r => !plain(r) && wallSeen.has(wallKey(r)))
        results.forEach(r => { if (!plain(r)) wallSeen.add(wallKey(r)) })
        
        
        
        const allDead = attempt >= 2 && results.length > 0 && results.every(r => DEAD_RX.test(String(r)))
        if ((repeat.length || allDead) && underCap(count)) {
          if (!repeat.length) repeat.push(...results)
          ui.note('🧱 the same strike hit the same wall twice — handing back instead of a third try', 'strike')
          count.calls++
          const relay = await chatPhase(agentId, base.concat([{ role: 'user', content: fromHarness(`(your plan ran again and the tool answered exactly as it did last time:\n${repeat.map(r => String(r).slice(0, 1500)).join('\n\n')}\n\nDo not plan again. Tell the human in one or two lines what is missing — a link, a file, a name — and ask for it, then stop.)`) }]), ui, signal, count)
          if (!relay.error) { save(relay.text || ''); return { ok: true, text: relay.text || '', count } }
        }
      } catch (_) {}
      
      
      
      try { results.forEach(r => { const m = /^read (\S+) — \d+ lines/.exec(String(r || '')); if (m && !touched.includes(m[1])) touched.push(m[1]) }) } catch (_) {}
      
      
      
      
      
      
      
      
      
      
      
      try { const w = (results.some(r => /read-back/.test(String(r))) ? null : window.OZ_BC && window.OZ_BC.where && window.OZ_BC.where())
            if (w) results.push(`(card read-back — not your memory, the card itself: Binary Complex is at ${w.cwd || '?'}, view ${w.mode || '?'}, ${w.selected ? 'SHOWING ' + String(w.selected).split('/').pop() + ' in the preview' : 'NOTHING selected'}. judge from this.)`) } catch (_) {}
      const check = await checkPhase(agentId, messages, results, ui, signal, count)
      
      
      if (check.error && chat.preplan && results.length && !results.every(r => DEAD_RX.test(String(r)))) { const text = results.map(r => String(r).slice(0, 1200)).join('\n\n'); ui.note('⚠️ the judge could not run (' + String(check.error).slice(0, 80) + ') — here is what the tools said', 'out'); save(text); return { ok: true, text, count } }
      if (check.error) { ui.note('⚠️ ' + check.error, 'out'); return { error: check.error, count } }
      
      
      
      
      
      
      const dead = results.filter(r => DEAD_RX.test(String(r)))
      if (check.done && dead.length && attempt < MAX_ATTEMPTS) {
        notes = 'you said DONE but a step did not run — ' + dead.map(d => String(d).slice(0, 200)).join(' · ') + ' — fix that step (give it its argument, or ask the human for what is missing and STOP without a que).'
        ui.note('🔍 DONE over a dead step — going again', 'strike'); continue
      }
      
      
      const doneWords = String(check.raw || check.text || '').replace(/```[\s\S]*?```/g, '').replace(/^\s*(DONE|RETRY)\b[:\s—-]*/i, '').trim()
      
      
      const donePlans = /```(?:cards|read|que|payload)\b/i.test(String(check.raw || check.text || ''))
      if (check.done && donePlans) ui.note('🔍 DONE with a plan inside it — that is a RETRY', 'strike')
      
      if (check.done && dead.length && attempt >= MAX_ATTEMPTS) {
        const why = dead.map(d => String(d).slice(0, 200)).join(' · ')
        ui.note('🔍 DONE over a dead step — one pass, so here it is as it stands', 'strike')
        const text = (doneWords ? doneWords + '\n\n' : '') + '(a step did not run: ' + why + ' — say "again" with what is missing and I go once more)'
        save(text); return { ok: true, text, count }
      }
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      if (donePlans && attempt < MAX_ATTEMPTS) {
        try {
          const ranT = new Set((plan.steps || []).map(st => st && st.tool).filter(Boolean))
          const USEc = window.TOOL_USE || {}
          const named = String(check.raw || check.text || '').match(/\b[a-z][a-z0-9_]{2,}\b/g) || []
          const fresh = named.filter(t => USEc[t] && !ranT.has(t))
          if (fresh.length) {
            notes = String(check.raw || check.text || '')
            ui.note('⚽ retry lane: the check wrote a plan (' + fresh.slice(0, 4).join(' · ') + ') — re-queing it', 'strike')
            continue
          }
        } catch (_) {}
      }
      if (check.done && doneWords && !donePlans) {
        
        
        
        
        
        
        
        if (check.strays && check.strays.length) {
          for (const st of check.strays) {
            if (!underCap(count)) break
            const t = (window.TOOL_USE || {})[st.tool]; if (!t || !t.run) continue
            count.calls++
            ui.note('🧹 ' + st.tool + ' — you left it in the check; I ran it', 'call')
            try { window.OZ_ACTOR = agentId; results.push(String(await gateRun(agentId, st.tool, st.call, () => t.run(st.call), ui)).slice(0, 800)) }
            catch (e) { results.push(st.tool + ' errored: ' + ((e && e.message) || e)) }
            finally { window.OZ_ACTOR = null }
          }
        }
        if (await showNamedFile(agentId, check.text)) ui.note('🖼 you named it, so I showed it', 'ran')
        let v = null
        try { v = window.OZ_VERIFY && window.OZ_VERIFY.audit(check.text) } catch (_) {}
        if (v && attempt < MAX_ATTEMPTS) { notes = v; ui.note('🔍 it said DONE but the card disagrees — going again', 'strike'); continue }
        save(check.text, results.filter(r => /^(write_file|add|find_replace) /.test(String(r)))); return { ok: true, text: check.text, count }
      }
      
      
      
      
      
      
      try {
        const ran = new Set((plan.steps || []).map(st => st && st.tool).filter(Boolean))
        const raw = String(check.raw || check.text || '')
        const rx = t => new RegExp('\\b' + String(t).replace(/[-]/g, '\\$&') + '\\b')
        
        
        
        const mentionsRan = [...ran].some(t => rx(t).test(raw))
        const mentionsOther = (botData(agentId).tools || []).some(t => !ran.has(t) && window.TOOL_USE && window.TOOL_USE[t] && rx(t).test(raw))
        const dead2 = results.filter(r => DEAD_RX.test(String(r)))
        
        const humanText = raw.replace(/```[\s\S]*?```/g, '').replace(/^\s*(DONE|RETRY)\b[:\s—-]*/i, '').trim()
        
        
        
        
        
        
        
        const reNamedWrite = !check.done && [...ran].some(t => rx(t).test(raw) && (((window.TOOL_USE || {})[t] || {}).klass || 'read') !== 'read')
        if (ran.size && !dead2.length && underCap(count) && !reNamedWrite && ((mentionsRan && !mentionsOther) || !humanText)) {
          ui.note('↩ CHECK re-planned the step that already ran — answering from its results instead', 'strike')
          count.calls++
          const relay = await chatPhase(agentId, base.concat([{ role: 'user', content: fromHarness(`(your plan ran. the tools returned:\n${results.map(r => String(r).slice(0, 3000)).join('\n\n')}\n\nnow ANSWER THE USER from this — plainly, in your own voice. do not plan again; nothing else needs to run.)`) }]), ui, signal, count)
          if (!relay.error) { save(relay.text || ''); return { ok: true, text: relay.text || '', count } }
        }
      } catch (_) {}
      notes = check.notes
      ui.note(`strike ${attempt} of ${MAX_ATTEMPTS} — ${notes}`, 'strike')
    }
    
    
    let landed = ''
    try { const w = window.OZ_BC && window.OZ_BC.where && window.OZ_BC.where()
          if (w && w.selected) landed = ' — though the card IS showing ' + String(w.selected).split('/').pop() + ', so the act did land; it was the wording that kept missing.' } catch (_) {}
    
    const tries = MAX_ATTEMPTS === 1 ? 'one pass, and the check wants another — say "again"' : `${MAX_ATTEMPTS} tries and it's not landing — stopping here`
    ui.note(`${tries}.${landed}`, 'out')
    
    
    return { struckOut: true, wrapped: true, landed: !!landed, count, text: String((MAX_ATTEMPTS === 1 && notes) || chat.text || '').trim() + `\n\n(${tries}.${landed})` }
  } catch (e) {
    ui.note('⚠️ conductor hiccup: ' + ((e && e.message) || e), 'out')
    
    return { error: (e && e.message) || String(e), count, stack: String((e && e.stack) || '').split('\n').slice(0, 8).join('\n') }
  }
}






;(function () {
  const inner = window.conduct
  window.conduct = async function (agentId, userText, ui, signal, src, chain, opts) {
    const O = window.OZ_OUTCOMES
    if (!O) return inner.apply(this, arguments)
    const t0 = Date.now()
    let tier = ''; try { tier = window.OZ_PERM ? String(window.OZ_PERM.tier(agentId)) : '' } catch (_) {}
    
    
    
    try { (window.__OZ_TURN_FILE = window.__OZ_TURN_FILE || {})[agentId] = (screenOf(agentId).files || [])[0] || '' } catch (_) {}
    try { (window.__OZ_TURN_READS = window.__OZ_TURN_READS || {})[agentId] = [] } catch (_) {}   
    try { window.__OZ_TURN_N = (window.__OZ_TURN_N || 0) + 1 } catch (_) {}   
    try { (window.__OZ_ASK = window.__OZ_ASK || {})[agentId] = String(userText == null ? '' : userText) } catch (_) {}   
    
    
    O.put(Object.assign({ kind: 'turn', bot: agentId, src: src || 'human', tier: tier, chain: (chain || []).slice(0, 6), preplan: !!(opts && opts.plan), text: String(userText == null ? '' : userText).slice(0, 4000) }, opts && opts.by ? { by: String(opts.by) } : {}))
    const base = ui || consoleUI()
    const tap = Object.create(base)
    tap.note = function (t, kind) { try { O.put({ kind: 'note', bot: agentId, as: kind || 'note', text: String(t == null ? '' : t).slice(0, 800) }) } catch (_) {} return base.note(t, kind) }
    let r
    try { r = await inner.call(this, agentId, userText, tap, signal, src, chain, opts) }
    catch (e) { O.put({ kind: 'end', bot: agentId, ok: false, error: String((e && e.message) || e).slice(0, 300), ms: Date.now() - t0 }); throw e }
    const c = (r && r.count) || {}
    O.put({ kind: 'end', bot: agentId, ok: !!(r && r.ok), struck: !!(r && r.struckOut), error: String((r && r.error) || '').slice(0, 300), calls: c.calls || 0, attempts: c.attempts || 0, acted: !!c.acted, ms: Date.now() - t0, text: String((r && r.text) || '').slice(0, 2000) })
    return r
  }
})()









const ozConferRing = (from, to, phase, error) => { try { window.dispatchEvent(new CustomEvent('oz-confer', { detail: { from: from, to: to, phase: phase, error: error || '', at: Date.now() } })) } catch (_) {} }
window.confer = async function (fromId, toId, brief, ui, signal, chain) {
  if (!toId || !brief) return { error: 'confer needs an agent + a brief' }
  if (!window.conduct) return { error: 'no conductor' }
  
  
  
  
  
  
  
  
  
  
  
  var seen = Array.isArray(chain) ? chain : []
  if (seen.indexOf(toId) >= 0) {
    var ring = seen.concat([toId]).join(' → ')
    if (ui && ui.note) ui.note('\u21bb refused a loop: ' + ring, 'confer')
    return { error: 'loop refused — ' + toId + ' is already on this call chain (' + ring + ')' }
  }
  var onward = seen.concat([fromId])
  
  
  
  
  var _shown = window.OZ_PROFILE && Array.isArray(window.OZ_PROFILE.agents) ? window.OZ_PROFILE.agents : null
  if (_shown && _shown.indexOf(toId) < 0) return { error: toId + ' is not a bot in this app — you can consult: ' + (_shown.filter(function (b) { return b !== fromId }).join(' · ') || 'no one here') }
  
  if (window.OZ_PERM && window.OZ_PERM.canConfer && !window.OZ_PERM.canConfer(fromId, toId))
    return { error: `${fromId} can't call up to ${toId} — delegation flows down the ranks, not up` }
  ui = ui || consoleUI()
  if (ui.note) ui.note(`🤝 ${fromId} → ${toId}…`, 'confer')
  
  
  
  if (ui.note && brief) ui.note(brief, 'confer')
  
  const relay = {
    turn() { const b = ui.turn ? ui.turn('use') : { push() {}, seal() {} }; return { push: c => b.push(c), seal: () => b.seal('confer') } },
    note: (t) => { if (ui.note) ui.note(t, 'confer') },
    openCard: (id) => { if (ui.openCard) ui.openCard(id) },
  }
  const framed = `🤝 You are being consulted by ${fromId} — another agent, NOT the user. Answer concisely and concretely for ${fromId} to use (the spec, the decision, the file — whatever was asked). This is a bot-to-bot consult.\n\n${brief}`
  
  
  
  
  
  const cb = document.querySelector('.agent-bar[data-agent="' + toId + '"]'), own = !!(cb && !cb._running && window.ozBarJewel)
  let sig = signal
  if (own) { const ctl = new AbortController(); try { if (signal) { if (signal.aborted) ctl.abort(); else signal.addEventListener('abort', () => ctl.abort()) } } catch (_) {} cb._abort = ctl; cb._halted = false; sig = ctl.signal; window.ozBarJewel(cb, 'run') }
  let res
  ozConferRing(fromId, toId, 'ask')   
  try { res = await window.conduct(toId, framed, relay, sig, 'ai', onward) }   
  finally { if (own) { cb._abort = null; window.ozBarJewel(cb, (res && res.error) ? 'error' : 'done') } }
  
  
  
  
  
  try { if (res && !res.error && res.text) pileCopy(toId, fromId, String(res.text)) } catch (_) {}
  return { ok: !(res && res.error), from: toId, text: (res && res.text) || '', error: res && res.error }
}

;(function () { const inner = window.confer
  window.confer = async function (fromId, toId) { let r
    try { r = await inner.apply(this, arguments) } catch (e) { ozConferRing(fromId, toId, 'fail', String((e && e.message) || e)); throw e }
    ozConferRing(fromId, toId, r && r.ok ? 'answer' : 'fail', r && r.error); return r } })()
function pileCopy(bot, from, text) {
  const S = window.SANDBOX; if (!S) return ''
  const d = new Date(), p2 = n => String(n).padStart(2, '0')
  const stamp = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes())
  const safe = x => String(x || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').slice(0, 40) || 'someone'
  const dir = 'pile/' + safe(bot)
  let f = dir + '/' + stamp + '-' + safe(from) + '.md', n = 2
  while (S[f]) f = dir + '/' + stamp + '-' + safe(from) + '-' + (n++) + '.md'   
  const line = k => { const m = new RegExp('^\\s*\\**' + k + '\\**\\s*:\\s*(.+)$', 'im').exec(text); return m ? m[1].trim() : '' }
  const did = line('did'), where = line('where'), need = line('need')
  const note = (did || where || need)
    ? '- did: ' + (did || '(not said)') + '\n- where: ' + (where || '(not said)') + '\n- need: ' + (need || '(not said)')
    : '(no return note: the answer had no "did:" · "where:" · "need:" lines. The answer is below as it came.)'
  try { if (window.OZ_FS && window.OZ_FS.mkdir) window.OZ_FS.mkdir(dir) } catch (_) {}
  S[f] = { kind: 'doc', ext: 'md', mime: '', data: '# ' + bot + ' → ' + from + ' · ' + d.toLocaleString() + '\n\n' + note + '\n\n## the answer, whole\n\n' + text.trim() + '\n' }
  return f
}
window.OZ_PILE = { copy: pileCopy }   


window.consoleUI = function () {
  return {
    turn(role) { let buf = ''; return { push(c) { buf += c }, seal(meta) { console.log(`[${role}${meta ? ':' + meta : ''}]`, buf) } } },
    note(t, kind) { console.log(`· ${kind || 'note'}: ${t}`) },
    openCard(id) { console.log('· openCard', id) },
  }
}
function consoleUI() { return window.consoleUI() }










window.CONDUCTOR_PARTS = { chat: chatRules, que: queRules, read: readSnapshot, screen: screenOf, gate: gateRun, pick: coldPick, backup: backupOf, step: runStep, talk: talkOnly, me: applySelfEdit, attach: attachRules }
