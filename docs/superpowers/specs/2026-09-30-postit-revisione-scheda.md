# Prototipo post-it — revisione dalla scheda delle criticità

Data: 2026-09-30
Stato: confermata da Giulia (risposte del 30/09), in sviluppo
Punto di partenza: `docs/superpowers/specs/2026-09-30-postit-responsive-criticita.md`

## 1. Richiesta e perimetro

> "accorcia distanza tra categoryNode da hubNode in livello 1. Introdurre CTA per interagire con la pagina del livello 1. Aggiungi freccia disegnata da te (stile mano libera) a seguito del link. Implementa un metodo alternativo visibile per uscire dal livello 2, valuta se sia pertinente inserire anche uscire toccando la pagina esterna. focusNode deve essere active, ovvero di colore rosso e con la scritta About in nero quando è nel livello 2. Togli il tratteggio sui satelliti del focusNode di About e rendi interattivi i categoryNode: devono portare ai loro livelli 2. Stabilire grandezza minima per il post-it. Cambia lingua, usa inglese: Suono diventa VJ, Segno diventa Sign. Mail jugacreator@gmail.com. Cambia font con Handbold. Zoom sui video in loop, sovrapposto al resto, con animazione coerente. Comando per la pausa (icone play e pausa), in basso a destra, in responsive in basso al centro. Per il telefono l'icona mail allegata."

Scelte confermate da Giulia prima dello sviluppo:

| Domanda | Scelta |
|---|---|
| Font | `Handbold-Regular.ttf` (Download) sostituisce il Myfont in uso: firma, "(Juga Space)", etichette dei cerchi, titolo in lettura. I testi (post-it, meta, email, copyright) restano in Myfont2 |
| CTA | Livello 0 **e** livello 1, stesso elemento a mano |
| Mail | L'indirizzo resta dov'è, scritto in alto a destra (è già jugacreator@gmail.com). Sul telefono l'icona `mail.png` al posto della busta disegnata |
| Tocco fuori per uscire | **Solo nello zoom.** Al livello 2 no: sul telefono ogni tocco per fermare lo scorrimento chiuderebbe la lettura, sul desktop un clic distratto la chiude con un'animazione lunga |

**File:** si modificano `design-prototype/postit-responsive.html` e `postit-responsive.js`, gli stessi della spec responsive. Le modifiche del 30/09 non ancora committate restano sotto e si verificano insieme. Asset nuovi in `design-prototype/icone/` (play, pausa, mail) e `design-prototype/fonts/` (Handbold). `app/` e `postit-prova.*` non si toccano.

**Font, correzione tecnica:** nel file di Giulia lo spazio è largo 10 unità su 1000 (le parole si attaccano). La copia nel progetto lo porta a 250, come il Myfont che sostituisce; il file originale nei Download resta com'è.

## 2. Livello 1 — distanza e invito

- **Distanza più corta.** Desktop: le categorie stanno a 230 unità da About (erano 290); il galleggiamento scende da ±90 a ±60, perché i cerchi non si scontrino. Colonna: il braccio in alto scende da 340 a 250 unità (a 402×874 il rapporto tra braccio in alto e bracci in basso passa da 1,5 a 1,3: niente più "Y"); l'altezza minima della scena da 780 a 640 unità.
- **CTA a mano (livelli 0 e 1).** Una nota scritta a matita (Myfont2, inchiostro `#404040`, in multiply) con una freccia disegnata con rough.js che vibra come gli altri tratti.
  - Livello 0: "open me", con la freccia verso il logo.
  - Livello 1: "open a circle", con la freccia verso la categoria in alto (VJ), che la segue mentre galleggia.
  - Compare dopo 2,5 s se nessuno ha ancora interagito: prima il testo in dissolvenza, poi la freccia che si disegna. Sparisce alla prima interazione (clic, trascinamento o focus da tastiera su un cerchio) e al livello 1 non torna più.
  - L'hover non la chiude: dopo il clic sul logo il puntatore resta fermo sopra About, e l'invito se ne andava prima di comparire (visto in prova).
  - Per il lettore di schermo è nascosta (`aria-hidden`): i cerchi hanno già il loro nome.
  - Con "riduci movimento" o con la pausa compare senza animazione.

