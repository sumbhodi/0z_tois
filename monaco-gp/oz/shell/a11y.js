























































































































;(function () {
  'use strict'

  
  
  const LEX = {
    
    minimap: 'minimap — the circuit view of the file', diff: 'diff — compare the original against your edits',
    find: 'find and replace', fix: 'Fix — the repair coder', teach: 'Teach — the tutor',
    squiggy: 'Squiggy — the code suggestor', funcs: 'function keys drawer', syms: 'symbol keys drawer',
    nums: 'number keys drawer', devtools: 'dev tools — console, C L I, preview, and problems',
    sandbox: 'open the sandbox folder', save: 'save a version for rollback', saveout: 'save the file to your device',
    preview: 'preview this file', wrench: 'Fix — the repair coder', gradcap: 'Teach — the tutor',
    gp: 'Monaco GP — the code editor', dragrace: 'diff — compare the original against your edits',
    'flag-yellow': 'save a version for rollback', 'launch preview': 'preview this file',
    
    gear: 'settings', tiptap: 'Tip Tap — the writing page', learn: 'Learn — the study card',
    wellness: 'Wellness', clipboard: 'Clipboard', calendar: 'Calendar', email: 'Email', clock: 'Clock',
    injection: 'Injection — the prompt harness', woodshop: 'Woodshop', dashboards: 'Dashboards',
    fupm: 'F U P M — ways to pay Sum', monaco: 'Monaco GP — the code editor',
  }
  
  const hintAttrs = ['data-pit', 'data-tool', 'data-act', 'data-card', 'data-fs', 'data-collapse']
  const clean = s => String(s || '')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, '')   
    .replace(/\s+/g, ' ').trim()
  function labelFor(el) {
    for (const a of hintAttrs) {                                  
      const v = (el.getAttribute(a) || '').trim().toLowerCase()
      if (v && LEX[v]) return a === 'data-fs' ? 'fullscreen — ' + LEX[v] : a === 'data-collapse' ? 'collapse or expand — ' + LEX[v] : LEX[v]
    }
    const img = el.querySelector('img')
    if (img) {                                                    
      const stem = (img.getAttribute('src') || '').split('/').pop().replace(/\.(png|jpe?g|svg|webp|gif)$/i, '').replace(/[-_]+/g, ' ').trim().toLowerCase()
      if (LEX[stem]) return LEX[stem]
    }
    let t = clean(el.getAttribute('title')); if (t.length > 70) t = t.split(/ — | · /)[0]   
    if (t) return t
    if (img) {
      const a = clean(img.getAttribute('alt')); if (a) return a
      const stem = (img.getAttribute('src') || '').split('/').pop().replace(/\.\w+$/, '').replace(/[-_]+/g, ' ').trim()
      if (stem) return stem
    }
    for (const a of hintAttrs) { const v = (el.getAttribute(a) || '').trim(); if (v) return v.replace(/[-_]+/g, ' ') }
    
    
    
    
    
    
    
    
    
    
    const g = String(el.textContent || '').replace(/️/g, '').replace(/\s+/g, ' ').trim()
    if (g.length <= 2) {
      const GLYPH = {
        '✕': 'close', '✖': 'close', '×': 'close', '⨯': 'close', '╳': 'close', '⊗': 'close',
        '＋': 'add', '+': 'add', '−': 'remove', '–': 'remove', '🗑': 'delete',
        '‹': 'previous', '←': 'previous', '›': 'next', '→': 'next',
        '…': 'more', '⋯': 'more', '⏸': 'pause', '↺': 'reset', '⟲': 'reset',
        '⇄': 'swap', '⇆': 'swap', '▲': 'up', '▼': 'down', '⌃': 'up', '⌄': 'down', '?': 'help',
      }
      if (GLYPH[g]) return GLYPH[g]
    }
    return ''
  }
  
  
  
  
  const hasText = el => [...(el.textContent || '').replace(/\s+/g, '')]
    .filter(c => c.codePointAt(0) !== 0xFE0F).length > 1   

  
  
  
  
  
  
  
  
  
  
  
  const FIELDS = 'input:not([type="hidden"]):not([type="button"]):not([type="submit"]), select, textarea'
  function fieldName(el) {
    const id = el.getAttribute('id')
    
    if (id && document.querySelector('label[for="' + CSS.escape(id) + '"]')) return ''
    if (el.closest('label')) return ''
    const hinted = labelFor(el); if (hinted) return hinted
    let sib = el.previousElementSibling                           
    for (let i = 0; i < 2 && sib; i++, sib = sib.previousElementSibling) {
      if (sib.matches('input, select, textarea, button, a')) break
      const t = clean(sib.textContent)
      if (t && t.length <= 40) return t
    }
    const par = el.parentElement                                  
    const head = par && par.querySelector('.wg-name, .set-name, legend, h1, h2, h3, h4')
    if (head) { const t = clean(head.textContent); if (t && t.length <= 40) return t }
    const ph = clean(el.getAttribute('placeholder'))
    return ph || ''                                               
  }

  
  function nameControls(root) {
    root.querySelectorAll('button, a[href], [role="button"]').forEach(el => {
      if (el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby')) return
      if (hasText(el)) return                                     
      const name = labelFor(el)
      if (name) el.setAttribute('aria-label', name)
    })
    root.querySelectorAll(FIELDS).forEach(el => {
      if (el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby')) return
      const name = fieldName(el)
      if (name) el.setAttribute('aria-label', name)
    })
    
    root.querySelectorAll('img:not([alt])').forEach(img => {
      const btn = img.closest('button, a[href], [role="button"]')
      if (btn) { img.setAttribute('alt', '') ; return }
      const stem = (img.getAttribute('src') || '').split('/').pop().replace(/\.\w+$/, '').replace(/[-_]+/g, ' ')
      img.setAttribute('alt', stem || '')
    })
  }

  
  
  
  
  
  
  
  
  
  
  
  
  
  const CLICKDIV_SKIP = '.monaco-editor, .mc-editors, [contenteditable], pre, code, iframe, ' +
    '.mc-console-body, .mc-cli-out, .mc-tool-log, .mc-fix-log, .mc-sq-chat-log, .convo-screen, .mc-stream-body'
  function clickableDivs(root) {
    root.querySelectorAll('div, span, li').forEach(el => {
      if (el.hasAttribute('data-a11y-auto')) return                
      if (el.matches('button, a[href], [role], [tabindex], input, select, textarea, [contenteditable="true"]')) return
      if (el.closest('[role], button, a[href], [contenteditable="true"]')) return   
      if (el.closest(CLICKDIV_SKIP)) return                         
      let cur
      try { cur = getComputedStyle(el).cursor } catch (_) { return }
      if (cur !== 'pointer') return
      if (!el.children.length && !hasText(el)) return               
      el.setAttribute('data-a11y-auto', '1')
      el.setAttribute('role', 'button')
      el.setAttribute('tabindex', '0')
      if (!el.hasAttribute('aria-label') && !hasText(el)) {
        const name = labelFor(el)
        if (name) el.setAttribute('aria-label', name)
      }
      el.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.defaultPrevented) { e.preventDefault(); el.click() }
      })
    })
  }

  
  
  const LIVE = [
    '.convo-screen',                                   
    '.mc-tool-log', '.mc-fix-log', '.mc-sq-chat-log',  
    '.mc-stream-body', '.mc-console-body', '.mc-cli-out',  
    '.mc-fix-status', '.mc-tw-status', '.mc-stream-status', '.wk-status',  
  ]
  function liveRegions(root) {
    LIVE.forEach(sel => root.querySelectorAll(sel).forEach(el => {
      if (!el.hasAttribute('aria-live')) { el.setAttribute('aria-live', 'polite'); el.setAttribute('aria-atomic', 'false') }
    }))
  }

  
  function landmarks() {
    const tb = document.getElementById('topbar')
    if (tb && !tb.hasAttribute('role')) { tb.setAttribute('role', 'navigation'); tb.setAttribute('aria-label', 'top bar') }
  }

  
  
  function ariaStates(root) {
    root.querySelectorAll('[data-lvopen]').forEach(el => {   
      el.setAttribute('aria-haspopup', 'menu')
      const dd = el.closest('.mc-sq-level, .mc-scope-dd, .mc-fix-leveldrop, .mc-tool-leveldrop')
      el.setAttribute('aria-expanded', dd && dd.classList.contains('open') ? 'true' : 'false')
    })
    root.querySelectorAll('.mc-ctab, .mc-tw-tab').forEach(el => {   
      el.setAttribute('role', 'tab')
      el.setAttribute('aria-selected', el.classList.contains('on') ? 'true' : 'false')
    })
    root.querySelectorAll('.card-title').forEach(el => { el.setAttribute('role', 'heading'); el.setAttribute('aria-level', '2') })
    
    
    
    root.querySelectorAll('.card-head, .ab-head').forEach(el => {   
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0')
      if (!el.hasAttribute('role')) el.setAttribute('role', 'button')
      const box = el.parentElement, open = !!box && !box.classList.contains('collapsed')
      const name = (el.title || (box && (box.dataset.card || box.dataset.agent)) || 'panel').trim()
      const label = `${name}: Enter ${open ? 'folds' : 'opens'} it, G grabs it to move`
      if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label)
      if (el.getAttribute('aria-expanded') !== String(open)) el.setAttribute('aria-expanded', String(open))
    })
  }
  document.addEventListener('keydown', e => {   
    if (e.key !== 'Enter' && e.key !== ' ') return
    const h = document.activeElement
    
    if (!h || e.defaultPrevented || !h.classList || !(h.classList.contains('card-head') || h.classList.contains('ab-head'))) return
    e.preventDefault(); h.click()
  })

  
  let _t = null
  function sweep() { try { nameControls(document); clickableDivs(document); liveRegions(document); landmarks(); ariaStates(document) } catch (_) {} }
  function schedule() { clearTimeout(_t); _t = setTimeout(sweep, 300) }
  sweep()
  try { new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }) } catch (_) {}   

  
  let _say = null
  function say(msg) {
    if (!_say) { _say = document.createElement('span'); _say.setAttribute('aria-live', 'polite'); _say.style.cssText = 'position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'; document.body.appendChild(_say) }
    _say.textContent = msg
  }

  
  let _ac = null
  function tick(freq) {
    try {
      _ac = _ac || new (window.AudioContext || window.webkitAudioContext)()
      const o = _ac.createOscillator(), g = _ac.createGain()
      o.frequency.value = freq; g.gain.value = 0.06
      o.connect(g); g.connect(_ac.destination)
      o.start(); g.gain.exponentialRampToValueAtTime(0.0001, _ac.currentTime + 0.09); o.stop(_ac.currentTime + 0.1)
    } catch (_) {}
  }

  
  
  
  let _dgrab = null
  const EDGEK = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'top', ArrowDown: 'bottom' }
  const OPP = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }
  const grabName = el => { const t = el.querySelector('.card-title, .ab-name'); return (t && t.textContent.trim()) || el.dataset.card || el.dataset.agent || 'card' }
  const dgrabRelease = quiet => { if (_dgrab) { _dgrab.classList.remove('kbd-grab'); if (!quiet) { say(`${grabName(_dgrab)} let go`); tick(440) } _dgrab = null } }
  document.addEventListener('keydown', e => {
    if ((e.key === 'g' || e.key === 'G') && !e.repeat && !e.defaultPrevented && !isEditable(document.activeElement)) {
      if (_dgrab) { e.preventDefault(); dgrabRelease(); return }   
      const ae = document.activeElement
      const head = ae && ae.closest && ae.closest('.card-head, .agent-bar')
      const el = head && head.closest('.card, .agent-bar')
      if (!el || !window.OZ_DOCK) return
      _dgrab = el; el.classList.add('kbd-grab'); e.preventDefault(); tick(660)
      say(`grabbed ${grabName(el)} — arrows dock it, the desk is the middle, G again to let go`)
      return
    }
    if (_dgrab && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); dgrabRelease(); return }   
    if (_dgrab && EDGEK[e.key]) {
      e.preventDefault(); e.stopImmediatePropagation()   
      const cur = _dgrab.dataset.edge, dir = EDGEK[e.key]
      if (cur && cur !== 'center' && dir === OPP[cur]) { window.OZ_DOCK.toDesk(_dgrab); say(`${grabName(_dgrab)} back on the desk`) }
      else { window.OZ_DOCK.toWing(_dgrab, dir); say(`${grabName(_dgrab)} docked ${dir}`) }
      tick(520)
      const h = _dgrab.querySelector('.card-head') || _dgrab
      if (h) h.focus({ preventScroll: true })            
    }
  }, true)
  window.addEventListener('blur', () => dgrabRelease(true))

  
  function keymapToggle() {
    let k = document.getElementById('oz-keymap')
    if (k) { k.remove(); return }
    k = document.createElement('div'); k.id = 'oz-keymap'
    k.setAttribute('role', 'dialog'); k.setAttribute('aria-label', 'keyboard travel guide')
    k.innerHTML = `<div class="oz-keymap-box"><h2>⌖ travel keys</h2><dl>
      <dt>⌖ / F6</dt><dd>focus mode on–off (F6 lands where the mouse is)</dd>
      <dt>arrows</dt><dd>walk every control · ← goes back</dd>
      <dt>Tab</dt><dd>big hops — field to field, editor to editor</dd>
      <dt>Enter</dt><dd>dive in / press the thing</dd>
      <dt>Esc</dt><dd>pop out of a text box, then climb — box → card → desk</dd>
      <dt>G</dt><dd>grab (latch): a tool, a card, a slider — arrows move it — G lets go</dd>
      <dt>R</dt><dd>read the card I'm on out loud (R again stops)</dd>
      <dt>?</dt><dd>this guide</dd></dl>
      <p>Esc or ? closes.</p></div>`
    k.addEventListener('click', () => k.remove())
    document.body.appendChild(k)
  }
  document.addEventListener('keydown', e => {
    if (e.key === '?' && !isEditable(document.activeElement) && !e.defaultPrevented) { e.preventDefault(); keymapToggle(); return }
    if (e.key === 'Escape') { const k = document.getElementById('oz-keymap'); if (k) { e.preventDefault(); e.stopImmediatePropagation(); k.remove() } }
  }, true)

  
  document.addEventListener('keydown', e => {
    if ((e.key !== 'r' && e.key !== 'R') || e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.defaultPrevented || isEditable(document.activeElement)) return   
    
    
    
    const V = window.OZ_VOICE
    if (V && V.hasTTS) {
      if (V.isSpeaking()) { V.hush(); say('stopped reading'); return }
    } else if (!window.speechSynthesis) return
    else if (speechSynthesis.speaking) { speechSynthesis.cancel(); say('stopped reading'); return }
    const ae = document.activeElement
    const surf = (ae && ae.closest && ae.closest('.card, .agent-bar, #topbar')) || document.getElementById('main-col')
    if (!surf) return
    const text = (surf.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 4000)
    if (!text) return
    e.preventDefault()
    if (V && V.speak) V.speak(text, { force: true, rate: 1.02 })
    else { const u = new SpeechSynthesisUtterance(text); u.rate = 1.02; speechSynthesis.speak(u) }
  })

  

  
  
  const isEditable = ae => !!ae && ae !== document.body &&
    (ae.matches('input, textarea, select, [contenteditable="true"]') || !!ae.closest('.monaco-editor'))
  function popOut(ae) {
    ae.blur()
    const card = ae.closest('.card, #topbar, .mc-body-wrap') || document.getElementById('main-col')
    if (!card) return
    if (!card.hasAttribute('tabindex')) card.setAttribute('tabindex', '-1')
    card.focus({ preventScroll: true })
    card.classList.add('a11y-popped'); setTimeout(() => card.classList.remove('a11y-popped'), 1600)
  }
  
  
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented) return
    if (isEditable(document.activeElement)) { popOut(document.activeElement); e.ozPopped = true }   
  })

  
  
  
  let _kbd = false; try { _kbd = localStorage.getItem('oz_kbd_mode') === '1' } catch (_) {}
  function setKbd(on) {
    _kbd = !!on
    document.body.classList.toggle('kbd-mode', _kbd)
    try { localStorage.setItem('oz_kbd_mode', _kbd ? '1' : '0') } catch (_) {}
    if (_kbd) say('focus mode on — arrows walk, left goes back, Tab hops big, Enter dives in, Escape climbs out, G grabs and lets go, R reads aloud, question mark shows the key map')
    else say('focus mode off')
  }
  if (_kbd) setKbd(true)
  window.OZ_KBD = { on: () => _kbd, toggle: () => setKbd(!_kbd), set: setKbd }
  
  const tabbables = () => [...document.querySelectorAll('button, [href], input, select, textarea, [tabindex="0"]')]
    .filter(el => el.offsetParent !== null && !el.disabled)
  let _px = 0, _py = 0
  document.addEventListener('mousemove', e => { _px = e.clientX; _py = e.clientY }, { passive: true })
  
  
  document.addEventListener('keydown', e => {
    if (!_kbd || e.defaultPrevented) return
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    const ae = document.activeElement
    if (isEditable(ae)) return                                   
    const all = tabbables(); if (!all.length) return
    const i = all.indexOf(ae), fwd = e.key === 'ArrowRight' || e.key === 'ArrowDown'
    const target = i < 0 ? (fwd ? all[0] : all[all.length - 1]) : all[(i + (fwd ? 1 : -1) + all.length) % all.length]
    e.preventDefault(); target.focus()
  })
  
  
  
  document.addEventListener('keydown', e => {
    if (e.key !== 'F6') return
    e.preventDefault()
    setKbd(!_kbd)
    if (_kbd) {
      const el = document.elementFromPoint(_px, _py)
      const t = el && (el.closest('button, [href], input, select, textarea, [tabindex="0"]') || el.closest('.card, #topbar'))
      if (t) {
        if (!t.hasAttribute('tabindex') && !t.matches('button, [href], input, select, textarea')) t.setAttribute('tabindex', '-1')
        t.focus({ preventScroll: true })
      }
    }
    const kb = document.querySelector('.tb-kbd'); if (kb) kb.classList.toggle('active', _kbd)   
  }, true)
  document.addEventListener('keydown', e => {   
    if (!_kbd || e.key !== 'Escape') return
    const ae = document.activeElement
    if (!isEditable(ae)) return
    e.preventDefault(); e.stopImmediatePropagation()
    popOut(ae)
  }, true)
  document.addEventListener('keydown', e => {   
    if (e.key !== 'Enter' || e.defaultPrevented) return
    const ae = document.activeElement
    if (!ae || ae.getAttribute('tabindex') !== '-1' || isEditable(ae)) return
    if (ae.matches('button, a[href], [role="button"]')) return
    const f = ae.querySelector('button, [href], input, select, textarea, [tabindex="0"], [contenteditable="true"]')
    if (f) { e.preventDefault(); f.focus() }
  })
  
  
  
  
  
  document.addEventListener('keydown', e => {
    if (!_kbd || e.key !== 'Tab') return
    const ae = document.activeElement
    const trap = ae && (ae.closest('.monaco-editor') || ae.closest('[contenteditable="true"]'))
    if (!trap) return                                            
    e.preventDefault(); e.stopImmediatePropagation()
    const host = trap.closest('.mc-editors') || trap             
    const all = tabbables().filter(el => !host.contains(el))
    if (!all.length) return
    const pos = all.findIndex(el => host.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)
    const target = e.shiftKey ? (pos <= 0 ? all[all.length - 1] : all[pos - 1]) : (pos < 0 ? all[0] : all[pos])
    target.focus()
  }, true)
  
  
  
  
  
  
  
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented || e.ozPopped) return
    const ae = document.activeElement
    if (!ae || isEditable(ae) || ae.getAttribute('tabindex') !== '-1') return
    const up = ae.parentElement && ae.parentElement.closest('.card, #main-col, #topbar')
    if (!up) return
    if (!up.hasAttribute('tabindex')) up.setAttribute('tabindex', '-1')
    up.focus({ preventScroll: true })
    up.classList.add('a11y-popped'); setTimeout(() => up.classList.remove('a11y-popped'), 1600)
  })

  
  
  const _lastFocus = new WeakMap()
  document.addEventListener('focusin', e => {
    const c = e.target.closest && e.target.closest('.card, .agent-bar')
    if (c && e.target !== c) _lastFocus.set(c, e.target)
  })
  function restoreFocus(cardEl) {
    if (!_kbd) return                                    
    const f = _lastFocus.get(cardEl)
    if (f && cardEl.contains(f) && f.offsetParent !== null) setTimeout(() => f.focus({ preventScroll: true }), 0)
  }

  
  
  
  
  
  
  const _pinBoxes = () => [document.documentElement, document.body,
                           document.getElementById('zoom-root'), document.getElementById('card-stack')]
  function pinDesk() {
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0)
    for (const el of _pinBoxes())
      if (el && (el.scrollTop || el.scrollLeft)) { el.scrollTop = 0; el.scrollLeft = 0 }
  }
  window.addEventListener('scroll', pinDesk, true)   
  setInterval(pinDesk, 1500)                          
  pinDesk()

  
  
  
  
  
  const FOLLOW_GAP = 48
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  function _pin(el) { el.scrollTop = el.scrollHeight; el._ozTo = el.scrollTop; _newest(el) }
  function _settle(el) {                                                       
    if (!el.isConnected || el.clientHeight === 0) { el._ozHidden = true; return }
    if (el._ozHidden) {                                                        
      el._ozHidden = false
      if (el._ozHeld) { el.scrollTop = el._ozTop || 0; el._ozTo = el.scrollTop; _newest(el); return }   
    }
    if (!el._ozHeld) _pin(el)
  }
  
  
  
  
  
  
  
  
  
  
  
  function _restore(el) { if (!el.isConnected || el.clientHeight === 0) { el._ozHidden = true; return } if (el._ozHeld) { el.scrollTop = el._ozTop || 0; el._ozTo = el.scrollTop; _newest(el) } else _pin(el) }
  let _moveWatch = null
  function _watchMoves() {
    if (_moveWatch) return
    try { _moveWatch = new MutationObserver(ms => { const hit = new Set()
        for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1) continue
          if (n.hasAttribute && n.hasAttribute('data-oz-follow')) hit.add(n)
          if (n.querySelectorAll) n.querySelectorAll('[data-oz-follow]').forEach(x => hit.add(x)) }
        if (hit.size) requestAnimationFrame(() => hit.forEach(_restore)) })
      _moveWatch.observe(document.body, { childList: true, subtree: true }) } catch (_) {}
  }
  function _arm(el) {
    el._ozFollow = true
    try { el.setAttribute('data-oz-follow', '1') } catch (_) {}; _watchMoves()
    const hand = () => { el._ozUser = Date.now() }
    ;['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(t => el.addEventListener(t, hand, { passive: true }))
    el.addEventListener('pointerdown', () => { el._ozDown = true }, { passive: true })   
    window.addEventListener('pointerup', () => { if (el._ozDown) { el._ozDown = false; hand() } }, { passive: true })
    el.addEventListener('scroll', () => {
      if (el.clientHeight === 0) return                                        
      if (Math.abs(el.scrollTop - (el._ozTo ?? -1)) < 2) return               
      if (!el._ozDown && Date.now() - (el._ozUser || 0) > 1200) {              
        if (el._ozHeld) { el.scrollTop = el._ozTop || 0; el._ozTo = el.scrollTop } else _pin(el)
        return
      }
      el._ozTop = el.scrollTop
      el._ozHeld = el.scrollHeight - el.scrollTop - el.clientHeight > FOLLOW_GAP
      _newest(el)
    }, { passive: true })
    
    
    
    
    
    const caret = () => {
      const s = window.getSelection && window.getSelection(); if (!s || !s.rangeCount) return
      const r = s.getRangeAt(0); if (!el.contains(r.startContainer)) return
      let q = r.getBoundingClientRect()
      if (!q || (!q.height && !q.top)) { const n = r.startContainer.nodeType === 1 ? (r.startContainer.childNodes[r.startOffset] || r.startContainer) : r.startContainer.parentElement; q = n && n.getBoundingClientRect ? n.getBoundingClientRect() : null }
      if (!q) return
      const b = el.getBoundingClientRect(), pad = 28
      if (q.bottom > b.bottom - pad) el.scrollTop += q.bottom - b.bottom + pad
      else if (q.top < b.top + pad) el.scrollTop -= b.top + pad - q.top
      else return
      el._ozTo = el.scrollTop; el._ozTop = el.scrollTop
      el._ozHeld = el.scrollHeight - el.scrollTop - el.clientHeight > FOLLOW_GAP
      _newest(el)
    }
    el.addEventListener('input', () => requestAnimationFrame(caret))
    const go = () => _settle(el)
    try {
      const ro = new ResizeObserver(go); ro.observe(el)
      for (const k of el.children) ro.observe(k)
      new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) ro.observe(n); go() })
        .observe(el, { childList: true })
    } catch (_) {}
    el.addEventListener('load', go, true)                                      
    try { document.fonts && document.fonts.ready.then(go) } catch (_) {}
  }
  function follow(el) {
    if (!el) return
    if (!el._ozFollow) _arm(el)
    if (el.clientHeight === 0) { el._ozHidden = true; return }                 
    if (el._ozHeld) { _newest(el); return }                                    
    _pin(el)
  }
  
  
  
  function _newest(el) {
    const b = el._ozNewest; if (!b) return
    const show = !!el._ozHeld && el.clientHeight > 0
    if (b.hidden === !show) return
    b.hidden = !show
  }
  function stick(el, who) {
    if (!el) return
    if (!el._ozNewest && el.parentElement) {
      const p = el.parentElement
      if (getComputedStyle(p).position === 'static') p.style.position = 'relative'
      const b = document.createElement('button')
      b.type = 'button'; b.className = 'oz-newest'; b.hidden = true; b.textContent = '↓ newest'
      b.setAttribute('aria-label', 'jump to the newest message' + (who ? ' from ' + who : ''))
      b.addEventListener('click', () => { el._ozHeld = false; _pin(el) })
      p.appendChild(b); el._ozNewest = b
    }
    follow(el)
  }
  window.ozFollow = follow
  window.ozStick = stick

  window.OZ_A11Y = { sweep, popOut, say, tick, restoreFocus, pinDesk, follow, stick }   
})()
