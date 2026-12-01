
















;(function () {
  const MOVE = 8   
  const CONTROL = 'a[href],button,input,textarea,select,label,summary,[role="button"],[contenteditable=""],[contenteditable="true"]'
  let down = null
  const hand = el => { try { return getComputedStyle(el).cursor === 'pointer' } catch (_) { return false } }
  function pressed(el) {
    if (el && el.nodeType !== 1) el = el.parentElement
    if (!el || !el.closest) return null
    const c = el.closest(CONTROL); if (c) return c
    let box = el
    while (hand(box) && box.parentElement && box.parentElement !== document.body && hand(box.parentElement)) box = box.parentElement
    return box
  }
  addEventListener('pointerdown', e => { down = e.button === 0 ? { x: e.clientX, y: e.clientY, box: pressed(e.target) } : null }, true)
  addEventListener('pointercancel', () => { down = null }, true)
  addEventListener('pointerup', e => {
    const d = down; down = null
    if (!d || !d.box || Math.hypot(e.clientX - d.x, e.clientY - d.y) < MOVE) return
    const under = document.elementFromPoint(e.clientX, e.clientY)
    if (under && d.box.contains(under)) return   
    const swallow = c => { c.stopImmediatePropagation(); c.preventDefault(); removeEventListener('click', swallow, true) }
    addEventListener('click', swallow, true); setTimeout(() => removeEventListener('click', swallow, true), 0)
  }, true)
})()
