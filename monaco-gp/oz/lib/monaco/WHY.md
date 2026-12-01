# lib/monaco — the editor, on disk (2 Nov 2026)

`vs/` is `monaco-editor@0.45.0/min/vs`, copied whole from the npm package (`npm pack monaco-editor@0.45.0`, then `package/min/vs`).
Until tonight the Monaco card fetched the editor from jsdelivr at every launch (cards/monaco/parts/00-deck.js `MONACO_CDN`), and the
"wifi off for the final" plan rode on Chromium's cache. Now `cards/monaco/parts/10-run.js loadMonaco()` loads `lib/monaco/vs/loader.js`
first and falls back to the CDN only if the local loader fails. Same version, same files, so the html · css language services the black
hole and the comment rail ask for (`vs/language/html/htmlWorker`, `vs/language/css/cssWorker`) resolve here too.

Sum, the same night: "you can put origami on bolts, but can't bolt things to origami." The editor is the origami; this folder is the
bolt it sits on. To move versions: change the number in the two places (`MONACO_CDN` and this folder), never one.
License: MIT (Microsoft), LICENSE beside this file.
