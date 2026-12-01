

















































































































;(function () {
  const MT = window.makeTool
  if (!MT) return

  const inv = (cmd, args) => {
    const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
    return (c && c.invoke) ? c.invoke(cmd, args) : Promise.reject(new Error('not in the desktop app'))
  }
  let _root = null
  const ttRoot = async () => { if (_root == null) { try { _root = await inv('sandbox_dir') } catch (_) { _root = '' } } return _root }

  
  function db() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('tt-scenes', 1)
      r.onupgradeneeded = () => r.result.createObjectStore('scenes')
      r.onsuccess = () => res(r.result)
      r.onerror = () => rej(r.error)
    })
  }
  window.TT_STORE = {
    async put(rec) {
      const d = await db()
      return new Promise((res, rej) => {
        const tx = d.transaction('scenes', 'readwrite')
        tx.objectStore('scenes').put(rec, rec.date + '|' + rec.slot)
        tx.oncomplete = () => { d.close(); res() }
        tx.onerror = () => { d.close(); rej(tx.error) }
      })
    },
    async list(date) {
      const d = await db()
      return new Promise((res, rej) => {
        const out = []
        const tx = d.transaction('scenes', 'readonly')
        const cur = tx.objectStore('scenes').openCursor(IDBKeyRange.bound(date + '|', date + '|￿'))
        cur.onsuccess = () => { const c = cur.result; if (c) { out.push(c.value); c.continue() } }
        tx.oncomplete = () => { d.close(); res(out.sort((a, b) => a.slot - b.slot)) }
        tx.onerror = () => { d.close(); rej(tx.error) }
      })
    },
    async wipe(date) {   
      const d = await db()
      return new Promise((res, rej) => {
        const tx = d.transaction('scenes', 'readwrite')
        tx.objectStore('scenes').delete(IDBKeyRange.bound(date + '|', date + '|￿'))
        tx.oncomplete = () => { d.close(); res() }
        tx.onerror = () => { d.close(); rej(tx.error) }
      })
    },
  }

  
  
  
  
  
  const STYLES = {
    storybook: 'A warm children\'s picture-book illustration, a wide cinematic frame — soft gouache and watercolor, gentle rounded shapes, kind golden light, full of wonder. The scene: ',
    editorial: 'An editorial cartoon in confident ink, a wide cinematic frame — cross-hatching, grey wash, the gravitas of a broadsheet opinion page, dignity intact. The scene: ',
    textbook:  'A history-textbook plate, a wide cinematic frame — a museum oil painting or fine engraving of the subject, dignified, composed like a captioned figure. The scene: ',
    photo:     'A straight documentary photograph, a wide cinematic frame — period-accurate light, lenses, and film grain, as if a photojournalist stood there. The scene: ',
    polaroid:  'A faded vintage instant-camera Polaroid snapshot with the thick white border, soft focus and washed 1970s color, casual and slightly crooked — the delightful anachronism of a everyday snapshot of something that could never have been photographed. The scene: ',
  }

  
  
  
  const EGGS = [
    'one background figure, far from the center of interest, is wearing white inline skates — tiny, half-hidden, easy to miss',
    'a pair of white inline skates sits tucked against a tree, wall, or ledge at the edge of the frame — tiny, unremarked, easy to miss',
  ]
  const eggFor = (date, slot) => {
    let h = slot
    for (let i = 0; i < date.length; i++) h = (h * 31 + date.charCodeAt(i)) >>> 0
    return ` Hidden somewhere in the scene, never the focus and never mentioned: ${EGGS[h % EGGS.length]}.`
  }

  
  
  
  let _eggRef = null
  async function eggRef() {
    if (_eggRef != null) return _eggRef
    try {
      const root = await ttRoot()
      if (!root) return (_eggRef = '')
      const dir = root + '/trips/.refs', p = dir + '/skate-toon.jpg'
      try {
        const ls = await inv('list_dir', { path: dir })
        if (JSON.stringify(ls).includes('skate-toon.jpg')) return (_eggRef = p)
      } catch (_) {}
      const r = await fetch('agents/timetravel/skate-toon.jpg')   
      if (!r.ok) return (_eggRef = '')
      const blob = await r.blob()
      const b64 = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob) })
      await inv('write_b64', { path: p, b64 })
      _eggRef = p
    } catch (_) { _eggRef = '' }
    return _eggRef
  }

  
  function toJpeg(dataUrl, maxW, q) {
    return new Promise((res, rej) => {
      const img = new Image()
      img.onload = () => {
        const s = Math.min(1, maxW / img.width)
        const c = document.createElement('canvas')
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s)
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
        res(c.toDataURL('image/jpeg', q))
      }
      img.onerror = () => rej(new Error('frame would not decode'))
      img.src = dataUrl
    })
  }

  const readTrips = () => { try { return JSON.parse(localStorage.getItem('tt_trips') || '{}') } catch (_) { return {} } }
  const writeTrips = t => { try { localStorage.setItem('tt_trips', JSON.stringify(t)) } catch (_) {} }

  
  
  
  window.TT_SAVESTORY = function (date, text) {
    text = String(text || '').trim()
    if (!date || !text) return
    const trips = readTrips(), trip = trips[date]
    if (!trip) return
    trip.log = trip.log || []
    if (trip.log.length && trip.log[trip.log.length - 1].text === text) return
    trip.log.push({ t: Date.now(), text: text.slice(0, 1200) })
    if (trip.log.length > 12) trip.log = trip.log.slice(-12)
    writeTrips(trips)
    try { window.TT_TIMEMAP && window.TT_TIMEMAP() } catch (_) {}
  }
  const logSubj = (s, leaf) => { try { window.TT_LOGSUBJECT && window.TT_LOGSUBJECT(s, leaf) } catch (_) {} }
  
  
  
  const normDate = s => {
    s = String(s || '').trim(); let m
    if ((m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s))) return `${m[1]}-${String(m[2]).padStart(2, '0')}-${String(m[3]).padStart(2, '0')}`
    if ((m = /^(\d{4})[-/.](\d{1,2})$/.exec(s))) return `${m[1]}-${String(m[2]).padStart(2, '0')}-15`
    if ((m = /^(1[5-9]\d{2}|20\d{2}|21\d{2})$/.exec(s))) return `${m[1]}-01-15`
    return s
  }

  
  
  window.TT_TRIPFILE = function (date) {
    const m = readTrips()[date]
    if (!m) return
    const L = [`# trip — ${date}${m.future ? '  (a future — still being written)' : ''}`]
    L.push('kept by the traveler — the manifest is the memory; revisits are free')
    L.push('')
    if (m.weather) L.push(`weather that day: high ${Math.round(m.weather.hi)}° · low ${Math.round(m.weather.lo)}°`)
    if ((m.papers || []).length) L.push(`front pages: ${m.papers.length} (Chronicling America)`)
    if ((m.events || []).length) L.push(`events on file: ${m.events.length}`)
    const sc = m.scenes || []
    if (sc.length) {
      L.push('')
      L.push('## the film strip  (the frames live beside this file)')
      sc.forEach(s => L.push(`frame ${s.slot} — ${s.style} — ${s.caption || '(uncaptioned)'}`))
    }
    window.SANDBOX = window.SANDBOX || {}
    window.SANDBOX[`trips/${date}/trip.md`] = { kind: 'doc', ext: 'md', mime: '', data: L.join('\n') + '\n' }
    window.TT_TIMEMAP()   
  }

  
  
  window.TT_TIMEMAP = function () {
    const trips = readTrips()
    const dates = Object.keys(trips).sort()
    const past = dates.filter(d => !trips[d].future), future = dates.filter(d => trips[d].future)
    const L = ['# THE TIME MAP — the traveler\'s adventures']
    L.push('every jump on file, oldest first. each trip is a folder beside this page —')
    L.push('frames, notes, all of it. trim one with tt_trim, or clean the folder like')
    L.push('any folder (⚙ on the clock opens it). the trash is undo.')
    if (!dates.length) { L.push('', 'no jumps saved yet — the map is blank parchment.') }
    const line = d => {
      const m = trips[d]
      const bits = []
      if ((m.papers || []).length) bits.push(`${m.papers.length} papers`)
      if ((m.events || []).length) bits.push(`${m.events.length} events`)
      if (m.weather) bits.push('weather')
      const sc = m.scenes || []
      bits.push(sc.length ? `${sc.length}/4 frames` : 'unpainted')
      const out = [`- ${d} — ${bits.join(' · ')}`]
      sc.forEach(s => out.push(`    ${s.slot} ${s.caption || '(uncaptioned)'}`))
      return out
    }
    let century = ''
    past.forEach(d => {
      const c = d.slice(0, 2) + '00s'
      if (c !== century) { century = c; L.push('', '## ' + c) }
      L.push(...line(d))
    })
    if (future.length) { L.push('', '## futures  (still being written)'); future.forEach(d => L.push(...line(d))) }
    window.SANDBOX = window.SANDBOX || {}
    window.SANDBOX['trips/time-map.md'] = { kind: 'doc', ext: 'md', mime: '', data: L.join('\n') + '\n' }
    return L.join('\n')
  }

  
  window.TT_REVEAL = async function (sub) {
    const root = await ttRoot()
    if (!root) return
    const p = root + '/' + (sub === 'reads' ? 'reads' : 'trips')
    try { await inv('make_dir', { path: p }) } catch (_) {}
    try { await inv('reveal', { path: p }) } catch (_) {}
  }

  
  try { Object.keys(readTrips()).forEach(window.TT_TRIPFILE); window.TT_TIMEMAP() } catch (_) {}

  
  
  const clockWin = () => {
    const f = document.querySelector('.card[data-card="clock"]:not(.collapsed) iframe')
      || document.querySelector('.card[data-card="clock"] iframe')
    return f && f.contentWindow
  }

  
  
  async function paintFrame(date, slot, style, caption, prompt, refs) {
    const raw = 'data:image/png;base64,' + await window.ozNano.generate(STYLES[style] + prompt + eggFor(date, slot), refs, '16:9')
    const full = await toJpeg(raw, 1024, 0.85)
    const thumb = await toJpeg(raw, 512, 0.8)   
    await window.TT_STORE.put({ date, slot, style, caption, full, thumb, made: Date.now() })
    const trips = readTrips(), trip = trips[date]
    if (trip) {
      trip.scenes = (trip.scenes || []).filter(s => s.slot !== slot)
      trip.scenes.push({ slot, style, caption }); trip.scenes.sort((a, b) => a.slot - b.slot)
      try { localStorage.setItem('tt_trips', JSON.stringify(trips)) } catch (_) {}
    }
    if (caption) logSubj(window.TT_CURSUBJ, caption)   
    try {
      const root = await ttRoot()
      if (root) await inv('write_b64', { path: `${root}/trips/${date}/frame-${slot}.jpg`, b64: full })
    } catch (e) { console.warn('[tt] disk archive failed', e) }
    window.TT_TRIPFILE(date)
    return { raw, full }
  }

  
  
  
  
  
  
  async function paintDirector(date, caption, narration, agentId) {
    if (!window.engineRaw) return { style: 'storybook', prompt: caption }
    const brief = [
      'You are the traveler, standing in the scene. Write ONE image-generation prompt for a single frame — no chat, just the prompt line.',
      'the year/date: ' + date,
      narration ? 'the story you are telling (for place, tone, real period detail):\n' + String(narration).slice(0, 1400) : '',
      'the frame to paint (the door): ' + caption,
      'write a vivid, concrete SCENE — what is in the picture, the light, the weather, one true period detail. 1–3 sentences. never name a camera, a screen, or interface words.',
      'pick a STYLE: storybook | editorial | textbook | photo | polaroid. reach for photo for real history; polaroid only for an anachronism gag.',
      'output ONLY one line: STYLE :: the scene',
    ].filter(Boolean).join('\n')
    let full = ''
    try {
      await window.engineRaw({ agentId: agentId || 'timetravel', slim: true, nopace: true, extra: brief,
        messages: [{ role: 'user', content: 'the prompt for: ' + caption }], onChunk: c => { full += c } })
      const m = /([a-z]+)\s*::\s*([\s\S]+)/i.exec(full.trim())
      if (m && STYLES[m[1].toLowerCase()]) return { style: m[1].toLowerCase(), prompt: m[2].trim().replace(/```/g, '').trim() }
      const clean = full.trim().replace(/```/g, '').trim()
      return { style: 'storybook', prompt: clean || caption }
    } catch (_) { return { style: 'storybook', prompt: caption } }
  }

  
  
  async function resolveShot(date, f, narration, agentId, note) {
    if (f.prompt) return { style: f.style, prompt: f.prompt }
    note && note(`🎞 frame ${f.slot} — sketching the shot for "${f.caption}"…`)
    const d = await paintDirector(date, f.caption, narration, agentId)
    return { style: STYLES[d.style] ? d.style : f.style, prompt: d.prompt }
  }

  
  function contactSheet(fulls) {
    return new Promise(res => {
      const W = 512, H = 288   
      const cols = fulls.length > 1 ? 2 : 1, rows = Math.ceil(fulls.length / cols)
      const c = document.createElement('canvas')
      c.width = W * cols; c.height = H * rows
      const ctx = c.getContext('2d')
      let done = 0
      const fin = () => { if (++done === fulls.length) res(c.toDataURL('image/jpeg', 0.7)) }
      fulls.forEach((src, i) => {
        const img = new Image()
        img.onload = () => { ctx.drawImage(img, (i % cols) * W, Math.floor(i / cols) * H, W, H); fin() }
        img.onerror = fin
        img.src = src
      })
    })
  }

  
  
  
  
  
  window.TT_ADVENTURE = async function (block, agentId, ui, narration) {
    const say = m => { try { ui && ui.note && ui.note(m, 'ran') } catch (_) {} }   
    const lines = String(block).split('\n').map(s => s.trim()).filter(Boolean)
    const head = (lines.shift() || '').split(/\s+/)
    const date = normDate(head[0])
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return say(`⏳ trip: "${head[0]}" isn't a date (YYYY-MM-DD) — the ride stays parked`)
    
    const log = (ui && ui.logBar) ? ui.logBar('the ride — behind the curtain') : null
    const note = m => log ? log.line(m) : say(m)
    const style = STYLES[head[1]] ? head[1] : 'storybook'   
    
    
    
    const frames = lines.slice(0, 4).map((l, i) => {
      let fstyle = style
      const sm = /^([a-z]+)\s*::\s*([\s\S]+)$/i.exec(l)
      if (sm && STYLES[sm[1].toLowerCase()]) { fstyle = sm[1].toLowerCase(); l = sm[2].trim() }
      const p = l.split('|')
      const caption = (p[0] || '').trim().slice(0, 120)
      const scene = p.length > 1 ? p.slice(1).join('|').trim() : ''   
      return { slot: i + 1, style: fstyle, caption, prompt: scene }
    }).filter(f => f.caption)

    
    note(`⏳ flipping the clock to ${date}…`)
    let w = null
    try {
      w = await readyScenes()
      if (w && w.TIME_JUMP && w._ttDate !== date) await w.TIME_JUMP.jump(date)
      note(w ? `⏳ landed ${date} — the day is dressed` : '⏳ the clock would not wake — painting anyway; frames mount on the next jump')
    } catch (e) { note('⏳ the flip stumbled: ' + ((e && e.message) || e)) }
    if (narration) window.TT_SAVESTORY(date, narration)   

    
    if (!frames.length) return
    if (!(window.ozNano && window.ozNano.ready())) return say('🎞 no gemini key (⚙ settings → keys) — the ride landed; the frames wait in the wings')
    const refs = [await eggRef()].filter(Boolean)
    const fulls = []
    for (const f of frames) {
      
      
      
      const shot = await resolveShot(date, f, narration, agentId, note)
      note(`🎞 frame ${f.slot}/${frames.length} — at the easel: ${f.caption || 'uncaptioned'}\nstyle — ${STYLES[shot.style]}\nscene — ${shot.prompt}`)
      try {
        const r = await paintFrame(date, f.slot, shot.style, f.caption, shot.prompt, refs)
        fulls.push(r.full)
        if (w && w.TT_SCENES) { try { w.TT_SCENES.refresh(date) } catch (_) {} }
        note(`🎞 frame ${f.slot} landed — ${f.caption || 'uncaptioned'}`)
      } catch (e) { note(`🎞 frame ${f.slot} failed: ${(e && e.message) || e}`) }
    }

    
    if (fulls.length && agentId) { try { window.OZ_VISION_PENDING = { agent: agentId, data: await contactSheet(fulls) } } catch (_) {} }
  }

  
  
  
  
  
  window.TT_PAINT_ONE = async function (block, agentId, ui, narration, opts) {
    opts = opts || {}
    const say = m => { try { ui && ui.note && ui.note(m, 'ran') } catch (_) {} }
    const w = clockWin()
    const date = w && w._ttDate
    if (!date) { if (!opts.quiet) say('🎞 no trip is standing — jump somewhere first, then I can paint into it'); return }   
    if (narration) window.TT_SAVESTORY(date, narration)   
    if (!(window.ozNano && window.ozNano.ready())) return say('🎞 no gemini key (⚙ settings → keys) — nothing to paint with')
    const log = (ui && ui.logBar) ? ui.logBar('one more picture — behind the curtain') : null
    const note = m => log ? log.line(m) : say(m)
    let l = String(block).split('\n').map(s => s.trim()).filter(Boolean)[0] || ''
    let fstyle = 'storybook'
    const sm = /^([a-z]+)\s*::\s*([\s\S]+)$/i.exec(l)
    if (sm && STYLES[sm[1].toLowerCase()]) { fstyle = sm[1].toLowerCase(); l = sm[2].trim() }
    const p = l.split('|')
    const caption = (p[0] || '').trim().slice(0, 120)
    const scene = p.length > 1 ? p.slice(1).join('|').trim() : ''
    if (!caption) return
    let slot = 1
    try { const have = await window.TT_STORE.list(date); slot = (have.reduce((m, r) => Math.max(m, r.slot), 0) || 0) + 1 } catch (_) {}
    const shot = await resolveShot(date, { slot, style: fstyle, caption, prompt: scene }, narration, agentId, note)
    note(`🎞 one more — at the easel: ${caption}\nstyle — ${STYLES[shot.style]}\nscene — ${shot.prompt}`)
    try {
      const refs = [await eggRef()].filter(Boolean)
      const r = await paintFrame(date, slot, shot.style, caption, shot.prompt, refs)
      if (w.TT_SCENES) { try { w.TT_SCENES.refresh(date) } catch (_) {} }   
      note(`🎞 landed — ${caption}`)
      if (agentId) { try { window.OZ_VISION_PENDING = { agent: agentId, data: r.full } } catch (_) {} }
    } catch (e) { note(`🎞 frame failed: ${(e && e.message) || e}`) }
  }

  
  
  
  const stripBack = () => { try {
      const sb = window.SANDBOX || {}
      const frames = Object.keys(sb).filter(k => /^trips\/.+\/frame-\d+\.(jpg|png)$/.test(k))
      const trips = new Set(frames.map(k => k.split('/')[1]))
      return frames.length + ' frame(s) on disk across ' + trips.size + ' trip(s)'
    } catch (_) { return 'could not re-read the trips folder' } }

  MT({ id: 'tt_scene', need: 'required: date, slot, prompt · optional: style, caption', card: 'clock', klass: 'write', readback: stripBack,
    blurb: 'paint one frame of the destination — it lands on the clock\'s film strip (4 slots) AND as a real file in trips/. picture-book by default; the frame echoes back to your eyes.',
    clue:
`paint ONE frame of a trip — it replaces the clock's time with a film strip (up to 4 frames), and lands as
a real file in the trips folder (trips/<date>/frame-N.jpg, beside trip.md). if the clock isn't already
standing on that date, the paint DRIVES THE RIDE itself: flip-spin, land, articles on the bar, then the
frame takes the time's place. one frame per stroke; paint the strip frame by frame. the finished frame is
shown back to YOU next turn — look at it, and repaint the slot if it's wrong.
template: { "tool": "tt_scene", "date": "1989-11-09", "slot": 1, "style": "storybook", "caption": "the checkpoint at Bornholmer Straße, 11:30 PM", "prompt": "a night crowd streaming past a lifted checkpoint barrier, guards standing aside, breath visible in the cold" }
⚠ THE TEMPLATE IS ONE LINE ON PURPOSE (7 Sep 2026). It was wrapped across three for readability, which
put RAW NEWLINES inside a JSON string literal — legal prose, illegal JSON. lane-gofai templateOf() could
not parse it, so tt_scene was the only tool of 214 with NO gofai repair: a bare value could not be placed
into the right key and a stranger key could not be renamed. Caught by the template organ (black-box.js),
which exists because the debt counter cannot see this — klass and readback are enforced by makeTool, but
a template is prose inside a string, so a bean can be fully manicured and still unrepairable.
- date: a trip already in the folder (tt_jump first). slot: 1–4 — four frames MAX, a used slot repaints.
- style: "storybook" (kids' picture book) | "editorial" (cartoon ink) | "textbook" (museum
  plate/engraving) | "photo" (documentary photograph — reach for it freely) | "polaroid"
  (faded instant snapshot — the anachronism gag). mix them across a ride.
- caption: one plate-caption line, shown under the frame. prompt: the scene itself — subjects, light, mood;
  period detail from your notes. no style words needed (the style head is added for you).
edge: no gemini key saved → say so, point to settings → keys. no trip for that date → tt_jump first.`,
    strike: async call => {
      const actor = window.OZ_ACTOR   
      const date = normDate(call.date)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'tt_scene: give the trip date as YYYY-MM-DD.'
      const trips = readTrips()
      const trip = trips[date]
      if (!trip) return `tt_scene: no trip for ${date} in the folder — tt_jump there first; the frames hang on a trip.`
      const slot = Math.round(+call.slot)
      if (!(slot >= 1 && slot <= 4)) return 'tt_scene: slot must be 1–4 — the strip is four frames, never more (webview law). pick a slot to paint or repaint.'
      const style = STYLES[call.style] ? call.style : 'storybook'
      const scene = String(call.prompt || '').trim()
      if (!scene) return 'tt_scene: no prompt — describe the scene (subjects, light, mood).'
      if (!window.ozNano) return 'tt_scene: the paintbrush isn\'t loaded (image-gen card missing) — reload the app.'
      if (!window.ozNano.ready()) return 'tt_scene: no gemini key saved — the user adds one in settings → keys → gemini, then the brush works.'

      
      let rideW = null
      try {
        rideW = await readyScenes()
        if (rideW && rideW.TIME_JUMP && rideW._ttDate !== date) await rideW.TIME_JUMP.jump(date)
      } catch (_) { rideW = null }

      const caption = String(call.caption || '').trim().slice(0, 120)
      const refs = [await eggRef()].filter(Boolean)
      const { raw } = await paintFrame(date, slot, style, caption, scene, refs)
      if (rideW && rideW.TT_SCENES) { try { rideW.TT_SCENES.refresh(date) } catch (_) {} }

      
      if (actor) { try { window.OZ_VISION_PENDING = { agent: actor, data: await toJpeg(raw, 512, 0.7) } } catch (_) {} }

      const n = ((readTrips()[date] || {}).scenes || []).length
      const rideNote = rideW ? '' : ' ⚠ the clock would not wake — the frame IS saved; tt_jump once the clock card is open and the strip will mount.'
      return `frame ${slot} painted (${style}) — "${caption || scene.slice(0, 60)}". on the strip + saved to trips/${date}/; ${n}/4 frames.${rideNote} the frame is attached to your next look — see it, repaint the slot if it lies.`
    } })

  
  async function readyScenes() {
    try { if (window.toggleCard) window.toggleCard('clock', true) } catch (_) {}
    for (let i = 0; i < 40; i++) {
      const w = clockWin()
      if (w && w.TT_SCENES) return w
      await new Promise(r => setTimeout(r, 250))
    }
    return null
  }

  MT({ id: 'tt_timemap', need: 'optional: show', card: 'clock', klass: 'read', readback: stripBack,
    blurb: 'show the time map — every saved adventure: painted as an illustrated map (image gen), or listed as the file tree.',
    clue:
`show the user the TIME MAP — the master page of every saved adventure (trips/time-map.md).
template: { "tool": "tt_timemap", "show": "painted" }   or   { "tool": "tt_timemap", "show": "list" }
- "list" — returns the map as text (the file tree of trips/); relay it, it reads well as-is.
- "painted" — paints an illustrated map of your journeys (a winding timeline road, stops marked by YEAR
  only — no long labels, image gen garbles prose) and shows it big on the clock. needs the gemini key.
edge: no trips yet → say the map is blank parchment, offer a first jump. no key → fall back to "list".`,
    strike: async call => {
      const actor = window.OZ_ACTOR
      const trips = readTrips()
      const dates = Object.keys(trips).sort()
      const text = window.TT_TIMEMAP()
      if (String(call.show || 'list') !== 'painted' || !dates.length) return text
      if (!window.ozNano || !window.ozNano.ready()) return 'no gemini key for the painted map — here it is as the list instead:\n' + text
      const stops = dates.map(d => {
        const m = trips[d], y = d.slice(0, 4)
        const sc = (m.scenes || [])[0]
        return y + (sc && sc.caption ? ' (' + sc.caption.split(',')[0].slice(0, 40) + ')' : '')
      }).slice(0, 8)
      const prompt = STYLES.storybook
        + `an illustrated adventurer's map — a winding road across old parchment, drawn like a picture-book
endpaper, with rollerblade tracks running the whole road. mark ${stops.length} stops along it, each a tiny
painted vignette flagged with just its year: ${stops.join(' · ')}. no other text anywhere. hidden somewhere
small and easy to miss, never the focus: a pair of white inline skates resting at the side of the road.`
      const raw = 'data:image/png;base64,' + await window.ozNano.generate(prompt, [await eggRef()].filter(Boolean), '16:9')
      const full = await toJpeg(raw, 1024, 0.85)
      try {
        const root = await ttRoot()
        if (root) await inv('write_b64', { path: root + '/trips/time-map.jpg', b64: full })
      } catch (_) {}
      const w = await readyScenes()
      if (w) { try { w.TT_SCENES.showImage(full, 'THE TIME MAP — every jump on file', 'painted by the traveler · trips/time-map.jpg') } catch (_) {} }
      if (actor) { try { window.OZ_VISION_PENDING = { agent: actor, data: await toJpeg(raw, 512, 0.7) } } catch (_) {} }
      return `the time map is painted and up on the clock (click it to put it away) — saved to trips/time-map.jpg. ${dates.length} stop(s). it's attached to your next look. the list, for the record:\n` + text
    } })

  MT({ id: 'tt_trim', need: 'required: date', card: 'clock', klass: 'sharp', readback: stripBack,
    blurb: 'trim a trip from the folder — manifest, frames, and files go to the TRASH (undo lives there), and the time map redraws.',
    clue:
`trim ONE trip out of the folder — the user's cleanup. the manifest entry, the painted frames, and the
trips/<date>/ files all go — the disk folder moves to the TRASH (recoverable), never a hard delete.
template: { "tool": "tt_trim", "date": "1989-11-09" }
edge: only trim when the USER asks to. no such trip → list what's on file. currently jumped to that date →
still works; suggest coming home after.`,
    strike: async call => {
      const date = normDate(call.date)
      const trips = readTrips()
      if (!trips[date]) return `tt_trim: no trip for "${date}" on file — the folder holds: ${Object.keys(trips).sort().join(' · ') || '(nothing)'}.`
      delete trips[date]
      try { localStorage.setItem('tt_trips', JSON.stringify(trips)) } catch (_) {}
      try { await window.TT_STORE.wipe(date) } catch (_) {}
      try { delete window.SANDBOX['trips/' + date + '/trip.md'] } catch (_) {}   
      try {
        const root = await ttRoot()
        if (root) await inv('trash_file', { path: root + '/trips/' + date })
      } catch (_) {}
      window.TT_TIMEMAP()
      return `trimmed ${date} — the trip folder moved to the TRASH (drag it back out to undo). the time map is redrawn; ${Object.keys(trips).length} trip(s) remain.`
    } })
})()
