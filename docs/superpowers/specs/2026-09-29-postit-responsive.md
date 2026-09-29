# Prototipo post-it responsive — telefono, tablet in verticale, proporzioni su desktop

Data: 2026-09-29
Stato: da approvare — punto d'arresto prima dello sviluppo
Punto di partenza: `docs/superpowers/specs/2026-09-29-postit-prova-criticita.md` (§4, punti P1.1–4 e P2.5–7)

## 1. Richiesta e perimetro

> "crea una versione di `design-prototype/postit-prova.html` in cui applichiamo le soluzioni proposte — attività responsive del prototipo post-it"

Scelte confermate da Giulia prima della spec:

| Domanda | Scelta |
|---|---|
| Perimetro | **P1 + P2 proporzioni**: P1.1–4 (layout in verticale, post-it elastico, pagina che scorre, firma/email/copyright in fasce proprie) e P2.5–7 (testi in `clamp`, link social viola, email più leggera) |
| Livello 2 su telefono | **Colonna con le thumb sotto la foto**: cerchio piccolo in alto come intestazione, poi foto/video, thumb in fila, titolo, meta, post-it |
| Livello 1 su telefono | **Triangolo allungato**: la costellazione del desktop su un'ellisse più alta che larga |

**Fuori perimetro**, e restano nella scheda delle criticità: pausa delle animazioni, `aria-hidden` sui layer decorativi, annunci `aria-live` (P2.8–10), e tutte le rifiniture P3. Due di queste arrivano comunque come effetto collaterale, senza lavoro in più: la mail passa prima della scena nel DOM, quindi anche nell'ordine del Tab (P3.17), e intestazione, scena e piè di pagina diventano `header` / `main` / `footer` (P3.15 in parte: l'`<h1>` resta fuori).

## 2. File

- **Nuovi:** `design-prototype/postit-responsive.html` e `design-prototype/postit-responsive.js`, copie di `postit-prova.*` con le modifiche. Usano gli stessi asset (`background.jpg`, `postit.png`, `video/`, `../app/public/…`).
- **Non si toccano:** `postit-prova.*`, che resta il "prima" da confrontare, e `app/`.
- **Branch:** `feat/postit-responsive`, come vuole il flusso `/attivita`.

## 3. Due impaginazioni, un solo punto di rottura

```
(orientation: portrait), (max-width: 899px)   →  "colonna"
altrimenti                                     →  "scena" (il desktop di oggi)
```

La stessa media query vale nel CSS e in JS (`matchMedia`, ricalcolata su `change`). Rientrano nella colonna il telefono e il tablet in verticale, lo zoom al 200% di un 1440×900 (720×450) e il telefono in orizzontale.

**Compromesso dichiarato:** su un telefono in orizzontale (per esempio 844×390) la colonna è più alta dello schermo, quindi anche il livello 1 scorre. L'alternativa, cioè la scena del desktop a quell'altezza, darebbe cerchi da 50px ed etichette da 10px, e firma ed email tornerebbero a sovrapporsi.

### 3.1 Scena (desktop, ≥ 900px in orizzontale)

Resta com'è oggi, viewBox 1200×780. Le modifiche sono tre, tutte in §5: testi in `clamp`, post-it elastico, email e link. A 1440×900 nulla cambia, a parte l'email da 32 a 24px. A 1280×720 e 1024×640 i testi di pagina scendono in proporzione al riquadro, com'era l'obiettivo di P2.5.

### 3.2 Colonna (telefono, tablet in verticale, zoom)

```
body (scorre)
└ #stage-inner  larga min(100vw, 600px), centrata, flex in colonna
  ├ <header>   firma a sinistra · email a destra (a capo se non ci stanno)
  ├ <main id="scene">   i due SVG + #read-panel
  └ <footer>   copyright
```

- **Sfondo:** `#stage-bg` passa a `position:fixed` in entrambe le impaginazioni. Sul desktop non cambia nulla perché lì la pagina non scorre; nella colonna la scansione resta ferma mentre il contenuto scorre sopra, come un foglio sul quaderno.
- **Coordinate della scena:** viewBox largo **540** unità. A 390px ogni unità vale 0,72px, quindi un cerchio (R 50) misura ~72px, il cerchio di tocco (R+8) ~84px e le etichette (20 unità) ~14px. L'altezza del viewBox la calcola il JS: è lo spazio lasciato da intestazione e piè di pagina, con un minimo di **780** unità. Sotto quel minimo la pagina scorre. `W`/`H` passano da `const` a `let`, e con loro `CENTER`, i limiti della fisica e le posizioni base.
- **Altezza che cambia per la barra degli indirizzi del telefono:** `H` si ricalcola solo quando cambia la larghezza, quando cambia l'impaginazione o quando l'altezza varia di oltre 120px. Altrimenti la costellazione sobbalzerebbe a ogni scorrimento.

## 4. I tre livelli nella colonna

### Livello 0
Il logo sta al centro della scena, con gli stessi rapporti di oggi: a 390px è largo ~245px (L0_SCALE 3.4 × R 50). Nessun'altra modifica. L'invito all'azione (P3.11) è fuori perimetro.

