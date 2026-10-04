# Criticità del prototipo post-it — scheda unica (responsive, fruibilità, accessibilità)

**Data:** 2026-09-30 · **Versione esaminata:** `feat/postit-responsive` @ `4a4d481` più le modifiche del 30/09 non ancora committate (foto al centro, colonna del livello 2, link dei progetti): `design-prototype/postit-responsive.html` + `postit-responsive.js`
**Sostituisce:** `2026-09-29-postit-prova-criticita.md`, l'audit di `postit-prova` su `main` @ `323e3dc`. Si recupera con `git show 4313242:docs/superpowers/specs/2026-09-29-postit-prova-criticita.md`. I punti 1–19 tengono il loro numero, perché la spec `2026-09-29-postit-responsive.md` li cita; i punti nuovi partono da 20.
**Origine:** 29/09, audit WCAG 2.1 AA e critica di design su `postit-prova` (Chrome, sette misure di finestra). 30/09, critica di design su `postit-responsive` (Chrome DevTools MCP, sette misure, tre livelli, contrasti misurati sulla scansione del post-it). 04/10, critica del percorso su `postit-responsive` @ `09cb9d3` più il lampeggio automatico del "−" non ancora committato (Chrome DevTools MCP, 1440×900 e 390×844 touch, tre livelli): punti 28–36. Le righe citate in quei punti si riferiscono a questa versione.
**Destinatario:** un agente in un'altra sessione (`impeccable`, `analista`, `sviluppatore`) che deve correggere il prototipo, oppure Giulia. È il punto di partenza, non la spec: la spec dell'attività va scritta a parte e confermata da Giulia prima di scrivere codice.

Legenda: ✅ risolto · ◐ in parte · ⬜ aperto · 🆕 nuovo del 30/09 · 🧭 nuovo del 04/10 (ambiguità del percorso)

Gli stati nelle tabelle sono quelli del 30/09: quelli aggiornati dopo le revisioni stanno in `STATUS.md`.

---

## 1. Contesto indispensabile

- **Cosa è:** il portfolio Juga Space, una mappa di nodi su tre livelli (0 apertura col logo → 1 costellazione di categorie → 2 lettura di un progetto). Nomenclatura e livelli: `CLAUDE.md` della root, sezione "Nuovo progetto — livelli 0-1-2".
- **Il prototipo:** `design-prototype/postit-responsive.html` + `postit-responsive.js` (~1740 righe), copia di `postit-prova.*` con le due impaginazioni della spec `2026-09-29-postit-responsive.md`, sul branch `feat/postit-responsive`. `postit-prova.*` resta il "prima" da confrontare e non si tocca; `app/` nemmeno: il prototipo ci arriva solo dopo l'approvazione.
- **Come aprirlo:** serve un server (i font caricati da `file://` vengono bloccati). Dalla root: `python -m http.server 8765` → `http://localhost:8765/design-prototype/postit-responsive.html`.
- **Come è costruito:** due impaginazioni con lo stesso punto di rottura, `(orientation: portrait), (max-width: 899px)`, nel CSS e in `MQ_COLONNA` (`postit-responsive.js:17`). Vanno cambiati insieme.
  - **Scena** (desktop in orizzontale): riquadro 1200×780 a proporzioni fisse (`--sw = min(100vw, 153.846vh)`), centrato nella finestra. Due SVG con lo stesso viewBox: `#stage` in `multiply` (inchiostro, cerchi, cerchi di clic) e `#stage-foto` a fusione normale (foto e thumb). Sopra c'è `#read-panel`, coi figli in % del riquadro. Firma, email e copyright stanno in % del riquadro, coi testi in `clamp` su `--sw`.
  - **Colonna** (telefono, tablet in verticale, zoom forte): `#stage-inner` largo al massimo 600px, in colonna `header` / `main` / `footer`. Il viewBox è largo 540 unità e alto quanto lo spazio tra intestazione e piè di pagina, almeno `H_MIN_COLONNA` = 780. Al livello 2 la scena cresce col pannello di lettura e la pagina scorre.
  - **Vincolo del multiply:** niente `container-type` né `transform` sui gruppi che contengono testo in multiply, perché li isolerebbero e l'inchiostro non vedrebbe più la carta. Per questo i `clamp` usano `--sw` e non `cqw`.
