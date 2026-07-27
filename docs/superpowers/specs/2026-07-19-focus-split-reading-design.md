# Livello focus split-screen con pannello di lettura (prototipo v4)

Data: 2026-07-19
Stato: approvato dall'utente (brainstorming in sessione)
File target: nuovo `design-prototype/style-prototipe/roughjs_intro_logo_to_about_v4.html` (copia di v3)

## Requisito

Al click su Interactive/Concept/Motion il livello focus divide lo stage in due:
a sinistra il cerchio con le preview ingrandite che orbitano; una preview è "in
lettura" e non sta sull'anello. A destra il contenuto in modalità lettura — il
bordo del pannello è la stessa cornice rough che copriva la preview — con
sezioni titolo, descrizione e immagine, scorribili.

## Decisioni

- **Contenuti**: placeholder hardcoded nel file (titolo + 2-3 paragrafi per
  immagine). Niente projects.json.
- **Selezione lettura**: click su una preview orbitante → va lei in lettura
  (swap). All'ingresso nel focus è la prima immagine (`readIdx = 0`).
- **Ritorno**: click sul cerchio → `reverseFocus` esistente; il pannello sfuma
  con `focusT`.

## Design

- **Sinistra**: in focus F migra a `FOCUS_C = (W·0.27, H/2)` (non più CENTER);
  anello preview `RING_R → FOCUS_RING = 200` (ridotto per stare nella metà
  sinistra), dimensioni e tratteggiate come v3. La preview `readIdx` è esclusa
  dall'anello (display none + niente cornice/tratteggiata) finché il focus è
  attivo; ricompare mini a fine ritorno.
- **Pannello destro**: rettangolo `(648, 40, 512, 700)` nel viewBox.
  - Bordo: `rc.rectangle` boilante con lo **stesso seed della cornice della
    preview in lettura** (`boilSeed + F.seedBase + readIdx·13`, strokeWidth
    1.5), opacità = focusT, disegnato in `boilGroup`.
  - Contenuto: div HTML assoluto su `#stage-wrap`, geometria in % del viewBox
    (left 54%, top 5.13%, width 42.67%, height 89.74%), `overflow-y:auto`.
    Sezioni: titolo (font calligrafico selezionato), paragrafi, immagine
    grande. Opacità = focusT, `display:none` sotto 0.02, `pointer-events`
    attivi solo in focus.
- **Click sulle preview**: in focus le `<image>` orbitanti di F hanno
  `pointer-events:all` + cursor pointer; click → `readIdx = i`, aggiorna
  pannello. Fuori dal focus restano inerti.
- **Invariato**: intro, zoom 0→1, About (fan), fisica, bordo p5, slider.

## Verifica

Visiva: click su Concept → cerchio a sinistra con 2 preview orbitanti,
la terza in lettura a destra (bordo rough boilante, titolo/testo/immagine,
scroll); click su un'altra preview → swap; click sul cerchio → ritorno, anche
a metà animazione. Interactive/Motion: anello vuoto, unica immagine in lettura.
`node --check` sullo script.
