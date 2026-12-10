











;(function () {
  'use strict'
  window.CARD_BUILDERS = window.CARD_BUILDERS || {}
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const DAYW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const MONW = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  function nextUp (frame) {
    let B; try { B = frame.contentWindow.__book && frame.contentWindow.__book() } catch (_) { return null }
    if (!B || !Array.isArray(B.entries) || !B.store) return null
    const p = n => String(n).padStart(2, '0'), t = new Date()
    const now = t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()) + ' ' + p(t.getHours()) + ':' + p(t.getMinutes())
    const open = k => { const s = B.store[k]; return !s || !s.status || s.status === 'open' }
    return B.entries.find(e => e.due && (e.due + ' ' + (e.time || '23:59')) >= now && open(e.key)) || null
  }
  function dueWords (e) {   
    const d = new Date(e.due + 'T12:00:00'), t = new Date(); t.setHours(12, 0, 0, 0)
    const days = Math.round((d - t) / 86400000)
    let clock = '', said = ''
    const m = /^(\d\d):(\d\d)$/.exec(e.time || '')
    if (m) { const h = +m[1], ap = h < 12 ? 'am' : 'pm', h12 = (h % 12) || 12; clock = h12 + ':' + m[2] + ap; said = ' at ' + h12 + ':' + m[2] + ' ' + (ap === 'am' ? 'a m' : 'p m') }
    if (days === 0) return ['today ' + clock, 'today' + said]
    if (days === 1) return ['tomorrow ' + clock, 'tomorrow' + said]
    return [DAY[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()] + ' ' + clock, DAYW[d.getDay()] + ' ' + d.getDate() + ' ' + MONW[d.getMonth()] + said]
  }
  const BAND_VARS = ['--blue', '--blue-ink', '--gold', '--gold-pale', '--muted-on-blue', '--mono']
  function bandIntoHead (card, frame, slot) {
    const head = card.querySelector('.card-head'), HEAD = '.card[data-card="bear"] > .card-head.bear-banded'
    let band = null, obs = null
    const draw = d => {
      const h = d.querySelector('header'); if (!h) return
      const c = h.cloneNode(true); c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'))
      const nb = document.createElement('nav'); nb.className = 'bear-band'; nb.setAttribute('aria-label', 'the bear: this book and its grade')   
      
      const e = nextUp(frame), nx = document.createElement('span'); nx.className = 'bear-next'
      const gr = c.querySelector('.grade'), gtxt = gr ? (gr.title || gr.textContent || '').replace(/\s+/g, ' ').trim() : ''
      let said = ''
      if (e) {
        const [dueS, dueW] = dueWords(e), who = clsTag(e)
        nx.innerHTML = '<b class="bn-lbl">next</b> <span class="bn-what"></span> <span class="bn-due"></span>'
        nx.querySelector('.bn-what').textContent = who + e.title.trim()
        nx.querySelector('.bn-due').textContent = '· due ' + dueS.trim()
        nx.title = 'next: ' + who + e.title.trim() + ', due ' + dueS.trim()
        said = 'Next: ' + who + e.title.trim() + ', due ' + dueW + '.'
      } else { nx.innerHTML = '<b class="bn-lbl">next</b> <span class="bn-what">nothing open with a due date</span>'; said = 'Next: nothing open with a due date.' }
      if (gtxt) said += ' Grades: ' + gtxt.replace(/\s*weighted like Canvas, one class at a time\s*$/, '') + '.'
      const sy = document.createElement('span'); sy.className = 'bear-say'; sy.textContent = said
      nb.appendChild(sy); nb.appendChild(nx)
      while (c.firstChild) nb.appendChild(c.firstChild)
      if (band) band.replaceWith(nb); else slot.insertBefore(nb, slot.firstChild)
      band = nb; hush()
    }
    const clsTag = e => { let D = null; try { D = frame.contentWindow.__book().DATA } catch (_) {} return (D && D.combined && e.clsname) ? e.clsname + ' · ' : '' }   
    
    const hush = () => { if (!band) return; const f = card.classList.contains('collapsed')
      ;[...band.children].forEach(k => { if (k.classList.contains('bear-say')) return; if (f) k.setAttribute('aria-hidden', 'true'); else k.removeAttribute('aria-hidden') }) }
    new MutationObserver(hush).observe(card, { attributes: true, attributeFilter: ['class'] })
    setInterval(() => { let d; try { d = frame.contentDocument } catch (_) { return } if (band && d && d.querySelector('header')) draw(d) }, 60000)
    const css = d => {   
      const out = []
      for (const sh of d.styleSheets) { let rs; try { rs = sh.cssRules } catch (_) { continue }
        for (const r of rs) {
          const sel = r.selectorText; if (!sel || /footer|\.app\b/.test(sel) || !/\bheader\b|\.status|\.decks|\.sib|\.grade/.test(sel)) continue
          const scoped = sel.split(',').map(p => /\bheader\b/.test(p) ? p.replace(/\bheader\b/, HEAD) : HEAD + ' .bear-band ' + p.trim()).join(', ')
          out.push(scoped + r.cssText.slice(r.cssText.indexOf('{')))
        } }
      out.push(HEAD + ' .bear-band { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; }')
      out.push(HEAD + ' .bear-band .sib { min-height: var(--hit); display: inline-flex; align-items: center; font-size: 15px; }')
      out.push(HEAD + ' .bear-band .grade { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 6ch; }')
      out.push('.card[data-card="bear"].collapsed > .card-head.bear-banded { padding-top: 0; padding-bottom: 0; }')
      
      
      out.push(HEAD + ' .bear-band .bear-next, ' + HEAD + ' .bear-band .bear-say { display: none; }')
      
      
      
      
      
      
      
      out.push('.card[data-card="bear"].collapsed > .card-head.bear-banded > .card-ctrls { display: flex; flex: 1 1 auto; min-width: 0; }')
      
      
      
      out.push('.card[data-card="bear"].collapsed > .card-head.bear-banded > .card-ctrls > .bear-band { display: flex; flex: 0 1 auto; min-width: 0; max-width: 100%; flex-wrap: nowrap; overflow: hidden; }')
      out.push('.zone[data-edge="left"] .card[data-card="bear"].collapsed > .card-head.bear-banded > .card-ctrls > .bear-band, .zone[data-edge="right"] .card[data-card="bear"].collapsed > .card-head.bear-banded > .card-ctrls > .bear-band, .card[data-card="bear"][data-orient="vertical"].collapsed > .card-head.bear-banded > .card-ctrls > .bear-band { display: none; }')
      
      out.push('.card[data-card="bear"].collapsed > .card-head.bear-banded .bear-band .status { display: none; }')
      out.push('.card[data-card="bear"].collapsed > .card-head.bear-banded .bear-band .bear-next { display: block; flex: 0 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 16px; }')
      out.push('.card[data-card="bear"].collapsed > .card-head.bear-banded .bear-band .bear-next .bn-lbl { text-transform: uppercase; letter-spacing: .04em; margin-right: 2px; }')
      out.push('.card[data-card="bear"].collapsed > .card-head.bear-banded .bear-band .bear-next .bn-due { font-weight: 700; }')
      
      
      out.push('.card[data-card="bear"].collapsed > .card-head.bear-banded .bear-band .bear-next { display: flex !important; align-items: baseline; gap: 6px; }')
      out.push('.card[data-card="bear"].collapsed > .card-head.bear-banded .bear-band .bear-next .bn-what { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }')
      out.push('.card[data-card="bear"].collapsed > .card-head.bear-banded .bear-band .bear-next :is(.bn-lbl, .bn-due) { flex: 0 0 auto; white-space: nowrap; }')
      
      
      
      out.push('.card[data-card="bear"].collapsed > .card-head.bear-banded > .card-ctrls > .bear-band { flex-wrap: wrap; height: 26px; align-content: flex-start; align-items: center; row-gap: 0; }')
      out.push('.card[data-card="bear"].collapsed > .card-head.bear-banded .bear-band .grade { flex: 1 1 0; min-width: 14ch; height: 26px; line-height: 26px; }')
      out.push('.card[data-card="bear"].collapsed > .card-head.bear-banded .bear-band .bear-next { height: 26px; line-height: 26px; max-width: 100%; }')
      out.push('.card[data-card="bear"].collapsed > .card-head.bear-banded .bear-band .bear-say { display: block; position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; }')
      let st = document.getElementById('bear-band-css'); if (!st) { st = document.createElement('style'); st.id = 'bear-band-css'; document.head.appendChild(st) }
      st.textContent = out.join('\n')
      const cs = d.defaultView.getComputedStyle(d.documentElement)
      BAND_VARS.forEach(v => { const x = cs.getPropertyValue(v); if (x) card.style.setProperty(v, x.trim()) })
    }
    const pathTo = (root, el) => { const p = []; for (let e = el; e && e !== root; e = e.parentElement) p.unshift([...e.parentElement.children].indexOf(e)); return p }
    const atPath = (root, p) => p.reduce((e, i) => e && e.children[i], root)
    slot.addEventListener('mousedown', e => { if (band && band.contains(e.target)) e.stopPropagation() })   
    
    
    slot.addEventListener('keydown', e => { if (band && band.contains(e.target) && (e.key === 'Enter' || e.key === ' ')) e.stopPropagation() })
    slot.addEventListener('click', e => {
      if (!band || !band.contains(e.target)) return
      e.stopPropagation(); e.preventDefault()   
      let d; try { d = frame.contentDocument } catch (_) { return }
      const h = d && d.querySelector('header'); if (!h) return
      const t = e.target.closest('a, button, [data-deck]') || e.target
      const o = atPath(h, pathTo(band, t)); if (o && o.click) o.click()
    })
    frame.addEventListener('load', () => {
      let d; try { d = frame.contentDocument } catch (_) { return }
      if (!d || !d.querySelector('header')) { if (band) { band.remove(); band = null } head.classList.remove('bear-banded'); return }   
      css(d); draw(d); head.classList.add('bear-banded')
      const hide = d.createElement('style'); hide.textContent = 'header { display: none !important; }'; d.head.appendChild(hide)
      if (obs) obs.disconnect()
      obs = new MutationObserver(() => draw(d)); obs.observe(d.querySelector('header'), { subtree: true, childList: true, characterData: true, attributes: true })
    })
  }
  const inv = (cmd, a) => { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__); return (c && c.invoke) ? c.invoke(cmd, a || {}) : Promise.reject(new Error('no app')) }
  window.CARD_BUILDERS.bear = () => {
    
    
    
    
    
    
    
    
    
    
    let page = String(window.CUBBY_BOOK_HOME || 'fall26') + '.html'; try { const v = localStorage.getItem('cubby_bear_page') || ''; if (/^[a-z0-9-]+\.html$/.test(v)) page = v } catch (_) {}
    const card = window.appCard({
      id: 'bear', icon: 'cards/bear/bear.png', title: 'the bear',
      src: 'cards/bear/book/' + page,   
    })
    const frame = card.querySelector('iframe.app-frame')
    if (frame) frame.addEventListener('load', () => {
      try { const m = String(frame.contentWindow.location.pathname || '').match(/\/cards\/bear\/book\/([a-z0-9-]+\.html)$/); if (m) localStorage.setItem('cubby_bear_page', m[1]) } catch (_) {}
    })
    const slot = card.querySelector('.card-ctrls') || card.querySelector('.card-head')
    if (!slot) return card
    if (frame) bandIntoHead(card, frame, slot)
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mw-act bear-fresh'; b.hidden = true
    b.style.cssText = 'font-size:15px;min-height:36px;padding:4px 12px;margin-left:auto'
    const say = (txt, label, isNew) => { b.textContent = txt; b.setAttribute('aria-label', label); b.title = label; b.classList.toggle('yes', !!isNew) }
    let fresh = true, busy = false
    const check = () => inv('book_check').then(r => {
      b.hidden = false; fresh = !!r.fresh
      if (fresh) say('↻', 'reload the book (it is the bear\'s newest, ' + r.showing + ')', false)
      else say('new book ↻', 'the bear has a newer book (' + r.head + '; showing ' + (r.showing || 'none') + '): press to fetch it', true)
    }).catch(() => { b.hidden = true })
    const reloadFrames = () => {
      const f = card.querySelector('iframe.app-frame:not([hidden])') || card.querySelector('iframe.app-frame')
      try { f.contentWindow.location.reload() } catch (_) { if (f) f.setAttribute('src', f.getAttribute('src')) }
      window.dispatchEvent(new CustomEvent('cubby-book'))
    }
    const refresh = async () => {
      if (busy) return { ok: false, why: 'already fetching' }
      busy = true; say('↻ …', 'fetching the bear\'s newest book', false)
      try {
        let got = null
        if (!fresh) got = await inv('book_fetch')
        reloadFrames(); await check()
        return { ok: true, fetched: !!got, hash: got ? got.hash : '', files: got ? got.files : 0 }
      } catch (e) { const why = String((e && e.message) || e); say('↻ failed', 'the book did not refresh: ' + why, false); return { ok: false, why } }
      finally { busy = false }
    }
    b.addEventListener('mousedown', e => e.stopPropagation())   
    b.addEventListener('click', e => { e.stopPropagation(); refresh() })
    slot.appendChild(b)
    
    
    
    const r = document.createElement('button'); r.type = 'button'; r.className = 'mw-act bear-roll'; r.textContent = '🎬'
    r.style.cssText = 'font-size:18px;min-height:36px;min-width:var(--hit);padding:4px 10px;margin-left:6px'
    const rollPaint = st => {
      const on = !!(st && st.on)
      r.setAttribute('aria-pressed', on ? 'true' : 'false')
      r.setAttribute('aria-label', on ? 'recording: press to cut' : 'record a take')
      
      r.title = on ? '🎬 rolling: press to cut' : ((st && st.ended) ? '🎬 ' + st.ended + '. Press to start a new one.' : '🎬 roll: a take of this window, a picture and a line at each beat, into the sandbox\'s .roll folder')
      r.style.boxShadow = on ? 'inset 0 0 0 2px #ff4d4d, 0 0 10px rgba(255,77,77,.55)' : ''
    }
    rollPaint(null)
    r.addEventListener('mousedown', e => e.stopPropagation())
    r.addEventListener('click', e => { e.stopPropagation(); inv('roll_toggle').then(rollPaint).catch(err => { r.title = '🎬 the take did not start: ' + ((err && err.message) || err) }) })
    slot.appendChild(r)
    inv('roll_state').then(rollPaint).catch(() => {})
    
    
    const rollAsk = () => inv('roll_state').then(rollPaint).catch(() => {})
    window.addEventListener('focus', rollAsk); setInterval(rollAsk, 60000)
    check(); window.addEventListener('focus', check); setInterval(check, 60000)
    window.CUBBY_BOOK_REFRESH = async () => { await check(); return refresh() }
    return card
  }
  
  
  
  
  
  
  
  
  
  
  const waitFor = async (get, ms) => { for (let t = 0; t < (ms || 8000); t += 150) { const v = get(); if (v) return v; await new Promise(r => setTimeout(r, 150)) } return null }
  const bearFrame = () => document.querySelector('.card[data-card="bear"] iframe.app-frame')
  window.CUBBY_BEAR_FRAME_DOC = () => { try { const f = bearFrame(); return (f && f.contentDocument) || null } catch (_) { return null } }
  window.CUBBY_BEAR_GO = async (key, o) => {
    o = o || {}; key = String(key || '')
    if (!key || (window.ozBotHandsOff && window.ozBotHandsOff())) return false
    if (window.toggleCard) window.toggleCard('bear', true)
    const fr = await waitFor(bearFrame); if (!fr) return false
    const bookOf = since => () => { try { if (since && fr.contentDocument === since) return null; const B = fr.contentWindow.__book && fr.contentWindow.__book(); return B && typeof B.go === 'function' && B.byKey && Object.keys(B.byKey).length ? B : null } catch (_) { return null } }
    let B = await waitFor(bookOf(o.since))
    if (!B || !B.byKey[key]) {   
      
      const page = (/^[a-z0-9]+$/.test(String(o.cls || '')) ? o.cls : String(window.CUBBY_BOOK_HOME || 'fall26')) + '.html', old = fr.contentDocument
      fr.setAttribute('src', 'cards/bear/book/' + page)
      B = await waitFor(bookOf(old))
    }
    if (!B || !B.byKey[key]) return false
    try { B.go(key); return true } catch (_) { return false }
  }
})()
