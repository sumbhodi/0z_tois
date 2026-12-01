











;(function () {
  'use strict'
  const API = window.LEO_AT.assistant
  const T = window.__TAURI__ && window.__TAURI__.core
  const invoke = T && T.invoke
  const src = p => (T && T.convertFileSrc ? T.convertFileSrc(p) : API + '/media/file?path=' + encodeURIComponent(p))
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const home = p => String(p || '').replace(/^\/Users\/[^/]+/, '~')
  let LIST = null
  async function list (fresh) {
    if (LIST && !fresh) return LIST
    try { LIST = (await (await fetch(API + '/grip/list')).json()).recipes || [] } catch (e) { LIST = [] }
    return LIST
  }

  const css = document.createElement('style'); css.textContent = `
  .grip-fab{position:fixed;left:14px;bottom:14px;z-index:60;min-width:64px;min-height:64px;padding:0 18px;border-radius:var(--r-md);border:1px solid var(--accent-line);
    background:var(--surface-2);color:var(--text);font-size:var(--fs-18px);cursor:pointer;box-shadow:0 3px 0 var(--black-a50)}
  .grip-fab[hidden]{display:none}
  .grip-fab:active{transform:translateY(2px);box-shadow:0 1px 0 var(--black-a50)}
  .grip-drawer{position:fixed;left:14px;bottom:90px;z-index:61;width:min(460px,calc(100vw - 28px));max-height:calc(100vh - 120px);overflow:auto;
    background:var(--surface);border:1px solid var(--line-2);border-radius:var(--r-md);padding:12px;box-shadow:0 10px 40px var(--black-a60)}
  .grip-drawer[hidden]{display:none}
  .grip-drawer h2{margin:0 0 8px;font-size:var(--fs-16px);color:var(--accent)}
  .grip-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}
  .grip-btn{min-height:64px;border-radius:var(--r-md);border:1px solid var(--line-2);background:var(--surface-2);color:var(--text);cursor:pointer;
    font-size:var(--fs-14px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px}
  .grip-btn b{font-size:var(--fs-20px)} .grip-btn:hover,.grip-btn:focus-visible{border-color:var(--accent-line)}
  .grip-form{margin-top:10px;border-top:1px solid var(--line-2);padding-top:10px}
  .grip-form .grip-blurb{color:var(--text-soft);font-size:var(--fs-13px);margin:0 0 8px}
  .grip-field{display:grid;gap:4px;margin-bottom:8px}
  .grip-field label{font-size:var(--fs-13px);color:var(--text-dim)}
  .grip-field input,.grip-field select,.grip-field textarea{min-height:40px;font-size:var(--fs-14px);background:var(--bg);color:var(--text);border:1px solid var(--line-2);border-radius:var(--r-sm);padding:6px}
  .grip-field textarea{min-height:64px}
  .grip-row{display:flex;gap:6px;flex-wrap:wrap}
  .grip-row button{min-height:40px;padding:0 12px;border-radius:var(--r-sm);border:1px solid var(--line-2);background:var(--surface-2);color:var(--text);cursor:pointer;font-size:var(--fs-13px)}
  .grip-go{min-height:56px!important;min-width:120px;font-size:var(--fs-16px)!important;background:var(--ok-soft)!important;border-color:var(--ok-line)!important;color:var(--ok-ink)!important}
  .grip-status{font-size:var(--fs-13px);color:var(--text-soft);margin:8px 0}
  .grip-out{display:grid;gap:6px}
  .grip-out img{max-width:100%;border-radius:var(--r-sm);border:1px solid var(--line-2)}
  .grip-out code{font-size:var(--fs-12px);word-break:break-all;color:var(--text-dim)}
  .grip-log{margin-top:10px;font-size:var(--fs-12px);color:var(--text-dim)} .grip-log li{margin:2px 0}
  `; document.head.appendChild(css)

  
  const fieldVal = (prm, el) => {
    const v = el.type === 'checkbox' ? el.checked : el.value.trim()
    if (v === '' || v == null) return undefined
    if (prm.type === 'files') return v.split('\n').map(s => s.trim()).filter(Boolean)
    if (prm.type === 'spans' || prm.type === 'box') { try { return JSON.parse(v) } catch (_) { return v } }
    if (['sec', 'num', 'int'].includes(prm.type)) return Number(v)
    return v
  }
  const shown = (prm, v) => v == null ? '' : prm.type === 'files' ? [].concat(v).join('\n') : (typeof v === 'object' ? JSON.stringify(v) : String(v))
  const here = () => (window.MIRAI_VEDIT && window.MIRAI_VEDIT.current && window.MIRAI_VEDIT.current()) || null

  
  function form (host, r, fill, by) {
    fill = fill || {}
    const f = document.createElement('div'); f.className = 'grip-form'; f.setAttribute('role', 'group'); f.setAttribute('aria-label', r.label)
    f.innerHTML = `<h2>${esc(r.icon)} ${esc(r.label)}${r.ai ? ' <small>(its output is marked -AI)</small>' : ''}</h2><p class="grip-blurb">${esc(r.blurb)}</p>`
    const els = {}
    for (const p of r.params) {
      const d = document.createElement('div'); d.className = 'grip-field'; const id = 'grip-' + r.verb + '-' + p.name + '-' + Math.random().toString(36).slice(2, 6)
      const lab = `<label for="${id}">${esc(p.name)}${p.required ? ' (needed)' : ''}: ${esc(p.help)}</label>`
      let input
      if (p.choices) input = `<select id="${id}">${p.choices.map(c => `<option${c === (fill[p.name] ?? p.default) ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>`
      else if (p.type === 'bool') input = `<input id="${id}" type="checkbox"${(fill[p.name] ?? p.default) ? ' checked' : ''}>`
      else if (p.type === 'files') input = `<textarea id="${id}" placeholder="one path per line">${esc(shown(p, fill[p.name]))}</textarea>`
      else input = `<input id="${id}" ${['sec', 'num', 'int'].includes(p.type) ? 'type="number" step="any"' : 'type="text"'} placeholder="${esc(p.default ?? '')}" value="${esc(shown(p, fill[p.name]))}">`
      d.innerHTML = lab + input
      if (p.type === 'file' || p.type === 'files') {
        const row = document.createElement('div'); row.className = 'grip-row'
        row.innerHTML = `<button type="button" data-k="pick" aria-label="pick ${esc(p.name)} from the disk">📂 pick…</button><button type="button" data-k="here" aria-label="use the cutting room's ${p.type === 'files' ? 'clips' : 'clip'}">🎬 ${p.type === 'files' ? 'the cutting room\'s clips' : 'this clip'}</button>`
        row.querySelector('[data-k=pick]').onclick = async () => {
          if (!invoke) { alert('picking files works inside the app'); return }
          let ps = []; try { ps = await invoke('pick_media') } catch (_) { return }
          if (!ps || !ps.length) return
          const el = d.querySelector('#' + id); el.value = p.type === 'files' ? (el.value.trim() ? el.value.trim() + '\n' : '') + ps.join('\n') : ps[0]
        }
        row.querySelector('[data-k=here]').onclick = () => {
          const h = here(); if (!h || !h.path) { st.textContent = 'nothing is open in the cutting room'; return }
          d.querySelector('#' + id).value = p.type === 'files' ? h.paths.join('\n') : h.path
          if (h.range) for (const [k, v] of [['a', h.range.a], ['b', h.range.b]]) if (els[k] && !els[k].value) els[k].value = (+v).toFixed(2)
        }
        d.appendChild(row)
      }
      f.appendChild(d); els[p.name] = d.querySelector('#' + id)
    }
    const go = document.createElement('div'); go.className = 'grip-row'
    go.innerHTML = `<button type="button" class="grip-go" aria-label="run ${esc(r.label)}">▶ Run</button>`
    const st = document.createElement('div'); st.className = 'grip-status'; st.setAttribute('aria-live', 'polite')
    const out = document.createElement('div'); out.className = 'grip-out'
    f.append(go, st, out); host.appendChild(f)
    const btn = go.querySelector('button')
    btn.onclick = async () => {
      const params = {}; for (const p of r.params) { const v = fieldVal(p, els[p.name]); if (v !== undefined) params[p.name] = v }
      btn.disabled = true; st.textContent = 'starting…'; out.innerHTML = ''
      let j; try { j = await (await fetch(API + '/grip/run', { method: 'POST', body: JSON.stringify({ verb: r.verb, params, by }) })).json() } catch (e) { j = { error: 'Leonardo did not answer' } }
      if (!j.ok) { st.textContent = j.error || 'it did not start'; btn.disabled = false; return }
      const t0 = Date.now()
      for (;;) {
        await new Promise(res => setTimeout(res, 1000))
        let s; try { s = await (await fetch(API + '/grip/status?id=' + encodeURIComponent(j.id))).json() } catch (_) { continue }
        if (s.state === 'queued' || s.state === 'running') { st.textContent = s.state + ' · ' + Math.round((Date.now() - t0) / 1000) + ' s'; continue }
        btn.disabled = false
        if (s.state !== 'done') { st.textContent = '✗ ' + (s.error || 'it failed') + ' — nothing was made.'; return }
        show(out, s); st.textContent = '✓ ' + r.label + ' · ' + s.secs + ' s' + (s.note ? ' · ' + s.note : ''); paintLog(); return
      }
    }
    return f
  }
  function show (out, s) {
    const rb = s.readback
    if (rb && rb.exists) {
      const bits = [rb.duration != null ? rb.duration.toFixed(2) + ' s' : '', rb.width ? rb.width + '×' + rb.height : '', rb.mb + ' MB'].filter(Boolean).join(' · ')
      out.innerHTML = (rb.thumb ? `<img alt="first look at ${esc(rb.path.split('/').pop())}" src="${esc(src(rb.thumb))}">` : '') + `<div>${esc(bits)}</div><code>${esc(home(rb.path))}</code>`
      if (window.MIRAI_VEDIT && window.MIRAI_VEDIT.isMedia(rb.path)) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = '🎬 open in the cutting room'; b.setAttribute('aria-label', 'open what was made in the cutting room')
        b.onclick = () => { if (window.showTab) window.showTab('edit'); window.MIRAI_VEDIT.open([rb.path]) }
        const row = document.createElement('div'); row.className = 'grip-row'; row.appendChild(b); out.appendChild(row)
      }
    }
    if (s.data) { const pre = document.createElement('code'); pre.textContent = JSON.stringify(s.data); out.appendChild(pre) }
  }

  
  const fab = document.createElement('button'); fab.type = 'button'; fab.className = 'grip-fab'; fab.textContent = '✋ Grip'; fab.hidden = true
  fab.setAttribute('aria-label', 'Grip: Leonardo\'s edit recipes'); fab.setAttribute('aria-expanded', 'false')
  const dr = document.createElement('div'); dr.className = 'grip-drawer'; dr.hidden = true; dr.setAttribute('role', 'dialog'); dr.setAttribute('aria-label', 'Grip')
  document.body.append(fab, dr)
  const logBox = document.createElement('div'); logBox.className = 'grip-log'
  async function paintLog () {
    let l; try { l = await (await fetch(API + '/grip/log?n=12')).json() } catch (_) { return }
    logBox.innerHTML = `<details><summary>the last runs (${l.count || 0} in the log)</summary><ul>${(l.runs || []).slice().reverse().map(x =>
      `<li>${x.ok ? '✓' : '✗'} ${esc((x.t || '').replace('T', ' '))} · ${esc(x.verb)} · ${esc(x.secs)} s · ${esc(x.by)}${x.out ? ' · ' + esc(String(x.out).split('/').pop()) : ''}${x.error ? ' · ' + esc(x.error) : ''}</li>`).join('')}</ul></details>
      <details><summary>the seed: ${(l.seed || []).length} jobs main did by hand, 1 Dec</summary><ul>${(l.seed || []).map(x =>
      `<li>#${esc(x.row)} ${esc(x.verb)} — ${esc(x.did)}${x.grip ? ' · ✋ ' + esc(x.grip) : ' · not a grip recipe yet'}</li>`).join('')}</ul></details>`
  }
  async function paint (verb, fill) {
    const rs = await list(true)
    dr.innerHTML = '<h2>✋ Grip</h2>'
    if (!rs.length) { dr.insertAdjacentHTML('beforeend', '<p class="grip-blurb">Leonardo\'s grip did not answer (/grip/list). Is Leonardo\'s server up?</p>'); return }
    const g = document.createElement('div'); g.className = 'grip-grid'
    for (const r of rs) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'grip-btn'; b.innerHTML = `<b aria-hidden="true">${esc(r.icon)}</b>${esc(r.label)}`
      b.setAttribute('aria-label', r.label + ': ' + r.blurb); b.title = r.blurb
      b.onclick = () => { slot.innerHTML = ''; form(slot, r, (r.params.some(p => p.type === 'file') && here()) ? { path: here().path } : {}, 'hand') }
      g.appendChild(b)
    }
    const slot = document.createElement('div'); dr.append(g, slot, logBox); paintLog()
    if (verb) { const r = rs.find(x => x.verb === verb); if (r) form(slot, r, fill, 'hand') }
  }
  function toggle (on) { dr.hidden = !on; fab.setAttribute('aria-expanded', String(on)); if (on) paint() }
  fab.onclick = () => toggle(dr.hidden)
  const editPane = document.querySelector('.pane[data-pane=edit]')
  const sync = () => { const on = !!(editPane && editPane.classList.contains('on')); fab.hidden = !on; if (!on) toggle(false) }
  if (editPane) { new MutationObserver(sync).observe(editPane, { attributes: true, attributeFilter: ['class'] }); sync() }

  
  async function card (el, verb, params) {
    const r = (await list()).find(x => x.verb === verb)
    const c = document.createElement('div'); c.className = 'tool-card'; el.appendChild(c)
    if (!r) { c.textContent = '✋ ' + verb + ': no such grip recipe'; return }
    form(c, r, params || {}, 'leo')
  }
  window.LEO_GRIP = { list, card, open: (verb, fill) => { if (window.showTab) window.showTab('edit'); toggle(true); paint(verb, fill) } }
})()
