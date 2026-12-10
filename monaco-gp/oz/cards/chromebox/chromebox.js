




























;(function () {
  'use strict'
  const core = () => (window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__)) || null
  const box = (act, args) => { const c = core(); return c && c.invoke ? c.invoke('chrome_box', Object.assign({ act }, args || {})) : Promise.reject(new Error('chromebox needs the app')) }
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  
  
  
  
  
  
  const OVERLAYS = '.sg-overlay, [role="dialog"][aria-modal="true"], dialog[open], .mc-tree-menu'
  const WIDTHS = { phone: 390, tablet: 820, desktop: 0 }
  const TAG = { site: 'site', package: 'package', build: 'build', jar: 'jar', url: 'URL', folder: 'folder' }   

  
  
  
  
  
  
  
  
  
  
  
  
  const HANDS_HOOK = `<script>(function(){
var last=null;
function vis(e){var r=e.getBoundingClientRect();return r.width>0&&r.height>0}
function lab(e){if(e.id){var l=document.querySelector('label[for="'+e.id+'"]');if(l)return l.textContent.trim()}var p=e.closest('label');return p?p.textContent.trim():''}
function fields(){return [].slice.call(document.querySelectorAll('input,select,textarea')).filter(function(e){return !/^(hidden|submit|reset|button|image)$/.test(e.type||'')}).map(function(e){
  return {tag:e.tagName.toLowerCase(),type:e.type||'',name:e.name||'',id:e.id||'',label:lab(e).slice(0,40),value:(e.type==='checkbox'||e.type==='radio')?(e.checked?'checked':'')+(e.value?' '+e.value:''):String(e.value).slice(0,60),required:!!e.required}})}
function look(){var t=((document.body&&document.body.innerText)||'').split('\\n').map(function(l){return l.trim()}).filter(Boolean).join('\\n');return {title:document.title,h1:[].map.call(document.querySelectorAll('h1'),function(h){return h.textContent.trim()}),
  links:[].map.call(document.querySelectorAll('a[href]'),function(a){return a.textContent.trim()+' → '+a.getAttribute('href')}).slice(0,40),
  buttons:[].map.call(document.querySelectorAll('button,input[type=submit],input[type=reset],input[type=button]'),function(b){return (b.textContent||b.value||'').trim()}).slice(0,40),
  fields:fields().slice(0,80),forms:[].map.call(document.querySelectorAll('form'),function(f){return (f.getAttribute('method')||'get').toUpperCase()+' '+(f.getAttribute('action')||'(no action)')}),
  images:[].map.call(document.querySelectorAll('img'),function(i){return (i.getAttribute('alt')||'')+' '+(i.naturalWidth?i.naturalWidth+'x'+i.naturalHeight:'NOT LOADED')}).slice(0,30),
  text:t.slice(0,3000),chars:t.length,ids:ids()}}
function find(target){var q=String(target||'').trim();if(!q)return null;var low=q.toLowerCase();
  if(/^css:/i.test(q)){try{return document.querySelector(q.slice(4))}catch(x){return null}}
  var byName=document.querySelector('[name="'+q.replace(/"/g,'')+'"]')||document.getElementById(q);if(byName)return byName;
  var all=[].slice.call(document.querySelectorAll('a,button,input,select,textarea,label,summary,[role=button]'));var c=all.filter(vis).concat(all.filter(function(e){return !vis(e)}));
  var exact=c.filter(function(e){return ((e.textContent||e.value||e.placeholder||'').trim().toLowerCase())===low})[0];if(exact)return exact;
  var lb=c.filter(function(e){return lab(e).toLowerCase()===low})[0];if(lb)return lb;
  return c.filter(function(e){return ((e.textContent||e.value||e.placeholder||'')+' '+lab(e)).toLowerCase().indexOf(low)>=0})[0]||null}
function nm(e){if(!e||!e.tagName)return '';var c=(typeof e.className==='string'&&e.className.trim())?'.'+e.className.trim().split(/ +/).join('.'):'';return e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+c}
function ids(){return [].map.call(document.querySelectorAll('[id]'),nm).slice(0,40)}
function pick(target){var q=String(target||'').trim().replace(/^css:/i,'');if(!q)return null;var e=null;try{e=document.querySelector(q)}catch(x){}if(e)return e;e=find(q);if(e)return e;
  var low=q.toLowerCase(),best=null,bl=1e9;[].forEach.call(document.body.querySelectorAll('*'),function(n){var t=(n.textContent||'').trim().toLowerCase();if(t&&t.indexOf(low)>=0&&t.length<bl){best=n;bl=t.length}});return best}
var KEEP=['display','position','top','right','bottom','left','width','height','margin','padding','float','z-index','overflow','transform','visibility','opacity','color','background-color','font-family','font-size','grid-template-columns'];
function rules(e){var out=[];[].forEach.call(document.styleSheets,function(s){var rs;try{rs=s.cssRules}catch(x){out.push('(a stylesheet from another origin could not be read: '+(s.href||'?')+')');return}
  (function walk(list,media){[].forEach.call(list||[],function(r){if(r.cssRules&&r.media){if(matchMedia(r.media.mediaText).matches)walk(r.cssRules,'@media '+r.media.mediaText);return}
    if(r.selectorText){var hit=false;try{hit=e.matches(r.selectorText)}catch(x){}if(hit)out.push((media?media+' ':'')+r.selectorText+' { '+r.style.cssText+' }  ['+((s.href||'inline <style>').split('/').pop())+']')}})})(rs,'')});return out.slice(0,12)}
function inspect(e){var b=e.getBoundingClientRect(),cs=getComputedStyle(e),st={};KEEP.forEach(function(k){var v=cs.getPropertyValue(k);if(v&&v!=='auto'&&v!=='none'&&v!=='normal'&&v!=='0px'&&v!=='static'&&v!=='visible')st[k]=v});st.position=cs.position;st.display=cs.display;
  var chain=[],p=e.parentElement;while(p&&p!==document.documentElement&&chain.length<6){chain.push(nm(p)+(getComputedStyle(p).position!=='static'?' (position: '+getComputedStyle(p).position+')':''));p=p.parentElement}
  var vw=innerWidth,vh=innerHeight,off=[];if(b.top<0)off.push('top edge '+Math.round(-b.top)+'px above the view');if(b.left<0)off.push('left edge '+Math.round(-b.left)+'px left of the view');if(b.bottom>vh)off.push('bottom edge '+Math.round(b.bottom-vh)+'px below the view');if(b.right>vw)off.push('right edge '+Math.round(b.right-vw)+'px right of the view');
  var anchor='';if(/absolute|fixed/.test(cs.position)){var op=e.offsetParent;anchor=cs.position==='fixed'?'the view (fixed)':(op&&op!==document.body?nm(op):'the PAGE (no positioned ancestor: nothing above it has position relative/absolute/fixed)')}
  return {el:nm(e),text:(e.textContent||'').trim().replace(/\\s+/g,' ').slice(0,120),box:{x:Math.round(b.left),y:Math.round(b.top),w:Math.round(b.width),h:Math.round(b.height)},view:{w:vw,h:vh,dpr:devicePixelRatio,scrollY:Math.round(scrollY)},off:off,styles:st,anchor:anchor,chain:chain,rules:rules(e)}}
function say(e){if(!e)return '';var w=e.tagName==='SELECT'?((e.options[e.selectedIndex]||{}).textContent||''):(/^(radio|checkbox)$/.test(e.type||'')?(lab(e)||e.value):(e.textContent||e.value||''));return e.tagName.toLowerCase()+(e.name?' name='+e.name:'')+(e.id?' #'+e.id:'')+' "'+w.trim().slice(0,40)+'"'}
document.addEventListener('submit',function(ev){ev.preventDefault();var f=ev.target,out=[];try{new FormData(f).forEach(function(v,k){out.push(k+'='+v)})}catch(x){}
  last={method:(f.getAttribute('method')||'get').toUpperCase(),action:f.getAttribute('action')||'',sent:out,valid:f.checkValidity()}},true);
addEventListener('message',function(m){var d=m.data&&m.data.__ozDo;if(!d)return;var id=d.id,r={ok:true};var before=((document.body&&document.body.innerText)||'').length;
  try{
    if(d.op==='look'){r.look=look()}
    else if(d.op==='inspect'){var ie=pick(d.target);if(!ie){r.ok=false;r.err='nothing on the page matches "'+d.target+'"';r.choices=ids().slice(0,30)}else{if(d.scroll)try{ie.scrollIntoView({block:'center',inline:'nearest'})}catch(x){}r.inspect=inspect(ie)}}
    else if(d.op==='click'){var e=find(d.target);if(!e){r.ok=false;r.err='nothing on the page says "'+d.target+'"';r.choices=look().buttons.concat(look().links).slice(0,20)}else{last=null;r.clicked=say(e);e.click();if(e.form&&/^(submit|image)$/i.test(e.type||'')&&!e.form.checkValidity())r.blocked=[].map.call(e.form.querySelectorAll(':invalid'),function(x){return x.name||x.id}).filter(Boolean);
      if(e.tagName==='A'&&e.getAttribute('href'))r.link=e.getAttribute('href')}}
    else if(d.op==='type'){var f=find(d.target);if(!f||!/^(INPUT|SELECT|TEXTAREA)$/.test(f.tagName)){r.ok=false;r.err='no field called "'+d.target+'"';r.choices=fields().map(function(x){return x.name||x.id||x.label}).slice(0,40)}
      else if(f.tagName==='SELECT'){var v=String(d.value),o=[].filter.call(f.options,function(o){return o.value===v||o.textContent.trim().toLowerCase()===v.toLowerCase()})[0];if(!o){r.ok=false;r.err='"'+v+'" is not one of its choices';r.choices=[].map.call(f.options,function(o){return o.textContent.trim()}).slice(0,60)}else{f.value=o.value;f.dispatchEvent(new Event('change',{bubbles:true}));r.set=say(f)+' = '+o.value}}
      else if(f.type==='checkbox'||f.type==='radio'){f.checked=!/^(false|off|no|0|uncheck)$/i.test(String(d.value));f.dispatchEvent(new Event('change',{bubbles:true}));r.set=say(f)+(f.checked?' checked':' unchecked')}
      else{f.value=String(d.value==null?'':d.value);f.dispatchEvent(new Event('input',{bubbles:true}));f.dispatchEvent(new Event('change',{bubbles:true}));r.set=say(f)+' = '+f.value.slice(0,60)}}
    else{r.ok=false;r.err='unknown op '+d.op}
  }catch(x){r.ok=false;r.err=String(x&&x.message||x)}
  setTimeout(function(){var after=((document.body&&document.body.innerText)||'').length;r.chars=[before,after];r.title=document.title;if(last){r.form=last;last=null}
    try{parent.postMessage({__ozDone:{id:id,r:r}},'*')}catch(x){}},250)});
})();</script>`
  
  
  
  
  
  
  
  
  
  try { window.OZ_HANDS_HOOK = HANDS_HOOK } catch (_) {}   
  
  let card = null, pane = null, info = null, gearMenu = null
  let pick = ''            
  let cur = null           
  let width = 'desktop'
  let state = 'never', last = '', raf = 0, dead = false
  let followed = ''        
  let errs = 0
  let lastLines = []      
  let treeDrag = false    
  let openSeq = 0         

  function say (html) { if (info) info.innerHTML = html }
  function activeFile () { try { return window.MC_ACTIVE_FILE ? window.MC_ACTIVE_FILE() : '' } catch (_) { return '' } }

  
  
  const clips = el => { const cs = getComputedStyle(el); return cs.overflowX !== 'visible' || cs.overflowY !== 'visible' }
  const covered = () => Array.from(document.querySelectorAll(OVERLAYS)).some(o => !card.contains(o) && o.getClientRects().length)
  
  const busy = () => !!(document.querySelector('#desk.docking, .docking') || document.body.classList.contains('resizing') || (gearMenu && gearMenu.classList.contains('open')) || treeDrag)
  function whyHidden () {   
    if (!pane || !pane.isConnected) return 'no pane'
    if (card.classList.contains('collapsed')) return 'folded'
    if (covered()) return 'covered: ' + Array.from(document.querySelectorAll(OVERLAYS)).filter(o => !card.contains(o) && o.getClientRects().length).map(o => o.id || o.className || o.tagName).join(' · ')
    if (treeDrag) return 'tree drag'
    if (busy()) return 'busy: ' + (document.querySelector('#desk.docking, .docking') ? 'docking' : document.body.classList.contains('resizing') ? 'resizing' : 'gear menu')
    return ''
  }
  function rect () {
    if (!pane || !pane.isConnected || card.classList.contains('collapsed') || covered() || busy() || !cur || !cur.url) return null
    const r = pane.getBoundingClientRect()
    let L = r.left, T = r.top, R = r.right, B = r.bottom
    const want = WIDTHS[width]; if (want && R - L > want) { const mid = (L + R) / 2; L = mid - want / 2; R = mid + want / 2 }
    L = Math.max(L, 0); T = Math.max(T, 0); R = Math.min(R, window.innerWidth); B = Math.min(B, window.innerHeight)
    for (let a = pane.parentElement; a && a !== document.body; a = a.parentElement) {
      if (!clips(a)) continue
      const q = a.getBoundingClientRect(); L = Math.max(L, q.left); T = Math.max(T, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom)
    }
    document.querySelectorAll('.agent-bar, .card').forEach(o => {
      if (o === card || card.contains(o) || o.contains(card) || !o.getClientRects().length) return
      const q = o.getBoundingClientRect()
      if (q.right <= L || q.left >= R || q.bottom <= T || q.top >= B) return
      const cut = { right: R - Math.max(L, q.left), left: Math.min(R, q.right) - L, bottom: B - Math.max(T, q.top), top: Math.min(B, q.bottom) - T }
      const side = Object.keys(cut).filter(k => (k === 'right' ? q.left > L : k === 'left' ? q.right < R : k === 'bottom' ? q.top > T : q.bottom < B)).sort((x, y) => cut[x] - cut[y])[0]
      if (side === 'right') R = Math.max(L, q.left); else if (side === 'left') L = Math.min(R, q.right)
      else if (side === 'bottom') B = Math.max(T, q.top); else if (side === 'top') T = Math.min(B, q.bottom)
      else R = L
    })
    if (R - L < 4 || B - T < 4) return null
    return { x: Math.round(L), y: Math.round(T), w: Math.floor(R - L), h: Math.floor(B - T) }
  }
  let wantUrl = ''   
  function send () {
    raf = 0; if (dead) return
    if (!card.isConnected) { if (state === 'shown') box('hide').catch(() => {}); state = 'hidden'; return }
    const r = rect(), key = r ? [r.x, r.y, r.w, r.h].join(',') + '|' + wantUrl : 'hide'
    if (key === last) return; last = key
    if (!r) { if (state === 'shown') { state = 'hidden'; box('hide').catch(() => {}) } return }
    if (state === 'shown' && !wantUrl) return box('place', r).catch(() => {})
    const url = wantUrl; wantUrl = ''; state = 'shown'
    box('show', Object.assign(url ? { url } : {}, r)).then(seen).catch(e => {   
      if (/nothing to show yet/.test(String(e && e.message || e)) && cur && cur.url) { wantUrl = cur.url; last = ''; kick() } else say('✗ ' + esc((e && e.message) || e))
    })
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(send) }
  function load (url) { wantUrl = url; last = ''; kick() }

  
  function seen (o) {
    if (!o || !card) return o
    const b = n => card.querySelector('[data-cb="' + n + '"]')
    const rl = b('reload'); if (rl) { rl.textContent = o.loading ? '✕' : '↻'; rl.setAttribute('aria-label', o.loading ? 'stop loading the page' : 'reload the page'); rl.title = o.loading ? 'stop loading' : 'reload (never a cached copy)' }
    return o
  }
  async function pollLog () {
    if (!card || !card.isConnected || !cur || !cur.url) return
    try {
      const L = await box('log'), n = (L.lines || []).length
      lastLines = L.lines || []   
      if (n !== errs) { errs = n; const bug = card.querySelector('[data-cb="bugs"]'); if (bug) { bug.dataset.n = String(n); bug.classList.toggle('has', n > 0); bug.setAttribute('aria-label', n ? 'send the page\'s ' + n + ' error' + (n > 1 ? 's' : '') + ' to Squiggy, as text' : 'the page has said no errors') } paintErrs(L.lines || []) }
    } catch (_) {}
    if (cur && cur.kind === 'package' && cur.running) pollRun()
  }
  function paintErrs (lines) {
    const list = card && card.querySelector('.cb-err-list'); if (!list) return
    list.innerHTML = lines.length ? lines.slice(-12).map(l => `<div class="cb-err ${esc(l.kind)}">${l.kind === 'failed' ? '⛔' : l.kind === 'warning' ? '⚠' : '✗'} ${esc(l.text)}${l.at ? ' <span class="cb-at">' + esc(l.at) + '</span>' : ''}</div>`).join('') : '<div class="cb-ok">no errors ✓</div>'
  }

  
  
  
  
  
  async function fillChooser () {
    const sel = card && card.querySelector('.cb-choose'); if (!sel) return
    let list = []; try { list = await box('projects') } catch (e) { say('✗ ' + esc((e && e.message) || e)); return }
    let top = []; try { top = ((await box('list', { from: '' })).entries || []).filter(x => x.dir && x.linked) } catch (_) {}
    const keep = pick
    const groups = {}; list.forEach(p => { (groups[p.kind] = groups[p.kind] || []).push(p) })
    sel.innerHTML = '<option value="">📄 follow my open file</option>' +
      (keep.startsWith('f:') ? `<option value="${esc(keep)}">📌 ${esc(keep.slice(2))}</option>` : '') +
      ['site', 'package', 'build', 'jar'].filter(k => groups[k]).map(k => `<optgroup label="${TAG[k]}">` + groups[k].map(p => `<option value="p:${esc(p.root)}">${p.linked ? '🔗 ' : ''}${esc(p.root)} · ${TAG[k]}</option>`).join('') + '</optgroup>').join('') +
      (top.length ? '<optgroup label="linked into the sandbox: look inside">' + top.map(x => `<option value="b:${esc(x.path)}">🔗 ${esc(x.name)} · browse</option>`).join('') + '</optgroup>' : '') +
      '<option value="b:">📁 browse the sandbox…</option>' +
      (keep.startsWith('u:') ? `<option value="${esc(keep)}">🌐 ${esc(keep.slice(2))} · URL</option>` : '') +
      '<option value="u:">🌐 a web address…</option>'
    sel.value = [...sel.options].some(o => o.value === keep) ? keep : ''
  }
  async function choose (v) {
    if (v.startsWith('b:')) { browse(v.slice(2)); return }   
    if (v.startsWith('f:')) return openPath(v.slice(2))
    pick = v
    if (v === 'u:') { askUrl(); return }
    if (v.startsWith('u:')) return open({ kind: 'url', root: '', url: v.slice(2) })
    if (v.startsWith('p:')) { let p = null; try { p = (await box('projects')).find(x => x.root === v.slice(2)) } catch (_) {} return p ? open(p) : say('✗ ' + esc(v.slice(2)) + ' is not in the sandbox any more') }
    followed = ''; follow()
  }
  function askUrl () {   
    say('<label class="cb-url-l">🌐 address <input class="cb-url" type="url" spellcheck="false" autocomplete="off" placeholder="http://localhost:5173/" aria-label="a web address to show in the box"></label>')
    const i = info.querySelector('.cb-url'); i.focus()
    i.addEventListener('keydown', e => {
      if (e.key === 'Escape') { pick = ''; fillChooser(); follow(); return }
      if (e.key !== 'Enter') return
      let u = i.value.trim(); if (!u) return
      if (!/^https?:\/\//i.test(u)) u = (/^(localhost|127\.|\[::1\])/.test(u) ? 'http://' : 'https://') + u
      pick = 'u:' + u; fillChooser(); open({ kind: 'url', root: '', url: u })
    })
  }
  async function follow () {
    if (pick) return
    const f = activeFile()
    if (!f) { if (!cur) say('📄 open a file in Monaco, or pick a project from the chooser'); return }
    if (f === followed) return
    followed = f
    let p = null; try { p = await box('find', { from: f }) } catch (_) {}
    if (!p) { say('📄 <b>' + esc(f) + '</b> is not inside a project (no index.html · package.json · dist/ · .jar above it): pick one from the chooser'); return }
    if (cur && cur.root === p.root && cur.url) return   
    open(p)
  }
  async function open (p) {
    cur = Object.assign({}, p); errs = -1
    paintRun()
    if (p.kind === 'url') { cur.url = p.url; status(); load(p.url); return }
    if (p.kind === 'jar') { cur.url = ''; hideView(); status(); return }
    if (p.kind === 'package') {
      let r = null; try { r = await box('runlog', { root: p.root }) } catch (_) {}
      if (r && r.running) { cur.running = true; cur.port = r.port }
      if (cur.port) { cur.url = 'http://127.0.0.1:' + cur.port + '/'; load(cur.url) } else { cur.url = ''; hideView() }
      status(); return
    }
    try { const s = await box('serve', { root: p.root }); cur.url = s.url; cur.port = s.port } catch (e) { say('✗ ' + esc((e && e.message) || e)); return }
    status(); load(cur.url)
  }
  
  
  
  
  
  
  
  
  
  async function openPath (name, isDir) {
    name = String(name || '').replace(/^\/+|\/+$/g, ''); if (!name) return false
    const my = ++openSeq   
    await new Promise(r => setTimeout(r, 300))   
    if (isDir == null) { try { const up = name.includes('/') ? name.slice(0, name.lastIndexOf('/')) : ''; const L = await box('list', { from: up }); const e = (L.entries || []).find(x => x.path === name); isDir = !!(e && e.dir) } catch (_) { isDir = false } }
    if (my !== openSeq) return false
    pick = 'f:' + name; fillChooser()
    
    const ent = (window.SANDBOX || {})[name]
    if (ent && ent.kind === 'path' && /^cards\/monaco\/templates\//.test(String(ent.data || ''))) {
      let t = null; try { t = await box('template', { from: String(ent.data) }) } catch (e) { say('✗ ' + esc((e && e.message) || e)); return false }
      if (my !== openSeq) return false
      cur = { kind: 'site', root: '', url: t.url, port: t.port, file: name }; errs = -1; paintRun(); status(); load(cur.url); return true
    }
    let p = null; try { p = await box('find', { from: name }) } catch (_) {}
    if (my !== openSeq) return false
    const own = p && (isDir ? p.root === name : true)
    if (own && (p.kind === 'package' || p.kind === 'jar')) { await open(p); return true }
    const root = own ? p.root : (isDir ? name : (name.includes('/') ? name.slice(0, name.lastIndexOf('/')) : ''))
    const kind = own ? p.kind : 'folder'
    let s0 = null; try { s0 = await box('serve', { root }) } catch (e) { say('✗ ' + esc((e && e.message) || e)); return false }
    const base = kind === 'build' ? root + '/dist' : root
    const rel = !isDir && name.startsWith(base ? base + '/' : '') ? name.slice(base ? base.length + 1 : 0) : ''
    cur = Object.assign({}, own ? p : { kind, root }, { url: s0.url + rel.split('/').map(encodeURIComponent).join('/'), port: s0.port, file: isDir ? '' : name }); errs = -1
    paintRun(); status(); load(cur.url); return true
  }
  async function browse (from) {   
    from = String(from || '').replace(/^\/+|\/+$/g, '')
    let L = null; try { L = await box('list', { from }) } catch (e) { say('✗ ' + esc((e && e.message) || e)); return }
    const up = from.includes('/') ? from.slice(0, from.lastIndexOf('/')) : ''
    say(`<div class="cb-browse" role="group" aria-label="the sandbox: ${esc(from || 'the top')}">` +
      `<div class="cb-crumb">📁 <b>${esc(from || 'the sandbox')}</b>` +
      (from ? ` <button class="cb-bb" data-up="${esc(up)}" aria-label="up a folder, to ${esc(up || 'the top of the sandbox')}" title="up a folder">⬆</button>` +
        ` <button class="cb-bb" data-show="${esc(from)}" aria-label="show the folder ${esc(from)} in chromebox" title="show this folder in the box">▶</button>` : '') +
      ` <button class="cb-bb" data-done="1" aria-label="close the sandbox list" title="close">✕</button></div>` +
      `<div class="cb-ents">` + (L.entries || []).map(e => `<button class="cb-ent${e.dir ? ' dir' : ''}" data-${e.dir ? 'dir' : 'file'}="${esc(e.path)}" aria-label="${e.dir ? 'the folder' : 'the file'} ${esc(e.name)}${e.kind ? ', a ' + esc(TAG[e.kind] || e.kind) : ''}${e.linked ? ', linked' : ''}" title="${esc(e.path)}">${e.dir ? (e.linked ? '🔗' : '📁') : '📄'} ${esc(e.name)}${e.kind ? ' <span class="cb-tag k-' + esc(e.kind) + '">' + esc(TAG[e.kind] || e.kind) + '</span>' : ''}</button>`).join('') +
      ((L.entries || []).length ? '' : '<span class="cb-ok">this folder is empty</span>') + '</div></div>')
    const first = info.querySelector('.cb-ent, .cb-bb'); if (first) first.focus({ preventScroll: true })
  }
  function hideView () { if (state === 'shown') { state = 'hidden'; box('hide').catch(() => {}) } last = '' }
  function status () {
    if (!cur) return
    const tag = `<span class="cb-tag k-${esc(cur.kind)}">${TAG[cur.kind] || esc(cur.kind)}</span>`
    const where = cur.root ? `<b>${esc(cur.root)}</b>` : ''
    if (cur.kind === 'jar') { say(`${tag} ${where} · ${esc((cur.jars || []).join(' · '))}<div class="cb-jar">☕ a .jar opens its own Mac window today. Swing inside this box is <b>Step 2</b>: the road is written in TNG/state/RECON-chrome-box-2026-11-26.md. Nothing is run here.</div>`); return }
    if (cur.kind === 'package' && !cur.url) { say(`${tag} ${where} · ${cur.next ? 'press the green ▶ to run <code>' + esc(cur.next) + '</code>' : 'package.json has no dev · start · serve · preview script'}${cur.dist ? ' · or pick its <b>dist/</b> build' : ''}`); return }
    say(`${tag} ${where} <a class="cb-addr" href="#" title="the address the box is showing" aria-label="the address: ${esc(cur.url)}">${esc(cur.url)}</a>${cur.port ? ' · port ' + cur.port : ''}`)
  }

  
  function paintRun () {
    const go = card && card.querySelector('[data-cb="run"]'); if (!go) return
    const pk = cur && cur.kind === 'package'
    const cmd = pk ? (cur.running ? 'stop ' + (cur.cmd || cur.next) : cur.next) : ''
    go.classList.toggle('on', !!(cur && (pk ? cur.next || cur.running : cur.url)))
    go.classList.toggle('running', !!(pk && cur.running))
    go.title = pk ? (cmd ? cmd : 'no script to run') : 'show it again, fresh from the disk'
    go.setAttribute('aria-label', pk ? (cmd ? (cur.running ? cmd : 'run ' + cmd) : 'this package has no script to run') : 'show the page again, fresh from the disk')
  }
  async function run () {
    if (!cur) return
    if (cur.kind !== 'package') { if (cur.url) { last = ''; box('reload').catch(() => load(cur.url)) } return }
    if (cur.running) { try { await box('runstop', { root: cur.root }) } catch (_) {} cur.running = false; cur.port = null; cur.url = ''; hideView(); paintRun(); status(); return }
    if (!cur.next) return
    try { const r = await box('run', { root: cur.root, script: cur.script }); cur.cmd = r.cmd; cur.running = true } catch (e) { say('✗ ' + esc((e && e.message) || e)); return }
    paintRun(); say(`<span class="cb-tag k-package">package</span> <b>${esc(cur.root)}</b> · running <code>${esc(cur.cmd)}</code> · waiting for its port…`)
    pollRun()
  }
  let runT = 0
  async function pollRun () {
    clearTimeout(runT); if (!cur || cur.kind !== 'package') return
    let r = null; try { r = await box('runlog', { root: cur.root }) } catch (_) {}
    if (!r) return
    const tail = (r.lines || []).slice(-3).map(esc).join('<br>')
    if (!r.running) {
      cur.running = false; paintRun()
      if (/install/.test(r.cmd || '')) { try { Object.assign(cur, await box('find', { from: cur.root + '/package.json' })) } catch (_) {} paintRun(); say(`<span class="cb-tag k-package">package</span> <b>${esc(cur.root)}</b> · <code>${esc(r.cmd)}</code> finished (${r.code}) · ${cur.next ? 'press ▶ again for <code>' + esc(cur.next) + '</code>' : ''}<div class="cb-tail">${tail}</div>`) }
      else say(`<span class="cb-tag k-package">package</span> <b>${esc(cur.root)}</b> · <code>${esc(r.cmd)}</code> stopped (${r.code})<div class="cb-tail">${tail}</div>`)
      return
    }
    if (r.port && !cur.port) { cur.port = r.port; cur.url = 'http://127.0.0.1:' + r.port + '/'; status(); load(cur.url) }
    else if (!r.port) say(`<span class="cb-tag k-package">package</span> <b>${esc(cur.root)}</b> · running <code>${esc(r.cmd)}</code> · waiting for its port…<div class="cb-tail">${tail}</div>`)
    if (!cur.port) runT = setTimeout(pollRun, 700)
  }

  
  async function bringIn () {   
    const c = core(); if (!c || !c.invoke || !window.OZ_FS || !window.OZ_FS.link) return say('✗ linking a folder needs the app')
    let pth = ''; try { pth = await c.invoke('fs_pick_folder', { prompt: 'Bring a folder into the sandbox (a live link, no copy)' }) } catch (e) { return say('✗ ' + esc((e && e.message) || e)) }
    if (!pth) return
    const name = pth.replace(/\/+$/, '').split('/').pop()
    try { await window.OZ_FS.link(name, pth); if (window.MC_TREE_REFRESH) window.MC_TREE_REFRESH() } catch (e) { return say('✗ ' + esc((e && e.message) || e)) }
    await fillChooser()
    
    
    let p = null; try { p = await box('find', { from: name }) } catch (_) {}
    const all = await box('projects').catch(() => [])
    const inside = all.filter(x => x.root === name || x.root.startsWith(name + '/'))
    const first = inside[0] || p
    if (first) { pick = 'p:' + first.root; await fillChooser(); await open(first) }
    say((info ? info.innerHTML + '<br>' : '') + `🔗 <b>${esc(name)}</b> → ${esc(pth)} · ${inside.length} project${inside.length === 1 ? '' : 's'} in it. If its subfolders do not show in Monaco's file tree, relaunch once (a known gap); the box already sees them.`)
  }
  function finder () { const c = core(); if (!cur || !cur.root || !c || !c.invoke) return; c.invoke('sandbox_reveal', { name: cur.root }).catch(e => say('✗ ' + esc((e && e.message) || e))) }
  async function bugs () {   
    let L = { lines: [] }; try { L = await box('log') } catch (_) {}
    const lines = L.lines || []
    if (!lines.length) { say((info.innerHTML || '') + ' · no errors to send ✓'); return }
    const text = 'Chromebox, ' + (cur && cur.root ? cur.root + ' (' + cur.kind + ')' : 'a page') + ' at ' + (L.page || (cur && cur.url) || '') + ', said:\n' +
      lines.map(l => '- ' + (l.kind === 'failed' ? 'failed load: ' : l.kind + ': ') + l.text + (l.at ? '  [' + l.at + ']' : '')).join('\n')
    if (window.ozAskBot && window.ozAskBot('squiggy', text)) return
    try { await navigator.clipboard.writeText(text); say('📋 Squiggy is not docked: the errors are on the clipboard') } catch (_) { say('✗ Squiggy is not docked') }
  }
  async function shot () {   
    let s = null; try { s = await box('shot') } catch (e) { return say('✗ ' + esc((e && e.message) || e)) }
    const cap = 'This is chromebox showing ' + (cur && cur.root ? cur.root : (cur && cur.url) || 'a page') + ' (saved as ' + s.file + '). What do you see?'
    if (!(window.ozShowBot && window.ozShowBot('squiggy', s.data, cap))) say('📸 saved ' + esc(s.file) + ' (Squiggy is not docked)')
  }
  function chrome () { if (cur && cur.url) box('chrome', { url: cur.url }).catch(e => say('✗ ' + esc((e && e.message) || e))) }
  function setWidth (w) { width = w; last = ''; kick(); if (gearMenu) gearMenu.querySelectorAll('[data-w]').forEach(b => { const on = b.dataset.w === w; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)) }) }

  
  let saveT = 0
  function saved (name) {
    if (!cur || !cur.url || cur.kind === 'url' || cur.kind === 'jar' || !name) return
    if (cur.root && !(String(name) === cur.root || String(name).startsWith(cur.root + '/'))) return
    if (cur.kind === 'package' && cur.running) return   
    
    
    
    
    if (state !== 'shown') { wantUrl = cur.url; last = ''; return }
    
    
    
    clearTimeout(saveT); saveT = setTimeout(() => { if (state === 'shown') box('reload').catch(() => {}); else if (cur && cur.url) { wantUrl = cur.url; last = '' } }, 700)
  }
  const prevRefresh = window.previewRefreshFile   
  window.previewRefreshFile = function (name) { try { if (prevRefresh) prevRefresh.apply(this, arguments) } catch (_) {} try { saved(name) } catch (_) {} }

  function el (h) { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild }
  window.CARD_BUILDERS = window.CARD_BUILDERS || {}
  window.CARD_BUILDERS.chromebox = function buildChromeBox () {
    const btn = (k, icon, label, title) => `<button class="cb-btn" data-cb="${k}" aria-label="${esc(label)}" title="${esc(title || label)}">${icon}</button>`
    const top = el(`<span class="cb-top">
        ${btn('plus', '＋', 'bring a folder into the sandbox, as a live link', 'bring a folder in (a live link, no copy)')}
        <select class="cb-choose" aria-label="what to preview" title="what to preview"><option value="">📄 follow my open file</option></select>
        ${btn('finder', '📂', 'show this project\'s folder in Finder')}
        ${btn('reload', '↻', 'reload the page', 'reload (never a cached copy)')}
        ${btn('bugs', '🐞', 'the page has said no errors', 'the page\'s errors and failed loads, to Squiggy as text')}
        ${btn('chrome', '↗', 'open this page in Google Chrome', 'open in your real Chrome')}
      </span>`)
    const go = el('<button class="cb-go" data-cb="run" aria-label="run" title="run"></button>')
    const gear = el(`<div class="cb-gear-wrap"><button class="cb-gear" aria-label="chromebox settings: width, picture, errors" title="width · picture · errors">${window.OZ_GEAR_SVG || '⚙'}</button>
        <div class="cb-gear-menu" role="group" aria-label="chromebox settings">
          <div class="cb-sec">width</div>
          <div class="cb-row">
            <button data-w="phone" aria-label="phone width, 390 pixels" aria-pressed="false" title="phone · 390">📱</button>
            <button data-w="tablet" aria-label="tablet width, 820 pixels" aria-pressed="false" title="tablet · 820">📲</button>
            <button data-w="desktop" class="on" aria-label="desktop, the full width" aria-pressed="true" title="desktop · full">🖥️</button>
          </div>
          <div class="cb-sec">picture</div>
          <div class="cb-row"><button data-g="shot" aria-label="take a picture of the page and show it to Squiggy" title="a picture of the page, to Squiggy">📸</button></div>
          <div class="cb-sec">what the page said</div>
          <div class="cb-err-list"><div class="cb-ok">no errors ✓</div></div>
        </div></div>`)
    
    const body = el('<div class="cb-body"><div class="cb-info" role="status" aria-live="polite"></div><div class="cb-pane" aria-label="the page, as Chrome shows it"><div class="cb-under">the page shows here</div><div class="cb-drop">⬇ drop it here: chromebox opens it</div></div></div>')
    
    
    card = window.makeCard({ id: 'chromebox', icon: 'cards/chromebox/curtain.png', title: 'chromebox', skin: 'p-chromebox', topbar: [top], gear, body })
    { const hd = card.querySelector('.card-head'); if (hd) hd.insertBefore(go, card.querySelector('.card-gearbox') || null) }
    pane = card.querySelector('.cb-pane'); info = card.querySelector('.cb-info'); gearMenu = gear.querySelector('.cb-gear-menu')
    ;[top, go].forEach(n => n.addEventListener('mousedown', e => e.stopPropagation()))
    top.addEventListener('click', e => {
      e.stopPropagation(); const b = e.target.closest('[data-cb]'); if (!b) return
      ;({ plus: bringIn, finder, reload: () => cur && cur.url && box(b.textContent === '✕' ? 'stop' : 'reload').then(seen).catch(() => load(cur.url)), bugs, chrome }[b.dataset.cb] || (() => {}))()
    })
    go.addEventListener('click', e => { e.stopPropagation(); run() })
    const sel = top.querySelector('.cb-choose')
    sel.addEventListener('click', e => e.stopPropagation())
    sel.addEventListener('focus', () => fillChooser())   
    sel.addEventListener('change', () => choose(sel.value))
    const gBtn = gear.querySelector('.cb-gear')
    gBtn.addEventListener('click', e => { e.stopPropagation(); gearMenu.classList.toggle('open'); last = ''; kick(); if (gearMenu.classList.contains('open')) box('log').then(L => paintErrs(L.lines || [])).catch(() => {}) })
    gearMenu.addEventListener('click', e => { e.stopPropagation(); const w = e.target.closest('[data-w]'); if (w) setWidth(w.dataset.w); if (e.target.closest('[data-g="shot"]')) { gearMenu.classList.remove('open'); last = ''; kick(); setTimeout(shot, 250) } })
    document.addEventListener('click', e => { if (gearMenu.classList.contains('open') && !e.target.closest('.cb-gear-wrap')) { gearMenu.classList.remove('open'); last = ''; kick() } })
    info.addEventListener('click', e => { if (e.target.closest('.cb-addr')) { e.preventDefault(); chrome() } })
    info.addEventListener('mousedown', e => { if (e.target.closest('.cb-browse button')) e.stopPropagation() })   
    info.addEventListener('click', e => {   
      const b = e.target.closest('.cb-browse button'); if (!b) return; e.stopPropagation()
      if (b.dataset.dir != null) browse(b.dataset.dir)
      else if (b.dataset.file != null) openPath(b.dataset.file, false)
      else if (b.dataset.up != null) browse(b.dataset.up)
      else if (b.dataset.show != null) openPath(b.dataset.show, true)
      else if (b.dataset.done) { fillChooser(); if (cur) status(); else say('📄 open a file in Monaco, or pick a project from the chooser') }
    })
    
    
    
    
    
    
    const SB_DRAG = 'application/x-oz-sb', DISK_DRAG = 'application/x-oz-disk'
    const ours = e => { const t = e.dataTransfer && e.dataTransfer.types; return !!t && (Array.prototype.includes.call(t, SB_DRAG) || Array.prototype.includes.call(t, DISK_DRAG)) }
    const dragOn = on => { if (treeDrag === on) return; treeDrag = on; card.classList.toggle('cb-drop-wait', on); last = ''; kick() }
    
    
    let dragT = 0
    document.addEventListener('dragover', e => { if (!ours(e)) return; dragOn(true); clearTimeout(dragT); dragT = setTimeout(() => dragOn(false), 1000) }, true)
    document.addEventListener('dragend', () => dragOn(false), true)
    document.addEventListener('drop', () => setTimeout(() => dragOn(false), 0), true)
    card.addEventListener('dragover', e => { if (!ours(e)) return; e.preventDefault(); const t = e.dataTransfer.types; e.dataTransfer.dropEffect = Array.prototype.includes.call(t, SB_DRAG) ? 'move' : 'copy'; card.classList.add('cb-drop-hot') })   
    card.addEventListener('dragleave', e => { if (!card.contains(e.relatedTarget)) card.classList.remove('cb-drop-hot') })
    card.addEventListener('drop', async e => {
      if (!ours(e)) return
      e.preventDefault(); e.stopPropagation(); card.classList.remove('cb-drop-hot'); dragOn(false)
      let sb = null, dk = null
      try { sb = JSON.parse(e.dataTransfer.getData(SB_DRAG) || 'null') } catch (_) {}
      try { dk = JSON.parse(e.dataTransfer.getData(DISK_DRAG) || 'null') } catch (_) {}
      if (sb && sb.name) { if (card.classList.contains('collapsed') && window.expandCard) window.expandCard(card); return openPath(sb.name, !!sb.isDir) }
      if (dk && dk.path) {
        if (!window.OZ_FS || !window.OZ_FS.link) return say('✗ bringing a folder in needs the app')
        const dir = dk.kind === 'file' ? dk.path.replace(/\/[^/]*$/, '') : dk.path.replace(/\/+$/, '')
        const name = dir.split('/').pop()
        try { await window.OZ_FS.link(name, dir); if (window.MC_TREE_REFRESH) window.MC_TREE_REFRESH() } catch (er) { return say('✗ ' + esc((er && er.message) || er)) }
        return openPath(dk.kind === 'file' ? name + '/' + dk.path.split('/').pop() : name, dk.kind !== 'file')
      }
    })

    if (!core() || !core().invoke) { dead = true; say('chromebox needs the app (a real Chromium view). In a plain browser, open the page in a browser tab: the old 👀 preview retired on 26 Nov 2026.'); return card }
    
    
    new ResizeObserver(kick).observe(pane)
    new IntersectionObserver(kick).observe(pane)
    new MutationObserver(kick).observe(card, { attributes: true, attributeFilter: ['class', 'hidden', 'style'] })
    const rd = new ResizeObserver(kick)
    const watchDesk = () => { rd.disconnect(); document.querySelectorAll('.zone, #card-stack, .agent-bar, #desk > *').forEach(n => rd.observe(n)) }
    new MutationObserver(recs => { if (recs.some(m => m.type === 'childList' && m.target.matches && m.target.matches('.zone, #card-stack, #desk'))) watchDesk(); kick() }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'hidden', 'class', 'style'] })
    watchDesk()
    window.addEventListener('scroll', kick, true); window.addEventListener('resize', kick)
    setInterval(() => { if (!card.isConnected) return; follow(); pollLog(); if (state === 'shown') box('state').then(seen).catch(() => {}) }, 1200)
    fillChooser().then(() => follow())
    paintRun()
    return card
  }
  
  window.CHROME_BOX = {
    ok: () => !!(core() && core().invoke),
    open () { if (window.toggleCard) window.toggleCard('chromebox', true, {}); const c = document.querySelector('.card[data-card="chromebox"]'); if (c && c.classList.contains('collapsed') && window.expandCard) window.expandCard(c); if (!pick) { followed = ''; follow() } return true },
    close () { if (window.toggleCard) window.toggleCard('chromebox', false); hideView() },
    isOpen: () => !!(card && card.isConnected),
    
    
    now: () => cur ? Object.assign({ state, width, pick, hidden: whyHidden() }, cur) : null,
    choose: v => choose(String(v || '')),
    openPath: (name, isDir) => { pick = 'f:' + String(name || ''); window.CHROME_BOX.open(); return openPath(name, isDir) },   
    browse: from => browse(from),
    run, setWidth, bugs, shot, chrome, finder
  }

  
  
  
  
  
  
  
  
  
  
  window.previewSandboxActive = () => (cur && (cur.file || cur.root)) || ''
  window.previewSandboxFile = function (name) {
    if (!window.CHROME_BOX.ok() || !name) return false
    window.CHROME_BOX.openPath(String(name), false)
    return true
  }
  
  
  
  
  
  
  window.OZ_SCREEN = window.OZ_SCREEN || {}
  window.OZ_SCREEN.chromebox = function () {
    if (!cur || !cur.url) return null
    const what = (cur.file || cur.root || cur.url), n = lastLines.length
    return { tell: '(the desk’s eyes: chromebox, the page view beside the editor, is showing `' + what + '`' + (n ? ' · ' + n + ' page error(s)' : '') + '. "take a look", "the page", "how does it look", "what\'s wrong with" something you SEE on the page: that means THIS page as it is drawn, not the code. Look at the page with your tools before you answer, and say what is drawn, not what the code says should be.)' }
  }
  window.OZ_PREVIEW = {
    active: () => window.previewSandboxActive(),
    errors: () => lastLines.map(l => (l.kind === 'failed' ? 'failed load: ' : '') + l.text + (l.at ? ' @' + l.at : '')),
    async act (op, args) {
      if (!cur || !cur.url) return { ok: false, err: 'nothing is in chromebox: preview a page first' }
      const a = Object.assign({}, args || {}), wait = a.wait; delete a.wait
      let r = null; try { r = await box('hands', { hook: window.OZ_HANDS_HOOK || '', order: Object.assign({ op }, a), wait }) } catch (e) { return { ok: false, err: String((e && e.message) || e) } }
      try { const L = await box('log'); lastLines = L.lines || [] } catch (_) {}
      return Object.assign({}, r, { page: (r && r.page ? String(r.page).replace(/^https?:\/\/127\.0\.0\.1:\d+\//, (cur.root ? cur.root + '/' : '')) : window.previewSandboxActive()) })
    },
    look () { return this.act('look') },
    
    
    inspect (target, scroll) { return this.act('inspect', { target, scroll: !!scroll }) },
    
    
    async shot (crop, full) { try { const s = await box('shot', full ? { full: true } : crop ? { crop } : undefined); return s && s.data } catch (_) { return null } }
  }
})()
