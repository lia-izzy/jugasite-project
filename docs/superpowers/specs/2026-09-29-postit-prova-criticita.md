# Criticità del prototipo post-it — responsive, fruibilità, accessibilità

**Data:** 2026-09-29 · **Versione esaminata:** `main` @ `323e3dc` (`design-prototype/postit-prova.html` + `postit-prova.js`)
**Origine:** audit WCAG 2.1 AA (lettura del codice + contrasti calcolati sulle texture reali) e critica di design con il prototipo aperto in Chrome a sette misure di finestra.
**Destinatario:** un agente in un'altra sessione (`impeccable`, `analista`, `sviluppatore`) che deve correggere il prototipo. Questo documento è il punto di partenza, non la spec: la spec dell'attività va scritta a parte e confermata da Giulia prima di scrivere codice.

---

## 1. Contesto indispensabile

- **Cosa è:** il portfolio Juga Space, una mappa di nodi su tre livelli (0 apertura col logo → 1 costellazione di categorie → 2 lettura di un progetto). Nomenclatura e livelli: `CLAUDE.md` della root, sezione "Nuovo progetto — livelli 0-1-2".
- **Il prototipo:** `design-prototype/postit-prova.html` + `postit-prova.js` (~1540 righe), clone autonomo senza build. `app/` **non** va toccata: il prototipo si porta nell'app solo dopo l'approvazione.
- **Come aprirlo:** serve un server (i font caricati da `file://` vengono bloccati). Dalla root: `python -m http.server 8765` → `http://localhost:8765/design-prototype/postit-prova.html`.
- **Come è costruita la scena:** `#stage-inner` è un riquadro 1200×780 a proporzioni fisse (`width:min(100vw,153.846vh)`), centrato nella finestra. Dentro ci sono due SVG con lo stesso viewBox: `#stage` in `multiply`, che contiene inchiostro, cerchi e cerchi di clic, e `#stage-foto` a fusione normale, che contiene foto e thumb. Sopra c'è `#read-panel`, i cui figli sono posizionati **in % del riquadro**. Firma, email e copyright sono assoluti in % del riquadro, **ma con font-size fissi in px**. `body` ha `overflow:hidden`.
- **Regole del progetto:** tutto in italiano (codice, commenti, messaggi). Il metodo è proponi → conferma → esegui. Il codice si committa **solo dopo la verifica visiva di Giulia**. Leggere `STATUS.md` prima di iniziare.

## 2. Verdetto in una riga

Su **desktop in orizzontale da ~1024px di larghezza in su è fruibile e riuscito**. Sotto (tablet in verticale, telefono, zoom al 200%) i contenuti del livello 2 **si perdono**: il testo esce dal post-it e dallo schermo, e i link social di About diventano irraggiungibili.

## 3. Evidenze misurate (Chrome, 2026-09-29)

| Finestra | Esito | Cosa si vede |
|---|---|---|
| 1440×900 | ✅ | Livelli 0-1-2 corretti. |
| 1280×720 | ✅ | Corretto. |
| 1024×768 / 1024×640 | ✅ | Corretto. About ci sta (post-it fino a y 436, testo fino a y 400). L'email a 32px arriva a pochi px dal titolo del progetto. |
| 768×1024 (tablet in verticale) | ❌ | Il riquadro diventa una fascia orizzontale. Il testo del post-it esce dal foglietto e passa sopra il copyright. |
| 720×450 (= 1440×900 con zoom al 200%) | ❌ | About: il testo finisce a y 523 su 450 di altezza visibile, e i link sono fuori schermo e irraggiungibili (`overflow:hidden`). Il testo esce anche dal foglietto. |
| 390×844 (telefono, touch) | ❌ | La scena occupa una fascia di 253px al centro, con due terzi dello schermo vuoti. **Firma ed email sovrapposte.** Al livello 1 il cerchio Suono copre l'email. I cerchi misurano 38px **compreso** il margine di clic e i `projectDot` 3,3px. Livello 2 About: post-it di 78×520px, una parola per riga, testo fuori dal foglietto, link sotto il bordo dello schermo. |

**Causa comune:** il riquadro si ridimensiona con la finestra, ma i testi HTML hanno dimensioni fisse in px (firma 32, email 32, meta 24, post-it 16, copyright 18). Il post-it ha `aspect-ratio:579/740` fisso e padding in `5vw`, cioè legato alla finestra e non al foglietto. Quando il riquadro si stringe, il testo non ci sta più e non ha dove andare.

## 4. Criticità, in ordine di priorità

