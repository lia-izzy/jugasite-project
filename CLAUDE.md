# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Cos'è questo workspace

Monorepo del portfolio **Juga Space** (Giulia Galizzi, *Juga Creator*).

| Cartella | Ruolo |
|---|---|
| `app/` | **L'applicazione.** Il sito vero, Vite + rough.js. È qui che si lavora |
| `design-prototype/` | Prototipi HTML autonomi, apribili nel browser senza build. Restano invariati |
| `docs/superpowers/specs/` | Spec e piani delle attività |
| `.claude/` | Comandi e agenti del progetto (versionati) |
| `juga-space/` | **Vecchio** progetto, repo git a sé — fonte di media e riferimento. **Escluso dal repo** via `.gitignore` |

Il vecchio progetto **resta dov'è e non si sposta**: ha una propria `.git` (un repo annidato darebbe problemi) e i prototipi puntano ai suoi media con percorso relativo. Spostarlo romperebbe tutti i prototipi.

L'applicazione invece **non vi accede mai a runtime**: i media sono copiati in `app/public/` e `app/` è autosufficiente. Conseguenza da tenere presente: il giorno in cui `juga-space/` sparisce dal disco, i prototipi perdono le immagini — l'applicazione no.

## Metodo di lavoro

Punto d'ingresso: **`/attivita <cosa vuoi>`** per una macro attività, **`/debug <sintomo>`** per un problema.

Il metodo, in una riga: **proponi → conferma → esegui**, un passo alla volta, e **commit solo dopo la verifica visiva dell'utente**. Due punti d'arresto per attività: sulla spec, prima che si scriva una riga, e sugli screenshot, prima del commit. Lingua italiana in codice, commenti, commit e documentazione.

Riferimento completo di struttura, stack, deploy e processi: `docs/superpowers/specs/2026-07-25-setup-progetto-design.md`.

## Comandi (dentro `app/`)

```bash
npm run dev       # dev server Vite su localhost:5173
npm run build     # build produzione in dist/
npm run preview   # preview della build
```

Nessun linter configurato. La verifica è visiva e funzionale nel browser; lo smoke test Playwright gira sulla build, non sul dev server.

## Il vecchio progetto (`juga-space/`)

**Prima di lavorarci dentro, leggi `juga-space/CLAUDE.md` e `juga-space/PROGRESS.md`.** Non va riscritto: è fonte e riferimento. Le regole sui nuovi sviluppi (livelli 0-1-2, nomenclatura) stanno **solo in questo file** — `juga-space/CLAUDE.md` documenta il progetto vecchio e non va aggiornato col nuovo modello.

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

Nel codice il livello attivo è la variabile `level` (`0 | 1 | 2`) e i gruppi di controlli UI si mostrano tramite `data-level`. Riferimento implementativo: `app/src/main.js`, portato da `design-prototype/style-prototipe/roughjs_v12_file1_image-on-top.html` (l'ultimo prototipo, che resta il "prima" da confrontare).

Corrispondenza con la struttura vecchia, solo per leggere `juga-space/`: nodi categoria → livello 1, thumbnail → `projectDot`/`projectThumb`, popup dettaglio → `readPanel`.
