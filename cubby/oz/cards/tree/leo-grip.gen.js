



;(function () {
  'use strict'
  const core = () => (window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)) || null
  const inv = (cmd, args) => { const c = core(); if (!c || !c.invoke) return Promise.reject(new Error('this needs the app')); return c.invoke(cmd, args || {}) }
  const HEARTH = () => 'http://127.0.0.1:' + (window.ozSeat ? 8970 : 7970)
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  const home = p => String(p || '').replace(/^\/Users\/[^/]+/, '~')
  async function grip (verb, names, call) {
    const params = {}; for (const k of names) if (call && call[k] != null && call[k] !== '') params[k] = call[k]
    let j; try { j = JSON.parse(await inv('fetch_post', { url: HEARTH() + '/grip/run', body: JSON.stringify({ verb, params, by: 'leonardo' }) })) }
    catch (e) { return 'grip_' + verb + ': 0z Leonardo did not answer (' + ((e && e.message) || e) + '). Nothing ran. The human opens 0z Leonardo.' }
    if (!j.ok) return 'grip_' + verb + ': ' + j.error + '. Nothing ran: fix the call.'
    for (let i = 0; i < 7200; i++) {
      await sleep(1000)
      let s; try { s = JSON.parse(await inv('fetch_page', { url: HEARTH() + '/grip/status?id=' + encodeURIComponent(j.id) })) } catch (_) { continue }
      if (s.state === 'queued' || s.state === 'running') continue
      if (s.state !== 'done') return '✗ grip_' + verb + ': ' + (s.error || 'it failed') + '. Nothing was made.'
      const rb = s.readback
      const made = rb && rb.exists ? home(rb.path) + ' (' + [rb.duration != null ? rb.duration + ' s' : '', rb.width ? rb.width + 'x' + rb.height : '', rb.mb + ' MB'].filter(Boolean).join(' · ') + ')' : 'no file (a reading)'
      return '✓ grip_' + verb + ' · ' + s.secs + ' s · ' + made + (s.data ? ' · ' + JSON.stringify(s.data).slice(0, 1500) : '') + (s.note ? ' · ' + s.note : '')
    }
    return 'grip_' + verb + ': still running after two hours; it is in the log (generated/grip/runs.jsonl)'
  }
  const back = verb => () => 'grip: what was made is in 0z Leonardo\'s library, generated/grip/' + verb + '/; every run is a line in generated/grip/runs.jsonl'
  const MT = window.makeTool; if (!MT) return
  MT({ id: "grip_contact_sheet", card: 'tree', klass: "write", readback: back("contact_sheet"), need: "required: path",
    blurb: "🎞 a frame every N seconds over a stretch of a video, the time printed under each, on one JPG",
    clue: "a frame every N seconds over a stretch of a video, the time printed under each, on one JPG.\ntemplate: {\"tool\": \"grip_contact_sheet\", \"path\": \"/Users/…/take.mp4\"}\n- \"path\": required (file): the video\n- \"a\": optional (sec): from (seconds) (default 0.0)\n- \"b\": optional (sec): to (seconds; default the end)\n- \"step\": optional (sec): seconds between frames (default 5.0)\n- \"cols\": optional (int): columns (default 4)\n- \"w\": optional (int): width of each frame (default 360)\n- paths are full paths on his Mac. Local only, free. 0z Leonardo must be open (its server answers this); if not, say so.",
    strike: call => grip("contact_sheet", ["path", "a", "b", "step", "cols", "w"], call) })
  MT({ id: "grip_stitch", card: 'tree', klass: "write", readback: back("stitch"), need: "required: paths",
    blurb: "🧵 join clips end to end into one MP4, re-encoded to one size and fps so mixed 24/25/30 fps clips do not scramble",
    clue: "join clips end to end into one MP4, re-encoded to one size and fps so mixed 24/25/30 fps clips do not scramble.\ntemplate: {\"tool\": \"grip_stitch\", \"paths\": [\"/Users/…/a.mp4\", \"/Users/…/b.mp4\"]}\n- \"paths\": required (files): the clips, in order\n- \"fps\": optional (num): frames per second (0 = the first clip's) (default 0)\n- \"name\": optional (str): a name for the result (optional) (default )\n- paths are full paths on his Mac. Local only, free. 0z Leonardo must be open (its server answers this); if not, say so.",
    strike: call => grip("stitch", ["paths", "fps", "name"], call) })
  MT({ id: "grip_side_by_side", card: 'tree', klass: "write", readback: back("side_by_side"), need: "required: paths",
    blurb: "◫ two or three takes playing side by side, cut to the shortest, with one of their sounds",
    clue: "two or three takes playing side by side, cut to the shortest, with one of their sounds.\ntemplate: {\"tool\": \"grip_side_by_side\", \"paths\": [\"/Users/…/a.mp4\", \"/Users/…/b.mp4\"]}\n- \"paths\": required (files): 2 or 3 clips\n- \"sound\": optional (int): whose sound: 1, 2 or 3 (0 = silent) (default 1)\n- \"h\": optional (int): height of each (default 540)\n- paths are full paths on his Mac. Local only, free. 0z Leonardo must be open (its server answers this); if not, say so.",
    strike: call => grip("side_by_side", ["paths", "sound", "h"], call) })
  MT({ id: "grip_sharpen", card: 'tree', klass: "write", readback: back("sharpen"), need: "required: path",
    blurb: "✨ Apple's on-Mac super-resolution: standard (x4) · crisp (x2 then x4, down to 2K) · x2 · x4. Its output is marked -AI",
    clue: "Apple's on-Mac super-resolution: standard (x4) · crisp (x2 then x4, down to 2K) · x2 · x4. Its output is marked -AI.\ntemplate: {\"tool\": \"grip_sharpen\", \"path\": \"/Users/…/take.mp4\"}\n- \"path\": required (file): the clip\n- \"preset\": optional (str, one of standard · crisp · x2 · x4): standard · crisp · x2 · x4 (default standard)\n- paths are full paths on his Mac. Local only, free. 0z Leonardo must be open (its server answers this); if not, say so.\n- its output is made by a model and its name ends -AI.",
    strike: call => grip("sharpen", ["path", "preset"], call) })
  MT({ id: "grip_shutter_blur", card: 'tree', klass: "write", readback: back("shutter_blur"), need: "required: path",
    blurb: "💨 motion blur like a slower shutter: in-betweens to 100 fps, blend 4, back to 25 (his first try read as the wrong direction)",
    clue: "motion blur like a slower shutter: in-betweens to 100 fps, blend 4, back to 25 (his first try read as the wrong direction).\ntemplate: {\"tool\": \"grip_shutter_blur\", \"path\": \"/Users/…/take.mp4\"}\n- \"path\": required (file): the clip\n- \"blend\": optional (int): frames blended (default 4)\n- \"fps\": optional (num): frames per second out (default 25)\n- paths are full paths on his Mac. Local only, free. 0z Leonardo must be open (its server answers this); if not, say so.",
    strike: call => grip("shutter_blur", ["path", "blend", "fps"], call) })
  MT({ id: "grip_word_times", card: 'tree', klass: "write", readback: back("word_times"), need: "required: path",
    blurb: "📝 every spoken word with its start and end, on this Mac (Leonardo's own ear, free): words.json + transcript.txt",
    clue: "every spoken word with its start and end, on this Mac (Leonardo's own ear, free): words.json + transcript.txt.\ntemplate: {\"tool\": \"grip_word_times\", \"path\": \"/Users/…/take.mp4\"}\n- \"path\": required (file): the clip or sound\n- paths are full paths on his Mac. Local only, free. 0z Leonardo must be open (its server answers this); if not, say so.",
    strike: call => grip("word_times", ["path"], call) })
  MT({ id: "grip_phone_copy", card: 'tree', klass: "write", readback: back("phone_copy"), need: "required: path",
    blurb: "📱 a small copy (30 MB or less by default) so it reaches his phone",
    clue: "a small copy (30 MB or less by default) so it reaches his phone.\ntemplate: {\"tool\": \"grip_phone_copy\", \"path\": \"/Users/…/take.mp4\"}\n- \"path\": required (file): the clip\n- \"mb\": optional (num): the most it may weigh, in MB (default 30)\n- \"h\": optional (int): height (default 720)\n- paths are full paths on his Mac. Local only, free. 0z Leonardo must be open (its server answers this); if not, say so.",
    strike: call => grip("phone_copy", ["path", "mb", "h"], call) })
  MT({ id: "grip_find_frozen_silent", card: 'tree', klass: "read", readback: back("find_frozen_silent"), need: "required: path",
    blurb: "🧊 the stretches where the picture is frozen AND nothing is said (freezedetect ∩ silencedetect). Makes no file: a list of [start, end]",
    clue: "the stretches where the picture is frozen AND nothing is said (freezedetect ∩ silencedetect). Makes no file: a list of [start, end].\ntemplate: {\"tool\": \"grip_find_frozen_silent\", \"path\": \"/Users/…/take.mp4\"}\n- \"path\": required (file): the video\n- \"min\": optional (sec): the shortest stretch that counts (default 0.5)\n- \"noise\": optional (num): picture: dB of change still called frozen (default -50)\n- \"quiet\": optional (num): sound: dB still called silent (default -35)\n- paths are full paths on his Mac. Local only, free. 0z Leonardo must be open (its server answers this); if not, say so.",
    strike: call => grip("find_frozen_silent", ["path", "min", "noise", "quiet"], call) })
})()
