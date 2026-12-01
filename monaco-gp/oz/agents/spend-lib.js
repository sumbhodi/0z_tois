





const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm')
const OZ = path.join(__dirname, '..'), home = os.homedir(), tilde = p => String(p).replace(/^~(?=\/|$)/, home)
let M = null
function meter() {
  if (M) return M
  const ctx = { window: {}, document: { title: '' }, localStorage: { getItem: () => null, setItem() {} }, fetch: () => Promise.reject(new Error('no fetch here')), console }
  ctx.window.addEventListener = () => {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(OZ, 'shell', 'meter.js'), 'utf8'), ctx)
  return (M = ctx.window.OZ_METER)
}
function prices() { try { return JSON.parse(fs.readFileSync(path.join(OZ, 'prices.json'), 'utf8')) } catch (_) { return { per_mtok: {} } } }
function boxes() {
  const b = new Map([[path.join(home, 'totoII', 'sandbox'), '0z desk']])
  try { for (const a of fs.readdirSync('/Applications').filter(n => /^0z.*\.app$/.test(n))) { try { const j = JSON.parse(fs.readFileSync(path.join('/Applications', a, 'Contents/Resources/oz/app.json'), 'utf8')); if (j.sandbox) b.set(tilde(j.sandbox), j.title || a.replace(/\.app$/, '')) } catch (_) {} } } catch (_) {}
  for (const [p, n] of [...b]) b.set(p + '-seat', n + ' · test seat')
  if (process.env.OZ_SPEND_BOX) b.set(tilde(process.env.OZ_SPEND_BOX), 'extra: ' + process.env.OZ_SPEND_BOX)
  return b
}
function rows() {   
  const byApp = {}, all = []
  for (const [box, name] of boxes()) {
    let files = []; try { files = fs.readdirSync(path.join(box, 'port')).filter(f => /^spend-.*\.jsonl$/.test(f)) } catch (_) { continue }
    for (const f of files) for (const l of fs.readFileSync(path.join(box, 'port', f), 'utf8').split('\n')) { if (!l.trim()) continue; try { const r = JSON.parse(l); (byApp[name] = byApp[name] || []).push(r); all.push(r) } catch (_) {} }
  }
  return { all, byApp }
}
function topupsFile(seat) { return path.join(home, 'totoII', seat ? 'fuel-seat' : 'fuel', 'topups.jsonl') }
function topups(seat) { try { return fs.readFileSync(topupsFile(seat), 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l) } catch (_) { return null } }).filter(Boolean) } catch (_) { return [] } }
function addTopup(seat, provider, amount, note) {
  const p = String(provider || '').trim().toLowerCase(), a = Number(amount)
  if (!/^[a-z][a-z0-9_-]{0,31}$/.test(p)) throw new Error('refused: a top-up needs a provider id, like anthropic')
  if (!isFinite(a) || a === 0 || Math.abs(a) > 100000) throw new Error('refused: a top-up needs an amount in dollars, not zero (a correction can be negative)')
  const line = { ts: new Date().toISOString(), provider: p, amount: Math.round(a * 100) / 100 }
  if (note) line.note = String(note).slice(0, 120)
  fs.mkdirSync(path.dirname(topupsFile(seat)), { recursive: true }); fs.appendFileSync(topupsFile(seat), JSON.stringify(line) + '\n')
  return line
}
function fuel(seat) {   
  const T = prices(), R = rows(), m = meter(), W = m.wallet(R.all, topups(seat), T)
  W.forEach(w => { const t = m.spendTotals(R.all.filter(r => r.provider === w.provider), T); w.day = t.day.cost; w.week = t.week.cost; w.month = t.month.cost })
  const t = m.spendTotals(R.all, T); Object.keys(t).forEach(k => { delete t[k].by_model })
  return { wallets: W, totals: t, prices_as_of: T.as_of || null, topups_file: topupsFile(seat), lines: R.all.length }
}
module.exports = { meter, prices, boxes, rows, topups, topupsFile, addTopup, fuel }
