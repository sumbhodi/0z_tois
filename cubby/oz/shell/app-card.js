









window.appCard = function (o) {
  const frame = htmlNode(`<iframe class="app-frame" src="${o.src}" title="${o.title || o.id}"></iframe>`)
  const card = window.makeCard({
    id: o.id, icon: o.icon, title: o.title || o.id,
    skin: o.skin || 'card-app', body: frame,
    jewels: false, stop: false, bottom: o.bottom !== false,
    headArt: o.headArt || '', headArtPos: o.headArtPos || 'center',   
  })
  if (o.settingsSrc) {
    const head = card.querySelector('.card-head')
    if (head) {
      const gear = htmlNode('<button class="ab-gear card-gear" type="button" title="settings">' + (window.OZ_GEAR_SVG || '⚙') + '</button>')
      const homeSrc = () => (typeof o.homeSrc === 'function' ? o.homeSrc() : o.src)
      let onSettings = false
      
      
      
      const toSettings = on => {
        onSettings = !!on
        if (card._settingsFrame) card._settingsFrame(onSettings)   
        else frame.setAttribute('src', onSettings ? o.settingsSrc : homeSrc())
        gear.classList.toggle('on', onSettings)
      }
      gear.addEventListener('mousedown', e => e.stopPropagation())
      gear.addEventListener('click', e => { e.stopPropagation(); toSettings(!onSettings) })
      card._toSettings = toSettings
      card._settingsOpen = () => onSettings
      window.mountGear(head, gear)   
    }
  }
  
  
  
  
  
  
  
  const list = Array.isArray(o.papers) && o.papers.length ? o.papers : (Array.isArray(o.tabs) && o.tabs.length ? o.tabs : null)
  if (list) {
    const wordless = list === o.papers
    const slot = card.querySelector('.card-ctrls') || card.querySelector('.card-head')
    if (slot) {
      
      
      
      
      
      const src = t => (t.port ? 'about:blank' : (typeof t.src === 'function' ? t.src() : t.src))
      
      
      const port = (t, f) => { if (t.port && window.OZ_PORT) window.OZ_PORT.into(f, t.port, t.id) }
      const first = list.find(t => src(t) === o.src) || list[0]
      const frames = new Map([[first, frame]])
      frame.dataset.paper = first.id || ''   
      if (first.port) port(first, frame)
      const frameFor = t => {
        if (frames.has(t)) return frames.get(t)
        const f = htmlNode(`<iframe class="app-frame" src="${src(t)}" title="${t.label || o.title || o.id}"></iframe>`)
        f.dataset.paper = t.id || ''
        frame.parentNode.insertBefore(f, frame.nextSibling); frames.set(t, f); port(t, f); return f
      }
      const strip = htmlNode(`<div class="card-tabs" role="group" aria-label="${o.title || o.id} papers"></div>`)
      const btns = []
      let top = first
      const show = t => {
        const f = frameFor(t)
        if (t === top && t.port && !(card._settingsOpen && card._settingsOpen())) port(t, f)   
        top = t
        if (card._settingsOpen && card._settingsOpen()) card._toSettings(false)   
        frames.forEach(x => { x.hidden = x !== f })
        btns.forEach((b, i) => b.setAttribute('aria-pressed', String(list[i] === t)))
      }
      list.forEach(t => {
        const b = wordless
          ? htmlNode(`<button class="card-paper" type="button" aria-pressed="false" title="${t.label}" aria-label="${t.label}"><img class="card-paper-ico" src="${t.icon || ''}" alt=""></button>`)
          : htmlNode(`<button class="card-tab" type="button" aria-pressed="false" title="${t.label}" aria-label="${t.label}">${t.icon ? `<img class="card-tab-ico" src="${t.icon}" alt="">` : ''}<span class="card-tab-label">${t.label}</span></button>`)
        b.addEventListener('mousedown', e => e.stopPropagation())
        b.addEventListener('click', e => { e.stopPropagation(); show(t) })
        btns.push(b); strip.appendChild(b)
      })
      
      
      if (o.settingsSrc) {
        let sf = null
        card._settingsFrame = on => {
          if (on) { if (!sf) { sf = htmlNode(`<iframe class="app-frame" src="${o.settingsSrc}" title="${o.title || o.id} settings"></iframe>`); sf.dataset.paper = 'settings'; frame.parentNode.insertBefore(sf, frame.nextSibling) }
            frames.forEach(x => { x.hidden = true }); sf.hidden = false }
          else { if (sf) sf.hidden = true; show(top) }
        }
      }
      card._toPaper = key => { const t = list.find(x => x.id === key || x.label === key); if (t) show(t) }   
      card._toTab = card._toPaper
      card._flip = v => { if (list[1]) show(v ? list[1] : list[0]) }   
      
      
      window.addEventListener('message', e => {
        const d = e.data; if (!d || typeof d !== 'object' || !d.paper) return
        const i = list.findIndex(t => t.id === d.paper); if (i < 0) return
        const f = frames.get(list[i]); if (!f || f.contentWindow !== e.source) return
        if (d.state) btns[i].classList.toggle('busy', d.state === 'busy')
        if (d.left && window.OZ_MILK) window.OZ_MILK.left(card, d.paper, d.left)   
        
      })
      slot.appendChild(strip)
      btns[list.indexOf(first)].setAttribute('aria-pressed', 'true')   
    }
  }
  return card
}