### Livello 1 — triangolo allungato
- About sta un po' sotto la metà della scena (`H/2 + ry/4`), così il triangolo, che è più alto sopra che sotto, risulta centrato.
- Le categorie stanno sull'ellisse `rx 175`, `ry = min(340, (H/2 − 150) / 0,75)`, agli stessi angoli di oggi (−90°, 30°, 150°). A 390×844 la tratteggiata verso la categoria in alto è di ~245px, quelle verso le categorie in basso di ~230px.
- **Molle:** oggi la lunghezza di riposo di ogni `categoryLink` è `ORBIT_R` per tutti. Diventa la distanza tra le posizioni base, calcolata per ogni legame. Sul desktop il risultato è identico, perché lì tutte le distanze valgono `ORBIT_R`.
- **Galleggiamento:** ±30 unità in orizzontale e ±50 in verticale (oggi ±90 su entrambi), perché i cerchi non sbattano contro i bordi stretti.
- Trascinamento, `projectDot`, `toggleIcon` e tratteggiate restano come oggi.

### Livello 2 — colonna di lettura

```
┌──────────────────────┐
│ Giulia Galizzi  mail │  <header>
│ (Juga Space)         │
├──────────────────────┤
│  (Suono) ╌╌╌╌╌╌ (A)  │  intestazione della scena (SVG, ~180 unità)
│     ╎                │
│ ┌──────────────────┐ │  foto / video, larghezza della colonna
│ │                  │ │
│ └──────────────────┘ │
│ [th] [ ░ ] [th]      │  thumb in fila (il posto di quella in lettura resta vuoto)
│                      │
│ Game Over            │  titolo
│ 2025 · Visual Artist │  meta
│    ┌─────────────┐   │  post-it, altezza automatica
│    │             │   │
│    └─────────────┘   │
├──────────────────────┤
│ ©JugaCreator 2026    │  <footer>
└──────────────────────┘
```

- **Intestazione:** il `focusNode` (raggio 45, come oggi) sta in alto a sinistra, a ~(70, 90) unità.
  - Se è in focus una categoria, About diventa satellite in alto a destra, sulla stessa riga, coi suoi due semi che gli girano attorno, legato dal `categoryLink` tratteggiato.
  - Se è in focus About, le tre categorie diventano satelliti con l'iniziale, disposte a ventaglio a destra, ognuna col suo `categoryLink`. Le posizioni sono scelte perché nessuna tratteggiata passi sopra un altro cerchio.
  - I satelliti **non girano più in orbita** attorno al cerchio: su uno schermo piccolo sarebbe movimento senza scopo. Restano vivi il tratto a mano e la rotazione dei semi attorno ad About.
- **Foto/video:** larghi quanto la colonna. I verticali (BLE BLE, 9:16) si fermano a 480 unità di altezza e sono centrati. La tratteggiata dal cerchio alla foto e la cornice rough attorno alla foto restano, e le calcola già oggi il codice dal rettangolo DOM.
- **Thumb in fila:** sotto la foto, in un contenitore `#read-thumbs` che occupa il posto nel flusso, e il JS ne legge la posizione.
  - Ogni thumb sta in una cella quadrata da 88 unità (~63px a 390, sopra i 44px richiesti per il tocco), con 14 unità tra una cella e l'altra.
  - Le celle hanno ordine fisso: la cella della thumb in lettura resta vuota, segnata da una cornice rough tratteggiata leggera. Fa da indicatore di "quale sto leggendo" e permette che durante lo scambio uscente ed entrante abbiano sempre il loro posto.
  - Le tratteggiate thumb→cerchio del desktop qui non ci sono: attraverserebbero la foto.
  - About ha una sola immagine, quindi non ha la fila.
  - Quando la foto nuova cambia proporzioni, la fila si sposta: la posizione verticale delle thumb la insegue a molla, così non salta.
- **Animazioni:** ingresso (dot → foto), scambio (foto ↔ cella) e chiusura (foto → dot) restano quelle di oggi. Cambiano solo i punti d'arrivo: la cella nella fila al posto del punto sull'orbita.
- **Titolo, meta, post-it:** nel flusso, sotto la fila. Il post-it è largo `min(85%, 360px)`, spostato un po' a destra come un foglietto appoggiato, e alto quanto serve (§5.2). La pagina scorre fino al copyright.
- **Chiusura:** tocco sul cerchio in alto oppure Esc. **Limite noto:** chi ha scorso fino al post-it deve risalire per chiudere. Un pulsante "torna alla mappa" sempre visibile sarebbe una scelta di design nuova, quindi la propongo a parte se serve.

## 5. Valido in entrambe le impaginazioni

### 5.1 Testi in `clamp` (P2.5, P2.7)
`#stage-inner` diventa `container-type:inline-size`. Il minimo in px garantisce che il testo cresca con lo zoom (WCAG 1.4.4). Il massimo è il valore di oggi, raggiunto quando il riquadro è largo ~1230px, cioè dal 1440×900 in su.

