






















































































;(function () {
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); if (v != null) return v } catch (_) {}
                        try { return typeof d === 'string' ? JSON.parse(d) : d } catch (_) { return d } }   
  const S = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (_) {} }
  const wrap = document.getElementById('time-wrap')
  if (!wrap) return
  try { if (JSON.parse(localStorage.getItem('clock-widgets') || '{}').timetools === false) { wrap.style.display = 'none'; return } } catch (_) {}

  const pad = n => String(n).padStart(2, '0')
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const on = () => { const v = J('clock-time-on', 'null'); return Array.isArray(v) ? v : ['alarm', 'countdown', 'timer', 'stopwatch'] }   
  const h12 = d => { const h = d.getHours() % 12 || 12; return `${h}:${pad(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}` }

  
  function span(ms) {
    if (ms < 0) ms = 0
    const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60
    if (d > 0) return `${d}d ${h}h ${m}m`
    if (h > 0) return `${h}:${pad(m)}:${pad(ss)}`
    return `${m}:${pad(ss)}`
  }

  
  
  
  const ORDER = ['years', 'months', 'weeks', 'days', 'hours', 'minutes', 'seconds']
  const UNIT_MS = { years: 31557600000, months: 2629800000, weeks: 604800000, days: 86400000, hours: 3600000, minutes: 60000, seconds: 1000 }
  function inUnits(ms, c) {
    const units = Array.isArray(c.units) ? c.units : (c.unit && c.unit !== 'auto' ? [c.unit] : [])
    const sel = ORDER.filter(u => units.includes(u))
    if (!sel.length) return span(ms)
    let rem = ms; const parts = []
    sel.forEach((u, i) => {
      const val = i === sel.length - 1 ? Math.round(rem / UNIT_MS[u]) : Math.floor(rem / UNIT_MS[u])
      rem -= val * UNIT_MS[u]
      parts.push(val.toLocaleString() + ' ' + (val === 1 ? u.replace(/s$/, '') : u))
    })
    return parts.join(', ')
  }

  
  function nextAlarm() {
    const now = new Date(); let best = null
    J('clock-alarms', '[]').filter(a => a.on !== false).forEach(a => {
      const [h, m] = String(a.time || '0:0').split(':').map(Number)
      const push = d => { if (d > now && (!best || d < best.when)) best = { when: d, label: a.label } }
      if (a.date) push(new Date(`${a.date}T${pad(h)}:${pad(m)}:00`))
      else if (a.days && a.days.length) {
        for (let i = 0; i < 8; i++) { const d = new Date(now); d.setDate(now.getDate() + i); d.setHours(h, m, 0, 0); if (a.days.includes(d.getDay())) { push(d); break } }
      } else { const d = new Date(now); d.setHours(h, m, 0, 0); if (d <= now) d.setDate(d.getDate() + 1); push(d) }
    })
    return best
  }

  
  function cards() {
    const out = [], kinds = on()
    if (kinds.includes('alarm')) {
      const n = nextAlarm()
      if (n) out.push({ kind: 'alarm', tap: true, src: 'next alarm ▸', live: () => `${h12(n.when)} · ${DAYS[n.when.getDay()]} ${MON[n.when.getMonth()]} ${n.when.getDate()}${n.label ? ' — ' + n.label : ''} · in ${span(n.when - Date.now())}` })
    }
    if (kinds.includes('countdown')) J('clock-countdowns', '[]').forEach(c => {
      const t = new Date(c.target + 'T' + (c.time || '00:00') + ':00')
      out.push({ kind: 'countdown', id: c.id, tap: true, src: 'countdown ▸', live: () => { const left = t - Date.now(); return left > 0 ? `${inUnits(left, c)} to ${c.label || c.target}` : `${c.label || c.target} — here` } })
    })
    if (kinds.includes('timer')) J('clock-timers', '[]').forEach(tm => {
      out.push({ kind: 'timer', id: tm.id, tap: true, src: 'timer ▸', live: () => timerText(tm) })
    })
    
    
    
    if (kinds.includes('stopwatch')) out.push({ kind: 'stopwatch', tap: true, src: 'stopwatch ▸', live: () => {
      const s = J('clock-stopwatch', 'null')
      const ms = s ? (s.banked || 0) + (s.running ? Date.now() - s.since : 0) : 0
      return `${fmtHun(ms)}${s && s.running ? ' · running' : ms ? ' · paused · tap to open' : ' · tap to open'}`
    } })
    return out
  }
  const swRunning = () => { const s = J('clock-stopwatch', 'null'); return !!(s && s.running) }

  
  
  
  
  
  
  const phases = tm => (tm.seq || [{ n: '', d: tm.dur || 60 }]).map(p => (typeof p === 'number' ? { n: '', d: p } : p)).map(p => ({
    n: p.n || '', d: p.d, unit: p.unit || tm.unit || 'sec', plays: p.plays || 'once',
    tone: Array.isArray(p.tone) ? p.tone : [p.tone || tm.tone || 'beeps'],
  }))
  function seqMs(tm) { return phases(tm).map(p => p.d * (p.unit === 'min' ? 60000 : 1000)) }
  
  function orderOf(tm, run) { if (run.order && run.order.length === phases(tm).length) return run.order; const o = phases(tm).map((_, i) => i); if (tm.shuffle) for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[o[i], o[j]] = [o[j], o[i]] } return o }
  
  
  function ping(ph) {
    try {
      const t = P().CHIPTUNE || window.CHIPTUNE
      const tones = (ph && ph.tone) || []
      if (!t || !tones.length) return beep()
      tones.forEach((tone, i) => setTimeout(() => {
        const last = i === tones.length - 1
        try { t.play(tone, (last && ph.plays === 'repeat') ? { loop: true } : {}) } catch (_) {}
      }, i * 700))
    } catch (_) { try { beep() } catch (__) {} }
  }
  function stopTone() { try { (P().CHIPTUNE || window.CHIPTUNE).stop() } catch (_) {} }
  window.TT_STOPTONE = stopTone
  const P = () => { try { return parent } catch (_) { return window } }
  
  
  
  let lastPing = ''
  function timerState(tm) {
    const ph = phases(tm), run = J('clock-timer-run', '{}')[tm.id]
    const order0 = ph.map((_, i) => i)
    if (!run) return { running: false, done: false, paused: false, ph, step: 0, order: order0, total: ph.length, left: seqMs(tm)[0] || 0 }
    const seq = seqMs(tm), total = seq.length
    let order = orderOf(tm, run)
    
    
    
    const nowT = run.pausedAt || Date.now()
    let step = run.phase || 0, left = seq[order[step]] - (nowT - run.startedAt)
    while (left <= 0) {
      step++
      if (step >= total) {
        if (!tm.loop) { clearRun(tm.id); return { running: false, done: true, paused: false, ph, step: total - 1, order, total, left: 0 } }
        step = 0; run.order = null
      }
      order = step === 0 ? orderOf(tm, {}) : order       
      const rr = J('clock-timer-run', '{}'); rr[tm.id] = { startedAt: Date.now(), phase: step, order }
      S('clock-timer-run', rr); run.startedAt = Date.now(); run.order = order
      left = seqMs(tm)[order[step]]
      const key = tm.id + ':' + step + ':' + run.startedAt
      if (lastPing !== key) { lastPing = key; ping(ph[order[step]]) }
    }
    return { running: !run.pausedAt, done: false, paused: !!run.pausedAt, ph, step, order, total, left }
  }
  function timerText(tm) {
    const st = timerState(tm)
    if (!st.running && !st.done) {
      const show = st.ph.map(p => (p.n ? p.n + ':' : '') + p.d + (p.unit === 'min' ? 'm' : 's')).join('·')
      return `${tm.label || 'timer'} — ${show}${tm.shuffle ? ' · shuffle' : tm.loop ? ' · loop' : ''} · tap to open`
    }
    if (st.done) return `${tm.label || 'timer'} — done ✓`
    const p = st.ph[st.order[st.step]], name = p && p.n ? p.n + ' — ' : ''
    return `${tm.label ? tm.label + ': ' : ''}${name}${fmtHun(st.left, true)}${st.total > 1 ? ` (${st.step + 1}/${st.total})` : ''}${tm.shuffle ? ' · shuffle' : tm.loop ? ' · loop' : ''}`
  }
  function clearRun(id) { const r = J('clock-timer-run', '{}'); delete r[id]; S('clock-timer-run', r) }
  
  
  function toggleTimer(id) {
    const r = J('clock-timer-run', '{}'), run = r[id]
    if (!run) r[id] = { startedAt: Date.now(), phase: 0 }
    else if (run.pausedAt) { run.startedAt += Date.now() - run.pausedAt; delete run.pausedAt }   
    else run.pausedAt = Date.now()                                                              
    S('clock-timer-run', r)
  }
  
  
  
  function stepTimer(id, tm, delta) {
    const r = J('clock-timer-run', '{}')
    const total = phases(tm).length
    const run = r[id] || { startedAt: Date.now(), phase: 0, pausedAt: Date.now() }   
    const next = Math.max(0, Math.min(total - 1, (run.phase || 0) + delta))
    run.phase = next
    run.startedAt = Date.now()
    if (run.pausedAt) run.pausedAt = run.startedAt        
    r[id] = run; S('clock-timer-run', r)
  }

  window.TIMER_ENGINE = { phases, seqMs, timerState, toggleTimer, stepTimer, clearRun, fmt: (ms, f) => fmtHun(ms, f) }

  
  
  function fmtHun(ms, forceCs) {
    ms = Math.max(0, ms)
    const total = Math.floor(ms / 1000)
    const d = Math.floor(total / 86400)
    const h = Math.floor((total % 86400) / 3600)
    const m = Math.floor((total % 3600) / 60)
    const s2 = total % 60
    if (d >= 1) return `${d}d ${pad(h)}:${pad(m)}`   
    if (h >= 1) return `${h}:${pad(m)}:${pad(s2)}`
    return `${pad(m)}:${pad(s2)}` + (forceCs !== false ? '.' + pad(Math.floor(ms / 10) % 100) : '')
  }

  
  let AC = null
  function beep() {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)()
    const o = AC.createOscillator(), g = AC.createGain()
    o.frequency.value = 880; o.connect(g); g.connect(AC.destination)
    g.gain.setValueAtTime(0.0001, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.3, AC.currentTime + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + 0.4)
    o.start(); o.stop(AC.currentTime + 0.42)
  }

  
  wrap.innerHTML = `<button class="hl-bar" aria-live="polite"><span class="hl-src">…</span><span class="hl-text">time tools</span></button>`
  const bar = wrap.querySelector('.hl-bar'), srcEl = wrap.querySelector('.hl-src'), txtEl = wrap.querySelector('.hl-text')
  let pool = [], idx = 0
  function rebuild() { pool = cards(); if (idx >= pool.length) idx = 0 }
  function paint() {
    if (!pool.length) { srcEl.textContent = ''; txtEl.textContent = 'no time tools yet — add one in ⚙ settings'; bar.dataset.tap = ''; return }
    const it = pool[idx]
    srcEl.textContent = it.src
    const t = it.live()
    txtEl.textContent = t
    txtEl.style.fontSize = t.length <= 48 ? '' : t.length <= 100 ? '24px' : '20px'   
    bar.dataset.tap = it.tap ? '1' : ''
  }
  bar.addEventListener('click', () => {
    const it = pool[idx]; if (!it) return
    if (it.kind === 'timer') { try { window.TM_CARD && window.TM_CARD.open(it.id) } catch (_) {} }   
    else if (it.kind === 'alarm') { try { window.AL_CARD && window.AL_CARD.open() } catch (_) {} }
    else if (it.kind === 'countdown') { try { window.CD_CARD && window.CD_CARD.open(it.id) } catch (_) {} }
    else if (it.kind === 'stopwatch') { try { window.SW_CARD && window.SW_CARD.open() } catch (_) {} }   
  })

  rebuild(); paint()
  setInterval(paint, 1000)                       
  setInterval(() => {                            
    const it = pool[idx]; if (!it) return
    if (it.kind === 'timer' && J('clock-timer-run', '{}')[it.id]) txtEl.textContent = it.live()
    else if (it.kind === 'stopwatch' && swRunning()) txtEl.textContent = it.live()
  }, 60)
  
  
  let rotAt = Date.now()
  setInterval(() => {
    const every = Math.max(3, J('clock-time-every', '8')) * 1000
    if (Date.now() - rotAt < every) return
    rotAt = Date.now()
    if (pool.length > 1) { idx = (idx + 1) % pool.length; paint() }
  }, 500)
  setInterval(rebuild, 5000)                     
  window.addEventListener('storage', e => { if (e.key && e.key.indexOf('clock-') === 0) { rebuild(); paint() } })
})()
