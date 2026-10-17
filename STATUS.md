# STATUS — Juga Space

Stato corrente dei lavori — non un diario. Si aggiorna a fine attività, non a ogni commit; lo storico si legge da `git log -p -- STATUS.md`, non da qui.
Piano di riferimento: `docs/superpowers/specs/2026-07-25-setup-progetto-design.md` (§11, ordine dei lavori), con le modifiche per la produzione decise il 04/10 (vedi "Decisioni in vigore").

**Ultimo aggiornamento:** 2026-10-17 · SEO di base (metadati, anteprima dei link, favicon, dati strutturati, robots e sitemap su `jugaspace.xyz`) più About "hello world!", categoria Motion e testi di Flower, unita a `main` e pubblicata (commit `35ad4f0`), nessun branch aperto

---

## Dove siamo

**Verso la produzione: passi 1, 2 e 3 fatti, da controllare online.**

| | Stato |
|---|---|
| Repo GitHub `lia-izzy/jugasite-project`, `app/` buildabile con Vite | ✅ |
| 1. Il post-it in `app/`, contenuti in `site.json`, via p5 | ✅ (commit `6094970`, verificato a occhio da Giulia) |
| 2. Peso: WebP, WOFF2, `npm run media`, schema e controllo dei contenuti alla build | ✅ |
| 3. Cloudflare collegato al repo, push di `main` | ✅ Worker `jugacreator`; build e pubblicazione da verificare online |
| Anteprime dei rami + Access | ❌ non attive (si pubblica solo `main`) |
| Revisione del 12/10: touch, leggibilità, post-it quadrato | ✅ in `main` e pushata; da controllare online |
| VTwo, firma, copyright, Sign ridotta | ✅ in `main` e pushata; da controllare online |
| Revisioni del 13/10, 15/10 e 16/10: colonna in ordine inverso, accessibilità, movimento, scroll, post-it, logo, titolo della scheda, copyright, media tolti | ✅ in `main` e pushate; da controllare online, su un telefono vero lo scroll, il post-it e il logo |
| SEO di base (17/10), spec `2026-10-17-seo-di-base.md` | ✅ in `main` e pushata; restano i passi a mano su Cloudflare e Google (vedi "Prossimo passo") |
| Contenuti indicizzabili: testi dei progetti scritti nell'HTML | ❌ prossima attività SEO (§8 della spec) |

**Ogni push su `main` va online.** Se una pubblicazione esce male: Cloudflare → Worker `jugacreator` → Distribuzioni, si torna alla versione precedente.

## Il sito com'è oggi

`app/index.html` + `app/src/main.js` sono il prototipo approvato `design-prototype/postit-responsive.*`, portato nell'app. Le differenze dal prototipo:
- **rough.js da npm, niente p5.** Lo scarabocchio del logo al livello 0 ha un loop `requestAnimationFrame` suo, a 60 fps come quello di p5.
- **I contenuti non stanno nel codice:** `app/src/content/site.json`. `main.js` ne ricava `NODES`, `READ_CONTENT`, `VIDEO` e `IMG_RATIO`.
- **La pausa non si ricorda** tra una visita e l'altra (via `localStorage`).
- **La mail apre "Scrivi" di Gmail sul web** in una scheda nuova (`mail.google.com/mail/?view=cm&fs=1&to=…`), non più `mailto:`. Chi non ha Gmail aperto nel browser trova la pagina di accesso di Google: l'indirizzo resta comunque scritto sulla pagina.
- **Lingua della pagina `en`**, come il sito.

**SEO** (spec `2026-10-17-seo-di-base.md`). La testa della pagina la scrive la build (`vite.config.js`, `transformIndexHtml`) dal blocco `"site"` di `site.json`: titolo "Juga Space | Giulia Galizzi | Creative Technologist", descrizione (con Bergamo), canonical `https://jugaspace.xyz/`, Open Graph e `twitter:card`, e un JSON-LD con `WebSite`, `Person` (Giulia Galizzi, Creative Technologist, Bergamo, alias Jugacreator e juga.creator, `sameAs` = i link di About) e un `CreativeWork` per progetto. Il `<title>` in `index.html` è solo un segnaposto (attenti: un `<title>` scritto anche in un commento verrebbe sostituito al suo posto). `robots.txt` e `sitemap.xml` li genera la build. In `public/`: `anteprima.jpg` (1200×630, il livello 0 senza "open me" né Pausa), `favicon.png` (48 px) e `apple-touch-icon.png` (180 px, su crema), il logo del livello 0 col cerchio giallo; fatte una volta con uno script Playwright + sharp che **non sta nel repo**: se cambia il logo, vanno rifatte. Google oggi legge i testi dei progetti solo dal JSON-LD: nella pagina compaiono al clic.

