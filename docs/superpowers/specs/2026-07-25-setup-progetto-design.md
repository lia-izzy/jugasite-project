# Setup del progetto Juga Space — struttura, strumenti e processi

Data: 2026-07-25
Revisione: 2026-07-27 — il pannello di configurazione è raggiungibile anche sul sito pubblicato (§6.2, §7, §11 att. 5)
Stato: approvato in brainstorming, da tradurre in piano di implementazione

## 1. Contesto e obiettivo

Il portfolio di Giulia Galizzi (*Juga Creator*) esiste oggi in due forme:

- `juga-space/` — sito vecchio, funzionante, repo git a sé (`lia-izzy/juga-space`), struttura a categorie → thumbnail → popup. Serve come fonte di media, dati e riferimento.
- `design-prototype/style-prototipe/` — prototipi HTML autonomi. L'ultimo, `roughjs_v12_file1_image-on-top.html`, contiene già il modello definitivo a **tre livelli 0-1-2** e di fatto *è* l'applicazione: 1441 righe, tutto in un file.

Obiettivo: trasformare il v12 in un sito pubblicato, con una struttura che permetta di modificarlo nel tempo senza romperlo, e con processi di lavoro leggeri — è il portfolio di una grafica, non un prodotto software.

Il documento definisce: struttura delle cartelle, stack tecnico, architettura dell'applicazione, deploy e versioning, processo di sviluppo con agenti, procedure di debugging, configurazione di Claude Code.

## 2. Vincoli e criteri

- **Peso e fluidità sono un requisito, non un extra.** È un portfolio: la prima impressione è il tempo di caricamento e la fluidità dell'animazione.
- **Le procedure devono costare poco tempo.** Ogni passaggio manuale in più è un passaggio che verrà saltato.
- **L'estetica calibrata a occhio non si perde.** I valori di tuning del prototipo (fasi di galleggiamento, gap, durate, seed) sono lavoro di design, non numeri arbitrari.
- Lingua di lavoro: italiano, in codice, commenti, commit e documentazione.

## 3. Stato di partenza: cosa pesa il v12

Misurato sul prototipo attuale:

| Voce | Peso | Nota |
|---|---|---|
| `p5.min.js` (CDN) | ~1 MB (~250 KB gzip) | usato **solo** come loop e generatore di punti (righe 1285-1330): canvas 1×1 nascosto, il tratto finisce in una `<polyline>` SVG |
| `logo-frames/` | 344 KB, 12 PNG | caricati al livello 0, quindi per primi |
| `media/` | 636 KB JPG/PNG | `logo_Hover.png` da solo 131 KB, mostrato a 100 px |
| rough.js + codice app | ~90 KB | ragionevole |

Totale ≈ **1,9 MB** per la prima schermata.

Costo CPU: riga 714, `boilLayer.replaceChildren()` distrugge e ricrea *tutti* i path rough (cerchi, cornici, raggi, tratteggiate) 16 volte al secondo. È il carico che scalda i telefoni.

## 4. Struttura delle cartelle

Monorepo unico con `git init` sulla root `JugaSpace/` e un nuovo repo GitHub (nome proposto: `juga-space-app`, modificabile).

```
JugaSpace/                     ← repo git (nuovo)
  .claude/                     configurazione Claude Code (versionata)
  .github/workflows/           build, smoke test e pubblicazione
  app/                         l'applicazione
  design-prototype/            prototipi HTML autonomi — invariati
  docs/                        spec e piani
  juga-space/                  vecchio progetto — NON versionato qui
  .gitignore                   esclude juga-space/ e node_modules/
  CLAUDE.md
```

**Il vecchio progetto resta dov'è e non viene spostato.** In fase di brainstorming si era ipotizzato di copiarlo in `legacy/`: la variante scelta è migliore per due motivi concreti. Primo, `juga-space/` contiene una propria `.git` e un repo annidato dentro un altro repo crea problemi. Secondo, i prototipi in `design-prototype/` puntano ai media con percorso relativo (`MEDIA = '../../juga-space/public/media/'`, riga 236 del v12): spostare o rinominare cartelle romperebbe tutti i prototipi. Lasciando tutto al suo posto, **nessun percorso si rompe**.

