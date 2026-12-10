













































































































let NAV = [
  { id: 'injection', img: 'cards/injection/injection.png', label: 'injection config', agent: 'nurse', deluxe: true },   
  
  
  
  
]
let CARDS = [
  { id: 'clock',    img: 'cards/clock/clock.png', label: 'clock' },
  { id: 'scroll',   img: 'cards/scroll/psv-icon.png', label: 'The Port Side View — the paper' },
  { id: 'stopwatch', emoji: '⏱', label: 'stopwatch — analog · digital · interval' },   
  { id: 'spa',      img: 'agents/wellness/wellness-icon.png', label: 'wellness' },   
  { id: 'exercise', img: 'cards/wellness/exercise.png', label: 'exercise' },   
  { id: 'food',     img: 'cards/wellness/food.png',     label: 'food' },
  { id: 'sleep',    img: 'cards/wellness/sleep.png',    label: 'sleep' },
  { id: 'clipboard', img: 'cards/clipboard/clipboard.png', label: 'chart' },
  
  
  
  
  
  
  
  { id: 'vault',     img: 'cards/vault/vault.png',           label: 'the vault — the safe, and who files it' },    
  { id: 'learn',    img: 'cards/learn/learn.png', label: 'learn' },
  { id: 'form',     emoji: '📄', label: 'form — open a PDF form, fill it, save a copy' },   
  { id: 'monaco',   img: 'shell/icons/flag.svg', label: 'monaco' },   
  
  
  
  
  
  { id: 'chromebox', img: 'cards/chromebox/curtain.png', label: 'chromebox — see a build as Chrome shows it' },   
  { id: 'easel',    img: 'cards/easel/easel.svg', label: 'easel — pictures, and soon pages' },   
  { id: 'plan',     img: 'cards/plan/plan.svg', label: 'plan — a plan or a guide, beside the code' },   
  { id: 'brief',    img: 'cards/brief/brief.svg', label: 'brief — today, what is due, what is new' },   
  { id: 'bear',     img: 'cards/bear/bear.png', label: 'the bear — your class notes, the walk and find' },   
  { id: 'mywork',   emoji: '🎒', label: 'my work — what you turned in, linked where it lives' },   
  { id: 'canvas',   img: 'cards/canvas/canvas-sail-cut.png', label: 'Canvas — Canvas in this card, signed in apart from Chrome' },   
  { id: 'box',      img: 'cards/monaco/assets/box-wave.svg', label: 'Box Bot — Squiggy\'s box, on or off' },   
  { id: 'builder',  img: 'cards/builder/builder.svg', label: 'builder — design a page or a window on the grid, with a live mock' },   
  { id: 'aioli',    img: 'cards/aiol/aiol.jpg', label: 'AIOLI — the room where the bots argue' },
  
  
  { id: 'tiptap',    img: 'cards/tiptap/assets/typewriter.png', label: 'Tip Tap Type' },   
  { id: 'library',   img: 'cards/library/red-lamp.svg', label: 'the red lamp library' },   
  
  
  
  
  
  { id: 'email',     img: 'cards/email/email.png', label: 'email' },   
  
  
  { id: 'calendar',  img: 'cards/calendar/calendar.png', label: 'calendar' },
  
  { id: 'games',     img: 'cards/games/games.png', label: 'arcade' },      
  
  
  
  
  
  
  
  
  
  
]


let SUITES = [
  
  
  
  { id: 'squiggy',  img: 'agents/squiggy/squiggy.png', label: 'squiggy stack — Squiggy + 🏁 monaco + chromebox + 🖥️ cli', agents: ['squiggy'],       cards: ['monaco', 'chromebox', 'cli'] },
  
  
  
  
  
  
  { id: 'pa',       img: 'agents/pa/phone.png',       label: 'PA suite — PA + ✉️ email + 📅 calendar + 🕐 clock', agents: ['pa'],       cards: ['email', 'calendar', 'clock'] },   
  
  { id: 'study',    img: 'cards/learn/learn.png',     label: 'study suite — Learn bot + 📝 learn', agents: ['learnbot'], cards: ['learn'] },
  { id: 'time',     img: 'cards/clock/clock.png',     label: 'clock — 🕐 time · weather · headlines · the traveler', agents: ['timetravel'], cards: ['clock'] },   
  { id: 'psv',      img: 'agents/newsie/newsie-roll-sm.png', label: 'the newsie — 📰 The Port Side View · reads the web clean', agents: ['newsie'], cards: ['scroll'] },   
  { id: 'room',     img: 'cards/aiol/aiol.jpg', label: 'THE ROOM — 💬 AIOL, where the bots argue · S. Trawman keeps the minutes', agents: ['trawman'], cards: ['aioli'] },   
  
  
  
  
  
  
  
  
  { id: 'counter',  img: 'cards/vault/vault.png', label: 'the counter — 🔐 the vault · Vogel files it', agents: ['vogel'], cards: ['vault'] },
  
  
  
  
  
  { id: 'lamp',     img: 'cards/library/red-lamp.svg', label: 'the red lamp library — Dria + 🏮 the stacks', agents: ['dria'], cards: ['library'] },
  { id: 'arcade',   img: 'cards/games/games.png',     label: 'arcade — 🕹️ the gamer + the games',            agents: ['gamer'],         cards: ['games'] },   
  
  
  
  
  
  
  
  
  
  
  
  { id: 'nurse',    img: 'agents/nurse/nurse.png',    label: 'nurse — 📋 chart · consults Vita', agents: ['nurse'], cards: ['clipboard'] },
  { id: 'wellness', img: 'agents/wellness/wellness-icon.png', label: 'wellness — Vita · exercise · food · sleep', agents: ['wellness'], cards: ['exercise', 'food', 'sleep'] },
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
]










const THEME_HOUSE = false























function houseBotFor(skin) {
  const R = window.REG
  
  
  
  
  
  
  const P = window.OZ_PROFILE
  
  if (P && P.suites && P.house === false) return ''
  if (P && P.suites && Object.prototype.hasOwnProperty.call(P, 'houseBot')) return P.houseBot || ''
  const s = skin || document.documentElement.dataset.skin || 'oz'
  if (!THEME_HOUSE) return (R && R.houseFor) ? R.houseFor('oz') : ''
  return ((R && R.houseFor) ? (R.houseFor(s) || R.houseFor('oz')) : '')
}
window.houseBotFor = houseBotFor



;(function applyProfile(){
  const P = window.OZ_PROFILE; if (!P) return
  const okA = id => !P.agents || P.agents.includes(id)
  const okC = id => !P.cards  || P.cards.includes(id)
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  if (P.agents && window.REG && Array.isArray(window.REG.agents)) {
    for (let i = window.REG.agents.length - 1; i >= 0; i--) {
      if (!okA(window.REG.agents[i].id)) window.REG.agents.splice(i, 1)
    }
  }

  NAV   = NAV.filter(n => !n.agent || okA(n.agent))
  CARDS = CARDS.filter(c => okC(c.id))
  SUITES = SUITES.filter(s => !s.agents.length || s.agents.some(okA))   
  if (P.suites) SUITES = SUITES.filter(s => P.suites.includes(s.id))    
  
  
                 .map(s => ({ ...s, agents: s.agents.filter(okA), cards: s.cards.filter(okC) }))
})()




;(function () { const P = window.OZ_PROFILE; if (P && P.cards && P.cards.length === 1) document.documentElement.dataset.solo = '1' })()



let DANGEROUS = [
  { id: 'cli', img: 'cards/cli/cli.png', label: 'cli', danger: 'clioz is a REAL sandboxed shell.\n\nIt runs commands on your machine — caged to ~/Documents/0z/cubby/sandbox (reads run, writes ask first, dangerous stuff is walled). Not a toy.\n\nDo you know what this does?' },
]



if (!window.__TAURI__) {
  DANGEROUS = []
  SUITES = SUITES.map(s => ({ ...s, cards: s.cards.filter(c => c !== 'cli') }))
}
window.OZ_CARD_LIST = CARDS.concat(DANGEROUS)   





