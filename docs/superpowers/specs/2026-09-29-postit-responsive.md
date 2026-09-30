# Prototipo post-it responsive — telefono, tablet in verticale, proporzioni su desktop

Data: 2026-09-29
Stato: da approvare — punto d'arresto prima dello sviluppo
Punto di partenza: la scheda delle criticità, oggi `docs/superpowers/specs/2026-09-30-postit-responsive-criticita.md` (§4, punti P1.1–4 e P2.5–7)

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

**Livello 2, rivisto il 2026-09-30 su richiesta di Giulia: la foto/video sta al centro della pagina.** Tre blocchi sullo stesso asse orizzontale (y 390, metà del riquadro):

- **Foto/video:** centrata in (600, 390), sopra il copyright; larga 310 unità, i verticali si fermano a 440 di altezza (`PANEL`, `mediaBox`).
- **Cerchio in focus con l'orbita:** a sinistra, alla stessa altezza della foto. In orizzontale resta agganciato al bordo della pagina (`centroFocus`), così l'orbita finisce prima della foto.
- **Titolo, meta e post-it:** a destra (`#read-head` da 66%, larga 29%), centrati in verticale come blocco; il post-it resta largo 240 unità. Niente `transform` per centrarli: isolerebbe il gruppo e titolo e meta in multiply non vedrebbero più la carta.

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

Rivista il 2026-09-30 su richiesta di Giulia: nodi, foto e post-it in colonna, tutto sull'asse centrale. Sostituisce la versione dal mockup "iPhone 17 - 1" (cerchio a sinistra, foto a destra, titolo accanto alla foto).

```
┌──────────────────────┐
│ Giulia Galizzi    ✉  │  <header>: firma · busta dell'email
│ (Juga Space)         │
│ [th]            [th] │  fascia dei nodi: thumb ai lati,
│    ╲   (Suono) ╱     │  cerchio in focus al centro,
│  (A) ╱    ╎     [th] │  About satellite in basso a sinistra
│ ┌────────────────┐   │
│ │                │   │  foto/video al centro, larga quanto la colonna
│ └────────────────┘   │
│      Game Over       │  titolo, centrato
│ 2025 · Visual Artist │  meta, centrato
│   ┌─────────────┐    │  post-it grande, al centro
│   │             │    │
│   └─────────────┘    │
│ ©JugaCreator 2026    │  <footer>
└──────────────────────┘
```

- **Intestazione:** firma a sinistra, a destra una busta viola (SVG, 36×28, area di tocco 44px) al posto dell'indirizzo. Il link e l'`aria-label` restano; sul desktop resta l'indirizzo scritto.
- **Fascia dei nodi:** le prime 350 unità della scena (viewBox largo 540). Cerchio in focus al centro, (270, 172), raggio 60 (scala 1.2, ~45px a 402px). Sotto il cerchio resta libero il passaggio della tratteggiata verso la foto.
- **Thumb:** 110 unità (~82px), ai lati del cerchio, legate a lui dalle tratteggiate. Posti fissi per quante sono: la prima in alto a sinistra, la seconda a destra; con tre (Segno) la terza scende in basso a destra, di fronte ad About.
- **Satelliti:** con una categoria in focus, About sta in basso a sinistra del cerchio (122, 276), coi semi che gli girano attorno. **Con About in focus le tre categorie tornano semi e girano vicino alla sua circonferenza, come attorno al logo all'apertura della pagina** (stessi angoli, stesso giro; raggio 10 unità, centro a 26 dal bordo); come all'apertura, senza tratteggiate.
- **Movimento:** niente orbita per thumb e About satellite: **galleggiano** attorno al loro posto, ±10 unità, periodi di ~8-13 s diversi per ciascuno, e le tratteggiate li seguono. Fermi con "riduci movimento".
- **Scambio:** tocco su una thumb → sale in lettura, e la foto uscente prende il suo posto. Animazioni come sul desktop.
- **Pannello:** colonna sotto la fascia dei nodi, con 30 unità di margine per lato. Foto/video larga 480 unità (verticali e quadrati si fermano a 440 di altezza), poi titolo e meta centrati, poi il post-it (`min(80%, 340px)`), al centro.
- **Cornici:** a mano, come sul desktop (non le cornici bianche del mockup, per scelta di Giulia).
- **Chiusura:** tocco sul cerchio oppure Esc; chi ha scorso fino al post-it deve risalire.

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

