





;(function () {
  'use strict'
  const esc = s => { const d = document.createElement('div'); d.textContent = String(s == null ? '' : s); return d.innerHTML }
  const safeHref = u => { const v = String(u == null ? '' : u).trim(); return /^https?:\/\//i.test(v) ? esc(v) : '' }
  
  
  const imgSrc = u => { const v = String(u == null ? '' : u).trim(); return /^https?:\/\//i.test(v) || /^(?:art\/)?[\w.-]+\.(?:png|jpe?g|webp|gif)$/i.test(v) ? esc(v) : '' }
  let ov = null
  function onEsc(e) { if (e.key === 'Escape') close() }
  function close() { if (ov) { ov.remove(); ov = null } document.removeEventListener('keydown', onEsc) }

  
  
  const sfNoKey = () => { try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if ((window.REG && window.REG.providers
                ? new RegExp('^toto_(' + window.REG.providers.map(function (p) { return p.id }).join('|') + ')_key$')
                : /^toto_[a-z]+_key$/).test(k) && localStorage.getItem(k)) return false } return true } catch (_) { return true } }
  function handToBot(it) {
    if (sfNoKey()) { try { if (window.parent && window.parent.OZ_SETTINGS) window.parent.OZ_SETTINGS.open() } catch (_) {} close(); return }
    const bits = [it.title, it.body || it.desc, it.link ? '(' + it.link + ')' : ''].filter(Boolean).join('\n\n')
    const txt = `Here's something from ${it.src || 'the Port Side View'} I'm reading — tell me more about it:\n\n${bits}`
    try { if (window.parent && window.parent.ozAskBot) { window.parent.ozAskBot('newsie', txt); close() } } catch (_) {}   
  }

  
  
  
  function seoQuery(it) {
    let q = String(it.title || it.body || it.desc || '').replace(/\s+/g, ' ').trim()
    q = q.replace(/^["'“”‘’([]+/, '').replace(/["'“”‘’)\].…]+$/, '').trim()   
    const who = String(it.by || '').trim()
    if (who && q.toLowerCase().indexOf(who.toLowerCase()) === -1) q = q + ' ' + who   
    if (q.length > 120) q = q.slice(0, 120).replace(/\s+\S*$/, '')
    return q || String(it.src || 'the port side view')
  }
  function surfTopic(it) {
    const term = seoQuery(it)
    close()
    try { if (window.SF_SEARCH) { window.SF_SEARCH(term, true); return } } catch (_) {}   
    const url = 'https://html.duckduckgo.com/html/?q=' + encodeURIComponent(term)   
    try { const R = (window.parent && window.parent.OZ_READER) || window.OZ_READER; if (R && R.read) { R.read(url); return } } catch (_) {}
    window.open(url, '_blank', 'noopener')
  }

  
  
  
  const ytId = u => { const m = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,20})/.exec(String(u || '')); return m ? m[1] : '' }
  const webOrigin = /^https?:$/.test(location.protocol)

  function open(it) {
    close()
    const img = imgSrc(it.img), link = safeHref(it.link)
    const isComic = it.kind === 'comic'   
    const keyed = !sfNoKey()   
    const isArt = it.section === 'art' || it.lane === 'art'   
    const vid = webOrigin ? ytId(link) : ''
    const kick = it.kickOverride ? esc(it.kickOverride) : [esc(it.src || ''), it.section ? esc(it.section) : ''].filter(Boolean).join(' · ')
    ov = document.createElement('div'); ov.className = 'sf-cardov'
    ov.innerHTML = `
      <div class="sf-cardpaper" role="dialog" aria-modal="true">
        <div class="sf-cardbar">
          <span class="sf-cardsrc">${esc(it.src || 'the paper')}</span>
          <button class="sf-cardbtn surf" type="button">↪ surf this topic</button>
          ${keyed ? `<button class="sf-cardbtn hand" type="button">↪ hand to a bot</button>` : ''}
          ${link ? `<a class="sf-cardbtn" href="${link}" target="_blank" rel="noopener">${isComic ? 'support the artist ↗' : 'original ↗'}</a>` : ''}
          <button class="sf-cardbtn x" type="button" aria-label="close">✕</button>
        </div>
        <div class="sf-cardbody">
          ${kick ? `<div class="sf-cardkick">${kick}</div>` : ''}
          <h1 class="sf-cardtitle">${esc(it.title || '')}</h1>
          ${vid ? `<iframe class="sf-cardyt" src="https://www.youtube-nocookie.com/embed/${vid}" title="video" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>` : ''}
          ${img && !vid ? `<img class="sf-cardimg${isArt ? ' zoomable' : ''}" src="${img}" alt="" onerror="this.remove()">` : ''}
          ${img && !vid && isArt ? `<button class="sf-cardzoom" type="button" aria-label="zoom the artwork full size">zoom ⌕</button>` : ''}
          ${(it.body || it.desc) ? `<div class="sf-cardtext">${esc(it.body || it.desc)}</div>` : ''}
          ${isComic && link ? `<div class="sf-cardnote">liked it? <a href="${link}" target="_blank" rel="noopener">visit ${esc(it.src || 'the artist')} ↗</a> — a real human hit through their front door.</div>` : ''}
        </div>
      </div>`
    document.body.appendChild(ov)
    ov.addEventListener('mousedown', e => { if (e.target === ov) close() })
    ov.querySelector('.x').addEventListener('click', close)
    ov.querySelector('.surf').addEventListener('click', () => surfTopic(it))
    const handBtn = ov.querySelector('.hand'); if (handBtn) handBtn.addEventListener('click', () => handToBot(it))   
    const zoom = () => { try { if (window.SF_LOUPE) window.SF_LOUPE(it) } catch (_) {} }   
    const zb = ov.querySelector('.sf-cardzoom'); if (zb) zb.addEventListener('click', zoom)
    const zi = ov.querySelector('.sf-cardimg.zoomable'); if (zi) zi.addEventListener('click', zoom)
    document.addEventListener('keydown', onEsc)
  }

  window.SF_CARD = { open, close }
})()
