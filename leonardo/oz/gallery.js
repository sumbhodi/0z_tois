



window.MIRAI_GALLERY = (function () {
  const invoke = window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke
  const DKEY = 'mirai_dir'
  let HOME = null, host = null
  let cur = '', folders = [], images = []   
  let gen = 0, io = null, sentIO = null      
  let idx = 0                                
  let slideT = null, playing = false, delArmT = null, posterZoom = 1, panX = 0, panY = 0
  let slideUnit = localStorage.getItem('mirai_slide_unit') || 's', slideVal = parseFloat(localStorage.getItem('mirai_slide_val') || '5'), slideKB = localStorage.getItem('mirai_slide_kb') !== '0', slideRAF = 0
  let selected = new Set(), dragging = [], activeIdx = -1, lassoBase = null, lassoStartPt = null, selTrashT = null, follower = null

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  
  const fileSrc = window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.convertFileSrc
  const showURL = im => (im && im.path && fileSrc) ? fileSrc(im.path) : null
  const isVideo = n => /\.(mp4|mov|webm)$/i.test(String(n || ''))   
  const isSound = n => /\.(wav|mp3|m4a|aac|flac|ogg|aif|aiff|caf)$/i.test(String(n || ''))   
  
  
  function vidPrefs(v) {
    try { v.muted = localStorage.getItem('leo_vid_muted') === '1'; const sv = parseFloat(localStorage.getItem('leo_vid_vol')); if (!isNaN(sv)) v.volume = sv } catch (_) {}
    v.addEventListener('volumechange', () => { try { localStorage.setItem('leo_vid_muted', v.muted ? '1' : '0'); localStorage.setItem('leo_vid_vol', String(v.volume)) } catch (_) {} })
  }
  const join = (dir, name) => dir.replace(/\/+$/, '') + '/' + name
  
  
  
  
  
  
  const ccURL = p => window.LEO_AT.assistant + '/media/captions?path=' + encodeURIComponent(p)
  function ccMark(b, on) { if (!b) return; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.classList.toggle('alb-act-on', on); b.textContent = 'CC' }
  function ccOff(pl) {
    pl.querySelectorAll('track').forEach(t => { if (t.track) t.track.mode = 'disabled'; t.remove() })
    const box = pl.parentNode && pl.parentNode.querySelector('.alb-cc-line'); if (box) box.remove()
  }
  async function ccOn(pl, im, make, btn) {   
    if (!im || !im.path || !window.LEO_AT) return { error: 'this clip is not on disk' }
    let c; try { c = await (await fetch(ccURL(im.path))).json() } catch (_) { return { error: 'Leonardo\'s server is not answering' } }
    if (c && c.none && make && window.LEO_WORDS) {
      if (btn) btn.textContent = 'CC hearing…'
      const r = await window.LEO_WORDS(im.path, ''); if (!r || !r.ok) return r || { error: 'no words came back' }
      try { c = await (await fetch(ccURL(im.path))).json() } catch (_) { return { error: 'Leonardo\'s server is not answering' } }
    }
    if (!c || !c.ok) return { error: c && c.none ? 'no words for this clip yet' : (c && c.error) || 'no captions' }
    if (!pl.isConnected) return { ok: true }   
    ccOff(pl)
    const t = document.createElement('track'); t.kind = 'captions'; t.srclang = 'en'; t.label = 'words'
    t.src = URL.createObjectURL(new Blob([c.vtt], { type: 'text/vtt' }))
    pl.appendChild(t)
    const sound = pl.tagName === 'AUDIO'
    const go = () => { t.track.mode = sound ? 'hidden' : 'showing' }
    go(); t.addEventListener('load', go)
    if (sound) {
      const box = document.createElement('div'); box.className = 'alb-cc-line'; box.setAttribute('aria-live', 'off'); box.setAttribute('aria-label', 'captions')
      pl.after(box)
      t.track.addEventListener('cuechange', () => { const q = t.track.activeCues; box.textContent = q && q.length ? [...q].map(x => x.text).join(' ') : '' })
    }
    ccMark(btn || document.querySelector('.alb-loupe [data-a="cc"]'), true)
    return { ok: true }
  }
  function ccAuto(pl, im) {   
    let on = false; try { on = localStorage.getItem('leo_cc') === '1' } catch (_) {}
    if (on && im && im.path) ccOn(pl, im, false, pl.closest('.alb-loupe') ? null : document.createElement('i'))
  }

  function mount(h, home) {
    HOME = home; host = h
    host.innerHTML = `
      <div class="bar">
        <button class="browse" id="g-browse">browse a folder…</button>
        <button class="up" id="g-up" hidden>‹ up</button>
        <button class="up-trash" id="g-trash" title="drag here (or select + Delete) to move to Trash"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/></svg></button>
        <span class="gal-homes">
          
          <button class="gal-home" data-h="generated" title="everything made here">generated</button>
          <button class="gal-home" data-h="stills" title="generated/stills">stills</button><button class="gal-home" data-h="moves" title="generated/moves">moves</button><button class="gal-home" data-h="sounds" title="generated/sounds">sounds</button>
          <button class="gal-home" data-h="picked" title="copies of files opened from disk to edit">picked</button>
        </span>
        <div class="gal-sel" id="g-sel" hidden></div>
        <div class="gal-crumb" id="g-crumb"></div>
        <span class="status" id="g-count"></span>
        <button class="gal-clean" id="g-clean" title="clear the thumbnail cache — rebuilds on next view">🧹</button>
      </div>
      <div class="grid" id="g-grid"></div>`
    host.querySelector('#g-browse').onclick = browse
    host.querySelectorAll('.gal-home').forEach(b => b.onclick = () => openDir(HOME[b.dataset.h]))   
    host.querySelector('#g-grid').addEventListener('mousedown', lassoDown)
    makeDrop(host.querySelector('#g-up'), () => cur.slice(0, cur.lastIndexOf('/')) || '/', 'move')   
    const gtrash = host.querySelector('#g-trash')
    makeDrop(gtrash, null, 'trash')                          
    gtrash.onclick = () => trashClick(gtrash)
    const gclean = host.querySelector('#g-clean')
    gclean.onclick = async () => {
      if (!invoke) return
      const old = gclean.textContent
      try { await invoke('clear_thumb_cache'); thumbCache.clear(); gclean.textContent = '✓'; setTimeout(() => { gclean.textContent = old }, 1200); refresh() }
      catch (_) { gclean.textContent = '⚠'; setTimeout(() => { gclean.textContent = old }, 1500) }
    }
    document.addEventListener('keydown', galKeys)
    let last = localStorage.getItem(DKEY)
    if (last && last.indexOf('/Pictures/MirAIgen') !== -1) last = null   
    openDir(last || HOME.gallery)
  }

  async function browse() {
    try { const p = await invoke('pick_folder'); if (p) openDir(p) } catch (e) { alert('browse failed: ' + e) }
  }

  async function openDir(path) {
    showSkeleton()   
    let listing
    try { listing = await invoke('list_dir', { path }) }
    catch (e) { if (HOME && path !== HOME.gallery) return openDir(HOME.gallery); host.querySelector('#g-count').textContent = 'cannot read: ' + e; return }
    cur = path; try { localStorage.setItem(DKEY, path) } catch (_) {}
    folders = listing.folders
    images = listing.images.map(im => ({ name: im.name, path: im.path }))
    idx = 0; selected.clear(); activeIdx = -1
    paintCrumb(); paintGrid()
  }
  function refresh() { if (cur) openDir(cur) }

  function paintCrumb() {
    const cr = host.querySelector('#g-crumb'), up = host.querySelector('#g-up')
    up.hidden = (cur === '/')
    up.onclick = () => openDir(cur.slice(0, cur.lastIndexOf('/')) || '/')
    const parts = cur.split('/').filter(Boolean)
    let acc = ''
    const segs = ['<button class="gal-seg" data-p="/">/</button>']
    parts.forEach((p, i) => { acc += '/' + p; segs.push(`<span class="gal-sep">›</span><button class="gal-seg${i === parts.length - 1 ? ' on' : ''}" data-p="${esc(acc)}">${esc(p)}</button>`) })
    cr.innerHTML = segs.join('')
    cr.querySelectorAll('.gal-seg').forEach(b => { b.onclick = () => openDir(b.dataset.p); makeDrop(b, () => b.dataset.p, 'move') })   
    host.querySelector('#g-count').textContent = folders.length + ' folders · ' + images.length + ' photos'
  }

  
  
  function showSkeleton() {
    const grid = host.querySelector('#g-grid'); if (!grid) return
    grid.innerHTML = ''
    const frag = document.createDocumentFragment()
    for (let i = 0; i < 24; i++) { const s = document.createElement('div'); s.className = 'thumb gtile'; frag.appendChild(s) }
    grid.appendChild(frag)
  }
  function paintGrid() {
    const grid = host.querySelector('#g-grid'); grid.innerHTML = ''
    if (io) { io.disconnect(); io = null }
    if (sentIO) { sentIO.disconnect(); sentIO = null }
    const myGen = ++gen
    if (!folders.length && !images.length) { grid.innerHTML = '<div class="empty">empty folder — <b>browse a folder…</b> to open photos from anywhere on your disk</div>'; return }
    io = new IntersectionObserver(ents => { for (const e of ents) if (e.isIntersecting) { io.unobserve(e.target); e.target._load && e.target._load() } }, { root: grid, rootMargin: '120px' })

    
    
    const items = folders.map(name => ({ folder: name })).concat(images.map((im, i) => ({ im, i })))
    const mkFolder = name => {
      const fp = join(cur, name)
      const el = document.createElement('button'); el.className = 'alb-stack gtile'; el.title = name; el.dataset.path = fp
      el.innerHTML = `<div class="alb-stack-c alb-stack-c3"></div><div class="alb-stack-c alb-stack-c2"></div><div class="alb-stack-c alb-stack-c1 alb-stack-blank"></div><div class="alb-stack-name">${esc(name)}</div>`
      el.onclick = e => tileClick(e, fp, () => openDir(fp))
      el.draggable = true; el.addEventListener('dragstart', dragStart); el.addEventListener('dragend', dragEnd)
      makeDrop(el, () => fp, 'move')   
      el._load = () => loadThumb(() => fillStack(el, fp, myGen))   
      return el
    }
    const mkImage = (im, i) => {
      const el = document.createElement('div'); el.className = 'thumb gtile'; el.title = im.name; el.dataset.path = im.path
      el.onclick = e => tileClick(e, im.path, () => openLoupe(i))
      el.draggable = true; el.addEventListener('dragstart', dragStart); el.addEventListener('dragend', dragEnd)
      
      
      
      if (isSound(im.name)) {
        el.classList.add('gsnd'); el.setAttribute('role', 'button'); el.setAttribute('aria-label', 'sound: ' + im.name)
        el.innerHTML = `<div class="gsnd-face" aria-hidden="true">🎵</div><div class="gsnd-name">${esc(im.name)}</div>`
        el._load = () => {}
        return el
      }
      if (isVideo(im.name)) {
        el.classList.add('gvid')
        el._load = () => loadThumb(() => thumbURL(im.path)).then(url => { if (!el.isConnected) return
          if (url) { const g = document.createElement('img'); g.src = url; g.alt = im.name; el.appendChild(g) }
          const b = document.createElement('div'); b.className = 'gvid-badge'; b.textContent = '▶'; el.appendChild(b) })   
        return el
      }
      el._load = () => loadThumb(() => thumbURL(im.path)).then(url => { if (url && el.isConnected) { const g = document.createElement('img'); g.src = url; g.alt = im.name; el.appendChild(g) } })
      return el
    }
    let n = 0
    const BATCH = 20   
    function renderBatch() {
      const s0 = grid.querySelector('.gal-sentinel'); if (s0) s0.remove()
      const end = Math.min(n + BATCH, items.length)
      for (; n < end; n++) { const it = items[n], el = it.folder != null ? mkFolder(it.folder) : mkImage(it.im, it.i); grid.appendChild(el); io.observe(el) }
      if (n < items.length) { const s = document.createElement('div'); s.className = 'gal-sentinel'; grid.appendChild(s); sentIO.observe(s) }
      paintSel()   
    }
    sentIO = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) renderBatch() }, { root: grid, rootMargin: '600px' })
    renderBatch()
  }

  
  function tileClick(e, path, open) {
    if (e.metaKey || e.ctrlKey) { e.preventDefault(); toggleSel(path); activeIdx = tileIndex(path) }
    else { clearSel(); open() }
  }
  function tileIndex(path) { return [...host.querySelectorAll('.gtile')].findIndex(x => x.dataset.path === path) }
  function toggleSel(path) { selected.has(path) ? selected.delete(path) : selected.add(path); paintSel() }
  function clearSel() { selected.clear(); paintSel() }
  function selectAll() { host.querySelectorAll('.gtile').forEach(t => selected.add(t.dataset.path)); paintSel() }

  function paintSel() {
    host.querySelectorAll('.gtile').forEach(t => t.classList.toggle('sel', selected.has(t.dataset.path)))
    const bar = host.querySelector('#g-sel'); if (!bar) return
    if (!selected.size) { bar.hidden = true; bar.innerHTML = ''; return }
    bar.hidden = false
    bar.innerHTML = `<span class="gal-seln">${selected.size} selected</span>
      <button class="gal-sbtn" data-s="move">move to…</button>
      <button class="gal-sbtn" data-s="copy">copy to…</button>
      ${window.LEO_LAND ? '<button class="gal-sbtn" data-s="still" title="each one into the strip, in gallery order; the last stays on the stage">add to strip</button>' : ''}
      <button class="gal-sbtn gal-strash" data-s="trash">trash</button>
      <button class="gal-sbtn" data-s="clear">clear</button>`
    bar.querySelector('[data-s=move]').onclick = () => moveViaPicker([...selected])
    bar.querySelector('[data-s=copy]').onclick = () => copyViaPicker([...selected])
    const sb = bar.querySelector('[data-s=still]'); if (sb) sb.onclick = () => toStill([...selected])
    const tb = bar.querySelector('[data-s=trash]'); tb.onclick = () => armTrashSel(tb)
    bar.querySelector('[data-s=clear]').onclick = clearSel
    makeDrop(bar.querySelector('[data-s=move]'), null, 'move-picker')   
    makeDrop(bar.querySelector('[data-s=copy]'), null, 'copy-picker')
    makeDrop(tb, null, 'trash')
  }

  
  
  
  async function landOne(im) {
    if (isVideo(im.name)) {
      if (!window.LEO_LAND_VIDEO) return false
      const src = im.url || showURL(im) || await readURL(im); if (!src) return false
      const startOf = s => String(s).replace(/\.(mp4|mov|webm)$/i, '-start.png')
      const poster = im.url ? (im.url.startsWith('data:') ? null : startOf(im.url)) : (im.path ? (await thumbURL(startOf(im.path)) || await thumbURL(im.path)) : null)
      window.LEO_LAND_VIDEO(src, im.name, poster, im.path || null); return true
    }
    const url = await readURL(im); if (!url) return false
    window.LEO_LAND(url, null, null, im.path || null); return true
  }
  async function toStill(paths) {
    const want = new Set(paths)   
    const order = [...host.querySelectorAll('.gtile')].map(t => t.dataset.path).filter(p => want.has(p))
    const list = order.map(p => images.find(im => im.path === p) || { name: p.split('/').pop(), path: p })
    let n = 0; for (const im of list) { if (await landOne(im)) n++ }
    toast(n ? `${n} onto the strip` + (n < list.length ? ` · ${list.length - n} could not be read` : '') : 'could not read them')   
    if (n) clearSel()
  }

  function dragStart(e) {
    const path = e.currentTarget.dataset.path
    dragging = (selected.has(path) && selected.size) ? [...selected] : [path]
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move'
      try { e.dataTransfer.setData('text/plain', dragging.join('\n')) } catch (_) {}
      if (dragging.length > 1) {
        
        
        try { const t = document.createElement('canvas'); t.width = t.height = 1; e.dataTransfer.setDragImage(t, 0, 0) } catch (_) {}
        follower = document.createElement('div'); follower.className = 'gal-drag-ghost'; follower.textContent = dragging.length
        follower.style.left = (e.clientX + 12) + 'px'; follower.style.top = (e.clientY + 10) + 'px'
        document.body.appendChild(follower)
        document.addEventListener('drag', moveFollower)
      }
    }
    host.querySelectorAll('.gtile').forEach(t => { if (dragging.includes(t.dataset.path)) t.classList.add('alb-dragging') })
  }
  function dragEnd() {
    dragging = []
    host.querySelectorAll('.alb-dragging').forEach(n => n.classList.remove('alb-dragging'))
    host.querySelectorAll('.alb-drop').forEach(n => n.classList.remove('alb-drop'))
    document.removeEventListener('drag', moveFollower)
    if (follower) { follower.remove(); follower = null }
  }
  function moveFollower(e) { if (follower && (e.clientX || e.clientY)) { follower.style.left = (e.clientX + 12) + 'px'; follower.style.top = (e.clientY + 10) + 'px' } }

  function makeDrop(el, destFn, kind) {
    if (!el) return
    el.addEventListener('dragover', e => { if (!dragging.length) return; e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'; el.classList.add('alb-drop') })
    el.addEventListener('dragleave', () => el.classList.remove('alb-drop'))
    el.addEventListener('drop', e => { e.preventDefault(); el.classList.remove('alb-drop'); const d = dragging.slice(); dragging = []; if (!d.length) return; if (kind === 'trash') trashPaths(d); else if (kind === 'move-picker') moveViaPicker(d); else if (kind === 'copy-picker') copyViaPicker(d); else movePaths(d, destFn()) })
  }

  async function movePaths(paths, destDir) {
    if (!destDir) return
    let n = 0
    for (const p of paths) { try { await invoke('move_into', { src: p, destDir }); n++ } catch (e) { console.warn('move', p, e) } }
    clearSel(); toast(n + (n === 1 ? ' item moved' : ' items moved')); refresh()
  }
  async function moveViaPicker(paths) {
    let dir; try { dir = await invoke('pick_folder') } catch (e) { return alert('pick failed: ' + e) }
    if (dir) movePaths(paths, dir)
  }
  async function copyViaPicker(paths) {
    let dir; try { dir = await invoke('pick_folder') } catch (e) { return alert('pick failed: ' + e) }
    if (!dir) return
    let n = 0
    for (const p of paths) { try { await invoke('copy_into', { src: p, destDir: dir }); n++ } catch (e) { console.warn('copy', p, e) } }
    toast(n + (n === 1 ? ' item copied' : ' items copied'))
    if (dir === cur) refresh()   
  }
  
  function trashClick(btn) {
    if (!selected.size) { toast('drag photos onto the trash — or select some first'); return }
    if (!btn.classList.contains('armed')) { btn.classList.add('armed'); clearTimeout(selTrashT); selTrashT = setTimeout(() => btn.classList.remove('armed'), 2600); return }
    clearTimeout(selTrashT); btn.classList.remove('armed'); trashPaths([...selected])
  }
  function armTrashSel(btn) {
    if (!btn.classList.contains('armed')) { btn.classList.add('armed'); btn.textContent = 'trash ' + selected.size + '?'; clearTimeout(selTrashT); selTrashT = setTimeout(() => { btn.classList.remove('armed'); btn.textContent = 'trash' }, 2600); return }
    clearTimeout(selTrashT); trashPaths([...selected])
  }
  async function trashPaths(paths) {
    let n = 0
    for (const p of paths) { try { await invoke('trash_file', { path: p }); n++ } catch (e) { console.warn('trash', p, e) } }
    clearSel(); toast(n + ' moved to Trash'); refresh()
  }

  
  function lassoDown(e) {
    const grid = host.querySelector('#g-grid')
    if (e.target !== grid) return            
    e.preventDefault()
    lassoBase = (e.metaKey || e.ctrlKey) ? new Set(selected) : new Set()
    const r = grid.getBoundingClientRect()
    lassoStartPt = { x: e.clientX - r.left + grid.scrollLeft, y: e.clientY - r.top + grid.scrollTop }
    if (!grid.querySelector('.gal-lasso')) { const b = document.createElement('div'); b.className = 'gal-lasso'; grid.appendChild(b) }
    window.addEventListener('mousemove', lassoMove); window.addEventListener('mouseup', lassoUp)
  }
  function lassoMove(e) {
    const grid = host.querySelector('#g-grid'), box = grid.querySelector('.gal-lasso'); if (!box) return
    const r = grid.getBoundingClientRect()
    const cx = e.clientX - r.left + grid.scrollLeft, cy = e.clientY - r.top + grid.scrollTop
    const x = Math.min(cx, lassoStartPt.x), y = Math.min(cy, lassoStartPt.y), w = Math.abs(cx - lassoStartPt.x), h = Math.abs(cy - lassoStartPt.y)
    box.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`
    selected = new Set(lassoBase)
    grid.querySelectorAll('.gtile').forEach(t => { const il = t.offsetLeft, it = t.offsetTop; if (!(il > x + w || il + t.offsetWidth < x || it > y + h || it + t.offsetHeight < y)) selected.add(t.dataset.path) })
    paintSel()
  }
  function lassoUp() {
    window.removeEventListener('mousemove', lassoMove); window.removeEventListener('mouseup', lassoUp)
    const box = host.querySelector('.gal-lasso'); if (box) box.remove()
  }

  
  function galKeys(e) {
    if (document.querySelector('.alb-loupe')) return
    if (!document.querySelector('.pane[data-pane=gallery].on')) return
    if ((e.key === 'Delete' || e.key === 'Backspace') && selected.size && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); trashPaths([...selected]); return }
    if (!(e.metaKey || e.ctrlKey)) return
    if (e.key === 'a' || e.key === 'A') { e.preventDefault(); selectAll(); return }
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    const tiles = [...host.querySelectorAll('.gtile')]; if (!tiles.length) return
    if (activeIdx < 0) activeIdx = 0
    const cols = gridCols(tiles)
    let ni = activeIdx + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' ? cols : -cols)
    activeIdx = Math.max(0, Math.min(tiles.length - 1, ni))
    selected.add(tiles[activeIdx].dataset.path); paintSel(); try { tiles[activeIdx].scrollIntoView({ block: 'nearest' }) } catch (_) {}
  }
  function gridCols(tiles) { const t0 = tiles[0].offsetTop; let c = 0; for (const t of tiles) { if (t.offsetTop === t0) c++; else break } return Math.max(1, c) }

  
  async function readURL(im) {
    if (im && !im.path && im.url) {   
      try { const b = await (await fetch(im.url, { cache: 'no-store' })).blob(); return await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(null); r.readAsDataURL(b) }) } catch (_) { return null }
    }
    try { return await invoke('read_b64', { path: im.path }) } catch (_) { return null }
  }
  
  function pngText(dataURL, key) {
    try {
      const bin = atob((dataURL.split(',')[1] || '')); const n = bin.length; let p = 8   
      while (p + 12 <= n) {
        const clen = (bin.charCodeAt(p) << 24) | (bin.charCodeAt(p + 1) << 16) | (bin.charCodeAt(p + 2) << 8) | bin.charCodeAt(p + 3)
        const type = bin.substr(p + 4, 4)
        if (type === 'tEXt') { const d = bin.substr(p + 8, clen), z = d.indexOf('\0'); if (z >= 0 && d.substr(0, z) === key) return d.substr(z + 1) }
        if (type === 'IEND') break
        p += 12 + clen
      }
    } catch (_) {}
    return null
  }
  window.MIRAI_PNG_TEXT = pngText   
  
  
  const THUMB_CONC = Math.max(3, Math.min(12, (navigator.hardwareConcurrency || 4) - 2))
  let _tInflight = 0; const _tQueue = []
  function loadThumb(fn) { return new Promise(res => { _tQueue.push([fn, res]); _tPump() }) }
  function _tPump() {
    while (_tInflight < THUMB_CONC && _tQueue.length) {
      const [fn, res] = _tQueue.shift(); _tInflight++
      Promise.resolve().then(fn).then(v => { _tInflight--; res(v); _tPump() }, () => { _tInflight--; res(null); _tPump() })
    }
  }
  
  
  const thumbCache = new Map()
  async function thumbURL(path) {
    if (thumbCache.has(path)) return thumbCache.get(path)
    let url
    try { url = fileSrc ? fileSrc(await invoke('thumb_path', { path, size: 320 })) : await invoke('read_thumbnail', { path, size: 320 }) }   
    catch (_) { return null }   
    thumbCache.set(path, url)
    if (thumbCache.size > 400) thumbCache.delete(thumbCache.keys().next().value)                
    return url
  }
  async function fillStack(el, folderPath, myGen) {
    const done = () => { const c1 = el.querySelector('.alb-stack-c1'); if (c1) { c1.classList.remove('alb-stack-blank'); c1.classList.add('alb-stack-empty') } }   
    let l; try { l = await invoke('list_dir', { path: folderPath }) } catch (_) { return done() }
    if (gen !== myGen || !el.isConnected) return
    const nm = el.querySelector('.alb-stack-name'); if (nm && l.images.length) nm.textContent = folderPath.split('/').pop() + ' · ' + l.images.length
    if (!l.images.length) return done()
    let url = await thumbURL(l.images[0].path)
    if (gen !== myGen || !el.isConnected) return
    if (!url) return done()
    const c1 = el.querySelector('.alb-stack-c1'); c1.classList.remove('alb-stack-blank')
    const img = document.createElement('img'); img.src = url; img.alt = ''; c1.appendChild(img)
  }

  
  
  
  
  
  
  
  let viewSaved = null, viewOpts = null
  function view(list, i, opts) {
    if (!list || !list.length) return
    if (!viewSaved) viewSaved = { images, idx }
    images = list.map(im => ({ name: im.name || '', path: im.path || null, url: im.url || null })); viewOpts = opts || {}
    openLoupe(Math.max(0, Math.min(list.length - 1, i || 0)))
    if (viewOpts.full) openPoster()   
  }
  function openLoupe(i) {
    idx = i
    let lp = document.querySelector('.alb-loupe')
    if (!lp) {
      lp = document.createElement('div'); lp.className = 'alb-loupe'
      
      
      const remixBtn = window.MIRAI_REMIX ? '<button class="alb-act" data-a="remix" title="load this image\'s recipe — tweak from its seed">⧉ remix</button>' : ''
      
      
      
      const stageBtn = window.LEO_LAND ? '<button class="alb-act" data-a="stage" title="put this picture on the stage">→ stage</button><button class="alb-act" data-a="video" title="make a video from this picture — it lands on the stage and the 🎬 row opens">🎬 video</button>' : ''   
      lp.innerHTML = `
        <button class="alb-x" title="close (Esc)">✕</button>
        <button class="alb-nav alb-nav-l" title="previous (←)">‹</button>
        <button class="alb-nav alb-nav-r" title="next (→)">›</button>
        <div class="alb-stage"></div>
        <div class="alb-acts">
          <button class="alb-act" data-a="full">⤢ full screen</button>
          <button class="alb-act" data-a="saveas">save as…</button>
          ${remixBtn}
          ${stageBtn}
          ${window.LEO_TO_REF ? '<button class="alb-act" data-a="toref" title="add this picture to Leonardo\'s style references">→ ref</button>' : ''}   
          <button class="alb-act" data-a="edit">edit</button>
          ${window.LEO_WORDS ? '<button class="alb-act" data-a="words" title="write down every word said in this clip, with its time — Leonardo\'s own ear, free, nothing leaves this Mac">📝 words</button><button class="alb-act" data-a="words-cloud" title="the same, heard by Google Gemini on your own key — the sound leaves this Mac">📝 words ☁</button>' : ''}
          ${window.LEO_MORE ? '<button class="alb-act" data-a="more" title="make a new take into a movie the way this one was made: the card, the cuts, where it goes (Leonardo hears it and shows you the plan first)">✨ more like this</button>' : ''}   
          ${window.LEO_WORDS ? '<button class="alb-act alb-act-cc" data-a="cc" aria-pressed="false" aria-label="captions" title="captions: show the words on the player as they are said. No words yet? This writes them first, with Leonardo\'s own ear (free, nothing leaves this Mac)">CC</button>' : ''}   
          <button class="alb-act alb-act-del" data-a="del">delete</button>
        </div>
        <div class="alb-strip"></div>`
      document.body.appendChild(lp)
      lp.querySelector('.alb-x').onclick = closeLoupe
      lp.querySelector('.alb-nav-l').onclick = () => stepLoupe(-1)
      lp.querySelector('.alb-nav-r').onclick = () => stepLoupe(1)
      lp.addEventListener('mousedown', e => { if (e.target === lp) closeLoupe() })   
      lp.querySelectorAll('.alb-act').forEach(b => b.onclick = () => loupeAct(b.dataset.a, b))
      document.addEventListener('keydown', loupeKeys)
    }
    paintLoupe(); paintStrip()
  }
  async function paintLoupe() {
    const lp = document.querySelector('.alb-loupe'); if (!lp) return
    const stage = lp.querySelector('.alb-stage'); stage.innerHTML = ''
    const im = images[idx]; if (!im) return
    
    lp.querySelectorAll('[data-a="edit"],[data-a="del"]').forEach(b => { b.hidden = !!viewSaved })
    lp.querySelectorAll('[data-a="saveas"]').forEach(b => { b.hidden = !!viewSaved && !im.path })
    lp.querySelectorAll('[data-a="remix"],[data-a="stage"],[data-a="video"]').forEach(b => { b.hidden = false })   
    
    lp.querySelectorAll('[data-a="words"],[data-a="words-cloud"]').forEach(b => { b.hidden = !(isVideo(im.name) || isSound(im.name)) || !im.path })   
    lp.querySelectorAll('[data-a="more"]').forEach(b => { b.hidden = !isVideo(im.name) || !im.path })   
    lp.querySelectorAll('[data-a="cc"]').forEach(b => { b.hidden = !(isVideo(im.name) || isSound(im.name)) || !im.path; ccMark(b, false) })   
    
    lp.querySelectorAll('[data-a="toref"]').forEach(b => { b.hidden = isVideo(im.name); b.disabled = !(window.LEO_REF_READY && window.LEO_REF_READY()); b.title = b.disabled ? 'open Leonardo first' : "add this picture to Leonardo's style references" })   
    const myIdx = idx   
    const fr = document.createElement('div'); fr.className = 'alb-frame alb-loupe-print'
    fr.style.cursor = 'zoom-in'; fr.title = 'click for full screen (F)'; fr.onclick = openPoster
    const del = lp.querySelector('.alb-act-del'); if (del) { del.classList.remove('armed'); del.textContent = 'delete' }
    if (isSound(im.name)) {   
      fr.style.cursor = 'default'; fr.title = ''; fr.onclick = null; fr.classList.add('alb-snd')
      const face = document.createElement('div'); face.className = 'alb-snd-face'; face.setAttribute('aria-hidden', 'true'); face.textContent = '🎵'
      const nm = document.createElement('div'); nm.className = 'alb-snd-name'; nm.textContent = im.name
      const a = document.createElement('audio'); a.controls = true; a.preload = 'metadata'; a.setAttribute('aria-label', im.name); vidPrefs(a)
      fr.append(face, nm, a); stage.appendChild(fr)
      lp.querySelectorAll('[data-a="full"],[data-a="remix"],[data-a="stage"],[data-a="video"],[data-a="edit"],[data-a="toref"]').forEach(b => { b.hidden = true })   
      
      
      
      const listen = im.path && /\.(aif|aiff|caf)$/i.test(im.name) && window.LEO_AT
      const src = listen ? window.LEO_AT.assistant + '/media/listen?path=' + encodeURIComponent(im.path) : (im.url || showURL(im) || await readURL(im))
      if (idx === myIdx && a.isConnected && src) a.src = src
      ccAuto(a, im)   
      return
    }
    if (isVideo(im.name)) {   
      fr.style.cursor = 'default'; fr.title = ''; fr.onclick = null
      fr.classList.add('alb-vid')   
      const v = document.createElement('video'); v.controls = true; v.autoplay = !document.querySelector('.alb-poster'); v.loop = true; v.playsInline = true; vidPrefs(v)   
      fr.appendChild(v); stage.appendChild(fr)
      const src = im.url || showURL(im) || await readURL(im)
      if (idx === myIdx && v.isConnected && src) v.src = src
      ccAuto(v, im)   
      
      
      
      lp.querySelectorAll('[data-a="video"]').forEach(b => { b.hidden = true })   
      lp.querySelectorAll('[data-a="edit"]').forEach(b => { b.hidden = !!viewSaved || !im.path })   
      lp.querySelectorAll('[data-a="remix"]').forEach(b => { b.hidden = !window.MIRAI_REMIX_VIDEO })   
      lp.querySelectorAll('[data-a="full"]').forEach(b => { b.hidden = false })
      lp.querySelectorAll('[data-a="stage"]').forEach(b => { b.hidden = !window.LEO_LAND_VIDEO })   
      return
    }
    lp.querySelectorAll('[data-a="full"]').forEach(b => { b.hidden = false })
    const art = document.createElement('img'); art.alt = im.name; art.draggable = false
    fr.appendChild(art); stage.appendChild(fr)
    const t = thumbCache.get(im.path); if (t) art.src = t          
    const full = showURL(im) || await readURL(im)                   
    if (idx === myIdx && art.isConnected && full) art.src = full
  }
  function paintStrip() {
    const lp = document.querySelector('.alb-loupe'); if (!lp) return
    const strip = lp.querySelector('.alb-strip'); strip.innerHTML = ''
    grabSlide(strip)
    images.forEach((im, i) => {
      const t = document.createElement('button'); t.className = 'alb-strip-thumb' + (i === idx ? ' on' : ''); t.title = im.name
      t.onclick = () => { idx = i; paintLoupe(); markStrip(); if (document.querySelector('.alb-poster')) paintPoster() }
      strip.appendChild(t)
      
      
      
      
      const thumb = () => isSound(im.name) ? Promise.resolve(null) : im.path ? thumbURL(im.path) : Promise.resolve(isVideo(im.name) ? (im.url && !im.url.startsWith('data:') ? im.url.replace(/\.(mp4|mov|webm)$/i, '-start.png') : null) : (im.url || null))   
      t._load = () => loadThumb(thumb).then(url => { if (url && t.isConnected) { const g = document.createElement('img'); g.src = url; g.onerror = () => { g.remove(); t.textContent = '🎬' }; t.appendChild(g) } else if (isVideo(im.name) && t.isConnected) t.textContent = '🎬'; else if (isSound(im.name) && t.isConnected) t.textContent = '🎵' })   
    })
    const sio = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { sio.unobserve(e.target); e.target._load && e.target._load() } }, { root: strip, rootMargin: '400px' })
    strip.querySelectorAll('.alb-strip-thumb').forEach(t => sio.observe(t))
    scrollStrip()
  }
  
  
  function grabSlide(el) {
    if (el._grab) return
    el._grab = true; el.style.cursor = 'grab'
    let down = null, moved = false
    const move = e => { const dx = e.clientX - down.x; if (!moved && Math.abs(dx) < 5) return; moved = true; el.style.cursor = 'grabbing'; el.scrollLeft = down.sl - dx }
    const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); down = null; el.style.cursor = 'grab'; setTimeout(() => { moved = false }, 0) }
    el.addEventListener('mousedown', e => { if (e.button !== 0) return; e.preventDefault(); down = { x: e.clientX, sl: el.scrollLeft }; moved = false; window.addEventListener('mousemove', move); window.addEventListener('mouseup', up) })
    el.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault() } }, true)
    el.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { el.scrollLeft += e.deltaY; e.preventDefault() } }, { passive: false })
  }
  function markStrip() {
    const lp = document.querySelector('.alb-loupe'); if (!lp) return
    lp.querySelectorAll('.alb-strip-thumb').forEach((t, i) => t.classList.toggle('on', i === idx))
    scrollStrip()
  }
  function scrollStrip() { const on = document.querySelector('.alb-strip-thumb.on'); if (on) try { on.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }) } catch (_) {} }
  function stepLoupe(d) {
    if (!images.length) return
    idx = (idx + d + images.length) % images.length
    paintLoupe(); markStrip()
    if (document.querySelector('.alb-poster')) paintPoster()
  }
  function closeLoupe() {
    if (document.querySelector('.alb-poster')) closePoster()
    const lp = document.querySelector('.alb-loupe'); if (lp) lp.remove()
    document.removeEventListener('keydown', loupeKeys)
    if (viewSaved) { images = viewSaved.images; idx = viewSaved.idx; viewSaved = null; viewOpts = null }   
  }
  function loupeKeys(e) {
    if (!document.querySelector('.alb-loupe')) return
    if (e.key === 'Escape') { document.querySelector('.alb-poster') ? closePoster() : closeLoupe() }
    else if (e.key === 'ArrowRight') { e.preventDefault(); stepLoupe(1) }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); stepLoupe(-1) }
    else if (e.key === 'f' || e.key === 'F') openPoster()
    else if (e.key === ' ' && document.querySelector('.alb-poster')) { e.preventDefault(); playing ? stopShow() : startShow() }
  }
  async function loupeAct(a, btn) {
    const im = images[idx]; if (!im) return
    if (a === 'full') openPoster()
    else if (a === 'toref') {   
      if (btn.disabled || !window.LEO_TO_REF) return
      const d = await readURL(im); if (!d) { toast('could not read the picture'); return }
      let data = d; if (!d.startsWith('data:')) { try { const b = await (await fetch(d)).blob(); data = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b) }) } catch (e) { toast('could not read the picture'); return } }
      const r = await window.LEO_TO_REF(data); toast(r && r.ok ? (r.off ? '→ ref: added, switched off (four are on)' : '→ ref ✓') : '→ ref: ' + ((r && r.error) || 'no'))
    }
    else if (a === 'edit') { closeLoupe(); window.MIRAI_OPEN_EDIT(im.path) }
    else if (a === 'more') { if (window.LEO_MORE && im.path) { const v = document.querySelector('.alb-loupe video'); if (v) v.pause(); window.LEO_MORE(im.path) } }   
    else if (a === 'cc') {   
      const pl = document.querySelector('.alb-loupe .alb-stage video, .alb-loupe .alb-stage audio'); if (!pl || btn.disabled) return
      if (btn.getAttribute('aria-pressed') === 'true') { ccOff(pl); ccMark(btn, false); try { localStorage.setItem('leo_cc', '0') } catch (_) {} ; return }
      btn.disabled = true; const r = await ccOn(pl, im, true, btn); btn.disabled = false
      if (r && r.ok) { try { localStorage.setItem('leo_cc', '1') } catch (_) {} } else toast('CC: ' + ((r && r.error) || 'no words came back'))
    }
    else if (a === 'words' || a === 'words-cloud') {   
      if (!window.LEO_WORDS || btn.disabled) return
      const was = btn.textContent; btn.disabled = true; btn.textContent = '📝 hearing…'
      const r = await window.LEO_WORDS(im.path, a === 'words-cloud' ? 'gemini' : '')
      btn.disabled = false; btn.textContent = was
      
      
      if (r && r.ok && images[idx] === im) { const pl = document.querySelector('.alb-loupe .alb-stage video, .alb-loupe .alb-stage audio'); if (pl) await ccOn(pl, im, false) }
      toast(r && r.ok ? '📝 ' + r.words + ' words · CC on' : '📝 ' + ((r && r.error) || 'no words came back'))
    }
    else if ((a === 'stage' || a === 'video') && isVideo(im.name)) {   
      
      
      const src = im.url || showURL(im) || await readURL(im); if (!src) { toast('could not read the video'); return }
      
      const startOf = s => String(s).replace(/\.(mp4|mov|webm)$/i, '-start.png')
      const poster = im.url ? (im.url.startsWith('data:') ? null : startOf(im.url)) : (im.path ? (await thumbURL(startOf(im.path)) || await thumbURL(im.path)) : null)   
      closeLoupe(); window.LEO_LAND_VIDEO && window.LEO_LAND_VIDEO(src, im.name, poster, im.path || null)   
    }
    else if (a === 'stage' || a === 'video') {   
      const url = await readURL(im); if (!url) { toast('could not read the picture'); return }
      closeLoupe(); window.LEO_LAND(url, null, null, im.path || null)
      if (a === 'video' && window.LEO_VIDEO) window.LEO_VIDEO()
    }
    else if (a === 'remix' && isVideo(im.name)) {   
      if (!window.MIRAI_REMIX_VIDEO) return
      const o = { name: im.name, src: im.url || null }
      if (!im.url && im.path) {
        const base = im.path.replace(/\.(mp4|mov|webm)$/i, '')
        try { const d = await invoke('read_b64', { path: base + '.json' }); o.recipe = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(String(d).split(',')[1] || ''), c => c.charCodeAt(0)))) }
        catch (_) { toast('no recipe beside this video'); return }
        o.start = await readURL({ path: base + '-start.png' })
      }
      closeLoupe(); window.MIRAI_REMIX_VIDEO(o)
    }
    else if (a === 'remix') {
      const url = await readURL(im); const rec = url && (pngText(url, 'leo') || pngText(url, 'moonshine'))
      if (!rec) { toast('no recipe on this image — it was made before recipes existed'); return }
      try { closeLoupe(); window.MIRAI_REMIX(JSON.parse(rec)) } catch (e) { toast('recipe unreadable') }
    }
    else if (a === 'saveas') saveAsCopy(im)
    else if (a === 'del') armDelete(im, btn)
  }

  async function saveAsCopy(im) {
    let dest; try { dest = await invoke('save_as', { defaultName: im.name }) } catch (e) { return alert('save as failed: ' + e) }
    if (!dest) return
    try { await invoke('copy_file', { src: im.path, dst: dest }); toast('✓ saved a copy: ' + dest.split('/').pop()) } catch (e) { alert('save failed: ' + e) }
  }
  
  function armDelete(im, btn) {
    if (!btn.classList.contains('armed')) { btn.classList.add('armed'); btn.textContent = 'move to Trash?'; clearTimeout(delArmT); delArmT = setTimeout(() => { btn.classList.remove('armed'); btn.textContent = 'delete' }, 2600); return }
    clearTimeout(delArmT); doTrash(im)
  }
  async function doTrash(im) {
    try { await invoke('trash_file', { path: im.path }) } catch (e) { return alert('delete failed: ' + e) }
    toast('✓ moved to Trash')
    const keep = idx
    await openDir(cur)   
    if (document.querySelector('.alb-loupe')) {
      if (!images.length) { closeLoupe(); return }
      idx = Math.min(keep, images.length - 1)
      paintLoupe(); paintStrip(); if (document.querySelector('.alb-poster')) paintPoster()
    }
  }

  
  function openPoster() {
    { const im = images[idx]; if (im && isSound(im.name)) return }   
    let pv = document.querySelector('.alb-poster')
    if (!pv) {
      pv = document.createElement('div'); pv.className = 'alb-poster'
      pv.innerHTML = `
        <div class="alb-poster-stage"></div>
        <button class="alb-pnav alb-pnav-l" title="previous (←)">‹</button>
        <button class="alb-pnav alb-pnav-r" title="next (→)">›</button>
        <button class="alb-pclose" title="close (Esc)">✕</button>
        <div class="alb-corner">
          <div class="alb-set-pop"></div>
          <button class="alb-gear2" title="slideshow settings">⚙</button>
          <button class="alb-play" title="play / pause slideshow (Space)">▶</button>
        </div>`
      document.body.appendChild(pv)
      pv.querySelector('.alb-pnav-l').onclick = () => stepLoupe(-1)
      pv.querySelector('.alb-pnav-r').onclick = () => stepLoupe(1)
      pv.querySelector('.alb-pclose').onclick = closePoster
      pv.querySelector('.alb-play').onclick = () => playing ? stopShow() : startShow()
      pv.querySelector('.alb-gear2').onclick = toggleSlideSettings
      
      const stg = pv.querySelector('.alb-poster-stage')
      pv.addEventListener('contextmenu', e => { e.preventDefault(); stepLoupe(-1) })
      pv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.15 : 0.87) }, { passive: false })
      let panDrag = null
      const panMove = e => { if (!panDrag) return; const ddx = e.clientX - panDrag.x, ddy = e.clientY - panDrag.y; if (Math.hypot(ddx, ddy) > 3) panDrag.moved = true; if (posterZoom > 1) { panX = panDrag.px + ddx; panY = panDrag.py + ddy; applyPosterTransform() } }
      const panUp = () => { window.removeEventListener('mousemove', panMove); window.removeEventListener('mouseup', panUp); const dr = panDrag; panDrag = null; if (dr && !dr.moved && posterZoom === 1) stepLoupe(1) }
      stg.addEventListener('mousedown', e => { if (e.button !== 0) return; if (e.target.tagName === 'VIDEO') return; e.preventDefault(); panDrag = { x: e.clientX, y: e.clientY, px: panX, py: panY, moved: false }; window.addEventListener('mousemove', panMove); window.addEventListener('mouseup', panUp) })
      let hideT = null
      pv.addEventListener('mousemove', () => { pv.classList.add('alb-live'); clearTimeout(hideT); hideT = setTimeout(() => { if (!pv.querySelector('.alb-set-pop.open')) pv.classList.remove('alb-live') }, 2400) })
      document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.querySelector('.alb-poster')) closePoster() })
    }
    pv.style.display = 'block'; pv.classList.add('alb-live')
    paintPoster()
    try { if (pv.requestFullscreen && !document.fullscreenElement) pv.requestFullscreen() } catch (_) {}
  }
  async function paintPoster() {
    const pv = document.querySelector('.alb-poster'); if (!pv) return
    const im = images[idx]; if (!im) return
    const my = idx
    posterZoom = 1; panX = 0; panY = 0
    const stg = pv.querySelector('.alb-poster-stage')
    
    
    
    pv.classList.toggle('alb-on-video', isVideo(im.name))
    if (isVideo(im.name)) {
      const src = im.url || showURL(im) || await readURL(im)
      if (idx !== my) return
      stg.innerHTML = ''
      const v = document.createElement('video'); v.className = 'alb-poster-print alb-poster-video'; v.controls = true; v.autoplay = true; v.loop = true; v.playsInline = true
      vidPrefs(v)   
      document.querySelectorAll('.alb-loupe video').forEach(x => x.pause())   
      if (src) v.src = src
      stg.appendChild(v)
      ccAuto(v, im)   
      return
    }
    const url = showURL(im) || await readURL(im)
    const kb = (playing && slideKB) ? ' alb-kenburns' + (idx % 2 ? ' kb-b' : '') : ''
    stg.innerHTML = `<img class="alb-poster-print${kb}" draggable="false" src="${esc(url || '')}" alt="">`
  }
  function applyPosterTransform() {
    const img = document.querySelector('.alb-poster-print'); if (!img) return
    img.style.transform = (posterZoom > 1 || panX || panY) ? `translate(${panX}px,${panY}px) scale(${posterZoom})` : ''
    img.style.cursor = posterZoom > 1 ? 'grab' : ''
  }
  
  function zoomAt(clientX, clientY, factor) {
    const stage = document.querySelector('.alb-poster-stage'); if (!stage) return
    const r = stage.getBoundingClientRect(), dx = clientX - (r.left + r.width / 2), dy = clientY - (r.top + r.height / 2)
    const ns = Math.max(1, Math.min(8, posterZoom * factor)); if (ns === posterZoom) return
    panX = dx - (ns / posterZoom) * (dx - panX)
    panY = dy - (ns / posterZoom) * (dy - panY)
    posterZoom = ns
    if (posterZoom <= 1) { posterZoom = 1; panX = 0; panY = 0 }
    applyPosterTransform()
  }
  function closePoster() {
    const pv = document.querySelector('.alb-poster'); if (!pv) return
    stopShow()
    const pvv = pv.querySelector('video'), lv = document.querySelector('.alb-loupe video')   
    if (pvv && lv) { try { lv.currentTime = pvv.currentTime; lv.play().catch(() => {}) } catch (_) {} }
    try { if (document.fullscreenElement) document.exitFullscreen() } catch (_) {}
    pv.remove()
  }
  function startShow() { playing = true; updatePlay(); paintPoster(); schedule() }
  function stopShow() { playing = false; updatePlay(); clearTimeout(slideT); if (slideRAF) { cancelAnimationFrame(slideRAF); slideRAF = 0 } }
  function updatePlay() { const b = document.querySelector('.alb-play'); if (b) b.textContent = playing ? '❚❚' : '▶' }
  function slideMs() { return slideUnit === 'm' ? slideVal * 60000 : slideVal * 1000 }
  function schedule() {
    clearTimeout(slideT); if (slideRAF) { cancelAnimationFrame(slideRAF); slideRAF = 0 }
    const tick = () => { if (!playing || !images.length) return; idx = (idx + 1) % images.length; paintPoster(); if (document.querySelector('.alb-loupe')) markStrip(); schedule() }
    const ms = slideMs()
    if (ms < 32) slideRAF = requestAnimationFrame(tick); else slideT = setTimeout(tick, ms)   
  }
  
  function toggleSlideSettings() {
    const pop = document.querySelector('.alb-set-pop'); if (!pop) return
    if (pop.classList.toggle('open')) renderSlideSettings(pop); else pop.innerHTML = ''
  }
  function renderSlideSettings(pop) {
    const max = slideUnit === 'm' ? 60 : 30
    pop.innerHTML = `<div class="alb-set-h">slideshow speed</div>
      <div class="alb-set-row"><span>every</span>
        <input type="number" class="alb-set-val" step="any" min="0" value="${slideVal}">
        <select class="alb-set-unit"><option value="s"${slideUnit === 's' ? ' selected' : ''}>seconds</option><option value="m"${slideUnit === 'm' ? ' selected' : ''}>minutes</option></select>
      </div>
      <input type="range" class="alb-set-slider" min="0" max="${max}" step="0.1" value="${Math.min(slideVal, max)}">
      <div class="alb-set-legend">0 = as fast as it renders · type a tiny value (e.g. 0.03) to play the folder as a movie</div>
      <label class="alb-set-row alb-set-check"><input type="checkbox" class="alb-set-kb"${slideKB ? ' checked' : ''}> pan &amp; zoom (Ken Burns)</label>`
    const valIn = pop.querySelector('.alb-set-val'), slider = pop.querySelector('.alb-set-slider'), unit = pop.querySelector('.alb-set-unit'), kb = pop.querySelector('.alb-set-kb')
    const apply = v => { slideVal = Math.max(0, isNaN(v) ? 0 : v); try { localStorage.setItem('mirai_slide_val', slideVal) } catch (_) {}; valIn.value = slideVal; slider.value = Math.min(slideVal, +slider.max); if (playing) schedule() }
    valIn.addEventListener('input', () => apply(parseFloat(valIn.value)))
    slider.addEventListener('input', () => apply(parseFloat(slider.value)))
    unit.addEventListener('change', () => { slideUnit = unit.value; try { localStorage.setItem('mirai_slide_unit', slideUnit) } catch (_) {}; renderSlideSettings(pop); if (playing) schedule() })
    kb.addEventListener('change', () => { slideKB = kb.checked; try { localStorage.setItem('mirai_slide_kb', slideKB ? '1' : '0') } catch (_) {} })
  }

  function toast(msg) {
    let t = document.querySelector('.gal-toast')
    if (!t) { t = document.createElement('div'); t.className = 'gal-toast'; document.body.appendChild(t) }
    t.textContent = msg; t.classList.add('show')
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 1900)
  }

  return { mount, openDir, refresh, view, vidPrefs }   
})()










window.OZ_PORT_IN = function (json) {
  let p
  try { p = typeof json === 'string' ? JSON.parse(json) : json } catch (_) { return }
  if (!p || p.open == null || !window.MIRAI_GALLERY) return
  const list = (Array.isArray(p.open) ? p.open : [p.open]).map(String).filter(x => x.startsWith('/'))
  if (!list.length) return
  window.MIRAI_GALLERY.view(list.map(path => ({ name: path.split('/').pop(), path })), +p.at || 0)
  return { ok: true, opened: list.length }
}
