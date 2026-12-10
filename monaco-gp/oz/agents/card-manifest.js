











































'use strict'
const fs = require('fs')
const path = require('path')
const os = require('os')
const vm = require('vm')











const CUT_ON = ['0z monaco gp', '0z carrot', '0z tip tap type']   
const DESK_REPORT = path.join(os.homedir(), 'totoII/sandbox/port/boot-report.json')   

const stripDoc = o => { const c = {}; for (const k of Object.keys(o || {})) if (k[0] !== '_') c[k] = o[k]; return c }
const slurp = p => { try { return fs.readFileSync(p, 'utf8') } catch (_) { return null } }



function liveTags (html) {
  const out = []
  const tagRe = /<script\s+src="([^"?#]+)[^"]*"[^>]*>\s*<\/script>|<link\s+rel="stylesheet"\s+href="([^"?#]+)[^"]*"[^>]*>/g
  let at = 0
  while (at < html.length) {
    const open = html.indexOf('<!--', at)
    const stop = open < 0 ? html.length : open
    tagRe.lastIndex = at
    let m
    while ((m = tagRe.exec(html)) && m.index < stop) out.push({ path: m[1] || m[2], start: m.index, end: m.index + m[0].length })
    if (open < 0) break
    const close = html.indexOf('-->', open + 4)
    at = close < 0 ? html.length : close + 3
  }
  return out
}


function read (OZ) {
  const man = { cards: {}, agents: {}, owner: {}, bad: [] }
  const claim = (file, who) => { (man.owner[file] = man.owner[file] || []).push(who) }
  const cdir = path.join(OZ, 'cards')
  for (const d of fs.readdirSync(cdir).sort()) {
    const p = path.join(cdir, d, 'card.json'), raw = slurp(p)
    if (raw == null) continue
    let j; try { j = stripDoc(JSON.parse(raw)) } catch (e) { man.bad.push('cards/' + d + '/card.json does not parse: ' + e.message); continue }
    const c = { cards: j.cards || [], files: j.files || [], needs: { cards: ((j.needs || {}).cards) || [] }, lane: j.lane || '' }
    man.cards[d] = c
    for (const f of c.files) claim(f, 'card:' + d)
  }
  const roster = (JSON.parse(slurp(path.join(OZ, 'agents', 'agents.json')) || '{}').agents) || []
  for (const id of roster) {
    let r = {}; try { r = JSON.parse(slurp(path.join(OZ, 'agents', id, id + '.json')) || '{}') } catch (e) { man.bad.push('agents/' + id + '/' + id + '.json does not parse: ' + e.message) }
    man.agents[id] = { files: Array.isArray(r.files) ? r.files : [], tools: Array.isArray(r.tools) ? r.tools : [], nav: Array.isArray(r.nav) ? r.nav : [] }
    for (const f of man.agents[id].files) claim(f, 'agent:' + id)
  }
  return man
}


function toolHome () {
  try {
    const r = JSON.parse(fs.readFileSync(DESK_REPORT, 'utf8'))
    if (!r.TOOL_HOME || typeof r.TOOL_HOME !== 'object' || r.TOOL_HOME.error) return null
    return { map: r.TOOL_HOME, at: r.at || 0, profile: (r.OZ_PROFILE && r.OZ_PROFILE.name) || '' }
  } catch (_) { return null }
}


