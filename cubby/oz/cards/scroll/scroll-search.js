



























































































;(function () {
  const SOURCES = ['wikipedia', 'wikinews', 'arxiv']
  const KICK = { wikipedia: 'Wikipedia', wikinews: 'Wikinews', arxiv: 'arXiv' }

  
  async function metalFetch(url) {
    const P = window.parent, c = P && P.__TAURI__ && (P.__TAURI__.core || P.__TAURI__)
    if (!(c && c.invoke)) throw new Error('no bolt')
    const t = await c.invoke('fetch_page', { url })
    if (!t) throw new Error('empty')
    return t
  }
  async function grab(url, direct) {
    if (direct) { try { const r = await fetch(url); if (r.ok) return r.text() } catch (_) {} }
    return metalFetch(url)   
  }

  const strip = s => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()

  
  const FETCH = {
    async wikipedia(q) {
      const u = `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=6&srsearch=${encodeURIComponent(q)}`
      const d = JSON.parse(await grab(u, true))
      return (d.query?.search || []).map(r => ({
        lane: 'found', kickOverride: KICK.wikipedia, src: 'Wikipedia',
        title: r.title, body: strip(r.snippet),
        link: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(r.title.replace(/ /g, '_')),
      }))
    },
    async wikinews(q) {
      const u = `https://en.wikinews.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=6&srsearch=${encodeURIComponent(q)}`
      const d = JSON.parse(await grab(u, true))
      return (d.query?.search || []).map(r => ({
        lane: 'found', kickOverride: KICK.wikinews, src: 'Wikinews',
        title: r.title, body: strip(r.snippet),
        credit: r.timestamp ? new Date(r.timestamp).toLocaleDateString() : '',
        link: 'https://en.wikinews.org/wiki/' + encodeURIComponent(r.title.replace(/ /g, '_')),
      }))
    },
    async arxiv(q) {
      
      const u = `https://export.arxiv.org/api/query?max_results=6&search_query=all:${encodeURIComponent(q)}`
      const xml = await grab(u, false)
      const doc = new DOMParser().parseFromString(xml, 'text/xml')
      return Array.from(doc.getElementsByTagName('entry')).map(e => {
        const g = t => e.getElementsByTagName(t)[0]?.textContent || ''
        const who = Array.from(e.getElementsByTagName('author')).map(a => strip(a.textContent)).slice(0, 3).join(', ')
        return {
          lane: 'found', kickOverride: KICK.arxiv, src: 'arXiv',
          title: strip(g('title')), body: strip(g('summary')).slice(0, 320),
          credit: [who, g('published').slice(0, 10)].filter(Boolean).join(' · '),
          link: g('id').replace(/^http:/, 'https:'),   
        }
      })
    },
  }

  
  async function search(q, onSource) {
    const hits = []
    await Promise.all(SOURCES.map(async name => {
      try {
        const rows = await FETCH[name](q)
        hits.push({ name, rows })
        onSource(name, rows.length, null)
      } catch (e) {
        hits.push({ name, rows: [] })
        onSource(name, 0, e.message || 'unreachable')
      }
    }))
    
    const out = [], byName = Object.fromEntries(hits.map(h => [h.name, h.rows]))
    for (let i = 0; ; i++) {
      const before = out.length
      SOURCES.forEach(n => { const r = byName[n]; if (r && r[i]) out.push(r[i]) })
      if (out.length === before) break
    }
    return out
  }

  
  
  
  
  async function duckSearch(q) {
    const du = 'https://html.duckduckgo.com/html/?q=' + encodeURIComponent(q)
    let html = ''
    try { html = await metalFetch(du) }
    catch (_) { try { const r = await fetch(du); if (r.ok) html = await r.text() } catch (__) {} }
    
    
    if (!html) try { const r = await fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent(du)); if (r.ok) html = await r.text() } catch (__) {}
    if (!html) return []
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const out = [], seen = {}
    doc.querySelectorAll('a.result__a').forEach(a => {
      let href = a.getAttribute('href') || ''
      const m = /[?&]uddg=([^&]+)/.exec(href); if (m) { try { href = decodeURIComponent(m[1]) } catch (_) {} }
      if (!/^https?:\/\//i.test(href) || seen[href]) return
      seen[href] = 1
      const res = a.closest('.result, .result__body, .web-result') || a.parentElement
      const snip = res && res.querySelector('.result__snippet')
      let host = ''; try { host = new URL(href).host.replace(/^www\./, '') } catch (_) {}
      out.push({ lane: 'found', kickOverride: host || 'the web', src: host, title: strip(a.textContent), body: snip ? strip(snip.textContent) : '', link: href })
    })
    return out.slice(0, 14)
  }

  
  function mount() {
    const SF = window.SF
    const head = document.querySelector('.sf-masthead')
    if (!head || !SF || document.getElementById('sf-search')) return
    const box = document.createElement('form')
    box.id = 'sf-search'; box.className = 'sf-search'
    box.innerHTML = `
      <button class="sf-plus" type="button" title="open ANYTHING in the Portal — a link, a saved .html, a video, an image, a local file — cleaned">＋</button>
      <button class="sf-surf" type="button" aria-pressed="false" title="surf the open web (DuckDuckGo) — results open clean in the Portal">surf</button>
      <input class="sf-q" type="search" placeholder="search the named sources… or paste a link / file" aria-label="search the named sources, or paste any link or file path to open it in the Portal">
      <button class="sf-go" type="submit">search</button>
      <button class="sf-back" type="button" hidden>← the feed</button>`
    head.appendChild(box)
    const q = box.querySelector('.sf-q'), back = box.querySelector('.sf-back'), surf = box.querySelector('.sf-surf'), plus = box.querySelector('.sf-plus')

    
    
    
    const looksLikeLink = v => /^(https?|file):/i.test(v) || /^\//.test(v) || /^[\w.-]+\.[a-z]{2,}(\/|$|\?)/i.test(v)
    function openInPortal(v) {
      v = String(v || '').trim()
      if (!v) {   
        const R = (window.parent && window.parent.OZ_READER) || window.OZ_READER
        if (R && R.surf) { R.surf(); return }
        q.placeholder = 'paste a link or a file path — opens in the Portal'; q.focus(); return
      }
      if (!/^(https?|file):/i.test(v)) v = /^\//.test(v) ? 'file://' + v : 'https://' + v   
      const R = (window.parent && window.parent.OZ_READER) || window.OZ_READER
      if (R && R.read) R.read(v); else if (window.open) window.open(v, '_blank')
    }
    plus.addEventListener('click', () => openInPortal(q.value))

    
    
    let surfOn = false
    let _snap = null, _snapY = 0   
    try { if (localStorage.getItem('scroll-surf') != null) { surfOn = true; surf.classList.add('on'); surf.setAttribute('aria-pressed', 'true'); q.placeholder = 'surf the open web…' } } catch (_) {}
    surf.addEventListener('click', () => {
      surfOn = !surfOn
      surf.classList.toggle('on', surfOn); surf.setAttribute('aria-pressed', surfOn ? 'true' : 'false')
      q.placeholder = surfOn ? 'surf the open web…' : 'search the named sources…'
      q.focus()
    })
    function resetBar() {
      back.hidden = true; q.value = ''
      if (surfOn) { surfOn = false; surf.classList.remove('on'); surf.setAttribute('aria-pressed', 'false'); q.placeholder = 'search the named sources…' }
    }
    
    
    
    function surfBack() {
      resetBar()
      const feed = SF.feed
      if (_snap) { feed.innerHTML = ''; feed.appendChild(_snap); _snap = null; if (SF.resume) SF.resume(); try { window.scrollTo(0, _snapY) } catch (_) {} }
      else { SF.render(true); try { window.scrollTo(0, 0) } catch (_) {} }
    }
    window.SF_HOME = surfBack
    back.addEventListener('click', surfBack)
    
    window.addEventListener('storage', e => { if (e.key === 'oz-boat-home') { resetBar(); _snap = null } })

    
    
    
    const jGet = (k, d) => { try { const v = JSON.parse(sessionStorage.getItem(k) || 'null'); return v == null ? d : v } catch (_) { return d } }
    const jSet = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)) } catch (_) {} }
    const escT = s => { const d = document.createElement('div'); d.textContent = String(s == null ? '' : s); return d.innerHTML }
    function logWake(term, rows) {
      const wake = jGet('sf-wake', []).filter(w => w.q !== term)
      wake.unshift({ q: term, links: rows.slice(0, 8).map(r => ({ t: r.title, u: r.link })) })
      jSet('sf-wake', wake.slice(0, 20))
    }
    function drawWake() {
      const rail = SF.rail; if (!rail) return
      const pins = jGet('sf-pins', []), wake = jGet('sf-wake', [])
      rail.innerHTML = `
        <div class="sf-widget sf-pinzone"><h3>The Curate Box</h3>
          ${pins.length ? pins.map((p, i) => `<div class="sf-wake-link"><a href="${escT(p.u)}" data-wopen="${escT(p.u)}">${escT(p.t || p.u)}</a><button type="button" class="sf-unpin" data-unpin="${i}" aria-label="unpin ${escT(p.t || 'this tab')}">✕</button></div>`).join('')
                       : '<p class="sf-pin-hint">drag a result here — a few tabs worth keeping</p>'}
        </div>
        <div class="sf-widget"><h3>The Wake</h3>
          ${wake.length ? wake.map(w => `<div class="sf-wake-run"><b class="sf-wake-q" data-wq="${escT(w.q)}" role="button" tabindex="0">${escT(w.q)}</b>${w.links.map(l => `<div class="sf-wake-link"><a href="${escT(l.u)}" data-wopen="${escT(l.u)}">${escT(l.t || l.u)}</a></div>`).join('')}</div>`).join('')
                       : '<p class="sf-pin-hint">your past searches settle here — the wake clears when you sail off</p>'}
        </div>`
      const zone = rail.querySelector('.sf-pinzone')
      zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('over') })
      zone.addEventListener('dragleave', () => zone.classList.remove('over'))
      zone.addEventListener('drop', e => {
        e.preventDefault(); zone.classList.remove('over')
        try {
          const d = JSON.parse(e.dataTransfer.getData('text/plain'))
          if (!d || !/^https?:/i.test(d.u || '')) return
          const cur = jGet('sf-pins', []).filter(p => p.u !== d.u)
          cur.unshift({ t: d.t, u: d.u }); jSet('sf-pins', cur.slice(0, 6)); drawWake()
        } catch (_) {}
      })
      rail.querySelectorAll('[data-wopen]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openInPortal(a.getAttribute('data-wopen')) }))
      rail.querySelectorAll('[data-unpin]').forEach(b => b.addEventListener('click', () => { const cur = jGet('sf-pins', []); cur.splice(+b.getAttribute('data-unpin'), 1); jSet('sf-pins', cur); drawWake() }))
      rail.querySelectorAll('.sf-wake-q').forEach(b => {
        const go = () => runSearch(b.getAttribute('data-wq'), surfOn)
        b.addEventListener('click', go)
        b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go() } })
      })
    }
    
    async function runSearch(term, useSurf) {
      term = String(term || '').trim()
      if (!term) return
      if (typeof useSurf === 'boolean' && useSurf !== surfOn) {   
        surfOn = useSurf; surf.classList.toggle('on', surfOn); surf.setAttribute('aria-pressed', surfOn ? 'true' : 'false')
        q.placeholder = surfOn ? 'surf the open web…' : 'search the named sources…'
      }
      q.value = term
      back.hidden = false
      SF.stop()                       
      drawWake()
      const feed = SF.feed
      if (!_snap) { _snap = document.createDocumentFragment(); _snapY = window.scrollY || 0; while (feed.firstChild) _snap.appendChild(feed.firstChild) }   
      else feed.innerHTML = ''        
      const inBack = document.createElement('button')   
      inBack.type = 'button'; inBack.className = 'sf-more sf-inpage-back'; inBack.textContent = '← back to the paper'
      inBack.setAttribute('aria-label', 'back to the paper, where you were'); inBack.style.cssText = 'margin:2px 0 14px'
      inBack.addEventListener('click', surfBack); feed.appendChild(inBack)
      const status = document.createElement('div')
      status.className = 'sf-found-head'
      status.textContent = surfOn ? `surfing the open web for “${term}”…` : `searching ${SOURCES.length} named sources for “${term}”…`
      feed.appendChild(status)

      let rows
      if (surfOn) {
        rows = await duckSearch(term)
        status.textContent = rows.length ? `the open web · ${rows.length} results — each opens clean in the Portal ↪` : ''
      } else {
        const said = {}
        rows = await search(term, (name, n, err) => {
          said[name] = err ? `${KICK[name]} unreachable` : `${KICK[name]} ${n}`
          status.textContent = SOURCES.map(s => said[s] || `${KICK[s]}…`).join('   ·   ')
        })
      }
      if (!rows.length) {
        const none = document.createElement('div')
        none.className = 'sf-empty'
        none.textContent = surfOn
          ? `the web came back empty for “${term}” (or the surf channel’s down) — try again, or flip back to the named sources.`
          : `nothing for “${term}”.\nthese are libraries, not the whole web — try the surf button, or a plainer word.`
        feed.appendChild(none)
        return
      }
      rows.forEach(r => {
        const c = SF.card(r)
        if (r.link) {   
          c.draggable = true
          c.addEventListener('dragstart', e => { try { e.dataTransfer.setData('text/plain', JSON.stringify({ t: r.title, u: r.link })) } catch (_) {} })
        }
        feed.appendChild(c)
      })
      logWake(term, rows)
      drawWake()
    }
    window.SF_SEARCH = (term, useSurf) => runSearch(term, useSurf)   
    
    
    
    try {
      if (localStorage.getItem('scroll-surf') != null) {
        const SETS = ['james webb telescope latest images', 'new species discovered', 'deep sea creatures',
          'archaeology discovery', 'trending open source projects', 'robotics breakthrough',
          'solar power innovation', 'national park hidden gems', 'street art around the world',
          'jazz history', 'vintage computing', 'typography design', 'citizen science projects',
          'volcano eruption latest', 'mars rover news', 'urban gardening ideas',
          'woodworking craftsmanship', 'surprising word origins', 'old maps cartography',
          'independent film gems', 'board game design', 'rare bird sightings',
          'northern lights forecast', 'ocean cleanup progress']
        runSearch(SETS[new Date().getHours() % SETS.length], true)
      }
    } catch (_) {}
    
    box.addEventListener('submit', e => {
      e.preventDefault()
      const v = q.value.trim()
      if (!surfOn && looksLikeLink(v)) openInPortal(v); else runSearch(v, surfOn)
    })
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount)
  else mount()
})()
