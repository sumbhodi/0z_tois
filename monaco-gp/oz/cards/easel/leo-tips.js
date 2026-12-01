

























window.LEO_TIPS = {

  
  edit: {

    
    select: '<b>pick</b> — grab what you added.<br>tap it, then drag —<br>middle = move<br>corner = resize<br>side = stretch',
    pen:    '<b>pen</b> — just draw.<br>hold + drag, like a marker.<br>great for circling stuff.',
    mark:   '<b>highlight</b><br>see-through marker.<br>drag over a spot to glow,<br>without hiding it.',
    line:   '<b>line</b> — straight line.<br>drag start to end.',
    arrow:  '<b>arrow</b> — points at stuff.<br>drag — head lands<br>where you let go.',
    rect:   '<b>rectangle</b> — a box.<br>drag it out.<br>shift = square.',
    oval:   '<b>oval</b> — circle / ellipse.<br>drag it out.<br>shift = round circle.',
    text:   '<b>text</b><br>tap where you want words,<br>then type.<br>font + size are below.',
    blur:   '<b>blur</b> — hide a face or plate.<br>drag a box over it,<br>it goes soft. 🫥',
    erase:  '<b>erase</b><br>rubs out YOUR marks,<br>not the photo.<br>drag over pen + shapes,<br>or tap a text to delete.',
    insert: '<b>insert</b><br>drop in another pic (png).<br>pick it, then size it<br>with pick.',
    pan:    '<b>move</b> — no tool now.<br>drag to slide the pic<br>when zoomed.<br>tap a tool to draw.',

    
    markup:    'sits ON TOP of the photo —<br>draw, type, stamp, blur.<br>never touches the pixels.<br>erase takes it back.<br>pick a tool, tip follows.',
    filters:   'one-tap mood, whole photo.<br>tap one to try ·<br><b>none</b> to bail.<br>stacks on adjust dials —<br>filter first, tune after.',
    adjust:    'the fine dials.<br>bright · contrast · sat ·<br>warmth · highs · shadows.<br>go easy, small moves win.<br>reset zeroes it.',
    transform: 'this changes the photo<br>itself (markup doesn\'t).<br>crop · spin · flip ·<br>straighten · resize.',
    ai:        '<b>🖌️ paint</b> then fix.<br>brush an area, then —<br><b>add here</b> = fill from your prompt.<br><b>remove</b> = erase + heal.<br><b>extend</b> = grow outward.<br>SDXL card. add a reference<br>to borrow a look.',
    reimage:   '<b>♻️ change the whole pic.</b><br>image-to-image, no brush.<br><b>denoise</b> — low keeps it,<br>high reinvents it.<br><b>🔒 lock</b> holds the composition<br>while the style shifts.',
    fairy:     'make a thing, drop it in.<br>3 steps, you steer each:<br><b>①</b> make it — a prompt.<br>🎨 <b>match my pic</b> or a<br>ref\'s <b>look</b> = its style.<br>🔒 <b>lock a ref\'s pose</b> =<br>its shape. make it BIG,<br>shrink it on place.<br><b>②</b> cut it out (check edges)<br><b>③</b> place it (drag to fit)'
  },

  
  still: {
    i2i:  'feed in a starting picture.<br><b>on SDXL</b> — image-to-image:<br>a denoise dial sets how far it<br>drifts from your source.<br>it is not "style ref" —<br>that\'s SDXL\'s IP-adapter,<br>a separate copy-this-look input.'
  },

  
  _k: k => `leo_tip_${k}`,
  dismissed(k) { try { return localStorage.getItem(this._k(k)) === '1' } catch (_) { return false } },
  dismiss(k)   { try { localStorage.setItem(this._k(k), '1') } catch (_) {} },
  revive(k)    { try { localStorage.removeItem(this._k(k)) } catch (_) {} },
  reviveAll(prefix) { try { Object.keys(localStorage).forEach(x => { if (x.startsWith('leo_tip_' + (prefix || ''))) localStorage.removeItem(x) }) } catch (_) {} },
  
  isOpen(k)      { try { return localStorage.getItem(this._k(k)) === '0' } catch (_) { return false } },
  setOpen(k, on) { try { localStorage.setItem(this._k(k), on ? '0' : '1') } catch (_) {} },
  xBtn: k => `<button class="tip-x" data-tip-close="${k}" title="got it — close">✕</button>`
}
