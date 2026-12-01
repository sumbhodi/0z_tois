














;(function () {
  const editable = el => !!(el && el.closest && el.closest('textarea, input, [contenteditable="true"], .monaco-editor, .ProseMirror'))
  const dragHasPayload = e => {
    const t = (e.dataTransfer && e.dataTransfer.types) || []
    return Array.prototype.includes.call(t, 'Files') || Array.prototype.includes.call(t, 'text/uri-list')
  }
  
  function targetBar(e) {
    const under = e.target && e.target.closest && e.target.closest('.agent-bar')
    if (under) return under
    const bars = document.querySelectorAll('.agent-bar')
    return bars.length === 1 ? bars[0] : null
  }

  
  
  async function dropUrl(bar, url) {
    const sink = { file: f => window.attachFile(bar, f), note: t => window.botSay && window.botSay(bar, t) }
    const sn0 = window.OZ_LANE && window.OZ_LANE.sniff ? window.OZ_LANE.sniff(url) : { kind: 'url' }
    if (sn0.kind === 'youtube') {
      sink.file(new File(['FROM: ' + url + '\n\nA YOUTUBE VIDEO (id ' + sn0.id + '), not a page — the clean-read ladder was skipped on purpose.\nTHE PRIMED MOVE: yt_transcript saves its transcript to the library (lessons/transcripts/). ASK THE HUMAN FIRST — "want the transcript saved?" — then fire it on a yes and digest what comes back.'], 'link-youtube-' + sn0.id + '.txt', { type: 'text/plain' }))
      return
    }
    let text = ''
    try { text = await (window.OZ_CLEAN_READ ? window.OZ_CLEAN_READ(url) : Promise.reject(new Error('no clean read'))) } catch (e) {
      const why = (e && e.say) || ((e && e.blocked) ? 'a wall or a bouncer' : ((e && e.message) || 'no read'))
      const pasted = window.ozPrompt ? await window.ozPrompt('the site did not hand over the text (' + why + '). open it yourself, copy the pertinent part, paste it here:', '') : null
      if (!pasted || !pasted.trim()) { if (sink.note) sink.note('the read was walled and nothing was pasted — nothing attached.'); return }
      text = pasted.trim()
    }
    let host = 'page'; try { host = new URL(url).hostname.replace(/^www\./, '') } catch (_) {}
    const name = 'link-' + host.replace(/[^a-z0-9.-]/gi, '') + '.txt'
    sink.file(new File(['FROM: ' + url + '\n\n' + text], name, { type: 'text/plain' }))
  }

  window.addEventListener('dragover', e => { if (dragHasPayload(e)) e.preventDefault() })
  window.addEventListener('drop', e => {
    if (!dragHasPayload(e)) return
    const files = Array.from((e.dataTransfer && e.dataTransfer.files) || [])
    const uri = !files.length && e.dataTransfer ? (e.dataTransfer.getData('text/uri-list') || '').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'))[0] : ''
    
    if (!files.length && uri && editable(e.target)) return
    e.preventDefault()
    const bar = targetBar(e)
    if (!bar) { if (window.ozAlert) window.ozAlert('drop it on a bot\'s bar — the drop rides that bot\'s ＋.'); return }
    if (files.length) files.forEach(f => window.attachFile && window.attachFile(bar, f))
    else if (/^https?:\/\//i.test(uri)) dropUrl(bar, uri)
  })
})()