function iconHTML(item) {
  const css = item.css || (item.cssRef && window[item.cssRef])
  if (css)      return `<span class="tb-css">${css}</span>`
  if (item.img) return `<img class="tb-png" src="${item.img}" alt="">`
  
  
  
  return `<span class="tb-emoji">${item.emoji || ''}</span>`
}


const activeIds = new Set()   


const openSuites = new Set()




function redrawDrawer() {
  try { if (!restoring && (!window.OZ_PROFILE || window.OZ_PROFILE.suites)) renderSubbarSuites() } catch (_) {}
}






function makeOpenTiles() {
  
  
  
  const DOOR_CARD = { box: 'mc-squiggy', builder: 'mc-grid' }
  const P = window.OZ_PROFILE || {}, fixed = new Set((P.bar || []).concat((P.bar || []).map(id => DOOR_CARD[id]).filter(Boolean)))
  const box = document.createElement('span'); box.className = 'tb-open'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'open on the desk')
  const faceOf = el => {
    const h = el.querySelector(':scope > .card-head, :scope > .ab-head, .card-head'), img = h && h.querySelector('img'), ic = h && h.querySelector('.card-icon')
    return img ? `<img class="tb-png" src="${img.getAttribute('src')}" alt="">` : `<span class="tb-emoji">${String((ic && ic.textContent) || '▢').replace(/[<>&]/g, '')}</span>`
  }
  const sync = () => {
    const desk = document.getElementById('desk'); if (!desk) return
    const open = [...desk.querySelectorAll('.zone > .card[data-card], .zone > .agent-bar[data-agent], #card-stack > .card[data-card], #card-stack > .agent-bar[data-agent]')]
      .filter(el => !fixed.has(el.dataset.card || el.dataset.agent) && el.dataset.agent !== 'toto')
    const sig = open.map(el => el.dataset.card || el.dataset.agent).join('|'); if (box.dataset.ids === sig) return
    box.dataset.ids = sig; box.innerHTML = ''
    open.forEach(el => {
      const id = el.dataset.card || el.dataset.agent, name = el.getAttribute('aria-label') || ((el.querySelector('.card-title') || {}).textContent || '').trim() || id
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tb-btn tb-open-btn active'; b.dataset.open = id
      b.title = name + ' — open; click to close it'; b.setAttribute('aria-label', 'close ' + name); b.innerHTML = faceOf(el)
      b.addEventListener('click', () => {
        if (typeof el._close === 'function') el._close()
        else if (el.classList.contains('agent-bar')) { if (window.toggleAgent) window.toggleAgent(id, false) }
        else if (window.toggleCard) window.toggleCard(id, false)
        setTimeout(sync, 0)
      })
      box.appendChild(b)
    })
  }
  const wire = () => {
    const desk = document.getElementById('desk'), slots = desk ? [...desk.querySelectorAll('.zone'), document.getElementById('card-stack')].filter(Boolean) : []
    if (!slots.length) return setTimeout(wire, 250)
    const mo = new MutationObserver(sync); slots.forEach(s => mo.observe(s, { childList: true })); sync()
  }
  wire()
  return box
}





function tileName(label, id) {
  const head = String(label || id || '').split(' — ')[0].replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim()
  return head || String(id || '')
}
function makeToggle(item) {
  const b = document.createElement('button')
  b.className = 'tb-btn'
  b.dataset.card = item.id
  
  b.setAttribute('aria-label', tileName(item.label, item.id))
  b.title = item.label
  b.innerHTML = iconHTML(item)
  if (activeIds.has(item.id)) b.classList.add('active')
  b.addEventListener('click', () => {
    b.classList.toggle('active')
    const on = b.classList.contains('active')
    on ? activeIds.add(item.id) : activeIds.delete(item.id)
    saveLayout()
    if (item.agent) {   
      if (window.toggleAgent) window.toggleAgent(item.agent, on)
      if (window.markActive) window.markActive(item.agent, on)
    }
    
    
    
    
    
    if (window.toggleAgent && window.toggleAgent(item.id, on)) { redrawDrawer(); return }   
    if (window.toggleCard) window.toggleCard(item.id, on, { icon: item.emoji, label: item.label, img: item.img })
    redrawDrawer()
  })
  return b
}



const subbar = document.getElementById('subbar')
const openDrawers = new Map()   



let restoring = false




const layoutKey = () => 'toto_layout' + (window.OZ_PROFILE && window.OZ_PROFILE.name ? ':' + window.OZ_PROFILE.name : '')
function saveLayout() {
  if (restoring) return
  
  
  
  try { localStorage.setItem(layoutKey(), JSON.stringify({ drawers: [...openDrawers.keys()], active: [...activeIds].filter(id => id !== 'gear' && id !== 'setup'), suites: [...openSuites] })) } catch (_) {}
}


function drawerRow(id, items) {
  const row = document.createElement('div')
  row.className = 'subbar-row'; row.dataset.drawer = id
  ;(typeof items === 'function' ? items() : items).forEach(it => row.appendChild(makeToggle(it)))
  return row
}




function makeTrigger(trigger, items, host, build) {
  const target = host || subbar   
  const b = document.createElement('button')
  b.className = 'tb-btn tb-trigger'
  b.dataset.trigger = trigger.id
  
  b.setAttribute('aria-label', tileName(trigger.label, trigger.id))
  b.title = trigger.label
  b.innerHTML = iconHTML(trigger)
  b.addEventListener('click', () => {
    const row = target.querySelector(`.subbar-row[data-drawer="${trigger.id}"]`)
    if (row) { row.remove(); openDrawers.delete(trigger.id); b.classList.remove('open') }   
    else { target.appendChild((build || drawerRow)(trigger.id, items)); openDrawers.set(trigger.id, items); b.classList.add('open') }
    saveLayout()
  })
  return b
}


if (window.REG) window.REG.onChange(() => openDrawers.forEach((items, id) => {
  const old = subbar.querySelector(`.subbar-row[data-drawer="${id}"]`); if (old) old.replaceWith(drawerRow(id, items))
}))



window.markActive = function (id, on) {
  on ? activeIds.add(id) : activeIds.delete(id)
  document.querySelectorAll(`.tb-btn[data-card="${id}"]`).forEach(b => b.classList.toggle('active', !!on))
  saveLayout()   
  
  
  if (!restoring && (!window.OZ_PROFILE || window.OZ_PROFILE.suites) && typeof renderSubbarSuites === 'function') renderSubbarSuites()   
}




function setThing(id, on) {
  if (window.toggleAgent && window.toggleAgent(id, on)) { if (window.markActive) window.markActive(id, on); return }
  if (window.toggleCard) { try { window.toggleCard(id, on) } catch (_) {} }
}
const suiteIds = s => s.order || [...(s.agents || []), ...(s.cards || [])]   
const suiteOpen = s => suiteIds(s).some(id => activeIds.has(id))







window.OZ_SUITE_STATE = () => SUITES.map(s => ({
  id: s.id, ids: suiteIds(s), intent: openSuites.has(s.id), real: suiteOpen(s),
  live: suiteIds(s).filter(i => activeIds.has(i)),
}))









































window.toggleSuite = function (id, on) { const s = SUITES.find(x => x.id === id); if (!s) return false; if (on === false ? suiteOpen(s) : !suiteOpen(s)) runSuiteToggle(s); try { renderSubbarSuites() } catch (_) {} return true }
function runSuiteToggle(s) {
  if (suiteOpen(s)) {                               
    openSuites.delete(s.id)
    const keep = new Set(); openSuites.forEach(id => { const o = SUITES.find(x => x.id === id); if (o) suiteIds(o).forEach(i => keep.add(i)) })
    suiteIds(s).forEach(id => { if (!keep.has(id)) setThing(id, false) })
  } else {                                          
    openSuites.add(s.id)
    suiteIds(s).forEach(id => setThing(id, true))
  }
}
function makeSuite(s) {
  const b = document.createElement('button')
  b.className = 'tb-btn tb-suite'
  b.title = s.label
  b._suite = s
  b.innerHTML = iconHTML(s)   
  if (openSuites.has(s.id)) b.classList.add('active')
  b.addEventListener('click', () => { runSuiteToggle(s); b.classList.toggle('active', openSuites.has(s.id)); renderSubbarSuites() })   
  return b
}