| Testo | Oggi | Nuovo |
|---|---|---|
| Firma "Giulia Galizzi" | 32px | `clamp(20px, 2.6cqw, 32px)` |
| "(Juga Space)" | 24px | `clamp(16px, 1.95cqw, 24px)` |
| Email | 32px | `clamp(16px, 1.95cqw, 24px)` — più leggera della firma (P2.7) |
| Titolo del progetto | 42px | `clamp(28px, 3.4cqw, 42px)` |
| Meta | 24px | `clamp(16px, 1.95cqw, 24px)` |
| Copyright | 18px | `clamp(13px, 1.46cqw, 18px)` |
| Testo del post-it | 16px | 16px, invariato: è testo di lettura e non scende sotto i 16 |

Nella colonna gli stessi `cqw` si misurano sulla colonna (≤ 600px), quindi i valori finiscono vicino ai minimi: firma ~20px, email 16px, titolo 28px.

### 5.2 Post-it elastico (P1.2)
La causa vera, trovata leggendo il CSS: `aspect-ratio` fa **già** crescere il riquadro quando il testo non ci sta. Lo sfondo però è `center/contain`, cioè resta nelle sue proporzioni e al centro, e il testo sembra uscire dal foglietto.
- Lo sfondo passa a `100% 100%`: il foglietto si allunga col riquadro. Alle proporzioni naturali, cioè sempre sul desktop tranne i casi limite, l'immagine è identica a oggi.
- `aspect-ratio` resta come **altezza minima**.
- Il padding oggi è `clamp(1.2rem, 5vw, 2.4rem)`, cioè legato alla finestra. Diventa `clamp(1.2rem, 17cqw, 2.4rem)` misurato sul post-it stesso (`container-type` su `#read-body`, padding su `.postit-testo`). Da 1280 in su vale 2.4rem come oggi; più in basso si stringe col foglietto invece che con la finestra.
- Le copie a fasce dell'animazione "carta che si incolla" clonano `#read-body` e ne ereditano le regole, perché `container-type` e sfondo stanno nello stile inline.

### 5.3 Link social (P2.6)
- A riposo: viola `#6155F5` come l'email, con una sottolineatura ondulata sottile (`wavy`, 1.5px), la cosa più vicina a un segno a penna senza immagini. Resta riconoscibile come link e non si confonde col tratteggio che la mail usa per il focus.
- Col Tab: il contorno viola di oggi.
- Sul touch (`pointer: coarse`): padding verticale sui link, che allarga l'area toccabile oltre i 44px senza spostare le righe. Lo stesso vale per l'email.

### 5.4 Scorrimento (P1.3)
`body` passa da `overflow:hidden` a scorrimento verticale, con `overflow-x:clip`. Sul desktop non cambia nulla finché il contenuto sta nella finestra. Se con lo zoom o con testi lunghi non ci sta più, la pagina scorre invece di tagliare.

## 6. Cosa non si rompe (dalla scheda, §5)
Inchiostro in `multiply` e foto a colori pieni su `#stage-foto`, post-it scansionato con ombra sulla sagoma e testo ruotato di 2,3°, livello 2 del desktop dal mockup, sfondo che copre sempre la finestra, contrasti (nessun colore cambia), tastiera (Tab per livello, Invio/Spazio, Esc, focus che torna), `prefers-reduced-motion`.

## 7. Criteri di accettazione
Come §6 della scheda, sul nuovo file e con About (testo più lungo, coi link) e planetRock (video):

- **1440×900:** identico a `postit-prova.html`, tranne l'email a 24px e i link social viola.
- **1280×720, 1024×640:** stessa composizione; testi di pagina un po' più piccoli, proporzionati al riquadro; niente che si tocchi.
- **768×1024, 390×844 (touch):** tutto il testo leggibile e dentro il foglietto, link raggiungibili, nessuna sovrapposizione tra firma, email, titolo e copyright, aree toccabili ≥ 44px, livello 1 a triangolo, livello 2 in colonna, scambio thumb ↔ foto funzionante col tocco.
- **720×450 (zoom al 200%):** colonna, niente di tagliato, la pagina scorre.
- **Solo tastiera:** percorso 0 → 1 → 2 → scambio → Esc invariato, con l'email ora prima dei cerchi.
- **Riduci movimento:** tutto fermo come oggi, in entrambe le impaginazioni.
- **Console:** zero errori, zero richieste fallite.

Verifica con Chrome DevTools MCP sul prototipo servito da `python -m http.server 8765`, con screenshot a ogni misura e a ogni livello, da mostrare a Giulia prima del commit del codice.

## 8. Rischi
- **Clic sulle thumb sotto l'altezza del viewBox.** Nella colonna il contenuto supera l'altezza calcolata della scena. Per questo i due SVG coprono tutto `#scene`, e il viewBox si riallinea alla sua altezza con un `ResizeObserver`, invece di affidarsi a `overflow:visible` anche per i clic.
- **Cambio d'impaginazione a metà** (tablet ruotato): i nodi vengono riportati alle nuove posizioni base senza animazione. Se succede al livello 2, la lettura resta aperta e si riallinea.
- **Peso del JS:** il file cresce di un centinaio di righe per le posizioni della colonna. Nessuna dipendenza nuova.
