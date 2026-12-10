











































































































const extOf = n => (String(n).split('.').pop() || '').toLowerCase()
let lastWrite = null   
const reveal = name => {
  if (window.monacoReveal) { try { window.monacoReveal(name) } catch (_) {} }          
  if (window.tiptapReveal) { try { window.tiptapReveal(name) } catch (_) {} }           
  if (window.previewRefreshFile) { try { window.previewRefreshFile(name) } catch (_) {} }   
}


const TOOL_CTX = {
  
  sb:   name => {
    if (window.OZ_ACTOR && window.OZ_LANE && !window.OZ_LANE.canRead(window.OZ_ACTOR, name)) return undefined
    return (window.SANDBOX || {})[name]
  },
  ext:  extOf,
  reveal,
  write(name, content, kind) {
    window.SANDBOX = window.SANDBOX || {}
    
    if (window.OZ_ACTOR && window.OZ_LANE && !window.OZ_LANE.canWrite(window.OZ_ACTOR, name)) {
      throw new Error(`⛔ ${window.OZ_ACTOR} can't write "${name}" outside its lane (${window.OZ_LANE.folder(window.OZ_ACTOR)}/) — cross-lane writes need the 🤖 robot tier`)
    }
    window.SANDBOX[name] = { kind: kind || 'code', ext: extOf(name), mime: '', data: String(content) }
    lastWrite = name; reveal(name)
    try { window.OZ_MAP && window.OZ_MAP.touch(name) } catch (_) {}   
  },
  last: () => lastWrite,
  previewFile(name) {
    if (window.previewSandboxFile && window.previewSandboxFile(name)) return true
    if (window.toggleCard) { window.toggleCard('webview', true); if (window.previewSandboxFile) return !!window.previewSandboxFile(name) }
    return false
  },
}































window.OZ_TOOL_DEBT = window.OZ_TOOL_DEBT || { klass: [], readback: [], broken: [] }

































































window.makeTool = function ({ id, card, blurb, clue, strike, readback, klass, run: runKind, next, part, recoverable, args, button, need, chain, gate }) {
  if (need && clue != null && !/^\s*-\s*(required|optional)\s*:/im.test(String(clue))) clue = String(clue).replace(/\s*$/, '') + '\n- ' + String(need).trim()
  window.TOOLKITS = window.TOOLKITS || { cards: {}, tools: {} }
  window.TOOL_USE = window.TOOL_USE || {}
  
  
  if (!id || !strike) {
    window.OZ_TOOL_DEBT.broken.push(id || '(no id)')
    try { console.error('[makeTool] REFUSED "' + (id || '(no id)') + '" — a bean needs an id and a strike.') } catch (_) {}
    return null
  }
  if (!klass)    { window.OZ_TOOL_DEBT.klass.push(id);    try { console.warn('[makeTool] "' + id + '" declares no klass — the gate is guessing from its NAME. Declare read | write | sharp.') } catch (_) {} }
  if (!readback) { window.OZ_TOOL_DEBT.readback.push(id); try { console.warn('[makeTool] "' + id + '" has no readback — nothing checks that its act actually landed.') } catch (_) {} }
  
  
  
  
  
  
  
  
  
  if (!klass || !readback) { console.error('[makeTool] REFUSED "' + id + '" — klass and readback are required.'); return null }

  
  window.TOOLKITS.tools[id] = { card, blurb, part: part || '', gate: gate || '' }     
  
  
  
  
  try { const s = document.currentScript, src = s && s.getAttribute('src'); if (src) (window.OZ_TOOL_FILE = window.OZ_TOOL_FILE || {})[id] = src.split('?')[0] } catch (_) {}
  let fn, src
  if (typeof strike === 'function') { fn = strike; src = strike.toString() }
  else {
    src = String(strike).trim()
    try { fn = new Function('return (' + src + ')')() } catch (e) { fn = () => `${id}: strike won't compile — ${(e && e.message) || e}` }
  }
  const failed = e => `✗ ${id} FAILED — ${(e && e.message) || e}. the act did NOT happen: tell the human plainly, or fix the call and try once more.`
  const done = (call, out) => {
    
    
    
    
    
    
    
    
    
    
    
    try {
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      var _byBot = (typeof window !== 'undefined' && window.OZ_ACTOR) || ''
      
      
      
      
      
      
      
      
      
      
      if (card && _byBot && (klass === 'write' || klass === 'sharp' || klass === 'stage') &&
          window.CARD_BUILDERS && window.CARD_BUILDERS[card]) {
        try { if (window.toggleCard) window.toggleCard(card, true) } catch (_) {}
      }
      if (card) window.dispatchEvent(new CustomEvent('oz-card-dirty',
        { detail: { card: card, tool: id, part: part || '', by: _byBot || 'port' } }))
    } catch (_) {}
    try { if (window.OZ_GUARD) window.OZ_GUARD.saw(id, _byBot) } catch (_) {}   
    if (typeof readback !== 'function') return out
    try { const b = readback(call, out); return b ? String(out == null ? '' : out) + '\n(read-back — the surface itself, not my claim: ' + b + ')' : out }
    catch (_) { return out }
  }
  const run = call => {
    let out
    try { out = fn(call, TOOL_CTX) } catch (e) { return failed(e) }
    if (out && typeof out.then === 'function') return out.then(v => done(call, v), e => failed(e))
    return done(call, out)
  }
  
  window.TOOL_USE[id] = { clue, run, strike: src, readback, klass: klass || '', card, part: part || '', recoverable: !!recoverable, runKind: runKind === 'search' ? 'search' : 'speed', next: next || '', args: args || null, button: button || '', chain: (chain && chain.tool && typeof chain.input === 'function') ? chain : null }   
  return id
}











window.makeTool({
  id: 'attach',
  card: null,                       
  part: 'look',                     
  klass: 'read',                    
  blurb: 'the hand-off — read what the human just handed you (the \u2295 on your bar): a photo, screenshot, file or link. Name it and you get what landed, plus how your own lane handles that kind.',
  clue: 'read the thing the human just attached.\ntemplate: { "tool": "attach" }\nno arguments — it reads the landing from this turn.\nyou get back: what it is, where it was cached (read_file reads that path), and YOUR chain for that kind if you carry one.\nedge: nothing pending \u2192 it says so plainly. Never claim to have read something you were not handed.',
  strike: () => {
    const who = window.OZ_ACTOR || ''
    let p = window.OZ_VISION_PENDING
    if (!p || (p.agent && who && p.agent !== who)) {
      const a = window.OZ_ATTACH_PENDING
      p = (a && (!a.agent || !who || a.agent === who) && (Date.now() - (a.at || 0) < 180000)) ? a : null
    }
    if (!p) return 'attach: nothing was handed to you this turn — do not claim to have read anything.'
    const bits = ['landed: ' + (p.name || 'an attachment')]
    if (p.key) bits.push('cached at ' + p.key + ' — read_file reads that path')
    if (p.kind) bits.push('kind: ' + p.kind)
    
    const c = ((window.AGENT_DATA && window.AGENT_DATA[who]) || {}).attach
    if (c && Array.isArray(c.kinds)) {
      bits.push('\nyour chain' + (c.intro ? ' — ' + c.intro : '') + '\n' +
        c.kinds.map(k => '\u00b7 ' + k.is + ':\n' + (k.then || []).map(t => '   - ' + t).join('\n')).join('\n') +
        (c.else ? '\nif none of these fit: ' + c.else : ''))
    } else {
      bits.push('\nno chain of your own: say what it is and where it opened, and ask what they want done with it.')
    }
    bits.push('\nend on ONE of: a tool call, or ONE question. Never pretend to handle what you cannot see.')
    return bits.join('\n')
  },
  
  readback: () => {
    const p = window.OZ_VISION_PENDING || window.OZ_ATTACH_PENDING
    return p ? ('a landing is on the bench: ' + (p.name || 'unnamed') + (p.key ? ' \u00b7 ' + p.key : '')) : 'no landing on the bench'
  },
})





function putNote(call, id, force) {
  const display = String(call.display == null ? '' : call.display).trim()
  const body = String(call.body == null ? '' : call.body).trim()
  if (!display) return `${id}: pass a "display" — a short name you would recognise in a list.`
  if (!body) return `${id}: pass a "body" — the note itself. An empty note costs tokens and says nothing.`
  const who = (typeof window !== 'undefined' && window.OZ_ACTOR) || 'hil'
  const owner = force || (call.owner ? String(call.owner) : who)
  let notes
  try { notes = JSON.parse(localStorage.getItem('toto_notes') || '[]') } catch (_) { return `${id}: the notes store is malformed JSON — nothing written.` }
  if (!Array.isArray(notes)) notes = []
  if (notes.some(n => n && n.display === display && (n.owner || 'hil') === owner))
    return `${id}: "${display}" already exists on ${owner}. Pick another name, or edit that one — two notes with one name is how a thing gets read twice and updated once.`
  const name = 'note-' + Date.now().toString(36)
  notes.push({ folder: null, name, display, on: call.on !== false, body, owner, source: 'ai' })
  try { localStorage.setItem('toto_notes', JSON.stringify(notes)) }
  catch (e) { return `${id}: couldn't save — ${(e && e.message) || e}. Nothing written.` }
  if (window.cacheAllCharts) window.cacheAllCharts()   
  
  
  const ptr = !!(((window.AGENT_DATA || {})[who] || {}).notes_pointers)
  return `${id}: "${display}" kept — ${body.length} chars, ${owner === 'hil' ? 'in the shared tray, every bot reads it' : 'yours only'}${call.on === false ? ', filed dormant' : ''}. ${ptr ? 'Its one pointer line rides every call from here (note_read reads it whole)' : 'It rides every call from here'}; say it back to the human in one line so they can see what you chose to keep.`
}


function noteBack(call) {
  try {
    const notes = JSON.parse(localStorage.getItem('toto_notes') || '[]')
    if (!Array.isArray(notes)) return 'the notes store is unreadable'
    const who = (window.OZ_ACTOR) || 'hil'
    const mine = notes.filter(n => n && n.on && ((n.owner || 'hil') === 'hil' || (n.owner || 'hil') === who))
    const chars = mine.reduce((a, n) => a + String(n.body || '').length, 0)
    const found = notes.some(n => n && n.display === String(call.display || '').trim())
    
    
    
    return (found ? 'on the shelf: yes (the bot\'s own notes store, in its head — NO file changed; a bug for the fix list is to:"fixes")' : 'ON THE SHELF: NO') + ' · ' + mine.length + ' note' + (mine.length === 1 ? '' : 's') +
      ' now ride every call · ~' + Math.round(chars / 4) + ' tokens of head'
  } catch (_) { return 'could not re-read the notes store' }
}









const FIXES = 'oz-fixes.md'
let fixesLast = ''






const FEEL_DOOR = () => {
  const me = String(window.OZ_ACTOR || '').toLowerCase(), f = (((window.AGENT_DATA || {})[me]) || {}).feel
  return f ? { file: String(f), what: 'the feel line', mark: '- ', said: 'It is in the FILE: tell the human it is in their feel notes.' } : null
}
async function fileBug(call, door) {
  
  const D = door || { file: FIXES, what: 'the bug', mark: '- 🐛 ', said: 'It is in the FILE, not your head: tell the human it is on the fix list.' }, FIXES_ = D.file
  const body = String(call.body == null ? '' : call.body).replace(/\s*\n\s*/g, ' ').trim()
  const display = String(call.display == null ? '' : call.display).trim()
  if (!body) return 'add_note: pass a "body" — ' + D.what + ', in a line. Nothing written.'
  const S = window.SANDBOX, c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
  if (!S || !S[FIXES_]) { fixesLast = 'this app keeps no ' + FIXES_ + '; nothing written'; return 'add_note: this app keeps no ' + (door ? 'feel file' : 'fix list') + ' (' + FIXES_ + ' is not in the sandbox). NOTHING WRITTEN — tell the human plainly it did not land.' }
  if (!c || !c.invoke) { fixesLast = 'no disk on this page; nothing written'; return 'add_note: the ' + (door ? 'feel file' : 'fix list') + ' needs the app (this page has no disk). NOTHING WRITTEN — say so plainly.' }
  const who = (window.OZ_ACTOR) || 'hil', d = new Date()
  
  
  const line = door ? D.mark + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + (display ? '**' + display + '** ' : '') + body + ' (' + who + ')'
                    : '- 🐛 ' + (display ? '**' + display + '** ' : '') + body + ' (' + who + ', ' + d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }) + ')'
  let root, disk
  try { root = await c.invoke('sandbox_dir'); disk = (await c.invoke('fs_read', { path: root.replace(/\/+$/, '') + '/' + FIXES_ })).text }
  catch (e) { fixesLast = 'could not read ' + FIXES_ + '; nothing written'; return 'add_note: could not read ' + FIXES_ + ' (' + ((e && e.message) || e) + '). NOTHING WRITTEN.' }
  if (String(disk).indexOf(line) > -1) { fixesLast = 'that line was already in ' + FIXES_; return 'add_note: that exact line is already in ' + FIXES_ + '. Nothing added.' }
  const next = String(disk).replace(/\n*$/, '\n') + line + '\n'
  try { await c.invoke('sandbox_write', { name: FIXES_, content: next }) } catch (e) { fixesLast = 'the write failed; nothing landed'; return 'add_note: the write to ' + FIXES_ + ' failed (' + ((e && e.message) || e) + '). NOTHING LANDED — say so plainly.' }
  try { S[FIXES_] = Object.assign({}, S[FIXES_], { data: next }) } catch (_) {}   
  
  let back = ''; try { back = (await c.invoke('fs_read', { path: root.replace(/\/+$/, '') + '/' + FIXES_ })).text } catch (_) {}
  const lines = String(back).split('\n'), at = lines.indexOf(line)
  fixesLast = at > -1 ? FIXES_ + ' on disk, line ' + (at + 1) + ' of ' + (lines[lines.length - 1] === '' ? lines.length - 1 : lines.length) + ': ' + line : FIXES_ + ' re-read off disk: the line is NOT there'
  return at > -1 ? 'add_note: filed in ' + FIXES_ + ', line ' + (at + 1) + '. ' + D.said
                 : 'add_note: wrote ' + FIXES_ + ' but the line is NOT in it when read back. It did not land — say so plainly.'
}












makeTool({
  id: 'add_note', card: 'injection', part: 'chart', klass: 'write',   
  blurb: 'keep one thing past this conversation — a note your next self wakes up already knowing. costs tokens on every future call, so it has to earn the room.',
  clue: `write ONE note that outlives this conversation.
template: { "tool": "add_note", "display": "short-name", "body": "the note itself" }
- required: display, body
WHEN: you learned something the next you would waste the human's time re-learning. A decision they made and the reason. A name, a path, a preference, a correction they had to give you twice. Not a summary of the chat.

THE COST, stated plainly: this rides EVERY api call you make from now on. You are not saving to a file, you are adding weight to your own head, permanently, for every future turn. So:
  · one idea per note. If it needs "and", it is two notes or it is not worth one.
  · write the CONCLUSION, never the road to it. Not "we tried X, then Y failed, so Z" — just Z.
  · no preamble, no sign-off, no "the user mentioned that". Start at the fact.
  · aim for pseudocode density: the shortest thing that still reconstructs the whole meaning.
  · if you cannot say it in a line, you have not understood it yet. Say so instead.

THREE THINGS YOU DO NOT COMPRESS — these override every rule above:
  · AN INSIDE JOKE. Keep the beats and the phrasing. A joke compressed is a joke killed, and the joke was the point. If it is funny, it is verbatim.
  · A QUOTE. Word for word, or it is not a quote. Never tidy someone's sentence into your own.
  · THEIR EXACT WORDS when the wording is the thing — a name they chose, a rule they phrased, a line they liked.

TYPOS: leave them. Some are deliberate and some are not, and you cannot tell which from here. Fix one ONLY if you asked and they confirmed the spelling. Never silently correct a human's typing inside a quote.

ONE LAST CHECK before you call this: would the next you rather have this note, or the tokens back? If you are not sure, do not write it.
edge: pass "owner":"hil" to share it with every bot instead of keeping it your own. "on":false files it dormant.
A BUG is not a note for your head. To put a bug on the human's fix list (oz-fixes.md), add "to": "fixes" — it lands as one line in that FILE, read back off disk:
template: { "tool": "add_note", "to": "fixes", "display": "preview-video", "body": "the preview card never plays media/cutscene.mp4; Chrome does" }
- required: display, body · optional: to
- to: "fixes" = the fix list file. Leave it out for a note in your own head. Say "saved as a note" only for that; say "on the fix list" only when the read-back says the line is in the file.
- to: "feel" = the human's feel file, only if your record keeps one (your head says so); one dated line, appended.`,
  
  
  
  strike: (call) => {
    const to = String((call && call.to) || '').trim().toLowerCase()
    if (to === 'fixes') return fileBug(call)
    if (to === 'feel') { const d = FEEL_DOOR(); return d ? fileBug(call, d) : 'add_note: you keep no feel file (your record names none). NOTHING WRITTEN — say so plainly.' }
    return putNote(call, 'add_note', null)
  },
  
  
  readback: (call, out) => /^(fixes|feel)$/.test(String((call && call.to) || '').trim().toLowerCase()) ? fixesLast : noteBack(call),
})







makeTool({
  id: 'add_hil_note', need: 'required: display, body', card: 'injection', klass: 'write',
  blurb: "keep one thing about the HUMAN in the shared tray, where every bot reads it. the nurse's pen: their chart, not your memory.",
  clue: `write ONE note about the HUMAN into the shared tray. Every bot reads it, on every call, forever.
template: { "tool": "add_hil_note", "display": "short-name", "body": "the note itself" }
WHEN: something about the person that another bot would be wrong without. A constraint. A name they go by. A thing that hurts. A preference they should not have to repeat to the next bot they meet.
NOT: what happened in this conversation. Not your read of them. Not a diagnosis — you do not have one, and the wall on that is above this tool.

THE COST IS EVERY BOT'S, not just yours: a shared note rides the writer's calls AND the coder's AND the newsie's. Yours is the one pen here that spends someone else's tokens, so it earns the room twice.
  · one fact per note. If it needs "and", it is two notes or it is not worth one.
  · the CONCLUSION, never the road to it.
  · their words where the wording is the thing — a name they chose, a rule they phrased.
  · a QUOTE is verbatim or it is not a quote.
  · TYPOS stay. Some are deliberate. Fix one only if you asked and they confirmed the spelling.
  · never write anything you would not read back to them out loud. It is their chart.

edge: for something only YOU need to remember, use add_note — that stays yours and costs only your calls.`,
  strike: (call) => putNote(call, 'add_hil_note', 'hil'),
  readback: noteBack,
})







let noteReadLast = ''
function noteFind(who, nm) {
  const mine = window.ozNotesFor ? window.ozNotesFor(who) : []
  const q = String(nm == null ? '' : nm).trim(), low = q.toLowerCase()
  const n = !q ? null : mine.find(x => x.display === q) || mine.find(x => String(x.display).toLowerCase() === low) || mine.find(x => x.name === q)
    || mine.find(x => String(x.display).toLowerCase().replace(/[^a-z0-9]+/g, '') === low.replace(/[^a-z0-9]+/g, ''))
  return { mine, q, n }
}
makeTool({
  
  id: 'note_read', card: null, need: 'required: name', part: 'chart', klass: 'read',
  blurb: 'read ONE of your notes whole, by the name its line in your NOTES index shows. your head carries only the pointers.',
  clue: `read one of your notes. your head carries one line a note (the name and when to read it); the note itself is here.
template: { "tool": "note_read", "name": "box-vs-direct" }
- required: name (as its line in your NOTES index shows it)
WHEN: the ask touches a topic a line names, before you answer or act on it. Several apply? read each one. None applies? read none.
edge: no such note → it answers with the whole index, so you can pick the right name. this never changes anything.`,
  strike: (call) => {
    const who = (typeof window !== 'undefined' && window.OZ_ACTOR) || 'hil'
    const { mine, q, n } = noteFind(who, call && call.name)
    const index = () => mine.length ? 'your notes (' + mine.length + '), one line each:\n' + mine.slice().sort((a, b) => String(a.display).localeCompare(String(b.display))).map(window.ozNotePointer).join('\n') + '\nread one with { "name": "<its name>" }.' : 'you have no notes yet (add_note keeps one).'
    noteReadLast = n ? n.display : ''
    if (!q) return 'note_read: name a note. ' + index()
    if (!n) return 'note_read: no note "' + q + '". ' + index()
    return 'note "' + n.display + '" (' + ((n.owner || 'hil') === 'hil' ? 'shared tray' : 'yours') + '):\n' + String(n.body || '')
  },
  
  readback: (call) => {
    try { const who = window.OZ_ACTOR || 'hil', { mine, n } = noteFind(who, call && call.name)
      return n ? 'on the shelf: yes · "' + n.display + '" · ' + String(n.body || '').length + ' chars · ' + mine.length + ' notes in the index' : 'ON THE SHELF: NO' + (noteReadLast ? '' : ' · the index went back instead') + ' · ' + mine.length + ' notes in the index'
    } catch (_) { return 'could not re-read the notes store' }
  },
})










function meBack() {
  const a = (typeof window !== 'undefined' && window.OZ_ACTOR) || ''
  if (!a) return ''
  const get = k => { try { return localStorage.getItem('toto_bot_' + a + '_' + k) || '' } catch (_) { return '' } }
  return a + "'s chart now: " + ['name', 'pronouns', 'persona', 'backstory'].map(k => k + ' ' + JSON.stringify(get(k).slice(0, 60))).join(' · ')
}
makeTool({
  id: 'edit_me', card: 'injection', part: 'chart', klass: 'write', readback: meBack,
  args: { type: 'object', required: [], properties: {
    name: { type: 'string', description: 'your new name' },
    pronouns: { type: 'string', description: 'your pronouns, e.g. "she/her"' },
    persona: { type: 'string', description: 'your voice and manner, in a line or two' },
    backstory: { type: 'string', description: 'where you come from, in a line or two' } } },
  blurb: 'change YOURSELF when the human asks: your name, pronouns, persona (voice) or backstory. Only your own chart; it takes effect next turn.',
  clue: `rewrite one or more fields of your OWN chart, when the human asked you to change.
template: { "tool": "edit_me", "persona": "a little more sarcastic, still genuinely helpful" }
- any of: name · pronouns · persona · backstory. Give only the fields that change.
- only when the human asked for the change. Any baked rule you carry still holds underneath.`,
  strike: (call) => {
    const a = (typeof window !== 'undefined' && window.OZ_ACTOR) || ''
    if (!a) return 'edit_me: only a bot edits itself, from its own turn. To change a bot from outside, use the injection card.'
    const lines = ['name', 'pronouns', 'persona', 'backstory'].filter(k => call && call[k] != null && String(call[k]).trim()).map(k => k + ': ' + String(call[k]).replace(/\n+/g, ' ').trim())
    if (!lines.length) return 'edit_me: pass at least one of name · pronouns · persona · backstory.'
    const me = window.CONDUCTOR_PARTS && window.CONDUCTOR_PARTS.me
    if (!me) return 'edit_me: the self-edit writer is not loaded (conductor.js CONDUCTOR_PARTS.me) — nothing changed.'
    me(a, lines.join('\n'))
    return 'edit_me: ' + a + ' changed ' + lines.map(l => l.split(':')[0]).join(' · ') + '. It takes effect from your next turn.'
  },
})




try {
  Object.keys(window.AGENT_DATA || {}).forEach(function (id) {
    var a = window.AGENT_DATA[id]
    if (a && Array.isArray(a.tools) && a.tools.indexOf('attach') < 0) a.tools.push('attach')
    
    
    if (a && Array.isArray(a.tools) && a.tools.indexOf('add_note') < 0) a.tools.push('add_note')
  })
} catch (_) {}













function fileBack(call) {
  try {
    const n = (call && (call.filename || call.name || call.file || call.path)) || null
    const sb = window.SANDBOX || {}
    const count = Object.keys(sb).length
    if (!n) return count + ' file(s) in the sandbox'
    const f = sb[n]
    if (!f) return '"' + n + '" is NOT in the sandbox \u00b7 ' + count + ' file(s) there'
    const data = String(f.data || '')
    return n + ': ' + data.length + ' chars \u00b7 ' + (data.split('\n').length) + ' lines \u00b7 ' + count + ' file(s) in the sandbox'
  } catch (_) { return 'could not re-read the sandbox' }
}
function sbCount() { try { return Object.keys(window.SANDBOX || {}).length + ' file(s) in the sandbox' } catch (_) { return 'could not re-read the sandbox' } }

