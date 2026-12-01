








;(function () {
  const J = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); if (v != null) return v } catch (_) {}
                        try { return typeof d === 'string' ? JSON.parse(d) : d } catch (_) { return d } }   
  const S = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (_) {} }

  window.csChipGroups = function (opts) {
    const { host, chips, key, def, draw, onToggle, extra } = opts   
    const dflt = JSON.stringify(def || chips.map(c => c.id))
    const chipRow = document.createElement('div'); chipRow.className = 'lane-chips'
    const groups = document.createElement('div')
    host.appendChild(chipRow); host.appendChild(groups)

    const isOn = id => new Set(J(key, dflt)).has(id)
    const redraw = () => {
      groups.innerHTML = ''
      chips.forEach(c => { if (isOn(c.id)) { const g = draw(c.id); if (g) groups.appendChild(g) } })
    }
    chips.forEach(c => {
      const b = document.createElement('button')
      const dress = on => { b.className = 'lane-chip' + (on ? ' on' : ''); b.textContent = c.label }
      dress(isOn(c.id))
      b.addEventListener('click', () => {
        const now = new Set(J(key, dflt)); now.has(c.id) ? now.delete(c.id) : now.add(c.id)
        S(key, [...now]); dress(now.has(c.id)); redraw(); if (onToggle) onToggle(c.id, now.has(c.id))
      })
      chipRow.appendChild(b)
    })
    if (extra) chipRow.appendChild(extra)
    redraw()
    return { redraw }
  }
})()
