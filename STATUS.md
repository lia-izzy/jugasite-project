# STATUS — Juga Space

Stato corrente dei lavori — non un diario. Si aggiorna a fine attività, non a ogni commit; lo storico si legge da `git log -p -- STATUS.md`, non da qui.
Piano di riferimento: `docs/superpowers/specs/2026-07-25-setup-progetto-design.md` (§11, ordine dei lavori).

**Ultimo aggiornamento:** 2026-10-04 · decise le scelte per la produzione (impianto, contenuti JSON, pubblicazione); lavoro in corso sul branch di prova `prova/sito-completo`

---

## Dove siamo

**Attività 1 — Fondamenta: quasi completa.** Il prototipo v12 è diventato un'applicazione buildabile e versionata. Manca la pubblicazione.

| | Stato |
|---|---|
| `git init` sulla root, primo commit | ✅ |
| Repo GitHub `lia-izzy/jugasite-project`, push di `main` | ✅ |
| `app/` buildabile con Vite, rough.js da npm | ✅ |
| Media copiati, `app/` autosufficiente | ✅ |
| Configurazione Claude Code (comandi, agenti, CLAUDE.md) | ✅ |
| Verifica visiva: scena identica al prototipo v12 | ✅ |
| Progetto Cloudflare Pages collegato al repo | ❌ |
| Cloudflare Access sulle anteprime | ❌ |

**Il sito non è ancora online.**

## Il sito com'è oggi

Un file solo: `app/src/main.js`, ora portato dal prototipo `roughjs_v14_file1_grandezza-immagini-fix.html` (include tutto v13), **senza il pannello di taratura**. `index.html` ha solo `#stage-wrap` (SVG + sfondo a quadretti + `readPanel`): niente più markup di controlli, niente listener, niente persistenza `localStorage`/JSON. Spec di riferimento: `docs/superpowers/specs/2026-09-17-v14-base-app-rimozione-pannello.md`.