Quindi: la root `.gitignore` esclude `juga-space/`, che resta in locale come riferimento ed è già versionato sul suo repo GitHub. L'applicazione **non** vi accede a runtime: i media vengono copiati e convertiti dentro `app/`, che è autosufficiente.

Conseguenza da tenere presente: il giorno in cui `juga-space/` verrà cancellata dal disco, i prototipi perderanno le immagini. L'applicazione no.

## 5. Stack tecnico

**Nessun framework UI. TypeScript + Vite.**

Motivazione: l'app è una scena SVG unica dove un solo `requestAnimationFrame` muta attributi 60 volte al secondo. React, Vue o Solid servono a decidere *cosa ridisegnare quando i dati cambiano*; qui cambia tutto ogni frame e per calcolo, non per stato. Qualunque framework verrebbe scavalcato con dei ref proprio nel punto caldo, lasciando solo il proprio peso.

Alternative valutate e scartate:

- **Svelte** — l'unica che non litigherebbe (compila via, runtime ~4 KB, niente VDOM). Sarebbe la scelta se il sito crescesse in pagine vere. Oggi aggiunge un modello a componenti sopra codice che per l'80% è imperativo.
- **Astro** — pensato per siti con molte pagine statiche di contenuto. Qui c'è una pagina sola e niente da pre-renderizzare.

**TypeScript** è motivato da un rischio specifico: i nodi portano ~20 campi (`x, y, tx, ty, baseX, halfX, wx1, px1, scale, seedBase, projectSlots`…). Un campo scritto male non solleva errori — l'animazione esce leggermente sbagliata e lo si scopre guardandola. Con più agenti che si alternano sullo stesso codice, è la rete di sicurezza più economica. Zero configurazione aggiuntiva con Vite.

**Strumenti:**

| Strumento | Ruolo |
|---|---|
| Vite 7 | dev server e build |
| rough.js (npm) | disegno a mano libera, via API `generator` |
| ~~p5.js~~ | **rimossa** |
| Playwright | smoke test e screenshot — devDependency di `app/`; la configurazione del vecchio progetto serve da modello |
| `sharp` in `npm run media` | conversione immagini in WebP a due misure, eseguita in locale quando cambiano le immagini |
| Biome | formattazione e lint, un binario, zero config — evita diff rumorosi fra agenti diversi |
| Wrangler | pubblicazione su Cloudflare Pages, solo in CI |
| Cloudflare Access | porta d'ingresso di `/studio` e delle anteprime — configurazione da dashboard, zero codice, zero costo |

Nessun framework CSS: `tokens.css` esiste già nel vecchio progetto e viene ripreso.

## 6. Architettura dell'applicazione

Regola che tiene insieme tutto: **stato → layout → render, in una sola direzione. Nessun modulo di disegno scrive nello stato.**

Oggi le due cose sono mescolate — `drawBoil` legge `readSwap`, calcola i tempi dell'animazione *e* disegna — ed è il motivo per cui una modifica al pannello di lettura può rompere il livello 1.

```
app/
  index.html               entry principale: il sito
  studio.html              entry `/studio`: la stessa scena più il pannello — dietro Cloudflare Access
  media-src/               immagini sorgente a piena risoluzione
  public/media/            WebP generati da `npm run media`
  src/
    main.ts                avvio: carica config e contenuti, monta, parte il loop
    config/
      schema.ts            i ~25 parametri: nome, tipo, min/max, default, livello, etichetta IT
      config.json          i valori correnti — versionati in git
      store.ts             carica, valida, applica, notifica i cambi (sovrascritture locali solo in `/studio`)
    engine/
      state.ts             level, focusNode, readIdx, selezioni — unica fonte di verità
      loop.ts              l'unico rAF: tempo, orologio del boil, reduced-motion
      physics.ts           molle, smorzamento, drag, galleggiamento
      layout.ts            posizioni ai livelli 0 / 1 / 2 e nelle transizioni
    render/
      rough-cache.ts       path rough pre-generati per seed
      scribble.ts          la linea viva — ex p5, ora dentro il loop
      nodes.ts
      links.ts
      projects.ts
      readpanel.ts
    content/
      projects.json        progetti, testi, immagini
    studio/                importato solo da studio.html — mai dall'entry principale
      panel.ts             menu a scomparsa, generato da schema.ts
      persist.ts           in locale scrive config.json su disco; online scrive localStorage ed esporta il file
  test/
    smoke.spec.ts
```

