# v14 come base dell'app, senza il pannello di taratura

Data: 2026-09-17
Stato: da approvare — punto d'arresto prima dello sviluppo

## 1. Richiesta

> "ora voglio che il prototipo `design-prototype/style-prototipe/roughjs_v14_file1_grandezza-immagini-fix.html` sia la base del sito jugasite. i parametri sotto vanno rimossi, deve rimanere solo i livelli/elementi."

Due cose distinte, entrambe da fare insieme:

1. **Aggiornare la base**: oggi `app/` è il porting di v12; diventa il porting di v14 (che include tutto v13).
2. **Rimuovere il pannello di taratura** ("i parametri sotto" = la striscia di controlli sotto l'SVG, sempre presente nei prototipi `roughjs_v*`) e i suoi listener/persistenza, lasciando solo scena, stato dei tre livelli ed elementi nominati nel `CLAUDE.md` di root.

## 2. Perché ora, e la tensione con il piano approvato

La spec madre (`docs/superpowers/specs/2026-07-25-setup-progetto-design.md`, §11) prevedeva di pubblicare il prototipo *con* il pannello (attività 1, già fatta) e spostarlo dietro `/studio` con Cloudflare Access solo all'attività 5. `STATUS.md` lo ribadisce: "Scelta consapevole: l'attività 1 pubblica il prototipo identico."

Questa richiesta cambia quel piano: il pannello sparisce **ora**, senza che esista ancora un posto dove i ~25 parametri restino regolabili (`/studio` arriva solo con l'attività 5, `schema.ts` con la 3). L'effetto pratico: **i parametri diventano costanti fisse nel codice**, ai valori di default che il pannello mostra oggi. Restano lì finché le attività 3 e 5 non li rendono di nuovo regolabili altrove.

Non è una obiezione: è la conseguenza diretta della richiesta, e va confermata esplicitamente prima di procedere (vedi §7). Se la risposta è sì, l'attività 5 della spec madre non "sposta" più il pannello: lo **ricostruisce da zero** guidato da `schema.ts`, perché qui lo cancelliamo invece di spostarlo. Vale la pena saperlo ora.

## 3. Cosa ho letto

- `CLAUDE.md` (root) e `app/CLAUDE.md` — regole, nomenclatura 0-1-2, vincoli su peso e parametri tarati.
- `docs/superpowers/specs/2026-07-25-setup-progetto-design.md` — piano madre, §4 (struttura), §6.2 (pannello studio), §8 (processo), §11 (ordine dei lavori).
- `STATUS.md` — stato attuale, bug noto sul `DOT_SIZE`, nota su v13/v14 come "prove rapide fuori dal flusso".
- `app/index.html` e `app/src/main.js` per intero (1303 righe) — quello che oggi è pubblicato/pubblicabile.
- `design-prototype/style-prototipe/roughjs_v14_file1_grandezza-immagini-fix.html` per intero (1440 righe).
- `design-prototype/style-prototipe/roughjs_v13_file1_bg-quadretti.html` (solo il markup HTML iniziale, per isolare cosa v13 introduce rispetto a v12).
- Elenco file in `design-prototype/` e `app/public/` (per capire quali asset esistono già e quali mancano).

## 4. Il diff reale, non solo il changelog dei commit

I commit dicono "fix slider" (v14) e "font custom, sfondo a quadretti" (v13). Leggendo il codice, il diff tra quello che è pubblicato oggi (porting di v12) e v14 è più ampio di così. Quattro cambi di comportamento, non solo estetici:

### 4.1 Il meccanismo "hubFan" sparisce

Oggi (`app/src/main.js`): cliccare su **About** al livello 1 non entra nel livello 2. Apre invece un "ventaglio" di immagini (`updateHubFan`, `startHubFan`, `clearHubFan`, `fanLineLayer`, `fanFrameLayer`, `n.selected`, `n.fanGroup`) — un comportamento diverso da quello dei tre nodi categoria.

In v14 questo meccanismo **non esiste più**: About si comporta come Interactive/Motion/Concept, entra nel livello 2 con la sua unica immagine (`giulia.jpg`) e ha un proprio `readPanel`. Il codice per il ventaglio (`updateFocus`, `enterLevel2`, il click handler) è stato riscritto per gestire "F può essere hubNode" come caso normale, non speciale.

**Conseguenza sulla nomenclatura**: `hubFan` non compariva nel root `CLAUDE.md` come elemento riconosciuto — è debito del vecchio porting v12, non nomenclatura da preservare. Rimuoverlo allinea il codice al documento, non se ne allontana.

### 4.2 La sequenza di ingresso al livello 2 cambia da 3 fasi a 2

Oggi: **(A)** l'immagine vola dall'anello al pannello, **(B)** la cornice si apre dall'immagine al rettangolo pieno del `readPanel`, **(C)** titolo e testo sfumano dentro. Tre tempi (`INTRO_A_MS`, `INTRO_B_MS`, più la dissolvenza del testo legata alla fine di B).

In v14: **(A)** l'immagine vola e cresce (lineare, stessa durata `INTRO_A_MS`), la cornice resta sempre e solo intorno all'immagine (non si allarga più al pannello), **(B)** titolo e testo sfumano dentro con una durata propria (`TEXT_FADE_MS`, non più legata al completamento di una fase B intermedia). Il commento nel file lo dice esplicitamente: "Due tempi lineari" contro "Tre tempi, lineari" di oggi.

È un cambio di coreografia visibile, non un dettaglio interno.

### 4.3 Il fix vero e proprio: `DOT_SIZE` proporzionale a `IMG_BASE`

Il bug noto (`STATUS.md`): lo slider "grandezza immagini" (livello 1) pilotava `IMG_BASE`, ma `DOT_SIZE` — la taglia del `projectDot` in orbita — era una costante fissa (`10`) che lo slider non toccava mai. v14 introduce `IMG_BASE_DEFAULT` (il valore di `IMG_BASE` letto dallo slider al boot, cioè 130) e in tre punti (`focusSlotRect`, il loop di disegno dei `projectDot`, `enterLevel2`) sostituisce `DOT_SIZE` con `DOT_SIZE * IMG_BASE / IMG_BASE_DEFAULT`.

**Nota per questa attività**: rimuovendo lo slider, `IMG_BASE` diventa una costante fissa uguale a `IMG_BASE_DEFAULT` — quindi il rapporto `IMG_BASE / IMG_BASE_DEFAULT` vale sempre `1` e il fix è algebricamente muto nella scena pubblicata. Ha comunque senso portarlo: è la versione corretta della formula, pronta per quando la manopola tornerà (attività 3), e non costa nulla tenerla.

### 4.4 Sfondo e font: un cambio di superficie, non di struttura

- `#stage-bg`, un `<div>` con `squared-paper-texture.jpg` sotto l'SVG; l'SVG passa a `mix-blend-mode: multiply`, quindi diventa "inchiostro sopra il foglio a quadretti" invece che tratti su sfondo bianco pieno.
- Due font custom via `@font-face`: **"My Write"** (`My_write_Regular.ttf`), aggiunto come quinta opzione nel selettore di font delle etichette (non il default: il default resta "Caveat", identico a oggi) — e **"My Font"** (`Myfont-Regular.ttf`), usato incondizionatamente nel CSS per i paragrafi del `readPanel` (`#read-body p { font-family: 'My Font', ... }`), quindi **sempre attivo**, non legato a nessuno slider.

Questi non sono "parametri" nel senso della richiesta (non hanno uno slider dedicato che sparisce), sono parte del "livello/elemento" — la spec li tratta come base da portare, ma segnalo che sono scelte estetiche mai confermate visivamente finché non gira uno screenshot (§7).

## 5. Il pannello: cosa sparisce esattamente

Nel markup di v14, sotto `#stage-wrap`, tre blocchi:

**Riga di controlli globali** (sempre visibile): stato testuale (`state-label`), pulsante "torna al livello 0" (`reset`), `fps` (fps del boil), `font-sel` (selettore font etichette), `txt-fps`/`txt-int` (frequenza e intensità del jitter delle etichette), `cfg-apply`/`cfg-import`/`cfg-status` (salvataggio/esportazione/importazione della configurazione via `localStorage` e file JSON).

**Gruppo livello 0** (`data-level="0"`): `gif-speed`, `disc-color`, `pen-speed`, `vis-loops`, `zoom-ms`.

**Gruppo livello 1** (`data-level="1"`): pulsante "rigenera slot progetti" (`reroll`), `sat-size` (= `IMG_BASE`), `orbit-r`, `float-amp`.

**Gruppo livello 2** (`data-level="2"`): `prev-size` (= `THUMB_SIZE`), `swap-a`, `swap-b`, `focus-size`, `focus-gap`, `seed-size`, `seed-gap`, `intro-a`, `intro-b`.

Più il paragrafo didattico in corsivo in fondo (spiega i tre livelli a chi guarda il prototipo) — è documentazione per chi tara il pannello, non un elemento della scena: sparisce con lui.

**Lato JavaScript**, sparisce insieme al markup:
- `showLevelControls()` e `levelGroups` (mostra/nasconde i gruppi per livello — non ha più nulla da mostrare/nascondere);
- ogni `addEventListener` sui controlli sopra (circa 20 blocchi);
- l'intero blocco di persistenza: `CFG_KEY`, `CFG_IDS`, `collectConfig`, `applyConfig`, `restoreConfig`, `flashStatus`, i listener di `cfg-apply`/`cfg-import`.

Questo è esattamente ciò che la regola di `app/CLAUDE.md` già anticipa: *"Ogni parametro regolabile passa da `schema.ts`... mai una `let` globale sparsa più il suo `<input>` più il suo listener"* — qui si toglie l'`<input>` e il listener, la `let` resta (come costante).

## 6. Cosa resta: i livelli/elementi

Tutto ciò che è nominato nel `CLAUDE.md` di root, invariato nella struttura:

- **Livello 0**: `logoNode`/`logoFill`/`logoScribble` (bordo vivo via p5, resta nello scope di questa attività — esce solo all'attività 2 "peso"), `logoRing`, `seedNode`.
- **Livello 1**: `hubNode`, `categoryNode`, `categoryLink`, `categoryLabel`, `toggleIcon`, `projectDot`, `projectRing`. `hubFan` esce (§4.1) — non era nomenclatura riconosciuta.
- **Livello 2**: `focusNode`, `focusRing`, `projectThumb`, `satelliteNode`, `satelliteInitial`, `thumbLink`, `readPanel`, `readFrame`, `readLink`, `readSwap`. Con la novità di v13/v14: **About può essere `focusNode`** con lo stesso comportamento delle categorie (§4.1) — coerente con la tabella del livello 2 in `CLAUDE.md`, che non fa eccezioni per About.

Fisica, molle (`HOME_K`, `EDGE_K`, `DMP`), gap, `FLOAT_PHASES`, seed di rough: **non toccati**, restano gli stessi valori/formule di oggi in entrambi i file.

## 7. Verifica: cosa si rompe togliendo il pannello, e cosa va deciso

### 7.1 Variabili che leggono il DOM al boot — vanno hardcodate, non lasciate così

In v14 alcune costanti non sono numeri letterali ma letture dirette dei controlli al caricamento dello script:

```js
let IMG_BASE = Number(imgSizeSlider.value);      // legge <input id="sat-size" value="130">
let ms = 1000 / Number(fpsSlider.value);          // legge <input id="fps" value="16">
let textMs = 1000 / Number(txtFps.value);         // legge <input id="txt-fps" value="6">
```

Tolto il markup, `imgSizeSlider`/`fpsSlider`/`txtFps` sono `null`: `.value` su `null` lancia un errore e **la scena non parte**. Non è un dettaglio implementativo secondario: senza questi tre valori sostituiti da costanti letterali, il porting non funziona, punto. Vanno hardcodati ai valori che il markup imposta oggi (130, 16, 6) — non a numeri diversi, salvo conferma esplicita.

Stessa cosa per `applyFont()`, che legge `fontSel.value` a ogni chiamata (non solo al boot): va sostituito con il nome del font scelto come default (vedi 7.3), scritto direttamente nel codice.

`jitterLabels()` legge `txtInt.value` a ogni frame (o quasi): va sostituito con la costante `50` (intensità di default), cioè `k = 0.5` fisso.

`restoreConfig()` gira **all'avvio**, prima del primo render, e chiama `document.getElementById(id).value = ...` per 21 id del pannello: con il pannello rimosso va tolta per intero, non semplicemente lasciata (fallirebbe al primo `id` mancante).

### 7.2 Il pannello non è l'unico modo di interagire con la scena — verificato

Cliccare i nodi, trascinarli, aprire/chiudere il livello 2, far scorrere le immagini in lettura: tutto passa da `pointerdown`/`click`/`pointermove` sugli elementi `hit` della scena, indipendenti dal pannello. **Il pannello non serve a navigare**, solo a tarare l'aspetto. Rimuoverlo non toglie nessuna funzionalità di navigazione ai visitatori.

**Eccezione da segnalare**: il pulsante "torna al livello 0" (`reset`) *è* nel pannello, ed è **l'unico modo di tornare al livello 0** una volta usciti (il livello 1 non ha un percorso di ritorno al livello 0 — coerente con la tabella di `CLAUDE.md`, che descrive il livello 0 come apertura una tantum, non come uno stato a cui si torna). Tolto il pannello, un visitatore che ha superato il livello 0 può tornarci solo ricaricando la pagina. Se è il comportamento voluto (il livello 0 è una "firma" d'apertura, non un capolinea) non serve altro; se invece serve un modo di tornarci dalla scena stessa, è fuori dallo scope di "solo rimuovere il pannello" e va deciso a parte.

### 7.3 Decisioni aperte da confermare — non le prendo io

1. **Font delle etichette**: resta "Caveat" (comportamento identico a oggi) o diventa "My Write" (il font custom, pensato apparentemente per essere quello buono, ma mai impostato come default in nessun prototipo)? Se non specificato, la spec assume **Caveat**, cioè nessun cambiamento percepito su questo punto.
2. **"My Font" nel `readPanel`**: in v14 è già sempre attivo (non è un parametro, è CSS fisso) per i paragrafi del testo di lettura. Lo pubblichiamo così, o resta un esperimento da approvare via screenshot prima? Se sì, va comunque copiato l'asset (è minuscolo, non è un problema di peso).
3. **Sfondo a quadretti + scena in `multiply`**: cambio visivo di superficie su tutta la scena, mai confermato con uno screenshot reale prima d'ora. Lo pubblichiamo insieme a questa attività o lo si isola in un passaggio a parte con la sua conferma visiva dedicata?
4. **Rimozione di `hubFan` / About come `focusNode` a tutti gli effetti** (§4.1): cambia un comportamento di click già pubblicato (o pubblicabile) oggi. Confermare che è voluto.
5. **Sequenza d'ingresso al livello 2 da 3 a 2 fasi** (§4.2): stessa cosa, cambia la coreografia.
6. **Pulsante "torna al livello 0"**: si perde e basta (§7.2), o serve un rimpiazzo minimo prima di chiudere l'attività?
7. **La tensione col piano madre** (§2): i ~25 parametri restano costanti fisse nel codice fino alle attività 3 e 5. Confermare che va bene così, sapendo che l'attività 5 non "sposterà" più un pannello esistente ma lo ricostruirà da zero su `/studio`.

Non propongo risposte: sono scelte di design o di processo, non tecniche.

**Decisioni prese (confermate dall'utente il 2026-09-17):**

1. Font etichette: **"My Write"** diventa il default (non più Caveat).
2. "My Font" nel `readPanel`: pubblicato subito insieme a questa attività.
3. Sfondo a quadretti + `multiply`: pubblicato subito insieme a questa attività.
4. Rimozione `hubFan` / About come `focusNode`: confermata, fa parte dell'adozione di v14 come base.
5. Sequenza d'ingresso al livello 2 a 2 fasi: confermata, fa parte dell'adozione di v14 come base.
6. Pulsante "torna al livello 0": **si perde**, nessun rimpiazzo in questa attività. Il livello 0 resta una firma d'apertura una tantum.
7. Tensione col piano madre (§2): confermata implicitamente procedendo — i parametri restano costanti fisse fino alle attività 3/5.

## 8. Asset nuovi da copiare in `app/public/`

`app/` è autosufficiente per regola (`CLAUDE.md` root e `app/CLAUDE.md`): non deve mai puntare a `../../juga-space/` né a percorsi fuori da sé. v14 introduce tre file che oggi vivono solo in `design-prototype/` (non in `juga-space/`, sono asset nuovi, non del vecchio sito):

| File | Dove sta oggi | Uso in v14 |
|---|---|---|
| `My_write_Regular.ttf` | `design-prototype/My_write_Regular.ttf` | font opzionale etichette (non default, §7.3.1) |
| `Myfont-Regular.ttf` | `design-prototype/Myfont-Regular.ttf` | font sempre attivo, corpo del `readPanel` |
| `squared-paper-texture.jpg` | `design-prototype/squared-paper-texture.jpg` | sfondo `#stage-bg` |

Vanno copiati dentro `app/public/` (una sottocartella, es. `public/fonts/` e `public/texture/` — nome esatto è dettaglio di sviluppo, non di questa spec) e referenziati con percorso assoluto `/…`, come già avviene per `logo-frames/` e `media/` in `app/src/main.js` oggi (`/logo-frames/${i}.png`, `/media/`) — **non** con il percorso relativo `../` che i prototipi usano perché sono file autonomi in `design-prototype/`.

I 6 JPG di progetto (`ble-ble.jpg`, `game-over.jpg`, ecc.) e i 12 PNG del logo sono identici tra v12 e v14: nessuna nuova copia necessaria lì.

Nota minore, non un problema: il `<title>` di v14 dice ancora "v13 file1 · sfondo a quadretti..." — non è stato aggiornato quando il file è diventato v14. Non ha effetto sul comportamento (il `<title>` dell'app pubblicata è comunque un altro, non copiato dal prototipo), lo segnalo solo per completezza della lettura.

## 9. Approccio di migrazione proposto

1. **Branch** `feat/v14-base` (attività singola, effetti visibili: segue `.claude/commands/attivita.md`).
2. **`app/index.html`**: rimuovere l'intera sezione dei controlli (righe corrispondenti alle tre `.ctrl-row` e ai tre `.level-group`, più il paragrafo didattico finale — vedi §5). Restano `#stage-wrap` (SVG + `#stage-bg` + `#read-panel`), i tag `<link>`/`<style>` dei font necessari (Google Fonts per "Caveat" e le altre opzioni non rimosse dal `<select>` visto che il `<select>` stesso sparisce — da ridurre al solo font scelto, punto aperto in §7.3.1), il nuovo `@font-face` per "My Font" (sempre) e per "My Write" (solo se il punto 7.3.1 lo conferma), script tag di p5 da CDN (invariato, esce solo all'attività 2) e `<script type="module" src="/src/main.js">`.
3. **`app/src/main.js`**: sostituire con la versione derivata da v14, mantenendo gli adattamenti già fatti per v12 (import `rough` da npm invece che tag CDN, `MEDIA = '/media/'`, `LOGO_FRAMES` da `/logo-frames/`). In più:
   - ogni `let X = Number(<id>Slider.value)` diventa `const X = <valore letterale attuale>`;
   - ogni blocco `addEventListener` sui controlli del pannello viene rimosso;
   - `showLevelControls`/`levelGroups` rimossi (non hanno più markup da pilotare);
   - l'intero blocco di persistenza (`CFG_*`, `collectConfig`, `applyConfig`, `restoreConfig`, `flashStatus`) rimosso;
   - `applyFont()`/`jitterLabels()` aggiornate per usare le costanti hardcodate invece di leggere elementi DOM (§7.1);
   - portato il comportamento About-come-focusNode e la rimozione di `hubFan` (§4.1), la sequenza a 2 fasi dell'ingresso al livello 2 (§4.2), il fix proporzionale di `DOT_SIZE` (§4.3).
4. **Asset**: copiare i tre file nuovi in `app/public/` (§8).
5. **Non toccare**: `app/CLAUDE.md` menziona ancora "il prototipo v12" come base — andrà aggiornato a fine attività (compito dello sviluppatore/della chiusura attività, non di questa spec, ma segnalo che va fatto per non lasciare la documentazione disallineata).

## 10. Criterio di riuscita

**Deve cambiare, a schermo:**
- Nessuna striscia di controlli sotto la scena, in nessun livello.
- Sfondo a quadretti sotto la scena, scena in `multiply` sopra (salvo la decisione al punto 7.3.3).
- Testo del pannello di lettura nel font "My Font" (salvo 7.3.2).
- Cliccare su About al livello 1 apre il livello 2 con lettura, come le altre categorie — non più il ventaglio di immagini.
- L'ingresso al livello 2 ha la coreografia a 2 fasi di v14, non più a 3.

**Deve restare identico:**
- Nomi, geometria e fisica di tutti i `…Node`/`…Link`/`…Label`/`…Icon`/`…Ring` del root `CLAUDE.md`.
- Tutti i valori di tuning che il pannello mostrava per default oggi (`HOME_K`, `EDGE_K`, `DMP`, `FLOAT_PHASES`, `ORBIT_R=250`, `GROW_MS=1600`, `SWAP_A_MS`/`SWAP_B_MS=450`, `FOCUS_SCALE=3.4`, `FOCUS_GAP=30`, `SEED_OF_HUB=0.55`, `SEED_GAP_2=6`, `IMG_BASE=130`, `THUMB_SIZE=130`, fps boil `16`, fps testo `6`, intensità jitter `50`, velocità gif `1.0×`, colore sfondo logo `#EFFF0F`, `PEN_SPEED=3.5`, `VIS_LOOPS=4.5`) — diventano costanti, non cambiano di valore.
- Font delle etichette (Caveat), salvo diversa conferma al punto 7.3.1.
- Tutte le interazioni di navigazione (click, drag, hover, swap tra immagini in lettura) — nessuna dipendeva dal pannello (§7.2), eccetto il ritorno al livello 0 (§7.2, da confermare).

## 11. File toccati, portata, rischio

| File | Tipo di modifica | Portata stimata |
|---|---|---|
| `app/index.html` (138 righe oggi) | rimozione ~85 righe di markup pannello, aggiunta `#stage-bg` + `@font-face` | riscrittura quasi totale del file, struttura semplice |
| `app/src/main.js` (1303 righe oggi) | riscrittura consistente: ~20 blocchi di listener rimossi, ~50 righe di persistenza rimosse, ~150 righe di logica `hubFan`/focus riscritte secondo v14, fix `DOT_SIZE` in 3 punti, costanti hardcodate al posto di letture DOM | alto: non è un patch, è una sostituzione quasi completa guidata da v14 |
| `app/public/` | 3 file nuovi copiati (font × 2, texture × 1) | basso |
| `app/CLAUDE.md` | aggiornamento "stato attuale" da v12 a v14-senza-pannello | basso, a chiusura attività |
| `STATUS.md` | aggiornamento a fine attività (fuori scope di questa spec) | — |

**Rischio**: non tecnico (v14 funziona già come prototipo, non c'è logica da inventare), ma di **fedeltà nella trascrizione** — sbagliare uno dei ~25 valori hardcodati nel copiare da slider a costante sarebbe silenzioso (nessun errore, solo un'animazione "un po' diversa"), lo stesso tipo di rischio che il `CLAUDE.md` di root già segnala per i parametri di tuning. Da collaudare con confronto visivo diretto contro il prototipo v14 aperto nel browser (non solo contro screenshot precedenti dell'app, che qui cambiano di proposito — §10).

Trattandosi di attività con effetti visibili attesi e voluti, la conferma finale del flusso `/attivita` è sugli screenshot, non sull'identità con lo stato precedente (che qui non è il criterio).

## 12. Alternative scartate

- **Tenere il pannello ma nasconderlo con CSS** (`display:none`): scartata. Il codice morto (listener, persistenza) resterebbe nel bundle scaricato da ogni visitatore, contro il requisito di peso, e contro la lettera della richiesta ("i parametri sotto vanno rimossi").
- **Portare solo il fix `DOT_SIZE` (v14) senza i cambi di v13**: scartata perché la richiesta è esplicita ("v14 sia la base") e v14 *include* v13 (non è alternativo, è incrementale) — STATUS.md lo conferma.
- **Rifare da zero il porting invece di partire da v12-già-in-app**: scartata. L'adattamento per npm/percorsi già fatto per v12 (rough.js da npm, `/media/`, `/logo-frames/`) resta valido e va riusato, non rifatto.
