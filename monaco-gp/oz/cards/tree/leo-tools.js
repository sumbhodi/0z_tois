




















;(function () {
  'use strict'
  const core = () => (window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)) || null
  const inv = (cmd, args) => { const c = core(); if (!c || !c.invoke) return Promise.reject(new Error('this needs the app')); return c.invoke(cmd, args || {}) }
  const ENGINE = 'http://127.0.0.1:7962'
  const BOTS = () => ((window.TOIS_LEAVES && window.TOIS_LEAVES.BOTS) || []).map(b => b.id)
  const stamp = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-')
  let SB = ''
  const sbDir = async () => SB || (SB = await inv('sandbox_dir').catch(() => ''))
  const IMG = /\.(png|jpe?g|webp)$/i

  
  async function list (bot) {
    const d = await sbDir(); if (!d) return []
    let l; try { l = await inv('fs_list', { path: d + '/albums/' + bot }) } catch (_) { return [] }
    return ((l && l.entries) || []).filter(e => e.kind === 'file' && IMG.test(e.name)).sort((a, b) => b.mtime - a.mtime).map(e => ({ name: e.name, path: l.path + '/' + e.name, mtime: e.mtime }))
  }
  async function avatar (bot) {
    const d = await sbDir(); if (!d) return ''
    try { const r = await inv('fs_read', { path: d + '/albums/' + bot + '/avatar.json', max: 4096 }); const j = JSON.parse(r.text || '{}'); return j.file ? d + '/albums/' + bot + '/' + j.file : '' } catch (_) { return '' }
  }
  
  const HEARTH = () => 'http://127.0.0.1:' + (window.ozSeat ? 8970 : 7970)
  const LIB = () => '~/Library/Application Support/' + (window.ozSeat ? '0z Leo-seat' : '0z Leo') + '/generated/albums'
  async function hearthUp () { try { const j = JSON.parse(await inv('fetch_page', { url: HEARTH() + '/albums' })); return !!(j && Array.isArray(j.albums)) } catch (_) { return false } }
  async function keep (body) { const t = await inv('fetch_post', { url: HEARTH() + '/album/keep', body: JSON.stringify(body) }); let r = {}; try { r = JSON.parse(t) } catch (_) { throw new Error('his door answered something that is not JSON') } if (!r.ok) throw new Error(r.error || 'his door said no'); return r }
  async function hisList (bot) {
    let l; try { l = await inv('fs_list', { path: LIB() + '/' + bot }) } catch (_) { return [] }
    return ((l && l.entries) || []).filter(e => e.kind === 'file' && IMG.test(e.name)).map(e => ({ name: e.name, path: l.path + '/' + e.name, mtime: e.mtime, his: true }))
  }
  async function hisAvatar (bot) { try { const r = await inv('fs_read', { path: LIB() + '/' + bot + '/avatar.json', max: 4096 }); const f = JSON.parse(r.text || '{}').file; if (!f) return ''; const l = await hisList(bot); const hit = l.find(x => x.name === f); return hit ? hit.path : '' } catch (_) { return '' } }
  
  async function listAll (bot) { const [a, b] = await Promise.all([hisList(bot), list(bot)]); return a.concat(b).sort((x, y) => y.mtime - x.mtime) }
  async function avatarAny (bot) { return (await hisAvatar(bot)) || (await avatar(bot)) }
  
  
  let moving = null
  function migrate () {
    if (moving) return moving
    moving = (async () => {
      const out = { moved: 0, kept: 0, why: '' }
      if (!(await hearthUp())) { out.why = 'Leonardo is not open'; return out }
      const d = await sbDir(); if (!d) return out
      let bots = []; try { bots = ((await inv('fs_list', { path: d + '/albums' })).entries || []).filter(e => e.kind === 'dir').map(e => e.name) } catch (_) { return out }
      for (const bot of bots) {
        const files = await list(bot), av = await avatar(bot)
        for (const f of files) {
          try { await keep({ bot, image: f.path, name: f.name, avatar: av === f.path }); await inv('fs_trash', { path: f.path }); out.moved++ }
          catch (e) { out.kept++; out.why = String((e && e.message) || e) }
        }
        if (av && !(await list(bot)).length) { try { await inv('fs_trash', { path: d + '/albums/' + bot + '/avatar.json' }) } catch (_) {} }
      }
      if (out.moved) try { window.dispatchEvent(new CustomEvent('tois-album', { detail: { moved: out.moved } })) } catch (_) {}
      return out
    })().finally(() => { setTimeout(() => { moving = null }, 0) })
    return moving
  }
  
  window.TOIS_ALBUM = { list: listAll, avatar: avatarAny, migrate, hearthUp }

  
  async function engineUp () { try { const j = JSON.parse(await inv('fetch_page', { url: ENGINE + '/health' })); return !!(j && (j.ok || j.name)) } catch (_) { return false } }
  async function enginePicture (prompt) {
    const body = JSON.stringify({ prompt: String(prompt), seed: -1, width: 768, height: 768 })   
    let t = ''; try { t = await inv('fetch_post', { url: ENGINE + '/', body }) } catch (e) { throw new Error('the engine did not answer: ' + ((e && e.message) || e)) }
    let r = {}; try { r = JSON.parse(t) } catch (_) { throw new Error('the engine answered something that is not JSON (a picture over 2 MB is cut off by fetch_post)') }
    if (r.error) throw new Error(r.error)
    const img = String(r.image || ''); if (img.indexOf(',') < 0) throw new Error('the engine returned no picture')
    return { b64: img.slice(img.indexOf(',') + 1), how: 'the local engine · seed ' + (r.seed != null ? r.seed : '?') }
  }
  function fakePicture (bot, prompt) {   
    return new Promise(res => {
      const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')
      const grad = g.createRadialGradient(256, 120, 40, 256, 256, 420); grad.addColorStop(0, '#2a2c2f'); grad.addColorStop(1, '#0e0f11'); g.fillStyle = grad; g.fillRect(0, 0, 512, 512)
      const b = ((window.TOIS_LEAVES && window.TOIS_LEAVES.BOTS) || []).find(x => x.id === bot) || {}
      const done = () => {
        g.fillStyle = '#e0a54a'; g.font = '600 26px Avenir Next, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(String(prompt || '').slice(0, 34), 256, 430)
        g.fillStyle = '#787b7f'; g.font = '500 18px Avenir Next, system-ui, sans-serif'; g.fillText('a seat fake · no engine · for ' + (b.name || bot), 256, 466)
        res({ b64: c.toDataURL('image/png').split(',')[1], how: 'a SEAT FAKE, drawn here (no engine, no cost)' })
      }
      const im = new Image(); im.onload = () => { g.save(); g.beginPath(); g.arc(256, 210, 150, 0, Math.PI * 2); g.clip(); g.drawImage(im, 106, 60, 300, 300); g.restore(); g.strokeStyle = '#e0a54a'; g.lineWidth = 8; g.beginPath(); g.arc(256, 210, 150, 0, Math.PI * 2); g.stroke(); done() }
      im.onerror = done; im.src = b.face || ''
    })
  }

  const MT = window.makeTool; if (!MT) return
  
  const back = () => 'albums: ' + BOTS().join(' · ') + ' (in Leonardo: generated/albums/<bot>/, shown in his Gallery; tois\'s sandbox only while he is closed)'

  MT({ id: 'album_picture', need: 'required: bot, prompt', card: 'tree', klass: 'write', readback: back,
    blurb: 'make ONE picture for a bot\'s album (or its avatar, its face on the map) with the local engine 0z Leonardo already runs. never a paid tool.',
    clue: `make one picture for the bot who asked you, into that bot's album.
template: { "tool": "album_picture", "bot": "sakha", "prompt": "a polar bear in round glasses, reading, warm lamp light" }
template: { "tool": "album_picture", "bot": "squiggy", "prompt": "a friendly green squiggle, face on", "avatar": true }
- "bot": required: squiggy, tutor, sakha, leonardo, baird or william (who the picture is for: usually the bot who asked).
- "prompt": required: what the picture shows, in plain words.
- "avatar": optional, true makes this picture that bot's face on the map.
- the local engine only (0z Leonardo's, :7962). If it is not running, say so and say what brings it up: 0z Leonardo, ⚙, local models, load a pack.`,
    strike: async call => {
      const bot = String((call && call.bot) || '').toLowerCase(), prompt = String((call && call.prompt) || '').trim(), av = !!(call && call.avatar)
      if (BOTS().indexOf(bot) < 0) return 'album_picture: "bot" must be one of ' + BOTS().join(', ') + ' (got "' + bot + '")'
      if (!prompt) return 'album_picture: say what the picture shows ("prompt")'
      let pic
      try {
        if (window.ozSeat) pic = await fakePicture(bot, prompt)
        else if (!(await engineUp())) return 'album_picture: the local picture engine is not running (0z Leonardo\'s, :7962). Nothing was made. To bring it up: open 0z Leonardo, ⚙, local models, load a pack. tois never starts a second engine.'
        else pic = await enginePicture(prompt)
      } catch (e) { return 'album_picture: ' + ((e && e.message) || e) + '. Nothing was saved.' }
      const name = bot + '-' + stamp() + '.png'
      
      let where = ''
      if (await hearthUp()) {
        try { const r = await keep({ bot, image: 'data:image/png;base64,' + pic.b64, name, avatar: av }); where = 'in ' + bot + '\'s album in Leonardo (' + r.path.replace(/^\/Users\/[^/]+/, '~') + ', in his Gallery)' }
        catch (e) { return 'album_picture: made it, but Leonardo\'s door refused it: ' + ((e && e.message) || e) + '. Nothing was saved.' }
      } else {
        try { await inv('sandbox_write_b64', { name: 'albums/' + bot + '/' + name, b64: pic.b64 }) } catch (e) { return 'album_picture: made it, but could not save it: ' + ((e && e.message) || e) }
        if (av) { try { await inv('sandbox_write_b64', { name: 'albums/' + bot + '/avatar.json', b64: btoa(JSON.stringify({ file: name, prompt, at: new Date().toISOString() })) }) } catch (_) {} }
        where = 'in tois\'s own sandbox for now, because Leonardo is not open; it moves to his Gallery the next time he is'
      }
      try { window.dispatchEvent(new CustomEvent('tois-album', { detail: { bot, file: name, avatar: av } })) } catch (_) {}   
      return 'album_picture: ✓ ' + name + ' ' + where + ' (' + pic.how + ')' + (av ? ', and it is ' + bot + '\'s face on the map now' : '')
    } })

  MT({ id: 'album_list', need: 'required: bot', card: 'tree', klass: 'read', readback: back,
    blurb: 'list what a bot\'s album holds: its pictures, newest first, and which one is its avatar.',
    clue: `list one bot's album.
template: { "tool": "album_list", "bot": "baird" }
- "bot": required: squiggy, tutor, sakha, leonardo, baird or william.`,
    strike: async call => {
      const bot = String((call && call.bot) || '').toLowerCase()
      if (BOTS().indexOf(bot) < 0) return 'album_list: "bot" must be one of ' + BOTS().join(', ')
      try { await migrate() } catch (_) {}
      const [l, av] = await Promise.all([listAll(bot), avatarAny(bot)])
      if (!l.length) return 'album_list: ' + bot + '\'s album is empty. album_picture makes the first one.'
      return 'album_list: ' + bot + ' · ' + l.length + ' picture(s), newest first' + '\n' + l.slice(0, 12).map(p => '- ' + p.name + (p.his ? '' : '  (in tois\'s sandbox: Leonardo was not open)') + (av && av === p.path ? '  (the avatar)' : '')).join('\n')
    } })
})()