- **Regole del progetto:** tutto in italiano (codice, commenti, messaggi). Il metodo è proponi → conferma → esegui. Il codice si committa **solo dopo la verifica visiva di Giulia**. Leggere `STATUS.md` prima di iniziare.

## 2. Verdetto in una riga

Con `postit-responsive` il prototipo è **fruibile a tutte le misure provate**: i quattro P1 della scheda del 29/09 sono risolti. Restano da sistemare **l'uscita dalla lettura su telefono** (il gesto indietro esce dal sito), **un post-it troppo grande per il suo testo** e **il contrasto dei link viola**, oltre al blocco lettore di schermo e movimento, rimasto fuori dal perimetro della spec responsive.

## 3. Evidenze misurate: prima e dopo

| Finestra | `postit-prova` (29/09) | `postit-responsive` (30/09) |
|---|---|---|
| 1440×900 | ✅ Corretto | ✅ Foto al centro, tre blocchi sullo stesso asse. Il testo occupa il 47% del post-it; il meta di planetRock va a capo con "collaborazione" da sola |
| 1280×720 | ✅ Corretto | ✅ BLE BLE (verticale) sta tra firma e copyright; post-it pieno |
| 1024×640 | ✅ Corretto, ma l'email a 32px arriva a pochi px dal titolo | ✅ Email a ~19px, lontana dal titolo. About: i social vanno su due righe e la seconda comincia con "· YouTube" |
| 768×1024 (touch) | ❌ Il riquadro diventa una fascia orizzontale; il testo esce dal post-it e passa sopra il copyright | ✅ Colonna di 600px centrata. Livello 1 a "Y" (braccio in alto più lungo). Livello 2: il post-it si affaccia sotto la piega |
| 720×450 (zoom 200%) | ❌ About: testo fuori dal foglietto, link fuori schermo e irraggiungibili | ✅ Colonna, niente di tagliato, la pagina scorre. ◐ Livello 1: si vede solo Suono, la costellazione è alta 2,2 schermate |
| 390×844 / 402×874 (touch) | ❌ Scena in una fascia di 253px, firma ed email sovrapposte, cerchi di 38px, post-it di 78×520px | ✅ Intestazione e piè di pagina propri; cerchi di ~74px (area di tocco ~86), thumb ~82px, link alti ≥ 46px, busta 44px. ◐ Post-it mezzo vuoto; il gesto indietro esce dal sito |
| 844×390 (touch, orizzontale) | Non provata | ◐ Livello 1: si vede solo Suono, la costellazione è alta 2,5 schermate |

**Causa comune del 29/09, ora rimossa:** il riquadro scalava con la finestra mentre i testi restavano in px fissi, e il post-it aveva proporzioni fisse con un padding legato alla finestra.

## 4. Confronto con la scheda del 29/09

