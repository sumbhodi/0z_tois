






;(function () {
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  async function monacoReady() {
    if (window.MC_TOOL_CARDS && window.MC_TOOL_CARDS.open) return true
    if (window.toggleCard && !(window.cardIsOpen && window.cardIsOpen('monaco'))) window.toggleCard('monaco', true)
    for (let i = 0; i < 50 && !(window.MC_TOOL_CARDS && window.MC_TOOL_CARDS.open); i++) await sleep(200)
    return !!(window.MC_TOOL_CARDS && window.MC_TOOL_CARDS.open)
  }
  
  
  
  
  
  
  const col = i => { let s = '', n = i + 1; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26) } return s }
  const cell = (c, r) => col(c) + (r + 1)
  const range = g => cell(g.c1, g.r1) + (g.c1 !== g.c2 || g.r1 !== g.r2 ? ':' + cell(g.c2, g.r2) : '')
  const tag = g => g.name + ' (' + (g.kind || 'piece') + ')'
  function words(G, depth) {
    depth = depth || 0; if (!G || !Array.isArray(G.regions)) return []
    const pad = '  '.repeat(depth), out = []
    if (!depth) out.push(G.cols + ' × ' + G.rows + ' board' + (G.regions.length ? '' : ', empty'))
    G.regions.forEach(g => {
      out.push(pad + range(g) + ' · ' + tag(g) + (g.text ? ' · "' + String(g.text).slice(0, 60) + '"' : '') + (g.file ? ' · picture ' + g.file : '') + (g.href ? ' · goes to ' + g.href : ''))
      if (g.grid && Array.isArray(g.grid.regions)) { out.push(pad + '  inside ' + g.name + ': ' + g.grid.cols + ' × ' + g.grid.rows); out.push(...words(g.grid, depth + 2)) }
    })
    return out
  }
  function flat(G, path, into) {   
    into = into || {}; if (!G || !Array.isArray(G.regions)) return into
    G.regions.forEach(g => { const k = (path ? path + ' › ' : '') + g.name; into[k] = g; if (g.grid) flat(g.grid, k, into) })
    return into
  }
  function diff(a, b) {
    const out = []
    if (a && b && (a.cols !== b.cols || a.rows !== b.rows)) out.push('the board went from ' + a.cols + ' × ' + a.rows + ' to ' + b.cols + ' × ' + b.rows)
    const A = flat(a), B = flat(b)
    
    
    
    
    let addK = Object.keys(B).filter(k => !A[k]), remK = Object.keys(A).filter(k => !B[k])
    const up = k => k.split(' › ').slice(0, -1).join(' › ')
    remK.slice().forEach(rk => { const x = A[rk]; if (!x.auto) return
      const ak = addK.find(k => B[k].auto && (B[k].kind || '') === (x.kind || '') && (B[k].text || '') === (x.text || '') && up(k) === up(rk)); if (!ak) return
      const y = B[ak], same = (x.c2 - x.c1 === y.c2 - y.c1) && (x.r2 - x.r1 === y.r2 - y.r1)
      out.push((same ? 'moved the ' : 'resized the ') + (x.kind || 'piece') + ' at ' + range(x) + (x.text ? ' ("' + String(x.text).slice(0, 40) + '")' : '') + ' to ' + range(y) + (up(rk) ? ' (in ' + up(rk) + ')' : ''))
      addK = addK.filter(k => k !== ak); remK = remK.filter(k => k !== rk) })
    addK.forEach(k => out.push('added ' + k + ' (' + (B[k].kind || 'piece') + ') at ' + range(B[k]) + (B[k].text ? ', saying "' + String(B[k].text).slice(0, 60) + '"' : '')))
    remK.forEach(k => out.push('removed ' + k + ' (' + (A[k].kind || 'piece') + ') from ' + range(A[k])))
    Object.keys(B).filter(k => A[k]).forEach(k => {
      const x = A[k], y = B[k], same = (x.c2 - x.c1 === y.c2 - y.c1) && (x.r2 - x.r1 === y.r2 - y.r1)
      if (range(x) !== range(y)) out.push((same ? 'moved ' : 'resized ') + k + ' from ' + range(x) + ' to ' + range(y))
      if ((x.kind || '') !== (y.kind || '')) out.push(k + ' is now a ' + y.kind + ' (was a ' + x.kind + ')')
      if ((x.text || '') !== (y.text || '')) out.push(k + ' now says "' + String(y.text || '').slice(0, 80) + '"' + (x.text ? ' (was "' + String(x.text).slice(0, 40) + '")' : ''))
      if ((x.file || '') !== (y.file || '')) out.push(k + '\'s picture is now ' + (y.file || 'none'))
      if ((x.href || '') !== (y.href || '')) out.push(k + ' now goes to ' + (y.href || 'nowhere'))
    })
    return out
  }
  const MARK = 'archie_grid_mark'
  
  
  
  
  
  
  const read = () => { try { const m = JSON.parse(localStorage.getItem(MARK) || 'null'); return m && m.G ? m : m ? { G: m, from: '', at: 0 } : null } catch (_) { return null } }
  window.BUILDER = {
    words, diff, range,
    mark: (G, from) => { try { localStorage.setItem(MARK, JSON.stringify({ G: G || (window.MC_GRID ? window.MC_GRID.state() : null), from: from || '', at: Date.now() })) } catch (_) {} },
    marked: () => { const m = read(); return m ? m.G : null },
    markedFrom: () => { const m = read(); return m ? m.from : '' },
    markedAt: () => { const m = read(); return m ? m.at : 0 },
    unrelated: (a, b) => { const A = flat(a), B = flat(b), ka = Object.keys(A); return ka.length > 0 && Object.keys(B).length > 0 && !ka.some(k => B[k] && (B[k].kind || '') === (A[k].kind || '')) },
  }

  window.CARD_DOORS = window.CARD_DOORS || {}
  window.CARD_DOORS.builder = async on => {
    if (!on) { if (window.MC_TOOL_CARDS && window.MC_TOOL_CARDS.close) window.MC_TOOL_CARDS.close('grid'); return }
    if (await monacoReady()) window.MC_TOOL_CARDS.open('grid')
  }
  
  
  
  window.CARD_DOORS.box = async on => {
    if (!on) { if (window.MC_TOOL_CARDS && window.MC_TOOL_CARDS.close) window.MC_TOOL_CARDS.close('squiggy'); return }
    if (await monacoReady()) window.MC_TOOL_CARDS.open('squiggy')
  }
})()