window.ozPopup = function (content) {
  content = content || {}
  const ov = htmlNode(`<div class="oz-pop">
    <div class="oz-pop-box">
      <button class="oz-pop-x" title="close">✕</button>
      <div class="oz-pop-head">
        ${content.icon ? `<span class="oz-pop-icon">${content.icon}</span>` : ''}
        ${content.title ? `<span class="oz-pop-title">${content.title}</span>` : ''}
        ${content.meta ? `<span class="oz-pop-meta">${content.meta}</span>` : ''}
      </div>
      <div class="oz-pop-body"></div>
    </div>
  </div>`)
  const body = ov.querySelector('.oz-pop-body')
  if (content.body instanceof Node) body.appendChild(content.body)
  else body.textContent = content.body || ''

  function close() { ov.remove(); document.removeEventListener('keydown', onEsc) }
  function onEsc(e) { if (e.key === 'Escape') close() }
  ov.addEventListener('click', e => { if (e.target === ov) close() })   
  ov.querySelector('.oz-pop-x').addEventListener('click', close)
  document.addEventListener('keydown', onEsc)
  document.body.appendChild(ov)
  return close
}


window.CARD_BUILDERS = window.CARD_BUILDERS || {}

window.CARD_BUILDERS.library = () => window.appCard({
  id: 'library', icon: 'cards/library/red-lamp.svg', title: 'the red lamp library',
  src: 'cards/library/library.html',
  headArt: 'cards/library/art/street.jpg', headArtPos: 'center',   
})

window.CARD_BUILDERS.clock = () => window.appCard({
  id: 'clock', icon: 'cards/clock/clock.png', title: 'clock',
  src: 'cards/clock/clock.html',
  settingsSrc: 'cards/clock/clock-settings.html',
  
  homeSrc: () => 'cards/clock/' + (localStorage.getItem('clock-theme') === 'retro' ? 'clock-retro.html' : 'clock.html'),
})



window.CARD_BUILDERS.scroll = () => window.appCard({
  id: 'scroll', icon: 'cards/scroll/psv-icon.png', title: 'The Port Side View',   
  
  
  
  
  
  
  
  src: 'about:blank',   
  
  
  
  papers: [
    { id: 'psv',      label: 'The Port Side View', port: 'https://theportsideview.com/cards/scroll/page-one', icon: 'cards/scroll/art/port-side-view.png' },   
    { id: 'myview',   label: 'My View',            src: 'cards/myview/myview.html',                          icon: 'cards/scroll/art/my-view.png' },
    { id: 'feedline', label: 'The Feedline',       src: 'cards/feedline/feedline.html',                      icon: 'agents/newsie/newsie-roll-sm.png' },
  ],
})





window.CARD_BUILDERS.stopwatch = () => window.appCard({
  id: 'stopwatch', icon: '⏱', title: 'stopwatch',
  src: 'cards/stopwatch/stopwatch.html',
  settingsSrc: 'cards/stopwatch/stopwatch-settings.html',
})



window.addEventListener('message', e => {
  if (e && e.data === 'oz-open-injection' && window.toggleCard) window.toggleCard('injection', true)
  
  const d = e && e.data
  if (d && d.type === 'oz-open-settings' && d.card) {
    if (d.focus) { try { localStorage.setItem('clock-settings-focus', d.focus) } catch (_) {} }
    const card = document.querySelector(`.card[data-card="${d.card}"]`)
    if (card && card._toSettings) card._toSettings(true)
  }
})
