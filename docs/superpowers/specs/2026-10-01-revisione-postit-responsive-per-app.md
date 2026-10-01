# Revisione del prototipo post-it responsive, in vista di `app/`

**Data:** 2026-10-01 · **Oggetto:** `design-prototype/postit-responsive.html` + `.js` (branch `feat/postit-responsive`, con le revisioni dell'01/10 non ancora committate) · **Scopo:** capire cosa del prototipo passa così com'è nel sito definitivo (`app/index.html`, `app/src/`), cosa va corretto prima e cosa va ripensato nella struttura.

Fonti: prove nel browser a 1440×900 e 402×874 durante le revisioni dell'01/10, contrasti misurati sui colori reali di `background.jpg` e `postit-2.png`, scheda delle criticità `2026-09-30-postit-responsive-criticita.md` (i punti già lì sono citati, non ripetuti).

---

## 1. Impressione generale

Il prototipo ha trovato la sua voce: un quaderno vero, inchiostro in multiply, tutto disegnato a mano (cornici, frecce, sottolineature, ×, icone), e un sistema di movimento coerente in cui le cose crescono e si rimpiccioliscono invece di comparire e sparire. È pronto come **riferimento di design**. Non è pronto come **base di codice**: un file di 2.500 righe, misure duplicate tra CSS e JS da tenere allineate a mano, asset pesanti e alcune scelte di comportamento (pausa ricordata, zoom e post-it su telefono) che vanno decise prima di riscriverle.

## 2. Prima impressione (2 secondi)

- **Livello 0.** L'occhio va al logo giallo con lo scarabocchio vivo, poi a "open me". Giusto: è una firma d'apertura e dice cosa fare.
- **Livello 1.** La costellazione si legge subito come mappa. "open" e "drag" guidano senza istruzioni scritte.
- **Livello 2, desktop.** Tre colonne leggibili: costellazione a sinistra, foto al centro (attira l'occhio per prima, giusto), titolo, meta e post-it a destra.
- **Livello 2, telefono.** Una colonna lunga: nodi, foto, testo, post-it. Funziona, ma il post-it arriva quasi sempre sotto la piega (vedi §3).

## 3. Usabilità

| Problema | Gravità | Raccomandazione |
|---|---|---|
| **La pausa resta salvata nel browser** (`localStorage 'juga-pausa'`). Chi l'ha premuta una volta ritrova al ricaricamento un sito fermo, e non capisce perché (è successo in revisione). | 🔴 Critico | Nel sito vero non ricordarla tra le visite, o ricordarla solo nella sessione. Se resta, la pagina deve dichiararlo: l'icona ▶ da sola non basta. |
| **Post-it su telefono:** entra ed esce volando dall'alto a destra della *finestra*. Al livello 2 il post-it è quasi sempre sotto la piega, quindi un foglio attraversa la foto e scende fuori schermo, o vola via senza che lo si veda. | 🟡 Medio | Nella colonna avviare l'entrata quando il post-it entra nella finestra (IntersectionObserver), o farlo arrivare dal lato più vicino. Il gesto resta quello del post-it vero. |
| **Zoom su telefono quasi inutile:** le foto orizzontali crescono del ~3% (sono già larghe quanto la colonna). Si vede solo l'ombra. | 🟡 Medio | Decidere: zoom solo per i media verticali, oppure su telefono uno zoom che usa tutta l'altezza (foto ruotata o a tutta finestra). Almeno non promettere `zoom-in` col cursore dove non succede nulla. |
| Il livello 0 non si può rivedere senza ricaricare. | 🟢 Minore | Scelta già presa (STATUS). Da confermare nel sito vero: se la firma è un'apertura una tantum, il logo nella firma potrebbe riportarci. |
| I link del post-it si riconoscono solo dal colore; la sottolineatura c'è solo in hover, quindi su touch mai. | 🟡 Medio | Già P2.22. Una freccia ↗ c'è; serve anche un segno a riposo (sottolineatura a mano sempre visibile, più leggera) o un viola più scuro. |
| `projectDot` del livello 1 piccolissimi (10 unità). | 🟢 Minore | Già P3.13. Nel sito vero: decorativi e non toccabili, oppure più grandi. |
| Contenuti provvisori: VTwo, Flower, Double Impression, Short Stories, Blood Eye. | 🟡 Medio | Attività 6. Non pubblicare con testi segnaposto. |

## 4. Gerarchia visiva

- **Cosa vede prima l'occhio:** al livello 2 la foto, a colori pieni sul quaderno in multiply. Corretto: è il lavoro.
- **Ordine di lettura (desktop):** foto → titolo (Handbold 42px) → meta → post-it → "back to the map". Il cerchio in focus a sinistra fa da segnalibro. Buono.
- **Enfasi:** la firma rossa in alto a sinistra pesa quanto il titolo del progetto: va bene come marchio, ma con due rossi vicini (vedi §5) la gerarchia si confonde un poco.
- **Il post-it** porta il testo più lungo con il carattere più piccolo (Myfont2 16px, interlinea 1,55, ~30 caratteri a riga). Si legge, ma è al limite per un carattere a mano. Nel sito vero non scendere sotto 16px e non allungare i testi oltre le ~150 battute attuali.

## 5. Coerenza

| Elemento | Incoerenza | Raccomandazione |
|---|---|---|
| **Rossi** | Firma `#F2333D`, hover e selezione `#FF434A`: due rossi quasi uguali con ruoli diversi. | Uno solo, oppure due chiaramente diversi. Nel sito vero diventano token. |
| **Viola** | `#6155F5` fa da riempimento dei nodi *e* da colore dei link/mail. Va bene (tutti interattivi), ma sul post-it non passa il contrasto. | Token `--viola` e una variante `--viola-scuro` per il testo piccolo su giallo. |
| **Curve e durate** | Nel JS convivono almeno sei curve (easeOutCubic, easeInOutCubic, ease-out-quart, ease-in-quart, easeInCubic, `ease-out`) e durate da 120 a 1600 ms, definite dove servono. Il risultato è coerente solo perché le revisioni le hanno allineate a mano. | Nel sito vero un modulo di movimento con pochi token: *passaggio* (livelli, cambio focus: 1600, easeOutCubic), *scambio* (thumb, zoom: 750, easeInOutCubic), *posa* (post-it, appiattimento), *via* (uscite, ease-in). Ogni animazione nuova sceglie un token. |
| **Disegni a mano** | Cornici, frecce, ×, sottolineature e invito sono SVG o rough.js; mail, play e pausa sono PNG. | Va bene per ora (sono disegni di Giulia). Nel sito vero valutare il ricalco in SVG: nitidi a ogni densità e più leggeri. |
| **Misure doppie** | Punto di rottura (`MQ_COLONNA` e media query), `paginaVB()` gemella di `#stage-bg`, `FASCIA_COLONNA` gemella del `margin-top` di `#read-panel`: commentate "vanno cambiate insieme". | Nel sito vero una fonte sola: il JS legge le custom property CSS o le scrive lui. Sono esattamente il tipo di parametro che `schema.ts` (attività 3) deve contenere. |

## 6. Accessibilità

**Contrasti** (misurati sul colore medio della carta `rgb(231,227,216)` e del post-it `rgb(233,211,151)`):

| Testo | Rapporto | Esito |
|---|---|---|
| Inchiostro `#404040` su carta | 8,1:1 | ✅ |
| Inchiostro su post-it | 7,0:1 | ✅ |
| Etichette bianche su nodo viola | 5,1:1 | ✅ |
| `#1a1a1a` su corallo (hover/selezionato) | 5,1:1 | ✅ |
| Viola link/mail su carta | 4,0:1 | ✅ solo per testo grande (mail a 24px); ❌ sotto, quindi su telefono stretto (clamp minimo 16px) |
| **Viola dei link sul post-it** (16px) | **3,45:1** | ❌ (P2.22, peggiorato col post-it nuovo) |
| Firma rossa `#F2333D` su carta | 3,1:1 | ✅ appena, solo perché grande; al minimo del clamp (20px) è al limite |
| `#404040` su corallo | 3,0:1 | ❌: è il motivo per cui le etichette su corallo restano `#1a1a1a`, da mantenere |

**Aree di tocco:** pausa 44/48px ✅, busta della mail 44px ✅, × dello zoom 44px ✅, link del post-it allargati a ≥44px su touch ✅, thumb ~72px su telefono ✅, `projectDot` ❌ (P3.13).

**Movimento:** "riduci movimento" rispettato ovunque (niente loop, transizioni istantanee, × e frecce già disegnate). La pausa soddisfa il requisito di fermare il movimento automatico oltre i 5 secondi. ✅

**Lettori di schermo:** aperti P2.9 (etichette SVG lette), P2.10 (cambi di livello non annunciati), P3.15 (manca `<h1>`), P3.16 (`alt` = titolo). Il dialogo dello zoom ha `role="dialog"`, `aria-modal` e il focus sulla ×. ✅

## 7. Cosa funziona

- **Una metafora sola, tenuta fino in fondo:** quaderno, inchiostro, foto appoggiate, post-it, frecce a matita. Nessun elemento da interfaccia generica.
- **Movimento come sistema:** i nodi crescono e si rimpiccioliscono, la foto si solleva, il post-it si posa e si stacca. Niente dissolvenze di comodo.
- **Due impaginazioni vere**, non una scena rimpicciolita: la colonna su telefono è progettata, con orbita, fascia dei nodi e piè di pagina suoi.
- **Coda dei clic, cronologia, Esc, gesto indietro:** il sito non si rompe se lo si tocca durante un'animazione. Va portato in `app/` così com'è.
- **Accessibilità di base già curata:** focus visibile e coerente (tratteggio viola), riduci movimento, aree di tocco, nuova scheda dichiarata.

## 8. Priorità per il passaggio ad `app/`

1. **Decidere tre comportamenti prima di scrivere codice.** Pausa ricordata o no; zoom su telefono (sì, no, solo verticali); da dove entra il post-it nella colonna. Sono scelte di Giulia: sbagliarle nel prototipo costa poco, nel sito vero si portano dietro.
2. **Una fonte sola per misure e movimento.** Punto di rottura, geometria della pagina, fascia della colonna, durate e curve: tutto in `schema.ts` (attività 3), letto da CSS e JS. È il pezzo che oggi rende il prototipo fragile ("vanno cambiati insieme").
3. **Peso, prima del primo deploy pubblico** (attività 2):
   - p5.js (~1 MB) serve solo allo scarabocchio del livello 0: va riscritto in SVG/JS puro;
   - `postit-2.png` 560 KB → WebP/AVIF (~60 KB);
   - `background.jpg` 422 KB → WebP a più risoluzioni;
   - video ~11 MB in tutto: `preload="none"` e caricamento solo in lettura, copertina come poster.
4. **Struttura del codice:** il JS del prototipo va diviso nei moduli della spec madre, non copiato.

   | Parte del prototipo | Modulo |
   |---|---|
   | stato dei livelli e coda dei clic | `engine/state` |
   | fisica, galleggiamento, orbite | `engine/physics` |
   | disegno rough, cornici, invito, × | `render/` |
   | contenuti (`READ_CONTENT`, `VIDEO`, link) | `content/`, attività 6 |
   | post-it, zoom | `render/` con i token di movimento del punto 2 |

   La regola stato → layout → render di `app/CLAUDE.md` oggi è violata ovunque (`drawBoil`, `disegnaZoom` leggono lo stato, calcolano tempi e disegnano): il passaggio è il momento di separarli.
5. **Accessibilità da chiudere nel sito vero, non nel prototipo:**
   - P2.22 (viola più scuro per i link sul post-it, colore da confermare);
   - P2.9 e P2.10 (`aria-hidden` sulle etichette SVG, `aria-live` sui cambi di livello);
   - P3.15 (`<h1>`, che può essere la firma) e P3.16 (`alt` descrittivi, coi contenuti veri).
6. **Unificare i rossi** e fissare la palette come token (carta, inchiostro, viola, viola scuro, corallo, giallo logo).

## 9. Cosa passa ad `app/` così com'è

Come design: impaginazione desktop e colonna, palette, caratteri (Handbold + Myfont2), tutti i disegni a mano, comportamento dei tre livelli, inviti "open me" / "open" / "drag", foto che si solleva con la costellazione che si rimpicciolisce, post-it che si posa e si stacca, uscita di About uguale a quella delle categorie, coda dei clic e cronologia.

Come codice di riferimento (da riscrivere nei moduli, non da copiare): `paginaVB`, `spazioZoom`/`misuraScosta`, `costruisciFasce`/`stickPostit`/`staccaPostit`, `geometriaCta`/`disegnaUnaCta`, `cambiaFocus`, la gestione di `history`.