function itemMeta(id) {
  const c = CARDS.find(x => x.id === id) || DANGEROUS.find(x => x.id === id); if (c) return { id, emoji: c.emoji, img: c.img, label: c.label }
  const n = NAV.find(x => x.id === id); if (n) return { id, emoji: n.emoji, img: n.img, label: n.label }   
  const a = (window.REG ? window.REG.agents : []).find(x => x.id === id); if (a) return a
  return { id, label: id, emoji: '▢' }
}


function subbarItem(id, suite) {
  const m = itemMeta(id)
  const override = suite && suite.cardIcons && suite.cardIcons[id]   
  const drawn = override ? { ...m, css: null, cssRef: null, emoji: null, img: override } : m
  const b = document.createElement('button')
  b.className = 'tb-btn'; b.dataset.card = id; b.title = m.label || id
  
  b.setAttribute('aria-label', tileName(m.label, id))
  b.innerHTML = iconHTML(drawn)
  if (activeIds.has(id)) b.classList.add('active')
  b.addEventListener('click', () => { setThing(id, !activeIds.has(id)); renderSubbarSuites() })   
  return b
}











function drawerStrip() {
  return document.getElementById('greenroom-bar') || (() => {
    const d = document.createElement('div'); d.id = 'greenroom-bar'
    const sb = document.getElementById('subbar'); sb.parentNode.insertBefore(d, sb.nextSibling)
    return d
  })()
}
const GOAT_TRIGGER  = { id: 'goat',      img: 'cards/goat/goat.png',             label: 'GOAT — the big four, and who wins is up to you' }
const GREEN_TRIGGER = { id: 'greenroom', img: 'cards/greenroom/greenroom.png',   label: 'green room — every bot' }
const DECK_TRIGGER  = { id: 'deck',      img: 'cards/deck/deck.png',             label: 'the deck — every card' }

















const SUITES_TRIGGER = { id: 'suites', img: 'shell/icons/gentrified.png', label: 'suites — the street: every door a whole shop' }
function suitesRow() {
  const row = document.createElement('div')
  row.className = 'subbar-row'; row.dataset.drawer = 'suites'
  
  TOPROW.filter(s => s.kind === 'suite').forEach(slot => { const s = SUITES.find(x => x.id === slot.id); if (s) row.appendChild(makeSuite(s)) })
  const named = new Set(TOPROW.map(s => s.id))   
  SUITES.filter(s => !named.has(s.id)).forEach(s => row.appendChild(makeSuite(s)))
  return row
}







const SKIN_FACES = {
  
  
  
  
  oz:        { img: 'shell/icons/home.png' },       
  unicorn:   { img: 'shell/icons/unicorn.png' },    
  
  
  
  
  
  
  
  
  
  
  
  
  clinical:  { img: 'shell/icons/nurse-cap.svg' },   
  corporate: { img: 'shell/icons/suit.png' },       
  orange:    { img: 'agents/bleep/bleep.jpg' },     
}














function makeSkinDropdown() {
  const cur = localStorage.getItem('toto_skin') || document.documentElement.dataset.skin || 'oz'
  const sel = document.createElement('select')
  sel.className = 'tb-skin tb-skinsel'
  sel.title = 'skin — re-dress the whole app'
  sel.setAttribute('aria-label', 'skin — re-dress the whole app')
  
  
  const face = document.createElement('button')
  face.appendChild(document.createElement('selectedcontent'))
  sel.appendChild(face)
  SKINS.forEach(s => {
    const o = document.createElement('option')
    o.value = s.id; o.selected = s.id === cur
    
    
    o.innerHTML = iconHTML(SKIN_FACES[s.id] || { emoji: '🎨' }) + `<span class="tb-skinword">${s.label}</span>`
    sel.appendChild(o)
  })
  sel.addEventListener('change', () => window.setSkin(sel.value))
  return sel
}


const botItem = id => { const a = (window.AGENT_DATA && window.AGENT_DATA[id]) || {}, ic = a.icon || {}
  return { id, css: ic.css, cssRef: ic.cssRef, img: ic.img, emoji: ic.emoji || '●', label: a.name || id } }













const seatOf = id => { const n = window.AGENT_DATA && window.AGENT_DATA[id] && window.AGENT_DATA[id].seat
  return typeof n === 'number' ? n : 999 }
const goatIds = () => ((window.REG && window.REG.withCap) ? window.REG.withCap('goat') : [])
  .slice().sort((a, b) => seatOf(a) - seatOf(b) || (a < b ? -1 : 1))
const goatCast = () => goatIds().filter(id => window.AGENT_DATA && window.AGENT_DATA[id]).map(botItem)








const greenCast = () => { const goat = new Set(goatIds())
  return (window.OZ_PROFILE && window.OZ_PROFILE.agents || [])
    .filter(id => !goat.has(id))
    
    
    
    
    
    .filter(id => window.AGENT_BARS && window.AGENT_BARS[id])
    .map(botItem) }










const deckCast = () => {
  const P = window.OZ_PROFILE
  const extra = (P && Array.isArray(P.cards))
    ? NAV.filter(n => P.cards.indexOf(n.id) >= 0 && !CARDS.some(c => c.id === n.id))
    : []
  const face = (P && P.cardIcons) || {}
  return [...CARDS, ...DANGEROUS, ...extra].map(c => face[c.id] ? { ...c, img: face[c.id], emoji: null } : c)
}

function renderSubbarSuites() {
  
  
  
  
  
  if (window.OZ_PROFILE && (window.OZ_PROFILE.lean || window.OZ_PROFILE.subbar === false)) {
    subbar.innerHTML = ''; subbar.style.display = 'none'; return
  }
  subbar.innerHTML = ''
  
  
  const houseBot = houseBotFor()   
  if (houseBot && (!window.OZ_PROFILE || window.OZ_PROFILE.suites)) {   
    const house = document.createElement('div'); house.className = 'subbar-suite'; house.title = houseBot + ' — the house bot'
    house.appendChild(subbarItem(houseBot)); subbar.appendChild(house)
  }
  const seen = new Set()                                          
  if (houseBot) seen.add(houseBot)                                
  SUITES.forEach(s => {
    if (!openSuites.has(s.id)) return               
    
    
    const ids = suiteIds(s).concat((s.also || []).filter(id => activeIds.has(id))).filter(id => !seen.has(id))
    if (!ids.length) return
    const g = document.createElement('div'); g.className = 'subbar-suite'; g.title = s.label
    ids.forEach(id => { seen.add(id); g.appendChild(subbarItem(id, s)) })   
    subbar.appendChild(g)
  })
  
  
  
  const covered = new Set()
  if (houseBot) covered.add(houseBot)
  
  SUITES.forEach(s => { if (openSuites.has(s.id)) suiteIds(s).concat(s.also || []).forEach(id => covered.add(id)) })
  const isCard = id => CARDS.some(c => c.id === id) || DANGEROUS.some(d => d.id === id)
  
  
  
  
  
  
  
  
  
  const isBot = id => ((window.REG && window.REG.agents) || []).some(a => a && a.id === id)
  const loose = [...activeIds].filter(id => id !== 'deck' && !covered.has(id) && (isCard(id) || isBot(id)))
  if (loose.length) {
    const g = document.createElement('div'); g.className = 'subbar-suite'; g.title = 'open cards'
    loose.forEach(id => g.appendChild(subbarItem(id)))
    subbar.appendChild(g)
  }
  document.querySelectorAll('.tb-suite').forEach(b => { if (b._suite) b.classList.toggle('active', openSuites.has(b._suite.id)) })
}



