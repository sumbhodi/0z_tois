


























;(function () {
  'use strict'
  var HOP_MAX = 4, BUDGET = 20000          
  var TAINT_MS = 15 * 60 * 1000, ARRIVE_MS = 10 * 60 * 1000
  
  
  var OUTSIDE = /^(web_(read|look|tab|transcript|watch|selection|shot|api|clipboard)|yt_transcript|transcript_read|email_(read|search|list|in_body)|feed_read|read_file|class_file_read|doc_read|cmp_read|tab_read|copy_paste|lamp_read|lamp_thread)$/
  var taint = {}, arrived = {}

  function P() { return window.OZ_PERM || null }
  function tierOf(bot) { try { return P() ? P().tier(bot) : 'talk' } catch (_) { return 'talk' } }
  function rank(t) { try { return P().rank(t) } catch (_) { return 0 } }
  function lower(a, b) { return rank(a) <= rank(b) ? a : b }
  function bot(x) { return String(x || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').slice(0, 40) }
  function strip() { try { return String(document.title || (window.OZ_PROFILE && (window.OZ_PROFILE.title || window.OZ_PROFILE.name)) || window.OZ_APP || '0z') } catch (_) { return '0z' } }   

  function saw(toolId, who) { if (who && OUTSIDE.test(String(toolId || ''))) taint[bot(who)] = Date.now() }
  function fresh(b) { var a = arrived[bot(b)]; return a && Date.now() - a.at < ARRIVE_MS ? a.prov : null }
  function outside(who) { var b = bot(who), t = taint[b]; if (t && Date.now() - t < TAINT_MS) return true; var a = fresh(b); return !!(a && a.outside) }

  
  
  function stamp(from, to, note, opts) {
    opts = opts || {}
    var f = bot(from), up = fresh(f)                                   
    var hop = up ? (+up.hop || 0) + 1 : 1
    var chain = up && up.chain ? up.chain : f + '-' + Date.now().toString(36)
    var tokens = (up ? (+up.tokens || 0) : 0) + Math.ceil(String(note || '').length / 4)
    var prov = { from: f, strip: strip(), to: bot(to), tier: opts.tier || tierOf(f), outside: outside(f), hop: hop, chain: chain, tokens: tokens, at: new Date().toISOString() }
    if (opts.edited) prov.edited = String(opts.edited)
    if (hop > HOP_MAX) { ring('the commons stopped a chain: ' + f + ' → ' + bot(to) + ' would be hop ' + hop + ' of ' + HOP_MAX + ' (chain ' + chain + ').'); return { ok: false, prov: prov, why: 'the guard stopped this pass: hop ' + hop + ' is past the limit of ' + HOP_MAX + ' for one chain. you have been rung; the chain waits for you.' } }
    if (tokens > BUDGET) { ring('the commons stopped a chain: ' + tokens + ' tokens is past the budget of ' + BUDGET + ' (chain ' + chain + ').'); return { ok: false, prov: prov, why: 'the guard stopped this pass: the chain has spent about ' + tokens + ' tokens, past its budget of ' + BUDGET + '. you have been rung.' } }
    var head = '---\n' + Object.keys(prov).map(function (k) { return k + ': ' + prov[k] }).join('\n') + '\n---\n'
    return { ok: true, prov: prov, head: head }
  }
  function parse(text) {
    var m = /^---\n([\s\S]*?)\n---\n/.exec(String(text || '')); if (!m) return null
    var o = {}; m[1].split('\n').forEach(function (l) { var i = l.indexOf(': '); if (i > 0) o[l.slice(0, i)] = l.slice(i + 2) })
    o.outside = o.outside === 'true'; o.hop = +o.hop || 1; o.tokens = +o.tokens || 0
    return o
  }
  
  
  
  
  function arrive(who, prov) {
    if (!who || !prov) return
    var b = bot(who), up = fresh(b)
    if (up) prov = Object.assign({}, prov, { outside: !!(up.outside || prov.outside), tier: lower(up.tier || 'talk', prov.tier || 'talk'),
      hop: Math.max(+up.hop || 0, +prov.hop || 0), tokens: Math.max(+up.tokens || 0, +prov.tokens || 0), chain: (+up.hop || 0) > (+prov.hop || 0) ? up.chain : prov.chain })
    arrived[b] = { prov: prov, at: Date.now() }
  }

  
  function holds(who, klass) {
    var a = fresh(who); if (!a || klass === 'read') return false
    if (a.outside) return true                                          
    var eff = lower(a.tier || 'talk', tierOf(who))                      
    try { return rank(eff) < rank(P().requiredTier(klass === 'write' ? 'sharp' : klass)) } catch (_) { return true }   
  }

  
  function ring(text) {
    try { var c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__); if (c && c.invoke) return c.invoke('commons_ring', { text: String(text) }).catch(function () {}) } catch (_) {}
    try { console.warn('[guard] ' + text) } catch (_) {}
  }

  var RULES = [
    'green press by tier: talk and pencil wait for their press on every pass; pancakes and up do not (pile_note is klass write; needsOK)',
    'irreversible stays green in every tier, a job by note included (needsOK first line, law.js TOOL)',
    'the lower tier wins for a job that arrived by note (OZ_GUARD.holds)',
    'provenance on every note; outside words never start a job without their press (OZ_GUARD.stamp · holds)',
    'a chain stops past ' + HOP_MAX + ' hops or ' + BUDGET + ' tokens, and rings them (OZ_GUARD.stamp)',
    'the commons is never inside a folder with a remote (electron/commons.js remoteOf)'
  ]
  window.OZ_GUARD = { RULES: RULES, HOP_MAX: HOP_MAX, BUDGET: BUDGET, OUTSIDE: OUTSIDE, saw: saw, outside: outside, stamp: stamp, parse: parse, arrive: arrive, holds: holds, ring: ring, lower: lower, _arrived: arrived, _taint: taint }
})()
