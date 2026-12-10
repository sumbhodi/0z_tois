







































































;(function () {
  function core() { return (window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)) || null }
  function inv(cmd, args) {
    const c = core()
    if (!c || !c.invoke) return Promise.reject(new Error('not in tauri'))
    return c.invoke(cmd, args)
  }
  const NATIVE = !!(window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__.invoke))

  
  
  
  
  
  
  function idb() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('oz-sandbox', 1)
      r.onupgradeneeded = () => { r.result.createObjectStore('files'); r.result.createObjectStore('versions') }
      r.onsuccess = () => res(r.result)
      r.onerror = () => rej(r.error)
    })
  }
  const IDB = {
    async put(store, name, val) {
      const d = await idb()
      return new Promise((res, rej) => {
        const tx = d.transaction(store, 'readwrite')
        tx.objectStore(store).put(val, name)
        tx.oncomplete = () => { d.close(); res() }
        tx.onerror = () => { d.close(); rej(tx.error) }
      })
    },
    async del(store, name) {
      const d = await idb()
      return new Promise((res, rej) => {
        const tx = d.transaction(store, 'readwrite')
        tx.objectStore(store).delete(name)
        tx.oncomplete = () => { d.close(); res() }
        tx.onerror = () => { d.close(); rej(tx.error) }
      })
    },
    async get(store, name) {
      const d = await idb()
      return new Promise((res, rej) => {
        const tx = d.transaction(store, 'readonly')
        const req = tx.objectStore(store).get(name)
        tx.oncomplete = () => { d.close(); res(req.result) }
        tx.onerror = () => { d.close(); rej(tx.error) }
      })
    },
    async all(store) {
      const d = await idb()
      return new Promise((res, rej) => {
        const out = {}
        const tx = d.transaction(store, 'readonly')
        const cur = tx.objectStore(store).openCursor()
        cur.onsuccess = () => { const c = cur.result; if (c) { out[c.key] = c.value; c.continue() } }
        tx.oncomplete = () => { d.close(); res(out) }
        tx.onerror = () => { d.close(); rej(tx.error) }
      })
    },
  }

  
  
  function mirrorable(v) {
    return v && typeof v === 'object' && typeof v.data === 'string'
      && v.kind !== 'url' && v.kind !== 'path'
      && !/^data:/.test(v.data) && v.data.length < 2000000
  }

  
  
  
  const target = (window.SANDBOX && typeof window.SANDBOX === 'object') ? window.SANDBOX : {}
  const timers = {}
  
  const failed = {}
  function scheduleWrite(name, v) {
    if (!mirrorable(v)) return
    clearTimeout(timers[name])
    const data = v.data
    timers[name] = setTimeout(() => {
      delete timers[name]   
      const w = NATIVE ? inv('sandbox_write', { name, content: data }) : IDB.put('files', name, data)
      
      
      
      
      w.then(() => { delete failed[name] }, e => {
        const why = String((e && e.message) || e || 'the write was refused')
        failed[name] = why
        console.warn('[fs] write failed', name, e)
        try { window.dispatchEvent(new CustomEvent('oz-write-failed', { detail: { name, why } })) } catch (_) {}
      })
    }, 250)
  }
  window.SANDBOX = new Proxy(target, {
    
    
    
    set(t, k, v) { t[k] = v; if (typeof k === 'string') { scheduleWrite(k, v); try { (window.__OZ_TURN_WRITES = window.__OZ_TURN_WRITES || new Set()).add(k) } catch (_) {} } return true },
  })

  
  
  
  
  function valueFor(name, data) {
    const ext = (name.split('.').pop() || '').toLowerCase()
    const bin = /^data:/.test(data)
    const kind = bin ? (data.indexOf('data:image/') === 0 ? 'img' : 'doc') : (['md', 'txt', 'rtf'].includes(ext) ? 'doc' : 'code')
    return { kind, ext, mime: bin ? data.slice(5, data.indexOf(';')) : '', data }
  }

  
  
  
  
  
  
  const _diskHands = []
  let _diskOn = false
  function absorbChange(list) {
    ;(list || []).forEach(c => {
      if (!c || !c.name) return
      const name = c.name, old = target[name]
      if (c.dir) { window.SANDBOX_DIRS.add(name) }
      else if (c.gone) {
        if (old) delete target[name]
        else {   
          const under = Object.keys(target).filter(k => k.startsWith(name + '/')); if (!under.length && !window.SANDBOX_DIRS.has(name)) return
          under.forEach(k => { try { delete target[k] } catch (_) {} })
          ;[...window.SANDBOX_DIRS].filter(x => x === name || x.startsWith(name + '/')).forEach(x => window.SANDBOX_DIRS.delete(x))
          c = Object.assign({}, c, { dir: true })
        }
      } else {
        const data = String(c.data)
        if (old && old.data === data) return                                         
        target[name] = old ? Object.assign({}, old, { data }) : valueFor(name, data)  
      }
      
      
      _diskHands.forEach(fn => { try { fn({ name, data: c.gone || c.dir ? null : String(c.data), before: old ? old.data : null, gone: !!c.gone, dir: !!c.dir, bulk: !!c.bulk }) } catch (e) { console.warn('[fs] watch listener', e) } })
    })
  }

  
  
  const ready = (async () => {
    try {
      const map = NATIVE ? await inv('sandbox_load_all') : await IDB.all('files')
      
      try { if (map && map['.ozdirs'] != null) { JSON.parse(String(map['.ozdirs'])).forEach(d => window.SANDBOX_DIRS.add(d)); delete map['.ozdirs'] } } catch (_) {}
      Object.keys(map || {}).forEach(name => {
        if (target[name]) return
        target[name] = valueFor(name, String(map[name]))
      })
    } catch (e) { console.warn('[fs] hydrate failed', e) }
  })()

  
  
  
  window.SANDBOX_DIRS = window.SANDBOX_DIRS || new Set()
  window.OZ_FS = {
    native: NATIVE,
    ready,
    
    failed: name => failed[name] || '',
    
    
    
    mirrorable,
    
    watch: fn => {
      if (typeof fn === 'function' && !_diskHands.includes(fn)) _diskHands.push(fn)
      if (!_diskOn && NATIVE && typeof window.ozSandboxWatch === 'function') { _diskOn = true; window.ozSandboxWatch(absorbChange); inv('sandbox_watch').catch(e => console.warn('[fs] watch failed', e)) }
      return _diskOn
    },
    mkdir: name => { const d = String(name || '').replace(/\/+$/, ''); if (!d || d.split('/').some(c => c === '..')) return Promise.resolve(); window.SANDBOX_DIRS.add(d)
      return NATIVE ? inv('sandbox_write', { name: d + '/.ozdir', content: '' }).catch(() => {}) : IDB.put('files', '.ozdirs', JSON.stringify([...window.SANDBOX_DIRS])).catch(() => {}) },
    dirs: prefix => [...window.SANDBOX_DIRS].filter(d => !prefix || d === prefix || d.startsWith(prefix + '/')).sort(),
    dir: () => inv('sandbox_dir'),
    
    reveal: () => NATIVE ? inv('reveal_sandbox').catch(e => { console.warn('[fs] reveal failed', e); return '' }) : Promise.resolve(null),
    
    
    
    
    
    remove: name => { clearTimeout(timers[name]); delete timers[name]
      return NATIVE ? inv('sandbox_delete', { name }).catch(() => {}) : Promise.all([IDB.del('files', name), IDB.del('versions', name)]).catch(() => {}) },
    
    
    removeDir: async name => {   
      const d = String(name || '').replace(/\/+$/, ''); if (!d) return 0
      const keys = Object.keys(target).filter(k => k === d || k.startsWith(d + '/'))
      
      
      
      Object.keys(timers).filter(k => k === d || k.startsWith(d + '/')).forEach(k => { clearTimeout(timers[k]); delete timers[k] })
      if (NATIVE) await inv('sandbox_delete', { name: d }).catch(() => {}); else for (const k of keys) await window.OZ_FS.remove(k)
      for (const k of keys) { try { delete target[k] } catch (_) {} }
      ;[...window.SANDBOX_DIRS].filter(x => x === d || x.startsWith(d + '/')).forEach(x => window.SANDBOX_DIRS.delete(x))
      if (!NATIVE) await IDB.put('files', '.ozdirs', JSON.stringify([...window.SANDBOX_DIRS])).catch(() => {})
      return keys.length
    },
    move: async (from, to) => {   
      const a = String(from || '').replace(/\/+$/, ''), b = String(to || '').replace(/\/+$/, ''); if (!a || !b || a === b) return {}
      if (b === a || b.startsWith(a + '/')) throw new Error('a folder cannot move into itself')
      if (target[b] || [...window.SANDBOX_DIRS].includes(b)) throw new Error(b + ' is already there')
      const isDir = !target[a] && [...window.SANDBOX_DIRS].some(x => x === a || x.startsWith(a + '/'))
      const keys = isDir ? Object.keys(target).filter(k => k.startsWith(a + '/')) : (target[a] ? [a] : [])
      const map = {}; for (const k of keys) map[k] = b + k.slice(a.length)
      
      
      
      for (const k of keys) if (timers[k]) { clearTimeout(timers[k]); delete timers[k]; const v = target[k]; if (mirrorable(v)) await (NATIVE ? inv('sandbox_write', { name: k, content: v.data }) : IDB.put('files', k, v.data)).catch(() => {}) }
      if (NATIVE) await inv('sandbox_move', { from: a, to: b })
      for (const k of keys) { target[map[k]] = target[k]; try { delete target[k] } catch (_) {}; if (!NATIVE) { await IDB.put('files', map[k], target[map[k]].data).catch(() => {}); await IDB.del('files', k).catch(() => {}) } }
      if (isDir) [...window.SANDBOX_DIRS].filter(x => x === a || x.startsWith(a + '/')).forEach(x => { window.SANDBOX_DIRS.delete(x); window.SANDBOX_DIRS.add(b + x.slice(a.length)) })
      if (!NATIVE) await IDB.put('files', '.ozdirs', JSON.stringify([...window.SANDBOX_DIRS])).catch(() => {})
      return map
    },
    
    link: async (name, targetPath) => { if (!NATIVE) throw new Error('linking a folder needs the app'); await inv('sandbox_link', { name, target: targetPath }); return window.OZ_FS.absorb(await inv('sandbox_load_dir', { name })) },
    absorb: map => {   
      let n = 0; try { if (map && map['.ozdirs'] != null) { JSON.parse(String(map['.ozdirs'])).forEach(d => window.SANDBOX_DIRS.add(d)); delete map['.ozdirs'] } } catch (_) {}
      Object.keys(map || {}).forEach(name => { if (target[name]) return; const ext = (name.split('.').pop() || '').toLowerCase(), data = String(map[name]), bin = /^data:/.test(data)
        target[name] = { kind: bin ? (data.indexOf('data:image/') === 0 ? 'img' : 'doc') : (['md', 'txt', 'rtf'].includes(ext) ? 'doc' : 'code'), ext, mime: bin ? data.slice(5, data.indexOf(';')) : '', data }; n++ })
      return n
    },
    
    
    
    
    
    
    
    rescan: async () => {
      const none = { added: 0, changed: 0, gone: 0, files: 0 }
      if (!NATIVE) return none
      const map = await inv('sandbox_rescan')
      let dirs = []; try { if (map && map['.ozdirs'] != null) { dirs = JSON.parse(String(map['.ozdirs'])); delete map['.ozdirs'] } } catch (_) {}
      const list = [], out = { added: 0, changed: 0, gone: 0, files: Object.keys(map || {}).length }
      const onDisk = new Set(dirs)
      ;[...window.SANDBOX_DIRS].forEach(d => { if (!onDisk.has(d) && !d.split('/').some(c => c.startsWith('.'))) window.SANDBOX_DIRS.delete(d) })
      dirs.forEach(d => list.push({ name: d, dir: true, bulk: true }))
      const recorder = n => n === 'port' || n.startsWith('port/')   
      Object.keys(map || {}).forEach(name => { const old = target[name], data = String(map[name])
        if (recorder(name)) { if (!old) list.push({ name, data, bulk: true }); return }   
        if (timers[name]) return                                    
        if (!old) { out.added++; list.push({ name, data, bulk: true }) }
        else if (old.data !== data && (mirrorable(old) || /^data:/.test(data))) { out.changed++; list.push({ name, data, bulk: true }) } })
      Object.keys(target).forEach(name => { const v = target[name]
        if (map[name] != null || timers[name] || !mirrorable(v)) return
        if (name.split('/').some(c => !c || c.startsWith('.')) || name === 'port' || name.startsWith('port/') || /\.(class|jar)$/i.test(name)) return
        out.gone++; list.push({ name, gone: true, bulk: true }) })
      absorbChange(list)
      _diskHands.forEach(fn => { try { fn({ name: '', data: null, before: null, gone: false, dir: true, bulk: false, rescan: out }) } catch (_) {} })   
      return out
    },
    
    
    
    
    
    
    
    
    
    peekSandbox: () => Object.keys(window.SANDBOX || {}),
    wipeSandbox: async () => {
      const names = Object.keys(window.SANDBOX || {})
      for (const n of names) {
        try { await window.OZ_FS.remove(n) } catch (_) {}
        try { delete window.SANDBOX[n] } catch (_) {}
      }
      return names.length
    },
    
    saveVersion: (name, content) => NATIVE ? inv('sandbox_save_version', { name, content }).catch(() => {})
      : IDB.get('versions', name).then(a => {
          
          
          const v = a || []
          if (v.length && v[v.length - 1] === content) return
          v.push(content)
          return IDB.put('versions', name, v.slice(-20))
        }).catch(() => {}),
    readVersions: name => NATIVE ? inv('sandbox_read_versions', { name }).then(a => a || []).catch(() => [])
      : IDB.get('versions', name).then(a => a || []).catch(() => []),
    
    
    exportCopy: (name, content, defaultPath) => NATIVE ? inv('export_copy', defaultPath ? { name, content, defaultPath } : { name, content }).catch(e => { console.warn('[fs] export failed', e); return '' }) : Promise.resolve(null),
    
    
    
    
    restore: (name, content) => NATIVE ? inv('sandbox_write', { name, content }) : IDB.put('files', name, content),
    
    
    
    
    appendRaw: NATIVE ? (name, line) => inv('raw_append', { name, line }) : undefined,
  }
})()