| # | Criticità | Stato | Dove / cosa resta |
|---|---|---|---|
| P1.1 | Manca un layout per telefono e tablet in verticale | ✅ | Impaginazione "colonna". Resta l'orizzontale: P2.23 |
| P1.2 | Il post-it non può crescere | ✅ | Sfondo `100% 100%`, `aspect-ratio` come altezza minima, padding legato al riquadro. Ora il problema è l'opposto: P2.21 |
| P1.3 | La pagina non scorre | ✅ | `body` scorre, con `overflow-x: clip` |
| P1.4 | Firma, email e copyright si sovrappongono | ✅ | `header` / `footer` nella colonna |
| P2.5 | Testi del riquadro in px fissi | ✅ | `clamp` su `--sw` (non `cqw`, vedi §1). Effetto collaterale sulle soglie di contrasto: P2.22 |
| P2.6 | Link social nel blu del browser | ◐ | Viola applicato; la sottolineatura è stata tolta per scelta di Giulia (30/09). Contrasto e riconoscibilità: P2.22 |
| P2.7 | Email a 32px, pesante quanto la firma | ✅ | Al massimo 24px; busta nella colonna. Resta P3.25 |
| P2.8 | Animazioni infinite senza comando di pausa | ⬜ | Fuori dal perimetro della spec responsive. §5 |
| P2.9 | Il lettore di schermo legge etichette SVG invisibili | ⬜ | Fuori dal perimetro della spec responsive. §5 |
| P2.10 | Cambi di livello non annunciati | ⬜ | Fuori dal perimetro della spec responsive. §5 |
| P3.11 | Livello 0 senza invito all'azione | ⬜ | §5 — su telefono pesa di più |
| P3.12 | About al livello 1 senza etichetta | ⬜ | §5 — su telefono pesa di più |
| P3.13 | `projectDot` troppo piccoli | ⬜ | §5 |
| P3.14 | Satelliti visibili ma non cliccabili | ⬜ | §5 — nella colonna sembra un difetto |
| P3.15 | Struttura della pagina | ◐ | `header` / `main` / `footer` fatti; manca l'`<h1>` |
| P3.16 | `alt` dell'immagine in lettura = titolo | ⬜ | §5 |
| P3.17 | Ordine del Tab: l'email arriva per ultima | ✅ | L'intestazione viene prima della scena nel DOM |
| P3.18 | Link social: nuova scheda senza avviso, alti 16px | ◐ | Su touch sono alti 46px; manca "(nuova scheda)" |
| P3.19 | Focus sulle `<image>` SVG in Safari | ⬜ | Da verificare, non provato |

## 5. Criticità aperte, in ordine di priorità

I numeri di riga si riferiscono alla versione esaminata.

### 🔴 P1 — Blocca la lettura o la navigazione

**20. 🆕 Su telefono dalla lettura non si esce bene.**
- Il gesto o il tasto "indietro" al livello 2 **esce dal sito**: il JS non usa la cronologia del browser (niente `pushState` / `popstate`).
- L'unico comando di chiusura è il cerchio in focus, in cima alla colonna: chi ha letto fino al post-it deve risalire. Il "−" sul cerchio si legge poco come "chiudi".
- In fondo alla colonna, dopo il post-it, c'è solo il copyright: né "torna alla mappa", né un contatto.

*Proposta:* `history.pushState` all'ingresso nel livello 2 e `popstate` → `chiediChiusura()` (`postit-responsive.js:815`). Uno stato solo per tutta la lettura: gli scambi tra thumb non ne aggiungono. La chiusura col cerchio o con Esc toglie quello stato (`history.back()`), altrimenti la cronologia si sporca. In fondo alla colonna una riga scritta a mano, per esempio "↑ torna alla mappa · scrivimi".

**28. 🧭 Al livello 2 le altre categorie sono puntini senza nome.** Da quando i cerchi del livello 2 si toccano (P3.14), le altre categorie sono la via verso il resto del sito, ma non si riconoscono.
- Diventano semi attorno ad About satellite, senza etichetta (`postit-responsive.js:1557`, `isSeed ? 1 - focusT`). Il nome compare solo in hover col mouse ("nome fuori", `:1566`).
- Su touch l'hover non esiste: a 390×844 le etichette di VJ e Sign restano a opacità 0, e si sceglie a caso tra due puntini blu uguali.
- La gerarchia si capovolge: al livello 1 le categorie stanno alla pari di About, al livello 2 diventano sue lune. Chi guarda non sa dove siano finite.

