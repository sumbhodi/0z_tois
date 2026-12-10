




















;(function (root) {
  'use strict'
  function make (doc) {
    const deep = sel => { const o = []; const rec = r => { try { r.querySelectorAll(sel).forEach(e => o.push(e)) } catch (e) {}; try { r.querySelectorAll('*').forEach(e => { if (e.shadowRoot) rec(e.shadowRoot) }) } catch (e) {} }; rec(doc); return o }
    const visible = e => { try { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 } catch (_) { return true } }
    const labelOf = e => ((e.textContent || '') + ' ' + ((e.getAttribute && e.getAttribute('aria-label')) || '')).replace(/\s+/g, ' ').trim()
    const words = el => (el ? el.innerText || el.textContent || '' : '').replace(/\s+/g, ' ').trim()
    const at = (x, a) => (x.getAttribute && x.getAttribute(a)) || ''
    const isField = x => /^(INPUT|SELECT|TEXTAREA)$/.test(x.tagName) && !/^(submit|button|reset|image)$/i.test(x.type || '') || /^(textbox|searchbox|combobox|spinbutton)$/.test(at(x, 'role')) || x.isContentEditable
    const fieldLabel = i => { try { return words((i.labels && i.labels[0]) || i.closest('label') || (i.id && doc.querySelector('label[for="' + CSS.escape(i.id) + '"]'))) } catch (_) { return '' } }
    const byIds = lb => lb ? lb.split(/\s+/).map(i => { const y = doc.getElementById(i); return y ? words(y) : '' }).join(' ').trim() : ''
    const imgAlt = x => { try { return [...x.querySelectorAll('img[alt],svg[aria-label]')].map(i => i.getAttribute('alt') || i.getAttribute('aria-label')).join(' ').trim() } catch (_) { return '' } }
    
    const names = x => {
      const btnVal = x.tagName === 'INPUT' && /^(submit|button|reset|image)$/i.test(x.type || '') ? x.value : ''
      return [byIds(at(x, 'aria-labelledby')), at(x, 'aria-label'), isField(x) ? fieldLabel(x) : '', isField(x) ? '' : words(x) || imgAlt(x), btnVal,
        at(x, 'title'), at(x, 'placeholder'), at(x, 'alt')].map(s => String(s || '').replace(/\s+/g, ' ').trim())
    }
    const nameOf = x => { const n = names(x).find(Boolean) || ''; return n.length > 140 ? n.slice(0, 137) + '…' : n }
    const spaced = s => String(s == null ? '' : s).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[^A-Za-z0-9]+/g, ' ')   
    
    const IRREV = /\b(push|commit|submit|publish|post|repost|send|tweet|comment|reply all|buy|pay|purchase|order|delete|remove|discard|archive|withdraw|report|decline|connect|confirm|check ?out|sign|agree|accept|unsubscribe|save|apply)\b/i
    
    const WET_AC = /password|cc-|one-time/
    
    const WET_NAME = /\b(pass ?word|passcode|pass ?phrase|ssn|social security|tax ?id|account ?(?:number|no|num)|routing|iban|swift|card ?(?:number|no|num)|credit card|cvv|cvc|csc|security code|pin|otp|one ?time (?:code|password)|verification code)\b/i
    const wet = x => (x.type || '').toLowerCase() === 'password' || WET_AC.test(at(x, 'autocomplete')) || WET_NAME.test(spaced(at(x, 'name') + ' ' + (x.id || '') + ' ' + names(x).join(' ')))
    const CTL = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[contenteditable=""],[contenteditable=true],' +
      '[role=button],[role=link],[role=tab],[role=checkbox],[role=radio],[role=switch],[role=menuitem],[role=menuitemcheckbox],[role=menuitemradio],' +
      '[role=option],[role=treeitem],[role=combobox],[role=textbox],[role=searchbox],[role=slider],[role=spinbutton]'
    const roleOf = x => {
      const r = at(x, 'role').split(/\s+/)[0]; if (r) return r
      const t = x.tagName, ty = (x.type || '').toLowerCase()
      if (t === 'A') return 'link'; if (t === 'BUTTON' || t === 'SUMMARY') return 'button'; if (t === 'TEXTAREA' || x.isContentEditable) return 'textbox'
      if (t === 'SELECT') return x.multiple ? 'listbox' : 'combobox'
      if (t === 'INPUT') return /^(submit|button|reset|image)$/.test(ty) ? 'button' : ty === 'checkbox' ? 'checkbox' : ty === 'radio' ? 'radio' : ty === 'range' ? 'slider' : ty === 'number' ? 'spinbutton' : ty === 'search' ? 'searchbox' : ty === 'file' ? 'button' : 'textbox'
      return t.toLowerCase()
    }
    
    const stateOf = x => {
      const s = [], ty = (x.type || '').toLowerCase()
      if (x.disabled || at(x, 'aria-disabled') === 'true') s.push('off')
      if (ty === 'checkbox' || ty === 'radio') s.push(x.checked ? 'checked' : 'not checked')
      else if (x.tagName === 'SELECT') { const o = x.selectedOptions && x.selectedOptions[0]; s.push(wet(x) ? (o && o.value !== '' ? 'filled' : 'empty') : 'chose: ' + (o ? words(o).slice(0, 60) : '(none)')) }
      else if (isField(x)) s.push(String(x.isContentEditable ? x.textContent : x.value || '').length ? 'filled' : 'empty')
      for (const a of ['aria-checked', 'aria-pressed', 'aria-expanded', 'aria-selected', 'aria-current']) { const v = at(x, a); if (v && v !== 'false') s.push(a.slice(5) + (v === 'true' ? '' : ': ' + v)) }
      return s.join(' · ')
    }
    const all = () => { const seen = new Set(), out = []; for (const x of deep(CTL)) { if (seen.has(x) || !visible(x) || x.closest('[aria-hidden="true"],[inert]')) continue; seen.add(x); out.push(x) } return out }
    const row = (x, n) => { const r = { n, role: roleOf(x), name: nameOf(x), state: stateOf(x) }; if (wet(x)) r.wet = true; if (r.role === 'link' && x.href) r.href = x.href; return r }
    const norm = s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase()
    return {
      
      read (opts) {
        const o = opts || {}, xs = all(), max = Math.max(1, Math.min(2000, Number(o.max) || 400)), rows = xs.slice(0, max).map((x, i) => row(x, i + 1))
        const unnamed = xs.filter(x => !nameOf(x)).length
        return { url: String(doc.location && doc.location.href || ''), title: String(doc.title || ''), n: xs.length, unnamed, cut: xs.length > max, controls: rows }
      },
      
      
      unnamed (max) {
        const where = x => { const c = typeof x.className === 'string' ? x.className.trim().split(/\s+/).slice(0, 2).join('.') : ''
          const up = x.parentElement && x.parentElement.closest ? x.parentElement.closest('[id]') : null
          return x.tagName.toLowerCase() + (x.id ? '#' + x.id : '') + (c ? '.' + c : '') + (up ? ' in #' + up.id : '') }
        return all().filter(x => !nameOf(x)).slice(0, Math.max(1, Number(max) || 20)).map(x => ({ role: roleOf(x), at: where(x) }))
      },
      
      
      find (opts) {
        const o = opts || {}, want = norm(o.name), role = o.role ? String(o.role) : ''
        if (!want) return { why: 'none', say: 'no name: a press needs the name of the control (read the controls first)' }
        const xs = all(), hit = xs.filter(x => norm(nameOf(x)) === want && (!role || roleOf(x) === role))
        
        const one = hit.filter((x, i) => !(roleOf(x) === 'link' && x.href && hit.slice(0, i).some(y => roleOf(y) === 'link' && y.href === x.href)))
        if (!one.length) {
          const ws = want.split(' ').filter(w => w.length > 3), near = xs.filter(x => { const n = norm(nameOf(x)); return n && ws.some(w => n.includes(w)) }).slice(0, 12).map((x, i) => row(x, i + 1))   
          return { why: 'none', say: 'no ' + (role || 'control') + ' named "' + o.name + '" on this page (names must match whole; nothing was pressed)', near }
        }
        if (one.length > 1) return { why: 'two', say: one.length + ' controls are named "' + o.name + '": say which by its role, or read again (nothing was pressed)', matches: one.slice(0, 12).map((x, i) => row(x, i + 1)) }
        return { el: one[0], row: row(one[0], 1) }
      },
      
      judge (x) {
        if (wet(x)) return { why: 'wet', say: '"' + nameOf(x) + '" is a secret field: wet ink, their hand only' }
        const m = spaced(names(x).join(' ')).match(IRREV)
        if (m) return { why: 'law', word: m[0], say: '"' + nameOf(x) + '" reads "' + m[0] + '": that is theirs to press (law.js IRREV). Point at it; they press.' }
        const form = x.form || (x.closest && x.closest('form'))
        if (form && (x.tagName === 'BUTTON' ? (x.type || 'submit').toLowerCase() === 'submit' : /^(submit|image)$/i.test(x.type || ''))) return { why: 'form', say: '"' + nameOf(x) + '" submits a form: ink, theirs to press' }
        return null
      },
      row: x => row(x, 1),
      wet,
      
      
      press (opts) {
        const o = opts || {}, roles = Array.isArray(o.roles) ? o.roles : null, f = this.find(o)
        if (!f.el) return Object.assign({ ok: false }, f)
        const x = f.el, r = roleOf(x)
        if (roles && !roles.includes(r)) return { ok: false, why: 'role', say: '"' + nameOf(x) + '" is a ' + r + ', and this press may only press ' + roles.join(' or '), control: f.row }
        const j = this.judge(x); if (j) return Object.assign({ ok: false, control: f.row }, j)
        const pressed = f.row; try { x.click() } catch (e) { return { ok: false, why: 'threw', say: String(e && e.message || e) } }
        return { ok: true, pressed }
      },
    }
  }
  root.OZ_CONTROLS = { make, read: o => make(document).read(o), press: o => make(document).press(o), unnamed: n => make(document).unnamed(n), find: o => make(document).find(o) }
})(typeof window !== 'undefined' ? window : globalThis)
