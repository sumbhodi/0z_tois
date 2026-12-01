































;(function () {
  if (window.OZ_TYPING) return
  var PAUSE = 2000, MAX_LIVE = 24, STALE = 30 * 60 * 1000, KEEP_SENT = 10 * 60 * 1000
  var st = { on: true, messages: 0, watching: 0 }
  var live = []                                   
  var sent = []                                   
  var SECRET = /(pass|pwd|secret|token|api.?key|\bkey\b|_key|key_|\bpin\b|otp|one.?time|ssn|social.?sec|card|cvv|cvc|iban|routing)/i

  function secret (el) {
    try {
      if (el.tagName === 'INPUT' && String(el.type || '').toLowerCase() === 'password') return true
      var ac = String(el.getAttribute('autocomplete') || '').toLowerCase()
      if (/password|one-time-code|cc-/.test(ac)) return true
      var lab = [el.name, el.id, el.getAttribute('aria-label'), el.getAttribute('placeholder'), el.getAttribute('data-secret') != null ? 'secret' : ''].join(' ')
      return SECRET.test(lab)
    } catch (_) { return true }                   
  }
  function field (t) {
    if (!t || t.nodeType !== 1) return null
    if (t.tagName === 'TEXTAREA') return t
    if (t.tagName === 'INPUT') return /^(text|search|)$/i.test(t.type || '') ? t : null
    var ce = t.closest && t.closest('[contenteditable=""],[contenteditable="true"],[contenteditable="plaintext-only"]')
    return ce || null
  }
  function text (el) { return el.isContentEditable ? (el.innerText || '') : String(el.value || '') }
  function fresh () { return { started: 0, last: 0, edits: 0, typed: 0, bs: 0, del: 0, pastes: 0, pasted: 0, pauses: 0, longest: 0, sentAt: 0, lastText: '' } }
  function sess (el, make) {
    for (var i = 0; i < live.length; i++) if (live[i].el === el) return live[i]
    if (!make) return null
    var r = { el: el, s: fresh() }; live.push(r)
    var now = Date.now()
    live = live.filter(function (x) { return x === r || (now - (x.s.last || now)) < STALE }).slice(-MAX_LIVE)
    st.watching = live.length
    return r
  }
  function close (r, guess) {                       
    var s = r.s
    if ((s.edits || s.pastes) && s.lastText.trim()) { if (!s.sentAt) { s.sentAt = s.last; s.sentGuess = !!guess } sent.push({ s: s, at: Date.now() }) }
    r.s = fresh()
    var now = Date.now(); sent = sent.filter(function (x) { return now - x.at < KEEP_SENT }).slice(-MAX_LIVE)
  }
  
  function opening (r, el) { if ((r.s.edits || r.s.pastes) && !text(el).length) close(r, !r.s.sentAt) }

  document.addEventListener('beforeinput', function (e) {
    var el = field(e.target); if (!el || secret(el)) return
    var r = sess(el, true), it = String(e.inputType || '')
    if (it !== 'insertFromPaste') opening(r, el)     
    var s = r.s, now = Date.now()
    if (s.sentAt) s.sentAt = 0                       
    if (it === 'insertFromPaste' || it === 'insertFromYank') {
      if (!s.started) s.started = now; s.last = now; return   
    }
    if (it === 'insertFromDrop') {
      var n = 0; try { n = ((e.dataTransfer && e.dataTransfer.getData('text/plain')) || '').length } catch (_) {}
      s.pastes++; s.pasted += n; if (!s.started) s.started = now; s.last = now; return
    }
    var ins = /^insert(Text|LineBreak|Paragraph|ReplacementText|CompositionText)$/.test(it), del = /^delete/.test(it)
    if (!ins && !del) return
    if (s.last) { var gap = now - s.last; if (gap > PAUSE) s.pauses++; if (gap > s.longest) s.longest = gap }
    if (!s.started) s.started = now
    s.last = now; s.edits++
    if (ins) {
      var d = e.data != null ? String(e.data) : ''
      if (!d && e.dataTransfer) { try { d = e.dataTransfer.getData('text/plain') || '' } catch (_) {} }
      s.typed += (it === 'insertLineBreak' || it === 'insertParagraph') ? 1 : d.length
    } else if (/Backward/.test(it)) s.bs++
    else s.del++
  }, true)
  
  document.addEventListener('paste', function (e) {
    var el = field(e.target); if (!el || secret(el)) return
    var r = sess(el, true), n = 0
    opening(r, el); if (r.s.sentAt) r.s.sentAt = 0
    try { n = (e.clipboardData && e.clipboardData.getData('text/plain') || '').length } catch (_) {}
    r.s.pastes++; r.s.pasted += n
  }, true)
  document.addEventListener('input', function (e) {
    var el = field(e.target); if (!el || secret(el)) return
    var r = sess(el, false); if (!r) return
    var t = text(el); if (t.trim()) r.s.lastText = t
  }, true)
  
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return
    var el = field(e.target); if (!el || secret(el)) return
    var r = sess(el, false); if (!r) return
    var t = text(el); if (t.trim()) r.s.lastText = t
    if (r.s.lastText.trim()) r.s.sentAt = Date.now()
  }, true)
  
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('button,[role=button],input[type=submit]'); if (!b) return
    var r = live.length ? live[live.length - 1] : null; for (var i = live.length - 1; i >= 0; i--) if (live[i].s.last > (r ? r.s.last : 0)) r = live[i]
    if (!r || !r.s.edits && !r.s.pastes) return
    var t = text(r.el); if (t.trim()) r.s.lastText = t
    if (r.s.lastText.trim() && !r.s.sentAt) r.s.sentAt = Date.now()
  }, true)

  function norm (x) { return String(x || '').replace(/\s+/g, ' ').trim() }
  function words (content) {
    if (typeof content === 'string') return content
    if (Array.isArray(content)) return content.map(function (p) { return p && (p.text || (typeof p === 'string' ? p : '')) || '' }).join(' ')
    return ''
  }
  function matches (said, typed) {
    if (!typed) return false
    if (said === typed) return true
    if (typed.length >= 8 && said.indexOf(typed) >= 0) return true                        
    return said.slice(-typed.length) === typed && (said.length === typed.length || /\W/.test(said.charAt(said.length - typed.length - 1)))
  }
  function summary (s) {
    var kept = s.lastText.length, ms = Math.max(0, s.sentAt - s.started), d = new Date(s.sentAt), r2 = function (x) { return Math.round(x * 100) / 100 }
    var o = { started: new Date(s.started).toISOString(), sent: d.toISOString(), ms: ms, kept: kept, typed: s.typed, edits: s.edits,
      backspaces: s.bs, deletions: s.del, errorRate: s.edits ? r2((s.bs + s.del) / s.edits) : 0, pauses: s.pauses, longestPauseMs: s.longest,
      cpm: ms > 0 ? Math.round(s.typed / (ms / 60000)) : 0, editRatio: kept ? r2(s.edits / kept) : 0, hour: d.getHours() }
    if (s.pastes) { o.pastes = s.pastes; o.pasted = s.pasted }
    if (s.sentGuess) o.sentGuess = true
    return o
  }
  
  function take (bot, content) {
    try {
      var said = norm(words(content)); if (!said) return null
      for (var i = sent.length - 1; i >= 0; i--) if (matches(said, norm(sent[i].s.lastText))) { var s = sent.splice(i, 1)[0].s; st.messages++; return summary(s) }
      
      for (var j = live.length - 1; j >= 0; j--) {
        var r = live[j]; if (!(r.s.edits || r.s.pastes)) continue
        var t = norm(text(r.el)) || norm(r.s.lastText)
        if (matches(said, t)) { if (!r.s.sentAt) r.s.sentAt = Date.now(); r.s.lastText = r.s.lastText || text(r.el); var out = summary(r.s); r.s = fresh(); st.messages++; return out }
      }
    } catch (e) { try { console.error('[typing] take threw', e) } catch (_) {} }
    return null
  }
  window.OZ_TYPING = { take: take, status: function () { return { on: st.on, messages: st.messages, watching: live.length, waiting: sent.length } } }
})()