I file vengono creati quando l'attività corrispondente li richiede, non tutti in anticipo.

### 6.1 Configurazione guidata da schema

È il punto di maggior guadagno. Oggi ogni parametro vive in **quattro posti**: l'`<input>` nell'HTML, lo `<span>` del valore, il listener, la variabile globale `let`. Per 25 parametri sono 100 punti da tenere allineati a mano.

Con `schema.ts`, aggiungere una manopola è **una riga**: il pannello si costruisce da solo, il salvataggio pure, le etichette in italiano stanno accanto al valore, e `config.json` contiene solo dati.

### 6.2 Pannello studio

Il pannello vive a un **percorso suo, `/studio`**, e funziona allo stesso modo in locale e online: in `npm run dev` è `localhost:5173/studio`, sul sito pubblicato è `dominio/studio` **dietro Cloudflare Access**, che lo apre solo dopo il login con l'email di Giulia. Un meccanismo solo, non due strade da tenere allineate.

La pagina `/studio` è l'applicazione intera più il pannello: si tara guardando la scena vera, sul dispositivo vero — anche dal telefono, che è il caso che il pannello solo-locale non copriva.

Perché un percorso e non `?studio`: Access protegge percorsi, non query string. Una parola segreta nell'URL, per giunta, finirebbe nel bundle JS in chiaro per chiunque apra il sorgente.

**Dove finiscono i valori.**

| Dove | Il pannello salva | La pagina legge |
|---|---|---|
| `npm run dev`, su `/studio` | direttamente `app/src/config/config.json` sul disco (plugin Vite di poche righe, attivo solo in dev) | il file appena scritto |
| `/studio` online | `localStorage`, solo su quel dispositivo; il pulsante **Esporta config.json** scarica il file da committare | `config.json` committato, più le sovrascritture locali |
| `/` — il sito pubblico | niente: non c'è pannello e non c'è salvataggio | solo `config.json` committato |

La regola che tiene insieme la tabella: **le sovrascritture di `localStorage` valgono solo dentro `/studio`.** La home non le legge mai. Altrimenti Giulia vedrebbe un sito diverso da quello dei visitatori senza accorgersene, e ogni conferma visiva sarebbe falsata. Un pulsante **Azzera** butta via le sovrascritture e riporta `/studio` ai valori committati.

Il ciclo resta quello: si tara (in locale o online) → si esporta → si committa `config.json` → il deploy pubblica i valori approvati. **Nessun backend, nessun segreto, nessun database.** La configurazione è versionata in git: diff leggibili, rollback e deploy automatico al commit, gratis.

**Peso.** `/studio` è una seconda entry Vite, quindi il codice del pannello finisce in un chunk separato che i visitatori di `/` non scaricano mai. Vincolo da rispettare nel codice: nessun modulo di `studio/` può essere importato dall'entry principale. Lo smoke test lo verifica guardando le richieste di rete della home.

Quel chunk però è un file statico servito fuori dal percorso protetto: chi ne indovina il nome può leggerlo. Non contiene nulla di sensibile — nessuna credenziale, nessuna scrittura remota, solo `localStorage` — quindi proteggere il percorso basta. È la ragione per cui salvataggio locale e Access stanno bene insieme: non c'è niente da rubare, solo una porta da tenere chiusa.

## 7. Deploy, CI e versioning

**Deploy continuo su Cloudflare Pages** (account già attivo).

- Ogni merge su `main` → GitHub Action che builda e pubblica.
- Ogni branch `feat/*` → **URL di anteprima Cloudflare** automatico. È lì che avviene la conferma visiva: sul sito vero, prima del merge.
- In un angolo del sito, data e hash del commit.
- Nessun numero di versione da mantenere: la storia dei commit è il registro, il rollback è un click nella dashboard Pages.

Da configurare una volta sola:

