















































































;(function () {
  const _out = Object.create(null)   
  const _miss = Object.create(null)  
  const _hear = []                   
  let _scanned = false

  const SB = () => window.SANDBOX || {}
  const isFile = v => v && typeof v === 'object' && typeof v.data === 'string' && v.kind !== 'url' && v.kind !== 'path'
  
  
  
  
  const CODE = /\.(html?|js|mjs|cjs|jsx|ts|tsx|css|vue|svelte|java)$/i   
  const keys = () => Object.keys(SB()).filter(n => isFile(SB()[n]))

  
  const EXTERNAL = /^(https?:)?\/\/|^data:|^mailto:|^tel:|^javascript:|^blob:|^#|^\{\{|^\$\{/i
  function norm(path) {                                   
    const parts = []
    for (const seg of path.split('/')) {
      if (seg === '' || seg === '.') continue
      if (seg === '..') { parts.pop(); continue }
      parts.push(seg)
    }
    return parts.join('/')
  }
  function resolve(src, raw) {
    let r = String(raw || '').trim().replace(/^['"`]|['"`]$/g, '').split(/[?#]/)[0].trim()
    if (!r || EXTERNAL.test(r)) return null                
    const dir = src.indexOf('/') >= 0 ? src.slice(0, src.lastIndexOf('/')) : ''
    const cand = r[0] === '/' ? norm(r.slice(1)) : norm(dir ? dir + '/' + r : r)
    const sb = SB()
    if (isFile(sb[cand])) return cand                      
    
    const base = cand.split('/').pop()
    if (base && base.indexOf('.') >= 0) {
      const hits = keys().filter(k => k.split('/').pop() === base)
      if (hits.length === 1) return hits[0]
    }
    return { missing: r }                                  
  }

  
  const RX = [
    /\bimport\s+(?:[^'"`;]*?\bfrom\s*)?['"`]([^'"`]+)['"`]/g,   
    /\bimport\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g,                
    /\brequire\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g,               
    /<(?:script|iframe|img|source|audio|video)\b[^>]*?\bsrc\s*=\s*['"`]?([^'"`\s>]+)/gi,
    /<(?:link|a)\b[^>]*?\bhref\s*=\s*['"`]?([^'"`\s>]+)/gi,
    /@import\s+(?:url\()?\s*['"`]?([^'"`)\s]+)/gi,              
    /\burl\(\s*['"`]?([^'"`)\s]+)/gi,                          
    /\bfetch\s*\(\s*['"`]([^'"`]+)['"`]/g,                     
    /\bnew\s+Worker\s*\(\s*['"`]([^'"`]+)['"`]/g,              
  ]
  
  
  
  const JSTRIP = t => String(t).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ').replace(/"(?:[^"\\\n]|\\.)*"/g, '""').replace(/'(?:[^'\\\n]|\\.)*'/g, "''")
  const projOf = n => n.indexOf('/') >= 0 ? n.split('/')[0] : ''
  function javaEdges(name, data) {
    const proj = projOf(name), dir = name.slice(0, name.lastIndexOf('/') + 1), code = JSTRIP(data)
    const byCls = {}
    for (const k of keys()) { if (k === name || !/\.java$/i.test(k) || projOf(k) !== proj) continue; const c = k.split('/').pop().slice(0, -5); (byCls[c] = byCls[c] || []).push(k) }
    const imports = (data.match(/^\s*import\s+([\w.]+)\s*;/gm) || []).map(l => l.replace(/^\s*import\s+|\s*;$/g, '').trim())
    const out = []
    for (const c of Object.keys(byCls)) {
      if (!new RegExp('\\b' + c.replace(/\$/g, '\\$') + '\\b').test(code)) continue
      const c2 = byCls[c]
      const same = c2.filter(k => k.slice(0, k.lastIndexOf('/') + 1) === dir)
      const imp = c2.filter(k => imports.some(i => k.replace(/\.java$/i, '').endsWith('/' + i.replace(/\./g, '/'))))
      const pick = same.length === 1 ? same[0] : imp.length === 1 ? imp[0] : c2.length === 1 ? c2[0] : null
      if (pick) out.push(pick)
    }
    return out
  }
  function extract(name) {
    const f = SB()[name]
    if (isFile(f) && /\.java$/i.test(name)) { _out[name] = javaEdges(name, f.data); _miss[name] = []; _hear.forEach(fn => { try { fn(name) } catch (_) {} }); return }
    if (!isFile(f) || !CODE.test(name)) { _out[name] = []; _miss[name] = []; return }
    const seen = new Set(), miss = new Set()
    for (const rx of RX) {
      rx.lastIndex = 0
      let m
      while ((m = rx.exec(f.data))) {
        const got = resolve(name, m[1])
        if (got == null) continue
        if (typeof got === 'string') { if (got !== name) seen.add(got) }
        else miss.add(got.missing)
      }
    }
    _out[name] = [...seen]; _miss[name] = [...miss]
    _hear.forEach(fn => { try { fn(name) } catch (_) {} })
  }

  function prune() { for (const k of Object.keys(_out)) if (!isFile(SB()[k])) { delete _out[k]; delete _miss[k] } }

  
  const callsOf    = n => (prune(), (_out[n] || []).slice())
  const calledByOf = n => (prune(), Object.keys(_out).filter(k => (_out[k] || []).includes(n)))
  const missingOf  = n => (_miss[n] || []).slice()
  const roots = () => { prune(); const called = new Set(); Object.values(_out).forEach(a => a.forEach(x => called.add(x))); return keys().filter(k => !called.has(k) && CODE.test(k)) }
  const leaves = () => { prune(); return keys().filter(k => !(_out[k] && _out[k].length)) }
  const allMissing = () => { prune(); const out = {}; for (const k of Object.keys(_miss)) (_miss[k] || []).forEach(r => (out[r] = out[r] || []).push(k)); return out }

  
  function traceUp(name) {
    const path = [name], seen = new Set([name])
    let cur = name
    for (let i = 0; i < 40; i++) {
      const up = calledByOf(cur).find(x => !seen.has(x))
      if (!up) break
      path.unshift(up); seen.add(up); cur = up
    }
    return path
  }

  
  function line(name) {                                    
    if (!isFile(SB()[name])) return `map: "${name}" isn't in the sandbox.`
    const calls = callsOf(name), by = calledByOf(name), miss = missingOf(name)
    const callStr = calls.length ? calls.join(' · ') : '(nothing — leaf)'
    const missStr = miss.length ? ` · ⚠ MISSING (ask for): ${miss.join(' · ')}` : ''
    const byStr = by.length ? by.join(' · ') : '(nothing points here — a root/driver)'
    const tr = traceUp(name)
    const trStr = tr.length > 1 ? `\n  trace: ${tr.join(' → ')}` : ''
    return `🗼 map · ${name}\n  calls: ${callStr}${missStr}\n  called-by: ${byStr}${trStr}`
  }
  function tower() {                                       
    ensure(); prune()
    const rs = roots(), out = [`🗼 sandbox map — ${keys().length} files, ${rs.length} driver(s)`]
    const drawn = new Set()
    function walk(n, depth, seen) {
      if (depth > 12) return
      out.push('  '.repeat(depth + 1) + (depth ? '→ ' : '') + n + (leaves().includes(n) ? '  (leaf)' : '') + (drawn.has(n) && callsOf(n).length ? '  ↑(seen)' : ''))
      if (drawn.has(n)) return
      drawn.add(n)
      for (const c of callsOf(n)) { if (seen.has(c)) { out.push('  '.repeat(depth + 2) + '→ ' + c + '  ↻(cycle)'); continue } walk(c, depth + 1, new Set(seen).add(c)) }
    }
    ;(rs.length ? rs : keys()).forEach(r => walk(r, 0, new Set([r])))
    const orphans = keys().filter(k => !drawn.has(k))     
    if (orphans.length) out.push(`\nnot wired to any driver: ${orphans.join(' · ')}`)
    const miss = allMissing(), mk = Object.keys(miss)
    if (mk.length) out.push(`\n⚠ referenced but NOT in the sandbox (ask for these): ${mk.map(r => `${r} (from ${miss[r].join(', ')})`).join(' · ')}`)
    return out.join('\n')
  }

  
  function refs(word) {
    const esc = String(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const rx = new RegExp('\\b' + esc + '\\b')
    const hits = []
    for (const n of keys()) {
      if (!CODE.test(n)) continue
      SB()[n].data.split('\n').forEach((ln, i) => { if (rx.test(ln)) hits.push({ file: n, line: i + 1, text: ln.trim().slice(0, 80) }) })
    }
    return hits
  }

  function ensure() { if (!_scanned) { keys().forEach(extract); _scanned = true } }
  function scan() { for (const k of Object.keys(_out)) { delete _out[k]; delete _miss[k] } keys().forEach(extract); _scanned = true }
  function touch(name) { if (isFile(SB()[name])) extract(name); else { delete _out[name]; delete _miss[name] } }  
  function forget(name) { delete _out[name]; delete _miss[name]; _hear.forEach(fn => { try { fn(name) } catch (_) {} }) }
  function hear(fn) { if (typeof fn === 'function' && !_hear.includes(fn)) _hear.push(fn) }

  window.OZ_MAP = {
    ensure, scan, touch, forget, hear,
    calls: callsOf, calledBy: calledByOf, missing: missingOf, allMissing,
    roots, leaves, traceUp, refs, line, tower,
    deps: name => ({ calls: callsOf(name), calledBy: calledByOf(name), missing: missingOf(name), trace: traceUp(name) }),
  }
})()
