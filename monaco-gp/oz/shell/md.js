






;(function () {
  function mdToHtml(md) {
    const e = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const inline = s => e(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/__([^_]+)__/g, '<b>$1</b>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>').replace(/(^|[^_])_([^_\n]+)_/g, '$1<i>$2</i>')
    const out = []; let para = [], list = null, table = null
    const flushP = () => { if (para.length) { out.push('<p>' + para.map(inline).join('<br>') + '</p>'); para = [] } }
    const flushL = () => { if (list) { out.push(`<${list.tag}>` + list.items.map(x => '<li>' + inline(x) + '</li>').join('') + `</${list.tag}>`); list = null } }
    
    
    const flushT = () => { if (table) { const [h, ...rows] = table; out.push('<table><tr>' + h.map(c => '<th>' + inline(c) + '</th>').join('') + '</tr>' +
      rows.map(r => '<tr>' + r.map(c => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</table>'); table = null } }
    const cells = ln => ln.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim())
    
    
    
    
    let fence = null
    const flushF = () => { if (fence) { out.push('<pre><code' + (fence.lang ? ' data-lang="' + e(fence.lang) + '"' : '') + '>' + e(fence.lines.join('\n')) + '</code></pre>'); fence = null } }
    
    
    
    
    
    for (const raw of stripComments(md).split('\n')) {
      const ln = raw.replace(/\s+$/, '')
      let m
      if (fence) { if (/^\s*```\s*$/.test(ln)) flushF(); else fence.lines.push(ln); continue }
      if ((m = /^\s*```\s*([\w+#.-]*)\s*$/.exec(ln))) { flushP(); flushL(); flushT(); fence = { lang: m[1], lines: [] }; continue }
      if (/^\s*\|.*\|\s*$/.test(ln)) { flushP(); flushL(); if (/^\s*\|\s*:?-{2,}/.test(ln)) continue; (table = table || []).push(cells(ln)); continue }
      flushT()
      if (!ln.trim()) { flushP(); flushL(); continue }
      if ((m = /^(#{1,3})\s+(.*)$/.exec(ln))) { flushP(); flushL(); out.push(`<h${m[1].length}>` + inline(m[2]) + `</h${m[1].length}>`); continue }
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(ln.trim())) { flushP(); flushL(); out.push('<hr>'); continue }
      if ((m = /^\s*[-*+]\s+(.*)$/.exec(ln))) { flushP(); if (!list || list.tag !== 'ul') { flushL(); list = { tag: 'ul', items: [] } } list.items.push(m[1]); continue }
      if ((m = /^\s*\d+[.)]\s+(.*)$/.exec(ln))) { flushP(); if (!list || list.tag !== 'ol') { flushL(); list = { tag: 'ol', items: [] } } list.items.push(m[1]); continue }
      if ((m = /^>\s?(.*)$/.exec(ln))) { flushP(); flushL(); out.push('<blockquote><p>' + inline(m[1]) + '</p></blockquote>'); continue }
      flushL(); para.push(ln)
    }
    flushP(); flushL(); flushT(); flushF()   
    return out.join('') || '<p></p>'
  }
  
  
  function stripComments(md) {
    const out = []; let fence = false, inC = false
    for (const raw of String(md == null ? '' : md).replace(/\r/g, '').split('\n')) {
      if (!inC && /^\s*```/.test(raw)) { fence = !fence; out.push(raw); continue }
      if (fence) { out.push(raw); continue }
      let ln = raw, res = ''
      while (ln.length) {
        if (inC) { const k = ln.indexOf('-->'); if (k < 0) break; ln = ln.slice(k + 3); inC = false }
        else { const k = ln.indexOf('<!--'); if (k < 0) { res += ln; break } res += ln.slice(0, k); ln = ln.slice(k + 4); inC = true }
      }
      out.push(res)
    }
    return out.join('\n')
  }
  window.ozMdStrip = stripComments
  window.ozMdToHtml = mdToHtml
})()
