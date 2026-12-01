









(function () {
  'use strict'
  
  
  
  
  
  var MOUNTS = (function () {
    try {
      var D = window.AGENT_DATA || {}, out = {}
      Object.keys(D).forEach(function (id) { if (Array.isArray(D[id] && D[id].mounts) && D[id].mounts.length) out[id] = D[id].mounts })
      return out
    } catch (_) { return {} }
  })()

  function folder(bot) {
    var b = (window.BOT_FILES || {})[bot]
    return (b && b.folder) ? b.folder : ('notes/' + (bot || ''))
  }
  function within(name, f) { name = String(name || ''); return name === f || name.indexOf(f + '/') === 0 }
  
  function ownerOf(name) {
    var bf = window.BOT_FILES || {}, best = null, bestLen = -1
    for (var id in bf) {
      var f = bf[id] && bf[id].folder
      if (f && within(name, f) && f.length > bestLen) { best = id; bestLen = f.length }
    }
    return best
  }
  function tierRank(bot) { try { return window.OZ_PERM ? window.OZ_PERM.rank(window.OZ_PERM.tier(bot)) : 99 } catch (_) { return 99 } }
  function robotRank() { try { return window.OZ_PERM ? window.OZ_PERM.rank('robot') : 3 } catch (_) { return 3 } }

  
  
  window.OZ_LANE = Object.assign(window.OZ_LANE || {}, {
    folder: folder,
    ownerOf: ownerOf,
    MOUNTS: MOUNTS,
    
    canWrite: function (bot, name) {
      if (!bot) return true                          
      var owner = ownerOf(name)
      if (!owner || owner === bot) return true        
      return tierRank(bot) >= robotRank()             
    },
    
    canRead: function (bot, name) {
      if (!bot) return true
      var owner = ownerOf(name)
      if (!owner || owner === bot) return true
      if ((MOUNTS[bot] || []).indexOf(owner) > -1) return true
      return tierRank(bot) >= robotRank()
    },
  })
})()
