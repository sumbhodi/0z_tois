




;(function () {
  const ORDER = ['alarm', 'countdown', 'timer', 'stopwatch']
  const LABEL = { alarm: 'alarm', countdown: 'countdown', timer: 'timer', stopwatch: 'stopwatch' }
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); if (v != null) return v } catch (_) {}
                        try { return typeof d === 'string' ? JSON.parse(d) : d } catch (_) { return d } }   
  
  const CARD = t => ({ alarm: window.AL_CARD, countdown: window.CD_CARD, timer: window.TM_CARD, stopwatch: window.SW_CARD })[t]
  function live() {
    const on = J('clock-time-on', null)
    const kinds = Array.isArray(on) ? on : ORDER
    return ORDER.filter(t => kinds.includes(t) && CARD(t))
  }
  function go(from, dir) {
    const l = live()
    if (l.length < 2) return
    const i = l.indexOf(from)
    const next = l[((i < 0 ? 0 : i) + dir + l.length) % l.length]
    const cur = CARD(from), nxt = CARD(next)
    try { cur && cur.close && cur.close() } catch (_) {}
    try { nxt && nxt.open && nxt.open() } catch (_) {}
  }
  
  
  
  
  function mount(ov, tool) {
    if (!ov || ov.querySelector('.tt-wing')) return
    const l = live()
    const mk = (cls, glyph, dir, label) => {
      const b = document.createElement('button')
      b.className = 'tt-wing ' + cls; b.textContent = glyph; b.setAttribute('aria-label', label)
      if (l.length < 2) b.hidden = true
      b.addEventListener('click', e => { e.stopPropagation(); go(tool, dir) })
      return b
    }
    ov.insertBefore(mk('tt-wing-prev', '‹', -1, 'previous tool'), ov.firstChild)
    ov.appendChild(mk('tt-wing-next', '›', 1, 'next tool'))
    place(ov)
    let rt = null
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => place(ov), 90) })
  }
  
  
  function place(ov) {
    const card = ov && ov.querySelector('.sw-ov-card'); if (!card) return
    const r = card.getBoundingClientRect(); if (!r.width) return
    const prev = ov.querySelector('.tt-wing-prev'), next = ov.querySelector('.tt-wing-next')
    if (prev) prev.style.left = r.left + 'px'
    if (next) next.style.left = r.right + 'px'
  }
  window.TT_NAV_PLACE = place

  
  
  
  
  
  
  
  
  const NOUN = { alarm: 'an alarm', countdown: 'a countdown', timer: 'a timer', stopwatch: 'a stopwatch' }
  function openSettings(tool) {
    try { localStorage.setItem('clock-settings-focus', tool) } catch (_) {}
    try { parent.postMessage({ type: 'oz-open-settings', card: 'clock', focus: tool }, '*') } catch (_) {}
  }
  function addPanel(tool) {
    const d = document.createElement('div')
    d.className = 'tt-add'
    const b = document.createElement('button')
    b.type = 'button'; b.className = 'tt-add-btn'
    b.textContent = '＋  add ' + (NOUN[tool] || tool)
    b.addEventListener('click', e => { e.stopPropagation(); openSettings(tool) })
    d.appendChild(b)
    return d
  }

  window.TT_NAV = { mount, go, live, ORDER, addPanel, openSettings }
})()
