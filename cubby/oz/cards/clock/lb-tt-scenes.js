













;(function () {
  const store = () => { try { return window.parent && window.parent.TT_STORE } catch (_) { return null } }
  
  
  const DIGITS = ['m1', 'm0', 'h1', 'h0']

  let ov = null
  let seatH = 0, seatW = 0   
                             
                             

  function hide() {
    document.querySelectorAll('.tt-frame').forEach(f => f.remove())
    DIGITS.forEach(id => { const d = document.getElementById(id); if (d) d.style.display = '' })
    if (ov) { ov.remove(); ov = null }
  }

  
  function showImage(src, caption, credit, askSlot) {
    if (ov) ov.remove()
    ov = document.createElement('div')
    ov.className = 'tt-ov'
    const img = document.createElement('img')
    img.className = 'tt-ov-img'; img.src = src; img.alt = caption || ''
    const cap = document.createElement('div')
    cap.className = 'tt-ov-cap'
    cap.textContent = caption || ''
    const cred = document.createElement('div')
    cred.className = 'tt-ov-credit'
    cred.textContent = credit || 'painted by the traveler — from the notes, not the negatives'
    ov.append(img, cap, cred)
    
    
    if (askSlot && window.parent && window.parent.ozAskBot) {
      const ask = document.createElement('button')
      ask.className = 'tt-ov-ask'
      ask.textContent = 'ask about this'
      ask.addEventListener('click', e => {
        e.stopPropagation()
        try { window.parent.ozAskBot('timetravel', `🎞 (frame ${askSlot}, "${(caption || 'uncaptioned').slice(0, 90)}") — tell me more about this one.`) } catch (_) {}
        ov.remove(); ov = null
      })
      ov.appendChild(ask)
    }
    ov.addEventListener('click', () => { ov.remove(); ov = null })
    document.body.appendChild(ov)
  }

  
  
  
  
  let galleryDate = null
  async function showGallery(date, focusSlot) {
    const st = store()
    if (!st) return
    let recs = []
    try { recs = await st.list(date) } catch (_) { return }
    if (!recs.length) return
    if (ov) ov.remove()
    galleryDate = date
    ov = document.createElement('div')
    ov.className = 'tt-ov tt-gallery'
    const col = document.createElement('div')
    col.className = 'tt-gal-col'
    col.addEventListener('click', e => e.stopPropagation())   
    let focusEl = null
    recs.forEach(rec => {
      const fig = document.createElement('figure')
      fig.className = 'tt-gal-fig'
      const img = document.createElement('img')
      img.className = 'tt-gal-img'; img.src = rec.full; img.alt = rec.caption || ''
      const cap = document.createElement('figcaption')
      cap.className = 'tt-gal-cap'; cap.textContent = rec.caption || ''
      fig.append(img, cap)
      if (window.parent && window.parent.ozAskBot) {
        const ask = document.createElement('button')
        ask.className = 'tt-ov-ask'; ask.textContent = 'ask about this'
        ask.addEventListener('click', e => {
          e.stopPropagation()
          try { window.parent.ozAskBot('timetravel', `🎞 (frame ${rec.slot}, "${(rec.caption || 'this one').slice(0, 90)}") — tell me more about this one.`) } catch (_) {}
        })
        fig.appendChild(ask)
      }
      col.appendChild(fig)
      if (rec.slot === focusSlot) focusEl = fig
    })
    ov.appendChild(col)
    ov.addEventListener('click', () => { ov.remove(); ov = null; galleryDate = null })
    document.body.appendChild(ov)
    if (focusEl) focusEl.scrollIntoView({ block: 'center' })
  }

  const expand = rec => showGallery(window._ttDate || rec.date, rec.slot)

  async function show(date) {
    const st = store()
    if (!st) return
    let recs = []
    try { recs = await st.list(date) } catch (_) { return }
    if (!recs.length) return hide()
    if (window._ttDate !== date) return   
    document.querySelectorAll('.tt-frame').forEach(f => f.remove())   
    recs.slice(0, 4).forEach(rec => {
      const d = document.getElementById(DIGITS[rec.slot - 1])
      if (!d) return
      const live = d.offsetHeight                
      if (live) { seatH = live; seatW = d.offsetWidth }   
      const f = document.createElement('img')
      f.className = 'tt-frame'; f.src = rec.thumb; f.alt = rec.caption || ''
      f.title = rec.caption || ''
      f.style.height = (live || seatH || 96) + 'px'
      f.style.width = ((live ? d.offsetWidth : seatW) || seatW || 96) + 'px'
      f.addEventListener('click', () => expand(rec))
      d.parentNode.insertBefore(f, d)
      d.style.display = 'none'                   
    })
  }

  window.TT_SCENES = {
    show,
    hide,
    showImage,
    refresh(date) {
      if (window._ttDate === date) show(date)
      
      
      if (galleryDate === date && ov) { const y = ov.querySelector('.tt-gal-col'); const keep = y && y.scrollTop; showGallery(date, -1).then(() => { const n = ov && ov.querySelector('.tt-gal-col'); if (n && keep != null) n.scrollTop = keep }) }
    },
  }
})()
