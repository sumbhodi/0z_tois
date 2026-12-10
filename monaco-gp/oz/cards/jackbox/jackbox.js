















;(function () {
  'use strict'
  const VIEW = 'inside_view', READ = 'inside_read', PAGES = 'inside_pages'
  const core = () => (window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)) || null
  const OVERLAYS = '.sg-overlay, [role="dialog"][aria-modal="true"], dialog[open]'
  
  let pages = [], hosts = []
  const SIGNIN = /^https:\/\/accounts\.google\.com(\/|$)/i   
  const hostOf = u => { try { return new URL(String(u)).hostname.toLowerCase() } catch (_) { return '' } }
  const isMine = u => { const h = hostOf(u); return !!h && /^https:/i.test(String(u)) && hosts.some(x => h === x || h.endsWith('.' + x)) }
  function loadPages () {
    const c = core(); if (!c || !c.invoke) return Promise.resolve(pages)
    return c.invoke(PAGES, { act: 'list' }).then(r => { pages = (r && r.pages) || []; hosts = (r && r.hosts) || []; window.dispatchEvent(new CustomEvent('jackbox-pages')); return pages }).catch(() => pages)
  }
  const squash = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '')
  const pageByName = n => { const w = squash(n); return pages.filter(p => squash(p.name) === w)[0] || pages.filter(p => squash(p.name).indexOf(w) >= 0 && w)[0] || null }
  
  function tabFor (url) {
    const u = String(url || ''), h = hostOf(u)
    return pages.filter(p => u.indexOf(p.url) === 0).sort((a, b) => b.url.length - a.url.length)[0] || pages.filter(p => hostOf(p.url) === h)[0] || null
  }

  
  
  
  
  function hostView (card, pane, fallback, bar, onUrl) {
    const c = core(); if (!c || !c.invoke) { if (bar) bar.hidden = true; return }
    const btn = a => bar && bar.querySelector('[data-nav="' + a + '"]')
    let loading = false, fast = 0
    const seen = o => {   
      if (!bar || !o) return o
      const on = !!o.shown && state === 'shown'
      btn('back').disabled = !(on && o.canGoBack); btn('forward').disabled = !(on && o.canGoForward); btn('reload').disabled = !on
      loading = on && o.loading === true
      const r = btn('reload')
      if (r && r.dataset.loading !== String(loading)) {
        r.dataset.loading = String(loading); r.textContent = loading ? '✕' : '↻'
        r.setAttribute('aria-label', loading ? 'stop loading the page' : 'reload the page'); r.title = loading ? 'stop' : 'reload'
      }
      clearTimeout(fast); if (loading) fast = setTimeout(ask, 400)
      if (o.url && onUrl) onUrl(o.url)
      return o
    }
    const ask = () => { if (state === 'shown' && !dead) c.invoke(VIEW, { act: 'state' }).then(seen).catch(() => {}) }
    const press = a => {
      if (state !== 'shown' || dead) return
      const act = a === 'reload' && loading ? 'stop' : a
      c.invoke(VIEW, { act }).then(seen).catch(e => { if (bar) bar.setAttribute('data-err', String((e && e.message) || e)) })
      setTimeout(ask, 300)
    }
    if (bar) bar.addEventListener('click', e => { const b = e.target.closest('[data-nav]'); if (b && !b.disabled) press(b.dataset.nav) })
    const tick = setInterval(ask, 3000); window.addEventListener('focus', ask)
    let state = 'never', last = '', dead = false, raf = 0, mounted = false
    let goes = 0
    const LIVE = u => isMine(u) || SIGNIN.test(String(u || ''))   
    const HOME = () => (pages[0] && pages[0].url) || ''
    let want = ''
    const covered = () => Array.from(document.querySelectorAll(OVERLAYS)).some(o => !card.contains(o) && o.getClientRects().length)
    const clips = el => { const cs = getComputedStyle(el); return cs.overflowX !== 'visible' || cs.overflowY !== 'visible' }
    const rect = () => {
      if (!pane.isConnected || card.classList.contains('collapsed') || covered()) return null
      const r = pane.getBoundingClientRect()
      let L = r.left, T = r.top, R = r.right, B = r.bottom
      L = Math.max(L, 0); T = Math.max(T, 0); R = Math.min(R, window.innerWidth); B = Math.min(B, window.innerHeight)
      for (let a = pane.parentElement; a && a !== document.body; a = a.parentElement) {
        if (!clips(a)) continue
        const q = a.getBoundingClientRect(); L = Math.max(L, q.left); T = Math.max(T, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom)
      }
      document.querySelectorAll('.agent-bar, .card').forEach(o => {
        if (o === card || card.contains(o) || o.contains(card) || !o.getClientRects().length) return
        const q = o.getBoundingClientRect()
        if (q.right <= L || q.left >= R || q.bottom <= T || q.top >= B) return
        const cut = { right: R - Math.max(L, q.left), left: Math.min(R, q.right) - L, bottom: B - Math.max(T, q.top), top: Math.min(B, q.bottom) - T }
        const side = Object.keys(cut).filter(k => (k === 'right' ? q.left > L : k === 'left' ? q.right < R : k === 'bottom' ? q.top > T : q.bottom < B))
          .sort((x, y) => cut[x] - cut[y])[0]
        if (side === 'right') R = Math.max(L, q.left); else if (side === 'left') L = Math.min(R, q.right)
        else if (side === 'bottom') B = Math.max(T, q.top); else if (side === 'top') T = Math.min(B, q.bottom)
        else { R = L }
      })
      if (R - L < 4 || B - T < 4) return null
      return { x: Math.round(L), y: Math.round(T), w: Math.floor(R - L), h: Math.floor(B - T) }
    }
    const fail = e => { dead = true; card._dead = true; stop(); if (bar) bar.hidden = true; fallback.hidden = false; fallback.querySelector('.jb-why').textContent = 'The page could not show in this card (' + ((e && e.message) || e) + ').' }
    const send = () => {
      raf = 0; if (dead) return
      if (!pane.isConnected) { if (!mounted) return setTimeout(kick, 100); if (state === 'shown') c.invoke(VIEW, { act: 'hide' }).catch(() => {}); return stop() }
      mounted = true
      
      if (!pages.length) return loadPages().then(() => pages.length && kick())   
      const r = rect(), key = r ? [r.x, r.y, r.w, r.h].join(',') : 'hide'
      if (key === last) return; last = key
      if (!r) { if (state === 'shown') { state = 'hidden'; c.invoke(VIEW, { act: 'hide' }).then(seen).catch(() => {}) } return }
      if (state === 'shown') return c.invoke(VIEW, Object.assign({ act: 'place' }, r)).then(seen).catch(fail)
      const first = state === 'never'; state = 'shown'
      const show = url => c.invoke(VIEW, Object.assign({ act: 'show' }, url ? { url } : {}, r)).then(o => { if (o && o.shown === false) fail(new Error('the view did not show')); else seen(o) }).catch(fail)
      if (want || !first) { const url = want; want = ''; return show(url) }
      const n = goes
      c.invoke(VIEW, { act: 'state' }).then(o => LIVE(String((o && o.url) || ''))).catch(() => false).then(keep => show(goes !== n || keep ? '' : HOME()))
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(send) }
    card._go = url => { if (dead) return false; goes++; want = String(url || ''); if (state === 'shown') { const u = want; want = ''; c.invoke(VIEW, { act: 'show', url: u }).then(seen).catch(fail) } else kick(); return true }
    card._ask = ask
    const ro = new ResizeObserver(kick); ro.observe(pane)
    const io = new IntersectionObserver(kick); io.observe(pane)
    const mo = new MutationObserver(kick); mo.observe(card, { attributes: true, attributeFilter: ['class', 'hidden', 'style'] })
    const mb = new MutationObserver(recs => { if (recs.some(m => m.type === 'childList' && m.target.matches && m.target.matches('.zone, #card-stack, #desk'))) watchDesk(); kick() }); mb.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'hidden', 'class', 'style'] })
    const rd = new ResizeObserver(kick)
    function watchDesk () { rd.disconnect(); document.querySelectorAll('.zone, #card-stack, .agent-bar, #desk > *').forEach(el => rd.observe(el)) }
    watchDesk()
    window.addEventListener('scroll', kick, true); window.addEventListener('resize', kick)
    function stop () { clearInterval(tick); window.removeEventListener('focus', ask); ro.disconnect(); io.disconnect(); mo.disconnect(); mb.disconnect(); rd.disconnect(); window.removeEventListener('scroll', kick, true); window.removeEventListener('resize', kick) }
    kick()
  }

  
  
  window.JACKBOX_QUIET = () => !!(window.ozBotHandsOff && window.ozBotHandsOff())
  window.JACKBOX_GO = (url, fromEvent) => {
    url = String(url || '')
    const q = () => document.querySelector('.card[data-card="jackbox"]')
    if (window.JACKBOX_QUIET()) {
      const c = core(), card0 = q()
      if (card0 && card0.isConnected && !card0.classList.contains('collapsed') && !card0._dead && typeof card0._go === 'function' && card0._go(url)) return true
      if (c && c.invoke) { c.invoke(VIEW, { act: 'load', url }).catch(() => {}); return true }
      return false
    }
    let card = q()
    if (!card || !card.isConnected || card.classList.contains('collapsed')) { if (window.toggleCard) window.toggleCard('jackbox', true, {}) }
    card = q()
    if (card && window.OZ_HULL && window.OZ_HULL.scrollTo) { try { window.OZ_HULL.scrollTo(card) } catch (_) {} }
    if (card && typeof card._go === 'function' && card._go(url)) return true
    if (fromEvent) return false
    const c = core(); if (c && c.invoke) c.invoke('open_url', { url }).catch(() => window.open(url, '_blank')); else window.open(url, '_blank')
    return false
  }
  
  
  let taking = '', takingAt = 0
  window.addEventListener('oz-inside-open', ev => {
    const url = ev && ev.detail && ev.detail.url
    if (!url || !core()) return
    const P = window.OZ_PROFILE, onProfile = !P || !P.cards || P.cards.indexOf('jackbox') >= 0
    const card = document.querySelector('.card[data-card="jackbox"]')
    if (!onProfile || !window.toggleCard || (card && card._dead)) return
    if (url === taking && performance.now() - takingAt < 2000) return
    ev.preventDefault(); taking = url; takingAt = performance.now()
    try { window.JACKBOX_GO(url, true) } catch (_) {}
  })

  const BIG = 'font-size:20px;min-height:56px;padding:8px 18px;border-radius:12px;cursor:pointer'
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  window.CARD_BUILDERS = window.CARD_BUILDERS || {}
  window.CARD_BUILDERS.jackbox = function buildJackbox () {
    const body = document.createElement('div'); body.className = 'jb-host'; body.setAttribute('role', 'region'); body.setAttribute('aria-label', 'Chromebox: your pages, in this card')
    
    const bar = document.createElement('div'); bar.className = 'jb-bar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'page')
    bar.addEventListener('mousedown', e => e.stopPropagation())
    bar.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation() })
    bar.innerHTML = '' +
      '<button class="jb-nav" type="button" style="font-size:22px;min-width:var(--hit);min-height:var(--hit)" data-nav="back" disabled aria-label="back a page" title="back">←</button>' +
      '<button class="jb-nav" type="button" style="font-size:22px;min-width:var(--hit);min-height:var(--hit)" data-nav="forward" disabled aria-label="forward a page" title="forward">→</button>' +
      '<button class="jb-nav" type="button" style="font-size:22px;min-width:var(--hit);min-height:var(--hit)" data-nav="reload" data-loading="false" disabled aria-label="reload the page" title="reload">↻</button>' +
      '<span class="jb-who" role="status" aria-live="polite"></span>'
    bar.addEventListener('click', e => e.stopPropagation())
    
    
    body.innerHTML = '<div class="jb-tabs" role="tablist" aria-label="your pages" style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px"></div>' +
      
      '<form class="jb-add" hidden style="margin:0 0 8px;font-size:20px"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' +
        '<label>Name <input name="name" required maxlength="40" placeholder="Drive" style="font-size:20px;min-height:48px;width:9em"></label>' +
        '<label>Address <input name="url" required type="url" placeholder="https://drive.google.com/" style="font-size:20px;min-height:48px;width:18em"></label>' +
        '<button type="submit" class="jb-yes" style="' + BIG + '">Add this page</button>' +
        '<span class="jb-said" role="status" aria-live="polite"></span>' +
        '<div class="jb-mine" style="flex-basis:100%"></div>' +
      '</div></form>' +
      '<div class="jb-pane" style="position:relative;width:100%;height:calc(100vh - 260px);min-height:440px">' +
      '<div class="jb-fallback" style="padding:16px"' + (core() ? ' hidden' : '') + '>' +
      '<p class="jb-why" style="font-size:20px">The chromebox needs the Carrot app: it shows your Google Calendar, Gmail and the pages you add, signed in apart from Chrome.</p></div></div>'
    const tabs = body.querySelector('.jb-tabs'), form = body.querySelector('.jb-add')
    let on = ''   
    function paintTabs () {
      tabs.innerHTML = pages.map(p => '<button type="button" role="tab" class="jb-tab" data-url="' + esc(p.url) + '" aria-selected="' + (p.url === on) + '" title="' + esc(p.url) + '" style="' + BIG + (p.url === on ? ';font-weight:700;outline:3px solid currentColor' : '') + '">' + esc(p.name) + '</button>').join('') +
        '<button type="button" class="jb-plus" aria-label="add a page" aria-expanded="' + !form.hidden + '" title="add a page" style="' + BIG + '">＋</button>'
      const mine = pages.filter(p => p.from === 'added')
      body.querySelector('.jb-mine').innerHTML = mine.length ? 'Pages you added: ' + mine.map(p => '<button type="button" class="jb-drop" data-url="' + esc(p.url) + '" aria-label="remove the page ' + esc(p.name) + '" title="remove" style="' + BIG + '">' + esc(p.name) + ' ✕</button>').join(' ') : ''
    }
    window.addEventListener('jackbox-pages', paintTabs)
    const onUrl = url => { const t = tabFor(url), u = t ? t.url : ''; if (u !== on) { on = u; paintTabs() } }
    const said = t => { body.querySelector('.jb-said').textContent = t }
    body.addEventListener('click', e => {
      const t = e.target.closest('.jb-tab'); if (t) { on = t.dataset.url; paintTabs(); if (card._go) card._go(t.dataset.url) }
      if (e.target.closest('.jb-plus')) { form.hidden = !form.hidden; paintTabs(); if (!form.hidden) form.querySelector('input[name="name"]').focus() }
      const d = e.target.closest('.jb-drop')
      if (d) { const c = core(); if (c && c.invoke) c.invoke(PAGES, { act: 'remove', url: d.dataset.url }).then(() => loadPages()).then(() => said('Removed.')).catch(err => said(String((err && err.message) || err))) }
    })
    form.addEventListener('submit', e => {
      e.preventDefault()
      const c = core(); if (!c || !c.invoke) return said('This needs the Carrot app.')
      const name = form.elements.name.value, url = form.elements.url.value
      c.invoke(PAGES, { act: 'add', name, url }).then(() => loadPages()).then(() => {
        said('Added "' + name.trim() + '". Jack can read it now.'); form.reset()
        const p = pages.filter(x => x.name.toLowerCase() === name.trim().toLowerCase())[0]; if (p && card._go) { on = p.url; paintTabs(); card._go(p.url) }
      }).catch(err => said(String((err && err.message) || err)))
    })
    const card = window.makeCard({ id: 'jackbox', icon: 'cards/chromebox/chromebox.svg', title: 'CHROMEBOX', topbar: bar, body, bottom: false })
    paintTabs(); loadPages()
    hostView(card, body.querySelector('.jb-pane'), body.querySelector('.jb-fallback'), bar, onUrl)
    return card
  }

  
  const MT = window.makeTool
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  const walkLine = t => { const el = document.querySelector('.card[data-card="jackbox"] .jb-who'); if (el) el.textContent = t }
  const CAP = 30000   
  const tidy = t => String(t || '').split('\n').map(l => l.replace(/[\t ]+/g, ' ').trim()).filter(Boolean)
  const signinSay = 'Google wants you to sign in, in the chromebox card. You type it yourself; Jack never does.'
  let readLast = null
  if (MT) MT({ id: 'page_read', need: 'optional: from', card: 'jackbox', klass: 'read',
    readback: () => readLast ? 'read "' + readLast.title + '" (' + readLast.url + ') in the chromebox, read only: nothing typed, clicked or kept' : 'the chromebox has not been read yet',
    blurb: 'read the page open in the chromebox (their Google Calendar, Gmail, or a page they added): its title and its text. Read only.',
    clue: `read what is open in their chromebox card: their Google Calendar, their Gmail, or a page they added.
template: { "tool": "page_read" } · { "tool": "page_read", "from": 400 }
- no arguments: the page showing now. To read another page first: page_go.
- "from": a line number. A long page is cut and says "cut at line N of M"; call again with "from": N for the rest.
- read only: it never types, clicks, sends, saves or deletes anything there. A change is THEIR press on the page: say what to press and where.`,
    strike: async call => {
      const c = core(); if (!c || !c.invoke) return 'page_read: this needs the Carrot app (no chromebox in a plain browser).'
      let st = null; try { st = await c.invoke(VIEW, { act: 'state' }) } catch (_) {}
      if (st && SIGNIN.test(String(st.url || ''))) return 'page_read: ' + signinSay
      let r
      try { r = await c.invoke(READ, {}) } catch (e) { const m = String((e && e.message) || e); return 'page_read: ' + (/accounts\.google\.com/.test(m) ? signinSay : 'the page could not be read (' + m + '). Open it first: page_go with a page name.') }
      if (!r || (!r.title && !r.text)) return 'page_read: no page is open in the chromebox. Open one: { "tool": "page_go", "name": "Calendar" }.'
      const title = String(r.title || '').trim() || '(no title)', url = String(r.url || '')
      readLast = { title, url }
      const lines = tidy(r.text), from = Math.max(0, Math.min(lines.length, parseInt((call && call.from) || 0, 10) || 0))
      let n = from, used = 0; while (n < lines.length && used + lines[n].length + 1 <= CAP) { used += lines[n].length + 1; n++ }
      return 'page_read: "' + title + '"\n' + url + '\n\n' + (from ? '(from line ' + from + ' of ' + lines.length + ')\n' : '') + lines.slice(from, n).join('\n') +
        (n < lines.length ? '\n… CUT at line ' + n + ' of ' + lines.length + ': call page_read with "from": ' + n + ' for the rest.' : '')
    } })

  let went = null
  async function settle (c, before) {   
    const quiet = window.JACKBOX_QUIET()
    let st = null
    for (let i = 0; i < 40; i++) {
      await sleep(i ? 400 : 300)
      try { st = await c.invoke(VIEW, { act: 'state' }) } catch (_) { st = null; continue }
      if (st && (st.shown || quiet) && st.url && st.loading !== true && (st.url !== before || i >= 4)) break
    }
    const url = (st && st.url) || ''
    if (SIGNIN.test(url)) return { url, title: '', signin: true }
    let r = null; try { r = await c.invoke(READ, {}) } catch (_) {}
    return { url: (r && r.url) || url, title: (r && r.title) || '' }
  }
  if (MT) MT({ id: 'page_go', need: 'optional: name, url, to', card: 'jackbox', klass: 'read',
    readback: () => went ? 'the chromebox shows "' + (went.title || '(no title yet)') + '" (' + went.url + '); Jack loaded it and pressed nothing on the page' : 'Jack has not moved the chromebox yet',
    blurb: 'open one of their pages in the chromebox (Calendar, Gmail, or one they added) by its name, or an address on those sites; back and forward. It only loads a page; it never presses anything.',
    clue: `open a page in their chromebox card (they watch it move), then read it with page_read.
template: { "tool": "page_go", "name": "Calendar" } · { "tool": "page_go", "name": "Gmail" } · { "tool": "page_go", "url": "https://mail.google.com/mail/u/0/#search/dentist" } · { "tool": "page_go", "to": "back" }
- "name": one of their pages, by its tab's word. No arguments: it lists their pages.
- "url": an address on one of their pages' sites only (calendar.google.com, mail.google.com, and the sites of pages they added).
  Handy ones: Gmail search  https://mail.google.com/mail/u/0/#search/<words>  ·  Calendar day  https://calendar.google.com/calendar/u/0/r/day/<yyyy>/<m>/<d>
  To HAND THEM a draft to look at: a Gmail compose  https://mail.google.com/mail/u/0/?view=cm&to=<address>&su=<subject>&body=<text>  or a Calendar event form  https://calendar.google.com/calendar/u/0/r/eventedit?text=<title>&dates=<yyyymmddThhmmss>/<yyyymmddThhmmss>  (words url-encoded). It opens the form filled in; SEND or SAVE is their press, never yours. Say so.
- it only LOADS pages. It never sends, saves, moves or deletes. A new page for their list: page_add (their press).
- if it lands on Google's sign-in, stop and tell them: they sign in, in the card, themself.`,
    strike: async call => {
      call = call || {}
      const c = core(); if (!c || !c.invoke) return 'page_go: this needs the Carrot app.'
      await loadPages()
      const list = () => pages.map(p => p.name + ' (' + p.url + ')').join(' · ')
      const to = String(call.to || '').toLowerCase().trim()
      let now = '', st0 = null; try { st0 = await c.invoke(VIEW, { act: 'state' }); now = (st0 && st0.url) || '' } catch (_) {}
      if (!to && !call.name && !call.url) return 'page_go: their pages — ' + (list() || 'none yet') + (now ? '\nshowing now: ' + now : '')
      if (to === 'back' || to === 'forward') {
        if (!st0) return 'page_go: the chromebox is not showing, so there is nothing to go ' + to + ' to. Open a page by name first.'
        if (!(to === 'back' ? st0.canGoBack : st0.canGoForward)) return 'page_go: nothing to go ' + to + ' to.'
        try { await c.invoke(VIEW, { act: to }) } catch (e) { return 'page_go: could not go ' + to + ' (' + ((e && e.message) || e) + ').' }
        walkLine('Jack → ' + to); went = await settle(c, now)
        return went.signin ? 'page_go: ' + signinSay : 'page_go: went ' + to + ' → "' + (went.title || '(no title)') + '" ' + went.url + '\nRead it with page_read.'
      }
      if (to) return 'page_go: "to" is back or forward. For a page, give "name": ' + list()
      let target = '', label = ''
      if (call.name) { const p = pageByName(call.name); if (!p) return 'page_go: no page called "' + call.name + '". Their pages: ' + list() + '. A new one: page_add.'; target = p.url; label = p.name }
      else { target = String(call.url); label = hostOf(target) }
      if (!isMine(target)) return 'page_go: refused, ' + (hostOf(target) || 'that') + ' is not one of their pages\' sites (' + hosts.join(' · ') + '). A new site goes on their list with page_add, which waits for their press.'
      walkLine('Jack → ' + label)
      if (!window.JACKBOX_GO(target)) return 'page_go: the chromebox could not show it here.'
      went = await settle(c, now)
      if (went.signin) return 'page_go: ' + signinSay
      return 'page_go: went to ' + label + ' → "' + (went.title || '(no title)') + '" ' + went.url + '\nRead it with page_read.'
    } })

  let addLast = null
  if (MT) MT({ id: 'page_add', need: 'required: name, url', card: 'jackbox', klass: 'write',
    readback: () => addLast ? 'added "' + addLast.name + '" (' + addLast.url + ') to their chromebox pages, on their press; it is a tab now and page_read reads it' : 'no page added yet',
    blurb: 'add a page to their chromebox (a name for its tab and its https address), so it opens in the card and page_read can read it. Waits for their press.',
    clue: `add a page to their chromebox, when THEY ask for one ("add my Drive", "put the school portal in there").
template: { "tool": "page_add", "name": "Drive", "url": "https://drive.google.com/" }
- "name": the tab's word, short, their word for it. "url": https only.
- it waits for their green press. After it, the page is a tab, page_go opens it by name and page_read reads it.
- they can also add one themself with the card's ＋.`,
    strike: async call => {
      call = call || {}
      const c = core(); if (!c || !c.invoke) return 'page_add: this needs the Carrot app.'
      try { await c.invoke(PAGES, { act: 'add', name: call.name, url: call.url }) } catch (e) { return 'page_add: ' + ((e && e.message) || e) + '.' }
      await loadPages()
      const p = pages.filter(x => x.name.toLowerCase() === String(call.name || '').trim().toLowerCase())[0]
      addLast = p ? { name: p.name, url: p.url } : { name: String(call.name), url: String(call.url) }
      return 'page_add: "' + addLast.name + '" is on their chromebox now (' + addLast.url + '). Open it: { "tool": "page_go", "name": "' + addLast.name + '" }.'
    } })
})()