**Peso.** JS 82 KB (30 KB gzip), HTML 35 KB (12 KB gzip, col JSON-LD). Alla prima apertura ~0,8 MB: sfondo 105 KB, 12 frame del logo 316 KB, font ~50 KB, e ~330 KB per le 8 immagini dei progetti, che si caricano tutte all'avvio come nel prototipo (si possono rimandare). I video (~6,7 MB) si caricano solo in lettura.

**Contenuti e media.**
- `app/src/content/site.json`: `site` (nome, indirizzo, titolo, descrizione, anteprima dei link, dati di Giulia: vedi **SEO**), categorie (in ordine, la prima in alto), About, progetti. Per ogni progetto: `title`, `year`/`role`/`type` (la riga sotto il titolo), `text` (paragrafi del post-it), `image`, `video` facoltativo, `alt` (descrizione dell'immagine, in inglese: va a immagine e video in lettura e al JSON-LD; senza, vale il titolo), `links` facoltativi. `site.schema.json` accanto: VS Code suggerisce i campi e segnala gli errori.
- `app/media-sorgenti/` (versionata): gli originali. `pagina/` (sfondo, post-it, frame del logo, icone) e `progetti/` (una immagine per progetto; per i video è la copertina, il primo fotogramma del loop).
- `npm run media` (sharp, in locale): converte tutto in WebP q80 in `app/public/` con le stesse cartelle (lato lungo max 2560) e scrive le misure delle immagini dei progetti in `app/src/content/media.json`. Converte solo i file cambiati. WebP e `media.json` si committano: la build su Cloudflare non converte niente.
- `app/public/video/`: i loop `.mp4`, messi lì direttamente (ricetta ffmpeg in "Decisioni in vigore"); non passano dallo script.
- **Controllo alla build** (`app/vite.config.js`): progetto citato che non esiste, immagine non convertita o video mancante → la build si ferma e Cloudflare non pubblica. Testo oltre 155 battute (nel post-it quadrato ne stanno 158-182, misurate il 12/10) o progetto in nessuna categoria → solo un avviso. Anche l'anteprima dei link mancante ferma la build; la descrizione del sito oltre 160 battute è un avviso. Provato con un nome sbagliato: la build si ferma con l'elenco degli errori.
- Id dei progetti = nome dei loro file: `game-over`, `dancers-map`, `vtwo` (era gated-commune), `planet-rock` (il video era glitch), `dune`, `flower`, `ble-ble`, `giulia`. Id delle categorie: `vj`, `image`, `motion` (era `sign`).

**Font.** Headline e Paragraph di Giulia (versione 1.002 del 04/10) in WOFF2, caricati in anticipo (`preload`). Non hanno trattino, ©, ·, virgolette doppie, accentate e altri segni: quei segni li prende **Special Elite** (Apache 2.0, licenza in `app/public/fonts/`), ridotto ai soli 127 segni mancanti (30 KB) e dichiarato con `unicode-range`. Le frecce restano quelle disegnate a mano (SVG).

**Prototipi.** `postit-responsive.*` resta il riferimento di design; `postit-prova.*` il "prima". Non leggono più da `app/public/`: media, frame del logo (quelli di `app/`, diversi da `style-prototipe/logo-frames/`) e font vecchi hanno copie loro in `design-prototype/` (`media/`, `logo-frames/`, `fonts/`).

**Com'è il sito** (dal prototipo, con la revisione del 12/10):
- **Due impaginazioni, un punto di rottura** (`(orientation: portrait), (max-width: 899px)`, nel CSS e in `MQ_COLONNA`: vanno cambiati insieme). "Scena" sul desktop: riquadro 1200×780, foto in lettura al centro. "Colonna" su telefono, tablet in verticale e zoom forte: intestazione, scena larga al massimo 600px, livello 2 in colonna che scorre.
- **Sito in inglese.** Categorie VJ (Game Over, Dancers Map, VTwo), Image (planetRock, Dune, Flower), Motion (BLE BLE, Motion Designer; la categoria era Sign fino al 17/10), About (in lettura il titolo è "hello world!"; il testo dice "I'm Giulia Galizzi, a creative technologist based in Bergamo…"). Flower ha i testi veri (2025 · Visual Artist · Personal project, 17/10). Double Impression, Short Stories e Blood Eye sono stati tolti del tutto (mai finiti né pubblicati, scelta di Giulia del 16/10): restano solo le copie dei prototipi in `design-prototype/video/`. "View project ↗" col post Instagram per BLE BLE, VTwo, Game Over, planetRock, Dancers Map e Flower; gli altri non hanno link. About: Instagram e LinkedIn.
- **Livelli 0 e 1.** Al livello 0 il logo oscilla sempre, su un'ellisse (`oscillazioneLogo`). Categorie a 230 unità da About (nella colonna braccio in alto a 250). I nodi del livello 1 si trascinano col mouse e col dito (soglia 10px sullo schermo; il tocco fermo apre il livello 2). Inviti a mano, fermi, con la freccia corta puntata in una direzione sola: "open me" verso il logo 1 s dopo il caricamento; al livello 1 "open" verso VJ e "drag" verso Motion insieme; al livello 2 "click" ("tap" sui dispositivi senza hover) verso l'orbita dove passa la thumb (non su About, che non ha thumb; nella colonna aspetta che la costellazione in fondo sia in vista). "open", "drag" e "click" partono al 65% di `GROW_MS` (`CTA_DOPO`), quando la scena è posata a vista. Ognuno sparisce quando si fa quello che dice e non torna; il livello 2 chiude quelli del livello 1.
- **Livello 2.** About in focus è attivo (corallo, "About" in nero) e resta così per tutta l'uscita, come le categorie. Tutti gli altri cerchi si toccano e portano al loro livello 2 con un passaggio diretto (`cambiaFocus`). **Nella colonna il livello 2 va in ordine inverso:** "← Go back" in cima (allineato alla firma), foto o video, titolo, meta, post-it e in fondo la costellazione. La tratteggiata dal cerchio in focus alla foto fa da filo tra le due, passa sotto il post-it ed è interrotta dietro titolo e meta (`mascheraLettura`). About satellite e thumb girano attorno al cerchio in focus (orbita 140 unità, fascia dei nodi 440 nel padding basso di `#read-panel`: `FASCIA_COLONNA` e il CSS vanno cambiati insieme); quando il pannello cambia altezza il cerchio scivola al suo posto (`seguiFondo`). Cerchio in focus e satelliti a 0,75× (focus 0,9). Toccando una thumb o un satellite in fondo la pagina risale insieme allo scambio (`riportaSu`); nello scambio prima esce il post-it vecchio, poi le foto si incrociano (`SCAMBIO_ATTESA_COLONNA`, 150ms). Tornando alla mappa, Pausa e copyright sfumano. I semi di About girano a `SEED_SPIN` nella colonna e a metà velocità sul desktop. Il titolo del progetto vecchio sparisce di colpo e il nuovo entra in dissolvenza (`nascondiTestoSubito`). Sui dispositivi senza hover i nomi di satelliti e semi restano scritti accanto al cerchio (`posNomeFisso`; i nomi dei semi stanno di lato rispetto all'asse focus → About e cambiano lato sfumando); col mouse compaiono in hover. La tratteggiata verso la foto passa sotto i cerchi (`letturaLinkLayer`). Si esce col cerchio (il suo "−" lampeggia da solo 3 s dopo che si è posato), con "← Go back", con Esc o col gesto indietro (cronologia: voci `{ lettura }` e `{ lettura, zoom }`; scorrimento ripristinato a mano: da "Go back" la pagina risale con la chiusura, `riportaSu`). Link del post-it e "Go back" scuri, con un tratto di evidenziatore giallo-verde sotto l'etichetta e la sottolineatura a mano in hover; col Tab contorno tratteggiato viola.
- **Post-it** quadrato e uguale per tutti i progetti: almeno 288px sul desktop (69% della colonna sugli schermi grandi), 280-300px nella colonna; testo a 18px. Entra in linea retta da fuori finestra (in alto a destra) e si appiattisce posandosi; esce staccandosi dal fondo e tirato via nella stessa direzione. Uguale sul desktop e nella colonna: l'entrata di lato provata il 15/10 nella colonna perdeva il foglio che si arriccia (Giulia, 16/10).
- **Zoom sul media in lettura.** La foto si solleva con l'ombra che cresce e si posa al centro della pagina del quaderno, grande al massimo quanto la pagina meno 30px per lato (`ZOOM_PAGINA`). Passa sopra a tutto; intanto la costellazione si stringe a catena al suo posto (`catenaZoom`) e alla chiusura fa la stessa strada all'indietro. × disegnata a mano. Aperto: sul desktop la × si sovrappone all'indirizzo email in alto a destra (che finché lo zoom è aperto non si può cliccare). La pagina sotto non scorre: gli ascoltatori `wheel` e `touchmove` non passivi si aggiungono solo a zoom aperto (`scorrimentoBloccato`), perché sempre attivi facevano andare a scatti lo scroll del telefono al livello 2. Lo zoom si apre anche da tastiera, con un pulsante invisibile subito dopo il media (`#read-zoom`, contorno tratteggiato sul media).
- **Pausa** del movimento continuo (orologio `amb()`), con sotto l'icona la parola "Pause" / "Play": sul desktop al centro sopra il copyright, su telefono sopra il copyright staccata di 16px. Con "riduci movimento" non compare.
- **Accessibilità** (audit del 13/10, WCAG 2.1 AA): la firma è l'`h1`; nella colonna l'ordine del Tab segue quello visivo (`ordinaDom`); i nomi disegnati nella scena sono nascosti ai lettori di schermo (li dice già il nome del pulsante); thumb con area di tocco quadrata di almeno 44px, satelliti e semi almeno 22px (`TOCCO_MIN_PX`), e dove le aree si sovrappongono vince il cerchio più vicino al dito. La firma `#FF434A` su crema sta a 3,19:1 (sotto i 4,5:1 di AA per il testo normale): resta così, perché il rosso è uno solo (scelta di Giulia del 16/10). Restano le aree di tocco sovrapposte su iPhone SE (solo AAA) e, facoltativa, una prova con VoiceOver su un iPhone.
- **Sfondo** alto `100lvh`: sul telefono, quando la barra degli indirizzi si ritira, in fondo non resta la striscia bianca.
- **Firma**: "Giulia Galizzi" e sotto "(Creative Technologist)" (era "(Juga Space)"). **Copyright**: "© anno Giulia Galizzi (Jugacreator)", l'anno lo scrive `main.js` (anno corrente). **Titolo della scheda**: "Juga Space | Giulia Galizzi | Creative Technologist" (da `site.json`, vedi **SEO**).
- **Logo**: i 12 fotogrammi sono 12 `<image>` sovrapposte e se ne vede una per volta (`mostraFotogramma`); il layer si nasconde con `visibility`, non con `display: none`. Con un'unica `<image>` che cambiava file, sui telefoni il cerchio giallo a volte restava vuoto.
- **Testi.** Sul desktop nome, "(Creative Technologist)" ed email mai sotto 20pt (nome fino a 34px); nella colonna nome e "(Creative Technologist)" +2pt rispetto a prima; "Go back" e "Pause"/"Play" +2pt; titolo, meta, copyright e invito +2px.
- **Copyright** sul desktop al 94% del riquadro. **Palette**: nodi `#6155F5`, hover/selezionato e nome della firma `#FF434A` (un rosso solo), giallo del logo ed evidenziatore `#EDFF00`, inchiostro `#404040`, mail `#6155F5`.
- Il flusso non è ancora unidirezionale: `drawBoil` legge lo stato, calcola i tempi *e* disegna (attività 4, dopo il lancio). I ~25 parametri di tuning sono `const` nel codice (attività 3 e 5, dopo il lancio).