function makeDrawerToggle() {
  const b = document.createElement('button'); b.className = 'tb-btn tb-drawer active'
  b.title = 'drawer — show / hide the open suites'
  b.innerHTML = iconHTML({ img: 'cards/drawer/drawer.png', label: 'drawer' })
  b.addEventListener('click', () => { const hidden = subbar.classList.toggle('hidden'); b.classList.toggle('active', !hidden) })
  return b
}




const SKINS = [
  { id: 'oz',        label: 'oz' },         
  { id: 'unicorn',   label: 'unicorn' },    
  { id: 'clinical',  label: 'clinical' },   
  { id: 'corporate', label: 'corporate' },  
  { id: 'orange',    label: '******' },     
]



const ZOOM_ICONS = {
  oz:      ['shell/zoom/strawberry.png', 'shell/zoom/blueberry.png'],   
  unicorn: ['shell/zoom/cake.png',       'shell/zoom/potion.png'],      
  _:       ['＋', '－'],                                                  
}


let _zoomGrow, _zoomShrink

let _a11yRow = null


function applyZoomIcons(skin) {
  const [big, little] = ZOOM_ICONS[skin] || ZOOM_ICONS._
  const glyph = v => /\.png$/.test(v) ? iconHTML({ img: v }) : iconHTML({ emoji: v })
  if (_zoomGrow)   _zoomGrow.innerHTML   = glyph(big)
  if (_zoomShrink) _zoomShrink.innerHTML = glyph(little)
}
















const skinIconsOf = id => (window.AGENT_DATA && window.AGENT_DATA[id] && window.AGENT_DATA[id].skinIcons) || null
const dressedBots = () => Object.keys(window.AGENT_DATA || {}).filter(id => skinIconsOf(id))
function applyBotIcons(skin) {
  let painted = false
  dressedBots().forEach(id => {
    const wardrobe = skinIconsOf(id)
    const d = window.AGENT_DATA[id] || {}
    const src = wardrobe[skin] || (d.icon && d.icon.img) || ''
    if (!src) return
    const cs = SUITES.find(s => s.id === id); if (cs) cs.img = src                                    
    const ca = window.REG && window.REG.agents && window.REG.agents.find(a => a.id === id); if (ca) ca.img = src   
    document.querySelectorAll('.tb-suite').forEach(b => { if (b._suite && b._suite.id === id) b.innerHTML = iconHTML(b._suite) })   
    if (window.setAgentIcon) window.setAgentIcon(id, src)                                             
    painted = true
  })
  if (!painted) return
  openDrawers.forEach((items, id) => { const old = subbar.querySelector(`.subbar-row[data-drawer="${id}"]`); if (old) old.replaceWith(drawerRow(id, items)) })   
  
  
  
  if (typeof renderSubbarSuites === 'function') renderSubbarSuites()
}



const BRAIN_ICONS = {
  oz:        'agents/brain/brain-tin.png',      
  unicorn:   'agents/brain/brain.png',          
  clinical:  'agents/brain/brain-human.png',    
  corporate: 'agents/brain/brain-walnut.png',   
  
  
  
  
  orange:    'agents/brain/brain-human.png',    
}
function applyBrainIcon(skin) {
  const src = BRAIN_ICONS[skin] || BRAIN_ICONS.unicorn
  const bs = SUITES.find(s => s.id === 'brain'); if (bs) bs.img = src
  document.querySelectorAll('.tb-suite').forEach(b => { if (b._suite && b._suite.id === 'brain') b.innerHTML = iconHTML(b._suite) })
  
  
  
  
  document.querySelectorAll('.tb-btn[data-card] img.tb-png').forEach(img => {
    if (/agents\/brain\/brain[-.]/.test(img.getAttribute('src') || '')) img.src = src
  })
}



const FANTASY_SKINS = new Set(['oz', 'unicorn'])




window.skinTier  = name => { const s = name || document.documentElement.dataset.skin; return FANTASY_SKINS.has(s) ? 'fantasy' : s === 'orange' ? 'orange' : 'clean' }
window.isFantasy = () => window.skinTier() === 'fantasy'


function applySkin(name) {
  document.documentElement.dataset.skin = name
  document.documentElement.dataset.tier = window.skinTier(name)
  try { localStorage.setItem('toto_skin', name) } catch (_) {}
  applyZoomIcons(name)
  applyBotIcons(name)
  applyBrainIcon(name)
  const sel = document.querySelector('.tb-skin'); if (sel && sel.value !== name) sel.value = name
  window.dispatchEvent(new CustomEvent('skinchange', { detail: { skin: name, tier: window.skinTier(name) } }))
}


window.setSkin = function (name) {
  applySkin(name)
  
  
  
  try {
    if (localStorage.getItem('clock-theme-user') !== '1') {
      const face = { oz: 'retro', corporate: 'mod', clinical: 'mod', unicorn: 'flip', orange: 'flip' }[name]
      if (face) localStorage.setItem('clock-theme', face)
    }
  } catch (_) {}
}
function makeSkinPicker() {
  const cur = localStorage.getItem('toto_skin') || document.documentElement.dataset.skin || 'oz'
  const sel = document.createElement('select')
  sel.className = 'tb-skin'; sel.title = 'skin — re-dress the whole app'
  sel.innerHTML = SKINS.map(s => `<option value="${s.id}"${s.id === cur ? ' selected' : ''}>${s.label}</option>`).join('')
  sel.addEventListener('change', () => window.setSkin(sel.value))
  return sel
}











const TOPROW = [
  
  
  
  { kind: 'suite',  id: 'nurse'    },   
  { kind: 'suite',  id: 'wellness' },   
  { kind: 'suite',  id: 'study'    },   
  { kind: 'suite',  id: 'time'     },   
  { kind: 'suite',  id: 'pa'       },   
  { kind: 'suite',  id: 'psv'      },   
  { kind: 'suite',  id: 'lamp'     },   
  { kind: 'suite',  id: 'arcade'   },   
  { kind: 'suite',  id: 'room'     },   
  { kind: 'suite',  id: 'counter'  },   
                                        
  { kind: 'suite',  id: 'squiggy'  },   
  
  
  
  
  
]
function mountTopRow(bar) {
  const navById   = id => NAV.find(n => n.id === id)
  const suiteById = id => SUITES.find(s => s.id === id)
  for (const slot of TOPROW) {
    if (slot.kind === 'nav')    { const n = navById(slot.id);   if (n) bar.appendChild(makeToggle(n)) }
    else if (slot.kind === 'suite')  { const s = suiteById(slot.id); if (s) bar.appendChild(makeSuite(s)) }
    else if (slot.kind === 'deck')   bar.appendChild(makeToggle({ id: 'deck', img: 'cards/deck/deck.png', label: 'cards — open the deck' }))
    else if (slot.kind === 'drawer') bar.appendChild(makeDrawerToggle())   
  }
  
  const named = new Set(TOPROW.map(s => s.id).filter(Boolean))
  NAV.filter(n => !named.has(n.id) && !n.deluxe).forEach(n => bar.appendChild(makeToggle(n)))   
  SUITES.filter(s => !named.has(s.id)).forEach(s => bar.appendChild(makeSuite(s)))
}




function makeColumnsToggle() {
  const b = document.createElement('button'); b.className = 'tb-btn tb-cols'; b.type = 'button'
  const ONE = '<img src="cards/scroll/art/col1.png" class="tb-col" alt="">'
  const read = () => { try { return localStorage.getItem('scroll-cols') === 'one' ? 'one' : 'cols' } catch (_) { return 'cols' } }
  const paint = () => { const one = read() === 'one'; b.innerHTML = one ? ONE : ONE + ONE + ONE
    b.title = one ? 'reader — one column (tap for three)' : 'three columns (tap for the one-column reader)'; b.setAttribute('aria-label', b.title) }
  paint()
  b.addEventListener('click', () => {
    const next = read() === 'one' ? 'cols' : 'one'
    try { localStorage.setItem('scroll-cols', next) } catch (_) {}
    paint()
    try { if (window.SF_APPLY_COLS) window.SF_APPLY_COLS() } catch (_) {}
    try { document.querySelectorAll('iframe').forEach(f => { try { f.contentWindow && f.contentWindow.SF_APPLY_COLS && f.contentWindow.SF_APPLY_COLS() } catch (_) {} }) } catch (_) {}
  })
  return b
}




