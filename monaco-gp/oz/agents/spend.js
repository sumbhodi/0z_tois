#!/usr/bin/env node











const L = require('./spend-lib.js'), M = L.meter(), prices = L.prices(), R = L.rows(), all = R.all, byApp = R.byApp
const F = L.fuel(false)
const total = M.spendTotals(all, prices), apps = Object.fromEntries(Object.entries(byApp).map(([n, rows]) => [n, M.spendTotals(rows, prices)]))
if (process.argv.includes('--json')) { console.log(JSON.stringify({ prices_as_of: prices.as_of, total, apps, wallets: F.wallets }, null, 1)); process.exit(0) }
const $ = n => '$' + n.toFixed(2), line = s => `${String(s.calls).padStart(5)} calls · ${$(s.cost).padStart(8)}${s.unpriced ? ' + ' + s.unpriced + ' unpriced' : ''}${s.est ? ' · ' + s.est + ' est' : ''}${s.ceiling ? ' · ' + s.ceiling + ' at the cache ceiling' : ''}`
console.log(`SPEND · prices as of ${prices.as_of} (oz/prices.json) · ${all.length} lines in ${Object.keys(byApp).length} app(s)`)
for (const k of ['day', 'week', 'month']) console.log(`  ${({ day: 'today', week: 'this week', month: 'this month' })[k].padEnd(11)}${line(total[k])}`)
for (const [n, t] of Object.entries(apps)) { console.log(`\n${n}`); for (const k of ['day', 'week', 'month']) console.log(`  ${({ day: 'today', week: 'this week', month: 'this month' })[k].padEnd(11)}${line(t[k])}`) }
const top = Object.entries(total.month.by_model).sort((a, b) => b[1].cost - a[1].cost || b[1].calls - a[1].calls)
if (top.length) { console.log('\nthis month, by model'); for (const [m, v] of top) console.log(`  ${m.padEnd(42)} ${String(v.calls).padStart(5)} calls · ${v.unpriced === v.calls ? 'unpriced' : $(v.cost)}`) }
if (F.wallets.length) { console.log('\n⛽ THE WALLET · loaded − spent = left (left can go negative) · top-ups: ' + F.topups_file); for (const w of F.wallets) console.log(`  ${w.provider.padEnd(12)} loaded ${$(w.loaded).padStart(9)} · spent ${$(w.spent).padStart(9)} · left ${(w.left < 0 ? '−' + $(-w.left) + ' ⚠ below zero' : $(w.left)).padStart(9)}${w.unpriced ? ' · ' + w.unpriced + ' unpriced calls' : ''}`) }
if (!all.length) console.log('\n(no spend lines yet: they start with the first model call after this build loads)')
