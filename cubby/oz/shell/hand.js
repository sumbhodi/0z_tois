



















;(function () {
  'use strict'
  const node = h => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstElementChild }   
  const OZ_HAND = {}
  const handWho = id => (typeof HAND_WHO !== 'undefined' && HAND_WHO[id]) || (() => { const a = ((window.REG && window.REG.agents) || []).find(x => x && x.id === id); return a ? { name: a.label || a.id, icon: a.img || '' } : null })()
  const HAND_PACE = { fast: { move: 140, beat: 90 }, normal: { move: 380, beat: 260 }, slow: { move: 900, beat: 900 } }
  const HAND_WHO = { claude: { name: 'Claude', icon: 'cards/monaco/assets/hand-claude.png' }, squiggy: { name: 'Squiggy', icon: 'cards/monaco/assets/squiggy-buff.png' } }
  const HAND = { mode: 'off', who: 'claude', pace: 'fast', stopped: false, step: 0 }
  function handSleep(ms) { return new Promise(r => setTimeout(r, ms)) }
  
  
  
  function handGet(target) { const el = typeof target === 'function' ? target() : target; if (!el || !el.isConnected) throw new Error('the control is not on screen any more'); return el }
  function handEl(id, html) { let e = document.getElementById(id); if (!e) { e = node(html); document.body.appendChild(e) } return e }
  function handCursor() {
    const who = handWho(HAND.who) || HAND_WHO.claude
    const c = handEl('mc-hand-cursor', '<div id="mc-hand-cursor" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30"><path d="M3 2 L3 20 L8 15 L11 22 L14 21 L11 14 L18 14 Z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg><img alt=""><b class="mc-hand-btn"></b></div>')
    c.querySelector('img').src = who.icon
    return c
  }
  function handBar() {
    const who = handWho(HAND.who) || HAND_WHO.claude
    const b = handEl('mc-hand-bar', '<div id="mc-hand-bar" role="status" aria-live="polite"><img alt=""><span class="mc-hand-say"></span><select class="mc-hand-pace" aria-label="speed"><option value="fast">fast</option><option value="normal">normal</option><option value="slow">slow</option></select><button type="button" class="mc-hand-stop">■ stop (Esc)</button></div>')
    if (!b._wired) {
      b._wired = true
      b.querySelector('.mc-hand-pace').addEventListener('change', e => { HAND.pace = e.target.value })
      b.querySelector('.mc-hand-stop').addEventListener('click', () => handStop('■ stop'))
    }
    b.querySelector('img').src = who.icon
    b.querySelector('.mc-hand-pace').value = HAND.pace
    b.classList.toggle('show', HAND.mode === 'show')
    b.hidden = HAND.mode === 'off'
    return b
  }
  function handSay(t) { const b = handBar(); b.querySelector('.mc-hand-say').textContent = t }
  
  function handLight(target, kind, label) {
    handUnlight()
    const box = handEl('mc-hand-light', '<div id="mc-hand-light" aria-hidden="true"><b></b></div>')
    box.className = kind
    box.querySelector('b').textContent = label || ''
    const place = () => { try { const el = typeof target === 'function' ? target() : target; if (!el || !el.isConnected) return; const r = el.getBoundingClientRect(); box.style.left = (r.left - 5) + 'px'; box.style.top = (r.top - 5) + 'px'; box.style.width = (r.width + 10) + 'px'; box.style.height = (r.height + 10) + 'px'; box.classList.toggle('up', r.bottom > innerHeight - 90) } catch (_) {} }
    place(); box._t = setInterval(place, 150); box.hidden = false
  }
  function handUnlight() { const box = document.getElementById('mc-hand-light'); if (box) { clearInterval(box._t); box.hidden = true } }
  async function handMove(target, button) {
    const c = handCursor(), p = HAND_PACE[HAND.pace] || HAND_PACE.fast, el = handGet(target)
    try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }) } catch (_) {}
    const r = el.getBoundingClientRect()
    c.style.transitionDuration = p.move + 'ms'
    c.hidden = false
    c.style.left = Math.round(r.left + Math.min(r.width / 2, 40)) + 'px'; c.style.top = Math.round(r.top + r.height / 2) + 'px'
    c.querySelector('.mc-hand-btn').textContent = button === 'right' ? 'R' : button === 'key' ? '⌨' : 'L'
    c.classList.toggle('right', button === 'right')
    await handSleep(p.move + 30)
  }
  async function handRipple(button) {
    const c = handCursor(); c.classList.remove('press'); void c.offsetWidth; c.classList.add('press', button === 'right' ? 'press-right' : 'press-left')
    await handSleep(Math.max(60, (HAND_PACE[HAND.pace] || HAND_PACE.fast).beat))
    c.classList.remove('press', 'press-right', 'press-left')
  }
  
  
  
  
  
  function handCheck() { if (HAND.stopped && HAND.mode !== 'off') throw new Error('stopped by your hand') }
  
  function handGuard(e) {
    if (!e.isTrusted || HAND.mode !== 'watch') return
    if (e.target && e.target.closest && e.target.closest('#mc-hand-bar')) return
    
    
    if (HAND._handoffEl && e.target && (HAND._handoffEl === e.target || HAND._handoffEl.contains(e.target))) return
    if (e.type === 'keydown' && /^(Shift|Meta|Control|Alt)$/.test(e.key)) return
    handStop(e.type === 'keydown' && e.key === 'Escape' ? 'Esc' : 'your hand moved')
  }
  function handStop(why) {
    if (HAND.mode === 'off') return
    HAND.stopped = true; handUnlight(); const c = document.getElementById('mc-hand-cursor'); if (c) c.hidden = true
    handSay('stopped (' + why + '): it is all yours')
    if (HAND._stopWait) { try { HAND._stopWait() } catch (_) {} }
  }
  function handEsc(e) { if (e.key === 'Escape' && e.isTrusted && HAND.mode !== 'off') handStop('Esc') }
  
  async function handCopy(text) {
    try { await navigator.clipboard.writeText(text); return true } catch (_) {}
    try { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok } catch (_) { return false }
  }
  
  function handWaitFor(target, types, test) {
    if (HAND.stopped) return Promise.reject(new Error('stopped by your hand'))   
    return new Promise((res, rej) => {
      const on = e => { const el = typeof target === 'function' ? target() : target; if (!e.isTrusted || !el || !(el === e.target || el.contains(e.target))) return; if (test && !test(e)) return; done(); setTimeout(res, 0) }
      const done = () => { types.forEach(t => document.removeEventListener(t, on, true)); HAND._stopWait = null }
      types.forEach(t => document.addEventListener(t, on, true))
      HAND._stopWait = () => { done(); rej(new Error('stopped by your hand')) }
    })
  }
  
  async function handClick(target, o) {
    o = o || {}; const button = o.button === 'right' ? 'right' : 'left'
    handCheck(); HAND.step++
    const fire = () => { const el = handGet(target); if (button === 'right') { const r = el.getBoundingClientRect(); el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 14, clientY: r.top + 8, button: 2 })) } else el.click() }
    if (HAND.mode === 'off') { fire(); return }
    const what = (button === 'right' ? 'right click' : 'click') + (o.note ? ': ' + o.note : '')
    if (HAND.mode === 'watch') {
      handSay((handWho(HAND.who) || HAND_WHO.claude).name + ' · step ' + HAND.step + ' · ' + what)
      handLight(target, 'bot', button === 'right' ? '◉◉ right click' : '◉ click')
      await handMove(target, button); handCheck()
      if (window.MC_SELFTEST_AUTO && HAND.step <= 5 && OZ_HAND.snap) await OZ_HAND.snap('hand-watch-' + HAND.step)   
      await handRipple(button); handCheck()
      fire(); handUnlight()
      return
    }
    handSay('your turn · step ' + HAND.step + ' · ' + what)   
    handLight(target, 'you', button === 'right' ? 'RIGHT click here' : 'click here')
    try { handGet(target).scrollIntoView({ block: 'nearest' }) } catch (_) {}
    if (window.MC_SELFTEST_AUTO) { if (OZ_HAND.snap) await OZ_HAND.snap('hand-show-' + HAND.step); handStop('the self-test has no hand to press green') }   
    handCheck(); await handWaitFor(target, [button === 'right' ? 'contextmenu' : 'click']); handUnlight()
  }
  async function handType(target, text, o) {
    o = o || {}; text = String(text); handCheck(); HAND.step++
    const el = handGet(target)
    const set = v => { const isSel = el.tagName === 'SELECT'; el.value = v; el.dispatchEvent(new Event(isSel ? 'change' : 'input', { bubbles: true })); if (isSel) el.dispatchEvent(new Event('input', { bubbles: true })) }
    const isSel = el.tagName === 'SELECT'
    if (HAND.mode === 'off') { set(text); return }
    if (HAND.mode === 'watch') {
      handSay((handWho(HAND.who) || HAND_WHO.claude).name + ' · step ' + HAND.step + ' · ' + (isSel ? 'pick ' : 'type ') + text)
      handLight(el, 'bot', isSel ? '◉ pick: ' + text : '⌨ type: ' + text)
      await handMove(el, isSel ? 'left' : 'key'); handCheck()
      try { el.focus() } catch (_) {}
      if (isSel || HAND.pace === 'fast') set(text)
      else for (let i = 1; i <= text.length; i++) { handCheck(); set(text.slice(0, i)); await handSleep(HAND.pace === 'slow' ? 70 : 25) }
      await handSleep((HAND_PACE[HAND.pace] || HAND_PACE.fast).beat); handUnlight()
      return
    }
    
    const copied = !isSel && await handCopy(text)
    handSay('your turn · step ' + HAND.step + ' · ' + (isSel ? 'pick "' + text + '"' : (copied ? 'paste (⌘V): ' : 'type: ') + text))
    handLight(el, 'you', isSel ? 'pick: ' + text : (copied ? '⌘V  ' : 'type  ') + text)
    try { el.focus() } catch (_) {}
    await handWaitFor(el, isSel ? ['change'] : ['input', 'change'], () => String(el.value).trim() === text.trim()); handUnlight()
  }
  async function handKey(target, key) {
    handCheck(); HAND.step++
    const el = handGet(target)
    const fire = () => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
    if (HAND.mode === 'off') { fire(); return }
    if (HAND.mode === 'watch') {
      handSay((handWho(HAND.who) || HAND_WHO.claude).name + ' · step ' + HAND.step + ' · press ' + key)
      handLight(el, 'bot', '⌨ ' + key); await handMove(el, 'key'); handCheck(); await handRipple('left'); fire(); handUnlight(); return
    }
    handSay('your turn · step ' + HAND.step + ' · press ' + key); handLight(el, 'you', 'press ' + key)
    try { el.focus() } catch (_) {}
    await handWaitFor(el, ['keydown'], e => e.key === key); handUnlight()
  }
  function handStart(mode, who, pace) {
    HAND.mode = mode === 'watch' || mode === 'show' ? mode : 'off'; HAND.who = handWho(who) ? who : 'claude'; if (pace) HAND.pace = pace
    HAND.stopped = false; HAND.step = 0
    if (!HAND._wired) { HAND._wired = true; ['mousedown', 'keydown'].forEach(t => document.addEventListener(t, handGuard, true)); document.addEventListener('keydown', handEsc, true) }
    handBar(); handSay(HAND.mode === 'show' ? 'show me: press what glows GREEN; a spelling you need is on the clipboard' : ((handWho(HAND.who) || HAND_WHO.claude).name + ' is driving: watch the ' + (HAND.who === 'claude' ? 'orange' : 'Squiggy') + ' cursor'))
  }
  function handEnd(msg) {
    handUnlight(); const c = document.getElementById('mc-hand-cursor'); if (c) c.hidden = true
    if (HAND.mode !== 'off') { handSay(msg || 'done'); const b = document.getElementById('mc-hand-bar'); if (b) setTimeout(() => { if (HAND.mode === 'off') b.hidden = true }, 4000) }
    HAND.mode = 'off'
  }
  
  
  
  function handResolve (target) {
    if (!target || typeof target === 'function' || target.nodeType === 1) return target
    if (!window.OZ_CONTROLS) throw new Error('shell/controls.js is not loaded, so there is no reading a control by its name')
    const f = window.OZ_CONTROLS.find(target); if (!f.el) throw new Error(f.say || 'no such control'); return f.el
  }
  
  
  async function handPoint (target, o) {
    o = o || {}; const el = handGet(handResolve(target)), name = window.OZ_CONTROLS ? window.OZ_CONTROLS.make(document).row(el).name : ''
    const copied = o.spell ? await handCopy(String(o.spell)) : false
    handBar(); document.getElementById('mc-hand-bar').hidden = false
    handSay('your turn · ' + (o.say || ('press "' + (name || 'this') + '"')) + (copied ? ' · on the clipboard: ' + o.spell : ''))
    handLight(el, 'you', o.label || ('press: ' + (name || 'here')))
    try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }) } catch (_) {}
    if (o.wait) { await handWaitFor(el, ['click']); handUnlight() }
    
    
    else { const off = () => { document.removeEventListener('click', on, true); clearTimeout(t); const b = document.getElementById('mc-hand-light'); if (b && b.className === 'you') handUnlight() }
      const on = e => { if (e.isTrusted && (el === e.target || el.contains(e.target))) off() }
      document.addEventListener('click', on, true); const t = setTimeout(off, 120000) }
    return { lit: name || el.tagName.toLowerCase(), copied }
  }
  
  
  async function handFill (target, text, o) {
    const el = handGet(handResolve(target)), C = window.OZ_CONTROLS && window.OZ_CONTROLS.make(document)
    const field = /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && !/^(submit|button|reset|image|checkbox|radio|file|hidden)$/i.test(el.type || '') || el.isContentEditable
    if (!field) throw new Error('fill only writes into a box: "' + (C ? C.row(el).name : el.tagName) + '" is a ' + (C ? C.row(el).role : el.tagName.toLowerCase()) + ' (point at it instead)')
    
    if (C && C.wet(el) && o && o.handoff) { const how = await handHandoff(el, { kind: 'fill', bot: o.bot }); return { filled: null, his: how, wet: true } }
    if (C && C.wet(el)) throw new Error('"' + C.row(el).name + '" is a secret field: wet ink, their hand only. Point at it and step back.')
    await handType(el, String(text), o)
    return { filled: C ? C.row(el) : { name: '', state: 'filled' } }
  }
  
  
  
  async function handPress (target, o) {
    const el = handGet(handResolve(target)), C = window.OZ_CONTROLS && window.OZ_CONTROLS.make(document)
    const why = C ? C.judge(el) : null
    
    
    if (why && o && o.handoff) { const how = await handHandoff(el, { kind: why.why === 'wet' ? 'fill' : 'press', why: why.say, bot: o.bot }); return { pressed: false, his: how, why: why.why, say: why.say } }
    if (why) { await handPoint(el, { say: why.say }); return { pressed: false, pointed: true, why: why.why, say: why.say } }
    await handClick(el, o)
    return { pressed: true, control: C ? C.row(el) : null }
  }
  
  
  
  
  
  
  
  
  
  
  
  async function handHandoff (target, o) {
    o = o || {}; const el = handGet(handResolve(target)), C = window.OZ_CONTROLS && window.OZ_CONTROLS.make(document)
    const name = C ? C.row(el).name : el.tagName.toLowerCase(), kind = o.kind === 'fill' ? 'fill' : 'press'
    const bot = String(o.bot || window.OZ_ACTOR || HAND.who || 'claude')
    const say = kind === 'fill' ? 'your turn: fill "' + name + '" yourself, then press Enter (the bot never sees it)' : 'your turn: press "' + name + '" yourself'
    handBar(); document.getElementById('mc-hand-bar').hidden = false; handSay(say + (o.why ? ' · ' + o.why : ''))
    handLight(el, 'you', kind === 'fill' ? 'wet ink: yours' : 'yours to press')
    try { await handMove(el, kind === 'fill' ? 'key' : 'left') } catch (_) {}   
    try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }) } catch (_) {}
    return await new Promise(resolve => {
      let ask = null, done = false
      const finish = how => { if (done) return; done = true
        document.removeEventListener('click', onClick, true); document.removeEventListener('keydown', onKey, true); document.removeEventListener('submit', onSubmit, true)
        HAND._stopWait = null; HAND._handoffEl = null; if (ask && how !== 'green' && how !== 'stopped') { try { ask.cancel() } catch (_) {} }
        
        if (ask && how === 'stopped') { try { ask.cancel() } catch (_) {} }
        handUnlight(); const c = document.getElementById('mc-hand-cursor'); if (c) c.hidden = true
        handSay(how === 'stopped' ? 'stopped: it is all yours' : 'thank you: carrying on'); resolve(how) }
      const inEl = e => el === e.target || el.contains(e.target)
      const filled = () => String(el.isContentEditable ? el.textContent : el.value || '').length > 0
      const onClick = e => { if (e.isTrusted && kind === 'press' && inEl(e)) setTimeout(() => finish('pressed'), 0) }
      const onKey = e => { if (e.isTrusted && kind === 'fill' && e.key === 'Enter' && inEl(e) && filled()) setTimeout(() => finish('filled'), 0) }
      const onSubmit = e => { if (kind === 'fill' && el.form && e.target === el.form && filled()) setTimeout(() => finish('filled'), 0) }
      document.addEventListener('click', onClick, true); document.addEventListener('keydown', onKey, true); document.addEventListener('submit', onSubmit, true)
      HAND._stopWait = () => finish('stopped')   
      HAND._handoffEl = el   
      if (window.OZ_HIL && window.OZ_HIL.ask) ask = window.OZ_HIL.ask(bot, { label: '🖐 ' + say, run: () => finish('green'), deny: () => finish('stopped') })
    })
  }
  Object.assign(OZ_HAND, { start: handStart, end: handEnd, stop: handStop, click: handClick, type: handType, key: handKey, state: () => Object.assign({}, HAND),
    point: handPoint, fill: handFill, press: handPress, handoff: handHandoff, resolve: handResolve, who: (id, card) => { HAND_WHO[id] = card }, snap: null })
  window.OZ_HAND = OZ_HAND
  
  
  
  
  
  
  
  ;(function seatHand () {
    let seat = false; try { seat = !!window.ozSeat } catch (_) {}
    if (!seat) return
    const lane = () => { let n = ''; try { n = String(window.ozSeatLane || new URLSearchParams(location.search).get('lane') || localStorage.getItem('oz_seat_lane') || '') } catch (_) {} return n.replace(/[^\w .-]/g, '').trim().slice(0, 24) || 'test' }
    const EVENTS = ['mousemove', 'mousedown', 'click', 'contextmenu']
    if (window.OZ_FRAME && window.parent !== window) {
      const up = (t, e) => { try { const P = window.parent.OZ_HAND, r = window.frameElement.getBoundingClientRect(); if (P && P.seatMirror) P.seatMirror(t, e, r.left, r.top) } catch (_) {} }
      EVENTS.forEach(t => window.addEventListener(t, e => up(t, e), { capture: true, passive: true }))
      return
    }
    let el = null
    const make = () => {
      if (el && el.isConnected) return el
      if (!document.body) return null
      el = node('<div id="oz-seat-hand" aria-hidden="true" hidden><svg viewBox="0 0 24 24" width="30" height="30"><path d="M3 2 L3 20 L8 15 L11 22 L14 21 L11 14 L18 14 Z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg><b class="oz-seat-tag"></b></div>')
      document.body.appendChild(el); return el
    }
    function seatMirror (type, e, dx, dy) {
      const c = make(); if (!c || !e) return
      let x = (e.clientX || 0) + (dx || 0), y = (e.clientY || 0) + (dy || 0)
      if (!e.isTrusted && !e.clientX && !e.clientY && e.target && e.target.getBoundingClientRect) { const r = e.target.getBoundingClientRect(); x = r.left + r.width / 2 + (dx || 0); y = r.top + r.height / 2 + (dy || 0) }
      c.hidden = false; c.style.left = Math.round(x) + 'px'; c.style.top = Math.round(y) + 'px'
      const tag = c.querySelector('.oz-seat-tag'), t = '🧪 ' + lane(); if (tag.textContent !== t) tag.textContent = t
      
      if (type === 'mousedown' || type === 'contextmenu' || (type === 'click' && !e.isTrusted)) {
        const right = type === 'contextmenu' || e.button === 2
        c.classList.remove('press', 'press-right', 'press-left'); void c.offsetWidth; c.classList.add('press', right ? 'press-right' : 'press-left')
        clearTimeout(c._ring); c._ring = setTimeout(() => c.classList.remove('press', 'press-right', 'press-left'), 420)
      }
      c._last = type
    }
    EVENTS.forEach(t => window.addEventListener(t, e => seatMirror(t, e), { capture: true, passive: true }))
    OZ_HAND.seatMirror = seatMirror
  })()
})()
