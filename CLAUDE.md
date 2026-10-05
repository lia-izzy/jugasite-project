# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Cos'è questo workspace

Monorepo del portfolio **Juga Space** (Giulia Galizzi, *Juga Creator*).
Repo: `lia-izzy/jugasite-project` · branch principale `main`.

## Struttura

```
JugaSpace/                          ← root del repo
├── app/                            L'APPLICAZIONE — è qui che si lavora
│   ├── index.html                  markup e CSS del sito (due impaginazioni: scena e colonna)
│   ├── package.json                Vite 7, rough.js da npm, sharp e Playwright in sviluppo
│   ├── vite.config.js              controllo dei contenuti a ogni build
│   ├── CLAUDE.md                   regole dell'applicazione — leggilo prima di toccare app/
│   ├── media-sorgenti/             originali delle immagini (pagina/, progetti/)
│   ├── scripts/media.js            npm run media: originali -> WebP in public/
│   ├── public/                     WebP generati, font, video dei progetti
│   └── src/
│       ├── main.js                 tutto il codice, un file solo (portato dal prototipo post-it)
│       └── content/                site.json (contenuti), site.schema.json, media.json (generato)
│
├── design-prototype/               PROTOTIPI HTML autonomi, senza build
│   ├── postit-responsive.*         il prototipo approvato, da cui viene app/
│   ├── style-prototipe/            v1 → v14, le prove precedenti
│   └── animation-physics/
│
├── docs/superpowers/specs/         SPEC delle attività, una per file, datate
│   └── 2026-07-25-setup-progetto-design.md   ← la spec madre: struttura, stack, deploy, processi
│
├── .claude/                        CONFIGURAZIONE Claude Code (versionata)
│   ├── agents/                     analista · sviluppatore · collaudatore · debug-grafico · debug-tecnico
│   ├── commands/                   attivita.md · debug.md
│   ├── skills/impeccable/          skill di qualità dell'interfaccia (vendorizzata)
│   ├── skills/grilling/            skill per stress-testare un piano/decisione (vendorizzata)
│   └── settings.json               plugin attivi + hook di checkpoint git (vedi "Versionamento")
│
├── juga-space/                     VECCHIO progetto — repo git a sé, ESCLUSO da questo repo
├── CLAUDE.md                       questo file
├── STATUS.md                       stato dei lavori: cosa è fatto, cosa manca, cosa è stato deciso
└── .gitignore
```

Non versionati: `juga-space/`, `app/node_modules/`, `app/dist/`, `.claude/settings.local.json`, `.impeccable/`.

Struttura a moduli di `app/src/`: `config/`, `engine/`, `render/`, `studio/` nascono con le attività 3-5 della spec madre, dopo il lancio; `content/` esiste già. **I file si creano quando l'attività che li richiede arriva, non in anticipo.**

Il vecchio progetto **resta dov'è e non si sposta**: ha una propria `.git` (un repo annidato darebbe problemi) e i prototipi puntano ai suoi media con percorso relativo. Spostarlo romperebbe tutti i prototipi.

L'applicazione invece **non vi accede mai a runtime**: i media stanno in `app/media-sorgenti/` e `app/public/`, e `app/` è autosufficiente. I prototipi post-it hanno copie loro in `design-prototype/`; quelli più vecchi in `style-prototipe/` usano ancora le immagini di `juga-space/`, e le perdono il giorno in cui la cartella sparisce dal disco.

## Metodo di lavoro

**Prima di iniziare, leggi `STATUS.md`**: dice a che punto sono i lavori, cosa è già stato deciso e perché, e qual è il prossimo passo. Va aggiornato a fine attività, e **riporta solo lo stato corrente**: niente log datati né narrazione di ciò che si è fatto in una sessione. Lo storico non sta nel testo di `STATUS.md` ma nelle sue versioni committate — `git log -p -- STATUS.md` mostra come è cambiato lo stato del progetto nel tempo.

Punto d'ingresso: **`/attivita <cosa vuoi>`** per una macro attività, **`/debug <sintomo>`** per un problema.

Il metodo, in una riga: **proponi → conferma → esegui**, un passo alla volta, e **il codice si committa solo dopo la verifica visiva dell'utente** (i documenti no, vedi "Versionamento" sotto). Due punti d'arresto per attività: sulla spec, prima che si scriva una riga, e sugli screenshot, prima del commit di codice. Lingua italiana in codice, commenti, commit e documentazione.

**Le risposte a Giulia sono sempre in italiano**: messaggi in chat, piani, domande, riepiloghi e testo degli strumenti interattivi (opzioni di scelta comprese). Vale anche quando un comando o una skill è scritto in inglese.

Riferimento completo di struttura, stack, deploy e processi: `docs/superpowers/specs/2026-07-25-setup-progetto-design.md`.

## Versionamento

Due binari, entrambi su git locale, mai in conflitto tra loro.

**1. Checkpoint automatico — ref `checkpoint/auto`.** Un hook (`PostToolUse` su `Write|Edit|NotebookEdit`, dichiarato in `.claude/settings.json`) mette in sicurezza ogni scrittura di Claude Code con un commit su questo ref, senza cambiare branch, senza push, senza toccare l'albero di lavoro. È solo una rete di sicurezza locale, non un commit vero — se una sessione si interrompe prima del commit vero, il lavoro si recupera con `git show checkpoint/auto` o `git log checkpoint/auto`. Non va mai mergiato né pushato; si può cancellare in ogni momento (`git branch -D checkpoint/auto`), l'hook lo ricrea al bisogno.

