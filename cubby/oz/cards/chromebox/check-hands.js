#!/usr/bin/env node









const fs = require('fs'), path = require('path')
const src = fs.readFileSync(path.join(__dirname, 'chromebox.js'), 'utf8')   
let bad = 0
for (const name of ['HANDS_HOOK']) {   
  const m = new RegExp('const ' + name + ' = (`[\\s\\S]*?`)\\n').exec(src)
  if (!m) { console.log('  check-hands: no ' + name + ' in chromebox.js (renamed? update this check)'); bad++; continue }
  let html; try { html = new Function('return ' + m[1])() } catch (e) { console.log('  ✗ ' + name + ' is not a valid template literal: ' + e.message); bad++; continue }
  const js = html.replace(/^[\s\S]*?<script>/, '').replace(/<\/script>[\s\S]*$/, '')
  try { new Function(js); console.log('  ✓ ' + name + ' parses (' + js.length + ' chars)') } catch (e) { console.log('  ✗ ' + name + ': ' + e.message); bad++ }
}
process.exit(bad ? 1 : 0)
