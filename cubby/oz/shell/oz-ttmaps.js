






























































































;(function () {
  const OV_ID = 'ttm-overlay'
  const readTrips = () => { try { return JSON.parse(localStorage.getItem('tt_trips') || '{}') } catch (_) { return {} } }
  const readSubj = () => { try { return JSON.parse(localStorage.getItem('tt_subjects') || '{}') } catch (_) { return {} } }
  const writeSubj = s => { try { localStorage.setItem('tt_subjects', JSON.stringify(s)) } catch (_) {} }
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n }
  const esc = s => String(s == null ? '' : s)
  const yearOf = d => { const m = /^(-?\d{1,4})/.exec(String(d || '')); return m ? +m[1] : 0 }

  
  
  window.TT_LOGSUBJECT = function (subject, leaf) {
    subject = String(subject || '').trim()
    const s = readSubj()
    if (subject) {
      const key = subject.toLowerCase().slice(0, 80)
      const rec = s[key] || { label: subject.slice(0, 80), n: 0, last: 0, leaves: [] }
      rec.label = subject.slice(0, 80); rec.n++; rec.last = Date.now()
      s[key] = rec
      window._ttLastSubjKey = key
    }
    leaf = String(leaf || '').trim()
    if (leaf) {
      const key = window._ttLastSubjKey || (subject && subject.toLowerCase().slice(0, 80))
      if (key && s[key]) {
        s[key].leaves = (s[key].leaves || []).filter(l => l !== leaf.slice(0, 60))
        s[key].leaves.push(leaf.slice(0, 60))
        if (s[key].leaves.length > 6) s[key].leaves = s[key].leaves.slice(-6)
      }
    }
    
    const keys = Object.keys(s)
    if (keys.length > 40) {
      keys.sort((a, b) => (s[b].n + s[b].last / 1e13) - (s[a].n + s[a].last / 1e13))
      const keep = {}; keys.slice(0, 40).forEach(k => keep[k] = s[k]); writeSubj(keep); return
    }
    writeSubj(s)
  }

  
  async function revisit(date) {
    close()
    try { window.toggleCard && window.toggleCard('clock', true) } catch (_) {}
    for (let i = 0; i < 40; i++) {
      const f = document.querySelector('.card[data-card="clock"]:not(.collapsed) iframe')
        || document.querySelector('.card[data-card="clock"] iframe')
      const w = f && f.contentWindow
      if (w && w.TIME_JUMP) { try { await w.TIME_JUMP.jump(date) } catch (_) {} return }
      await new Promise(r => setTimeout(r, 200))
    }
  }

  
  
  
  function clockWin() {
    const f = document.querySelector('.card[data-card="clock"]:not(.collapsed) iframe')
      || document.querySelector('.card[data-card="clock"] iframe')
    return f && f.contentWindow
  }
  const lastTrip = () => { try { return localStorage.getItem('tt-last-trip') || '' } catch (_) { return '' } }
  function atTrip() { try { const w = clockWin(); return w && w._ttDate ? w._ttDate : '' } catch (_) { return '' } }

  async function toggleNowTrip() {
    if (atTrip()) {                                   
      try { window.toggleCard && window.toggleCard('clock', true) } catch (_) {}
      const w = clockWin()
      if (w && w.TIME_JUMP) { try { w.TIME_JUMP.back() } catch (_) {} }
      setTimeout(refreshNowTrip, 400)
      return
    }
    const d = lastTrip()
    if (d) { await revisit(d); setTimeout(refreshNowTrip, 400); return }
  }

  
  
  function refreshNowTrip() {
    const b = document.querySelector('.ab-nowtrip'); if (!b) return
    const here = atTrip(), last = lastTrip()
    
    if (here) { b.hidden = false; b.title = 'back to now' }
    else if (last) { b.hidden = false; b.title = 'back to your last trip (' + last + ')' }
    else { b.hidden = true }
  }
  window.TT_NOWTRIP_REFRESH = refreshNowTrip

  
  function close() { const o = document.getElementById(OV_ID); if (o) o.remove(); document.removeEventListener('keydown', onEsc) }
  function onEsc(e) { if (e.key === 'Escape') close() }
  function shell(kind, title, sub, hero) {
    close()
    const ov = el('div', 'ttm-ov'); ov.id = OV_ID
    const card = el('div', 'ttm-card ' + kind)
    const head = el('div', 'ttm-head')
    if (hero) { const h = el('img', 'ttm-hero'); h.src = hero; h.alt = ''; head.appendChild(h) }
    const t = el('div', 'ttm-titles'); t.append(el('div', 'ttm-title', title), el('div', 'ttm-sub', sub)); head.appendChild(t)
    const x = el('button', 'ttm-x', '✕'); x.title = 'close'; x.addEventListener('click', close); head.appendChild(x)
    const body = el('div', 'ttm-body')
    card.append(head, body); ov.appendChild(card)
    ov.addEventListener('mousedown', e => { if (e.target === ov) close() })
    document.body.appendChild(ov); document.addEventListener('keydown', onEsc)
    return body
  }

  
  function openTime() {
    const trips = readTrips()
    const dates = Object.keys(trips).sort((a, b) => (yearOf(a) - yearOf(b)) || (a < b ? -1 : 1))
    const past = dates.filter(d => !trips[d].future)
    const future = dates.filter(d => trips[d].future)
    const ordered = past.concat(future)
    const body = shell('time', 'the time map', ordered.length ? `${ordered.length} journey${ordered.length === 1 ? '' : 's'} on file` : 'no jumps yet', 'agents/timetravel/map-gen.png')
    if (!ordered.length) {
      body.appendChild(el('div', 'ttm-empty', 'the map is blank parchment.\nask the traveler to take you somewhere — a date, an era, a moment — and this fills with every place you go.'))
      return
    }
    const wrap = el('div', 'ttm-time')
    wrap.setAttribute('role', 'list')            
    wrap.setAttribute('aria-label', ordered.length + ' journeys on the time map, oldest to newest')
    let prevYear = null, side = 0, lastEra = ''
    ordered.forEach((d, i) => {
      const m = trips[d]
      const y = yearOf(d)
      const stop = el('div', 'ttm-stop ' + (side ? 'right' : 'left') + (m.future ? ' future' : ''))
      stop.setAttribute('role', 'listitem')
      stop.setAttribute('aria-label', String(d).slice(0, 4) + (m.future ? ' — a journey not yet taken' : ' — a journey on file'))
      
      if (prevYear != null) {
        const delta = Math.abs(y - prevYear)
        stop.style.marginTop = Math.round(46 + Math.min(300, Math.sqrt(delta) * 24)) + 'px'
      } else stop.style.marginTop = '4px'
      prevYear = y
      
      const era = m.future ? 'the future' : (String(d).slice(0, 2) + '00s')
      if (era !== lastEra) { lastEra = era; const e = el('div', 'ttm-era', era); wrap.appendChild(e) }
      stop.appendChild(el('div', 'ttm-node'))
      const box = el('div', 'ttm-card-box')
      const yr = el('div', 'ttm-year', String(d).slice(0, 4)); if (m.future) yr.appendChild(el('span', 'ttm-fut-tag', '  ✷ not yet')); box.appendChild(yr)
      
      const sc = (m.scenes || [])
      let concept = (sc[0] && sc[0].caption) || ''
      if (!concept && m.log && m.log.length) concept = m.log[m.log.length - 1].text.split(/[.!?\n]/)[0].slice(0, 90)
      if (concept) box.appendChild(el('div', 'ttm-concept', concept))
      
      const thumbs = el('div', 'ttm-thumbs'); box.appendChild(thumbs)
      fillThumbs(thumbs, d, sc.length)
      
      if (m.log && m.log.length) {
        const full = m.log.map(l => l.text).join('\n\n')
        const story = el('div', 'ttm-story', full)
        box.appendChild(story)
        if (full.length > 220) {
          const more = el('span', 'ttm-more', 'read on ▾')
          more.setAttribute('role', 'button'); more.setAttribute('tabindex', '0'); more.setAttribute('aria-expanded', 'false')
          const toggleStory = () => { const open = story.classList.toggle('open'); more.textContent = open ? 'less ▴' : 'read on ▾'; more.setAttribute('aria-expanded', open ? 'true' : 'false') }
          more.addEventListener('click', toggleStory)
          more.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleStory() } })
          box.appendChild(more)
        }
      }
      const bits = []
      if ((m.papers || []).length) bits.push(`${m.papers.length} front page${m.papers.length === 1 ? '' : 's'}`)
      if ((m.events || []).length) bits.push(`${m.events.length} events`)
      if (m.weather) bits.push('weather on file')
      if (bits.length) box.appendChild(el('div', 'ttm-bits', bits.join('  ·  ')))
      const rev = el('button', 'ttm-revisit', '↻ travel here again')
      rev.addEventListener('click', () => revisit(d))
      box.appendChild(rev)
      stop.appendChild(box)
      wrap.appendChild(stop)
      side ^= 1
    })
    body.appendChild(wrap)
  }

  async function fillThumbs(host, date, sceneCount) {
    let recs = []
    try { recs = (window.TT_STORE && await window.TT_STORE.list(date)) || [] } catch (_) {}
    host.textContent = ''
    if (!recs.length) {
      
      const ph = el('div', 'ttm-thumb empty', '🖼'); host.appendChild(ph); return
    }
    recs.slice(0, 4).forEach(r => {
      const img = el('img', 'ttm-thumb'); img.src = r.thumb || r.full; img.alt = r.caption || ''
      img.title = (r.caption || 'a painted moment') + ' — click to travel here again'
      img.addEventListener('click', () => revisit(date))
      host.appendChild(img)
    })
  }

  
  
  
  
  
  
  
  
  const readTax = () => { try { return JSON.parse(localStorage.getItem('clock-taxonomy') || '{}') } catch (_) { return {} } }
  const readHL  = () => { try { return JSON.parse(localStorage.getItem('clock-headlines') || '{}') } catch (_) { return {} } }

  
  
  
  const LANE_BRANCH = {
    koans:       ['zen', 'taoism', 'the teachers', 'paradox'],
    quotes:      ['the authors', 'stoics', 'poets'],
    manifest:    ['the wei', 'practice', 'the writings'],
    meditations: ['breath', 'the body', 'stillness'],
    bible:       ['the prophets', 'the letters', 'the psalms'],
    devil:       ['satire', 'Bierce', 'definitions'],
    poetry:      ['the poets', 'forms', 'the moderns'],
    history:     ['the archive', 'this day', 'the papers'],
    facts:       ['science', 'the odd', 'the useful'],
  }

  
  function interests() {
    const tax = readTax(), hl = readHL(), subj = readSubj()
    const packs = tax.packs || {}, feedName = tax.feeds || {}, laneName = tax.lanes || {}
    const out = new Map()
    const add = (id, label, kind, branches) => {
      const cur = out.get(id)
      if (cur) { cur.n++; return cur }
      const node = { id, label: label || id, kind, n: 1, branches: (branches || []).slice(0, 5) }
      out.set(id, node); return node
    }
    
    ;(hl.bars || []).forEach(b => (b.feeds || []).forEach(f => {
      if (packs[f])          add(f, f, 'pack', packs[f].map(x => feedName[x] || x))   
      else if (feedName[f])  add(f, feedName[f], 'feed')                              
      else                   add(f, laneName[f] || f, 'lane', LANE_BRANCH[f])         
    }))
    
    Object.values(subj).forEach(rec => {
      const node = add('subj:' + String(rec.label).toLowerCase(), rec.label, 'asked', rec.leaves || [])
      node.n = Math.max(node.n, rec.n || 1)
      if (rec.leaves && rec.leaves.length) node.branches = rec.leaves.slice(-4)
    })
    return Array.from(out.values()).sort((a, b) => b.n - a.n)
  }

  
  const SVGNS = 'http://www.w3.org/2000/svg'
  const svg = (tag, attrs) => { const n = document.createElementNS(SVGNS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n }
  const clip = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s }

  function openSearch() {
    const nodes = interests()
    const body = shell('search', 'the search map', nodes.length ? `${nodes.length} interest${nodes.length === 1 ? '' : 's'} · drag to pan · scroll to zoom` : 'nothing charted yet', 'agents/timetravel/globe-gen.png')
    if (!nodes.length) {
      body.appendChild(el('div', 'ttm-empty', 'your web of interests is empty.\nturn on a few feeds or lanes in the clock, or ask the traveler about anything — this map is drawn from what you actually read.'))
      return
    }
    const show = nodes.slice(0, 14)
    const W = 1100, H = 820, cx = W / 2, cy = H / 2
    const root = svg('svg', { class: 'ttm-svg', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `search map — your web of ${nodes.length} interest${nodes.length === 1 ? '' : 's'}, drawn from what you read` })
    root.appendChild(svg('title', {})).textContent = 'The search map — a branching web of your curiosities'
    const cam = svg('g', { class: 'ttm-cam' })              
    root.appendChild(cam)
    const edges = svg('g', {}), leafG = svg('g', {}), nodeG = svg('g', {})
    cam.append(edges, leafG, nodeG)
    const maxN = Math.max.apply(null, show.map(k => k.n))

    show.forEach((rec, i) => {
      const ang = (i / show.length) * Math.PI * 2 - Math.PI / 2
      
      
      const r = Math.max(30, Math.min(62, 26 + Math.sqrt(rec.n / maxN) * 36))
      const rad = 235 + r + ((i * 53) % 60) - 30       
      const x = cx + Math.cos(ang) * rad, y = cy + Math.sin(ang) * rad
      edges.appendChild(svg('line', { class: 'edge', x1: cx, y1: cy, x2: x, y2: y }))
      
      const br = (rec.branches || []).slice(0, 4)
      br.forEach((lf, j) => {
        const la = ang + (j - (br.length - 1) / 2) * 0.30
        const lr = rad + r + 78
        const lx = cx + Math.cos(la) * lr, ly = cy + Math.sin(la) * lr
        edges.appendChild(svg('line', { class: 'edge leaf', x1: x, y1: y, x2: lx, y2: ly }))
        const lg = svg('g', { class: 'leaf-node' })
        lg.appendChild(svg('circle', { cx: lx, cy: ly, r: 7 }))
        const lt = svg('text', { x: lx, y: ly + (Math.sin(la) < 0 ? -14 : 22), 'font-size': 17 })
        lt.textContent = clip(lf, 22)
        lg.append(lt)
        lg.addEventListener('click', ev => { ev.stopPropagation(); explore(lf, rec.label) })
        leafG.appendChild(lg)
      })
      const g = svg('g', { class: 'subj kind-' + rec.kind })
      g.appendChild(svg('circle', { cx: x, cy: y, r }))
      const t = svg('text', { x, y: y + 6, 'font-size': Math.max(18, Math.min(24, r / 2.4)) })
      t.textContent = clip(rec.label, r > 46 ? 14 : 11)
      g.append(t)
      g.addEventListener('click', () => explore(rec.label))
      nodeG.appendChild(g)
    })
    
    const hub = svg('g', { class: 'hub' })
    hub.appendChild(svg('circle', { cx, cy, r: 52 }))
    const ht = svg('text', { x: cx, y: cy + 8, 'font-size': 24 }); ht.textContent = 'you'
    hub.append(ht); nodeG.appendChild(hub)
    body.appendChild(root)
    wireCamera(root, cam, W, H)

    const hint = el('div', 'ttm-empty')
    hint.style.padding = '10px 0 2px'
    hint.textContent = 'click any node — the map closes and the traveler picks that thread up.'
    body.appendChild(hint)
  }

  
  
  
  function wireCamera(root, cam, W, H) {
    let k = 1, tx = 0, ty = 0, drag = null
    const MIN = 0.4, MAX = 4
    const apply = () => cam.setAttribute('transform', `translate(${tx} ${ty}) scale(${k})`)
    
    const unit = () => W / (root.getBoundingClientRect().width || W)
    root.addEventListener('wheel', e => {
      e.preventDefault()
      const r = root.getBoundingClientRect()
      const px = (e.clientX - r.left) * unit(), py = (e.clientY - r.top) * (H / (r.height || H))
      const nk = Math.min(MAX, Math.max(MIN, k * (e.deltaY < 0 ? 1.12 : 1 / 1.12)))
      
      tx = px - (px - tx) * (nk / k); ty = py - (py - ty) * (nk / k)
      k = nk; apply()
    }, { passive: false })
    root.addEventListener('mousedown', e => {
      if (e.target.closest('.subj, .leaf-node, .hub')) return     
      drag = { x: e.clientX, y: e.clientY, tx, ty }; root.classList.add('grabbing')
    })
    window.addEventListener('mousemove', e => {
      if (!drag) return
      tx = drag.tx + (e.clientX - drag.x) * unit()
      ty = drag.ty + (e.clientY - drag.y) * unit()
      apply()
    })
    window.addEventListener('mouseup', () => { drag = null; root.classList.remove('grabbing') })
    
    const bar = el('div', 'ttm-zoom')
    const btn = (txt, fn, label) => { const b = el('button', 'ttm-zbtn', txt); b.title = label; b.addEventListener('click', fn); return b }
    const zoomTo = f => { const nk = Math.min(MAX, Math.max(MIN, k * f)); tx = W/2 - (W/2 - tx) * (nk/k); ty = H/2 - (H/2 - ty) * (nk/k); k = nk; apply() }
    bar.append(btn('−', () => zoomTo(1 / 1.25), 'zoom out'),
               btn('reset', () => { k = 1; tx = 0; ty = 0; apply() }, 'fit the whole map'),
               btn('+', () => zoomTo(1.25), 'zoom in'))
    root.parentNode.insertBefore(bar, root.nextSibling)
  }

  
  
  
  function explore(label, under) {
    close()
    window.TT_CURSUBJ = label
    try { window.TT_LOGSUBJECT(label) } catch (_) {}
    
    
    
    const where = under ? ` — it's one of my interests, sitting under "${under}"` : ''
    const q = `Let's get into ${label}${where}. Tell me something worth knowing, or take me somewhere `
      + `if it wants a trip. If one of my feeds or cards already touches it, point me there first.`
    if (window.ozAskBot) window.ozAskBot('timetravel', q)
  }

  window.OZ_MAPS = { time: openTime, search: openSearch, close }

  
  
  document.addEventListener('mousedown', e => { if (e.target.closest('.ab-map, .ab-glob, .ab-nowtrip')) e.stopPropagation() }, true)
  document.addEventListener('click', e => {
    if (e.target.closest('.ab-map')) { e.stopPropagation(); openTime() }
    else if (e.target.closest('.ab-glob')) { e.stopPropagation(); openSearch() }
    else if (e.target.closest('.ab-nowtrip')) { e.stopPropagation(); toggleNowTrip() }
  })
  
  
  window.addEventListener('storage', e => { if (e && e.key === 'tt-last-trip') refreshNowTrip() })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshNowTrip() })
  setTimeout(refreshNowTrip, 1500)   
})()
