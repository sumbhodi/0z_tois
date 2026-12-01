























;(function () {
  'use strict'
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const core = () => (window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)) || null
  const inv = (cmd, args) => { const c = core(); if (!c || !c.invoke) return Promise.reject(new Error('this needs the app')); return c.invoke(cmd, args || {}) }
  const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch (_) { return false } }
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const SPOT = {
    squiggy:  { desk: [.08, .12, .22, .35], at: [.15, .30], rest: [.40, .67], restWords: 'is on the sofa',          deskName: 'the code nook' },
    tutor:    { desk: [.01, .42, .18, .66], at: [.11, .60], rest: [.60, .67], restWords: 'is on the sofa',          deskName: 'the plan desk' },
    sakha:    { desk: [.24, .28, .35, .56], at: [.30, .40], rest: [.30, .53], restWords: 'is reading by the fire',  deskName: 'the reading cubby' },   
    leonardo: { desk: [.63, .28, .75, .56], at: [.69, .50], rest: [.73, .72], restWords: 'is in the armchair',      deskName: 'the studio' },
    baird:    { desk: [.78, .12, .92, .35], at: [.85, .30], rest: [.27, .72], restWords: 'is in the armchair',      deskName: 'the typewriter nook' },
    william:  { desk: [.86, .42, 1.0, .66], at: [.92, .60], rest: [.50, .67], restWords: 'is on the sofa',          deskName: 'the room panel' },
  }
  const FIRE = [.42, .38, .58, .55], TABLET = [.47, .645, .555, .715]   
  const pct = (x, y) => 'left:' + (x * 100) + '%;top:' + (y * 100) + '%'
  const rect = r => 'left:' + (r[0] * 100) + '%;top:' + (r[1] * 100) + '%;width:' + ((r[2] - r[0]) * 100) + '%;height:' + ((r[3] - r[1]) * 100) + '%'
  
  const ATTEND = [
    { id: 'dog',   look: '🐕', name: 'the robot dog',   is: 'gldfsc, the fetcher (a small local model)' },
    { id: 'ball',  look: '🟠', name: 'the rolling ball', is: 'the jackrabbit: fast, pre-fetching' },
    { id: 'drone', look: '🛸', name: 'the quadcopter',   is: 'search' },
    { id: 'track', look: '🚜', name: 'the tracked bot',  is: 'the hands (FunctionGemma 270M)' },
    { id: 'clerk', look: '🤖', name: 'the humanoid',     is: 'the historian\'s clerk' },
  ]
  const NPC = [{ id: 'dria', look: '📚', name: 'Dria', is: 'an off-duty bot with her persona: the librarian, wandering in from the library (her persona is already written)' }]

  let host = null, L = null, state = {}, fire = { level: null, why: 'reading the fuel…' }, assets = {}, hudOpen = false, onHud = null
  const B = id => L.BOTS.find(b => b.id === id) || { name: id }

  
  async function loadAssets () {
    let j = null; try { const r = await fetch('cards/tree/lounge/assets.json', { cache: 'no-store' }); j = r.ok ? await r.json() : null } catch (_) {}
    assets = {}
    for (const [slot, rel] of Object.entries((j && j.slots) || {})) {
      if (!rel) continue
      try { const r = await fetch('cards/tree/lounge/' + rel, { method: 'HEAD', cache: 'no-store' }); if (r.ok) assets[slot] = 'cards/tree/lounge/' + rel } catch (_) {}
    }
  }
  const art = (slot, alt) => assets[slot] ? (/\.mp4$/i.test(assets[slot]) ? '<video src="' + esc(assets[slot]) + '" autoplay loop muted playsinline aria-hidden="true"></video>' : '<img src="' + esc(assets[slot]) + '" alt="' + esc(alt || '') + '">') : ''

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  function paint () {
    const backdrop = art('backdrop', 'the lounge: a fireplace, a sofa and two armchairs, a coffee table with a glowing tablet, and a nook for each bot. An AI-made picture.')
    host.innerHTML =
      '<div class="lg-room' + (backdrop ? ' has-art' : '') + '">' + (backdrop ? '<div class="lg-backdrop">' + backdrop + '</div>' : '<div class="lg-wall" aria-hidden="true"></div><div class="lg-floor" aria-hidden="true"></div>') +
        '<div class="lg-fireplace" style="' + rect(FIRE) + '"><div class="lg-hearth"><div class="lg-fire" role="img" aria-label="the fire"><i></i><i></i><i></i></div><div class="lg-firelight" aria-hidden="true"></div>' + art('fire', '') + '</div></div>' +
        '<div class="lg-fuel" style="' + pct((FIRE[0] + FIRE[2]) / 2, .335) + '"></div>' +   
        (backdrop ? '' : '<div class="lg-sofa" style="' + pct(.5, .63) + '" aria-hidden="true"><span></span></div><div class="lg-chair" style="' + pct(.27, .74) + '" aria-hidden="true"></div><div class="lg-chair" style="' + pct(.73, .74) + '" aria-hidden="true"></div>') +
        '<button class="lg-tablet" data-hud="1" style="' + rect(TABLET) + '" aria-label="the mind map: open it over the lounge (the tablet on the coffee table)" title="the mind map: press to open it over the lounge">' + mini() + '</button>' +
        L.BOTS.map(b => '<button class="lg-desk" data-desk="' + b.id + '" style="' + rect(SPOT[b.id].desk) + '" aria-label="' + esc(b.name + '\'s nook, ' + SPOT[b.id].deskName + ': press to talk to ' + b.name) + '"><span class="lg-desk-name">' + esc(b.name + ' · ' + SPOT[b.id].deskName) + '</span></button>').join('') +
        L.BOTS.map(b => '<button class="lg-bot" data-bot="' + b.id + '" style="' + pct(...SPOT[b.id].rest) + '" aria-label="' + esc(b.name) + '">' +
          '<span class="lg-halo" aria-hidden="true"></span><span class="lg-body" aria-hidden="true"></span><img class="lg-face" src="' + esc(b.face) + '" alt=""><span class="lg-name">' + esc(b.name) + '</span><span class="lg-dots" aria-hidden="true"><i></i><i></i><i></i></span></button>').join('') +
        '<div class="lg-slots" role="list" aria-label="slots for the attendants and the visitors: placeholders, not wired yet">' +
          ATTEND.concat(NPC).map((a, n) => '<div class="lg-slot' + (NPC.indexOf(a) >= 0 ? ' npc' : '') + '" role="listitem" style="--n:' + n + '" title="' + esc(a.name + ' = ' + a.is + ' (a slot, not wired)') + '" aria-label="' + esc(a.name + ', a slot: ' + a.is + '; not wired yet') + '"><span aria-hidden="true">' + a.look + '</span></div>').join('') +
        '</div>' +
        (backdrop ? '<div class="lg-credit">AI-made art · 0z Leonardo</div>' : '') +
      '</div>' +
      '<details class="lg-legend"><summary>who wanders here (slots, not wired)</summary><ul>' + ATTEND.concat(NPC).map(a => '<li><b>' + esc(a.name) + '</b> = ' + esc(a.is) + '</li>').join('') + '</ul></details>' +
      '<p class="lg-say" role="status" aria-live="polite"></p>'
    L.BOTS.forEach(b => { if (L.faceOf) L.faceOf(b.id).then(u => { const im = u && host.querySelector('.lg-bot[data-bot="' + b.id + '"] .lg-face'); if (im) im.src = u }) })
    L.BOTS.forEach(b => { const a = art('loop-' + b.id + '-relaxing', ''); if (a) { const f = host.querySelector('.lg-bot[data-bot="' + b.id + '"]'); if (f) f.insertAdjacentHTML('afterbegin', '<span class="lg-loop">' + a + '</span>') } })
    paintFire(); paintBots()
  }
  
  function mini () {
    const ids = L.BOTS.map(b => b.id), at = { squiggy: [22, 18], tutor: [50, 12], sakha: [78, 18], leonardo: [22, 52], baird: [50, 58], william: [78, 52] }
    return '<svg viewBox="0 0 100 70" aria-hidden="true"><rect x="1" y="1" width="98" height="68" rx="6" class="lg-screen"/>' +
      ids.map(id => '<line x1="50" y1="35" x2="' + at[id][0] + '" y2="' + at[id][1] + '" class="lg-mline"/>').join('') +
      '<rect x="40" y="29" width="20" height="12" rx="3" class="lg-myou"/>' + ids.map(id => '<rect x="' + (at[id][0] - 8) + '" y="' + (at[id][1] - 5) + '" width="16" height="10" rx="2" class="lg-mbox" data-m="' + id + '"/>').join('') + '</svg>'
  }

  
  function stateOf (id) { const s = state[id] || {}; return s.wants ? 'wants' : (s.working || s.asked > 0) ? 'working' : 'relaxing' }
  function paintBots () {
    if (!host) return
    L.BOTS.forEach(b => {
      const f = host.querySelector('.lg-bot[data-bot="' + b.id + '"]'); if (!f) return
      const st = stateOf(b.id), s = state[b.id] || {}
      f.dataset.state = st
      if (!s.gliding) { const p = (st === 'working' || s.atDesk) ? SPOT[b.id].at : SPOT[b.id].rest; f.style.left = (p[0] * 100) + '%'; f.style.top = (p[1] * 100) + '%' }
      f.setAttribute('aria-label', b.name + ': ' + words(b.id) + '. Press to talk to ' + b.name)
      const m = host.querySelector('.lg-mbox[data-m="' + b.id + '"]'); if (m) m.setAttribute('class', 'lg-mbox ' + st)
    })
    sayAll()
  }
  function words (id) { const st = stateOf(id), s = state[id] || {}; return st === 'wants' ? (s.wantsWords || 'wants you') : st === 'working' ? 'is working at ' + SPOT[id].deskName : s.atDesk ? 'is at ' + SPOT[id].deskName : SPOT[id].restWords }
  function sayAll () {
    const p = host && host.querySelector('.lg-say'); if (!p) return
    const t = L.BOTS.map(b => B(b.id).name + ' ' + words(b.id)).join('; ') + '; ' + fireWords() + '.'
    if (p.textContent !== t) p.textContent = t
  }
  
  let tick = null
  function poll () {
    if (!host || !host.isConnected) return
    let changed = false
    L.BOTS.forEach(b => { const bar = document.querySelector('.agent-bar[data-agent="' + b.id + '"]'), run = !!(bar && bar._running), s = state[b.id] = state[b.id] || {}; if (s.working !== run) { s.working = run; changed = true } })
    if (changed) paintBots()
  }

  
  async function readFuel () {
    let f = null; try { f = await inv('fuel_state') } catch (_) {}
    const ws = ((f && f.wallets) || []).filter(w => Number(w.loaded) > 0)
    if (!f) fire = { level: null, why: 'the fuel could not be read' }
    else if (!ws.length) fire = { level: null, why: 'no fuel is loaded in the ⚙ wallet yet, so the fire has no level to show (top up in ⚙ → API)' }
    else { const loaded = ws.reduce((a, w) => a + Number(w.loaded), 0), left = ws.reduce((a, w) => a + Number(w.left), 0); fire = { level: Math.max(0, Math.min(1, left / loaded)), why: '' } }
    paintFire()
  }
  function fireWords () { return fire.level == null ? 'the fire has no fuel reading' : fire.level > 0.66 ? 'the fire is high' : fire.level > 0.33 ? 'the fire is burning down' : fire.level > 0.05 ? 'the fire is low' : 'the fire is embers' }
  function paintFire () {
    if (!host) return
    const el = host.querySelector('.lg-fire'), lab = host.querySelector('.lg-fuel'); if (!el) return
    
    ;[el, host.querySelector('.lg-fireplace')].forEach(x => { if (!x) return; x.style.setProperty('--fuel', fire.level == null ? 0.45 : fire.level); x.classList.toggle('unknown', fire.level == null) })
    el.setAttribute('aria-label', fireWords())
    
    if (lab) { lab.textContent = fire.level == null ? '⛽ no fuel reading' : '⛽ ' + Math.round(fire.level * 100) + '% left'; lab.title = fire.level == null ? fire.why : Math.round(fire.level * 100) + '% of the loaded fuel left'; lab.setAttribute('aria-label', lab.title) }
    sayAll()
  }
  function stoke () { if (!host || reduced()) return; [host.querySelector('.lg-fire'), host.querySelector('.lg-fireplace')].forEach(el => { if (!el) return; el.classList.remove('stoked'); void el.offsetWidth; el.classList.add('stoked') }) }

  
  
  
  function glide (id) {
    return new Promise(res => {
      const f = host && host.querySelector('.lg-bot[data-bot="' + id + '"]'); if (!f) return res()
      const s = state[id] = state[id] || {}; s.atDesk = true
      const d = SPOT[id].at
      if (reduced()) { f.style.left = (d[0] * 100) + '%'; f.style.top = (d[1] * 100) + '%'; return res() }
      s.gliding = true; f.classList.add('walking')
      f.style.left = (d[0] * 100) + '%'; f.style.top = (d[1] * 100) + '%'
      setTimeout(() => { s.gliding = false; f.classList.remove('walking'); res() }, 950)
    })
  }
  async function cutscene (id) {
    const f = host && host.querySelector('.lg-bot[data-bot="' + id + '"]')
    if (typeof window.TOIS_LOUNGE.clip === 'function') { try { await window.TOIS_LOUNGE.clip(id, f); (state[id] = state[id] || {}).atDesk = true; return } catch (_) {} }
    if (assets['walk-' + id] && f && !reduced()) {   
      const v = document.createElement('video'); v.src = assets['walk-' + id]; v.muted = true; v.playsInline = true; v.className = 'lg-clip'
      host.querySelector('.lg-room').appendChild(v)
      await new Promise(r => { v.onended = r; v.onerror = r; v.play().catch(r) }); v.remove()
      ;(state[id] = state[id] || {}).atDesk = true; paintBots(); return
    }
    return glide(id)
  }
  async function talkTo (id) {
    if (!host) return
    say(B(id).name + ' gets up and goes to ' + SPOT[id].deskName)
    await cutscene(id)
    openHud(id)   
  }
  function say (t) { const p = host && host.querySelector('.lg-say'); if (p) p.textContent = t }

  
  function openHud (closerOn) { hudOpen = true; if (onHud) onHud(true, closerOn) }
  function closeHud () {
    hudOpen = false
    L.BOTS.forEach(b => { const s = state[b.id]; if (s) s.atDesk = false })   
    if (onHud) onHud(false); paintBots(); const t = host && host.querySelector('.lg-tablet'); if (t) t.focus({ preventScroll: true })
  }

  function wire () {
    host.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return
      if (t.dataset.hud) return openHud()
      const id = t.dataset.bot || t.dataset.desk; if (id) return talkTo(id)
    })
    
    window.addEventListener('oz-turn', e => { const d = (e && e.detail) || {}; if (d.bot) { stoke(); setTimeout(poll, 50) } })
    window.addEventListener('oz-confer', e => { const d = (e && e.detail) || {}, s = d.to && (state[d.to] = state[d.to] || {}); if (!s) return
      if (d.phase === 'ask') { s.asked = (s.asked || 0) + 1; stoke() } else { s.asked = Math.max(0, (s.asked || 0) - 1) } paintBots() })
    
    L.onWants((id, w) => { L.BOTS.forEach(b => { const s = state[b.id] = state[b.id] || {}; s.wants = b.id === id; s.wantsWords = b.id === id ? (String(w || 'wants you').replace(new RegExp('^' + b.name + '\\s+', 'i'), '') || 'wants you') : '' }); paintBots() })
  }

  window.TOIS_LOUNGE = {
    
    async mount (el, onHudChange) {
      L = window.TOIS_LEAVES; if (!L) { el.textContent = 'the lounge needs tree.js (TOIS_LEAVES)'; return }
      host = el; onHud = onHudChange; host.tabIndex = -1
      await loadAssets(); paint(); wire(); readFuel()
      clearInterval(tick); tick = setInterval(() => { poll() }, 1000)
      setInterval(() => { if (host && host.isConnected) readFuel() }, 60000)
    },
    repaint () { if (host) paint() },
    open: openHud, close: closeHud, isOpen: () => hudOpen,
    cutscene, clip: null,   
    talkTo, stateOf, words: () => (host && host.querySelector('.lg-say') || {}).textContent || '', fire: () => Object.assign({}, fire), stoke,
  }
})()
