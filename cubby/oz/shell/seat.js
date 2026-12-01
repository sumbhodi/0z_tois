

































;(function () {
  'use strict'
  const BOT = 'intern', CARD = 'web'   
  const MT = window.makeTool
  if (!MT) return

  
  const FRAMED = (() => { try { return !!(window.parent && window.parent !== window && new URLSearchParams(location.search).has('seat')) } catch (_) { return false } })()
  const S = window.OZ_SEAT = { ok: false, framed: FRAMED, host: null, target: null, last: null, pending: new Map(), seq: 0 }

  
  
  const NEED = { look: 'talk', read: 'talk', transcript: 'talk', api: 'talk', press: 'cli', plan: 'robot', tab: 'reach', home: 'cli', 'drive-skip': 'talk',
    shot: 'talk', selection: 'talk', clipboard: 'talk', watch: 'talk', point: 'cli', log: 'talk' }   
  const tier = () => { try { return window.OZ_PERM ? window.OZ_PERM.tier(BOT) : 'robot' } catch (_) { return 'robot' } }
  const rank = t => { try { return window.OZ_PERM ? window.OZ_PERM.rank(t) : 0 } catch (_) { return 0 } }
  const label = t => { try { return window.OZ_PERM ? window.OZ_PERM.label(t) : t } catch (_) { return t } }
  const tgt = () => S.target ? (String(S.target.title || '(untitled)').slice(0, 60) + ' · ' + (S.target.origin || '')) : 'no tab named yet'
  const receipt = line => { try { window.OZ_WEB && window.OZ_WEB.receipt(line) } catch (_) {} }

  
  function call (op, args, budget) {   
    if (!S.ok || !S.host) return Promise.resolve({ ok: false, err: 'no hands here — open the 0z drive side panel beside a tab and ask me there.' })
    const need = NEED[op] || 'god'
    if (rank(tier()) < rank(need)) return Promise.resolve({ ok: false, err: op + ' needs the ' + need + ' tier (' + label(need) + '); i am dialed to ' + tier() + '. turn my dial up if you want that.' })
    const req = ++S.seq
    return new Promise(resolve => {
      const t = setTimeout(() => { S.pending.delete(req); resolve({ ok: false, err: 'the hands did not answer in time (' + op + ')' }) }, budget || ((op === 'plan' || op === 'transcript' || op === 'point') ? 6 * 60000 : 30000))   
      S.pending.set(req, r => { clearTimeout(t); resolve(r) })
      try { window.parent.postMessage({ oz: 'web', req, op, args: args || {}, tier: tier(), bot: BOT }, S.host) }
      catch (e) { S.pending.delete(req); clearTimeout(t); resolve({ ok: false, err: String((e && e.message) || e) }) }
    })
  }

  window.addEventListener('message', e => {
    if (!FRAMED || e.source !== window.parent) return
    const d = e.data || {}
    if (typeof d !== 'object' || typeof d.oz !== 'string') return
    if (d.oz === 'seat-hello') {   
      if (!/^chrome-extension:\/\//.test(e.origin)) return
      S.host = e.origin; S.ok = true
      try { window.parent.postMessage({ oz: 'seat-ready', bot: BOT }, S.host) } catch (_) {}
      try { window.OZ_WEB && window.OZ_WEB.repaint() } catch (_) {}
      return
    }
    if (e.origin !== S.host) return
    if (d.oz === 'web-result') { const f = S.pending.get(d.req); if (f) { S.pending.delete(d.req); f(d) } return }
    if (d.oz === 'web-target') { S.target = { title: d.title || '', url: d.url || '', origin: d.origin || '' }; try { window.OZ_WEB && window.OZ_WEB.setTarget(S.target) } catch (_) {}; return }
    if (d.oz === 'web-phase') { receipt('hands: ' + d.phase + (d.note ? ' — ' + d.note : '')); return }
    if (d.oz === 'web-watch') { S.watch = !!d.on; try { window.OZ_WEB && window.OZ_WEB.repaint() } catch (_) {}; return }   
    if (d.oz === 'bless') { try { window.OZ_HIL && window.OZ_HIL.resolve(BOT) } catch (_) {}; return }   
    if (d.oz === 'drive-plan') drivePlan(d)
  })

  
  function drivePlan (p) {
    if (!window.OZ_HIL) return
    const steps = Array.isArray(p.steps) ? p.steps : []
    const hint = String(p.hint || 'run this on the current tab?')
    receipt('claude asks: ' + hint)
    window.OZ_HIL.ask(BOT, {
      label: '💬 ' + hint + ' — on ' + tgt() + ' (' + steps.length + ' step' + (steps.length === 1 ? '' : 's') + ')',
      run: async () => { const r = await call('plan', { steps, seq: p.seq }); receipt(r.ok ? ('ran claude’s plan → ' + (r.len || 0) + ' ch') : ('claude’s plan missed: ' + r.err)) },
      deny: () => { call('drive-skip', { seq: p.seq }); receipt('skipped claude’s plan') }
    })
  }

  
  const bouncer = raw => { try { const B = window.OZ_CLEAN_READ && window.OZ_CLEAN_READ.bouncer; return B ? B(String(raw || '')) : null } catch (_) { return null } }
  const CAP = () => (window.OZ_CLEAN_READ && window.OZ_CLEAN_READ.CAP) || 14000
  const clean = (r, what) => {   
    if (!r || !r.ok) return { text: null, say: (r && r.err) || 'the hands came back empty.' }
    const w = bouncer(r.text)
    if (w) return { text: null, say: what + ' hit ' + w[1] + ' — a wall, reported as a wall.' }
    const text = String(r.text || '').slice(0, CAP())
    S.last = { title: r.title || (S.target && S.target.title) || '', url: r.url || (S.target && S.target.url) || '', text, full: String(r.full || r.text || ''), at: Date.now() }   
    try { window.OZ_WEB && window.OZ_WEB.setLast(S.last) } catch (_) {}   
    return { text, say: null }
  }
  
  const handsBack = () => S.ok ? ('the hands report: ' + tgt() + (S.last ? ' · last read ' + S.last.text.length + ' ch' : ' · nothing read yet')) : 'no hands in this window (not the seat)'

  
  
  
  
  
  
  
  
  const slug = x => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'page'
  const stamp = () => { const d = new Date(), p = n => (n < 10 ? '0' : '') + n; return '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) }
  function file (what, title, url, text, image) {
    try {
      if (!window.SANDBOX) return null
      const name = 'web/' + stamp() + '-' + what + '-' + slug(title) + (image ? '.png' : '.txt')
      if (image) {
        try { window.SANDBOX[name] = { kind: 'img', ext: 'png', mime: 'image/png', data: image } } catch (_) {}
        if (window.OZ_FS && window.OZ_FS.restore) window.OZ_FS.restore(name, image).catch(() => {})
      } else window.SANDBOX[name] = { kind: 'doc', ext: 'txt', mime: 'text/plain', data: (title ? String(title) + '\n' : '') + (url ? String(url) + '\n\n' : '') + String(text || '') }
      return name
    } catch (_) { return null }
  }
  const filed = name => name ? ('\n(filed as ' + name + ' — read_file reads it back; every bot in this window can. the safe carries it to the Mac.)') : ''
  S.file = file   

  
  MT({ id: 'web_look', need: 'required: text', card: CARD, klass: 'read', readback: handsBack,
    blurb: 'find things on the current tab by the words a human would read on them.',
    clue: 'look for words on the tab.\ntemplate: { "tool": "web_look", "text": "Show transcript" }\ncomes back as numbered hits (#) — say which # to read, or which # the human should press.',
    strike: async c => {
      const text = String(c.text || '').trim(); if (!text) return 'give me the words to look for — what a human would read on the button or the line.'
      const r = await call('look', { text })
      if (!r.ok) return r.err
      const hits = r.hits || []
      if (!hits.length) return 'nothing on ' + tgt() + ' says "' + text + '" — try fewer or different words.'
      receipt('look "' + text + '" → ' + hits.length + ' hit(s)')
      return 'on ' + tgt() + ':\n' + hits.map(h => '#' + h.i + ' · ' + h.text + ' (' + h.tag + (h.clickable ? ', pressable' : '') + ')').join('\n')
    } })

  MT({ id: 'web_read', card: CARD, klass: 'read', readback: handsBack,
    blurb: 'read the current tab clean — or one numbered hit from web_look. a whole-tab read also lands on the disk (the wire), where the desk’s roads read it.',
    clue: 'read the tab (its main text) or one hit.\ntemplate: { "tool": "web_read" }  or  { "tool": "web_read", "ref": 3 }\nthe text comes back to you through the bouncer, capped; the whole tab read is also written to the wire (a Canvas grades page there is an order for the desk: it files the marks).',
    strike: async c => {
      const ref = (c.ref == null || c.ref === '') ? null : Number(c.ref)
      const r = await call('read', { ref })
      const k = clean(r, 'the page'); if (!k.text) return k.say
      receipt('read ' + (ref == null ? 'the tab' : '#' + ref) + ' → ' + k.text.length + ' ch')
      const fn = ref == null ? file('page', r.title, r.url, S.last.full || k.text) : null   
      return (r.title ? r.title + '\n' : '') + k.text + filed(fn)
    } })

  MT({ id: 'web_transcript', card: CARD, klass: 'read', readback: handsBack,
    blurb: 'on a YouTube tab: open the transcript panel and read the whole transcript, timestamps stripped.',
    clue: 'the transcript of the YouTube video on the current tab.\ntemplate: { "tool": "web_transcript" }\nthe host runs its own fixed recipe (…more → Show transcript → read); nothing else is pressed.',
    strike: async () => {
      const r = await call('transcript', {})
      const k = clean(r, 'the transcript'); if (!k.text) return k.say
      receipt('transcript → ' + k.text.length + ' ch' + (r.road ? ' (' + r.road + ')' : ''))
      const fn = file('transcript', r.title, r.url, S.last.full || k.text)
      return (r.title ? r.title + '\n' : '') + k.text + filed(fn)
    } })

  MT({ id: 'web_press', need: 'required: ref', card: CARD, klass: 'sharp', readback: handsBack,
    blurb: '🟢 press one numbered hit from web_look — always behind the human’s green; pencil tier and up.',
    clue: 'press a hit. this ALWAYS lights the green; the human presses, not you.\ntemplate: { "tool": "web_press", "ref": 3 }\nname the tab and the button’s words in your line before you call it.',
    strike: async c => {
      if (c.ref == null || c.ref === '') return 'which # — run web_look first and name the hit.'
      const r = await call('press', { ref: Number(c.ref) })
      if (!r.ok) return r.err
      receipt('pressed #' + c.ref + ' → "' + (r.pressed || '') + '"')
      return 'pressed "' + (r.pressed || '#' + c.ref) + '" on ' + tgt() + '. the page now reads: ' + String(r.after || '(no change read)').slice(0, 400)
    } })

  MT({ id: 'web_plan', need: 'required: steps', card: CARD, klass: 'sharp', readback: handsBack,
    blurb: '🟢 a short queue of steps on the tab behind ONE green — pancakes tier and up. at pancakes a clickText is the invisible mouse (Chrome’s debugging bar is its label).',
    
    clue: 'a queue, one green for all of it. verbs: clickText {arg: words, for: ms} · spotlight {arg: words, note} (THE PENCIL: lights it, the human presses) · waitFor {press:true | text | arg: css, for: ms} · press {arg: css} · type {arg: css, value} · key {arg: Enter, sel} · scroll {arg: px | css} · pause · wait {arg: ms} · count {arg: css} · probe {arg: word} · readSel {arg: css} · readTranscript · readPage · goto {arg: url} (this tab) · ytApi · ytCaptions {arg: url} · ytCaptionsBatch {arg: [urls], gap}.\ntemplate: { "tool": "web_plan", "steps": [ { "op": "clickText", "arg": "...more", "for": 3000 }, { "op": "spotlight", "arg": "Show transcript" }, { "op": "waitFor", "press": true, "for": 120000 }, { "op": "readTranscript" } ] }\nthe rule under it: anything botguard signs needs the HUMAN’s press — spotlight it, do not clickText it a third time.',
    strike: async c => {
      const steps = Array.isArray(c.steps) ? c.steps : []
      if (!steps.length) return 'give me the steps — a list of { op, arg }.'
      const budget = steps.some(s => s && s.op === 'ytCaptionsBatch') ? 20 * 60000 : 6 * 60000   
      const r = await call('plan', { steps }, budget)
      if (!r.ok) return r.err
      const k = clean(r, 'the queue')
      receipt('queue of ' + steps.length + ' → ' + ((r.log || []).join(' · ')))
      return (r.log || []).join('\n') + (k.text ? '\n\n' + k.text : (k.say && r.text ? '\n\n' + k.say : ''))
    } })

  
  MT({ id: 'web_shot', card: CARD, klass: 'read', readback: handsBack,
    blurb: '📸 a picture of the tab as it is on screen — to the disk (port/rwo-*.png), and into your own eyes if your model has them.',
    clue: 'a screenshot of the current tab.\ntemplate: { "tool": "web_shot" }\nit lands on the disk beside the wire; if your model can see images it rides your next line — say what you SEE on it, not what you meant to see. a model without eyes says so and names the file.',
    strike: async () => {
      const r = await call('shot', {})
      if (!r.ok) return r.err
      
      try { if (r.image) window.OZ_VISION_PENDING = { agent: BOT, name: 'screenshot of ' + (r.title || 'the tab'), data: r.image } } catch (_) {}
      S.last = { title: 'screenshot — ' + (r.title || ''), url: r.url || '', text: '', full: '', image: r.image || null, at: Date.now() }
      try { window.OZ_WEB && window.OZ_WEB.setLast(S.last) } catch (_) {}
      receipt('screenshot → ' + (r.path || 'the disk'))
      const eyes = (() => { try { return !!(window.OZ_SEES && window.OZ_SEES(BOT)) } catch (_) { return false } })()
      const fn = r.image ? file('shot', r.title, r.url, null, r.image) : null   
      return 'screenshot of ' + (r.title || 'the tab') + ' taken — on the disk' + (r.path ? ' as ' + r.path : ' (the newest port/rwo-*.png)') + (eyes ? '. it rides your next line — look at it.' : '. your model has no eyes; the desk can read the file (OCR), you cannot — say so.') + filed(fn)
    } })

  MT({ id: 'web_selection', card: CARD, klass: 'read', readback: handsBack,
    blurb: '✂ what the human has selected on the tab — clean, capped; the whole of it to the disk.',
    clue: 'the selected text on the tab (they select, you read).\ntemplate: { "tool": "web_selection" }\nnothing selected → say so and ask them to select; never guess what they meant.',
    strike: async () => {
      const r = await call('selection', {})
      const k = clean(r, 'the selection'); if (!k.text) return k.say
      receipt('selection → ' + k.text.length + ' ch')
      const fn = file('selection', r.title, r.url, S.last.full || k.text)
      return (r.title ? r.title + '\n' : '') + k.text + filed(fn)
    } })

  MT({ id: 'web_clipboard', card: CARD, klass: 'read', readback: handsBack,
    blurb: '📋 what is on the human’s clipboard — the road for what a page read cannot reach (Google Docs is a canvas: ⌘A ⌘C, then this).',
    clue: 'the clipboard. when web_read comes back short on a doc (a canvas, not text), ask them to select all and copy, then call this.\ntemplate: { "tool": "web_clipboard" }',
    strike: async () => {
      let r = await call('clipboard', {})
      if (!r.ok && r.tryFrame) {   
        try { const text = await navigator.clipboard.readText(); r = text ? { ok: true, text, title: 'clipboard', url: '' } : { ok: false, err: 'the clipboard is empty' } }
        catch (e) { r = { ok: false, err: 'the clipboard would not open (' + ((e && e.message) || e) + ') — allow the clipboard when Chrome asks, then call again.' } }
        if (r.ok) call('log', { line: { kind: 'tool', tool: 'clipboard', text: r.text } })
      }
      const k = clean(r, 'the clipboard'); if (!k.text) return k.say
      receipt('clipboard → ' + k.text.length + ' ch')
      const fn = file('clipboard', S.target && S.target.title, S.target && S.target.url, S.last.full || k.text)
      return k.text + filed(fn)
    } })

  MT({ id: 'web_watch', card: CARD, klass: 'read',
    readback: () => S.ok ? (S.watch ? 'watch is ON — every click and typed value on the tab lands in the room and on the disk' : 'watch is off') : 'no hands in this window (not the seat)',
    blurb: '👁 watch me — record what the human does on the tab; off again → the recipe lands on the green to replay. how a bot learns a page from hands.',
    clue: 'ask the human to show you once: this turns watch ON, they do the thing on the tab, you (or they, 👁) turn it OFF — the recording comes back as steps on the green, and web_plan can replay them.\ntemplate: { "tool": "web_watch" }   (a toggle: on, then off)\npasswords and card numbers are never recorded (the watcher skips those fields).',
    strike: async () => {
      const r = await call('watch', {}); if (!r.ok) return r.err
      S.watch = !!r.on; try { window.OZ_WEB && window.OZ_WEB.repaint() } catch (_) {}
      receipt(r.on ? 'watch on' : 'watch off')
      return r.on ? 'watching — do the thing on the tab; press 👁 (or call me again) to stop and bind the recipe.' : 'watch off — the recording is on the disk and, if it had steps, on your green as a plan to replay.'
    } })

  MT({ id: 'web_point', need: 'required: text · optional: then', card: CARD, klass: 'write', readback: handsBack,
    blurb: '✏️ THE PENCIL: light a control by its words and wait for the human’s press — the road where a site insists on a human hand (YouTube’s transcript, a portal’s next screen). pencil tier and up; asks the green below pancakes.',
    clue: 'point at a control; the human presses it; then read. a list of words is a list of presses in turn.\ntemplate: { "tool": "web_point", "text": "Show transcript", "then": "transcript" }   or   { "tool": "web_point", "text": ["...more", "Show transcript"], "then": "transcript", "note": "press this" }\n"then": "read" reads the page after the press · "transcript" reads the transcript panel · nothing = just the press. before you call it, one line: what you are lighting and why. THE WALL RULE: a machine road that missed once and rested once is done — this is the road, not a third try.',
    strike: async c => {
      const words = (Array.isArray(c.text) ? c.text : [c.text]).map(w => String(w == null ? '' : w).trim()).filter(Boolean)
      if (!words.length) return 'give me the words on the control to light — what the human reads on it.'
      const r = await call('point', { text: words, then: c.then, note: c.note, for: c.for }, 7 * 60000)
      if (!r.ok) return r.err
      const k = clean(r, 'the read after the press')
      receipt('pencil → ' + ((r.log || []).join(' · ') || 'no log'))
      return (r.landed === false ? 'the pencil could not find "' + words.join('" / "') + '" on ' + tgt() + ' — the words are not on this tab.\n' : '') + (r.log || []).join('\n') + (k.text ? '\n\n' + k.text : '')
    } })

  MT({ id: 'web_tab', need: 'required: url', card: CARD, klass: 'write', readback: handsBack,
    blurb: 'open a link in a new tab — telescope tier and up.',
    clue: 'open a link in a new tab (it does not steal focus).\ntemplate: { "tool": "web_tab", "url": "https://example.com" }',
    strike: async c => {
      const url = String(c.url || '').trim(); if (!/^https?:\/\//i.test(url)) return 'give me a full http(s) link.'
      const r = await call('tab', { url }); if (!r.ok) return r.err
      receipt('opened ' + url); return 'opened ' + url + ' in a new tab.'
    } })

  MT({ id: 'web_api', need: 'required: path', card: CARD, klass: 'read', readback: handsBack,
    blurb: 'GET a same-site API path from inside the tab, with the human’s own session. read-only, JSON.',
    clue: 'GET a JSON path on the tab’s own site (the session rides along). GET only; the host refuses anything else.\ntemplate: { "tool": "web_api", "path": "/api/v1/courses" }',
    strike: async c => {
      const p = String(c.path || '').trim(); if (!p.startsWith('/')) return 'give me a path on the tab’s own site, starting with /'
      const r = await call('api', { path: p }); if (!r.ok) return r.err
      receipt('api ' + p + ' → ' + String(r.text || '').length + ' ch')
      return String(r.text || '').slice(0, CAP())
    } })

  MT({ id: 'hand_home', need: 'optional: to', card: CARD, klass: 'write',
    readback: () => S.last ? ('on hand: ' + (S.last.full || S.last.text).length + ' ch from ' + (S.last.title || S.last.url)) : 'nothing on hand to send',
    blurb: 'hand the last clean read (or a text) home to the desk, through the port, to a named bot.',
    clue: 'hand text home to the desk (127.0.0.1:8787, quiet — the desk does not jump).\ntemplate: { "tool": "hand_home", "to": "tutor" }  or  { "tool": "hand_home", "to": "toto", "text": "…" }',
    strike: async c => {
      const to = String(c.to || 'toto').trim()
      const text = c.text ? String(c.text) : (S.last ? ((S.last.title ? S.last.title + '\n' + S.last.url + '\n\n' : '') + (S.last.full || S.last.text)) : '')   
      if (!text) return 'nothing to hand home yet — read something first, or give me the text.'
      const r = await call('home', { to, text })
      if (!r.ok) return r.err
      receipt('handed ' + text.length + ' ch home → ' + to)
      return 'handed ' + text.length + ' characters home to ' + to + '.' + (r.reply ? ' the desk said: ' + String(r.reply).slice(0, 300) : '')
    } })

  
  
  
  
  if (FRAMED) {
    try { if (!localStorage.getItem('oz_device_name')) localStorage.setItem('oz_device_name', 'the seat (0z drive)') } catch (_) {}   
    const open = () => { try { window.toggleAgent && window.toggleAgent(BOT, true) } catch (_) {}; setTimeout(() => { try { window.OZ_WEB && window.OZ_WEB.repaint() } catch (_) {} }, 300) }
    if (document.readyState === 'complete') setTimeout(open, 400); else window.addEventListener('load', () => setTimeout(open, 400))
  }
})()
