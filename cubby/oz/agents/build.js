





































































const fs = require('fs')
const path = require('path')
const AGENTS = __dirname
const SHELL = path.join(__dirname, '..', 'shell')

const stripDoc = o => { const c = { ...o }; delete c._; return c }   
const readJSON = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8')) } catch (_) { return {} } }

const fnv = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return (h >>> 0).toString(36) }
function pastSums(id, now) {
  const out = { pronouns: [], backstory: [], persona: [] }
  try {
    const { execFileSync } = require('child_process')
    for (const rel of [id + '/injection.json', id + '/' + id + '.json']) {
      let hs = ''
      try { hs = execFileSync('git', ['log', '--format=%H', '--', rel], { cwd: AGENTS, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }) } catch (_) { continue }
      for (const h of hs.split('\n').filter(Boolean)) {
        let j; try { j = JSON.parse(execFileSync('git', ['show', h + ':./' + rel], { cwd: AGENTS, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) } catch (_) { continue }
        for (const f of Object.keys(out)) { const v = j && j[f]; if (typeof v === 'string' && v && v !== now[f]) { const x = fnv(v); if (!out[f].includes(x)) out[f].push(x) } }
      }
    }
  } catch (_) {}
  return out
}








function lint(data) {
  const slurp = p => { try { return fs.readFileSync(p, 'utf8') } catch (_) { return '' } }
  const all = f => { let out = ''; try { for (const d of fs.readdirSync(f)) { const q = path.join(f, d)
    if (fs.statSync(q).isDirectory()) { for (const g of fs.readdirSync(q)) if (g.endsWith('.js')) out += slurp(path.join(q, g)) }
    else if (d.endsWith('.js')) out += slurp(q) } } catch (_) {} ; return out }
  const src = all(SHELL) + all(path.join(AGENTS, '..', 'cards'))
  const grab = (re, s) => { const o = new Set(); let m; while ((m = re.exec(s))) o.add(m[1]); return o }

  
  
  
  const beanCard = {}
  const beanKlass = {}
  { let m; const re = /(?:makeTool|MT)\(\s*\{/g
    while ((m = re.exec(src))) { const w = src.slice(m.index, m.index + 400)
      const i = /id:\s*'([a-z_0-9]+)'/.exec(w); if (!i) continue
      const c = /card:\s*(?:'([a-z0-9-]+)'|null)/.exec(w)
      beanCard[i[1]] = c ? (c[1] || null) : null
      const k = /klass:\s*'([a-z]+)'/.exec(w); if (k) beanKlass[i[1]] = k[1] } }
      
      
      
  
  
  
  

  const barsSrc = slurp(path.join(SHELL, 'workspace.js')).split('AGENT_BARS = {')[1] || ''
  const bars    = grab(/^  ([a-z0-9_-]+):\s*\{/gm, barsSrc)
  const reg     = grab(/\{\s*id:\s*'([a-z0-9_-]+)',\s*label:/g, slurp(path.join(SHELL, 'registry.js')))

  
  const dead = []
  if (!Object.keys(beanCard).length) dead.push('tool beans')
  if (!bars.size) dead.push('AGENT_BARS'); if (!reg.size) dead.push('registry')
  if (dead.length) { console.log('  ⚠ lint skipped — could not scan: ' + dead.join(', ') + ' (a pattern moved; fix the regex in build.js lint())'); return }

  
  
  
  
  let live = new Set(), cards = new Set()
  try { const bp = path.join(require('os').homedir(), 'totoII/sandbox/port/boot-report.json')
        const rep = JSON.parse(fs.readFileSync(bp, 'utf8'))
        live  = new Set(rep.TOOL_IDS || [])
        cards = new Set(rep.CARD_BUILDERS || []) } catch (_) {}
  
  
  
  
  
  try { for (const d of fs.readdirSync(path.join(AGENTS, '..', 'cards')))
    if (fs.statSync(path.join(AGENTS, '..', 'cards', d)).isDirectory()) cards.add(d) } catch (_) {}
  
  
  
  
  
  
  
  
  
  
  
  
  
  const TK = path.join(SHELL, 'toolkits.js')
  const tkSrc = slurp(TK)
  const fence = new Set(grab(/(\w+):\s*\{\s*card:\s*null/g, tkSrc))
  fence.forEach(t => live.add(t))
  
  
  
  
  try {
    const roots = [SHELL, path.join(SHELL, '..', 'cards')], files = []
    const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (/\.js$/.test(e.name) && !/\.gen\.js$/.test(e.name)) files.push(f) } }
    roots.forEach(r => { try { walk(r) } catch (_) {} })
    for (const f of files) { const live_ = fs.readFileSync(f, 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n')
      for (const m of live_.matchAll(/\bid:\s*'([\w-]+)'\s*,\s*card:\s*null\b/g)) live.add(m[1]) }
  } catch (_) {}
  if (!fence.size) live.add('web_search')   

  const say = []
  for (const [id, a] of Object.entries(data)) {
    const nav = (a.nav || []).filter(Boolean), granted = a.tools || []
    if (!reg.has(id))  say.push(`${id}: no line in registry.js — it will show as a "coming soon" placeholder`)
    
    
    
    
    if (!bars.has(id) && a.docks !== false) say.push(`${id}: no AGENT_BARS seed in workspace.js — it cannot dock`)
    for (const c of nav) if (cards.size && !cards.has(c)) say.push(`${id}: nav card "${c}" has no CARD_BUILDER — that desk does not exist`)
    
    
    
    
    try {
      const tkSrc = fs.readFileSync(path.join(SHELL, 'toolkits.js'), 'utf8')
      const open = tkSrc.search(/\bcards\s*:\s*\{/)
      const body = open > -1 ? tkSrc.slice(open, tkSrc.indexOf('\n  }', open) > -1 ? tkSrc.indexOf('\n  }', open) : undefined) : ''
      const tkCards = new Set([...body.matchAll(/^\s{4}([a-z_][\w-]*)\s*:/gm)].map(x => x[1]))
      if (tkCards.size) for (const c of nav) if (!tkCards.has(c)) say.push(`${id}: nav card "${c}" is not on TOOLKITS.cards (shell/toolkits.js) — cardsFor() drops it, so a cards fence naming it ends the turn as "just chat"`)
    } catch (_) {}
    for (const t of granted) if (live.size && !live.has(t)) say.push(`${id}: tool "${t}" is not a registered bean — typo, or it was renamed`)
    
    const spare = granted.filter(t => beanCard[t] && nav.includes(beanCard[t]))
    if (spare.length) say.push(`${id}: ${spare.length} tool(s) listed that its own card already grants — harmless, droppable: ${spare.join(', ')}`)
  }

  
  
  
  
  const prof = new Set(grab(/'([a-z0-9-]+)'/g, (slurp(path.join(AGENTS, '..', 'profile.js')).split('agents: [')[1] || '').split(']')[0]))
  if (prof.size) for (const id of Object.keys(data)) if (!prof.has(id)) say.push(`${id}: not in profile.js agents[] — it has data, a roster line and a bar, and the green room still cannot show it`)

  
  
  
  
  
  
  
  
  try {
    const tk = grab(/(\w+):\s*\{\s*card:\s*(?:'[a-z0-9-]+'|null)/g, tkSrc)
    const carded = grab(/(\w+):\s*\{\s*card:\s*'[a-z0-9-]+'/g, tkSrc)
    
    
    
    
    
    
    
    const STUB = new RegExp("\\bSTUBBED\\b")
    const blurbOf = t => { const m = new RegExp(t + "\\s*:\\s*\\{[^}]*blurb:\\s*'([^']*)'").exec(tkSrc); return m ? m[1] : '' }
    if (live.size) for (const t of carded) if (!live.has(t) && !STUB.test(blurbOf(t)))
      say.push(`TOOLKITS.${t}: a TAUGHT PHANTOM — catalogued with a card but no bean answers to it. toolLines() prints its blurb to every bot holding that card, so bots are told they have it. Build it, or cut the entry.`)
  } catch (_) {}

  
  
  
  
  for (const b of bars) if (!data[b]) say.push(`AGENT_BARS.${b}: an EMPTY CHAIR — a bar spec for a bot with no data. Cut it, or give the bot a folder.`)

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const KLASS = new Set(['read', 'write', 'sharp', 'stage'])
  for (const [id, k] of Object.entries(beanKlass)) if (!KLASS.has(k))
    say.push(`makeTool "${id}": klass '${k}' is not one of read | write | sharp | stage — it registers, and then the gate classifies this bean by guessing from its name. Fix the spelling.`)

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const GENERATED = new Set(['engine.js', 'agents.gen.js', 'templates.gen.js'])
  
  
  
  
  
  
  
  
  
  
  
  
  
  ;['monaco.js', 'dashboards.js'].forEach(f => GENERATED.add(f))
  const skip = f => GENERATED.has(f) || f.endsWith('.test.js') || /(^|-)selftest\.js$/.test(f)
  const allReal = f => { let out = ''
    try { for (const d of fs.readdirSync(f)) { const q = path.join(f, d)
      if (fs.statSync(q).isDirectory()) { for (const g of fs.readdirSync(q)) { const r = path.join(q, g)
        if (g === 'parts' && fs.statSync(r).isDirectory()) { for (const h of fs.readdirSync(r)) if (h.endsWith('.js') && !skip(h)) out += slurp(path.join(r, h)) }   
        else if (g.endsWith('.js') && !skip(g)) out += slurp(r) } }
      else if (d.endsWith('.js') && !skip(d)) out += slurp(q) } } catch (_) {}
    return out }
  const codeOnly = (allReal(SHELL) + allReal(path.join(AGENTS, '..', 'cards'))).split('\n')
    .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))          
    .filter(l => !/\b(agents|cards|order)\s*:\s*\[/.test(l))  
    
    
    
    
    
    .filter(l => !/not-a-bot/.test(l))
    .join('\n')
  for (const id of Object.keys(data)) {
    const q = id.replace(/[-]/g, '\\$&')
    const hits = (codeOnly.match(new RegExp(`(?:[=!]==\\s*'${q}'|'${q}'\\s*[=!]==|includes\\('${q}'\\)|indexOf\\('${q}'\\)|\\[\\s*'${q}'|,\\s*'${q}'\\s*[,\\]])`, 'g')) || []).length
    if (hits) say.push(`${id}: LEAK — its id is used ${hits}× as a comparison or list-membership in shared code. A capability or a behaviour belongs in the bot's record, not in chrome every bot shares.`)
  }
  if (!cards.size) console.log('  · card check skipped — no CARD_BUILDERS in the boot report (launch the app once, then re-run)')
  if (live.size < 2) console.log('  · tool-name check skipped — no TOOL_IDS in the boot report (launch the app once, then re-run)')
  if (!say.length) { console.log('  ✓ four organs check out on every agent (registry · bar · cards · tools)'); return }
  console.log('  ── builder check ' + '─'.repeat(52))
  for (const line of say) console.log('  ' + (/harmless/.test(line) ? '·' : '⚠') + ' ' + line)
}











const ABSORB = `
// ── the forged seat: runtime-hired bots (toto_custom_agents) join AGENT_DATA here. folder wins. ──
;(function () {
  try {
    var custom = JSON.parse(localStorage.getItem('toto_custom_agents') || '[]')
    for (var i = 0; i < custom.length; i++) {
      var a = custom[i]
      if (!a || !a.id || window.AGENT_DATA[a.id]) continue      // a folder bot is never overwritten
      window.AGENT_DATA[a.id] = {
        id: a.id, name: a.label || a.id, forged: true,
        icon: a.icon || { emoji: '\\u{1F9E9}' },
        nav: Array.isArray(a.nav) ? a.nav : [],
        also: a.also || [],
        tools: Array.isArray(a.tools) ? a.tools : [],
        role: Array.isArray(a.role) ? a.role : (a.role ? [a.role] : []),
        pronouns: a.pronouns || 'they/them',
        persona: a.persona || '',                                 // toto_bot_<id>_persona overrides this
        backstory: a.backstory || '',
        baked: a.baked || null
      }
    }
  } catch (_) {}
})()
`

function build() {
  const roster = readJSON(path.join(AGENTS, 'agents.json')).agents || []
  
  
  
  
  
  
  if (!roster.length) { console.error('✗ REFUSED — agents/agents.json gave 0 agents (missing, empty, or malformed JSON). shell/agents.gen.js was NOT touched. Fix the roster and re-run.'); process.exit(1) }
  const data = {}
  for (const id of roster) {
    const dir = path.join(AGENTS, id)
    const identity  = stripDoc(readJSON(path.join(dir, id + '.json')))
    const injection = stripDoc(readJSON(path.join(dir, 'injection.json')))
    data[id] = { ...identity, ...injection }   
    
    
    
    
    
    
    data[id].seed_past = pastSums(id, data[id])
  }
  const banner =
    '// agents.gen.js — GENERATED by agents/build.js. DO NOT EDIT BY HAND.\n' +
    '// source of truth = agents/<id>/<id>.json + agents/<id>/injection.json\n' +
    '// re-run `node agents/build.js` to refresh after editing any agent folder.\n'
  const roles = stripDoc(readJSON(path.join(AGENTS, 'roles.json')))   
  fs.writeFileSync(path.join(SHELL, 'agents.gen.js'), banner + 'window.AGENT_DATA = ' + JSON.stringify(data, null, 2) + '\n'
    + 'window.ROLE_SHEETS = ' + JSON.stringify(roles, null, 2) + '\n' + ABSORB)
  try { lint(data) } catch (e) { console.log('  ⚠ lint stumbled: ' + e.message) }   
  return roster
}

const roster = build()
console.log('✓ synced ' + roster.length + ' agents (' + roster.join(' · ') + ') → shell/agents.gen.js')






try { require('./where-to-look.js') } catch (err) { console.log('  ⚠ where-to-look: ' + err.message) }



try { require('./card-manifest.js').report() } catch (err) { console.log('  ⚠ card-manifest: ' + err.message) }



try { const L = require('../../law.js').check(); console.log(L.off.length ? '✗ the law: ' + L.off.length + ' off — node ~/Documents/mywei/0zweb/law.js\n' + L.off.map(o => '    ' + o).join('\n') : '✓ the law: ' + L.read.length + ' line(s) read law.js, no hand-typed copy left') } catch (err) { console.log('  ⚠ the law: ' + err.message) }

if (process.argv.includes('--watch')) {
  console.log('⌚ watching agents/ — edit a folder file, the bundle resyncs on its own. ctrl-c to stop.')
  let timer = null
  fs.watch(AGENTS, { recursive: true }, (_evt, file) => {
    if (!file || !file.endsWith('.json')) return          
    clearTimeout(timer)
    timer = setTimeout(() => {
      try { build(); console.log('  ↻ ' + new Date().toLocaleTimeString() + '  resynced (' + file + ')') }
      catch (err) { console.log('  ⚠ ' + err.message) }
    }, 120)
  })
}
