











































































;(function () {
  const BARS  = ['date-row', 'time', 'forecast']
  const items = () => document.querySelectorAll('[data-zone] > [data-widget]')

  function saveOrder() {
    let order = {}
    try { order = JSON.parse(localStorage.getItem('clock-widget-order') || '{}') } catch {}
    const ids = z => Array.from(document.querySelectorAll(`[data-zone="${z}"] > [data-widget]`))
                          .map(e => e.dataset.widget)
    order['order-left']  = ids('left')
    order['order-bars']  = ids('center')
    order['order-right'] = ids('right')
    localStorage.setItem('clock-widget-order', JSON.stringify(order))
  }

  
  let dragged = null
  items().forEach(el => {
    el.setAttribute('draggable', 'true')
    el.addEventListener('dragstart', e => {
      dragged = el
      window._faceDrag = true
      el.classList.add('cw-dragging')
      e.dataTransfer.effectAllowed = 'move'
      try { e.dataTransfer.setData('text/plain', el.dataset.widget) } catch {}
    })
    el.addEventListener('dragend', () => {
      el.classList.remove('cw-dragging')
      dragged = null
      saveOrder()
      setTimeout(() => { window._faceDrag = false }, 0)   
    })
  })

  document.querySelectorAll('[data-zone]').forEach(zone => {
    zone.addEventListener('dragover', e => {
      if (!dragged) return
      const isBar = BARS.includes(dragged.dataset.widget)
      if (isBar !== (zone.dataset.zone === 'center')) return   
      e.preventDefault()
      const sibs  = Array.from(zone.children).filter(c => c !== dragged && c.dataset && c.dataset.widget)
      const after = sibs.find(c => { const r = c.getBoundingClientRect(); return e.clientY < r.top + r.height / 2 })
      zone.insertBefore(dragged, after || null)
    })
  })

  
  let latch = null, moving = false
  function release() {
    if (!latch) return
    latch.classList.remove('cw-latched')
    latch = null
    saveOrder()
  }
  items().forEach(el => {
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0')   
    el.addEventListener('keydown', e => {
      if (e.key === 'g' || e.key === 'G') {
        e.preventDefault()
        if (latch === el) { release(); return }
        release()
        latch = el
        el.classList.add('cw-latched')
        return
      }
      if (latch !== el) return
      if (e.key === 'Escape') { e.stopPropagation(); release(); return }

      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault()
        const zone = el.parentElement
        const sibs = Array.from(zone.children).filter(c => c.dataset && c.dataset.widget)
        const i = sibs.indexOf(el), j = e.key === 'ArrowUp' ? i - 1 : i + 1
        if (j < 0 || j >= sibs.length) return
        moving = true
        zone.insertBefore(el, e.key === 'ArrowUp' ? sibs[j] : sibs[j].nextSibling)
        el.focus()
        moving = false
      } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !BARS.includes(el.dataset.widget)) {
        e.preventDefault()
        const target = document.querySelector(e.key === 'ArrowLeft' ? '[data-zone="left"]' : '[data-zone="right"]')
        if (!target || el.parentElement === target) return
        moving = true
        target.appendChild(el)
        el.focus()
        moving = false
      }
    })
    el.addEventListener('blur', () => { if (!moving && latch === el) release() })
  })
})()
