









window.BOT_LIBRARY = window.BOT_LIBRARY || {}

window.registerBotLibrary = function (owner, spec) { window.BOT_LIBRARY[owner] = spec || {} }



window.botLibrarySeed = function () {
  return Object.values(window.BOT_LIBRARY).reduce((acc, s) => {
    try { return acc.concat((s.project ? s.project() || [] : []).map(n => Object.assign({ lib: true }, n))) } catch (_) { return acc }
  }, [])
}


window.botLibraryOpen = function (note) {
  const s = window.BOT_LIBRARY[(note && note.owner) || '']
  if (s && s.open) { try { s.open(note); return true } catch (_) {} }
  return false
}


window.botLibraryRemove = function (note) {
  const s = window.BOT_LIBRARY[(note && note.owner) || '']
  if (s && s.remove) { try { s.remove(note); return true } catch (_) {} }
  return false
}