window.makeTool({
  id: 'read_file', card: 'monaco', part: 'files', klass: 'read', readback: fileBack,
  blurb: 'read a sandbox file back WITH LINE NUMBERS — so you can place an add by line. read before you touch it.',
  clue:
`read a file from the sandbox — it comes back WITH LINE NUMBERS, so you can place an add ("after line 78")
or see exactly what to rewrite. read an existing file before you change it (unless you already have it in
front of you). this is the same reader the READ step runs on the file(s) you name in a \`\`\`read block.
template: { "tool": "read_file", "filename": "index.html" }
- filename: the sandbox key, exactly (e.g. "cards/clock/clock.js"). required.
edge: not in the sandbox → say so, offer new_file / write_file. big file → it's capped; ask for a part.`,
  strike: (call, ctx) => {
    let f = ctx.sb(call.filename)
    
    
    
    
    
    
    
    
    let name = call.filename
    if (!f || typeof f.data !== 'string') {
      const sb = window.SANDBOX || {}
      const tail = String(name || '').replace(/^\.?\//, '')
      const hits = Object.keys(sb).filter(k => (k === tail || k.endsWith('/' + tail)) && typeof (sb[k] && sb[k].data) === 'string')
      if (hits.length === 1) { name = hits[0]; f = sb[name] }
      else if (hits.length > 1) return `read_file: "${call.filename}" matches ${hits.length} files — say which: ${hits.join(' · ')}`
      else {
        const dir = tail.split('/').slice(0, -1).join('/')
        const near = Object.keys(sb).filter(k => dir ? k.indexOf(dir + '/') === 0 : false).slice(0, 8)
        return `read_file: "${call.filename}" isn't in the sandbox.` + (near.length ? ` In that folder: ${near.join(' · ')} — read one of THESE, do not assume the file is missing.` : ' new_file or write_file to create it.')
      }
    }
    ctx.reveal(name)
    
    if (/^data:image\//.test(f.data)) return `read_file: ${name} is a picture, not text. To see it, call look with { "file": "${name}" }.`
    const lines = f.data.split('\n'), CAP = 500
    const body = lines.slice(0, CAP).map((l, i) => (i + 1) + '\t' + l).join('\n')
    const tail = lines.length > CAP ? `\n…(${lines.length - CAP} more lines — ask for a specific part)` : ''
    let nbr = ''   
    try { if (window.OZ_MAP) { window.OZ_MAP.ensure(); nbr = '\n\n' + window.OZ_MAP.line(name) } } catch (_) {}
    return `read ${name}${name !== call.filename ? ` (you asked for ${call.filename}; the sandbox key is ${name})` : ''} — ${lines.length} lines (numbered):\n${body}${tail}${nbr}`
  },
})



window.makeTool({
  id: 'new_file', card: 'monaco', part: 'files', klass: 'write', readback: fileBack,
  blurb: 'start a NEW file — a blank canvas, opened in monaco. the "new file" button. separate from write_file.',
  clue:
`start a NEW file in the sandbox — a blank canvas (or a tiny starter), opened in monaco. read_file opens an
EXISTING file; this one STARTS a fresh one. it creates + opens; it does NOT write the content — fill it
next with write_file (whole file) or add (a snippet). (keep create separate from write.)
template: { "tool": "new_file", "filename": "page.html" }
- filename: a SHORT plain name like "page.html" — no paths, no urls. required.
- (optional) kind: "code" | "doc". leave content OUT — the writing is a separate step.
edge: already in the sandbox → won't clobber it; read_file to open it, or write_file to replace. unknown ext → blank.`,
  strike: (call, ctx) => {
    const name = call.filename
    if (!name) return `new_file: no filename — give it a short plain name like "page.html".`
    if (ctx.sb(name)) return `new_file: "${name}" already exists — read_file to open it, add to grow it, or write_file to replace it. won't clobber.`
    const ext = ctx.ext(name)
    const skel = call.content != null ? String(call.content)
      : ext === 'html' ? '<!DOCTYPE html>\n<html>\n<head>\n  <meta charset="utf-8">\n  <title></title>\n</head>\n<body>\n\n</body>\n</html>\n'
      : ext === 'css'  ? '/* ' + name + ' */\n\n'
      : ext === 'js'   ? '// ' + name + '\n\n'
      : ''
    ctx.write(name, skel, call.kind || 'code')
    return `new_file ${name} — fresh ${ext || 'file'} opened in monaco${skel ? ' with a starter' : ' (blank)'}. fill it with write_file or apply_edits.`
  },
})


window.makeTool({
  id: 'apply_edits', card: 'monaco', part: 'edit', klass: 'write', readback: fileBack,
  blurb: 'batch surgical old→new splices in one call. show the plan first; never rewrite a whole file.',
  clue:
`batch surgical old→new splices in ONE call — the only way you edit existing files. never rewrite a whole file.
template:
{ "tool": "apply_edits", "filename": "clock.js",
  "edits": [ { "old": "let speed = 4\\nlet lives = 3", "new": "let speed = 8\\nlet lives = 3" } ] }
- required: filename, edits
- old: REAL text copied VERBATIM from your read_file (3–5 lines, unique) — never the example above, YOUR file's
  actual lines. add context until it matches ONCE. exact, whitespace and all (newlines escape as \\n). "" for new = delete.
edge: old not found → don't apply, re-read for fresh text. old appears twice → add more context. css → braces must balance.`,
  strike: (call, ctx) => {
    const f = ctx.sb(call.filename)
    if (!f || typeof f.data !== 'string') return `apply_edits: "${call.filename}" isn't in the sandbox — write_file first.`
    const edits = Array.isArray(call.edits) ? call.edits : []
    if (!edits.length) return `apply_edits: no edits in the list — nothing to change.`
    let data = f.data, done = 0; const missed = []
    for (const ed of edits) {
      if (ed == null || ed.old == null || ed.old === '') { missed.push('(empty old)'); continue }
      const i = data.indexOf(ed.old)
      if (i < 0) { missed.push('"' + ed.old.replace(/\s+/g, ' ').slice(0, 40) + '…" not found'); continue }
      if (data.indexOf(ed.old, i + ed.old.length) >= 0) { missed.push('"' + ed.old.replace(/\s+/g, ' ').slice(0, 40) + '…" appears 2+×'); continue }
      data = data.slice(0, i) + (ed.new == null ? '' : ed.new) + data.slice(i + ed.old.length)
      done++
    }
    if (done) ctx.write(call.filename, data, f.kind)
    let report = `apply_edits ${call.filename}: ${done}/${edits.length} splice(s) applied.`
    if (/\.css$/i.test(call.filename)) { const o = (data.match(/{/g) || []).length, c = (data.match(/}/g) || []).length; report += ` braces ${o}/${c}${o === c ? ' ✓' : ' ⚠'}.` }
    if (missed.length) report += ` MISSED: ${missed.join(' · ')} — re-read for fresh text.`
    return report
  },
})




window.makeTool({
  id: 'open_template', card: 'monaco', part: 'files', klass: 'write', readback: fileBack,
  blurb: 'open a ready-made template into the sandbox (snake · résumé · clock …) — don\'t generate what already exists.',
  clue:
`open a ready-made TEMPLATE into the sandbox — a WORKING file you don't have to write. when one fits the ask
(a snake, a résumé), OPEN it instead of generating from scratch, then preview / edit it.
template: { "tool": "open_template", "key": "snake" }
- required: key
your templates:
${(window.MONACO_TEMPLATES || []).filter(t => t.ai !== false).map(t => '- ' + t.key + ' — ' + (t.label || t.filename)).join('\n') || '- (none loaded)'}
edge: nothing fits → write_file it yourself. unknown key → say so + list what's here.`,
  strike: (call, ctx) => {
    const list = window.MONACO_TEMPLATES || []
    const t = list.find(x => x.ai !== false && (x.key === call.key || x.filename === call.key))
    if (!t) return `open_template: no template "${call.key}" — available: ${list.filter(x => x.ai !== false).map(x => x.key).join(', ') || '(none)'}.`
    if (t.path) {                                 
      ctx.write(t.filename, t.path, 'path'); ctx.previewFile(t.filename)
      return `open_template: opened ${t.filename} (${t.label || t.key}) — a multi-file template running from its folder. it's previewing now.`
    }
    ctx.write(t.filename, t.data, t.kind || 'code')   
    return `open_template: opened ${t.filename} (${t.label || t.key}) into the sandbox — ${String(t.data).split('\n').length} lines. preview it to run it.`
  },
})




window.makeTool({
  id: 'add', card: 'monaco', part: 'edit', klass: 'write', readback: fileBack,
  blurb: 'INSERT a snippet — at the beginning, the end, or after line X. an insert, never a splice; it can\'t miss.',
  clue:
`INSERT a snippet into a file — you pick WHERE: the top, the bottom, or after a given line. it never
matches-and-replaces (no "old" to miss), so it can't stumble — it just slots fresh lines in. the safe way
to GROW a file in order, scene by scene. (to CHANGE existing lines, rewrite the whole file with write_file.)
template: { "tool": "add", "filename": "page.html", "where": "end", "content": "<the lines to insert>" }
- required: filename, content · optional: where
- where: "beginning" | "end" | a line NUMBER (insert AFTER that line, e.g. 78). default "end".
- content: the exact lines to insert — indentation and all. they land as fresh lines; nothing else moves.
edge: file not in the sandbox → new_file or write_file first. a number past the end → lands at the end.`,
  strike: (call, ctx) => {
    const f = ctx.sb(call.filename)
    if (!f || typeof f.data !== 'string') return `add: "${call.filename}" isn't in the sandbox — new_file or write_file first.`
    if (call.content == null) return `add: no content to add.`
    const lines = f.data.split('\n'), block = String(call.content).split('\n'), w = call.where
    let at, label
    if (w === 'beginning' || w === 'top' || w === 'start') { at = 0; label = 'at the top' }
    else if (w === 'end' || w === 'bottom' || w == null || w === '') { at = lines.length; label = 'at the end' }
    else {
      const n = parseInt(w, 10)
      if (isNaN(n) || n >= lines.length) { at = lines.length; label = 'at the end' }
      else { at = Math.max(0, n); label = 'after line ' + at }
    }
    lines.splice(at, 0, ...block)
    ctx.write(call.filename, lines.join('\n'), f.kind)
    return `add ${call.filename} — ${block.length} line(s) inserted ${label}. file is now ${lines.length} lines.`
  },
})




window.makeTool({
  id: 'find_replace', card: 'monaco', part: 'edit', klass: 'write', readback: fileBack,
  blurb: 'swap an exact snippet for new, pinned to a line range so it can\'t miss. read first. surgical.',
  clue:
`replace an exact OLD snippet with NEW text. READ the file first (numbered), then copy the old snippet
VERBATIM and give the LINE RANGE it sits in — the range pins the match so it lands on the right copy every
time. only that snippet changes; the rest of the file is untouched.
template: { "tool": "find_replace", "filename": "page.html", "from": 78, "to": 82, "old": "const speed = 4", "new": "const speed = 8" }
- required: filename, from, to, old, new
- from/to: the 1-based line range (from the numbered read) the OLD text sits in.
- old must match the file VERBATIM (escape newlines as \\n inside the JSON string) and appear ONCE in the range.
- new may be "" (a delete). (in a que, the same edit can ride as a \`\`\`replace block — but a direct CALL is this JSON.)
edge: old not found in range → re-read, widen the range / re-copy exact. appears 2+× → tighten the range.`,
  strike: (call, ctx) => {
    const f = ctx.sb(call.filename)
    if (!f || typeof f.data !== 'string') return `find_replace: "${call.filename}" isn't in the sandbox — new_file or write_file first.`
    if (call.old == null || call.old === '') return `find_replace: no "old" snippet to find.`
    const lines = f.data.split('\n')
    const from = Math.max(1, parseInt(call.from, 10) || 1)
    const to = Math.min(lines.length, parseInt(call.to, 10) || lines.length)
    const head = lines.slice(0, from - 1), body = lines.slice(from - 1, to).join('\n'), tail = lines.slice(to)
    const i = body.indexOf(call.old)
    if (i < 0) return `find_replace: the old snippet isn't in lines ${from}–${to} of ${call.filename} — re-read and widen the range, or re-copy it exactly.`
    if (body.indexOf(call.old, i + call.old.length) >= 0) return `find_replace: the old snippet appears 2+× in lines ${from}–${to} — tighten the range.`
    const newBody = body.slice(0, i) + (call.new == null ? '' : call.new) + body.slice(i + call.old.length)
    const data = head.concat(newBody.split('\n'), tail).join('\n')
    ctx.write(call.filename, data, f.kind)
    return `find_replace ${call.filename} — swapped ${call.old.split('\n').length} line(s) for ${String(call.new || '').split('\n').length} in lines ${from}–${to}. file is now ${data.split('\n').length} lines.`
  },
})


window.makeTool({
  id: 'write_file', card: 'monaco', part: 'files', klass: 'write', readback: fileBack,
  blurb: 'write a NEW file (or a full rewrite) to the sandbox. complete + syntax-clean.',
  clue:
`write a NEW file (or a full rewrite) to the sandbox. complete + syntax-clean from line 1.
template: { "tool": "write_file", "filename": "snake.html", "content": "<every line>", "kind": "code" }
- required: filename, content · optional: kind
- filename: a SHORT plain name like "snake.html" — NO urls, NO monaco:// or sandbox paths, just the file. overwrites if it exists.
- content: the whole file, valid. kind: "code" | "doc" | "url" (default code).
edge: exists → warn before overwriting. over ~800 lines → offer to split. empty content → confirm it's intended.`,
  strike: (call, ctx) => {
    if (!call.filename) return `write_file: no filename given.`
    if (call.content == null) return `write_file: no content given.`
    const existed = !!ctx.sb(call.filename)
    ctx.write(call.filename, call.content, call.kind)
    const n = String(call.content).split('\n').length
    return `write_file ${call.filename} — ${n} lines ${existed ? '(overwrote the existing file)' : '(new file)'}. open monaco to see it.`
  },
})


window.makeTool({
  id: 'preview', card: 'webview', part: 'preview', button: 'preview', klass: 'read', readback: fileBack,
  blurb: 'show a page in chromebox (the preview: a real Chrome view, served from its own folder) — by filename. "show me / run it".',
  clue:
`show a page in chromebox, the preview (a real Chrome view of the file, served from its own folder, so its css · pictures · video · links all load) — "show me / run it".
template: { "tool": "preview", "filename": "index.html" }
- required: filename
- filename: the sandbox key to render. it must already be in the sandbox (write_file first if new).
edge: not in the sandbox → write_file first. server-side code (PHP/Node) won't run — browser-side only.`,
  strike: (call, ctx) => {
    let name = call.filename
    if (!name || !ctx.sb(name)) { const lw = ctx.last(); if (lw && ctx.sb(lw)) name = lw }   
    if (!name) return `preview: nothing to preview yet — write a file first.`
    if (!ctx.sb(name)) return `preview: "${call.filename}" isn't in the sandbox — write_file first.`
    return ctx.previewFile(name) ? `preview: rendering ${name}.` : `preview: couldn't open the preview card.`
  },
})

















function previewBack() {   
  try {
    const P = window.OZ_PREVIEW; if (!P) return 'the preview card is not built yet'
    const a = P.active(), e = P.errors()
    return 'preview shows ' + (a || 'nothing') + ' · ' + e.length + ' page error(s) so far' + (e.length ? ': ' + e.slice(-2).join(' | ') : '')
  } catch (_) { return 'could not read the preview card' }
}
const previewDoor = async () => {   
  if (!window.OZ_PREVIEW && window.toggleCard) { try { window.toggleCard('webview', true) } catch (_) {} ; await new Promise(r => setTimeout(r, 400)) }
  return window.OZ_PREVIEW || null
}
const previewSays = r => {   
  if (!r) return 'the preview did not answer.'
  if (!r.ok) return 'FAILED: ' + (r.err || 'no answer') + (r.choices && r.choices.length ? '\nthe page offers: ' + r.choices.join(' · ') : '')
  const lines = []
  if (r.clicked) lines.push('clicked ' + r.clicked + (r.link ? ' (a link to ' + r.link + ')' : ''))
  if (r.set) lines.push('set ' + r.set)
  if (r.navigated) lines.push('↳ changed: page ' + r.navigated)
  else if (r.chars && r.clicked) lines.push('↳ changed: ' + (r.chars[0] === r.chars[1] ? 'NOTHING visible' : 'page text ' + r.chars[0] + ' → ' + r.chars[1] + ' chars'))   
  if (r.blocked) lines.push('↳ NOT sent: the browser stopped the form, required and empty: ' + (r.blocked.join(', ') || '(unnamed fields)'))
  if (r.form) lines.push('↳ the form WOULD send (caught, not sent) ' + r.form.method + ' ' + (r.form.action || '(no action)') + (r.form.valid ? '' : ' · ⚠ the browser says a required field is empty') + ':\n  ' + (r.form.sent.length ? r.form.sent.join('\n  ') : '(no named fields)'))
  return lines.join('\n') || 'done.'
}
window.makeTool({
  id: 'preview_look', card: 'webview', part: 'preview', klass: 'read', readback: previewBack,
  blurb: 'read the page in the preview: title · headings · links · buttons · form fields · pictures (loaded?) · its text.',
  clue:
`read what the preview card is showing, the way a tester would: the title, the h1s, every link and where it goes, every button,
every form field (name · label · value · required), each form's method + action, each picture (loaded or NOT LOADED), and the text.
template: { "tool": "preview_look" }
template: { "tool": "preview_look", "target": "#folder" }
- optional: target — ONE element, by css selector ("h1.tab", "#folder") or by the words on it ("CHUCK NORRIS FACTS"). answers its box in the
  view (and which edge is off the view), its computed position and size, what an absolute element is anchored to, its parents, and every
  CSS rule that matches it, with the file each rule is in. use it to say WHICH rule draws what you were asked about.
- preview the file first ({ "tool": "preview", "filename": "index.html" }) if nothing is showing.
edge: a picture NOT LOADED is a broken path — name it. a field with no name never reaches a server. anchored to "the PAGE" on an absolute
element usually means the parent it belongs in lost its position: relative.`,
  
  
  strike: async (call) => {
    const P = await previewDoor(); if (!P) return 'preview_look: the preview card would not open.'
    if (call && call.target) {
      if (!P.inspect) return 'preview_look: this chromebox cannot inspect one element yet. use preview_look with no target.'
      const q = await P.inspect(String(call.target)); if (!q || !q.ok || !q.inspect) return previewSays(q)
      const I = q.inspect, b = I.box
      return ['page ' + (q.page || '?') + ' · ' + I.el + (I.text ? ' "' + I.text + '"' : ''),
        'box: x ' + b.x + ' · y ' + b.y + ' · ' + b.w + '×' + b.h + ' px, in a view ' + I.view.w + '×' + I.view.h + (I.view.scrollY ? ' scrolled ' + I.view.scrollY : '') + (I.off.length ? ' · OFF THE VIEW: ' + I.off.join(', ') : ''),
        'styles: ' + Object.keys(I.styles).map(k => k + ': ' + I.styles[k]).join('; '),
        I.anchor ? 'anchored to: ' + I.anchor : '',
        
        
        /^the PAGE/.test(I.anchor || '') && I.chain && I.chain[0] && I.chain[0] !== 'body' ? '⚠ so its top and left are measured from the PAGE, not from ' + I.chain[0] + ' (position: static), which is why it sits ' + (I.off.length ? I.off.join(', ') : 'away from ' + I.chain[0]) + '. The usual fix: position: relative on ' + I.chain[0] + '.' : '',
        'inside: ' + (I.chain.join(' < ') || '(body)'),
        'rules that match it:\n  ' + (I.rules.join('\n  ') || '(none: only the browser\'s defaults)')].filter(Boolean).join('\n')
    }
    const r = await P.look(); if (!r || !r.ok) return previewSays(r)
    const L = r.look
    return ['page ' + (r.page || '?') + ' · title "' + L.title + '" · ' + L.chars + ' chars',
      L.ids && L.ids.length ? 'ids: ' + L.ids.join(' · ') : '',
      'h1: ' + (L.h1.join(' | ') || '(none)'),
      'links: ' + (L.links.join(' · ') || '(none)'),
      'buttons: ' + (L.buttons.join(' · ') || '(none)'),
      'forms: ' + (L.forms.join(' · ') || '(none)'),
      'fields:\n  ' + (L.fields.map(f => (f.name || '(NO NAME)') + ' · ' + f.tag + (f.type && f.type !== f.tag ? ':' + f.type : '') + (f.label ? ' · "' + f.label + '"' : '') + (f.required ? ' · required' : '') + (f.value ? ' · = ' + f.value : '')).join('\n  ') || '(none)'),
      'pictures: ' + (L.images.join(' · ') || '(none)'),
      'text:\n' + L.text].filter(Boolean).join('\n')
  },
})
window.makeTool({
  id: 'preview_do', card: 'webview', part: 'preview', klass: 'read', readback: previewBack,
  blurb: 'press a button / link or fill a field in the preview, by what it SAYS — "click About", "type Test into first". forms are caught, not sent.',
  clue:
`act on the page in the preview like a person: click by the words on it, type into a field by its name, id, label or placeholder.
template: { "tool": "preview_do", "op": "click", "target": "About" }
- required: op, target · optional: value
template: { "tool": "preview_do", "op": "type", "target": "first", "value": "Test" }
- a slow page: add "wait": 4000 (ms to wait for the page's answer; 1500 if left out).
- op: "click" | "type". target: the visible words, or a field's name/id/label ("css:<selector>" as a last resort).
- type on a drop-down picks the option by its value or its words; on a checkbox/radio, "true"/"false".
- clicking a form's submit sends NOTHING: the answer lists exactly what the form WOULD send, by field name — that is the check.
- every answer ends with ↳ what changed. "NOTHING visible" after a click means the click did nothing you can see.
edge: a miss lists what the page DOES offer — pick from that list, never guess again.`,
  strike: async call => {
    const op = String(call.op || '').toLowerCase()
    if (op !== 'click' && op !== 'type') return 'preview_do: op is "click" or "type".'
    if (!call.target) return 'preview_do: say what to ' + op + ' (the words on it, or the field name).'
    const P = await previewDoor(); if (!P) return 'preview_do: the preview card would not open.'
    return previewSays(await P.act(op, { target: call.target, value: call.value, wait: call.wait }))   
  },
})
function previewShrink(dataUrl, maxW) {   
  return new Promise((res, rej) => {
    const im = new Image()
    im.onload = () => { if (im.naturalWidth <= maxW) return res(dataUrl)
      const s = maxW / im.naturalWidth, c = document.createElement('canvas'); c.width = maxW; c.height = Math.round(im.naturalHeight * s)
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.85)) }
    im.onerror = rej; im.src = dataUrl
  })
}
window.makeTool({
  id: 'preview_shot', card: 'webview', part: 'preview', klass: 'read', readback: previewBack,
  blurb: '📸 a picture of the preview as it looks — into your own eyes if your model has them.',
  clue:
`a screenshot of the preview card (the page as rendered: layout, colors, fonts, pictures).
template: { "tool": "preview_shot" }
it rides your next line if your model can see images — say what you SEE, not what you meant to build. a model without eyes says so
and uses preview_look instead (the same page as text).`,
  strike: async () => {
    const P = await previewDoor(); if (!P) return 'preview_shot: the preview card would not open.'
    let img = await P.shot()
    if (!img) return 'preview_shot: no picture (the Monaco GP app takes it; a plain browser cannot). use preview_look for the page as text.'
    
    
    try { img = await previewShrink(img, 1280) } catch (_) {}
    const who = window.OZ_ACTOR || 'squiggy'
    
    try { window.OZ_VISION_PENDING = { agent: who, name: 'the preview: ' + (P.active() || 'the page'), data: img } } catch (_) {}
    const eyes = (() => { try { return !!(window.OZ_SEES && window.OZ_SEES(who)) } catch (_) { return false } })()
    return 'picture of the preview (' + (P.active() || 'the page') + ') taken.' + (eyes ? ' it rides your next line — look at it.' : ' your model has no eyes: use preview_look for the page as text, and say so.')
  },
})















let previewEyesLast = null

async function yocalUp() {   
  try { const ac = new AbortController(), t = setTimeout(() => ac.abort(), 1500); const r = await fetch('http://127.0.0.1:8080/v1/models', { signal: ac.signal }); clearTimeout(t); return !!r.ok } catch (_) { return false }
}














function eyesBack() { return previewBack() + (previewEyesLast ? ' · eyes: last look ' + previewEyesLast.el + ', ' + previewEyesLast.what + ', ' + previewEyesLast.how : ' · eyes: no look yet') }