function mountHouseSlot(bar) {
  const slot = document.createElement('span'); slot.className = 'tb-house'
  const paint = () => {
    const hb = houseBotFor(), a = (window.AGENT_DATA && window.AGENT_DATA[hb]) || {}, ic = a.icon || {}
    slot.innerHTML = ''
    slot.appendChild(makeToggle({ id: hb, css: ic.css, cssRef: ic.cssRef, img: ic.img, emoji: ic.emoji || '●', label: (a.name || hb) + ' — the house bot' }))
  }
  paint(); bar.appendChild(slot)
  window.addEventListener('skinchange', () => { paint(); if (typeof renderSubbarSuites === 'function') renderSubbarSuites() })
}

















function mountSkinSeat(bar) {
  const slot = document.createElement('span'); slot.className = 'tb-skinseat'
  const paint = () => {
    slot.innerHTML = ''
    const R = window.REG; if (!R || !R.houseFor) return
    const id = R.houseFor(document.documentElement.dataset.skin || 'oz')
    if (!id || id === R.houseFor('oz')) return              
    const allowed = window.OZ_PROFILE && window.OZ_PROFILE.agents
    if (allowed && !allowed.includes(id)) return            
    const a = (window.AGENT_DATA && window.AGENT_DATA[id]) || {}, ic = a.icon || {}
    slot.appendChild(makeToggle({ id, css: ic.css, cssRef: ic.cssRef, img: ic.img,
      emoji: ic.emoji || '●', label: (a.name || id) + " — this skin's bot" }))
  }
  paint(); bar.appendChild(slot)
  window.addEventListener('skinchange', paint)
}





function mountTopbar() {
  const bar = document.getElementById('topbar')

  
  

  
  
  const P = window.OZ_PROFILE
  if (P && P.suites) {
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    ;(Array.isArray(P.bar) ? P.bar : []).forEach(id => {
      const c = CARDS.find(x => x.id === id) || DANGEROUS.find(x => x.id === id) || NAV.find(x => x.id === id)
      if (!c) return
      const face = (P.cardIcons || {})[c.id]
      bar.appendChild(makeToggle({ id: c.id, emoji: face ? null : c.emoji, img: face || c.img, label: c.label }))
    })
    
    if (houseBotFor()) mountHouseSlot(bar)
    
    
    
    
    
    
    
    
    if (P.suitesOnBar) SUITES.forEach(s => bar.appendChild(makeSuite(s)))
    else bar.appendChild(makeTrigger(SUITES_TRIGGER, null, drawerStrip(), suitesRow))
    
    
    
    ;(function () {
      
      
      const inSuites = new Set(); SUITES.forEach(s => (s.cards || []).concat(s.also || []).forEach(c => inSuites.add(c)))
      const placed = new Set(Array.isArray(P.bar) ? P.bar : [])   
      ;(P.cards || []).filter(id => !inSuites.has(id) && !placed.has(id)).forEach(id => {
        
        
        
        
        
        const c = CARDS.find(x => x.id === id) || DANGEROUS.find(x => x.id === id) ||
                  NAV.find(x => x.id === id) || { id, emoji: '▢', label: id }
        
        const face = (P.cardIcons || {})[c.id]
        bar.appendChild(makeToggle({ id: c.id, emoji: face ? null : c.emoji, img: face || c.img, label: c.label }))
      })
    })()
    
    
    
    const covered = new Set(); SUITES.forEach(s => suiteIds(s).forEach(id => covered.add(id)))
    
    
    
    
    
    
    ;(function () { const hb = houseBotFor(); if (hb) covered.add(hb) })()
    
    
    
    ;(P.greenroom || P.barBots === false ? [] : (P.agents || [])).filter(id => !covered.has(id)).forEach(id => {
      const a = (window.AGENT_DATA && window.AGENT_DATA[id]) || {}, ic = a.icon || {}
      bar.appendChild(makeToggle({ id, css: ic.css, cssRef: ic.cssRef, img: ic.img, emoji: ic.emoji || '●', label: a.name || id }))
    })
  } else if (P) {
    
    
    
    
    
    
    
    
    
    
    
    const barOrder = (!P.lean && Array.isArray(P.bar)) ? P.bar : null
    if (barOrder) barOrder.forEach(id => {
      
      
      
      
      
      
      
      
      
      const c = CARDS.find(x => x.id === id) || DANGEROUS.find(x => x.id === id) ||
                NAV.find(x => x.id === id) ||
                ((P.cardIcons || {})[id] ? { id, emoji: '▢', label: id } : null)
      if (c) {   
        const face = (P.cardIcons || {})[c.id]
        bar.appendChild(makeToggle({ id: c.id, emoji: face ? null : c.emoji, img: face || c.img, label: c.label }))
        return
      }
      
      
      
      
      
      if (id === 'deck')   { bar.appendChild(makeTrigger(DECK_TRIGGER,  deckCast,  drawerStrip())); return }   
      if (id === 'bots')   { bar.appendChild(makeTrigger(GREEN_TRIGGER, greenCast, drawerStrip())); return }   
      if (id === 'goat')   { bar.appendChild(makeTrigger(GOAT_TRIGGER,  goatCast,  drawerStrip())); return }   
      if (id === 'drawer') { bar.appendChild(makeDrawerToggle()); return }
      const a = (window.AGENT_DATA && window.AGENT_DATA[id]) || null   
      if (a) { const ic = a.icon || {}
        bar.appendChild(makeToggle({ id, css: ic.css, cssRef: ic.cssRef, img: ic.img, emoji: ic.emoji || '●', label: a.name || id })) }
    })
    if (barOrder && P.openTiles) bar.appendChild(makeOpenTiles())   
    
    
    
    
    
    
    
    
    
    
    
    
    
    if (!barOrder && !P.lean) (P.cards || []).forEach(id => {
      
      
      
      const c = CARDS.find(x => x.id === id) || DANGEROUS.find(x => x.id === id) ||
                NAV.find(x => x.id === id) || { id, emoji: '▢', label: id }
      
      
      
      const face = (P.cardIcons || {})[c.id]
      bar.appendChild(makeToggle({ id: c.id, emoji: face ? null : c.emoji, img: face || c.img, label: c.label }))
    })
    
    
    
    
    
    if (P.lean) bar.appendChild(makeToggle({ id: 'gear', img: P.gearIcon || 'agents/bot/reporter-sm.png', label: 'the machines — API · HIL · your keys' }))   
    
    const leanNoKey = P.lean && (() => { try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if ((window.REG && window.REG.providers
                ? new RegExp('^toto_(' + window.REG.providers.map(function (p) { return p.id }).join('|') + ')_key$')
                : /^toto_[a-z]+_key$/).test(k) && localStorage.getItem(k)) return false } return true } catch (_) { return true } })()
    ;(leanNoKey || barOrder ? [] : (P.agents || [])).forEach(id => {
      const a = (window.AGENT_DATA && window.AGENT_DATA[id]) || {}, ic = a.icon || {}
      
      
      bar.appendChild(makeToggle({ id, css: ic.css, cssRef: ic.cssRef, img: ic.img, emoji: ic.emoji || '●', label: a.name || id }))
    })
  } else {
    
    
    
    
    
    mountHouseSlot(bar)
    bar.appendChild(makeTrigger(SUITES_TRIGGER, null, drawerStrip(), suitesRow))
  }

  
  
  
  
  
  

  
  
  

  
  
  
  if (!P) {
    bar.appendChild(makeDrawerToggle())
    bar.appendChild(makeTrigger(DECK_TRIGGER,  deckCast,  drawerStrip()))
    bar.appendChild(makeTrigger(GREEN_TRIGGER, greenCast, drawerStrip()))
    bar.appendChild(makeTrigger(GOAT_TRIGGER,  goatCast,  drawerStrip()))
  } else if ((P.drawer || P.deck) && !P.lean) {
    
    
    
    
    const owns = Array.isArray(P.bar) && !P.suites   
    if (P.drawer && !owns) bar.appendChild(makeDrawerToggle())
    
    
    
    
    if (P.deck && !owns) bar.appendChild(makeTrigger(DECK_TRIGGER, deckCast, drawerStrip()))
  }
  
  
  
  
  
  
  
  
  
  if (P && P.greenroom && !P.lean) {
    
    
    const owns = Array.isArray(P.bar) && !P.suites
    if (!owns) {
      bar.appendChild(makeTrigger(DECK_TRIGGER,  deckCast,  drawerStrip()))
      bar.appendChild(makeTrigger(GREEN_TRIGGER, greenCast, drawerStrip()))
      bar.appendChild(makeTrigger(GOAT_TRIGGER,  goatCast,  drawerStrip()))
    }
  }

  
  
  
  
  
  mountSkinSeat(bar)

  
  
  
  
  
  
  
  
  const kbd = document.createElement('button')
  kbd.className = 'tb-btn tb-kbd'
  kbd.title = 'focus mode (F6) — travel without the mouse: arrows walk (← is back) · Tab hops big · Enter dives in · Esc climbs out · G grabs a tool, card, or slider (latch — G again lets go) · R reads aloud · ? shows the key map'
  kbd.innerHTML = '<span class="tb-emoji tb-youarehere">⌖</span>'
  const kbdPaint = () => kbd.classList.toggle('active', !!(window.OZ_KBD && window.OZ_KBD.on()))
  kbd.addEventListener('click', () => { if (window.OZ_KBD) { window.OZ_KBD.toggle(); kbdPaint() } })
  setTimeout(kbdPaint, 0)   

  const spacer = document.createElement('div')
  spacer.className = 'tb-spacer'
  bar.appendChild(spacer)

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  {
    const a11yRow = document.createElement('div')
    a11yRow.className = 'subbar-row'; a11yRow.dataset.drawer = 'a11y'
    bar.appendChild(makeTrigger(
      
      
      
      
      
      
      { id: 'a11y', img: 'shell/icons/wx/eyeball.png', label: 'accessibility — focus mode · themes · text size · chunky targets' },
      null, drawerStrip(), () => a11yRow))
    a11yRow.appendChild(kbd)
    a11yRow.appendChild(makeSkinDropdown())   
    _a11yRow = a11yRow                        
  }

  
  
  
  const zoomBtn = (title, step, cls) => {
    const b = document.createElement('button')
    b.className = 'tb-btn ' + cls; b.title = title
    b.innerHTML = `<span class="tb-emoji"></span>`
    b.addEventListener('click', () => window.zoomBy && window.zoomBy(step))
    return b
  }
  
  _zoomGrow   = zoomBtn('eat me — bigger', 0.1, 'tb-zoom-grow')
  _zoomShrink = zoomBtn('drink me — smaller', -0.1, 'tb-zoom-shrink')
  const eyeSeat = _a11yRow   
  eyeSeat.appendChild(_zoomGrow); eyeSeat.appendChild(_zoomShrink)   

  
  
  const chunky = document.createElement('button')
  chunky.className = 'tb-btn tb-chunky'
  chunky.title = 'chunky — fatter buttons and sliders (size stays the same, targets get bigger)'
  chunky.innerHTML = '<span class="tb-emoji tb-chunky-glyph">▮</span>'
  const chunkyPaint = () => chunky.classList.toggle('active', document.body.classList.contains('chunky'))
  chunky.addEventListener('click', () => {
    const on = !document.body.classList.contains('chunky')
    document.body.classList.toggle('chunky', on)
    try { localStorage.setItem('oz_chunky', on ? '1' : '0') } catch (_) {}
    chunkyPaint()
  })
  try { if (localStorage.getItem('oz_chunky') === '1') document.body.classList.add('chunky') } catch (_) {}
  setTimeout(chunkyPaint, 0)
  _a11yRow.appendChild(chunky)   

  
  
  
  bar.appendChild(makeToggle({ id: 'commons', img: 'skin/commons-tree.jpg', label: 'the Commons — notes and files passed between apps' }))   
  if (!(window.OZ_PROFILE && window.OZ_PROFILE.lean)) bar.appendChild(makeToggle({ id: 'gear', img: 'cards/gear/gear.png', label: 'settings' }))
}