- Build: **48,6 KB di JS** (17,5 KB gzip) + immagini + i nuovi asset (`My_write_Regular.ttf`, `Myfont-Regular.ttf`, `squared-paper-texture.jpg`).
- **p5.js è ancora un tag CDN** in `index.html` (~1 MB): serve solo da loop e generatore di punti per lo scarabocchio del livello 0. Esce nell'attività 2.
- **Il pannello di taratura non esiste più.** I `~25` parametri che pilotava sono ora `const` hardcodate ai valori di default (font etichette "My Write", font `readPanel` "My Font", sfondo a quadretti, `sat-size`/`fps`/`orbit-r` e affini) — non sono ancora dati (`schema.ts`, attività 3), solo costanti nel codice. Restano così finché le attività 3 e 5 non li rendono di nuovo regolabili: a quel punto `/studio` va **ricostruito da zero**, non spostato, perché qui il pannello è stato cancellato e non nascosto.
- **Il pulsante "torna al livello 0" non esiste più**: una volta usciti dal livello 0 si rientra solo ricaricando la pagina. Scelta consapevole — il livello 0 è una firma d'apertura una tantum, non un capolinea.
- **About si comporta come le altre categorie**: entra nel livello 2 con un proprio `readPanel`. Il vecchio meccanismo "hubFan" (ventaglio di immagini) è stato rimosso.
- Il flusso non è ancora unidirezionale: `drawBoil` legge lo stato, calcola i tempi *e* disegna. Si separa con l'attività 4.
- **Firma, contatto email e copyright fissi su tutti e tre i livelli** (`#page-signature`, `#page-contact`, `#page-copyright` in `index.html`, dentro `#stage-wrap`, ancorati al viewport, `mix-blend-mode:multiply`): nome 32px, "(Juga Space)" 24px, email 32px, copyright 18px, fissati da Giulia.
- **Palette del moodboard applicata**: nodi idle `#6155F5`, hover/selezionato `#FF434A`, giallo del logo `#EDFF00`, inchiostro `#404040` (tratti rough, firma, copyright, testo del pannello), email `#6155F5`. Le etichette su hover/selezionato restano `#1a1a1a`: su corallo `#404040` scenderebbe a 3:1. Il tratto vivo attorno al logo è 3.5 (i cerchi rough pesano di più a parità di valore, per il doppio tratto di rough.js).
- **Prototipo post-it: `design-prototype/postit-responsive.*`, approvato da Giulia** (in `main`; `app/` non toccata). È la versione di riferimento; `postit-prova.*` resta il "prima" da confrontare e non si sviluppa più. Da riportare in `app/`: i miglioramenti di fluidità, coda dei clic e cronologia valgono anche per il sito vero. Spec: `2026-09-29-postit-responsive.md` (le due impaginazioni) e `2026-09-30-postit-revisione-scheda.md` (revisioni del 30/09 e dell'01/10); le ultime revisioni dell'01/10 (zoom, post-it, inviti, icone) e del 04/10 (invito "click", font, "go back") sono prove rapide senza spec, descritte nei commit `9d555a1`, `e426e75`, `b7d0e1d` e `4882536`. Revisione in vista di `app/`: `2026-10-01-revisione-postit-responsive-per-app.md`. Stato:
  - **Due impaginazioni, un punto di rottura** (`(orientation: portrait), (max-width: 899px)`, nel CSS e in `MQ_COLONNA`: vanno cambiati insieme). "Scena" sul desktop: riquadro 1200×780, foto in lettura al centro. "Colonna" su telefono, tablet in verticale e zoom forte: intestazione, scena larga al massimo 600px, livello 2 in colonna che scorre.
  - **Sito in inglese.** Categorie VJ (Game Over, Dancers Map, VTwo), Image (planetRock, Dune, Flower), Sign (BLE BLE, Double Impression, Short Stories, Blood Eye), About (Giulia). **VTwo, Flower, Double Impression, Short Stories e Blood Eye hanno ancora meta e testo provvisori**, da sostituire coi contenuti veri di Giulia. "View project ↗" col post Instagram per BLE BLE, VTwo, Game Over, planetRock, Dancers Map e Flower; gli altri non hanno link. About: Instagram e LinkedIn.
  - **Font e icone.** Font di Giulia del 04/10 in `design-prototype/fonts/`: Headline per firma, etichette e titoli (era Handbold), Paragraph per tutti gli altri testi (era Myfont2). Stessi glifi dei vecchi: ©, · e lettere accentate mancano e cadono sul font di sistema. In `app/` restano i font vecchi. Icone di Giulia (versioni dell'01/10, ritagliate e ridotte a ~15 KB) per la mail sul telefono, la pausa e il play in `design-prototype/icone/`. Post-it: scansione nuova `postit-2.png` (560 KB; `postit.png` resta per `postit-prova`).
  - **Livelli 0 e 1.** Al livello 0 il logo oscilla sempre, su un'ellisse (`oscillazioneLogo`). Categorie a 230 unità da About (nella colonna braccio in alto a 250). Inviti a mano 3 s dopo il caricamento della pagina o l'arrivo nella sezione, senza interazioni: "open me" verso il logo; al livello 1 "open" verso VJ e, 0,9 s dopo, "drag" verso Sign; al livello 2 "click" verso la thumb più vicina, che la freccia segue mentre gira (non su About, che non ha thumb). Ognuno sparisce quando si fa quello che dice e non torna; il livello 2 chiude quelli del livello 1.
  - **Livello 2.** About in focus è attivo (corallo, "About" in nero) e resta così per tutta l'uscita, come le categorie. Tutti gli altri cerchi si toccano e portano al loro livello 2 con un passaggio diretto (`cambiaFocus`: un solo movimento, con la curva dei passaggi di livello). Anche nella colonna About satellite e thumb girano attorno al cerchio in focus, come sul desktop (orbita 140 unità, fascia dei nodi 440: `FASCIA_COLONNA` e il `margin-top` di `#read-panel` vanno cambiati insieme). Si esce col cerchio (il suo "−" lampeggia da solo 3 s dopo che si è posato), con "← go back", con Esc o col gesto indietro (cronologia: voci `{ lettura }` e `{ lettura, zoom }`). Link del post-it con la sottolineatura a mano in hover, come "go back".
  - **Post-it** alto quanto il testo, ma mai sotto il quadrato né sotto 230px di larghezza. Come un post-it vero, uguale in tutti i progetti e passaggi, senza dissolvenze: entra in linea retta da fuori finestra (in alto a destra) e si appiattisce posandosi; esce staccandosi dal fondo e tirato via nella stessa direzione.
  - **Zoom sul media in lettura.** La foto si solleva come una foto vera, con l'ombra che cresce, e si posa al centro della pagina del quaderno, grande al massimo quanto la pagina meno 30px per lato (`ZOOM_PAGINA`; sopra e sotto lo stesso spazio per la ×). Passa sopra a tutto, che resta fermo: testo, firma, mail, copyright, pausa e anche la costellazione, se il media è abbastanza grande da coprirla. Intanto la costellazione si stringe a catena al suo posto (`catenaZoom`): il cerchio in focus scende alla grandezza di About satellite, poi le thumb nella stessa proporzione, poi About coi semi all'80% e più vicino; le tratteggiate spariscono. Curva dei passaggi di livello, anelli sfalsati di 90ms; alla chiusura la stessa strada all'indietro. Su telefono le foto orizzontali crescono pochissimo (sono già larghe quanto la colonna). × disegnata a mano, che vibra con la cornice. Aperto: sul desktop la × si sovrappone all'indirizzo email in alto a destra.
  - **Copyright** sul desktop al 94% del riquadro (era all'88,6%), ~24px sopra il bordo della pagina a 1440×900.
  - **Pausa** del movimento continuo (orologio `amb()`), con sotto l'icona la parola "pause" / "play": sul desktop al centro, sopra il copyright; su telefono sopra il copyright, staccata di 16px. La scelta resta nel browser (`localStorage`). Con "riduci movimento" non compare.
  - **Video, foto e sfondo** come in `postit-prova`: loop muti di 5 s in `design-prototype/video/` (~10 MB), foto a colori pieni su `#stage-foto`, `paginaVB()` gemella del CSS di `#stage-bg` (vanno cambiati insieme).
  - **Scheda delle criticità** (`2026-09-30-postit-responsive-criticita.md`, con gli stati al 30/09).
    - Risolti dopo le revisioni: P1.20, P2.8, P2.21, P3.11, P3.14, P3.18, P3.24.
    - Chiuso per scelta di Giulia: P3.25 (l'indirizzo resta scritto in alto a destra, busta sul telefono).
    - In parte:
      - P2.22: c'è la freccia accanto ai link; il contrasto del viola sul post-it nuovo è sceso a 3,45:1 e resta da decidere.
      - P2.23: il triangolo è meno allungato, ma in orizzontale la costellazione scorre ancora.
      - P3.26 e P3.27.
    - Aperti: P2.9, P2.10, P3.12, P3.13, P3.15, P3.16, P3.19.
    - Ambiguità del percorso, aggiunte il 04/10: P1.28 (al livello 2 le altre categorie sono puntini senza nome, su touch non si riconoscono), P1.29 (il logo cambia significato a ogni livello), P2.30–32, P3.33–36.

## Decisioni in vigore

- **Nome del progetto Cloudflare Pages: `juga-space`** → l'URL pubblico sarà `juga-space.pages.dev`.
- **Nessun dominio proprio, per ora.** Access sulle anteprime funziona lo stesso; la protezione di `/studio` si configura quando il dominio arriva (serve il dominio sull'account Cloudflare).
- **TypeScript non entra all'attività 1.** Il codice è ancora un file solo e non c'è niente da proteggere: arriva con i moduli, alle attività 3-4. Vite importa `.ts` da `.js` senza configurazione.
- **rough.js 4.6.6 da npm** al posto della 2.1.1 da CDN. Verificato a occhio: il tratto è identico.
- **La skill `impeccable` è versionata** in `.claude/skills/` (104 file, ~1,5 MB): il flusso `/attivita` la richiama e un clone senza di lei non funziona.
- **Identità git.** I commit sono firmati `lia-izzy <giulia.galizzi98@gmail.com>` (configurazione locale al repo, la globale della macchina è un altro account). Il push viaggia con le credenziali di `AlbertoSRepo`, collaboratore sul repo.
- **v13 e v14 sono prove rapide fuori dal flusso `/attivita`.** Fatte deliberatamente senza spec dedicata né branch `feat/*`, direttamente su `main` — per scelta, non per errore. Riguardano solo il prototipo autonomo in `design-prototype/`: `app/src/main.js` non è stato toccato da questi due commit.
- **v14 è diventata la base di `app/`, anticipando il piano originale.** Attività fatta con spec e conferma complete (`docs/superpowers/specs/2026-09-17-v14-base-app-rimozione-pannello.md`), non una prova rapida. Il piano madre rimandava la rimozione del pannello all'attività 5; qui è stata tolta subito su richiesta esplicita. Conseguenza accettata: i parametri restano costanti fisse nel codice fino alle attività 3 e 5.
- **`squared-paper-texture.jpg` sostituita con una foto reale di pagina a quadretti** (1929×2555, ~760 KB): la deroga alla regola "peso" segnalata qui in precedenza (~8 MB) è superata, il nuovo file è già leggero.
- **Smoke test Playwright in vigore** (`app/playwright.config.js`, `app/test/smoke.spec.js`, `@playwright/test` in devDependencies). Gira sulla build (`vite preview`, non sul dev server, come da spec). Due progetti — `desktop` (Desktop Chrome) e `mobile` (Chromium, device `Pixel 7`: niente WebKit da installare/mantenere in più). Ogni test emula `prefers-reduced-motion: reduce` prima della navigazione: con `REDUCED=true` il loop `requestAnimationFrame` non parte (`main.js:1094`) e i nodi restano fermi alle posizioni base, altrimenti il galleggiamento renderebbe le coordinate dei click impredicibili. Il percorso testato: livello 0 → 1 (click al centro, sempre `hubNode`) → 2 (click sull'etichetta "Motion", `force:true` perché l'evento passa attraverso la label — `pointer-events:none` — al cerchio sottostante) → verifica titolo/immagine in lettura, zero errori console, zero richieste di rete fallite, screenshot per tappa. Il controllo "la home non scarica il chunk dello studio" non è ancora nel test: non ha senso finché `/studio` non esiste (attività 5).
- **Valori tarati applicati da `juga-proto-config.json`** (14 dei ~25 parametri del vecchio pannello v14, gli altri già coincidevano col default): `focus-size` 3.4×→1.5×, `focus-gap` 30→140, `sat-size` 130→220, `orbit-r` 250→290, `float-amp` 85%→100%, `prev-size` 130→150, `swap-b` 450→550ms, `intro-a` 900→800ms, `intro-b` 250→80ms, `seed-size` 0.55→0.65, `seed-gap` 6→12, `fps` 16→14, `txt-fps` 6→15, `txt-int` 50%→15%. Applicato solo in `app/` (il prototipo v14 resta invariato). Restano comunque `const` fisse: la domanda "questi valori diventano di nuovo regolabili" è ancora rimandata alle attività 3/5.
- **Questione aperta dell'attività 7 risolta in anticipo: la scena riempie la finestra.** Rimossa la card bianca con bordo che avvolgeva lo stage; la texture a quadretti (`stage-bg`) ora copre l'intera finestra del browser, con lo stage SVG (proporzione 1200×780 invariata) centrato dentro tramite `#stage-inner` (`width:min(100vw, 153.846vh); aspect-ratio:1200/780`). Deciso su richiesta esplicita, non ancora affrontato il resto dell'attività 7 (comportamento del livello 2 su telefono in verticale).

- **Il sito è in inglese** (Giulia, 30/09, applicato nel prototipo post-it): testi della pagina, categorie VJ, Image, Sign, About. Codice, commenti, commit e documentazione restano in italiano.

- **Branch: `main` più al massimo un branch di lavoro alla volta**, cancellato (anche su GitHub) appena unito a `main`. Giulia lavora da sola: i branch servono solo a isolare prove che si potrebbero buttare. Il 04/10 sono stati cancellati i cinque `feat/*` già fusi e `feat/postit-responsive`, unito a `main`. Branch aperto ora: `prova/sito-completo`, per test e modifiche sull'intero progetto; se le prove vanno bene si unisce a `main`, altrimenti si cancella.

- **Formato dei video dei progetti:** MP4 H.264, senza audio, loop dei primi 5 s, 720 px sul lato lungo, 30 fps, `-crf 32 -preset slow -pix_fmt yuv420p -movflags +faststart`; la serie Glitch a 540 px e `-crf 34`. Obiettivo 1–2 MB a clip; copertina = primo fotogramma in `.jpg`. Originali in `D:\Progetti_Raccolti\mp4 - Copia`, loop esportati in `web\loop\` della stessa cartella; ffmpeg installato con `winget install Gyan.FFmpeg`. `rive` (3,49 MB) è escluso dai progetti per scelta di Giulia; i loop per ora partono dall'inizio del video, non da un punto di loop scelto.

- **Impianto di produzione (04/10): Vite senza framework**, quello che c'è già. Astro si riconsidera solo se arriveranno pagine per singolo progetto (link condivisibili, SEO); React/Svelte scartati per i motivi della spec madre (§5).
- **I contenuti stanno in un JSON nel repo**, `app/src/content/site.json`, importato alla build: un errore blocca la build invece di rompere il sito online. Nessun CMS.
- **Pubblicazione col collegamento diretto di Cloudflare al repo GitHub**, non con GitHub Action + Wrangler: cambia la spec madre (§7). Niente segreti `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID` né file YAML. Conseguenza accettata: lo smoke test Playwright non blocca più la pubblicazione, si lancia in locale prima del push.

## Bug noti

- **Slider "grandezza immagini": risolto nel codice, ma dormiente.** Il fix proporzionale `DOT_SIZE * IMG_BASE / IMG_BASE_DEFAULT` (introdotto in v14) è stato portato in `app/src/main.js` con l'adozione di v14 come base. Poiché `IMG_BASE` è ora una `const` (il pannello non esiste più), il rapporto vale sempre 1 e il fix non ha effetto visibile oggi. Tornerà attivo quando `IMG_BASE` sarà di nuovo regolabile (attività 3, config).
- **Livello 2 su telefono verticale: il pannello di lettura va in overflow e la cornice rough dell'immagine "esce" dalla scena.** Scoperto dal primo screenshot mobile dello smoke test Playwright (progetto `mobile`, viewport 412×~840): su una finestra stretta lo stage si riduce a ~412×268px, il contenuto del `read-panel` (titolo + testo + immagine) supera l'altezza disponibile, e la cornice disegnata nell'SVG attorno a `read-img` — calcolata dal suo rect DOM reale via `rectToVB()` — si ritrova a un `top` oltre il fondo dello stage: con `svg#stage` in `overflow:visible` (index.html) il riquadro rough finisce visibile nella texture, sotto la scena. Non è una regressione di oggi: è la "questione aperta dell'attività 7" della spec madre (§13) — il layout del livello 2 su telefono verticale — mai vista prima perché non esisteva un modo automatico di controllare la resa su mobile. Da affrontare quando l'attività 7 tratta il comportamento del livello 2 su schermi stretti. Il prototipo post-it responsive lo risolve con l'impaginazione a colonna: la soluzione da portare in `app/` c'è già.

## Prossimo passo

Verso la produzione, in quest'ordine (deciso da Giulia il 04/10, sostituisce l'ordine 1-7 qui sotto fino al lancio):

1. **Il post-it entra in `app/`, e i contenuti escono dal codice.** Si porta `postit-responsive.*` in `app/` e, nello stesso passaggio, `NODES`, `READ_CONTENT`, `VIDEO` e `IMG_RATIO` diventano un solo `app/src/content/site.json`, importato alla build (non scaricato a runtime). Via p5. Le tre decisioni della revisione `2026-10-01-revisione-postit-responsive-per-app.md` sono chiuse: la pausa **non** si ricorda tra una visita e l'altra (via `localStorage`); lo zoom su telefono e l'entrata del post-it nella colonna restano come sono.
2. **Peso.** Logo, texture e post-it in WebP; font in WOFF2; poi `npm run media`, lo schema del JSON e il controllo alla build.
3. **Pubblicazione** col collegamento diretto di Cloudflare al repo: prima l'anteprima, poi `main`.
4. **Dopo il lancio:** attività 3-5 (config, motore, `/studio`) e TypeScript.

Asset già pronti in `app/public/`, **non ancora usati dal codice né committati** (entrano col commit del passo 1, dopo la verifica visiva):
- `logo-frames/*.webp`: i 12 frame a qualità 80, 316 KB contro 1,04 MB dei PNG, identici a occhio. I PNG si tolgono quando il codice punta ai WebP.
- `fonts/Headline-Regular.woff2` (9 KB) e `fonts/Paragraph-Regular.woff2` (9 KB), dagli `.otf` di Giulia del 04/10 (versione 1.002). Headline ha gli stessi glifi della 1.001 già in `design-prototype/fonts/`; Paragraph ne ha 50 ridisegnati. Mancano ancora `-` (trattino), `©`, `·`, `—`, le lettere accentate e le frecce `←` `↗`: cadono sul font di sistema.

Misurati e non ancora convertiti: `squared-paper-texture.jpg` 777 → 122 KB in WebP q75, `postit-2.png` 560 → 38 KB in WebP q80.

## Le attività, in ordine

| # | Attività | Effetti visibili |
|---|---|---|
| 1 | **Fondamenta** — repo, build, pubblicazione | sì — prima volta online |
| 2 | **Peso** — via p5, immagini WebP, cache dei path rough | no: screenshot identici |
| 3 | **Config** — `schema.ts`, `store.ts`, `config.json` | no |
| 4 | **Motore** — `state` / `layout` / `physics` / `render` | no |
| 5 | **Studio** — entry `/studio` col pannello, dietro Access | no su `/` |
| 6 | **Contenuti** — progetti, testi e immagini veri | sì |
| 7 | **Responsive** — scena a tutta finestra, livello 2 su telefono | sì |

Questione aperta per l'attività 7: il `viewBox` è fisso `1200×780` dentro una cornice bianca. Va deciso se la scena riempie la finestra e come si comporta il livello 2 su telefono in verticale. È una decisione di design e vuole la sua analisi.

## Riprendere su un altro computer

```bash
git clone https://github.com/lia-izzy/jugasite-project.git
cd jugasite-project/app
npm install
npm run dev            # localhost:5173
```

Due cose non arrivano col clone:

- **Il vecchio progetto**, che serve solo ai prototipi (le immagini). Dalla root del repo: `git clone https://github.com/lia-izzy/juga-space.git juga-space` — è già in `.gitignore`.
- **I plugin di Claude Code** (superpowers, ponytail, watch): sono dichiarati in `.claude/settings.json` ma vivono nella cache utente. Agenti, comandi e la skill `impeccable` invece ci sono.
