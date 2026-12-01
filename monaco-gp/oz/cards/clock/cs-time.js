


































































































;(function () {
  const host = document.getElementById('time-lists')
  if (!host) return
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); if (v != null) return v } catch (_) {}
                        try { return typeof d === 'string' ? JSON.parse(d) : d } catch (_) { return d } }   
  const S = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (_) {} }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  const el = (t, cls, html) => { const e = document.createElement(t); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e }
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const TUNE = () => { try { return parent.CHIPTUNE || window.CHIPTUNE } catch (_) { return window.CHIPTUNE } }
  const opts = (arr, sel) => arr.map(([v, l]) => `<option value="${v}"${v === sel ? ' selected' : ''}>${l}</option>`).join('')

  let bean = null
  let editingTm = null   
  let editing = null   
  
  const redraw = () => bean && bean.redraw()

  function listRow(text, onDel) {
    const w = el('label', 'wg-cell lane-row', `<span class="lane-txt">${text}</span>`)
    const del = el('button', 'lane-del', 'remove')
    del.addEventListener('click', e => { e.preventDefault(); onDel(); redraw() })
    w.appendChild(del)
    return w
  }
  
  function soundPick(cur, groups) {
    const row = el('div', 'lane-genbar')
    const sel = el('select', 'loc-input lane-sel')
    const G = (TUNE() && TUNE().GROUPS) || {}
    const keep = groups || Object.keys(G)
    sel.innerHTML = keep.map(grp => `<optgroup label="${grp}">${(G[grp] || []).map(([v, l]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${l}</option>`).join('')}</optgroup>`).join('')
    const play = el('button', 'loc-btn', '▶'), stop = el('button', 'loc-btn', '■')
    play.addEventListener('click', e => { e.preventDefault(); const t = TUNE(); if (t) t.play(sel.value, { loop: true }) })
    stop.addEventListener('click', e => { e.preventDefault(); const t = TUNE(); if (t) t.stop() })
    row.append(sel, play, stop)
    return { row, value: () => sel.value }
  }
  const allSounds = () => { const G = (TUNE() && TUNE().GROUPS) || {}; return Object.values(G).flat() }
  
  const lab = (t, bold) => { const s = el('span', 'lane-txt', t); s.style.cssText = 'flex:0 0 auto;color:var(--muted)' + (bold ? ';font-weight:bold' : ''); return s }
  const DISMISS = [['tap', 'one tap'], ['circle', 'circle the light'], ['hold', 'press & hold'], ['tap3', 'tap 3 corners'], ['math', 'solve a sum'], ['clap', 'clap'], ['repeat3', 'repeat 3 words']]
  
  const inlineToggle = (t, checked) => { const l = el('label'); l.style.cssText = 'display:inline-flex;align-items:center;gap:6px;flex:0 0 auto;color:var(--muted);font-weight:bold'; l.innerHTML = `<input type="checkbox" class="wg-check"${checked ? ' checked' : ''}> ${t}`; return l }
  
  
  const iconToggle = (svg, checked, title) => { const l = el('label'); l.title = title || ''; l.style.cssText = 'display:inline-flex;align-items:center;gap:5px;flex:0 0 auto;cursor:pointer'; l.innerHTML = `<input type="checkbox" class="wg-check"${checked ? ' checked' : ''}>${svg}`; return l }
  
  
  
  const SWELL_SVG = `<svg class="sw-ico" viewBox="0 0 28 18" aria-hidden="true" fill="none" stroke-linecap="round" style="height:1.5em;width:auto;vertical-align:middle"><circle cx="1.5" cy="9" r="1.2" fill="#7e57c2"/><path d="M3.51 6.77 A3 3 0 0 1 3.51 11.23" stroke="#b39ddb" stroke-width="1.3"/><circle cx="10.5" cy="9" r="1.2" fill="#7e57c2"/><path d="M12.51 6.77 A3 3 0 0 1 12.51 11.23" stroke="#b39ddb" stroke-width="1.3"/><path d="M13.85 5.28 A5 5 0 0 1 13.85 12.72" stroke="#9575cd" stroke-width="1.4"/><circle cx="19.5" cy="9" r="1.2" fill="#7e57c2"/><path d="M21.51 6.77 A3 3 0 0 1 21.51 11.23" stroke="#b39ddb" stroke-width="1.3"/><path d="M22.85 5.28 A5 5 0 0 1 22.85 12.72" stroke="#9575cd" stroke-width="1.4"/><path d="M24.18 3.80 A7 7 0 0 1 24.18 14.20" stroke="#7e57c2" stroke-width="1.5"/></svg>`

  
  
  
  
  
  
  
  function toggleDrop(options, cur, ordered, noun, onPick, onChange) {
    const wrap = el('div'); wrap.style.cssText = 'flex:0 1 9.5em;min-width:7em;position:relative'
    const chosen = [...(cur || [])]
    const btn = el('button', 'loc-input lane-sel'); btn.style.cssText = 'width:100%;text-align:left;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px'
    
    
    
    const panel = el('div'); panel.style.cssText = 'display:none;position:absolute;left:0;top:100%;z-index:50;margin-top:4px;min-width:100%;width:15em;border-radius:8px;padding:4px;max-height:16em;overflow:auto;background:var(--card);color:var(--text);box-shadow:0 8px 24px rgba(0,0,0,.4)'
    const labelOf = v => (options.find(o => o[0] === v) || [v, v])[1]
    const paintBtn = () => { btn.innerHTML = ''; const s = el('span'); s.style.cssText = 'flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'; s.textContent = !chosen.length ? 'pick…' : chosen.length === 1 ? labelOf(chosen[0]) : `${chosen.length} ${noun}s`; const car = el('span'); car.textContent = '▾'; car.style.cssText = 'flex:0 0 auto;color:var(--muted)'; btn.append(s, car) }
    const paintPanel = () => {
      panel.innerHTML = ''
      options.forEach(([v, l]) => {
        const i = chosen.indexOf(v)
        const row = el('div'); row.style.cssText = 'display:flex;align-items:center;gap:8px;padding:6px 8px;cursor:pointer;border-radius:6px;color:var(--text)' + (i >= 0 ? ';background:rgba(120,90,200,.18);font-weight:bold' : '')
        const mk = el('span'); mk.style.cssText = 'width:1.5em;font-weight:bold;color:' + (i >= 0 ? 'var(--text)' : 'var(--muted)'); mk.textContent = ordered ? (i >= 0 ? (i + 1) + '.' : '○') : (i >= 0 ? '✓' : '○')
        const tx = el('span'); tx.textContent = l; row.append(mk, tx)
        row.addEventListener('click', e => { e.stopPropagation(); const j = chosen.indexOf(v); if (j >= 0) chosen.splice(j, 1); else { chosen.push(v); if (onPick) onPick(v) } paintBtn(); paintPanel(); if (onChange) onChange(chosen.slice()) })
        panel.appendChild(row)
      })
    }
    btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); const open = panel.style.display !== 'none'; document.querySelectorAll('.td-open').forEach(p => { p.style.display = 'none'; p.classList.remove('td-open') }); if (!open) { paintPanel(); panel.style.display = 'block'; panel.classList.add('td-open') } })
    document.addEventListener('click', () => { panel.style.display = 'none'; panel.classList.remove('td-open') })
    paintBtn(); wrap.append(btn, panel)
    return { wrap, value: () => chosen.slice() }
  }

  
  function drawAlarm() {
    const g = el('div'); const E = editing || {}; g.dataset.tool = 'alarm'
    const repeatOn = editing ? (E.repeat || (E.days && E.days.length > 0)) : false
    g.appendChild(el('div', 'lane-group', editing ? 'EDITING ALARM' : 'ALARMS'))
    
    
    
    
    const draft = J('clock-alarm-draft', 'null')
    if (draft && !editing) {
      const dv = el('div', 'tt-alarm-draft')
      const when = draft.repeat ? ((draft.days && draft.days.length) ? draft.days.map(d => DAYS[d]).join('·') : 'daily') : (draft.date || 'next ' + (draft.time || '07:00'))
      const snds = Array.isArray(draft.sound) ? draft.sound.join('→') : (draft.sound || 'tone432')
      dv.appendChild(el('div', 'tt-draft-head', '⏳ the traveler drafted an alarm — check it, then save'))
      dv.appendChild(el('div', 'tt-draft-body', `<b>${draft.time || '07:00'}</b> · ${when}${draft.label ? ' — ' + draft.label : ''} · ${snds}`))
      const row = el('div', 'lane-genbar')
      const save = el('button', 'loc-btn', '✓ save & arm')
      const disc = el('button', 'loc-btn', '✕ discard')
      save.addEventListener('click', e => {
        e.preventDefault()
        const base = { label: '', time: '07:00', repeat: false, date: '', days: [], start: '', end: '', sound: ['tone432'], ramp: true, plays: 'repeat', dismiss: ['circle'], voice: 'none', snoozeMin: 9, snoozeMax: 3 }
        const list = J('clock-alarms', '[]'); list.push(Object.assign(base, draft, { id: uid(), on: true }))
        S('clock-alarms', list); localStorage.removeItem('clock-alarm-draft'); redraw()
      })
      disc.addEventListener('click', e => { e.preventDefault(); localStorage.removeItem('clock-alarm-draft'); redraw() })
      row.append(save, disc); dv.appendChild(row); g.appendChild(dv)
    }
    const bar = el('div', 'lane-genbar')
    const label = el('input', 'loc-input'); label.placeholder = 'label (optional)'; label.value = E.label || ''
    const date = el('input', 'loc-input'); date.type = 'date'; date.style.flex = '0 0 auto'; date.value = (repeatOn ? (E.start ? '' : E.date) : E.date) || ''
    const time = el('input', 'loc-input'); time.type = 'time'; time.style.flex = '0 0 auto'; time.value = E.time || '07:00'
    const add = el('button', 'loc-btn', editing ? 'save changes' : 'add alarm')
    
    
    bar.append(label, date, time)
    g.appendChild(bar)
    
    const repRow = el('div', 'lane-genbar'); const rep = inlineToggle('repeat on set days', repeatOn); repRow.appendChild(rep)
    repRow.appendChild(add)   
    if (editing) { const cancel = el('button', 'loc-btn', 'cancel'); cancel.addEventListener('click', e => { e.preventDefault(); editing = null; redraw() }); repRow.appendChild(cancel) }
    
    
    const repBox = el('div'); repBox.style.display = repeatOn ? '' : 'none'
    const dayRow = el('div', 'lane-chips'); const daySel = new Set(repeatOn ? (E.days || []) : [])
    DAYS.forEach((d, i) => { const c = el('button', 'lane-chip' + (daySel.has(i) ? ' on' : ''), d); c.addEventListener('click', () => { daySel.has(i) ? daySel.delete(i) : daySel.add(i); c.className = 'lane-chip' + (daySel.has(i) ? ' on' : '') }); dayRow.appendChild(c) })
    const span = el('div', 'lane-genbar')
    const start = el('input', 'loc-input'); start.type = 'date'; start.style.flex = '1'; start.value = E.start || ''
    const end = el('input', 'loc-input'); end.type = 'date'; end.style.flex = '1'; end.value = E.end || ''
    span.append(lab('from', 1), start, lab('to', 1), end); repBox.append(dayRow, span)
    rep.querySelector('input').addEventListener('change', e => repBox.style.display = e.target.checked ? '' : 'none')
    
    
    
    
    const snd = toggleDrop(allSounds(), Array.isArray(E.sound) ? E.sound : (E.sound ? [E.sound] : ['tone432']), true, 'sound')
    
    const pp = el('button', 'loc-btn', '▶ play'); let pePlaying = false
    pp.addEventListener('click', e => { e.preventDefault(); const t = TUNE(); if (!t) return; if (pePlaying) { t.stop(); pp.textContent = '▶ play'; pePlaying = false; return } t.stop(); const v = snd.value(); t.play(v[v.length - 1] || 'tone432', { loop: true }); pp.textContent = '■ stop'; pePlaying = true })
    const plays = el('select', 'loc-input lane-sel'); plays.innerHTML = opts([['once', 'plays once'], ['repeat', 'till dismissed']], E.plays || 'repeat')
    const voice = el('select', 'loc-input lane-sel'); voice.innerHTML = opts([['none', 'voice off'], ['off', 'say "off"'], ['snooze', 'say "snooze"']], E.voice || 'none')
    const ramp = iconToggle(SWELL_SVG, E.ramp !== false, 'volume swell — starts soft, rises')
    const snze0 = editing ? (E.snoozeMax > 0) : true
    const snzOn = inlineToggle('snooze', snze0)
    const snzMin = el('input', 'loc-input'); snzMin.type = 'number'; snzMin.value = E.snoozeMin || 9; snzMin.min = '1'; snzMin.style.flex = '0 0 3em'; snzMin.title = 'minutes per snooze'
    const snzMax = el('input', 'loc-input'); snzMax.type = 'number'; snzMax.value = E.snoozeMax || 3; snzMax.min = '1'; snzMax.style.flex = '0 0 3em'; snzMax.title = 'snoozes before it makes you dismiss'
    
    
    
    
    const minLab = lab('min', 1), timesLab = lab('times then', 1), dismLead = lab('dismiss', 1)
    const snzEls = [snzMin, minLab, snzMax, timesLab]   
    const setSnz = on => { snzEls.forEach(x => x.style.display = on ? '' : 'none'); dismLead.style.display = on ? 'none' : '' }
    snzOn.querySelector('input').addEventListener('change', e => setSnz(e.target.checked))
    const dismiss = toggleDrop(DISMISS, Array.isArray(E.dismiss) ? E.dismiss : (E.dismiss ? [E.dismiss] : ['circle']), true, 'puzzle')
    snd.wrap.style.flex = '0 1 11em'; snd.wrap.style.minWidth = '9em'
    dismiss.wrap.style.flex = '0 1 11em'; dismiss.wrap.style.minWidth = '9em'
    
    
    const ctl = el('div'); ctl.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px'
    bar.append(snd.wrap, pp)   
    ctl.append(plays, voice, ramp, snzOn, snzMin, minLab, snzMax, timesLab, dismLead, dismiss.wrap)
    setSnz(snze0); g.appendChild(ctl)
    g.append(repRow, repBox)   
    add.addEventListener('click', () => {
      if (!time.value) return
      const repeat = rep.querySelector('input').checked
      let oneDate = date.value || ''
      if (!repeat && !oneDate) { const now = new Date(); const [h, m] = time.value.split(':').map(Number); const d = new Date(now); d.setHours(h, m, 0, 0); if (d <= now) d.setDate(d.getDate() + 1); oneDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
      const snds = snd.value(); const dis = dismiss.value(); const snze = snzOn.querySelector('input').checked
      const rec = { id: editing ? editing.id : uid(), label: label.value.trim(), date: repeat ? (date.value || '') : oneDate, time: time.value, repeat,
        days: repeat ? [...daySel] : [], start: repeat ? (start.value || '') : '', end: repeat ? (end.value || '') : '',
        sound: snds.length ? snds : ['tone432'], ramp: ramp.querySelector('input').checked,
        plays: plays.value, dismiss: dis.length ? dis : ['circle'], voice: voice.value,
        snoozeMin: Math.max(1, +snzMin.value || 9), snoozeMax: snze ? Math.max(1, +snzMax.value || 3) : 0, on: true }
      
      let list = J('clock-alarms', '[]')
      if (editing) list = list.map(x => x.id === editing.id ? rec : x); else list.push(rec)
      editing = null; S('clock-alarms', list); redraw()
    })
    
    J('clock-alarms', '[]').forEach(a => {
      const when = a.date ? a.date : (a.days && a.days.length ? a.days.map(d => DAYS[d]).join('·') : 'daily')
      const snds = Array.isArray(a.sound) ? a.sound.join('→') : a.sound
      const dis = Array.isArray(a.dismiss) ? a.dismiss.join('+') : a.dismiss
      const tail = `${a.plays === 'once' ? ' · once' : ''} · ${snds} · ${dis}${a.snoozeMax ? ` · snz ${a.snoozeMin}×${a.snoozeMax}` : ' · no-snz'}`
      const w = el('label', 'wg-cell lane-row' + (editing && editing.id === a.id ? ' lane-editing' : ''), `<span class="lane-txt">${a.on === false ? '<span style="opacity:.5">off · </span>' : ''}<b>${a.time}</b> · ${when}${a.label ? ' — ' + a.label : ''}${tail}</span>`)
      const ed = el('button', 'lane-del', 'edit'); ed.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); editing = a; redraw() })
      const del = el('button', 'lane-del', 'remove'); del.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); S('clock-alarms', J('clock-alarms', '[]').filter(x => x.id !== a.id)); redraw() })
      w.append(ed, del); g.appendChild(w)
    })
    return g
  }

  
  
  const CD_UNITS = ['years', 'months', 'weeks', 'days', 'hours', 'minutes', 'seconds']
  function drawCountdown() {
    const g = el('div')
    g.dataset.tool = 'countdown'; g.appendChild(el('div', 'lane-group', 'COUNTDOWNS'))
    
    ;(function () {
      const draft = J('clock-countdown-draft', 'null'); if (!draft) return
      const dv = el('div', 'tt-alarm-draft')
      dv.appendChild(el('div', 'tt-draft-head', '⏳ the traveler drafted a countdown — check it, then save'))
      dv.appendChild(el('div', 'tt-draft-body', `<b>${draft.target}${draft.time && draft.time !== '00:00' ? ' ' + draft.time : ''}</b>${draft.label ? ' — ' + draft.label : ''}`))
      const row = el('div', 'lane-genbar')
      const save = el('button', 'loc-btn', '✓ save'); const disc = el('button', 'loc-btn', '✕ discard')
      save.addEventListener('click', e => { e.preventDefault(); const l = J('clock-countdowns', '[]'); l.push({ id: uid(), label: draft.label || '', target: draft.target, time: draft.time || '00:00', units: draft.units || [] }); S('clock-countdowns', l); localStorage.removeItem('clock-countdown-draft'); redraw() })
      disc.addEventListener('click', e => { e.preventDefault(); localStorage.removeItem('clock-countdown-draft'); redraw() })
      row.append(save, disc); dv.appendChild(row); g.appendChild(dv)
    })()
    const bar = el('div', 'lane-genbar')
    const label = el('input', 'loc-input'); label.placeholder = 'what you\'re counting to'
    const date = el('input', 'loc-input'); date.type = 'date'; date.style.flex = '0 0 auto'
    const time = el('input', 'loc-input'); time.type = 'time'; time.style.flex = '0 0 auto'; time.value = '00:00'
    const add = el('button', 'loc-btn', 'add countdown')
    
    
    const uSel = toggleDrop(CD_UNITS.map(u => [u, u]), ['days'], false, 'unit')
    bar.append(label, date, time, lab('show it in', 1), uSel.wrap, add); g.appendChild(bar)
    add.addEventListener('click', () => { if (!date.value) return; const l = J('clock-countdowns', '[]'); l.push({ id: uid(), label: label.value.trim(), target: date.value, time: time.value || '00:00', units: uSel.value() }); S('clock-countdowns', l); redraw() })
    J('clock-countdowns', '[]').forEach(c => g.appendChild(listRow(`<b>${c.target}${c.time && c.time !== '00:00' ? ' ' + c.time : ''}</b> · ${(c.units && c.units.length ? c.units.join('·') : c.unit || 'auto')}${c.label ? ' — ' + c.label : ''}`, () => S('clock-countdowns', J('clock-countdowns', '[]').filter(x => x.id !== c.id)))))
    return g
  }

  
  
  
  
  function drawTimer() {
    const g = el('div')
    
    
    
    const head = el('div', 'lane-genbar'); head.style.margin = '0'
    g.dataset.tool = 'timer'; head.appendChild(el('div', 'lane-group', 'TIMERS'))
    
    ;(function () {
      const draft = J('clock-timer-draft', 'null'); if (!draft || !Array.isArray(draft.seq)) return
      const dv = el('div', 'tt-alarm-draft')
      dv.appendChild(el('div', 'tt-draft-head', '⏳ the traveler drafted a timer — check it, then save'))
      const secs = draft.seq.reduce((a, p) => a + (+p.d || 0), 0)
      dv.appendChild(el('div', 'tt-draft-body', `<b>${draft.label || 'timer'}</b> · ${draft.seq.length} phase${draft.seq.length === 1 ? '' : 's'} · ${Math.round(secs / 60 * 10) / 10} min total`))
      const row = el('div', 'lane-genbar')
      const save = el('button', 'loc-btn', '✓ save'); const disc = el('button', 'loc-btn', '✕ discard')
      save.addEventListener('click', e => { e.preventDefault(); const l = J('clock-timers', '[]'); l.push({ id: uid(), label: draft.label || '', seq: draft.seq, unit: draft.unit || 'sec', loop: !!draft.loop, shuffle: !!draft.shuffle, tone: draft.tone || 'chime' }); S('clock-timers', l); localStorage.removeItem('clock-timer-draft'); redraw() })
      disc.addEventListener('click', e => { e.preventDefault(); localStorage.removeItem('clock-timer-draft'); redraw() })
      row.append(save, disc); dv.appendChild(row); head.appendChild(dv)
    })()
    const tname = el('input', 'loc-input'); tname.placeholder = 'name this circuit'
    tname.style.cssText = 'flex:1 1 12em;display:none'
    head.appendChild(tname); g.appendChild(head)
    const syncName = () => { tname.style.display = phases.querySelectorAll('.tm-phase').length > 1 ? '' : 'none' }
    if (editingTm && editingTm.label) tname.value = editingTm.label
    const G = (TUNE() && TUNE().GROUPS) || {}
    const soundOpts = cur => ['alerts', 'holds'].map(grp => `<optgroup label="${grp}">${(G[grp] || []).map(([v, l]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${l}</option>`).join('')}</optgroup>`).join('')
    const phases = el('div')
    let curPP = null   
    
    const addRow = (P = {}) => {
      const row = el('div', 'lane-genbar tm-phase'); row.style.gap = '6px'
      const plus = el('button', 'loc-btn', '＋'); plus.title = 'add another phase — build a circuit'; plus.style.flex = '0 0 auto'; plus.addEventListener('click', e => { e.preventDefault(); addRow() })
      const name = el('input', 'loc-input'); name.placeholder = 'phase (optional)'; name.value = P.n || ''; name.style.flex = '1 1 7em'
      const num = el('input', 'loc-input'); num.type = 'number'; num.min = '1'; num.placeholder = 'time'; num.value = P.d || ''; num.style.flex = '0 0 4.5em'
      const unit = el('select', 'loc-input lane-sel'); unit.innerHTML = opts([['sec', 'sec'], ['min', 'min']], P.unit || 'sec'); unit.style.flex = '0 0 auto'
      
      
      const snd = toggleDrop(allSounds(), Array.isArray(P.tone) ? P.tone : (P.tone ? [P.tone] : ['beeps']), true, 'sound')
      snd.wrap.style.flex = '0 1 8.5em'; snd.wrap.style.minWidth = '7em'
      
      const pp = el('button', 'loc-btn', '▶'); pp.style.flex = '0 0 auto'; pp.title = 'preview this sound'
      const stopPP = () => { const t = TUNE(); if (t) t.stop(); pp.textContent = '▶'; if (curPP === pp) curPP = null }
      pp.addEventListener('click', e => {
        e.preventDefault(); const t = TUNE(); if (!t) return
        if (curPP === pp) { stopPP(); return }
        if (curPP) { curPP.textContent = '▶' }
        t.stop(); const v = snd.value(); t.play(v[v.length - 1] || 'beeps', { loop: true }); pp.textContent = '■'; curPP = pp
      })
      
      
      const first = phases.querySelectorAll('.tm-phase').length === 0
      let tail
      if (first) { tail = el('button', 'loc-btn', editingTm ? 'save timer' : 'add timer'); tail.addEventListener('click', e => { e.preventDefault(); commit() }) }
      else { tail = el('button', 'lane-del', 'remove'); tail.addEventListener('click', e => { e.preventDefault(); stopPP(); row.remove(); syncName() }) }
      const plays = el('select', 'loc-input lane-sel'); plays.style.flex = '0 0 auto'
      plays.innerHTML = opts([['once', 'plays once'], ['repeat', 'till dismissed']], P.plays || 'once')
      row.append(plus, name, num, unit, snd.wrap, pp, plays, tail)
      row._val = () => ({ n: name.value.trim(), d: parseInt(num.value, 10) || 0, unit: unit.value, tone: snd.value(), plays: plays.value })
      phases.appendChild(row); try { syncName() } catch (_) {} ; return row
    }
    if (editingTm && (editingTm.seq || []).length) editingTm.seq.forEach(p => addRow(p)); else addRow()
    g.appendChild(phases)
    
    const foot = el('div', 'lane-genbar')
    const curMode = editingTm ? (editingTm.shuffle ? 'shuffle' : editingTm.loop ? 'repeat' : 'single') : 'single'
    const mode = el('select', 'loc-input lane-sel'); mode.innerHTML = opts([['repeat', 'repeat'], ['shuffle', 'shuffle'], ['single', 'single']], curMode); mode.style.flex = '0 0 auto'
    
    const disp = el('select', 'loc-input lane-sel')
    disp.innerHTML = opts([['current', 'current'], ['next', 'current and next'], ['all', 'all']], J('clock-tm-disp', '"next"'))
    disp.addEventListener('change', () => S('clock-tm-disp', disp.value))
    foot.append(lab('run', 1), mode, lab('show', 1), disp)
    if (editingTm) { const cx = el('button', 'lane-del', 'cancel edit'); cx.addEventListener('click', e => { e.preventDefault(); editingTm = null; redraw() }); foot.appendChild(cx) }
    g.appendChild(foot)
    function commit() {
      const seq = [...phases.querySelectorAll('.tm-phase')].map(r => r._val()).filter(p => p.d > 0)
      if (!seq.length) return
      const m = mode.value
      const label = seq.length > 1 ? tname.value.trim() : (seq[0].n || '')
      const rec = { id: editingTm ? editingTm.id : uid(), label, seq, loop: m !== 'single', shuffle: m === 'shuffle' }
      
      
      let list = J('clock-timers', '[]')
      if (editingTm) list = list.map(x => x.id === editingTm.id ? rec : x); else list.push(rec)
      editingTm = null; S('clock-timers', list); redraw()
    }
    J('clock-timers', '[]').forEach(t => {
      const show = (t.seq || []).map(p => (p.n ? p.n + ':' : '') + p.d + (p.unit === 'min' ? 'm' : (p.unit === 'sec' ? 's' : (t.unit === 'min' ? 'm' : 's')))).join(' · ')
      const modeTxt = t.shuffle ? ' · shuffle' : t.loop ? ' · repeat' : ''
      const w = el('label', 'wg-cell lane-row' + (editingTm && editingTm.id === t.id ? ' lane-editing' : ''),
        `<span class="lane-txt">${t.label ? '<b>' + t.label + '</b> — ' : ''}${show}${modeTxt}</span>`)
      const ed = el('button', 'lane-del', 'edit'); ed.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); editingTm = t; redraw() })
      const del = el('button', 'lane-del', 'remove'); del.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); S('clock-timers', J('clock-timers', '[]').filter(x => x.id !== t.id)); if (editingTm && editingTm.id === t.id) editingTm = null; redraw() })
      w.append(ed, del); g.appendChild(w)
    })
    return g
  }

  
  
  
  
  
  
  
  function swRow(title, note) { const r = el('div'); r.appendChild(lab(title, 1)); if (note) { const n = el('div', 'loc-status', note); n.style.margin = '2px 0 6px'; r.appendChild(n) } return r }
  
  function pickStrip(key, def, opts) {
    const row = el('div', 'lane-genbar')
    const cur = () => { try { return JSON.parse(localStorage.getItem(key)) || def } catch (_) { return def } }
    opts.forEach(([v, l]) => {
      const b = el('button', 'loc-btn', l)
      const paint = () => b.style.opacity = cur() === v ? '1' : '.45'
      b.addEventListener('click', e => { e.preventDefault(); S(key, v); row.querySelectorAll('button').forEach(x => x._paint && x._paint()) })
      b._paint = paint; paint(); row.appendChild(b)
    })
    return row
  }
  
  function flagStrip(key, def, opts) {
    const row = el('div', 'lane-genbar')
    const cur = () => { try { const v = JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v : def } catch (_) { return def } }
    opts.forEach(([v, l]) => {
      const b = el('button', 'loc-btn', l)
      const paint = () => b.style.opacity = cur().includes(v) ? '1' : '.45'
      b.addEventListener('click', e => {
        e.preventDefault()
        const c = cur(); S(key, c.includes(v) ? c.filter(x => x !== v) : c.concat(v))
        row.querySelectorAll('button').forEach(x => x._paint && x._paint())
      })
      b._paint = paint; paint(); row.appendChild(b)
    })
    return row
  }
  function drawStopwatch() {
    const g = el('div')
    g.dataset.tool = 'stopwatch'; g.appendChild(el('div', 'lane-group', 'STOPWATCH'))
    g.appendChild(el('div', 'loc-status', 'tap the stopwatch on the time-tools bar to open its card.'))

    
    
    const on = J('clock-sw-laps', 'true') !== false
    const mbtn2 = () => {
      const b = el('button', 'loc-btn', on ? 'laps ON' : 'laps OFF')
      b.style.opacity = on ? '1' : '.45'
      b.addEventListener('click', e => { e.preventDefault(); S('clock-sw-laps', !on); redraw() })
      return b
    }
    if (!on) {
      const mrow = el('div', 'lane-genbar'); mrow.append(mbtn2()); g.appendChild(mrow)
      g.appendChild(el('div', 'loc-status', 'a plain big stopwatch — start, stop, clear. nothing else on screen.'))
      return g
    }

    
    
    const bar = el('div', 'lane-genbar')
    bar.append(mbtn2())
    
    bar.append(lab('big number', 1))
    const bigSel = el('select', 'loc-input lane-sel')
    bigSel.innerHTML = opts([['total', 'total time'], ['lap', 'this lap'], ['both', 'both']], J('clock-sw-main', '"total"'))
    bigSel.addEventListener('change', () => S('clock-sw-main', bigSel.value))
    bar.appendChild(bigSel)

    
    bar.append(lab('show', 1))
    const showSel = toggleDrop([['laps', 'lap list'], ['fastest', 'fastest'], ['average', 'average'], ['count', 'lap counter']],
      J('clock-sw-show', '["laps","fastest","average","count"]'), false, 'stat', null, v => { S('clock-sw-show', v); redraw() })
    bar.appendChild(showSel.wrap)
    
    if (J('clock-sw-show', '["laps","fastest","average","count"]').includes('laps')) {
      bar.append(lab('each lap', 1))
      const colSel = toggleDrop([['split', 'split'], ['vsavg', '± average'], ['vsbest', '± fastest']],
        J('clock-sw-lapcols', '["split","vsavg"]'), false, 'column', null, v => S('clock-sw-lapcols', v))
      bar.appendChild(colSel.wrap)
    }
    g.appendChild(bar)
    return g
  }

  const draw = id => ({ alarm: drawAlarm, countdown: drawCountdown, timer: drawTimer, stopwatch: drawStopwatch })[id]()
  
  
  
  const cycle = el('label'); cycle.style.cssText = 'font-size:var(--fs-ui);color:var(--muted);margin-left:auto;display:inline-flex;align-items:center;gap:6px'
  cycle.innerHTML = 'every <select class="loc-input lane-sel tt-every" style="flex:0 0 auto">' +
    [[8, '8s'], [12, '12s'], [20, '20s'], [30, '30s'], [60, '1m'], [120, '2m'], [300, '5m']]
      .map(([v, l]) => `<option value="${v}"${v === J('clock-time-every', '8') ? ' selected' : ''}>${l}</option>`).join('') + '</select>'
  cycle.querySelector('select').addEventListener('change', e => S('clock-time-every', parseInt(e.target.value, 10) || 8))

  bean = window.csChipGroups({
    extra: cycle,
    host,
    chips: [{ id: 'alarm', label: 'alarm' }, { id: 'countdown', label: 'countdown' }, { id: 'timer', label: 'timer' }, { id: 'stopwatch', label: 'stopwatch' }],
    key: 'clock-time-on', draw,
  })

  
  
  
  try {
    const focus = localStorage.getItem('clock-settings-focus')
    if (focus) {
      localStorage.removeItem('clock-settings-focus')
      setTimeout(() => {
        const g = document.querySelector(`[data-tool="${focus}"]`)
        if (!g) return
        g.scrollIntoView({ block: 'center', behavior: 'smooth' })
        g.classList.add('tt-landed')
        setTimeout(() => g.classList.remove('tt-landed'), 1600)
      }, 120)
    }
  } catch (_) {}
})()