mountTopbar()










;(function () {
  
  const tops = new WeakMap()   
  const acc = new WeakMap()    
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  let quiet = 0
  
  
  
  
  
  
  
  
  
  
  
  
  
  const topChrome = () => { try { const p = window.OZ_FRAME && window.parent !== window && window.parent.OZ_CHROME; return p && p.gated ? p : null } catch (_) { return null } }
  
  
  
  
  
  
  
  const P_CH = window.OZ_PROFILE && window.OZ_PROFILE.chromeHide
  const MODES = ['auto', 'scroll', 'never']
  
  
  const chromeMode = () => { if (!P_CH) return 'scroll'; let m = ''; try { m = localStorage.getItem('oz_chrome_mode') || '' } catch (_) {} return MODES.indexOf(m) > -1 ? m : (MODES.indexOf(P_CH) > -1 ? P_CH : 'auto') }
  
  const set = (away, own) => {
    const mode = chromeMode()
    if (mode === 'never') away = false
    else if (mode === 'auto' && !own) return
    const cur = document.documentElement.dataset.chrome === 'away'
    if (cur === !!away) return                       
    if (away) document.documentElement.dataset.chrome = 'away'
    else delete document.documentElement.dataset.chrome
    quiet = Date.now() + 320                         
  }
  
  
  
  
  
  
  
  
  let lastHuman = 0
  const human = () => { lastHuman = Date.now() }
  window.addEventListener('touchstart', human, { passive: true })
  window.addEventListener('touchmove', human, { passive: true })
  
  
  
  
  
  
  
  const gesture = { y: null, scrolled: false }
  const gStart = y => { gesture.y = y; gesture.scrolled = false }
  const gMove = y => {
    if (gesture.y == null || gesture.scrolled) return
    const dy = y - gesture.y
    if (dy < -28) { gesture.y = y; set(true) }         
    else if (dy > 12) { gesture.y = y; set(false) }    
  }
  const gEnd = () => { gesture.y = null }
  window.addEventListener('touchstart', e => {
    const t0 = e.touches && e.touches[0]; const el = e.target
    const onChrome = el && el.closest && el.closest('#topbar, #subbar, #greenroom-bar, input, textarea, select, [contenteditable]')
    if (t0 && !onChrome) gStart(t0.clientY); else gesture.y = null
  }, { passive: true })
  window.addEventListener('touchmove', e => { const t0 = e.touches && e.touches[0]; if (t0) gMove(t0.clientY) }, { passive: true })
  window.addEventListener('touchend', gEnd, { passive: true })
  window.addEventListener('touchcancel', gEnd, { passive: true })
  
  
  
  
  
  
  window.addEventListener('wheel', human, { passive: true, capture: true })
  document.addEventListener('scroll', e => {
    if (Date.now() - lastHuman > 1200) {   
      const t0 = e.target === document ? (document.scrollingElement || document.documentElement) : e.target
      if (t0 && typeof t0.scrollTop === 'number') tops.set(t0, t0.scrollTop)
      return
    }
    const t = e.target === document ? (document.scrollingElement || document.documentElement) : e.target
    if (!t || typeof t.scrollTop !== 'number') return
    gesture.scrolled = true                    
    
    
    if (Date.now() < quiet) { tops.set(t, t.scrollTop); return }
    
    
    
    
    
    
    const seen = tops.has(t)
    const last = tops.get(t) || 0, now = t.scrollTop
    tops.set(t, now)
    if (!seen) return
    if (now <= 0) { acc.set(t, 0); return set(false) }   
    const d = now - last
    
    
    
    
    const prev = acc.get(t) || 0
    const run = (prev > 0 && d > 0) || (prev < 0 && d < 0) ? prev + d : d
    acc.set(t, run)
    if (run > 24) { acc.set(t, 0); set(true) }        
    else if (run < -8) { acc.set(t, 0); set(false) }  
  }, { capture: true, passive: true })
  
  window.addEventListener('keydown', () => set(false))
  window.addEventListener('focusin', e => { if (e.target && e.target.closest && e.target.closest('#topbar, #subbar, #greenroom-bar')) set(false) })
  
  window.addEventListener('mousemove', e => { if (e.clientY < 8) set(false) }, { passive: true })

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const DWELL_MS = 140, STEP_MS = 120, LEAVE_MS = 420, LIP = 6
  const BARS = '#topbar, #subbar, #greenroom-bar'
  const ALL = ['topbar', 'subbar', 'greenroom-bar']
  const root = document.documentElement
  const inBars = el => !!(el && el.closest && el.closest(BARS))
  const isAuto = () => chromeMode() === 'auto'
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch (_) { return false } }
  const keyIn = () => { const a = document.activeElement; if (!inBars(a)) return false; try { return a.matches(':focus-visible') || a.matches('select:open') } catch (_) { return true } }
  
  const levels = () => ALL.map(id => document.getElementById(id)).filter(b => b && b.childElementCount && !b.classList.contains('hidden'))
  let k = 0, full = false          
  let frameUp = null               
  const paint = () => {
    const L = levels()
    ALL.forEach(id => { const b = document.getElementById(id); if (!b) return; const i = L.indexOf(b); b.classList.toggle('oz-stair-off', isAuto() && !full && !(i > -1 && i < k)) })
    if (isAuto()) set(k === 0 && !full && !frameUp, true)   
  }
  const setK = n => { const L = levels(); k = Math.max(0, Math.min(n, L.length)); full = k >= L.length && L.length > 0; paint() }
  
  const frameAt = x => {
    const fs = Array.from(document.querySelectorAll('#desk iframe')).map(f => [f, f.getBoundingClientRect()]).filter(([, r]) => r.width > 0 && x >= r.left && x <= r.right).sort((a, b) => a[1].top - b[1].top)
    for (const [f] of fs) { try { const w = f.contentWindow; if (w && w.OZ_FRAME && w.OZ_CHROME) return f } catch (_) {} }
    return null
  }
  
  const stairsBottom = () => {
    let b = (k === 0 && !full && !frameUp) ? LIP : 0
    levels().forEach(el => { if (!el.classList.contains('oz-stair-off')) { const r = el.getBoundingClientRect(); if (r.height) b = Math.max(b, r.bottom) } })
    if (frameUp) { try { const fr = frameUp.frameElement.getBoundingClientRect(); ALL.forEach(id => { const e = frameUp.document.getElementById(id); if (e) { const r = e.getBoundingClientRect(); if (r.height) b = Math.max(b, fr.top + r.bottom) } }) } catch (_) { frameUp = null } }
    return b
  }
  
  const watched = new WeakSet()
  const watchFrame = f => { try { const w = f.contentWindow; if (!w || watched.has(w)) return; watched.add(w); w.addEventListener('mousemove', e => { const r = f.getBoundingClientRect(); at(r.left + e.clientX, r.top + e.clientY, e.buttons) }, { passive: true }) } catch (_) {} }
  let stepT = 0, dwellT = 0, leaveT = 0, onStairs = false, lastX = 0
  function climb () {   
    clearTimeout(stepT); stepT = 0
    if (!isAuto()) return
    if (!full && levels().length) setK(k + 1)   
    else if (!frameUp) {
      const f = frameAt(lastX), w = f && f.contentWindow
      try { if (w && w.OZ_CHROME.hidden()) { w.OZ_CHROME.reveal(); frameUp = w; watchFrame(f); paint() } } catch (_) {}
      return   
    } else return
    if (still()) return climb()
    stepT = setTimeout(() => { stepT = 0; if (onStairs) climb() }, STEP_MS)
  }
  function fold () {    
    clearTimeout(stepT); stepT = 0
    if (!isAuto() || keyIn()) return
    if (frameUp) { try { frameUp.OZ_CHROME.conceal() } catch (_) {} frameUp = null; paint() }
    else if (full || k > 0) setK((full ? levels().length : k) - 1)
    else return
    if (still()) return fold()
    stepT = setTimeout(() => { stepT = 0; if (!onStairs) fold() }, STEP_MS)
  }
  const showAll = () => { clearTimeout(leaveT); leaveT = 0; setK(levels().length) }
  const hideAll = () => { clearTimeout(dwellT); dwellT = 0; clearTimeout(stepT); stepT = 0; if (keyIn()) return; if (frameUp) { try { frameUp.OZ_CHROME.conceal() } catch (_) {} frameUp = null } setK(0) }
  
  
  
  let dragging = false
  window.addEventListener('dragstart', () => { dragging = true }, true)
  window.addEventListener('dragover', () => { dragging = true; if (leaveT) { clearTimeout(leaveT); leaveT = 0 } }, true)
  const dragDone = e => { dragging = false; if (isAuto() && e && typeof e.clientX === 'number' && (e.clientX || e.clientY)) at(e.clientX, e.clientY, 0) }
  window.addEventListener('dragend', dragDone, true); window.addEventListener('drop', dragDone, true)
  
  function at (x, y, b) {
    if (!isAuto()) return
    lastX = x
    onStairs = y <= stairsBottom()
    if ((b || dragging) && !onStairs) { if (leaveT) { clearTimeout(leaveT); leaveT = 0 } if (dwellT) { clearTimeout(dwellT); dwellT = 0 } return }
    if (onStairs) {
      clearTimeout(leaveT); leaveT = 0
      if (k === 0 && !full) { if (!dwellT) dwellT = setTimeout(() => { dwellT = 0; if (onStairs) climb() }, still() ? 0 : DWELL_MS) }
      else if (!stepT) stepT = setTimeout(() => { stepT = 0; if (onStairs) climb() }, STEP_MS)   
    } else {
      if (dwellT) { clearTimeout(dwellT); dwellT = 0 }
      if ((k > 0 || full || frameUp) && !leaveT) leaveT = setTimeout(() => { leaveT = 0; if (!onStairs) fold() }, LEAVE_MS)
    }
  }
  
  const lip = document.createElement('div'); lip.id = 'oz-chrome-lip'; lip.setAttribute('aria-hidden', 'true')
  const mountLip = () => { if (!lip.isConnected && document.body) document.body.appendChild(lip) }
  if (document.body) mountLip(); else document.addEventListener('DOMContentLoaded', mountLip)
  let pend = null
  window.addEventListener('mousemove', e => {
    if (!isAuto()) return
    if (pend) { pend = e; return }
    pend = e
    requestAnimationFrame(() => { const ev = pend; pend = null; if (ev) at(ev.clientX, ev.clientY, ev.buttons) })
  }, { passive: true })
  document.addEventListener('mouseleave', () => { if (isAuto()) at(lastX, 1e9) })   
  
  
  
  
  
  
  document.addEventListener('mouseover', e => {
    const f = e.target; if (!isAuto() || !f || f.tagName !== 'IFRAME') return
    let same = false; try { same = !!(f.contentWindow && f.contentWindow.document) } catch (_) {}
    if (same) { watchFrame(f); at(e.clientX, e.clientY, e.buttons) }
    else at(e.clientX, 1e9, e.buttons)
  }, true)
  
  window.addEventListener('keydown', e => {
    if (!isAuto()) return
    if (e.key === 'F6') showAll()
    else if (e.key === 'Escape') { if (k === 0 && !full) showAll(); else if (!inBars(document.activeElement)) hideAll() }
  }, { capture: true })
  window.addEventListener('focusin', e => { if (isAuto() && inBars(e.target)) showAll() })
  window.addEventListener('focusout', e => { if (isAuto() && inBars(e.target) && !inBars(e.relatedTarget)) setTimeout(() => { if (isAuto() && !inBars(document.activeElement) && !onStairs) hideAll() }, 0) })
  
  try { const mo = new MutationObserver(() => { if (isAuto()) paint() }); ALL.forEach(id => { const b = document.getElementById(id); if (b) mo.observe(b, { childList: true }) }) } catch (_) {}
  
  const apply = m => {
    root.dataset.chromeMode = m
    if (m === 'auto') { k = 0; full = false; paint() }
    else { ALL.forEach(id => { const b = document.getElementById(id); if (b) b.classList.remove('oz-stair-off') }); set(false, true) }
  }
  window.OZ_CHROME = {
    gated: !!P_CH,
    mode: chromeMode,
    
    
    setMode: m => {
      if (!P_CH || topChrome() || MODES.indexOf(m) < 0) return chromeMode()
      try { localStorage.setItem('oz_chrome_mode', m) } catch (_) {}
      apply(m)
      
      return m
    },
    follow: () => { if (topChrome()) apply(chromeMode()) },
    show: () => { if (isAuto()) showAll() }, hide: () => { if (isAuto()) hideAll() },
    
    
    hidden: () => isAuto() ? (k === 0 && !full) : root.dataset.chrome === 'away',
    reveal: () => { if (isAuto()) showAll(); else set(false, true) },
    conceal: () => { if (isAuto()) hideAll(); else set(true, true) },
    stairs: () => ({ k, full, frame: frameUp ? frameUp.OZ_FRAME : null, onStairs }),   
  }
  if (P_CH) apply(chromeMode())
})()





