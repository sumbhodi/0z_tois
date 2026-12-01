# lib/pdf — the PDF form card's two engines (vendored 18 Nov 2026)

Step 1 of the PDF FORM CARD (`~/Documents/mywei/TNG/todo/TODO-tip-tap-type.md`). His go came relayed by the main session on
18 Nov: "kick off ttt chat please … should have plenty of tokens for opus run on 30" (item 30 on his HIL page). Vendored the way
`lib/tiptap` and `lib/monaco` are: the built files only, offline, nothing fetched at run time.

| file | from | does |
|---|---|---|
| `pdf-lib.min.js` | npm `pdf-lib@1.17.1` `dist/` (MIT, `LICENSE-pdf-lib.md`) | WRITES: fields, appearances, pages, drawn images. UMD: `window.PDFLib` |
| `pdf.min.mjs` | npm `pdfjs-dist@4.10.38` `build/` (Apache-2.0, `LICENSE-pdfjs.txt`) | RENDERS pages to a canvas so he can see and click. ES module |
| `pdf.worker.min.mjs` | the same package | pdf.js's worker; set `GlobalWorkerOptions.workerSrc` to this file |

sha256 at vendoring:
```
0f9a5cad07941f0826586c94e089d89b918c46e5c17cf2d5a3c6f666e3bc694f  pdf-lib.min.js
27fc2a057a00f92a4334ad06e17dbd7259912954e9fb7f76400bcca5fd190a9c  pdf.min.mjs
1baa1844c89c80a5b2797c916e75ab29254be46d8e9cb53cb6364d7aad84be36  pdf.worker.min.mjs
```

Nothing loads these yet. The card (step 2) is not written.
> CORRECTION 18 Nov 2026 (the fresh ttt session): the card is written, `cards/form/form.js` (3c7cc066), and it loads these at its first
> open, not at boot. Two traps it met here: Monaco's AMD `define` hides pdf-lib's global (form.js hides `define.amd` for the one load), and
> pdf-lib yields to setTimeout while parsing, which a background window throttles to a crawl (`objectsPerTick: Infinity`). The spec it must meet is `~/Documents/mywei/ttt/pass/fill.py` and its
README: fill and DRAW to fit · untick · unlock-empty · add a field · insert at @N · measure fine print · check filled/empty without
printing · count pressed-in signatures. ⚠ pdf-lib cannot write XFA: strip `/XFA` from the AcroForm first, as fill.py does.
⚠ Preview stores a value on the WIDGET, not always the parent field: read both.
