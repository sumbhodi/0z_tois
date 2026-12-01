



























































































;(function () {
  'use strict'
  
  
  const MIRROR  = u => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u)
  const MIRROR2 = u => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u)

  
  async function metal(url) {
    const P = window.parent, c = P && P.__TAURI__ && (P.__TAURI__.core || P.__TAURI__)
    if (!(c && c.invoke)) throw new Error('no bolt')
    const t = await c.invoke('fetch_page', { url }); if (!t) throw new Error('empty'); return t
  }
  
  
  
  const wait = () => (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? { signal: AbortSignal.timeout(12000) } : {})
  async function grab(url) {
    try { const r = await fetch(url, wait()); if (r.ok) return await r.text() } catch (_) {}
    try { return await metal(url) } catch (_) {}
    try { const r = await fetch(MIRROR(url), wait()); if (r.ok) return await r.text() } catch (_) {}
    const r = await fetch(MIRROR2(url), wait()); if (r.ok) return await r.text()
    throw new Error('feed unreachable')
  }

  const picOf = m => {
    const u = m.getAttribute('url') || ''
    const t = (m.getAttribute('type') || '') + (m.getAttribute('medium') || '')
    return u && (/image/.test(t) || /\.(jpe?g|png|webp)([?#]|$)/i.test(u)) ? u : ''
  }
  function parse(xml) {
    const doc = new DOMParser().parseFromString(xml, 'text/xml')
    let nodes = Array.from(doc.querySelectorAll('item'))            
    if (!nodes.length) nodes = Array.from(doc.querySelectorAll('entry'))  
    return nodes.slice(0, 14).map(it => {
      const g = t => it.querySelector(t)?.textContent || ''
      const raw = g('description') || g('summary') || g('content') || ''
      let img = '', best = 0
      ;['thumbnail', 'content'].forEach(tag => Array.from(it.getElementsByTagNameNS('*', tag)).forEach(m => {
        const u = picOf(m), w = parseInt(m.getAttribute('width'), 10) || 1
        if (u && w > best) { img = u; best = w }
      }))
      if (!img) { const e = it.querySelector('enclosure[type^="image"]'); if (e) img = e.getAttribute('url') || '' }
      if (!img) { const mm = raw.match(/<img[^>]+src=['"]([^'"]+)['"]/i); if (mm && !/pixel|track|1x1/i.test(mm[1])) img = mm[1] }
      
      
      if (!img) {
        let enc = ''; try { const n = it.getElementsByTagNameNS('*', 'encoded')[0]; enc = n ? n.textContent : '' } catch (_) {}
        const hay = (enc || raw).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&')
        const mm = hay.match(/<img[^>]+src=['"]([^'"]+)['"]/i); if (mm && !/pixel|track|1x1/i.test(mm[1])) img = mm[1]
      }
      let link = (it.querySelector('link')?.textContent || '').trim()
      if (!link) { const a = it.querySelector('link'); link = (a && (a.getAttribute('href') || a.textContent) || '').trim() }
      const when = g('pubDate') || g('published') || g('updated') || ''
      return {
        title: (g('title') || '').replace(/\s+/g, ' ').trim(), link,
        desc: raw.replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 360),
        img, hero: !!img, ts: when ? Date.parse(when) || 0 : 0,
      }
    }).filter(x => x.title && x.link)
  }

  
  const FALLBACK = {
    bbc:       { name: 'BBC',        section: 'world',   url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
    aljazeera: { name: 'Al Jazeera', section: 'world',   url: 'https://www.aljazeera.com/xml/rss/all.xml' },
    npr:       { name: 'NPR',        section: 'us',      url: 'https://feeds.npr.org/1001/rss.xml' },
    guardian:  { name: 'Guardian',   section: 'world',   url: 'https://www.theguardian.com/world/rss' },
    ars:       { name: 'Ars',        section: 'tech',    url: 'https://feeds.arstechnica.com/arstechnica/index' },
    positive:  { name: 'Positive',   section: 'good',    url: 'https://www.positive.news/feed/' },
    ksl:       { name: 'KSL',         section: 'local',  url: 'https://www.ksl.com/rss/news' },              
    abc4:      { name: 'ABC4 Utah',   section: 'local',  url: 'https://www.abc4.com/feed/' },
    
    
    deseret:   { name: 'Deseret News',section: 'local',  url: 'https://www.deseret.com/arc/outboundfeeds/rss/' },
    
    
    
    onion:     { name: 'The Onion',    section: 'rag',  url: 'https://www.theonion.com/rss' },
    bee:       { name: 'Babylon Bee',  section: 'rag',  url: 'https://babylonbee.com/feed' },
    reductress:{ name: 'Reductress',   section: 'rag',  url: 'https://reductress.com/feed/' },
    tmz:       { name: 'TMZ',          section: 'rag',  url: 'https://www.tmz.com/rss.xml' },
    nypost:    { name: 'NY Post',      section: 'rag',  url: 'https://nypost.com/feed/' },
    
    
    
    bbcvid:    { name: 'BBC News · video',   section: 'video', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC16niRr50-MSBwiO3YDb3RA' },
    ajvid:     { name: 'Al Jazeera · video', section: 'video', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCNye-wNBqNL5ZzHSJj3l8Bg' },
    dwvid:     { name: 'DW News · video',    section: 'video', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCknLrEdhRCp1aegoMqRaCZg' },
    france24:  { name: 'France 24 · video',  section: 'video', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCQfwfsi5VrQ8yKZ-UWmAEFg' },
    cnn:       { name: 'CNN', url: 'https://news.google.com/rss/search?q=when:24h+site:cnn.com&hl=en-US&gl=US&ceid=US:en' },   
    cnnvid:    { name: 'CNN · video',        section: 'video', url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UCupvZG-5ko_eiXAupbDfxWw' },
    
    
    dezeen:    { name: 'Dezeen · architecture', section: 'design', url: 'https://www.dezeen.com/feed/' },
    archdaily: { name: 'ArchDaily',             section: 'design', url: 'https://feeds.feedburner.com/Archdaily' },
    inhabitat: { name: 'Inhabitat · green design', section: 'design', url: 'https://inhabitat.com/feed/' },
  }
  const DEFAULT_ON = ['bbc', 'aljazeera', 'cnn', 'npr', 'guardian']   

  
  
  function customSrc() { try { return JSON.parse(localStorage.getItem('scroll-custom-sources') || '{}') } catch (_) { return {} } }
  function sources() {
    let tax = {}; try { tax = JSON.parse(localStorage.getItem('clock-taxonomy') || '{}') } catch (_) {}
    const urls = tax.feedUrls || {}, names = tax.feeds || {}, cust = customSrc()
    
    
    let on = null
    try { const raw = localStorage.getItem('scroll-feeds'); if (raw != null) on = JSON.parse(raw) } catch (_) {}
    if (on === null) on = DEFAULT_ON
    if (!Array.isArray(on)) on = []
    return on.map(id => ({
      id,
      name: names[id] || (FALLBACK[id] && FALLBACK[id].name) || (cust[id] && cust[id].name) || id,
      section: (FALLBACK[id] && FALLBACK[id].section) || (cust[id] && cust[id].section) || '',
      url: urls[id] || (FALLBACK[id] && FALLBACK[id].url) || (cust[id] && cust[id].url),
    })).filter(s => s.url)
  }

  
  
  
  
  async function ytChannel(cid) {
    const html = await grab('https://www.youtube.com/channel/' + cid + '/videos')
    const ids = []
    String(html).replace(/"videoId":"([\w-]{6,})"/g, (m, id) => { if (ids.indexOf(id) < 0) ids.push(id); return m })
    const titles = []
    String(html).replace(/"lockupMetadataViewModel":\{"title":\{"content":"((?:[^"\\]|\\.)*)"/g, (m, t) => { try { titles.push(JSON.parse('"' + t + '"')) } catch (_) { titles.push(t) } return m })
    const now = Date.now()
    return ids.slice(0, 14).map((id, i) => ({
      title: String(titles[i] || '').replace(/\s+/g, ' ').trim() || 'a video', link: 'https://www.youtube.com/watch?v=' + id,
      desc: '', img: 'https://i.ytimg.com/vi/' + id + '/maxresdefault.jpg', imgAlt: 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg', hero: true, ts: now - i * 60000,
    }))
  }

  async function load() {
    let vidOff = false; try { vidOff = localStorage.getItem('oz-videos-off') === '1' } catch (_) {}   
    let view = 'both'; try { view = localStorage.getItem('scroll-view') || 'both' } catch (_) {}
    
    
    const src = sources().filter(s => {
      const isVid = s.section === 'video'
      if (vidOff && isVid) return false            
      if (view === 'text' && isVid) return false   
      if (view === 'video' && !isVid) return false 
      return true
    }), all = []
    await Promise.allSettled(src.map(async s => {
      
      
      
      const yt = /youtube\.com\/feeds\/videos\.xml\?channel_id=([\w-]+)/.exec(s.url || '')
      try {
        const items = yt ? await ytChannel(yt[1]) : parse(await grab(s.url))
        items.forEach(it => all.push(Object.assign({ src: s.name, section: s.section }, it)))
      } catch (_) {}
    }))
    all.sort((a, b) => b.ts - a.ts)
    return all
  }

  
  
  
  
  const COMICS = {
    xkcd:    { name: 'xkcd',                url: 'https://xkcd.com/rss.xml' },
    smbc:    { name: 'SMBC',                url: 'https://www.smbc-comics.com/comic/rss' },
    pdl:     { name: 'Poorly Drawn Lines',  url: 'https://poorlydrawnlines.com/feed/' },
    oatmeal: { name: 'The Oatmeal',         url: 'https://theoatmeal.com/feed/rss' },
    dino:    { name: 'Dinosaur Comics',     url: 'https://www.qwantz.com/rssfeed.php' },
    qc:      { name: 'Questionable Content', url: 'https://www.questionablecontent.net/QCRSS.xml' },
  }
  async function loadComics() {
    
    
    
    let on = null
    try { const raw = localStorage.getItem('scroll-comics'); if (raw != null) on = JSON.parse(raw) } catch (_) {}
    if (on === null) on = Object.keys(COMICS)    
    if (!Array.isArray(on) || !on.length) return []
    const out = []
    await Promise.allSettled(on.map(async id => {
      const c = COMICS[id]; if (!c) return
      try { parse(await grab(c.url)).slice(0, 4).forEach(it => out.push(Object.assign({ src: c.name, section: 'comics', kind: 'comic', linkout: true }, it))) } catch (_) {}   
    }))
    out.sort((a, b) => b.ts - a.ts)
    return out
  }

  
  
  
  
  
  
  const WEIRD = {
    oddity:   { name: 'Oddity Central', url: 'https://www.odditycentral.com/feed' },
    weirduni: { name: 'Weird Universe', url: 'https://www.weirduniverse.net/feed' },
    boing:    { name: 'Boing Boing',    url: 'https://boingboing.net/feed' },
  }
  async function loadWeird() {
    
    
    let on = null
    try { const raw = localStorage.getItem('scroll-weird'); if (raw != null) on = JSON.parse(raw) } catch (_) {}
    if (on === null) on = Object.keys(WEIRD)
    if (!Array.isArray(on) || !on.length) return []
    const out = []
    await Promise.allSettled(Object.entries(WEIRD).filter(([id]) => on.includes(id)).map(async ([, c]) => {
      try { parse(await grab(c.url)).slice(0, 3).forEach(it => out.push(Object.assign({ src: c.name, section: 'weird' }, it))) } catch (_) {}
    }))
    out.sort((a, b) => b.ts - a.ts); return out
  }

  
  const Z = [['capricorn', '♑', 119], ['aquarius', '♒', 218], ['pisces', '♓', 320], ['aries', '♈', 419], ['taurus', '♉', 520], ['gemini', '♊', 620], ['cancer', '♋', 722], ['leo', '♌', 822], ['virgo', '♍', 922], ['libra', '♎', 1022], ['scorpio', '♏', 1121], ['sagittarius', '♐', 1221], ['capricorn', '♑', 1231]]
  function seasonSign(d) { const key = (d.getMonth() + 1) * 100 + d.getDate(); for (const z of Z) if (key <= z[2]) return { sign: z[0], glyph: z[1] }; return { sign: 'capricorn', glyph: '♑' } }
  
  
  const glyphOf = s => { const f = Z.find(z => z[0] === s); return f ? f[1] : '✨' }
  async function oneHoro(s) {
    const cap = s.charAt(0).toUpperCase() + s.slice(1)
    try { const j = JSON.parse(await grab('https://horoscope-app-api.vercel.app/api/v1/get-horoscope/daily?sign=' + s + '&day=TODAY')); const t = j && j.data && j.data.horoscope_data; if (t) return { sign: cap, glyph: glyphOf(s), text: t } } catch (_) {}
    try { const j = JSON.parse(await grab('https://ohmanda.com/api/horoscope/' + s)); if (j && j.horoscope) return { sign: cap, glyph: glyphOf(s), text: j.horoscope } } catch (_) {}
    return null
  }
  async function loadHoroscope() {
    const rd = k => { try { return localStorage.getItem(k) } catch (_) { return null } }
    const mode = rd('scroll-horo-mode') || 'season'
    const sun = rd('scroll-sign'), rising = rd('scroll-rising'), moon = rd('scroll-moon')
    const labels = {}; if (sun) labels[sun] = 'sun'; if (rising) labels[rising] = 'rising'; if (moon) labels[moon] = 'moon'
    let signs
    if (mode === 'all') signs = Z.slice(0, 12).map(z => z[0])
    else if (mode === 'three') signs = [sun, rising, moon].filter(Boolean)
    else signs = [sun]                                    
    signs = [...new Set(signs.filter(Boolean))]
    if (!signs.length) { const s = seasonSign(new Date()); signs = [s.sign]; labels[s.sign] = 'in season' }   
    const out = []
    for (const s of signs.slice(0, 12)) { const h = await oneHoro(s); if (h) { h.label = labels[s] || ''; out.push(h) } }
    return out.length ? out : null
  }

  
  
  
  const stripHtml = s => String(s).replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim()
  const SCRIPTURE = {
    bible: { name: 'Bible', refs: ['john 1', 'psalms 23', 'genesis 1', 'ecclesiastes 3', 'proverbs 3', '1 corinthians 13', 'matthew 5', 'romans 8', 'isaiah 40', 'psalms 91'],
      get: async ref => { const j = JSON.parse(await grab('https://bible-api.com/' + encodeURIComponent(ref))); return { title: j.reference || ref, body: (j.text || '').trim() } } },
    quran: { name: "Qur'an", refs: [1, 112, 113, 114, 36, 55, 67, 93, 94, 103],
      get: async n => { const d = JSON.parse(await grab('https://api.alquran.cloud/v1/surah/' + n + '/en.sahih')).data; return { title: 'Surah ' + d.englishName + ' · ' + d.englishNameTranslation, body: d.ayahs.map(a => a.text).join('\n') } } },
    torah: { name: 'Tanakh', refs: ['Genesis 1', 'Psalms 23', 'Ecclesiastes 3', 'Proverbs 3', 'Exodus 20', 'Deuteronomy 6', 'Psalms 121', 'Isaiah 40', 'Genesis 22', 'Ecclesiastes 1'],
      get: async ref => { const j = JSON.parse(await grab('https://www.sefaria.org/api/texts/' + encodeURIComponent(ref.replace(/ /g, '.')))); const t = (Array.isArray(j.text) ? j.text.flat(Infinity) : [j.text]).filter(x => typeof x === 'string' && x.trim()); return { title: j.ref || ref, body: t.map(stripHtml).filter(Boolean).join('\n') } } },
    
    
    gita: { name: 'Gita', refs: [[2, 47], [2, 20], [2, 48], [3, 19], [4, 7], [6, 5], [9, 22], [12, 15], [18, 66], [2, 62]],
      get: async ref => { const [ch, v] = ref; const d = JSON.parse(await grab('https://vedicscriptures.github.io/slok/' + ch + '/' + v + '/')); const en = (d.siva && d.siva.et) || (d.purohit && d.purohit.et) || (d.san && d.san.et) || (d.gambir && d.gambir.et) || (d.adi && d.adi.et) || ''; return { title: 'Bhagavad Gita ' + ch + '.' + v, body: (d.transliteration ? d.transliteration.trim() + '\n\n' : '') + en.trim() } } },
  }
  async function loadScripture() {
    let on; try { on = JSON.parse(localStorage.getItem('scroll-scripture') || 'null') } catch (_) {}
    if (!Array.isArray(on) || !on.length) return []          
    const day = Math.floor(Date.now() / 86400000), out = []
    await Promise.allSettled(on.map(async id => {
      const s = SCRIPTURE[id]; if (!s) return
      const ref = s.refs[day % s.refs.length]
      try { const p = await s.get(ref); if (p && p.body) out.push({ lane: 'scripture', src: s.name, title: p.title, body: p.body }) } catch (_) {}
    }))
    return out
  }

  window.SF_NEWS = { load, sources, loadComics, loadWeird, loadHoroscope, loadScripture }
})()
