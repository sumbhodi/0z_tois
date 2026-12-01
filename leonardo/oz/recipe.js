











(function () {
  const A = () => window.LEO_AT.assistant
  const post = async (p, b) => (await fetch(A() + p, { method: 'POST', body: JSON.stringify(b) })).json()
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const fileURL = p => A() + '/media/file?path=' + encodeURIComponent(p)
  const T = window.__TAURI__ && window.__TAURI__.core
  const t2 = x => { const m = Math.floor(x / 60), s = (x % 60).toFixed(1).padStart(4, '0'); return m + ':' + s }
  let box = null
  function close() { if (box) { box.remove(); box = null; document.removeEventListener('keydown', keys) } }
  function keys(e) { if (e.key === 'Escape') close() }
  function shell(title) {
    close()
    box = document.createElement('div'); box.className = 'rc-back'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', title)
    box.innerHTML = `<div class="rc-box"><div class="rc-top"><h2 class="rc-h">${esc(title)}</h2><button type="button" class="rc-x" aria-label="close">✕</button></div><div class="rc-body"></div></div>`
    document.body.appendChild(box); box.querySelector('.rc-x').onclick = close; document.addEventListener('keydown', keys)
    return box.querySelector('.rc-body')
  }
  async function pickTake() {
    if (T) { try { return await T.invoke('pick_video') } catch (_) { return null } }
    return prompt('the new take: its full path') || null
  }
  
  async function more(movie, given) {
    const take = given || await pickTake(); if (!take) return
    const body = shell('✨ more like this')
    body.innerHTML = `<p class="rc-wait" role="status">Leonardo is hearing the take and looking at it…<br><small>${esc(take.split('/').pop())}</small></p>`
    let p; try { p = await post('/recipe/plan', { from: movie || '', take }) } catch (_) { p = { error: 'Leonardo\'s server is not answering' } }
    if (!box) return
    if (!p || p.error) { body.innerHTML = `<p class="rc-err" role="alert">✗ ${esc((p && p.error) || 'no plan came back')}</p>`; return }
    paint(body, p)
  }
  function paint(body, p) {
    const d = p.deliver || {}
    const was = p.was && p.was.title ? `<p class="rc-was">made like <b>${esc(p.was.title)}</b> (${esc(p.was.kind || '')} · ${esc(p.was.name || '')})</p>` : '<p class="rc-was">no recipe on that movie: the class-video template, as it stands</p>'
    
    const book = p.book ? `<p class="rc-book">recipe: <b>${esc(p.book_title || p.book)}</b> <button type="button" class="rc-bookpage" aria-label="open the recipe's page">📖 its page</button> <small>(this film joins its examples)</small></p>` : ''
    body.innerHTML = `${book}${was}
      <div class="rc-direction"><span class="rc-k">the take's name says</span><b>${esc(p.take_name)}</b></div>
      <div class="rc-grid">
        <label>title on the card<input data-f="title" value="${esc(p.title)}" placeholder="the movie's title" autocomplete="off"></label>
        <label>lab or assignment name<input data-f="name" value="${esc(p.name)}" placeholder="the lab's name, as her page says it" autocomplete="off"></label>
        <label>kind<input data-f="kind" value="${esc(p.kind)}" autocomplete="off"></label>
        <label>date<input data-f="date" value="${esc(p.date)}" autocomplete="off"></label>
        <label>card seconds<input data-f="card_secs" type="number" step="0.1" min="0.5" value="${esc(p.card_secs)}"></label>
        <label>shorten pauses over (seconds, 0 = keep them)<input data-f="tighten" type="number" step="0.1" min="0" value="${esc(p.tighten || 0)}"></label>
        <label class="rc-check"><input type="checkbox" data-d="desktop" ${d.desktop !== false ? 'checked' : ''}> turn-in copy on the Desktop</label>
        <label class="rc-wide">class folder's movie/ (a copy)<span class="rc-row"><input data-d="folder" value="${esc(d.folder)}" placeholder="~/Desktop/class/Labs/<Name>/movie" autocomplete="off"><button type="button" class="rc-pick" data-pick="folder" aria-label="choose the movie folder">📂</button></span></label>
        <label class="rc-wide">finished code: from<span class="rc-row"><input data-d="code_from" value="${esc(d.code_from)}" placeholder="~/eclipse-workspace/JAVA_LABS/src/<package>" autocomplete="off"><button type="button" class="rc-pick" data-pick="code_from" aria-label="choose the finished code">📂</button></span></label>
        <label class="rc-wide">finished code: into<span class="rc-row"><input data-d="code_to" value="${esc(d.code_to)}" placeholder="~/Desktop/class/Labs/<Name>/finished code" autocomplete="off"><button type="button" class="rc-pick" data-pick="code_to" aria-label="choose where the code goes">📂</button></span></label>
        <label class="rc-wide">the rubric (her page: paste it, then check each line is on screen)<textarea data-f="rubric" rows="3" placeholder="the code · the updated file · the run · the length">${esc(p.rubric)}</textarea></label>
      </div>
      ${p.sheet ? `<figure class="rc-sheet"><img src="${esc(fileURL(p.sheet))}" alt="contact sheet of the take: ${p.sheet_times.length} frames, ${esc(p.sheet_times.map(t2).join(', '))}"><figcaption>the take at a glance, ${p.sheet_times.length} frames</figcaption></figure>` : `<p class="rc-err">no contact sheet: ${esc(p.sheet_error)}</p>`}
      <h3 class="rc-h3">what he said — a tick keeps it</h3>
      <ol class="rc-segs">${p.segments.map((s, i) => `<li class="${s.keep ? '' : 'rc-cut'}"><label><input type="checkbox" data-i="${i}" ${s.keep ? 'checked' : ''} aria-label="keep ${esc(t2(s.s))}"><span class="rc-t">${t2(s.s)}</span><span class="rc-words">${esc(s.t)}</span>${s.why ? `<span class="rc-why">${esc(s.why)}</span>` : ''}</label></li>`).join('')}</ol>
      ${p.teaser_was ? `<p class="rc-note">The movie it was made like had a teaser (${p.teaser_was} clips). A new teaser is cloud video on your key, so it is not made here; this movie starts on the card.</p>` : ''}
      <div class="rc-go"><button type="button" class="rc-render">▶ make it</button><span class="rc-status" role="status" aria-live="polite"></span></div>`
    const bp = body.querySelector('.rc-bookpage'); if (bp) bp.onclick = () => { if (T) T.invoke('reveal', { path: p.book_html }).catch(() => {}) }   
    body.querySelectorAll('.rc-segs input').forEach(c => c.onchange = () => c.closest('li').classList.toggle('rc-cut', !c.checked))
    body.querySelectorAll('[data-pick]').forEach(b => b.onclick = async () => {
      if (!T) return; let v = null; try { v = await T.invoke('pick_folder') } catch (_) {}
      if (v) body.querySelector(`[data-d="${b.dataset.pick}"]`).value = v
    })
    const fields = () => {
      const f = { deliver: {}, keep: {} }
      body.querySelectorAll('[data-f]').forEach(el => { f[el.dataset.f] = el.type === 'number' ? +el.value : el.value })
      body.querySelectorAll('[data-d]').forEach(el => { f.deliver[el.dataset.d] = el.type === 'checkbox' ? el.checked : el.value.trim() })
      body.querySelectorAll('.rc-segs input').forEach(el => { f.keep[el.dataset.i] = el.checked })
      return f
    }
    
    
    body.addEventListener('input', e => { if (e.target.matches('input,textarea')) e.target.dataset.his = '1' })
    body.addEventListener('change', e => { if (e.target.matches('input,textarea')) e.target.dataset.his = '1' })
    const follow = async () => {
      if (!box || !body.isConnected || body.dataset.made) return
      let q; try { q = await (await fetch(A() + '/recipe?plan=' + encodeURIComponent(p.id))).json() } catch (_) { q = null }
      if (q && q.ok) {
        body.querySelectorAll('[data-f]').forEach(el => { if (!el.dataset.his && q[el.dataset.f] != null && el.value !== String(q[el.dataset.f])) el.value = q[el.dataset.f] })
        body.querySelectorAll('[data-d]').forEach(el => { const v = (q.deliver || {})[el.dataset.d]; if (el.dataset.his || v == null) return; if (el.type === 'checkbox') el.checked = !!v; else if (el.value !== v) el.value = v })
        body.querySelectorAll('.rc-segs input').forEach(el => { const sg = q.segments[+el.dataset.i]; if (!el.dataset.his && sg && el.checked !== sg.keep) { el.checked = sg.keep; el.closest('li').classList.toggle('rc-cut', !sg.keep) } })
      }
      setTimeout(follow, 2000)
    }
    setTimeout(follow, 2000)
    const go = body.querySelector('.rc-render'), st = body.querySelector('.rc-status')
    go.onclick = async () => {
      go.disabled = true; st.textContent = 'making it…'
      let r; try { r = await post('/recipe/render', { id: p.id, fields: fields() }) } catch (_) { r = { error: 'Leonardo\'s server is not answering' } }
      if (!r || r.error) { st.textContent = '✗ ' + ((r && r.error) || 'no'); go.disabled = false; return }
      const t0 = Date.now()
      const tick = async () => {
        if (!box) return
        let j; try { j = await (await fetch(A() + '/recipe/status?id=' + encodeURIComponent(p.id))).json() } catch (_) { j = {} }
        if (j.state === 'done') { body.dataset.made = '1'; st.innerHTML = '✓ made: ' + j.movies.map(m => esc(m.split('/').pop()) + ' <small>(' + esc(m.replace(/\/[^/]*$/, '')) + ')</small>').join(' · ') + (j.code ? ' · code → ' + esc(j.code) : '') + ` · ${j.secs} s`; go.textContent = '✓ made'; return }
        if (j.state === 'failed') { st.textContent = '✗ ' + (j.error || 'the template failed'); go.disabled = false; return }
        st.textContent = 'making it… ' + Math.round((Date.now() - t0) / 1000) + ' s'; setTimeout(tick, 1500)
      }
      tick()
    }
  }
  window.LEO_MORE = more
  window.LEO_MORE_PAINT = paint   
})()