## 3. Livello 2

- **About attivo.** Quando About è il cerchio in focus diventa corallo (`#FF434A`, come le categorie aperte) con "About" in nero `#1a1a1a` e il "−" in alto a destra. Il logo sfuma con l'apertura e torna alla chiusura. Da satellite, al livello 2 di una categoria, About tiene il logo.
- **Satelliti navigabili (P3.14).**
  - Con About in focus: via le tratteggiate verso le categorie; le categorie diventano satelliti con l'iniziale ("VJ", "I", "S") e si toccano. Sul desktop girano attorno ad About come oggi, grandi 0,4 (erano 0,28: ~32px con l'iniziale illeggibile, ora ~46px a 1440); nella colonna galleggiano ai posti delle thumb (in alto a sinistra, in alto a destra, in basso a destra), grandi 0,45 invece che semi.
  - Con una categoria in focus: il satellite About porta ad About.
  - Il tocco chiude la lettura e la riapre sulla nuova categoria con le animazioni che ci sono già: il post-it si stacca, la foto torna al suo cerchio, e a chiusura quasi finita (~1 s) si apre la nuova categoria.
  - Area di tocco di almeno 44px nella colonna; col Tab i satelliti si raggiungono ("Open VJ"); in hover sul desktop si accendono di corallo come al livello 1.
- **Uscita visibile (P1.20).**
  - In fondo alla lettura una riga scritta a mano, "← back to the map", viola come i link, con la freccia disegnata. Sul desktop sotto il post-it, nella colonna dopo il post-it.
  - Il gesto indietro del browser chiude la lettura invece di uscire dal sito: `pushState` all'ingresso nel livello 2, `popstate` chiude. Il cerchio, Esc e "back to the map" tolgono la stessa voce (`history.back()`), così la cronologia non si sporca. Il passaggio da un satellite sostituisce la voce invece di aggiungerne una.
  - Toccare la pagina fuori dai contenuti non chiude la lettura (vedi §1).
