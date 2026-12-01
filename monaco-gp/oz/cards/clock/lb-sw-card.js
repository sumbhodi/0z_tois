






























































































;(function () {
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); if (v != null) return v } catch (_) {}
                        try { return typeof d === 'string' ? JSON.parse(d) : d } catch (_) { return d } }   
  const S = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (_) {} }
  const pad = n => String(n).padStart(2, '0')

  const read = () => { const s = J('clock-stopwatch', null); return s && typeof s === 'object' ? s : { running: false, since: 0, banked: 0, laps: [] } }
  const write = s => S('clock-stopwatch', s)
  const elapsedOf = s => (s.banked || 0) + (s.running ? Date.now() - s.since : 0)

  
  const lapsOn = () => J('clock-sw-laps', true) !== false        
  const mainMode = () => J('clock-sw-main', 'total')             
  const show = () => { const v = J('clock-sw-show', null); return Array.isArray(v) ? v : ['laps', 'fastest', 'average', 'count'] }
  const lapCols = () => { const v = J('clock-sw-lapcols', null); return Array.isArray(v) ? v : ['split', 'vsavg'] }

  
  
  
  
  
  
  const fmt = ms => {
    ms = Math.max(0, ms)
    const total = Math.floor(ms / 1000)
    const d = Math.floor(total / 86400)
    const h = Math.floor((total % 86400) / 3600)
    const m = Math.floor((total % 3600) / 60)
    const sec = total % 60
    if (d >= 1) return { main: `${d}d ${pad(h)}:${pad(m)}`, frac: '' }   
    if (h >= 1) return { main: `${h}:${pad(m)}:${pad(sec)}`, frac: '' }
    return { main: `${pad(m)}:${pad(sec)}`, frac: '.' + pad(Math.floor(ms / 10) % 100) }
  }
  const flat = ms => { const f = fmt(ms); return f.main + f.frac }
  const zeros = () => fmt(0)
  const signed = ms => (ms >= 0 ? '+' : '−') + flat(Math.abs(ms))

  let ov = null, el = {}
  const was = {}
  const set = (k, node, prop, v) => { if (was[k] !== v) { node[prop] = v; was[k] = v } }

  function build() {
    if (ov) return ov
    ov = document.createElement('div'); ov.className = 'sw-ov'
    ov.innerHTML = `<div class="sw-ov-card" role="dialog" aria-modal="true" aria-label="stopwatch" tabindex="-1">
      <button class="sw-ov-x" aria-label="close">✕</button>
      <div class="sw-top">
        <div class="sw-heads" id="sw-heads">
          <div class="sw-head" id="sw-h-total"><small>total</small><div class="sw-num" id="sw-n-t"><span id="sw-mm">00:00</span><span class="cs" id="sw-cs">.00</span></div></div>
          <div class="sw-head" id="sw-h-lap"><small>this lap</small><div class="sw-num" id="sw-n-l"><span id="sw-lmm">00:00</span><span class="cs" id="sw-lcs">.00</span></div></div>
        </div>
        <div class="sw-count" id="sw-count" hidden>0</div>
      </div>
      <div class="sw-btns">
        <button class="sw-btn go" id="sw-go">start</button>
        <button class="sw-btn" id="sw-lap">lap</button>
        <button class="sw-btn" id="sw-reset">clear</button>
      </div>
      <div class="sw-stats" id="sw-stats"></div>
      <div class="sw-laps" id="sw-laps"></div>
      <button class="sw-export" id="sw-export">👟 export to exercise</button>
    </div>`
    document.body.appendChild(ov)
    try { window.TT_NAV.mount(ov, 'stopwatch') } catch (_) {}
    const q = s => ov.querySelector(s)
    el = { card: q('.sw-ov-card'), heads: q('#sw-heads'), hTotal: q('#sw-h-total'), hLap: q('#sw-h-lap'),
           nT: q('#sw-n-t'), nL: q('#sw-n-l'), mm: q('#sw-mm'), csEl: q('#sw-cs'), lmm: q('#sw-lmm'), lcs: q('#sw-lcs'),
           count: q('#sw-count'), stats: q('#sw-stats'), laps: q('#sw-laps'),
           lap: q('#sw-lap'), go: q('#sw-go'), reset: q('#sw-reset'), exp: q('#sw-export') }
    q('.sw-ov-x').addEventListener('click', close)
    ov.addEventListener('mousedown', e => { if (e.target === ov) close() })
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && ov.classList.contains('open')) close() })
    el.go.addEventListener('click', toggle)
    el.lap.addEventListener('click', lap)
    el.reset.addEventListener('click', reset)
    
    
    el.exp.addEventListener('click', () => {
      const st = read(), E = elapsedOf(st)
      if (E <= 0) return
      try {
        parent.OZ_EXPORT_EXERCISE({ min: E / 60000, startISO: new Date(Date.now() - E).toISOString(),
          laps: (st.laps || []).slice(), source: 'stopwatch' })
      } catch (_) {}
      close()
    })
    
    
    let rt = null
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { was.fit = null; paint() }, 90) })
    return ov
  }

  
  function toggle() {
    const s = read()
    if (s.running) { s.banked = elapsedOf(s); s.running = false; s.since = 0 }
    else { s.since = Date.now() - (s.banked || 0); s.banked = 0; s.running = true }
    write(s); paint()
  }
  function lap() { const s = read(); if (!s.running) return; s.laps = (s.laps || []).concat(elapsedOf(s)); write(s); paintLaps(s); paint() }
  function reset() { write({ running: false, since: 0, banked: 0, laps: [] }); paintLaps(read()); paint() }

  
  
  
  
  
  
  let ruler = null
  function measure(html, cls) {
    if (!ruler) {
      ruler = document.createElement('div')
      ruler.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;width:max-content;display:flex;align-items:center'
      document.body.appendChild(ruler)
    }
    ruler.className = cls || ''
    ruler.style.fontSize = '100px'
    ruler.innerHTML = html
    return ruler.scrollWidth || ruler.offsetWidth || 0
  }
  const pxFor = (natural, boxW) => (natural > 0 ? Math.floor(100 * (boxW / natural)) : 0)

  function fit(mode, s) {
    
    
    
    const cardW = el.card.clientWidth
    if (!cardW) return
    const on0 = show()
    const countRes = (lapsOn() && on0.includes('count')) ? Math.round(cardW * 0.10) : 0
    const W = cardW - 40 - 96 - (countRes ? countRes + 22 : 0)
    const Wq = Math.round(W / 12) * 12   
    if (W <= 0) return
    const cols = lapCols(), laps = s.laps || [], on = show()
    const key = [mode, Wq, cols.join(), laps.length, on.join(), lapsOn(), zeros().main.length + zeros().frac.length].join('|')
    if (was.fit === key) return
    was.fit = key

    
    const per = mode === 'both' ? (Wq - 26) / 2 : Wq
    const z = zeros()
    const natural = measure(`<span>${z.main}</span><span class="cs">${z.frac}</span>`, 'sw-num')
    
    
    const px = Math.max(28, Math.min(pxFor(natural, per), 340))
    el.nT.style.fontSize = px + 'px'
    el.nL.style.fontSize = px + 'px'
    
    if (countRes) { el.count.style.width = countRes + 'px'; el.count.style.fontSize = Math.min(Math.round(px * 0.34), Math.round(countRes / 1.9)) + 'px' }

    
    
    
    
    const nStats = ['fastest', 'average'].filter(k => on.includes(k)).length
    if (nStats) {
      const pxFull = pxFor(natural, Wq)          
      const share = (Wq - 14 * (nStats - 1)) / nStats
      const sNat = measure(flat(0), 'sw-statnum')
      el.stats.style.setProperty('--sw-stat-fs', Math.max(22, Math.min(pxFor(sNat, share * 0.94), pxFull)) + 'px')
    }

    
    let rowHTML = `<span class="n">00</span><span class="t">${flat(0)}</span>`
    if (cols.includes('vsavg')) rowHTML += `<span class="d">+${flat(0)}</span>`
    if (cols.includes('vsbest')) rowHTML += `<span class="d">+${flat(0)}</span>`
    const rNat = measure(rowHTML, 'sw-lap sw-lap-measure')
    
    const lapPx = Math.max(18, Math.min(pxFor(rNat, Wq), Math.round(px * 0.62)))
    el.laps.style.setProperty('--sw-lap-fs', lapPx + 'px')
    el.laps.style.setProperty('--sw-lap-h', Math.round(lapPx * 1.45) + 'px')
  }

  
  function paint() {
    if (!ov || !ov.classList.contains('open')) return
    const s = read(), E = elapsedOf(s), f = fmt(E), on = show(), mode = mainMode(), useLaps = lapsOn()
    const laps = s.laps || [], last = laps.length ? laps[laps.length - 1] : 0
    const lf = fmt(E - last)
    
    const m = useLaps ? mode : 'total'
    set('mode', el.heads, 'className', 'sw-heads' + (m === 'both' ? ' both' : ''))
    set('hT', el.hTotal, 'hidden', m === 'lap')
    set('hL', el.hLap, 'hidden', m === 'total')
    if (m !== 'lap') { set('mm', el.mm, 'textContent', f.main); set('cs', el.csEl, 'textContent', f.frac) }
    if (m !== 'total') { set('lmm', el.lmm, 'textContent', lf.main); set('lcs', el.lcs, 'textContent', lf.frac) }
    fit(m, s)
    
    const countOn = useLaps && on.includes('count')
    set('cntH', el.count, 'hidden', !countOn)
    if (countOn) set('cntV', el.count, 'textContent', String(laps.length))
    
    set('lapBH', el.lap, 'hidden', !useLaps)
    set('go', el.go, 'textContent', s.running ? 'stop' : (E > 0 ? 'resume' : 'start'))
    if (was.run !== s.running) { el.go.classList.toggle('on', s.running); was.run = s.running }
    set('lapD', el.lap, 'disabled', !s.running)
    set('resD', el.reset, 'disabled', s.running || E === 0)
    set('expD', el.exp, 'disabled', E === 0)
    
    
    
    set('lapsH', el.laps, 'hidden', !(useLaps && on.includes('laps')))
    paintStats(s, useLaps)
  }
  const splitsOf = s => { const l = s.laps || []; return l.map((t, i) => t - (l[i - 1] || 0)) }

  
  function paintStats(s, useLaps) {
    const on = show(), sp = splitsOf(s)
    const bits = []
    if (useLaps && sp.length) {
      if (on.includes('fastest')) bits.push(`<span><i>fastest</i>${flat(Math.min.apply(null, sp))}</span>`)
      if (on.includes('average')) bits.push(`<span><i>average</i>${flat(sp.reduce((a, b) => a + b, 0) / sp.length)}</span>`)
    }
    const html = bits.join('')
    if (was.stats !== html) { el.stats.innerHTML = html; was.stats = html }
    set('statsD', el.stats.style, 'display', bits.length ? '' : 'none')
  }

  function paintLaps(s) {
    if (!ov) return
    const cols = lapCols(), sp = splitsOf(s), laps = s.laps || []
    const best = sp.length ? Math.min.apply(null, sp) : 0, worst = sp.length ? Math.max.apply(null, sp) : 0
    const avg = sp.length ? sp.reduce((a, b) => a + b, 0) / sp.length : 0
    const cell = v => `<span class="d ${v > 0 ? 'up' : 'down'}">${signed(v)}</span>`
    let html = ''
    laps.forEach((_, i) => {
      const j = laps.length - 1 - i               
      const split = sp[j]
      const cls = 'sw-lap' + (sp.length > 1 && split === best ? ' best' : '') + (sp.length > 1 && split === worst ? ' worst' : '')
      let cells = `<span class="n">${j + 1}</span>`
      cells += `<span class="t">${flat(cols.includes('split') ? split : laps[j])}</span>`
      if (cols.includes('vsavg')) cells += sp.length > 1 ? cell(split - avg) : '<span class="d"></span>'
      if (cols.includes('vsbest')) cells += sp.length > 1 ? cell(split - best) : '<span class="d"></span>'
      html += `<div class="${cls}">${cells}</div>`
    })
    if (was.laps !== html) { el.laps.innerHTML = html; was.laps = html }
  }

  function open() { build(); ov.classList.add('open'); try { window.TT_NAV_PLACE && window.TT_NAV_PLACE(ov) } catch (_) {}; was.fit = null; paintLaps(read()); paint(); el.card.focus() }
  function close() { if (ov) ov.classList.remove('open') }
  window.SW_CARD = { open, close }
  window.SW_FIT = { measure, pxFor }   

  setInterval(paint, 40)
})()
