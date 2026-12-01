




(function () {
  'use strict'
  const top = (o, f) => Object.entries(o || {}).sort((x, y) => f(y[1]) - f(x[1])).slice(0, 6)
  function ledger(b, names) {
    const N = id => (names && names[id]) || id
    const w = top(b.wires, v => v).map(([id, n]) => `${N(id)} ×${n}`).join(', ')
    const s = top(b.sources, v => v.kept || 0).map(([id, v]) => `${N(id)} ${v.kept}/${v.offered}`).join(', ')
    return b.editions ? `The ledger after ${b.editions} cut${b.editions === 1 ? '' : 's'}: wires you leaned on: ${w || 'none'}. Sources kept/offered: ${s || 'none'}.` : ''
  }
  
  function text(b) {
    if (b.text) return b.text
    if (b.desks && !b.editions) return Object.entries(b.desks).map(([k, v]) => `${k} — ${v}`).join('\n') + '\n\nKeep what earns its keep; try one new wire each cut.'
    const lines = []
    if ((b.themes || []).length) lines.push('Themes: ' + b.themes.join(', '))
    if ((b.rules || []).length) lines.push('Rules:\n' + b.rules.map(r => '- ' + r).join('\n'))
    if ((b.notes || []).length) lines.push('Notes:\n' + b.notes.map(n => '- ' + n).join('\n'))
    return lines.join('\n\n')
  }
  
  function append(b, themes, rule) {
    const day = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    const add = []
    if (themes && themes.length) add.push(`${day} themes: ${themes.join(', ')}`)
    if (rule) add.push(`${day} rule: ${rule}`)
    if (!add.length) return b
    b.text = (text(b) + '\n\n' + add.join('\n')).trim()
    return b
  }
  window.BIBLE = { text, ledger, append }
})()
