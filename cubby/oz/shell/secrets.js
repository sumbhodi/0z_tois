













;(function () {
  'use strict'
  var TOK = /\{\{([a-z0-9][a-z0-9_.-]{0,39})\}\}/gi
  function core() { var c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__); return c && c.invoke ? c : null }
  function tokensIn(v, acc) {
    acc = acc || []
    if (typeof v === 'string') { var m; TOK.lastIndex = 0; while ((m = TOK.exec(v))) if (acc.indexOf(m[1]) < 0) acc.push(m[1]) }
    else if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { tokensIn(v[k], acc) })
    return acc
  }
  
  async function swapIn(call) {
    var labels = tokensIn(call), none = { used: {}, restore: function () {}, missing: [] }
    if (!labels.length) return none
    var c = core(); if (!c) return { used: {}, restore: function () {}, missing: labels }
    var vals = {}; try { vals = (await c.invoke('secret_values', { labels: labels })) || {} } catch (_) { vals = {} }
    var missing = labels.filter(function (l) { return vals[l] == null }), saved = []
    ;(function walk(o) {
      Object.keys(o).forEach(function (k) {
        var v = o[k]
        if (typeof v === 'string' && v.indexOf('{{') > -1) { var nv = v.replace(TOK, function (all, l) { return vals[l] != null ? vals[l] : all }); if (nv !== v) { saved.push([o, k, v]); o[k] = nv } }
        else if (v && typeof v === 'object') walk(v)
      })
    })(call)
    
    var live = { used: vals }; LIVE.push(live)
    return { used: vals, missing: missing, restore: function () { saved.forEach(function (s) { s[0][s[1]] = s[2] }); var i = LIVE.indexOf(live); if (i > -1) LIVE.splice(i, 1) } }
  }
  
  
  
  
  var LIVE = []
  function tokenize(s) {
    if (!LIVE.length || typeof s !== 'string') return s
    var all = {}; LIVE.forEach(function (l) { Object.keys(l.used || {}).forEach(function (k) { all[k] = l.used[k] }) })
    return scrub(s, all)
  }
  
  function scrub(out, used) {
    var labels = Object.keys(used || {}).filter(function (l) { return String(used[l]).length >= 3 }).sort(function (a, b) { return String(used[b]).length - String(used[a]).length })
    if (!labels.length || out == null) return out
    var s = typeof out === 'string' ? out : (function () { try { return JSON.stringify(out) } catch (_) { return String(out) } })()
    labels.forEach(function (l) { s = s.split(String(used[l])).join('{{' + l + '}}') })
    return typeof out === 'string' ? s : (function () { try { return JSON.parse(s) } catch (_) { return s } })()
  }
  async function list() { var c = core(); if (!c) return []; try { return (await c.invoke('secret_list', {})) || [] } catch (_) { return [] } }
  
  window.OZ_SECRETS = { swapIn: swapIn, scrub: scrub, tokensIn: tokensIn, list: list, tokenize: tokenize, token: function (l) { return '{{' + l + '}}' } }

  
  
  function sfBack() { try { return 'secret fill · the store holds labels only, never shown here' } catch (_) { return 'could not read the store' } }
  if (window.makeTool) window.makeTool({
    id: 'secret_fill', card: 'form', part: 'form', klass: 'stage', readback: sfBack,
    need: 'required: field, label',
    blurb: 'fill one form field with a saved secret by its LABEL (me.phone · me.dob · bank.routing …). you never see the value: the app puts it in.',
    clue:
`put a saved secret into one field of the open PDF form, by its label. you never read or write the value itself.
template: { "tool": "secret_fill", "field": "Phone", "label": "me.phone" }
- required: field, label
- field: the form field's name as form_read lists it. label: the secret's label (secret labels are listed by the human's ⚙ 🗝 panel).
- the same works anywhere: write {{me.phone}} in any tool's text and the app swaps the value in as the tool runs.
edge: a label that is not saved → it says so by its LABEL; ask the human to add it in ⚙ 🗝. never ask the human to type a secret into the chat.`,
    strike: async function (call) {
      var field = String(call.field || '').trim(), label = String(call.label || '').trim().replace(/^\{\{|\}\}$/g, '')
      if (!field || !label) return 'secret_fill needs "field" (the form field) and "label" (the saved secret, e.g. me.phone).'
      var have = (await list()).map(function (x) { return x.label })
      if (have.indexOf(label) < 0) return 'no secret saved as "' + label + '". saved: ' + (have.join(' · ') || 'none yet') + '. ask the human to add it in ⚙ 🗝 (never in the chat).'
      var stage = window.TOOL_USE && window.TOOL_USE.form_stage
      if (!stage || !stage.run) return 'the form card is not open (open 📄 form first).'
      
      var c = { field: field, text: '{{' + label + '}}' }, sw = await swapIn(c)
      if (sw.missing.length) return 'the secret "' + label + '" could not be read from the store.'
      var r; try { r = await stage.run(Object.assign({ tool: 'form_stage' }, c)) } finally { sw.restore() }
      var ok = !/^(✗|no |could not|refused)/i.test(String(scrub(r, sw.used) || ''))
      return ok ? 'filled ✓ ' + field + ' ← {{' + label + '}} (the value went in; you do not see it)' : 'could not fill ' + field + ': ' + String(scrub(r, sw.used)).split('\n')[0]
    },
  })
})()