;(function foldBarIntoMasthead() {
  const P = window.OZ_PROFILE; if (!(P && P.lean)) return
  let tries = 0
  const tick = setInterval(() => {
    const head = document.querySelector('[data-card="scroll"] .card-head')
    const bar = document.getElementById('topbar')
    if (!head || !bar || !bar.children.length) { if (++tries > 40) clearInterval(tick); return }
    clearInterval(tick)
    
    
    
    
    const boat = head.querySelector('.card-icon-img, .ab-icon, .card-emoji, img') || head.firstChild
    const paperGear = head.querySelector('.card-gear')                 
    const bot   = bar.querySelector('.tb-btn[data-card="gear"]')       
    const skin  = bar.querySelector('.tb-skin')                        
    const zoomG = bar.querySelector('.tb-zoom-grow')
    const zoomS = bar.querySelector('.tb-zoom-shrink')
    if (bot && boat) boat.insertAdjacentElement('afterend', bot)       
    const cols = bar.querySelector('.tb-cols'); if (cols) ((bot || boat) || head).insertAdjacentElement('afterend', cols)   
    
    
    
    if (boat && boat.setAttribute) {
      boat.style.cursor = 'pointer'; boat.setAttribute('role', 'button'); boat.setAttribute('tabindex', '0')
      boat.setAttribute('aria-label', 'back to My View — the paper’s latest edition'); boat.title = 'back to My View'
      const sailHome = () => { try { localStorage.setItem('oz-boat-home', String(Date.now())) } catch (_) {} }
      boat.addEventListener('click', sailHome)
      boat.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); sailHome() } })
    }
    const center = document.createElement('div'); center.className = 'mast-center'   
    ;[zoomS, skin, zoomG].forEach(n => n && center.appendChild(n))
    head.appendChild(center)
    if (paperGear) head.appendChild(paperGear)                         
    const title = head.querySelector('.card-title'); if (title) title.style.display = 'none'   
    bar.innerHTML = ''                                                 
    document.documentElement.setAttribute('data-folded', '1')
  }, 120)
})()