### 5.3 Link nel post-it (P2.6)
Rivisto il 2026-09-30 su richiesta di Giulia: via la sottolineatura ondulata, e un link anche per ogni progetto.

- **Dove:** una riga a parte in fondo al testo del post-it. About ha i tre social; ogni progetto ha il suo link (`links` in `READ_CONTENT`). Finché Giulia non dà gli indirizzi, l'etichetta è "Guarda il progetto" e l'url è il segnaposto `LINK_DA_INSERIRE`: il link si vede ma non porta da nessuna parte.
- A riposo: viola `#6155F5` come l'email, senza sottolineatura. Col mouse sopra compare una riga dritta sottile.
- Col Tab: il contorno viola di oggi.
- Sul touch (`pointer: coarse`): padding verticale sui link, che allarga l'area toccabile oltre i 44px senza spostare le righe. Lo stesso vale per l'email.

### 5.4 Scorrimento (P1.3)
`body` passa da `overflow:hidden` a scorrimento verticale, con `overflow-x:clip`. Sul desktop non cambia nulla finché il contenuto sta nella finestra. Se con lo zoom o con testi lunghi non ci sta più, la pagina scorre invece di tagliare.

### 5.5 Continuità del movimento (livello 2, entrambe le impaginazioni)

Dalla revisione visiva del 2026-09-29: scatti all'ingresso nel livello 2 e scambio tra thumb a due tempi. Regole in vigore:

- **Nessun salto al clic.** Ogni cerchio parte da dov'è davvero, non dalla sua ancora fluttuante (al livello 1 molle e collisioni lo tengono fino a ~35 unità lontano da lei), e a chiusura finita la fisica riassorbe lo scarto.
- **Passaggio di consegne senza buchi.** Mentre un'immagine vola (ingresso, scambio, chiusura) il media HTML è nascosto, e ricompare pieno nello stesso fotogramma in cui la copia SVG sparisce. Il media non sfuma mai, e il pannello non sfuma più con `focusT`: sfuma solo il testo, con `.swapping`. La cornice della foto è sempre piena.
- **Scambio in una sola sequenza (750 ms, ease-in-out).** Uscente ed entrante si muovono insieme e si incrociano, con l'entrante sopra per tutto il tragitto. Cornice (margine 0 → 8) e tratteggiata cambiano forma con loro, da thumb a foto e viceversa. Prima erano due fasi in fila (frena fino a fermarsi, poi riparte) con un cambio di strato a metà.
- **Volo d'ingresso e chiusura in ease-in-out** (era lineare, e si fermava di colpo).
- **Inversione da dove si è.** Un tocco sul cerchio a metà ingresso chiude subito, e uno a metà chiusura riapre subito: il volo riparte dall'immagine dov'è. Prima la chiusura a metà ingresso andava in coda, e l'immagine atterrava, il post-it si incollava e subito si staccava.
- **Un `<video>` per progetto**, creato la prima volta che va in lettura. Cambiare la sorgente di un video in riproduzione blocca il thread principale per ~100 ms (misurato): capitava al clic, proprio mentre l'immagine partiva. Ora chi esce va solo in pausa.
- **Etichette dei satelliti:** il nome lascia il posto all'iniziale spegnendosi e riaccendendosi attorno a metà transizione. Il corpo scala a decimi di px, non più a gradini di 1px.

Verifica (Chrome DevTools, 402×874 e 1440×900): 60 fps costanti in ingresso, scambi e inversioni; zero fotogrammi senza immagine; zero salti al clic; unico fotogramma lungo (33 ms) alla prima creazione di un video.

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
