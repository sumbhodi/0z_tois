





















;(function () {
  if (window.OZ_L0) return
  var SKEY = 'oz_l0_state', PKEY = 'oz_l0_pending', SEEN_CAP = 4000
  var st = { written: 0, failed: 0, lastError: '', lastFile: '', backfilled: [], told: false }
  function loadState () { try { var s = JSON.parse(localStorage.getItem(SKEY) || '{}'); return s && typeof s === 'object' ? s : {} } catch (_) { return {} } }
  function saveState (s) { try { localStorage.setItem(SKEY, JSON.stringify(s)) } catch (e) { loud('the record\'s place-keeper could not be saved (' + (e && e.message) + ')') } }
  function pendLoad () { try { var p = JSON.parse(localStorage.getItem(PKEY) || '[]'); return Array.isArray(p) ? p : [] } catch (_) { return [] } }
  function pendSave (p) { try { if (p.length) localStorage.setItem(PKEY, JSON.stringify(p)); else localStorage.removeItem(PKEY) } catch (_) {} }
  
  function hash (m) {
    var s = (m && m.role || '') + '\u0001' + (m ? (typeof m.content === 'string' ? m.content : JSON.stringify(m.content)) : '')
    var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 0x01000193) >>> 0 }
    return h.toString(36) + '.' + s.length.toString(36)
  }
  var p2 = function (x) { return String(x).padStart(2, '0') }
  function fileFor (bot, d) {
    var ym = d.getFullYear() + '-' + p2(d.getMonth() + 1)
    return '.raw/' + ym + '/' + String(bot).replace(/[^a-z0-9_-]/gi, '_') + '/' + ym + '-' + p2(d.getDate()) + '.jsonl'
  }
  function loud (why) {
    st.failed++; st.lastError = why
    try { console.error('[L0] ' + why) } catch (_) {}
    if (!st.told) { st.told = true; try { if (window.ozAlert) window.ozAlert('⚠ The raw record (L0) could not write: ' + why + '. Nothing is lost yet: the lines wait and go on the next write.') } catch (_) {} }
  }
  
  var chain = Promise.resolve()
  var PEND_CAP = 1500000                                     
  function append (lines) {
    if (!(window.OZ_FS && window.OZ_FS.appendRaw)) { if (!st.browser) { st.browser = true; loud('this page has no app disk (a browser): L0 is NOT recording here') } return chain }
    var p = pendLoad().concat(lines)
    if (JSON.stringify(p).length > PEND_CAP) {                
      var drop = 0; while (p.length > 1 && JSON.stringify(p).length > PEND_CAP) { p.shift(); drop++ }
      loud('the waiting lines passed ' + PEND_CAP + ' chars, so the ' + drop + ' OLDEST were let go (the disk road has been failing; see lastError)')
    }
    pendSave(p)                                               
    chain = chain.then(flush)
    return chain
  }
  async function flush () {
    var p = pendLoad(); if (!p.length) return
    var road = window.OZ_FS && window.OZ_FS.appendRaw
    if (!road) { loud('no file road on this page (OZ_FS.appendRaw)'); return }
    while (p.length) {
      var it = p[0]
      try { await road(it.file, it.line); st.written++; st.lastFile = it.file; p.shift(); pendSave(p) }
      catch (e) { loud('append to ' + it.file + ' failed (' + ((e && e.message) || e) + ')'); return }
    }
  }
  function line (bot, o) { var d = new Date(); o = Object.assign({ t: d.toISOString(), bot: bot }, o); return { file: fileFor(bot, d), line: JSON.stringify(o) } }
  function model (bot) { try { return localStorage.getItem('toto_bot_' + bot + '_model') || '' } catch (_) { return '' } }
  
  function shotsSince (bot, since) {
    try { return ((window.OZ_CALLS && window.OZ_CALLS.load(bot)) || []).filter(function (r) { return r && r.tag === 'fire' && r.t > since }) } catch (_) { return [] }
  }
  
  function modelSince (bot, since) {
    try { var c = ((window.OZ_CALLS && window.OZ_CALLS.load(bot)) || []).filter(function (r) { return r && r.tag !== 'fire' && r.model && r.t > since }); if (c.length) return c[c.length - 1].model } catch (_) {}
    return model(bot)
  }
  function turnLine (bot, m, i, extra, since) {
    
    
    if (m && m.role === 'user' && typeof m.content === 'string' && window.OZ_JOBS && window.OZ_JOBS.decide) { try { window.OZ_JOBS.decide(bot, m.content) } catch (_) {} }
    var o = { kind: 'turn', i: i, role: m.role, msg: m, model: m.role === 'assistant' ? modelSince(bot, since || 0) : '' }
    return line(bot, Object.assign(o, extra || {}))
  }
  function typingOf (bot, m) {                               
    if (!m || m.role !== 'user' || !window.OZ_TYPING) return null
    try { var t = window.OZ_TYPING.take(bot, m.content); return t ? { typing: t } : null } catch (_) { return null }
  }
  function rebase (S, bot, h, alsoSeen) {
    var b = S[bot] || (S[bot] = { tail: [], seen: [], last: 0 })
    var seen = b.seen.concat((alsoSeen || []).map(hash), h.map(hash))
    b.seen = Array.from(new Set(seen)).slice(-SEEN_CAP)
    b.tail = h.slice(-3).map(hash)
    return b
  }
  
  function saw (bot, h) {
    if (!bot || !Array.isArray(h)) return
    var S = loadState(), b = S[bot]
    if (!b) { backfillOne(bot, h, S); return }               
    var from = -1
    if (!b.tail.length) from = 0
    else {
      for (var j = h.length - 1; j >= 0 && from < 0; j--) {   
        if (hash(h[j]) !== b.tail[b.tail.length - 1]) continue
        var ok = true
        for (var k = 1; k < b.tail.length && j - k >= 0; k++) if (hash(h[j - k]) !== b.tail[b.tail.length - 1 - k]) { ok = false; break }
        if (ok) from = j + 1
      }
    }
    var out = [], now = Date.now(), seenSet
    if (from >= 0) {
      
      
      
      
      for (var i = from; i < h.length; i++) out.push(turnLine(bot, h[i], i, h[i].role === 'assistant' ? { shots: shotsSince(bot, b.last || 0) } : typingOf(bot, h[i]), b.last || 0))
      
    } else {
      seenSet = new Set(b.seen)
      var fresh = []; h.forEach(function (m, i) { if (!seenSet.has(hash(m))) fresh.push(i) })
      if (fresh.length) {
        out.push(line(bot, { kind: 'seam', seam: 'rewrite', note: 'the history changed with no seam (a writer that does not announce itself); ' + fresh.length + ' turn(s) never recorded before follow, marked', n: h.length }))
        
        
        
        
        fresh.forEach(function (i) { out.push(turnLine(bot, h[i], i, Object.assign({ rewrite: true }, typingOf(bot, h[i])))) })
      }
    }
    rebase(S, bot, h); if (out.length && h.length && h[h.length - 1].role === 'assistant') S[bot].last = now   
    saveState(S)                                               
    if (out.length) append(out)
  }
  
  
  
  function seam (bot, kind, info, next, alsoSeen) {
    if (!bot) return
    var S = loadState(), out = []
    if (!S[bot]) { try { backfillOne(bot, JSON.parse(localStorage.getItem('toto_hist_' + bot) || '[]'), S) } catch (_) {} ; S = loadState() }
    out.push(line(bot, Object.assign({ kind: 'seam', seam: kind }, info || {})))
    
    if (kind === 'rollback' && Array.isArray(next)) {
      var seenSet = new Set((S[bot] && S[bot].seen) || [])
      next.forEach(function (m, i) { if (!seenSet.has(hash(m))) out.push(turnLine(bot, m, i, { restored: true })) })
    }
    rebase(S, bot, Array.isArray(next) ? next : [], alsoSeen); S[bot].last = Date.now()
    if (kind === 'clear') S[bot].tail = []                    
    saveState(S); append(out)
  }
  function backfillOne (bot, h, S) {
    S = S || loadState(); if (S[bot]) return
    var out = []
    if (h.length) {
      out.push(line(bot, { kind: 'seam', seam: 'backfill', note: 'the record starts here: what toto_hist_' + bot + ' held when L0 first saw it. Its turns follow, marked backfill; their times are unknown.', n: h.length }))
      h.forEach(function (m, i) { out.push(turnLine(bot, m, i, { backfill: true })) })
      st.backfilled.push(bot + ':' + h.length)
    }
    rebase(S, bot, h); S[bot].last = Date.now()               
    saveState(S)
    if (out.length) append(out)
  }
  
  function backfill () {
    var ids = []
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i), m = /^toto_hist_(.+)$/.exec(k || ''); if (m) ids.push(m[1]) } } catch (_) {}
    var S = loadState()
    ids.forEach(function (id) { if (S[id]) return; var h = []; try { h = JSON.parse(localStorage.getItem('toto_hist_' + id) || '[]') } catch (_) {} ; if (Array.isArray(h)) backfillOne(id, h) })
    chain = chain.then(flush)                                  
  }
  window.OZ_L0 = {
    saw: saw, seam: seam,
    status: function () { return { written: st.written, failed: st.failed, pending: pendLoad().length, lastError: st.lastError, lastFile: st.lastFile, backfilled: st.backfilled, road: !!(window.OZ_FS && window.OZ_FS.appendRaw) } },
    flush: function () { chain = chain.then(flush); return chain },
  }
  
  var go = function () { try { backfill() } catch (e) { loud('backfill threw (' + (e && e.message) + ')') } }
  if (window.OZ_FS && window.OZ_FS.ready && window.OZ_FS.ready.then) window.OZ_FS.ready.then(go, go)
  else setTimeout(go, 0)
})()