window.addEventListener('message', e => {
  const d = e && e.data; if (!d || d.type !== 'psv-chrome') return
  const head = document.querySelector('[data-card="scroll"] .card-head'); if (!head) return
  head.classList.toggle('chrome-away', !!d.hide)
  
  
  
  try { if (d.hide) document.documentElement.dataset.chrome = 'away'; else delete document.documentElement.dataset.chrome } catch (_) {}
})




window.setSkin(localStorage.getItem('toto_skin') ||
  (window.matchMedia && matchMedia('(prefers-contrast: more)').matches ? 'clinical' : '') ||
  document.documentElement.dataset.skin || 'oz')



function ensureDrawerOpen(trigId, items) {
  if (subbar.querySelector(`.subbar-row[data-drawer="${trigId}"]`)) return
  subbar.appendChild(drawerRow(trigId, items)); openDrawers.set(trigId, items)
  const trig = document.querySelector(`.tb-trigger[data-trigger="${trigId}"]`); if (trig) trig.classList.add('open')
}
function defaultView() {
  
  
  
  
  
  
  
  const open = (window.OZ_PROFILE && window.OZ_PROFILE.open) || [houseBotFor()].filter(Boolean)
  open.forEach(activate)
  
  
  
  
  
  
  const d = document.querySelector('.tb-drawer')
  if (d && !subbar.classList.contains('hidden')) d.click()
}

function activate(id) {
  if (window.toggleAgent && window.toggleAgent(id, true)) {   
    activeIds.add(id); document.querySelectorAll(`.tb-btn[data-card="${id}"]`).forEach(b => b.classList.add('active')); return
  }
  
  
  
  const known = (window.CARD_BUILDERS && window.CARD_BUILDERS[id]) || CARDS.some(c => c.id === id)
  if (!known) return
  activeIds.add(id)
  if (window.toggleCard) { const it = CARDS.find(c => c.id === id) || DANGEROUS.find(c => c.id === id); window.toggleCard(id, true, it ? { icon: it.emoji, label: it.label, img: it.img } : {}) }   
  document.querySelectorAll(`.tb-btn[data-card="${id}"]`).forEach(b => b.classList.add('active'))
}
function restoreLayout(saved) {
  restoring = true
  ;(saved.active || []).forEach(activate)   
  ;(saved.suites || []).forEach(id => openSuites.add(id))   
  restoring = false
  saveLayout()   
}
function bootLayout() {
  let saved = null
  try { saved = JSON.parse(localStorage.getItem(layoutKey()) || 'null') } catch (_) {}   
  
  
  
  
  try { if (new URLSearchParams(location.search).has('fresh')) saved = null } catch (_) {}
  if (saved && saved.active) saved.active = saved.active.filter(id => id !== 'gear' && id !== 'setup')   
  if (saved && ((saved.drawers && saved.drawers.length) || (saved.active && saved.active.length))) {
    restoreLayout(saved)
    if (!activeIds.size) defaultView()   
  }
  else defaultView()   
  
  document.querySelectorAll('.tb-suite').forEach(b => { if (b._suite) { b.innerHTML = iconHTML(b._suite); b.classList.toggle('active', openSuites.has(b._suite.id)) } })
  
  
  document.querySelectorAll('.tb-skinsel option').forEach(o => {
    const s = SKINS.find(x => x.id === o.value)
    if (s) o.innerHTML = iconHTML(SKIN_FACES[s.id] || { emoji: '🎨' }) + `<span class="tb-skinword">${s.label}</span>`
  })
  renderSubbarSuites()   
  
  
  
  
  
  
  
  
  
  
  
  
  
  try {
    const want = new URLSearchParams(location.search).get('open')
    if (want) {
      const s = SUITES.find(x => x.id === want)
      if (s) { openSuites.add(s.id); suiteIds(s).forEach(id => setThing(id, true)) }
      else activate(want)
      renderSubbarSuites(); saveLayout()
    }
  } catch (_) {}
}
if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', bootLayout)
else bootLayout()