### 🔴 P1 — Responsive / reflow (blocca la lettura)
1. **Manca un layout per telefono e tablet in verticale.** Serve un punto di rottura su orientamento **e** larghezza (per esempio `(orientation: portrait), (max-width: 900px)`, da tarare). Direzione proposta, da confermare con Giulia: livello 1 come costellazione più alta che larga, con cerchi di almeno 64–80px. Livello 2 come colonna scorrevole: cerchio piccolo in alto come intestazione, poi foto/video, titolo, meta e post-it ad altezza automatica, con le thumb in fila sotto la foto invece che in orbita.
2. **Il post-it non può crescere.** Sostituire `aspect-ratio` con `min-height` (sfondo `100% 100%` o in 9 parti, per non deformare la scansione) e padding in % del foglietto o in `cqw`. Risolve anche WCAG 1.4.12 (spaziatura del testo).
3. **La pagina non scorre** (`body{overflow:hidden}`, `#stage-wrap` alto 100vh). Almeno sotto il punto di rottura e con lo zoom, il contenuto deve poter scorrere. WCAG 1.4.4 / 1.4.10.
4. **Firma, email e copyright si sovrappongono** sotto i ~500px. Nel layout verticale vanno in una fascia a sé (intestazione e piè di pagina), fuori dal riquadro.