**Scheda delle criticità** (`docs/superpowers/specs/2026-09-30-postit-responsive-criticita.md`, stati al 30/09):
- Risolti dopo le revisioni: P1.20, P2.8, P2.21, P3.11, P3.14, P3.18, P3.24.
- Chiuso per scelta di Giulia: P3.25 (indirizzo scritto in alto a destra, busta sul telefono).
- In parte: P2.22 (freccia accanto ai link fatta; il viola sul post-it non c'è più, link scuri con l'evidenziatore), P2.23 (in orizzontale la costellazione scorre ancora), P3.26, P3.27.
- Aperti: P2.9, P2.10, P3.12, P3.13, P3.15, P3.16, P3.19.
- Ambiguità del percorso (04/10): P1.28 (risolto su touch il 12/10: i nomi restano accanto ai satelliti), P1.29 (il logo cambia significato a ogni livello), P2.30–32, P3.33–36.

## Decisioni in vigore

- **Impianto di produzione (04/10): Vite senza framework.** Astro si riconsidera solo se arriveranno pagine per singolo progetto (link condivisibili, SEO); React/Svelte scartati per i motivi della spec madre (§5).
- **I contenuti stanno in un JSON nel repo**, `app/src/content/site.json`, importato alla build (non scaricato a runtime). Nessun CMS.
- **Media: script lanciato a mano (`npm run media`), una misura per immagine.** Due misure (thumb e lettura) non servono: la thumb è lo stesso elemento `<image>` che vola fino alla lettura, e in piccolo si vedrebbe sgranata in volo; gli originali sono già ≤720 px.
- **Pubblicazione col collegamento diretto di Cloudflare al repo GitHub**, non con GitHub Action + Wrangler: cambia la spec madre (§7). Niente segreti né file YAML né `wrangler.jsonc`. È un **Worker con sole risorse statiche, `jugacreator`** (non un progetto Pages): directory radice `/app`, comando di generazione `npm run build`, comando di distribuzione `npx wrangler deploy --name jugacreator --assets ./dist …`, ramo di produzione `main`, `NODE_VERSION` 22, cache di generazione attiva. Conseguenza accettata: lo smoke test non blocca la pubblicazione, si lancia in locale (`npm test` in `app/`) prima del push.
- **Niente anteprime dei rami, per ora (06/10):** si pubblica solo `main`, il controllo si fa sul sito online. Per attivarle: in "Controllo ramificazione" le build dei rami non di produzione, con `npx wrangler versions upload --name jugacreator --assets ./dist` (stesse opzioni del comando di distribuzione), e gli URL di anteprima in "Domini e route".
- **Ordine fino al lancio (04/10):** post-it in `app/` → peso → pubblicazione; le attività 3-5 (config, motore, `/studio`) e TypeScript vengono dopo il lancio.
- **Dominio: `jugaspace.xyz`** (17/10), comprato su Cloudflare, attivo e unico dominio: risponde già col sito. `www.jugaspace.xyz` non risponde. L’indirizzo `workers.dev` del Worker `jugacreator` resta raggiungibile; il canonical dice a Google che quello vero è il dominio, e se cambia il dominio va cambiato `site.url` in `site.json`. Da controllare a quale Worker è collegato il dominio: sull’account c’è anche un Worker `jugaspace`, da chiarire se serve o va cancellato. La protezione di `/studio` si configura col dominio.
- **Nome del sito: Juga Space** (17/10), da GIUlia GAlizzi. "jugacreator" / "juga.creator" è solo l’handle di Instagram e della Gmail, non il nome del sito. Giulia è di **Bergamo**: va nei testi (About, descrizione per i motori di ricerca).
- **Il sito è in inglese** (30/09). Codice, commenti, commit e documentazione restano in italiano.
- **Branch: `main` più al massimo un branch di lavoro alla volta**, cancellato (anche su GitHub) appena unito a `main`. Nessun branch aperto.
- **Identità git.** I commit recenti sono firmati `AlbertoSRepo <167965376+lia-izzy@users.noreply.github.com>` (configurazione globale della macchina; non c'è una configurazione locale al repo). Il push viaggia con le credenziali di `AlbertoSRepo`, collaboratore sul repo.
- **Formato dei video dei progetti:** MP4 H.264, senza audio, loop dei primi 5 s, 720 px sul lato lungo, 30 fps, `-crf 32 -preset slow -pix_fmt yuv420p -movflags +faststart`; la serie Glitch a 540 px e `-crf 34`. Obiettivo 1–2 MB a clip; copertina = primo fotogramma, in `app/media-sorgenti/progetti/<id>.jpg`. Originali in `D:\Progetti_Raccolti\mp4 - Copia`, loop esportati in `web\loop\` della stessa cartella; ffmpeg installato con `winget install Gyan.FFmpeg`. `rive` è escluso dai progetti per scelta di Giulia.
- **Smoke test Playwright** (`app/test/smoke.spec.js`) sulla build (`vite preview`), progetti `desktop` e `mobile` (Pixel 7, Chromium). Emula "riduci movimento" (il loop non parte, i nodi restano fermi). Controlla titolo, canonical e JSON-LD (Bergamo nella `Person`). Percorso: livello 0 → 1 (clic al centro, su About) → 2 (clic su "VJ", `force:true` perché l'etichetta lascia passare il clic al cerchio) → titolo "Game Over" e video in lettura, zero errori console, zero richieste fallite, screenshot per tappa.
- **rough.js 4.6.6 da npm.** **La skill `impeccable` è versionata** in `.claude/skills/`.
- **Musica da mobygratis (VTwo):** la licenza vieta di nominare Moby in qualunque forma; si cita solo "mobygratis", sul sito e nei post. Uso non commerciale: monetizzare richiede una licenza a parte. Il musicista della versione "white" non si nomina (la versione pubblicata è su un'altra traccia).
- **Livello 0 una tantum:** non c'è un ritorno al livello 0, si rientra ricaricando la pagina.

## Bug noti

Nessuno aperto in `app/`. Le criticità di design aperte sono nella scheda qui sopra.

## Prossimo passo

1. **Controllare il sito online** (`https://jugaspace.xyz`): i tre livelli, un video, lo zoom, la mail, il trascinamento col dito e i nomi dei satelliti, su desktop e su un iPhone e un iPad veri (il tocco è stato collaudato solo in emulazione). Se la build su Cloudflare è fallita, il log sta in Distribuzioni. Sul telefono in particolare lo scroll al livello 2: se va ancora a scatti, il passo dopo è ridurre i ricalcoli dell'impaginazione per fotogramma (~12 al livello 2) e l'area SVG ridipinta.
2. Sul telefono vero: il post-it (entrata e scambio tra thumb) e il logo, chiudendo About più volte (il cerchio giallo vuoto non si riproduceva in emulazione).
3. **SEO, passi a mano (Giulia)** (§7 della spec): in Cloudflare controllare a quale Worker è collegato `jugaspace.xyz` e decidere cosa fare del Worker `jugaspace`; facoltativo, reindirizzare `www.jugaspace.xyz` al dominio; Google Search Console (proprietà di dominio, invio di `https://jugaspace.xyz/sitemap.xml`, richiesta di indicizzazione); controllare l'anteprima col Post Inspector di LinkedIn e i dati strutturati col Test dei risultati multimediali di Google.
4. **Prossima attività SEO:** i testi dei progetti scritti nell'HTML alla build da `site.json`, leggibili da Google senza clic, senza farli leggere due volte ai lettori di schermo (§8 della spec). Più avanti, eventualmente, una pagina per progetto (Astro).
5. Dopo il lancio: rimandare il caricamento delle immagini dei progetti (oggi ~330 KB all'avvio), poi le attività 3-5; anteprime dei rami se serviranno.

## Riprendere su un altro computer

```bash
git clone https://github.com/lia-izzy/jugasite-project.git
cd jugasite-project/app
npm install
npm run dev            # localhost:5173
npm run media          # solo se cambiano immagini in media-sorgenti/
```

Due cose non arrivano col clone:

- **Il vecchio progetto `juga-space/`**: serve solo ai prototipi `style-prototipe/` più vecchi. Dalla root del repo: `git clone https://github.com/lia-izzy/juga-space.git juga-space` — è già in `.gitignore`.
- **I plugin di Claude Code** (superpowers, ponytail, watch): sono dichiarati in `.claude/settings.json` ma vivono nella cache utente. Agenti, comandi e la skill `impeccable` invece ci sono.
