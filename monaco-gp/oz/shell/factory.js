






















































































;(function () {
  'use strict'
  
  
  
  
  
  
  
  
  
  var KEYPAT = /(_key$|_key_|_token$|apikey|secret|byok)/i
  var keep = function (k) {
    return k === 'oz-build'
      || k === 'scroll-radio-collection'                
      || k === 'tt_trips'                               
      
      
      
      
      
      
      
      
      
      
      || /^toto_bot_.*_(perm|ceil)$/.test(k)                
      || KEYPAT.test(k)                                 
      
      || /^clock-gen-/.test(k)                          
      || /^clock-never-/.test(k)                        
      || /^clock-off-/.test(k)                          
      || /^clock-filter-/.test(k)                       
      || k === 'clock-authors' || k === 'clock-authors-known'  
      || k === 'clock-interests'                        
      || k === 'scroll-custom-sources'                  
      || k === 'scroll-geos'                            
      || k === 'scroll-mute'                            
      
      
      
      || /^toto_bot_.*_model$/.test(k)
      
      
      
      
      
      
      
      
      
      
      
      
      
      || /^toto_learn_/.test(k)                         
      || /^toto_tutor_/.test(k)                         
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      
      || (window.OZ_CHART_STORE ? window.OZ_CHART_STORE.owns(k)
                                : (k === 'toto_prep' || k === 'toto_prep_hil' || k === 'toto_prep_sessions'))
  }

  
  
  
  
  
  
  
  window.OZ_FACTORY = {
    keep: keep,
    KEYPAT: KEYPAT,
    peek: function () {   
      var k = [], i
      for (i = 0; i < localStorage.length; i++) { var x = localStorage.key(i); if (x && !keep(x)) k.push(x) }
      return k
    },
    
    
    
    
    
    
    
    peekKeys: function () {
      var k = [], i
      for (i = 0; i < localStorage.length; i++) { var x = localStorage.key(i); if (x && KEYPAT.test(x)) k.push(x) }
      return k
    },
    resetKeys: function () {
      var kill = this.peekKeys(), i
      for (i = 0; i < kill.length; i++) { try { localStorage.removeItem(kill[i]) } catch (_) {} }
      return kill.length
    },
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    papers: async function () {
      var PAPERS = /^(editions\/(myview|feedline)-|feedline\/|reads\/|port\/hold-)/, gone = 0
      var sb = window.SANDBOX || {}, F = window.OZ_FS
      if (!(F && F.move)) return 0                                   
      var d = new Date(), p2 = function (x) { return String(x).padStart(2, '0') }
      var dir = '.trash/' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds()) + '/papers/'
      var ks = Object.keys(sb).filter(function (k) { return PAPERS.test(k) })
      for (var i = 0; i < ks.length; i++) { try { await F.move(ks[i], dir + ks[i]); gone++ } catch (_) {} }
      return gone
    },
    
    
    
    
    
    
    reset: async function () {
      var kill = window.OZ_FACTORY.peek()
      if (kill.length) {
        var snap = {}; kill.forEach(function (k) { try { snap[k] = localStorage.getItem(k) } catch (_) {} })
        var d = new Date(), p2 = function (x) { return String(x).padStart(2, '0') }
        var name = '.trash/' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds()) + '/factory-reset.json'
        try {
          if (!(window.OZ_FS && window.OZ_FS.restore)) throw new Error('no file road on this page')
          await window.OZ_FS.restore(name, JSON.stringify({ at: d.toISOString(), build: window.OZ_BUILD || '', keys: snap }, null, 1))
          window.OZ_FACTORY.lastCopy = name
        } catch (e) {
          throw new Error('factory reset NOT done: the copy of ' + kill.length + ' setting(s) could not be saved to ' + name + ' (' + ((e && e.message) || e) + '). Nothing was removed.')
        }
      }
      kill.forEach(function (k) { try { localStorage.removeItem(k) } catch (_) {} })
      
      var papers = await window.OZ_FACTORY.papers()
      try { localStorage.setItem('oz-build', (window.OZ_BUILD || 'manual')) } catch (_) {}
      try { console.log('[factory] manual reset — wiped ' + kill.length + ' keys + ' + papers + ' paper file(s), kept API+music+map+authored') } catch (_) {}
      return kill.length
    },
  }


  try {
    if (window.OZ_DOGFOOD !== '1') return                 
    var cur = window.OZ_BUILD || ''
    if (!cur) return
    var seen = null; try { seen = localStorage.getItem('oz-build') } catch (_) {}
    if (seen === cur) return                               

    
    
    
    var kill = []
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && !keep(k)) kill.push(k) }
    kill.forEach(function (k) { try { localStorage.removeItem(k) } catch (_) {} })
    try { localStorage.setItem('oz-build', cur) } catch (_) {}
    try { console.log('[factory] out-of-box reset for build ' + cur + ' — wiped ' + kill.length + ' keys, kept API+music+map') } catch (_) {}
  } catch (_) {   }

})();
