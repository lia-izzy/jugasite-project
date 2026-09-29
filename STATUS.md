# STATUS — Juga Space

Stato corrente dei lavori — non un diario. Si aggiorna a fine attività, non a ogni commit; lo storico si legge da `git log -p -- STATUS.md`, non da qui.
Piano di riferimento: `docs/superpowers/specs/2026-07-25-setup-progetto-design.md` (§11, ordine dei lavori).

**Ultimo aggiornamento:** 2026-09-29 · commit `323e3dc` su `main`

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
| GitHub Action di build e pubblicazione | ❌ |
| Progetto Cloudflare Pages + i due segreti | ❌ |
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
- **Prototipo post-it in corso** (`design-prototype/postit-prova.*`, clone autonomo, `app/` non toccata): livello 2 dal mockup "Desktop - 1", testo di lettura su un post-it scansionato con ingresso "carta che si incolla", animazioni a ogni fotogramma (il tratto a mano resta a 14 fps), clic accodati durante le animazioni. Da riportare in `app/` quando approvato; i miglioramenti di fluidità e di coda dei clic valgono anche per il sito vero. Stato attuale del prototipo:
  - **Categorie e progetti:** Suono (Game Over, Dancers Map, Gated Commune), Immagine (planetRock, Dune, Flower), Segno (BLE BLE, EdgeFX, Short Stories, Blood Eye), About (Giulia). **Gated Commune, Flower, EdgeFX, Short Stories e Blood Eye sono segnaposto**: titolo, riga "Anno · Ruolo · Tipologia" e testo provvisori, da sostituire coi contenuti veri di Giulia. "Glitch" non esiste più: era lo stesso lavoro di planetRock, che ne ha preso il video.
  - **Video in lettura** per 9 progetti (tutti tranne Dune e Giulia; planetRock usa il loop `glitch`): loop muti di 5 s in `design-prototype/video/` (~10 MB in tutto). Thumb e foto che vola in lettura sono la copertina `.jpg` (primo fotogramma), così il passaggio al video non salta. Il loop gira solo mentre è in lettura; con "riduci movimento" resta la copertina. BLE BLE è verticale 9:16: in lettura è limitato a 440 unità di altezza e centrato, per non arrivare sul copyright.
  - **Foto sempre a colori pieni:** thumb, projectDot e foto in volo stanno in un secondo SVG (`#stage-foto`) a fusione normale sopra la scena in multiply; le loro cornici rough restano inchiostro. Anche l'immagine/video in lettura non è in multiply.
  - **Sfondo:** la scansione copre sempre tutta la finestra e, finché si può, mostra tutta la pagina color crema (x 555–3035, y 300–2015 su 3506×2550) al 96% del lato che la limita, centrata. Su finestre oltre ~2:1 o molto strette vince la copertura e la pagina esce un po' dai bordi. `paginaVB()` in `postit-prova.js` replica lo stesso calcolo del CSS di `#stage-bg`: vanno cambiati insieme.
  - **Livello 2:** il focusNode si posiziona dal bordo della pagina (`centroFocus`): il punto più a sinistra dell'orbita resta a 10 unità dal bordo e l'orbita passa sotto la firma. About (coi due semi delle altre categorie) e le projectThumb girano insieme a giro completo sullo stesso anello a 125, come in `app/` (k thumb + About equidistanti), ~21 s a giro. Anello accorciato da 155 perché l'orbita resti a sinistra dell'immagine in lettura (a 1280×732 arriva a x 413, l'immagine inizia a 420). Thumb a 88 unità: il limite per non uscire dalla pagina né toccarsi.
  - **Livello 1:** anche About ha il suo projectDot (il ritratto) in orbita, come le categorie. I projectDot restano sempre equispaziati attorno al cerchio, anche dopo essere passati dal livello 2.
  - **Post-it in uscita:** si stacca dal fondo e sparisce senza dissolvenza (sta fuori da `#read-panel`, che sfuma).
  - **Focus:** il clic col mouse non lascia l'anello di focus di Chrome; col Tab resta il tratteggio viola.
  - **Mail col Tab:** sottolineatura tratteggiata viola al posto del riquadro.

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

- **Formato dei video dei progetti:** MP4 H.264, senza audio, loop dei primi 5 s, 720 px sul lato lungo, 30 fps, `-crf 32 -preset slow -pix_fmt yuv420p -movflags +faststart`; la serie Glitch a 540 px e `-crf 34`. Obiettivo 1–2 MB a clip; copertina = primo fotogramma in `.jpg`. Originali in `D:\Progetti_Raccolti\mp4 - Copia`, loop esportati in `web\loop\` della stessa cartella; ffmpeg installato con `winget install Gyan.FFmpeg`. `rive` (3,49 MB) è escluso dai progetti per scelta di Giulia; i loop per ora partono dall'inizio del video, non da un punto di loop scelto.

## Bug noti

- **Prototipo post-it: su finestre strette il testo esce dal post-it.** A 767×695 il testo di planetRock supera il fondo del foglietto: i caratteri sono in px fissi (16px) mentre la scena si rimpicciolisce con la finestra. Da risolvere insieme al layout del livello 2 su schermi piccoli.
- **Slider "grandezza immagini": risolto nel codice, ma dormiente.** Il fix proporzionale `DOT_SIZE * IMG_BASE / IMG_BASE_DEFAULT` (introdotto in v14) è stato portato in `app/src/main.js` con l'adozione di v14 come base. Poiché `IMG_BASE` è ora una `const` (il pannello non esiste più), il rapporto vale sempre 1 e il fix non ha effetto visibile oggi. Tornerà attivo quando `IMG_BASE` sarà di nuovo regolabile (attività 3, config).
- **Livello 2 su telefono verticale: il pannello di lettura va in overflow e la cornice rough dell'immagine "esce" dalla scena.** Scoperto dal primo screenshot mobile dello smoke test Playwright (progetto `mobile`, viewport 412×~840): su una finestra stretta lo stage si riduce a ~412×268px, il contenuto del `read-panel` (titolo + testo + immagine) supera l'altezza disponibile, e la cornice disegnata nell'SVG attorno a `read-img` — calcolata dal suo rect DOM reale via `rectToVB()` — si ritrova a un `top` oltre il fondo dello stage: con `svg#stage` in `overflow:visible` (index.html) il riquadro rough finisce visibile nella texture, sotto la scena. Non è una regressione di oggi: è la "questione aperta dell'attività 7" della spec madre (§13) — il layout del livello 2 su telefono verticale — mai vista prima perché non esisteva un modo automatico di controllare la resa su mobile. Da affrontare quando l'attività 7 tratta il comportamento del livello 2 su schermi stretti.

## Prossimo passo

Chiudere l'attività 1:

1. `.github/workflows/` — build e pubblicazione su Cloudflare Pages con Wrangler.
2. Creare il progetto Pages `juga-space` sulla dashboard Cloudflare.
3. Aggiungere su GitHub i segreti `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`.
4. Attivare la protezione Access sui deploy di anteprima.

Poi si prosegue con l'attività 2 (peso): lo smoke test Playwright che ne verificherà l'invarianza visiva esiste già (vedi "Decisioni in vigore"), quindi non è più un blocco.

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
