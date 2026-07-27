# Mini-preview immagini al posto dei dot satellite (prototipo v3)

Data: 2026-07-19
Stato: punto 1 approvato; punto 2 abbozzato, da progettare dopo verifica visiva del punto 1
File target: `design-prototype/style-prototipe/roughjs_intro_logo_to_about_v3.html` (in place)

## Punto 1 — approvato

### Requisito

Interactive, Concept e Motion non mostrano più i dot arancioni orbitanti ma
direttamente le mini-preview delle loro immagini, di dimensione paragonabile ai
dot, con una cornice rough leggera (come le cornici della modalità selezione).
Parametro UI per la grandezza.

### Decisioni

- **Forma**: thumbnail rettangolari col rapporto d'aspetto reale dell'immagine.
- **About**: resta com'è (dot arancioni, selezione attuale con giulia.jpg).
- **Modalità selezione dei tre**: invariata per ora (il punto 2 la sostituirà).

### Design

- Stesse posizioni orbitanti dei dot: `satPoints` (anello `RING_R`, spin
  `ORBIT_SPEED`).
- `PREV_SIZE` (lato lungo, px): slider "grandezza preview" 8–64, step 2,
  default 10 (≈ diametro dot attuale). Live, non invalida nulla: le dimensioni
  si calcolano al draw dal rapporto `im.w/im.h` già presente nei sat.
- `<image>` **persistenti**: create una volta per orbitante (una per immagine,
  `n.prevEls`) in un layer `prevLayer` subito sopra `boilGroup`; riposizionate
  ad ogni render, mai ricreate (niente flicker).
- **Cornice**: `rc.rectangle` attorno a ogni thumbnail in `boilGroup` ad ogni
  tick di boil — `strokeWidth 1.5`, roughness ~1.6, seed per-satellite (stesso
  schema dei dot). "Leggera" rispetto alle cornici della selezione (2.5).
- **Visibilità**: stessa regola dei dot (`vr ≥ R·0.5`, mai sul logo in intro);
  opacità di immagini e cornici = `morphT` → compaiono in dissolvenza durante
  lo zoom. `display:none` quando nascoste.
- I dot arancioni restano solo su About.

### Verifica

Visiva nel browser: in live i tre cerchi mostrano thumbnail orbitanti bordate
(Concept 3, gli altri 1), slider reattivo, comparsa in dissolvenza col morph,
About invariato, selezione invariata. `node --check` sullo script.

## Punto 2 — approvato (punto 1 verificato visivamente)

### Decisioni

- **Layout livello 2**: immagini grandi incorniciate sull'anello attorno al
  cerchio ingrandito, collegate ad esso da tratteggiate (come il livello 1).
- **Ritorno**: click sul cerchio centrale ingrandito → zoom inverso.
- **Altri cerchi** (About + 2): dissolvenza durante lo zoom in avanti (con
  tratteggiate e satelliti), ricompaiono al ritorno.
- Lo stato `selected` sparisce per i tre cerchi; **resta solo su About**
  (comportamento invariato, deciso al punto 1).

### Design

Nuova fase `focus` con `focusNode` (cerchio cliccato F), `focusT` 0→1 guidato
dal tempo su `GROW_MS` (stesso slider "durata zoom"), `focusDir` per lo zoom
inverso. `easeOutCubic`, simultaneo su tutti gli effetti:

- **F**: `scale = 1 + (INTRO_FACTOR−1)·focusT` (a 1 = dimensione logo livello
  0) e migra dall'ancora fluttuante al CENTER (lerp con focusT — il ritorno
  ripercorre lo stesso tragitto). `pinned` durante tutta la fase (fuori da
  molle/collisioni; guardia in updateIntro per non fargli riprendere il morph
  di livello 0/1).
- **Preview di F**: stesse `<image>` persistenti; raggio anello
  `RING_R → ORBIT_R` e lato lungo `PREV_SIZE → dimensione piena (SAT_BASE)`
  interpolati con focusT (zoom radiale: il raggio cresce sempre, mai attraverso
  il cerchio). Lo spin continua. Tratteggiata rough da bordo di F al bordo
  interno di ogni immagine, opacità = focusT.
- **Dissolvenza del resto**: cerchi, etichette, dot/preview e tratteggiate di
  About e degli altri due con opacità ×(1−focusT); hit disattivati
  (r=0) durante il focus, click possibile solo su F.
- **Fine ritorno** (`focusT` torna 0): `pinned` off, velocità zero, fase
  `live` — la fisica riprende dall'ancora.
- **Reduced motion**: salto immediato allo stato finale in entrambe le
  direzioni (growStart arretrato, stesso schema dello zoom di livello 0).
- ↻ riavvia intro azzera anche lo stato focus.

### Verifica

Visiva: click su Concept → cresce al centro a dimensione logo mentre About/
Interactive/Motion sfumano e le 3 preview si allargano sull'anello con
tratteggiate; click sul cerchio → tutto torna. Idem per gli altri due, con
qualunque fase di spin. About: selezione invariata. `node --check`.
