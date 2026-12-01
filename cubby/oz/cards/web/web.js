


























;(function () {
  'use strict'
  const BOT = 'intern'
  
  
  
  
  
  
  const DEFAULT_BELT = ['web_read', 'web_transcript', 'web_shot', 'web_clipboard', 'web_selection', 'web_watch', 'web_look', 'hand_home']
  const FACE = {   
    web_read: ['📖', 'read this tab'], web_transcript: ['🎬', 'the transcript'], web_look: ['🔎', 'find on the tab…'],
    web_press: ['👆', 'press #…'], web_plan: ['🥞', 'run a queue…'], web_tab: ['↗', 'open a link…'], web_api: ['🧾', 'ask the api…'],
    hand_home: ['🏡', 'hand it home'],
    web_shot: ['📸', 'screenshot'], web_clipboard: ['📋', 'clipboard'], web_selection: ['✂', 'selection'], web_watch: ['👁', 'watch me'], web_point: ['✏️', 'point at…']
  }
  const NEEDS_WORDS = { web_look: 'look for: ', web_press: 'press #', web_plan: 'run: ', web_tab: 'open: ', web_api: 'api: ' }   
  const belt = () => { try { const v = JSON.parse(localStorage.getItem('oz_belt_' + BOT) || 'null'); return Array.isArray(v) && v.length ? v : DEFAULT_BELT } catch (_) { return DEFAULT_BELT } }
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

  const state = { target: null, last: null, log: [] }

  

  
  function beanButton (id, hands, klassName) {
    const seat = window.OZ_SEAT
    const d = window.TOOL_USE && window.TOOL_USE[id]; if (!d) return null   
    const f = FACE[id] || ['⚙', id]
    const b = document.createElement('button'); b.type = 'button'; b.className = klassName; b.dataset.tool = id
    b.setAttribute('aria-label', f[1].replace(/…$/, '') + (d.klass === 'sharp' ? ' — asks for your green' : ''))
    b.title = (window.TOOLKITS && window.TOOLKITS.tools[id] && window.TOOLKITS.tools[id].blurb) || id
    b.innerHTML = '<span class="web-glyph" aria-hidden="true">' + f[0] + '</span><span>' + esc(f[1]) + '</span>' + (d.klass === 'sharp' ? '<span class="web-green" aria-hidden="true">🟢</span>' : '')
    if (id === 'web_watch' && seat && seat.watch) { b.classList.add('on'); b.querySelector('span:last-child').textContent = 'watching…'; b.setAttribute('aria-pressed', 'true') }   
    b.disabled = !hands
    b.addEventListener('click', () => press(id))
    return b
  }

  
  
  
  
  
  
  const barOf = () => document.querySelector('.agent-bar[data-agent="' + BOT + '"]')
  
  
  try { const L = JSON.parse(localStorage.getItem('toto_layout') || 'null'); if (L && Array.isArray(L.active) && L.active.includes('web')) { L.active = L.active.filter(id => id !== 'web'); localStorage.setItem('toto_layout', JSON.stringify(L)) } } catch (_) {}
  function mountRow () {
    const bar = barOf(); if (!bar) return null
    let tgt = bar.querySelector('.web-tgt'), row = bar.querySelector('.web-row')
    if (!tgt) { tgt = document.createElement('div'); tgt.className = 'web-tgt'; tgt.setAttribute('role', 'status'); tgt.setAttribute('aria-live', 'polite'); const convo = bar.querySelector('.convo'); if (convo) bar.insertBefore(tgt, convo); else bar.appendChild(tgt) }
    if (!row) { row = document.createElement('div'); row.className = 'web-row'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', '$1B’s tools — your press is the permission'); const rs = bar.querySelector('.ab-resize'); if (rs) bar.insertBefore(row, rs); else bar.appendChild(row) }
    return { bar, tgt, row }
  }
  function paintRow () {
    const m = mountRow(); if (!m) return
    const seat = window.OZ_SEAT, hands = !!(seat && seat.ok), t = state.target
    
    
    m.row.hidden = !hands; m.tgt.hidden = false
    if (!hands) { m.tgt.innerHTML = (seat && seat.framed) ? '⌁ waking the hands…' : 'no hands here — open the <b>0z drive</b> side panel beside a tab and $1B wakes up there.'; return }
    m.tgt.innerHTML = '<b>on:</b> ' + esc((t && (t.title || t.origin)) || 'waiting for the hands to name the tab…')
    m.row.innerHTML = ''
    for (const id of belt()) { const b = beanButton(id, true, 'web-tool'); if (b) m.row.appendChild(b) }
  }
  function sayReceipt (line) {   
    const seat = window.OZ_SEAT; if (!(seat && seat.ok)) return
    const bar = barOf(); const screen = bar && bar.querySelector('.convo-screen'); if (!screen) return
    const stream = bar.querySelector('.msg-stream'); const msg = document.createElement('div'); msg.className = 'msg msg-r web-receipt'; msg.textContent = line
    if (stream) screen.insertBefore(msg, stream); else screen.appendChild(msg)
    try { msg.scrollIntoView({ block: 'nearest' }) } catch (_) {}
    const all = screen.querySelectorAll('.web-receipt'); if (all.length > 80) all[0].remove()
  }
  
  try { if (new URLSearchParams(location.search).has('seat')) setInterval(() => { const bar = barOf(); if (bar && !bar.querySelector('.web-row')) paintRow() }, 1500) } catch (_) {}

  
  
  function press (id) {
    const bar = document.querySelector('.agent-bar[data-agent="' + BOT + '"]')
    if (!bar) { if (window.toggleAgent) window.toggleAgent(BOT, true); return }
    if (NEEDS_WORDS[id]) {
      const inp = bar.querySelector('textarea, input[type="text"], [contenteditable="true"]')
      if (inp) { if ('value' in inp) { inp.value = NEEDS_WORDS[id]; try { inp.setSelectionRange(inp.value.length, inp.value.length) } catch (_) {} } else inp.textContent = NEEDS_WORDS[id]; inp.focus() }
      return
    }
    if (window.ozRunPlan) window.ozRunPlan(BOT, [{ card: 'web', tool: id }], '(the tray) ' + ((FACE[id] || [])[1] || id))
  }

  

  
  
  const paintAll = () => { paintRow() }   
  window.OZ_WEB = {
    setTarget (t) { state.target = t || null; paintAll() },
    setLast (l) { state.last = l && (l.text || l.image) ? { title: l.title || '', url: l.url || '', text: String(l.text || ''), image: (typeof l.image === 'string' && /^data:image\//.test(l.image)) ? l.image : null } : null; paintAll() },   
    receipt (line) { const l = new Date().toTimeString().slice(0, 5) + '  ' + String(line || ''); state.log.push(l); if (state.log.length > 40) state.log.shift(); paintAll(); sayReceipt(l) },   
    repaint: paintAll
  }
})()