- il progetto Pages e due segreti su GitHub (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`);
- un'**applicazione Cloudflare Access** su `dominio/studio*`, criterio «email = quella di Giulia». Piano gratuito fino a 50 utenti; richiede il dominio su Cloudflare, che è già il caso con Pages;
- la **protezione Access sui deploy di anteprima**, che Pages offre come interruttore: le anteprime sono lavoro in corso e non hanno motivo di stare aperte;
- `/studio` escluso da `robots.txt`.

Conseguenza da tenere presente: se le anteprime stanno dietro Access, la GitHub Action non può visitarle. Lo smoke test gira quindi sulla **build locale del job** (`vite preview`), e l'URL di anteprima resta quello che apre Giulia per la conferma visiva, dopo il login. Che Access sia davvero chiuso si verifica a mano, una volta, quando lo si configura: in una finestra anonima `/studio` deve chiedere il login, `/` no.

## 8. Processo di sviluppo

Ogni macro attività è isolata: un branch, tre fasi, due punti di conferma, un commit.

Punto d'ingresso unico: **`/attivita <cosa vuoi>`**.

1. **Analisi** — agente `analista`: usa le skill superpowers (brainstorming, writing-plans) e produce una spec in `docs/superpowers/specs/`. Sola lettura, non scrive codice.
2. **Conferma sulla spec** — l'utente approva prima che si scriva una riga.
3. **Sviluppo** — agente `sviluppatore`: lavora su un branch `feat/<slug>`, con analisi di ottimizzazione del codice secondo le regole ponytail (skill `ponytail:ponytail`, invocabile col comando **`/ponytail`** — livelli `lite | full | ultra`, default `full`). Se l'attività tocca il **frontend** — scena SVG, pannello studio, layout, colori, tipografia, movimento, stati di errore o vuoti, comportamento responsive, accessibilità — invoca prima la skill **`/impeccable`**, che detta la qualità dell'interfaccia; ponytail interviene dopo e tiene il risultato al minimo che funziona.
4. **Test** — agente `collaudatore`: smoke test Playwright sulla build (`vite preview`) che percorre livello 0 → 1 → 2 → lettura, verifica assenza di errori console e rete, presenza degli elementi chiave, che la home non scarichi il chunk dello studio, e salva uno screenshot per tappa su desktop e mobile. Nessun confronto pixel: con rough.js e il boil a 16 fps darebbe falsi allarmi a ogni esecuzione.
5. **Conferma visiva** — obbligatoria se l'attività ha effetti visibili. Gli screenshot vengono mostrati, e l'anteprima Cloudflare del branch è consultabile dopo il login Access.
6. **Commit e merge** — un commit con nome e descrizione, poi merge su `main` e pubblicazione automatica.

Nota tecnica: gli agenti partono con contesto vuoto e non ereditano l'hook di sessione ponytail. La definizione dell'agente `sviluppatore` deve quindi **invocare esplicitamente le skill**, come primo passo, invece di darne per presenti le regole:

- `ponytail:ponytail` sempre — nella sessione principale la stessa cosa si ottiene col comando `/ponytail full`;
- `impeccable` quando si scrive frontend, **prima** di aprire i file. L'hook `impeccable` in `.claude/settings.json` scatta sulle modifiche, cioè quando l'impostazione è già stata scelta: serve a ricordare, non a impostare il lavoro.

L'ordine conta ed è quello: prima la qualità dell'interfaccia, poi il taglio del superfluo. Al contrario, ponytail giustificherebbe scorciatoie che impeccable dovrebbe poi disfare. Restano fuori dal perimetro di ponytail, come sempre, accessibilità di base, gestione degli errori e tutto ciò che è stato chiesto esplicitamente.

Per le attività senza effetti visibili attesi (estrazione della config, separazione del motore) il criterio di conferma si inverte: gli screenshot devono risultare **identici** a quelli precedenti.

## 9. Debugging

Comando `/debug <sintomo>`, che applica la skill superpowers `systematic-debugging` e indirizza a uno di due agenti:

- **`debug-grafico`** — l'animazione è sbagliata, storta, a scatti. Apre il sito, cattura screenshot, ispeziona il DOM SVG a runtime, misura i frame, confronta con l'atteso.
- **`debug-tecnico`** — non carica, non builda, non si pubblica. Console, rete, log della GitHub Action, stato di Cloudflare Pages.

## 10. Configurazione di Claude Code

| File | Contenuto |
|---|---|
| `CLAUDE.md` (root) | struttura del monorepo, comandi, nomenclatura 0-1-2, metodo di lavoro |
| `app/CLAUDE.md` | regole dell'applicazione: flusso unidirezionale, parametri fisici non si toccano senza conferma, ogni parametro passa da `schema.ts`, l'entry principale non importa mai moduli di `studio/`, le sovrascritture locali valgono solo in `/studio` |
| `.claude/commands/attivita.md` | il flusso della sezione 8 |
| `.claude/commands/debug.md` | il flusso della sezione 9 |
| `.claude/agents/analista.md` | sola lettura + skill superpowers |
| `.claude/agents/sviluppatore.md` | scrittura codice + invocazione esplicita di `ponytail:ponytail` (`/ponytail`) sempre e di `impeccable` (`/impeccable`) su ogni attività frontend, in quest'ordine |
| `.claude/agents/collaudatore.md` | Playwright, nessuna modifica ai file |
| `.claude/agents/debug-grafico.md` | ispezione runtime e visiva |
| `.claude/agents/debug-tecnico.md` | build, console, rete, CI |

`.claude/settings.json` mantiene i plugin attuali (superpowers, ponytail, watch) e l'hook `impeccable`.

## 11. Ordine dei lavori

Il prototipo va online subito e viene ripulito a pezzi: in nessun momento il sito smette di esistere.

| # | Attività | Esito | Effetti visibili |
|---|---|---|---|
| 1 | **Fondamenta** — `git init` alla root, repo GitHub, `app/` con il v12 buildabile via Vite (rough.js da npm, p5 ancora presente), media copiati, GitHub Action e Cloudflare Pages funzionanti, protezione Access sulle anteprime | sito online, identico al prototipo | sì — è la prima volta che è online |
| 2 | **Peso** — rimozione di p5 (scribble dentro il loop esistente), immagini WebP a due misure, cache dei path rough al posto di `replaceChildren` | ~1,9 MB → ~200 KB, meno carico CPU | no: gli screenshot devono restare identici |
| 3 | **Config** — `schema.ts` + `store.ts` + `config.json`, le ~25 globali diventano dati | una riga per aggiungere una manopola | no |
| 4 | **Motore** — separazione `state` / `layout` / `physics` / `render` | modifiche isolabili | no |
| 5 | **Studio** — entry `/studio` con scena e pannello, salvataggio su `config.json` in dev e su `localStorage` + esportazione online, applicazione Cloudflare Access | taratura anche dal sito pubblicato e dal telefono, sito pubblico in sola lettura | no su `/`: la home non scarica il chunk del pannello |
| 6 | **Contenuti** — `projects.json` con i progetti reali, testi e immagini | portfolio vero | sì |
| 7 | **Responsive** — scena a tutta finestra, comportamento del livello 2 su telefono in verticale | usabile su mobile | sì |

Le attività 2, 3, 4 e 5 non devono cambiare nulla su `/`: è il loro criterio di riuscita. Per la 5 la conferma avviene su `/studio`, in locale e sull'anteprima, mentre la home deve restare identica — screenshot e richieste di rete compresi.

## 12. Fuori scope

- Confronto pixel automatico degli screenshot: rumore garantito con il boil di rough.js.
- Backend, CMS, database: i contenuti sono JSON nel repo.
- Salvataggio della configurazione lato server (Cloudflare KV, D1, commit via API GitHub): il pannello online salva nel browser ed esporta il file, la fonte di verità resta `config.json` in git (§6.2).
- Semver, CHANGELOG, GitHub Release: cerimonia pensata per software che altri installano.
- Migrazione della storia git del vecchio repo: resta su GitHub come archivio.
- Riscrittura del vecchio sito: `juga-space/` è fonte e riferimento, non viene toccata.

## 13. Questione aperta, da affrontare nell'attività 7

Il prototipo usa un `viewBox` fisso `1200×780` dentro una cornice bianca. Per il sito vero va deciso se la scena riempie tutta la finestra, e come si comporta il livello 2 su telefono in verticale, dove lo schermo diviso non ci sta. È una decisione di design, non di infrastruttura, e ha bisogno della sua analisi.