*Proposta, da decidere con Giulia:* su touch (o sempre, nella colonna) il nome a matita accanto al seme, come fa oggi l'hover. In alternativa, le altre categorie diventano satelliti del cerchio in focus, con la loro iniziale, invece che semi di About.

**29. 🧭 Il logo ha un significato diverso a ogni livello** (allarga P3.12).
- Livello 0: vuol dire "entra".
- Livello 1: è About, ma senza scritta e senza "+", a differenza delle altre categorie (l'icona esclude `hubNode`, `:1561`).
- Livello 2: è About satellite. Un logo si legge per convenzione "torna alla home", cioè alla mappa; invece apre la lettura di About.

*Proposta:* "About" scritto a matita accanto al logo ai livelli 1 e 2, e il "+" sul cerchio al livello 1 come sulle categorie.

### 🟡 P2 — Proporzioni, contrasto e coerenza

**21. 🆕 Il post-it è troppo grande per il suo testo** (il problema opposto di P1.2). `aspect-ratio: 579/740` (`postit-responsive.html:103`) lo tiene alto almeno 1,28 volte la sua larghezza, mentre il testo resta a 16px.
- A 402×874 il testo di Game Over occupa 167 dei 366px del foglietto, quello di About circa un quarto. Resta un blocco giallo pieno che aggiunge un centinaio di px da scorrere. Il commento del CSS dice "alto quanto serve" (`:186`), ma il foglietto non lo è.
- A 1440×900 il testo occupa il 47%, a 1024×640 il foglietto è pieno: il rapporto cambia con la finestra, perché il foglietto scala col riquadro e il testo no.
- Sul telefono il font scritto a mano, con le minuscole piccole, a 16px si legge meno bene del resto della pagina.

*Proposta:* nella colonna testo a 17–18px e foglietto più stretto (da tarare, per esempio `min(72%, 300px)`): la scansione resta nelle sue proporzioni e si riempie. Sul desktop testo in `clamp(16px, calc(var(--sw) * .013), 18px)`, cioè 16px fino a un riquadro di ~1230px e 18px a 1440×900: a 1280×720 il limite delle ~150 battute non cambia. In alternativa, uno sfondo diviso in 9 parti (`border-image`) permette di accorciare il foglietto senza deformarlo.

**22. 🆕 Link del post-it: contrasto e riconoscibilità** (WCAG 1.4.3 e 1.4.1).
- Il viola `#6155F5` sul giallo del post-it fa **4,16:1 in media e 3,9:1 nelle zone più scure** (misurato su `postit.png`), ma a 16px servono 4,5:1. `#5548E6` arriva a 5,0 / 4,7:1 e a occhio resta lo stesso viola; `#5044DD` dà più margine (5,3 / 5,0).
- Stesso rischio per l'email sul desktop stretto: a 1024×640 il `clamp` la porta a ~19px, sotto la soglia del testo grande (24px). Sulla carta fa 4,8:1, ma 4,1:1 nelle zone scure.
- A riposo i link non sono sottolineati, e contro il grigio del testo il viola fa 2,0:1: il colore da solo non li distingue, e su touch l'hover non esiste. Aiuta che stiano su una riga a parte, con parole da link ("Guarda il progetto").

*Proposta:* il viola più scuro per i link di testo (tocca la palette: da confermare con Giulia) e, al posto della sottolineatura, un segno a mano dopo l'etichetta, per esempio "↗", che dice anche "si apre fuori".

**23. 🆕 Livello 1 nella colonna: in orizzontale la mappa non si vede.**
- A 844×390 (telefono in orizzontale) e a 720×450 (zoom al 200%) la prima schermata mostra solo Suono: About e le altre due categorie arrivano 2,2–2,5 schermate più giù. La spec lo dichiara come compromesso (§3), ma così non si capisce che è una mappa. La causa: in orizzontale la colonna tiene l'ellisse del verticale (`rx 175`, `ry` fino a 340, `postit-responsive.js:333`) dentro un'altezza minima di 780 unità (`:18`).
- In verticale il braccio in alto è lungo 1,5 volte quelli in basso (253 contro 169px a 402×874). A 768×1024 il triangolo si legge come una "Y", con About spinto in basso.

*Proposta, da decidere con Giulia:* in orizzontale un triangolo largo e basso, con galleggiamento verticale ridotto, perché la costellazione stia in circa una schermata; oppure si tiene il compromesso e si aggiunge un segno che inviti a scorrere. In verticale, facoltativo: `ry` più vicino a `rx` (circa 1,4 volte).

### 🟡 P2 — Movimento e lettore di schermo (WCAG)

**8. ⬜ Le animazioni infinite non hanno un comando di pausa** (orbita, logo animato, tratto vivo, tremolio del tratto a 14 fps, galleggiamento). Oggi le ferma solo `prefers-reduced-motion`, mentre WCAG 2.2.2 chiede un comando nella pagina. `REDUCED` è una `const` letta una volta sola (`postit-responsive.js:265`) e il loop non parte se è vera (`:1743`): per un pulsante che la attivi a runtime va resa una variabile.

**9. ⬜ Il lettore di schermo legge le etichette SVG invisibili.** Riverificato il 30/09 nell'albero di accessibilità: al livello 0 annuncia "Suono, Immagine, Segno, About" (opacità 0), al livello 2 "Suono, I, S, A". *Proposta:* `aria-hidden="true"` su `l1LinkLayer` (`:640`), `boilLayer` (`:641`), `logoLayer` (`:1021`), `labelLayer` (`:1034`) e `scribbleLayer` (`:1035`), lasciando esposti i cerchi di clic (`hitLayer`, `:1420`) e le thumb.

**10. ⬜ I cambi di livello e gli scambi di progetto non vengono annunciati.** Dopo "Apri Suono" il focus resta sul cerchio, che diventa "Chiudi Suono e torna alla mappa", e chi non vede non sa che è comparso il testo. Serve una regione `aria-live="polite"` nascosta a vista ("Suono: Game Over") oppure il focus sull'`h2` (`tabindex="-1"`). WCAG 4.1.3.

### 🟡 P2 — Ambiguità del percorso

**30. 🧭 I `projectDot` del livello 1 sembrano anteprime cliccabili, ma non lo sono** (allarga P3.13). Sono foto in miniatura che girano attorno alle categorie; al livello 1 non ricevono il clic (`pointer-events: none`, cliccabili solo in focus: `postit-responsive.js:1502`) e il tocco va a vuoto. *Proposta, da decidere con Giulia:* o si toccano e aprono il livello 2 con quel progetto già in lettura, o diventano puntini senza immagine.

**31. 🧭 Livello 1: il cursore dice "trascina", il clic apre.**
- Tutti i cerchi hanno il cursore `grab` (`:597`, `:1832`), anche se l'azione principale è aprirli.
- L'invito "drag" (`CTA_TESTI`, `:2086`) si legge come un'istruzione da seguire per andare avanti, ma trascinare non porta da nessuna parte: è un gioco.

*Proposta:* cursore `pointer` a riposo e `grabbing` solo durante il trascinamento. L'invito dichiara che è un gioco, per esempio "drag me around".

**32. 🧭 Thumb e foto in lettura si somigliano, ma fanno cose diverse.**
- Hanno la stessa resa (foto con cornice a mano). La thumb cambia progetto, la foto grande si ingrandisce.
- Il progetto in lettura esce dall'orbita: non si vede che fa parte di un gruppo, né quale dei progetti si sta leggendo. Esempio: Image ha tre progetti, in orbita se ne vedono due.

*Proposta:* tenere in orbita anche la thumb del progetto in lettura, segnata (cornice corallo o cerchietto a mano), non cliccabile.

### 🟢 P3 — Rifiniture

**11. ⬜ Livello 0 senza invito all'azione.** Sul touch non ci sono hover né cursore, e nulla dice che il logo si tocca. Ora che il telefono ha un'impaginazione sua, pesa quanto un P2. *Proposta:* un invito discreto nello stile della pagina, una scritta a mano o una freccia a matita che compare dopo 2–3 s.

**12. ⬜ Il cerchio About al livello 1 non ha etichetta.** Sul desktop "About" compare in hover; sul touch l'hover non esiste e l'etichetta non compare mai: la bio resta nascosta dietro il logo. *Proposta:* nella colonna "About" sempre scritto sotto il cerchio.

**13. ⬜ `projectDot` minuscoli:** ~8px sul desktop, ~7px sul telefono. Sembrano polvere. O si ingrandiscono o si dichiarano decorativi.

**14. ⬜ I satelliti del livello 2 sono visibili ma non cliccabili** (`postit-responsive.js:1372`, "in focus si clicca solo F"): per cambiare categoria bisogna chiudere e riaprire. Nella colonna sembra un difetto, perché il satellite About è legato al cerchio da una tratteggiata uguale a quelle delle thumb, che invece si toccano. O diventano cliccabili o perdono la tratteggiata.

**15. ◐ Struttura della pagina.** `header` / `main` / `footer` ci sono; manca l'`<h1>`. *Proposta:* la firma come `<h1>` dentro `<header>` (oggi è `<p id="page-signature">`, `postit-responsive.html:196`).

**16. ⬜ L'`alt` dell'immagine in lettura è il titolo** (`postit-responsive.js:770`), e il video ha il titolo come `aria-label` (`:697`): lo ripetono. Meglio una descrizione vera o `alt=""`.

**18. ◐ Link che si aprono in una nuova scheda senza avvisare.** L'area di tocco è a posto (46px su touch); manca "(nuova scheda)" nell'`aria-label`.

**19. ⬜ Focus sulle `<image>` SVG:** l'`outline` è affidabile su Chrome e Firefox, non su Safari. Da verificare; il ripiego è disegnare in viola la cornice rough della thumb col focus.

**24. 🆕 Link segnaposto "Guarda il progetto".** Punta a `#` (`LINK_DA_INSERIRE`, `postit-responsive.js:190`): toccandolo la pagina torna in cima e l'URL prende `#` (verificato a 402×874). Il lettore di schermo annuncia un link che non porta da nessuna parte. *Proposta:* finché l'indirizzo manca, niente `href`.

**25. 🆕 La busta sostituisce l'indirizzo anche dove l'indirizzo ci sta.** Nella colonna l'indirizzo è sempre nascosto (`postit-responsive.html:157`), anche a 768 e a 720px, dove c'è spazio. Sul desktop zoomato `mailto:` spesso non apre nulla, e l'indirizzo scritto, che si può copiare, è l'unica alternativa. *Proposta:* indirizzo scritto quando la colonna è larga almeno ~480px, busta solo sotto.

**26. 🆕 Colonna di testo del desktop: allineamenti e a capo.**
- A 1440×900 ci sono tre bordi sinistri a 17px l'uno dall'altro: post-it a x 942, titolo e meta a 959 (`margin-left: 4.375%`), testo del post-it a 977. Sembrano sbagliati, non voluti: titolo e meta vanno sul bordo del post-it o allineati al suo testo.
- Il meta di planetRock va a capo lasciando "collaborazione" da sola: serve `text-wrap: balance` anche su `#read-meta` (`postit-responsive.html:96`), come sul titolo.
- A 1024×640 i social di About vanno su due righe e la seconda comincia con "· YouTube": serve uno spazio non separabile prima del "·" in `setPanel` (`postit-responsive.js:751`).

**27. 🆕 Stati di focus misti.** Cerchi ed email hanno un segno tratteggiato, thumb e link del post-it un contorno pieno (`postit-responsive.html:128`). *Proposta:* tutto tratteggiato viola, perché la tratteggiata è già il segno della mappa.

**33. 🧭 Su touch niente dice che la foto in lettura si ingrandisce.** L'unico indizio è il cursore `zoom-in` (`postit-responsive.html:164`), che c'è solo col mouse. *Proposta:* la prima volta una piccola lente o "tap to enlarge" a matita vicino alla foto, che poi non torna.

**34. 🧭 Livello 0: la freccia di "open me" può finire su un seme.** La punta arriva sul bordo del logo, proprio dove passano i semi in orbita (visto a 1440×900), e i semi al livello 0 non si toccano. *Proposta:* punta della freccia dentro il cerchio del logo, oltre l'anello dei semi (`geometriaCta`, `:2121`).

**35. 🧭 "back to the map" usa una parola che il sito non usa altrove.** Il livello 1 non è mai chiamato "map". Sul telefono la scritta sta in fondo alla colonna, sotto la piega: in cima resta il "−" del cerchio in focus, che ora lampeggia da solo dopo 3 s (prova non ancora committata). Va bene così; al massimo un "map" sottile vicino al cerchio in focus.

**36. 🧭 In hover i semi diventano corallo come il cerchio in focus.** Hover e selezionato hanno lo stesso colore (`COLORS`, `:298`): per un attimo sembrano selezionati in due. *Proposta:* per l'hover dei semi solo il nome a matita, senza cambio di colore, oppure un corallo più chiaro.

## 6. Cosa funziona e non va rotto

- **La metafora del quaderno:** inchiostro in `multiply` su `#stage`, foto e video a colori pieni su `#stage-foto`, post-it scansionato con `drop-shadow` sulla sagoma e testo ruotato di 2,3° come il foglietto. È personale e non somiglia a nessun template.
- **Il livello 2 del desktop con la foto al centro** (revisione del 30/09): cerchio in focus, foto e colonna di testo stanno sullo stesso asse orizzontale, col lavoro al centro. La tratteggiata guida l'occhio da sinistra a destra.
- **La colonna del telefono:** ordine di lettura lineare (nodi → foto → titolo → meta → post-it), nessuna sovrapposizione, busta al posto dell'indirizzo, aree di tocco sopra i 44px ovunque. La fascia dei nodi di Segno, con tre thumb e About ai quattro angoli del cerchio, è molto equilibrata.
- **I testi in `clamp` sul riquadro:** a 1024 l'email non schiaccia più il titolo, e il rapporto tra scena e testi resta stabile.
- **Lo sfondo** che copre sempre la finestra senza fasce grigie (`#stage-bg`, calcolo di `--s`), fisso nella colonna: il contenuto scorre sopra il quaderno.
- **Contrasti.** Se cambia la palette, vanno ricontrollati.
  - Grigio `#404040`: 8,8:1 sulla carta; 8,5:1 sul post-it (8,0 nelle zone scure).
  - Email `#6155F5` sulla carta: 4,8:1 (4,1 nelle zone scure). Basta finché è testo grande, cioè da 24px in su (vedi P2.22).
  - Busta: 4,8:1. È un oggetto grafico, quindi la soglia è 3:1.
  - Firma `#F2333D`: 3,6:1 (3,3 nelle zone scure). A 32px è testo grande; sul telefono è a 20px, sotto la soglia, ma come logotipo è esente da 1.4.3.
  - Etichette bianche su viola: 5,1:1. `#1a1a1a` su corallo: 5,1:1.
  - Giallo del lampeggio su corallo: 3,07:1, **al limite**.
  - Solo i link viola sul post-it non passano: P2.22.
- **Tastiera** (dalla scheda del 29/09, non riprovata il 30/09): Tab diverso per livello (`aggiornaTastiera`, `postit-responsive.js:1464`), Invio/Spazio sui cerchi e sulle thumb, Esc che chiude la lettura (`:1476`), focus che torna al cerchio alla chiusura e passa alla thumb tornata in orbita dopo uno scambio, `:focus-visible` nel viola della palette. Ora l'email viene prima dei cerchi.
- **`prefers-reduced-motion`** rispettato ovunque (dalla scheda del 29/09, non riprovato il 30/09).
- **Il limite di ~150 battute** per il testo del post-it vale ancora: sul desktop il foglietto è largo come in `postit-prova` (69% di una colonna larga il 29%, contro il 62,5% di una larga il 32%).

## 7. Come verificare (criteri di accettazione proposti)

Provare **tutti e tre i livelli**, con About (il testo più lungo, coi link), planetRock (video) e BLE BLE (video verticale, tre thumb), a queste misure:

- **1440×900, 1280×720, 1024×640:** composizione del 30/09 (foto al centro); niente che si tocchi; titolo, meta e post-it allineati; il testo riempie il post-it senza lasciarne vuoto più di un terzo.
- **768×1024, 402×874 (touch):** tutto il testo leggibile e dentro il foglietto, link raggiungibili, nessuna sovrapposizione tra firma, email, titolo e copyright, aree toccabili ≥ 44px. Livello 1 a triangolo, livello 2 in colonna. **Il gesto indietro chiude la lettura e non esce dal sito**, e dal fondo della colonna si torna alla mappa senza risalire.
- **844×390, 720×450:** nessun contenuto tagliato, la pagina scorre. Se si decide per P2.23, al livello 1 la prima schermata mostra più di un cerchio.
- **Contrasto:** link del post-it ≥ 4,5:1, misurato sulla scansione, zone scure comprese.
- **Albero di accessibilità** (Chrome DevTools o snapshot): al livello 0 solo "Entra in Juga Space", l'email e i testi di pagina; al livello 2 niente "I, S, A".
- **Solo tastiera:** percorso 0 → 1 → 2 → scambio → Esc; il focus è sempre visibile e ha sempre lo stesso segno.
- **Riduci movimento:** tutto fermo, in entrambe le impaginazioni.
- **Console:** zero errori, zero richieste fallite; i link segnaposto non spostano la pagina.
- **Percorso su touch, senza hover (punti 28–36):** al livello 2 si riconosce ogni cerchio prima di toccarlo; About ha un nome a ogni livello; ogni oggetto che sembra toccabile reagisce al tocco.

## 8. A chi affidare cosa

| Lavoro | Strumento consigliato |
|---|---|
| Uscita dalla lettura su telefono (P1.20) | `impeccable` (harden), poi l'agente `analista` per la spec e `sviluppatore` per l'implementazione |
| Post-it proporzionato al testo (P2.21), allineamenti e a capo (P3.26) | `impeccable` (typeset / layout), implementazione con l'agente `sviluppatore` |
| Contrasto e segno dei link (P2.22), stati di focus (P3.27) | `impeccable` (colorize / audit); il viola più scuro va confermato da Giulia |
| Livello 1 in orizzontale (P2.23) | `impeccable` (adapt), con la decisione di Giulia prima della spec |
| Pausa, `aria-hidden`, `aria-live`, `<h1>`, `alt`, nuova scheda, link segnaposto (P2.8–10, P3.15, P3.16, P3.18, P3.24) | `impeccable` (audit / harden), verifica con la skill `chrome-devtools-mcp:a11y-debugging` |
| Invito al livello 0, etichetta di About, `projectDot`, satelliti, busta o indirizzo (P3.11–14, P3.25) | `impeccable` (clarify / onboard): sono scelte di design, da proporre a Giulia prima di farle |
| Ambiguità del percorso (P1.28, P1.29, P2.30–32, P3.33–36) | `impeccable` (clarify / critique): nomi, icone e cosa si tocca sono scelte di Giulia, da proporre prima della spec |
| Screenshot di verifica alle misure del §7 | Chrome DevTools MCP sul prototipo servito, oppure l'agente `collaudatore` sulla build dell'app |
