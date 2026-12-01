
















;(function () {
  
  
  
  const invoke = window.EASEL_INVOKE || (window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke)
  const PALETTE = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#0a84ff', '#000000', '#ffffff']
  const A_CURSOR = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='22' height='22'><text x='3' y='17' font-family='Georgia' font-size='18' font-weight='bold' fill='%23c9b3ff' stroke='black' stroke-width='0.6'>A</text></svg>\") 5 17, text"
  const WIDTHS = { thin: 2, med: 4, thick: 8 }
  const MASKW = { thin: 24, med: 48, thick: 90 }   
  
  
  
  
  const API = (window.LEO_AT && window.LEO_AT.engine) || 'http://127.0.0.1:7962'   
  const TOOLS = ['select', 'pen', 'mark', 'line', 'arrow', 'rect', 'oval', 'text', 'blur', 'erase', 'insert', 'crop']
  let HIDDEN = new Set()   
  let ed = null, HOME = null

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

  function mountInto(host, home) {
    HOME = home || HOME
    const sizeBtns = NEW_SIZES.map(s => '<button class="ed-ob" data-w="' + s.w + '" data-h="' + s.h + '" title="' + s.w + '×' + s.h + ' px">' + s.n + '</button>').join('')
    host.innerHTML = `<div class="ed">
      <div class="ed-open">
        <div>open a photo to edit — a copy goes to picked/stills; your original is never touched. saves go to generated/stills.</div>
        <button class="ed-pick">open a photo…</button>
        <input type="file" class="ed-file" accept="image/*" hidden>
        <div class="ed-open-or">— or a video or a sound —</div>
        <div class="ed-open-media"><button class="ed-pick ed-pick-media" title="cut, join, colour and save clips and sound — screen recordings too">open a video or sound…</button><button class="ed-ob ed-rec-media" title="record from the Mac's mic · it opens in the cutting room">● record a sound</button><button class="ed-ob ed-last-media" hidden title="the edit you were working on">↺ last edit</button></div>
        <div class="ed-open-or">— or start a blank page —</div>
        <div class="ed-open-sizes">${sizeBtns}</div>
      </div>
    </div>`
    const file = host.querySelector('.ed-file')
    host.querySelector('.ed-pick').onclick = () => file.click()
    file.onchange = () => { const f = file.files && file.files[0]; if (f) loadFile(f) }
    host.querySelectorAll('.ed-ob[data-w]').forEach(b => b.onclick = () => newBlank(+b.dataset.w, +b.dataset.h))
    
    const V = window.MIRAI_VEDIT
    host.querySelector('.ed-pick-media').onclick = () => V ? V.pickAndOpen(false) : alert('the cutting room did not load')
    host.querySelector('.ed-rec-media').onclick = e => V ? V.recordNew(e.currentTarget) : null   
    const last = host.querySelector('.ed-last-media'); if (V && V.hasSession()) { last.hidden = false; last.onclick = () => V.reopenLast() }
    ed = { host }
  }
  function newBlank(w, h) {                         
    const c = document.createElement('canvas'); c.width = w; c.height = h
    const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h)
    openImage(c.toDataURL('image/png'), 'untitled.png')
  }
  function newTextBox(p) {                           
    const size = Math.max(28, Math.round((ed.H || 600) * 0.045))
    const w = Math.max(160, Math.round((ed.W || 800) * 0.45))
    const o = { type: 'text', text: '', x: p.x, y: p.y, w, size, font: ed.textFont || 'system-ui', color: ed.color }
    ed.objects.push(o); ed.sel = o; syncTextCtrls(); renderOverlay(); pushUndo()
  }

  function loadFile(f) {   
    const r = new FileReader()
    r.onload = async () => {
      let path = null
      if (invoke && HOME && HOME.picked_stills) {
        const stem = f.name.replace(/\.[^.]+$/, ''), ext = (f.name.match(/\.[^.]+$/) || [''])[0]; path = HOME.picked_stills + '/' + f.name
        try { for (let k = 1; await invoke('path_exists', { path }); k++) path = HOME.picked_stills + '/' + stem + '-' + k + ext; await invoke('write_b64', { path, b64: r.result }) } catch (e) { path = null } }
      openImage(r.result, f.name, path)
    }
    r.readAsDataURL(f)
  }

  
  
  function openImage(src, name, srcPath) {
    const im = new Image()
    im.onload = () => buildEditor(im, name || 'image.png', srcPath)
    im.onerror = () => alert('could not load that image')
    im.src = src
  }

  function buildEditor(img, name, srcPath) {
    const MAX = 2400
    let W = img.naturalWidth, H = img.naturalHeight
    if (Math.max(W, H) > MAX) { const s = MAX / Math.max(W, H); W = Math.round(W * s); H = Math.round(H * s) }

    ed.name = name; ed.srcPath = srcPath || null; ed.W = W; ed.H = H
    ed.tool = 'select'; ed.color = '#ff3b30'; ed.width = WIDTHS.med; ed.zoom = 1; ed.customizing = false; ed.filter = 'none'
    ed.textFont = 'system-ui'; ed.textSize = 24
    ed.objects = []; ed.sel = null; ed.adj = { b: 0, c: 0, s: 0, w: 0, hi: 0, sh: 0 }
    ed.undo = []; ed.redo = []

    ed.host.innerHTML = `<div class="ed">
      <div class="ed-bar">
        <button class="ed-act" data-act="undo" title="undo (Cmd+Z)">↶</button>
        <button class="ed-act" data-act="redo" title="redo">↷</button>
        <span class="ed-div"></span>
        <div class="ed-paneltoggles" title="show / hide a tool panel — drag any panel's title bar to re-dock it to another edge">
          <button class="ed-pt on" data-toggle="markup" title="Markup — pen · text · shapes">✏️</button>
          <button class="ed-pt" data-toggle="filters" title="Filters">🎨</button>
          <button class="ed-pt" data-toggle="adjust" title="Adjust — light · colour">◐</button>
          <span class="ed-tdiv"></span>
          <button class="ed-pt" data-toggle="transform" title="Transform — crop · rotate · flip">✂️</button>
          <button class="ed-pt" data-toggle="ai" title="Inpaint — paint a mask · add · remove · extend">🖌️</button>
          <button class="ed-pt" data-toggle="reimage" title="Re-imagine — image-to-image · denoise · lock structure">♻️</button>
          <button class="ed-pt" data-toggle="fairy" title="Create: make an object, cut it out, place it">🪄</button>
        </div>
        <span class="ed-spacer"></span>
        <button class="ed-act ed-infobtn" data-act="info" title="ⓘ tips — plain-talk on what each tool does, when & why">ⓘ</button>
        <button class="ed-act ed-toolsbtn" data-act="tools" title="hide / show the tool bar">🔧</button>
        <button class="ed-act" data-act="new" title="new blank page — pick a screen or print size">＋ new</button>
        <button class="ed-act" data-act="reopen">open…</button>
        <button class="ed-act" data-act="saveas" title="choose name &amp; place — type .png, .jpg, or .html">save as…</button>
        <button class="ed-act" data-act="print" title="print — or Save as PDF from the dialog">print</button>
        <button class="ed-act ed-save" data-act="save" title="auto: a numbered copy beside the original">save</button>
      </div>
      <div class="ed-body">
        <div class="ed-dock" data-side="top"></div>
        <div class="ed-dock" data-side="left">
          <section class="ed-panel" data-panel="markup"><header class="ed-panel-head"><span class="ed-panel-ico">✏️</span><span class="ed-panel-title">Markup</span><button class="ed-panel-info" title="show / hide this tip">ⓘ</button></header>
            <div class="ed-panel-body">
              <div class="ed-tip" data-tip="markup"></div>
              <div class="ed-tools">
                ${TOOLS.map(t => `<button class="ed-t" data-tool="${t}" title="${t}">${labelOf(t)}</button>`).join('')}
              </div>
              <div id="ed-hint" class="ed-hint"></div>
              <div class="ed-side-h">color</div>
              <div class="ed-colors">${PALETTE.map(c => `<button class="ed-sw" data-color="${c}" style="background:${c}"></button>`).join('')}<button class="ed-stillpick" title="pick any colour">🎨</button></div>
              <div class="ed-side-h">width</div>
              <div class="ed-widths">${Object.keys(WIDTHS).map(w => `<button class="ed-w" data-width="${WIDTHS[w]}" title="${w}"><i style="width:${WIDTHS[w] + 8}px;height:${Math.max(2, WIDTHS[w] / 2)}px"></i></button>`).join('')}</div>
              <div class="ed-text-ctrls" hidden>
                <div class="ed-side-h">text</div>
                <select class="ed-font">
                  <option value="system-ui">Sans</option>
                  <option value="Georgia, serif">Serif</option>
                  <option value="'Courier New', monospace">Mono</option>
                  <option value="Impact, sans-serif">Impact</option>
                  <option value="'Snell Roundhand', 'Brush Script MT', cursive">Script</option>
                </select>
                <div class="ed-fs-row"><input type="range" class="ed-fs" min="8" max="240" value="24"><span class="ed-fs-v">24</span></div>
              </div>
            </div>
          </section>
          <section class="ed-panel" data-panel="transform" hidden><header class="ed-panel-head"><span class="ed-panel-ico">✂️</span><span class="ed-panel-title">Transform</span><button class="ed-panel-info" title="show / hide this tip">ⓘ</button></header>
            <div class="ed-panel-body">
              <div class="ed-tip" data-tip="transform"></div>
              <div class="ed-side-h">crop</div>
              <div class="ed-tools"><button class="ed-t" data-tool="crop" title="crop">crop</button></div>
              <div class="ed-side-h">rotate &amp; flip</div>
              <div class="ed-xform">
                <button class="ed-xbtn" data-x="rotL" title="rotate left">↺ 90°</button>
                <button class="ed-xbtn" data-x="rotR" title="rotate right">↻ 90°</button>
                <button class="ed-xbtn" data-x="flipH" title="flip horizontal">⇆ flip</button>
                <button class="ed-xbtn" data-x="flipV" title="flip vertical">⇅ flip</button>
              </div>
              <div class="ed-side-h">straighten</div>
              <div class="ed-straighten">
                <input type="range" class="ed-str-s" min="-90" max="90" step="0.5" value="0" title="tilt to level the horizon (±90° → any angle with rotate)">
                <span class="ed-str-v">0°</span>
                <button class="ed-xbtn ed-str-apply" data-x="straighten">level it</button>
              </div>
              <div class="ed-side-h">resize</div>
              <div class="ed-resize">
                <div class="ed-rsize">now <b class="ed-rnow">—</b></div>
                <div class="ed-rpctrow">
                  <input type="range" class="ed-rpct-s" min="10" max="1000" step="1" value="100">
                  <input type="number" class="ed-rpct-n" min="10" max="1000" step="1" value="100"><span class="ed-rpct-u">%</span>
                  <button class="ed-xbtn ed-rapply" data-x="resize">apply</button>
                </div>
                <div class="ed-rsize">new <b class="ed-rnew">—</b></div>
              </div>
            </div>
          </section>
          <section class="ed-panel" data-panel="filters" hidden><header class="ed-panel-head"><span class="ed-panel-ico">🎨</span><span class="ed-panel-title">Filters</span><button class="ed-panel-info" title="show / hide this tip">ⓘ</button></header>
            <div class="ed-panel-body">
              <div class="ed-tip" data-tip="filters"></div>
              <div class="ed-side-h">filters</div>
              <div class="ed-filters">
                <button class="ed-flt on" data-flt="none">none</button>
                <button class="ed-flt" data-flt="bw">B&amp;W</button>
                <button class="ed-flt" data-flt="sepia">sepia</button>
                <button class="ed-flt" data-flt="warm">warm</button>
                <button class="ed-flt" data-flt="cool">cool</button>
                <button class="ed-flt" data-flt="fade">fade</button>
                <button class="ed-flt" data-flt="vivid">vivid</button>
                <button class="ed-flt" data-flt="noir">noir</button>
                <button class="ed-flt" data-flt="film">film</button>
                <button class="ed-flt" data-flt="matte">matte</button>
                <button class="ed-flt" data-flt="punch">punch</button>
                <button class="ed-flt" data-flt="dusk">dusk</button>
              </div>
            </div>
          </section>
          <section class="ed-panel" data-panel="adjust" hidden><header class="ed-panel-head"><span class="ed-panel-ico">◐</span><span class="ed-panel-title">Adjust</span><button class="ed-panel-info" title="show / hide this tip">ⓘ</button></header>
            <div class="ed-panel-body">
              <div class="ed-tip" data-tip="adjust"></div>
              <div class="ed-side-h">adjust</div>
              ${['b:brightness', 'c:contrast', 's:saturation', 'w:warmth', 'hi:highlights', 'sh:shadows'].map(p => {
                const [k, lab] = p.split(':')
                return `<div class="ed-adj-row"><label>${lab}<b data-v="${k}">0</b></label><input type="range" min="-100" max="100" value="0" data-adj="${k}"></div>`
              }).join('')}
              <button class="ed-adj-reset">reset</button>
            </div>
          </section>
          <section class="ed-panel" data-panel="ai" hidden><header class="ed-panel-head"><span class="ed-panel-ico">🖌️</span><span class="ed-panel-title">Inpaint</span><button class="ed-panel-info" title="show / hide this tip">ⓘ</button></header>
            <div class="ed-panel-body">
              <div class="ed-ai-card" title="the local image models power this tab"></div>
              <div class="ed-tip" data-tip="ai"></div>
              ${beanHTML({ styleRef: true })}
              <div data-ai-card="sdxl">
                <div class="ed-side-h">inpaint model</div>
                <select class="ed-ai-model"><option value="">— loading —</option></select>
                <div class="ed-side-h">paint the area — then add or remove</div>
                <div class="ed-tools"><button class="ed-t ed-ai-brush" data-tool="aimask" title="paint the mask">🖌️ paint</button><button class="ed-xbtn ed-ai-clear" title="clear the mask">clear</button></div>
                <div class="ed-widths ed-ai-widths">${Object.keys(WIDTHS).map(w => `<button class="ed-aw" data-aw="${MASKW[w]}" title="${w}"><i style="width:${WIDTHS[w] + 8}px;height:${Math.max(2, WIDTHS[w] / 2)}px"></i></button>`).join('')}</div>
              </div>
              <div class="ed-side-h ed-ai-promptlab" data-ai-card="sdxl">what goes there</div>
              <textarea class="ed-ai-prompt" rows="2" placeholder="e.g. a glowing fairy — or leave empty to REMOVE" data-ai-card="sdxl"></textarea>
              <div data-ai-card="sdxl">
                <div class="ed-ai-row">
                  <button class="ed-xbtn ed-ai-go" data-ai="inpaint" title="regenerate the masked area from your prompt">✨ add here</button>
                  <button class="ed-xbtn ed-ai-go" data-ai="remove" title="erase what's masked, fill from surroundings">🧽 remove</button>
                </div>
                <div class="ed-side-h">or · extend the scene</div>
                <div class="ed-ai-extend">
                  <button class="ed-xbtn ed-ai-ext" data-ext="up" title="extend upward">▲</button>
                  <button class="ed-xbtn ed-ai-ext" data-ext="left" title="extend left">◀</button>
                  <button class="ed-xbtn ed-ai-ext" data-ext="right" title="extend right">▶</button>
                  <button class="ed-xbtn ed-ai-ext" data-ext="down" title="extend downward">▼</button>
                </div>
              </div>
              <div class="ed-ai-status"></div>
            </div>
          </section>
          <section class="ed-panel" data-panel="reimage" hidden><header class="ed-panel-head"><span class="ed-panel-ico">♻️</span><span class="ed-panel-title">Re-imagine</span><button class="ed-panel-info" title="show / hide this tip">ⓘ</button></header>
            <div class="ed-panel-body">
              <div class="ed-ai-card ed-ri-card"></div>
              <div class="ed-tip" data-tip="reimage"></div>
              ${beanHTML({ denoise: true, styleRef: true })}
              <div class="ed-side-h">prompt — how to change it</div>
              <textarea class="ed-ri-prompt" rows="2" placeholder="e.g. make this Arcane · photorealistic · golden hour"></textarea>
              <div data-ai-card="sdxl"><div class="ed-ai-row"><button class="ed-xbtn ed-ri-go" title="image-to-image: re-imagine the whole canvas at the denoise you set">♻️ re-imagine</button></div></div>
              <div class="ed-ai-status ed-ri-status"></div>
            </div>
          </section>
          <section class="ed-panel" data-panel="fairy" hidden><header class="ed-panel-head"><span class="ed-panel-ico">🪄</span><span class="ed-panel-title">Create</span><button class="ed-panel-info" title="show / hide this tip">ⓘ</button></header>
            <div class="ed-panel-body">
              <div class="ed-tip" data-tip="fairy"></div>
              <div class="ed-ai-card ed-fx-card"></div>
              ${beanHTML({ size: true })}
              
              <label class="ed-fx-match"><input type="checkbox" class="ed-fx-match-cb"> 🎨 match my pic's style <em>(SDXL)</em></label>
              <div class="ed-fx-matchrow" hidden><span>strength</span><input type="range" class="ed-fx-match-s" min="0.2" max="1" step="0.05" value="0.6"><span class="ed-fx-match-sv">0.60</span></div>
              
              <div class="ed-side-h" data-ai-card="sdxl">a reference picture <em>— its look and/or its pose</em></div>
              <button class="ed-xbtn ed-fx-ref-add" data-ai-card="sdxl" title="load a reference — borrow its style and/or lock the new object to its pose. it is NOT redrawn (that's ♻️ Re-imagine).">🖼 load a reference pic</button>
              <div class="ed-fx-ref-on" data-ai-card="sdxl" hidden>
                <div class="ed-ref-src"><img class="ed-ref-thumb ed-fx-ref-thumb" alt="reference"><button class="ed-ref-x ed-fx-ref-x" title="remove reference">✕</button></div>
                <label class="ed-fx-reflook"><input type="checkbox" class="ed-fx-reflook-cb"> 🎨 borrow its look <em>— its palette &amp; style</em></label>
                <div class="ed-fx-lookrow" hidden><span>strength</span><input type="range" class="ed-fx-reflook-s" min="0.2" max="1" step="0.05" value="0.6"><span class="ed-fx-reflook-sv">0.60</span></div>
                <label class="ed-fx-lockpose"><input type="checkbox" class="ed-fx-lockpose-cb"> 🔒 lock its pose <em>— its shape &amp; angle</em></label>
                <div class="ed-fx-lockrow" hidden><span>pose grip</span><input type="range" class="ed-fx-lockpose-s" min="0.2" max="1.2" step="0.05" value="0.6"><span class="ed-fx-lockpose-sv">0.60</span></div>
              </div>
              <div class="ed-side-h">① make — what to add <em>(or describe the reference)</em></div>
              <textarea class="ed-fx-prompt" rows="2" placeholder="a glowing fairy · a crow · this hat, cartoon style"></textarea>
              <div class="ed-ai-row"><button class="ed-xbtn ed-fx-btn ed-fx-make">✨ make it</button></div>
              <div class="ed-fx-stage" hidden>
                <div class="ed-side-h">② cut it out — check the edges</div>
                <div class="ed-fx-tools"><button class="ed-fx-seltool on" data-fxtool="box" title="box — drag a rectangle to crop">▭ box</button><button class="ed-fx-seltool" data-fxtool="oval" title="oval — drag an ellipse, keeps inside">⬭ oval</button><button class="ed-fx-seltool" data-fxtool="wand" title="magic wand — click a colour to erase that patch">✨ wand</button></div>
                <div class="ed-fx-preview"><img class="ed-fx-img" alt="created"></div>
                <div class="ed-fx-selbar" hidden><button class="ed-fx-selkeep" title="keep the selection, drop the rest">keep</button><button class="ed-fx-selcut" title="cut the selection out (erase inside)">cut out</button><button class="ed-fx-selx" title="clear the selection">✕</button></div>
                <div class="ed-ai-row"><button class="ed-xbtn ed-fx-btn ed-fx-cut">✂️ cut out</button><button class="ed-xbtn ed-fx-btn ed-fx-remake" title="generate a fresh one">↻ remake</button></div>
                <div class="ed-ai-row"><button class="ed-xbtn ed-fx-btn ed-fx-tighten" title="crop in closer — tap again for tighter">⤢ crop closer</button><button class="ed-xbtn ed-fx-btn ed-fx-back" title="undo the last crop">⤺ back</button></div>
              </div>
              <div class="ed-fx-place" hidden>
                <div class="ed-side-h">③ drop it in — then drag to place</div>
                <div class="ed-ai-row"><button class="ed-xbtn ed-fx-btn ed-fx-drop">🧚 place it</button></div>
              </div>
              <div class="ed-fx-status"></div>
            </div>
          </section>
        </div>
        <div class="ed-stage">
          <div class="ed-zoom">
            <button class="ed-zb" data-z="out" title="zoom out">−</button>
            <span class="ed-zoom-v">100%</span>
            <button class="ed-zb" data-z="in" title="zoom in">+</button>
            <button class="ed-zb ed-zfit" data-z="fit" title="fit to screen">fit</button>
          </div>
          <div class="ed-scroll">
            <div class="ed-wrap">
              <canvas class="base"></canvas><canvas class="ink"></canvas><canvas class="mask"></canvas><canvas class="ov"></canvas>
            </div>
          </div>
        </div>
        <div class="ed-dock" data-side="right"></div>
        <div class="ed-dock" data-side="bottom"></div>
      </div>
    </div>`

    ed.wrap = ed.host.querySelector('.ed-wrap')
    ed.base = ed.host.querySelector('canvas.base'); ed.ink = ed.host.querySelector('canvas.ink'); ed.mask = ed.host.querySelector('canvas.mask'); ed.ov = ed.host.querySelector('canvas.ov')
    ;[ed.base, ed.ink, ed.mask, ed.ov].forEach(c => { c.width = W; c.height = H })
    ed.bctx = ed.base.getContext('2d'); ed.ictx = ed.ink.getContext('2d'); ed.mctx = ed.mask.getContext('2d'); ed.octx = ed.ov.getContext('2d')
    ed.maskW = MASKW.med
    ed.original = img
    fitStage(); window.addEventListener('resize', fitStage)
    renderBase(); renderOverlay()
    wireBar(); wirePanels(); wirePointer(); wireAI()
    paintTips()
    const tipsOn = (localStorage.getItem('leo_edit_tips') || '1') !== '0'   
    ed.host.querySelector('.ed').classList.toggle('ed-tips', tipsOn)
    const ib = ed.host.querySelector('.ed-infobtn'); if (ib) ib.classList.toggle('on', tipsOn)
    selectTool('select')
    pushUndo()
  }

  function labelOf(t) { return { select: 'pick', pen: 'pen', mark: 'mark', line: 'line', arrow: 'arrow', rect: 'rect', oval: 'oval', text: 'text', blur: 'blur', erase: 'erase', insert: 'insert', crop: 'crop' }[t] || t }

  function fitStage() {
    if (!ed || !ed.wrap) return
    const stage = ed.host.querySelector('.ed-scroll'); if (!stage) return
    const aw = stage.clientWidth - 36, ah = stage.clientHeight - 36
    const base = Math.min(aw / ed.W, ah / ed.H, 1)
    const s = base * (ed.zoom || 1)                 
    ed.wrap.style.width = Math.round(ed.W * s) + 'px'
    ed.wrap.style.height = Math.round(ed.H * s) + 'px'
    const v = ed.host.querySelector('.ed-zoom-v'); if (v) v.textContent = Math.round(s * 100) + '%'
  }
  
  function edZoomAt(clientX, clientY, factor) {
    const scroll = ed.host.querySelector('.ed-scroll'), before = ed.wrap.getBoundingClientRect()
    const fx = Math.min(1, Math.max(0, (clientX - before.left) / before.width)), fy = Math.min(1, Math.max(0, (clientY - before.top) / before.height))
    ed.zoom = Math.max(1, Math.min(8, (ed.zoom || 1) * factor))
    fitStage()
    const after = ed.wrap.getBoundingClientRect()
    scroll.scrollLeft += (after.left + fx * after.width) - clientX
    scroll.scrollTop += (after.top + fy * after.height) - clientY
  }

  
  function pt(e) { const r = ed.base.getBoundingClientRect(); return { x: (e.clientX - r.left) * (ed.W / r.width), y: (e.clientY - r.top) * (ed.H / r.height) } }

  
  
  
  const clampByte = v => (v < 0 ? 0 : v > 255 ? 255 : v)
  function filterPixel(name, r, g, b) {
    const L = 0.2126 * r + 0.7152 * g + 0.0722 * b
    switch (name) {
      case 'bw': return [L, L, L]
      case 'sepia': {
        const a = 0.9
        return [r + (0.393*r+0.769*g+0.189*b - r) * a, g + (0.349*r+0.686*g+0.168*b - g) * a, b + (0.272*r+0.534*g+0.131*b - b) * a]
      }
      case 'warm': {                                   
        const a = 0.28
        let R = r + (0.393*r+0.769*g+0.189*b - r) * a, G = g + (0.349*r+0.686*g+0.168*b - g) * a, B = b + (0.272*r+0.534*g+0.131*b - b) * a
        const Lw = 0.2126*R+0.7152*G+0.0722*B, s = 1.2
        return [(Lw + (R-Lw)*s) * 1.06, (Lw + (G-Lw)*s) * 1.01, (Lw + (B-Lw)*s) * 0.92]
      }
      case 'cool': {                                   
        const s = 1.08
        return [(L + (r-L)*s) * 0.96, (L + (g-L)*s) * 1.03, (L + (b-L)*s) * 1.13]
      }
      case 'fade': {                                   
        const co = 0.82, s = 0.78
        let R = (r-128)*co+128, G = (g-128)*co+128, B = (b-128)*co+128
        const Lf = 0.2126*R+0.7152*G+0.0722*B
        return [(Lf + (R-Lf)*s + 14) * 1.05, (Lf + (G-Lf)*s + 14) * 1.05, (Lf + (B-Lf)*s + 14) * 1.05]
      }
      case 'vivid': {                                  
        const s = 1.55, co = 1.12
        return [((L + (r-L)*s) - 128)*co+128, ((L + (g-L)*s) - 128)*co+128, ((L + (b-L)*s) - 128)*co+128]
      }
      case 'noir': { const c = 1.5, v = (L - 128) * c + 128; return [v, v, v] }   
      case 'film': {                                   
        const co = 1.06; let R = (r - 128)*co + 128, G = (g - 128)*co + 128, B = (b - 128)*co + 128
        const t = (L - 128) / 128; R += t * 9; B -= t * 7
        const Lf = 0.2126*R+0.7152*G+0.0722*B, s = 0.9
        return [Lf + (R-Lf)*s, Lf + (G-Lf)*s, Lf + (B-Lf)*s]
      }
      case 'matte': {                                  
        const co = 0.78, s = 0.82; let R = (r-128)*co + 128, G = (g-128)*co + 128, B = (b-128)*co + 128
        const Lm = 0.2126*R+0.7152*G+0.0722*B
        return [Lm + (R-Lm)*s + 16, Lm + (G-Lm)*s + 16, Lm + (B-Lm)*s + 12]
      }
      case 'punch': {                                  
        const s = 1.8, co = 1.2
        return [((L + (r-L)*s) - 128)*co+128, ((L + (g-L)*s) - 128)*co+128, ((L + (b-L)*s) - 128)*co+128]
      }
      case 'dusk': {                                   
        const s = 0.82; let R = (L + (r-L)*s) * 0.95, G = (L + (g-L)*s) * 0.93, B = (L + (b-L)*s) * 1.08
        return [(R-128)*1.05+128 - 6, (G-128)*1.05+128 - 6, (B-128)*1.05+128 + 3]
      }
      default: return [r, g, b]
    }
  }
  function renderBase() {
    const { bctx, original, W, H, adj } = ed
    bctx.filter = 'none'
    bctx.clearRect(0, 0, W, H)
    bctx.drawImage(original, 0, 0, W, H)
    const preset = ed.filter && ed.filter !== 'none' ? ed.filter : null
    if (!adj.b && !adj.c && !adj.s && !adj.w && !adj.hi && !adj.sh && !preset) return   
    const br = 1 + adj.b / 130, co = 1 + adj.c / 110, sa = 1 + adj.s / 110
    const tone = (adj.sh || adj.hi) ? toneLUT(adj.sh, adj.hi) : null
    const id = bctx.getImageData(0, 0, W, H), d = id.data
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i], g = d[i + 1], b = d[i + 2]
      if (br !== 1) { r *= br; g *= br; b *= br }
      if (co !== 1) { r = (r - 128) * co + 128; g = (g - 128) * co + 128; b = (b - 128) * co + 128 }
      if (sa !== 1) { const L = 0.2126*r+0.7152*g+0.0722*b; r = L + (r - L) * sa; g = L + (g - L) * sa; b = L + (b - L) * sa }
      if (adj.w) { const wv = adj.w / 100 * 24; r += wv; b -= wv }   
      if (preset) { const o = filterPixel(preset, r, g, b); r = o[0]; g = o[1]; b = o[2] }
      if (tone) { r = tone[clampByte(r) | 0]; g = tone[clampByte(g) | 0]; b = tone[clampByte(b) | 0] }
      d[i] = clampByte(r); d[i + 1] = clampByte(g); d[i + 2] = clampByte(b)
    }
    bctx.putImageData(id, 0, 0)
  }
  
  
  function pixelFn(adj, preset) {
    adj = adj || {}; preset = preset && preset !== 'none' ? preset : null
    const br = 1 + (adj.b || 0) / 130, co = 1 + (adj.c || 0) / 110, sa = 1 + (adj.s || 0) / 110
    const tone = (adj.sh || adj.hi) ? toneLUT(adj.sh || 0, adj.hi || 0) : null
    return (r, g, b) => {
      if (br !== 1) { r *= br; g *= br; b *= br }
      if (co !== 1) { r = (r - 128) * co + 128; g = (g - 128) * co + 128; b = (b - 128) * co + 128 }
      if (sa !== 1) { const L = 0.2126*r+0.7152*g+0.0722*b; r = L + (r - L) * sa; g = L + (g - L) * sa; b = L + (b - L) * sa }
      if (adj.w) { const wv = adj.w / 100 * 24; r += wv; b -= wv }
      if (preset) { const o = filterPixel(preset, r, g, b); r = o[0]; g = o[1]; b = o[2] }
      if (tone) { r = tone[clampByte(r) | 0]; g = tone[clampByte(g) | 0]; b = tone[clampByte(b) | 0] }
      return [clampByte(r), clampByte(g), clampByte(b)]
    }
  }
  function toneLUT(shadows, highlights) {
    const sh = shadows / 100, hi = highlights / 100, lut = new Uint8ClampedArray(256)
    for (let i = 0; i < 256; i++) {
      const t = i / 255
      const ws = smooth(0.5, 0.0, t)   
      const wh = smooth(0.5, 1.0, t)   
      let v = t + sh * 0.5 * ws - hi * 0.5 * wh
      lut[i] = Math.round(clamp(v, 0, 1) * 255)
    }
    return lut
  }

  
  function renderOverlay() {
    const { octx, W, H } = ed
    octx.clearRect(0, 0, W, H)
    for (const o of ed.objects) drawObject(octx, o)
    if (ed.preview) drawShape(octx, ed.preview)
    if (ed.sel && !ed.sel._editing) drawHandles(octx, ed.sel)
    if (ed.crop) drawCrop(octx, ed.crop)
  }
  function wrapText(ctx, text, maxW) {   
    if (!text) return ['']
    const words = String(text).split(/\s+/), lines = []; let line = ''
    for (const w of words) { const test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w } else line = test }
    if (line) lines.push(line)
    return lines.length ? lines : ['']
  }
  function drawObject(ctx, o) {
    if (o._editing) return   
    if (o.type === 'text') {
      ctx.save(); ctx.font = `${o.size}px ${o.font || 'system-ui'}`; ctx.textBaseline = 'top'
      const w = o.w || Math.max(40, ctx.measureText(o.text || ' ').width), lh = o.size * 1.25
      ctx.lineWidth = Math.max(2, o.size / 8); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.fillStyle = o.color
      wrapText(ctx, o.text, w).forEach((ln, i) => { const y = o.y + i * lh; ctx.strokeText(ln, o.x, y); ctx.fillText(ln, o.x, y) })
      ctx.restore()
    } else if (o.type === 'sticker' && o.img) {
      ctx.save(); ctx.globalAlpha = o.alpha == null ? 1 : o.alpha
      ctx.translate(o.x + o.w / 2, o.y + o.h / 2); ctx.rotate(o.angle || 0)
      ctx.drawImage(o.img, -o.w / 2, -o.h / 2, o.w, o.h); ctx.restore()
    }
  }
  function objBox(o) {
    if (o.type === 'text') { ed.octx.font = `${o.size}px ${o.font || 'system-ui'}`; const w = o.w || Math.max(40, ed.octx.measureText(o.text || ' ').width); const lh = o.size * 1.25, lines = Math.max(1, wrapText(ed.octx, o.text, w).length); return { x: o.x, y: o.y, w, h: lines * lh } }
    return { x: o.x, y: o.y, w: o.w, h: o.h }
  }
  
  function drawHandles(ctx, o) {
    const b = objBox(o), R = b.x + b.w, B = b.y + b.h, MX = b.x + b.w / 2, MY = b.y + b.h / 2
    const s = cropScale() || 1, r = 9 / s   
    ctx.save(); ctx.strokeStyle = '#c9b3ff'; ctx.lineWidth = 2 / s; ctx.setLineDash([6 / s, 4 / s]); ctx.strokeRect(b.x, b.y, b.w, b.h); ctx.setLineDash([])
    ;[[b.x, b.y], [R, b.y], [b.x, B], [R, B], [MX, b.y], [MX, B], [b.x, MY], [R, MY]].forEach(([hx, hy]) => {
      ctx.beginPath(); ctx.arc(hx, hy, r, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3 / s; ctx.strokeStyle = '#7a5cff'; ctx.stroke()
    })
    ctx.restore()
  }
  
  function handleAt(o, p) {
    const b = objBox(o), R = b.x + b.w, B = b.y + b.h, MX = b.x + b.w / 2, MY = b.y + b.h / 2, hs = 13 / (cropScale() || 1)
    const near = (hx, hy) => Math.abs(p.x - hx) < hs && Math.abs(p.y - hy) < hs
    if (near(b.x, b.y)) return 'nw'; if (near(R, b.y)) return 'ne'; if (near(b.x, B)) return 'sw'; if (near(R, B)) return 'se'
    if (near(MX, b.y)) return 'n'; if (near(MX, B)) return 's'; if (near(b.x, MY)) return 'w'; if (near(R, MY)) return 'e'
    if (p.x >= b.x && p.x <= R && p.y >= b.y && p.y <= B) return 'move'
    return null
  }
  
  function resizeObj(o, handle, p, st) {
    const right = handle.includes('e'), left = handle.includes('w'), down = handle.includes('s'), up = handle.includes('n')
    if (o.type === 'sticker') {   
      const b0 = st.box; let x = b0.x, y = b0.y, w = b0.w, h = b0.h
      const isCorner = (right || left) && (up || down)
      if (right) w = Math.max(10, p.x - b0.x); if (left) { w = Math.max(10, b0.x + b0.w - p.x); x = p.x }
      if (down) h = Math.max(10, p.y - b0.y); if (up) { h = Math.max(10, b0.y + b0.h - p.y); y = p.y }
      if (isCorner) {   
        const ratio = b0.w / b0.h
        if (w / b0.w >= h / b0.h) h = w / ratio; else w = h * ratio
        if (left) x = b0.x + b0.w - w        
        if (up) y = b0.y + b0.h - h
      }
      o.x = x; o.y = y; o.w = w; o.h = h
    } else {   
      const isCorner = (right || left) && (up || down)
      if (isCorner) { const k = Math.max(0.12, Math.max(12, p.x - o.x) / st.box.w); o.w = Math.max(40, st.box.w * k); o.size = Math.max(8, st.size * k) }
      else if (left) { o.w = Math.max(40, st.box.x + st.box.w - p.x); o.x = p.x }
      else if (right) { o.w = Math.max(40, p.x - o.x) }
      else { o.size = Math.max(8, st.size * Math.max(0.12, Math.max(12, p.y - o.y) / st.box.h)) }
    }
  }

  
  function drawShape(ctx, s) {
    ctx.save(); ctx.strokeStyle = s.color; ctx.lineWidth = s.width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    if (s.type === 'line' || s.type === 'arrow') {
      ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke()
      if (s.type === 'arrow') { const a = Math.atan2(s.y2 - s.y1, s.x2 - s.x1), L = Math.max(10, s.width * 5)
        ctx.fillStyle = s.color; ctx.beginPath(); ctx.moveTo(s.x2, s.y2)
        ctx.lineTo(s.x2 - L * Math.cos(a - 0.4), s.y2 - L * Math.sin(a - 0.4)); ctx.lineTo(s.x2 - L * Math.cos(a + 0.4), s.y2 - L * Math.sin(a + 0.4)); ctx.closePath(); ctx.fill() }
    } else {
      const x = Math.min(s.x1, s.x2), y = Math.min(s.y1, s.y2), w = Math.abs(s.x2 - s.x1), h = Math.abs(s.y2 - s.y1)
      if (s.type === 'rect') ctx.strokeRect(x, y, w, h)
      else { ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); ctx.stroke() }
    }
    ctx.restore()
  }

  
  function wirePointer() {
    const ov = ed.ov
    const scroll = ed.host.querySelector('.ed-scroll')
    let drawing = false, path = null, start = null, grab = null, resizing = false, panning = false, panStart = null
    ov.addEventListener('pointerdown', e => {
      ov.setPointerCapture(e.pointerId); const p = pt(e); const T = ed.tool
      if (ed.crop) { return cropDown(p) }
      if (T === 'pan') { panning = true; panStart = { x: e.clientX, y: e.clientY, sl: scroll.scrollLeft, st: scroll.scrollTop }; ov.style.cursor = 'grabbing'; return }
      if (T === 'select' || T === 'erase') {
        const hit0 = hitObject(p)
        if (T === 'erase') {
          if (hit0) { spliceObj(hit0); pushUndo(); return }   
          drawing = true; path = [p]; eraseInk(path); return  
        }
        let hnd = ed.sel ? handleAt(ed.sel, p) : null          
        const hit = hnd ? ed.sel : hit0
        if (hit) {
          ed.sel = hit; hnd = hnd || handleAt(hit, p) || 'move'
          if (hnd === 'move') grab = { dx: p.x - hit.x, dy: p.y - hit.y }
          else resizing = { handle: hnd, st: { box: objBox(hit), size: hit.size, sx: hit.sx || 1, sy: hit.sy || 1 } }
        } else ed.sel = null
        syncTextCtrls(); renderOverlay(); return
      }
      if (T === 'text') {                                   
        let hnd = ed.sel && ed.sel.type === 'text' ? handleAt(ed.sel, p) : null
        const hit = hnd ? ed.sel : hitObject(p)
        if (hit && hit.type === 'text') {
          ed.sel = hit; hnd = hnd || handleAt(hit, p) || 'move'
          if (hnd === 'move') grab = { dx: p.x - hit.x, dy: p.y - hit.y }
          else resizing = { handle: hnd, st: { box: objBox(hit), size: hit.size, sx: hit.sx || 1, sy: hit.sy || 1 } }
          syncTextCtrls(); renderOverlay(); return
        }
        newTextBox(p); return
      }
      if (T === 'aimask') { drawing = true; path = [p]; maskStroke(path); return }   
      if (T === 'pen' || T === 'mark') { drawing = true; path = [p]; return }
      
      drawing = true; start = p; ed.preview = { type: T === 'blur' ? 'rect' : T, x1: p.x, y1: p.y, x2: p.x, y2: p.y, color: ed.color, width: ed.width, _blur: T === 'blur' }
    })
    ov.addEventListener('dblclick', e => {   
      const p = pt(e), hit = hitObject(p)
      if (hit && hit.type === 'text') { ed.sel = hit; placeText(p, hit) }
    })
    ov.addEventListener('pointermove', e => {
      if (panning) { scroll.scrollLeft = panStart.sl - (e.clientX - panStart.x); scroll.scrollTop = panStart.st - (e.clientY - panStart.y); return }
      const p = pt(e)
      if (ed.crop) { return cropMove(p) }
      if (resizing && ed.sel) { resizeObj(ed.sel, resizing.handle, p, resizing.st); renderOverlay(); return }
      if (grab && ed.sel) { ed.sel.x = p.x - grab.dx; ed.sel.y = p.y - grab.dy; renderOverlay(); return }
      if (!drawing) return
      if (ed.tool === 'erase') { path.push(p); eraseInk(path) }
      else if (ed.tool === 'aimask') { path.push(p); maskStroke(path) }
      else if (ed.tool === 'pen' || ed.tool === 'mark') { path.push(p); strokeLive(path) }
      else if (ed.preview) { ed.preview.x2 = p.x; ed.preview.y2 = p.y; if (e.shiftKey) squareify(ed.preview); renderOverlay() }
    })
    ov.addEventListener('pointerup', e => {
      if (panning) { panning = false; ov.style.cursor = 'grab'; return }
      if (ed.crop) { cropUp(); return }
      if (grab || resizing) { grab = resizing = null; pushUndo(); return }
      if (!drawing) return; drawing = false
      if (ed.tool === 'erase') { pushUndo() }
      else if (ed.tool === 'aimask') {   }
      else if (ed.tool === 'pen') { commitPen(path); pushUndo() }
      else if (ed.tool === 'mark') { commitMark(path); pushUndo() }
      else if (ed.preview) { ed.preview._blur ? commitBlur(ed.preview) : commitShape(ed.preview); ed.preview = null; renderOverlay(); pushUndo() }
      path = null
    })
  }
  function squareify(s) { const dx = s.x2 - s.x1, dy = s.y2 - s.y1, m = Math.max(Math.abs(dx), Math.abs(dy)); s.x2 = s.x1 + Math.sign(dx || 1) * m; s.y2 = s.y1 + Math.sign(dy || 1) * m }

  
  function strokeLive(path) { renderOverlay(); penPath(ed.octx, path, ed.color, ed.width, 'source-over', 1) }
  function commitPen(path) { penPath(ed.ictx, path, ed.color, ed.width, 'source-over', 1); ed.preview = null; renderOverlay() }
  function commitMark(path) { penPath(ed.ictx, path, ed.color, 20, 'multiply', 1, true); ed.preview = null; renderOverlay() }
  function penPath(ctx, path, color, w, gco, alpha, hl) {
    if (path.length < 1) return
    ctx.save(); ctx.globalCompositeOperation = gco; ctx.globalAlpha = alpha; ctx.strokeStyle = hl ? hexA(color, .4) : color
    ctx.lineWidth = w; ctx.lineCap = hl ? 'butt' : 'round'; ctx.lineJoin = 'round'
    ctx.beginPath(); ctx.moveTo(path[0].x, path[0].y)
    for (let i = 1; i < path.length - 1; i++) { const mx = (path[i].x + path[i + 1].x) / 2, my = (path[i].y + path[i + 1].y) / 2; ctx.quadraticCurveTo(path[i].x, path[i].y, mx, my) }
    if (path.length > 1) ctx.lineTo(path[path.length - 1].x, path[path.length - 1].y)
    ctx.stroke(); ctx.restore()
  }
  function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})` }
  
  function eraseInk(path) { penPath(ed.ictx, path, '#000000', 26, 'destination-out', 1) }

  function commitShape(s) { drawShape(ed.ictx, s) }
  function commitBlur(s) {
    const x = Math.round(Math.min(s.x1, s.x2)), y = Math.round(Math.min(s.y1, s.y2)), w = Math.round(Math.abs(s.x2 - s.x1)), h = Math.round(Math.abs(s.y2 - s.y1))
    if (w < 4 || h < 4) return
    const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h; const tctx = tmp.getContext('2d')
    tctx.drawImage(ed.base, x, y, w, h, 0, 0, w, h)   
    boxBlur(tctx, w, h, Math.max(3, Math.round(Math.min(w, h) / 22)))   
    ed.ictx.drawImage(tmp, x, y)
  }
  
  function boxBlur(ctx, w, h, r) {
    const img = ctx.getImageData(0, 0, w, h), s = img.data, t = new Uint8ClampedArray(s.length), denom = 2 * r + 1
    for (let y = 0; y < h; y++) for (let c = 0; c < 4; c++) {
      let sum = 0
      for (let k = -r; k <= r; k++) sum += s[(y * w + clamp(k, 0, w - 1)) * 4 + c]
      for (let x = 0; x < w; x++) {
        t[(y * w + x) * 4 + c] = sum / denom
        sum += s[(y * w + clamp(x + r + 1, 0, w - 1)) * 4 + c] - s[(y * w + clamp(x - r, 0, w - 1)) * 4 + c]
      }
    }
    for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) {
      let sum = 0
      for (let k = -r; k <= r; k++) sum += t[(clamp(k, 0, h - 1) * w + x) * 4 + c]
      for (let y = 0; y < h; y++) {
        s[(y * w + x) * 4 + c] = sum / denom
        sum += t[(clamp(y + r + 1, 0, h - 1) * w + x) * 4 + c] - t[(clamp(y - r, 0, h - 1) * w + x) * 4 + c]
      }
    }
    ctx.putImageData(img, 0, 0)
  }

  
  
  function placeText(p, existing) {
    const o0 = existing || null
    const scale = ed.base.getBoundingClientRect().width / ed.W   
    const size = o0 ? o0.size : ed.textSize, color = o0 ? o0.color : ed.color, font = o0 ? (o0.font || ed.textFont) : ed.textFont
    const px = o0 ? o0.x : p.x, py = o0 ? o0.y : p.y
    const inp = document.createElement('input'); inp.className = 'ed-textin'; inp.type = 'text'
    
    inp.style.left = (px * scale) + 'px'; inp.style.top = (py * scale) + 'px'
    inp.style.color = color; inp.style.fontFamily = font; inp.style.fontSize = Math.max(12, size * scale) + 'px'; if (o0 && o0.w) inp.style.width = Math.max(60, o0.w * scale) + 'px'
    if (o0) { inp.value = o0.text; o0._editing = true; renderOverlay() }   
    ed.wrap.appendChild(inp); setTimeout(() => { inp.focus(); inp.select() }, 10)
    const commit = () => { const t = inp.value.trim(); inp.remove(); let changed = false
      if (o0) {   
        o0._editing = false
        if (t) { o0.text = t; ed.sel = o0 } else { spliceObj(o0); ed.sel = null }
        changed = true
      } else if (t) {   
        const o = { type: 'text', x: p.x, y: p.y, text: t, w: Math.max(160, Math.round((ed.W || 800) * 0.45)), size: ed.textSize, color: ed.color, font: ed.textFont }
        ed.objects.push(o); ed.sel = o; changed = true
      }
      ed.tool = 'select'; syncTools(); syncTextCtrls(); renderOverlay(); if (changed) pushUndo() }
    inp.addEventListener('blur', commit)
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); if (e.key === 'Escape') { inp.value = o0 ? o0.text : ''; inp.blur() } })
  }

  
  
  async function doInsert() {
    if (!invoke) return
    let path; try { path = await invoke('pick_image') } catch (_) { return }
    if (!path) return
    let url; try { url = await invoke('read_b64', { path }) } catch (e) { toast('could not load that image'); return }
    const im = new Image()
    im.onload = () => {
      const w = Math.min(im.naturalWidth, ed.W * 0.4), h = w * (im.naturalHeight / im.naturalWidth)
      ed.objects.push({ type: 'sticker', img: im, x: (ed.W - w) / 2, y: (ed.H - h) / 2, w, h, alpha: 1, angle: 0 })
      ed.sel = ed.objects[ed.objects.length - 1]; ed.tool = 'select'; syncTools(); renderOverlay(); pushUndo()
    }
    im.onerror = () => toast('could not read that image')
    im.src = url
  }

  function hitObject(p) { for (let i = ed.objects.length - 1; i >= 0; i--) { const b = objBox(ed.objects[i]); if (p.x >= b.x - 4 && p.x <= b.x + b.w + 4 && p.y >= b.y - 4 && p.y <= b.y + b.h + 4) return ed.objects[i] } return null }
  function spliceObj(o) { const i = ed.objects.indexOf(o); if (i >= 0) ed.objects.splice(i, 1); if (ed.sel === o) ed.sel = null; renderOverlay() }

  
  function startCrop() {
    if (ed.cropBase === undefined) { ed.cropBase = null; ed.cropOrient = 'land' }
    if (!ed.cropShape) ed.cropShape = 'rect'
    if (!ed.cropMode) ed.cropMode = 'keep'
    applyCropRatio()
    initCropSel()
    renderOverlay(); showCropBar()
  }
  function initCropSel() {
    if (ed.cropShape === 'lasso') { ed.crop = { path: [], drawing: false } }
    else if (ed.cropShape === 'wand') { ed.crop = { mask: null, preview: null, drawing: false } }
    else { ed.crop = { x: ed.W * 0.15, y: ed.H * 0.15, w: ed.W * 0.7, h: ed.H * 0.7, grab: null }; if (ed.cropRatio) reshapeCrop() }
  }
  function setCropShape(s) { ed.cropShape = s; initCropSel(); updateCropBar(); renderOverlay() }
  function applyCropRatio() { ed.cropRatio = ed.cropBase == null ? null : (ed.cropOrient === 'port' ? 1 / ed.cropBase : ed.cropBase) }
  
  function cropScale() { const r = ed.base && ed.base.getBoundingClientRect(); return (r && r.width) ? r.width / ed.W : 1 }
  
  function cropHit(p) {
    const c = ed.crop, R = 24 / cropScale()
    const cs = { nw: [c.x, c.y], ne: [c.x + c.w, c.y], sw: [c.x, c.y + c.h], se: [c.x + c.w, c.y + c.h] }
    for (const k in cs) if (Math.hypot(p.x - cs[k][0], p.y - cs[k][1]) < R) return k
    if (p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h) return 'move'
    return null
  }
  function cropDown(p) {
    if (ed.cropShape === 'lasso') { ed.crop = ed.crop || { path: [] }; ed.crop.path = [{ x: clamp(p.x, 0, ed.W), y: clamp(p.y, 0, ed.H) }]; ed.crop.drawing = true; renderOverlay(); return }
    if (ed.cropShape === 'wand') {
      const wx = clamp(Math.round(p.x), 0, ed.W - 1), wy = clamp(Math.round(p.y), 0, ed.H - 1)
      ed.crop.srcData = ed.bctx.getImageData(0, 0, ed.W, ed.H).data       
      ed.crop.seedIdx = wy * ed.W + wx; ed.crop.origin = { x: p.x, y: p.y }; ed.crop.drawing = true
      computeWand(20); return                                            
    }
    const c = ed.crop, hit = cropHit(p)
    if (hit === 'move') { c.grab = { mode: 'move', dx: p.x - c.x, dy: p.y - c.y }; return }
    if (hit) {   
      const anch = { nw: [c.x + c.w, c.y + c.h], ne: [c.x, c.y + c.h], sw: [c.x + c.w, c.y], se: [c.x, c.y] }[hit]
      c.grab = { mode: 'corner', ax: anch[0], ay: anch[1] }; return
    }
    
    c.x = p.x; c.y = p.y; c.w = 0; c.h = 0; c.grab = { mode: 'corner', ax: p.x, ay: p.y }
  }
  function cropMove(p) {
    if (ed.cropShape === 'lasso') { if (!ed.crop || !ed.crop.drawing) return; ed.crop.path.push({ x: clamp(p.x, 0, ed.W), y: clamp(p.y, 0, ed.H) }); renderOverlay(); return }
    if (ed.cropShape === 'wand') {
      if (!ed.crop || !ed.crop.drawing) return
      const dist = Math.hypot(p.x - ed.crop.origin.x, p.y - ed.crop.origin.y)
      ed.crop._pendTol = clamp(Math.round(16 + dist * 0.6), 4, 160)                 
      if (!ed.crop._raf) ed.crop._raf = requestAnimationFrame(() => { if (!ed.crop) return; ed.crop._raf = null; computeWand(ed.crop._pendTol) })   
      return
    }
    const c = ed.crop; if (!c.grab) return          
    if (c.grab.mode === 'move') {
      c.x = Math.max(0, Math.min(ed.W - c.w, p.x - c.grab.dx))
      c.y = Math.max(0, Math.min(ed.H - c.h, p.y - c.grab.dy))
    } else {                                          
      const ax = c.grab.ax, ay = c.grab.ay; let w = p.x - ax, h = p.y - ay
      if (ed.cropRatio) { const aw = Math.abs(w), ah = Math.abs(h); if (aw / ed.cropRatio > ah) h = (h < 0 ? -1 : 1) * aw / ed.cropRatio; else w = (w < 0 ? -1 : 1) * ah * ed.cropRatio }
      c.x = Math.min(ax, ax + w); c.y = Math.min(ay, ay + h); c.w = Math.abs(w); c.h = Math.abs(h)
    }
    c.x = Math.max(0, c.x); c.y = Math.max(0, c.y)   
    if (c.x + c.w > ed.W) c.w = ed.W - c.x
    if (c.y + c.h > ed.H) c.h = ed.H - c.y
    renderOverlay()
  }
  function cropUp() {
    if (ed.cropShape === 'lasso') { if (ed.crop) ed.crop.drawing = false; renderOverlay(); return }
    if (ed.cropShape === 'wand') { if (ed.crop) { ed.crop.drawing = false; if (ed.crop._raf) { cancelAnimationFrame(ed.crop._raf); ed.crop._raf = null; computeWand(ed.crop._pendTol || ed.crop.tol || 20) } } return }
    if (ed.crop) ed.crop.grab = null    
  }
  
  function reshapeCrop() {
    if (ed.cropShape === 'lasso') return
    const c = ed.crop, r = ed.cropRatio; if (!r || !c) return
    const cx = c.x + c.w / 2, cy = c.y + c.h / 2
    let w = c.w, h = w / r
    if (h > ed.H) { h = ed.H; w = h * r }
    if (w > ed.W) { w = ed.W; h = w / r }
    c.w = w; c.h = h; c.x = Math.max(0, Math.min(ed.W - w, cx - w / 2)); c.y = Math.max(0, Math.min(ed.H - h, cy - h / 2))
    renderOverlay()
  }
  function updateCropBar() {
    const bar = ed.wrap && ed.host.querySelector('.ed-crop-bar'); if (!bar) return
    bar.querySelectorAll('.ed-cs').forEach(b => b.classList.toggle('on', b.dataset.s === (ed.cropShape || 'rect')))
  }
  
  function traceSel(ctx) {
    const c = ed.crop, shape = ed.cropShape || 'rect'
    ctx.beginPath()
    if (shape === 'oval') ctx.ellipse(c.x + c.w / 2, c.y + c.h / 2, Math.max(0, c.w / 2), Math.max(0, c.h / 2), 0, 0, 7)
    else if (shape === 'lasso') { const p = c.path || []; if (p.length) { ctx.moveTo(p[0].x, p[0].y); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x, p[i].y); ctx.closePath() } }
    else ctx.rect(c.x, c.y, c.w, c.h)
  }
  function drawCrop(ctx, c) {
    const shape = ed.cropShape || 'rect', cut = ed.cropMode === 'cut', s = cropScale(), hs = 22 / s
    if (shape === 'wand') { if (c.preview) ctx.drawImage(c.preview, 0, 0); return }   
    ctx.save()
    if (!cut) {                                          
      ctx.fillStyle = 'rgba(8,6,14,.6)'; ctx.fillRect(0, 0, ed.W, ed.H)
      ctx.save(); traceSel(ctx); ctx.clip(); ctx.clearRect(0, 0, ed.W, ed.H); ctx.restore()
    } else {                                             
      ctx.save(); traceSel(ctx); ctx.clip(); ctx.fillStyle = 'rgba(224,80,74,.4)'; ctx.fillRect(0, 0, ed.W, ed.H); ctx.restore()
    }
    ctx.strokeStyle = cut ? '#f08a84' : '#fff'; ctx.lineWidth = 1.5 / s; traceSel(ctx); ctx.stroke()
    if (shape === 'rect') {                              
      ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1 / s
      for (let i = 1; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(c.x + c.w * i / 3, c.y); ctx.lineTo(c.x + c.w * i / 3, c.y + c.h); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(c.x, c.y + c.h * i / 3); ctx.lineTo(c.x + c.w, c.y + c.h * i / 3); ctx.stroke()
      }
    }
    if (shape === 'rect' || shape === 'oval') {          
      ;[[c.x, c.y], [c.x + c.w, c.y], [c.x, c.y + c.h], [c.x + c.w, c.y + c.h]].forEach(([hx, hy]) => {
        ctx.shadowColor = '#c9b3ff'; ctx.shadowBlur = 24 / s
        ctx.fillStyle = '#c9b3ff'; ctx.beginPath(); ctx.arc(hx, hy, hs / 2, 0, 7); ctx.fill()
        ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, hy, hs / 6, 0, 7); ctx.fill()
      })
    }
    ctx.restore()
  }
  function showCropBar() {
    if (ed.host.querySelector('.ed-crop-bar')) return
    const bar = document.createElement('div'); bar.className = 'ed-crop-bar'
    bar.innerHTML = `<div class="ed-crop-shapes">
        <button class="ed-cs" data-s="rect" title="rectangle / square">▭</button>
        <button class="ed-cs" data-s="oval" title="oval / circle">⬭</button>
        <button class="ed-cs" data-s="lasso" title="draw — freehand lasso">✎</button>
        <button class="ed-cs" data-s="wand" title="magic wand — click a colour, drag out to grow the selection">✦</button>
      </div>
      <div class="ed-crop-go-row">
        <button class="ed-crop-go ed-crop-keep" data-m="keep" title="keep the selection, drop everything outside">keep</button>
        <button class="ed-crop-go ed-crop-cut" data-m="cut" title="cut the selection out (leaves it transparent)">cut out</button>
        <button class="ed-crop-x" title="cancel">cancel</button>
      </div>`
    ;(ed.host.querySelector('.ed-stage') || ed.wrap).appendChild(bar)   
    bar.querySelectorAll('.ed-crop-go').forEach(b => b.onclick = () => { ed.cropMode = b.dataset.m; applyCrop() })   
    bar.querySelector('.ed-crop-x').onclick = cancelCrop
    bar.querySelectorAll('.ed-cs').forEach(b => b.onclick = () => setCropShape(b.dataset.s))
    updateCropBar()
  }
  function cancelCrop() { ed.crop = null; const b = ed.host.querySelector('.ed-crop-bar'); if (b) b.remove(); renderOverlay(); selectTool('select') }
  function applyCrop() {
    const shape = ed.cropShape || 'rect', mode = ed.cropMode || 'keep'
    
    let sx, sy, sw, sh, path = null, maskCanvas = null
    if (shape === 'lasso') {
      const pts = ed.crop && ed.crop.path
      if (!pts || pts.length < 3) return cancelCrop()
      let a = Infinity, b = Infinity, c2 = -Infinity, d = -Infinity
      for (const p of pts) { a = Math.min(a, p.x); b = Math.min(b, p.y); c2 = Math.max(c2, p.x); d = Math.max(d, p.y) }
      sx = Math.round(clamp(a, 0, ed.W)); sy = Math.round(clamp(b, 0, ed.H)); sw = Math.round(clamp(c2, 0, ed.W)) - sx; sh = Math.round(clamp(d, 0, ed.H)) - sy
      path = pts
    } else if (shape === 'wand') {
      if (!ed.crop || !ed.crop.mask || !ed.crop.bbox) return cancelCrop()
      const bb = ed.crop.bbox; sx = bb.x; sy = bb.y; sw = bb.w; sh = bb.h
      maskCanvas = buildMaskCanvas(ed.crop.mask, ed.W, ed.H)
    } else { const c = ed.crop; sx = Math.round(c.x); sy = Math.round(c.y); sw = Math.round(c.w); sh = Math.round(c.h) }
    if (sw < 8 || sh < 8) return cancelCrop()

    
    const stamp = (ctx, ox, oy) => {
      if (shape === 'wand') { ctx.drawImage(maskCanvas, -ox, -oy); return }
      ctx.beginPath()
      if (shape === 'oval') ctx.ellipse(sx + sw / 2 - ox, sy + sh / 2 - oy, sw / 2, sh / 2, 0, 0, 7)
      else if (shape === 'lasso') { path.forEach((p, i) => i ? ctx.lineTo(p.x - ox, p.y - oy) : ctx.moveTo(p.x - ox, p.y - oy)); ctx.closePath() }
      else ctx.rect(sx - ox, sy - oy, sw, sh)
      ctx.fill()
    }
    const shaped = shape !== 'rect'   
    const closeBar = () => { ed.crop = null; const bb = ed.host.querySelector('.ed-crop-bar'); if (bb) bb.remove() }

    if (mode === 'cut') {   
      const holed = src => { const cv = document.createElement('canvas'); cv.width = ed.W; cv.height = ed.H; const x = cv.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'destination-out'; stamp(x, 0, 0); return cv }
      const nb = holed(ed.base), ni = holed(ed.ink)
      ed.bctx.clearRect(0, 0, ed.W, ed.H); ed.bctx.drawImage(nb, 0, 0)
      ed.ictx.clearRect(0, 0, ed.W, ed.H); ed.ictx.drawImage(ni, 0, 0)
      ed.original = nb; ed.adj = { b: 0, c: 0, s: 0, w: 0, hi: 0, sh: 0 }; syncAdj()
      closeBar(); renderBase(); renderOverlay(); pushUndo(); selectTool('crop'); return   
    }

    
    const clipTo = src => {
      const cv = document.createElement('canvas'); cv.width = sw; cv.height = sh; const x = cv.getContext('2d')
      x.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh)
      if (shaped) { x.globalCompositeOperation = 'destination-in'; stamp(x, sx, sy) }
      return cv
    }
    const nb = clipTo(ed.base), ni = clipTo(ed.ink)
    ed.W = sw; ed.H = sh
    ;[ed.base, ed.ink, ed.ov].forEach(cc => { cc.width = sw; cc.height = sh }); resetCtx()
    ed.bctx.drawImage(nb, 0, 0); ed.ictx.drawImage(ni, 0, 0)
    ed.original = nb; ed.adj = { b: 0, c: 0, s: 0, w: 0, hi: 0, sh: 0 }; syncAdj()
    ed.objects.forEach(o => { o.x -= sx; o.y -= sy })
    closeBar(); fitStage(); renderBase(); renderOverlay(); pushUndo(); selectTool('crop')   
  }

  
  function floodSelect(data, W, H, seed, tol) {
    const N = W * H, mask = new Uint8Array(N)
    const sr = data[seed * 4], sg = data[seed * 4 + 1], sb = data[seed * 4 + 2], tol2 = tol * tol * 3
    const stack = new Int32Array(N); let sp = 0; stack[sp++] = seed; mask[seed] = 1
    let minx = W, miny = H, maxx = 0, maxy = 0
    const ok = n => { const dr = data[n * 4] - sr, dg = data[n * 4 + 1] - sg, db = data[n * 4 + 2] - sb; return dr * dr + dg * dg + db * db <= tol2 }
    while (sp) {
      const idx = stack[--sp], x = idx % W, y = (idx / W) | 0
      if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y
      let n
      if (x > 0)     { n = idx - 1; if (!mask[n] && ok(n)) { mask[n] = 1; stack[sp++] = n } }
      if (x < W - 1) { n = idx + 1; if (!mask[n] && ok(n)) { mask[n] = 1; stack[sp++] = n } }
      if (y > 0)     { n = idx - W; if (!mask[n] && ok(n)) { mask[n] = 1; stack[sp++] = n } }
      if (y < H - 1) { n = idx + W; if (!mask[n] && ok(n)) { mask[n] = 1; stack[sp++] = n } }
    }
    return { mask, bbox: { x: minx, y: miny, w: maxx - minx + 1, h: maxy - miny + 1 } }
  }
  function buildWandPreview(mask, W, H, cut) {   
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H
    const x = cv.getContext('2d'), img = x.createImageData(W, H), d = img.data
    for (let i = 0; i < mask.length; i++) { const o = i * 4
      if (cut) { if (mask[i]) { d[o] = 224; d[o + 1] = 80; d[o + 2] = 74; d[o + 3] = 130 } }
      else { if (!mask[i]) { d[o] = 8; d[o + 1] = 6; d[o + 2] = 14; d[o + 3] = 150 } }
    }
    x.putImageData(img, 0, 0); return cv
  }
  function buildMaskCanvas(mask, W, H) {   
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H
    const x = cv.getContext('2d'), img = x.createImageData(W, H), d = img.data
    for (let i = 0; i < mask.length; i++) if (mask[i]) { const o = i * 4; d[o] = d[o + 1] = d[o + 2] = d[o + 3] = 255 }
    x.putImageData(img, 0, 0); return cv
  }
  function computeWand(tol) {
    if (!ed.crop || !ed.crop.srcData) return
    const res = floodSelect(ed.crop.srcData, ed.W, ed.H, ed.crop.seedIdx, tol)
    ed.crop.mask = res.mask; ed.crop.bbox = res.bbox; ed.crop.tol = tol
    ed.crop.preview = buildWandPreview(res.mask, ed.W, ed.H, ed.cropMode === 'cut')
    renderOverlay()
  }

  
  function flattenObjects() { for (const o of ed.objects) drawObject(ed.ictx, o); ed.objects = []; ed.sel = null }
  function resetCtx() { ed.bctx = ed.base.getContext('2d'); ed.ictx = ed.ink.getContext('2d'); ed.octx = ed.ov.getContext('2d') }
  
  const NEW_SIZES = [
    { g: 'screen', n: 'Square',  w: 1080, h: 1080 }, { g: 'screen', n: 'Phone ↕', w: 1080, h: 1920 },
    { g: 'screen', n: 'Phone ↔', w: 1920, h: 1080 }, { g: 'screen', n: 'Laptop',  w: 1440, h: 900  },
    { g: 'photo',  n: '4×6 ↕',   w: 600,  h: 900  }, { g: 'photo',  n: '5×7 ↕',   w: 750,  h: 1050 }, { g: 'photo', n: '8×10 ↕', w: 1200, h: 1500 },
    { g: 'book',   n: '6×9 ↕',   w: 900,  h: 1350 }, { g: 'book',   n: 'Letter',  w: 1275, h: 1650 }, { g: 'book',  n: 'Square 8"', w: 1200, h: 1200 },
  ]
  function newDoc(w, h) {                                   
    ed.W = w; ed.H = h
    const blank = document.createElement('canvas'); blank.width = w; blank.height = h
    const bx = blank.getContext('2d'); bx.fillStyle = '#ffffff'; bx.fillRect(0, 0, w, h)
    ;[ed.base, ed.ink, ed.mask, ed.ov].forEach(cc => { if (cc) { cc.width = w; cc.height = h } }); resetCtx()
    ed.bctx.drawImage(blank, 0, 0); ed.ictx.clearRect(0, 0, w, h)
    ed.original = blank; ed.objects = []; ed.preview = null; ed.sel = null; ed.crop = null
    ed.adj = { b: 0, c: 0, s: 0, w: 0, hi: 0, sh: 0 }; if (typeof syncAdj === 'function') syncAdj()
    ed.name = 'untitled'; ed.srcPath = null
    if (typeof closeBar === 'function') closeBar(); fitStage(); renderBase(); renderOverlay(); pushUndo(); selectTool('crop')   
  }
  function closeNewMenu() { const m = ed.host.querySelector('.ed-newmenu'); if (m) m.remove() }
  function openNewMenu(btn) {
    if (ed.host.querySelector('.ed-newmenu')) return closeNewMenu()
    const G = { screen: 'screen', photo: 'photo print', book: 'book / letter' }
    const menu = document.createElement('div'); menu.className = 'ed-newmenu'
    menu.innerHTML = '<div class="ed-nm-h">new blank page</div>' + Object.keys(G).map(g =>
      '<div class="ed-nm-g">' + G[g] + '</div><div class="ed-nm-row">' + NEW_SIZES.filter(s => s.g === g).map(s =>
        '<button class="ed-nm-b" data-w="' + s.w + '" data-h="' + s.h + '" title="' + s.w + '×' + s.h + ' px">' + s.n + '</button>').join('') + '</div>').join('')
    const root = ed.host.querySelector('.ed'); root.appendChild(menu)
    const r = btn.getBoundingClientRect(), pr = root.getBoundingClientRect()
    menu.style.top = (r.bottom - pr.top + 6) + 'px'; menu.style.left = Math.max(6, Math.min(r.left - pr.left, pr.width - 236)) + 'px'
    menu.querySelectorAll('.ed-nm-b').forEach(b => b.onclick = () => { newDoc(+b.dataset.w, +b.dataset.h); closeNewMenu() })
    setTimeout(() => document.addEventListener('mousedown', function h(e) { if (!menu.contains(e.target) && e.target !== btn) { closeNewMenu(); document.removeEventListener('mousedown', h) } }), 0)
  }
  function rotCanvas(src, cw) { const c = document.createElement('canvas'); c.width = src.height; c.height = src.width; const x = c.getContext('2d'); if (cw > 0) { x.translate(src.height, 0); x.rotate(Math.PI / 2) } else { x.translate(0, src.width); x.rotate(-Math.PI / 2) } x.drawImage(src, 0, 0); return c }
  function flipCanvas(src, h) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const x = c.getContext('2d'); if (h) { x.translate(c.width, 0); x.scale(-1, 1) } else { x.translate(0, c.height); x.scale(1, -1) } x.drawImage(src, 0, 0); return c }
  function scaleCanvas(src, nW, nH) { const c = document.createElement('canvas'); c.width = nW; c.height = nH; c.getContext('2d').drawImage(src, 0, 0, nW, nH); return c }
  function rotate90(cw) {
    flattenObjects()
    ed.original = rotCanvas(ed.original, cw); const ni = rotCanvas(ed.ink, cw)
    const t = ed.W; ed.W = ed.H; ed.H = t
    ;[ed.base, ed.ink, ed.ov].forEach(c => { c.width = ed.W; c.height = ed.H }); resetCtx()
    ed.ictx.drawImage(ni, 0, 0)
    fitStage(); renderBase(); renderOverlay(); pushUndo()
  }
  function flip(h) {
    flattenObjects()
    ed.original = flipCanvas(ed.original, h); const ni = flipCanvas(ed.ink, h)
    ed.ictx.clearRect(0, 0, ed.W, ed.H); ed.ictx.drawImage(ni, 0, 0)
    renderBase(); renderOverlay(); pushUndo()
  }
  
  function coverScale(deg) {
    const th = Math.abs(deg * Math.PI / 180), c = Math.cos(th), s = Math.sin(th), W = ed.W, H = ed.H
    return Math.max((W * c + H * s) / W, (W * s + H * c) / H)
  }
  function clearStraightenPreview() {
    if (ed.wrap) ed.wrap.style.transform = ''
    const sl = ed.host.querySelector('.ed-str-s'), v = ed.host.querySelector('.ed-str-v')
    if (sl) sl.value = 0; if (v) v.textContent = '0°'
  }
  function straightenTo(deg) {
    if (!deg) { clearStraightenPreview(); return }
    flattenObjects()
    const th = deg * Math.PI / 180, sc = coverScale(deg), W = ed.W, H = ed.H
    const rot = src => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.translate(W / 2, H / 2); x.rotate(th); x.scale(sc, sc); x.drawImage(src, -W / 2, -H / 2, W, H); return cv }
    ed.original = rot(ed.original); const ni = rot(ed.ink)
    ed.ictx.clearRect(0, 0, W, H); ed.ictx.drawImage(ni, 0, 0)
    clearStraightenPreview()
    renderBase(); renderOverlay(); pushUndo()
  }
  function resizeTo(nW, nH) {
    const sx = nW / ed.W, sy = nH / ed.H, ni = scaleCanvas(ed.ink, nW, nH)
    ed.W = nW; ed.H = nH
    ;[ed.base, ed.ink, ed.ov].forEach(c => { c.width = nW; c.height = nH }); resetCtx()
    ed.ictx.drawImage(ni, 0, 0)
    ed.objects.forEach(o => { o.x *= sx; o.y *= sy; if (o.w) o.w *= sx; if (o.h) o.h *= sy; if (o.size) o.size *= sy })
    fitStage(); renderBase(); renderOverlay(); pushUndo()
  }
  function clampPct(v) { return Math.max(10, Math.min(1000, Math.round(+v || 100))) }
  function syncResizeInputs() {   
    const pctS = ed.host.querySelector('.ed-rpct-s'), pctN = ed.host.querySelector('.ed-rpct-n'), rnow = ed.host.querySelector('.ed-rnow'), rnew = ed.host.querySelector('.ed-rnew')
    if (pctS) pctS.value = 100; if (pctN) pctN.value = 100
    if (rnow) rnow.textContent = ed.W + ' × ' + ed.H
    if (rnew) rnew.textContent = ed.W + ' × ' + ed.H
  }
  function xform(x) {
    if (x === 'rotL') rotate90(-1)
    else if (x === 'rotR') rotate90(1)
    else if (x === 'flipH') flip(true)
    else if (x === 'flipV') flip(false)
    else if (x === 'resize') { const p = clampPct(ed.host.querySelector('.ed-rpct-n').value); resizeTo(Math.max(1, Math.round(ed.W * p / 100)), Math.max(1, Math.round(ed.H * p / 100))) }
    else if (x === 'straighten') { straightenTo(parseFloat(ed.host.querySelector('.ed-str-s').value) || 0) }
    syncResizeInputs()
  }

  
  function snap() { return { ink: ed.ink.toDataURL(), objs: ed.objects.map(o => Object.assign({}, o)), W: ed.W, H: ed.H, orig: ed.original } }
  function pushUndo() { ed.undo.push(snap()); if (ed.undo.length > 24) ed.undo.shift(); ed.redo = [] }
  function restore(s) {
    ed.original = s.orig || ed.original
    if (s.W !== ed.W || s.H !== ed.H) { ed.W = s.W; ed.H = s.H; [ed.base, ed.ink, ed.mask, ed.ov].forEach(cc => { cc.width = s.W; cc.height = s.H }); ed.bctx = ed.base.getContext('2d'); ed.ictx = ed.ink.getContext('2d'); ed.mctx = ed.mask.getContext('2d'); ed.octx = ed.ov.getContext('2d'); fitStage() }
    renderBase()   
    ed.objects = s.objs.map(o => Object.assign({}, o)); ed.sel = null
    const im = new Image(); im.onload = () => { ed.ictx.clearRect(0, 0, ed.W, ed.H); ed.ictx.drawImage(im, 0, 0); renderOverlay() }; im.src = s.ink
  }
  function undo() { if (ed.undo.length < 2) return; ed.redo.push(ed.undo.pop()); restore(ed.undo[ed.undo.length - 1]) }
  function redo() { if (!ed.redo.length) return; const s = ed.redo.pop(); ed.undo.push(s); restore(s) }

  
  function maskStroke(path) {
    const x = ed.mctx; x.save(); x.strokeStyle = 'rgba(255,45,85,.55)'; x.fillStyle = 'rgba(255,45,85,.55)'
    x.lineWidth = ed.maskW; x.lineJoin = x.lineCap = 'round'
    x.beginPath(); x.moveTo(path[0].x, path[0].y); for (const p of path) x.lineTo(p.x, p.y); x.stroke()
    const l = path[path.length - 1]; x.beginPath(); x.arc(l.x, l.y, ed.maskW / 2, 0, 7); x.fill(); x.restore()
  }
  function clearMask() { if (ed.mctx) ed.mctx.clearRect(0, 0, ed.W, ed.H) }
  function hasMask() { const d = ed.mctx.getImageData(0, 0, ed.W, ed.H).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) return true; return false }
  function maskData() { return ed.mctx.getImageData(0, 0, ed.W, ed.H) }
  
  function buildMask() {
    const c = document.createElement('canvas'); c.width = ed.W; c.height = ed.H; const x = c.getContext('2d')
    const g = maskData(), p = g.data
    for (let i = 0; i < p.length; i += 4) { const on = p[i + 3] > 8; p[i] = p[i + 1] = p[i + 2] = on ? 255 : 0; p[i + 3] = 255 }
    x.putImageData(g, 0, 0); return c.toDataURL('image/png')
  }
  
  function solidMask() {
    const c = document.createElement('canvas'); c.width = ed.W; c.height = ed.H; const x = c.getContext('2d')
    const g = maskData(), p = g.data
    for (let i = 0; i < p.length; i += 4) { const on = p[i + 3] > 8 ? 255 : 0; p[i] = p[i + 1] = p[i + 2] = on; p[i + 3] = on }
    x.putImageData(g, 0, 0); return c
  }
  function aiDims(W, H) { const CAP = 1280, s = Math.min(1, CAP / Math.max(W, H)); return { w: Math.max(64, Math.round(W * s / 8) * 8), h: Math.max(64, Math.round(H * s / 8) * 8) } }   
  function aiStatus(m) { ed.host.querySelectorAll('.ed-ai-status').forEach(el => el.textContent = m || '') }   
  function aiModel() { const s = ed.host.querySelector('.ed-ai-model'); return s ? s.value : '' }
  async function aiPost(body, label) {
    const btns = ed.host.querySelectorAll('.ed-ai-go, .ed-ai-ext, .ed-ri-go'); btns.forEach(b => b.disabled = true); aiStatus(label + '…')
    const poll = setInterval(async () => { try { const p = await (await fetch(API + '/progress')).json(); if (p && p.running) aiStatus(label + ' · ' + (p.total ? Math.round(p.step / p.total * 100) : 0) + '%') } catch (_) {} }, 400)
    try {
      const r = await (await fetch(API + '/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json()
      clearInterval(poll); btns.forEach(b => b.disabled = false)
      if (r.error) { aiStatus('⚠️ ' + r.error); return null }
      aiStatus(''); return r.image
    } catch (e) { clearInterval(poll); btns.forEach(b => b.disabled = false); aiStatus('⚠️ ' + (e.message || e) + ' — is the image engine running? (⚙ Setup)'); return null }   
  }
  async function aiEdit(mode) {
    if (!hasMask()) return aiStatus('brush the area first — pick 🎭 mask')
    if (!aiModel()) return aiStatus('needs a local SDXL model (Setup → Add models)')   
    const W0 = ed.W, H0 = ed.H, d = aiDims(W0, H0)
    const aiRoot = beanRoot(aiPanel()), gs = genSettings(aiRoot), ex = beanExtras(aiRoot)   
    const initURL = exportDataURL('image/png'), clip = solidMask()
    const styleRef = ex.style_ref ? { style_ref: ex.style_ref, style_scale: ex.style_scale } : {}   
    const body = { ...aiEngine(), ...gs, ...styleRef, prompt: mode === 'remove' ? '' : (ed.host.querySelector('.ed-ai-prompt').value || ''),
      negative: mode === 'remove' ? 'object, subject, person, text, artifact' : (gs.negative || ''),
      width: d.w, height: d.h, init_image: initURL, mask_image: buildMask(), strength: 1.0 }
    const out = await aiPost(body, mode === 'remove' ? 'removing' : 'inpainting')
    if (!out) return
    const orig = new Image(); orig.onload = () => {
      const res = new Image(); res.onload = () => {
        
        const fc = document.createElement('canvas'); fc.width = W0; fc.height = H0; const fx = fc.getContext('2d')
        fx.drawImage(orig, 0, 0)
        const rc = document.createElement('canvas'); rc.width = W0; rc.height = H0; const rx = rc.getContext('2d')
        rx.drawImage(res, 0, 0, W0, H0); rx.globalCompositeOperation = 'destination-in'; rx.drawImage(clip, 0, 0)
        fx.drawImage(rc, 0, 0)
        loadResult(fc.toDataURL('image/png')); clearMask()
      }; res.src = out
    }; orig.src = initURL
  }
  
  
  
  async function aiExtend(dir) {
    if (!aiModel()) return aiStatus('needs a local SDXL model (Setup → Add models)')   
    const cur = new Image()
    cur.onload = async () => {
      const W = ed.W, H = ed.H
      const padX = (dir === 'left' || dir === 'right') ? Math.round(W * 0.45 / 8) * 8 : 0
      const padY = (dir === 'up' || dir === 'down') ? Math.round(H * 0.45 / 8) * 8 : 0
      const nW = W + padX, nH = H + padY, ox = dir === 'left' ? padX : 0, oy = dir === 'up' ? padY : 0
      
      const c = document.createElement('canvas'); c.width = nW; c.height = nH; const x = c.getContext('2d')
      x.drawImage(cur, ox, oy)
      if (dir === 'down')  x.drawImage(cur, 0, H - 2, W, 2, ox, oy + H, W, padY)
      else if (dir === 'up')    x.drawImage(cur, 0, 0, W, 2, ox, 0, W, padY)
      else if (dir === 'right') x.drawImage(cur, W - 2, 0, 2, H, ox + W, oy, padX, H)
      else if (dir === 'left')  x.drawImage(cur, 0, 0, 2, H, 0, oy, padX, H)
      
      const m = document.createElement('canvas'); m.width = nW; m.height = nH; const mx = m.getContext('2d')
      mx.fillStyle = '#fff'; mx.fillRect(0, 0, nW, nH); mx.fillStyle = '#000'; mx.fillRect(ox + 8, oy + 8, W - 16, H - 16)
      const d = aiDims(nW, nH)
      const gs = genSettings()
      const body = { ...aiEngine(), ...gs, prompt: ed.host.querySelector('.ed-ai-prompt').value || '', negative: gs.negative || '',
        width: d.w, height: d.h, init_image: c.toDataURL('image/png'), mask_image: m.toDataURL('image/png'), strength: 1.0 }
      const out = await aiPost(body, 'extending ' + dir)
      if (!out) return
      const res = new Image()
      res.onload = () => {
        const fc = document.createElement('canvas'); fc.width = nW; fc.height = nH; const fx = fc.getContext('2d')
        fx.drawImage(res, 0, 0, nW, nH)   
        fx.drawImage(cur, ox, oy)          
        loadResult(fc.toDataURL('image/png'))
      }
      res.src = out
    }
    cur.src = exportDataURL('image/png')
  }
  
  function loadResult(url) {
    const im = new Image()
    im.onload = () => {
      ed.W = im.naturalWidth; ed.H = im.naturalHeight
      ;[ed.base, ed.ink, ed.mask, ed.ov].forEach(c => { c.width = ed.W; c.height = ed.H })
      ed.bctx = ed.base.getContext('2d'); ed.ictx = ed.ink.getContext('2d'); ed.mctx = ed.mask.getContext('2d'); ed.octx = ed.ov.getContext('2d')
      ed.original = im; ed.objects = []; ed.sel = null; ed.adj = { b: 0, c: 0, s: 0, w: 0, hi: 0, sh: 0 }; ed.filter = 'none'
      renderBase(); ed.ictx.clearRect(0, 0, ed.W, ed.H); renderOverlay(); if (typeof syncAdj === 'function') syncAdj(); fitStage(); pushUndo()
    }
    im.src = url
  }
  
  function aiEngine() {
    const v = aiModel()
    if (v === 'INPAINT_SDXL') return { inpaint_engine: 'sdxl', cfg: 7, steps: 26 }  
    return { inpaint_engine: 'match', model: v, cfg: 6, steps: 26 }                  
  }
  
  function aiGenModel() {
    const v = aiModel()
    if (v && v !== 'INPAINT_SDXL') return v
    const opt = [...ed.host.querySelectorAll('.ed-ai-model option')].find(o => o.value && o.value !== 'INPAINT_SDXL')
    return opt ? opt.value : ''
  }
  































  
  function fxStatus(m) { const s = ed.host.querySelector('.ed-fx-status'); if (s) s.textContent = m || '' }
  function fxShow(sel, on) { const el = ed.host.querySelector(sel); if (el) el.hidden = !on }
  
  async function fxMake() {
    const p = fxPanel()
    const prompt = ((p.querySelector('.ed-fx-prompt') || {}).value || '').trim()
    if (!prompt) return fxStatus('Type what to create first')
    const refPic   = ed.fxRefPic || null
    const match    = !!(p.querySelector('.ed-fx-match-cb')    || {}).checked                 
    const refLook  = !!refPic && !!(p.querySelector('.ed-fx-reflook-cb')  || {}).checked     
    const lockPose = !!refPic && !!(p.querySelector('.ed-fx-lockpose-cb') || {}).checked     
    const model = aiGenModel()
    if (!model) return fxStatus('needs a local SDXL model (Setup → Add models)')   
    const btns = ed.host.querySelectorAll('.ed-fx-btn'); btns.forEach(b => b.disabled = true)
    const poll = setInterval(async () => { try { const q = await (await fetch(API + '/progress')).json(); if (q && q.running) fxStatus('making · ' + (q.total ? Math.round(q.step / q.total * 100) : 0) + '%') } catch (_) {} }, 400)
    fxStatus(lockPose ? 'making (locked to the reference pose)…' : refLook ? 'making (in the reference look)…' : match ? 'making (matching your pic)…' : 'making…'); let gen = null
    try {
      const clean = ', the whole subject, centered, isolated on a plain flat neutral-grey background'
      const gs = genSettings(beanRoot(p))   
      const ex = beanExtras(beanRoot(p)); const W = ex.width || 768, Hh = ex.height || 768   
      const body = { model, prompt: prompt + clean + ', studio product shot', ...gs, negative: 'scenery, landscape, busy background, cropped', width: W, height: Hh }   
      
      if (refLook)    { const s = p.querySelector('.ed-fx-reflook-s'); body.style_ref = refPic;                     body.style_scale = s ? +s.value : 0.6 }
      else if (match) { const s = p.querySelector('.ed-fx-match-s');   body.style_ref = exportDataURL('image/png'); body.style_scale = s ? +s.value : 0.6 }
      
      if (lockPose) { const ls = p.querySelector('.ed-fx-lockpose-s'); body.pose_ref = refPic; body.control = 'canny'; body.control_scale = ls ? +ls.value : 0.6 }
      




      gen = (await (await fetch(API + '/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json()).image
    } catch (_) {}
    clearInterval(poll); btns.forEach(b => b.disabled = false)
    if (!gen) return fxStatus('⚠️ make failed — is the image engine running? (⚙ Setup)')   
    ed.fx = { gen, cut: null }
    const img = ed.host.querySelector('.ed-fx-img'); if (img) { img.src = gen; img.classList.remove('ed-fx-cutbg') }
    fxShow('.ed-fx-stage', true); fxShow('.ed-fx-place', false)
    fxStatus('made it. like it? ② cut it out — or ↻ remake.')
  }
  






  
  async function fxCut() {
    if (!ed.fx || !ed.fx.gen) return fxStatus('make something first')
    const btns = ed.host.querySelectorAll('.ed-fx-btn'); btns.forEach(b => b.disabled = true)
    fxStatus('cutting it out…'); let cut = null
    try { cut = (await (await fetch(API + '/remove_bg', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ image: ed.fx.gen }) })).json()).image } catch (_) {}
    btns.forEach(b => b.disabled = false)
    if (!cut) return fxStatus('⚠️ cutout failed')
    ed.fx.cut = cut; ed.fx.hist = []
    const img = ed.host.querySelector('.ed-fx-img'); if (img) { img.src = cut; img.classList.add('ed-fx-cutbg') }
    fxShow('.ed-fx-place', true)
    fxStatus('cut out. edges clean? ③ place it — or ↻ remake.')
  }
  
  function fxPlace() {
    if (!ed.fx || !ed.fx.cut) return fxStatus('cut it out first (step ②)')
    const im = new Image(); im.onload = () => {
      const w = ed.W * 0.4, h = w * (im.naturalHeight / im.naturalWidth)
      const o = { type: 'sticker', img: im, x: (ed.W - w) / 2, y: (ed.H - h) / 2, w, h, alpha: 1, angle: 0 }
      ed.objects.push(o); ed.sel = o; ed.tool = 'select'; syncTools(); syncTextCtrls(); renderOverlay(); pushUndo()
      fxStatus('placed — drag it · corner to scale · side to stretch')
    }; im.src = ed.fx.cut
  }
  
  function fxSetCut(url) { ed.fx.cut = url; const img = ed.host.querySelector('.ed-fx-img'); if (img) { img.src = url; img.classList.add('ed-fx-cutbg') } }
  function fxAlphaBBox(im) {
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight
    const x = c.getContext('2d'); x.drawImage(im, 0, 0)
    const d = x.getImageData(0, 0, c.width, c.height).data
    let minx = c.width, miny = c.height, maxx = 0, maxy = 0, found = false
    for (let y = 0; y < c.height; y++) for (let xx = 0; xx < c.width; xx++) { if (d[(y * c.width + xx) * 4 + 3] > 16) { found = true; if (xx < minx) minx = xx; if (xx > maxx) maxx = xx; if (y < miny) miny = y; if (y > maxy) maxy = y } }
    return found ? { x: minx, y: miny, w: maxx - minx + 1, h: maxy - miny + 1 } : null
  }
  function fxCropTighten() {
    if (!fxSrc()) return fxStatus('make something first')
    const im = new Image(); im.onload = () => {
      const W = im.naturalWidth, H = im.naturalHeight, bb = fxAlphaBBox(im)
      const box = (bb && (bb.w < W - 3 || bb.h < H - 3))
        ? { x: Math.max(0, bb.x - 4), y: Math.max(0, bb.y - 4), w: Math.min(W, bb.w + 8), h: Math.min(H, bb.h + 8) }   
        : { x: Math.round(W * 0.07), y: Math.round(H * 0.07), w: Math.round(W * 0.86), h: Math.round(H * 0.86) }        
      const c = document.createElement('canvas'); c.width = box.w; c.height = box.h
      c.getContext('2d').drawImage(im, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h)
      ;(ed.fx.hist = ed.fx.hist || []).push(ed.fx.cut)
      fxSetCut(c.toDataURL('image/png')); fxStatus('cropped closer — ⤺ back if too far')
    }; im.src = fxSrc()
  }
  function fxBack() { if (ed.fx && ed.fx.hist && ed.fx.hist.length) { fxSetCut(ed.fx.hist.pop()); fxStatus('reverted the last crop') } else fxStatus('nothing to undo') }
  function fxLoad(url, cb) { const im = new Image(); im.onload = () => cb(im); im.src = url }
  function fxPushHist() { if (ed.fx) (ed.fx.hist = ed.fx.hist || []).push(ed.fx.cut) }
  
  
  
  
  function fxSrc() { return ed.fx && (ed.fx.cut || ed.fx.gen) }   
  function fxClearSel() { ed._fxSel = null; const b = ed.host.querySelector('.ed-fx-sel'); if (b) b.remove(); const bar = ed.host.querySelector('.ed-fx-selbar'); if (bar) bar.hidden = true }
  function fxImgMetrics() {
    const img = ed.host.querySelector('.ed-fx-img'), prev = ed.host.querySelector('.ed-fx-preview'); if (!img || !prev || !img.naturalWidth) return null
    const r = img.getBoundingClientRect(), pr = prev.getBoundingClientRect()
    return { img, prev, r, kx: img.naturalWidth / r.width, ky: img.naturalHeight / r.height, ox: r.left - pr.left, oy: r.top - pr.top }
  }
  function fxRenderSel() {                        
    const s = ed._fxSel, m = fxImgMetrics(); if (!s || !m) return
    let b = ed.host.querySelector('.ed-fx-sel')
    if (!b) { b = document.createElement('div'); b.className = 'ed-fx-sel'; b.innerHTML = ['nw', 'ne', 'sw', 'se'].map(h => '<span class="ed-fx-h" data-h="' + h + '"></span>').join(''); m.prev.appendChild(b) }
    b.classList.toggle('oval', !!s.oval)
    b.style.left = (m.ox + s.x / m.kx) + 'px'; b.style.top = (m.oy + s.y / m.ky) + 'px'; b.style.width = (s.w / m.kx) + 'px'; b.style.height = (s.h / m.ky) + 'px'
    const bar = ed.host.querySelector('.ed-fx-selbar'); if (bar) bar.hidden = false
  }
  function fxCommitSel(mode) {                     
    const s = ed._fxSel, src = fxSrc(); if (!s || !src) return fxStatus('draw a box or oval first')
    fxLoad(src, im => {
      const W = im.naturalWidth, H = im.naturalHeight
      const bx = clamp(Math.round(s.x), 0, W - 1), by = clamp(Math.round(s.y), 0, H - 1)
      const bw = Math.min(W - bx, Math.round(s.w)), bh = Math.min(H - by, Math.round(s.h)); if (bw < 4 || bh < 4) return fxStatus('selection too small')
      const c = document.createElement('canvas'), x = c.getContext('2d')
      if (mode === 'keep') {
        c.width = bw; c.height = bh
        if (s.oval) { x.beginPath(); x.ellipse(bw / 2, bh / 2, bw / 2, bh / 2, 0, 0, 6.2832); x.clip() }
        x.drawImage(im, bx, by, bw, bh, 0, 0, bw, bh)
      } else {
        c.width = W; c.height = H; x.drawImage(im, 0, 0); x.globalCompositeOperation = 'destination-out'
        if (s.oval) { x.beginPath(); x.ellipse(bx + bw / 2, by + bh / 2, bw / 2, bh / 2, 0, 0, 6.2832); x.fill() } else x.fillRect(bx, by, bw, bh)
      }
      fxPushHist(); fxSetCut(c.toDataURL('image/png')); fxClearSel(); fxStatus(mode === 'keep' ? 'kept it — ⤺ back if off' : 'cut it out — ⤺ back if off')
    })
  }
  
  function fxApplyBox(bx, by, bw, bh) {
    fxLoad(ed.fx.cut, im => {
      const c = document.createElement('canvas'); c.width = bw; c.height = bh
      c.getContext('2d').drawImage(im, bx, by, bw, bh, 0, 0, bw, bh)
      fxPushHist(); fxSetCut(c.toDataURL('image/png')); fxStatus('cropped to your box — ⤺ back if too far')
    })
  }
  
  function fxApplyOval(bx, by, bw, bh) {
    fxLoad(ed.fx.cut, im => {
      const c = document.createElement('canvas'); c.width = bw; c.height = bh; const x = c.getContext('2d')
      x.beginPath(); x.ellipse(bw / 2, bh / 2, bw / 2, bh / 2, 0, 0, Math.PI * 2); x.clip()
      x.drawImage(im, bx, by, bw, bh, 0, 0, bw, bh)
      fxPushHist(); fxSetCut(c.toDataURL('image/png')); fxStatus('oval cut — ⤺ back if off')
    })
  }
  
  function fxWand(px, py, tol) {
    fxLoad(fxSrc(), im => {
      const W = im.naturalWidth, H = im.naturalHeight
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(im, 0, 0)
      const id = x.getImageData(0, 0, W, H), d = id.data, i0 = (py * W + px) * 4
      if (d[i0 + 3] === 0) return fxStatus('that spot is already clear')
      const r0 = d[i0], g0 = d[i0 + 1], b0 = d[i0 + 2], T = tol * tol
      const stack = [px + py * W], seen = new Uint8Array(W * H); let n = 0
      while (stack.length) {
        const p = stack.pop(); if (p < 0 || p >= W * H || seen[p]) continue; seen[p] = 1
        const i = p * 4; if (d[i + 3] === 0) continue
        const dr = d[i] - r0, dg = d[i + 1] - g0, db = d[i + 2] - b0
        if (dr * dr + dg * dg + db * db > T) continue
        d[i + 3] = 0; n++
        const cx = p % W
        if (cx > 0) stack.push(p - 1); if (cx < W - 1) stack.push(p + 1); stack.push(p - W, p + W)
      }
      x.putImageData(id, 0, 0)
      fxPushHist(); fxSetCut(c.toDataURL('image/png')); fxStatus(`wand erased ${Math.round(n / 1000)}k px — ⤺ back if too much`)
    })
  }
  
  function fxWireCropDrag() {
    const prev = ed.host.querySelector('.ed-fx-preview'); if (!prev || prev._cropWired) return
    prev._cropWired = true
    prev.addEventListener('mousedown', e => {
      const m = fxImgMetrics(); if (!m || !fxSrc()) return
      const tool = ed.fxTool || 'box'
      const toImg = ev => ({ px: clamp(Math.round((ev.clientX - m.r.left) * m.kx), 0, m.img.naturalWidth - 1), py: clamp(Math.round((ev.clientY - m.r.top) * m.ky), 0, m.img.naturalHeight - 1) })
      if (tool === 'wand') {                       
        const s0 = toImg(e), sx0 = e.clientX, sy0 = e.clientY; e.preventDefault()
        fxLoad(fxSrc(), im => {                     
          const W = im.naturalWidth, H = im.naturalHeight
          const cc = document.createElement('canvas'); cc.width = W; cc.height = H; const cx = cc.getContext('2d'); cx.drawImage(im, 0, 0)
          const base = cx.getImageData(0, 0, W, H).data, i0 = (s0.py * W + s0.px) * 4
          if (base[i0 + 3] === 0) { fxStatus('that spot is already clear'); return }
          const r0 = base[i0], g0 = base[i0 + 1], b0 = base[i0 + 2], img = ed.host.querySelector('.ed-fx-img')
          let raf = null, tol = ed._wandTol || 42
          const paint = () => { raf = null
            const id = cx.createImageData(W, H), d = id.data; d.set(base)   
            const T = tol * tol, stack = [s0.px + s0.py * W], seen = new Uint8Array(W * H)
            while (stack.length) { const p = stack.pop(); if (p < 0 || p >= W * H || seen[p]) continue; seen[p] = 1; const i = p * 4; if (d[i + 3] === 0) continue
              const dr = d[i] - r0, dg = d[i + 1] - g0, db = d[i + 2] - b0; if (dr * dr + dg * dg + db * db > T) continue
              d[i + 3] = 60                                                 
              const cxp = p % W; if (cxp > 0) stack.push(p - 1); if (cxp < W - 1) stack.push(p + 1); stack.push(p - W, p + W) }
            cx.putImageData(id, 0, 0); if (img) img.src = cc.toDataURL('image/png')
          }
          const mv = ev => { const dist = Math.hypot(ev.clientX - sx0, ev.clientY - sy0); tol = clamp(Math.round(6 + dist * 0.08), 4, 220); ed._wandTol = tol; fxStatus('wand · reach ' + tol + ' — release to erase'); if (!raf) raf = requestAnimationFrame(paint) }
          const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); if (raf) cancelAnimationFrame(raf); fxWand(s0.px, s0.py, ed._wandTol || 42) }
          paint(); window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up)
        })
        return
      }
      const s = ed._fxSel, onSel = e.target.closest && e.target.closest('.ed-fx-sel'), hEl = e.target.closest && e.target.closest('.ed-fx-h')
      if (s && onSel) {                            
        e.preventDefault(); const st = { x: s.x, y: s.y, w: s.w, h: s.h }, sx0 = e.clientX, sy0 = e.clientY, handle = hEl && hEl.dataset.h
        const mv = ev => { const dx = (ev.clientX - sx0) * m.kx, dy = (ev.clientY - sy0) * m.ky
          if (!handle) { s.x = st.x + dx; s.y = st.y + dy }
          else { if (handle.indexOf('w') >= 0) { s.x = st.x + dx; s.w = st.w - dx } if (handle.indexOf('e') >= 0) s.w = st.w + dx; if (handle.indexOf('n') >= 0) { s.y = st.y + dy; s.h = st.h - dy } if (handle.indexOf('s') >= 0) s.h = st.h + dy; if (s.w < 8) s.w = 8; if (s.h < 8) s.h = 8 }
          fxRenderSel() }
        const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up) }
        window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up); return
      }
      e.preventDefault(); const a = toImg(e)       
      const mv = ev => { const b = toImg(ev); ed._fxSel = { x: Math.min(a.px, b.px), y: Math.min(a.py, b.py), w: Math.abs(b.px - a.px), h: Math.abs(b.py - a.py), oval: tool === 'oval' }; fxRenderSel() }
      const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); if (!ed._fxSel || ed._fxSel.w < 6 || ed._fxSel.h < 6) fxClearSel(); else fxStatus('drag it to move · corner to resize · then keep / cut out') }
      window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up)
    })
  }
  
  function activeCard() { return 'sdxl' }
  const aiPanel = () => ed.host.querySelector('.ed-panel[data-panel="ai"]')
  const fxPanel = () => ed.host.querySelector('.ed-panel[data-panel="fairy"]')
  const reimagePanel = () => ed.host.querySelector('.ed-panel[data-panel="reimage"]')
  function paintAiCard() {
    const p = aiPanel(), el = p && p.querySelector('.ed-ai-card'), card = activeCard()
    if (el) {
      el.innerHTML = `<b>SDXL</b> card — paint a mask → add · remove · extend.`
      el.dataset.card = card
    }
    const ri = reimagePanel(), rel = ri && ri.querySelector('.ed-ri-card')
    if (rel) {
      rel.innerHTML = `<b>SDXL</b> — image-to-image.<br>denoise = how much to change · 🔒 lock keeps the composition.`
      rel.dataset.card = card
    }
    applyAiCard(card); paintFxCard(card)
  }
  
  function paintFxCard(card) {
    card = card || activeCard()
    const p = fxPanel(), el = p && p.querySelector('.ed-fx-card')
    if (el) {
      el.innerHTML = `<b>SDXL</b> — makes in SDXL.<br>on a clean bg (for a crisp cut).<br>tick <b>match my pic</b> to fit its style.`
      el.dataset.card = card
    }
  }
  
  function applyAiCard(card) {
    card = card || activeCard()
    const p = aiPanel()
    ed.host.querySelectorAll('[data-ai-card]').forEach(el => { el.style.display = el.dataset.aiCard === card ? '' : 'none' })
    const lab = p && p.querySelector('.ed-ai-promptlab'), pr = p && p.querySelector('.ed-ai-prompt')
    if (lab) lab.textContent = 'what goes there'; if (pr) pr.placeholder = 'e.g. a glowing fairy — or leave empty to REMOVE'
    refillAllBeans(card)
  }
  
  const SHAPE_SVG = {
    landscape: '<svg viewBox="0 0 32 24"><rect x="4" y="5" width="24" height="14" rx="2"/></svg>',
    portrait:  '<svg viewBox="0 0 32 24"><rect x="9" y="2" width="14" height="20" rx="2"/></svg>',
    square:    '<svg viewBox="0 0 32 24"><rect x="8" y="4" width="16" height="16" rx="2"/></svg>',
    pano:      '<svg viewBox="0 0 32 24"><rect x="2" y="8" width="28" height="8" rx="2"/></svg>',
  }
  
  
  
  
  function beanHTML(opts) {
    opts = opts || {}
    const size = !opts.size ? '' : `
      <div class="ed-side-h">shape</div>
      <div class="ed-bean-shapes">${Object.keys(SHAPE_SVG).map((a, i) => `<button type="button" class="ed-bshape${i === 0 ? ' on' : ''}" data-ar="${a}" title="${a}">${SHAPE_SVG[a]}</button>`).join('')}</div>
      <div class="ed-side-h">size</div>
      <div class="ed-bean-sizes">${[['s', 'Small'], ['m', 'Medium'], ['l', 'Large']].map(([v, l], i) => `<button type="button" class="ed-bsize${i === 2 ? ' on' : ''}" data-sz="${v}">${l}</button>`).join('')}</div>`
    const denoise = !opts.denoise ? '' : `<div data-ai-card="sdxl">
      <div class="ed-side-h">denoise <span class="ed-den-v">0.55</span> <em>low = keep · high = reinvent</em></div>
      <input class="ed-den" type="range" min="0.05" max="1" step="0.05" value="0.55">
      <label class="ed-lock"><input type="checkbox" class="ed-lock-cb"> 🔒 lock structure <em>— keep composition</em></label>
      <div class="ed-lock-row" hidden><div class="ed-side-h">structure strength <span class="ed-lock-v">0.60</span></div><input class="ed-lock-s" type="range" min="0.1" max="1.2" step="0.05" value="0.6"></div></div>`
    const ref = !opts.styleRef ? '' : `<div data-ai-card="sdxl">
      <div class="ed-side-h">style reference</div>
      <button class="ed-xbtn ed-ref-add" title="import an image to borrow its look (SDXL)">🖼 add a reference</button>
      <div class="ed-ref-on" hidden><div class="ed-ref-src"><img class="ed-ref-thumb" alt="reference"><button class="ed-ref-x" title="remove reference">✕</button></div>
        <div class="ed-side-h">reference strength <span class="ed-ref-sv">0.60</span></div>
        <input class="ed-ref-s" type="range" min="0" max="1.2" step="0.05" value="0.6"></div></div>`
    return `<div class="ed-bean">
      <div class="ed-side-h">gen · loras <span class="ed-lora-hint"></span></div>
      <div class="ed-loras"></div>
      <button class="ed-xbtn ed-lora-add" title="stack another LoRA">+ add LoRA</button>
      <div class="ed-gb-adv" data-ai-card="sdxl">
        <div class="ed-side-h">negative</div>
        <textarea class="ed-gb-neg" rows="1" placeholder="blurry, low quality, watermark, text"></textarea>
        <div class="ed-gb-grid"><label>sampler<select class="ed-gb-sampler"><option value="auto">auto</option><option value="euler">euler</option><option value="euler_a">euler a</option><option value="dpmpp_2m">dpm++ 2m</option><option value="dpmpp_2m_karras">dpm++ 2m karras</option><option value="ddim">ddim</option><option value="lcm">lcm</option></select></label><label>scheduler<select class="ed-gb-scheduler" title="how the steps are spaced · euler a, ddim and lcm take sgm uniform only"><option value="normal">normal</option><option value="karras">karras</option><option value="exponential">exponential</option><option value="sgm_uniform">sgm uniform</option></select></label><label>cfg<input class="ed-gb-cfg" type="number" min="0" max="20" step="0.5" value="6"></label></div>
      </div>
      ${size}${denoise}${ref}
      <div class="ed-gb-grid"><label>steps<input class="ed-gb-steps" type="number" min="1" max="40" value="4"></label><label>seed<input class="ed-gb-seed" type="number" value="-1" title="-1 = random"></label></div>
    </div>`
  }
  
  function beanExtras(root) {
    const out = {}, q = s => root && root.querySelector(s)
    const shp = root && root.querySelector('.ed-bshape.on'), sz = root && root.querySelector('.ed-bsize.on')
    if (shp && sz) { const d = beanDims(shp.dataset.ar, sz.dataset.sz); out.width = d.w; out.height = d.h }
    const den = q('.ed-den'); if (den && den.offsetParent !== null) out.strength = +den.value   
    const lock = q('.ed-lock-cb'); if (lock && lock.checked && lock.offsetParent !== null) { out.control = 'canny'; const ls = q('.ed-lock-s'); out.control_scale = ls ? +ls.value : 0.6 }
    if (root && root._styleRef) { out.style_ref = root._styleRef; const ss = q('.ed-ref-s'); out.style_scale = ss ? +ss.value : 0.6 }
    return out
  }
  
  function beanDims(ar, sz) {
    const base = { s: 768, m: 1024, l: 1280 }[sz] || 1024
    const ratios = { landscape: [4, 3], portrait: [3, 4], square: [1, 1], pano: [16, 7] }[ar] || [1, 1]
    const long = base, short = Math.round(base * Math.min(ratios[0], ratios[1]) / Math.max(ratios[0], ratios[1]))
    const [w, h] = ratios[0] >= ratios[1] ? [long, short] : [short, long]
    const r8 = n => Math.max(64, Math.round(n / 8) * 8)
    return { w: r8(w), h: r8(h) }
  }
  
  function wireBeanExtras(root) {
    root.querySelectorAll('.ed-bshape').forEach(b => b.onclick = () => root.querySelectorAll('.ed-bshape').forEach(x => x.classList.toggle('on', x === b)))
    root.querySelectorAll('.ed-bsize').forEach(b => b.onclick = () => root.querySelectorAll('.ed-bsize').forEach(x => x.classList.toggle('on', x === b)))
    const den = root.querySelector('.ed-den'), dv = root.querySelector('.ed-den-v')
    if (den && dv) den.addEventListener('input', () => { dv.textContent = (+den.value).toFixed(2) })
    const lcb = root.querySelector('.ed-lock-cb'), lrow = root.querySelector('.ed-lock-row')
    if (lcb && lrow) lcb.addEventListener('change', () => { lrow.hidden = !lcb.checked })
    const ls = root.querySelector('.ed-lock-s'), lv = root.querySelector('.ed-lock-v')
    if (ls && lv) ls.addEventListener('input', () => { lv.textContent = (+ls.value).toFixed(2) })
    const rs = root.querySelector('.ed-ref-s'), rsv = root.querySelector('.ed-ref-sv')
    if (rs && rsv) rs.addEventListener('input', () => { rsv.textContent = (+rs.value).toFixed(2) })
    const refAdd = root.querySelector('.ed-ref-add'), refOn = root.querySelector('.ed-ref-on'), refThumb = root.querySelector('.ed-ref-thumb'), refX = root.querySelector('.ed-ref-x')
    if (refAdd) refAdd.onclick = async () => {
      if (!invoke) return
      try { const path = await invoke('pick_image'); if (!path) return; const url = await invoke('read_b64', { path }); root._styleRef = url; if (refThumb) refThumb.src = url; if (refOn) refOn.hidden = false; refAdd.textContent = '🖼 replace reference' }
      catch (e) { aiStatus('⚠️ could not load that reference') }
    }
    if (refX) refX.onclick = () => { root._styleRef = null; if (refOn) refOn.hidden = true; if (refAdd) refAdd.textContent = '🖼 add a reference' }
  }
  const beanRoot = panel => panel && panel.querySelector('.ed-bean')
  function loraLabel(fn) { return fn.replace(/\.safetensors$|\.ckpt$/, '').replace(/__/g, ' · ').replace(/_/g, ' ') }
  function loraOptsHTML(card) {
    return '<option value="">none</option>' + (ed.loraList || []).filter(l => l.type === 'sdxl').map(l => `<option value="${l.path}">${loraLabel(l.name)}</option>`).join('')
  }
  function addLoraRow(root, path, weight) {
    const box = root && root.querySelector('.ed-loras'); if (!box) return
    const w0 = weight != null ? weight : 1
    const row = document.createElement('div'); row.className = 'ed-lora-row'
    row.innerHTML = `<select class="ed-lora-sel">${loraOptsHTML()}</select><input class="ed-lora-w" type="range" min="-2" max="2" step="0.05" value="${w0}"><span class="ed-lora-wv">${(+w0).toFixed(2)}</span><button class="ed-lora-x" title="remove this LoRA">✕</button>`
    const sel = row.querySelector('.ed-lora-sel'); if (path != null) sel.value = path
    const w = row.querySelector('.ed-lora-w'), wv = row.querySelector('.ed-lora-wv')
    w.addEventListener('input', () => { wv.textContent = (+w.value).toFixed(2) })
    row.querySelector('.ed-lora-x').onclick = () => { row.remove(); if (!root.querySelector('.ed-loras .ed-lora-row')) addLoraRow(root); syncBeanLoras(root) }   
    box.appendChild(row)
  }
  function genLoras(root) {
    root = root || beanRoot(aiPanel()); if (!root) return []
    return [...root.querySelectorAll('.ed-loras .ed-lora-row')].map(r => {
      const sel = r.querySelector('.ed-lora-sel'), w = r.querySelector('.ed-lora-w')
      return sel && sel.value ? { path: sel.value, weight: w ? +w.value : 1 } : null
    }).filter(Boolean)
  }
  
  function genSettings(root) {
    root = root || beanRoot(aiPanel()); const card = activeCard(), s = { loras: genLoras(root) }
    if (!root) return s
    const q = sel => root.querySelector(sel)
    const st = q('.ed-gb-steps'); if (st && st.value !== '') s.steps = Math.max(1, Math.min(40, +st.value))
    const sd = q('.ed-gb-seed'); if (sd && sd.value !== '') s.seed = +sd.value
    if (card === 'sdxl') {
      const neg = q('.ed-gb-neg'); if (neg && neg.value.trim()) s.negative = neg.value.trim()
      const sa = q('.ed-gb-sampler'); if (sa && sa.value) s.sampler = sa.value
      const sc = q('.ed-gb-scheduler'); if (sc && sc.value) s.scheduler = sc.value   
      const cf = q('.ed-gb-cfg'); if (cf && cf.value !== '') s.cfg = +cf.value
    }
    return s
  }
  function refillAllBeans(card) {   
    card = card || activeCard()
    const has = (ed.loraList || []).some(l => l.type === 'sdxl')
    ed.host.querySelectorAll('.ed-bean').forEach(root => {
      root.querySelectorAll('.ed-loras .ed-lora-sel').forEach(sel => {
        const cur = sel.value; sel.innerHTML = loraOptsHTML(card)
        sel.value = [...sel.options].some(o => o.value === cur) ? cur : ''
      })
      const hint = root.querySelector('.ed-lora-hint'); if (hint) hint.textContent = has ? '(add its trigger word to the prompt)' : '(none installed for this card)'
      const st = root.querySelector('.ed-gb-steps'); if (st && !st.dataset.touched) st.value = 26
    })
  }
  
  const otherBeans = src => [...ed.host.querySelectorAll('.ed-bean')].filter(r => r !== src)
  function syncBeanLoras(src) {   
    if (ed._bsync) return; ed._bsync = true
    try {
      const loras = genLoras(src)
      otherBeans(src).forEach(root => {
        const box = root.querySelector('.ed-loras'); if (!box) return
        box.innerHTML = ''
        loras.forEach(l => addLoraRow(root, l.path, l.weight))
        if (!box.querySelector('.ed-lora-row')) addLoraRow(root)   
      })
    } finally { ed._bsync = false }   
  }
  function syncBeanFields(src) {   
    if (ed._bsync) return; ed._bsync = true
    try {
      ;['.ed-gb-steps', '.ed-gb-seed', '.ed-gb-neg', '.ed-gb-sampler', '.ed-gb-scheduler', '.ed-gb-cfg'].forEach(s => {   
        const el = src.querySelector(s); if (!el) return
        otherBeans(src).forEach(root => {
          const d = root.querySelector(s); if (!d) return
          
          if (s === '.ed-gb-steps') d.dataset.touched = el.dataset.touched ? '1' : ''
          if (d.value !== el.value) d.value = el.value
        })
      })
    } finally { ed._bsync = false }
  }
  
  
  async function reimage() {
    const p = reimagePanel(), model = aiGenModel()
    if (!model) return aiStatus('needs a local SDXL model (Setup → Add models)')   
    const pr = p && p.querySelector('.ed-ri-prompt'), prompt = ((pr && pr.value) || '').trim()
    if (!prompt) return aiStatus('type how to change it first')
    const d = aiDims(ed.W, ed.H), root = beanRoot(p)
    const gs = genSettings(root), ex = beanExtras(root)
    const body = { model, prompt, ...gs, ...ex, init_image: exportDataURL('image/png'), width: d.w, height: d.h }
    if (body.strength == null) body.strength = 0.55
    const out = await aiPost(body, 're-imagining')
    if (out) loadResult(out)
  }
  function wireAI() {
    fetch(API + '/models').then(r => r.json()).then(j => {
      const sel = ed.host.querySelector('.ed-ai-model'); if (!sel) return
      const ck = j.checkpoints || []
      ed.loraList = j.loras || []   
      const all = ck.filter(c => c.type === 'inpaint' || c.type === 'sdxl')
      all.sort((a, b) => (a.type === 'inpaint' ? 0 : 1) - (b.type === 'inpaint' ? 0 : 1))   
      sel.innerHTML = all.length ? all.map(c => `<option value="${c.path}">${c.name}</option>`).join('') : '<option value="">no model installed</option>'
      paintAiCard()   
    }).catch(() => {})
    ed.host.querySelectorAll('.ed-bean').forEach(root => {   
      if (!root.querySelector('.ed-loras .ed-lora-row')) addLoraRow(root)   
      const la = root.querySelector('.ed-lora-add'); if (la) la.onclick = () => { addLoraRow(root); syncBeanLoras(root) }
      const st = root.querySelector('.ed-gb-steps'); if (st) st.addEventListener('input', () => { st.dataset.touched = '1'; syncBeanFields(root) })
      wireBeanExtras(root)   
      if (!root.dataset.syncwired) { root.dataset.syncwired = '1'
        root.addEventListener('change', e => {   
          if (e.target.matches('.ed-lora-sel, .ed-lora-w')) syncBeanLoras(root)
          else if (e.target.matches('.ed-gb-seed, .ed-gb-neg, .ed-gb-sampler, .ed-gb-scheduler, .ed-gb-cfg, .ed-gb-steps')) syncBeanFields(root)
        })
      }
    })
    paintAiCard()
    ed.host.querySelectorAll('.ed-aw').forEach(b => { if (+b.dataset.aw === ed.maskW) b.classList.add('on'); b.onclick = () => { ed.maskW = +b.dataset.aw; ed.host.querySelectorAll('.ed-aw').forEach(x => x.classList.toggle('on', x === b)) } })
    const cl = ed.host.querySelector('.ed-ai-clear'); if (cl) cl.onclick = clearMask
    ed.host.querySelectorAll('.ed-ai-go').forEach(b => b.onclick = () => aiEdit(b.dataset.ai))
    ed.host.querySelectorAll('.ed-ai-ext').forEach(b => b.onclick = () => aiExtend(b.dataset.ext))
    const rg = ed.host.querySelector('.ed-ri-go'); if (rg) rg.onclick = reimage         
    
    const mk = ed.host.querySelector('.ed-fx-make'); if (mk) mk.onclick = fxMake
    const rm = ed.host.querySelector('.ed-fx-remake'); if (rm) rm.onclick = fxMake
    const ct = ed.host.querySelector('.ed-fx-cut'); if (ct) ct.onclick = fxCut
    const tg = ed.host.querySelector('.ed-fx-tighten'); if (tg) tg.onclick = fxCropTighten
    const bk = ed.host.querySelector('.ed-fx-back'); if (bk) bk.onclick = fxBack
    
    const mcb = ed.host.querySelector('.ed-fx-match-cb'), mrow = ed.host.querySelector('.ed-fx-matchrow')
    if (mcb && mrow) mcb.addEventListener('change', () => { mrow.hidden = !mcb.checked })
    const ms = ed.host.querySelector('.ed-fx-match-s'), msv = ed.host.querySelector('.ed-fx-match-sv')
    if (ms && msv) ms.addEventListener('input', () => { msv.textContent = (+ms.value).toFixed(2) })
    
    const fra = ed.host.querySelector('.ed-fx-ref-add'), fron = ed.host.querySelector('.ed-fx-ref-on'), frth = ed.host.querySelector('.ed-fx-ref-thumb'), frx = ed.host.querySelector('.ed-fx-ref-x')
    const rlcb = ed.host.querySelector('.ed-fx-reflook-cb'), rlrow = ed.host.querySelector('.ed-fx-lookrow')   
    if (rlcb && rlrow) rlcb.addEventListener('change', () => { rlrow.hidden = !rlcb.checked })
    const rls = ed.host.querySelector('.ed-fx-reflook-s'), rlsv = ed.host.querySelector('.ed-fx-reflook-sv')
    if (rls && rlsv) rls.addEventListener('input', () => { rlsv.textContent = (+rls.value).toFixed(2) })
    const lpcb = ed.host.querySelector('.ed-fx-lockpose-cb'), lprow = ed.host.querySelector('.ed-fx-lockrow')   
    if (lpcb && lprow) lpcb.addEventListener('change', () => { lprow.hidden = !lpcb.checked })
    const lps = ed.host.querySelector('.ed-fx-lockpose-s'), lpsv = ed.host.querySelector('.ed-fx-lockpose-sv')
    if (lps && lpsv) lps.addEventListener('input', () => { lpsv.textContent = (+lps.value).toFixed(2) })
    if (fra) fra.onclick = async () => {
      if (!invoke) return
      try { const path = await invoke('pick_image'); if (!path) return; const url = await invoke('read_b64', { path }); ed.fxRefPic = url; if (frth) frth.src = url; if (fron) fron.hidden = false; fra.textContent = '🖼 replace reference pic' }
      catch (e) { fxStatus('⚠️ could not load that reference') }
    }
    if (frx) frx.onclick = () => { ed.fxRefPic = null; if (fron) fron.hidden = true; if (fra) fra.textContent = '🖼 load a reference pic' }
    ed.fxTool = ed.fxTool || 'box'
    ed.host.querySelectorAll('.ed-fx-seltool').forEach(b => b.onclick = () => {
      ed.fxTool = b.dataset.fxtool; fxClearSel()
      ed.host.querySelectorAll('.ed-fx-seltool').forEach(x => x.classList.toggle('on', x === b))
      const prev = ed.host.querySelector('.ed-fx-preview'); if (prev) prev.style.cursor = ed.fxTool === 'wand' ? 'cell' : 'crosshair'
      fxStatus(ed.fxTool === 'wand' ? 'wand — drag out from a colour to grow the reach, release to erase' : 'draw a ' + (ed.fxTool === 'oval' ? 'oval' : 'box') + ' → move · resize → keep / cut out')
    })
    fxWireCropDrag()
    const skeep = ed.host.querySelector('.ed-fx-selkeep'); if (skeep) skeep.onclick = () => fxCommitSel('keep')
    const scut = ed.host.querySelector('.ed-fx-selcut'); if (scut) scut.onclick = () => fxCommitSel('cut')
    const sxb = ed.host.querySelector('.ed-fx-selx'); if (sxb) sxb.onclick = () => { fxClearSel(); fxStatus('selection cleared') }
    const dp = ed.host.querySelector('.ed-fx-drop'); if (dp) dp.onclick = fxPlace
  }

  
  
  const clamp01 = x => Math.max(0, Math.min(1, x))
  const clamp255 = x => Math.max(0, Math.min(255, Math.round(+x || 0)))
  function hsvToRgb(h, s, v) { const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c; let r, g, b
    if (h < 60) [r, g, b] = [c, x, 0]; else if (h < 120) [r, g, b] = [x, c, 0]; else if (h < 180) [r, g, b] = [0, c, x]
    else if (h < 240) [r, g, b] = [0, x, c]; else if (h < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x]
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)] }
  function rgbToHsv(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0
    if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360 }
    return { h, s: mx ? d / mx : 0, v: mx } }
  const rgbToHex = (r, g, b) => '#' + [r, g, b].map(x => clamp255(x).toString(16).padStart(2, '0')).join('')
  function hexToRgb(hex) { const m = /^#?([0-9a-f]{6})$/i.exec((hex || '').trim()); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] }
  function openColorPicker(anchor, initialHex, onPick, onClose) {
    document.querySelectorAll('.ed-cpick').forEach(m => m.remove())
    let { h, s, v } = rgbToHsv(...(hexToRgb(initialHex) || [255, 59, 48]))
    const pop = document.createElement('div'); pop.className = 'ed-cpick'
    pop.innerHTML = '<div class="ed-cp-sv"><div class="ed-cp-sat"></div><div class="ed-cp-val"></div><div class="ed-cp-handle"></div></div><div class="ed-cp-hue"><div class="ed-cp-huethumb"></div></div><div class="ed-cp-fields"><label>R<input class="ed-cp-r" type="number" min="0" max="255"></label><label>G<input class="ed-cp-g" type="number" min="0" max="255"></label><label>B<input class="ed-cp-b" type="number" min="0" max="255"></label><label class="ed-cp-hexl">hex<input class="ed-cp-hex" type="text" spellcheck="false"></label></div>'
    document.body.appendChild(pop)
    const r0 = anchor.getBoundingClientRect()
    pop.style.left = Math.max(8, Math.min(r0.left, innerWidth - pop.offsetWidth - 8)) + 'px'
    pop.style.top = Math.min(r0.bottom + 6, innerHeight - pop.offsetHeight - 8) + 'px'
    const sv = pop.querySelector('.ed-cp-sv'), handle = pop.querySelector('.ed-cp-handle')
    const hue = pop.querySelector('.ed-cp-hue'), huethumb = pop.querySelector('.ed-cp-huethumb')
    const rI = pop.querySelector('.ed-cp-r'), gI = pop.querySelector('.ed-cp-g'), bI = pop.querySelector('.ed-cp-b'), hexI = pop.querySelector('.ed-cp-hex')
    let touched = false
    function paint(fire) {
      const [hr, hg, hb] = hsvToRgb(h, 1, 1); sv.style.background = 'rgb(' + hr + ',' + hg + ',' + hb + ')'
      const [r, g, b] = hsvToRgb(h, s, v)
      handle.style.left = (s * 100) + '%'; handle.style.top = ((1 - v) * 100) + '%'; handle.style.background = 'rgb(' + r + ',' + g + ',' + b + ')'
      huethumb.style.left = (h / 360 * 100) + '%'
      if (document.activeElement !== rI) rI.value = r; if (document.activeElement !== gI) gI.value = g; if (document.activeElement !== bI) bI.value = b
      if (document.activeElement !== hexI) hexI.value = rgbToHex(r, g, b)
      if (fire !== false) { touched = true; onPick(rgbToHex(r, g, b)) }
    }
    function drag(el, at) { el.addEventListener('mousedown', e => { e.preventDefault(); at(e); const mv = ev => at(ev), up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up) }; addEventListener('mousemove', mv); addEventListener('mouseup', up) }) }
    drag(sv, e => { const r = sv.getBoundingClientRect(); s = clamp01((e.clientX - r.left) / r.width); v = 1 - clamp01((e.clientY - r.top) / r.height); paint() })
    drag(hue, e => { const r = hue.getBoundingClientRect(); h = clamp01((e.clientX - r.left) / r.width) * 360; paint() })
    const fromRgb = () => { ({ h, s, v } = rgbToHsv(clamp255(rI.value), clamp255(gI.value), clamp255(bI.value))); paint() }
    ;[rI, gI, bI].forEach(i => i.addEventListener('input', fromRgb))
    hexI.addEventListener('input', () => { const rgb = hexToRgb(hexI.value); if (rgb) { ({ h, s, v } = rgbToHsv(...rgb)); paint() } })
    paint(false)
    const close = e => { if (pop.contains(e.target) || e.target === anchor) return; document.removeEventListener('mousedown', close); pop.remove(); if (touched && onClose) onClose() }
    setTimeout(() => document.addEventListener('mousedown', close), 0)
    return pop
  }
  
  function printDoc() {
    const url = exportDataURL('image/png')
    let pf = document.getElementById('ed-printframe'); if (!pf) { pf = document.createElement('div'); pf.id = 'ed-printframe'; document.body.appendChild(pf) }
    pf.innerHTML = '<img src="' + url + '">'; setTimeout(() => window.print(), 60)
  }
  function exportDataURL(mime, q) {
    const out = document.createElement('canvas'); out.width = ed.W; out.height = ed.H; const o = out.getContext('2d')
    o.drawImage(ed.base, 0, 0)   
    o.drawImage(ed.ink, 0, 0)
    for (const ob of ed.objects) drawObject(o, ob)
    return out.toDataURL(mime || 'image/png', q)
  }
  
  async function save() {
    const src = ed.srcPath
    const folder = (HOME && (HOME.stills || HOME.gallery)) || (src ? src.slice(0, src.lastIndexOf('/')) : null)
    if (!folder) return alert('open a photo from the gallery first, then save drops a copy beside it')
    const fname = (src ? src.split('/').pop() : ed.name) || 'image.png'
    let ext = (fname.match(/\.([^.]+)$/) || [, 'png'])[1].toLowerCase()
    const mime = (ext === 'jpg' || ext === 'jpeg') ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : 'image/png'
    if (mime === 'image/png') ext = 'png'
    
    const base = fname.replace(/\.[^.]+$/, '').replace(/-\d{1,2}$/, '')
    let n = 1
    try {
      const l = await invoke('list_dir', { path: folder })
      const esc = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const re = new RegExp('^' + esc + '-(\\d+)\\.' + ext + '$', 'i')
      for (const im of l.images) { const m = im.name.match(re); if (m) n = Math.max(n, +m[1] + 1) }
    } catch (_) {}
    const outName = base + '-' + n + '.' + ext
    try {
      await invoke('write_b64', { path: folder + '/' + outName, b64: exportDataURL(mime, 0.92) })
      if (window.MIRAI_REFRESH) window.MIRAI_REFRESH()
      flashSaved(outName)
    } catch (e) { alert('save failed: ' + e) }
  }
  
  async function saveAs() {
    const src = ed.srcPath
    const fname = (src ? src.split('/').pop() : ed.name) || 'image.png'
    const base = fname.replace(/\.[^.]+$/, '').replace(/-\d{1,2}$/, '')
    const ext = (fname.match(/\.([^.]+)$/) || [, 'png'])[1].toLowerCase()
    let dest
    try { dest = await invoke('save_as', { defaultName: base + '-edit.' + ext }) }
    catch (e) { return alert('save as failed: ' + e) }
    if (!dest) return   
    const dext = (dest.match(/\.([^.]+)$/) || [, 'png'])[1].toLowerCase()
    if (dext === 'html' || dext === 'htm') {   
      const nm = dest.split('/').pop().replace(/\.[^.]+$/, '')
      const html = '<!doctype html><meta charset="utf-8"><title>' + nm + '</title><style>html,body{margin:0;background:#111}img{display:block;max-width:100%;height:auto;margin:0 auto}</style><img src="' + exportDataURL('image/png') + '">'
      try { await invoke('write_b64', { path: dest, b64: 'data:text/html;base64,' + btoa(unescape(encodeURIComponent(html))) }); if (window.MIRAI_REFRESH) window.MIRAI_REFRESH(); flashSaved(dest.split('/').pop()) } catch (e) { alert('save failed: ' + e) }
      return
    }
    const mime = (dext === 'jpg' || dext === 'jpeg') ? 'image/jpeg' : dext === 'webp' ? 'image/webp' : 'image/png'
    try {
      await invoke('write_b64', { path: dest, b64: exportDataURL(mime, 0.92) })
      if (window.MIRAI_REFRESH) window.MIRAI_REFRESH()
      flashSaved(dest.split('/').pop())
    } catch (e) { alert('save failed: ' + e) }
  }
  function flashSaved(name) {
    const root = ed.host.querySelector('.ed'); if (!root) return
    let t = root.querySelector('.ed-toast')
    if (!t) { t = document.createElement('div'); t.className = 'ed-toast'; root.appendChild(t) }
    t.textContent = '✓ saved ' + name; t.classList.add('show')
    clearTimeout(ed._toast); ed._toast = setTimeout(() => t.classList.remove('show'), 1900)
  }

  
  function selectTool(name) { ed.tool = name; cancelTextInputs(); if (name === 'crop') startCrop(); else if (ed.crop) cancelCrop(); if (name === 'insert') { doInsert(); ed.tool = 'select' } if (ed.ov) ed.ov.style.cursor = ed.tool === 'text' ? A_CURSOR : ''; syncTools(); syncTextCtrls() }
  
  function syncTextCtrls() {
    const box = ed.host.querySelector('.ed-text-ctrls'); if (!box) return
    const show = ed.tool === 'text' || (ed.sel && ed.sel.type === 'text')
    box.hidden = !show; if (!show) return
    const cur = (ed.sel && ed.sel.type === 'text') ? ed.sel : { font: ed.textFont, size: ed.textSize }
    const f = ed.host.querySelector('.ed-font'), s = ed.host.querySelector('.ed-fs'), v = ed.host.querySelector('.ed-fs-v')
    if (f) f.value = cur.font || 'system-ui'; if (s) s.value = Math.round(cur.size); if (v) v.textContent = Math.round(cur.size)
  }
  
  
  const TIPS = (window.LEO_TIPS && window.LEO_TIPS.edit) || {}
  function paintTips() {
    const M = window.LEO_TIPS
    ed.host.querySelectorAll('.ed-tip').forEach(el => {
      const k = el.dataset.tip, t = TIPS[k]; if (!t) return
      el.innerHTML = t + (M && M.xBtn ? M.xBtn('edit_' + k) : '')   
      const off = !!(M && M.dismissed && M.dismissed('edit_' + k))
      el.classList.toggle('ed-tip-off', off)
      const info = ed.host.querySelector(`.ed-panel[data-panel="${k}"] .ed-panel-info`); if (info) info.classList.toggle('on', !off)   
      const badge = ed.host.querySelector(`.ed-panel[data-panel="${k}"] .ed-ai-card`); if (badge) badge.classList.toggle('ed-tip-off', off)   
    })
  }
  function syncTools() {
    ed.host.querySelectorAll('.ed-t').forEach(b => b.classList.toggle('on', b.dataset.tool === ed.tool))
    ed.ov.style.cursor = ed.tool === 'pan' ? 'grab' : (ed.tool === 'select' || ed.tool === 'erase') ? 'default' : 'crosshair'
    const hint = ed.host.querySelector('#ed-hint'); if (hint) hint.innerHTML = TIPS[ed.tool] || ''
  }
  
  function applyHidden() {
    ed.host.querySelectorAll('.ed-tools').forEach(g => g.classList.toggle('ed-customizing', ed.customizing))
    ed.host.querySelectorAll('.ed-t[data-tool]').forEach(b => {
      const hid = HIDDEN.has(b.dataset.tool)
      b.classList.toggle('ed-t-off', hid)
      b.classList.toggle('ed-t-hide', hid && !ed.customizing)
    })
    const cz = ed.host.querySelector('.ed-customize'); if (cz) { cz.textContent = ed.customizing ? 'done' : 'customize'; cz.classList.toggle('on', ed.customizing) }
  }
  function toggleCustomize() { ed.customizing = !ed.customizing; if (!ed.customizing && HIDDEN.has(ed.tool)) selectTool('select'); applyHidden() }
  function toggleHide(t) { HIDDEN.has(t) ? HIDDEN.delete(t) : HIDDEN.add(t); try { localStorage.setItem('mirai_tools_hidden', JSON.stringify([...HIDDEN])) } catch (_) {} applyHidden() }
  function cancelTextInputs() { ed.host.querySelectorAll('.ed-textin').forEach(i => i.remove()) }
  function syncAdj() { ed.host.querySelectorAll('[data-adj]').forEach(s => { s.value = ed.adj[s.dataset.adj]; const b = ed.host.querySelector(`[data-v="${s.dataset.adj}"]`); if (b) b.textContent = ed.adj[s.dataset.adj] }) }
  function wireBar() {
    ed.host.querySelectorAll('.ed-t').forEach(b => b.onclick = () => { if (ed.customizing) toggleHide(b.dataset.tool); else selectTool(ed.tool === b.dataset.tool ? 'pan' : b.dataset.tool) })   
    ed.host.querySelectorAll('.ed-flt').forEach(b => b.onclick = () => { ed.filter = b.dataset.flt; ed.host.querySelectorAll('.ed-flt').forEach(x => x.classList.toggle('on', x === b)); renderBase() })
    const cz = ed.host.querySelector('.ed-customize'); if (cz) cz.onclick = toggleCustomize
    applyHidden()
    ed.host.querySelectorAll('.ed-sw').forEach(b => { if (b.dataset.color === ed.color) b.classList.add('on'); b.onclick = () => { ed.color = b.dataset.color; ed.host.querySelectorAll('.ed-sw').forEach(x => x.classList.toggle('on', x === b)); if (ed.sel && ed.sel.type === 'text') { ed.sel.color = ed.color; renderOverlay(); pushUndo() } } })
    const mp = ed.host.querySelector('.ed-stillpick'); if (mp) { mp.style.color = ed.color; mp.onclick = () => openColorPicker(mp, ed.color, hex => { ed.color = hex; mp.style.color = hex; ed.host.querySelectorAll('.ed-sw').forEach(x => x.classList.remove('on')); if (ed.sel && ed.sel.type === 'text') { ed.sel.color = hex; renderOverlay() } }, () => { if (ed.sel && ed.sel.type === 'text') pushUndo() }) }
    ed.host.querySelectorAll('.ed-w').forEach(b => { if (+b.dataset.width === ed.width) b.classList.add('on'); b.onclick = () => { ed.width = +b.dataset.width; ed.host.querySelectorAll('.ed-w').forEach(x => x.classList.toggle('on', x === b)) } })
    const fontSel = ed.host.querySelector('.ed-font'), fsS = ed.host.querySelector('.ed-fs'), fsV = ed.host.querySelector('.ed-fs-v')
    if (fontSel) fontSel.onchange = () => { ed.textFont = fontSel.value; if (ed.sel && ed.sel.type === 'text') { ed.sel.font = fontSel.value; renderOverlay(); pushUndo() } }
    if (fsS) { fsS.addEventListener('input', () => { const n = +fsS.value; ed.textSize = n; if (fsV) fsV.textContent = n; if (ed.sel && ed.sel.type === 'text') { ed.sel.size = n; renderOverlay() } })
      fsS.addEventListener('change', () => { if (ed.sel && ed.sel.type === 'text') pushUndo() }) }
    ed.host.querySelectorAll('.ed-xbtn').forEach(b => b.onclick = () => xform(b.dataset.x))
    const strS = ed.host.querySelector('.ed-str-s')
    if (strS) strS.addEventListener('input', () => {
      const d = parseFloat(strS.value) || 0, v = ed.host.querySelector('.ed-str-v')
      if (v) v.textContent = (d > 0 ? '+' : '') + d + '°'
      if (ed.wrap) ed.wrap.style.transform = d ? `rotate(${d}deg) scale(${coverScale(d)})` : ''   
    })
    const pctS = ed.host.querySelector('.ed-rpct-s'), pctN = ed.host.querySelector('.ed-rpct-n')
    if (pctS && pctN) {
      const upd = () => { const p = clampPct(pctN.value), rnow = ed.host.querySelector('.ed-rnow'), rnew = ed.host.querySelector('.ed-rnew'); if (rnow) rnow.textContent = ed.W + ' × ' + ed.H; if (rnew) rnew.textContent = Math.max(1, Math.round(ed.W * p / 100)) + ' × ' + Math.max(1, Math.round(ed.H * p / 100)) }
      pctS.addEventListener('input', () => { pctN.value = pctS.value; upd() })
      pctN.addEventListener('input', () => { pctS.value = clampPct(pctN.value); upd() })
      upd()
    }
    ed.host.querySelectorAll('.ed-zb').forEach(b => b.onclick = () => {
      const scroll = ed.host.querySelector('.ed-scroll'), r = scroll.getBoundingClientRect()
      if (b.dataset.z === 'fit') { ed.zoom = 1; fitStage(); scroll.scrollLeft = 0; scroll.scrollTop = 0 }
      else edZoomAt(r.left + r.width / 2, r.top + r.height / 2, b.dataset.z === 'in' ? 1.25 : 0.8)   
    })
    ed.host.querySelectorAll('.ed-act').forEach(b => b.onclick = () => {
      const a = b.dataset.act
      if (a === 'undo') undo()
      else if (a === 'redo') redo()
      else if (a === 'tools') { const hidden = ed.toggleFocusHide ? ed.toggleFocusHide() : false; b.classList.toggle('on', hidden) }   
      else if (a === 'info') {   
        const rt = ed.host.querySelector('.ed'), M = window.LEO_TIPS
        const showing = rt.classList.contains('ed-tips')
        const anyHidden = !showing || [...ed.host.querySelectorAll('.ed-tip')].some(t => t.classList.contains('ed-tip-off'))
        if (anyHidden) { if (M) M.reviveAll('edit_'); rt.classList.add('ed-tips'); b.classList.add('on'); paintTips() }   
        else { rt.classList.remove('ed-tips'); b.classList.remove('on') }                                                  
        try { localStorage.setItem('leo_edit_tips', rt.classList.contains('ed-tips') ? '1' : '0') } catch (_) {}
      }
      else if (a === 'save') save()
      else if (a === 'saveas') saveAs()
      else if (a === 'reopen') mountInto(ed.host, HOME)
      else if (a === 'new') openNewMenu(b)
      else if (a === 'print') printDoc()
    })
    ed.host.querySelectorAll('[data-adj]').forEach(s => s.addEventListener('input', () => { ed.adj[s.dataset.adj] = +s.value; const v = ed.host.querySelector(`[data-v="${s.dataset.adj}"]`); if (v) v.textContent = s.value; renderBase() }))
    ed.host.querySelector('.ed-adj-reset').onclick = () => { ed.adj = { b: 0, c: 0, s: 0, w: 0, hi: 0, sh: 0 }; syncAdj(); renderBase() }
    document.addEventListener('keydown', onKey)
    ed.host.addEventListener('click', e => {   
      const x = e.target.closest('[data-tip-close]'); if (!x) return
      if (window.LEO_TIPS) window.LEO_TIPS.dismiss(x.dataset.tipClose)
      const tip = x.closest('.ed-tip'); if (tip) tip.classList.add('ed-tip-off')
    })
  }
  
  
  
  
  
  
  
  function dockPanels(o) {
    const host = o.host, edRoot = host.querySelector('.ed')
    const SIDES = ['left', 'right', 'top', 'bottom']
    const DEFAULT = o.defaults
    let layout
    try { layout = JSON.parse(localStorage.getItem(o.store) || 'null') } catch (_) { layout = null }
    if (!layout || typeof layout !== 'object') layout = {}
    for (const k in DEFAULT) if (!layout[k] || !SIDES.includes(layout[k].side)) layout[k] = { ...DEFAULT[k] }   
    const save = () => { try { localStorage.setItem(o.store, JSON.stringify(layout)) } catch (_) {} }
    const panelEl = k => host.querySelector(`.ed-panel[data-panel="${k}"]`)
    const dockEl = s => host.querySelector(`.ed-dock[data-side="${s}"]`)
    const r = { layout, focusHide: false }

    function apply(k) {
      const p = panelEl(k); if (!p) return
      const st = layout[k], d = dockEl(st.side)
      if (d && p.parentElement !== d) d.appendChild(p)
      p.hidden = !st.open
      const tb = host.querySelector(`.ed-pt[data-toggle="${k}"]`); if (tb) tb.classList.toggle('on', !!st.open)
      if (o.onApply) o.onApply(k, st)
    }
    const refit = () => setTimeout(o.refit || (() => {}), 60)

    
    
    const exitFocus = () => { r.focusHide = false; const tb = host.querySelector('.ed-toolsbtn'); if (tb) tb.classList.remove('on') }
    host.querySelectorAll('.ed-pt').forEach(b => b.onclick = () => {           
      const k = b.dataset.toggle; if (!layout[k]) return
      if (r.focusHide) { exitFocus(); layout[k].open = true; apply(k); save(); refit(); return }   
      layout[k].open = !layout[k].open; apply(k); save(); refit()
    })
    
    r.toggleFocusHide = () => {
      r.focusHide = !r.focusHide
      if (r.focusHide) { host.querySelectorAll('.ed-panel').forEach(p => p.hidden = true); host.querySelectorAll('.ed-pt').forEach(t => t.classList.remove('on')) }
      else Object.keys(layout).forEach(apply)   
      refit(); return r.focusHide
    }

    
    const edgeAt = e => {
      const rr = edRoot.getBoundingClientRect()
      const d = { left: (e.clientX - rr.left) / rr.width, right: (rr.right - e.clientX) / rr.width, top: (e.clientY - rr.top) / rr.height, bottom: (rr.bottom - e.clientY) / rr.height }
      return Object.keys(d).reduce((a, b) => d[b] < d[a] ? b : a)
    }
    const showZone = edge => { let z = edRoot.querySelector('.ed-dockzone'); if (!z) { z = document.createElement('div'); z.className = 'ed-dockzone'; edRoot.appendChild(z) } z.dataset.edge = edge }
    const clearZone = () => { const z = edRoot.querySelector('.ed-dockzone'); if (z) z.remove() }
    host.querySelectorAll('.ed-panel-head').forEach(head => {
      let start = null, active = false, key = null
      const mv = e => {
        if (!start) return
        if (!active && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) { active = true; head.closest('.ed-panel').classList.add('ed-dragging') }
        if (active) showZone(edgeAt(e))
      }
      const up = e => {
        window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up)
        clearZone(); head.closest('.ed-panel').classList.remove('ed-dragging')
        if (active && key) { layout[key].side = edgeAt(e); apply(key); save(); refit() }
        start = null; active = false
      }
      head.addEventListener('mousedown', e => {
        if (e.target.closest('.ed-panel-info')) return   
        key = head.closest('.ed-panel').dataset.panel
        start = { x: e.clientX, y: e.clientY }; active = false
        window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up)
      })
    })
    
    host.querySelectorAll('.ed-panel-info').forEach(b => b.onclick = e => {
      e.stopPropagation()
      const k = b.closest('.ed-panel').dataset.panel, M = window.LEO_TIPS
      host.querySelector('.ed').classList.add('ed-tips')
      const ib = host.querySelector('.ed-infobtn'); if (ib) ib.classList.add('on')
      try { localStorage.setItem('leo_edit_tips', '1') } catch (_) {}
      const tip = host.querySelector(`.ed-tip[data-tip="${k}"]`); if (!tip) return
      const off = tip.classList.toggle('ed-tip-off')
      if (M) { off ? M.dismiss('edit_' + k) : M.revive('edit_' + k) }
      b.classList.toggle('on', !off)
      const badge = b.closest('.ed-panel').querySelector('.ed-ai-card'); if (badge) badge.classList.toggle('ed-tip-off', off)   
    })

    Object.keys(layout).forEach(apply); refit()
    r.apply = apply
    return r
  }
  function wirePanels() {
    const DEFAULT = { markup: { side: 'left', open: true }, filters: { side: 'left', open: false }, adjust: { side: 'left', open: false }, transform: { side: 'left', open: false }, ai: { side: 'right', open: false }, reimage: { side: 'right', open: false }, fairy: { side: 'right', open: false } }
    const r = dockPanels({ host: ed.host, defaults: DEFAULT, store: 'leo_edit_panels', refit: fitStage,
      onApply: (k, st) => { if (k === 'transform' && !st.open) clearStraightenPreview() } })   
    ed.toggleFocusHide = r.toggleFocusHide
  }
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  

  function onKey(e) {
    if (!ed || !ed.base || !ed.base.isConnected) return
    if (window.EASEL_KEYS_OK && !window.EASEL_KEYS_OK(e)) return   
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo() }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && ed.sel && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); spliceObj(ed.sel); pushUndo() }
  }

  
  window.MIRAI_EDIT = { mountInto, openImage, dockPanels, pixelFn, state: () => ed, use: e => { ed = e } }   
})()