- **Freccia a mano dopo i link (P2.22, in parte).** Dopo "View project" e dopo i social di About, una freccia ↗ disegnata a mano (SVG in linea, tratto irregolare, colore del link), ruotata col testo del post-it. Link, freccia e "·" che segue stanno in un gruppo che non va a capo: la freccia da sola apriva un punto di a capo e il "·" finiva a inizio riga (P3.26, visto a 1024×640). Finché l'indirizzo del progetto non c'è, "View project" non ha `href` (P3.24): prima un tocco riportava in cima alla pagina e aggiungeva una voce alla cronologia. I social dichiarano "(opens in a new tab)" nell'`aria-label` (P3.18).
- **Meta:** `text-wrap: balance`, come il titolo: in inglese "Collaborative project" lasciava "project" da solo sulla seconda riga (P3.26).
- **Grandezza minima del post-it (P2.21).** L'altezza segue il testo, ma il foglietto non scende mai sotto il quadrato (`aspect-ratio: 1` come minimo; la scansione si schiaccia al massimo del 22%) né sotto 230px di larghezza. Nella colonna il foglietto passa da `min(80%, 340px)` a `min(72%, 300px)`, così è pieno.
- **Zoom sul media in lettura.**
  - Tocco o clic sul video (o sull'immagine) in lettura: il media vola al centro della finestra, grande quanto ci sta (margini di 16-48px), sopra un velo color carta che copre il resto. La cornice a mano vibra come le altre.
  - Stessa curva e durata dello scambio tra thumb (750 ms, ease-in-out). Il velo entra nella prima parte del volo, la × a mano alla fine.
  - Si chiude toccando ovunque, con la ×, con Esc o col gesto indietro (lo zoom ha una sua voce nella cronologia).
  - Il video continua a girare. Finché lo zoom è aperto la pagina sotto non scorre.
  - Il focus va sulla ×, e alla chiusura torna al media, che col Tab si raggiunge ("Enlarge Game Over").
  - Con "riduci movimento" appare senza volo.
  - Limite noto: sul telefono in verticale un media orizzontale è già largo quasi quanto lo schermo, e lo zoom lo ingrandisce di poco. Guadagnano i verticali e il desktop.

## 4. In tutta la pagina

- **Inglese.**
  - Tutti i testi della pagina: `lang="en"`, categorie **VJ, Image, Sign, About**, meta ("Personal project", "Collaborative project"), testi dei post-it tradotti entro le ~150 battute, "View project", `aria-label`, CTA, uscita, zoom, pausa.
  - I titoli dei progetti restano quelli.
  - I commenti del codice restano in italiano.
- **Font.** Handbold al posto del Myfont (vedi §1).
- **Mail.** Indirizzo scritto in alto a destra come oggi; nella colonna l'icona `mail.png` di Giulia al posto della busta disegnata, area di tocco 44px.
- **Pausa (P2.8).**
  - Pulsante con le icone di Giulia (`play.png`, `pausa.png`, ritagliate e ridotte).
  - Posizione: sul desktop in basso a destra, sulla riga del copyright, allineato al bordo destro dell'email. Nella colonna in basso al centro, nel piè di pagina sotto il copyright. In prova la versione fissa sopra i contenuti copriva i link del post-it: a 402×874, aprendo About, "LinkedIn" restava sotto il pulsante. Ai livelli 0 e 1 la pagina non scorre, quindi il pulsante resta comunque in fondo alla finestra; al livello 2 sta in fondo alla lettura.
  - Ferma tutto il movimento continuo: orbite, galleggiamento, tremolio dei tratti, etichette, logo animato, tratto vivo, lampeggio, video. Le transizioni che partono da un clic restano animate.
  - La scelta resta memorizzata nel browser. Con "riduci movimento" il pulsante non compare: non c'è niente da fermare.
  - Tecnica: un orologio "ambiente" che si ferma in pausa e riparte senza salti; le transizioni usano il tempo reale.

## 5. Cosa non si rompe

Inchiostro in multiply e foto a colori pieni, post-it scansionato con ingresso e uscita "carta", foto al centro sul desktop, colonna del telefono, continuità del movimento (§5.5 della spec responsive), tastiera (Tab per livello, Invio/Spazio, Esc, focus che torna), `prefers-reduced-motion`, contrasti.

## 6. Criteri di accettazione

- 1440×900, 1280×720, 1024×640, 768×1024, 402×874 su tutti e tre i livelli, con About, planetRock e BLE BLE:
  - testi in inglese;
  - Handbold con gli spazi giusti;
  - post-it pieno, senza più di un terzo vuoto;
  - niente che si tocchi.
- Livello 1 più compatto; CTA che compare e sparisce come in §2.
- About in focus: corallo con "About" in nero; satelliti senza tratteggiate, con l'iniziale, e il tocco porta alla categoria.
- "← back to the map" e il gesto indietro chiudono la lettura; chiusa la lettura, il gesto indietro non resta intrappolato nella pagina.
- Zoom:
  - apertura e chiusura fluide;
  - chiusura con tocco, ×, Esc e indietro;
  - il focus torna al media.
- Pausa: tutto fermo e ripartenza senza salti; un clic su un cerchio apre comunque la lettura.
- Console: zero errori, zero richieste fallite.

## 7. Rischi

- **Cronologia:** la navigazione avanti/indietro tra le voci della lettura e lo zoom va provata in tutti gli ordini (apri, zoom, indietro, indietro).
- **Font:** Handbold ha 81 glifi come il Myfont; trattino, punto medio e frecce vengono dal font di riserva, come oggi.
- **Peso:** tre icone (poche KB dopo il ritaglio) e un font da 16 KB; nessuna dipendenza nuova.

## 8. Revisione dell'01/10

Richiesta di Giulia: link dei progetti, pausa sotto il copyright, About che resta attivo al clic, satelliti di About vicini come al livello 0, passaggio tra categorie "lineare", sottolineatura a mano su "back to the map", interazione anche tra le altre categorie al livello 2.

Scelte confermate prima dello sviluppo:

| Domanda | Scelta |
|---|---|
| VTwo | È Gated Commune: il titolo diventa VTwo |
| Double Impression | È EdgeFX: il titolo diventa Double Impression |
| "Lineare" | Coerente col movimento dei passaggi tra i livelli 0, 1 e 2: un solo movimento diretto, senza ripassare dalla mappa |
| Sottolineatura di "back to the map" | Solo al passaggio del mouse |

- **Link.** "View project ↗" col post Instagram per BLE BLE, VTwo, Game Over, planetRock, Dancers Map e Flower. Dagli indirizzi sono tolti i parametri di tracciamento della condivisione (`utm_source`, `stkn`): il post si apre uguale. Chi non ha un link non ha la riga: Dune, Double Impression, Short Stories, Blood Eye. About: Instagram e LinkedIn, YouTube tolto.
- **Pausa.** Sotto il copyright, centrata, anche sul desktop (prima in basso a destra). Nella colonna resta nel piè di pagina sotto il copyright.
- **About attivo al clic.** Corallo con "About" dal primo istante: l'hover lo mostrava già attivo, e l'aspetto che seguiva l'apertura faceva tornare per un istante il logo giallo. Il logo torna solo quando About si chiude o, in un passaggio diretto, lascia il centro. L'aspetto di About si calcola anche in `render`: con "riduci movimento" il loop non gira, e prima l'hover e il focus non lo cambiavano mai (difetto preesistente).
- **Satelliti di About vicini, come al livello 0.** Con About in focus le categorie gli girano attorno a 12 unità dal bordo, con gli angoli e il giro dei semi del livello 0, sul desktop (0,4) come nella colonna (0,45). Prima sul desktop stavano sull'orbita larga delle thumb e nella colonna ai posti delle thumb.
- **Passaggio diretto tra categorie (`cambiaFocus`).** Sostituisce la sequenza "chiudi, poi riapri".
  - Un solo movimento, con la curva e la durata dei passaggi di livello (1,6 s, veloce all'inizio e morbido alla fine). Ogni cerchio va dritto dal suo posto al nuovo, con la scala di partenza di adesso.
  - Il nuovo cerchio in focus è corallo da subito e cresce; le sue thumb gli escono dal centro. Il vecchio passa dal corallo al suo colore mentre rimpicciolisce, e ritira le thumb dentro di sé.
  - La foto in lettura torna dentro il vecchio cerchio mentre quella nuova esce dal nuovo (800 ms, come il volo d'ingresso). Il post-it si stacca subito e il nuovo si incolla quando la foto è arrivata.
  - Le etichette cambiano testo spegnendosi e riaccendendosi a metà. La tratteggiata About–categoria passa da com'era a come sarà.
  - Tocchi, Esc e gesto indietro durante il passaggio vanno in coda. La voce della cronologia viene sostituita, quindi indietro torna alla mappa.
  - Verificato fotogramma per fotogramma su desktop e telefono: 60 fps, nessun salto (oltre 25 unità o 0,08 di scala tra due fotogrammi).
- **Tutti i cerchi del livello 2 si toccano.** Anche i semi, cioè le altre categorie attorno ad About satellite, portano al loro livello 2. Per starci:
  - About satellite passa da 0,28 a 0,32 (colonna 0,4) e i semi da 0,18 a 0,24 (colonna 0,26); nella colonna About sale un po' (y 262), così il seme più basso non arriva sulla foto;
  - il cerchio di tocco non scende sotto 22 unità sul desktop e 30 nella colonna (~44px);
  - in hover, o col focus da tastiera, il nome compare accanto al cerchio, a matita; col Tab si leggono "Open VJ", "Open Image" e così via.
- **"back to the map".** Al passaggio del mouse una sottolineatura ondulata disegnata a mano si traccia da sinistra a destra in 380 ms e all'uscita si ritira; al posto della sottolineatura dritta. Sul touch non c'è; con "riduci movimento" compare senza animazione.
- **Meta.** Il "·" resta attaccato alla parola prima, così non va mai a inizio riga.
