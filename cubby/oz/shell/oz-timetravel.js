





























































































;(function () {
  const MT = window.makeTool
  if (!MT) return

  
  
  const clockWin = () => {
    const f = document.querySelector('.card[data-card="clock"]:not(.collapsed) iframe')
      || document.querySelector('.card[data-card="clock"] iframe')
    return f && f.contentWindow
  }
  async function readyClock() {
    try { if (window.toggleCard) window.toggleCard('clock', true) } catch (_) {}
    for (let i = 0; i < 40; i++) {
      const w = clockWin()
      if (w && w.TIME_JUMP) return w
      await new Promise(r => setTimeout(r, 250))
    }
    return null
  }

  
  
  
  
  const g = k => { try { return localStorage.getItem(k) } catch (_) { return null } }
  const ttWhere = () => { try {
      const t = JSON.parse(g('tt_trip') || 'null')
      return t && t.date ? 'the clock is standing on ' + t.date : 'the clock is on now'
    } catch (_) { return 'could not read where the clock is standing' } }
  const ttTrips = () => { try {
      const sb = window.SANDBOX || {}
      const n = Object.keys(sb).filter(k => k.indexOf('trips/') === 0 && /trip\.md$/.test(k)).length
      return n + ' trip(s) saved in trips/ \u00b7 ' + ttWhere()
    } catch (_) { return ttWhere() } }
  const ttDrafts = () => { try {
      const a = g('clock-alarm-draft'), c = g('clock-countdown-draft')
      const set = JSON.parse(g('clock-alarms') || '[]') || []
      return 'alarm draft: ' + (a ? 'in progress' : 'empty') + ' \u00b7 countdown draft: ' + (c ? 'in progress' : 'empty') +
        ' \u00b7 ' + set.length + ' alarm(s) set'
    } catch (_) { return 'could not re-read the drafts' } }

  MT({ id: 'tt_jump', need: 'required: date', card: 'clock', klass: 'write', readback: ttWhere,
    blurb: 'run the clock to a date — flip-spin, real archive weather, real period front pages; the trip saves itself.',
    clue: 'jump the clock to a date (past or future).\ntemplate: { "tool": "tt_jump", "date": "1932-05-04" }  (YYYY-MM-DD)',
    strike: async call => {
      const w = await readyClock()
      if (!w) return 'the clock would not wake — open the clock card and try again'
      
      const m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(String(call.date || '').trim())
      return await w.TIME_JUMP.jump(m ? `${m[1]}-${String(m[2]).padStart(2, '0')}-${String(m[3]).padStart(2, '0')}` : String(call.date || '').trim())
    } })

  MT({ id: 'tt_return', card: 'clock', klass: 'write', readback: ttWhere,
    blurb: 'come home — restore the clock to the present.',
    clue: 'return to the present.\ntemplate: { "tool": "tt_return" }',
    strike: async () => {
      const w = clockWin()
      if (w && w.TIME_JUMP) { w.TIME_JUMP.back(); return 'home. the present, as we left it.' }
      return 'already home — the clock is in the present (or closed).'
    } })

  MT({ id: 'tt_trips', card: 'clock', klass: 'read', readback: ttTrips,
    blurb: 'the trips folder — every saved adventure; revisiting one is nearly free.',
    clue: 'list saved trips.\ntemplate: { "tool": "tt_trips" }',
    strike: () => {
      let s = {}
      try { s = JSON.parse(localStorage.getItem('tt_trips') || '{}') } catch (_) {}
      const keys = Object.keys(s).sort()
      if (!keys.length) return 'the trips folder is empty — no jumps saved yet.'
      return 'saved trips (tt_jump any of these — the manifest is the memory, no fetches needed):\n' +
        keys.map(k => `  ${k} — ${s[k].papers?.length || 0} papers · ${s[k].events?.length || 0} events${s[k].weather ? ' · weather' : ''}${s[k].future ? ' · FUTURE' : ''}`).join('\n')
    } })

  
  
  
  
  
  MT({ id: 'koans', need: 'optional: tradition, defaults, make, pics', card: 'clock', klass: 'read', readback: () => 'the koan deck is a read \u2014 nothing on the clock moved',
    blurb: 'grow the kōan lane — steer it (any register OR doctrine, e.g. "nihilist late-stage capitalism"), hide the stock ones, and write new ones (optionally painted).',
    clue: 'steer + grow the kōan lane.\n'
      + 'template: { "tool": "koans", "tradition": "nihilist late-stage capitalism", "defaults": "off", "make": 10, "pics": true }\n'
      + '· tradition: FREE TEXT — the whole phrase steers the voice (it becomes the lane\'s doctrine); a matched word (zen/nihilist/stoic/absurdist/taoist) picks the art style\n'
      + '· defaults: "off" hides the built-in kōans, "on" restores them (only if the user asked)\n'
      + '· make: how many new ones to write (omit/0 = none)\n'
      + '· pics: true = paint each one — ⚠️ this SPENDS image credits, so only when the user says "with pics".',
    strike: async call => {
      const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); if (v != null) return v } catch (_) {}
                            try { return typeof d === 'string' ? JSON.parse(d) : d } catch (_) { return d } }   
      const S = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (_) {} }
      const out = []
      const ART = ['zen buddhist', 'nihilist', 'stoic', 'absurdist', 'taoist']
      const trad = String(call.tradition || '').trim()
      if (trad) {
        
        
        
        try { localStorage.setItem('clock-filter-koans', trad) } catch (_) {}
        const low = trad.toLowerCase()
        const art = low === 'zen' ? 'zen buddhist' : (ART.find(k => low.includes(k.split(' ')[0])) || 'zen buddhist')
        try { localStorage.setItem('clock-path-koans', art) } catch (_) {}
        out.push(`steered to "${trad}"`)
      }
      if (call.defaults === 'off') { S('clock-off-koans', J('clock-seeds-koans', '[]')); out.push('the stock kōans are hidden — only your own show now') }
      else if (call.defaults === 'on') { S('clock-off-koans', []); out.push('the stock kōans are back on') }
      const n = Math.min(20, Math.max(0, +call.make || 0))
      if (n) {
        if (!window.LANE_GEN) return (out.length ? out.join('; ') + '; but ' : '') + 'the lane generator is not loaded'
        const wantPics = !!call.pics
        const canPaint = wantPics && !!(window.ozNano && window.ozNano.ready())
        try {
          const r = await window.LANE_GEN('koans', n, canPaint, () => {})
          out.push(`wrote ${r.made} new kōan${r.made === 1 ? '' : 's'}${r.painted ? ` · painted ${r.painted}` : (wantPics && !canPaint ? ' (no image key set — text only)' : '')}`)
        } catch (e) { out.push('the well was dry — ' + ((e && e.message) || e)) }
      }
      return out.length ? out.join('; ') + '.' : 'nothing to do — give me a tradition, a count, defaults on/off, or pics.'
    } })

  
  
  
  
  
  const stripTag = s => String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim()
  async function grabFeed(url) {
    try { const r = await fetch(url); if (r.ok) return await r.text() } catch (_) {}
    const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)   
    if (c && c.invoke) { try { const t = await c.invoke('fetch_page', { url }); if (t) return t } catch (_) {} }
    return ''
  }
  function parseItems(xml, n) {
    const out = []
    try {
      const doc = new DOMParser().parseFromString(xml, 'text/xml')
      let nodes = Array.from(doc.getElementsByTagName('item'))
      if (!nodes.length) nodes = Array.from(doc.getElementsByTagName('entry'))   
      for (const it of nodes.slice(0, n)) {
        const g = t => it.getElementsByTagName(t)[0]
        const title = stripTag(g('title') && g('title').textContent)
        let link = ''
        const l = g('link')
        if (l) link = l.getAttribute('href') || l.textContent || ''
        link = String(link).trim()
        if (title && /^https?:\/\//i.test(link)) out.push({ title: title.slice(0, 140), link })
      }
    } catch (_) {}
    return out
  }
  MT({ id: 'feed_read', need: 'optional: per', card: 'clock', klass: 'read',
    readback: () => { try { const h = JSON.parse(g('clock-headlines') || '[]') || []; return h.length + ' headline(s) on the clock' } catch (_) { return 'could not re-read the headlines' } },
    blurb: 'look inside the human\'s switched-on feeds — pull the current headlines and their links to share in chat.',
    clue: 'read the user\'s on-feeds and return real headlines + links.\n'
      + 'template: { "tool": "feed_read", "per": 3 }  (per = headlines per source, default 3, max 6)\n'
      + 'optionally { "feeds": ["bbc","hope"] } to read only those; omit to read everything switched on. Hand the links back in your reply so the user can click through.',
    strike: async call => {
      let tax = {}, hl = {}
      try { tax = JSON.parse(localStorage.getItem('clock-taxonomy') || '{}') } catch (_) {}
      try { hl = JSON.parse(localStorage.getItem('clock-headlines') || '{}') } catch (_) {}
      const urls = tax.feedUrls || {}, names = tax.feeds || {}, packs = tax.packs || {}
      const per = Math.min(6, Math.max(1, +call.per || 3))
      
      let want = []
      if (Array.isArray(call.feeds) && call.feeds.length) want = call.feeds.slice()
      else (hl.bars || []).forEach(b => (b.feeds || []).forEach(f => want.push(f)))
      const feedIds = new Set()
      want.forEach(f => { if (packs[f]) packs[f].forEach(m => feedIds.add(m)); else if (urls[f]) feedIds.add(f) })
      const ids = [...feedIds].filter(f => urls[f])
      if (!ids.length) return 'no readable news feeds are switched on — the on-lanes may be the hand-rolled ones (kōans, quotes), which have no articles to link. turn on a news source or a pack in the clock.'
      const blocks = []
      await Promise.all(ids.map(async f => {
        const items = parseItems(await grabFeed(urls[f]), per)
        if (items.length) blocks.push(`${names[f] || f}:\n` + items.map(it => `  • ${it.title}\n    ${it.link}`).join('\n'))
      }))
      if (!blocks.length) return 'the feeds are on but nothing came back just now (a source may be down) — try again in a moment.'
      return 'here\'s what\'s on your feeds right now (share the ones that fit, with their links):\n\n' + blocks.join('\n\n')
    } })

  
  
  
  
  const DOW = { sun: 0, sunday: 0, mon: 1, monday: 1, tue: 2, tues: 2, tuesday: 2, wed: 3, weds: 3, wednesday: 3, thu: 4, thur: 4, thurs: 4, thursday: 4, fri: 5, friday: 5, sat: 6, saturday: 6 }
  function normDays(d) {
    if (!d) return []
    if (typeof d === 'string') {
      const s = d.toLowerCase()
      if (/weekday|week day/.test(s)) return [1, 2, 3, 4, 5]
      if (/weekend/.test(s)) return [0, 6]
      if (/daily|every ?day|each day/.test(s)) return [0, 1, 2, 3, 4, 5, 6]
      d = s.split(/[,\s]+/)
    }
    const out = new Set()
    ;(Array.isArray(d) ? d : [d]).forEach(x => { const n = typeof x === 'number' ? x : DOW[String(x).toLowerCase().trim()]; if (n >= 0 && n <= 6) out.add(n) })
    return [...out].sort()
  }
  MT({ id: 'alarm_draft', need: 'required: time · optional: days, label', card: 'clock', klass: 'write', readback: ttDrafts,
    blurb: 'draft an alarm for the human to review and save in settings — you never arm it yourself.',
    clue: 'draft an alarm; the human reviews + saves it. You do NOT arm it.\n'
      + 'template: { "tool": "alarm_draft", "time": "06:40", "days": "weekdays", "label": "gym" }\n'
      + '· time: 24h "HH:MM" (required) · days: "weekdays"|"weekend"|"daily"|["mon","wed"] for repeating, omit for a one-off next-occurrence · label: optional · date: "YYYY-MM-DD" for a specific one-off day.\n'
      + 'After drafting, TELL the user you\'ve put a draft in their clock settings to check and save — you cannot arm it, that\'s their call.',
    strike: async call => {
      const t = String(call.time || '').trim()
      const m = /^(\d{1,2}):(\d{2})$/.exec(t)
      if (!m) return 'I need a time as HH:MM (24-hour) to draft the alarm — e.g. "06:40".'
      const hh = String(Math.min(23, +m[1])).padStart(2, '0'), mm = String(Math.min(59, +m[2])).padStart(2, '0')
      const days = normDays(call.days)
      const repeat = days.length > 0
      const draft = {
        label: String(call.label || '').slice(0, 40),
        time: `${hh}:${mm}`, repeat, days,
        date: repeat ? '' : (String(call.date || '').match(/^\d{4}-\d{2}-\d{2}$/) ? call.date : ''),
        sound: ['tone432'], plays: 'repeat', dismiss: ['circle'], ramp: true, voice: 'none', snoozeMin: 9, snoozeMax: 3,
      }
      try { localStorage.setItem('clock-alarm-draft', JSON.stringify(draft)) } catch (_) { return 'could not save the draft (storage blocked).' }
      
      try { localStorage.setItem('clock-settings-focus', 'alarm') } catch (_) {}
      try { if (window.toggleCard) window.toggleCard('clock', true) } catch (_) {}
      try { const card = document.querySelector('.card[data-card="clock"]'); if (card && card._toSettings) card._toSettings(true) } catch (_) {}
      const when = repeat ? (days.length === 5 && days.join() === '1,2,3,4,5' ? 'weekdays' : days.length === 7 ? 'every day' : days.map(d => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]).join(', ')) : (draft.date || 'the next ' + draft.time)
      return `drafted an alarm for ${draft.time} · ${when}${draft.label ? ' — ' + draft.label : ''}. It's waiting in your clock settings marked DRAFT — check it and hit save & arm. I can't arm it myself; that's your call.`
    } })

  
  
  
  MT({ id: 'alarm_test', card: 'clock', klass: 'read', readback: ttDrafts,
    blurb: 'press the trust button — ring an alarm\'s REAL ladder in 10 seconds so the human hears it works. dismiss:true hushes a ringing test. WARN them first: it rings out loud.',
    clue: 'prove an alarm rings: fires the REAL path (ladder → wake screen → dismiss) in 10 seconds.\n'
      + 'template: { "tool": "alarm_test" }  ·  { "tool": "alarm_test", "label": "gym" } tests the alarm with that label\n'
      + '{ "tool": "alarm_test", "dismiss": true } hushes a ringing test (the human can also dismiss on-screen).\n'
      + 'Warn the human in YOUR OWN chat message that it will ring OUT LOUD before you call this (the receipt repeats it).',
    strike: async call => {
      let w = clockWin()
      
      
      if (!w || !w.ALARM_TEST) {
        try { if (window.toggleCard) window.toggleCard('clock', true) } catch (_) {}
        for (let i = 0; i < 10; i++) {
          await new Promise(r => setTimeout(r, 300))
          w = clockWin()
          if (w && w.ALARM_TEST) break
        }
      }
      if (!w) return 'the clock card wouldn\'t open — open it by hand and try again.'
      if (call.dismiss) {
        if (w.ALARM_DISMISS) { try { w.ALARM_DISMISS() } catch (_) {}; return 'hushed — the test wake is down.' }
        return 'nothing to hush (the alarm engine hasn\'t loaded, or nothing rang).'
      }
      if (!w.ALARM_TEST) return 'the alarm engine isn\'t loaded in the clock yet — give it a beat.'
      let a = null
      try {
        const all = JSON.parse(localStorage.getItem('clock-alarms') || '[]')
        a = call.label ? all.find(x => String(x.label || '').toLowerCase() === String(call.label).toLowerCase()) : all[0]
      } catch (_) {}
      try { w.ALARM_TEST(a || undefined) } catch (_) { return 'the test would not fire — the engine choked.' }
      return 'count to ten — ' + (a ? `"${a.label || a.time}"` : 'the test alarm') + ' rings its real ladder, real wake screen, real dismiss. that\'s the proof.'
    } })

  
  
  
  MT({ id: 'nap_start', need: 'optional: minutes', card: 'clock', klass: 'write', readback: ttDrafts,
    blurb: 'start a nap — any minutes (the chips offer 20/30/90). one nap timer, re-aimed each call; a bowl rings first, then a klaxon till dismissed. stop:true cancels.',
    clue: 'start (or stop) the nap — the same single nap timer the timer card\'s chips drive.\n'
      + 'template: { "tool": "nap_start", "minutes": 20 }  ·  { "tool": "nap_start", "stop": true } cancels a running nap\n'
      + 'minutes: 1–180 (default 20). when it lands: a bowl, then a klaxon till the human dismisses it.',
    strike: call => {
      const rd = k => { try { return JSON.parse(localStorage.getItem(k)) } catch (_) { return null } }
      const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (_) {} }
      const run = rd('clock-timer-run') || {}
      if (call.stop) {
        if (!run.nap) return 'no nap running.'
        delete run.nap; wr('clock-timer-run', run)
        return 'nap cancelled — the run\'s cleared, no klaxon coming.'
      }
      const mins = Math.min(180, Math.max(1, parseInt(call.minutes, 10) || 20))
      const all = Array.isArray(rd('clock-timers')) ? rd('clock-timers') : []
      const nap = { id: 'nap', label: 'nap', seq: [{ n: 'nap', d: mins, unit: 'min', plays: 'repeat', tone: ['bowl', 'klaxon'] }], unit: 'min', loop: false }
      const i = all.findIndex(x => x && x.id === 'nap')
      if (i >= 0) all[i] = nap; else all.push(nap)
      wr('clock-timers', all)
      run.nap = { startedAt: Date.now(), phase: 0 }; wr('clock-timer-run', run)
      return `nap set — ${mins} minutes, then a bowl, then a klaxon till dismissed. sleep fast.`
    } })

  
  
  function flipToSettings(focus) {
    try { localStorage.setItem('clock-settings-focus', focus) } catch (_) {}
    try { if (window.toggleCard) window.toggleCard('clock', true) } catch (_) {}
    try { const card = document.querySelector('.card[data-card="clock"]'); if (card && card._toSettings) card._toSettings(true) } catch (_) {}
  }
  MT({ id: 'countdown_draft', need: 'required: date · optional: time, label', card: 'clock', klass: 'write', readback: ttDrafts,
    blurb: 'draft a countdown to a date for the human to review + save — you never save it yourself.',
    clue: 'draft a countdown; the human reviews + saves it.\n'
      + 'template: { "tool": "countdown_draft", "label": "trip", "date": "2026-12-25", "time": "09:00" }\n'
      + '· date "YYYY-MM-DD" required · time "HH:MM" optional · label optional. After drafting, tell the user it is in their clock settings to check and save.',
    strike: async call => {
      const date = String(call.date || '').match(/^\d{4}-\d{2}-\d{2}$/) ? call.date : ''
      if (!date) return 'I need a date as YYYY-MM-DD to draft the countdown.'
      const time = String(call.time || '').match(/^\d{1,2}:\d{2}$/) ? call.time : '00:00'
      const draft = { label: String(call.label || '').slice(0, 40), target: date, time, units: [] }
      try { localStorage.setItem('clock-countdown-draft', JSON.stringify(draft)) } catch (_) { return 'could not save the draft (storage blocked).' }
      flipToSettings('countdown')
      return `drafted a countdown to ${date}${time !== '00:00' ? ' ' + time : ''}${draft.label ? ' — ' + draft.label : ''}. It's in your clock settings marked DRAFT — check it and hit save. That's your call, not mine.`
    } })
  MT({ id: 'timer_draft', need: 'required: phases · optional: label, rounds', card: 'clock', klass: 'write', readback: ttDrafts,
    blurb: 'draft an interval timer (work/rest phases) for the human to review + save.',
    clue: 'draft an interval timer; the human reviews + saves it.\n'
      + 'template: { "tool": "timer_draft", "label": "core", "phases": [{"n":"sit up","d":30},{"n":"rest","d":15}], "rounds": 3 }\n'
      + '· phases: each a name + seconds · rounds: repeat the whole phase set (optional, default 1) · label optional. After drafting, tell the user it is in their clock settings to check and save.',
    strike: async call => {
      let phases = (Array.isArray(call.phases) ? call.phases : [])
        .map(p => ({ n: String((p && p.n) || 'phase').slice(0, 24), d: Math.max(1, Math.min(86400, +(p && p.d) || 30)) }))
        .slice(0, 20)
      if (!phases.length) return 'I need at least one phase (a name + seconds) to draft the timer.'
      const rounds = Math.max(1, Math.min(50, +call.rounds || 1))
      let seq = []
      for (let i = 0; i < rounds; i++) seq = seq.concat(phases.map(p => ({ n: p.n, d: p.d, unit: 'sec' })))
      const draft = { label: String(call.label || '').slice(0, 40), seq, unit: 'sec', loop: false, shuffle: false, tone: 'chime' }
      try { localStorage.setItem('clock-timer-draft', JSON.stringify(draft)) } catch (_) { return 'could not save the draft (storage blocked).' }
      flipToSettings('timer')
      return `drafted a ${phases.length}-phase timer${rounds > 1 ? ' × ' + rounds + ' rounds' : ''}${draft.label ? ' (' + draft.label + ')' : ''}. It's in your clock settings marked DRAFT — check it and hit save. That's your call.`
    } })
})()
