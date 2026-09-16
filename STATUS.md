# STATUS — Juga Space

Stato dei lavori. Si aggiorna a fine attività, non a ogni commit.
Piano di riferimento: `docs/superpowers/specs/2026-07-25-setup-progetto-design.md` (§11, ordine dei lavori).

**Ultimo aggiornamento:** 2026-09-17 · commit `ddd5e42` su `main`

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

Un file solo: `app/src/main.js`, portato dal prototipo `roughjs_v12_file1_image-on-top.html` **senza modifiche al comportamento**. Le uniche differenze sono l'import di rough.js da npm e i percorsi dei media, che ora puntano dentro `app/public/`.

- Build: **56 KB di JS** (19,6 KB gzip) + **698 KB** di immagini.
- **p5.js è ancora un tag CDN** in `index.html` (~1 MB): serve solo da loop e generatore di punti per lo scarabocchio del livello 0. Esce nell'attività 2.
- Il **pannello di taratura del prototipo è ancora dentro `index.html`** e quindi sarà visibile al pubblico fino all'attività 5, che lo sposta su `/studio` dietro Access. Scelta consapevole: l'attività 1 pubblica il prototipo *identico*.
- I `~25` parametri sono ancora `let` globali sparse. Diventano dati con l'attività 3.
- Il flusso non è ancora unidirezionale: `drawBoil` legge lo stato, calcola i tempi *e* disegna. Si separa con l'attività 4.

## Decisioni prese

- **Nome del progetto Cloudflare Pages: `juga-space`** → l'URL pubblico sarà `juga-space.pages.dev`.
- **Nessun dominio proprio, per ora.** Access sulle anteprime funziona lo stesso; la protezione di `/studio` si configura quando il dominio arriva (serve il dominio sull'account Cloudflare).
- **TypeScript non entra all'attività 1.** Il codice è ancora un file solo e non c'è niente da proteggere: arriva con i moduli, alle attività 3-4. Vite importa `.ts` da `.js` senza configurazione.
- **rough.js 4.6.6 da npm** al posto della 2.1.1 da CDN. Verificato a occhio: il tratto è identico.
- **La skill `impeccable` è versionata** in `.claude/skills/` (104 file, ~1,5 MB): il flusso `/attivita` la richiama e un clone senza di lei non funziona.
- **Identità git.** I commit sono firmati `lia-izzy <giulia.galizzi98@gmail.com>` (configurazione locale al repo, la globale della macchina è un altro account). Il push viaggia con le credenziali di `AlbertoSRepo`, collaboratore sul repo.

## Bug noti

- **Slider "grandezza immagini" (livello 1) senza effetto**, sia in `app/src/main.js` che nel prototipo `roughjs_v13_file1_bg-quadretti.html`: la dimensione del `projectDot` si normalizza sempre alla costante fissa `DOT_SIZE`, che cancella algebricamente il valore di `IMG_BASE` pilotato dallo slider. Fix di riferimento nel nuovo prototipo `roughjs_v14_file1_grandezza-immagini-fix.html` (introduce `IMG_BASE_DEFAULT` e scala `DOT_SIZE` di conseguenza nei 3 punti di rendering interessati, righe 608, 814, 1079). **Non ancora riportato in `app/src/main.js`**: da applicare quando si torna a lavorare sui controlli del livello 1 (attività 3, config).

## Prossimo passo

Chiudere l'attività 1:

1. `.github/workflows/` — build e pubblicazione su Cloudflare Pages con Wrangler.
2. Creare il progetto Pages `juga-space` sulla dashboard Cloudflare.
3. Aggiungere su GitHub i segreti `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`.
4. Attivare la protezione Access sui deploy di anteprima.

Poi si prosegue con l'attività 2 (peso), che **richiede prima uno smoke test Playwright**: senza screenshot di riferimento non esiste il criterio «devono restare identici».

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