### 🟡 P2 — Proporzioni su desktop e coerenza
5. **Testi del riquadro in px fissi:** il rapporto tra testo e scena cambia a ogni finestra (a 1024 l'email sembra enorme, a 1440 no). Proposta: `container-type:inline-size` su `#stage-inner` e font in `clamp(<min px>, <n>cqw, <max px>)`. Il minimo in px serve a non rompere lo zoom (un font solo in `cqw` non cresce con lo zoom, e questo è una violazione di 1.4.4).
6. **I link social del post-it** usano il blu predefinito del browser `#0000EE`, fuori palette, mentre l'email è viola `#6155F5` senza sottolineatura. Vanno uniformati al viola, con una sottolineatura "a mano" o tratteggiata perché restino riconoscibili come link. Si generano in `setPanel` (`postit-prova.js:587`).
7. **L'email a 32px pesa quanto la firma** e a 1024px quasi tocca il titolo del progetto. Valutare 24px oppure un clamp (vedi punto 5).

### 🟡 P2 — Movimento e lettore di schermo (WCAG)
8. **Le animazioni infinite non hanno un comando di pausa** (orbita, logo animato, tratto vivo, tremolio del tratto a 14 fps, oscillazione delle thumb). Oggi le ferma solo `prefers-reduced-motion`. WCAG 2.2.2 chiede un comando nella pagina. Il percorso esiste già (`REDUCED`, `postit-prova.js:198`): serve un pulsante sempre visibile che lo attivi a runtime. Attenzione: oggi `REDUCED` è una `const` letta una volta sola e il loop non parte se è vera (`:1536`).
9. **Il lettore di schermo legge le etichette SVG invisibili.** L'ho verificato nell'albero di accessibilità: al livello 0 annuncia "Suono, Immagine, Segno, About" (opacità 0), che duplicano i nomi già presenti sui cerchi-pulsante. Mettere `aria-hidden="true"` sui layer decorativi (`labelLayer` `:864`, `boilLayer`, `logoLayer`, `scribbleLayer`, `l1LinkLayer`), lasciando esposti solo i cerchi di clic (`hitLayer`) e le thumb.
10. **I cambi di livello e gli scambi di progetto non vengono annunciati.** Dopo "Apri Suono" il focus resta sul cerchio, che diventa "Chiudi Suono…", e chi non vede non sa che è comparso il testo. Serve una regione `aria-live="polite"` nascosta a vista ("Suono: Game Over", "Mappa") oppure il focus sull'`h2` (`tabindex="-1"`). WCAG 4.1.3.

### 🟢 P3 — Rifiniture
11. **Livello 0 senza invito all'azione:** sul touch non ci sono hover né cursore, e nulla dice che il logo si tocca. Un invito discreto nello stile della pagina (scritta a mano o freccia a matita che compare dopo 2–3 s).
12. **Il cerchio About al livello 1 non ha etichetta**, solo il logo: non si capisce che lì c'è la bio.
13. **`projectDot` di ~8px su desktop:** non si riconoscono come progetti. O si ingrandiscono o si dichiarano decorativi.
14. **I satelliti del livello 2 sono visibili ma non cliccabili** (`:1214`, "in focus si clicca solo F"): per cambiare categoria bisogna chiudere e riaprire. O diventano cliccabili o si attenuano di più.
15. **Struttura della pagina:** non c'è `<h1>` né `header`/`main`/`footer`, e il titolo del progetto è un `h2` isolato. Proposta: firma come `<h1>` dentro `<header>`, scena dentro `<main>`, copyright dentro `<footer>`.
16. **`alt` dell'immagine in lettura = titolo** (`:604`): lo ripete. Meglio una descrizione vera o `alt=""`.
17. **Ordine del Tab:** l'email, in alto a destra, arriva per ultima. Spostare `#page-contact` prima nel DOM. Nota: con `projectLayer` spostato in `#stage-foto`, i cerchi ora vengono già prima delle thumb.
18. **Link social:** si aprono in una nuova scheda senza avvisare e sono alti 16px. Aggiungere "(nuova scheda)" all'`aria-label` e un po' di padding verticale.
19. **Focus sulle `<image>` SVG:** l'`outline` è affidabile su Chrome e Firefox, non su Safari. Da verificare; il ripiego è disegnare in viola la cornice rough della thumb col focus.

## 5. Cosa funziona e non va rotto

- La metafora del quaderno: inchiostro in `multiply` su `#stage`, foto e video a colori pieni su `#stage-foto`, post-it scansionato con `drop-shadow` sulla sagoma e testo ruotato di 2,3° come il foglietto.
- Il livello 2 da desktop (mockup "Desktop - 1"): `focusNode` nell'angolo, linea tratteggiata verso la foto, colonna titolo → meta → post-it.
- Lo sfondo che copre sempre la finestra senza fasce grigie (`#stage-bg`, calcolo di `--s`).
- Contrasti: tutti a norma. Grigio `#404040` su post-it 8,7:1, sulla carta 8,8:1. Email `#6155F5` sulla carta 4,8:1 (4,1 nelle zone più scure; è testo grande, soglia 3:1). Firma `#F2333D` 3,6:1 (3,3 nelle zone scure, **margine stretto**). Etichette bianche su viola 5,1:1, `#1a1a1a` su corallo 5,1:1. Giallo del lampeggio su corallo 3,07:1 (**al limite**). Se cambia la palette, vanno ricontrollati.
- Tastiera già fatta: Tab diverso per livello (`aggiornaTastiera`, `:1296`), Invio/Spazio sui cerchi e sulle thumb, Esc chiude la lettura (`:1308`), focus che torna al cerchio alla chiusura e che passa alla thumb tornata in orbita dopo uno scambio, `:focus-visible` nel viola della palette.
- `prefers-reduced-motion` rispettato ovunque (orbite, tratto vivo, post-it, lampeggio).
- Il limite di ~150 battute per il testo del post-it: a 1280×720 il foglietto ne contiene 176.

## 6. Come verificare (criteri di accettazione proposti)

Provare **tutti e tre i livelli**, con About (il testo più lungo, con i link) e con planetRock (il video), a queste misure:

- 1440×900, 1280×720, 1024×640: **identico a oggi** (nessuna regressione visiva).
- 768×1024, 390×844 (touch): tutto il testo leggibile e dentro il foglietto, link raggiungibili, nessuna sovrapposizione tra firma, email, titolo e copyright, aree toccabili di almeno 44px.
- 720×450 (zoom al 200%): nessun contenuto tagliato; se non ci sta, la pagina scorre.
- Albero di accessibilità (Chrome DevTools o snapshot): al livello 0 solo "Entra in Juga Space", l'email e i testi di pagina; nessuna etichetta invisibile.
- Solo tastiera: tutto il percorso 0 → 1 → 2 → scambio → Esc funziona e il focus è sempre visibile.

## 7. A chi affidare cosa

| Lavoro | Strumento consigliato |
|---|---|
| Direzione del layout verticale (P1.1) e scelte da far confermare a Giulia | `impeccable` (adapt / layout), poi l'agente `analista` per la spec in `docs/superpowers/specs/` |
| Post-it elastico, scroll, testi in `clamp`/`cqw` (P1.2-4, P2.5-7) | `impeccable` (harden / typeset), implementazione con l'agente `sviluppatore` |
| `aria-hidden`, `aria-live`, pulsante di pausa, landmark (P2.8-10, P3.15-18) | `impeccable` (audit / harden) oppure la skill `chrome-devtools-mcp:a11y-debugging` per la verifica |
| Invito al livello 0, etichetta di About, `projectDot` (P3.11-14) | `impeccable` (clarify / onboard): sono scelte di design, da proporre a Giulia prima di farle |
| Screenshot di verifica alle misure del §6 | l'agente `collaudatore` (sulla build dell'app) oppure Chrome DevTools MCP sul prototipo |