**2. Commit veri — `main` e `feat/*`.** Storia leggibile, messaggi in italiano che spiegano il perché. Qui la regola dipende da *cosa* cambia, non da *quando*:

- **Codice** (`app/src/`, `app/index.html`, prototipi in `design-prototype/`, config dell'app) → **si committa solo dopo la verifica visiva/funzionale dell'utente**, mai in automatico. È il cuore del metodo "proponi → conferma → esegui": non si sa se il codice è giusto finché non lo si è visto girare.
- **Documenti** (`STATUS.md`, `CLAUDE.md`, spec nuove o modificate in `docs/superpowers/specs/`, config di `.claude/` come questo stesso hook) → **Claude può committarli direttamente**, anche senza chiedere conferma prima: non c'è nulla da verificare a video, e tenerli fuori dal commit vero li lascerebbe solo nel checkpoint automatico, che non è pensato per durare né per essere letto come storia. Restano comunque commit separati dal codice, mai mescolati nello stesso commit.

`STATUS.md` in particolare va tenuto sempre versionato con solo lo stato corrente (vedi sopra): è proprio perché i suoi commit sono immediati e frequenti che `git log -p -- STATUS.md` funziona come cronologia leggibile, al posto di un diario dentro il file.

## Comandi (dentro `app/`)

```bash
npm run dev       # dev server Vite su localhost:5173
npm run build     # build produzione in dist/
npm run preview   # preview della build
```

Nessun linter configurato. La verifica è visiva e funzionale nel browser; lo smoke test Playwright gira sulla build, non sul dev server.

## Il vecchio progetto (`juga-space/`)

**Prima di lavorarci dentro, leggi `juga-space/CLAUDE.md` e `juga-space/PROGRESS.md`.** Non va riscritto: è fonte e riferimento. Le regole sui nuovi sviluppi (livelli 0-1-2, nomenclatura) stanno **solo in questo file** — `juga-space/CLAUDE.md` documenta il progetto vecchio e non va aggiornato col nuovo modello.

Attenzione: in questo checkout locale `juga-space/` contiene solo le immagini copiate per i prototipi (`public/media/`), non l'intero repo. Il repo completo — con la sua `.git`, `CLAUDE.md`, `PROGRESS.md`, `src/` — vive nella sua repo GitHub separata e va aperto a parte (altra finestra/cartella), non annidato qui.

### Architettura (juga-space)

Sito vanilla HTML+CSS+JS con bundler Vite, **nessuna libreria di simulazione**: il cuore è un motore fisico custom in `src/main.js` (unico loop `requestAnimationFrame`, spring-damper, anima solo `transform`/`opacity`). Struttura **vecchia** (ancora quella implementata lì): nodi categoria → thumbnail progetto → popup dettaglio, accordion con una sola categoria aperta. Dati caricati a runtime da `public/data/projects.json`. Design system in `src/tokens.css` (non toccare senza conferma).

I prototipi in `design-prototype/` sono file HTML autonomi apribili direttamente nel browser, senza build.

## Nuovo progetto — livelli 0-1-2

Il sito è una mappa di nodi su **tre livelli numerati 0-1-2**. Questa numerazione e la nomenclatura qui sotto valgono per tutto il lavoro nuovo (`app/` + prototipi); la vecchia numerazione L1/L2/L3 di `juga-space/` è dismessa e non va usata nei nuovi sviluppi.

| Livello | Cosa | Comportamento |
|---|---|---|
| **0** | Apertura / firma: `logoNode` grande col logo, bordo a linea viva, `seedNode` in orbita | Click sul nodo centrale → livello 1 |
| **1** | Costellazione: `hubNode` (About) + `categoryNode` (Interactive, Motion, Concept) uniti da `categoryLink` tratteggiati, `projectDot` in orbita | Nodi trascinabili, `toggleIcon` +/− sul nodo (lampeggia a due colori in hover). Click su una categoria → livello 2 |
| **2** | Lettura progetto: split-screen. Il `focusNode` va a sinistra coi `projectThumb` in orbita, `readPanel` a destra | Gli altri cerchi rimpiccioliscono a `satelliteNode` (mantengono colore e iniziale; `hubNode` mantiene il logo) e restano legati dai propri `categoryLink`. Click su un thumb → va in lettura; click sul cerchio → ritorno al livello 1 |

### Nomenclatura elementi

Prefisso di livello + tipo. Suffissi fissi: `…Node` (cerchio), `…Link` (tratteggiata), `…Label`, `…Icon`, `…Frame` (cornice rough), `…Layer` (gruppo SVG), `…Ring` (orbita).

| Livello | Elementi |
|---|---|
| 0 | `logoNode`, `logoFill`, `logoScribble`, `logoRing`, `seedNode` |
| 1 | `hubNode`, `categoryNode`, `categoryLink`, `categoryLabel`, `toggleIcon`, `projectDot`, `projectRing`, `hubFan` |
| 2 | `focusNode`, `focusRing`, `projectThumb`, `satelliteNode`, `satelliteInitial`, `thumbLink`, `readPanel`, `readFrame`, `readLink`, `readSwap` |

Nel codice il livello attivo è la variabile `level` (`0 | 1 | 2`) e i gruppi di controlli UI si mostrano tramite `data-level`. Riferimento implementativo: `app/src/main.js`, portato da `design-prototype/postit-responsive.js`.

Corrispondenza con la struttura vecchia, solo per leggere `juga-space/`: nodi categoria → livello 1, thumbnail → `projectDot`/`projectThumb`, popup dettaglio → `readPanel`.