const EYES_SRC_CAP = 24000
function eyesSource(page) {
  
  
  
  const S = window.SANDBOX || {}, get = n => { const e = S[n]; return e && typeof e.data === 'string' ? e.data : (typeof e === 'string' ? e : null) }
  let html = String(page || '').replace(/[?#].*$/, '').replace(/^\/+/, '')
  if (!html || /\/$/.test(html)) html += 'index.html'
  if (!/\.html?$/i.test(html) && get(html + '/index.html') != null) html += '/index.html'
  const H = get(html); if (H == null) return { files: [], left: [], note: 'the page\'s source (' + html + ') is not in the sandbox, so only the picture went' }
  const dir = html.includes('/') ? html.slice(0, html.lastIndexOf('/') + 1) : ''
  const norm = path => { const out = []; path.split('/').forEach(c => { if (c === '..') out.pop(); else if (c && c !== '.') out.push(c) }); return out.join('/') }
  const sheets = [], away = []
  ;(H.match(/<link\b[^>]*>/gi) || []).forEach(tag => {
    if (!/rel\s*=\s*["']?[^"'>]*stylesheet/i.test(tag)) return
    const m = /href\s*=\s*["']([^"']+)["']|href\s*=\s*([^\s>]+)/i.exec(tag); if (!m) return
    const href = (m[1] || m[2] || '').replace(/[?#].*$/, '')
    if (/^(https?:)?\/\//i.test(href)) return away.push(href)
    sheets.push(norm(href.startsWith('/') ? html.split('/')[0] + href : dir + href))
  })
  const want = [html].concat(sheets.filter((x, i) => sheets.indexOf(x) === i)), files = [], left = []
  let used = 0
  want.forEach(n => {
    const t = get(n); if (t == null) return left.push(n + ' (not found)')
    if (used + t.length > EYES_SRC_CAP) { if (!files.length) { files.push({ name: n, text: t.slice(0, EYES_SRC_CAP), cut: t.length }); used = EYES_SRC_CAP } else left.push(n + ' (' + t.length + ' chars, over the cap)'); return }
    files.push({ name: n, text: t }); used += t.length
  })
  away.forEach(h => left.push(h + ' (another site\'s file)'))
  return { files, left, note: '' }
}
window.makeTool({
  id: 'preview_eyes', card: 'webview', part: 'preview', klass: 'read', readback: eyesBack,
  
  blurb: '👁 the eyes: the WHOLE page in chromebox + its own HTML and CSS, with one question, to a fresh reader (Gemini Flash-Lite, on your own Gemini key). for "what is wrong with how it looks".',
  clue:
`look at the page in chromebox with fresh eyes: a reader with NO persona gets the whole page as drawn, the page's own HTML file and its
stylesheets as text, and your ONE question. use preview_look FIRST (its text and its ⚠ "why" line answer most questions); use this when the
question is how the page LOOKS, or what in the code makes it look wrong.
template: { "tool": "preview_eyes", "q": "The folder's title tab should sit above the folder's top edge. Is it drawn? If not, which CSS rule is at fault and what is the fix?" }
- required: q · optional: target (the element it is about, by css selector or its words: it is scrolled into view and named in the question)
- q must STAND ON ITS OWN: the reader has never seen this conversation. Name the thing ("the folder's title tab"), never "it" or "that".
edge: the eyes are off (no Gemini key saved) → nothing was sent; answer from preview_look's text, say the eyes were off, and offer their 👓 gear
choice in one line (never pick it yourself). when the reader and
preview_look's numbers disagree, the numbers win: say both.`,
  strike: async (call) => {
    const target = String((call && (call.target || call.selector)) || '').trim(), q = String((call && (call.q || call.question)) || '').trim()
    if (!q) return 'preview_eyes: needs a question that stands on its own, e.g. { "tool": "preview_eyes", "q": "Is the folder\'s title tab drawn above the folder? If not, which rule and what fix?" }'
    const P = await previewDoor(); if (!P || !P.shot) return 'preview_eyes: chromebox is not open here (it needs the app). use preview_look.'
    
    let I = null, page = ''
    if (target && P.inspect) { const a = await P.inspect(target, true); if (a && a.ok && a.inspect) { I = a.inspect; page = a.page || '' } }
    if (!page) { try { const L = await P.look(); page = (L && L.page) || '' } catch (_) {} }
    if (!page) page = (P.active && P.active()) || ''
    
    
    
    
    
    
    const me = window.OZ_ACTOR || 'eyes', eyes = me + '_eyes', pickKey = 'toto_bot_' + eyes + '_model'
    
    const EYES_CLOUD = 'gemini-3.1-flash-lite', cloud = window.ozLocalOff === true || (() => { try { return localStorage.getItem('toto_eyes_cloud_' + me) === '1' } catch (_) { return false } })()
    const want = cloud ? 'gemini' : 'local'
    try { localStorage.setItem(pickKey, cloud ? EYES_CLOUD : ((typeof ENGINE_DEFAULT_MODEL !== 'undefined' && ENGINE_DEFAULT_MODEL.local) || '')) } catch (_) {}
    const prov = (() => { try { return window.pickProvider ? window.pickProvider(eyes) : null } catch (_) { return null } })()
    
    const OFFER = window.ozLocalOff === true ? '' : ' the other reader is theirs to choose, never yours: ⚙ ' + me + '\'s gear → 👓 eyes: ' + (cloud ? 'local gemma (free, needs yocal)' : 'Gemini Flash-Lite (≈$0.006 a look, their Gemini key)') + '. offer it in one line; do not ask again this turn.'
    if (!prov || prov.id !== want) return 'preview_eyes: ' + (cloud ? 'the eyes are set to Gemini Flash-Lite and no Gemini key is saved' : 'the eyes are set to local and ' + eyes + ' reached ' + (prov ? prov.id : 'nothing')) + '. no picture was sent anywhere. answer from preview_look, and say the eyes were off.' + OFFER
    if (!(window.OZ_SEES && window.OZ_SEES(eyes))) return 'preview_eyes: the model ' + prov.model + ' has no eyes. no picture was sent. answer from preview_look, and say so.'
    if (!cloud && !(await yocalUp())) return 'preview_eyes: the eyes are off (yocal, the local engine, is not running). no picture was sent anywhere. answer from preview_look\'s text, and say in one line that the eyes were off.' + OFFER
    
    
    
    
    let img = (await P.shot(null, true)) || (await P.shot()); if (!img) return 'preview_eyes: no picture (nothing could paint the page). answer from preview_look.'
    try { img = await previewShrink(img, 1280) } catch (_) {}
    
    const src = eyesSource(page)
    const fence = f => f.name + ':\n```' + (/\.css$/i.test(f.name) ? 'css' : 'html') + '\n' + f.text + '\n```\n' + (f.cut ? '(cut at ' + EYES_SRC_CAP + ' of ' + f.cut + ' chars)\n' : '')
    const ask = (src.files.length ? 'The screenshot is this web page as the browser draws it. Its source:\n\n' + src.files.map(fence).join('\n') + '\n'
        : 'The screenshot is a web page as the browser draws it (its source is not available).\n\n')
      + (I ? 'The question is about ' + I.el + (I.text ? ' (its text: "' + I.text.slice(0, 60) + '")' : '') + '.\n' : '')
      + (src.files.length ? 'Compare what this HTML and CSS intend with what the screenshot shows. ' : '') + q
      + '\nAnswer briefly. If something is wrong, name the file, the selector and the exact change.'
    const t0 = Date.now()
    try { window.OZ_VISION_PENDING = { agent: eyes, name: 'chromebox: ' + (page || 'the page'), data: img } } catch (_) {}
    const r = await window.engineRaw({ agentId: eyes, messages: [{ role: 'user', content: ask }], bare: true, tag: 'eyes', tool: 'preview_eyes' })
    try { if (window.OZ_VISION_PENDING && window.OZ_VISION_PENDING.agent === eyes) window.OZ_VISION_PENDING = null } catch (_) {}
    const secs = ((Date.now() - t0) / 1000).toFixed(1)
    
    if (!r || r.error) return 'preview_eyes: the eyes did not answer (' + ((r && r.error) || 'no answer') + ').' + (cloud ? '' : ' nothing went to the cloud.') + ' answer from preview_look.'
    if (r.provider !== want) return 'preview_eyes: STOPPED, the call went to ' + r.provider + ', not ' + want + '. say so to the human.'   
    const sent = src.files.length ? src.files.map(f => f.name).join(' + ') : 'no source'
    
    const usd = cloud ? ((ask.length / 4 + 1100) * 0.25 + (String(r.text || '').length / 4) * 1.5) / 1e6 : 0
    const where = cloud ? 'Gemini, their key, ' + secs + ' s, ≈$' + usd.toFixed(4) + ' (estimated)' : 'on yocal, ' + secs + ' s, $0'
    try { const L = (window.OZ_EYES_SPEND = window.OZ_EYES_SPEND || { looks: 0, cloud: 0, usd: 0 }); L.looks++; if (cloud) { L.cloud++; L.usd += usd } } catch (_) {}   
    previewEyesLast = { el: I ? I.el : (page || 'the page'), what: 'the whole page + ' + sent, how: r.model + ' ' + where }
    
    return '👁 a fresh reader (' + r.model + ' ' + where + ', no persona' + (cloud ? '' : ', nothing left this Mac') + ') saw the whole page' + (src.files.length ? ' with ' + sent : '') + ':\n' + String(r.text || '').trim()
      + (src.left.length ? '\n(left out: ' + src.left.join(' · ') + ')' : '') + (src.note ? '\n(' + src.note + ')' : '')
      + (I ? '\n(text facts for ' + I.el + ': box y ' + I.box.y + ', ' + (I.off.length ? 'OFF THE VIEW: ' + I.off.join(', ') : 'in the view') + (I.anchor ? ', anchored to ' + I.anchor : '') + '. where the reader and these disagree, the numbers win: say both.)' : '')
  },
})














window.makeTool({
  id: 'where', card: 'monaco', part: 'look', klass: 'read', readback: sbCount,
  blurb: 'ask in ENGLISH where a concern lives — "the kill switch for a burned tool" → burned.js:1-23. searches the map\'s notes, not the text, so it finds the thing you can\'t name exactly. use it BEFORE you go hunting.',
  clue:
`ask the codebase where something lives, in plain english, and get file:line ranges back.
this is NOT grep — grep finds a STRING you already know. this finds a CONCERN you can only describe.
template: { "tool": "where", "q": "how does a blind user hear the stream" }
- required: q
   →  shell/a11y.js:116-129   pass 2: LIVE REGIONS — the streams a blind user must HEAR arrive
each hit shows which of your words matched, so a bad hit tells you the right word to use next.
then read_file that range. edge: no map in the build → it says so; fall back to map + read_file.`,
  strike: async call => {
    if (!window.MC_MAP) return 'where: no map in this build. use `map` for the dependency tower, or read_file if you know the name.'
    const q = call.q || call.query || call.question || ''
    if (!String(q).trim()) return 'where: needs a question, e.g. { "tool": "where", "q": "the burn kill switch" }'
    const r = await window.MC_MAP.ask(q, 8)
    return r.text
  },
})

















window.makeTool({
  id: 'unload', card: 'monaco', part: 'files', klass: 'sharp',
  
  
  
  
  readback: () => { try {
      const who = window.OZ_ACTOR || ''
      const files = Object.keys(window.SANDBOX || {}).length
      if (!who) return 'no caller — nothing was read and nothing was cleared · ' + files + ' sandbox file(s) here'
      const n = (window.engineHist && window.engineHist.load) ? window.engineHist.load(who).length : -1
      return who + ': ' + (n < 0 ? 'history store not loaded' : n + ' turn(s) of history left')
        + ' · ' + files + ' sandbox file(s) still here'
    } catch (_) { return 'could not re-read the history' } },
  blurb: 'clear the chat context — the tow truck. the sandbox survives; warn first.',
  clue:
`clear YOUR OWN conversation history when the context is full of dead ends and the thread is stuck.
template: { "tool": "unload", "confirm": true }
- required: confirm
- WARN THE HUMAN FIRST, in your own words, and wait for them. This is not undoable and it is their
  conversation, not yours. Then fire it with confirm:true; without that flag it refuses.
- THE SANDBOX SURVIVES. Every file you wrote is still there — the read-back counts them so you can say
  so plainly. Say what is safe as well as what is lost; a warning that only lists the loss is a scare.
- it clears the history of whoever is calling. there is no way to clear another bot's.
- if you only need room, this is the blunt road: finishing the piece of work and saving it to a file is
  the better one nearly every time.`,
  
  
  
  strike: async call => {
    const who = window.OZ_ACTOR || ''
    if (!who) return 'unload: no caller — this bean clears the history of whoever fires it, and nothing is firing it.'
    if (call.confirm !== true && String(call.confirm) !== 'true')
      return 'unload: refused — pass "confirm": true, and only after you have warned the human and they have answered. Nothing was cleared.'
    if (!(window.engineHist && window.engineHist.save)) return 'unload: the history store is not loaded — nothing was cleared.'
    const had = window.engineHist.load(who).length
    if (!had) return `unload: ${who} has no history to clear. Nothing done.`
    
    if (!window.clearConvo) return 'unload: the new-chat road (clearConvo) is not loaded, so no copy could be kept — nothing was cleared.'
    const r = await window.clearConvo(who)
    if (r && r.ok === false) return 'unload: ' + r.why
    const files = Object.keys(window.SANDBOX || {}).length
    return `unload: ${had} turn(s) cleared from ${who}'s context. The sandbox is untouched — ${files} file(s) still there. Tell the human what survived, not just what went.`
  },
})





window.makeTool({
  id: 'map', card: 'monaco', part: 'look', klass: 'read', readback: sbCount,
  blurb: 'show the jenga tower — what calls what, up to the driver and down to the skin. names what\'s MISSING. read before you rename.',
  clue:
`show the dependency map of the sandbox — the jenga tower. every file is a block; every arrow is what rests on
what. it's built automatically as you read and write, so it's always current. use it to TRACE a line back to
the driver (index/.app) or down to a 150-line skin, to see who a file is CALLED-BY before you rename it, and
to find files that are referenced but NOT in the sandbox (ask the user for those).
template: { "tool": "map" }                 ← the whole tower + the missing list
   or:     { "tool": "map", "filename": "clock.js" }   ← one file's neighborhood + trace
edge: nothing wired yet → it just lists the files. a ⚠ MISSING file → stop and ASK for it, don't guess.`,
  strike: (call, ctx) => {
    if (!window.OZ_MAP) return `map: the tower isn't loaded.`
    window.OZ_MAP.ensure()
    if (call.filename) { if (!ctx.sb(call.filename)) return `map: "${call.filename}" isn't in the sandbox.`; return window.OZ_MAP.line(call.filename) }
    return window.OZ_MAP.tower()
  },
})














try { (window.OZ_CARD_PARTS = window.OZ_CARD_PARTS || {}).monaco = ['edit', 'files', 'box', 'build', 'look', 'review'] } catch (_) {}
try { (window.OZ_CARD_PARTS = window.OZ_CARD_PARTS || {}).run = ['run', 'review'] } catch (_) {}
window.OZ_PART_WORDS = Object.assign(window.OZ_PART_WORDS || {}, {   
  edit: 'change the open file', files: 'open, read and write files', run: 'run the tests and read the output', box: "Box Bot: drafts the human lands with ＋",    
  build: 'build code from picks', look: 'find where things are', review: 'review the code', preview: 'the preview of a page', desk: 'the desk: cards, docking, zoom, help', chart: "a bot's own settings" })






const SQ_PAIR_CAP = 6000
function sqPairAnswer(r, call, say) {
  const code = String(r.code || '')
  
  
  
  
  try { if (window.OZ_OUTCOMES) window.OZ_OUTCOMES.put({ kind: 'draft', bot: window.OZ_ACTOR || '', typist: r.typed || '', file: r.file || '', ask: String(call.ask || call.prompt || '').slice(0, 1500), files: r.read || [], aim: call.at == null ? '' : String(call.at), lands: r.lands || '', round: r.round || 0, reaimed: !!r.reaimed, trial: r.trial ? (r.trial.tried ? { compiles: r.trial.compiles, added: r.trial.added.length, fixed: r.trial.fixed, stayed: r.trial.stayed, tests: r.trial.tests ? { passed: r.trial.tests.passed, failed: r.trial.tests.failed } : null } : { tried: false, why: r.trial.why }) : null, chars: code.length, code: code.slice(0, SQ_PAIR_CAP) }) } catch (_) {}
  
  const shown = (r.asLands && r.asLands.text) ? r.asLands.text : code.slice(0, SQ_PAIR_CAP)
  const shownAs = (r.asLands && r.asLands.text) ? 'exactly as ⤵ will put it in (its indent included)' + (r.asLands.imports.length ? '; its import line' + (r.asLands.imports.length === 1 ? '' : 's') + ' (' + r.asLands.imports.join(' ') + ') go up with the file\'s imports' : '') : 'whole'
  const tried = r.trial ? (r.trial.tried ? r.trial.words : 'NOT TRIED: ' + r.trial.why + '.') : ''   
  if (r.reaimed) return `moved the draft in the box — it now ${r.lands}. nothing was retyped.${tried ? '\n' + tried : ''}\nthe draft, ${shownAs}:\n\`\`\`\n${shown.slice(0, SQ_PAIR_CAP)}\n\`\`\``
  if (!code) return say.none
  const bits = [say.head + (r.file ? ' for ' + r.file : '') + (r.typed ? ', typed by ' + r.typed : '') + (r.round > 1 ? ' (round ' + r.round + ' of this file\'s thread)' : '') + '.']
  if (r.lands) bits.push('⤵ will put it: ' + r.lands + '.')
  if (r.aimWhy) bits.push('⚠ the `at` you gave did not hold (' + r.aimWhy + '), so ⤵ will guess the place.')
  
  if (r.read && r.read.length) bits.push('it read first: ' + r.read.join(' · ') + (r.handed && r.handed.length ? ' (' + (r.handed.length === r.read.length ? 'handed over from what you read this turn' : r.handed.join(' · ') + ' handed over from what you read this turn') + ')' : '') + '.')
  if (r.missing && r.missing.length) bits.push('⚠ not found, so not read: ' + r.missing.join(' · ') + '.')
  return bits.join(' ') + (tried ? '\n' + tried : '') + `\nthe draft, ${shownAs}${code.length > SQ_PAIR_CAP ? ' (cut at ' + SQ_PAIR_CAP + ' characters)' : ''}:\n\`\`\`\n${shown.slice(0, SQ_PAIR_CAP)}\n\`\`\``
}

const SQ_PAIR_NEXT = 'CHECK the draft above. FIRST the verdict (TRIED IT for Java: compiled and tested in a copy · CHECKED IT and RAN IT for a page: parsed, tags counted, then opened offline where nobody sees it and its console read): a ✗ is not an opinion — call it again with its own words and only what to change. THEN against the ask and the files: does it do what was asked, with the names those files really use, and will ⤵ put it in the right place? Right → tell the human in one line that it is in the box and where ⤵ puts it. Wrong → call it again with an ask that says ONLY what to change (the box keeps its thread). Right code, wrong place → call it again with `at` and no ask: that moves it without retyping.'
const SQ_PAIR_ARGS = `- files: optional. the OTHER files the typist should read first, as sandbox names (["JAVA_LABS/src/labCollection/Couch.java"]). the open file is always read, and so is every file YOU read with read_file earlier this turn: name a file here only when you have not read it.
- at: optional. where the draft goes: "15" = replaces line 15 · "41-44" = replaces lines 41 to 44 · "above 15" or "below 15" = NEW lines, nothing replaced · any other text = the exact piece of the file it replaces, a whole line (unique, case-sensitive). left out, ⤵ guesses the place.
- file: optional. the file to draft for (a sandbox name); left out = the file the human was on when they asked (a read_file of yours does not change that). it is opened first when it is not showing.
- steps: optional, for a page (.html · .css · .js). what to PRESS or TYPE once the page is open with the draft in, in order, in preview_do's words: [{ "op": "click", "target": "Add mug" }, { "op": "type", "target": "name", "value": "Red" }]. the verdict says what each one did. give them when the draft is about what a button or a field DOES.`






window.makeTool({
  
  id: 'squiggy_task', card: 'monaco', part: 'box', klass: 'stage', readback: fileBack,
  blurb: 'hand Squiggy a coding task in english — HE types it (his own model, can run local) into his 💬 box; the human reviews, tweaks in chat, and inserts with ＋. You aim, he types, they approve. You never write the file.',
  clue:
`hand Squiggy a coding task — he does the TYPING (his own model, maybe local), you do the AIMING.
his draft lands in his 💬 box next to the editor; the human tweaks it in chat and inserts it with ＋.
template: { "tool": "squiggy_task", "ask": "write a debounce helper and use it on the resize handler" }
template: { "tool": "squiggy_task", "ask": "fill in printCouches like Warmup's print", "files": ["JAVA_LABS/src/labCollection/Couch.java"], "at": "41-44" }
- ask: the task in plain english, aimed at the OPEN file (name a function/section if you mean one). required, unless you give only \`at\` to move the draft already in the box.
${SQ_PAIR_ARGS}
- follow-ups are cheap: another squiggy_task refines the same box ("add the missing !").
edge: monaco closed → it opens itself. squiggy asleep → he ascends. read_file first if you need to aim precisely.
you never write the file with this — the human's ＋ is the only insert. that's the deal.`,
  next: SQ_PAIR_NEXT,   
  strike: async call => {
    const ask = String(call.ask || call.prompt || '').trim()
    
    if (!ask && (call.at == null || call.at === '')) return 'what should Squiggy make? { "tool": "squiggy_task", "ask": "…" } — or { "at": "15" } alone to move the draft already in the box.'
    try { if (window.toggleCard) window.toggleCard('monaco', true) } catch (_) {}
    for (let i = 0; i < 10 && !window.SQUIGGY_ASK; i++) await new Promise(r => setTimeout(r, 300))
    if (!window.SQUIGGY_ASK) return 'squiggy isn\'t on deck (monaco still loading) — try again in a beat.'
    
    
    const r = await window.SQUIGGY_ASK(ask, { files: call.files, at: call.at, file: call.file || (window.__OZ_TURN_FILE || {})[window.OZ_ACTOR || ''] || '', steps: call.steps, also: (window.__OZ_TURN_READS || {})[window.OZ_ACTOR || ''] || [] })   
    if (!r || !r.ok) return 'squiggy passed: ' + ((r && r.why) || 'no answer')
    
    
    return sqPairAnswer(r, call, { head: 'squiggy typed it into his 💬 box', none: 'squiggy answered in chat without a code block — check his box, or sharpen the ask.' })
  },
})




function sqBack() { try { const S = window.SQUIGGY_SKILLS; if (!S) return 'squiggy is not on deck (monaco still loading)'; const st = S.state(); return `squiggy · level ${st.level} · draft ${st.draft} chars · ${st.file || 'no file'}${st.fixOpen ? ' · fix open' : ''}${st.teachOpen ? ' · teach open' : ''}${st.sweep ? ' · sweep running' : ''}` } catch (_) { return 'could not re-read squiggy' } }
async function sqDeck() { try { if (window.toggleCard) window.toggleCard('monaco', true) } catch (_) {} for (let i = 0; i < 10 && !window.SQUIGGY_SKILLS; i++) await new Promise(r => setTimeout(r, 300)); return window.SQUIGGY_SKILLS || null }
window.makeTool({
  
  id: 'sq_draft', card: 'monaco', part: 'box', button: 'sqbox', klass: 'stage', readback: sqBack,
  blurb: 'draft the next code for the open file — with an ask ("write a debounce helper") or none (the short next thing from the cursor). lands in your box beside the editor; the human inserts with ＋.',
  clue:
`draft code for the OPEN file. it lands in your box next to the editor — never in the file; the human's ＋ does that.
template: { "tool": "sq_draft", "ask": "write a debounce helper and use it on the resize handler" }
template: { "tool": "sq_draft", "ask": "fill in printCouches like Warmup's print", "files": ["JAVA_LABS/src/labCollection/Couch.java"], "at": "41-44" }
template: { "tool": "sq_draft", "ask": "make the Add mug button append a card", "file": "site/app.js", "at": "TODO wire the button", "steps": [{ "op": "click", "target": "Add mug" }] }
- ask: the task in plain english, aimed at the open file (name a function/section if you mean one). optional: omit it for the SHORT next thing from the cursor, or give only \`at\` to move the draft already in the box.
${SQ_PAIR_ARGS}
- a follow-up sq_draft refines the same box ("add the missing !").
edge: monaco closed → it opens itself. no file open → say so. read_file first if you need to aim precisely.`,
  next: SQ_PAIR_NEXT,   
  strike: async call => { const S = await sqDeck(); if (!S) return 'squiggy isn\'t on deck (monaco still loading) — try again in a beat.'
    
    
    const r = await S.draft(String(call.ask || call.prompt || '').trim(), { files: call.files, at: call.at, file: call.file || (window.__OZ_TURN_FILE || {})[window.OZ_ACTOR || ''] || '', steps: call.steps, also: (window.__OZ_TURN_READS || {})[window.OZ_ACTOR || ''] || [] })   
    if (!r || !r.ok) return 'squiggy passed: ' + ((r && r.why) || 'no answer')
    
    return sqPairAnswer(r, call, { head: 'drafted into the box — the human inserts with ＋', none: 'nothing worth adding from here (NONE) — sharpen the ask or move the cursor.' }) },
})





function fleetBack() { try { const F = window.SQ_FLEET; if (!F) return 'the fleet is not on deck (monaco still loading)'; const n = F.staged().length; return 'fleet: ' + n + ' staged draft' + (n === 1 ? '' : 's') + ' waiting for the human\u2019s green' } catch (_) { return 'could not re-read the fleet' } }
window.makeTool({
  
  id: 'box_jobs', card: 'monaco', part: 'box', klass: 'stage', readback: fleetBack, gate: 'oz_fleet_on',
  args: { type: 'object', required: ['jobs'], properties: {
    jobs: { type: 'array', description: '1 to 8 jobs, one assistant each', items: { type: 'object', required: ['file', 'ask'], properties: {
      file: { type: 'string', description: 'the file to draft for: its sandbox path (it need not be open)' },
      ask: { type: 'string', description: 'what to write, in plain english' },
      at: { type: 'string', description: 'optional: where it goes: a line ("12"), lines ("41-44"), "above 12", or exact text from the line' },
      files: { type: 'array', items: { type: 'string' }, description: 'optional: other files the assistant must read' },
      after: { type: 'string', description: 'optional: the file of an EARLIER job in this list that this one needs (it waits, sees that draft, and is compiled with it)' } } } } } },
  blurb: 'hand several coding jobs to assistants AT ONCE, one assistant a job (any files, open or not). Each draft is compiled and STAGED for the human\u2019s green; you get one line a job back, not the code.',
  clue:
`hand out coding jobs to assistants, all in one call. Each assistant drafts ONE job for ONE file, compiles it off the screen, and stages it.
template: { "tool": "box_jobs", "jobs": [ { "file": "JAVA_LABS/src/parking/Parking.java", "ask": "add the hours field and its getter", "at": "TODO fields" }, { "file": "JAVA_LABS/src/parking/ParkingApp.java", "ask": "print each lot's total", "files": ["JAVA_LABS/src/parking/Parking.java"] } ] }
- jobs: required. 1 to 8. each: file (required) · ask (required) · at (optional) · files (optional: what else it must read).
- two jobs on the same file run one after the other; different files run together, three at a time.
- after (optional, 10 Dec): a job that NEEDS another job's draft (it calls a method that job adds) says "after": "<that job's file>". It waits for it,
  is shown that draft, and is compiled with it in. Name only a job that comes EARLIER in the list.
- what comes back: one line a job: #n · who · file · compiles or not · strikes · where it lands. The code is NOT sent back to you: it waits, staged, for the human's green.
- three strikes and an assistant is out (a draft that does not compile is a strike; it is sent back once with javac's words).
edge: a file the sandbox does not have → that job says so, the others still run. Nothing is written to any file.`,
  strike: async call => { const S = await sqDeck(); if (!S || !window.SQ_FLEET) return 'the fleet is not on deck (monaco still loading) — try again in a beat.'
    
    try { if (localStorage.getItem('oz_fleet_on') === '0') return 'the fleet is OFF (Box Bot\u2019s gear → 🚀 fleet). Use sq_draft, one file at a time.' } catch (_) {}
    let jobs = call.jobs; if (typeof jobs === 'string') { try { jobs = JSON.parse(jobs) } catch (_) {} }
    if (!Array.isArray(jobs) || !jobs.length) return 'give the jobs: { "tool": "box_jobs", "jobs": [ { "file": "…", "ask": "…" } ] }'
    const r = await window.SQ_FLEET.run(jobs.slice(0, 8), null, window.OZ_ACTOR || 'squiggy')
    return r.text + (jobs.length > 8 ? '\n(only the first 8 jobs ran; hand the rest in a second call)' : '') },
})
window.makeTool({
  id: 'sq_fix', card: 'monaco', part: 'box', button: 'squiggy', klass: 'write', readback: sqBack,
  blurb: 'open the fix workspace on the open file — a chat + a second editor where fixes are spliced in, ⌘Z-able. hand it the problems if you have them.',
  clue:
`open the FIX workspace beside the editor. with a "problems" text it also starts the repair turn.
template: { "tool": "sq_fix", "problems": "L12: x is not defined\\nruntime: TypeError …" }
- problems: optional. what went wrong, one per line. omit it to just open the workspace.
edge: the workspace's apply is the human's press; you never write the file with this.`,
  strike: async call => { const S = await sqDeck(); if (!S) return 'squiggy isn\'t on deck (monaco still loading) — try again in a beat.'
    const r = S.fix(String(call.problems || call.text || '').trim()); return r.ok ? 'the fix workspace is open' + (call.problems ? ' and working the problems you handed it' : '') + ' — the human applies from there.' : 'could not open fix: ' + r.why },
})
window.makeTool({
  id: 'sq_teach', card: 'monaco', part: 'box', button: 'squiggy', klass: 'read', readback: sqBack,
  blurb: 'open the teach window on the open file — voices, slides, scratch and practice, one rung at a time.',
  clue: `open the TEACH window beside the editor (scratch · slides · practice) for the open file.\ntemplate: { "tool": "sq_teach" }\n- no params.\nedge: monaco closed → it opens itself.`,
  strike: async () => { const S = await sqDeck(); if (!S) return 'squiggy isn\'t on deck (monaco still loading) — try again in a beat.'; const r = S.teach(); return r.ok ? 'the teach window is open beside the editor.' : 'could not open teach: ' + r.why },
})
window.makeTool({
  id: 'sq_check', card: 'run', part: 'review', klass: 'write', readback: sqBack,   
  
  
  
  blurb: 'REVIEW the code against the house rules: the sweep down the ladder (parse · verified · claimed · taste), the list saved to the sandbox, then walked one finding at a time. press again for the next finding. ("where am I, what is next" is check_my_work.)',
  clue:
`run CHECK WORK on the open file (or the width the context ▾ is set to). first press = the sweep; while a list stands, each press = the next finding.
template: { "tool": "sq_check" }
- no params. the list is written to sweeps/ in the sandbox before a token is spent; findings narrate in squiggy's log.
edge: nothing to check → it says so. a running sweep → it reports running.`,
  strike: async () => { const S = await sqDeck(); if (!S) return 'squiggy isn\'t on deck (monaco still loading) — try again in a beat.'; const r = S.check(); return r.ok ? 'checking — read the findings in squiggy\'s log; call again for the next one.' : 'could not check: ' + r.why },
})
window.makeTool({
  id: 'sq_better', card: 'monaco', part: 'review', klass: 'write', readback: sqBack,
  blurb: 'make better — rung 4, the crowd: what humans gripe about, love and keep asking for around this kind of file. only after a clean sweep.',
  clue: `run MAKE BETTER (the crowd, via web search) on the open file. locked until sq_check comes back clean.\ntemplate: { "tool": "sq_better" }\n- no params.\nedge: locked → it says so; run sq_check first.`,
  strike: async () => { const S = await sqDeck(); if (!S) return 'squiggy isn\'t on deck (monaco still loading) — try again in a beat.'; const r = S.better(); return r.ok ? 'make better is running — read squiggy\'s log.' : r.why },
})
window.makeTool({
  id: 'sq_level', card: 'monaco', part: 'box', button: 'squiggy', klass: 'read', readback: sqBack,
  blurb: "set the editor's squiggy level: off · lint (Monaco's diagnostics) · auto (Monaco's autocomplete) · gofai (the house rules + the GOFAI box).",
  clue: `set the card's level.\ntemplate: { "tool": "sq_level", "level": "gofai" }\n- level: "off" | "lint" | "auto" | "gofai". required.`,   
  strike: async call => { const S = await sqDeck(); if (!S) return 'squiggy isn\'t on deck (monaco still loading) — try again in a beat.'; const r = S.level(String(call.level || '').trim()); return r.ok ? 'level: ' + r.level : r.why },
})









async function jtDeck() { try { if (window.toggleCard) window.toggleCard('monaco', true) } catch (_) {} for (let i = 0; i < 10 && !(window.MC_JTEST && window.MC_JTEST.run); i++) await new Promise(r => setTimeout(r, 300)); return (window.MC_JTEST && window.MC_JTEST.run) ? window.MC_JTEST : null }
function jtBack() { try { const J = window.MC_JTEST; if (!J || !J.bar) return 'the JUnit box is not on deck (monaco still loading)'; return 'JUnit box · ' + (J.bar() || 'no run yet') } catch (_) { return 'could not re-read the JUnit box' } }
function conBack() { try { const C = window.MC_CONSOLE; if (!C) return 'the console is not on deck (monaco still loading)'; const r = C.read({ max: 200 }); return 'console · ' + r.chars + ' chars · run light ' + r.state + (r.running ? ' · a program is running' : '') + (r.file ? ' · ' + r.file : '') } catch (_) { return 'could not re-read the console' } }
window.makeTool({
  id: 'run_tests', card: 'run', part: 'run', button: 'jtest', klass: 'write', readback: jtBack,   
  
  blurb: 'run the JUnit tests of the open Java project, the human\'s 🧪: builds half-finished code the way Eclipse does, then hands back Runs · Errors · Failures and, for each red test, the first difference in words with theirs and yours.',
  clue:
`run every @Test class of the Java project the open file belongs to. the JUnit box opens beside the editor and fills; you get the same facts back as text.
template: { "tool": "run_tests" }
- file: optional. a sandbox file of the project ("DemoWrapperClass.java") to put on screen first, when the open file is not .java.
- scope: optional. "file" = the test for the file on screen (the default, Eclipse's Run As on a file) · "package" · "project" (every lab in it).
- a FAILURE is an assertEquals that did not match: the line under it says where theirs and yours first differ (␣ is a blank).
- an ERROR is anything else: a method not written yet, or one javac refused; the "built half finished" lines name those.
edge: javac refuses the whole build → you get its lines instead of results. no @Test class → it says so. this changes no file.`,
  strike: async call => { const J = await jtDeck(); if (!J) return 'monaco isn\'t on deck (still loading) — try again in a beat.'
    const r = await J.run(call || {}); return r.text },
})
window.makeTool({
  id: 'read_console', card: 'run', part: 'run', button: 'devtools', klass: 'read', readback: conBack,   
  
  blurb: 'read what Monaco\'s console says right now: the last run\'s output, javac\'s errors, a running program\'s prints. the tail when it is long.',
  clue:
`read the console pane beside the editor, as it stands. nothing runs and nothing opens.
template: { "tool": "read_console" }
- max: optional, how many characters of the TAIL to hand back (4000; up to 12000).
edge: empty → nobody has run anything since it was cleared; say so, or run_tests for a Java project. a program still running → it says so; its next line of input is the human's.`,
  strike: async call => { for (let i = 0; i < 10 && !window.MC_CONSOLE; i++) { try { if (!i && window.toggleCard) window.toggleCard('monaco', true) } catch (_) {} await new Promise(r => setTimeout(r, 300)) }
    const C = window.MC_CONSOLE; if (!C) return 'monaco isn\'t on deck (still loading) — try again in a beat.'
    const r = C.read(call || {})
    if (!r.text.trim()) return 'the console is empty' + (r.file ? ' (' + r.file + ' is on screen)' : '') + ' — nothing has run since it was cleared.'
    return 'console' + (r.file ? ' · ' + r.file + ' on screen' : '') + ' · run light ' + r.state + (r.running ? ' · a program is still running' : '') + (r.cut ? ' · the last ' + r.text.length + ' of ' + r.chars + ' chars' : '') + ':\n' + r.text },
})







async function ckDeck() { try { if (window.toggleCard) window.toggleCard('monaco', true) } catch (_) {} for (let i = 0; i < 10 && !(window.SQUIGGY_SKILLS && window.SQUIGGY_SKILLS.mywork); i++) await new Promise(r => setTimeout(r, 300)); return (window.SQUIGGY_SKILLS && window.SQUIGGY_SKILLS.mywork) ? window.SQUIGGY_SKILLS : null }
function ckBack() { try { const S = window.SQUIGGY_SKILLS; if (!S || !S.myworkBar) return 'the check list is not on deck (monaco still loading)'; return 'check list · ' + (S.myworkBar() || 'not showing') } catch (_) { return 'could not re-read the check list' } }
window.makeTool({
  id: 'check_my_work', card: 'run', part: 'run', button: 'check', klass: 'write', readback: ckBack,   
  
  blurb: 'check my work on the open file — WHERE AM I, WHAT IS NEXT: runs the tests (Java), groups the reds by method, counts what is still marked unwritten, and hands back five things or fewer. the human\'s ✓ button.',
  clue:
`find where the human is in the open file and what comes next. the list also lands in your box beside the editor, each row with where · hint · draft for THEM to press.
template: { "tool": "check_my_work" }
- no params. Java: the project's tests run first (the JUnit box opens), only the open file's package counts.
- [fix] = written and wrong (javac, a brace, a red test). [next] = not written yet (a starter mark such as "// yours: step 5").
- then ASK, do not do: offer the first row as one question ("do you want to fix … ?"). write code only when they say yes, and then with sq_draft.
edge: not a code review — for the house rules use sq_check. nothing red and nothing marked → say so; do not invent work.`,
  strike: async () => { const S = await ckDeck(); if (!S) return 'monaco isn\'t on deck (still loading) — try again in a beat.'
    const r = await S.mywork({ facts: true }); return r && r.ok ? r.text : 'could not check: ' + ((r && r.why) || 'no answer') },
})

















const SL_SESSION = (() => { const d = new Date(), p = n => String(n).padStart(2, '0'); return 'port/second-look-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '.jsonl' })()
const _slLines = []
let _slLast = null
const SL_RUBRIC = 'Is anything in this work WRONG: a fact, a step, a name, a spelling, a missing piece, a thing that will not compile or run, or anything that does not do what it says it does?'
const SL_LAWS = [
  'Each finding names a SPOT in the work: "line N" (the numbers printed on the left) or a few words copied from the work exactly as written.',
  'Each finding says WHAT is wrong and WHY, in a sentence. Never only "incorrect" or "wrong".',
  'Report only what is wrong against the rubric. Do not praise, do not restate the work, do not suggest style you merely prefer.',
  'Never rewrite the work and never write code for it. Say what is wrong and where; the maker fixes it.',
  'At most seven findings, the worst first. Nothing wrong: say so with an empty list.',
]
function slRecord(row, txt) {
  try {
    _slLines.push(JSON.stringify(Object.assign({ at: new Date().toISOString() }, row)))
    const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__); if (!c || !c.invoke) return
    c.invoke('sandbox_write', { name: 'port/last-second-look.txt', content: 'THE SECOND LOOK — the last one (shell/tools.js second_look). The history: ' + SL_SESSION + '\n' + txt })
    c.invoke('sandbox_write', { name: SL_SESSION, content: _slLines.join('\n') + '\n' })
  } catch (_) {}
}
function slJSON(s) { s = String(s || ''); const a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a < 0 || b <= a) return null; try { return JSON.parse(s.slice(a, b + 1)) } catch (_) { return null } }
function slBack() { return _slLast ? 'second look · ' + _slLast.checker + ' (asker on ' + (_slLast.asker || 'unknown') + ') · ' + _slLast.kept + ' kept · ' + _slLast.dropped + ' dropped · logged to ' + SL_SESSION : 'no second look yet' }
window.makeTool({
  id: 'second_look', card: null, part: '', klass: 'read', readback: slBack,
  need: 'optional: file, lines, text, rubric, for',
  blurb: 'a SECOND LOOK at work, by a DIFFERENT model than yours: hand it the work by reference (a file and its lines, or the words) and a rubric; it answers with findings, each at a spot with why. never edits.',
  clue:
`ask a different model to check work against a rubric. it answers with FINDINGS (spot · what · why), never a rewrite, and says which model looked.
template: { "tool": "second_look", "file": "JAVA_LABS/src/labCollection/Couch.java", "lines": "12-40", "rubric": "does it compile, does getName do what the brief says" }
template: { "tool": "second_look", "text": "the plan, pasted here", "rubric": "does every step serve the brief" }
- file: optional. a sandbox file: the work, by reference (preferred: never retell it).
- lines: optional. with file, the lines to look at, "12-40". left out = the whole file.
- text: optional. the work as words, when it is in no file.
- rubric: optional. what to check it against: their brief, a RUBRIC.md, a style. left out = a RUBRIC.md beside the file, else "is anything wrong".
- for: whose work it is (a bot id, "squiggy"), when it is not yours. ALWAYS name the maker: the look runs on a model neither of you is on.
edge: no other model here than yours → it says so and checks nothing. a finding the checker could not place in the work is dropped and named. it changes nothing: you fix, or hand the findings on.`,
  strike: async call => {
    
    const maker = String(call.for || '').trim(), caller = String(window.OZ_ACTOR || '').trim(), asker = maker || caller
    const file = String(call.file || '').trim(), fromText = call.text != null && String(call.text).trim()
    let work = '', first = 1, where = ''
    if (file) {
      const v = (window.SANDBOX || {})[file]
      if (!v) return 'second_look: no file ' + file + ' in the sandbox: check the path (where), or pass the words as text.'
      if (typeof v.data !== 'string' || /^data:/.test(v.data)) return 'second_look: ' + file + ' is not text.'
      let all = v.data.split('\n'), last = all.length
      const m = /^\s*(\d+)\s*(?:-|–|to)\s*(\d+)\s*$/.exec(String(call.lines || ''))
      if (m) { first = Math.max(1, +m[1]); last = Math.min(all.length, +m[2]); if (last < first) return 'second_look: lines ' + call.lines + ' are not in ' + file + ' (it has ' + all.length + ').' }
      work = all.slice(first - 1, last).join('\n'); where = file + (m ? ' lines ' + first + '-' + last : '')
    } else if (fromText) { work = String(call.text); where = 'the words handed over' }
    else return 'second_look: nothing to look at. give file (and lines), or text.'
    if (!work.trim()) return 'second_look: ' + where + ' is empty.'
    let rubric = String(call.rubric || '').trim(), rubricFrom = 'given'
    if (!rubric && file) { const dir = file.includes('/') ? file.slice(0, file.lastIndexOf('/') + 1) : ''; const r = (window.SANDBOX || {})[dir + 'RUBRIC.md']; if (r && typeof r.data === 'string') { rubric = r.data.slice(0, 6000); rubricFrom = dir + 'RUBRIC.md' } }
    if (!rubric) { rubric = SL_RUBRIC; rubricFrom = 'the default' }
    
    const W = window.ozOtherWeights ? window.ozOtherWeights([maker, caller].filter((x, i, a) => x && x !== 'port' && a.indexOf(x) === i)) : null
    const askerModel = W && W.on && W.on.length ? [...new Set(W.on.map(o => o.model))].join(' · ') : ''
    if (!W || !W.pick) return 'second_look: no OTHER weights here: every model this Mac can call is the one ' + (asker || 'you') + ' ' + (askerModel ? 'is on (' + askerModel + ')' : 'is on') + '. A model is blind to its own slips, so nothing was checked. A second key (or yocal running) fixes this.'
    const lines = work.split('\n'), N = lines.length, num = lines.map((l, i) => String(first + i).padStart(4) + '  ' + l).join('\n')
    const ask = 'THE WORK (' + where + '), each line numbered on the left:\n' + num + '\n\nTHE RUBRIC (' + rubricFrom + '):\n' + rubric
      + '\n\nTHE LAWS, checked by the tool after you answer (a finding that breaks one is dropped):\n' + SL_LAWS.map(l => '· ' + l).join('\n')
      + '\n\nAnswer with ONE JSON object and nothing else:\n{ "findings": [ { "spot": "line 12", "what": "what is wrong", "why": "why it is wrong, against the rubric" } ] }'
    
    const look = m => window.engineRaw({ agentId: 'second_look', bare: true, slim: true, model: m, tag: 'second_look', tool: 'second_look', messages: [{ role: 'user', content: (OZ_HELPER_SYS_SL()) + '\n\n' + ask }] })
    let r = await look(W.pick.model)
    
    
    
    if (r && r.error && (W.pick.id === 'local' || W.pick.id === 'ollama')) {
      try { if (window.OZ_LOCAL && window.OZ_LOCAL.down) window.OZ_LOCAL.down() } catch (_) {}
      const W2 = window.ozOtherWeights([maker, caller].filter((x, i, a) => x && x !== 'port' && a.indexOf(x) === i))
      if (W2 && W2.pick && W2.pick.model !== W.pick.model) { W.pick = W2.pick; r = await look(W.pick.model) }
      
      else if (r) r.error += ' (and no other weights with a key: a second key' + (window.ozLocalOff === true ? '' : ', or yocal running') + ', fixes this)'
    }
    
    if (!r || r.error) { slRecord({ kind: 'second_look', asker, asker_model: askerModel, checker: W.pick.model, where, rubric_from: rubricFrom, ok: false, error: String((r && r.error) || 'no answer').slice(0, 600) }, 'checker: ' + W.pick.model + '\nFAILED: ' + ((r && r.error) || 'no answer'))
      return '✗ second_look FAILED on ' + W.pick.model + ' — ' + ((r && r.error) || 'no answer') + '. nothing was checked.' }
    const o = slJSON(r.text), raw = Array.isArray(o && o.findings) ? o.findings : null
    if (!raw) { slRecord({ kind: 'second_look', asker, asker_model: askerModel, checker: W.pick.model, where, rubric_from: rubricFrom, ok: false, raw: String(r.text || '').slice(0, 4000) }, 'checker: ' + W.pick.model + '\nthe answer was not the JSON asked for:\n' + r.text)
      return '✗ second_look: ' + W.pick.model + ' did not answer in the shape asked for, so nothing is reported as a finding. Its words, as said:\n' + String(r.text || '').slice(0, 1500) }
    const norm = s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase(), hay = norm(work)
    const kept = [], dropped = []
    raw.slice(0, 12).forEach((f, i) => {
      const spot = String((f && f.spot) || '').trim(), what = String((f && f.what) || '').trim(), why = String((f && f.why) || '').trim()
      const ln = /^(?:lines?\s*)?(\d+)(?:\s*(?:-|–)\s*(\d+))?$/i.exec(spot)
      const placed = ln ? (+ln[1] >= first && +ln[1] < first + N) : (spot.length >= 4 && hay.includes(norm(spot.replace(/^["'“]|["'”]$/g, ''))))
      const why_ok = why.split(/\s+/).length >= 4 && !/^(incorrect|wrong|bad|error)\.?$/i.test(why)
      if (!spot || !what || !placed) dropped.push('#' + (i + 1) + ': its spot "' + spot.slice(0, 60) + '" is not in the work')
      else if (!why_ok) dropped.push('#' + (i + 1) + ' (' + spot + '): no real why')
      else if (kept.length < 7) kept.push({ spot, what, why })
    })
    _slLast = { checker: W.pick.model, asker: askerModel, kept: kept.length, dropped: dropped.length }
    const head = 'second look by ' + W.pick.model + (askerModel ? ' (not ' + askerModel + ': ' + [maker && 'the maker ' + maker, caller && caller !== maker && caller !== 'port' && 'the asker ' + caller].filter(Boolean).join(', ') + ' ' + (W.on.length > 1 ? 'are' : 'is') + ' on that)' : '') + ' · ' + where + ' · rubric: ' + rubricFrom + (maker ? '' : ' · ⚠ no maker named (for): only the asker\'s model was avoided')
    const body = kept.length ? kept.map((f, i) => (i + 1) + '. ' + f.spot + ' — ' + f.what + '\n   why: ' + f.why).join('\n') : 'nothing found wrong against the rubric.'
    const out = head + '\n' + body + (dropped.length ? '\n(dropped, the laws: ' + dropped.join(' · ') + ')' : '') + '\nthese are findings, not fixes: the maker decides and fixes.'
    slRecord({ kind: 'second_look', asker, asker_model: askerModel, checker: W.pick.model, checker_provider: W.pick.id, where, rubric_from: rubricFrom, rubric: rubric.slice(0, 2000), work_chars: work.length, kept, dropped, raw: String(r.text || '').slice(0, 4000) }, head + '\n\n' + body + (dropped.length ? '\n\nDROPPED:\n' + dropped.join('\n') : '') + '\n\nTHE RAW ANSWER:\n' + r.text)
    return out
  },
})

function OZ_HELPER_SYS_SL() { return 'You are a neutral checker. No persona, no philosophy, no framing. You were handed someone else\'s work and a rubric: judge only whether the work is right against the rubric.' }














async function cpClip(set) {
  const T = window.__TAURI__, inv = T && (T.invoke || (T.core && T.core.invoke))
  if (inv) { try { return await inv('clip_text', set == null ? {} : { set: String(set) }) } catch (_) {} }
  if (set != null) { try { await navigator.clipboard.writeText(String(set)) } catch (_) {} }   
  try { return { concealed: false, text: await navigator.clipboard.readText() } } catch (_) { return null }
}
function cpLine(id) { return document.querySelector('.agent-bar[data-agent="' + String(id).replace(/"/g, '') + '"] .msg-stream') }
function cpEditor(file) {   
  try { return (window.monaco && window.monaco.editor.getEditors().find(e => e.getModel() && file && e.getModel().uri.path.endsWith('/' + file.split('/').pop()) && e.getDomNode().offsetParent)) || null } catch (_) { return null }
}
let _cpLast = { copied: null, to: '' }
function cpBack() {
  
  const c = _cpLast.copied, line = _cpLast.to ? cpLine(_cpLast.to) : null
  const parts = []
  if (c) parts.push(c.concealed ? 'the clipboard holds a secret (concealed): not read' : 'the clipboard holds ' + c.text.length + ' chars' + (c.text ? ', first line: "' + c.text.split('\n')[0].slice(0, 80) + '"' : '') + (c.want != null ? (c.text === c.want ? ' · the same as what was copied ✓' : ' · NOT what was copied ✗') : ''))
  if (_cpLast.to && _cpLast.to !== 'me') parts.push(line ? _cpLast.to + "'s line holds " + (line.innerText || '').length + ' chars (unsent: the human sends it)' : 'no input line for ' + _cpLast.to + ' on screen')
  return parts.join(' · ') || 'nothing copied or pasted'
}
window.makeTool({
  id: 'copy_paste', card: 'run', part: 'run', klass: 'write', readback: cpBack,   
  
  
  blurb: 'copy and paste, the way the human does: put the file on screen (all of it), the selection, the console or any words on the clipboard, and/or paste the clipboard into another bot\'s input line (or read back what the human copied).',
  clue:
`select all → copy → paste to a bot. copy, to, or both in one call.
template: { "tool": "copy_paste", "copy": "file", "to": "tutor" }
template: { "tool": "copy_paste", "copy": "JAVA_LABS/src/labCollection/Couch.java" }
template: { "tool": "copy_paste", "copy": "text", "text": "out.printf(\\"%2d * %d%n\\", a, b);" }
template: { "tool": "copy_paste", "to": "me" }
- copy: optional. "file" = the whole file on screen · "selection" = what is selected in it · "console" = the console's output · a sandbox path = that file's whole text · "text" = the words in text.
- text: optional. the words to copy, only with copy "text".
- to: optional. a bot's id ("tutor", "sakha") = paste into that bot's input line; the human reads it and presses send (you never send it) · "me" = give me what is on the clipboard now (what the human copied).
- ⌘V anywhere on the Mac pastes what you copied.
edge: a secret on the clipboard is never read; say so. a bot with no line on screen → say so, the text stays on the clipboard.`,
  next: 'to pass it on: copy_paste { "to": "<bot id>" } puts it in that bot\'s line for the human to send',
  strike: async call => {
    const what = String(call.copy || '').trim(), to = String(call.to || '').trim().toLowerCase(), said = []
    if (!what && !to) return 'nothing to do: give copy (file · selection · console · a path · text) and/or to (a bot id, or me)'
    _cpLast = { copied: null, to }
    if (what) {
      const file = (window.SQUIGGY_SKILLS && window.SQUIGGY_SKILLS.state && window.SQUIGGY_SKILLS.state().file) || (window.__OZ_TURN_FILE || {})[window.OZ_ACTOR || ''] || ''
      let text = null, from = ''
      if (what === 'text') { text = String(call.text == null ? '' : call.text); from = 'your words' }
      else if (what === 'console') { text = window.MC_CONSOLE ? String(window.MC_CONSOLE.read({ max: 200000 }).text || '') : null; from = 'the console' }
      else if (what === 'file' || what === 'selection') {
        if (!file) return 'no file is on screen: name one (copy: "<path>")'
        const ed = cpEditor(file)
        if (what === 'selection') { const sel = ed && ed.getSelection(); text = sel && !sel.isEmpty() ? ed.getModel().getValueInRange(sel) : null; if (text == null) return 'nothing is selected in ' + file + ': copy "file" takes all of it'; from = 'the selection in ' + file }
        else { text = ed ? ed.getValue() : ((window.SANDBOX || {})[file] || {}).data; from = file + ' (all of it)' }
      } else { const v = (window.SANDBOX || {})[what]; if (!v) return 'no file ' + what + ' in the sandbox: check the path with where'; if (typeof v.data !== 'string' || /^data:/.test(v.data)) return what + ' is not text (a picture or a link): copy its name instead with copy "text"'; const ed = cpEditor(what); text = ed ? ed.getValue() : v.data; from = what }
      if (text == null) return 'could not read ' + (from || what)
      const r = await cpClip(text)
      _cpLast.copied = r ? Object.assign({}, r, { want: text }) : { concealed: false, text: '', want: text }
      if (!r || r.text !== text) return '✗ copy_paste FAILED — the clipboard did not take it (it holds ' + (r ? r.text.length : 0) + ' chars, not ' + text.length + ').'
      said.push('copied ' + from + ' to the clipboard: ' + text.length + ' chars, ' + text.split('\n').length + ' lines')
    }
    if (to) {
      const r = await cpClip()
      if (!r) return said.concat('✗ the clipboard could not be read').join('\n')
      if (!what) _cpLast.copied = r
      if (r.concealed) return said.concat('the clipboard holds a secret (marked concealed): not read, not pasted').join('\n')
      if (to === 'me') return said.concat(r.text ? 'the clipboard holds (' + r.text.length + ' chars):\n' + r.text.slice(0, 20000) + (r.text.length > 20000 ? '\n… (' + (r.text.length - 20000) + ' more chars)' : '') : 'the clipboard is empty').join('\n')
      const line = cpLine(to)
      if (!line) { try { if (window.toggleAgent) window.toggleAgent(to, true) } catch (_) {} }
      const ln = cpLine(to); if (!ln) return said.concat('no input line for "' + to + '" on screen (is that a bot id?): the text stays on the clipboard for ⌘V').join('\n')
      const had = ln.innerText.replace(/\n$/, '')
      
      
      
      
      
      
      
      
      
      
      
      
      const sp = document.createElement('span'); sp.style.whiteSpace = 'pre-wrap'; sp.textContent = (had && !/\s$/.test(had) ? '\n' : '') + r.text
      ln.appendChild(sp)
      try { ln.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' })) } catch (_) {}   
      said.push('pasted ' + r.text.length + ' chars into ' + to + "'s input line" + (had ? ' (after what was already there)' : '') + ': NOT sent; the human reads it and presses send')
    }
    return said.join('\n')
  },
})





function biBack() { try { const P = window.PLAN, S = window.SQUIGGY_SKILLS; if (!P) return 'the Plan card is not loaded'; const s = P.state(); return 'plan · ' + (s.file || 'nothing showing') + ' · ' + s.steps + ' steps' + (s.walk ? ' · building it all, at step ' + s.walk : '') + ' · the box holds ' + ((S && S.state && S.state().draft) || 0) + ' chars' + (s.said ? ' · ' + s.said : '') } catch (_) { return 'could not read the plan' } }
window.makeTool({
  
  id: 'build_it', card: 'monaco', part: 'box', klass: 'stage', readback: biBack,
  blurb: 'build one step of the plan in the Plan card (or the whole plan, a step at a time) as a draft in the box for the open file. the human\'s insert puts it in. the Plan card\'s ▶ build it button.',
  clue:
`turn ONE step of the plan showing in the Plan card into a draft in your box, aimed at the file open in Monaco. the human inserts it.
template: { "tool": "build_it", "step": 4 } · { "tool": "build_it", "step": "all" } · { "tool": "build_it", "step": "the matcher", "plan": "web starters/lotto/lotto-ONE-PAGE.md" }
- required: step · optional: plan, file
- step: the number as the Plan card counts its steps (1 = the first step heading), or words from the step's title, or "all" (every step in order; the walk waits for the human's insert each time, and they can skip or stop).
- plan: a .md or .html in the sandbox to show first, or a build's NAME ("moon base" = plans/moon-base/PLAN.json); omit for the one showing. file: the file the code goes in; omit for the open file.
- when the human NAMES a plan ("the moon base plan"), pass it as plan. a named plan that is not there is said, never swapped for the one showing.
edge: no plan showing → say so and name one. the open file is the plan itself → ask which file the step goes in. you never write the file.
this is THE road for a step of a plan: never write_file a step yourself, the box drafts it and the human's insert puts it in.`,
  strike: async call => {
    const P = window.PLAN; if (!P) return 'the Plan card is not loaded — open it from the bar (📋).'
    
    
    
    
    
    
    
    
    const planList = () => Object.keys(window.SANDBOX || {}).filter(k => /^plans\/[^/]+\/PLAN\.json$/.test(k)).map(k => k.split('/')[1])
    
    
    const planByName = w => { const s = String(w || '').trim(); if (!s) return ''; const SB = window.SANDBOX || {}; if (SB[s]) return s
      
      
      { const mf = /^(?:plans\/)?([^/]+)\/./.exec(s); if (mf && SB['plans/' + mf[1] + '/PLAN.json']) return 'plans/' + mf[1] + '/PLAN.json' }
      const n = planName(s.replace(/\/?(PLAN|BRIEF)\.(json|md)$/i, '').replace(/^plans\//, '')); if (!n) return ''
      if (SB['plans/' + n + '/PLAN.json']) return 'plans/' + n + '/PLAN.json'
      const like = Object.keys(SB).filter(k => /\.(md|html?)$|PLAN\.json$/i.test(k) && !/(BRIEF|CHANGES|README)\.md$/i.test(k) && k.split('/').some(seg => planName(seg.replace(/\.[^.]+$/, '')).startsWith(n)))
      return like.length === 1 ? like[0] : '' }
    if (!call.plan) {
      const said = String((window.__OZ_ASK || {})[window.OZ_ACTOR] || '')
      const m = said.match(/\b(?:the|my|our|a)\s+([a-z0-9][a-z0-9' -]{0,40}?)\s+plan\b/i)
      const named = m && !/^(whole|same|current|next|last|new|old|this|that|first|build|lesson|study|game|full)$/i.test(m[1].trim()) ? m[1].trim() : ''
      if (named) {
        const hit = planByName(named), have = planList()
        if (!hit) return 'no plan named "' + named + '" in the sandbox' + (have.length ? ' (the plans there: ' + have.join(' · ') + ')' : ' (there are no plans yet)') + '. nothing was built: say so to the human, and ask which plan they meant; do NOT build the one showing' + (P.state().file ? ' (' + P.state().file + ')' : '') + '.'
        call = Object.assign({}, call, { plan: hit })
      }
    } else { const hit = planByName(call.plan); if (hit && hit !== call.plan) call = Object.assign({}, call, { plan: hit }) }
    
    
    
    
    
    if (call.plan) {
      const want = String(call.plan).trim(), was = P.state().file, keep = () => was ? ' the Plan card is showing ' + was + ' (' + P.state().steps + ' steps): leave "plan" out to build from it.' : ' name a PLAN.json, a .md or an .html that is in the sandbox.'
      
      
      if (!(window.SANDBOX || {})[want]) { const have = planList(); return 'no such plan in the sandbox: ' + want + (have.length ? ' (the plans there: ' + have.join(' · ') + ')' : '') + '. nothing was built: ask the human which plan they meant; never build the one showing in its place without their word.' }
      if (want !== was) {
        const o = P.open(want); await new Promise(r => setTimeout(r, o && o.opening ? 400 : 60))
        if (!P.state().steps && was) { P.open(was); await new Promise(r => setTimeout(r, 60)); return want + ' has no steps to build (it is not a plan).' + keep() }
      }
    }
    const st = P.state(); if (!st.file) return 'no plan is showing in the Plan card — give one: { "tool": "build_it", "step": 1, "plan": "<a .md in the sandbox>" }'
    
    
    
    
    if (String(call.step || '').trim().toLowerCase() === 'all') {
      const early = await Promise.race([P.buildAll({ file: call.file }), new Promise(r => setTimeout(() => r(null), 700))])
      if (early) return 'could not build it all: ' + (early.ok === false ? early.why : early.said || P.state().said || 'the walk ended at once')
      const s = P.state()
      return s.walk ? 'building it all from ' + st.file + ': step ' + s.walk + ' is drafting into the box; each step waits for the human\'s insert (they can skip or stop in the Plan card).' : 'could not build it all: ' + (s.said || 'the walk did not start')
    }
    const r = await P.build(call.step, { file: call.file })
    return r && r.ok && r.code ? 'step ' + r.step + ' (' + r.title + ') is in the box for ' + r.target + (r.lands ? ', ' + r.lands : '') + '. the human inserts it.' : 'could not build step ' + call.step + ': ' + ((r && r.why) || 'no draft came back')
  },
})





function planName(n) { return String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) }
async function planFolder(dir) { try { if (window.OZ_FS && window.OZ_FS.mkdir) await window.OZ_FS.mkdir(dir) } catch (_) {} }
function planBack() { try { const P = window.PLAN; if (!P) return 'the Plan card is not loaded'; const s = P.state(); return 'plan card · ' + (s.file || 'nothing showing') + (s.kind ? ' (' + s.kind + ')' : '') + ' · ' + s.steps + ' steps' } catch (_) { return 'could not read the plan card' } }
window.makeTool({
  
  id: 'brief_write', card: 'monaco', part: 'box', klass: 'write', readback: planBack,
  
  chain: { tool: 'confer', input: call => ({ agent: 'tutor', brief: 'Please plan this build (write its PLAN.json). The brief:\nbuild name: ' + String(call.name || '').trim() + '\ntheir words: ' + String(call.words || '').trim() + '\nwhat I heard: ' + String(call.heard || '').trim() }) },
  blurb: 'write the brief for a build: the human\'s words beside what you heard, as plans/<name>/BRIEF.md. the first baton, before Tutor plans it.',
  clue:
`when the human's idea is ready to plan, write it down as a brief, then confer with tutor and PASTE the brief into the message, so he can plan it.
template: { "tool": "brief_write", "name": "pill pal", "words": "I want an app that says my pill back and shows what's next", "heard": "a phone page: say a pill, it logs it with the time and reads it back; shows the next one" }
- required: name, words, heard · optional: none
- name: a short name for the build (it becomes the folder plans/<name>/). words: THEIR words, as they said them; never tidy them. heard: what you understood, in plain words, one short paragraph.
edge: the human checks the gap between words and heard, so keep heard honest and short. tutor cannot open files: the file is for the human, the paste is for tutor. you never write code with this.`,
  strike: async call => {
    const n = planName(call.name); if (!n) return 'a brief needs a name, e.g. { "tool": "brief_write", "name": "pill pal", … }'
    if (!String(call.words || '').trim() || !String(call.heard || '').trim()) return 'a brief needs both: "words" (theirs) and "heard" (yours).'
    const dir = 'plans/' + n, f = dir + '/BRIEF.md'
    await planFolder(dir)
    window.SANDBOX[f] = { kind: 'doc', ext: 'md', mime: '', data: '# Brief · ' + String(call.name).trim() + '\n\n## Your words\n\n> ' + String(call.words).trim().replace(/\n/g, '\n> ') + '\n\n## What I heard\n\n' + String(call.heard).trim() + '\n' }
    
    
    
    
    return 'wrote ' + f + '. next: confer with tutor to plan it, and PASTE this into the message (tutor cannot open files):\nbuild name: ' + String(call.name).trim() + '\ntheir words: ' + String(call.words).trim() + '\nwhat I heard: ' + String(call.heard).trim() + '\nthen tell the human the brief is there to check.'
  },
})
window.makeTool({
  id: 'plan_write', card: 'plan', part: 'plan', klass: 'write', readback: planBack,
  
  
  
  
  args: { type: 'object', required: ['name', 'plan'], properties: {
    name: { type: 'string', description: 'a short name for the build; it is the folder plans/<name>/ (use the brief\'s build name)' },
    plan: { type: 'object', required: ['title', 'steps'], description: 'the plan. title and steps are required; the rest is the human half, in plain words',
      properties: {
        title: { type: 'string', description: 'the build\'s title' },
        steps: { type: 'array', description: 'one job each, small enough for the box to draft in one go', items: { type: 'object', required: ['title', 'text'],
          
          properties: { title: { type: 'string', description: 'e.g. "Step 1 · the frame"' }, text: { type: 'string', description: 'what to do, then the code in a ``` block, then one line of why. a step whose job is to LAY OUT a window or a page (its boxes, buttons and fields, designed on the Builder\'s board) ALSO has its own line "screen: java ClassName" or "screen: web folder"; no other step has it: not a step that makes folders, copies starter files, or writes code or CSS' } } } },
        what: { type: 'array', items: { type: 'string' }, description: 'what it is, in plain words' },
        stack: { type: 'array', description: 'EVERY language, one row each', items: { type: 'object', properties: { part: { type: 'string' }, language: { type: 'string' }, runs: { type: 'string' }, wraps: { type: 'string' } } } },
        parts: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, tool: { type: 'string' }, does: { type: 'string' } } } },
        how: { type: 'array', items: { type: 'string' } },
        start: { type: 'array', items: { type: 'string' } },
        test: { type: 'array', items: { type: 'object', properties: { check: { type: 'string' }, how: { type: 'string' } } } },
        rules: { type: 'array', items: { type: 'string' } } } } } },
  blurb: 'write a build plan in the guide shape (for humans: what · the stack · parts · how · start here; for bots: the steps) as plans/<name>/PLAN.json, and open it in the Plan card.',
  clue:
`write the plan for a build from its brief (squiggy pastes it into the confer: the build name, their words, what was heard). ONE json; the human half and the bot half are both made from it.
template: { "tool": "plan_write", "name": "pill pal", "plan": { "title": "Pill Pal", "what": ["…"], "stack": [{ "part": "the page", "language": "HTML + CSS", "runs": "the phone's browser", "wraps": "Add to Home Screen" }], "parts": [{ "name": "the matcher", "tool": "a goalie", "does": "…" }], "how": ["…"], "start": ["first …"], "test": [{ "check": "it never guesses", "how": "…" }], "rules": ["…"], "steps": [{ "title": "Step 1 · the frame", "text": "what to do, then a code block" }] } }
- required: name, plan · optional: none
- plan.title and plan.steps are required; the rest is the human half: write it in plain words a fifth grader follows.
- stack: EVERY language in the build, one row each: which part, which language, where it runs, what wraps it (the human asked for this: it is how they learn which language is which).
- steps: one job each, small enough for the box to draft in one go; the text says what, shows the code, and says why in a line.
- a step that builds a WINDOW or a PAGE says so on its own line in its text: "screen: java ScoreWin" (a Java window, the class it makes) or "screen: web scores" (a web page, its folder). the Plan card opens that step on the Builder's board.
  (6 Dec 2026) ONLY a step whose job is laying out how it LOOKS (boxes, buttons, fields, on the board). A step that makes folders, copies
  starter files, links a script, or writes code or CSS is NOT a screen step, even when the files are a page: the ttt plan's step 1 carried
  "screen: web ttt" and the Builder opened every time they built it. only those steps: never on a method, logic or a test step, never guessed.
  e.g. { "title": "Step 2 · the window", "text": "screen: java ScoreWin\\nA title across the top, the scores under it. then its code block, then one line of why." }
edge: unsure of a fact or a library? web_search first, then say what you found and where in the step. you never write code with this; the box builds the steps.`,
  strike: async call => {
    const P = window.PLAN, n = planName(call.name); if (!n) return 'a plan needs a name (the build\'s folder: plans/<name>/).'
    let J = call.plan; if (typeof J === 'string') { try { J = JSON.parse(J) } catch (e) { return 'the plan is not valid JSON: ' + e.message } }
    
    
    
    
    let titled = ''
    if (J && typeof J === 'object' && !J.title && Array.isArray(J.steps) && J.steps.length) { J.title = String(call.name).trim(); titled = ' (it came with no "title": the build\'s name "' + J.title + '" is its title now)' }
    if (!J || !J.title || !Array.isArray(J.steps) || !J.steps.length) return 'a plan needs at least a "title" and a list of "steps" (each { "title", "text" }).'
    if (!P || !P.toMd) return 'the Plan card is not loaded, so the plan cannot be written in its shape — open it from the bar (📋).'
    const dir = 'plans/' + n
    
    
    const kept = await planSave(dir, J)
    const gaps = ['what', 'stack', 'parts', 'how', 'start', 'test'].filter(k => !J[k] || (Array.isArray(J[k]) && !J[k].length))
    
    
    
    
    const noCode = !J.steps.some(s => /```/.test(String((s && s.text) || '')))
    const oneRow = Array.isArray(J.stack) && J.stack.length === 1 && /[+,&\/]|\band\b/i.test(String((J.stack[0] && J.stack[0].language) || ''))
    
    
    
    
    
    const txt = st => String((st && st.title) || '') + '\n' + String((st && st.text) || '')
    const web = J.steps.some(st => /screen:\s*web|<html|<!doctype/i.test(txt(st))) || (Array.isArray(J.stack) && J.stack.some(r => /html/i.test(String((r && r.language) || ''))))
    const s1 = txt(J.steps[0]), noFrame = web && !(/viewport/i.test(s1) && /main-wrapper|class=\\?["']container/i.test(s1))
    const noA11y = web && !/a11y|accessib|screen reader|<label|aria-|keyboard|\bTab\b/i.test(JSON.stringify(J))
    return 'wrote ' + dir + '/PLAN.json (' + J.steps.length + ' steps) and PLAN.md beside it; it is open in the Plan card.' + titled + (gaps.length ? ' the human half is missing: ' + gaps.join(', ') + '.' : '') +
      (noFrame ? ' Step 1 is not the teacher\'s frame: it shows the viewport meta line and div.main-wrapper { max-width: 1200px; margin: 0 auto 50px; } with img { max-width: 100%; } (class="container" if the brief allows only Bootstrap); change it with plan_step, step 1.' : '') +
      
      
      
      (noA11y ? ' the plan names no a11y basics. add this line to the text of step ' + J.steps.length + ' (the step that builds the controls) with plan_step { "name": "' + n + '", "step": ' + J.steps.length + ', "text": that step\'s text + the line }: "a11y: lang=en on <html> · a <label for> on every input · anything clicked is a <button> with a name · text big and dark enough to read · Tab and Enter reach every control."' : '') +
      (noCode ? ' no step shows its code: each step says what to do, then shows the code in a ``` block, then one line of why.' : '') +
      (oneRow ? ' the stack is one row for several languages: give each language its own row (part · language · where it runs · what wraps it).' : '') +
      (kept ? ' the plan it replaced is kept beside it as PLAN.prev.json. (to change ONE step of a plan that exists, use plan_step, not this.)' : '')
  },
})
window.makeTool({
  id: 'plan_open', card: 'plan', part: 'plan', klass: 'read', readback: planBack,
  blurb: 'show a plan or a guide (a PLAN.json, a .md or an .html in the sandbox) in the Plan card beside the code.',
  clue:
`put a plan or a guide in front of the human, beside the code.
template: { "tool": "plan_open", "file": "plans/pill-pal/PLAN.json" }
- required: file · optional: none
- file: a PLAN.json, a .md or an .html in the sandbox.
edge: no such file → say so and list plans/ if you can read it.`,
  strike: async call => { const P = window.PLAN; if (!P) return 'the Plan card is not loaded'; const f = String(call.file || '').trim(); if (!f) return 'name the file to show.'
    if (!(window.SANDBOX || {})[f]) return 'no such file in the sandbox: ' + f
    const r = P.open(f); await new Promise(res => setTimeout(res, 300)); return 'showing ' + f + ' in the Plan card · ' + P.state().steps + ' steps' + (r && r.opening ? ' (the card was just opened)' : '') },
})







async function planSave(dir, J) {
  const P = window.PLAN, f = dir + '/PLAN.json', old = ((window.SANDBOX || {})[f] || {}).data || ''
  await planFolder(dir)
  const next = JSON.stringify(J, null, 2) + '\n', kept = !!old && old !== next
  if (kept) window.SANDBOX[dir + '/PLAN.prev.json'] = { kind: 'code', ext: 'json', mime: '', data: old }
  window.SANDBOX[f] = { kind: 'code', ext: 'json', mime: '', data: next }
  window.SANDBOX[dir + '/PLAN.md'] = { kind: 'doc', ext: 'md', mime: '', data: '<!-- made from PLAN.json by plan_write (shell/tools.js): edit the json, not this -->\n' + P.toMd(J) }
  try { P.open(f) } catch (_) {}
  return kept
}
function planLoad(call) {   
  
  
  const P = window.PLAN, n = planName(String(call.name == null ? '' : call.name).replace(/\/?(PLAN|BRIEF)\.(json|md)$/i, '').replace(/^plans\//, '')), showing = P && /(^|\/)PLAN\.json$/i.test(P.state().file || '') ? P.state().file : ''
  
  
  
  
  
  
  const have = () => { const h = Object.keys(window.SANDBOX || {}).filter(k => /^plans\/[^/]+\/PLAN\.json$/.test(k)).map(k => k.split('/')[1]); return h.length ? ' The plans here: ' + h.join(' · ') + ' (read one with { "name": "<one of these>" }, or ask the human which).' : ' There are no plans here yet; plan_write makes one.' }
  const f = n ? 'plans/' + n + '/PLAN.json' : showing; if (!f) return { why: 'name the build (its folder: plans/<name>/), e.g. { "name": "pill pal" }; no PLAN.json is showing in the Plan card.' + have() }
  const text = ((window.SANDBOX || {})[f] || {}).data; if (text == null) return { why: 'no plan at ' + f + (showing && showing !== f ? ' (the Plan card is showing ' + showing + ')' : '') + '.' + have() }
  const J = P && P.readJson ? P.readJson(text) : null; if (!J) return { why: f + ' is not a plan the card can read (it needs a "title" and "steps").' }
  return { f, dir: f.replace(/\/PLAN\.json$/i, ''), J }
}
const planStepAt = (J, which) => { const w = String(which == null ? '' : which).trim(), k = /^\d+$/.test(w) ? +w - 1 : J.steps.findIndex(s => String((s && s.title) || '').toLowerCase().includes(w.toLowerCase())); return w && k >= 0 && k < J.steps.length ? k : -1 }
window.makeTool({
  id: 'plan_read', card: 'plan', part: 'plan', klass: 'read', readback: planBack,
  blurb: 'read a build plan that exists (plans/<name>/PLAN.json): its title and every step, numbered, with its whole text. read before you change a plan.',
  clue:
`read the plan before you change it. you cannot change a step you have not read.
template: { "tool": "plan_read", "name": "pill pal" } · { "tool": "plan_read", "name": "pill pal", "step": 2 }
- required: none · optional: name, step
- name: the build's name (its folder plans/<name>/); omit for the PLAN.json showing in the Plan card. step: one step only, by its number or words from its title.
edge: no such plan → it says so; plan_write makes a new one. this never changes anything.`,
  strike: async call => {
    const L = planLoad(call); if (L.why) return L.why
    const J = L.J, one = call.step != null && call.step !== '' ? planStepAt(J, call.step) : null
    if (one === -1) return 'no step "' + call.step + '" in ' + L.f + ' (it has ' + J.steps.length + '): ' + J.steps.map((s, i) => (i + 1) + ' · ' + s.title).join(' | ')
    const show = (s, i) => 'STEP ' + (i + 1) + ' · ' + String(s.title || '').replace(/^Step\s+\d+\s*·\s*/i, '') + '\n' + String(s.text || '').trim()
    return L.f + ' · "' + J.title + '" · ' + J.steps.length + ' steps' + (one == null ? '' : ' · showing step ' + (one + 1) + ' only') + '\n\n' + (one == null ? J.steps.map(show).join('\n\n') : show(J.steps[one], one)) + '\n\nto change one step: plan_step with its number and the new text.'
  },
})
window.makeTool({
  id: 'plan_step', card: 'plan', part: 'plan', klass: 'write', readback: planBack,
  blurb: 'change ONE step of a plan that exists (or add a step at the end). every other step stays exactly as it was; the plan before the change is kept as PLAN.prev.json.',
  clue:
`change one step of a plan, and only that step. read it first with plan_read.
template: { "tool": "plan_step", "name": "pill pal", "step": 2, "text": "the new words for the step, then its code block, then one line of why" } · { "tool": "plan_step", "name": "pill pal", "step": "new", "title": "the footer", "text": "…" }
- required: step, text · optional: name, title
- step: the step's number, or words from its title, or "new" to add a step at the end. text: the WHOLE new text of that step (it replaces the old text). title: a new title, if it changes.
- name: the build's name; omit for the PLAN.json showing in the Plan card.
edge: you never rewrite the whole plan to change one step: that is how a plan gets lost. you never write code with this; the box builds the steps.`,
  strike: async call => {
    const L = planLoad(call); if (L.why) return L.why
    const J = L.J, text = String(call.text == null ? '' : call.text).trim(); if (!text) return 'a step needs its new "text" (the whole step: what to do, the code, a line of why).'
    const add = String(call.step || '').trim().toLowerCase() === 'new', k = add ? J.steps.length : planStepAt(J, call.step)
    if (k < 0) return 'no step "' + call.step + '" in ' + L.f + ' (it has ' + J.steps.length + '): ' + J.steps.map((s, i) => (i + 1) + ' · ' + s.title).join(' | ') + '. use a number, or "new" to add one.'
    if (add) { if (!String(call.title || '').trim()) return 'a new step needs a "title".'; J.steps.push({ title: String(call.title).trim(), text }) }
    else { const was = J.steps[k]; if (String(was.text || '').trim() === text && !call.title) return 'step ' + (k + 1) + ' already says exactly that: nothing written.'; J.steps[k] = Object.assign({}, was, { text }, call.title ? { title: String(call.title).trim() } : {}) }
    await planSave(L.dir, J)
    return (add ? 'added step ' + (k + 1) : 'changed step ' + (k + 1)) + ' (' + J.steps[k].title + ') in ' + L.f + '; the other ' + (J.steps.length - 1) + ' step' + (J.steps.length - 1 === 1 ? ' is' : 's are') + ' untouched. the plan before this is kept as PLAN.prev.json, and the Plan card shows the new one.'
  },
})




async function gridDeck() {
  const D = window.CARD_DOORS && window.CARD_DOORS.builder
  if (!(window.MC_GRID && window.MC_GRID.open && window.MC_GRID.open()) && D) await D(true)
  for (let i = 0; i < 20 && !(window.MC_GRID && window.MC_TOOL_CARDS && window.MC_TOOL_CARDS.on('grid')); i++) await new Promise(r => setTimeout(r, 200))
  return window.MC_GRID || null
}



const gridFrom = M => { const o = M.target(); return [o.target, o.root || '', o.pkg || '', o.name || ''].join(' | ') }   
function gridBack() { try { const M = window.MC_GRID, B = window.BUILDER; if (!M || !B) return 'the board is not on deck (open the Builder)'; const G = M.state(), box = document.querySelector('.mc-grid-mock'); return 'the board · ' + G.cols + ' × ' + G.rows + ' · ' + G.regions.length + ' pieces · writes ' + M.target().target + ' · mock ' + (box && !box.hidden ? 'on' : 'off') } catch (_) { return 'could not read the board' } }
window.makeTool({
  id: 'grid_look', card: 'builder', part: 'board', klass: 'read', readback: gridBack,
  blurb: 'read the Builder\'s board in words: its size, every piece with its cells (A1:C1), kind and words, grids inside grids. opens the board if it is closed.',
  clue:
`see what is on the board before you say anything about it.
template: { "tool": "grid_look" }
- no params.
- cells are said the human's way: letters across, numbers DOWN (A1 is top left). a range is A1:C1.
edge: the first look also marks the board as "before", so changes_send has something to compare with.`,
  strike: async () => { const M = await gridDeck(); if (!M) return 'the Builder is not on this desk.'
    
    const G = M.state(), B = window.BUILDER; if (!B.marked() || B.markedFrom() !== gridFrom(M) || B.unrelated(B.marked(), G)) B.mark(G, gridFrom(M))
    const o = M.target(); return 'the board, writing ' + o.target + (o.name ? ' "' + o.name + '"' : '') + ':\n' + B.words(G).join('\n') },
})
window.makeTool({
  id: 'grid_mock', card: 'builder', part: 'board', klass: 'read', readback: gridBack,
  
  blurb: 'turn the board\'s 👁 mock on or off (the board drawn as a live page under it; a sketch, for a Java app) and read that page back: your eyes on the mock. nothing is written.',
  clue:
`show the human their board as a page, live: every change shows at once. and LOOK at it: on answers with the page as it is drawn.
template: { "tool": "grid_mock", "on": true }
- required: on · optional: none
- on: true to show it and read it, false to hide it. fire it again with true any time you want to look again.
- what comes back is the page's own tags and words, the sheet and the picture data left out. say what you see in plain words; never read tags out to the human.
edge: for a Java app the mock is a sketch of the window; ▶ in Monaco runs the real one. say so.`,
  strike: async call => { const M = await gridDeck(); if (!M) return 'the Builder is not on this desk.'
    
    
    
    
    
    const on = !(call.on === false || call.on === 'false'), now = M.mock(on)
    await new Promise(r => setTimeout(r, 320))   
    if (!now) return '👁 mock off.'
    let page = String(M.mockHtml() || ''); for (let i = 0; i < 8 && !page; i++) { await new Promise(r => setTimeout(r, 150)); page = String(M.mockHtml() || '') }
    const body = (page.match(/<body[^>]*>([\s\S]*)<\/body>/i) || [0, page])[1].replace(/<style[\s\S]*?<\/style>/gi, '').replace(/(src|href)="data:[^"]*"/gi, '$1="(a picture)"').replace(/\n\s*\n+/g, '\n').trim()
    return '👁 mock on: the board shows as a page under it' + (M.target().target === 'java' ? ' (a sketch of the window; ▶ runs the real one)' : '') + '.' + (body ? ' the page as it is drawn:\n' + body.slice(0, 2400) + (body.length > 2400 ? '\n… (' + (body.length - 2400) + ' more characters)' : '') : ' (the page has not drawn yet: fire it again to look.)') },
})
window.makeTool({
  id: 'changes_send', card: 'builder', part: 'board', klass: 'write', readback: gridBack,
  blurb: 'write down what the human changed on the board since the last mark, in plain words, as plans/<name>/CHANGES.md, ready to hand to tutor.',
  clue:
`when the human likes what they changed on the board, write the changes down so tutor can update the plan and the box can build it.
template: { "tool": "changes_send", "name": "pill pal", "note": "the header grew to the whole top row" }
- required: name · optional: note
- name: the build's name (the folder plans/<name>/, the same one the brief and the plan use). note: one line of your own, if it helps.
- it compares the board with how it was at the last mark (the first grid_look, or the last changes_send) and marks again after.
edge: nothing changed → say so and write nothing. after it writes, confer with tutor and PASTE the changes into the message (tutor cannot open files). you never write code.`,
  strike: async call => {
    const M = await gridDeck(); if (!M) return 'the Builder is not on this desk.'
    const n = planName(call.name); if (!n) return 'name the build (its folder under plans/), e.g. { "tool": "changes_send", "name": "pill pal" }'
    const B = window.BUILDER, before = B.marked(), now = M.state()
    
    
    
    if (!before) { B.mark(now, gridFrom(M)); return 'there was no "before" yet, so this is it now: change the board, then send again.' }
    if (B.markedFrom() !== gridFrom(M) || B.unrelated(before, now)) { B.mark(now, gridFrom(M)); return 'this is a new board (not the one that was marked as "before"), so it is marked now and nothing is written: change the board, then send again.' }
    const lines = B.diff(before, now); if (!lines.length) return 'nothing changed on the board since the last mark: nothing written.'
    const f = 'plans/' + n + '/CHANGES.md', old = ((window.SANDBOX || {})[f] || {}).data || '# Changes · ' + String(call.name).trim() + '\n\nWhat changed on the Builder\'s board, in words, for tutor to put in the plan. Newest last.\n'
    const stamp = new Date().toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    const block = '\n## ' + stamp + (call.note ? ' · ' + String(call.note).trim() : '') + '\n\n' + lines.map(l => '- ' + l).join('\n') + '\n'
    await planFolder('plans/' + n)
    window.SANDBOX[f] = { kind: 'doc', ext: 'md', mime: '', data: old.replace(/\s*$/, '\n') + block }
    B.mark(now, gridFrom(M))
    return 'wrote ' + lines.length + ' change(s) to ' + f + ':\n' + lines.map(l => '- ' + l).join('\n') + '\nnext: confer with tutor, paste these lines in, and ask him to update plans/' + n + '/PLAN.json.'
  },
})







window.makeTool({
  id: 'grid_read', card: 'builder', part: 'board', klass: 'write', readback: gridBack,
  blurb: 'read a .java window class onto the Builder\'s board (it replaces what is on the board; the file is never changed). says what it could not draw.',
  clue:
`put a Java window that already exists onto the board, so you and the human can see it and change it there.
template: { "tool": "grid_read", "file": "src/PillPal.java" }
- required: file · optional: none
- file: the sandbox path of a .java file (a JFrame or JPanel class; hand-made ones read too, with CardLayout, BoxLayout and buttons made in a loop).
- it REPLACES the board with that window. the .java file itself is never touched.
edge: what the board cannot draw stays in the code, and comes back as notes: say them. if your own code is in the file (a field, a listener body, a method), writing from the board is turned off for it; say so.`,
  strike: async call => {
    const f = String(call.file || '').trim().replace(/^\/+/, '')
    if (!f) return 'name the .java file, e.g. { "tool": "grid_read", "file": "src/PillPal.java" }'
    if (!/\.java$/i.test(f)) return f + ' is not a .java file: grid_read reads a Java window class (for a web page, the board opens on the site from the file tree).'
    if (!(window.SANDBOX || {})[f]) return 'no file ' + f + ' in the sandbox. check the path (where finds it).'
    const M = await gridDeck(); if (!M) return 'the Builder is not on this desk.'
    if (typeof M.readJava !== 'function') return 'this board has no Java reader (an older Monaco).'
    const r = M.readJava(f)
    if (r === false) { const why = (document.querySelector('.mc-grid-how') || {}).textContent || ''; return 'could not read ' + f + (why ? ': ' + why.replace(/^✗\s*/, '') : '.') }
    const G = M.state(), B = window.BUILDER; if (B && B.mark) B.mark(G, gridFrom(M))
    const said = B && B.words ? B.words(G).join('\n') : ''
    const notes = r && r.notes && r.notes.length ? '\nwhat it could not draw stays in the code:\n' + r.notes.map(x => '- ' + x).join('\n') : ''
    const lost = r && r.lost && r.lost.length ? '\nyour own code the board cannot hold (writing from the board is OFF for this file, it would erase it):\n' + r.lost.map(x => '- ' + x).join('\n') : ''
    return 'read ' + f + ' onto the board' + (r === true ? ' (the whole window)' : '') + ':\n' + said + notes + lost
  },
})










function pileOf(bot) { const S = window.SANDBOX || {}, pre = 'pile/' + bot + '/'; return Object.keys(S).filter(k => k.indexOf(pre) === 0 && !/\/\.keep$/.test(k) && !/^pile\/[^/]+\/(inbox|read)\//.test(k)).sort().reverse() }
function pileBot(x) { return String(x || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').slice(0, 40) }

function commonsLinked() { const D = window.SANDBOX_DIRS; return !!((Array.isArray(D) && D.indexOf('commons') > -1) || Object.keys(window.SANDBOX || {}).some(k => k.indexOf('commons/') === 0)) }
function commonsReach(to) {
  if (!commonsLinked()) return false
  const R = window.REG && window.REG.agents
  return !(Array.isArray(R) && R.some(a => a && a.id === to))
}
window.OZ_PILE_COMMONS = { linked: () => commonsLinked(), reach: to => commonsReach(pileBot(to)), pass: (me, to, note, call) => commonsPass(pileBot(me), pileBot(to), note, call || {}) }   
async function commonsPass(me, to, note, call) {
  const S = window.SANDBOX, G = window.OZ_GUARD
  if (!G) return 'pile_note: the guard (shell/guard.js) is not loaded, so nothing crosses to another app.'
  const st = G.stamp(me, to, note, { tier: call.tier, edited: call.edited }); if (!st.ok) return 'pile_note: ' + st.why
  let fileData
  if (call.file && call.fileData != null) fileData = String(call.fileData)   
  else if (call.file) {
    const f = String(call.file).replace(/^\/+/, ''), x = S[f]
    
    
    
    
    
    if (!x) {
      const rc = window.TOOL_USE && window.TOOL_USE.read_card
      
      
      
      let t = rc ? String(await rc.run({ tool: 'read_card', card: f, part: 'sheet' }) || '') : ''
      if (rc && /no sheet on this card/.test(t)) { const n = String(await rc.run({ tool: 'read_card', card: f, part: 'notes' }) || ''); if (/^read_card: /.test(n) && !/no notes/.test(n)) t = n }
      if (!/^read_card: /.test(t) || /not one card|no card/.test(t)) return 'pile_note: no file ' + f + ' in the sandbox to pass. check the path (where finds it).' + (rc ? ' A bear card goes by its id: "file": "<card id>".' : '')
      fileData = t.replace(/\n\(read-back[\s\S]*$/, '').trim() + '\n'
      const id = (/card (\S+)\s*$/m.exec(t.split('\n')[0]) || [])[1] || f.replace(/[^\w.-]+/g, '-')
      call = Object.assign({}, call, { file: 'bear/' + id + '.md' })
      
      
      const head0 = t.split('\n')[0], clsName = (/^read_card: \S+ · .+? · (.+?) · due /.exec(head0) || [])[1] || ''
      note = String(note) + '\n\n📚 class: ' + (clsName || '?') + ' · card: ' + id
    } else
    fileData = String(x.data == null ? '' : x.data)
  }
  const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
  if (!c || !c.invoke) return 'pile_note: the commons needs the app (this page has no disk).'
  const subject = String(note).replace(/\s+/g, ' ').slice(0, 60)
  const head = st.head + '# ' + me + ' → ' + to + ' · ' + new Date().toLocaleString() + (st.prov.outside ? ' · ⚠ carries outside words' : '') + '\n\n'
  let r; try { r = await c.invoke('commons_pass', { to, from: me, note, head, msg: me + ' → ' + to + ': ' + subject, file: call.file || '', fileData }) }
  catch (e) { return 'pile_note: the commons refused: ' + ((e && e.message) || e) }
  for (let i = 0; i < 20 && !S[r.note]; i++) await new Promise(res => setTimeout(res, 100))   
  return 'sent ' + r.note + ' through the commons (commit ' + r.sha + ', hop ' + st.prov.hop + ' of ' + G.HOP_MAX + ')' + (r.file ? ' · 📎 ' + r.file : '')
}
window.makeTool({
  id: 'pile_note', card: 'builder', part: 'board', klass: 'write',
  
  
  
  readback: (call, out) => {
    const cut = d => { const x = String(d || ''); return x.length > 600 ? x.slice(0, 600) + '\n… (the read-back shows the first 600 of ' + x.length + ' characters; the whole note is on disk)' : x }
    const m = /^filed (pile\/\S+)/.exec(String(out || ''))
    if (m) { const f = (window.SANDBOX || {})[m[1]]; return f ? m[1] + ' on disk now, as filed:\n' + cut(f.data) : m[1] + ' is NOT in the sandbox' }
    if (call && call.read) return 'pile/' + pileBot(call.read) + '/ holds ' + pileOf(pileBot(call.read)).length + ' note(s)'
    const t = /^sent ((?:commons\/)?pile\/\S+)/.exec(String(out || ''))   
    if (t) { const f = (window.SANDBOX || {})[t[1]]; return f ? t[1] + ' is in the inbox now, as sent:\n' + cut(f.data) : t[1] + ' is NOT in the sandbox' }
    return ''
  },
  blurb: 'the pile: file a note in your own folder (pile/<you>/), or read the newest notes another bot left in theirs.',
  clue:
`the pile is a shared notes folder, one folder per bot. file what you did, found, or need as you go; read another bot's to catch up.
template: { "tool": "pile_note", "note": "the header row is wider now; tutor has the change list" }
template: { "tool": "pile_note", "to": "squiggy", "note": "the board changed: the header is the whole top row now" }
- optional: note · read · to
- note: one short note, filed in YOUR folder only (pile/<your id>/<date-time>-note.md). read: a bot's id (tutor, squiggy …); its five newest notes come back. read YOUR OWN id: also the notes other bots sent you, whole (to read a note again after it was shown).
- to: a bot's id: the note goes to THAT bot's inbox (pile/<bot>/inbox/), a direct note, from you. Any bot may note any bot.
- to a bot in ANOTHER app (sakha in Cubby, squiggy in Monaco GP …): the note goes through the commons (commons/pile/<bot>/inbox/), the shared folder every app can reach. file: a path in your sandbox, passed with it as a COPY (commons/files/). Or a bear card's id: its sheet (the assignment, their words) goes as the file, since the other app cannot read your cards.
template: { "tool": "pile_note", "to": "squiggy", "note": "Lab 9 rubric: the grader wants toString exactly as written", "file": "lab9/rubric.md" }
- pass note (alone, or with to) or read. every hand-off's return note (did · where · need) is already copied here by the desk: you do not file those again.`,
  strike: async call => {
    const S = window.SANDBOX; if (!S) return 'pile_note: the sandbox is not loaded.'
    if (call.read) {
      const who = pileBot(call.read), fs = pileOf(who).slice(0, 5)
      const inbox = Object.keys(S).filter(k => k.indexOf('pile/' + who + '/inbox/') === 0).length
      
      
      
      
      
      
      
      const mine = who === pileBot(window.OZ_ACTOR)
      const got = mine ? Object.keys(S).filter(k => k.indexOf('pile/' + who + '/read/') === 0 || k.indexOf('commons/pile/' + who + '/read/') === 0)
        .sort((a, b) => a.slice(a.lastIndexOf('/')) < b.slice(b.lastIndexOf('/')) ? 1 : -1).slice(0, 5) : []
      const gotTxt = got.length ? '\n\nthe newest ' + got.length + ' note(s) other bots SENT you (already shown once; here whole):\n\n' + got.map(f => '### ' + f + '\n' + String((S[f] || {}).data || '').replace(/^---\n[\s\S]*?\n---\n/, '').trim()).join('\n\n') : ''
      if (!fs.length && gotTxt) return 'pile/' + who + '/ has nothing you filed yet.' + gotTxt
      if (!fs.length) return 'pile/' + who + '/ is empty: nothing filed there yet.' + (inbox ? ' ' + inbox + ' note(s) wait in its inbox.' : '')
      return 'the newest ' + fs.length + ' in pile/' + who + '/ (newest first):\n\n' + fs.map(f => '### ' + f + '\n' + String((S[f] || {}).data || '').trim().slice(0, 800)).join('\n\n') + gotTxt
    }
    const me = pileBot(window.OZ_ACTOR), note = String(call.note || '').trim()
    if (!note) return 'pile_note: pass "note" (to file one) or "read" (a bot\'s id, to read theirs).'
    if (!me) return 'pile_note: a note is filed by the bot that writes it, and no bot is running this (the port, the CLI). Nothing written.'
    const d = new Date(), p2 = n => String(n).padStart(2, '0')
    const stamp = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes())
    
    
    
    
    
    if (call.to) {
      const to = pileBot(call.to)
      if (!to) return 'pile_note: "to" needs a bot\'s id.'
      if (to === me) return 'pile_note: that is you: drop "to" to file it in your own folder.'
      
      
      
      
      
      if (commonsReach(to)) return await commonsPass(me, to, note, call)
      if (call.file) return 'pile_note: "file" passes a file to a bot in another app, through the commons. ' + to + ' is in this app: give it the path in the note.'
      let f = 'pile/' + to + '/inbox/' + stamp + '-' + me + '.md', n = 2
      while (S[f]) f = 'pile/' + to + '/inbox/' + stamp + '-' + me + '-' + (n++) + '.md'
      await planFolder('pile/' + to + '/inbox')
      S[f] = { kind: 'doc', ext: 'md', mime: '', data: '# ' + me + ' → ' + to + ' · ' + d.toLocaleString() + '\n\n' + note + '\n' }
      return 'sent ' + f
    }
    let f = 'pile/' + me + '/' + stamp + '-note.md', n = 2
    while (S[f]) f = 'pile/' + me + '/' + stamp + '-note-' + (n++) + '.md'
    await planFolder('pile/' + me)
    S[f] = { kind: 'doc', ext: 'md', mime: '', data: '# ' + me + ' · ' + d.toLocaleString() + '\n\n' + note + '\n' }
    return 'filed ' + f
  },
})













function slNorm (s) { return String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim() }


function slWindow (line, ws) {
  const W = 220; if (line.length <= W) return line
  const low = line.toLowerCase(); let at = -1
  for (const w of ws) { const i = low.indexOf(w); if (i >= 0 && (at < 0 || i < at)) at = i }
  if (at < 0) return line.slice(0, W - 1) + '…'
  const s = Math.max(0, Math.min(at - 60, line.length - W)), e = Math.min(line.length, s + W)
  return (s > 0 ? '…' : '') + line.slice(s, e) + (e < line.length ? '…' : '')
}
function slGrep (files, q, max) {   
  const ws = slNorm(q).split(' ').filter(w => w.length > 1); if (!ws.length) return []
  const out = []
  for (const [p, t] of files) {
    const lines = String(t || '').split('\n')
    for (let i = 0; i < lines.length; i++) { const n = slNorm(lines[i]); if (!n) continue; const hit = ws.filter(w => n.indexOf(w) >= 0).length
      
      
      
      
      if (hit === ws.length) out.push({ text: slWindow(lines[i].trim(), ws), where: p + ':' + (i + 1), score: hit * 10 - Math.min(9, lines[i].length / 80) }) }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, max || 5)
}
const slFiles = test => { const S = window.SANDBOX || {}; return Object.keys(S).filter(test).filter(k => S[k] && typeof S[k].data === 'string').map(k => [k, S[k].data]) }
window.OZ_SEARCH_LANE = window.OZ_SEARCH_LANE || {}

window.OZ_SEARCH_LANE.bear = window.OZ_SEARCH_LANE.bear || (async q => {
  const T = (window.TOOL_USE || {}).find_in_notes; if (!T || !T.run) return []
  const out = String(await T.run({ q, tool: 'find_in_notes' }) || ''); const rows = [], L = out.split('\n')
  for (let i = 0; i < L.length; i++) { const m = /^- (.*)$/.exec(L[i]); if (!m) continue; const f = /^\s+from: (.*)$/.exec(L[i + 1] || ''); rows.push({ text: m[1].slice(0, 220), where: 'the bear · ' + (f ? f[1] : 'their notes') }) }
  return rows.slice(0, 5)
})

window.OZ_SEARCH_LANE.plan = window.OZ_SEARCH_LANE.plan || (async q => slGrep(slFiles(k => k.indexOf('plans/') === 0), q, 5))





const slKeyDirs = () => Object.keys(window.SANDBOX || {}).filter(k => /(^|\/)ANSWER-KEY\.md$/i.test(k)).map(k => k.replace(/ANSWER-KEY\.md$/i, ''))
window.OZ_SEARCH_LANE.monaco = window.OZ_SEARCH_LANE.monaco || (async (q, call) => {
  const keys = /answer ?key/i.test(String((call && call.from) || '')) ? [] : slKeyDirs()
  const inKey = k => keys.some(d => d === '' ? true : k.indexOf(d) === 0)
  let held = 0
  const rows = slGrep(slFiles(k => { if (!(!/^(pile|port|_recycle|\.trash|plans|reads)\//.test(k) && /\.(java|js|mjs|ts|py|html|css|json|md|txt|sh|rs)$/i.test(k))) return false; if (inKey(k)) { held++; return false } return true }), q, 5)
  if (held) rows.note = ' · ' + keys.length + ' answer-key folder(s) left out (' + keys.map(d => d || '(the root)').join(', ') + '): name it with "from": "answer key" if it is time'
  return rows
})




window.OZ_SEARCH_CODEX = window.OZ_SEARCH_CODEX || {}
const SL_LANG = { java: 'java', py: 'python', js: 'js', mjs: 'js', cjs: 'js', html: 'html', htm: 'html', css: 'css', sh: 'sh', zsh: 'sh', rs: 'rust', ts: 'ts', json: 'json', md: 'md' }
window.OZ_SEARCH_CODEX.squiggy = window.OZ_SEARCH_CODEX.squiggy || (async (q, call) => {
  let lang = String(call.lang || '').toLowerCase().trim(), why = lang ? 'as asked' : ''
  if (!lang) { try { const t = (window.MC_TABS && window.MC_TABS.list ? window.MC_TABS.list() : []).find(x => x.showing); const ext = t ? String(t.file).split('.').pop().toLowerCase() : ''; if (SL_LANG[ext]) { lang = SL_LANG[ext]; why = 'the open file, ' + t.file } } catch (_) {} }
  const type = /^(code|page|tutorial|job)$/i.test(String(call.type || '')) ? String(call.type).toLowerCase() : 'job'
  const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__); if (!c || !c.invoke) return { rows: [], note: ' (only in the app)' }
  const r = await c.invoke('codex_find', { q, lang: lang || undefined, from: call.from || undefined, type })
  if (r && r.missing) return { rows: [], note: ' (the projects codex is not on this machine)' }
  return { rows: ((r && r.hits) || []).slice(0, 3).map(h => ({ text: h.key + (h.lang ? ' (' + h.lang + ')' : ''), where: 'codex: ' + h.where })),
    note: ' · the projects codex · ' + type + (lang ? ' · ' + lang + ' (' + why + ')' : ' · every language') + (call.from ? ' · ' + call.from : '') }
})
let slLast = ''
window.makeTool({
  id: 'search_lane', card: null, klass: 'read', need: 'required: q',
  readback: () => slLast || 'search_lane has not run yet',
  blurb: 'search YOUR lane first (your cards\' notes and files, your own pile notes), then the shared pile, then the codex. Never another bot\'s private lane.',
  clue: `search your own notes, then the pile, then the codex.
template: { "tool": "search_lane", "q": "finally blocks" }
- each row ends with where it is (file:line). Open a file only when you need the whole thing.
- if you have a codex: "lang" (java, python…) and "type" (job · code · page · tutorial) narrow it.
- another bot's own work is not here: ask it (pile_note "to", or confer).`,
  strike: async call => {
    const q = String((call && (call.q || call.query)) || '').trim(); if (!q) return 'search_lane: pass "q", the words to find.'
    const me = pileBot(window.OZ_ACTOR); const D = ((window.AGENT_DATA || {})[me]) || {}, nav = Array.isArray(D.nav) ? D.nav : []
    const S = window.SANDBOX || {}, tiers = []
    
    const lane = []
    
    let laneNote = ''
    for (const c of nav) { const f = window.OZ_SEARCH_LANE[c]; if (typeof f !== 'function') continue; try { const rs = await f(q, call || {}); if (rs && rs.note) laneNote += rs.note; (rs || []).forEach(r => lane.push(r)) } catch (_) {} }
    
    
    
    
    
    
    
    
    const mine = me ? slGrep(slFiles(k => k.indexOf('pile/' + me + '/') === 0 && !/\/\.keep$/.test(k)), q, 3) : []
    tiers.push(['your lane' + (nav.length ? ' (' + nav.join(' · ') + ' · your notes)' : ' (your notes)') + laneNote, lane.slice(0, 6 - mine.length).concat(mine)])
    
    const pile = slGrep(slFiles(k => k.indexOf('pile/') === 0 && (!me || k.indexOf('pile/' + me + '/') !== 0) && !/^pile\/[^/]+\/(inbox|read)\//.test(k) && !/\/\.keep$/.test(k)), q, 4)
    tiers.push(['the pile (other bots\' filed notes)', pile])
    
    
    
    
    let codex = [], cnote = '', cx = window.OZ_SEARCH_CODEX && window.OZ_SEARCH_CODEX[me]
    if (typeof cx === 'function') { try { const r = await cx(q, call || {}); codex = r.rows || []; cnote = r.note || '' } catch (_) { cnote = ' (the codex could not be read here)' } }
    if (cx) tiers.push(['your codex' + cnote, codex])
    
    if (cx && tiers.length === 3) tiers.splice(1, 0, tiers.pop())
    const n = tiers.reduce((a, t) => a + t[1].length, 0)
    slLast = 'searched ' + (me || 'no bot') + '’s lane, the pile and the codex for "' + q + '": ' + n + ' row(s); nothing opened, nothing written'
    if (!n) return 'search_lane: nothing for "' + q + '" in your lane' + (cx ? ', your codex' : '') + ' or the pile' + (laneNote ? laneNote.replace(/^ · /, ' (') + ')' : '') + '. Another bot may have it: ask it (pile_note "to", or confer).'
    return 'search_lane: "' + q + '"\n' + tiers.filter(t => t[1].length).map(t => '\n' + t[0] + '\n' + t[1].map(r => '- ' + r.text + '\n  → ' + r.where).join('\n')).join('\n')
  },
})





function secBack() { try { const S = window.SECONDO; if (!S) return 'the secondo is not on deck (monaco still loading)'; const r = S.read({ around: 2 }); return 'secondo · dial ' + S.level() + (r.ok ? ' · ' + r.file + ' L' + r.from + '–' + r.to + ':\n' + r.text : ' · ' + r.why) } catch (_) { return 'could not re-read the secondo' } }
async function secDeck() { try { if (window.toggleCard) window.toggleCard('monaco', true) } catch (_) {} for (let i = 0; i < 10 && !window.SECONDO; i++) await new Promise(r => setTimeout(r, 300)); return window.SECONDO || null }
window.makeTool({
  
  id: 'mc_stage', card: 'monaco', part: 'edit', button: 'sqbox', klass: 'stage', readback: secBack,
  
  
  
  
  
  
  
  blurb: 'stage a draft for the open file in Box Bot — the human reads it live and lands it with ＋. the safe road; works at any dial.',
  clue:
`stage TEXT for a file: it lands in the 💬 box beside the editor, the human watches it arrive and presses ＋ to put it in the file.
template: { "tool": "mc_stage", "file": "photoshop/css/style.css", "find": "div.key {\\n  width: 40px;", "text": "div.key {\\n  width: 43px;", "note": "the key box" }
- required: text · optional: file, find, note
- text: the code, as it should read in the file. required.
- file: a sandbox file name; omit for the open file. note: one line the human sees with the tap.
- find: the EXACT text this draft replaces (unique in the file, case-sensitive), e.g. "return character + \\"\\" + type;". give it whenever the draft replaces something: the human's ＋ then lands it THERE, not at their cursor. or range: { "startLine": 59, "endLine": 59 }.
edge: no file open → say so. you never write the file with this.`,
  strike: async call => { const S = await secDeck(); if (!S) return 'the secondo isn\'t on deck (monaco still loading) — try again in a beat.'
    const r = S.stage(call); return r.ok ? 'staged ' + r.lines + ' line(s) for ' + r.file + (r.aimed ? ', aimed at line ' + r.line : '') + ' — the human lands it with ＋.' + (r.aimWhy ? ' (the aim did not hold: ' + r.aimWhy + ' — ＋ will guess the place)' : '') : 'could not stage: ' + r.why },
})
window.makeTool({
  id: 'mc_edit', card: 'monaco', part: 'edit', klass: 'write', readback: secBack,
  blurb: 'edit ONE range of the open file by a unique find string (or a range): a 🟡 snapshot first, the lines tinted while it lands, ⌘Z-able. refused while the 🎹 dial is at stage.',
  clue:
`replace exactly one place in a file. \`find\` must match ONCE (exact, case-sensitive) — give enough of the line that it does.
template: { "tool": "mc_edit", "file": "photoshop/css/style.css", "find": "  color: black;", "text": "  color: #111;", "note": "softer black" }
- required: text · optional: find, note, file
- find: the exact text to replace, matching once. or range: { "startLine", "startCol", "endLine", "endCol" } (1-based).
- text: what goes there. an empty text deletes the range. file: optional, the open file by default. note: one line for the tap.
- mc_read first to see what is there: { "tool": "mc_read", "find": "color: black", "around": 3 }
edge: dial at stage → refused, use mc_stage. find matches 0 or 2+ → refused with the count. the human can ⌘Z one edit, or ◀ one run.`,
  strike: async call => { const S = await secDeck(); if (!S) return 'the secondo isn\'t on deck (monaco still loading) — try again in a beat.'
    const r = S.edit(call); if (!r.ok) return 'not edited: ' + r.why
    return r.unchanged ? 'already reads that way at L' + r.line + ' — nothing changed.' : 'edited ' + r.file + ' L' + r.line + (r.endLine !== r.line ? '–' + r.endLine : '') + ' (version ' + r.version + ' saved first). now reads:\n' + r.after },
})
window.makeTool({
  id: 'mc_read', card: 'monaco', part: 'look', klass: 'read', readback: secBack,
  blurb: 'read the lines around a find string (or the top of the file) in the open Monaco file — aim before you edit.',
  clue: `read around a place in the open file.\ntemplate: { "tool": "mc_read", "find": "div.key {", "around": 4 }\n- find: exact text; omit for the top of the file. around: lines each side (3). file: optional.`,
  strike: async call => { const S = await secDeck(); if (!S) return 'the secondo isn\'t on deck (monaco still loading) — try again in a beat.'
    const r = S.read(call); return r.ok ? r.file + ' L' + r.from + '–' + r.to + ':\n' + r.text : 'could not read: ' + r.why },
})







function lookBack(call) { try { const f = call && (call.file || call.filename); const v = f && (window.SANDBOX || {})[f]; if (!v) return 'not in the sandbox: ' + f; const m = /^data:([^;]+);base64,/.exec(String(v.data || '')); return f + ': ' + (m ? m[1] + ' · ' + Math.round(String(v.data).length * 0.75 / 1024) + ' KB' : 'not a picture') + ' · in the sandbox: yes' } catch (e) { return 'readback failed: ' + e.message } }
window.makeTool({
  id: 'look', card: 'monaco', part: 'look', klass: 'read', readback: lookBack,
  blurb: 'look at a picture in the sandbox (png · jpg · gif · webp): a screenshot, their expected output, a mockup. It is handed to you as an image, only when you call this.',
  clue: `look at a picture that is in the sandbox, when you need to see it (a refresher, a new detail). Nothing is sent until you ask.
template: { "tool": "look", "file": "JAVA_LABS/her/expected.png" }
- required: file
- file: the picture's name in the sandbox (a fuzzy name is matched). Only a picture inside the scope they set, open in a tab, or named by them.
edge: on 0z's own text lane the picture cannot reach you, and the answer says so. Say what you see in a line, then answer from it.`,
  
  
  
  
  
  
  
  strike: async call => {
    const f = call.file || call.filename, v = f && (window.SANDBOX || {})[f]
    if (!v) return 'look: "' + f + '" is not in the sandbox.'
    const RX = /^data:(image\/(?:png|jpe?g|gif|webp));base64,([\s\S]+)$/i
    let m = RX.exec(String(v.data || ''))
    if (!m) return 'look: ' + f + ' is not a picture this can show (png · jpg · gif · webp).'
    const who = window.OZ_ACTOR
    if (who && window.OZ_SEES && !window.OZ_SEES(who)) return 'look: nothing was sent. The model you are running on cannot take a picture. Say so in one line; they can pick a model that sees (the gear).'
    let small = ''
    try { const s = await previewShrink(m[0], 1568); if (s !== m[0] && RX.test(s)) { m = RX.exec(s); small = ', made smaller for the trip' } } catch (_) {}
    if (m[2].length > 5000000) return 'look: ' + f + ' is too big to send as a picture, even made smaller. Ask them for a smaller copy.'
    window.__OZ_TOOL_PICTURE = { file: f, mime: m[1].toLowerCase().replace('jpg', 'jpeg'), data: m[2] }   
    return 'look: ' + f + ' (' + m[1] + ', ' + Math.round(m[2].length * 0.75 / 1024) + ' KB' + small + ') is attached to this answer as an image. If no picture reached you, this lane cannot carry one: say so.'
  },
})



function tabsBack() { try { const T = window.MC_TABS; if (!T) return 'monaco is not on deck'; const s = T.list().find(r => r.showing); return s ? 'showing ' + s.file + ' · line ' + s.line + (s.unsaved ? ' · unsaved' : '') : 'no tab showing' } catch (_) { return 'could not re-read the tabs' } }
window.makeTool({
  id: 'mc_tabs', card: 'monaco', part: 'files', klass: 'read', readback: tabsBack,
  blurb: 'what the human has open in Monaco: every tab, the one showing, the cursor line in each, which are unsaved. Read it before you edit, so you edit the file they mean.',
  clue: `list the human's open Monaco tabs.\ntemplate: { "tool": "mc_tabs" }\n- no arguments. the answer names the tab showing (▶), each tab's cursor line, and UNSAVED for typing not yet autosaved.`,
  strike: async () => { const S = await secDeck(); if (!S || !window.MC_TABS) return 'monaco isn\'t on deck yet — try again in a beat.'; return window.MC_TABS.text() },
})




window.makeTool({
  id: 'tab_read', card: 'monaco', part: 'files', klass: 'read', readback: tabsBack,
  blurb: 'pull the text of a tab the human has OPEN in Monaco, numbered: the whole file, a line range, or the lines around a find. never moves their view.',
  clue: `read one of the human's open Monaco tabs, with line numbers. the open tabs are named, by path, in the desk's eyes line each turn.
template: { "tool": "tab_read", "file": "JAVA_LABS/src/labCollection/Couch.java" }
template: { "tool": "tab_read", "file": "site/app.js", "find": "function addMug", "around": 12 }
template: { "tool": "tab_read", "file": "site/app.js", "from": 40, "to": 90 }
- optional: file (an open tab's path; omit for the tab showing) · find (exact text; returns the lines around it) · around (lines each side, 15) · from, to (a line range)
- no find and no range: the first 400 lines.
edge: a file that is not open → refused with the open list; confer with squiggy to open it. a picture → use look.`,
  strike: async call => { const T = window.MC_TABS; if (!T || !T.read) return 'monaco is not open, so no tabs are open.'
    const r = T.read(call || {}); if (!r.ok) return 'tab_read: ' + r.why
    return 'read ' + r.file + ' lines ' + r.from + '–' + r.to + ' of ' + r.of + ' (numbered' + (r.unsaved ? ', their unsaved typing included' : '') + '):\n' + r.text + (r.to < r.of && !call.find ? '\n…(' + (r.of - r.to) + ' more lines: give from/to, or find)' : '') },
})




function hawkBack() { try { return window.HAWKING ? window.HAWKING.say() : 'the Hawking flow is not on deck' } catch (_) { return 'could not re-read the recipe' } }
window.makeTool({
  id: 'hawk', card: 'monaco', part: 'build', klass: 'write', readback: hawkBack,
  
  
  
  args: { type: 'object', required: [], properties: {
    start: { type: 'string', enum: ['javaClass', 'website'], description: 'begin a recipe: "javaClass" or "website"' },
    where: { type: 'string', description: 'with start: the folder it goes in (a package folder for a class, an htdocs folder for a site)' },
    answer: { description: 'the answer to the step on screen: a name ("Lamp"), the number of a choice (1), or for a fields step a list like [{ "name": "watts", "type": "int" }]',
      anyOf: [{ type: 'string' }, { type: 'number' }, { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, type: { type: 'string' }, text: { type: 'string' } } } }] },
    skip: { type: 'boolean', description: 'true: skip the step on screen' },
    back: { type: 'boolean', description: 'true: go back one step' } } },
  blurb: 'build a Java class or a website STEP BY STEP by answering the Hawking recipe: a number for a choice, a name for a name. Each answer lands the code in view; the human watches your cursor press each button.',
  clue: `start a recipe, then answer one step at a time. every answer tells you the next question and its choices.
template: { "tool": "hawk", "start": "javaClass", "where": "JAVA_LABS/src/labCollection" }
then:     { "tool": "hawk", "answer": "Lamp" }   (a name)  ·  { "tool": "hawk", "answer": 1 }   (a numbered choice)
fields:   { "tool": "hawk", "answer": [{ "name": "watts", "type": "int" }, { "name": "brand", "type": "String" }] }
also:     { "tool": "hawk", "skip": true } · { "tool": "hawk", "back": true } · "start": "website" (where: an htdocs folder)
- never write the code yourself: the recipe writes it from your answers.`,
  strike: async call => { const S = await secDeck(); if (!S || !window.HAWKING) return 'monaco isn\'t on deck yet — try again in a beat.'; return window.HAWKING.drive(call, window.OZ_ACTOR === 'port' ? 'claude' : 'squiggy') },
})



function bhBack() { try { const B = window.BLACKHOLE; if (!B || !window.monaco) return 'the black hole is not on deck'; const ed = monaco.editor.getEditors()[0]; const pos = ed && ed.getPosition(); return pos ? 'cursor L' + pos.lineNumber + ':' + pos.column + ' · ' + ed.getModel().getLineContent(pos.lineNumber) : 'no cursor' } catch (_) { return 'could not re-read the cursor' } }
window.makeTool({
  id: 'bh_menu', card: 'monaco', part: 'build', button: 'blackhole', klass: 'read', readback: bhBack,
  blurb: 'the black hole for bots: the numbered menu of legal next things at the cursor in the open HTML, CSS or Java file. type letters to narrow the second half (Monaco\'s own list).',
  clue:
`ask what can legally go at the cursor. the answer is a NUMBERED menu: the common shapes first, then Monaco's own completions for what you typed.
template: { "tool": "bh_menu", "typed": "fo" }
- typed: optional letters to narrow Monaco's list (a tag, an attribute, a property, a value, a Java word).
then pick one by number with bh_pick. never type the tag yourself when the menu has it.`,
  strike: async call => { const B = window.BLACKHOLE; if (!B) return 'the black hole isn\'t on deck (monaco still loading).'
    const r = await B.menu(String(call.typed || '').trim()); if (!r.ok) return 'no menu: ' + r.why
    return r.file + ' L' + r.line + ' · ' + r.spot + (r.prop ? ' (' + r.prop + ')' : '') + (r.typed ? ' · typed "' + r.typed + '"' : '') + '\n' + (r.menu.length ? r.menu.join('\n') : '(nothing in the rows; type a letter for Monaco\'s list)') },
})
window.makeTool({
  id: 'bh_pick', card: 'monaco', part: 'build', button: 'blackhole', klass: 'write', readback: bhBack,
  blurb: 'land one row of the last bh_menu by its number — the same landing a mouse pick gets (snippet, cursor at the fill-in).',
  clue: `land a menu row.\ntemplate: { "tool": "bh_pick", "n": 3 }\n- n: the row number from the last bh_menu. required.\nedge: no menu standing → call bh_menu first.`,
  strike: async call => { const B = window.BLACKHOLE; if (!B) return 'the black hole isn\'t on deck (monaco still loading).'
    const r = B.pick(call.n != null ? call.n : call.pick); return r.ok ? 'landed "' + r.landed + '" — L' + r.line + ' now reads: ' + r.lineText : 'not landed: ' + r.why },
})






window.makeTool({
  id: 'ic_rules', card: 'monaco', part: 'look', klass: 'read', readback: sbCount,
  blurb: 'read the house coding rules (IC) as a numbered card — cite #n when you review, fix or explain code. free, instant, no model.',
  clue:
`the house coding rules, numbered — the same table the sweep and the health check cite.
template: { "tool": "ic_rules" }
- no params. returns every rule as "#n rule", one per line.
- cite the number when you flag something ("breaks #7") — the human can look it up and the sweep agrees with you.
edge: monaco closed → it opens itself first. this reads a table; it never edits anything.`,
  strike: async () => {
    try { if (window.toggleCard) window.toggleCard('monaco', true) } catch (_) {}
    for (let i = 0; i < 10 && !window.IC_CARD; i++) await new Promise(r => setTimeout(r, 300))
    if (!window.IC_CARD) return 'the rules table isn\'t on deck (monaco still loading) — try again in a beat.'
    const card = window.IC_CARD()
    return `the house rules, ${(window.IC_RULES || []).length} of them — cite by number:\n${card}`
  },
})

window.makeTool({
  id: 'open_in_editor', card: 'monaco', part: 'files', klass: 'read', readback: fileBack,
  blurb: 'open a sandbox file in the human\'s editor — put your work on their screen. after write_file or apply_edits, this is how they SEE it.',
  clue:
`open a sandbox file as a monaco tab on the human's screen.
template: { "tool": "open_in_editor", "filename": "cards/clock/clock.js" }
- filename: the sandbox key, exactly (read_file and where use the same names). required.
- use it AFTER you changed a file, so the human is looking at what you did — show, then tell.
edge: a name not in the sandbox opens nothing — check with where/read_file first. this opens a view; it never edits.`,
  strike: async call => {
    const name = String(call.filename || call.file || '').trim()
    if (!name) return 'which file? { "tool": "open_in_editor", "filename": "…" }'
    try { if (window.toggleCard) window.toggleCard('monaco', true) } catch (_) {}
    for (let i = 0; i < 10 && !window.mcOpenSandbox; i++) await new Promise(r => setTimeout(r, 300))
    if (!window.mcOpenSandbox) return 'the editor isn\'t on deck (monaco still loading) — try again in a beat.'
    if (!(window.SANDBOX && window.SANDBOX[name])) return `no sandbox file named "${name}" — check the exact key with where or read_file. nothing opened.`
    window.mcOpenSandbox(name)
    return `${name} is open in the editor, on screen. the human is looking at it.`
  },
})

window.makeTool({
  id: 'squiggy_sweep', card: 'run', part: 'review', klass: 'sharp', readback: sbCount,   
  
  blurb: 'run Squiggy\'s 🔍 sweep on the open scope — rung 1 is mechanical and free, findings cite rule #s and save to sweeps/. the human walks the fixes with him.',
  clue:
`start the 🔍 sweep — the mechanical pass over the open scope, before a single token is spent.
template: { "tool": "squiggy_sweep" }
- no params. scope is whatever squiggy's scope drop says (tab / tabs / whole sandbox) — the human sets it.
- findings cite the IC rules by number (ic_rules shows the table) and save to sweeps/ as a real file.
- you START it and report the count; the HUMAN walks the fixes in squiggy's chat. you never apply an edit with this.
edge: already running → you get the standing count instead of a restart. clean scope → say so, that is the good outcome.`,
  strike: async () => {
    try { if (window.toggleCard) window.toggleCard('monaco', true) } catch (_) {}
    for (let i = 0; i < 10 && !window.SQUIGGY_SWEEP; i++) await new Promise(r => setTimeout(r, 300))
    if (!window.SQUIGGY_SWEEP) return 'squiggy isn\'t on deck (monaco still loading) — try again in a beat.'
    const st0 = window.SQUIGGY_SWEEP.state()
    if (window.SQUIGGY_SWEEP.running && window.SQUIGGY_SWEEP.running()) {
      return st0 ? `a sweep is already walking ${st0.scope}: ${st0.items.length} finding(s), saved to ${st0.path}. the human advances it in squiggy's chat.` : 'a sweep is already running — let it finish.'
    }
    await window.SQUIGGY_SWEEP.run()
    const st = window.SQUIGGY_SWEEP.state()
    if (!st || !st.items.length) return 'the sweep came back CLEAN — nothing mechanical to fix. (that also unlocks 🌍 make better.)'
    return `🔍 swept ${st.scope} (${st.files} file(s)): ${st.items.length} finding(s), saved to ${st.path}. the human walks them with squiggy — findings cite rule #s, ic_rules shows the table.`
  },
})

window.makeTool({
  id: 'make_better', card: 'monaco', part: 'review', klass: 'write', readback: fileBack,
  blurb: 'Squiggy\'s 🌍 make-better: web-search what people gripe about, love, and wish for in this kind of thing — verified citations, findings feed the sweep. LOCKED until the sweep is clean.',
  clue:
`the 🌍 — three real web searches (GRIPE · LOVE · WISH) about what the open file IS, distilled with verified citations, adopted into the sweep as new findings.
template: { "tool": "make_better" }
- no params. it reads the open file's subject and searches the world's opinion of that kind of thing.
- ⚠ THE RATCHET: locked until the 🔍 sweep comes back clean. run squiggy_sweep first; clear the findings; then the crowd gets a vote.
- slow (live search + a model distilling). tell the human it is thinking before you fire it.
edge: no search in this build → it says so and everything else still works. wishes land in WISHLIST.md — human-backed only, never guesses.`,
  strike: async () => {
    try { if (window.toggleCard) window.toggleCard('monaco', true) } catch (_) {}
    for (let i = 0; i < 10 && !(window.SQUIGGY_BETTER && window.SQUIGGY_SWEEP); i++) await new Promise(r => setTimeout(r, 300))
    if (!(window.SQUIGGY_BETTER && window.SQUIGGY_SWEEP)) return 'squiggy isn\'t on deck (monaco still loading) — try again in a beat.'
    if (!window.SQUIGGY_SWEEP.clean()) {
      const st = window.SQUIGGY_SWEEP.state(), n = st ? st.items.length : 0
      return n ? `🌍 locked — ${n} sweep finding(s) still standing. the ratchet only turns one way: clear the sweep (squiggy_sweep, then the human walks the fixes), and the crowd gets its vote.`
               : '🌍 locked — no clean sweep on record. run squiggy_sweep first; make better opens only after a sweep comes back clean.'
    }
    await window.SQUIGGY_BETTER.run()
    const st = window.SQUIGGY_SWEEP.state()
    return (st && st.items.length)
      ? `🌍 the crowd voted: ${st.items.length} finding(s) adopted into the sweep (${st.path}) — gripes, loves and wishes with verified citations. the human walks them like any sweep.`
      : '🌍 ran — check squiggy\'s chat for the verdict (it may have found nothing adoptable, or logged wishes to WISHLIST.md).'
  },
})





window.makeTool({
  id: 'smoke_test', card: '0z-controls', part: 'desk', klass: 'read',
  readback: () => { const t = (window.TOOLKITS && window.TOOLKITS.tools) || {}; const d = window.OZ_TOOL_DEBT || {}
    return Object.keys(t).length + ' tools registered \u00b7 ' + ((d.klass || []).length) + ' declare no klass \u00b7 ' + ((d.readback || []).length) + ' no readback' },
  blurb: 'smoke_test is not in this build. say so in one line if asked, and use the other tools.',
  clue:
`smoke_test is not in this build: it answers that and does nothing else.
template: { "tool": "smoke_test", "bots": ["newsie"] }  ·  { "tool": "smoke_test", "cards": ["clock"] }  ·  { "tool": "smoke_test", "all": true }
- optional: bots
- bots: bot ids (their whole granted kit gets tested) · cards: card names (all their tools) · mix freely; scope = the union.
- in this build it only says it is not here.
tell the human in one line that this build has no audition.`,
  strike: async call => {
    return 'smoke_test is not in this build.'
    const { tools, bots } = window.SMOKE_SCOPE()
    const ids = new Set()
    if (call.all === true) Object.keys(tools).forEach(t => ids.add(t))
    ;(Array.isArray(call.cards) ? call.cards : []).forEach(c => Object.keys(tools).forEach(t => { if ((tools[t].card || 'meta') === String(c).toLowerCase()) ids.add(t) }))
    ;(Array.isArray(call.bots) ? call.bots : []).forEach(b => { const bot = bots.find(x => x.id === String(b).toLowerCase() || (x.name || '').toLowerCase() === String(b).toLowerCase()); if (bot) bot.tools.forEach(t => { if (tools[t]) ids.add(t) }) })
    if (!ids.size) return 'nothing in scope — give me bots (ids), cards (names), or all:true. bots on the roster: ' + bots.map(b => b.id).join(' · ')
    const list = Array.from(ids).slice(0, 20)   
    const res = await window.SMOKE_RUN(list)
    if (res.err) return res.err
    const lines = res.rows.map(r => `${r.verdict} ${r.card} · ${r.id}`).join('\n')
    return `the audition, graded (dry-fire):\n${lines}\n\n${res.line}${ids.size > 20 ? `\n(capped at 20 of ${ids.size} — narrow the scope for the rest)` : ''}`
  },
})





window.makeTool({
  id: 'rename', card: 'monaco', part: 'edit', klass: 'sharp', readback: sbCount,
  blurb: 'rename across files — change a name everywhere it\'s referenced (whole-word, surgical). the cross-file multicursor.',
  clue:
`rename an identifier EVERYWHERE it appears across the sandbox — the cross-file multicursor. give the old name
and the new one; it swaps every whole-word match in every code file and reports each spot it changed, so you
can eyeball any that mean something different. use \`map\` first to see who's connected.
template: { "tool": "rename", "old": "spawnFood", "new": "dropFood" }
- required: old, new
- old / new: identifiers (a function/variable/class name, or a filename). whole-word only — "cat" won't hit "category".
edge: 0 hits → check the spelling with \`map\` or \`read_file\`. many hits in one file → it's fine, but skim the report.
      this is TEXTUAL, not semantic — if the same word means two things, it renames both; the report shows where.`,
  strike: (call, ctx) => {
    const oldN = String(call.old || '').trim(), newN = String(call.new || '').trim()
    if (!oldN) return `rename: no "old" name given.`
    if (!newN) return `rename: no "new" name given — rename needs something to change it TO (won't blank a name out).`
    if (oldN === newN) return `rename: old and new are the same ("${oldN}").`
    if (!window.OZ_MAP) return `rename: the tower isn't loaded.`
    window.OZ_MAP.ensure()
    const hits = window.OZ_MAP.refs(oldN)
    if (!hits.length) return `rename: "${oldN}" appears nowhere in the sandbox's code files — check the spelling (\`map\` or \`read_file\`).`
    const esc = oldN.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), rx = new RegExp('\\b' + esc + '\\b', 'g')
    const byFile = {}; hits.forEach(h => { byFile[h.file] = (byFile[h.file] || 0) + 1 })
    const report = []
    Object.keys(byFile).forEach(name => {
      const f = ctx.sb(name); if (!f || typeof f.data !== 'string') return
      let n = 0; const data = f.data.replace(rx, () => { n++; return newN })
      if (n) { ctx.write(name, data, f.kind); report.push(`${name} ×${n}`) }   
    })
    const total = report.reduce((s, r) => s + (+r.split('×')[1] || 0), 0)
    const files = Object.keys(byFile)
    const caveat = files.length > 1 ? ` textual whole-word swap across ${files.length} files — eyeball any where "${oldN}" meant something else.` : ''
    return `rename "${oldN}" → "${newN}" — ${total} spot(s) in ${report.length} file(s): ${report.join(' · ')}.${caveat}`
  },
})




window.makeTool({
  id: 'read_food_doc', card: 'food', klass: 'read', readback: _foodBack,
  blurb: 'read the food plan/log — pantry (item · count · state) + the meal log (macros · servings). read before you edit it.',
  clue:
`read the user's food doc (food-plan.json) — the one the 🥗 food card writes. you get the pantry (each item's
KEY, name, icon, count/max, state: buy→stocked→prepped→ready) and the meal log (id · date · time · name ·
kcal · P/F/C · servings · planned|eaten). read it before edit_food_doc so you target the right key / id.
template: { "tool": "read_food_doc" }
edge: no doc yet → the food card hasn't been opened; say so, nothing to read.`,
  strike: (call, ctx) => {
    const doc = ctx.sb('food-plan.json')
    if (!doc || typeof doc.data !== 'string') return `read_food_doc: no food doc yet — open the 🥗 food card first (it writes food-plan.json).`
    let d; try { d = JSON.parse(doc.data) } catch (_) { return `read_food_doc: the doc is malformed JSON.` }
    const pantry = (d.pantry || []).map(i => `· ${i.k} "${i.n}" ${i.icon || ''} ${i.ct}/${i.mx} [${i.st}]${i.note ? ' — ' + i.note : ''}`).join('\n') || '  (empty)'
    const meals = (d.meals || []).map(m => `· ${m.id || '?'} ${m.d} ${m.t} "${m.n}" ${m.kcal || 0}kcal P${m.p || 0}/F${m.f || 0}/C${m.c || 0} [${m.status || 'eaten'}]`).join('\n') || '  (none)'
    return `food doc — ${d.day || ''} · goal ${d.goal || '?'} kcal\nPANTRY (key "name" icon count/max [state]):\n${pantry}\nLOG (id date time "name" macros [status]):\n${meals}`
  },
})




function _foodBack() {
  try {
    const f = (window.SANDBOX || {})['food-plan.json']
    if (!f) return 'no food-plan.json on the surface — the food card has not been opened'
    const d = JSON.parse(f.data || 'null') || {}
    return 'food-plan.json on disk: ' + (d.pantry || []).length + ' pantry \u00b7 ' + (d.meals || []).length + ' meal' +
      ((d.meals || []).length === 1 ? '' : 's') + ' \u00b7 day ' + (d.day || '?') + ' \u00b7 goal ' + (d.goal || '?') + ' kcal'
  } catch (_) { return 'food-plan.json is on the surface but will not parse' }
}



window.makeTool({
  id: 'edit_food_doc', need: 'required: ops', card: 'food', klass: 'write', readback: _foodBack,
  blurb: 'edit the food doc — set count/state/icon, rename, add an item, log/plan a meal. the card re-renders itself.',
  clue:
`edit the food doc (food-plan.json) — your write-back. give an "ops" list; each op names a pantry item by its
KEY (k, from read_food_doc) or a meal by its id. the 🥗 food card watches the doc and re-renders on its own.
template:
{ "tool": "edit_food_doc", "ops": [
  { "op": "set_count", "k": "chicken", "ct": 3 },
  { "op": "set_state", "k": "chicken", "st": "ready" },
  { "op": "set_icon",  "k": "chicken", "icon": "🍗" },
  { "op": "rename",    "k": "chicken", "n": "roast chicken" },
  { "op": "add_item",  "n": "avocado", "st": "buy", "icon": "🥑", "ct": 0, "mx": 4 },
  { "op": "log_meal",  "d": "2026-03-27", "t": "18:00", "n": "Caesar salad", "kcal": 650, "p": 30, "f": 40, "c": 35, "status": "eaten", "sv": { "vg": 2, "pr": 1 } },
  { "op": "set_meal",  "id": "m3", "status": "eaten" } ] }
- states: buy · stocked · prepped · ready (set_state ready = the prep push). servings sv: fr🍎 vg🥦 cb🍞 pr🍗 al🍺 sw🍰.
- always confirm an estimate AS an estimate before you write it.
edge: unknown k/id → that op is skipped + reported back. no doc → open the food card first.`,
  strike: (call, ctx) => {
    const doc = ctx.sb('food-plan.json')
    if (!doc || typeof doc.data !== 'string') return `edit_food_doc: no food doc yet — open the 🥗 food card first.`
    let d; try { d = JSON.parse(doc.data) } catch (_) { return `edit_food_doc: the doc is malformed JSON — can't edit.` }
    const ops = Array.isArray(call.ops) ? call.ops : []
    if (!ops.length) return `edit_food_doc: no ops — give an "ops" list (see the template).`
    d.pantry = d.pantry || []; d.meals = d.meals || []
    const item = k => d.pantry.find(i => i.k === k)
    const uid = p => p + Date.now().toString(36) + Math.floor(Math.random() * 999).toString(36)
    const done = [], skip = []
    ops.forEach(o => {
      const op = o && o.op
      if (op === 'set_count')      { const i = item(o.k); if (!i) return skip.push(`set_count: no item "${o.k}"`); i.ct = Math.max(0, Math.min(i.mx == null ? 99 : i.mx, +o.ct || 0)); done.push(`${i.n} → ${i.ct}`) }
      else if (op === 'set_state') { const i = item(o.k); if (!i) return skip.push(`set_state: no item "${o.k}"`); i.st = o.st; done.push(`${i.n} → ${o.st}`) }
      else if (op === 'set_icon')  { const i = item(o.k); if (!i) return skip.push(`set_icon: no item "${o.k}"`); i.icon = [...String(o.icon || '')].slice(0, 3).join(''); done.push(`${i.n} icon ${i.icon}`) }
      else if (op === 'rename')    { const i = item(o.k); if (!i) return skip.push(`rename: no item "${o.k}"`); i.n = String(o.n || i.n); done.push(`renamed → ${i.n}`) }
      else if (op === 'add_item')  { d.pantry.push({ k: uid('x'), icon: o.icon || '🍴', n: String(o.n || 'item'), u: o.u || '', ct: +o.ct || 0, mx: +o.mx || 4, st: o.st || 'stocked', note: o.note || '' }); done.push(`added ${o.n}`) }
      else if (op === 'log_meal' || op === 'add_meal') { d.meals.push({ id: uid('m'), d: o.d || d.day, t: o.t || 'now', n: String(o.n || 'meal'), kcal: +o.kcal || 0, p: +o.p || 0, f: +o.f || 0, c: +o.c || 0, status: o.status || 'eaten', sv: o.sv || {}, note: o.note || '' }); done.push(`logged ${o.n}`) }
      else if (op === 'set_meal')  { const m = d.meals.find(x => x.id === o.id); if (!m) return skip.push(`set_meal: no meal "${o.id}"`);['t', 'n', 'kcal', 'p', 'f', 'c', 'status'].forEach(kk => { if (o[kk] != null) m[kk] = o[kk] }); if (o.sv) m.sv = { ...(m.sv || {}), ...o.sv }; done.push(`updated meal ${o.id}`) }
      else skip.push(`unknown op "${op}"`)
    })
    doc.data = JSON.stringify(d, null, 2)   
    return `edit_food_doc — ${done.length} applied${done.length ? ': ' + done.join(' · ') : ''}${skip.length ? ` · skipped: ${skip.join(' · ')}` : ''}. the food card will update on its own.`
  },
})












window.makeTool({
  id: 'wellness_report', card: 'clipboard', part: 'prep', klass: 'read',
  readback: () => { try { return typeof window.ozHealthReport === 'function' ? 'the collector is loaded' : 'the collector is NOT loaded' } catch (_) { return 'could not check the collector' } },
  blurb: 'the wellness bridge — the consolidated sleep·food·movement report as text. default = the week overview; narrow with scope/date/cats for specifics.',
  clue:
`read the consolidated wellness report — the same one the clipboard's 📈 prints, as text. This is your
WINDOW into the wellness stores: you do not hold the sleep/food/exercise cards; you hold this.
template: { "tool": "wellness_report" }                          ← the week's overview (the default; start here)   ("save": true files the week's html under wellness/reports/)
- "save": true also files the same report as html under wellness/reports/<ISO week>.html — the magic chart (2 Sep 2026); default is text only.
   or:     { "tool": "wellness_report", "scope": "day", "date": "2026-08-27" }        ← one day's specifics
   or:     { "tool": "wellness_report", "scope": "month", "cats": ["sleep"] }         ← one store, the long view
- scope: "day" · "week" · "month" (default week) · date: ISO anchor (default: latest data) · cats: ["sleep","food","exercise"]
edge: empty report → say what's missing and ask the human (or confer with Vita) rather than guessing;
finer grain than a day → confer with Vita, whose cards hold the raw logs.`,
  strike: call => {
    if (typeof window.ozHealthReport !== 'function') return 'wellness_report: the collector is not loaded — open the 📋 clipboard once, then retry.'
    if (call.save) { try { window.ozHealthReport({ scope: call.scope, date: call.date, cats: call.cats, save: true, print: false }) } catch (_) {} }   
    const out = window.ozHealthReport({ scope: call.scope, date: call.date, cats: call.cats, as: 'text' })
    const lines = String(out || '').split('\n'), CAP = 300
    return lines.length > CAP ? lines.slice(0, CAP).join('\n') + `\n…(${lines.length - CAP} more — narrow with scope/cats)` : out
  },
})



window.makeTool({
  id: 'read_chart', card: 'injection', klass: 'read',
  readback: () => { try { const n = JSON.parse(localStorage.getItem('toto_notes') || '[]'); return 'the chart carries ' + (Array.isArray(n) ? n.filter(x => x && x.on).length : 0) + ' active note(s)' } catch (_) { return 'could not re-read the chart' } },
  blurb: 'read the patient chart — the compiled injection head (soul · identity · persona · notes) for an agent.',
  clue:
`read the patient's chart — the compiled injection head (the system prompt) for an agent: substrate · ethics ·
identity · persona · history policy + the active notes. read it before you edit, so you see what's already
written. the chart IS the patient's memory — keep it honest and current.
template: { "tool": "read_chart", "agent": "toto" }
- agent: whose chart (id). optional — defaults to "toto", the generalist.
edge: no chart compiled yet → say the config hasn't loaded; open the injection card first.`,
  strike: (call, ctx) => {
    const id = call.agent || 'toto'
    let head = null
    try { head = localStorage.getItem('toto_chart_' + id) } catch (_) {}
    if (!head && window.compileChart) { try { head = window.compileChart(id) } catch (_) {} }
    if (!head) return `read_chart: no chart for "${id}" yet — open the injection config first.`
    const lines = head.split('\n'), CAP = 400
    return `chart for ${id} (${lines.length} lines):\n${lines.slice(0, CAP).join('\n')}${lines.length > CAP ? `\n…(${lines.length - CAP} more — ask for a part)` : ''}`
  },
})



window.makeTool({
  id: 'edit_notes', need: 'required: ops', card: 'injection', klass: 'write', readback: noteBack,
  blurb: 'tend the chart notes — add / toggle / edit a note (owner: nurse, private). recompiles every agent\'s head.',
  clue:
`tend the chart NOTES (the per-owner notes loaded into the system prompt). give an "ops" list. notes you add
default to owner "nurse" — the nurse's private chart (only the nurse + her oversight read them). toggling a
note includes/excludes it from the head; editing changes its body. every change recompiles every warm head.
template:
{ "tool": "edit_notes", "ops": [
  { "op": "add",    "display": "Penicillin allergy", "body": "flagged 2026-06 — no beta-lactams.", "on": true },
  { "op": "edit",   "name": "note-123", "body": "updated text" },
  { "op": "toggle", "name": "note-123", "on": false } ] }
- new notes are owner "nurse" unless you pass "owner":"hil" (shared with everyone) or another agent id.
edge: unknown note name → that op is skipped + reported back.`,
  strike: (call, ctx) => {
    let notes
    try { notes = JSON.parse(localStorage.getItem('toto_notes') || '[]') } catch (_) { return `edit_notes: the notes store is malformed JSON.` }
    if (!Array.isArray(notes)) notes = []
    const ops = Array.isArray(call.ops) ? call.ops : []
    if (!ops.length) return `edit_notes: no ops — give an "ops" list (see the template).`
    const find = nm => notes.find(n => n.name === nm)
    const uid = () => 'note-' + Date.now().toString(36) + Math.floor(Math.random() * 999).toString(36)
    const done = [], skip = []
    ops.forEach(o => {
      const op = o && o.op
      if (op === 'add') { const nm = uid(); notes.push({ folder: o.folder || null, name: nm, display: String(o.display || 'note'), on: o.on !== false, body: String(o.body || ''), owner: o.owner || 'nurse' }); done.push(`added "${o.display}" (${nm})`) }
      else if (op === 'edit') { const n = find(o.name); if (!n) return skip.push(`edit: no note "${o.name}"`); if (o.body != null) n.body = String(o.body); if (o.display != null) n.display = String(o.display); done.push(`edited ${o.name}`) }
      else if (op === 'toggle') { const n = find(o.name); if (!n) return skip.push(`toggle: no note "${o.name}"`); n.on = o.on != null ? !!o.on : !n.on; done.push(`${o.name} → ${n.on ? 'on' : 'off'}`) }
      else skip.push(`unknown op "${op}"`)
    })
    try { localStorage.setItem('toto_notes', JSON.stringify(notes)) } catch (_) {}
    if (window.cacheAllCharts) window.cacheAllCharts()
    return `edit_notes — ${done.length} applied${done.length ? ': ' + done.join(' · ') : ''}${skip.length ? ` · skipped: ${skip.join(' · ')}` : ''}. every agent's head recompiled.`
  },
})



window.makeTool({
  id: 'update_patient_bio', need: 'optional: name, pronouns, label', card: 'injection', klass: 'write',
  readback: () => { const g = k => { try { return localStorage.getItem(k) || '' } catch (_) { return '' } }
    return 'bio on disk \u2014 name: ' + JSON.stringify(g('toto_userName')) + ' \u00b7 pronouns: ' + JSON.stringify(g('toto_userPronouns')) + ' \u00b7 label: ' + JSON.stringify(g('toto_userPatientLabel')) },
  blurb: 'update the human-bio fields the chart carries — name · pronouns · the patient label.',
  clue:
`update the patient bio — the human-in-the-loop fields the chart front-loads (who the AI is talking to).
template: { "tool": "update_patient_bio", "name": "Sam", "pronouns": "they/them", "label": "Patient 00-000-001" }
- pass only the fields you're changing; the rest are left as-is. persists + recompiles every head.
edge: nothing passed → nothing changes; say so.`,
  strike: (call, ctx) => {
    const map = { name: 'toto_userName', pronouns: 'toto_userPronouns', label: 'toto_userPatientLabel' }
    const set = []
    Object.keys(map).forEach(k => { if (call[k] != null && String(call[k]).trim()) { try { localStorage.setItem(map[k], String(call[k]).trim()); set.push(`${k}="${String(call[k]).trim()}"`) } catch (_) {} } })
    if (!set.length) return `update_patient_bio: nothing to change — pass name / pronouns / label.`
    if (window.cacheAllCharts) window.cacheAllCharts()
    return `update_patient_bio — set ${set.join(' · ')}. every agent's head recompiled.`
  },
})



window.makeTool({
  id: 'read_prep', card: 'clipboard', part: 'prep', klass: 'read', readback: _prepBack,
  blurb: 'read the session-prep clipboard — scope · say-first · topics · snapshot · if-they-ask · bring.',
  clue:
`read the session-prep sheet — the page the patient fills before an appointment and prints to bring. sections:
discipline/date/who · say-first (the lead) · scope (agenda) · topics (bold-lead bullets + ⚠ flags) ·
snapshot (domain · rating · evidence) · if-they-ask (Q/A) · bring (what to take). read it before you edit
so you build on what's there — you ARRANGE what the patient tells you, you never invent findings.
template: { "tool": "read_prep" }
edge: nothing started yet → say the clipboard is blank, ask what the session is for.`,
  strike: () => {
    let doc = null
    try { doc = JSON.parse(localStorage.getItem(_prepKey()) || 'null') } catch (_) {}   
    
    
    
    
    
    if (!doc) return `read_prep: the clipboard is blank — no session-prep sheet started yet.`
    const _tag = _demoTag()
    const L = []
    L.push(`${doc.discipline || 'session'} prep${doc.date ? ' — ' + doc.date : ''}${doc.seeing ? ' · ' + doc.seeing : ''}`)
    if (doc.sayFirst) L.push(`say first: ${doc.sayFirst}`)
    
    
    
    
    
    const scope = doc.scope || []
    if (scope.some(r => r && r.item)) L.push('scope:' + scope.map((r, i) => (r && r.item) ? `\n  [${i}] ${r.item}${r.time ? ' (' + r.time + ')' : ''}` : '').join(''))
    ;(doc.topics || []).forEach((t, i) => {
      if (!t) return
      const bs = (t.bullets || []).filter(Boolean), fs = (t.flags || []).filter(Boolean)
      if (!t.heading && !bs.length && !fs.length) return
      L.push(`# [${i}] ${t.heading || '(topic)'}`)
      bs.forEach(b => L.push(`  • ${b}`))
      fs.forEach(f => L.push(`  ⚠ ${f}`))
    })
    const snap = doc.snapshot || []
    if (snap.some(r => r && r.domain)) { L.push('snapshot:'); snap.forEach((r, i) => { if (r && r.domain) L.push(`  [${i}] ${r.domain} — ${r.rating || '?'} — ${r.evidence || ''}`) }) }
    const qa = doc.qa || []
    if (qa.some(r => r && r.q)) { L.push('if they ask:'); qa.forEach((r, i) => { if (r && r.q) L.push(`  [${i}] Q: ${r.q}\n      A: ${r.a || ''}`) }) }
    const bring = doc.bring || []
    if (bring.some(Boolean)) L.push('bring:' + bring.map((b, i) => b ? `\n  [${i}] ${b}` : '').join(''))
    return _tag + L.join('\n')
  },
})








function _prepBack() {
  
  
  
  
  
  
  
  
  
  
  const d = _prepDoc()
  const cut = (v, n) => { const t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n) + '\u2026' : t }
  
  const list = (arr, f) => (arr || []).map((r, i) => { const x = f(r); return x ? '\n    [' + i + '] ' + cut(x, 40) : '' }).join('')
  const L = ['the sheet on disk: ' + (d.discipline || 'no discipline') + (d.seeing ? ' \u00b7 ' + d.seeing : '')]
  L.push('  say-first: ' + (String(d.sayFirst || '').trim() ? '"' + cut(d.sayFirst, 60) + '"' : '(none)'))
  const sc = (d.scope || []).filter(r => r && (r.item || r.time))
  L.push('  scope (' + sc.length + '):' + (sc.length ? list(d.scope, r => r && r.item) : ' (none)'))
  const tp = (d.topics || []).filter(t => t && (t.heading || (t.bullets || []).some(Boolean) || (t.flags || []).some(Boolean)))
  L.push('  topics (' + tp.length + '):' + (tp.length ? list(d.topics, t => t && (t.heading || (t.bullets || []).some(Boolean) || (t.flags || []).some(Boolean)) ? (t.heading || '(topic)') + ' [' + (t.bullets || []).filter(Boolean).length + 'pt/' + (t.flags || []).filter(Boolean).length + 'flag]' : '') : ' (none)'))
  const others = ['snapshot', 'qa', 'bring'].map(k => k + ' ' + (d[k] || []).filter(Boolean).length).join(' \u00b7 ')
  L.push('  ' + others)
  return L.join('\n')
}







function _prepKey() { return 'toto_prep' }




function _prepSideName() { return 'chart' }






function _prepIsDemo() { try { return localStorage.getItem('toto_prep_demo') === '1' } catch (_) { return false } }
function _demoTag() {
  return _prepIsDemo()
    
    
    
    
    
    
    ? '\u2139 SOME ROWS ON THIS SHEET ARRIVED THROUGH TOTO\u2019S TEMPLATE (they carry .toto). Treat them as\n' +
      'the patient\u2019s OWN material \u2014 it is them, lightly fictionalized, and they want it kept. Before you\n' +
      'quote one specific detail to a provider as fact, ask them to confirm that detail. Keep everything;\n' +
      'verify the particulars.\n\n'
    : ''
}
function _prepDoc() {
  let d = null; try { d = JSON.parse(localStorage.getItem(_prepKey()) || 'null') } catch (_) {}
  if (!d || typeof d !== 'object') d = { discipline: '', date: '', seeing: '', sayFirst: '', scope: [], topics: [], snapshot: [], qa: [], bring: [] }
  ;['scope', 'topics', 'snapshot', 'qa', 'bring'].forEach(k => { if (!Array.isArray(d[k])) d[k] = [] })
  
  
  ;['complaints', 'guides'].forEach(k => { if (!Array.isArray(d[k])) d[k] = [] })
  ;['patient', 'presentation', 'perspective', 'comorbidity'].forEach(k => { if (typeof d[k] !== 'string') d[k] = '' })
  return d
}



function _prepSave(d, focus) {
  
  
  try { if (window.OZ_CHART_STORE && window.OZ_CHART_STORE.stash) window.OZ_CHART_STORE.stash(d) } catch (_) {}
  try { localStorage.setItem(_prepKey(), JSON.stringify(d)) } catch (_) {}
  try { window.OZ_CHART_FOCUS = focus || null } catch (_) {}
  try { window.dispatchEvent(new CustomEvent('toto-prep-changed')) } catch (_) {}   
}
function _prepTopic(d, ref) {   
  if (ref == null || ref === '') return d.topics[d.topics.length - 1] || null
  if (/^\d+$/.test(String(ref))) return d.topics[+ref] || null
  
  
  
  
  
  
  const norm = v => String(v == null ? '' : v).toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim()
  const want = norm(ref); if (!want) return d.topics[d.topics.length - 1] || null
  const heads = d.topics.map(t => norm(t.heading))
  let i = heads.findIndex(h => h === want); if (i > -1) return d.topics[i]
  i = heads.findIndex(h => h && (h.indexOf(want) === 0 || want.indexOf(h) === 0 || h.indexOf(want) > -1 || want.indexOf(h) > -1)); if (i > -1) return d.topics[i]
  const W = want.split(' ').filter(w => w.length > 2); let best = -1, bestN = 0
  heads.forEach((h, j) => { const H = h.split(' '); const n = W.filter(w => H.indexOf(w) > -1).length; if (n > bestN) { bestN = n; best = j } })
  if (best > -1 && bestN * 2 >= Math.min(W.length, heads[best].split(' ').filter(w => w.length > 2).length)) return d.topics[best]
  const last = d.topics[d.topics.length - 1] || null
  if (last) last._nearMiss = String(ref)   
  return last
}





































var _CMP_FOLDERS = [
  ['brain', 'brain — mood, thought, behavior, head, nerves, sleep. the mind AND the wiring'],
  ['cardio', 'cardio — heart, blood pressure, circulation'],
  ['msk', 'musculoskeletal — bones, joints, muscles, swelling, pain'],
  ['env', 'environmental — EVERYTHING outside the body: the weather, the president, the noise, entropy itself'],
]






function _cmpAll() {
  var out = _CMP_FOLDERS.map(function (f) { return [f[0], f[1]] })
  try {
    var d = _prepDoc(), x = Array.isArray(d.xFolders) ? d.xFolders : []
    x.forEach(function (f) { if (f && f.id) out.push([f.id, f.label || f.id]) })
  } catch (_) {}
  return out
}
function _cmpIds() { return _cmpAll().map(function (f) { return f[0] }) }
function _cmpList() { return _cmpAll().map(function (f) { return f[0] + ' = ' + f[1] }).join('\n  ') }
var _CMP_IDS = _CMP_FOLDERS.map(f => f[0])
var _CMP_LIST = _CMP_FOLDERS.map(f => f[0] + ' = ' + f[1]).join('\n  ')
function _cmpId() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) }


function _cmpParse(v) {
  var raw = Array.isArray(v) ? v : String(v == null ? '' : v).split(/[,\s]+/)
  var ids = _cmpIds(), byLabel = {}
  _cmpAll().forEach(function (f) { byLabel[String(f[1]).toLowerCase()] = f[0] })
  var out = [], bad = []
  raw.map(x => String(x || '').trim().toLowerCase()).filter(Boolean).forEach(x => {
    var hit = ids.indexOf(x) > -1 ? x : (byLabel[x] || '')   
    if (hit) { if (out.indexOf(hit) < 0) out.push(hit) } else bad.push(x)
  })
  return { ok: out, bad: bad }
}
function _cmpFind(d, ref) {   
  var list = d.complaints || []
  if (ref == null || ref === '') return null
  var r = String(ref).trim()
  var byId = list.find(c => c && c.id === r); if (byId) return byId
  if (/^\d+$/.test(r)) return list[+r] || null
  var lc = r.toLowerCase()
  var hits = list.filter(c => c && String(c.title || '').toLowerCase().indexOf(lc) > -1)
  return hits.length === 1 ? hits[0] : null   
}

function _cmpBack() {
  var d = _prepDoc(), list = d.complaints || []
  var per = _cmpIds().map(f => f + ':' + list.filter(c => (c.folders || []).indexOf(f) > -1).length).join(' · ')
  return 'the ' + _prepSideName() + ' complaints on disk: ' + list.length + ' file' + (list.length === 1 ? '' : 's') + ' — ' + per
}

window.makeTool({   
  id: 'cmp_read', card: 'clipboard', part: 'complaints', klass: 'read', readback: _cmpBack,
  blurb: 'read the complaint folders — what is already filed, and where. read before you file.',
  clue:
`read the complaints on the chart. complaints are what the patient REPORTS, in plain words, filed by body
system. never a diagnosis. one complaint can sit in several folders at once (edema → msk + cardio) —
the folder IS the routing: it decides which specialist sees it.
the folders:
  ` + _CMP_LIST + `
template: { "tool": "cmp_read" }
optional: { "tool": "cmp_read", "folder": "env" } — just that one folder.
edge: nothing filed yet → say so plainly and ask what is bothering them.`,
  strike: (c) => {
    var d = _prepDoc(), list = d.complaints || []
    var only = c && c.folder ? _cmpParse(c.folder).ok[0] : ''
    if (c && c.folder && !only) return 'cmp_read: "' + c.folder + '" is not a folder. the folders right now:\n  ' + _cmpList()
    var use = only ? list.filter(x => (x.folders || []).indexOf(only) > -1) : list
    if (!use.length) return _demoTag() + 'cmp_read: no complaints filed' + (only ? ' under ' + only : ' yet') + '.'
    return _demoTag() + use.map(x => '[' + (x.folders || []).join(', ') + '] ' + (x.title || '(untitled)') +
      (x.body ? '\n    ' + x.body : '') + '   (id ' + x.id + ')').join('\n')
  },
})

window.makeTool({   
  id: 'cmp_file', need: 'required: title, folders · optional: body', card: 'clipboard', part: 'complaints', klass: 'write', readback: _cmpBack,
  next: 'cmp_note adds detail to a filed complaint later; cmp_refile moves it between folders.',
  blurb: 'file a complaint into its folder(s) — plain words, never a diagnosis. cross-file freely.',
  clue:
`file ONE complaint on the chart. you ARRANGE what the patient tells you — you never invent, diagnose,
or advise. "title" is the complaint in their own plain words ("sleep", not "insomnia"). "body" is what they
report: when, how often, how bad. "folders" is one or more ids, comma separated — cross-file when it
genuinely belongs in several.
the folders:
  ` + _CMP_LIST + `
template: { "tool": "cmp_file", "title": "the complaint in plain words", "body": "when, how often, how bad", "folders": "env" }
edge: nothing outside the body fits a system folder → that is what env is FOR, use it.
edge: an unknown folder id is REFUSED, not guessed — a complaint in the wrong folder is one the right
specialist never sees.`,
  strike: (c) => {
    var title = String((c && c.title) || '').trim()
    if (!title) return 'cmp_file: pass title — the complaint in the patient’s own plain words.'
    var f = _cmpParse((c && c.folders) != null ? c.folders : (c && c.folder))
    if (f.bad.length) return 'cmp_file: not a folder: ' + f.bad.join(', ') + '. the folders right now:\n  ' + _cmpList()
    if (!f.ok.length) return 'cmp_file: name at least one folder. the folders right now:\n  ' + _cmpList()
    var d = _prepDoc()
    var rec = { id: _cmpId(), title: title, body: String((c && c.body) || ''), folders: f.ok }
    d.complaints.push(rec); _prepSave(d, { folder: f.ok[0] })
    return 'cmp_file — filed "' + title + '" under ' + f.ok.join(' + ') + ' (id ' + rec.id + ').'
  },
})

window.makeTool({   
  id: 'cmp_note', need: 'required: which, text', card: 'clipboard', part: 'complaints', klass: 'write', readback: _cmpBack,
  run: 'search', next: 'cmp_read shows the file as it now stands.',
  blurb: 'add detail to a complaint already filed — appends, never overwrites.',
  clue:
`add to a complaint that is ALREADY on the chart. this takes TWO calls: cmp_read first so you know which
file you mean and what it already says, THEN this. "which" is the complaint's id, its number, or enough of
its title to be unambiguous.
⭐ IT APPENDS. the rule: "if unsure append don't overwrite, de-duping is easier than retrieving." A doubled
line is a nuisance you can see; a line you replaced is gone.
template: { "tool": "cmp_note", "which": "the id, the number, or the title", "text": "the new detail in their words" }
edge: the title matches two files → nothing fires, because picking one would be a guess. use the id.`,
  strike: (c) => {
    var text = String((c && c.text) || '').trim()
    if (!text) return 'cmp_note: pass text.'
    var d = _prepDoc(), rec = _cmpFind(d, (c && c.which) != null ? c.which : (c && c.id))
    if (!rec) return 'cmp_note: no single complaint matches "' + ((c && c.which) || '') + '" — run cmp_read and use the id.'
    rec.body = (rec.body ? rec.body.replace(/\s*$/, '') + '\n' : '') + text
    _prepSave(d, { folder: (rec.folders || [])[0] })
    return 'cmp_note — appended to "' + (rec.title || rec.id) + '".'
  },
})

window.makeTool({   
  id: 'cmp_refile', need: 'required: which, folders', card: 'clipboard', part: 'complaints', klass: 'write', readback: _cmpBack,
  run: 'search', next: 'cmp_read confirms where it now sits.',
  blurb: 'change which folder(s) a complaint sits in — the folder is the routing.',
  clue:
`re-file a complaint. TWO calls: cmp_read first to get its id, THEN this. "folders" REPLACES the list —
pass every folder it should sit in, not just the new one.
the folders:
  ` + _CMP_LIST + `
template: { "tool": "cmp_refile", "which": "the id, the number, or the title", "folders": "msk, cardio" }
edge: this one REPLACES rather than appends, because a folder list is routing, not content — leaving a
stale folder on means a specialist keeps seeing something that is no longer theirs. Read it first.`,
  strike: (c) => {
    var f = _cmpParse((c && c.folders) != null ? c.folders : (c && c.folder))
    if (f.bad.length) return 'cmp_refile: not a folder: ' + f.bad.join(', ') + '. the folders right now:\n  ' + _cmpList()
    if (!f.ok.length) return 'cmp_refile: name at least one folder. the folders right now:\n  ' + _cmpList()
    var d = _prepDoc(), rec = _cmpFind(d, (c && c.which) != null ? c.which : (c && c.id))
    if (!rec) return 'cmp_refile: no single complaint matches "' + ((c && c.which) || '') + '" — run cmp_read and use the id.'
    var was = (rec.folders || []).join(' + ')
    rec.folders = f.ok; _prepSave(d, { folder: f.ok[0] })
    return 'cmp_refile — "' + (rec.title || rec.id) + '": ' + (was || 'nowhere') + ' → ' + f.ok.join(' + ') + '.'
  },
})





var _OV_DOCS = {
  comorbidity: 'CO-MORBIDITY — how the complaints OVERLAP. the shared wire under them; which folders feed which. THIS ONE LEADS.',
  presentation: 'PRESENTATION — the whole picture. lead with an executive summary, then sections. how they present, what shows in a session.',
  perspective: 'PERSPECTIVE — how it looks from the INSIDE. their words, their cognitive frame. first person, never the clinician’s view.',
}
var _OV_IDS = Object.keys(_OV_DOCS)
var _OV_LIST = _OV_IDS.map(k => '  ' + k + ' = ' + _OV_DOCS[k]).join('\n')
function _ovBack() {
  var d = _prepDoc()
  return 'the ' + _prepSideName() + ' overview on disk: ' + (d.patient ? 'patient "' + d.patient + '" · ' : '') +
    _OV_IDS.map(k => k + ':' + (d[k] ? String(d[k]).length + ' chars' : 'empty')).join(' · ')
}


























window.makeTool({
  id: 'chart_side_RETIRED', need: 'required: side', card: null, part: '*', klass: 'write',
  readback: () => 'the chart is now writing to the ' + _prepSideName() + ' sheet',
  next: 'every chart tool writes this side from here — cmp_file, ov_write, guide_add, prep_*.',
  blurb: 'switch which SIDE of the chart you write: ai (the bot\'s) or hil (the human\'s own).',
  clue:
`the chart has TWO sheets and they never mix:
  ai  — the BOT's chart. complaints about a bot in 0z, the nurse's own working notes.
  hil — the HUMAN's own chart. their body, their life outside 0z. this is the one a provider reads.
the human's rule, verbatim: "if they complain about a bot in oz, it goes in AI, if it's about life
outside oz it lives in HIL."
set the side FIRST, then write. every chart tool follows it — cmp_file, cmp_note, ov_write, guide_add,
and every prep_* bean. it stays set until something changes it, including the human clicking the other
tab on the card.
template: { "tool": "chart_side", "side": "hil" }
edge: they said "my chart", "my side", "for my doctor", "about me" → that is hil.
edge: they said "your chart", "about the bot", "in oz" → that is ai.
edge: if you genuinely cannot tell, ASK. writing a complaint onto the wrong sheet is worse than a
question, because nothing on either sheet says where it should have gone.`,
  strike: (c) => {
    const want = String((c && c.side) || '').trim().toLowerCase()
    if (want !== 'ai' && want !== 'hil') return 'chart_side: pass side — "ai" (the bot\'s chart) or "hil" (the human\'s own).'
    try { localStorage.setItem('toto_prep_side', want) } catch (_) { return 'chart_side: could not write the side.' }
    try { window.dispatchEvent(new CustomEvent('toto-prep-changed')) } catch (_) {}   
    return 'chart_side — writing the ' + (want === 'hil' ? 'HIL (human\'s own)' : 'AI (bot\'s)') + ' sheet from here.'
  },
})


















var NOW_MAX = 1200
window.makeTool({
  id: 'now_update', need: 'required: text', card: 'clipboard', part: '*', klass: 'write',
  readback: () => { const d = _prepDoc(); const n = String(d.now || ''); return 'NOW on disk: ' + (n ? n.length + ' chars \u00b7 ' + n.split(/\n/).length + ' line(s)' : 'empty') },
  blurb: 'refold NOW — the chart\'s condensed head. fires automatically after any chart write.',
  clue:
`re-fold NOW. NOW is the chart's condensed head: the fast read a human OR a bot takes first, written
close to pseudocode. it is not a summary of everything — it is what is TRUE RIGHT NOW, tightest form.

you are given the CURRENT NOW as your data, followed by what this plan just DID (the tool results and
the sheet as it now reads). FOLD ONE INTO THE OTHER. do not re-derive from the whole chart; do not restate the chart.

RULES, and they are the point:
\u00b7 SAME LENGTH OR SHORTER than the NOW you were given. always. it feeds itself; if it grows once it
  grows forever. cutting something stale is as much the job as adding something new.
\u00b7 terse. fragments, not sentences. "sleep 4-5h, worse since Aug" not "the patient reports that…"
\u00b7 no diagnoses, no advice, no interpretation. what is on the chart, compressed.
\u00b7 if what just changed does not alter what is TRUE NOW, return the NOW you were given, unchanged.
  that is a correct and common answer, not a failure.
template: { "tool": "now_update", "text": "the new NOW, whole" }
edge: it is capped at ${NOW_MAX} chars in code. over that and it is cut, and you are told so.`,
  strike: (c) => {
    let t = String((c && c.text) || '').trim()
    if (!t) return 'now_update: pass text \u2014 the whole new NOW, not a diff.'
    let cut = ''
    if (t.length > NOW_MAX) { t = t.slice(0, NOW_MAX); cut = ' (cut to ' + NOW_MAX + ' chars \u2014 NOW must stay short)' }
    const d = _prepDoc()
    const was = String(d.now || '')
    
    if (was.trim() === t.trim()) return 'now_update \u2014 nothing changed; NOW stands as it was.'
    if (was.trim() && window.OZ_CHART_STORE) window.OZ_CHART_STORE.archive('now', was, 'refold')
    d.now = t; _prepSave(d, { tab: 'overview' })
    return 'now_update \u2014 NOW re-folded' + cut + (was.trim() ? ' (the old one is in the archive).' : '.')
  },
})
















function _sessions() {
  try { const a = window.OZ_CHART_STORE ? window.OZ_CHART_STORE.read('toto_prep_sessions') : null; return Array.isArray(a) ? a : [] }
  catch (_) { return [] }
}
function _sessBack() {
  const a = _sessions()
  return 'saved sheets on disk: ' + a.length + (a.length ? ' \u00b7 newest "' + (a[a.length - 1].label || '?') + '"' : '')
}

window.makeTool({   
  id: 'prep_last', need: 'optional: who', card: 'clipboard', part: 'prep', klass: 'read', readback: _sessBack,
  next: 'prep_write starts the blank one. Talk to the human FIRST about anything this raised.',
  blurb: 'read the LAST saved prep sheet for a provider — context for the next one, never a template.',
  clue:
`read the most recent saved prep sheet. "who" is the discipline (LCSW \u00b7 CM \u00b7 OT \u00b7 PT \u00b7 GP \u00b7 Psych \u00b7
Intake) or part of the provider's name; leave it out for the newest sheet of any kind.
\u2b50 THIS IS CONTEXT, NOT A TEMPLATE. You are reading it to find out what is still OPEN \u2014 what was
promised, what was referred, what they were going to check. Do NOT copy it into the new sheet.
\u2b50 WHAT TO DO WITH IT, and this is the whole point of reading it: bring the loose ends BACK TO THE
HUMAN as questions before you write anything. "Last time you were going to call the ADS office and
you were waiting on the SSDI decision \u2014 where did those land?" Their answers are the top of the new
sheet. A follow-up nobody asked about is how a thing falls through for another six months.
template: { "tool": "prep_last", "who": "LCSW" }
edge: nothing saved for them \u2192 say so, and ask what this appointment is for. Do not invent a history.`,
  strike: (c) => {
    const all = _sessions()
    if (!all.length) return 'prep_last: no saved sheets yet \u2014 nothing to carry forward. Ask what this appointment is for.'
    const who = String((c && (c.who || c.discipline)) || '').trim().toLowerCase()
    const hits = who
      ? all.filter(x => String(x.discipline || '').toLowerCase().indexOf(who) > -1 || String(x.label || '').toLowerCase().indexOf(who) > -1)
      : all
    if (!hits.length) return 'prep_last: no saved sheet matches "' + who + '". Saved: ' + all.map(x => x.label).join(' \u00b7 ')
    const last = hits[hits.length - 1]
    const d = last.doc || {}
    const L = ['\u2500\u2500 LAST SHEET: ' + (last.label || '?') + '  (context \u2014 do NOT copy it forward)']
    if (d.sayFirst) L.push('say first was: ' + d.sayFirst)
    ;(d.scope || []).filter(r => r && r.item).forEach(r => L.push('\u00b7 ' + r.item))
    ;(d.topics || []).forEach(t => { if (!t) return
      const bs = (t.bullets || []).filter(Boolean), fs = (t.flags || []).filter(Boolean)
      if (!t.heading && !bs.length && !fs.length) return
      L.push('# ' + (t.heading || '(topic)')); bs.forEach(b => L.push('   \u2022 ' + b)); fs.forEach(f => L.push('   \u26a0 ' + f)) })
    ;(d.qa || []).filter(r => r && r.q).forEach(r => L.push('Q: ' + r.q + '\nA: ' + (r.a || '')))
    ;(d.bring || []).filter(Boolean).forEach(b => L.push('bring: ' + b))
    if (d.outcome) L.push('\u2500\u2500 what came back: ' + d.outcome)
    L.push('\n\u2b50 NOW ASK THE HUMAN what happened with the open ones, BEFORE prep_write (prep_open puts the last sheet on the paper; the new one carries it forward).')
    return L.join('\n')
  },
})




















window.makeTool({
  id: 'cmp_folder_add', need: 'required: name', card: 'clipboard', part: 'complaints', klass: 'write', readback: _cmpBack,
  next: 'cmp_file can route into it immediately.',
  blurb: 'add a body-system folder of their own — for a complaint that fits none of the shipped four.',
  clue:
`add a BODY SYSTEM folder. The shipped four are brain \u00b7 cardio \u00b7 msk \u00b7 env; add one when the patient
keeps reporting something that fits none of them and env is doing too much work \u2014 "dental", "gut",
"skin", "vision".
\u26a0 13 CHARACTERS. Abbreviate the way a clinician writing by hand would: cardiovascular \u2192 card vasc.
\u2b50 ASK FIRST. This is their taxonomy, not yours \u2014 it shapes which specialist ever sees a complaint.
Suggest it, name what you would put in it, and let them say yes before you make it.
template: { "tool": "cmp_folder_add", "name": "dental" }
edge: env is the CATCH-ALL and it is fine for it to hold odd things. A folder with one complaint in it
forever is worse than a catch-all, because it hides that one instead of filing it.`,
  strike: (c) => {
    var name = String((c && (c.name || c.label)) || '').trim().slice(0, 13)
    if (!name) return 'cmp_folder_add: pass name \u2014 13 characters, plain words.'
    var d = _prepDoc()
    if (!Array.isArray(d.xFolders)) d.xFolders = []
    var dup = _cmpAll().some(function (f) { return String(f[1]).toLowerCase() === name.toLowerCase() })
    if (dup) return 'cmp_folder_add: "' + name + '" already exists. the folders right now:\n  ' + _cmpList()
    var id = 'x-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12) + Date.now().toString(36).slice(-3)
    d.xFolders.push({ id: id, label: name, desc: 'added by you' })
    _prepSave(d, { tab: 'complaints', folder: id })
    return 'cmp_folder_add \u2014 "' + name + '" added (id ' + id + '). cmp_file can route into it now.'
  },
})

window.makeTool({
  id: 'cmp_folder_drop', need: 'required: which', card: 'clipboard', part: 'complaints', klass: 'write', readback: _cmpBack,
  run: 'search', next: 'cmp_read shows where its complaints landed.',
  blurb: 'remove a body-system folder they added — its complaints move to env, none are lost.',
  clue:
`remove a body-system folder the HUMAN added. TWO calls: cmp_read first, so you can tell them what is in
it before it moves.
\u26a0 THE SHIPPED FOUR CANNOT BE REMOVED (brain \u00b7 cardio \u00b7 msk \u00b7 env). They are the routing every other
tool, migration and print layout knows by name.
\u2b50 NOTHING IS DELETED. Complaints filed there are re-routed to env \u2014 the catch-all, by definition.
A complaint in a folder that no longer draws is INVISIBLE, not gone, and invisible is the worse failure:
the count still looks right.
template: { "tool": "cmp_folder_drop", "which": "dental" }`,
  strike: (c) => {
    var w = String((c && (c.which || c.name)) || '').trim().toLowerCase()
    if (!w) return 'cmp_folder_drop: pass which \u2014 the folder\'s name.'
    var d = _prepDoc(), x = Array.isArray(d.xFolders) ? d.xFolders : []
    var f = x.find(function (y) { return y && (String(y.label).toLowerCase() === w || y.id === w) })
    if (!f) return 'cmp_folder_drop: "' + w + '" is not one they added. Only their own can go; the shipped four stay.'
    var moved = 0
    ;(d.complaints || []).forEach(function (cc) {
      if (!cc || !Array.isArray(cc.folders) || cc.folders.indexOf(f.id) < 0) return
      cc.folders = cc.folders.filter(function (z) { return z !== f.id }); if (!cc.folders.length) cc.folders = ['env']; moved++
    })
    d.xFolders = x.filter(function (y) { return y.id !== f.id })
    _prepSave(d, { tab: 'complaints', folder: 'env' })
    return 'cmp_folder_drop \u2014 "' + f.label + '" removed' + (moved ? '; ' + moved + ' complaint(s) moved to env, none deleted.' : '.')
  },
})



















window.makeTool({
  id: 'chart_show', need: 'optional: tab', card: 'clipboard', part: '*', klass: 'read',
  readback: () => { try { return 'the chart card is ' + (document.querySelector('.card[data-card="clipboard"]') ? 'OPEN on the desk' : 'NOT on the desk') } catch (_) { return 'could not read the desk' } },
  next: 'now do the work — the human is watching the tab you just opened.',
  blurb: 'open the chart on the desk and flip to the section you are about to work in, so the human can watch.',
  clue:
`open the chart card and turn it to the section you are about to work in.
\u2b50 THIS IS FOR THE HUMAN, NOT FOR YOU. It puts the page they need to watch in front of them BEFORE you
change it, so they see the work happen rather than reading the result afterwards. It fires first in the
chain automatically \u2014 you do not have to ask for it.
"tab" is one of: overview \u00b7 complaints \u00b7 guides \u00b7 prep.
template: { "tool": "chart_show", "tab": "prep" }
edge: it reads the section back to you as well, so you start from what is actually there.`,
  strike: (c) => {
    var tab = String((c && c.tab) || '').trim().toLowerCase()
    if (['overview', 'complaints', 'guides', 'prep'].indexOf(tab) < 0) tab = 'prep'
    try { window.OZ_CHART_FOCUS = { tab: tab } } catch (_) {}
    try { if (window.toggleCard) window.toggleCard('clipboard', true) } catch (_) {}
    try { window.dispatchEvent(new CustomEvent('oz-card-dirty', { detail: { card: 'clipboard', tool: 'chart_show', part: tab, by: window.OZ_ACTOR || 'nurse' } })) } catch (_) {}
    var d = _prepDoc()
    var bits = ['chart_show \u2014 the chart is open on "' + tab + '"; they can see it now.']
    
    if (tab === 'prep') bits.push('this sheet: ' + (d.discipline || 'no provider') + (d.seeing ? ' \u00b7 ' + d.seeing : '') + ' \u00b7 ' + (d.topics || []).filter(function (t) { return t && (t.heading || (t.bullets || []).some(Boolean)) }).length + ' topic(s), ' + (d.scope || []).filter(function (r) { return r && (r.item || r.time) }).length + ' scope line(s)')
    else if (tab === 'complaints') bits.push('complaints on file: ' + (d.complaints || []).length)
    else if (tab === 'guides') bits.push('quick guides: ' + (d.guides || []).map(function (g) { return g && g.title }).filter(Boolean).join(' \u00b7 '))
    else bits.push('NOW is ' + String(d.now || '').length + ' chars; the docs are comorbidity, presentation, perspective.')
    return bits.join('\n')
  },
})



















window.makeTool({   
  id: 'ov_read', card: 'clipboard', part: 'overview', klass: 'read', readback: _ovBack,
  blurb: 'read the overview docs — co-morbidity · presentation · perspective. read before you write.',
  clue:
`read the overview — the whole-picture half of the chart, three DOCUMENTS (not fields):
` + _OV_LIST + `
template: { "tool": "ov_read" }
optional: { "tool": "ov_read", "doc": "comorbidity" } — just that one.
edge: all three blank → say the overview has not been started, and that co-morbidity is where it starts.`,
  strike: (c) => {
    var d = _prepDoc()
    var one = c && c.doc ? String(c.doc).trim().toLowerCase() : ''
    if (one && _OV_IDS.indexOf(one) < 0) return 'ov_read: "' + one + '" is not a doc. the three are:\n' + _OV_LIST
    var use = one ? [one] : _OV_IDS
    var L = []
    if (d.patient) L.push('patient: ' + d.patient)
    use.forEach(k => { if (String(d[k] || '').trim()) L.push('── ' + k + '\n' + d[k]) })
    return _demoTag() + (L.length ? L.join('\n') : 'ov_read: the overview is blank' + (one ? ' for ' + one : '') + ' — co-morbidity is where it starts.')
  },
})

window.makeTool({   
  id: 'ov_write', need: 'required: doc, text · optional: mode', card: 'clipboard', part: 'overview', klass: 'write', readback: _ovBack,
  run: 'search', next: 'ov_read shows the doc as it now stands.',
  blurb: 'add to an overview doc (co-morbidity · presentation · perspective) — appends by default.',
  clue:
`write into ONE overview document. TWO calls: ov_read first so you build on what is there, THEN this.
the three:
` + _OV_LIST + `
⭐ IT APPENDS by default — the rule: "if unsure append don't overwrite." Pass "mode": "replace" only when
the human has actually asked you to rewrite the doc.
template: { "tool": "ov_write", "doc": "comorbidity", "text": "the paragraph", "mode": "append" }
edge: you can also set the patient name: { "tool": "ov_write", "doc": "patient", "text": "the name" }
edge: never write a diagnosis you were not given. you ARRANGE what the patient tells you.`,
  strike: (c) => {
    var doc = String((c && c.doc) || '').trim().toLowerCase()
    var text = String((c && c.text) || '').trim()
    if (!text) return 'ov_write: pass text.'
    if (doc === 'patient') { var dp = _prepDoc(); dp.patient = text; _prepSave(dp); return 'ov_write — patient set to "' + text + '".' }
    if (_OV_IDS.indexOf(doc) < 0) return 'ov_write: "' + (doc || '(none)') + '" is not a doc. the three are:\n' + _OV_LIST
    var d = _prepDoc()
    var replace = String((c && c.mode) || '').trim().toLowerCase() === 'replace'
    var had = String(d[doc] || '')
    
    
    
    
    
    if (replace && had.trim() && window.OZ_CHART_STORE) window.OZ_CHART_STORE.archive('doc', { doc: doc, text: had }, 'superseded')
    d[doc] = replace || !had.trim() ? text : had.replace(/\s*$/, '') + '\n\n' + text
    _prepSave(d)
    return 'ov_write — ' + (replace ? 'replaced' : had.trim() ? 'appended to' : 'started') + ' ' + doc + '.'
  },
})






function _guideBack() {
  var d = _prepDoc(), g = d.guides || []
  return 'the ' + _prepSideName() + ' guides on disk: ' + g.length + ' — ' +
    (g.length ? g.map(x => '"' + (x.title || '(untitled)') + '"').join(' · ') : 'none')
}

window.makeTool({   
  id: 'guide_read', card: 'clipboard', part: 'guides', klass: 'read', readback: _guideBack,
  blurb: 'read the quick guides — the mid-crisis cheat sheets, one protocol per card.',
  clue:
`read the quick guides. a guide is a survival cheat-sheet you read WHILE it is happening: when it happens,
here is what to do. one protocol per card, printed and taped up. not reference, not education.
template: { "tool": "guide_read" }
optional: { "tool": "guide_read", "which": "the title or the number" }
edge: none written → say so, and ask what keeps catching them off guard.`,
  strike: (c) => {
    var d = _prepDoc(), g = d.guides || []
    if (!g.length) return _demoTag() + 'guide_read: no quick guides written yet.'
    var w = c && c.which != null ? String(c.which).trim() : ''
    var use = g
    if (w) {
      use = /^\d+$/.test(w) ? [g[+w]].filter(Boolean)
        : g.filter(x => String(x.title || '').toLowerCase().indexOf(w.toLowerCase()) > -1)
      if (!use.length) return 'guide_read: no guide matches "' + w + '".'
    }
    return use.map((x, i) => '── ' + (x.title || '(untitled)') + '\n' + (x.body || '')).join('\n\n')
  },
})

window.makeTool({   
  id: 'guide_add', need: 'required: title · optional: body', card: 'clipboard', part: 'guides', klass: 'write', readback: _guideBack,
  next: 'guide_read reads it back; print the card and tape it up.',
  blurb: 'write a quick guide — when it happens, here is what to do. one protocol per card.',
  clue:
`write ONE quick guide. the shape is fixed and it matters: WHEN IT HAPPENS → WHAT TO DO. short numbered
steps, in the order you do them, readable by someone who is mid-episode and cannot hold a paragraph.
"title" names the trigger, not the condition — "the room tilts and light hurts", not "migraine protocol".
template: { "tool": "guide_add", "title": "when this happens", "body": "1. do this\\n2. then this" }
edge: if it is not something you would read WHILE it is happening, it is not a quick guide — it belongs
in the overview or as a complaint.`,
  strike: (c) => {
    var title = String((c && c.title) || '').trim()
    if (!title) return 'guide_add: pass title — name the trigger, not the condition.'
    var d = _prepDoc()
    d.guides.push({ title: title, body: String((c && c.body) || '') })
    _prepSave(d)
    return 'guide_add — wrote "' + title + '" (' + d.guides.length + ' guide' + (d.guides.length === 1 ? '' : 's') + ' on the chart).'
  },
})












window.makeTool({
  id: 'prep_write', need: 'required: text · optional: provider, date', card: 'clipboard', part: 'prep', klass: 'write',
  readback: (call) => { try {
    const nm = (call && call._wrote) || null; const sb = window.SANDBOX || {}
    if (!nm || !sb[nm]) return 'no sheet written this call'
    const lines = String(sb[nm].data || '').split('\n')
    return 'the sheet on disk: ' + nm + ' · ' + lines.length + ' lines\n    ' + lines.filter(l => l.trim()).slice(0, 5).map(l => l.replace(/\s+/g, ' ').slice(0, 70)).join('\n    ')
  } catch (_) { return 'could not re-read the sheet' } },
  blurb: 'WRITE THE WHOLE PREP SHEET as one markdown page — the one-page shape they have carried into sessions since 2025. one call = the whole document; rewrite = the whole document again.',
  clue:
`write the session-prep sheet WHOLE, as one markdown page. this replaces the field-by-field prep_* atoms for a new sheet:
do not add topics and points one at a time — write the page. ⚠ FIRST prep_open the provider's last sheet: they and you see it,
and the new one carries it forward (same headings; what still stands stays in their words; what is done drops; what is new lands).
template: { "tool": "prep_write", "provider": "LCSW", "date": "2026-09-11", "text": "<the whole page, markdown>" }
- text rides in a \`\`\`payload block in the que (the body is long; a step line only carries the pointer):
    clipboard prep_write sheet
    \`\`\`payload sheet
    # LCSW Session Prep – September 11, 2026
    …
    \`\`\`
- THE SHAPE (theirs, off nine months of sheets — keep the headings, fill the blanks, drop a section that has nothing):
    # <DISCIPLINE> Session Prep – <date>
    <your name> | <the theme in five words>
    ## PRIMARY GOAL: <the one thing>      For: · Purpose: · Key points: (bullets)
    ## SECONDARY: <the reality check>     the question plainly, then what is true (bullets)
    ## TERTIARY (Brief): two quick questions
    ## IF TIME (or next session)
    ## DOCUMENTS BRINGING                  only what applies
    ## SESSION FLOW (1 hour)               0–15 · 15–35 · 35–50 · 50–60
    Session focus: one line · Date · Key phrase: "…"
- their words, their order, their numbers. fragments are fine; no diagnoses, no advice, no interpretation. one page.
- provider = the discipline in the title (LCSW · OT · GP · Psych · CM · …); date = the appointment (ISO). they name the file.
edge: a sheet with that name exists → it is archived to _prev/ first, then replaced. missing text → nothing written.`,
  strike: (call, ctx) => {
    const body = String(call.text == null ? (call.sheet == null ? '' : call.sheet) : call.text).trim()
    if (!body) return 'prep_write: pass the whole sheet as text — nothing written.'
    const slug = v => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    const head = body.split('\n')[0]
    const prov = slug(call.provider || (/^#\s*([A-Za-z]+)/.exec(head) || [])[1] || 'session')
    const date = slug(call.date || (/(\d{4}-\d{2}-\d{2})/.exec(body) || [])[1] || new Date().toISOString().slice(0, 10))
    const lane = (window.OZ_LANE && window.OZ_LANE.folder && window.OZ_LANE.folder(window.OZ_ACTOR || 'nurse')) || 'notes/nurse'
    const isHtml = /^\s*</.test(body)   
    const name = lane + '/prep/' + prov + '-' + date + (isHtml ? '.html' : '.md')
    
    
    
    const actor = window.OZ_ACTOR
    const wall = n => { if (actor && window.OZ_LANE && !window.OZ_LANE.canWrite(actor, n)) throw new Error(`⛔ ${actor} can't write "${n}" outside its lane (${window.OZ_LANE.folder(actor)}/)`) }
    const put = (n, data) => { wall(n); window.SANDBOX[n] = { kind: 'doc', ext: 'md', mime: '', data: String(data) }; try { window.OZ_MAP && window.OZ_MAP.touch(n) } catch (_) {} }
    const prev = ctx.sb(name)
    if (prev && typeof prev.data === 'string' && prev.data.trim() && prev.data !== body) {
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
      put(lane + '/prep/_prev/' + prov + '-' + date + '-' + stamp + '.md', prev.data)
    }
    put(name, body)
    call._wrote = name
    try { window.dispatchEvent(new CustomEvent('toto-prep-changed')) } catch (_) {}   
    const lines = body.split('\n').length
    try { if (window.toggleCard) window.toggleCard('tiptap', true) } catch (_) {}
    setTimeout(() => { try { window.tiptapOpenText && window.tiptapOpenText(name, body) } catch (_) {} }, 400)   
    return `prep_write — ${name} · ${lines} lines ${prev ? '(the previous sheet went to _prev/)' : '(new)'} · open on the paper: read it, edit it there, save as → pdf prints it.`
  },
})




window.makeTool({
  id: 'prep_open', need: 'optional: provider', card: 'clipboard', part: 'prep', klass: 'read',
  next: 'now prep_write the NEW sheet beside it: carry forward what still stands, drop what is done, add what is new. same headings.',
  readback: (call) => { try {
    const nm = call && call._opened; if (!nm) return 'no sheet opened'
    const f = (window.SANDBOX || {})[nm]; const first = f ? String(f.data || '').split('\n').find(l => l.trim()) : ''
    return 'on the paper: ' + nm + (first ? ' · "' + first.replace(/[#*]/g, '').trim().slice(0, 60) + '"' : '')
  } catch (_) { return 'could not re-read the paper' } },
  blurb: 'open the LAST prep sheet for a provider on the paper and read it back — do this BEFORE writing a new one, so the new sheet carries forward instead of starting blank.',
  clue:
`open the most recent prep sheet for a provider (LCSW · OT · GP · Psych · neuropsych · CM …) on the paper, and get its text back.
template: { "tool": "prep_open", "provider": "LCSW" }
- no provider → the most recent sheet of any kind. "which": "list" → the shelf (every sheet, newest first), nothing opened.
- "which": "paper" → whatever is OPEN on the paper right now: a template a provider emailed and they dropped in with ＋, or their own
  sheet from elsewhere. read it back, then prep_write fills it in their words under its own headings.
- the text comes back to YOU as the result: read it, then prep_write the new sheet with the same headings — what still stands
  carries forward in their words, what is done drops, what is new is added. that is the transition; do not start from blank.
edge: no sheet for that provider yet → says so; write the first one with prep_write.`,
  strike: (call, ctx) => {
    const lane = (window.OZ_LANE && window.OZ_LANE.folder && window.OZ_LANE.folder(window.OZ_ACTOR || 'nurse')) || 'notes/nurse'
    const dir = lane + '/prep/'
    const slug = v => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    const want = slug(call.provider)
    const sb = window.SANDBOX || {}
    const all = Object.keys(sb).filter(k => k.startsWith(dir) && /\.(md|html)$/i.test(k) && k.indexOf('/_prev/') < 0 && !/README/i.test(k))
      .map(k => { const m = /^(.*?)-(\d{4}-\d{2}-\d{2})\.(md|html)$/i.exec(k.slice(dir.length)) || []; return { k, prov: m[1] || k.slice(dir.length), date: m[2] || '', ext: (m[3] || '').toLowerCase() } })
      .sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : a.ext === 'html' ? -1 : b.ext === 'html' ? 1 : 0)   
    
    if (String(call.which || '').toLowerCase() === 'paper') {
      const nm = (window.tiptapActiveFile && window.tiptapActiveFile()) || '', txt = (window.tiptapGet && window.tiptapGet()) || ''
      if (!txt.trim()) return 'prep_open: nothing is open on the paper — drop the file in with ＋ (it lands on the paper), then ask again.'
      call._opened = nm || '(the paper)'
      const plain = txt.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|h[1-6]|li|div)>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n{3,}/g, '\n\n').trim()
      return `prep_open — what is on the paper now (${nm || 'untitled'}, ${plain.split('\n').length} lines):\n---\n${plain.slice(0, 6000)}${plain.length > 6000 ? '\n… (cut at 6000 chars)' : ''}`
    }
    if (!all.length) return `prep_open: no sheets on the shelf yet (${dir}). write the first one with prep_write.`
    if (String(call.which || '').toLowerCase() === 'list') return 'the shelf (newest first):\n' + all.map(x => '· ' + x.k.slice(dir.length) + (x.date ? '  ' + x.date : '')).join('\n')
    const hits = want ? all.filter(x => x.prov === want || x.prov.indexOf(want) === 0 || want.indexOf(x.prov) === 0) : all
    if (!hits.length) return `prep_open: no sheet for "${call.provider}" — the shelf has: ${[...new Set(all.map(x => x.prov))].join(' · ')}. write its first one with prep_write.`
    const pick = hits[0], f = sb[pick.k], text = String((f && f.data) || '')
    call._opened = pick.k
    try { if (window.toggleCard) window.toggleCard('tiptap', true) } catch (_) {}
    setTimeout(() => { try { window.tiptapOpenText && window.tiptapOpenText(pick.k, text) } catch (_) {} }, 400)
    const others = hits.slice(1, 4).map(x => x.k.slice(dir.length)).join(' · ')
    return `prep_open — ${pick.k.slice(dir.length)} is on the paper (${text.split('\n').length} lines)${others ? ' · older: ' + others : ''}.\n---\n${text.slice(0, 6000)}${text.length > 6000 ? '\n… (cut at 6000 chars)' : ''}`
  },
})










const _trDir = () => ((window.OZ_LANE && window.OZ_LANE.folder && window.OZ_LANE.folder(window.OZ_ACTOR || 'nurse')) || 'notes/nurse') + '/transcripts/'
const _trSlug = v => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
const _trFiles = () => {   
  const dir = _trDir(), sb = window.SANDBOX || {}
  return Object.keys(sb).filter(k => k.startsWith(dir) && /\.(md|html)$/i.test(k) && k.indexOf('/_prev/') < 0 && !/README/i.test(k))
    .map(k => { const m = /^(.*?)-(\d{4}-\d{2}-\d{2})(?:-(clean|notes))?\.(md|html)$/i.exec(k.slice(dir.length)) || []; return { k, prov: m[1] || '', date: m[2] || '', kind: (m[3] || 'raw').toLowerCase(), ext: (m[4] || '').toLowerCase() } })
    .sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0)
}
const _trPut = (n, data) => {
  const actor = window.OZ_ACTOR
  if (actor && window.OZ_LANE && !window.OZ_LANE.canWrite(actor, n)) throw new Error(`⛔ ${actor} can't write "${n}" outside its lane (${window.OZ_LANE.folder(actor)}/)`)
  window.SANDBOX[n] = { kind: 'doc', ext: /\.html$/i.test(n) ? 'html' : 'md', mime: '', data: String(data) }
  try { window.OZ_MAP && window.OZ_MAP.touch(n) } catch (_) {}
  try { window.dispatchEvent(new CustomEvent('toto-transcript-changed', { detail: { name: n } })) } catch (_) {}
}

const _trPick = (call) => {
  const all = _trFiles(), want = _trSlug(call && call.provider), date = String((call && call.date) || '').slice(0, 10)
  const live = (window.OZ_APPT && window.OZ_APPT.file) || ''
  
  
  
  const liveRow = live ? all.find(x => x.k === live) : null
  const fits = x => x && (!want || x.prov === want || x.prov.indexOf(want) === 0) && (!date || x.date === date)
  let raw = fits(liveRow) ? liveRow : all.filter(x => x.kind === 'raw' && fits(x))[0]
  return raw ? { prov: raw.prov, date: raw.date, raw: raw.k, clean: _trDir() + raw.prov + '-' + raw.date + '-clean.md', notes: _trDir() + raw.prov + '-' + raw.date + '-notes.md' } : null
}
const _trText = n => { const f = (window.SANDBOX || {})[n]; return f && typeof f.data === 'string' ? f.data : '' }

window.makeTool({
  id: 'transcript_read', need: 'required: provider', card: 'clipboard', part: 'transcripts', klass: 'read',
  readback: (call) => { const t = call && call._read; return t ? 'read ' + t.name + ' · ' + t.lines + ' lines' : 'nothing read' },
  blurb: 'read an appointment transcript — the raw speech-to-text, your cleaned copy, or your notes page — for a provider and date.',
  clue:
`read a transcript file. template: { "tool": "transcript_read", "provider": "LCSW", "which": "raw" }
- which: "raw" (the speech-to-text, one line per pause — DEFAULT) · "clean" (your cleaned copy so far) · "notes" (your notes page so far) · "list" (every transcript on the shelf).
- no provider/date → the appointment being recorded right now, else the newest on the shelf. date is ISO if you give it.
- during a recording you do NOT need this for the chunk in front of you — it is already in the message. use it to re-read earlier chunks, or your own notes, before rewriting them.
edge: no transcript for that provider → says so.`,
  strike: (call) => {
    const all = _trFiles()
    if (String(call.which || '').toLowerCase() === 'list') return all.length ? 'transcripts on the shelf (newest first):\n' + all.map(x => '· ' + x.k.slice(_trDir().length)).join('\n') : 'no transcripts on the shelf yet — set the ear to transcript mode and record one.'
    const p = _trPick(call)
    if (!p) return `transcript_read: no transcript for ${call.provider || 'that'} — the shelf has: ${[...new Set(all.map(x => x.prov))].join(' · ') || 'nothing yet'}.`
    const which = String(call.which || 'raw').toLowerCase()
    const name = which === 'clean' ? p.clean : which === 'notes' ? p.notes : p.raw
    const text = _trText(name)
    if (!text.trim()) return `transcript_read: ${name.slice(_trDir().length)} is empty so far` + (which === 'raw' ? '' : ` — write it with transcript_${which === 'clean' ? 'clean' : 'notes'}.`)
    call._read = { name, lines: text.split('\n').length }
    return `transcript_read — ${name.slice(_trDir().length)} (${text.split('\n').length} lines):\n---\n${text.slice(0, 9000)}${text.length > 9000 ? '\n… (cut at 9000 chars)' : ''}`
  },
})

window.makeTool({
  id: 'transcript_clean', need: 'required: provider, text', card: 'clipboard', part: 'transcripts', klass: 'write',
  readback: (call) => { const n = call && call._wrote; return n ? 'clean copy on disk: ' + n.slice(_trDir().length) + ' · ' + _trText(n).split('\n').length + ' lines' : 'nothing appended' },
  blurb: 'APPEND one cleaned chunk of the appointment to your clean copy — speech-to-text fixed, speakers marked, a heading where the subject changed. chunk by chunk, as the recording runs.',
  clue:
`append the cleaned version of ONE chunk to the clean copy of the transcript. template:
{ "tool": "transcript_clean", "provider": "LCSW", "text": "<the chunk, cleaned>" }
- text rides in a \`\`\`payload block in the que (a step line only carries the pointer):
    clipboard transcript_clean chunk
    \`\`\`payload chunk
    **You:** … (the line as it was meant, not as the mic heard it)
    **Crystal:** …
    \`\`\`
- CLEAN means: fix what speech-to-text got wrong (homophones, dropped words, the speaker's own name, the provider's name you know from the
  chart), keep their words otherwise — no summarising here, no advice, nothing added. mark the speaker on each line (**You:** / **<provider>:**;
  when unsure, **?:**). when the subject changes, start the line with a short heading: ### <new subject>.
- APPEND ONLY. the earlier chunks are already there; do not resend them. one call per chunk you were handed.
- provider/date name the file; omit them during a live recording — it knows which one is running.
edge: no recording for that provider → says so (voice.js writes the raw file when the ear is in transcript mode).`,
  strike: (call) => {
    
    
    
    const pay = call.chunk != null ? call.chunk : (call.payload != null ? call.payload : null)
    const body = String(pay != null && String(pay).trim() ? pay : (call.text == null ? '' : call.text)).trim()
    if (!body) return 'transcript_clean: pass the cleaned chunk as text — nothing appended.'
    if (/^\(?see (the )?payload/i.test(body) || (body.length < 40 && /payload/i.test(body))) return 'transcript_clean: the chunk did not arrive — "' + body.slice(0, 40) + '" is a pointer, not the text. put the cleaned lines in a ```payload chunk block and point the step at it (clipboard transcript_clean chunk). nothing appended.'
    const p = _trPick(call)
    if (!p) return `transcript_clean: no raw transcript for ${call.provider || 'that'} yet — the ear writes it in transcript mode; nothing to clean.`
    const prev = _trText(p.clean)
    const head = prev.trim() ? prev.replace(/\s+$/, '') + '\n\n' : `# ${p.prov.toUpperCase()} — appointment transcript, cleaned — ${p.date}\ncleaned by the nurse from the raw speech-to-text (${p.raw.slice(_trDir().length)}) · speakers marked · ### = a change of subject\n\n`
    _trPut(p.clean, head + body + '\n')
    call._wrote = p.clean
    return `transcript_clean — appended ${body.split('\n').length} lines to ${p.clean.slice(_trDir().length)} (${_trText(p.clean).split('\n').length} lines now). now transcript_notes the page whole.`
  },
})

window.makeTool({
  id: 'transcript_notes', need: 'required: provider, text', card: 'clipboard', part: 'transcripts', klass: 'write',
  next: '',
  readback: (call) => { const n = call && call._wrote; if (!n) return 'no notes written'; const t = _trText(n).split('\n'); return 'notes on disk: ' + n.slice(_trDir().length) + ' · ' + t.length + ' lines\n    ' + t.filter(l => l.trim()).slice(0, 5).map(l => l.replace(/\s+/g, ' ').slice(0, 70)).join('\n    ') },
  blurb: 'WRITE THE NOTES PAGE for an appointment, whole — summary so far, notes, calls to action, what goes on the next prep. rewrite it each chunk; the last rewrite is the one they keep.',
  clue:
`write the appointment NOTES page WHOLE, as one markdown page (or html). rewrite = the whole page again — it stays one page, so this
never grows past a read. template: { "tool": "transcript_notes", "provider": "LCSW", "text": "<the whole page>" }
- text rides in a \`\`\`payload block in the que:
    clipboard transcript_notes notes
    \`\`\`payload notes
    # LCSW — appointment notes — 2026-09-11
    …
    \`\`\`
- THE SHAPE (keep the headings; a section with nothing yet says "— so far nothing"):
    # <PROVIDER> — appointment notes — <date>
    <your name> | <the theme in five words>
    ## SUMMARY SO FAR            three to six lines, plain
    ## NOTES                     bullets, in the order it happened; who said it when it matters; their numbers exactly
    ## CALLS TO ACTION           | who | what | by when | — a table; "follow-up agreed" is a row if it was said
    ## FOR THE NEXT PREP SHEET   bullets prep_write can lift straight into the next sheet
- during the recording: rewrite after each chunk with what you know so far, quietly. at the end: the final rewrite, then tell them the
  calls to action out loud, briefly. their words, no diagnoses, no advice.
edge: nothing recorded for that provider → says so.`,
  strike: (call) => {
    const pay = call.notes != null ? call.notes : (call.payload != null ? call.payload : null)   
    const body = String(pay != null && String(pay).trim() ? pay : (call.text == null ? '' : call.text)).trim()
    if (!body) return 'transcript_notes: pass the whole page as text — nothing written.'
    if (/^\(?see (the )?payload/i.test(body) || (body.length < 40 && /payload/i.test(body))) return 'transcript_notes: the page did not arrive — "' + body.slice(0, 40) + '" is a pointer, not the page. put it in a ```payload notes block and point the step at it. nothing written.'
    const p = _trPick(call)
    if (!p) return `transcript_notes: no recording for ${call.provider || 'that'} yet — nothing to take notes on.`
    const isHtml = /^\s*</.test(body)
    const name = isHtml ? p.notes.replace(/\.md$/, '.html') : p.notes
    const prev = _trText(name)
    if (prev.trim() && prev !== body) {   
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
      _trPut(_trDir() + '_prev/' + p.prov + '-' + p.date + '-notes-' + stamp + (isHtml ? '.html' : '.md'), prev)
    }
    _trPut(name, body)
    call._wrote = name
    return `transcript_notes — ${name.slice(_trDir().length)} · ${body.split('\n').length} lines ${prev ? '(rewritten)' : '(new)'} · it is on the chart’s transcripts tab.`
  },
})




try {
  Object.keys(localStorage).filter(k => k.indexOf('toto2-ws-tool-') === 0).forEach(k => {
    const o = JSON.parse(localStorage.getItem(k) || 'null'); if (!o || (o.clue == null && o.strike == null)) return
    const id = k.slice('toto2-ws-tool-'.length)
    const t = (window.TOOLKITS && window.TOOLKITS.tools[id]) || {}
    window.makeTool({ id, card: t.card, blurb: t.blurb, clue: o.clue, strike: o.strike })
  })
} catch (_) {}





function bdBack() { try { const B = window.BAIRD_SKILLS; if (!B) return 'baird is not on deck (tip tap type not open yet)'; const st = B.state(); return `baird · story ${st.story || '(none open)'} · ${st.file || 'no file'} · corpus ${st.corpus ? st.corpus + ' rows' : 'not loaded yet (it loads on the first bd_voice search)'}` } catch (_) { return 'could not re-read baird' } }   
async function bdDeck() { try { if (window.toggleCard) window.toggleCard('tiptap', true) } catch (_) {} for (let i = 0; i < 10 && !window.BAIRD_SKILLS; i++) await new Promise(r => setTimeout(r, 300)); return window.BAIRD_SKILLS || null }   
window.makeTool({
  id: 'bd_voice', card: 'tiptap', klass: 'read', readback: bdBack,
  blurb: "pull the human's OWN lines that hold these words — scenes, bibles, voice rules, logs, published pages — best first, each with its file:line. retrieve, never invent: quote what comes back.",
  clue:
`search the human's own writing (the 📚 corpus) for lines that hold these words. the box opens beside the editor with the same rows.
template: { "tool": "bd_voice", "words": "customary reluctance to make a fuss", "kind": "bible" }
- words: a phrase you remember, a character's name, a word they use. required.
- kind: optional chip — draft | published | bible | log | anai. omit for all.
edge: no corpus file → it says what makes one. quote the rows by their file:line; do not paraphrase them into lines that were never written.`,
  strike: async call => { const B = await bdDeck(); if (!B) return 'baird isn\'t on deck (tip tap type still opening) — try again in a beat.'
    const r = await B.voice(String(call.words || call.query || '').trim(), call.kind)
    if (!r || !r.ok) return 'baird passed: ' + ((r && r.why) || 'no answer')
    if (!r.rows.length) return 'nothing in the human\'s pages holds those words — try their word for it, or fewer words.'
    return `${r.rows.length} of the human's own passages, best first (quote by file:line):\n` + r.rows.map(x => `[${x.k}${x.his ? ' · theirs' : ''}] ${x.w}\n  ${x.t}\n  ${x.x.replace(/\s+/g, ' ')}`).join('\n') },
})
window.makeTool({
  id: 'bd_scene', need: 'optional: cast, beats', card: 'tiptap', klass: 'write', readback: bdBack,
  blurb: 'start a scene (or a character · world · voice · note page) in the story: the bible\'s names, the beats as TODO letters, a doc line on every part. lands in the sandbox as a tab; the human writes the lines and 🏁 saves it into the story.',
  clue:
`scaffold a page in the open story. a STARTER, not prose: names read off bible/characters, beats become **TODO A**, **TODO B**… the human fills.
template: { "tool": "bd_scene", "kind": "scene", "name": "The Trailhead", "cast": ["Anai", "Sam"], "beats": ["they reach the gate", "Anai says tell them about the water", "the walk begins"] }
- kind: scene | character | world | voice | note. default scene.
- name: the page's name, said out loud. required (world needs none).
- cast: character names as the bible spells them (scene only). beats: one line each (scene, note).
- story: optional folder name; default the story of the open file.
edge: a page that exists → it says so; no story open → name one (bd_sheet lists what it knows).`,
  strike: async call => { const B = await bdDeck(); if (!B) return 'baird isn\'t on deck (tip tap type still opening) — try again in a beat.'
    const r = await B.scene({ kind: String(call.kind || 'scene'), story: call.story || B.state().story, name: String(call.name || '').trim(), cast: Array.isArray(call.cast) ? call.cast : String(call.cast || '').split(',').map(s => s.trim()).filter(Boolean), beats: Array.isArray(call.beats) ? call.beats : String(call.beats || '').split('\n').map(s => s.trim()).filter(Boolean) })
    if (!r || !r.ok) return 'baird passed: ' + ((r && r.why) || 'no answer')
    return `the starter is open as ${r.file} — ${r.todos.length} TODO letters for the human:\n${r.todos.join('\n')}\nthey write the lines; 🏁 saves it into the story.` },
})
window.makeTool({
  id: 'bd_sheet', card: 'tiptap', klass: 'read', readback: bdBack,
  blurb: "read the story's STATE sheet (canon · draft · decided · open · parked) and the tail of the open page — then ask the human ONE cold question about an OPEN item and wait for their three answers.",
  clue:
`read the state sheet of the open story (or a named one) and the last lines of the page on screen.
template: { "tool": "bd_sheet" }
- story: optional folder name. default the story of the open file.
then: ask ONE question about one OPEN item — short, cold, no hint. they answer three ways; you say which sinks, in a line. never answer it yourself.
edge: no story → it lists none; say so and ask which folder.`,
  strike: async call => { const B = await bdDeck(); if (!B) return 'baird isn\'t on deck (tip tap type still opening) — try again in a beat.'
    const r = await B.sheet(call.story)
    if (!r || !r.ok) { const s = await B.stories(); return 'baird passed: ' + ((r && r.why) || 'no answer') + (s.length ? ' — stories on disk: ' + s.join(', ') : '') }
    
    
    
    
    
    const sh = String(r.sheet || ''), oi = sh.search(/^## open\b/im)
    let body = sh.slice(0, 6000)
    if (sh.length > 6000 && oi > -1) {
      const rest = sh.slice(oi + 1), nx = rest.search(/^## (?!#)/m), open = sh.slice(oi, nx > -1 ? oi + 1 + nx : sh.length).slice(0, 8000)
      body = '(the sheet is ' + sh.length + ' characters: its OPEN section first, whole, then the start of the rest)\n' + open + '\n\n— the start of the sheet —\n' + sh.slice(0, Math.max(1500, 6000 - open.length))
    }
    return `STATE — ${r.story}:\n${body}\n\n${r.tail ? 'the open page ends (' + r.file + '):\n…' + r.tail : 'no page of this story is open'}\n\nnow ask ONE cold question about an OPEN item.` },
})
window.makeTool({
  id: 'bd_register', card: 'tiptap', klass: 'read', readback: bdBack,
  blurb: "read the story's register (PG · PG-13 · R) off story.json and the house doctrine it answers to. read it before you suggest a beat.",
  clue: `the register gate, as data.\ntemplate: { "tool": "bd_register" }\n- story: optional folder name. default the story of the open file.\nedge: story.json names none → say so; the human sets it there.`,
  strike: async call => { const B = await bdDeck(); if (!B) return 'baird isn\'t on deck (tip tap type still opening) — try again in a beat.'
    const r = await B.register(call.story); if (!r || !r.ok) return 'baird passed: ' + ((r && r.why) || 'no answer')
    return `${r.story}: register ${r.register}. the doctrine: ${r.doctrine}` },
})




window.makeTool({
  id: 'bd_aloud', card: 'tiptap', klass: 'write', readback: bdBack,
  blurb: "send the story's chapters to 0z Leo to be made into an audiobook (Leo's Read tab): the same press as the pit's 🎧 AUDIOBOOK. it voices nothing and spends nothing; the human picks the voice there.",
  clue: `hand the open story's manuscript to 0z Leo's reader. Leo lays it out as chapters and scenes (author's notes left out) and comes forward on its Read tab.\ntemplate: { "tool": "bd_aloud" }\n- story: optional folder name. default the story of the open file.\nedge: 0z Leo is not open → say so; the human opens it. this does NOT voice anything: say it was sent, never that it was read aloud.`,
  strike: async call => { const B = await bdDeck(); if (!B) return 'baird isn\'t on deck (tip tap type still opening) — try again in a beat.'
    const r = await B.aloud(call.story); if (!r || !r.ok) return 'baird passed: ' + ((r && r.why) || 'no answer')
    return `sent ${r.title}: ${r.chapters} chapters (${r.characters} characters) are in ${r.where}. nothing is voiced yet — the human picks a voice there and presses Voice.` },
})







window.makeTool({
  id: 'bd_stage', need: 'optional: note', card: 'tiptap', klass: 'write', readback: () => { try { const B = window.BAIRD_SKILLS; if (!B || !B.drafts) return bdBack(); const a = B.drafts(); return bdBack() + ' · 🎹 ' + a.length + ' draft(s) waiting' + (a.length ? ': ' + a.map(d => d.words + 'w ' + (d.note || '')).join(' | ') : '') } catch (_) { return bdBack() } },
  blurb: 'stage a DRAFT (a line, a scene, a passage, in markdown) in the 🎹 DRAFTS box beside the sheet — marked, tinted, never on the sheet until the human presses ＋ keep. the four-hand road.',
  clue:
`stage TEXT as a draft: it lands in 🎹 DRAFTS beside the sheet, marked DRAFT. the human reads it, clicks where it goes, and presses ＋ keep — or ✕ cut.
template: { "tool": "bd_stage", "text": "The gate was open.\\n\\nNobody had opened it.", "note": "a cold open for ch 2", "by": "Baird" }
- text: markdown, as it should read on the sheet. required.
- note: one line the human sees on the row. by: whose hand (Baird, Claude). default AI.
- search their corpus first (bd_voice) so the draft starts in their voice.
edge: no sheet open → it still waits in the box; ＋ keep needs a page open. you never write the page with this.`,
  strike: async call => { const B = await bdDeck(); if (!B || !B.stage) return 'baird isn\'t on deck (tip tap type still opening) — try again in a beat.'
    const r = B.stage({ text: call.text, note: call.note, by: call.by })
    return r && r.ok ? `staged a ${r.words}-word draft in 🎹 DRAFTS (${r.waiting} waiting)${r.for ? ', for ' + r.for : ''} — the human lands it with ＋ keep.` : 'could not stage: ' + ((r && r.why) || 'no answer') },
})
