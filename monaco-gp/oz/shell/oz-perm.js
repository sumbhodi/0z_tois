
















































































(function () {
  'use strict'
  
  
  
  var TIERS = ['talk', 'cli', 'robot', 'reach', 'god']
  
  
  
  
  
  
  
  
  var OPT = [
    ['talk',  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5h14a2 2 0 012 2v6a2 2 0 01-2 2h-7l-4 3.5V15H5a2 2 0 01-2-2V7a2 2 0 012-2z"/></svg>',  'talk + read your lane'],
    ['cli',   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1.2-4.2L15.5 5.5a1.9 1.9 0 012.7 0l.3.3a1.9 1.9 0 010 2.7L8.2 18.8 4 20z"/><path d="M14 7.2l2.8 2.8"/></svg>',  'write your lane — the button glows, you press it'],
    ['robot', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="8" rx="7.2" ry="2.5"/><path d="M4.8 8v3c0 1.4 3.2 2.5 7.2 2.5s7.2-1.1 7.2-2.5V8M4.8 11.5v3c0 1.4 3.2 2.5 7.2 2.5s7.2-1.1 7.2-2.5v-3"/><path d="M11 6.4c.6-.8 1.4-.8 2 0"/></svg>', 'all your tools — it runs them for you'],
    ['reach', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.6 14l4.2-1.7 1.7 4.2-4.2 1.7z"/><path d="M7.8 12.3l7.4-3 1.7 4.2-7.4 3"/><path d="M15.2 9.3l2.6-1a1.4 1.4 0 011.8.8l.5 1.2-4.9 2"/><path d="M7.5 18l-1.2 3.2M4.6 21.2h4.4"/></svg>', 'read outside oz · search your disk \u2192 sandbox'],
    ['god',   '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 13h5l-1 9 9-12h-5l2-8z"/></svg>',   'push out · delete outside oz · truly irreversible  \ud83d\udd12'],
  ]
  var ICON = {}; OPT.forEach(function (o) { ICON[o[0]] = o[1] })
  
  
  
  
  
  
  
  
  var PNG = { talk: 'talk', cli: 'cli', robot: 'robot', reach: 'reach', god: 'god' }
  function ico(t) {
    return '<img class="oz-perm-png" src="shell/perm/perm-' + (PNG[t] || 'talk') + '.png" alt="">' +
           '<span class="oz-perm-svg">' + (ICON[t] || ICON.read) + '</span>'
  }
  
  
  
  
  
  
  
  var DEFAULT = 'robot'
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  var RANK = { claude: 6, toto: 5, coder: 4, pa: 3, nurse: 3, wellness: 2, tutor: 2, writer: 2, jem: 1, asterix: 1, aoladdin: 1, muskett: 1 }
  function rankOf(bot) { return RANK[bot] != null ? RANK[bot] : 2 }   
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  var CEIL = { toto: 'god', coder: 'god', squiggy: 'god' }
  
  
  
  
  function ckey(bot) { return 'toto_bot_' + (bot || '') + '_ceil' }
  function granted(bot) { try { var g = localStorage.getItem(ckey(bot)); return (g && TIERS.indexOf(g) > -1) ? g : null } catch (_) { return null } }
  function maxTier(bot) {                               
    
    
    
    
    
    
    var base = CEIL[bot] || 'reach'
    var g = granted(bot)
    
    
    
    
    
    
    return (g && rank(g) > rank(base)) ? g : base
    
  }
  function canConfer(from, to) { return from !== to && rankOf(from) >= rankOf(to) }   
  function opts(bot) { var mx = rank(maxTier(bot)); return OPT.filter(function (o) { return rank(o[0]) <= mx }) }   
  function pkey(bot) { return 'toto_bot_' + (bot || '') + '_perm' }
  function tier(bot) { try { var t = localStorage.getItem(pkey(bot)); if (rank(t) > rank(maxTier(bot))) t = maxTier(bot); return TIERS.indexOf(t) > -1 ? t : DEFAULT } catch (_) { return DEFAULT } }
    
    
  function setTier(bot, t) {
    if (TIERS.indexOf(t) < 0) return
    if (rank(t) > rank(maxTier(bot))) return             
    try { localStorage.setItem(pkey(bot), t) } catch (_) {}
    paintDials()
    try { window.dispatchEvent(new CustomEvent('oz-perm', { detail: { bot: bot, tier: t } })) } catch (_) {}
  }
  
  
  
  
  function grantCeiling(bot, t) {
    if (TIERS.indexOf(t) < 0) return false
    try { localStorage.setItem(ckey(bot), t) } catch (_) {}
    setTier(bot, t)                                     
    return true
  }
  
  
  function above(bot) { var mx = rank(maxTier(bot)); return OPT.filter(function (o) { return rank(o[0]) > mx }) }
  function rank(t) { return TIERS.indexOf(t) }

  
  function requiredTier(klass, opts) {
    opts = opts || {}
    if (opts.outsideWrite || opts.irreversible) return 'god'      
    if (opts.outsideRead || opts.server) return 'reach'           
    if (opts.delegate) return 'cli'                               
    if (klass === 'read') return 'talk'   
    if (klass === 'write') return 'cli'                           
    
    
    
    
    
    if (klass === 'stage') return 'cli'
    if (klass === 'sharp') return 'robot'                         
    return 'robot'                                                
  }
  function grants(bot, klass, opts) { return rank(tier(bot)) >= rank(requiredTier(klass, opts)) }
  function canDelegate(bot) { return rank(tier(bot)) >= rank('cli') }   

  
  function mountDial(bar) {
    try {
      if (!bar || bar._permWired || !bar.classList || !bar.classList.contains('agent-bar')) return
      var head = bar.querySelector('.ab-head'); if (!head) return
      var bot = ''; try { bot = bar.dataset && bar.dataset.agent } catch (_) {}
      if (!bot) return
      bar._permWired = true
      var wrap = document.createElement('div'); wrap.className = 'oz-perm'; wrap.dataset.bot = bot
      wrap.innerHTML =
        '<button type="button" class="oz-perm-btn" title="permission tier — how far this bot may reach"><span class="oz-perm-ico">' + ico(tier(bot)) + '</span></button>' +
        '<div class="oz-perm-menu">' + opts(bot).map(function (o) {
          return '<div class="oz-perm-opt' + (o[0] === tier(bot) ? ' on' : '') + (o[0] === 'god' ? ' god' : '') + '" data-t="' + o[0] + '"><span class="oz-perm-ico">' + ico(o[0]) + '</span> ' + o[2] + '</div>'
        }).join('') +
        
        
        
        above(bot).map(function (o) {
          return '<div class="oz-perm-opt oz-perm-ask" data-ask="' + o[0] + '" title="above this bot\'s ceiling — asks for your OK, it cannot grant itself"><span class="oz-perm-ico oz-perm-dim">' + ico(o[0]) + '</span> <span style="opacity:.7">ask for ' + o[0] + '</span> <span style="opacity:.45">↑ needs your OK</span></div>'
        }).join('') + '</div>'
      var btn = wrap.querySelector('.oz-perm-btn')
      wrap.addEventListener('mousedown', function (e) { e.stopPropagation() })   
      btn.addEventListener('click', function (e) { e.stopPropagation(); wrap.classList.toggle('open') })
      wrap.addEventListener('click', function (e) {
        var o = e.target.closest('.oz-perm-opt'); if (!o) return
        e.stopPropagation()
        
        if (o.dataset.ask) { try { window.OZ_ESCALATE && window.OZ_ESCALATE.request(bot, o.dataset.ask, 'asked from the dial') } catch (_) {} }
        else setTier(bot, o.dataset.t)
        wrap.classList.remove('open')
      })
      var anchor = head.querySelector('.ab-mic') || head.querySelector('.ab-ear') || head.querySelector('.ab-esp') || head.querySelector('.ab-fill')
      if (anchor) head.insertBefore(wrap, anchor); else head.appendChild(wrap)
    } catch (_) {}
  }
  function paintDials() {
    try {
      document.querySelectorAll('.oz-perm').forEach(function (w) {
        var t = tier(w.dataset.bot), b = w.querySelector('.oz-perm-btn')
        var bi = b && b.querySelector('.oz-perm-ico'); if (bi) bi.innerHTML = ico(t)   
        w.querySelectorAll('.oz-perm-opt').forEach(function (o) { o.classList.toggle('on', o.dataset.t === t) })
      })
    } catch (_) {}
  }
  function scan() { try { document.querySelectorAll('.agent-bar').forEach(mountDial) } catch (_) {} }
  document.addEventListener('click', function () { document.querySelectorAll('.oz-perm.open').forEach(function (w) { w.classList.remove('open') }) })
  if (document.readyState !== 'loading') scan(); else document.addEventListener('DOMContentLoaded', scan)
  try { new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true }) } catch (_) {}

  window.OZ_PERM = {
    TIERS: TIERS, ICON: ICON, tier: tier, setTier: setTier, rank: rank,
    requiredTier: requiredTier, grants: grants, canDelegate: canDelegate,
    rankOf: rankOf, maxTier: maxTier, canConfer: canConfer,   
    label: function (t) { var r = null; OPT.forEach(function (o) { if (o[0] === t) r = o[2] }); return r || t },   
    above: above, granted: granted, grantCeiling: grantCeiling,   
    ungrant: function (bot) { try { localStorage.removeItem(ckey(bot)) } catch (_) {}; setTier(bot, maxTier(bot)); paintDials() },   
    strip: function (bot) { setTier(bot, 'talk') }   
  }
})()
