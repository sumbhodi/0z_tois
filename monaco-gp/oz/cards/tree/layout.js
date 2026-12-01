
















;(function () {
  'use strict'
  const EDGES = ['top', 'left', 'right', 'bottom']
  const isBot = el => el.classList.contains('agent-bar')
  const idOf = el => isBot(el) ? el.dataset.agent : el.dataset.card
  const nameOf = el => {
    if (isBot(el)) return ((window.AGENT_DATA || {})[el.dataset.agent] || {}).name || el.dataset.agent
    const t = el.querySelector(':scope > .card-head .card-title'); return (t && t.textContent.trim()) || el.dataset.card
  }
  const panels = box => box ? [...box.children].filter(k => k.classList && (k.classList.contains('card') || k.classList.contains('agent-bar'))) : []
  const pinned = id => { try { return !!(JSON.parse(localStorage.getItem('tois_pins') || '{}'))[id] } catch (_) { return false } }
  const from = id => { try { return (JSON.parse(localStorage.getItem('tois_pulled') || '{}'))[id] || '' } catch (_) { return '' } }

  
  function regionOf (el, c1, r1, c2, r2, depth) {
    const id = idOf(el), open = !el.classList.contains('collapsed')
    const what = isBot(el) ? 'bot' : (/^app-/.test(id) ? 'app' : 'card')
    const g = { c1, r1, c2, r2, name: nameOf(el), kind: 'panel', text: what + ' ' + id, z: open ? 1 : -1,
      tois: { id, what, open, pinned: pinned(id), from: from(id) || undefined, full: el.classList.contains('tois-full') || undefined } }
    if (what === 'app' && depth < 4) { try { const w = el.querySelector('iframe').contentWindow; if (w && w.TOIS_LAYOUT) g.grid = w.TOIS_LAYOUT.read(depth + 1) } catch (_) {} }
    return g
  }
  
  function stackGrid (els, across, depth) {
    const n = els.length
    return { cols: across ? n : 1, rows: across ? 1 : n, gap: 0, layout: across ? 'box' : 'box',
      regions: els.map((el, i) => regionOf(el, across ? i : 0, across ? 0 : i, across ? i : 0, across ? 0 : i, depth)) }
  }
  function read (depth) {
    depth = depth || 0
    const desk = document.getElementById('desk'), stack = document.getElementById('card-stack')
    const zone = e => desk && desk.querySelector('.zone[data-edge="' + e + '"]')
    const has = {}; EDGES.forEach(e => { has[e] = panels(zone(e)).length > 0 })
    
    const cols = 1 + (has.left ? 1 : 0) + (has.right ? 1 : 0), cC = has.left ? 1 : 0, cL = 0, cR = cols - 1
    let r = 0; const rN = r++, rT = has.top ? r++ : -1, rM = r++, rS = has.bottom ? r++ : -1; const rows = r
    const bar = document.getElementById('topbar')
    const R = []
    if (bar) R.push({ c1: 0, r1: rN, c2: cols - 1, r2: rN, name: 'North', kind: 'panel', text: 'the bar', z: 0,
      tois: { what: 'bar', items: [...bar.querySelectorAll('.tb-btn')].map(b => b.dataset.card || (b._suite && b._suite.id) || (b.getAttribute('aria-label') || b.textContent || '').trim().slice(0, 24)).filter(Boolean) } })
    if (has.top) R.push({ c1: 0, r1: rT, c2: cols - 1, r2: rT, name: 'Top', kind: 'panel', text: 'the top wing', z: 0, grid: stackGrid(panels(zone('top')), true, depth) })
    if (has.left) R.push({ c1: cL, r1: rM, c2: cL, r2: rM, name: 'West', kind: 'panel', text: 'the left wing', z: 0, grid: stackGrid(panels(zone('left')), false, depth) })
    R.push({ c1: cC, r1: rM, c2: cC, r2: rM, name: 'Center', kind: 'panel', text: 'the desk', z: 0, grid: stackGrid(panels(stack), false, depth) })
    if (has.right) R.push({ c1: cR, r1: rM, c2: cR, r2: rM, name: 'East', kind: 'panel', text: 'the right wing', z: 0, grid: stackGrid(panels(zone('right')), false, depth) })
    if (has.bottom) R.push({ c1: 0, r1: rS, c2: cols - 1, r2: rS, name: 'South', kind: 'panel', text: 'the bottom wing', z: 0, grid: stackGrid(panels(zone('bottom')), true, depth) })
    return { cols, rows, regions: R, gap: 0, w: window.innerWidth, h: window.innerHeight, layout: 'border',
      tois: { page: window.OZ_FRAME || 'tois', profile: (window.OZ_PROFILE || {}).name || '' } }
  }

  
  function openList (G, app, out) {
    out = out || []
    ;(G.regions || []).forEach(g => {
      const t = g.tois || {}
      if (t.id && t.open) {
        const item = { what: t.what, id: t.id, where: app ? app + ' › ' + (g.name || '') : (t.from ? 'out (from ' + t.from + ')' : 'tois') }
        if (t.what === 'card' && t.id === 'monaco' && g.project) item.project = g.project
        out.push(item)
      }
      if (g.grid) openList(g.grid, t.what === 'app' ? t.id.replace(/^app-/, '') : app, out)
    })
    return out
  }
  
  function projectOf () {
    try {
      const f = document.querySelector('.card[data-card="app-gp"] iframe'); const d = f && f.contentDocument; if (!d) return ''
      
      
      const box = d.querySelector('.card[data-card="monaco"] input.mc-name-in')
      const v = box ? String(box.value || '').trim() : ''
      return v ? v.split('/')[0] + (v.indexOf('/') > -1 ? '  (' + v.slice(0, 120) + ')' : '') : ''
    } catch (_) { return '' }
  }

  
  if (window.parent === window) {
    let last = '', t = 0
    const day = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
    function record (why) {
      let G; try { G = read(0) } catch (e) { return }
      const key = JSON.stringify(G, (k, v) => (k === 'w' || k === 'h') ? undefined : v)   
      if (key === last) return
      last = key
      const open = openList(G), proj = projectOf()
      if (proj) open.forEach(o => { if (o.id === 'app-gp' || o.id === 'monaco') o.project = proj })
      const line = JSON.stringify({ t: new Date().toISOString(), mode: (window.TOIS_MODE && window.TOIS_MODE()) || 'now', why: why || 'change', open, G })
      const name = 'layout-log/' + day() + '.jsonl'
      try {
        const S = window.SANDBOX; if (!S) return
        const prev = S[name] && typeof S[name].data === 'string' ? S[name].data : ''
        S[name] = { kind: 'doc', ext: 'jsonl', mime: '', data: prev + line + '\n' }   
        LOG.count++; LOG.lastLine = line
      } catch (_) {}
    }
    const soon = why => { clearTimeout(t); t = setTimeout(() => record(why), 1500) }   
    const LOG = { count: 0, lastLine: '', record, soon }
    window.TOIS_LAYOUT_LOG = LOG
    
    
    const watch = doc => { const d = doc && doc.getElementById('desk'); if (!d || d.__toisLog) return; d.__toisLog = 1; new (doc.defaultView.MutationObserver)(() => soon('change')).observe(d, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-edge', 'data-pinned'] }) }
    document.addEventListener('DOMContentLoaded', () => {
      watch(document)
      setInterval(() => document.querySelectorAll('.card[data-card^="app-"] iframe').forEach(f => { try { if (f.contentDocument && f.contentDocument.readyState === 'complete') watch(f.contentDocument) } catch (_) {} }), 2000)
      setTimeout(() => record('open'), 4000)   
    })
  }
  window.TOIS_LAYOUT = { read, open: G => openList(G || read(0)) }
})()
