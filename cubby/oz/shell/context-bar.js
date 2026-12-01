







;(function () {
  
  function ctxWindow(model) {
    const m = (model || '').toLowerCase()
    if (m.includes('gemini')) return 1000000
    if (m.startsWith('claude')) return 200000
    if (m.startsWith('o1') || m.startsWith('o3')) return 200000
    if (m.includes('gpt')) return 128000
    return 128000
  }
  const ig = (k, id) => { try { return localStorage.getItem('toto_inj_' + k + '_' + id) || '' } catch (_) { return '' } }
  
  
  function snapshot(hist, id) {
    const histChars = hist.reduce((a, m) => a + ('' + (m.content || '')).length, 0)
    let sysChars = 0; try { sysChars = window.compileChart ? window.compileChart(id).length : 0 } catch (_) {}
    return { tok: Math.ceil((histChars + sysChars) / 4), pairs: Math.floor(hist.length / 2) }
  }
  
  const lsGet = id => { try { return JSON.parse(localStorage.getItem('toto_hist_' + id) || '[]') } catch (_) { return [] } }
  
  
  const lsSet = (id, h) => { if (window.engineHist && window.engineHist.save) return window.engineHist.save(id, h); try { localStorage.setItem('toto_hist_' + id, JSON.stringify(h)) } catch (_) {} }
  
  
  const seamL0 = (own, id, kind, info, next, alsoSeen) => { if (own && window.engineHist && window.engineHist.seam) window.engineHist.seam(id, kind, info, next, alsoSeen) }

  
  
  
  
  
  const RB_CAP = 10
  const rbKey = id => 'toto_rollbacks_' + id
  const rbLoad = id => { try { const a = JSON.parse(localStorage.getItem(rbKey(id)) || '[]'); return Array.isArray(a) ? a : [] } catch (_) { return [] } }
  function rbSave(id, list) {
    for (;;) {
      try { localStorage.setItem(rbKey(id), JSON.stringify(list)); return }
      catch (_) { const i = list.findIndex(r => !r.pin); if (i < 0 || !list.length) return; list.splice(i, 1) }   
    }
  }
  function rbPush(id, hist, label, pin) {
    if (!hist || !hist.length) return
    const list = rbLoad(id)
    const last = list[list.length - 1]
    if (last && JSON.stringify(last.hist) === JSON.stringify(hist)) { if (pin) { last.pin = true; rbSave(id, list) } return }   
    list.push({ at: Date.now(), label: label || '', pin: !!pin, hist })
    while (list.length > RB_CAP) { const i = list.findIndex(r => !r.pin); list.splice(i < 0 ? 0 : i, 1) }   
    rbSave(id, list)
  }
  window.OZ_ROLLBACK = { load: rbLoad, push: rbPush }   
  const kt = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k' : '' + n
  const norm = msgs => {   
    const out = []
    msgs.forEach(m => { if (out.length && out[out.length - 1].role === m.role) out[out.length - 1].content += '\n\n' + m.content; else out.push({ role: m.role, content: m.content }) })
    while (out.length && out[0].role === 'assistant') out.shift()
    return out
  }

  
  
  
  window.mkContextBar = function (bar, id, opts) {
    opts = opts || {}
    const convo = opts.mount || (bar && bar.querySelector('.convo')); if (!convo) return () => {}
    const getHist = opts.getHist || (() => lsGet(id))         
    
    
    const setHist = opts.setHist || Object.assign(h => lsSet(id, h), { own: true })   
    const isBot = !opts.mount   
    const halluIco = (window.OZ_PROFILE && window.OZ_PROFILE.plain) ? 'skin/qmark.png' : 'skin/hillicinot.png'   
    const wrap = document.createElement('div'); wrap.className = 'ctx-bar'
    wrap.innerHTML =
      '<div class="ctx-mini" role="button" tabindex="0" title="context window — click to expand · trim">' +
        (isBot ? '<button class="ctx-hallu" type="button" title="something fishy? re-check this answer — a second bot re-reads it (✓ if it confirms, else it corrects). on = also auto-checks at a pause"><img src="' + halluIco + '" alt="re-check"></button>' : '') +
        '<span class="ctx-thermo" data-level="ok"><span class="ctx-thermo-fill"></span></span>' +
        '<span class="ctx-pct">0%</span>' +
        '<span class="ctx-voice"></span>' +
      '</div>' +
      '<div class="ctx-full" hidden>' +
        '<div class="ctx-track"><div class="ctx-fill"></div><div class="ctx-mark" hidden></div></div>' +
        '<div class="ctx-row"><span class="ctx-label"></span><button class="ctx-act" type="button"></button></div>' +
        (isBot
          ? '<div class="ctx-rb-row" style="display:flex;gap:6px;align-items:center;font-size:var(--fs-ui);margin-top:4px">' +
              '<button class="ctx-rb-prev" type="button" title="older rollback — the convo as it was before a trim or compact" style="cursor:pointer;font-size:var(--fs-ui)">◀</button>' +
              '<span class="ctx-rb-at" style="min-width:3em;text-align:center">live</span>' +
              '<button class="ctx-rb-next" type="button" title="newer rollback" style="cursor:pointer;font-size:var(--fs-ui)">▶</button>' +
              '<button class="ctx-rb-pin" type="button" title="pin — a pinned rollback never falls off the ring of 10" style="cursor:pointer;font-size:var(--fs-ui);background:none;border:0">📌</button>' +
              '<span class="ctx-rb-label" style="opacity:.75"></span>' +
            '</div>'
          : '') +
      '</div>'
    convo.appendChild(wrap)   
    
    
    
    
    
    
    if ((window.REG && window.REG.hasCap && window.REG.hasCap(id, 'travel'))) {
      const mini = wrap.querySelector('.ctx-mini')
      const maps = document.createElement('span'); maps.className = 'ctx-maps'
      maps.innerHTML =
        '<button class="ab-map" title="the time map — your journeys"><img src="agents/timetravel/map-gen.png" alt="time map"></button>' +
        '<button class="ab-glob" title="the search map — your curiosities"><img src="agents/timetravel/globe-gen.png" alt="search map"></button>' +
        '<button class="ab-nowtrip" title="jump the clock" hidden><img src="cards/clock/clock.png" alt="now / last trip"></button>'
      mini.insertBefore(maps, mini.firstChild)
      setTimeout(() => { try { window.TT_NOWTRIP_REFRESH && window.TT_NOWTRIP_REFRESH() } catch (_) {} }, 200)
    }
    const mini = wrap.querySelector('.ctx-mini'), full = wrap.querySelector('.ctx-full')
    const thermo = wrap.querySelector('.ctx-thermo'), thermoFill = wrap.querySelector('.ctx-thermo-fill'), pctEl = wrap.querySelector('.ctx-pct')
    const fill = wrap.querySelector('.ctx-fill'), mark = wrap.querySelector('.ctx-mark')
    const label = wrap.querySelector('.ctx-label'), act = wrap.querySelector('.ctx-act')
    const hallu = wrap.querySelector('.ctx-hallu')

    function update() {
      const win = ctxWindow(localStorage.getItem('toto_bot_' + id + '_model') || '')
      const { tok, pairs } = snapshot(getHist(), id)
      const pct = Math.min(100, Math.round(tok / win * 100))
      const level = pct < 50 ? 'ok' : pct < 80 ? 'warn' : 'hot'
      thermoFill.style.height = pct + '%'                 
      thermo.dataset.level = level
      pctEl.textContent = pct + '%'
      fill.style.width = pct + '%'                        
      fill.dataset.level = level
      const compact = ig('histmode', id) === 'compact'
      const thr = Math.max(10, Math.min(95, parseInt(ig('histpct', id) || '70', 10) || 70))
      mark.hidden = !compact; if (compact) mark.style.left = thr + '%'
      label.textContent = `${kt(tok)} / ${kt(win)} · ${pct}%${compact ? ` · compacts at ${thr}%` : ''} · ${pairs} pairs`
      act.textContent = compact ? '🪗 compact now' : '✂️ trim now'
      act.dataset.mode = compact ? 'compact' : 'trim'
      
      if (hallu && hallu._checkedAt != null && getHist().length !== hallu._checkedAt) { hallu.classList.remove('ok'); hallu._checkedAt = null }
      
      if (rbView !== null && getHist().length !== rbLen) { rbView = null }
      rbRender()
    }
    
    
    
    
    
    let rbView = null, rbLen = 0   
    const rbAt = wrap.querySelector('.ctx-rb-at'), rbLabel = wrap.querySelector('.ctx-rb-label'), rbPin = wrap.querySelector('.ctx-rb-pin')
    function rbRender() {
      if (!rbAt) return
      const list = rbLoad(id)
      if (rbView === null) {
        rbAt.textContent = 'live'
        rbLabel.textContent = list.length ? list.length + ' rollback' + (list.length > 1 ? 's' : '') : 'no rollbacks yet'
        rbPin.style.opacity = 1
      } else {
        const r = list[rbView]
        rbAt.textContent = (rbView + 1) + '/' + list.length
        rbLabel.textContent = r ? (r.pin ? '📌 ' : '') + (r.label || '') + ' · ' + new Date(r.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : ''
        rbPin.style.opacity = r && r.pin ? 1 : 0.55
      }
    }
    function rbGoto(target) {
      let list = rbLoad(id)
      if (!list.length) { rbRender(); return }
      if (rbView === null) rbPush(id, getHist(), '⏪ previous convo')   
      target = Math.max(0, Math.min(list.length - 1, target))
      seamL0(!opts.setHist, id, 'rollback', { note: 'rolled back to "' + (list[target].label || '') + '"', at: list[target].at || 0, n: list[target].hist.length }, list[target].hist)   
      setHist(list[target].hist)
      rbView = target; rbLen = list[target].hist.length
      if (window.ozRefreshConvo) window.ozRefreshConvo(id)
      if (window.pulse) window.pulse('ctx')
      update(); rbRender()
    }
    if (rbAt) {
      wrap.querySelector('.ctx-rb-prev').addEventListener('click', () => rbGoto(rbView === null ? rbLoad(id).length - 1 : rbView - 1))
      wrap.querySelector('.ctx-rb-next').addEventListener('click', () => { if (rbView !== null) rbGoto(rbView + 1) })
      rbPin.addEventListener('click', () => {
        if (rbView === null) { rbPush(id, getHist(), '📌 pinned', true) }
        else { const list = rbLoad(id); if (list[rbView]) { list[rbView].pin = !list[rbView].pin; rbSave(id, list) } }
        rbRender()
      })
    }
    
    mini.addEventListener('click', e => { if (e.target.closest('.ctx-voice') || e.target.closest('.ctx-hallu') || e.target.closest('.ctx-maps')) return; full.hidden = !full.hidden; wrap.classList.toggle('ctx-open', !full.hidden); rbRender() })
    act.addEventListener('click', () => act.dataset.mode === 'compact' ? compactNow(bar, id, act, update, getHist, setHist) : trimNow(id, update, wrap, getHist, setHist))
    
    if (hallu) hallu.addEventListener('click', async e => {
      e.stopPropagation(); if (hallu.classList.contains('busy')) return
      hallu.classList.remove('ok'); hallu.classList.add('busy')
      let res; try { res = window.engineSelfCheck ? await window.engineSelfCheck(id, getHist()) : { error: 'engine not ready' } } catch (err) { res = { error: String((err && err.message) || err) } }
      hallu.classList.remove('busy')
      if (res.error) { if (window.botSay) window.botSay(bar, '🩹 ' + res.error); return }
      if (res.agree) { hallu.classList.add('ok'); hallu._checkedAt = getHist().length; if (window.botSay) window.botSay(bar, '🩹 checked ✓ — a second read stands by it.') }
      else if (window.botSay) window.botSay(bar, '🩹 on a second read:\n' + (res.review || '').trim() + (res.correction ? '\n\n↳ corrected:\n' + res.correction.trim() : '')) })
    if (window.onPulse) window.onPulse('ctx', () => { if (document.body.contains(wrap)) update() })   
    update()
    return update
  }

  
  
  function trimNow(id, update, wrap, getHist, setHist) {
    const own = !setHist || !!setHist.own   
    getHist = getHist || (() => lsGet(id)); setHist = setHist || (h => lsSet(id, h))
    const existing = wrap.querySelector('.ctx-trim-form'); if (existing) { existing.remove(); return }   
    let h = getHist()
    const pairs = Math.floor(h.length / 2)
    const act = wrap.querySelector('.ctx-act')
    if (pairs < 2) { if (act) { const o = act.textContent; act.textContent = 'nothing to trim yet'; setTimeout(() => update(), 1500) } return }
    const form = document.createElement('div'); form.className = 'ctx-trim-form'
    form.style.cssText = 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:11px;margin-top:6px'
    form.innerHTML = `drop <input class="ctx-trim-n" type="number" min="1" max="${pairs - 1}" value="${Math.min(5, pairs - 1)}" style="width:42px;font-size:11px">
      pairs from <select class="ctx-trim-where" style="font-size:11px"><option value="m">the middle</option><option value="b">the beginning</option></select>
      <button class="ctx-trim-go" type="button" style="font-size:11px;cursor:pointer">✂️ trim</button>
      <button class="ctx-trim-x" type="button" style="font-size:11px;cursor:pointer;background:none;border:0;color:inherit">✕</button>`
    ;(wrap.querySelector('.ctx-full') || wrap).appendChild(form)   
    form.querySelector('.ctx-trim-x').onclick = () => form.remove()
    form.querySelector('.ctx-trim-go').onclick = () => {
      const n = Math.max(1, Math.min(pairs - 1, parseInt(form.querySelector('.ctx-trim-n').value, 10) || 0))
      const where = form.querySelector('.ctx-trim-where').value
      const drop = 2 * n
      let out
      if (where === 'b') out = h.slice(drop)
      else { const mid = Math.floor((h.length - drop) / 2); out = h.slice(0, mid).concat(h.slice(mid + drop)) }
      rbPush(id, h, '✂️ before trim')   
      
      const trimmed = norm(out)
      seamL0(own, id, 'trim', { note: 'trimmed ' + n + ' pair(s) from the ' + (where === 'b' ? 'beginning' : 'middle') + '; ' + h.length + ' turns became ' + trimmed.length + ', the dropped ones are above in this record' }, trimmed)
      setHist(trimmed)
      form.remove()
      if (window.pulse) window.pulse('ctx')
      update()   
      if (act) { act.textContent = `✂️ dropped ${n} pair${n > 1 ? 's' : ''}`; setTimeout(() => update(), 1600) }
    }
  }

  
  
  
  
  
  

  async function compactNow(bar, id, act, update, getHist, setHist) {
    const own = !setHist || !!setHist.own   
    getHist = getHist || (() => lsGet(id)); setHist = setHist || (h => lsSet(id, h))
    let h = getHist()
    if (h.length < 6) { ozAlert('not enough to compact yet — keep chatting.'); return }
    
    
    const keep = Math.max(4, 2 * Math.round(h.length * 0.3 / 2))
    const head = h.slice(0, h.length - keep), tail = h.slice(-keep)
    if (!head.length) { ozAlert('not enough to compact yet — keep chatting.'); return }
    const transcript = head.map(m => (m.role === 'user' ? 'User' : 'Assistant') + ': ' + m.content).join('\n')
    const orig = act.textContent; act.textContent = '… folding'; act.disabled = true
    let out = ''
    try {
      
      
      
      
      
      
      const res = window.engineRaw ? await window.engineRaw({ agentId: id, nopace: true,
        extra: 'The system context above is your STANDING chart — persona, notes, files — and it SURVIVES this compaction. The conversation below is about to be REPLACED by what you write, so keep everything that matters and nothing that is already in your chart. Write a tight STORY SO FAR with:\n1) facts, decisions, names, numbers, preferences, open threads;\n2) a USER INTERACTION GUIDE — how this user likes to work, how they talk, and what they expect from you (tone, pace, format, pet peeves), updated from everything below;\nIf the conversation below already begins with an earlier "story so far", MERGE it in — edit and update it with what you have learned since, do not append a second copy.\nThen on a FINAL line beginning exactly with "CHECK:" write ONE short, playful question or inside-joke drawn from THIS conversation — something only the two of you would know — that lets the user confirm the memory landed right. One sentence. No preamble anywhere.',
        messages: [{ role: 'user', content: transcript }] }) : null
      out = (res && res.text || '').trim()
    } catch (_) {}
    act.disabled = false; act.textContent = orig
    if (!out) { ozAlert('compact failed — try again.'); return }
    
    const ci = out.search(/\n?\s*CHECK:/i)
    const summary = (ci >= 0 ? out.slice(0, ci) : out).trim()
    const check = ci >= 0 ? out.slice(ci).replace(/^[\s\S]*?CHECK:\s*/i, '').trim() : ''
    rbPush(id, h, '🪗 before compact')   
    
    
    const fold = { role: 'user', content: '📜 THE STORY SO FAR (folded from ' + head.length + ' earlier turns — the full text is a ⏪ rollback away):\n\n' + summary }
    const verify = '📜 I folded our earlier conversation into the story-so-far at the top of my history — the full text is one ⏪ away in the rollbacks. The recent turns stay as-is.' +
      (check ? '\n\nGut-check that I kept the right thread — ' + check : '\n\nGive it a look and tell me if I dropped anything that mattered.')
    if (window.botSay && bar) window.botSay(bar, verify)   
    
    
    
    const next = norm([fold].concat(tail, { role: 'assistant', content: verify }))   
    seamL0(own, id, 'compact', { note: 'compacted ' + head.length + ' turns into the fold', n: head.length, fold: fold.content, check: check || '' }, next.slice(0, -1), [fold])
    setHist(next)
    if (window.pulse) window.pulse('ctx')   
    update()
  }
})()
