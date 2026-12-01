

















































































;(function () {
  'use strict'

  
  const V = '︎'   
  const MAP = {
    '🖊': '✎', '🖋': '✎', '✏️': '✎', '✂️': '✂' + V,
    '⭐': '★', '🌟': '★', '✨': '✧', '⚡': '↯',
    '▶️': '▸', '◀️': '◂', '▶': '▸', '◀': '◂',
    '✔️': '✓', '❌': '✕', '⚠️': '⚠' + V, '⚙️': '⚙' + V,
    '🟢': '●', '🟡': '▲', '🔴': '■',                      
    '✉️': '✉' + V,
    '📊': '▥',
    '↻': '↻', '🔧': '⚒' + V, '🎓': '∴',
    
    '📖': '▤', '📚': '▤', '🗂': '▤',
    '🪶': '✎', '📌': '⌖', '🔗': '⧉', '🖼': '▦', '🎨': '◐', '🧺': '▣',
    '🤖': '⌬', '👤': '◉', '👥': '◉', '🧠': '☘', '🦴': '≡',
    '🎭': '◐', '🃏': '▤', '🂠': '▤', '📤': '⭱', '🔓': '⚿',
    '▾': '▾', '🕐': '◷', '⏰': '◷', '📈': '▥', '💼': '▥', 
    
    
    
    '🔈': '♪', '🔇': '♪' + V + '̸', '👂': '◠', '➤': '►', '🎤': '◉', '🎙': '◉', '👁': '◉',   
  }
  const RX = new RegExp('(' + Object.keys(MAP).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'g')

  
  const SKIP = '.monaco-editor, [contenteditable], input, textarea, pre, code, .mc-console-body, ' +
    '.mc-cli-out, .mc-tool-log, .mc-fix-log, .mc-sq-chat-log, .convo-screen, .mc-stream-body, ' +
    '.mc-preview-out, .mc-cfold-body, iframe'

  const clean = () => /^(clinical|corporate)$/.test(document.documentElement.dataset.skin || '')

  function swapText(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => {
        if (!n.nodeValue || !RX.test(n.nodeValue)) return NodeFilter.FILTER_REJECT
        RX.lastIndex = 0
        const p = n.parentElement
        if (!p || p.closest(SKIP)) return NodeFilter.FILTER_REJECT
        return NodeFilter.FILTER_ACCEPT
      },
    })
    const hits = []
    while (w.nextNode()) hits.push(w.currentNode)
    hits.forEach(n => { n.nodeValue = n.nodeValue.replace(RX, m => MAP[m]) })
  }
  function swapAttrs(root) {
    root.querySelectorAll('[title], [aria-label], [placeholder]').forEach(el => {
      if (el.closest(SKIP)) return
      ;['title', 'aria-label', 'placeholder'].forEach(a => {
        const v = el.getAttribute(a)
        if (v && RX.test(v)) { RX.lastIndex = 0; el.setAttribute(a, v.replace(RX, m => MAP[m])) }
        RX.lastIndex = 0
      })
    })
  }

  
  
  
  
  
  const IMG_GLYPH = {   
    gear: '⚙' + V, wrench: '⚒' + V, gradcap: '∴', minimap: '▦', dragrace: '◧', find: '⌕',
    sandbox: '▣', 'flag yellow': '⚑' + V, 'launch preview': '▸', devtools: '⌬', deck: '▤',
    strawberry: '+', blueberry: '−', cake: '+', potion: '−', 'gp': '⌗', drawer: '☰',
    greenroom: '◉', brain: '☘', stop: '■', paddock: '⌗', pitlane: '⌗',
  }
  function stripImgs(root) {
    root.querySelectorAll('button img, a img, [role="button"] img').forEach(img => {
      const btn = img.closest('button, a, [role="button"]')
      if (!btn || img.dataset.gl) return
      img.dataset.gl = '1'
      img.style.display = 'none'
      if (btn.querySelector('.gl-chip')) return
      const stem = (img.getAttribute('src') || '').split('/').pop().replace(/\.\w+$/, '').replace(/[-_]+/g, ' ').trim().toLowerCase()
      let face = IMG_GLYPH[stem]
      if (!face) {   
        
        const name = clnm(btn.getAttribute('aria-label') || btn.getAttribute('title') || stem)
        const words = name.split(/[ —·|-]+/).filter(Boolean)
        while (words.length > 1 && /^(the|a|an)$/i.test(words[0])) words.shift()
        face = (words[0] || '?').slice(0, 9)
      }
      const chip = document.createElement('span'); chip.className = 'gl-chip'; chip.textContent = face
      btn.appendChild(chip)
    })
  }
  const clnm = s => String(s || '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').trim()
  function restoreImgs(root) {   
    root.querySelectorAll('img[data-gl]').forEach(img => { img.style.display = ''; delete img.dataset.gl })
    root.querySelectorAll('.gl-chip').forEach(c => c.remove())
  }

  
  
  
  const ANY_EMOJI = /[\u{1F000}-\u{1FAFF}]/gu
  function scrubChrome(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => {
        if (!n.nodeValue) return NodeFilter.FILTER_REJECT
        ANY_EMOJI.lastIndex = 0
        if (!ANY_EMOJI.test(n.nodeValue)) return NodeFilter.FILTER_REJECT
        const p = n.parentElement
        if (!p || p.closest(SKIP)) return NodeFilter.FILTER_REJECT
        if (!p.closest('button, a, [role="button"], .card-head, .card-title, h1, h2, h3, summary, label, .tb-btn')) return NodeFilter.FILTER_REJECT
        return NodeFilter.FILTER_ACCEPT
      },
    })
    const hits = []; while (w.nextNode()) hits.push(w.currentNode)
    hits.forEach(n => { ANY_EMOJI.lastIndex = 0; n.nodeValue = n.nodeValue.replace(ANY_EMOJI, '').replace(/  +/g, ' ') })
  }

  
  
  
  const PNG_MAP = {
    
    '☀️': 'uv.png',                       
    '🌤️': 'wx/mainly-clear.png', '⛅': 'wx/partly.png', '☁️': 'wx/overcast.png',
    '🌦️': 'wx/partly-rain-30.png', '🌧️': 'wx/raining.png',
    '🌨️': 'wx/snow-30.png', '❄️': 'wx/snow-50.png',
    '⛈️': 'wx/storm-rain.png', '🌫️': 'wx/fog.png',
    '🌑': 'moon-new.png', '🌒': 'moon-waxcres.png', '🌓': 'moon-firstq.png', '🌔': 'moon-waxgib.png',
    '🌕': 'moon-full.png', '🌖': 'moon-wangib.png', '🌗': 'moon-lastq.png', '🌘': 'moon-wancres.png',
    
    '💬': 'chat.png', '💭': 'thinking.png',
    '📎': 'paperclip.png', '📅': 'calendar.png', '🔒': 'padlock.png', '🔐': 'padlock.png',
    '🖨': 'printer.png', '🧹': 'broom.png', '💾': 'disk.png', '📂': 'open.png', '🗑': 'trash.png', '📥': 'import.png',
    
    
    '🛒': 'grocery-list.svg',   
                               
    '🔪': 'prep-container.svg', 
    '🩺': 'monitor.svg',        
    '🍽': 'eat-now.svg',        
    '🧘': 'journal.png',        
    '💪': 'muscle.png',         
    '🛏': 'bed.png', '🛏️': 'bed.png',
    
    
    '📱': 'dev-phone.svg', '⌚': 'dev-watch.svg', '💍': 'dev-ring.svg',
    '🖥️': 'dev-desktop.svg', '🖥': 'dev-desktop.svg',
    '🕶️': 'dev-glasses.svg', '🕶': 'dev-glasses.svg',
    '🤝': 'pair-devices.svg',
    '📋': 'clipboard.svg', '📷': 'camera.svg', '📸': 'camera.svg', '🏁': 'flag.svg', '📝': 'note.svg', '🔍': 'search.svg', '📄': 'page.svg', '📃': 'page.svg',
    '🎯': 'target.svg', '💉': 'syringe.svg', '👀': 'eyes.svg', '🥗': 'salad.svg', '🍎': 'apple.png',      
                               
  }
  const PNG_RX = new RegExp('(' + Object.keys(PNG_MAP).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')')
  function pngSwap(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => {
        if (!n.nodeValue || !PNG_RX.test(n.nodeValue)) return NodeFilter.FILTER_REJECT
        const p = n.parentElement
        if (!p || p.closest(SKIP)) return NodeFilter.FILTER_REJECT
        return NodeFilter.FILTER_ACCEPT
      },
    })
    const hits = []; while (w.nextNode()) hits.push(w.currentNode)
    hits.forEach(n => {
      const frag = document.createDocumentFragment()
      let rest = n.nodeValue
      while (rest) {
        const m = rest.match(PNG_RX)
        if (!m) { frag.appendChild(document.createTextNode(rest)); break }
        if (m.index > 0) frag.appendChild(document.createTextNode(rest.slice(0, m.index)))
        const img = document.createElement('img')
        img.className = 'em-ico'; img.alt = ''; img.src = 'shell/icons/' + PNG_MAP[m[0]]
        frag.appendChild(img)
        rest = rest.slice(m.index + m[0].length)
      }
      n.parentNode.replaceChild(frag, n)
    })
  }

  
  
  const DRAWN = { '💬': 'gl-speech', '💭': 'gl-think' }
  const DRAWN_RX = /(💬|💭)/
  function drawnSwap(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => {
        if (!n.nodeValue || !DRAWN_RX.test(n.nodeValue)) return NodeFilter.FILTER_REJECT
        const p = n.parentElement
        if (!p || p.closest(SKIP)) return NodeFilter.FILTER_REJECT
        return NodeFilter.FILTER_ACCEPT
      },
    })
    const hits = []; while (w.nextNode()) hits.push(w.currentNode)
    hits.forEach(n => {
      const frag = document.createDocumentFragment()
      let rest = n.nodeValue
      while (rest) {
        const m = rest.match(DRAWN_RX)
        if (!m) { frag.appendChild(document.createTextNode(rest)); break }
        if (m.index > 0) frag.appendChild(document.createTextNode(rest.slice(0, m.index)))
        const sp = document.createElement('span'); sp.className = 'gl-drawn ' + DRAWN[m[0]]; sp.setAttribute('aria-hidden', 'true')
        frag.appendChild(sp)
        rest = rest.slice(m.index + m[0].length)
      }
      n.parentNode.replaceChild(frag, n)
    })
  }

  let _t = null, _wasClean = false
  function sweep() {
    try {
      
      
      
      
      
      
      
      
      
      
      if (_wasClean && !clean()) { restoreImgs(document.body); _wasClean = false }
      pngSwap(document.body)
      if (clean()) { swapText(document.body); swapAttrs(document.body); scrubChrome(document.body); drawnSwap(document.body); _wasClean = true }
    } catch (_) {}
  }
  function schedule() { clearTimeout(_t); _t = setTimeout(sweep, 250) }
  sweep()
  try {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, characterData: true })
    new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ['data-skin'] })
  } catch (_) {}

  window.OZ_GLYPH = { sweep, MAP, IMG_GLYPH }   
})()
