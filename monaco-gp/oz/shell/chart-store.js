




























;(function () {
  'use strict'

  
  
  
  var OWNS = /^toto_prep/

  var cache = {}     

  function readRaw(key) { try { return localStorage.getItem(key) } catch (_) { return null } }
  function writeRaw(key, str) { try { localStorage.setItem(key, str) } catch (_) {} }

  window.OZ_CHART_STORE = {
    backend: 'local',
    owns: function (k) { return OWNS.test(String(k || '')) },

    read: function (key) {
      
      
      
      
      
      
      
      
      
      
      if (this.backend !== 'local' && Object.prototype.hasOwnProperty.call(cache, key)) return cache[key]
      var raw = readRaw(key), val = null
      if (raw != null) { try { val = JSON.parse(raw) } catch (_) { val = null } }
      cache[key] = val
      return val
    },

    
    
    write: function (key, obj) {
      
      
      if (key === 'toto_prep' && obj && typeof obj === 'object') this.stash(obj)
      cache[key] = obj
      try { writeRaw(key, JSON.stringify(obj)) } catch (_) {}
      
      
      
      
    },

    drop: function (key) { delete cache[key]; try { localStorage.removeItem(key) } catch (_) {} },

    
    
    
    
    
    
    
    
    
    
    
    VISIT_KEYS: ['date', 'seeing', 'sayFirst', 'scope', 'topics', 'snapshot', 'qa', 'bring', 'outcome'],
    visitBlank: function () {
      
      
      return { date: '', seeing: '', sayFirst: '', outcome: '',
        scope: [{ item: '', time: '' }],
        topics: [{ heading: '', bullets: [''], flags: [''] }],
        snapshot: [{ domain: '', rating: '', evidence: '' }],
        qa: [{ q: '', a: '' }],
        bring: [''] }
    },
    stash: function (d) {                 
      if (!d || typeof d !== 'object') return d
      var who = String(d.discipline || '').trim(); if (!who) return d
      if (!d.sheets || typeof d.sheets !== 'object') d.sheets = {}
      var v = {}; this.VISIT_KEYS.forEach(function (k) { v[k] = d[k] })
      d.sheets[who] = JSON.parse(JSON.stringify(v))
      return d
    },
    hydrate: function (d) {               
      if (!d || typeof d !== 'object') return d
      var who = String(d.discipline || '').trim(), blank = this.visitBlank()
      var v = (who && d.sheets && d.sheets[who]) || null
      this.VISIT_KEYS.forEach(function (k) {
        if (v && v[k] != null) d[k] = JSON.parse(JSON.stringify(v[k]))
        else if (!v || d[k] == null) d[k] = blank[k]
      })
      return d
    },
    switchVisit: function (d, who) {      
      if (!d || typeof d !== 'object') return d
      this.stash(d)
      d.discipline = String(who == null ? '' : who).trim()
      return this.hydrate(d)
    },

    
    raw: readRaw,
    rawWrite: function (key, str) { delete cache[key]; writeRaw(key, str) },

    
    
    
    
    
    
    
    
    
    
    
    
    archive: function (kind, row, why) {
      try {
        var log = this.read('toto_prep_archive'); if (!Array.isArray(log)) log = []
        log.push({
          kind: String(kind || 'row'),               
          why: String(why || ''),                    
          at: new Date().toISOString().slice(0, 10), 
          row: row,
        })
        this.write('toto_prep_archive', log)
        return log.length
      } catch (_) { return 0 }
    },
    
    history: function (kind) {
      var log = this.read('toto_prep_archive')
      if (!Array.isArray(log)) return []
      var out = kind ? log.filter(function (x) { return x && x.kind === kind }) : log.slice()
      return out.reverse()
    },

    
    weigh: function () {
      var n = 0, keys = []
      try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i)
        if (OWNS.test(k)) { keys.push(k); n += (readRaw(k) || '').length } } } catch (_) {}
      return { keys: keys, chars: n, kb: Math.round(n / 1024) }
    },
  }
})()
