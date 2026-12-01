#!/usr/bin/env node
















const fs = require('fs'), path = require('path'), os = require('os')
const args = process.argv.slice(2), MISSES = args.includes('--misses'), where = args.filter(a => !a.startsWith('--'))[0]
function portDirs () {
  const root = path.join(os.homedir(), 'totoII'), out = []
  const add = d => { try { if (fs.statSync(d).isDirectory()) out.push(d) } catch (_) {} }
  add(path.join(root, 'sandbox', 'port'))
  try { fs.readdirSync(root).forEach(n => add(path.join(root, n, 'sandbox', 'port'))) } catch (_) {}
  return out
}
function filesOf (w) {
  if (!w) return [].concat(...portDirs().map(filesOf))
  let st; try { st = fs.statSync(w) } catch (_) { return [] }
  if (st.isFile()) return [w]
  return fs.readdirSync(w).filter(n => /^outcomes-.*\.jsonl$/.test(n)).sort().map(n => path.join(w, n))
}
const files = filesOf(where)
if (!files.length) { console.log('no outcomes-*.jsonl found' + (where ? ' in ' + where : ' under ~/totoII') + ' — the log starts with the first turn after this build.'); process.exit(0) }
const by = {}, misses = []; let bad = 0, rows = 0
const cell = (day, bot) => (by[day + ' ' + bot] = by[day + ' ' + bot] || { day, bot, turns: 0, tool: 0, calls: 0, shots: 0, dead: 0, kicks: 0, bounces: 0, picks: 0, asked: 0, agains: 0, errors: 0, models: {}, u: { n: 0, input: 0, cached: 0, written: 0, output: 0 } })
const toolTurn = {}   
const grades = {}     
files.forEach(f => {
  fs.readFileSync(f, 'utf8').split('\n').forEach(l => {
    if (!l.trim()) return
    let r; try { r = JSON.parse(l) } catch (_) { bad++; return }
    rows++
    const c = cell(String(r.at || '').slice(0, 10), r.bot || '?'), t = String(r.text || '')
    if (r.kind === 'turn') c.turns++
    else if (r.kind === 'sys') {}
    else if (r.kind === 'fire') { c.shots++; if (r.turn && !toolTurn[r.turn]) { toolTurn[r.turn] = 1; c.tool++ } if (r.dead) { c.dead++; misses.push([r.at, r.bot, 'dead', r.tool, String(r.reply || '').split('\n')[0].slice(0, 140)]) } }
    else if (r.kind === 'note') {
      if (/^⚽/.test(t)) c.kicks++                                    
      else if (/^🎯/.test(t)) c.picks++                         
      else if (/^↩|^⚠ cli:/.test(t)) { c.bounces++; misses.push([r.at, r.bot, 'bounce', '', t.slice(0, 140)]) }   
      else if (/^🟢/.test(t)) c.asked++                         
    }
    else if (r.kind === 'end') { if (r.struck) c.agains++; if (r.error) c.errors++ }
    else if (r.kind === 'grade') { grades[c.day] = grades[c.day] || { landed: 0, edited: 0, copied: 0, replaced: 0 }; if (grades[c.day][r.verdict] != null) grades[c.day][r.verdict]++ }   
    
    
    
    
    else if (r.kind === 'draft' || r.kind === 'tool_error' || r.kind === 'menu' || r.kind === 'legend') {}
    else { c.calls++; if (r.model) c.models[r.model] = (c.models[r.model] || 0) + 1   
      if (r.usage && typeof r.usage === 'object') { c.u.n++; ['input', 'cached', 'written', 'output'].forEach(k => { c.u[k] += Number(r.usage[k]) || 0 }) } }
  })
})
const list = Object.values(by).filter(c => c.turns || c.calls || c.shots).sort((a, b) => (a.day + a.bot).localeCompare(b.day + b.bot))
const pad = (s, n) => String(s).padEnd(n)
console.log(pad('day', 11) + pad('bot', 14) + 'turns  tool  calls  shots  dead  kicks  picks  bounces  asked  agains  errors  models')
list.forEach(c => console.log(pad(c.day, 11) + pad(c.bot, 14) + [c.turns, c.tool, c.calls, c.shots, c.dead, c.kicks, c.picks, c.bounces, c.asked, c.agains, c.errors].map((v, i) => pad(v, [7, 6, 7, 7, 6, 7, 7, 9, 7, 8, 8][i])).join('') + Object.keys(c.models).map(m => m + '×' + c.models[m]).join(' ')))
const withU = list.filter(c => c.u.n)
if (withU.length) {
  console.log('\nTOKENS, the provider\'s own count (only the calls that carried one)')
  console.log(pad('day', 11) + pad('bot', 14) + 'counted  input    cached   written  output   from the cache')
  withU.forEach(c => { const all = c.u.input + c.u.cached + c.u.written; console.log(pad(c.day, 11) + pad(c.bot, 14) + [c.u.n, c.u.input, c.u.cached, c.u.written, c.u.output].map((v, i) => pad(v, [9, 9, 9, 9, 9][i])).join('') + (all ? Math.round(100 * c.u.cached / all) + '%' : '-')) })
}
const gd = Object.keys(grades).sort()
if (gd.length) {
  console.log('\nDRAFTS IN THE BOX, by what he did with them')
  console.log(pad('day', 11) + 'landed   edited   copied   replaced   landed untouched')
  gd.forEach(d => { const g = grades[d], pressed = g.landed + g.edited; console.log(pad(d, 11) + [g.landed, g.edited, g.copied, g.replaced].map(v => pad(v, 9)).join('') + '  ' + (pressed ? Math.round(100 * g.landed / pressed) + '% of ' + pressed + ' pressed' : '-')) })
}
console.log('\n' + rows + ' rows in ' + files.length + ' file(s)' + (bad ? ' · ' + bad + ' line(s) did not parse' : ''))
if (MISSES) { console.log('\nMISSES'); misses.forEach(m => console.log(m.join(' · '))) }
