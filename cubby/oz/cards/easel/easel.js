








;(function () {
  const SB = () => window.SANDBOX || {}
  const inv = (cmd, args) => { const c = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__); return c && c.invoke ? c.invoke(cmd, args) : Promise.reject(new Error('needs the app')) }
  const extOf = n => (String(n).split('.').pop() || '').toLowerCase()
  const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml' }
  const IMG = /\.(png|jpe?g|webp|gif)$/i
  const kb = n => Math.max(1, Math.round(n / 1024)) + ' KB'
  const bytesOf = dataUrl => { const i = String(dataUrl).indexOf(','); return Math.floor((String(dataUrl).length - i - 1) * 3 / 4) }
  function refreshTree() { try { window.MC_TREE_REFRESH && window.MC_TREE_REFRESH() } catch (_) {} }

  
  async function writeFile(name, dataUrl) {
    const m = /^data:([^;,]*)(;base64)?,([\s\S]*)$/.exec(String(dataUrl))
    if (!m) throw new Error('not a data URI')
    if (/^text\//.test(m[1])) {   
      const text = m[2] ? decodeURIComponent(escape(atob(m[3]))) : decodeURIComponent(m[3])
      window.SANDBOX[name] = { kind: 'code', ext: extOf(name), mime: '', data: text }   
      return
    }
    window.SANDBOX[name] = { kind: 'img', ext: extOf(name), mime: m[1], data: dataUrl }   
    await inv('sandbox_write_b64', { name, b64: m[3] })
  }
  
  const picked = new Map(); let pickN = 0
  function pickImage() {   
    return new Promise(res => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'
      i.onchange = () => { const f = i.files && i.files[0]; if (!f) return res(null); const r = new FileReader(); r.onload = () => { const k = 'picked:' + (++pickN) + ':' + f.name; picked.set(k, r.result); res(k) }; r.readAsDataURL(f) }
      i.click()
    })
  }
  window.EASEL_INVOKE = async function (cmd, a) {
    a = a || {}
    if (cmd === 'path_exists') return !!SB()[a.path]
    if (cmd === 'read_b64') return picked.get(a.path) || (SB()[a.path] || {}).data || ''
    if (cmd === 'pick_image') return pickImage()
    if (cmd === 'list_dir') {
      const pre = String(a.path || '').replace(/\/+$/, '') + '/'
      return { images: Object.keys(SB()).filter(k => k.startsWith(pre) && !k.slice(pre.length).includes('/') && IMG.test(k)).map(k => ({ name: k.slice(pre.length) })) }
    }
    if (cmd === 'save_as') return '__save_as__/' + (a.defaultName || 'picture.png')   
    if (cmd === 'write_b64') {
      if (String(a.path).startsWith('__save_as__/')) {   
        const name = a.path.slice('__save_as__/'.length)
        const got = await inv('export_copy', { name, content: a.b64, defaultPath: '' }); if (!got) throw new Error('not saved')
        return true
      }
      await writeFile(a.path, a.b64); refreshTree(); return true
    }
    return (window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke) ? window.__TAURI__.core.invoke(cmd, a) : null
  }

  
  
  
  
  
  
  let card = null, want = '', tabs = [], cur = -1, tabSeq = 0, busy = false
  const HOME = { picked_stills: 'pictures' }   
  const M = () => window.MIRAI_EDIT
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const curTab = () => tabs[cur] || null
  const built = t => !!(t && t.ed && t.ed.base)
  const tabFile = t => (t && t.ed && t.ed.srcPath) || (t && !built(t) && t.name) || ''   
  const tabTitle = t => built(t) ? (t.ed.srcPath ? t.ed.srcPath.split('/').pop() : (t.ed.name || 'untitled')) : (t.name ? t.name.split('/').pop() : 'new')
  const easelFile = () => tabFile(curTab())
  function node(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild }
  function keep() { const t = curTab(); if (t && M()) t.ed = M().state() }   
  function show(i) {
    if (!tabs[i]) return
    if (i !== cur) {
      keep(); cur = i
      tabs.forEach((t, k) => { t.pane.hidden = k !== cur })
      M().use(tabs[cur].ed)
      try { window.dispatchEvent(new Event('resize')) } catch (_) {}   
      { const p = card && card.querySelector('.easel-leaned'); if (p) p.remove() }   
    }
    paintTabs()
  }
  function waitBuilt(t) { let n = 0; const iv = setInterval(() => { if (built(t) || ++n > 120) { clearInterval(iv); busy = false; paintTabs() } }, 25) }   
  function addTab(name) {   
    keep()
    const pane = node('<div class="easel-pane" role="tabpanel"></div>')
    card.querySelector('.easel-panes').appendChild(pane)
    M().mountInto(pane, HOME)
    const t = { id: ++tabSeq, name: name || '', pane, ed: M().state() }
    tabs.push(t); cur = tabs.length - 1
    tabs.forEach((x, k) => { x.pane.hidden = k !== cur })
    if (name) { busy = true; M().openImage(SB()[name].data, name.split('/').pop(), name); waitBuilt(t) }   
    paintTabs(); return t
  }
  function closeTab(i) {
    const t = tabs[i]; if (!t) return
    const wasCur = i === cur
    t.pane.remove(); tabs.splice(i, 1)
    if (!tabs.length) { cur = -1; addTab(''); return }
    if (wasCur) { cur = -1; show(Math.min(i, tabs.length - 1)) } else { if (i < cur) cur--; paintTabs() }
  }
  function openFile(name) {
    const e = SB()[name]; if (!e || typeof e.data !== 'string') { toast('not in the sandbox: ' + name); return false }
    if (!M()) { toast('the editor did not load'); return false }
    if (busy) { setTimeout(() => openFile(name), 60); return true }   
    const i = tabs.findIndex(t => tabFile(t) === name)
    if (i >= 0) { show(i); return true }
    const c = curTab()
    if (c && !built(c) && !c.name) { c.name = name; busy = true; M().use(c.ed); M().openImage(e.data, name.split('/').pop(), name); waitBuilt(c); paintTabs(); return true }   
    addTab(name); return true
  }
  function paintTabs() {
    if (!card) return
    const bar = card.querySelector('.easel-tabs'); if (!bar) return
    bar.innerHTML = tabs.map((t, i) => `<span class="easel-tab${i === cur ? ' on' : ''}" role="presentation"><button type="button" role="tab" aria-selected="${i === cur}" data-tab="${i}" title="${esc(tabFile(t) || 'a new page')}">${esc(tabTitle(t))}</button><button type="button" class="easel-tab-x" data-close="${i}" aria-label="close ${esc(tabTitle(t))}" title="close this tab (the file stays)">✕</button></span>`).join('')
      + '<button type="button" class="easel-tab-new" data-newtab="1" title="a new tab: open a picture, or start a blank page" aria-label="new tab">＋</button>'
    const b = card.querySelector('.easel-lean'); if (b) b.disabled = !easelFile()
  }
  function toast(msg) {
    if (!card) return
    let t = card.querySelector('.easel-toast'); if (!t) { t = node('<div class="easel-toast" role="status" aria-live="polite"></div>'); card.appendChild(t) }
    t.textContent = msg; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 3200)
  }
  
  
  
  let handsIn = false
  document.addEventListener('pointerdown', e => {
    handsIn = !!(card && card.isConnected && card.contains(e.target))
    if (handsIn && !e.target.closest('input, textarea, select, [contenteditable]')) { const a = document.activeElement; if (a && a !== document.body && !card.contains(a) && a.blur) a.blur() }
  }, true)
  window.EASEL_KEYS_OK = e => !!(handsIn && card && card.isConnected && (card.contains(e.target) || e.target === document.body || e.target === document.documentElement))
  window.CARD_BUILDERS = window.CARD_BUILDERS || {}
  window.CARD_BUILDERS.easel = function buildEasel() {
    const lean = node('<button class="easel-lean" type="button" disabled title="🪶 lean it — a WebP beside the picture (same look, about a third the size) and its 1 KB blurred first frame as a CSS line on your clipboard. The original is never touched.">🪶 lean it</button>')
    const body = node('<div class="easel-host"><div class="easel-tabs" role="tablist" aria-label="pictures open in the Easel"></div><div class="easel-panes"></div></div>')
    card = window.makeCard({ id: 'easel', icon: 'cards/easel/easel.svg', title: 'EASEL', skin: 'p-easel', topbar: [lean], body, bottom: false })
    tabs = []; cur = -1; busy = false
    lean.addEventListener('click', e => { e.stopPropagation(); leanIt() })
    body.querySelector('.easel-tabs').addEventListener('click', e => {
      const x = e.target.closest('[data-close]'), t = e.target.closest('[data-tab]'), n = e.target.closest('[data-newtab]')
      if (x) closeTab(+x.dataset.close); else if (t) show(+t.dataset.tab); else if (n && !busy) addTab('')
    })
    body.querySelector('.easel-panes').addEventListener('click', () => setTimeout(() => { keep(); paintTabs() }, 150))   
    try { addTab('') } catch (e) { body.textContent = 'the editor did not load: ' + (e && e.message || e) }
    const go = want; want = ''
    if (go) setTimeout(() => openFile(go), 60)
    return card
  }
  
  window.easelOpen = function (name) {
    if (card && card.isConnected) { if (window.toggleCard) window.toggleCard('easel', true); return openFile(name) }
    want = name; if (window.toggleCard) window.toggleCard('easel', true); return true
  }
  window.EASEL = { open: window.easelOpen, file: easelFile, lean: () => leanIt(), tabs: () => tabs.map((t, i) => ({ title: tabTitle(t), file: tabFile(t), showing: i === cur })), show, close: closeTab, add: () => addTab('') }

  
  
  
  function loadImg(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('could not read the picture')); im.src = src }) }
  async function leanIt() {
    const current = easelFile()   
    if (!current) { toast('open a picture first (a blank page: save it once, then lean it)'); return null }
    const e = SB()[current]; if (!e || !/^data:image\//.test(e.data)) { toast('lean it works on a saved picture: save first'); return null }
    try {
      const im = await loadImg(e.data)
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight
      c.getContext('2d').drawImage(im, 0, 0)
      const webp = c.toDataURL('image/webp', 0.8)
      if (!/^data:image\/webp/.test(webp)) { toast('this machine cannot write WebP'); return null }
      const base = current.replace(/\.[^.]+$/, ''), out = extOf(current) === 'webp' ? base + '-lean.webp' : base + '.webp'
      await writeFile(out, webp)
      const tw = 32, th = Math.max(1, Math.round(im.naturalHeight * tw / im.naturalWidth))
      const t = document.createElement('canvas'); t.width = tw; t.height = th
      const tx = t.getContext('2d'); tx.filter = 'blur(0.6px)'; tx.drawImage(im, 0, 0, tw, th)
      const tiny = t.toDataURL('image/jpeg', 0.6)
      const css = '/* the fuzzy first frame of ' + out.split('/').pop() + ' (' + kb(bytesOf(tiny)) + '): put it on the box the picture sits in */\nbackground-image: url("' + tiny + '");\nbackground-size: 100% 100%;'
      let copied = false; try { await navigator.clipboard.writeText(css); copied = true } catch (_) {}
      const before = bytesOf(e.data), after = bytesOf(webp)
      showLean({ from: current, to: out, before, after, css, copied })
      refreshTree()
      return { file: out, before, after, css }
    } catch (err) { toast('lean it: ' + (err && err.message || err)); return null }
  }
  function showLean(r) {
    if (!card) return
    let p = card.querySelector('.easel-leaned'); if (!p) { p = node('<div class="easel-leaned" role="region" aria-label="lean it, the result"></div>'); card.querySelector('.easel-panes').before(p) }
    const pct = Math.round(100 * r.after / Math.max(1, r.before))
    p.innerHTML = '<b>🪶 ' + r.to.split('/').pop() + '</b> · ' + kb(r.before) + ' → <b>' + kb(r.after) + '</b> (' + pct + '%) · beside the original'
      + '<div>' + (r.copied ? 'the fuzzy first frame is on your clipboard (⌘V into the CSS of its box)' : 'copy the fuzzy first frame:') + '</div>'
      + '<textarea readonly rows="3" aria-label="the CSS line for the fuzzy first frame"></textarea><button type="button" class="easel-x" aria-label="close">✕</button>'
    p.querySelector('textarea').value = r.css
    p.querySelector('.easel-x').onclick = () => p.remove()
  }
})()