function lint (OZ, man) {
  const say = man.bad.map(b => '⚠ ' + b)
  const tags = liveTags(slurp(path.join(OZ, 'index.html')) || '')
  const live = new Set(tags.map(t => t.path))
  for (const [f, who] of Object.entries(man.owner)) {
    if (who.length > 1) say.push('⚠ ' + f + ' is claimed ' + who.length + '× (' + who.join(' · ') + '): one file, one owner')
    if (!fs.existsSync(path.join(OZ, f))) say.push('⚠ ' + who[0] + ' claims ' + f + ', which is not on disk')
    else if (!live.has(f)) say.push('⚠ ' + who[0] + ' claims ' + f + ', which index.html never loads (a file on disk is not a file in the build: the aiol lesson)')
  }
  const known = new Set(); for (const c of Object.values(man.cards)) c.cards.forEach(x => known.add(x))
  for (const [d, c] of Object.entries(man.cards)) {
    if (!c.cards.length && !c.files.length) say.push('⚠ cards/' + d + '/card.json provides nothing (no cards, no files)')
    for (const n of c.needs.cards) if (!known.has(n) && !fs.existsSync(path.join(OZ, 'cards', n))) say.push('⚠ cards/' + d + ' needs card "' + n + '", which no card.json provides')
  }
  const loose = {}
  for (const t of tags) if (/^cards\//.test(t.path) && !man.owner[t.path]) { const d = t.path.split('/')[1]; loose[d] = (loose[d] || 0) + 1 }
  const L = Object.keys(loose)
  if (L.length) say.push('· core by default (card folders with no card.json, loaded by every strip): ' + L.map(d => d + '×' + loose[d]).join(' · '))
  return say
}


function profileOf (file) {
  const src = slurp(file); if (src == null) return null
  const sb = { window: {} }; try { vm.runInNewContext(src, sb, { timeout: 500 }) } catch (e) { return { _error: e.message } }
  return sb.window.OZ_PROFILE || null
}


function closure (P, man, home) {
  if (!P || !Array.isArray(P.cards)) return { all: true, why: 'no cards key: this is the desk, it keeps everything' }
  if (!home) return { all: true, why: 'the desk has not booted with TOOL_HOME in its census, so a held tool cannot be placed. Boot the desk once, then pack.' }
  const want = new Map(), add = (c, why) => { if (c && !want.has(c)) { want.set(c, why); return true } return false }
  for (const c of P.cards) add(c, 'in the profile')
  for (const c of [].concat(P.bar || [], P.open || [])) if (typeof c === 'string' && !man.agents[c]) add(c, 'on the bar')   
  const agents = Array.isArray(P.agents) ? P.agents : Object.keys(man.agents)
  const keepAgents = new Set(agents)
  const keepOwner = new Set(agents.map(a => 'agent:' + a))
  const unplaced = []
  for (const a of agents) {
    const r = man.agents[a]; if (!r) continue
    for (const c of r.nav) add(c, a + "'s desk card")
    for (const t of r.tools) {
      const h = home.map[t]
      if (!h) { unplaced.push(a + ':' + t); continue }
      if (h.card) add(h.card, a + ' holds ' + t)
      
      const o = h.file && man.owner[h.file] && man.owner[h.file][0]
      if (o) { keepOwner.add(o); if (o.startsWith('card:')) for (const c of man.cards[o.slice(5)].cards) add(c, a + ' holds ' + t + ' (made in ' + h.file + ')') }
    }
  }
  
  for (let grew = true; grew;) {
    grew = false
    for (const [d, c] of Object.entries(man.cards)) if (c.cards.some(x => want.has(x))) for (const n of c.needs.cards) grew = add(n, d + ' needs it') || grew
  }
  const why = {}, cut = []
  for (const [d, c] of Object.entries(man.cards)) {
    const hit = c.cards.find(x => want.has(x))
    if (hit) { why[d] = want.get(hit); keepOwner.add('card:' + d) }
  }
  for (const [f, who] of Object.entries(man.owner)) if (!keepOwner.has(who[0])) cut.push(f)
  return { keepCards: [...want.keys()], keepAgents: [...keepAgents], why, cut: cut.sort(), unplaced }
}


function cutHtml (html, cutFiles) {
  const set = new Set(cutFiles), tags = liveTags(html).filter(t => set.has(t.path))
  let out = '', at = 0
  for (const t of tags) { out += html.slice(at, t.start) + '<!-- ✂ ' + t.path + ' (cut at pack: agents/card-manifest.js) -->'; at = t.end }
  return { html: out + html.slice(at), cut: tags.length }
}

function planLine (name, cl) {
  if (cl.all) return name + ': keeps everything (' + cl.why + ')'
  return name + ': cuts ' + cl.cut.length + ' file(s) · keeps cards ' + cl.keepCards.join(' ') + (cl.unplaced.length ? ' · ' + cl.unplaced.length + ' held tool(s) the desk never registered' : '')
}


function gen (OZ, man) {
  const body = { cards: man.cards, agents: {} }
  for (const [id, a] of Object.entries(man.agents)) if (a.files.length) body.agents[id] = a.files
  const text = '// cards.gen.js — GENERATED by agents/card-manifest.js (run by agents/build.js). DO NOT EDIT BY HAND.\n' +
    '// source of truth = cards/<folder>/card.json + agents/<id>/<id>.json "files". shell/black-box.js reads it for the CARDS census.\n' +
    'window.OZ_CARD_MANIFEST = ' + JSON.stringify(body, null, 1) + '\n'
  const p = path.join(OZ, 'shell', 'cards.gen.js')
  if (slurp(p) !== text) fs.writeFileSync(p, text)
}

function report () {
  const OZ = path.join(__dirname, '..')
  const man = read(OZ), home = toolHome()
  gen(OZ, man)
  const nCards = Object.keys(man.cards).length, nAgents = Object.values(man.agents).filter(a => a.files.length).length
  console.log('✓ card manifest: ' + nCards + ' card.json · ' + nAgents + ' bots with files → shell/cards.gen.js' +
    (home ? '' : '  (no TOOL_HOME in the desk census yet: boot the desk once)'))
  for (const l of lint(OZ, man)) console.log('  ' + l)
  const ROOT = path.join(OZ, '..')
  for (const d of fs.readdirSync(ROOT).sort()) {
    const pf = path.join(ROOT, d, 'profile.js'); if (d === 'oz' || !fs.existsSync(pf)) continue
    const P = profileOf(pf); if (!P || P._error) { console.log('  ⚠ ' + d + '/profile.js: ' + ((P && P._error) || 'no OZ_PROFILE')); continue }
    const on = CUT_ON.includes(String(P.name || '').toLowerCase())
    console.log('  ' + (on ? '✂' : '·') + ' ' + planLine(d + (on ? '' : ' (dry run, not on yet)'), closure(P, man, home)))
  }
}

module.exports = { read, lint, liveTags, closure, cutHtml, profileOf, toolHome, report, CUT_ON }

if (require.main === module) {
  const a = process.argv
  const i = Math.max(a.indexOf('--cut'), a.indexOf('--plan'))
  if (i < 0) { report(); process.exit(0) }
  const STAGE = path.resolve(a[i + 1] || '.'), dry = a[i] === '--plan'
  const P = profileOf(path.join(STAGE, 'profile.js'))
  if (!P || P._error) { console.log('  ✂ card cut: no readable profile.js in ' + STAGE + ' — nothing cut'); process.exit(0) }
  
  const TREE = fs.existsSync(path.join(STAGE, 'cards')) ? STAGE : path.join(__dirname, '..')
  const man = read(TREE), home = toolHome()
  const bad = lint(TREE, man).filter(l => l[0] === '⚠')
  const cl = closure(P, man, home)
  const name = String(P.name || '').toLowerCase()
  if (dry || cl.all || !CUT_ON.includes(name) || bad.length) {
    const why = dry ? 'plan only' : cl.all ? '' : bad.length ? 'the manifest has ' + bad.length + ' error(s), nothing cut: ' + bad.join(' | ') : 'not on yet (CUT_ON in agents/card-manifest.js)'
    console.log('  ✂ card cut: ' + planLine(P.name, cl) + (why ? '  [' + why + ']' : ''))
    if (dry && !cl.all) { for (const [d, w] of Object.entries(cl.why)) console.log('      keep ' + d + ' — ' + w); for (const f of cl.cut) console.log('      cut  ' + f); if (cl.unplaced.length) console.log('      never registered on the desk: ' + cl.unplaced.join(' ')) }
    process.exit(0)
  }
  const IDX = path.join(STAGE, 'index.html')
  const r = cutHtml(fs.readFileSync(IDX, 'utf8'), cl.cut)
  fs.writeFileSync(IDX, r.html)
  const left = liveTags(r.html).filter(t => !fs.existsSync(path.join(STAGE, t.path)))
  console.log('  ✂ card cut: ' + P.name + ' — ' + r.cut + ' tag(s) cut, ' + liveTags(r.html).length + ' left · kept cards ' + cl.keepCards.join(' ') +
    (cl.unplaced.length ? ' · never registered on the desk: ' + cl.unplaced.join(' ') : ''))
  for (const [d, w] of Object.entries(cl.why)) console.log('      keep ' + d + ' — ' + w)
  if (left.length) { console.log('  ✗ card cut left tags whose file is missing: ' + left.map(t => t.path).join(' ')); process.exit(1) }
}
