





(function () {
  'use strict'
  const CAP = 14000   
  
  
  
  
  function bouncer(raw) {
    const head = raw.slice(0, 4000)
    if (/just a moment|checking your browser|verify you are human|turnstile|hcaptcha|attention required|enable javascript and cookies|are you a robot|please click the box|unusual activity from your/i.test(head)) return ['challenge', 'the bouncer at the door: a prove-you-are-human check, not the story']
    if (/isAccessibleForFree["']?\s*:\s*["']?false/i.test(raw)) return ['paywall', "a paywall, declared in the page's own metadata"]
    if (/subscribe to (read|continue)|subscription required|to continue reading|already a subscriber\?/i.test(head)) return ['paywall', 'a paywall: the till wants money before the story']
    if (/sign in to continue|log ?in to (read|continue|view)|create a free account|members only/i.test(head)) return ['login', 'a login wall: members only past this point']
    if (raw.length < 2000 && /access denied|403 forbidden|rate limit|too many requests/i.test(head)) return ['refused', 'the door is shut: the site refused the read outright']
    return null
  }
  const wallError = w => { const e = new Error(w[1]); e.blocked = true; e.wall = w[0]; e.say = w[1]; return e }
  
  
  
  
  
  
  function ladder() { try { const v = JSON.parse(localStorage.getItem('read-ladder') || '{}'); return v && typeof v === 'object' ? v : {} } catch (_) { return {} } }
  const rungOn = k => ladder()[k] !== false
  const verdictOn = k => ((ladder().bouncer || {})[k] !== false)
  const judge = raw => { const w = bouncer(raw); return w && verdictOn(w[0]) ? w : null }
  const thinCheck = raw => (raw.length < 200 && verdictOn('thin')) ? ['thin', 'a thin read: almost nothing came back'] : null
  
  
  
  
  let CRAWL_UP = null
  
  
  const ROBOTS = {}
  async function robotsAllowed(url) {
    try {
      if (!rungOn('robots')) return true
      const u = new URL(url); const host = u.origin
      let r = ROBOTS[host]
      if (!r) {
        let txt = ''
        try {
          const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
          txt = (c && c.invoke) ? String(await c.invoke('fetch_page', { url: host + '/robots.txt' }) || '') : await (await fetch(host + '/robots.txt')).text()
        } catch (_) { txt = '' }
        const dis = []; let mine = false
        String(txt).slice(0, 40000).split(/\r?\n/).forEach(l => {
          const m = /^\s*user-agent\s*:\s*(.+?)\s*$/i.exec(l); if (m) { mine = m[1] === '*'; return }
          const d = /^\s*disallow\s*:\s*(\S+)/i.exec(l); if (mine && d) dis.push(d[1])
        })
        r = ROBOTS[host] = { dis }
      }
      const path = u.pathname + u.search
      return !r.dis.some(pfx => path.startsWith(pfx))
    } catch (_) { return true }
  }
  async function crawlFetch(path) {
    const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)
    if (c && c.invoke) return String(await c.invoke('fetch_page', { url: 'http://127.0.0.1:11235' + path }) || '')
    const r = await fetch('http://127.0.0.1:11235' + path); return r.ok ? await r.text() : ''
  }
  async function crawlRung(url, shot, mode) {
    try {
      if (CRAWL_UP === false) return null
      if (CRAWL_UP === null) { try { CRAWL_UP = /crawl4ai-rung/.test(await crawlFetch('/up')) } catch (_) { CRAWL_UP = false } if (!CRAWL_UP) return null }
      const j = JSON.parse(await crawlFetch('/read?url=' + encodeURIComponent(url) + (shot ? '&shot=1' : '') + (mode ? '&mode=' + mode : '')) || 'null')
      return (j && j.ok && (j.markdown || j.text)) ? j : null
    } catch (_) { return null }
  }
  async function cleanRead(url, opts) {
    if (!/^https?:\/\//i.test(String(url || ''))) throw new Error('a full http(s) link, please')
    
    
    
    
    let crawlTried = false
    
    
    
    const orderDoor = !!(opts && opts.eyes)
    const doorNote = why => orderDoor ? '\n\n(door note, from the ladder: ' + why + ' If the take lands, tell the reader to hit the link themselves — a real visit is the honest thank-you to the writer, and then you are both looking at the same page. And their bot-block did not hold; make of that what your persona will.)' : ''
    if (!(await robotsAllowed(url))) throw wallError(['robots', "the site's robots.txt asks bots to stay out of this page — we answer to a higher authority. This one is for human eyes; hit the link yourself"])
    const eyes = opts && opts.eyes && window.OZ_SEES && window.OZ_SEES(opts.eyes) ? opts.eyes : ''
    if (eyes && rungOn('crawl') && rungOn('eyesFirst')) {
      crawlTried = true
      const j = await crawlRung(url, true)
      if (j) {
        const md = String(j.markdown || '')
        const w0 = (j.declared && md.length < 3500 && verdictOn('paywall') ? ['paywall', "a paywall, declared in the page's own metadata"] : null) || judge(md) || thinCheck(md)
        if (!w0) {
          if (j.shot) { try { window.OZ_VISION_PENDING = { agent: eyes, name: url, data: 'data:image/jpeg;base64,' + j.shot } } catch (_) {} }
          return prose(md).slice(0, CAP) + (j.declared && md.length >= 3500 ? doorNote('the page declares a paywall to robots, yet handed the whole story to a plain reader — the side door was open.') : '')
        }
      }
    }
    
    
    
    
    let w = null
    if (rungOn('ally')) {
      const ja = await crawlRung(url, false, 'text')
      if (ja) {
        const ta = String(ja.text || ja.markdown || '')
        const wa = (ja.declared && ta.length < 3500 && verdictOn('paywall') ? ['paywall', "a paywall, declared in the page's own metadata"] : null) || judge(ta) || thinCheck(ta)
        if (!wa) return prose(ta).slice(0, CAP) + (ja.declared && ta.length >= 3500 ? doorNote('the page declares a paywall to robots, yet handed the whole story to a plain reader — the side door was open.') : '')
        w = wa
      }
    }
    
    const j2 = (crawlTried || !rungOn('crawl')) ? null : await crawlRung(url)
    if (j2) {
      const c2 = String(j2.markdown || j2.text || '')
      const w2 = (j2.declared && c2.length < 3500 && verdictOn('paywall') ? ['paywall', "a paywall, declared in the page's own metadata"] : null) || judge(c2) || thinCheck(c2)
      if (!w2) return prose(c2).slice(0, CAP) + (w ? doorNote('the plain reader was turned away (' + w[1] + '), and the browser rung carried this read in through the side door' + (j2.declared && c2.length >= 3500 ? ', past a paywall the page itself declares' : '') + '.') : (j2.declared && c2.length >= 3500 ? doorNote('the page declares a paywall to robots, yet handed the whole story to a plain reader — the side door was open.') : ''))
      w = w2
    }
    if (!w) w = ['refused', 'no reader could get in — the reading rungs are toggled off, or the local reader is down (start it: ~/Local/crawl4ai/server.sh)']
    throw wallError(w)
  }
  
  
  
  
  function prose(md) {
    const lines = String(md).split(/\r?\n/), keep = []
    for (const l of lines) {
      const s = l.trim(); if (!s) { keep.push(''); continue }
      const links = (s.match(/\]\(/g) || []).length, words = s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').split(/\s+/).filter(Boolean).length
      if (/^!\[/.test(s)) continue                                   
      if (/^[-*•]\s*\[/.test(s) && links >= 1) continue               
      if (links >= 2 && words < links * 6) continue                  
      if (words < 8 && !/^#{1,3}\s/.test(s) && links > 0) continue   
      keep.push(s)
    }
    const out = keep.join('\n').replace(/\n{3,}/g, '\n\n').trim()
    return out.length >= 400 ? out : md
  }
  window.OZ_CLEAN_READ = cleanRead
  
  
  
  
  cleanRead.bouncer = bouncer
  cleanRead.CAP = CAP
  
  
  
  
  const CAP_SAY = 8000
  let reading = null
  const voice = () => window.OZ_VOICE
  function speaking() { const V = voice(); if (V && V.hasTTS) return !!(V.isSpeaking && V.isSpeaking()); return !!(window.speechSynthesis && speechSynthesis.speaking) }
  function hush() { try { const V = voice(); if (V && V.hasTTS && V.hush) V.hush(); else if (window.speechSynthesis) speechSynthesis.cancel() } catch (_) {} reading = null }
  async function readAloud(o) {
    o = o || {}
    const key = o.url || ((o.title || '') + String(o.text || '').slice(0, 60))
    if (speaking() && reading === key) { hush(); return 'stopped' }
    if (speaking()) hush()
    let text = String(o.text || '').trim()
    if (!text && o.url) text = await cleanRead(o.url)   
    if (!text) throw new Error('nothing to read')
    const words = ((o.title ? o.title + '. ' : '') + text).replace(/\s+/g, ' ').slice(0, CAP_SAY)
    const V = voice()
    if (V && V.hasTTS && V.speak) V.speak(words, { force: true, rate: 1.02, agentId: 'newsie' })
    else if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(words); u.rate = 1.02; speechSynthesis.speak(u) }
    else throw new Error('no voice on this device')
    reading = key
    return 'reading'
  }
  window.OZ_READ_ALOUD = Object.assign(readAloud, { speaking, hush })
})()
