
















;(function () {
  const JOBS = 'pile/jobs'
  const slugOf = s => String(s || '').trim().replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'job'

  
  
  
  function nounsOf(brief) {
    const t = String(brief || '').replace(/\r/g, ''), uniq = a => [...new Set(a.filter(Boolean))]
    const files = uniq([...t.matchAll(/\b([A-Za-z_][\w-]*\.(?:java|html|css|js|py|txt|csv))\b/g)].map(m => m[1]))
    const classes = uniq(files.filter(f => /\.java$/.test(f)).map(f => f.replace(/\.java$/, '')).concat([...t.matchAll(/\b(?:class|interface|enum|record)\s+(?:named\s+)?([A-Z]\w*)/g)].map(m => m[1])))
    const pkg = ((/\bpackage\s+(?:named\s+)?([a-z][\w.]*)\s*;?/.exec(t) || [])[1] || '').replace(/\.+$/, '')
    const project = (/\bproject\s+named\s+([A-Za-z_][\w-]*)/i.exec(t) || [])[1] || ''
    const fields = []; for (const m of t.matchAll(/\b(private|protected|public)\s+(?:static\s+)?(?:final\s+)?([A-Za-z_][\w<>\[\], ]*?)\s+([a-z_]\w*)\s*;/g)) if (!fields.some(f => f.name === m[3])) fields.push({ access: m[1], type: m[2].trim(), name: m[3] })
    const methods = []; for (const m of t.matchAll(/\b(?:public|private|protected)\s+(?:static\s+)?(?:abstract\s+)?(?:final\s+)?([A-Za-z_][\w<>\[\]]*)\s+([a-z_]\w*)\s*\(([^)]*)\)/g)) if (!methods.some(x => x.name === m[2])) methods.push({ ret: m[1], name: m[2], params: m[3].trim() })
    let output = []
    const L = t.split('\n'), at = L.findIndex(l => /expected/i.test(l) && /output/i.test(l))
    if (at > -1) for (let i = at + 1; i < L.length; i++) {
      const l = L[i]; if (/^\s*\d+\.\s+\S/.test(l) || /^#+\s/.test(l) || /minor differences|should display:?\s*$/i.test(l)) { if (/should display:?\s*$/i.test(l)) continue; break }
      if (l.trim()) output.push(l.trim())
    }
    return { classes, files, package: pkg, project, fields, methods, output }
  }
  function nounsText(n) {
    const sec = (h, a) => a.length ? '## ' + h + '\n' + a.map(x => '- ' + x).join('\n') + '\n' : ''
    return '# NOUNS — the exact strings in BRIEF.md, pulled by code (shell/pile-jobs.js nounsOf). Not a summary: every line is in the brief.\n\n'
      + (n.project ? '## project\n- ' + n.project + '\n' : '') + (n.package ? '## package\n- ' + n.package + '\n' : '')
      + sec('classes', n.classes) + sec('files', n.files)
      + sec('fields', n.fields.map(f => f.access + ' ' + f.type + ' ' + f.name + ';'))
      + sec('methods', n.methods.map(m => m.ret + ' ' + m.name + '(' + m.params + ')'))
      + (n.output.length ? '## expected output\n```\n' + n.output.join('\n') + '\n```\n' : '')
  }

  
  const lev = (a, b) => { a = a.toLowerCase(); b = b.toLowerCase(); const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length] }
  function checkDrift(code, n) {
    const out = [], src = String(code || '').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, ''), N = n || {}
    const bf = N.fields || [], bm = N.methods || [], bc = N.classes || []
    const cls = (/\b(?:class|interface|enum|record)\s+([A-Z]\w*)/.exec(src) || [])[1] || ''
    if (cls && bc.length && bc.indexOf(cls) < 0) { const near = bc.find(c => lev(c, cls) <= 2); out.push(near ? 'class `' + cls + '`: the brief names `' + near + '`' : 'class `' + cls + '` is not one the brief names (' + bc.join(', ') + ')') }
    const df = []; for (const m of src.matchAll(/\b(private|protected|public)\s+(?:static\s+)?(?:final\s+)?([A-Za-z_][\w<>\[\], ]*?)\s+([a-z_]\w*)\s*(?:=[^;]*)?;/g)) df.push({ type: m[2].trim(), name: m[3] })
    for (const f of df) {
      const same = bf.find(b => b.name === f.name)
      if (same && same.type !== f.type) out.push('`' + f.type + ' ' + f.name + '`: the brief says `' + same.type + ' ' + same.name + '`')
      else if (!same && bf.length && cls && bc.indexOf(cls) > -1) { const near = bf.find(b => lev(b.name, f.name) <= 2) || bf.find(b => b.type === f.type && df.every(x => x.name !== b.name))
        out.push('field `' + f.type + ' ' + f.name + '` is not in the brief' + (near ? ': it names `' + near.access + ' ' + near.type + ' ' + near.name + ';`' : ' (its fields: ' + bf.map(b => b.name).join(', ') + ')')) }
    }
    for (const m of src.matchAll(/\b(?:public|protected)\s+(?:static\s+)?(?:abstract\s+)?(?:final\s+)?([A-Za-z_][\w<>\[\]]*)\s+([a-z_]\w*)\s*\(/g)) {
      const nm = m[2]; if (!bm.length || bm.some(b => b.name === nm) || bf.some(f => 'get' + f.name.toLowerCase() === nm.toLowerCase() || 'set' + f.name.toLowerCase() === nm.toLowerCase()) || nm === 'main' || nm === 'toString' || nm === 'equals' || nm === 'hashCode') continue
      const near = bm.find(b => lev(b.name, nm) <= 2); if (near) out.push('method `' + nm + '`: the brief names `' + near.name + '(' + near.params + ')`')
    }
    return out
  }

  
  
  
  
  const DECIDE = /\b(keep|cut|use|instead|rename|prefer|always|never|go with|switch|swap|make it|leave it|drop|remove|no more|pick|i want|should be|rather|i like|i don'?t like|from now on|going forward|every time|own line)\b/i
  
  function hisWords(msg) { return String(msg || '').replace(/\n*\(the desk[’']s [\s\S]*$/i, '').trim() }
  function isDecision(msg) { const w = hisWords(msg); return !!w && w.length <= 600 && (w.match(/[{};]/g) || []).length < 4 && DECIDE.test(w) && !/^\s*(what|why|how|where|when|who|is|are|can|could|do|does)\b[^.!]*\?\s*$/i.test(w) }
  function projectOf(msg) { return (/looking at `([^/`]+)\//.exec(String(msg || '')) || [])[1] || '' }
  function decisionLine(msg, at, bot) { const d = new Date(at || Date.now()), p = n => String(n).padStart(2, '0'); return '- ' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ' · to ' + (bot || '?') + ' · ' + hisWords(msg).replace(/\n+/g, ' ⏎ ') }

  const API = { JOBS, slugOf, nounsOf, nounsText, checkDrift, isDecision, hisWords, projectOf, decisionLine, lev }

  
  if (typeof window !== 'undefined') {
    const SB = () => window.SANDBOX || (window.SANDBOX = {})
    const read = f => { const e = SB()[f]; return e && typeof e.data === 'string' ? e.data : null }
    const put = (f, text, kind) => { SB()[f] = { kind: kind || 'doc', ext: f.split('.').pop(), mime: '', data: text } }
    function jobs() { return Object.keys(SB()).filter(k => /^pile\/jobs\/[^/]+\/JOB\.json$/.test(k)).map(k => { try { return Object.assign({ dir: k.replace(/\/JOB\.json$/, '') }, JSON.parse(read(k))) } catch (_) { return null } }).filter(Boolean) }
    function forProject(project) { return project ? jobs().filter(j => j.project === project).sort((a, b) => String(b.created).localeCompare(String(a.created)))[0] || null : null }
    function forFile(file) { return forProject(String(file || '').split('/')[0]) }
    function make(name, brief, project, source) {   
      const slug = slugOf(name), dir = JOBS + '/' + slug, n = nounsOf(brief)
      let bf = dir + '/BRIEF.md', k = 2
      while (read(bf) != null && read(bf) !== brief) bf = dir + '/BRIEF-' + (k++) + '.md'
      if (read(bf) == null) put(bf, brief)
      if (read(dir + '/JOB.json') == null) put(dir + '/JOB.json', JSON.stringify({ slug, project: project || n.project || '', created: new Date().toISOString(), source: source || 'pasted' }, null, 2) + '\n', 'code')
      put(dir + '/NOUNS.json', JSON.stringify(n, null, 2) + '\n', 'code'); put(dir + '/NOUNS.txt', nounsText(n))
      if (read(dir + '/DECISIONS.md') == null) put(dir + '/DECISIONS.md', '# DECISIONS — their choices after the brief, in their words, newest last (shell/pile-jobs.js). Append only.\n\n')
      return { dir, brief: bf, nouns: n }
    }
    function nouns(job) { try { return JSON.parse(read(job.dir + '/NOUNS.json') || 'null') } catch (_) { return null } }
    function decide(bot, msg) {   
      if (!isDecision(msg)) return null
      const job = forProject(projectOf(msg)); if (!job) return null
      const f = job.dir + '/DECISIONS.md', line = decisionLine(msg, Date.now(), bot), cur = read(f) || ''
      if (cur.indexOf(hisWords(msg).replace(/\n+/g, ' ⏎ ')) > -1) return null   
      put(f, cur + line + '\n'); return line
    }
    function drift(file, code) { const job = forFile(file), n = job && nouns(job); return n ? checkDrift(code, n) : [] }
    window.OZ_JOBS = Object.assign({}, API, { jobs, forProject, forFile, make, nouns, decide, drift })
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = API
})()
