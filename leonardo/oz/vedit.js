













;(function () {
  const invoke = window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke
  const API = window.LEO_AT.engine   
  const VIDEO_EXT = /\.(mp4|m4v|mov|webm|mkv)$/i, AUDIO_EXT = /\.(wav|mp3|m4a|aac|flac|ogg|aif|aiff|caf)$/i
  const FILTERS = ['none', 'bw', 'sepia', 'warm', 'cool', 'fade', 'vivid', 'noir', 'film', 'matte', 'punch', 'dusk']   
  const FLT_LABEL = { none: 'none', bw: 'B&W' }
  const ADJ = [['b', 'brightness'], ['c', 'contrast'], ['hi', 'highlights'], ['sh', 'shadows'], ['w', 'warmth'], ['s', 'saturation']]   
  const SESSION = 'leo_vedit_session'
  const EQ_BANDS = [20, 80, 200, 600, 1000, 2000, 5000, 10000]   
  const hz = f => f >= 1000 ? (f / 1000) + 'k' : String(f)
  let aud = null   
  let V = null, host = null, vid = null, cv = null, cx = null, tl = null, ov = null, lut = null, lutKey = '', raf = 0, playing = false, wings = null

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
  const $q = sel => host.querySelector(sel)
  const fmtT = t => { t = Math.max(0, t || 0); const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2) }
  const esc = x => String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  async function getJ(path) { const r = await fetch(API + path); return r.json() }
  async function postJ(path, body) { const r = await fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return r.json() }
  async function stillUp() {
    try { if ((await fetch(API + '/health')).ok) return true } catch (e) {}
    if (typeof window.ensureStill === 'function') { say('starting the image engine (the cutting room runs through it)…'); try { return !!(await window.ensureStill()) } catch (e) {} }   
    return false
  }
  function say(m) { const el = $q('.ve-status'); if (el) el.textContent = m || '' }

  
  const pieceLen = c => Math.max(0, (c.out - c.in) / (c.speed || 1))
  const total = () => V.clips.reduce((a, c) => a + pieceLen(c), 0)
  const fps = () => (V.clips.find(c => c.video) || {}).fps || 30
  function at(t) {   
    let acc = 0
    for (let i = 0; i < V.clips.length; i++) { const c = V.clips[i], L = pieceLen(c); if (t < acc + L || i === V.clips.length - 1) return { i, local: c.in + clamp(t - acc, 0, L) * (c.speed || 1), start: acc }; acc += L }
    return { i: -1, local: 0, start: 0 }
  }
  const startOf = i => V.clips.slice(0, i).reduce((a, c) => a + pieceLen(c), 0)
  const bare = c => ({ ...c, peaks: undefined, thumbs: undefined })
  const snapshot = () => JSON.stringify({ lanes: (V.lanes || []).map(l => ({ ...l, clips: l.clips.map(bare) })), selL: V.selL, clips: V.clips.map(bare), range: V.range, marks: V.marks, trans: V.trans, adj: V.adj, filter: V.filter, fk: V.fk, scope: V.scope, audio: V.audio, span: V.span, reach: V.reach, mainT: V.mainT, bpm: V.bpm, countIn: V.countIn, vfade: V.vfade, kind: V.kind, sel: V.sel, frame: V.frame })
  function pushUndo() { V.undo.push(snapshot()); if (V.undo.length > 60) V.undo.shift(); V.redo = []; autosave() }
  function restoreSnap(js) {
    const all = [...V.clips, ...(V.lanes || []).flatMap(l => l.clips)], cache = new Map(all.map(c => [c.path, { peaks: c.peaks, thumbs: c.thumbs }]))
    const o = JSON.parse(js); Object.assign(V, o); V.lanes = V.lanes || []; defaults()
    ;[...V.clips, ...V.lanes.flatMap(l => l.clips)].forEach(c => Object.assign(c, cache.get(c.path) || {}))
    paintAll(); seek(Math.min(V.t, total()))
  }
  function undo() { if (V.undo.length < 2) return; V.redo.push(V.undo.pop()); restoreSnap(V.undo[V.undo.length - 1]); autosave() }
  function redo() { if (!V.redo.length) return; const s = V.redo.pop(); V.undo.push(s); restoreSnap(s); autosave() }
  function autosave() { try { localStorage.setItem(SESSION, snapshot()) } catch (e) {} }

  
  function defaults() {   
    V.mainT = V.mainT || { gain: 0, comp: 0, eq: [0, 0, 0, 0, 0, 0, 0, 0], volume: 1, mute: false, look: null }
    if (V.frame == null) V.frame = ''   
    V.dead = V.dead || []; V.span = V.span || 'clip'; V.reach = V.reach || 'this'; V.bpm = V.bpm || 100; if (V.countIn == null) V.countIn = 4; V.lanes = V.lanes || []
  }
  async function probeClip(path) {
    const p = await getJ('/media/probe?path=' + encodeURIComponent(path))
    if (p.error) throw new Error(p.error + ': ' + path.split('/').pop())
    return { path: p.path, name: p.name, dur: p.duration, video: p.video, audio: p.audio, width: p.width, height: p.height, fps: p.fps || 30, in: 0, out: p.duration, speed: 1, volume: 1, mute: false, peaks: [], thumbs: [] }
  }
  async function loadLooks(c) {   
    try { const n = Math.min(6000, Math.max(400, Math.round(c.dur * 40))); const r = await getJ('/media/peaks?path=' + encodeURIComponent(c.path) + '&n=' + n); c.peaks = r.peaks || [] } catch (e) {}
    paintTimeline()
    if (c.video) { try { const r = await getJ('/media/thumbs?path=' + encodeURIComponent(c.path) + '&n=' + Math.min(24, Math.max(4, Math.round(c.dur / 4)))); c.thumbs = (r.thumbs || []).map((u, k) => { const im = new Image(); im.onload = paintTimeline; im.src = u; return { im, t: r.times[k] } }) } catch (e) {} }
    paintTimeline()
  }
  async function open(paths, opts) {
    opts = opts || {}
    if (!paths || !paths.length) return
    host = host || document.querySelector('.pane[data-pane=edit]')
    if (!await stillUp()) { alert('the image engine is not answering — the cutting room runs through it. Start it from ⚙ and try again.'); return }   
    let clips = []
    if (window.LEO_PICKED) {   
      say && host.querySelector('.ve-status') && say('copying into picked…')
      try { paths = await Promise.all(paths.map(p => window.LEO_PICKED(p, AUDIO_EXT.test(p) ? 'sounds' : 'moves'))) } catch (e) { alert('could not copy it in: ' + e); return }
    }
    try { clips = await Promise.all(paths.map(probeClip)) } catch (e) { alert('could not open: ' + e.message); return }
    if (opts.append && V) { V.clips.push(...clips); clips.forEach(loadLooks); pushUndo(); paintAll(); return }
    begin(clips, opts)
  }
  
  function begin(clips, opts) {
    V = { kind: clips.some(c => c.video) ? 'video' : 'audio', clips, sel: 0, t: 0, pxps: 0, range: null, marks: [], trans: { kind: 'none', dur: 0.5 },
          adj: { b: 0, c: 0, s: 0, w: 0, hi: 0, sh: 0 }, filter: 'none', audio: { volume: 100, fade_in: 0, fade_out: 0, normalize: false, denoise: false, mute: false },
          vfade: { in: 0, out: 0 }, fmt: 'm4a', undo: [], redo: [], lanes: [], selL: null,
          span: 'clip', reach: 'this', mainT: { gain: 0, comp: 0, eq: [0, 0, 0, 0, 0, 0, 0, 0], volume: 1, mute: false, look: null }, dead: [], bpm: 100, countIn: 4 }
    if (opts.restore) { try { const o = JSON.parse(opts.restore); Object.assign(V, o, { clips: V.clips.map((c, k) => Object.assign(c, (o.clips || [])[k] || {})) }) } catch (e) {} }
    V.lanes = V.lanes || []; defaults(); build(); clips.forEach(loadLooks); V.lanes.forEach(l => l.clips.forEach(loadLooks)); pushUndo()
  }
  
  
  
  
  async function openCut(cut) {
    host = host || document.querySelector('.pane[data-pane=edit]')
    if (!await stillUp()) { alert('the image engine is not answering — the cutting room runs through it. Start it from ⚙ and try again.'); return }   
    const base = {}
    try { for (const p of cut.pieces) if (!base[p.path]) base[p.path] = await probeClip(p.path) } catch (e) { alert('could not open: ' + e.message); return }
    const clips = cut.pieces.map(p => Object.assign({}, base[p.path], { in: +p.in, out: +p.out, speed: +(p.speed || 1), mute: !!p.mute, peaks: [], thumbs: [] },
      p.sound ? { sound: p.sound } : {}, p.cam ? { cam: p.cam } : {}))
    const prev = V ? snapshot() : null   
    begin(clips, {})
    if (prev) V.undo.unshift(prev)
    say('🦁 Leonardo\'s cut is on the timeline: ' + clips.length + ' pieces, ' + fmtT(total()) + '. Look it over, then 💾 save.')
  }
  
  
  
  let REC = null
  function recBegin(mode) {
    const c = V.clips[V.sel]; if (mode === 'clip' && !c) { say('choose a clip first'); return }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { say('no microphone in this view'); return }
    const AC = window.AudioContext || window.webkitAudioContext, ctx = new AC(), resumed = ctx.resume ? ctx.resume().catch(() => {}) : null   
    const r = { ctx, chunks: [], rate: ctx.sampleRate, t0: null, playAt: null, level: 0, n: 0, onto: mode === 'clip' ? V.sel : null, hear: !!($q('.ve-rec-hear') || {}).checked, t1: Date.now() }
    REC = r; paintRec()
    if (r.onto != null) { seek(startOf(r.onto)); play() }   
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(async stream => {
      await resumed; if (REC !== r) { stream.getTracks().forEach(t => t.stop()); return }
      r.stream = stream; const src = ctx.createMediaStreamSource(stream), proc = ctx.createScriptProcessor(4096, 1, 1); r.proc = proc
      proc.onaudioprocess = e => {
        const d = new Float32Array(e.inputBuffer.getChannelData(0)); if (r.t0 == null) r.t0 = ctx.currentTime - d.length / r.rate
        r.chunks.push(d); r.n += d.length; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * d[i]; r.level = Math.sqrt(s / (d.length / 4)); paintRec()
        if (r.onto != null && r.shift == null) { const c = V.clips[r.onto]; r.shift = c ? (vid.currentTime - c.in) / (c.speed || 1) - d.length / r.rate : 0 }   
      }
      src.connect(proc); proc.connect(ctx.destination)
    }).catch(e => { REC = null; try { ctx.close() } catch (_) {} paintRec(); say('mic: ' + (e.message || e) + ' — allow Leonardo in System Settings › Privacy › Microphone') })
  }
  async function recFinish() {
    const r = REC; if (!r) return; REC = null; stop(); paintRec()
    try { r.proc && r.proc.disconnect(); r.stream && r.stream.getTracks().forEach(t => t.stop()); await r.ctx.close() } catch (e) {}
    if (!r.n) { say('nothing was recorded'); return }
    
    let lead = 0
    if (r.onto != null && r.shift) { if (r.shift > 0) { const pad = new Float32Array(Math.round(r.shift * r.rate)); r.chunks.unshift(pad); r.n += pad.length } else lead = -r.shift }
    const path = await saveWav(r, recPath())
    if (!path) return
    if (r.onto != null && V.clips[r.onto]) { const c = V.clips[r.onto]; c.sound = { path, mode: 'replace', offset: +lead.toFixed(3) }; V.sel = r.onto; pushUndo(); paintPanels(); seek(startOf(r.onto)); say('● take laid on clip ' + (r.onto + 1) + ' (' + fmtT(r.n / r.rate) + ') · ▶︎ to hear it') }
    else { await open([path], { append: true }); say('● new clip: ' + path.split('/').pop()) }
  }
  function recPath() {   
    const d = new Date(), p = n => String(n).padStart(2, '0'), stamp = d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds())
    const dir = LIBDIR('sounds') || (V && V.clips[0] ? V.clips[0].path.replace(/\/[^/]+$/, '') : '')
    return dir + '/rec-' + stamp + '.wav'
  }
  async function saveWav(r, path) {
    const n = r.n, buf = new ArrayBuffer(44 + n * 2), dv = new DataView(buf), w = (o, t) => { for (let i = 0; i < t.length; i++) dv.setUint8(o + i, t.charCodeAt(i)) }
    w(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true)
    dv.setUint32(24, r.rate, true); dv.setUint32(28, r.rate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * 2, true)
    let o = 44; for (const c of r.chunks) for (let i = 0; i < c.length; i++, o += 2) dv.setInt16(o, Math.max(-1, Math.min(1, c[i])) * 0x7fff, true)
    const bytes = new Uint8Array(buf); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
    if (!invoke) { say('recording saves inside the app'); return null }
    try { await invoke('write_b64', { path, b64: btoa(bin) }); paintSounds(); return path } catch (e) { say('✗ could not save the take: ' + e); return null }
  }
  function paintRec() {
    host && host.querySelectorAll('.ve-rec').forEach(b => { const mine = REC && ((b.dataset.v === 'recClip') === (REC.onto != null)); b.classList.toggle('live', !!mine); b.disabled = !!REC && !mine
      b.textContent = mine ? '■ stop' : (b.dataset.v === 'recClip' ? '● record onto this clip' : '● record a new clip') })
    const m = host && $q('.ve-rec-meter'); if (!m) return
    m.hidden = !REC; if (REC) { const bars = Math.max(0, Math.min(12, Math.round((Math.log10(Math.max(REC.level, 1e-4)) + 4) * 3))); m.textContent = '● ' + fmtT((Date.now() - REC.t1) / 1000) + '  ' + '▮'.repeat(bars).padEnd(12, '▯') }
  }

  
  
  
  
  
  const TRANS = [['none', 'cut'], ['fade', 'crossfade'], ['black', 'dip to black'], ['white', 'dip to white'], ['dissolve', 'dissolve'], ['wipeleft', 'wipe ←'], ['wiperight', 'wipe →'],
                 ['slideleft', 'slide ←'], ['slideright', 'slide →'], ['circleopen', 'circle'], ['radial', 'radial'], ['smoothleft', 'smooth'], ['pixelize', 'pixelize'], ['zoomin', 'zoom']]   
  const BLENDS = [['normal', 'normal'], ['screen', 'screen (double exposure)'], ['lighten', 'lighten'], ['multiply', 'multiply (shadows)'], ['overlay', 'overlay'], ['difference', 'difference']]
  const TRACKS_PANEL = `<section class="ed-panel" data-panel="tracks" hidden><header class="ed-panel-head"><span class="ed-panel-ico">🎚</span><span class="ed-panel-title">Tracks</span></header>
            <div class="ed-panel-body">
              <div class="ed-xform ve-row"><button class="ed-xbtn" data-v="laneAudio" title="a sound track under the picture">＋ sound track</button><button class="ed-xbtn ve-vonly" data-v="laneVideo" title="a picture layer over the main track">＋ picture layer</button></div>
              

              <div class="ed-xform ve-row"><button class="ed-xbtn ve-trec" data-v="trackRec" title="from the playhead: a count-in, then it records while the edit plays">● record a new track</button></div>
              <div class="ve-sl"><span>bpm</span><input type="number" min="30" max="300" step="1" value="100" class="ve-bpm" title="the count-in's tempo"><b></b></div>
              <div class="ve-sl"><span>count-in</span><select class="ve-cin"><option value="0">none</option><option value="2">2 beats</option><option value="4" selected>4 beats</option><option value="8">8 beats</option></select><b></b></div>
              <label class="ve-ck"><input type="checkbox" class="ve-trec-hear"> hear the edit while I record (headphones)</label>
              <div class="ve-rec-meter ve-trec-meter" hidden></div>
              <div class="ve-lanes"></div>
              <div class="ve-lclip" hidden>
                <div class="ed-side-h">chosen <span class="ve-lclip-name"></span></div>
                <div class="ve-lc-video">
                  <div class="ve-sl"><span>opacity</span><input type="range" min="0" max="1" step="0.01" value="1" data-lc="opacity"><b data-lcv="opacity">100%</b></div>
                  <div class="ve-sl"><span>blend</span><select class="ve-blend">${BLENDS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select><b></b></div>
                  <div class="ve-sl"><span>size</span><input type="range" min="0.05" max="2" step="0.01" value="1" data-lc="scale"><b data-lcv="scale">100%</b></div>
                  <div class="ve-sl"><span>← →</span><input type="range" min="-1" max="1" step="0.005" value="0" data-lc="x"><b data-lcv="x">0</b></div>
                  <div class="ve-sl"><span>↑ ↓</span><input type="range" min="-1" max="1" step="0.005" value="0" data-lc="y"><b data-lcv="y">0</b></div>
                </div>
                <div class="ve-lc-audio"><div class="ve-sl"><span>its volume</span><input type="range" min="0" max="2" step="0.01" value="1" data-lc="volume"><b data-lcv="volume">100%</b></div></div>
                <div class="ed-xform ve-row"><button class="ed-xbtn" data-v="lcHere" title="move it to start at the playhead">to the playhead</button><button class="ed-xbtn" data-v="lcDel" title="take it off the track">✕ remove</button></div>
              </div>
              <div class="ve-hint">drag a clip on a track to move it · its edges to trim · double-click a slider: its middle</div>
            </div>
          </section>`
  
  
  
  
  
  
  const CROP_ARS = [['16:9', 'wide'], ['9:16', 'tall'], ['1:1', 'square'], ['free', 'unlocked']]
  const LOCKS = [['', 'off'], ['16:9', '16:9'], ['9:16', '9:16'], ['1:1', '1:1'], ['4:5', '4:5'], ['4:3', '4:3']]
  const firstV = () => V.clips.find(c => c.video) || {}
  const ratio = r => { const [a, b] = String(r).split(':').map(Number); return a / b }
  const srcAR = c => (c && c.width && c.height) ? c.width / c.height : 16 / 9
  const cropAR = c => srcAR(c) * (c.crop ? c.crop.w / c.crop.h : 1)   
  const outAR = () => V.frame ? ratio(V.frame) : srcAR(firstV())   
  const frameOn = () => V.kind === 'video' && (V.frame || V.clips.some(c => c.crop) || V.cropEdit)
  function boxFor(c, ar, z) {   
    if (ar === 'free') return { x: 0, y: 0, w: 1, h: 1 }
    const sa = srcAR(c), A = ratio(ar); let w = 1, h = 1; if (sa > A) w = A / sa; else h = sa / A
    w *= z || 1; h *= z || 1; return { x: (1 - w) / 2, y: (1 - h) / 2, w, h }
  }
  const MASK_PANEL = `<section class="ed-panel" data-panel="mask" hidden><header class="ed-panel-head"><span class="ed-panel-ico">🎭</span><span class="ed-panel-title">Mask</span></header>
            <div class="ed-panel-body">
              <div class="ve-hint">for the chosen clip · the kept part shows over what is under it, so a cut-out works best on a picture layer</div>
              <div class="ed-side-h">remove the background</div>
              <div class="ed-xform ve-row"><button class="ed-xbtn" data-v="mkSubject" title="Apple Vision: whatever stands out — a person, an animal, an object">✂︎ keep the subject</button><button class="ed-xbtn" data-v="mkPerson" title="Apple Vision: people, steadier frame to frame">✂︎ keep the people</button></div>
              <div class="ed-side-h">cut by depth</div>
              <div class="ed-xform ve-row"><button class="ed-xbtn" data-v="mkDepth" title="Depth Anything V2 Small: how near every pixel is; then a level keeps what is nearer">◐ depth map</button></div>
              <div class="ve-mk-fetch" hidden><div class="ve-hint">cut by depth needs Depth Anything V2 Small (about 99 MB, Apache 2.0, from Hugging Face) — once</div><button class="ed-xbtn" data-v="mkFetch">download it</button></div>
              <div class="ve-mk-status ve-hint"></div>
              <div class="ve-mk-on" hidden>
                <label class="ve-ck"><input type="checkbox" class="ve-mk-use"> use the mask</label>
                <label class="ve-ck"><input type="checkbox" class="ve-mk-inv"> keep the other part</label>
                <div class="ve-mk-depth"><div class="ve-sl"><span>nearer than</span><input type="range" min="0" max="1" step="0.01" value="0.5" data-mk="cut"><b data-mkv="cut">0.50</b></div>
                  <div class="ve-sl"><span>soft edge</span><input type="range" min="0.01" max="0.5" step="0.01" value="0.08" data-mk="soft"><b data-mkv="soft">0.08</b></div></div>
                <div class="ed-xform ve-row"><button class="ed-xbtn ve-mk-lift" data-v="mkLift" title="a copy of this clip on a picture layer, at the same time — the main track stays">↑ copy onto a layer</button><button class="ed-xbtn" data-v="mkClear">✕ no mask</button></div>
              </div>
            </div>
          </section>`
  const newId = () => Math.random().toString(36).slice(2, 9)
  const laneLen = c => Math.max(0, (c.out - c.in) / (c.speed || 1))
  const laneAt = (l, t) => l.clips.find(c => t >= c.at && t < c.at + laneLen(c))
  const anySolo = () => (V.lanes || []).some(l => l.kind === 'audio' && l.solo)
  const laneHeard = l => !l.mute && (!anySolo() || l.solo)
  const laneClip = () => V.selL && V.lanes[V.selL.li] ? V.lanes[V.selL.li].clips[V.selL.ci] : null
  function addLane(kind) {
    const nA = V.lanes.filter(l => l.kind === 'audio').length, nV = V.lanes.filter(l => l.kind === 'video').length
    const roles = ['dialogue', 'background', 'music'], role = roles[nA] || 'sound'
    V.lanes.push(kind === 'audio' ? { id: newId(), kind, name: role, role, volume: 1, mute: false, solo: false, duck: role !== 'dialogue', gain: 0, comp: 0, eq: [0, 0, 0, 0, 0, 0, 0, 0], clips: [] }
                                  : { id: newId(), kind, name: 'layer ' + (nV + 1), mute: false, clips: [] })
    pushUndo(); paintAll()
  }
  async function addToLane(li, path) {
    const l = V.lanes[li]; if (!l) return
    if (!path) { if (!invoke) return; let ps = []; try { ps = await invoke('pick_media') } catch (e) { return } if (!ps || !ps.length) return; path = ps[0] }
    if (window.LEO_PICKED && !path.startsWith((typeof HOME !== 'undefined' && HOME && HOME.base) || '\u0000')) { say('copying into picked…'); try { path = await window.LEO_PICKED(path, AUDIO_EXT.test(path) ? 'sounds' : 'moves') } catch (e) {} }
    let c; try { c = await probeClip(path) } catch (e) { say('✗ ' + e.message); return }
    if (l.kind === 'video' && !c.video) { say('a picture layer takes a clip with a picture — put a sound on a sound track'); return }
    if (l.kind === 'audio' && !c.audio) { say('that has no sound to put on a sound track'); return }
    Object.assign(c, { at: +V.t.toFixed(3), opacity: 1, blend: 'normal', x: 0, y: 0, scale: l.kind === 'video' ? 0.5 : 1 })
    l.clips.push(c); V.selL = { li, ci: l.clips.length - 1 }; loadLooks(c); pushUndo(); paintAll(); say('＋ on ' + l.name + ' at ' + fmtT(c.at))
  }
  function paintTracks() {
    const box = host && $q('.ve-lanes'); if (!box) return
    host.querySelectorAll('.ve-vonly').forEach(el => el.hidden = V.kind !== 'video')
    box.innerHTML = V.lanes.length ? '' : '<div class="ve-hint">no tracks yet — the main track is the clips in the timeline</div>'
    const order = V.lanes.map((l, i) => i).sort((a, b) => (V.lanes[a].kind === V.lanes[b].kind) ? b - a : (V.lanes[a].kind === 'video' ? -1 : 1))   
    for (const i of order) {
      const l = V.lanes[i], r = document.createElement('div'); r.className = 've-lane' + (l.kind === 'video' ? ' vid' : '') + (V.selLane === i ? ' on' : '')
      const nm = document.createElement('input'); nm.value = l.name; nm.title = 'its name'; nm.onchange = () => { l.name = nm.value.trim() || l.name; pushUndo(); paintTimeline() }
      const mk = (t, title, fn, on) => { const b = document.createElement('button'); b.className = 'ed-xbtn' + (on ? ' on' : ''); b.textContent = t; b.title = title; b.onclick = fn; return b }
      const head = document.createElement('div'); head.className = 've-lane-h'
      head.append(document.createTextNode(l.kind === 'video' ? '🖼 ' : '♪ '), nm,
        mk('M', 'mute', () => { l.mute = !l.mute; pushUndo(); paintAll(); toneChain() }, l.mute),
        ...(l.kind === 'audio' ? [mk('S', 'solo — only the solo tracks are heard', () => { l.solo = !l.solo; pushUndo(); paintAll(); toneChain() }, l.solo)] : []),
        mk('↑', l.kind === 'video' ? 'move up (on top of more)' : 'move up', () => moveLane(i, 1)), mk('↓', 'move down', () => moveLane(i, -1)),
        mk('✕', 'remove this track (press twice)', e => { const b = e.currentTarget; if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = '?'; setTimeout(() => { b.classList.remove('armed'); b.textContent = '✕' }, 2400); return }
          V.lanes.splice(i, 1); V.selL = null; if (V.selLane === i) V.selLane = null; pushUndo(); paintAll() }))
      r.appendChild(head)
      const row2 = document.createElement('div'); row2.className = 've-lane-r'
      if (l.kind === 'audio') {
        const role = document.createElement('select'); role.innerHTML = ['dialogue', 'background', 'music', 'sound'].map(x => `<option${x === l.role ? ' selected' : ''}>${x}</option>`).join(''); role.title = 'what it is — ducking listens to the dialogue'
        role.onchange = () => { l.role = role.value; pushUndo(); paintAll() }
        const v = document.createElement('input'); v.type = 'range'; v.min = 0; v.max = 2; v.step = 0.01; v.value = l.volume; v.title = 'its volume'; v.ondblclick = () => { v.value = 1; v.oninput(); pushUndo() }
        const vv = document.createElement('b'); vv.textContent = Math.round(l.volume * 100) + '%'
        v.oninput = () => { l.volume = +v.value; vv.textContent = Math.round(l.volume * 100) + '%'; toneChain() }; v.onchange = pushUndo
        const du = document.createElement('label'); du.className = 've-ck'; du.title = 'it sinks under the main track and the dialogue tracks while they speak'
        const dc = document.createElement('input'); dc.type = 'checkbox'; dc.checked = !!l.duck; dc.disabled = l.role === 'dialogue'; dc.onchange = () => { l.duck = dc.checked; pushUndo() }
        du.append(dc, ' duck'); row2.append(role, v, vv, du)
        const tone = mk('tone', 'its EQ · pre-amp · compression, in 🔊 Sound', () => { V.selLane = i; V.selL = null; V.span = 'whole'; V.reach = 'this'; const sp = wings && wings.layout.sound; if (sp && !sp.open) { sp.open = true; wings.apply('sound') } paintAll() }); row2.append(tone)
      }
      row2.append(mk('＋ clip here', 'a clip or sound from disk, at the playhead', () => addToLane(i)))
      r.appendChild(row2); r.onclick = e => { if (e.target === r || e.target === row2) { V.selLane = i; paintAll() } }
      box.appendChild(r)
    }
    const c = laneClip(), lc = $q('.ve-lclip'); if (!lc) return
    lc.hidden = !c; if (!c) return
    const l = V.lanes[V.selL.li]; $q('.ve-lclip-name').textContent = '· ' + l.name + ' · ' + c.name
    $q('.ve-lc-video').hidden = l.kind !== 'video'; $q('.ve-lc-audio').hidden = l.kind !== 'audio'
    host.querySelectorAll('[data-lc]').forEach(r => { const k = r.dataset.lc, v = c[k] == null ? (k === 'scale' || k === 'opacity' || k === 'volume' ? 1 : 0) : c[k]; r.value = v
      host.querySelector(`[data-lcv="${k}"]`).textContent = (k === 'x' || k === 'y') ? (+v).toFixed(2) : Math.round(v * 100) + '%' })
    $q('.ve-blend').value = c.blend || 'normal'
  }
  function moveLane(i, d) {   
    const j = i + d; if (j < 0 || j >= V.lanes.length) return
    ;[V.lanes[i], V.lanes[j]] = [V.lanes[j], V.lanes[i]]; V.selL = null; V.selLane = j; pushUndo(); paintAll()
  }
  function paintMask() {
    const box = host && $q('.ve-mk-on'); if (!box) return
    const c = maskTarget(), a = c && c.alpha
    box.hidden = !a
    if (a) { $q('.ve-mk-use').checked = a.on !== false; $q('.ve-mk-inv').checked = !!a.invert; $q('.ve-mk-depth').hidden = a.kind !== 'depth'
      host.querySelectorAll('[data-mk]').forEach(r => { r.value = a[r.dataset.mk]; host.querySelector(`[data-mkv="${r.dataset.mk}"]`).textContent = (+a[r.dataset.mk]).toFixed(2) }) }
    $q('.ve-mk-lift').hidden = !!V.selL
  }
  function maskTarget() { return laneClip() || V.clips[V.sel] }
  async function makeMatte(mode) {
    const c = maskTarget(); if (!c || !c.video) { say('choose a clip with a picture'); return }
    const st = $q('.ve-mk-status'); st.textContent = mode === 'depth' ? 'measuring depth…' : 'Apple Vision is looking…'
    let r; try { r = await postJ('/media/matte', { path: c.path, mode }) } catch (e) { r = { error: '' + e } }
    if (r.error === 'depth-model') { $q('.ve-mk-fetch').hidden = false; st.textContent = ''; return }
    if (!r || r.error) { st.textContent = '✗ ' + ((r && r.error) || 'no answer'); return }
    for (;;) { await new Promise(res => setTimeout(res, 700)); let s_; try { s_ = await getJ('/media/status') } catch (e) { continue }
      st.textContent = (mode === 'depth' ? 'depth ' : 'masking ') + (s_.pct || 0) + '%'
      if (!s_.running) { if (s_.out) { c.alpha = { kind: mode === 'depth' ? 'depth' : 'matte', path: s_.out, cut: 0.5, soft: 0.08, invert: false, on: true }; st.textContent = '✓ ' + (mode === 'depth' ? 'depth map ready — set the level' : 'masked'); pushUndo(); paintAll(); seek(V.t) }
        else st.textContent = '✗ ' + (s_.error || 'no mask'); return } }
  }
  async function fetchDepth() {
    const st = $q('.ve-mk-status'); st.textContent = 'downloading Depth Anything V2 Small…'
    try { await postJ('/media/depth-fetch', {}) } catch (e) { st.textContent = '✗ ' + e; return }
    for (;;) { await new Promise(res => setTimeout(res, 1500)); let s_; try { s_ = await getJ('/media/status') } catch (e) { continue }
      if (!s_.running) { if (s_.error) { st.textContent = '✗ ' + s_.error; return } $q('.ve-mk-fetch').hidden = true; st.textContent = '✓ downloaded'; makeMatte('depth'); return } }
  }

  
  
  
  
  const ZLOOK = () => ({ adj: { b: 0, c: 0, s: 0, w: 0, hi: 0, sh: 0 }, filter: 'none', fk: 1 })
  function chosenClip() { return laneClip() || V.clips[V.sel] }
  function trackOf() { return V.selLane != null && V.lanes[V.selLane] ? V.lanes[V.selLane] : V.mainT }
  function scopeKey() { return (V.span || 'clip') + '·' + (V.reach || 'this') }
  function lookObj(make) {   
    const k = scopeKey(), c = chosenClip()
    if (k === 'whole·all') return V
    if (k === 'whole·this') { const t = trackOf(); if (!t.look && make) t.look = ZLOOK(); return t.look || ZLOOK() }
    if (!c) return V
    const f = k === 'clip·all' ? 'allLook' : 'look'; if (!c[f] && make) c[f] = ZLOOK(); return c[f] || ZLOOK()
  }
  function targetLabel() {
    const k = scopeKey(), c = chosenClip(), t = trackOf(), tn = t === V.mainT ? 'the main track' : 'track ' + t.name
    
    { const nm = n => String(n || '').replace(/\.[^.]+$/, ''), cn = c ? nm(c.name) : 'no clip chosen', fn = V.clips[0] ? nm(V.clips[0].name) : 'project', tk = t === V.mainT ? 'main' : t.name
      return k === 'clip·this' ? cn + ' · ' + tk : k === 'clip·all' ? cn : k === 'whole·this' ? fn + ' · ' + tk : fn }
    return k === 'clip·this' ? (c ? 'clip ' + c.name : 'no clip chosen') : k === 'whole·this' ? tn : k === 'whole·all' ? 'the whole edit' : (c ? 'every track during ' + c.name : 'no clip chosen')
  }
  function paintScopes() {
    if (!V || !host) return
    host.querySelectorAll('[data-span]').forEach(b => b.classList.toggle('on', b.dataset.span === (V.span || 'clip')))
    host.querySelectorAll('[data-reach]').forEach(b => b.classList.toggle('on', b.dataset.reach === (V.reach || 'this')))
    const t = $q('.ve-target'); if (t) t.textContent = targetLabel()
    const tt = $q('.ve-tone-t'); if (tt) tt.textContent = 'shaping: ' + toneLabel()
  }
  const lutCache = new Map()
  function lutFor(L) {   
    const fk = L.fk == null ? 1 : L.fk, on = (L.filter && L.filter !== 'none' && fk !== 0) || Object.values(L.adj || {}).some(x => x); if (!on) return null
    const key = JSON.stringify([L.adj, L.filter, fk]); if (lutCache.has(key)) return lutCache.get(key)
    const N = 33, full = window.MIRAI_EDIT.pixelFn(L.adj, L.filter), plain = window.MIRAI_EDIT.pixelFn(L.adj, 'none'), t = new Uint8Array(N * N * N * 3); let k = 0
    const c8 = v => v < 0 ? 0 : v > 255 ? 255 : v
    for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) {
      const R = r * 255 / (N - 1), G = g * 255 / (N - 1), B = b * 255 / (N - 1), o = full(R, G, B), p = fk === 1 ? o : plain(R, G, B)
      t[k++] = c8(p[0] + (o[0] - p[0]) * fk); t[k++] = c8(p[1] + (o[1] - p[1]) * fk); t[k++] = c8(p[2] + (o[2] - p[2]) * fk) }
    if (lutCache.size > 40) lutCache.clear(); lutCache.set(key, t); return t
  }
  function cubeOf(L) { const t = L && lutFor(L); if (!t) return ''; const lines = ['LUT_3D_SIZE 33']; for (let i = 0; i < t.length; i += 3) lines.push((t[i] / 255).toFixed(4) + ' ' + (t[i + 1] / 255).toFixed(4) + ' ' + (t[i + 2] / 255).toFixed(4)); return lines.join('\n') + '\n' }
  function lutPass(g, x, y, w, h, t) {   
    if (!t || w < 1 || h < 1) return
    const id = g.getImageData(x, y, w, h), d = id.data, N = 33, q = (N - 1) / 255
    for (let i = 0; i < d.length; i += 4) { const j = ((((d[i + 2] * q + 0.5) | 0) * N + ((d[i + 1] * q + 0.5) | 0)) * N + ((d[i] * q + 0.5) | 0)) * 3; d[i] = t[j]; d[i + 1] = t[j + 1]; d[i + 2] = t[j + 2] }
    g.putImageData(id, x, y)
  }
  
  function speedTargets() {   
    const k = scopeKey(), c = chosenClip()
    if (V.span === 'clip' || !c && k !== 'whole·all') return c ? [{ c, lane: laneClip() ? V.lanes[V.selL.li] : null }] : []
    if (k === 'whole·this') { const t = trackOf(); return t === V.mainT ? V.clips.map(x => ({ c: x })) : t.clips.map(x => ({ c: x, lane: t })) }
    return [...V.clips.map(x => ({ c: x })), ...V.lanes.flatMap(l => l.clips.map(x => ({ c: x, lane: l })))]
  }
  function setSpeed(x, mult) {   
    const T = speedTargets(); if (!T.length) { say('choose a clip first'); return }
    if (V.span === 'clip') { T[0].c.speed = clamp(x, 0.1, 64) }
    else { const f = mult ? x : x; T.forEach(o => { o.c.speed = clamp((o.c.speed || 1) * f, 0.1, 64); if (scopeKey() === 'whole·all' && o.lane) o.c.at = +(o.c.at / f).toFixed(3) })
      if (scopeKey() === 'whole·this' && trackOf() !== V.mainT) T.forEach(o => { o.c.at = +(o.c.at / f).toFixed(3) }) }
    pushUndo(); paintAll(); seek(Math.min(V.t, total()))
  }
  function speedLen() { const T = speedTargets(); if (V.span === 'clip') return T[0] ? (T[0].lane ? laneLen(T[0].c) : pieceLen(T[0].c)) : 0
    return scopeKey() === 'whole·this' && trackOf() !== V.mainT ? Math.max(0, ...trackOf().clips.map(c => c.at + laneLen(c))) : total() }
  
  let deadT = 0
  const clipSig = () => V.clips.map(c => [c.path, c.in, c.out, c.speed].join('|')).join(';')   
  async function deadFind() {
    const noise = +$q('.ve-dn').value, d = +$q('.ve-dd').value, idx = V.span === 'clip' && V.clips[V.sel] && !laneClip() ? [V.sel] : V.clips.map((_, i) => i)
    say('looking for still stretches…'); const out = []
    for (const i of idx) { const c = V.clips[i]; if (!c.video) continue
      let r; try { r = await getJ(`/media/dead?path=${encodeURIComponent(c.path)}&a=${c.in}&b=${c.out}&noise=${noise}&d=${d}`) } catch (e) { r = { spans: [] } }
      const st = startOf(i); (r.spans || []).forEach(([a, b]) => out.push({ a: +(st + (a - c.in) / c.speed).toFixed(3), b: +(st + (b - c.in) / c.speed).toFixed(3), on: true })) }
    V.dead = out; V.deadSig = clipSig(); paintAll(); say(out.length ? out.length + ' still stretch' + (out.length === 1 ? '' : 'es') + ' · ' + fmtT(out.reduce((x, s_) => x + s_.b - s_.a, 0)) + ' — press a red one to keep it, then cut or speed them' : 'no still stretches at this sensitivity')
  }
  function deadApply(fast) {
    const on = (V.dead || []).filter(x => x.on).sort((x, y) => x.a - y.a); if (!on.length) { say('find some first'); return }
    const T = total(), nu = []; let t = 0
    const keepCache = c => { const o = V.clips.find(x => x.path === c.path); if (o) { c.peaks = o.peaks; c.thumbs = o.thumbs } return c }
    for (const d of on) { if (d.a > t) nu.push(...piecesIn(t, d.a).map(keepCache)); if (fast) nu.push(...piecesIn(d.a, d.b).map(c => keepCache({ ...c, speed: clamp((c.speed || 1) * 8, 0.1, 64) }))); t = Math.max(t, d.b) }
    if (t < T) nu.push(...piecesIn(t, T).map(keepCache))
    if (!nu.length) { say('that would leave nothing'); return }
    const before = T; V.clips = nu; V.dead = []; V.sel = 0; pushUndo(); paintAll(); seek(0)
    say((fast ? 'sped up ' : 'cut ') + on.length + ' still stretch' + (on.length === 1 ? '' : 'es') + ' · ' + fmtT(before) + ' → ' + fmtT(total()) + ' (tracks below stay where they were)')
  }
  
  let TREC = null
  function beep(at, hi) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = hi ? 1320 : 880; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.35, at + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, at + (hi ? 0.18 : 0.09)); o.connect(g); g.connect(AC.destination); o.start(at); o.stop(at + 0.25) }
  function trackRecBegin() {
    if (TREC) { trackRecFinish(); return }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { say('no microphone in this view'); return }
    if (!AC) toneChain(); if (AC && AC.state === 'suspended') AC.resume()
    
    const S = V.t, bpm = clamp(+$q('.ve-bpm').value || 100, 30, 300), n = +$q('.ve-cin').value || 0, beat = 60 / bpm, pre = Math.max(0, n - 1) * beat
    V.bpm = bpm; V.countIn = n
    const from = Math.max(0, S - pre), lead = pre - (S - from)   
    const R = { S, chunks: [], n: 0, ctx: null, hear: !!$q('.ve-trec-hear').checked, t1: Date.now() }; TREC = R; paintTrec()
    const now = AC ? AC.currentTime + 0.05 : 0
    for (let k = 0; k < n - 1; k++) beep(now + k * beat, false)
    if (n) beep(now + pre, true)   
    const go = () => { if (TREC !== R) return; seek(from); play() }
    if (lead > 0.01) setTimeout(go, lead * 1000); else go()
    const AC2 = window.AudioContext || window.webkitAudioContext, ctx = new AC2(), resumed = ctx.resume ? ctx.resume().catch(() => {}) : null; R.ctx = ctx; R.rate = ctx.sampleRate
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(async stream => {
      await resumed; if (TREC !== R) { stream.getTracks().forEach(t => t.stop()); return }
      R.stream = stream; const src = ctx.createMediaStreamSource(stream), proc = ctx.createScriptProcessor(4096, 1, 1); R.proc = proc
      proc.onaudioprocess = e => { const d = new Float32Array(e.inputBuffer.getChannelData(0))
        if (R.seq0 == null) R.seq0 = (playing ? V.t : (lead > 0 ? from - lead + (Date.now() - R.t1) / 1000 : V.t)) - d.length / R.rate   
        R.chunks.push(d); R.n += d.length; let q = 0; for (let i = 0; i < d.length; i += 4) q += d[i] * d[i]; R.level = Math.sqrt(q / (d.length / 4)); paintTrec() }
      src.connect(proc); proc.connect(ctx.destination)
    }).catch(e => { TREC = null; try { ctx.close() } catch (_) {} paintTrec(); stop(); say('mic: ' + (e.message || e)) })
  }
  async function trackRecFinish() {
    const R = TREC; if (!R) return; TREC = null; stop(); paintTrec(); toneChain()
    try { R.proc && R.proc.disconnect(); R.stream && R.stream.getTracks().forEach(t => t.stop()); await R.ctx.close() } catch (e) {}
    if (!R.n) { say('nothing was recorded'); return }
    const path = await saveWav({ n: R.n, rate: R.rate, chunks: R.chunks }, recPath()); if (!path) return
    let c; try { c = await probeClip(path) } catch (e) { say('✗ ' + e.message); return }
    const seq0 = R.seq0 == null ? R.S : R.seq0, cutIn = Math.max(0, R.S - seq0)   
    Object.assign(c, { in: Math.min(cutIn, c.dur - 0.05), at: +(Math.max(R.S, seq0)).toFixed(3), volume: 1 })
    const k = V.lanes.filter(l => l.kind === 'audio' && /^take/.test(l.name)).length + 1
    V.lanes.push({ id: newId(), kind: 'audio', name: 'take ' + k, role: 'dialogue', volume: 1, mute: false, solo: false, duck: false, gain: 0, comp: 0, eq: [0, 0, 0, 0, 0, 0, 0, 0], clips: [c] })
    V.selLane = V.lanes.length - 1; V.selL = { li: V.selLane, ci: 0 }; loadLooks(c); pushUndo(); paintAll(); seek(R.S); paintSounds(); say('● take ' + k + ' · ' + fmtT(R.n / R.rate) + ' on a new track, from ' + fmtT(R.S))
  }
  function paintTrec() {
    const b = host && $q('.ve-trec'); if (!b) return
    b.classList.toggle('live', !!TREC); b.textContent = TREC ? '■ stop' : '● record a new track'
    const m = $q('.ve-trec-meter'); m.hidden = !TREC; if (TREC) { const bars = Math.max(0, Math.min(12, Math.round((Math.log10(Math.max(TREC.level || 0, 1e-4)) + 4) * 3))); m.textContent = '● ' + fmtT((Date.now() - TREC.t1) / 1000) + '  ' + '▮'.repeat(bars).padEnd(12, '▯') }
  }
  let SNDS = [], hearing = null
  async function paintSounds() {
    const box = host && $q('.ve-sounds'); if (!box) return
    try { SNDS = (await getJ('/media/sounds')).files || [] } catch (e) { SNDS = [] }
    $q('.ve-album-n').textContent = SNDS.length ? '· ' + SNDS.length : ''
    box.innerHTML = SNDS.length ? '' : '<div class="ve-hint">nothing yet · ● record, or save a sound</div>'
    for (const f of SNDS) {
      const r = document.createElement('div'); r.className = 've-sound'
      const nm = document.createElement('span'); nm.textContent = f.name; nm.title = f.path
      const mk = (t, title, fn) => { const b = document.createElement('button'); b.className = 'ed-xbtn'; b.textContent = t; b.title = title; b.onclick = fn; return b }
      const play = mk('▶︎', 'hear it', () => { if (hearing && hearing.src.includes(encodeURIComponent(f.path)) && !hearing.paused) { hearing.pause(); play.textContent = '▶︎'; return }
        if (hearing) hearing.pause(); host.querySelectorAll('.ve-sound .ve-hear').forEach(x => x.textContent = '▶︎')
        hearing = new Audio(API + '/media/file?path=' + encodeURIComponent(f.path)); hearing.play().catch(() => {}); play.textContent = '⏸'; hearing.onended = () => play.textContent = '▶︎' }); play.classList.add('ve-hear')
      r.append(nm, play,
        mk('＋', 'a new clip at the end', () => open([f.path], { append: true })),
        mk('♪', 'onto the chosen clip (replaces its sound)', () => { const c = V.clips[V.sel]; if (!c) { say('choose a clip first'); return } c.sound = { path: f.path, mode: 'replace', offset: 0 }; pushUndo(); paintPanels(); seek(V.t); say('♪ ' + f.name + ' on clip ' + (V.sel + 1)) }),
        mk('🎚', 'onto a sound track at the playhead (a new one if there is none)', () => { let li = V.selLane != null && V.lanes[V.selLane] && V.lanes[V.selLane].kind === 'audio' ? V.selLane : V.lanes.findIndex(l => l.kind === 'audio'); if (li < 0) { addLane('audio'); li = V.lanes.length - 1 } addToLane(li, f.path) }),
        mk('→', "the Local tab's ♪ load sound", () => { if (window.LEO_SET_SOUND) { window.LEO_SET_SOUND(f.path); say('♪ ' + f.name + ' is in the Local tab') } }),   
        mk('🗑', 'to the Trash (press twice)', async e => { const b = e.currentTarget; if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = 'Trash?'; setTimeout(() => { b.classList.remove('armed'); b.textContent = '🗑' }, 2600); return }
          try { await invoke('trash_file', { path: f.path }); paintSounds() } catch (er) { say('✗ ' + er) } }))
      box.appendChild(r)
    }
  }
  async function addSound() {   
    const c = V && V.clips[V.sel]; if (!c) { say('choose a clip first'); return }
    if (!invoke) return; let p; try { p = await invoke('pick_sound') } catch (e) { return } if (!p) return
    if (window.LEO_PICKED) { try { p = await window.LEO_PICKED(p, 'sounds') } catch (e) {} }   
    c.sound = { path: p, mode: 'replace', offset: 0 }; pushUndo(); paintPanels(); seek(V.t); say('♪ on clip ' + (V.sel + 1) + ' — replaces its sound · ▶︎ to hear it')
  }
  async function pickAndOpen(append) {
    if (!invoke) { alert('opening files works inside the app'); return }
    let ps = []; try { ps = await invoke('pick_media') } catch (e) { return }
    if (ps && ps.length) open(ps, { append })
  }
  async function reopenLast() {
    let js = null; try { js = localStorage.getItem(SESSION) } catch (e) {}
    if (!js) return
    const o = JSON.parse(js); const paths = [...new Set((o.clips || []).map(c => c.path))]
    await open((o.clips || []).map(c => c.path), { restore: js })
    if (V) paintAll()
    return paths
  }

  
  function build() {
    const isV = V.kind === 'video'
    host.innerHTML = `<div class="ed ve">
      <div class="ed-bar">
        <button class="ed-act" data-act="undo" title="undo (Cmd+Z)">↶</button>
        <button class="ed-act" data-act="redo" title="redo (Shift+Cmd+Z)">↷</button>
        <span class="ed-div"></span>
        <div class="ed-paneltoggles" title="show / hide a tool panel — drag any panel's title bar to re-dock it to another edge">
          <button class="ed-pt" data-toggle="file" title="Project — open · add · move · transitions · save">💾</button>
          <button class="ed-pt" data-toggle="cut" title="Cut — split · close gap · keep · pieces">✂️</button>
          ${isV ? '<button class="ed-pt" data-toggle="look" title="Look — a filter and its strength · light · colour">🎨</button>' : ''}
          <button class="ed-pt" data-toggle="sound" title="Sound — levels · fades · sections · save">🔊</button>
          <button class="ed-pt" data-toggle="tracks" title="Tracks — sound tracks and picture layers">🎚</button>
          ${isV ? '<button class="ed-pt" data-toggle="mask" title="Mask — remove the background · cut by depth">🎭</button>' : ''}
        </div>
        

        <span class="ed-spacer"></span>
        <span class="ve-status"></span>
        <button class="ed-act" data-act="photo" title="back to the photo editor and its start">🖼</button>
      </div>
      

      <div class="ve-bar2"><span class="ve-target"></span><span class="ve-scopes"><button class="ed-flt" data-span="clip">clip</button><button class="ed-flt" data-span="whole">project</button><i></i><button class="ed-flt" data-reach="this">track</button><button class="ed-flt" data-reach="all">all</button></span></div>
      <div class="ed-body">
        <div class="ed-dock" data-side="top"></div>
        <div class="ed-dock" data-side="left">
          


          <section class="ed-panel" data-panel="file"><header class="ed-panel-head"><span class="ed-panel-ico">💾</span><span class="ed-panel-title">Project</span></header>
            <div class="ed-panel-body">
              <div class="ed-xform ve-row">
                <button class="ed-xbtn" data-v="openNew" title="open a file as a new project">📂 open…</button>
                <button class="ed-xbtn" data-v="addClip" title="add a clip or sound to the end of this project">＋ add clip</button>
              </div>
              <div class="ed-side-h">move <span class="ve-piece"></span></div>
              <div class="ed-xform ve-row">
                <button class="ed-xbtn" data-v="moveL" title="move the chosen piece earlier">◀︎ earlier</button>
                <button class="ed-xbtn" data-v="moveR" title="move the chosen piece later">later ▶︎</button>
              </div>
              ${isV ? `<details class="ve-sub"><summary>transitions</summary>
              


              <div class="ed-side-h">between pieces</div>
              <div class="ve-cutinfo"><button class="ed-xbtn" data-cut="prev" title="the cut before">◀</button><span class="ve-cutname">every cut</span><button class="ed-xbtn" data-cut="next" title="the cut after">▶</button><button class="ed-xbtn" data-cut="all" title="choose for every cut at once">every cut</button></div>
              <div class="ed-filters ve-trans">${TRANS.map(([k, n]) => `<button class="ed-flt" data-tr="${k}">${n}</button>`).join('')}</div>
              <div class="ed-filters ve-trd">${[0.25, 0.5, 1, 2].map(x => `<button class="ed-flt" data-trd="${x}">${x} s</button>`).join('')}</div>
              <div class="ve-cutinfo"><button class="ed-xbtn" data-cut="preview" title="render just this cut, as it will save, and play it">▶ preview this cut</button><span class="ve-cutsay"></span></div>
              <video class="ve-cutvid" controls playsinline hidden></video>
              <div class="ed-side-h">start · end</div>
              <div class="ve-sl"><span>fade in</span><input type="range" min="0" max="3" step="0.1" value="0" data-vf="in"><b data-vfv="in">0 s</b></div>
              <div class="ve-sl"><span>fade out</span><input type="range" min="0" max="3" step="0.1" value="0" data-vf="out"><b data-vfv="out">0 s</b></div>
            </details>` : ''}
              <div class="ed-side-h">save</div>
              <div class="ve-saverow"><span>clip</span><button class="ed-xbtn" data-v="clipSave" title="the chosen piece (or the selection), a numbered copy">save</button><button class="ed-xbtn" data-v="clipSaveAs" title="the chosen piece (or the selection): choose a name and place">save as…</button></div>
              <div class="ve-saverow"><span>project</span><button class="ed-xbtn ed-save" data-v="projSave" title="the whole edit, a numbered copy in your library">save</button><button class="ed-xbtn" data-v="projSaveAs" title="the whole edit: choose a name and place">save as…</button></div>
            </div>
          </section>
          <section class="ed-panel" data-panel="cut"><header class="ed-panel-head"><span class="ed-panel-ico">✂️</span><span class="ed-panel-title">Cut</span></header>
            <div class="ed-panel-body">
              <div class="ed-side-h">play</div>
              <div class="ed-xform ve-row">
                <button class="ed-xbtn" data-v="frameBack" title="one frame back (←)">◀︎ 1f</button>
                <button class="ed-xbtn" data-v="play" title="play / pause (space)">▶︎ play</button>
                <button class="ed-xbtn" data-v="frameFwd" title="one frame on (→)">1f ▶︎</button>
              </div>
              <div class="ed-side-h">cut</div>
              <div class="ed-xform ve-row">
                <button class="ed-xbtn" data-v="split" title="split the piece at the playhead (S)">✂︎ split here</button>
                <button class="ed-xbtn" data-v="delPiece" title="delete the chosen piece and close the gap (Delete)">🗑 piece</button>
              </div>
              
              <div class="ed-xform ve-row"><button class="ed-xbtn" data-sheet="1" title="the piece under the playhead as one picture: 16 frames with their times (saved in generated/sheets)">🎞 contact sheet</button></div>
              
              <details class="ve-sub ve-leo"><summary>🦁 Leonardo, cut this</summary>
              <textarea class="ve-leo-goal" rows="4" placeholder="what you want, in your words: what to keep, what to cut, the clip over your joke, the length the page asks for…"></textarea>
              <div class="ed-xform ve-row"><button class="ed-xbtn" data-leocut="go" title="Leonardo hears, looks and measures the clips on the timeline, then cuts them (read-only: nothing is saved until you press 💾)">🦁 cut it</button>
                <button class="ed-xbtn" data-leocut="put" hidden title="replace the timeline with Leonardo's cut (⌘Z brings yours back)">↳ put it on the timeline</button></div>
              <div class="ve-leo-log"></div>
              </details>
              
              <details class="ve-sub"><summary>crop <span class="ve-crop-t"></span></summary>
              <div class="ed-xform ve-row">${CROP_ARS.map(([k, n]) => `<button class="ed-xbtn" data-cropar="${k}" title="${k === 'free' ? 'any shape' : k}">${n}</button>`).join('')}</div>
              <div class="ed-xform ve-row ve-crop-act" hidden>
                <button class="ed-xbtn" data-cropdo="apply" title="crop this piece to the box">✓ crop</button>
                <button class="ed-xbtn" data-cropdo="cancel" title="close the box, change nothing">✕</button>
                <button class="ed-xbtn" data-cropdo="whole" title="no crop on this piece">whole piece</button>
              </div>
              <div class="ed-side-h">lock the shape <span class="ve-hint" style="display:inline">· other shapes get black around them</span></div>
              <div class="ed-xform ve-row">${LOCKS.map(([k, n]) => `<button class="ed-xbtn" data-lock="${k}" title="${k ? 'the whole edit in ' + k : 'the shape of the video as it is; a cropped piece sits inside it'}">${n}</button>`).join('')}</div>
              </details>
              
              <details class="ve-sub"><summary>selection <span class="ve-sel"></span></summary>
              <div class="ed-xform ve-row">
                <button class="ed-xbtn" data-v="markIn" title="selection starts here (I) · or shift-drag on the timeline">[ start</button>
                <button class="ed-xbtn" data-v="markOut" title="selection ends here (O)">end ]</button>
                <button class="ed-xbtn" data-v="clearSel" title="no selection">✕</button>
              </div>
              <div class="ed-xform ve-row">
                <button class="ed-xbtn" data-v="cutSel" title="take the selection out and close the gap">cut it out</button>
                <button class="ed-xbtn" data-v="keepSel" title="keep only the selection">keep only it</button>
              </div>
              </details>
              

              <details class="ve-sub"><summary>speed <span class="ve-speed-t"></span></summary>
              <div class="ed-xform ve-row ve-speeds">${[0.25, 0.5, 1, 2, 4, 8, 16].map(x => `<button class="ed-xbtn" data-speed="${x}" title="${x < 1 ? 'slow motion' : x > 1 ? 'time-lapse' : 'as it was'}">${x < 1 ? (x === 0.25 ? '¼' : '½') : x}×</button>`).join('')}</div>
              <div class="ve-sl"><span>speed</span><input type="range" min="-3.32" max="6" step="0.01" value="0" class="ve-spd" title="slow motion ← · → time-lapse (double-click: 1×)"><b class="ve-spdv">1×</b></div>
              <div class="ve-sl"><span>length</span><input type="number" min="0.1" step="0.1" class="ve-len" title="type a length in seconds: the speed follows"><b>s</b></div>
              <label class="ve-ck"><input type="checkbox" class="ve-smooth"> smooth slow motion (blends frames in · slow to save)</label>
              </details>
              
              <details class="ve-sub"><summary>dead time <span class="ve-dead-n"></span></summary>
              <div class="ve-sl" title="higher: more of the clip counts as still"><span>sensitivity</span><input type="range" min="-70" max="-25" step="1" value="-50" class="ve-dn"><b class="ve-dnv">-50</b></div>
              <div class="ve-sl" title="the shortest still stretch it marks"><span>at least</span><input type="range" min="0.3" max="5" step="0.1" value="1" class="ve-dd"><b class="ve-ddv">1 s</b></div>
              <div class="ed-xform ve-row"><button class="ed-xbtn" data-v="deadFind" title="mark the still stretches (red on the timeline; press one to keep it)">find</button><button class="ed-xbtn" data-v="deadCut" title="cut the marked stretches out, gaps closed">cut them</button><button class="ed-xbtn" data-v="deadFast" title="speed the marked stretches up 8×">speed them 8×</button><button class="ed-xbtn" data-v="deadClear">✕</button></div>
              </details>
            </div>
          </section>
          ${isV ? `

          <section class="ed-panel" data-panel="look" hidden><header class="ed-panel-head"><span class="ed-panel-ico">🎨</span><span class="ed-panel-title">Look</span></header>
            <div class="ed-panel-body"><div class="ed-side-h">filter</div><div class="ed-filters">${FILTERS.map(f => `<button class="ed-flt" data-flt="${f}">${esc(FLT_LABEL[f] || f)}</button>`).join('')}</div>
              <div class="ve-sl ve-fstr" title="how much of the filter: 1 = all of it · 0 = none · below 0 = the other way"><span>strength</span><input type="range" min="-1" max="1" step="0.05" value="1" class="ve-fk"><b class="ve-fkv">1.00</b></div>
              <div class="ed-side-h">light · colour</div>
              ${ADJ.map(([k, n]) => `<div class="ve-sl"><span>${n}</span><input type="range" min="-100" max="100" step="1" value="0" data-adj="${k}"><b data-adjv="${k}">0</b></div>`).join('')}
              <button class="ed-xbtn" data-v="adjReset">reset</button>
            </div>
          </section>` : ''}
          <section class="ed-panel" data-panel="sound" hidden><header class="ed-panel-head"><span class="ed-panel-ico">🔊</span><span class="ed-panel-title">Sound</span></header>
            <div class="ed-panel-body">
              


              


              <details class="ve-sub" open><summary>levels · tone</summary>
              <div class="ve-scope ve-tone-t" title="the two toggles in the bar choose what the tone shapes"></div>
              <canvas class="ve-eqcurve" title="what the 8 bands do together"></canvas>
              <div class="ve-eq">${EQ_BANDS.map((f, k) => `<label><input type="range" min="-12" max="12" step="0.5" value="0" data-eq="${k}" title="${hz(f)} · ±12 dB · double-click: 0"><b data-eqv="${k}">0</b><span>${hz(f)}</span></label>`).join('')}</div>
              <div class="ve-eq ve-mix">
                <label title="boost going in · push it up with compression, then bring the volume down: it feels louder without clipping · double-click: 0"><input type="range" min="-12" max="24" step="0.5" value="0" data-mix="gain"><b data-mixv="gain">0</b><span>pre-amp</span></label>
                <label title="squeezes loud and soft together · 0 = off · double-click: off"><input type="range" min="0" max="100" step="1" value="0" data-mix="comp"><b data-mixv="comp">off</b><span>compression</span></label>
                <label title="how loud it comes out · double-click: 100%"><input type="range" min="0" max="200" step="1" value="100" data-mix="vol"><b data-mixv="vol">100%</b><span>volume</span></label>
                <button class="ed-xbtn ve-flat" data-v="toneReset" title="every level back to its middle: the 8 bands, pre-amp and compression to 0, volume to 100%">flat</button>
              </div>
              <label class="ve-ck"><input type="checkbox" class="ve-mute"> <span class="ve-mute-l">mute this clip</span></label>
              </details>
              <details class="ve-sub"><summary>fades · clean up</summary>
              <div class="ve-sl"><span>fade in</span><input type="range" min="0" max="5" step="0.1" value="0" data-au="fade_in"><b data-auv="fade_in">0 s</b></div>
              <div class="ve-sl"><span>fade out</span><input type="range" min="0" max="5" step="0.1" value="0" data-au="fade_out"><b data-auv="fade_out">0 s</b></div>
              
              <div class="ve-lv-h">even out the loudness</div>
              <div class="ve-sl"><span></span><input type="range" min="0" max="3" step="1" value="0" data-lvs="normalize"><b data-lvsv="normalize">off</b></div>
              <div class="ve-lv-h">remove background noise</div>
              <div class="ve-sl"><span></span><input type="range" min="0" max="3" step="1" value="0" data-lvs="denoise"><b data-lvsv="denoise">off</b></div>
              </details>
              <details class="ve-sub" open><summary>files</summary>
              <div class="ed-xform ve-row"><button class="ed-xbtn ve-snd-add" data-v="addSound" title="a sound file on the chosen clip: its words, music, a voice-over">＋ sound on this clip</button></div>
              

              <div class="ed-xform ve-row"><button class="ed-xbtn ve-rec" data-v="recClip" title="the clip plays while you speak · stops at its end · the take lands on this clip">● record onto this clip</button><button class="ed-xbtn ve-rec" data-v="recNew" title="record until you press stop · the take is a new clip at the end">● record a new clip</button></div>
              <label class="ve-ck"><input type="checkbox" class="ve-rec-hear"> hear the clip while I record (headphones)</label>
              <div class="ve-rec-meter" hidden></div>
              <div class="ve-snd" hidden><span class="ve-snd-name"></span>
                <div class="ve-lv">${[['replace', 'replaces its sound'], ['mix', 'mixed under']].map(([k, n]) => `<button class="ed-flt" data-sndm="${k}">${n}</button>`).join('')}</div>
                <div class="ve-sl"><span>starts at</span><input type="number" min="0" step="0.1" value="0" class="ve-snd-off" title="seconds into the sound file"><button class="ed-xbtn" data-v="sndX" title="take the sound off this clip">✕</button></div></div>
              <div class="ed-xform ve-row"><select class="ve-fmt" title="format"><option value="m4a">m4a</option><option value="wav">wav</option><option value="mp3">mp3</option><option value="flac">flac</option></select>
</div>
              

              <div class="ve-saverow"><span>clip</span><button class="ed-xbtn ve-saveclip" data-v="saveClipAudio" title="the chosen clip's sound (or the selection's), a numbered copy">save</button><button class="ed-xbtn" data-v="saveClipAudioAs" title="the chosen clip's sound (or the selection's): choose a name and place">save as…</button></div>
              <div class="ve-saverow"><span>project</span><button class="ed-xbtn" data-v="saveAllAudio" title="the whole edit's sound, a numbered copy">save</button><button class="ed-xbtn" data-v="saveAllAudioAs" title="the whole edit's sound: choose a name and place">save as…</button></div>
              <div class="ed-side-h">sections <span class="ve-hint-s" title="many files in one go, from one long recording — the edit stays as it is">· many files at once</span></div>
              <div class="ed-xform ve-row"><button class="ed-xbtn" data-v="mark" title="the selection becomes a named section">＋ mark section</button><button class="ed-xbtn" data-v="saveEach" title="every section as its own file">save each</button></div>
              <div class="ve-marks"></div>
              </details>
              

              <details class="ve-sub ve-album"><summary>sounds album <span class="ve-album-n"></span></summary>
              <div class="ve-sounds"></div>
              </details>
            </div>
          </section>
          ${TRACKS_PANEL}
          ${isV ? MASK_PANEL : ''}

        </div>
        <div class="ed-stage ve-stage">
          <div class="ve-players" hidden></div>
          <div class="ve-screen"><video class="ve-vid" playsinline preload="auto"></video><audio class="ve-aud" preload="auto"></audio><canvas class="ve-cv" hidden></canvas><div class="ve-cropbox" hidden>${['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map(h => `<i data-h="${h}"></i>`).join('')}</div><div class="ve-audio-face" hidden>🔊</div></div>
          <div class="ve-time"><b class="ve-now">0:00.00</b> / <span class="ve-total">0:00.00</span> <span class="ve-frame"></span></div>
          <canvas class="ve-over" title="the whole edit — press to jump"></canvas>
          <div class="ve-detail"><span title="how much you see: the whole edit … one frame at a time">detail</span><input type="range" class="ve-zoom" min="0" max="100" step="1" value="0"><button class="ed-xbtn" data-v="fit" title="fit the whole edit">fit</button></div>
          <div class="ve-tlwrap"><div class="ve-tlspace"></div><canvas class="ve-tl"></canvas></div>
          <div class="ve-hint">click: move the playhead · drag a piece's edge: trim it · shift-drag: select · space play · S split · ← → one frame (shift: 1 s) · I / O selection · Delete close the gap</div>
        </div>
        <div class="ed-dock" data-side="right"></div>
        <div class="ed-dock" data-side="bottom"></div>
      </div>
    </div>`
    vid = $q('.ve-vid'); vid.crossOrigin = 'anonymous'; aud = $q('.ve-aud'); aud.crossOrigin = 'anonymous'; AC = null; N = null; for (const k in LP) delete LP[k]; cv = $q('.ve-cv'); cx = cv.getContext('2d', { willReadFrequently: true }); tl = $q('.ve-tl'); ov = $q('.ve-over')
    wings = window.MIRAI_EDIT.dockPanels({ host, store: 'leo_vedit_panels', refit: paintTimeline,
      defaults: { file: { side: 'left', open: true }, cut: { side: 'left', open: true }, look: { side: 'right', open: false }, sound: { side: 'left', open: V.kind === 'audio' },
                  tracks: { side: 'right', open: false }, mask: { side: 'right', open: false } } })
    if (V.kind === 'audio' && wings && wings.layout.sound && !wings.layout.sound.open) { wings.layout.sound.open = true; wings.apply('sound') }   
    wire(); paintAll(); seek(0); paintSounds()
  }

  
  function wire() {
    host.querySelectorAll('.ed-act').forEach(b => b.onclick = () => act(b.dataset.act))
    host.querySelectorAll('[data-v]').forEach(b => b.onclick = () => verb(b.dataset.v))
    host.querySelectorAll('[data-speed]').forEach(b => b.onclick = () => setSpeed(+b.dataset.speed))   
    host.querySelectorAll('[data-span]').forEach(b => b.onclick = () => { V.span = b.dataset.span; paintAll() })
    host.querySelectorAll('[data-reach]').forEach(b => b.onclick = () => { V.reach = b.dataset.reach; paintAll() })
    { const sp = $q('.ve-spd'); sp.oninput = () => { $q('.ve-spdv').textContent = (+Math.pow(2, +sp.value).toFixed(2)) + '×' }; sp.onchange = () => { const x = +Math.pow(2, +sp.value).toFixed(3); setSpeed(V.span === 'clip' ? x : x / ((speedTargets()[0] || {}).c ? 1 : 1)) }; sp.ondblclick = () => { sp.value = 0; sp.oninput(); setSpeed(1) } }
    { const ln = $q('.ve-len'); ln.onchange = () => { const want = +ln.value, now = speedLen(); if (!(want > 0) || !now) return; if (V.span === 'clip') { const c = speedTargets()[0].c; setSpeed((c.speed || 1) * now / want) } else setSpeed(now / want) } }
    { const sm = $q('.ve-smooth'); sm.onchange = () => { speedTargets().forEach(o => o.c.smooth = sm.checked); pushUndo(); paintAll() } }
    { const dn = $q('.ve-dn'), dd = $q('.ve-dd'); const re = () => { clearTimeout(deadT); if ((V.dead || []).length) deadT = setTimeout(deadFind, 700) }
      dn.oninput = () => { $q('.ve-dnv').textContent = dn.value }; dn.onchange = re; dd.oninput = () => { $q('.ve-ddv').textContent = dd.value + ' s' }; dd.onchange = re }
    { const bp = $q('.ve-bpm'); if (bp) { bp.value = V.bpm || 100; bp.onchange = () => { V.bpm = +bp.value; autosave() } } const ci = $q('.ve-cin'); if (ci) { ci.value = V.countIn == null ? 4 : V.countIn; ci.onchange = () => { V.countIn = +ci.value; autosave() } } }
    host.querySelectorAll('[data-flt]').forEach(b => b.onclick = () => { lookObj(true).filter = b.dataset.flt; pushUndo(); paintPanels(); drawFrame() })   
    const fk = $q('.ve-fk'); if (fk) { fk.oninput = () => { lookObj(true).fk = +fk.value; paintPanels(); drawFrame() }; fk.onchange = pushUndo }   
    host.querySelectorAll('[data-adj]').forEach(r => { r.oninput = () => { lookObj(true).adj[r.dataset.adj] = +r.value; paintPanels(); drawFrame() }; r.onchange = pushUndo })
    host.querySelectorAll('[data-au]').forEach(r => { r.oninput = () => { V.audio[r.dataset.au] = +r.value; paintPanels(); applyVolume() }; r.onchange = pushUndo })
    

    
    host.querySelectorAll('[data-lc]').forEach(r => { r.oninput = () => { const c = laneClip(); if (!c) return; c[r.dataset.lc] = +r.value; paintTracks(); drawFrame(); toneChain() }; r.onchange = pushUndo
      r.ondblclick = () => { r.value = ({ opacity: 1, scale: 1, volume: 1 })[r.dataset.lc] ?? 0; r.oninput(); pushUndo() } })
    { const bl = $q('.ve-blend'); if (bl) bl.onchange = () => { const c = laneClip(); if (c) { c.blend = bl.value; pushUndo(); drawFrame() } } }
    host.querySelectorAll('[data-mk]').forEach(r => { r.oninput = () => { const c = maskTarget(); if (!c || !c.alpha) return; c.alpha[r.dataset.mk] = +r.value; paintMask(); drawFrame() }; r.onchange = pushUndo })
    { const u = $q('.ve-mk-use'); if (u) u.onchange = () => { const c = maskTarget(); if (c && c.alpha) { c.alpha.on = u.checked; pushUndo(); seek(V.t) } } }
    { const iv = $q('.ve-mk-inv'); if (iv) iv.onchange = () => { const c = maskTarget(); if (c && c.alpha) { c.alpha.invert = iv.checked; pushUndo(); drawFrame() } } }
    host.querySelectorAll('[data-eq], [data-mix]').forEach(r => r.ondblclick = () => { r.value = r.dataset.mix === 'vol' ? 100 : 0; r.oninput(); pushUndo() })   
    host.querySelectorAll('[data-eq]').forEach(r => { r.oninput = () => { const t = toneOf(); if (!t) return; t.eq = (t.eq || [0, 0, 0, 0, 0, 0, 0, 0]).slice(); t.eq[+r.dataset.eq] = +r.value; paintPanels(); toneChain() }; r.onchange = pushUndo })
    host.querySelectorAll('[data-mix]').forEach(r => { r.oninput = () => { const t = toneOf(); if (!t) return; const k = r.dataset.mix
      if (k === 'vol') { if (t === V.audio) V.audio.volume = +r.value; else t.volume = +r.value / 100 } else t[k] = +r.value; paintPanels(); toneChain() }; r.onchange = pushUndo })
    host.querySelectorAll('[data-auck]').forEach(r => r.onchange = () => { V.audio[r.dataset.auck] = r.checked; applyVolume(); pushUndo() })
    const LV = ['off', 'light', 'medium', 'strong']
    host.querySelectorAll('[data-lvs]').forEach(r => { r.oninput = () => { V.audio[r.dataset.lvs] = +r.value ? LV[+r.value] : false; paintPanels() }; r.onchange = pushUndo })   
    const mu = $q('.ve-mute'); if (mu) mu.onchange = () => { const c = toneOf(); if (c) c.mute = mu.checked; applyVolume(); pushUndo(); paintAll() }   
    host.querySelectorAll('[data-sndm]').forEach(b => b.onclick = () => { const c = V.clips[V.sel]; if (!c || !c.sound) return; c.sound.mode = b.dataset.sndm; pushUndo(); paintPanels(); toneChain() })
    const so = $q('.ve-snd-off'); if (so) so.onchange = () => { const c = V.clips[V.sel]; if (!c || !c.sound) return; c.sound.offset = Math.max(0, +so.value || 0); pushUndo(); seek(V.t) }
    
    const setTr = (k, v) => { if (V.cut && V.clips[V.cut]) { const c = V.clips[V.cut]; c.tin = { ...(c.tin || V.trans), [k]: v } } else { V.trans[k] = v; V.clips.forEach(c => delete c.tin) } pushUndo(); paintPanels(); paintTimeline() }
    host.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => setTr('kind', b.dataset.tr))
    host.querySelectorAll('[data-trd]').forEach(b => b.onclick = () => setTr('dur', +b.dataset.trd))
    host.querySelectorAll('[data-cut]').forEach(b => b.onclick = () => {
      const n = V.clips.length, a = b.dataset.cut
      if (a === 'all') V.cut = null
      else if (a === 'prev') V.cut = n > 1 ? (V.cut ? Math.max(1, V.cut - 1) : n - 1) : null
      else if (a === 'next') V.cut = n > 1 ? (V.cut ? Math.min(n - 1, V.cut + 1) : 1) : null
      else if (a === 'preview') { previewCut(); return }
      if (V.cut) seek(startOf(V.cut)); paintPanels(); paintTimeline()
    })
    
    host.querySelectorAll('[data-cropar]').forEach(b => b.onclick = () => {
      const i = Math.max(0, at(V.t).i), c = V.clips[i]; if (!c || !c.video) { say('a piece with a picture first'); return }
      const ar = b.dataset.cropar, keep = V.cropEdit && V.cropEdit.i === i ? V.cropEdit.box : (c.crop || null)
      let box = boxFor(c, ar)
      if (keep && ar !== 'free') { const cx = keep.x + keep.w / 2, cy = keep.y + keep.h / 2; box = { ...box, x: clamp(cx - box.w / 2, 0, 1 - box.w), y: clamp(cy - box.h / 2, 0, 1 - box.h) } }
      else if (keep && ar === 'free') box = { ...keep }
      V.cropEdit = { i, ar, box }; paintPanels(); drawFrame()
    })
    host.querySelectorAll('[data-cropdo]').forEach(b => b.onclick = () => {
      const a = b.dataset.cropdo, ce = V.cropEdit
      if (a === 'apply' && ce) { const c = V.clips[ce.i]; if (c) { if (ce.box.w > 0.995 && ce.box.h > 0.995) delete c.crop; else c.crop = { ...ce.box } } V.cropEdit = null; pushUndo(); say('cropped') }
      else if (a === 'cancel') V.cropEdit = null
      else if (a === 'whole') { const c = V.clips[Math.max(0, at(V.t).i)]; if (c) delete c.crop; V.cropEdit = null; pushUndo() }
      paintAll()
    })
    
    host.querySelectorAll('[data-sheet]').forEach(b => b.onclick = async () => {
      const c = V.clips[Math.max(0, at(V.t).i)]; if (!c || !c.video) { say('a piece with a picture first'); return }
      b.disabled = true; say('making the contact sheet…')
      let r; try { r = await (await fetch(API + '/media/sheet?' + new URLSearchParams({ path: c.path, a: c.in, b: c.out, n: 16, cols: 4 }))).json() } catch (e) { r = { error: 'the engine did not answer' } }
      b.disabled = false; if (r.error) { say('✗ ' + r.error); return }
      say('contact sheet: ' + r.path.split('/').pop())
      const T = window.__TAURI__ && window.__TAURI__.core, ov = document.createElement('div'); ov.className = 've-sheet'
      ov.innerHTML = '<img alt="contact sheet"><div class="ve-sheet-cap"></div>'; ov.querySelector('img').src = (T && T.convertFileSrc ? T.convertFileSrc(r.path) : r.path) + '?' + Date.now()
      ov.querySelector('.ve-sheet-cap').textContent = r.path + ' — click to close'; ov.onclick = () => ov.remove(); document.body.appendChild(ov)
    })
    
    
    { const LEO_DOOR = window.LEO_AT.assistant, g = $q('.ve-leo-goal'), log = $q('.ve-leo-log'), put = host.querySelector('[data-leocut="put"]')   
      let cut = null
      try { g.value = localStorage.getItem('leo_cut_goal') || '' } catch (e) {}
      g.oninput = () => { try { localStorage.setItem('leo_cut_goal', g.value) } catch (e) {} }
      const line = s => esc(s.step + ' · ' + (s.call ? s.call + ' ' + JSON.stringify(Object.fromEntries(Object.entries(s.args || {}).filter(([k]) => k !== 'path'))).slice(0, 60)
        : s.cut ? 'the cut: ' + s.cut + ' pieces' : 'handed back: ' + (s.handback || '')) + (s.think_s != null ? ' · ' + s.think_s + ' s' : ''))
      host.querySelector('[data-leocut="go"]').onclick = async ev => {
        const files = [...new Set(V.clips.map(c => c.path))]
        if (!files.length) { say('open the clips first (the takes and any clip for the joke)'); return }
        const b = ev.currentTarget; b.disabled = true; put.hidden = true; cut = null; log.innerHTML = '<div>starting…</div>'
        let r; try { r = await (await fetch(LEO_DOOR + '/edit/run', { method: 'POST', body: JSON.stringify({ goal: g.value.trim() || 'Cut this into a class video.', files }) })).json() } catch (e) { r = { error: 'Leonardo did not answer — is the assistant up?' } }
        if (r.error) { log.innerHTML = '<div>✗ ' + esc(r.error) + '</div>'; b.disabled = false; return }
        say('🦁 Leonardo is cutting (' + r.model + ')…')
        for (;;) {
          await new Promise(res => setTimeout(res, 2000))
          let st; try { st = await (await fetch(LEO_DOOR + '/edit/status?id=' + encodeURIComponent(r.id))).json() } catch (e) { continue }
          log.innerHTML = (st.steps || []).slice(-9).map(s => '<div>' + line(s) + '</div>').join('') + '<div class="ve-leo-state">' + esc(st.state || '') + '</div>'
          if (/^(done|stopped|error)/.test(st.state || '')) {
            b.disabled = false
            if (st.cut) { cut = st.cut; put.hidden = false; log.innerHTML += '<div class="ve-leo-note">' + esc(st.cut.note || '') + ' (' + fmtT(st.cut_seconds) + ')</div>'; say('🦁 Leonardo\'s cut is ready: ' + fmtT(st.cut_seconds)) }
            else say('🦁 ' + st.state)
            return
          }
        }
      }
      put.onclick = () => { if (cut) openCut(cut) }
    }
    host.querySelectorAll('[data-lock]').forEach(b => b.onclick = () => { V.frame = b.dataset.lock; pushUndo(); paintAll() })
    { const bx = $q('.ve-cropbox'); let g = null   
      
      
      
      bx.onpointerdown = e => { const ce = V.cropEdit; if (!ce) return; e.preventDefault(); bx.setPointerCapture(e.pointerId); const r = cv.getBoundingClientRect(); g = { ce, x0: e.clientX, y0: e.clientY, b: { ...ce.box }, W: r.width, H: r.height, h: e.target.dataset.h || '' } }
      bx.onpointermove = e => { if (!g) return; const dx = (e.clientX - g.x0) / g.W, dy = (e.clientY - g.y0) / g.H, ce = g.ce, c = V.clips[ce.i], b = g.b, h = g.h, M = 0.05
        if (!h) ce.box = { ...b, x: clamp(b.x + dx, 0, 1 - b.w), y: clamp(b.y + dy, 0, 1 - b.h) }
        else if (ce.ar === 'free') {
          let x0 = b.x, y0 = b.y, x1 = b.x + b.w, y1 = b.y + b.h
          if (h.includes('w')) x0 = clamp(b.x + dx, 0, x1 - M); if (h.includes('e')) x1 = clamp(x1 + dx, x0 + M, 1)
          if (h.includes('n')) y0 = clamp(b.y + dy, 0, y1 - M); if (h.includes('s')) y1 = clamp(y1 + dy, y0 + M, 1)
          ce.box = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
        } else if (h.length === 2) {   
          const k = srcAR(c) / ratio(ce.ar), sx = h.includes('e') ? 1 : -1, sy = h.includes('s') ? 1 : -1
          const ax = sx > 0 ? b.x : b.x + b.w, ay = sy > 0 ? b.y : b.y + b.h
          let w = Math.max(M, b.w + Math.max(sx * dx, sy * dy / k))
          w = Math.min(w, sx > 0 ? 1 - ax : ax, (sy > 0 ? 1 - ay : ay) / k)
          ce.box = { x: sx > 0 ? ax : ax - w, y: sy > 0 ? ay : ay - w * k, w, h: w * k }
        }
        drawFrame() }
      bx.onpointerup = () => { g = null } }
    host.querySelectorAll('[data-vf]').forEach(r => { r.oninput = () => { V.vfade[r.dataset.vf] = +r.value; paintPanels() }; r.onchange = pushUndo })
    const fm = $q('.ve-fmt'); if (fm) { fm.value = V.fmt || 'm4a'; fm.onchange = () => { V.fmt = fm.value; autosave() } }
    $q('.ve-zoom').oninput = () => { setZoom(+$q('.ve-zoom').value); }
    $q('.ve-tlwrap').addEventListener('scroll', paintTimeline)
    wireTimeline(); wireOverview()
    vid.addEventListener('loadeddata', drawFrame); vid.addEventListener('seeked', drawFrame)
    window.removeEventListener('keydown', onKey); window.addEventListener('keydown', onKey)
    window.addEventListener('resize', paintTimeline)
  }
  function act(a) {
    if (a === 'undo') undo(); else if (a === 'redo') redo()
    else if (a === 'add') pickAndOpen(true); else if (a === 'open') pickAndOpen(false)
    else if (a === 'photo') { stop(); window.MIRAI_EDIT.mountInto(host); V = null }
    else if (a === 'save') exportEdit({ unique: true })
    else if (a === 'saveas') saveAs()
  }
  function verb(v) {
    const f = 1 / fps()
    if (v === 'play') togglePlay()
    else if (v === 'frameBack') seek(V.t - f); else if (v === 'frameFwd') seek(V.t + f)
    else if (v === 'split') split()
    else if (v === 'delPiece') delPiece()
    else if (v === 'markIn') { V.range = { a: V.t, b: V.range && V.range.b > V.t ? V.range.b : Math.min(total(), V.t + 1) }; pushUndo(); paintAll() }
    else if (v === 'markOut') { V.range = { a: V.range && V.range.a < V.t ? V.range.a : Math.max(0, V.t - 1), b: V.t }; pushUndo(); paintAll() }
    else if (v === 'clearSel') { V.range = null; paintAll() }
    else if (v === 'cutSel') cutRange(false); else if (v === 'keepSel') cutRange(true)
    else if (v === 'moveL' || v === 'moveR') { const i = V.sel, j = i + (v === 'moveL' ? -1 : 1); if (i < 0 || j < 0 || j >= V.clips.length) return; [V.clips[i], V.clips[j]] = [V.clips[j], V.clips[i]]; V.sel = j; pushUndo(); paintAll() }
    else if (v === 'adjReset') { const L = lookObj(true); L.adj = { b: 0, c: 0, s: 0, w: 0, hi: 0, sh: 0 }; L.filter = 'none'; L.fk = 1; pushUndo(); paintPanels(); drawFrame() }
    else if (v === 'deadFind') deadFind(); else if (v === 'deadCut') deadApply(false); else if (v === 'deadFast') deadApply(true); else if (v === 'deadClear') { V.dead = []; paintAll() }
    else if (v === 'trackRec') trackRecBegin()
    else if (v === 'fit') { setZoom(0); $q('.ve-zoom').value = 0 }
    else if (v === 'saveClipAudio') {   
      const r = V.range || (V.clips[V.sel] ? { a: startOf(V.sel), b: startOf(V.sel) + pieceLen(V.clips[V.sel]) } : null); if (!r) return
      exportEdit({ kind: 'audio', range: r, unique: true, tag: V.range ? 'piece' : 'clip' }) }
    else if (v === 'addClip') pickAndOpen(true)
    else if (v === 'openNew') pickAndOpen(false)   
    else if (v === 'projSave') exportEdit({ unique: true }); else if (v === 'projSaveAs') saveAs()
    else if (v === 'clipSave' || v === 'clipSaveAs') {   
      const r = V.range || (V.clips[V.sel] ? { a: startOf(V.sel), b: startOf(V.sel) + pieceLen(V.clips[V.sel]) } : null); if (!r) { say('choose a piece first'); return }
      if (v === 'clipSave') exportEdit({ range: r, unique: true, tag: V.range ? 'piece' : 'clip' }); else saveAs(r) }
    else if (v === 'laneAudio') addLane('audio'); else if (v === 'laneVideo') addLane('video')
    else if (v === 'lcHere') { const c = laneClip(); if (c) { c.at = +V.t.toFixed(3); pushUndo(); paintAll(); seek(V.t) } }
    else if (v === 'lcDel') { if (V.selL) { V.lanes[V.selL.li].clips.splice(V.selL.ci, 1); V.selL = null; pushUndo(); paintAll(); seek(V.t) } }
    else if (v === 'mkSubject') makeMatte('subject'); else if (v === 'mkPerson') makeMatte('person'); else if (v === 'mkDepth') makeMatte('depth'); else if (v === 'mkFetch') fetchDepth()
    else if (v === 'mkClear') { const c = maskTarget(); if (c) { delete c.alpha; pushUndo(); paintAll(); seek(V.t) } }
    else if (v === 'mkLift') {   
      const c = V.clips[V.sel]; if (!c) return; let li = V.lanes.map((l, i) => i).reverse().find(i => V.lanes[i].kind === 'video')
      if (li == null) { addLane('video'); li = V.lanes.length - 1 }
      const k = { ...c, at: +startOf(V.sel).toFixed(3), opacity: 1, blend: 'normal', x: 0, y: 0, scale: 1 }; V.lanes[li].clips.push(k); V.selL = { li, ci: V.lanes[li].clips.length - 1 }
      pushUndo(); paintAll(); say('↑ on ' + V.lanes[li].name + ' — now change or remove what is under it on the main track') }
    else if (v === 'recClip' || v === 'recNew') REC ? recFinish() : recBegin(v === 'recClip' ? 'clip' : 'new')
    else if (v === 'addSound') addSound()
    else if (v === 'sndX') { const c = V.clips[V.sel]; if (c) { delete c.sound; pushUndo(); paintPanels(); seek(V.t) } }
    else if (v === 'saveAllAudio') exportEdit({ kind: 'audio', unique: true, tag: 'sound' })
    else if (v === 'saveAllAudioAs') saveAs(null, 'audio')   
    else if (v === 'saveClipAudioAs') { const r = V.range || (V.clips[V.sel] ? { a: startOf(V.sel), b: startOf(V.sel) + pieceLen(V.clips[V.sel]) } : null); if (!r) { say('choose a piece first'); return } saveAs(r, 'audio') }
    else if (v === 'mark') { if (!V.range) { say('select a stretch first, then mark it'); return } V.marks.push({ a: V.range.a, b: V.range.b, name: 'section ' + (V.marks.length + 1) }); pushUndo(); paintAll() }
    else if (v === 'saveEach') saveEach()
    else if (v === 'toneAll') { const c = V.clips[V.sel]; if (!c) return; V.clips.forEach(x => { x.volume = c.volume; x.gain = c.gain; x.comp = c.comp; x.eq = (c.eq || []).slice() }); pushUndo(); paintAll(); say('this clip\'s tone and volume are on every clip') }
    else if (v === 'toneReset') { const t = toneOf(); if (!t) return; t.eq = [0, 0, 0, 0, 0, 0, 0, 0]; t.gain = 0; t.comp = 0; if (t === V.audio) V.audio.volume = 100; else t.volume = 1; pushUndo(); paintPanels(); toneChain() }   
  }
  function onKey(e) {
    if (!V || !host || !host.isConnected || !$q('.ve')) return
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && document.activeElement.type !== 'range') return
    if (!host.offsetParent) return   
    const k = e.key, f = 1 / fps()
    if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return }
    if (e.metaKey || e.ctrlKey) return
    if (k === ' ') { e.preventDefault(); togglePlay() }
    else if (k === 'ArrowLeft') { e.preventDefault(); seek(V.t - (e.shiftKey ? 1 : f)) }
    else if (k === 'ArrowRight') { e.preventDefault(); seek(V.t + (e.shiftKey ? 1 : f)) }
    else if (k === 's' || k === 'S') { e.preventDefault(); split() }
    else if (k === 'i' || k === 'I') verb('markIn'); else if (k === 'o' || k === 'O') verb('markOut')
    else if (k === 'k' || k === 'K') stop(); else if (k === 'l' || k === 'L') play()
    else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); if (V.selL) verb('lcDel'); else V.range ? cutRange(false) : delPiece() }
  }

  
  function split() {
    const p = at(V.t), c = V.clips[p.i]; if (!c) return
    const f = 1 / (c.fps || 30)
    if (p.local - c.in < f || c.out - p.local < f) { say('too close to the piece\'s edge to split'); return }
    const b = { ...c, in: p.local }; c.out = p.local
    V.clips.splice(p.i + 1, 0, b); V.sel = p.i + 1; pushUndo(); paintAll(); say('split at ' + fmtT(V.t))
  }
  function delPiece() {
    if (V.sel < 0 || !V.clips[V.sel]) return
    if (V.clips.length === 1) { say('the last piece stays — open something else instead'); return }
    V.clips.splice(V.sel, 1); V.sel = Math.min(V.sel, V.clips.length - 1); pushUndo(); paintAll(); seek(Math.min(V.t, total()))
  }
  function piecesIn(a, b) {   
    const out = []; let acc = 0
    for (const c of V.clips) {
      const L = pieceLen(c), s0 = acc, s1 = acc + L; acc = s1
      const x0 = Math.max(a, s0), x1 = Math.min(b, s1); if (x1 - x0 < 1e-4) continue
      out.push({ ...c, in: c.in + (x0 - s0) * c.speed, out: c.in + (x1 - s0) * c.speed })
    }
    return out
  }
  function cutRange(keep) {
    if (!V.range) { say('select a stretch first (shift-drag on the timeline, or [ start · end ])'); return }
    const { a, b } = V.range, T = total()
    const nu = keep ? piecesIn(a, b) : [...piecesIn(0, a), ...piecesIn(b, T)]
    if (!nu.length) { say('that would leave nothing'); return }
    nu.forEach(c => { const o = V.clips.find(x => x.path === c.path); if (o) { c.peaks = o.peaks; c.thumbs = o.thumbs } })
    V.clips = nu; V.range = null; V.sel = 0; pushUndo(); paintAll(); seek(keep ? 0 : a); say(keep ? 'kept the selection' : 'cut out · gap closed')
  }

  
  function srcFor(c) { return API + '/media/file?path=' + encodeURIComponent(c.path) }
  function loadPiece(i, local, cb) {
    const c = V.clips[i]; if (!c) return
    const want = srcFor(c)
    vid.playbackRate = c.speed || 1
    if (vid.dataset.src !== want) { vid.dataset.src = want; vid.src = want; vid.addEventListener('loadedmetadata', function h() { vid.removeEventListener('loadedmetadata', h); vid.currentTime = local; vid.playbackRate = c.speed || 1; cb && cb() }) }
    else { vid.currentTime = local; cb && cb() }
    V.cur = i; syncLaid(c, local, playing); applyVolume()
    $q('.ve-audio-face').hidden = !!c.video; vid.style.visibility = c.video ? '' : 'hidden'
  }
  
  
  
  
  
  let AC = null, N = null
  function stage() {
    const s = { pre: AC.createGain(), eq: EQ_BANDS.map((f, k) => { const b = AC.createBiquadFilter(); b.type = k === 0 ? 'lowshelf' : k === 7 ? 'highshelf' : 'peaking'; b.frequency.value = f; if (k && k < 7) b.Q.value = 1.17; return b }),
                comp: AC.createDynamicsCompressor(), out: AC.createGain() }
    let n = s.pre; for (const b of s.eq) { n.connect(b); n = b } n.connect(s.comp); s.comp.connect(s.out); return s
  }
  function setStage(s, t, vol) {
    const db = x => Math.pow(10, (x || 0) / 20), k = (t.comp || 0) / 100, eq = t.eq || []
    s.pre.gain.value = db(t.gain); s.eq.forEach((b, i) => b.gain.value = eq[i] || 0)
    s.comp.threshold.value = k ? -6 - k * 24 : 0; s.comp.ratio.value = 1 + k * 7; s.comp.knee.value = k ? 9 : 0; s.comp.attack.value = 0.005; s.comp.release.value = 0.08
    s.out.gain.value = vol
  }
  function toneChain() {
    if (!vid) return
    if (!AC) { try {
      AC = new (window.AudioContext || window.webkitAudioContext)(); const src = AC.createMediaElementSource(vid), srcA = AC.createMediaElementSource(aud)
      N = { clip: stage(), main: stage(), all: stage(), own: AC.createGain(), laid: AC.createGain(), mix: AC.createGain(), key: AC.createAnalyser(), solo: AC.createGain() }
      src.connect(N.own); srcA.connect(N.laid); N.own.connect(N.clip.pre); N.laid.connect(N.clip.pre); N.clip.out.connect(N.main.pre); N.main.out.connect(N.solo); N.solo.connect(N.mix); N.mix.connect(N.all.pre); N.all.out.connect(AC.destination)
      N.key.fftSize = 512; N.clip.out.connect(N.key)   
    } catch (e) { AC = null; N = null } }
    const c = V && V.clips[V.cur || 0]; if (!c) { paintCurve(); return }
    const cv = (c.mute ? 0 : (c.volume == null ? 1 : c.volume)), av = V.audio.mute ? 0 : V.audio.volume / 100
    const laid = !!(c.sound && aud && aud.dataset.src) && !(REC && REC.onto != null), replace = laid && (c.sound.mode || 'replace') === 'replace'
    if (!N) { vid.volume = clamp(cv * av, 0, 1); vid.muted = cv * av === 0 || replace; if (aud) aud.volume = laid ? clamp(cv * av, 0, 1) : 0; paintCurve(); return }   
    vid.volume = 1; vid.muted = false; aud.volume = 1; aud.muted = false
    const quiet = REC && REC.onto != null && !REC.hear   
    N.own.gain.value = (replace || quiet) ? 0 : 1; N.laid.gain.value = (laid && !quiet) ? 1 : 0
    setStage(N.clip, c, cv); setStage(N.main, V.mainT || {}, (V.mainT && V.mainT.mute) ? 0 : ((V.mainT && V.mainT.volume) ?? 1)); setStage(N.all, V.audio, av)
    N.solo.gain.value = anySolo() ? 0 : 1; if (TREC && !TREC.hear) N.all.out.gain.value = 0; lanesTone(); paintCurve()
  }
  function toneOf() {   
    const k = scopeKey()
    if (k === 'whole·all' || k === 'clip·all') return V.audio
    if (k === 'whole·this' || laneClip()) return trackOf()
    return V.clips[V.sel]
  }
  function toneLabel() { const t = toneOf(); return t === V.audio ? 'the whole edit' : t === V.mainT ? 'the main track' : V.lanes.includes(t) ? 'track ' + t.name : (t ? 'clip ' + t.name : 'nothing chosen') }
  function paintTone() {
    if (!V) return
    const T0 = toneOf(), all = T0 === V.audio, lane = !all && (T0 === V.mainT || V.lanes.includes(T0)), t = T0 || {}, eq = t.eq || []
    host.querySelectorAll('.ve-clip-only').forEach(el => el.hidden = all || lane)
    host.querySelectorAll('[data-eq]').forEach(r => { const k = +r.dataset.eq, v = eq[k] || 0; r.value = v; host.querySelector(`[data-eqv="${k}"]`).textContent = (v > 0 ? '+' : '') + v })
    const vol = all ? V.audio.volume : Math.round((t.volume == null ? 1 : t.volume) * 100)
    host.querySelectorAll('[data-mix]').forEach(r => { const k = r.dataset.mix, v = k === 'vol' ? vol : (t[k] || 0); r.value = v; const o = host.querySelector(`[data-mixv="${k}"]`)
      o.textContent = k === 'vol' ? v + '%' : k === 'comp' ? (v ? v : 'off') : (v > 0 ? '+' : '') + v + ' dB' })
    const mu = $q('.ve-mute'); if (mu) { mu.checked = !!t.mute; $q('.ve-mute-l').textContent = all ? (V.kind === 'video' ? 'remove the sound (the whole edit)' : 'mute the whole edit') : lane ? 'mute ' + (t === V.mainT ? 'the main track' : 'this track') : 'mute this clip' }
    host.querySelectorAll('[data-lvs]').forEach(r => { const v = V.audio[r.dataset.lvs], cur = v === true ? 'medium' : (v || 'off'); r.value = ['off', 'light', 'medium', 'strong'].indexOf(cur); host.querySelector(`[data-lvsv="${r.dataset.lvs}"]`).textContent = cur })
    { const c = V.clips[V.sel], box = $q('.ve-snd'); if (box) { box.hidden = !(c && c.sound); if (c && c.sound) { $q('.ve-snd-name').textContent = '♪ ' + c.sound.path.split('/').pop(); host.querySelectorAll('[data-sndm]').forEach(b => b.classList.toggle('on', b.dataset.sndm === (c.sound.mode || 'replace'))); $q('.ve-snd-off').value = c.sound.offset || 0 } } }
    { const b = $q('.ve-saveclip'); if (b) b.textContent = V.range ? 'save selection' : 'save clip' }
    paintCurve()
  }
  function paintCurve() {   
    const cvs = host && host.querySelector('.ve-eqcurve'); if (!cvs || !V) return
    const W = cvs.clientWidth || 190, H = 64, dpr = window.devicePixelRatio || 1; if (cvs.width !== W * dpr) { cvs.width = W * dpr; cvs.height = H * dpr }
    const g = cvs.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H)
    const lo = Math.log10(15), hi = Math.log10(20000), xOf = f => (Math.log10(f) - lo) / (hi - lo) * W, yOf = db => H / 2 - db / 12 * (H / 2 - 4)
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke()
    EQ_BANDS.forEach(f => { g.beginPath(); g.moveTo(xOf(f), 0); g.lineTo(xOf(f), H); g.stroke() })
    const t = toneOf() || {}, eq = t.eq || [], n = 160, fr = new Float32Array(n), db = new Float32Array(n)
    for (let i = 0; i < n; i++) fr[i] = Math.pow(10, lo + (hi - lo) * i / (n - 1))
    const s = N && N.clip
    if (s && AC) {
      const mag = new Float32Array(n), ph = new Float32Array(n)
      
      const tmp = EQ_BANDS.map((f, k) => { const b = AC.createBiquadFilter(); b.type = s.eq[k].type; b.frequency.value = f; b.Q.value = s.eq[k].Q.value; b.gain.value = eq[k] || 0; return b })
      tmp.forEach(b => { b.getFrequencyResponse(fr, mag, ph); for (let i = 0; i < n; i++) db[i] += 20 * Math.log10(Math.max(1e-6, mag[i])) })
    } else { for (let i = 0; i < n; i++) { const x = Math.log10(fr[i]); let acc = 0, wsum = 0; EQ_BANDS.forEach((f, k) => { const w = Math.exp(-Math.pow((x - Math.log10(f)) / 0.18, 2)); acc += (eq[k] || 0) * w; wsum += w }); db[i] = wsum ? acc / Math.max(1, wsum) : 0 } }
    g.strokeStyle = getComputedStyle(host).getPropertyValue('--amber').trim() || '#e0a54a'; g.lineWidth = 2; g.beginPath()
    for (let i = 0; i < n; i++) { const x = xOf(fr[i]), y = yOf(clamp(db[i], -12, 12)); i ? g.lineTo(x, y) : g.moveTo(x, y) } g.stroke()
  }
  function applyVolume() { toneChain() }
  
  
  function laidAt(c, local) { return Math.max(0, (c.sound.offset || 0) + (local - c.in) / (c.speed || 1)) }
  function syncLaid(c, local, go) {
    if (!aud) return
    if (!c || !c.sound) { if (!aud.paused) aud.pause(); if (aud.dataset.src) { aud.removeAttribute('src'); delete aud.dataset.src; aud.load() } return }
    const want = API + '/media/file?path=' + encodeURIComponent(c.sound.path), t = laidAt(c, local)
    const set = () => { try { aud.currentTime = t } catch (e) {} if (go) aud.play().catch(() => {}); else aud.pause() }
    if (aud.dataset.src !== want) { aud.dataset.src = want; aud.src = want; aud.addEventListener('loadedmetadata', function h() { aud.removeEventListener('loadedmetadata', h); set(); toneChain() }) }
    else set()
  }
  function seek(t) {
    if (!V) return
    V.t = clamp(t, 0, Math.max(0, total() - 1e-3)); const p = at(V.t)
    if (p.i >= 0) loadPiece(p.i, p.local)
    lanesSync(false); paintClock(); paintTimeline(true)
  }
  function play() { if (!AC) toneChain(); if (AC && AC.state === 'suspended') AC.resume(); if (playing || !V.clips.length) return; if (V.t >= total() - 0.02) seek(0); playing = true; const p = at(V.t); loadPiece(p.i, p.local, () => vid.play().catch(() => {})); vid.play().catch(() => {}); tick(); paintPlay() }
  function stop() { playing = false; if (vid) vid.pause(); if (aud) aud.pause(); Object.values(LP).forEach(rest); cancelAnimationFrame(raf); paintPlay() }
  function togglePlay() { playing ? stop() : play() }
  function tick() {
    if (!playing) return
    const i = V.cur || 0, c = V.clips[i]
    if (c) {
      const local = vid.currentTime
      V.t = startOf(i) + Math.max(0, (local - c.in) / (c.speed || 1))
      if (REC && REC.onto === i && (local >= c.out - 0.01 || vid.ended)) { recFinish(); return }   
      if (local >= c.out - 0.01 || vid.ended) {
        if (i + 1 < V.clips.length) { const n = V.clips[i + 1]; V.t = startOf(i + 1); loadPiece(i + 1, n.in, () => vid.play().catch(() => {})) }
        else { stop(); V.t = Math.max(0, total() - 1e-3); if (TREC) trackRecFinish() }
      }
      if (c.sound && aud && aud.dataset.src && !aud.paused) { const want = laidAt(c, vid.currentTime); if (Math.abs(aud.currentTime - want) > 0.15) aud.currentTime = want }
      if (c.sound && aud && aud.dataset.src && aud.paused && playing) aud.play().catch(() => {})
      lanesSync(true); duckStep(); drawFrame(); paintClock(); paintTimeline(true)
    }
    raf = requestAnimationFrame(tick)
  }
  function lookOn() { return V.kind === 'video' && !!lutFor(V) }
  function ensureLut() {
    const fk = V.fk == null ? 1 : V.fk, key = JSON.stringify([V.adj, V.filter, fk]); if (key === lutKey && lut) return lut
    
    
    const N = 33, full = window.MIRAI_EDIT.pixelFn(V.adj, V.filter), plain = window.MIRAI_EDIT.pixelFn(V.adj, 'none'), t = new Uint8Array(N * N * N * 3); let k = 0
    const c8 = v => v < 0 ? 0 : v > 255 ? 255 : v
    for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) {
      const R = r * 255 / (N - 1), G = g * 255 / (N - 1), B = b * 255 / (N - 1), o = full(R, G, B), p = fk === 1 ? o : plain(R, G, B)
      t[k++] = c8(p[0] + (o[0] - p[0]) * fk); t[k++] = c8(p[1] + (o[1] - p[1]) * fk); t[k++] = c8(p[2] + (o[2] - p[2]) * fk) }
    lut = t; lutKey = key; return lut
  }
  function cube() {   
    if (!lookOn()) return ''
    const t = lutFor(V), N = 33, lines = ['LUT_3D_SIZE ' + N]
    for (let i = 0; i < t.length; i += 3) lines.push((t[i] / 255).toFixed(4) + ' ' + (t[i + 1] / 255).toFixed(4) + ' ' + (t[i + 2] / 255).toFixed(4))
    return lines.join('\n') + '\n'
  }
  function paintCropBox(on) {   
    const bx = $q('.ve-cropbox'); if (!bx) return
    const ce = V.cropEdit, show = on && ce; bx.hidden = !show; if (!show) return
    bx.classList.toggle('locked', ce.ar !== 'free')   
    const b = ce.box, sr = $q('.ve-screen').getBoundingClientRect(), r = cv.getBoundingClientRect()
    Object.assign(bx.style, { left: (r.left - sr.left + b.x * r.width) + 'px', top: (r.top - sr.top + b.y * r.height) + 'px', width: (b.w * r.width) + 'px', height: (b.h * r.height) + 'px' })
  }
  function drawFrame() {
    if (!V || !vid) return
    
    const layers = V.kind === 'video' ? layersNow() : [], mc = V.clips[V.cur || 0], mA = mc && mc.alpha && mc.alpha.on !== false
    const spans = spanLooksNow(), anyLook = lookOn() || spans.length || (mc && lutFor(mc.look || {})) || lutFor((V.mainT && V.mainT.look) || {})
    const on = V.kind === 'video' && (vid.videoWidth || layers.length) && (anyLook || layers.length || mA || frameOn())   
    cv.hidden = !on; vid.classList.toggle('ve-under', !!on)
    paintCropBox(on)
    if (!on) return
    const vw0 = vid.videoWidth || (mc && mc.width) || 960, vh0 = vid.videoHeight || (mc && mc.height) || 540
    
    const fa = V.cropEdit ? vw0 / vh0 : (frameOn() ? outAR() : vw0 / vh0)   
    const W = fa >= 16 / 9 ? 960 : Math.round(540 * fa), H = Math.round(W / fa)
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H)
    if (vid.videoWidth && mc && mc.video) {
      const cr = !V.cropEdit && mc.crop ? mc.crop : { x: 0, y: 0, w: 1, h: 1 }, sw = cr.w * vw0, sh = cr.h * vh0, k = Math.min(W / sw, H / sh), dw = sw * k, dh = sh * k
      drawAlpha(cx, vid, mA ? mc.alpha : null, LP.mainm && LP.mainm.el, (W - dw) / 2, (H - dh) / 2, dw, dh, null, cr); lutPass(cx, 0, 0, W, H, lutFor(mc.look || {})); lutPass(cx, 0, 0, W, H, lutFor(V.mainT.look || {})) }
    for (const L of layers) {   
      const c = L.c, sc = c.scale || 1, ar = L.el.videoWidth / L.el.videoHeight
      let dw = W * sc, dh = dw / ar; if (dh > H * sc) { dh = H * sc; dw = dh * ar }
      const dx = (W - dw) / 2 + (c.x || 0) * W, dy = (H - dh) / 2 + (c.y || 0) * H
      cx.globalAlpha = c.opacity == null ? 1 : c.opacity; cx.globalCompositeOperation = COMP[c.blend] || 'source-over'
      drawAlpha(cx, L.el, c.alpha, L.mel, dx, dy, dw, dh, [lutFor(c.look || {}), lutFor(L.l.look || {})])
    }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'
    spans.forEach(t => lutPass(cx, 0, 0, W, H, t))   
    if (!lookOn()) return
    const id = cx.getImageData(0, 0, W, H), d = id.data, t = lutFor(V), N = 33, q = (N - 1) / 255
    for (let i = 0; i < d.length; i += 4) {
      const j = ((((d[i + 2] * q + 0.5) | 0) * N + ((d[i + 1] * q + 0.5) | 0)) * N + ((d[i] * q + 0.5) | 0)) * 3
      d[i] = t[j]; d[i + 1] = t[j + 1]; d[i + 2] = t[j + 2]
    }
    cx.putImageData(id, 0, 0)
  }


  
  
  const LP = {}
  function player(key, kind) {
    let p = LP[key]
    if (!p) { const el = document.createElement(kind === 'audio' ? 'audio' : 'video'); el.crossOrigin = 'anonymous'; el.preload = 'auto'; el.muted = kind !== 'audio'; el.playsInline = true
      $q('.ve-players').appendChild(el); p = LP[key] = { el }; el.addEventListener('seeked', drawFrame); el.addEventListener('loadeddata', drawFrame) }
    if (kind === 'audio' && !p.stage && AC && N) { try { p.src = AC.createMediaElementSource(p.el); p.stage = stage(); p.duck = AC.createGain(); p.src.connect(p.stage.pre); p.stage.out.connect(p.duck); p.duck.connect(N.mix) } catch (e) {} }   
    return p
  }
  function follow(p, path, local, rate, go) {
    const el = p.el, want = API + '/media/file?path=' + encodeURIComponent(path)
    if (el.dataset.src !== want) { el.dataset.src = want; el.src = want; el.addEventListener('loadedmetadata', function h() { el.removeEventListener('loadedmetadata', h); try { el.currentTime = local } catch (e) {} el.playbackRate = rate; if (go) el.play().catch(() => {}) }); return }
    el.playbackRate = rate
    if (Math.abs(el.currentTime - local) > (go ? 0.15 : 0.03)) { try { el.currentTime = local } catch (e) {} }
    if (go && el.paused) el.play().catch(() => {}); if (!go && !el.paused) el.pause()
  }
  function rest(p) { if (p && !p.el.paused) p.el.pause() }
  function lanesSync(go) {
    if (!V || !host) return
    for (const l of V.lanes || []) {
      const c = laneAt(l, V.t), p = player(l.id, l.kind), on = c && !l.mute
      if (!on) { rest(p); rest(LP[l.id + 'm']); continue }
      const local = c.in + (V.t - c.at) * (c.speed || 1); follow(p, c.path, local, c.speed || 1, go)
      if (c.alpha && c.alpha.on !== false) follow(player(l.id + 'm', 'video'), c.alpha.path, local, c.speed || 1, go); else rest(LP[l.id + 'm'])
    }
    const mc = V.clips[V.cur || 0]   
    if (mc && mc.alpha && mc.alpha.on !== false) follow(player('mainm', 'video'), mc.alpha.path, vid.currentTime, mc.speed || 1, go); else rest(LP.mainm)
    lanesTone()
  }
  function lanesTone() {
    if (!N) return
    let keyed = false
    for (const l of V.lanes || []) {
      if (l.kind !== 'audio') continue
      const p = LP[l.id]; if (!p || !p.stage) continue
      const c = laneAt(l, V.t), cv = c ? (c.volume == null ? 1 : c.volume) : 1
      setStage(p.stage, l, laneHeard(l) ? (l.volume == null ? 1 : l.volume) * cv : 0)
      if (l.role === 'dialogue' && !p.keyed) { try { p.stage.out.connect(N.key); p.keyed = true } catch (e) {} }
      keyed = keyed || l.duck
    }
  }
  function duckStep() {   
    if (!N || !AC) return
    const a = new Float32Array(N.key.fftSize); N.key.getFloatTimeDomainData(a); let s_ = 0; for (let i = 0; i < a.length; i += 2) s_ += a[i] * a[i]
    const talk = Math.sqrt(s_ / (a.length / 2)) > 0.03
    for (const l of V.lanes || []) { const p = LP[l.id]; if (p && p.duck) p.duck.gain.setTargetAtTime(l.duck && talk ? 0.4 : 1, AC.currentTime, talk ? 0.02 : 0.25) }
  }
  const COMP = { normal: 'source-over', screen: 'screen', lighten: 'lighten', multiply: 'multiply', overlay: 'overlay', difference: 'difference' }
  let offA = null, offB = null
  function drawAlpha(ctx, el, a, mel, dx, dy, dw, dh, luts, cr) {   
    luts = (luts || []).filter(Boolean)
    const put = (g, e, x, y, w, h) => { const ew = e.videoWidth || e.width, eh = e.videoHeight || e.height; if (cr && ew) g.drawImage(e, cr.x * ew, cr.y * eh, cr.w * ew, cr.h * eh, x, y, w, h); else g.drawImage(e, x, y, w, h) }
    if ((!a || a.on === false || !mel || !mel.videoWidth) && !luts.length) { put(ctx, el, dx, dy, dw, dh); return }
    if (!a || a.on === false || !mel || !mel.videoWidth) { const w = Math.max(1, Math.round(dw)), h = Math.max(1, Math.round(dh)); offA = offA || document.createElement('canvas'); offA.width = w; offA.height = h
      const ga = offA.getContext('2d', { willReadFrequently: true }); put(ga, el, 0, 0, w, h); luts.forEach(t => lutPass(ga, 0, 0, w, h, t)); ctx.drawImage(offA, dx, dy, dw, dh); return }
    const w = Math.max(1, Math.round(dw)), h = Math.max(1, Math.round(dh))
    offA = offA || document.createElement('canvas'); offB = offB || document.createElement('canvas')
    offA.width = w; offA.height = h; offB.width = w; offB.height = h
    const ga = offA.getContext('2d', { willReadFrequently: true }), gb = offB.getContext('2d', { willReadFrequently: true })
    put(ga, el, 0, 0, w, h); put(gb, mel, 0, 0, w, h)
    const A = ga.getImageData(0, 0, w, h), M = gb.getImageData(0, 0, w, h).data, d = A.data
    const depth = a.kind === 'depth', c255 = (a.cut || 0) * 255, k = 255 / Math.max(1, (a.soft || 0.08) * 255)
    for (let i = 0; i < d.length; i += 4) { let v = M[i]; if (depth) v = Math.max(0, Math.min(255, (v - c255) * k + 128)); if (a.invert) v = 255 - v; d[i + 3] = d[i + 3] * v / 255 }
    ga.putImageData(A, 0, 0); luts.forEach(t => lutPass(ga, 0, 0, w, h, t)); ctx.drawImage(offA, dx, dy, dw, dh)
  }
  function spanLooksNow() {   
    const out = [], p = at(V.t), mc = V.clips[p.i]
    if (mc && mc.allLook) { const t = lutFor(mc.allLook); if (t) out.push(t) }
    for (const l of V.lanes || []) { const c = laneAt(l, V.t); if (c && c.allLook) { const t = lutFor(c.allLook); if (t) out.push(t) } }
    return out
  }
  function layersNow() {   
    const out = []
    for (const l of V.lanes || []) { if (l.kind !== 'video' || l.mute) continue; const c = laneAt(l, V.t), p = LP[l.id]; if (c && p && p.el.videoWidth) out.push({ l, c, el: p.el, mel: LP[l.id + 'm'] && LP[l.id + 'm'].el }) }
    return out
  }
  
  const PAD = 10
  function viewW() { return $q('.ve-tlwrap').clientWidth || 600 }
  function fitPxps() { return Math.max(0.5, (viewW() - PAD * 2) / Math.max(0.5, total())) }
  function setZoom(z) {   
    const lo = fitPxps(), hi = Math.max(lo * 1.01, fps() * 14)
    const centre = V.t; V.pxps = lo * Math.pow(hi / lo, z / 100); V.zoom = z
    paintTimeline(); const w = $q('.ve-tlwrap'); w.scrollLeft = Math.max(0, centre * V.pxps + PAD - viewW() / 2); paintTimeline()
  }
  const pxps = () => V.pxps && V.zoom ? V.pxps : fitPxps()
  function rows() {   
    const lanes = []; let y = 22
    const idx = (V.lanes || []).map((l, i) => i)
    for (const i of idx.filter(i => V.lanes[i].kind === 'video').reverse()) { lanes.push({ li: i, y, h: 34 }); y += 36 }
    const main = { y, h: 86 }; y += 88
    for (const i of idx.filter(i => V.lanes[i].kind === 'audio')) { lanes.push({ li: i, y, h: 34 }); y += 36 }
    return { lanes, main, H: y + 2 }
  }
  function paintTimeline(follow) {
    if (!V || !tl) return
    const R = rows(), MR = R.main
    const wrap = $q('.ve-tlwrap'), P = pxps(), T = total(), W = Math.max(viewW(), Math.ceil(T * P + PAD * 2)), H = R.H
    wrap.style.height = (H + 16) + 'px'
    $q('.ve-tlspace').style.width = W + 'px'
    if (follow && playing) { const x = V.t * P + PAD; if (x < wrap.scrollLeft + 40 || x > wrap.scrollLeft + viewW() - 40) wrap.scrollLeft = x - 60 }
    const sl = wrap.scrollLeft, vw = viewW(), dpr = window.devicePixelRatio || 1
    tl.style.left = sl + 'px'; tl.style.width = vw + 'px'; tl.style.height = H + 'px'
    if (tl.width !== vw * dpr || tl.height !== H * dpr) { tl.width = vw * dpr; tl.height = H * dpr }
    const g = tl.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, vw, H)
    const X = t => t * P + PAD - sl, css = n => getComputedStyle(host).getPropertyValue(n).trim()
    const amber = css('--amber') || '#e0a54a', line = css('--line') || '#2c2450'
    
    g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(0, 0, vw, 18)
    const steps = [1 / fps(), 0.1, 0.5, 1, 2, 5, 10, 30, 60, 120, 300, 600], minor = steps.find(s => s * P >= 8) || 600, major = steps.find(s => s * P >= 70) || 600
    g.font = '10px system-ui'; g.fillStyle = 'rgba(255,255,255,.55)'; g.strokeStyle = 'rgba(255,255,255,.25)'
    const t0 = Math.max(0, (sl - PAD) / P), t1 = (sl + vw) / P
    for (let t = Math.floor(t0 / minor) * minor; t <= t1; t += minor) { const x = X(t); g.beginPath(); g.moveTo(x, 18); g.lineTo(x, Math.abs(t / major - Math.round(t / major)) < 1e-6 ? 8 : 13); g.stroke() }
    for (let t = Math.floor(t0 / major) * major; t <= t1; t += major) g.fillText(major < 1 && minor === 1 / fps() ? (Math.round(t * fps()) + 'f') : fmtT(t).replace(/\.00$/, ''), X(t) + 3, 10)
    
    let acc = 0
    V.clips.forEach((c, i) => {
      const L = pieceLen(c), x0 = X(acc), x1 = X(acc + L), top = MR.y, h = MR.h
      if (x1 > 0 && x0 < vw) {
        g.fillStyle = i === V.sel ? 'rgba(224,165,74,.18)' : 'rgba(255,255,255,.06)'; g.fillRect(x0, top, x1 - x0, h)
        g.save(); g.beginPath(); g.rect(x0, top, x1 - x0, h); g.clip()
        if (c.thumbs && c.thumbs.length) {   
          const th = 48, tw = th * (c.width && c.height ? c.width / c.height : 16 / 9)
          for (let x = Math.max(x0, x0 + Math.floor((0 - x0) / tw) * tw); x < Math.min(x1, vw); x += tw) {
            const st = c.in + ((x - x0) / P) * c.speed, best = c.thumbs.reduce((a, b) => Math.abs(b.t - st) < Math.abs(a.t - st) ? b : a)
            if (best.im.complete) g.drawImage(best.im, x, top, tw, th)
          }
        }
        if (c.peaks && c.peaks.length && c.dur) {   
          const mid = top + (c.video ? 68 : 52), amp = c.video ? 16 : 32
          g.fillStyle = c.mute ? 'rgba(255,255,255,.18)' : 'rgba(150,200,255,.75)'
          for (let x = Math.max(0, Math.floor(x0)); x < Math.min(vw, x1); x++) {
            const st = c.in + ((x - x0) / P) * c.speed, k = Math.floor(st / c.dur * c.peaks.length), v = c.peaks[clamp(k, 0, c.peaks.length - 1)] || 0
            const y = Math.max(0.5, v * amp * (c.volume == null ? 1 : c.volume)); g.fillRect(x, mid - y, 1, y * 2)
          }
        }
        g.restore()
        g.strokeStyle = i === V.sel ? amber : line; g.lineWidth = i === V.sel ? 2 : 1; g.strokeRect(x0 + .5, top + .5, x1 - x0 - 1, h - 1)
        g.fillStyle = 'rgba(0,0,0,.55)'; const lab = c.name + (c.speed !== 1 ? ' · ' + c.speed + '×' : '') + (c.mute ? ' · 🔇' : '')
        g.font = '10px system-ui'; const lw = Math.min(g.measureText(lab).width + 8, Math.max(0, x1 - x0 - 4)); if (lw > 12) { g.fillRect(x0 + 2, top + 2, lw, 14); g.fillStyle = '#fff'; g.save(); g.beginPath(); g.rect(x0 + 2, top + 2, lw, 14); g.clip(); g.fillText(lab, x0 + 6, top + 12); g.restore() }
        g.fillStyle = amber; g.fillRect(x0, top, 3, h); g.fillRect(x1 - 3, top, 3, h)   
      }
      acc += L
    })
    
    for (const r of R.lanes) {
      const l = V.lanes[r.li]; g.fillStyle = l.kind === 'video' ? 'rgba(160,140,255,.06)' : 'rgba(120,200,255,.05)'; g.fillRect(0, r.y, vw, r.h)
      g.fillStyle = 'rgba(255,255,255,.45)'; g.font = '10px system-ui'; g.fillText((l.kind === 'video' ? '🖼 ' : '♪ ') + l.name + (l.mute ? ' · M' : '') + (l.solo ? ' · S' : ''), 4, r.y + 11)
      l.clips.forEach((c, ci) => {
        const x0 = X(c.at), x1 = X(c.at + laneLen(c)); if (x1 < 0 || x0 > vw) return
        const sel = V.selL && V.selL.li === r.li && V.selL.ci === ci
        g.fillStyle = l.kind === 'video' ? 'rgba(160,140,255,.28)' : 'rgba(120,200,255,.24)'; g.fillRect(x0, r.y + 2, x1 - x0, r.h - 4)
        g.save(); g.beginPath(); g.rect(x0, r.y + 2, x1 - x0, r.h - 4); g.clip()
        if (l.kind === 'video' && c.thumbs && c.thumbs[0] && c.thumbs[0].im.complete) { const th = r.h - 4, tw = th * 16 / 9; for (let x = x0; x < x1; x += tw) g.drawImage(c.thumbs[0].im, x, r.y + 2, tw, th) }
        if (l.kind === 'audio' && c.peaks && c.peaks.length && c.dur) { g.fillStyle = 'rgba(150,200,255,.8)'; const mid = r.y + r.h / 2
          for (let x = Math.max(0, Math.floor(x0)); x < Math.min(vw, x1); x++) { const st = c.in + ((x - x0) / P) * (c.speed || 1), v = c.peaks[clamp(Math.floor(st / c.dur * c.peaks.length), 0, c.peaks.length - 1)] || 0, y = Math.max(0.5, v * (r.h / 2 - 3)); g.fillRect(x, mid - y, 1, y * 2) } }
        g.fillStyle = '#fff'; g.font = '10px system-ui'; g.fillText(c.name + (c.alpha ? ' · 🎭' : '') + (c.blend && c.blend !== 'normal' ? ' · ' + c.blend : ''), x0 + 4, r.y + r.h - 6)
        g.restore()
        g.strokeStyle = sel ? amber : 'rgba(255,255,255,.35)'; g.lineWidth = sel ? 2 : 1; g.strokeRect(x0 + .5, r.y + 2.5, x1 - x0 - 1, r.h - 5)
      })
    }
    if ((V.dead || []).length && V.deadSig !== clipSig()) V.dead = []   
    ;(V.dead || []).forEach(d => { g.fillStyle = d.on ? 'rgba(255,70,70,.28)' : 'rgba(255,70,70,.08)'; g.fillRect(X(d.a), MR.y, X(d.b) - X(d.a), MR.h); g.strokeStyle = 'rgba(255,90,90,.9)'; g.lineWidth = 1; g.strokeRect(X(d.a) + .5, MR.y + .5, X(d.b) - X(d.a), MR.h - 1) })   
    
    V.marks.forEach(m => { g.fillStyle = 'rgba(120,220,160,.16)'; g.fillRect(X(m.a), 19, X(m.b) - X(m.a), 5) })
    if (V.range) { g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(X(V.range.a), 18, X(V.range.b) - X(V.range.a), H - 18); g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(X(V.range.a) + .5, 18.5, X(V.range.b) - X(V.range.a), H - 19) }
    
    for (let k = 1; k < V.clips.length; k++) {
      const x = X(startOf(k)); if (x < -8 || x > vw + 8) continue
      const tr = V.clips[k].tin || V.trans, has = tr.kind && tr.kind !== 'none', on = V.cut === k, r = on ? 6 : 4.5
      g.beginPath(); g.moveTo(x, 12 - r); g.lineTo(x + r, 12); g.lineTo(x, 12 + r); g.lineTo(x - r, 12); g.closePath()
      g.fillStyle = has ? amber : 'rgba(255,255,255,.25)'; g.fill(); g.strokeStyle = on ? '#fff' : 'rgba(0,0,0,.6)'; g.lineWidth = on ? 2 : 1; g.stroke()
    }
    
    const px = X(V.t); g.strokeStyle = '#ff5a5a'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, 0); g.lineTo(px, H); g.stroke()
    paintOverview()
  }
  function paintOverview() {
    const vw = ov.clientWidth || 600, H = 26, dpr = window.devicePixelRatio || 1, T = Math.max(0.01, total())
    if (ov.width !== vw * dpr) { ov.width = vw * dpr; ov.height = H * dpr }
    const g = ov.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, vw, H)
    let acc = 0; V.clips.forEach((c, i) => { const L = pieceLen(c); g.fillStyle = i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.18)'; g.fillRect(acc / T * vw, 4, L / T * vw - 1, H - 8); acc += L })
    if (V.range) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(V.range.a / T * vw, 0, (V.range.b - V.range.a) / T * vw, H) }
    const w = $q('.ve-tlwrap'), P = pxps(); g.strokeStyle = 'rgba(224,165,74,.9)'; g.lineWidth = 1.5
    g.strokeRect((w.scrollLeft - PAD) / P / T * vw, 1, viewW() / P / T * vw, H - 2)   
    g.fillStyle = '#ff5a5a'; g.fillRect(V.t / T * vw - 1, 0, 2, H)
  }
  function wireOverview() {
    let down = false
    const go = e => { const r = ov.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * total()); const w = $q('.ve-tlwrap'); w.scrollLeft = V.t * pxps() + PAD - viewW() / 2; paintTimeline() }
    ov.onmousedown = e => { down = true; go(e) }; window.addEventListener('mousemove', e => { if (down) go(e) }); window.addEventListener('mouseup', () => down = false)
  }
  function wireTimeline() {
    let mode = null, grab = null
    const tAt = e => { const r = tl.getBoundingClientRect(); return clamp((e.clientX - r.left + $q('.ve-tlwrap').scrollLeft - PAD) / pxps(), 0, total()) }
    const laneHit = e => {   
      const rr = tl.getBoundingClientRect(), x = e.clientX - rr.left, y = e.clientY - rr.top, sl = $q('.ve-tlwrap').scrollLeft
      const row = rows().lanes.find(r => y >= r.y && y < r.y + r.h); if (!row) return null
      const l = V.lanes[row.li], X = t => t * pxps() + PAD - sl
      for (let ci = l.clips.length - 1; ci >= 0; ci--) { const c = l.clips[ci], x0 = X(c.at), x1 = X(c.at + laneLen(c))
        if (Math.abs(x - x0) < 6) return { li: row.li, ci, side: 'in' }; if (Math.abs(x - x1) < 6) return { li: row.li, ci, side: 'out' }; if (x > x0 && x < x1) return { li: row.li, ci, side: 'body' } }
      return { li: row.li, ci: -1 }
    }
    const edgeAt = e => {   
      const r = tl.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, M = rows().main; if (y < M.y || y > M.y + M.h) return null
      let acc = 0
      for (let i = 0; i < V.clips.length; i++) { const L = pieceLen(V.clips[i]), x0 = acc * pxps() + PAD - $q('.ve-tlwrap').scrollLeft, x1 = x0 + L * pxps()
        if (Math.abs(x - x0) < 6) return { i, side: 'in' }; if (Math.abs(x - x1) < 6) return { i, side: 'out' }; acc += L }
      return null
    }
    tl.onmousemove = e => { if (!mode) { const lh = laneHit(e); tl.style.cursor = edgeAt(e) || (lh && (lh.side === 'in' || lh.side === 'out')) ? 'ew-resize' : lh && lh.side === 'body' ? 'grab' : 'pointer' } }
    tl.onmousedown = e => {
      { const rr = tl.getBoundingClientRect(), x = e.clientX - rr.left, y = e.clientY - rr.top, sl = $q('.ve-tlwrap').scrollLeft   
        if (y < 19) for (let k = 1; k < V.clips.length; k++) if (Math.abs(x - (startOf(k) * pxps() + PAD - sl)) < 8) {
          V.cut = k; const pnl = host.querySelector('[data-panel="file"]'); if (pnl && pnl.hidden) { const tb = host.querySelector('[data-toggle="file"]'); if (tb) tb.click() }
          { const fd = pnl && pnl.querySelector('details.ve-sub'); if (fd) fd.open = true }   
          seek(startOf(k)); paintAll(); return } }
      const t = tAt(e), edge = edgeAt(e), lh = laneHit(e)
      if (lh && lh.ci >= 0) { const c = V.lanes[lh.li].clips[lh.ci]; V.selL = { li: lh.li, ci: lh.ci }; V.selLane = lh.li; mode = 'lane'; grab = { ...lh, c, at0: c.at, in0: c.in, out0: c.out, x0: e.clientX }; paintAll(); return }
      if (lh) { V.selL = null; V.selLane = lh.li; mode = 'scrub'; seek(t); paintAll(); return }
      { const d = (V.dead || []).find(x => t >= x.a && t <= x.b); if (d && !e.shiftKey) { d.on = !d.on; paintAll(); say(d.on ? 'marked to go' : 'kept — it stays'); return } }   
      V.selL = null; V.selLane = null   
      if (edge) { mode = 'trim'; grab = { ...edge, c: V.clips[edge.i], in0: V.clips[edge.i].in, out0: V.clips[edge.i].out, x0: e.clientX }; V.sel = edge.i; return }
      if (e.shiftKey) { mode = 'sel'; grab = { a: t }; V.range = { a: t, b: t }; return }
      mode = 'scrub'; const p = at(t); if (p.i >= 0) V.sel = p.i; seek(t); paintPanels()
    }
    window.addEventListener('mousemove', e => {
      if (!mode || !V) return
      if (mode === 'scrub') seek(tAt(e))
      else if (mode === 'sel') { const t = tAt(e); V.range = { a: Math.min(grab.a, t), b: Math.max(grab.a, t) }; paintAll() }
      else if (mode === 'lane') {   
        const c = grab.c, f = 1 / fps(), dt = (e.clientX - grab.x0) / pxps(), snaps = [V.t, ...V.clips.map((_, i) => startOf(i)), total()]
        const snap = x => { const q = Math.round(x / f) * f, near = snaps.find(s_ => Math.abs(s_ - q) * pxps() < 8); return near != null ? near : q }
        if (grab.side === 'body') c.at = Math.max(0, snap(grab.at0 + dt))
        else if (grab.side === 'in') { const nin = clamp(grab.in0 + dt * (c.speed || 1), 0, c.out - f); c.at = Math.max(0, grab.at0 + (nin - grab.in0) / (c.speed || 1)); c.in = nin }
        else c.out = clamp(grab.out0 + dt * (c.speed || 1), c.in + f, c.dur)
        paintTimeline(); paintTracks(); lanesSync(false); drawFrame()
      }
      else if (mode === 'trim') {
        const c = grab.c, dt = (e.clientX - grab.x0) / pxps() * c.speed, f = 1 / (c.fps || 30)
        const snapF = x => Math.round(x / f) * f   
        if (grab.side === 'in') c.in = clamp(snapF(grab.in0 + dt), 0, c.out - f)
        else c.out = clamp(snapF(grab.out0 + dt), c.in + f, c.dur)
        const st = startOf(grab.i); V.t = grab.side === 'in' ? st : st + pieceLen(c) - 1e-3; paintClock(); paintTimeline(); paintPanels()
      }
    })
    window.addEventListener('mouseup', () => {
      if (!mode || !V) return
      if (mode === 'trim' || mode === 'lane') { pushUndo(); seek(V.t) }
      if (mode === 'sel') { if (V.range && V.range.b - V.range.a < 0.02) V.range = null; pushUndo(); paintAll() }
      mode = null
    })
  }

  
  function paintClock() {
    if (!V) return
    $q('.ve-now').textContent = fmtT(V.t); $q('.ve-total').textContent = fmtT(total())
    $q('.ve-frame').textContent = V.kind === 'video' ? 'frame ' + Math.round(V.t * fps()) + ' · ' + fps() + ' fps' : ''
    { const sp = $q('.ve-speed-t'), pc = V.clips[at(V.t).i]; if (sp) sp.textContent = pc ? '· ' + (+(pc.speed || 1)).toFixed(2).replace(/\.?0+$/, '') + '×' : '' }   
  }
  function paintPlay() { const b = host && host.querySelector('[data-v="play"]'); if (b) b.textContent = playing ? '⏸ pause' : '▶︎ play' }
  function paintPanels() {
    if (!V) return
    const LO = lookObj(false)
    host.querySelectorAll('[data-flt]').forEach(b => b.classList.toggle('on', b.dataset.flt === (LO.filter || 'none')))
    { const fk = $q('.ve-fk'); if (fk) { const k = LO.fk == null ? 1 : LO.fk; fk.value = k; $q('.ve-fkv').textContent = (+k).toFixed(2); $q('.ve-fstr').hidden = (LO.filter || 'none') === 'none' } }
    host.querySelectorAll('[data-adj]').forEach(r => { const v = (LO.adj || {})[r.dataset.adj] || 0; r.value = v; const o = host.querySelector(`[data-adjv="${r.dataset.adj}"]`); if (o) o.textContent = v })
    { const c = speedTargets()[0], sp = $q('.ve-spd'); if (sp && document.activeElement !== sp) { const x = V.span === 'clip' && c ? (c.c.speed || 1) : 1; sp.value = Math.log2(x); $q('.ve-spdv').textContent = (+x.toFixed(2)) + '×' }
      const ln = $q('.ve-len'); if (ln && document.activeElement !== ln) ln.value = speedLen() ? speedLen().toFixed(2) : ''
      
      { const pc = V.clips[at(V.t).i]; $q('.ve-speed-t').textContent = pc ? '· ' + (+(pc.speed || 1)).toFixed(2).replace(/\.?0+$/, '') + '×' : '' }
      const sm = $q('.ve-smooth'); if (sm && c) sm.checked = !!c.c.smooth
      const dn = $q('.ve-dead-n'); if (dn) dn.textContent = (V.dead || []).length ? '· ' + V.dead.filter(x => x.on).length + ' marked' : '' }
    paintScopes()
    host.querySelectorAll('[data-au]').forEach(r => { const k = r.dataset.au; r.value = V.audio[k]; const o = host.querySelector(`[data-auv="${k}"]`); if (o) o.textContent = k === 'volume' ? V.audio[k] + '%' : V.audio[k] + ' s' })
    host.querySelectorAll('[data-auck]').forEach(r => r.checked = !!V.audio[r.dataset.auck])
    { const ce = V.cropEdit, pc = V.clips[Math.max(0, at(V.t).i)]   
      host.querySelectorAll('[data-cropar]').forEach(b => b.classList.toggle('on', !!ce && ce.ar === b.dataset.cropar))
      host.querySelectorAll('[data-lock]').forEach(b => b.classList.toggle('on', b.dataset.lock === (V.frame || '')))
      const act = host.querySelector('.ve-crop-act'); if (act) act.hidden = !ce
      const st = host.querySelector('.ve-crop-t'); if (st) st.textContent = ce ? '· box open — play to check it' : (pc && pc.crop ? '· this piece is cropped' : '') }
    if (V.cut && !(V.cut < V.clips.length)) V.cut = null
    const curTr = (V.cut && V.clips[V.cut].tin) || V.trans
    host.querySelectorAll('[data-tr]').forEach(b => b.classList.toggle('on', b.dataset.tr === curTr.kind))
    host.querySelectorAll('[data-trd]').forEach(b => b.classList.toggle('on', +b.dataset.trd === curTr.dur))
    { const nm = host.querySelector('.ve-cutname'); if (nm) nm.textContent = V.cut ? `cut ${V.cut} · ${V.clips[V.cut - 1].name.replace(/\.[^.]+$/, '')} → ${V.clips[V.cut].name.replace(/\.[^.]+$/, '')}` : (V.clips.length > 1 ? 'every cut' : 'one piece — no cuts yet') }
    { const pv = host.querySelector('[data-cut="preview"]'); if (pv) pv.disabled = !V.cut }
    host.querySelectorAll('[data-vf]').forEach(r => { r.value = V.vfade[r.dataset.vf]; const o = host.querySelector(`[data-vfv="${r.dataset.vf}"]`); if (o) o.textContent = V.vfade[r.dataset.vf] + ' s' })
    const c = V.clips[V.sel]
    const pe = $q('.ve-piece'); if (pe) pe.textContent = c ? '· ' + (V.sel + 1) + ' of ' + V.clips.length + ' · ' + fmtT(pieceLen(c)) : ''
    host.querySelectorAll('[data-speed]').forEach(b => b.classList.toggle('on', V.span === 'clip' && !!chosenClip() && +b.dataset.speed === (chosenClip().speed || 1)))
    paintTone()
    const se = $q('.ve-sel'); if (se) se.textContent = V.range ? '· ' + fmtT(V.range.a) + ' → ' + fmtT(V.range.b) + ' (' + fmtT(V.range.b - V.range.a) + ')' : ''
    const mk = $q('.ve-marks')
    if (mk) { mk.innerHTML = ''; V.marks.forEach((m, i) => {
      const r = document.createElement('div'); r.className = 've-mark'
      const n = document.createElement('input'); n.value = m.name; n.onchange = () => { m.name = n.value.trim() || m.name; pushUndo() }
      const pl = document.createElement('button'); pl.className = 'ed-xbtn'; pl.textContent = '▶︎'; pl.title = fmtT(m.a) + ' → ' + fmtT(m.b); pl.onclick = () => { V.range = { a: m.a, b: m.b }; seek(m.a); play(); paintAll() }
      const x = document.createElement('button'); x.className = 'ed-xbtn'; x.textContent = '✕'; x.onclick = () => { V.marks.splice(i, 1); pushUndo(); paintAll() }
      r.append(n, pl, x); mk.appendChild(r) }) }
  }
  function paintAll() { paintPanels(); paintTracks(); paintMask(); paintClock(); paintTimeline(); paintPlay(); drawFrame() }

  
  
  
  
  const LIBDIR = k => (typeof HOME !== 'undefined' && HOME) ? (k === 'sounds' ? HOME.sounds : (HOME.moves || HOME.generated)) : null   
  const base = kind => { const c = V.clips[0], stem = c ? c.name.replace(/\.[^.]+$/, '') : 'edit', dir = LIBDIR(kind === 'audio' ? 'sounds' : 'video'); return dir ? dir + '/' + stem : (c ? c.path.replace(/\.[^.\/]+$/, '') : '') }
  function req(o) {
    const pieces = (o.range ? piecesIn(o.range.a, o.range.b) : V.clips).map(c => ({ path: c.path, in: c.in, out: c.out, speed: c.speed, volume: c.volume, mute: c.mute, gain: c.gain, comp: c.comp, eq: c.eq, sound: c.sound, cam: c.cam, alpha: c.alpha, smooth: c.smooth, tin: c.tin || null, crop: c.crop || null, cube: (o.kind || V.kind) === 'video' ? cubeOf(c.look) : '' }))   
    const kind = o.kind || V.kind
    const a0 = o.range ? o.range.a : 0, a1 = o.range ? o.range.b : 1e9
    const lanes = (V.lanes || []).map(l => ({ kind: l.kind, role: l.role, duck: !!l.duck, volume: l.volume, gain: l.gain, comp: l.comp, eq: l.eq, mute: l.kind === 'audio' ? !laneHeard(l) : !!l.mute,
      clips: l.clips.map(c => { const s0 = Math.max(c.at, a0), s1 = Math.min(c.at + laneLen(c), a1); if (s1 - s0 < 0.02) return null
        return { path: c.path, at: s0 - a0, in: c.in + (s0 - c.at) * (c.speed || 1), out: c.in + (s1 - c.at) * (c.speed || 1), speed: c.speed, volume: c.volume, opacity: c.opacity, blend: c.blend, x: c.x, y: c.y, scale: c.scale, alpha: c.alpha, cube: cubeOf(c.look) } }).filter(Boolean),
      cube: cubeOf(l.look) }))
      .filter(l => l.clips.length)
    if (anySolo()) pieces.forEach(p => p.mute = true)   
    const spanLooks = []; if (!o.range) { V.clips.forEach((c, i) => { if (c.allLook && lutFor(c.allLook)) spanLooks.push({ a: startOf(i), b: startOf(i) + pieceLen(c), cube: cubeOf(c.allLook) }) })
      V.lanes.forEach(l => l.clips.forEach(c => { if (c.allLook && lutFor(c.allLook)) spanLooks.push({ a: c.at, b: c.at + laneLen(c), cube: cubeOf(c.allLook) }) })) }
    const mt = V.mainT || {}
    return { span_looks: spanLooks, main_cube: cubeOf(mt.look), main_tone: { gain: mt.gain, comp: mt.comp, eq: mt.eq, volume: mt.mute ? 0 : (mt.volume ?? 1) }, lanes, pieces, kind, fmt: kind === 'audio' ? (o.fmt || V.fmt || 'm4a') : 'mp4', trans: V.trans, cube: kind === 'video' ? cube() : '', audio: V.audio,
             vfade_in: V.vfade.in, vfade_out: V.vfade.out, out: o.out, unique: !!o.unique, frame: V.frame || '' }
  }
  async function runExport(body) {
    stop(); say('saving…')
    let r; try { r = await postJ('/media/export', body) } catch (e) { r = { error: '' + e } }
    if (!r || r.error) { say('✗ ' + ((r && r.error) || 'no answer')); return null }
    for (;;) {
      await new Promise(res => setTimeout(res, 600))
      let s; try { s = await getJ('/media/status') } catch (e) { continue }
      say('saving… ' + (s.pct || 0) + '%')
      if (!s.running) { if (s.out) { say('✓ saved ' + s.out.split('/').pop()); if (window.MIRAI_REFRESH) try { window.MIRAI_REFRESH() } catch (e) {} return s.out } say('✗ ' + (s.error || 'not saved')); return null }
    }
  }
  
  
  async function previewCut() {
    if (!V || !V.cut) return
    const sayc = t => { const e = host.querySelector('.ve-cutsay'); if (e) e.textContent = t }
    const tr = V.clips[V.cut].tin || V.trans, c0 = startOf(V.cut), pad = (tr.kind === 'none' ? 0 : (tr.dur || 0.5)) + 1.5
    const dir = (typeof HOME !== 'undefined' && HOME && HOME.base) ? HOME.base + '/previews' : null
    if (!dir) { sayc('no library yet'); return }
    sayc('rendering…')
    let r; try { r = await postJ('/media/export', req({ range: { a: Math.max(0, c0 - pad), b: Math.min(total(), c0 + pad) }, kind: 'video', out: dir + '/cut-preview.mp4' })) } catch (e) { r = { error: '' + e } }
    if (!r || r.error) { sayc('✗ ' + ((r && r.error) || 'no answer')); return }
    for (;;) {
      await new Promise(res => setTimeout(res, 400))
      let s; try { s = await getJ('/media/status') } catch (e) { continue }
      sayc('rendering… ' + (s.pct || 0) + '%')
      if (!s.running) {
        if (!s.out) { sayc('✗ ' + (s.error || 'not made')); return }
        const v = host.querySelector('.ve-cutvid'); v.hidden = false
        v.src = (window.__TAURI__ && window.__TAURI__.core.convertFileSrc ? window.__TAURI__.core.convertFileSrc(s.out) : s.out) + '?' + Date.now()
        sayc('ready — ▶ in the player'); return
      }
    }
  }
  async function exportEdit(o) {
    if (!V || !V.clips.length) return
    const kind = o.kind || V.kind, ext = kind === 'audio' ? (V.fmt || 'm4a') : 'mp4'
    const out = o.out || (base(kind) + '-' + (o.tag || 'edit') + '.' + ext)
    const done = await runExport(req({ ...o, out, kind }))
    if (done && kind === 'audio') paintSounds()
    if (done && kind === 'audio' && window.LEO_SET_SOUND) {   
      const st = $q('.ve-status'), b = document.createElement('button'); b.className = 'ed-act'; b.textContent = '♪ → Local'; b.title = 'load this sound in the Local tab (video · Seed · RAM · sound)'   
      b.onclick = () => { window.LEO_SET_SOUND(done); b.textContent = '♪ in the Local tab ✓' }; st.append(' ', b)   
    }
    return done
  }
  async function saveAs(range, want) {   
    if (!invoke) return
    const ext = (want || V.kind) === 'audio' ? (V.fmt || 'm4a') : 'mp4'
    let dest; try { dest = await invoke('save_as', { defaultName: (V.clips[0] ? V.clips[0].name.replace(/\.[^.]+$/, '') : 'edit') + '-edit.' + ext }) } catch (e) { return }
    if (!dest) return
    const kind = want === 'audio' || /\.(m4a|wav|mp3|flac)$/i.test(dest) ? 'audio' : V.kind
    if (kind === 'audio') { const x = dest.split('.').pop().toLowerCase(); if (['m4a', 'wav', 'mp3', 'flac'].includes(x)) V.fmt = x }   
    exportEdit({ out: dest, kind, range: range || undefined })
  }
  async function saveEach() {
    if (!V.marks.length) { say('mark a section first (select a stretch · ＋ mark section)'); return }
    let n = 0
    for (const m of V.marks) { const safe = (m.name || 'section').replace(/[^\w .-]+/g, '_').trim() || 'section'
      const ok = await exportEdit({ kind: 'audio', range: m, out: base('audio') + '-' + safe + '.' + (V.fmt || 'm4a'), unique: true }); if (ok) n++ }
    say('✓ saved ' + n + ' of ' + V.marks.length + ' sections in the sounds album'); paintSounds()
  }

  
  let OPENREC = null
  
  
  
  async function recordNew(btn, then) {
    const idle = btn.dataset.idle || '● record a sound'
    if (OPENREC) { const r = OPENREC; OPENREC = null; clearInterval(r.tick); btn.textContent = idle; btn.classList.remove('live')
      try { r.proc && r.proc.disconnect(); r.stream && r.stream.getTracks().forEach(t => t.stop()); await r.ctx.close() } catch (e) {}
      
      if (!r.n) return; const path = await saveWav(r, recPath()); if (path) { if (typeof then === 'function') then(path); else open([path]) } return }
    const AC = window.AudioContext || window.webkitAudioContext, ctx = new AC(), resumed = ctx.resume ? ctx.resume().catch(() => {}) : null
    const r = { ctx, chunks: [], rate: ctx.sampleRate, n: 0, t1: Date.now() }; OPENREC = r; btn.classList.add('live')
    r.tick = setInterval(() => { btn.textContent = '■ stop · ' + fmtT((Date.now() - r.t1) / 1000) }, 200)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); await resumed
      r.stream = stream; const src = ctx.createMediaStreamSource(stream), proc = ctx.createScriptProcessor(4096, 1, 1); r.proc = proc
      proc.onaudioprocess = e => { const d = new Float32Array(e.inputBuffer.getChannelData(0)); r.chunks.push(d); r.n += d.length }
      src.connect(proc); proc.connect(ctx.destination)
    } catch (e) { OPENREC = null; clearInterval(r.tick); btn.textContent = idle; btn.classList.remove('live'); alert('mic: ' + (e.message || e)) }
  }
  
  window.MIRAI_VEDIT = { open, pickAndOpen, reopenLast, recordNew, isMedia: p => VIDEO_EXT.test(p) || AUDIO_EXT.test(p), hasSession: () => { try { return !!localStorage.getItem(SESSION) } catch (e) { return false } },
    current: () => V && V.clips && V.clips.length ? { path: (V.clips[V.sel] || V.clips[0]).path, paths: V.clips.map(c => c.path), range: V.range || null, t: V.t } : null }
})()
