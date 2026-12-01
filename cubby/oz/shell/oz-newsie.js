
































































































;(function () {
  const MT = window.makeTool
  if (!MT) return

  
  const scrollWin = () => {
    const f = document.querySelector('.card[data-card="scroll"]:not(.collapsed) iframe')
      || document.querySelector('.card[data-card="scroll"] iframe')
    return f && f.contentWindow
  }
  async function readyScroll() {
    try { if (window.toggleCard) window.toggleCard('scroll', true) } catch (_) {}
    for (let i = 0; i < 40; i++) {
      const w = scrollWin()
      if (w && (w.SF_NEWS || w.SF_RADAR)) return w
      await new Promise(r => setTimeout(r, 250))
    }
    return null
  }

  
  
  
  
  
  
  
  
  const paperBack = () => { try {
      const r = window._ozLastRead
      return r ? ('the reader is standing on: ' + String(r.title || r.url || 'a page').slice(0, 70))
               : 'the reader has nothing open'
    } catch (_) { return 'could not re-read the paper' } }
  const dialBack = () => { try {
      const g = k => { try { return localStorage.getItem(k) } catch (_) { return null } }
      const on = (g('scroll-lanes-on') || '').split(',').filter(Boolean).length
      const mute = (JSON.parse(g('scroll-mute') || '[]') || []).length
      return on + ' lane(s) on \u00b7 ' + mute + ' muted word(s) \u00b7 wx ' + (g('scroll-wx') ? 'set' : 'unset')
    } catch (_) { return 'could not re-read the dials' } }
  const feedBack = () => { try {
      const f = JSON.parse(localStorage.getItem('scroll-feeds') || '[]') || []
      return f.length + ' feed(s) on the wire'
    } catch (_) { return 'could not re-read the wire' } }

  MT({ id: 'psv_read', need: 'required: url', card: 'scroll', klass: 'read', readback: paperBack,
    blurb: 'read any web link CLEAN — the article comes back to you as plain text (up to 14k characters); then give the reader your take.',
    clue: 'read a URL clean.\ntemplate: { "tool": "psv_read", "url": "https://example.com/story" }\nhand it a full http(s) link (e.g. one you got from feed_read); the text comes back to you.',
    strike: async call => {
      const url = String(call.url || '').trim()
      if (!/^https?:\/\//i.test(url)) return 'give me a full http(s) link to read, hot off the wire.'
      if (!window.OZ_CLEAN_READ) return 'the clean read isn\'t up in this window.'
      
      
      
      
      try { return await window.OZ_CLEAN_READ(url, { eyes: window.OZ_ACTOR || 'newsie' }) }
      catch (e) { return (e && e.blocked) ? ((e.say || 'a wall or a bouncer') + ' — the site did not hand over the text. Ask the reader to open the link, select all, copy, and paste it to you.' ) : 'couldn\'t read that one: ' + ((e && e.message) || e) }
    } })

  
  MT({ id: 'psv_radar', card: 'scroll', klass: 'read', readback: feedBack,
    blurb: 'raise the weather radar + 15-minute nowcast on the paper.',
    clue: 'open the radar/nowcast.\ntemplate: { "tool": "psv_radar" }',
    strike: async () => {
      const w = await readyScroll()
      if (w && w.SF_RADAR && w.SF_RADAR.open) { try { w.SF_RADAR.open() } catch (_) {} return 'radar\'s up — the 15-minute nowcast for your town.' }
      return 'couldn\'t raise the radar — open The Port Side View and try again.'
    } })

  
  
  MT({ id: 'psv_settings', card: 'scroll', klass: 'write', readback: dialBack,
    blurb: 'turn the paper to its SETTINGS so the human can tune it — the wire (news sources) · comics · scripture · their stars. you open the page and talk them through; the switches stay theirs.',
    clue: 'open The Port Side View settings for the human to tune.\ntemplate: { "tool": "psv_settings" }\nAfter opening, walk them through it one plain step at a time — you don\'t flip switches, you turn to the page.',
    strike: async () => {
      try { if (window.toggleCard) window.toggleCard('scroll', true) } catch (_) {}
      const card = document.querySelector('.card[data-card="scroll"]')
      let opened = false
      try { if (card && card._toSettings) { card._toSettings(true); opened = true } } catch (_) {}
      if (!opened) { try { window.postMessage({ type: 'oz-open-settings', card: 'scroll' }, '*') } catch (_) {} }
      return 'turned the paper to its settings — the wire, the comics, the scripture, your stars. Flip what you like; those switches are yours, I just turned to the page. Want me to walk you through one?'
    } })

  
  
  
  const FEEDS = ['bbc', 'aljazeera', 'skynews', 'fox', 'npr', 'guardian', 'nyt', 'gnews', 'ars', 'hn', 'quanta', 'phys', 'nature', 'positive', 'goodnews', 'grist', 'ksl', 'abc4', 'deseret']   
  const FEED_DEF = ['bbc', 'aljazeera', 'npr', 'guardian', 'ars', 'positive']
  const LANE_IDS = ['koan', 'wei', 'quote', 'advice', 'fact', 'poem', 'author', 'spirit', 'lesson', 'funny', 'history', 'recipe']
  const COMIC_IDS = ['xkcd', 'smbc', 'pdl', 'oatmeal', 'dino', 'qc']
  const COMIC_DEF = ['xkcd', 'smbc', 'pdl', 'oatmeal', 'dino']
  const SCRIP_IDS = ['bible', 'quran', 'torah', 'gita']
  const TOG_ALIAS = { wireless: 'plug', radio: 'plug', jokes: 'funny', joke: 'funny', koans: 'koan', quotes: 'quote', poems: 'poem', facts: 'fact', tanakh: 'torah', "qur'an": 'quran', radio: 'plug', 'the plug': 'plug' }
  const readArr = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : d.slice() } catch (_) { return d.slice() } }
  const setArr = (k, a) => { try { localStorage.setItem(k, JSON.stringify(a)) } catch (_) {} }
  const toggleIn = (k, d, id, on) => { let a = readArr(k, d).filter(x => x !== id); if (on) a.push(id); setArr(k, a) }
  MT({ id: 'psv_toggle', need: 'required: what · optional: on', card: 'scroll', klass: 'read', readback: dialBack,   
    blurb: 'flip a PSV source or section ON/OFF from chat — a news feed (bbc·ksl·npr·guardian…), a lane (koans·quotes·jokes·scripture…), a comic, the weather ear, the forecast, or the plug. the paper reloads live. LOW-RISK: it only changes what the paper SHOWS.',
    clue: 'toggle a source/section on the paper (it reloads live).\ntemplate: { "tool": "psv_toggle", "what": "ksl", "on": true }\n"what" = a feed (bbc, aljazeera, npr, guardian, nyt, ars, positive, ksl, abc4, deseret…) · a lane (koan, wei, quote, advice, fact, poem, author, spirit, lesson, funny) · a comic (xkcd, smbc, pdl, oatmeal, dino, qc) · a scripture (bible, quran, torah, gita) · or a special (weather, forecast, plug). "on" true/false (defaults true).',
    strike: async call => {
      let what = String(call.what || '').trim().toLowerCase().replace(/^the\s+/, '')
      what = TOG_ALIAS[what] || what
      if (!what) return 'tell me WHAT to flip — a feed (ksl, bbc…), a lane (jokes, koans…), comics, scripture, weather, forecast, or plug.'
      const on = !(call.on === false || call.on === 'false' || call.on === 0 || call.on === 'off')
      let msg = ''
      if (FEEDS.includes(what)) { toggleIn('scroll-feeds', FEED_DEF, what, on); msg = `${on ? 'switched ON' : 'switched off'} the ${what.toUpperCase()} wire` }
      else if (LANE_IDS.includes(what)) { toggleIn('scroll-lanes-on', LANE_IDS.slice(), what, on); msg = `${on ? 'added' : 'dropped'} the ${what} lane` }
      else if (COMIC_IDS.includes(what)) { toggleIn('scroll-comics', COMIC_DEF, what, on); msg = `${on ? 'switched ON' : 'switched off'} the ${what} comic` }
      else if (SCRIP_IDS.includes(what)) { toggleIn('scroll-scripture', [], what, on); msg = `${on ? 'opened' : 'closed'} the ${what} passages` }
      else if (what === 'weather') { try { localStorage.setItem('scroll-wx', on ? '' : 'off') } catch (_) {} msg = `turned the weather ear ${on ? 'ON' : 'off'}` }
      else if (what === 'forecast') { try { localStorage.setItem('scroll-forecast', on ? 'on' : 'off') } catch (_) {} msg = `${on ? 'raised' : 'lowered'} the week-ahead forecast` }
      else if (what === 'plug') { try { localStorage.setItem('scroll-radio-hidden', on ? '0' : '1') } catch (_) {} msg = `${on ? 'brought up' : 'stowed'} the plug` }
      else return `don't know "${what}" — try a feed (ksl, bbc…), a lane (jokes, koans…), a comic, scripture, weather, forecast, or plug.`
      const w = scrollWin(); if (w && w.SF_RELOAD) { try { w.SF_RELOAD() } catch (_) {} }   
      return msg + " — hot off the press, the paper's already reset."
    } })

  
  
  
  MT({ id: 'psv_read_aloud', need: 'optional: url', card: 'scroll', klass: 'read', readback: paperBack,
    readback: () => { try { const R = window.OZ_READ_ALOUD; return R ? (R.speaking() ? 'the house voice is speaking' : 'the house voice is silent') : '' } catch (_) { return '' } },
    blurb: 'read a story OUT LOUD through the house voice — hand it a link (the clean text) or the words themselves; stop:true hushes. no tokens spent.',
    clue: 'read out loud.\ntemplate: { "tool": "psv_read_aloud", "url": "https://example.com/story" }\nor { "tool": "psv_read_aloud", "text": "the words to read", "title": "what it is" } · { "tool": "psv_read_aloud", "stop": true } hushes.',
    strike: async call => {
      const R = window.OZ_READ_ALOUD; if (!R) return 'no reader in the shell.'
      if (call.stop) { R.hush(); return 'hushed.' }
      if (!call.url && !call.text) return 'hand me a link or the words: { "tool": "psv_read_aloud", "url": "…" }'
      try { const r = await R({ url: call.url, text: call.text, title: call.title }); return r === 'stopped' ? 'hushed; that one was already playing.' : "readin' it out now — say stop and I'll hush." }
      catch (e) { return (e && e.blocked) ? 'the site put up a wall — ' + ((e && e.say) || 'a bouncer') + '. paste me the words and I will read those.' : 'could not read it: ' + (e && e.message || e) }
    } })

  
  
  
  
  MT({ id: 'feedline_note', need: 'required: note', card: 'scroll', klass: 'read', readback: feedBack,   
    readback: () => { try { const b = JSON.parse((window.SANDBOX['feedline/bible.json'] || {}).data || '{}'); const t = String(b.text || '').trim().split('\n').pop(); return t ? 'the bible now ends: "' + t.slice(0, 120) + '"' : 'the bible file is empty' } catch (_) { return '' } },
    blurb: 'write one line into your Feedline bible from chat — what the reader wants more or less of, a source to try, a rule. you read it on the next cut. LOW-RISK: a text file the reader can edit or reset in the gear.',
    clue: 'note something in your Feedline bible for the next cut.\ntemplate: { "tool": "feedline_note", "note": "less crypto, more lake" }\n{ "tool": "feedline_note", "list": true } reads the bible back to you. one short line per note; the reader can edit or strike it in the gear.',
    strike: call => {
      const F = 'feedline/bible.json', sb = window.SANDBOX; if (!sb) return 'no sandbox to write in.'
      let b = {}; try { b = JSON.parse((sb[F] || {}).data || '{}') || {} } catch (_) { b = {} }
      const B = window.BIBLE, txt = B ? B.text(Object.assign({ editions: 0 }, b)) : (b.text || '')
      if (call.list) return txt ? 'the bible, as I read it:\n' + txt : 'nothing in the bible yet; the first cut writes it.'
      const note = String(call.note || '').replace(/\s+/g, ' ').trim().slice(0, 200)
      if (!note) return 'what should I note? { "tool": "feedline_note", "note": "…" }'
      const day = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
      b.text = (txt + '\n\n' + day + ' the reader: ' + note).trim()
      sb[F] = { kind: 'code', ext: 'json', mime: '', data: JSON.stringify(b) }
      return 'noted in the bible: "' + note + '". It rides the next cut; strike it in the gear if I got it wrong.'
    } })

  
  
  MT({ id: 'psv_mute', need: 'required: word', card: 'scroll', klass: 'read', readback: dialBack,   
    blurb: 'the muzzle — keep a word or phrase off the paper ("never show me X") or let it back in. every wire, the weird shelf too. LOW-RISK: display only, reversible.',
    clue: 'muzzle a word/phrase — any story carrying it is pulled off the presses — or unmuzzle it.\ntemplate: { "tool": "psv_mute", "word": "tariffs" }\n{ "tool": "psv_mute", "word": "tariffs", "on": false } lets it back in · { "tool": "psv_mute", "list": true } reads the muzzle list.\ncase-blind, matches headlines + teasers, every wire + the weird shelf.',
    strike: call => {
      let cur = []; try { const v = JSON.parse(localStorage.getItem('scroll-mute') || '[]'); if (Array.isArray(v)) cur = v } catch (_) {}
      if (call.list) return cur.length ? 'muzzled: ' + cur.join(' · ') : 'nothing muzzled — the wire runs free.'
      const w = String(call.word || '').trim().toLowerCase().slice(0, 60)
      if (!w) return 'which word? { "tool": "psv_mute", "word": "…" } — or list:true to read the muzzle.'
      const off = call.on === false || call.on === 'false'
      if (off) { if (!cur.includes(w)) return `"${w}" wasn't muzzled.`; cur = cur.filter(x => x !== w) }
      else { if (cur.includes(w)) return `"${w}" is already muzzled.`; cur.push(w) }
      try { localStorage.setItem('scroll-mute', JSON.stringify(cur)) } catch (_) {}
      const w2 = scrollWin(); if (w2 && w2.SF_RELOAD) { try { w2.SF_RELOAD() } catch (_) {} }
      return off ? `"${w}" is back on the wire.` : `"${w}" is muzzled — off every wire, the weird shelf too. tap it in the gear to let it back.`
    } })

  
  
  
  MT({ id: 'psv_search', need: 'required: q · optional: surf', card: 'scroll', klass: 'read', readback: paperBack,
    blurb: 'run a search ON THE PAPER — the named sources (Wikipedia · Wikinews · arXiv), or the open web (DuckDuckGo) with surf:true. results fill the paper; each opens clean in the Portal.',
    clue: 'search the paper for the human.\ntemplate: { "tool": "psv_search", "q": "black holes", "surf": false }\nsurf:true = the open web (DuckDuckGo); false/omit = the named library sources.',
    strike: async call => {
      const q = String(call.q || call.query || call.term || '').trim()
      if (!q) return 'give me something to look up, and I\'ll run it on the paper.'
      const w = await readyScroll()
      if (!(w && w.SF_SEARCH)) return 'the search bar isn\'t up yet — open The Port Side View and try again.'
      try { w.SF_SEARCH(q, !!call.surf); return `on it — searching ${call.surf ? 'the open web' : 'the named sources'} for “${q}”. results are filling the paper; tap any one and I\'ll read it to you clean.` }
      catch (e) { return String((e && e.message) || e) }
    } })

  
  
  
  
  
  
  
  const READOUT_ROSTER = { learnbot: 'learnbot', writer: 'writer', pa: 'pa', toto: 'toto', squiggy: 'squiggy' }   
  MT({ id: 'psv_readout', need: 'required: bot, request · optional: with_portal, trust_session', card: 'scroll', klass: 'read', readback: paperBack,
    blurb: 'the user wants a MORE-POWERFUL bot on this (tutor · writer · pa · toto · coder). you format the handoff and raise a GREEN button — the USER presses it to pass the request (and, only if they asked, the page open in the Portal). you route, you never delegate alone, and nothing leaves without the press — you can\'t be tricked into leaking.',
    clue: 'hand the user\'s request to a stronger bot — GATED behind the user\'s green press.\ntemplate: { "tool": "psv_readout", "bot": "learnbot", "request": "explain this piece like I\'m 12", "with_portal": true, "trust_session": false }\nbot = learnbot | writer | pa | toto | coder. with_portal:true attaches the article open in the Portal — ONLY when the user asked to share it. trust_session:true lets your ONE green press also stand for the rest of tonight (so you can hand to that bot again without asking). Never put private info in "request" — you only relay what the user gave you.',
    strike: async call => {
      const bot = READOUT_ROSTER[String(call.bot || '').trim().toLowerCase()]
      if (!bot) return 'I can hand it to the tutor, the writer, the pa, toto, or the coder — which one?'
      const request = String(call.request || call.ask || '').trim()
      if (!request) return 'what should I ask them? give me the user\'s request in plain words.'
      const wantPortal = call.with_portal === true || call.with_portal === 'true'
      let portal = null; try { portal = window._ozLastRead } catch (_) {}
      const withPage = !!(wantPortal && portal && portal.text)
      let text = request
      if (withPage) text += `\n\n— the reader has this open in the Portal: "${portal.title || 'the page'}"${portal.url ? ' (' + portal.url + ')' : ''}\n\n${String(portal.text).slice(0, 6000)}`
      const doHand = () => {
        if (call.trust_session === true || call.trust_session === 'true') { try { sessionStorage.setItem('oz-newsie-ok-' + bot, '1') } catch (_) {} }
        try { window.ozAskBot(bot, text) } catch (_) {}
      }
      let trusted = false; try { trusted = sessionStorage.getItem('oz-newsie-ok-' + bot) === '1' } catch (_) {}
      if (trusted) { doHand(); return `handed it straight to the ${bot}${withPage ? ', page and all' : ''} — you trust me with them tonight. read all about it.` }
      if (window.OZ_HIL && window.OZ_HIL.ask) {
        window.OZ_HIL.ask('newsie', { label: `hand to the ${bot}${withPage ? ' · WITH the ported page' : ''} — “${request.slice(0, 55)}”`, run: doHand, deny: () => {} })
        return `raised the GREEN button — press it and I\'ll pass this to the ${bot}${withPage ? ', page and all' : ''}. that press is yours; nothing leaves my corner without it. extra, extra.`
      }
      doHand(); return `handed it to the ${bot}.`
    } })

  
  
  
  
  
  
  
  const MAKE_MAP = {
    koan: { id: 'koans' }, koans: { id: 'koans' },
    quote: { id: 'authors' }, quotes: { id: 'authors' },                                  
    author: { id: 'authors-long', voice: 'authors', long: true }, authors: { id: 'authors-long', voice: 'authors', long: true },
    shelf: { id: 'authors-long', voice: 'authors', long: true }, passages: { id: 'authors-long', voice: 'authors', long: true },
    wei: { id: 'wei', voice: 'wei', long: true }, manifest: { id: 'manifest' },
    fact: { id: 'facts', voice: 'facts', long: true }, facts: { id: 'facts', voice: 'facts', long: true },
    poem: { id: 'poetry', voice: 'poetry', long: true }, poems: { id: 'poetry', voice: 'poetry', long: true }, poetry: { id: 'poetry', voice: 'poetry', long: true },
    joke: { id: 'jokes' }, jokes: { id: 'jokes' }, funny: { id: 'jokes' }, funnies: { id: 'jokes' },
    spirit: { id: 'spirituality-long', voice: 'spirituality', long: true }, spirituality: { id: 'spirituality-long', voice: 'spirituality', long: true },
    advice: { id: 'advice', voice: 'advice', long: true },
    obit: { id: 'obits', voice: 'obits', long: true }, obits: { id: 'obits', voice: 'obits', long: true }, obituaries: { id: 'obits', voice: 'obits', long: true },
    ad: { id: 'ads', voice: 'ads', long: true }, ads: { id: 'ads', voice: 'ads', long: true },
    classified: { id: 'classifieds' }, classifieds: { id: 'classifieds' },
    lesson: { id: 'learn' }, lessons: { id: 'learn' }, learn: { id: 'learn' },
    recipe: { id: 'recipes', voice: 'recipes', long: true }, recipes: { id: 'recipes', voice: 'recipes', long: true },
    meditation: { id: 'meditations' }, meditations: { id: 'meditations' },
    exercise: { id: 'exercise' }, move: { id: 'exercise' },
  }
  MT({ id: 'psv_make', need: 'required: lane · optional: n, art', card: 'scroll', klass: 'write', readback: feedBack,
    blurb: 'MAKE NEW pieces for a lane — fresh koans, quotes, jokes, lessons, spirituality, facts, poems, or recipes — via the lane generator (needs a provider key). they grow the shared library and show on the paper live.',
    clue: 'generate new pieces for a lane.\ntemplate: { "tool": "psv_make", "lane": "jokes", "n": 5, "art": false }\nlane = koans | quotes (short) | authors (long passages) | jokes | facts | poems | wei | spirituality | advice | obits | ads | classifieds | lessons | recipes. n = how many (1-20, default 5). art:true illustrates them IF the image wallet is loaded (koans · jokes only). the doctrine/voice comes from the lane\'s own studio settings.',
    strike: async call => {
      const m = MAKE_MAP[String(call.lane || '').trim().toLowerCase()]
      if (!m) return 'which lane should I make more of? koans, quotes, authors, jokes, facts, poems, wei, spirituality, advice, obits, ads, classifieds, lessons, or recipes.'
      if (!window.LANE_GEN) return 'the press isn\'t warmed up yet (the lane generator isn\'t loaded) — try again in a beat.'
      const n = Math.min(20, Math.max(1, parseInt(call.n, 10) || 5))
      const art = call.art === true || call.art === 'true'
      try {
        const r = await window.LANE_GEN(m.id, n, art, () => {}, { voice: m.voice, long: m.long })
        const w = scrollWin(); if (w && w.SF_RELOAD) { try { w.SF_RELOAD() } catch (_) {} }
        
        
        const laneWord = String(call.lane).trim().toLowerCase()
        
        if (!r.made) return `the press misfired — 0 fresh ${laneWord} came off the line. run it again; if it keeps jamming, the gen provider may be hiccuping.`
        return `set ${r.made} fresh ${laneWord}${r.painted ? ' (' + r.painted + ' with a picture)' : ''} in type — they're in the library and on the paper. read all about 'em.`
      } catch (e) {
        const m = (e && e.message) || String(e)
        return 'couldn\'t run the press: ' + m + (/engine|key|loaded/i.test(m) ? ' — set a provider key in the gear and I\'ll roll a fresh batch.' : '')
      }
    } })
})()
