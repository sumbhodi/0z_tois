



















;(function () {
  'use strict'
  
  var BUNDLES = {
    
    
    
    library: ['cards/library/stacks-text.js'],
    
    
    
    
    
    
    
    
    
    
    monaco:  ['cards/monaco/docs/site-templates.js',
              'cards/monaco/docs/tiptap-templates.js',
              'cards/monaco/docs/tiptap-templates-book.js',
              'cards/monaco/docs/tiptap-templates-novella.js',
              'cards/monaco/templates.gen.js', 'cards/monaco/demo-brahman.js', 'cards/monaco/monaco.js'],
    games:   ['cards/monaco/templates.gen.js'],
  }
  var jobs = {}, done = {}
  function inject(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script')
      s.src = src + (window.OZ_BUILD ? '?v=' + window.OZ_BUILD : '')
      s.onload = res
      s.onerror = function () { rej(new Error('lazy: could not load ' + src)) }
      document.head.appendChild(s)
    })
  }
  function need(name) {
    if (jobs[name]) return jobs[name]
    var list = BUNDLES[name]
    if (!list) return (jobs[name] = Promise.resolve())
    
    jobs[name] = list.reduce(function (p, src) { return p.then(function () { return inject(src) }) }, Promise.resolve())
      .then(function () { done[name] = true })
      .catch(function (e) { console.warn('[lazy]', e && e.message); delete jobs[name]; throw e })
    return jobs[name]
  }
  window.OZ_LAZY = {
    need: need,
    covers: function (id) { return !!BUNDLES[id] },
    ready: function (n) { return !!done[n] },
    bundles: BUNDLES,
  }
  
  
  
  
  
  
  
  
  
  function keptHere(name) {
    var M = window.OZ_CARD_MANIFEST; if (!M || !M.cards) return true
    var entry = null; Object.keys(M.cards).forEach(function (d) { var c = M.cards[d]; if (!entry && c && (c.cards || []).indexOf(name) > -1) entry = c })
    if (!entry || !entry.files || !entry.files.length) return true
    var live = {}; Array.prototype.forEach.call(document.querySelectorAll('script[src],link[href]'), function (e) { live[String(e.getAttribute('src') || e.getAttribute('href') || '').split('?')[0]] = 1 })
    return entry.files.some(function (f) { return !!live[f] })
  }
  function warm() { Object.keys(BUNDLES).forEach(function (n) { if (keptHere(n)) need(n).catch(function () {}) }) }
  var kick = function () { window.requestIdleCallback ? requestIdleCallback(warm, { timeout: 4000 }) : setTimeout(warm, 1500) }
  if (document.readyState === 'complete') kick()
  else window.addEventListener('load', kick)
})()
