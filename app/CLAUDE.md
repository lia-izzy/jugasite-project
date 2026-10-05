# CLAUDE.md — app

Regole dell'applicazione Juga Space. Valgono in aggiunta al `CLAUDE.md` della root.

## Comandi

```bash
npm run dev       # dev server Vite su localhost:5173
npm run build     # build produzione in dist/
npm run preview   # preview della build — è qui che girano gli smoke test
npm test          # smoke test Playwright (builda e avvia la preview da solo)
npm run media     # immagini di media-sorgenti/ -> WebP in public/ + src/content/media.json
```

## Stato attuale

L'app è il prototipo approvato `design-prototype/postit-responsive.*` portato in Vite: `index.html` (markup e CSS delle due impaginazioni, "scena" e "colonna") e `src/main.js` (tutto il codice, un file solo). rough.js da npm, **niente p5**: lo scarabocchio del logo ha un loop `requestAnimationFrame` suo. Lo stato completo e le scelte di design stanno in `STATUS.md`.

**Contenuti.** Mai nel codice: `src/content/site.json` (categorie, About, progetti, testi, link, nomi dei file), con `site.schema.json` per l'editor. `main.js` ne ricava `NODES`, `READ_CONTENT`, `VIDEO`, `IMG_RATIO`. Le misure delle immagini stanno in `src/content/media.json`, che **non si scrive a mano**: lo genera `npm run media`.

**Media.** Gli originali stanno in `media-sorgenti/` (`pagina/`, `progetti/`); `npm run media` (`scripts/media.js`, sharp) li converte in WebP in `public/` con le stesse cartelle. I WebP generati si committano. I loop video vanno direttamente in `public/video/`. `vite.config.js` controlla i contenuti a ogni build e la ferma se un progetto, un'immagine o un video citati mancano.

**Font.** Headline e Paragraph di Giulia in `public/fonts/` (WOFF2); i segni che non hanno li prende Special Elite, ridotto ai soli segni mancanti e dichiarato con `unicode-range`. Ogni nuova `font-family` deve tenere `'Special Elite'` come secondo font.

I ~25 parametri di tuning sono **costanti nel codice** finché `schema.ts` (attività 3) e `/studio` (attività 5) non li rendono regolabili, dopo il lancio. Il livello 0 è una firma d'apertura una tantum: non c'è ritorno, si rientra ricaricando.

`app/` è **autosufficiente**: non deve mai puntare a `../../juga-space/` né a `design-prototype/`. Se un percorso risale fuori da `app/`, è un bug. Vale anche al contrario: i prototipi hanno le loro copie dei media e non leggono da `app/public/`.

La struttura a moduli della spec di setup (§6) nasce con le attività 3-5, dopo il lancio. **I file si creano quando l'attività che li richiede arriva, non in anticipo.** TypeScript entra insieme ai moduli, non prima.

## Regole che non si negoziano

**Flusso unidirezionale: stato → layout → render.** Nessun modulo di disegno scrive nello stato. Oggi le due cose sono ancora mescolate — `drawBoil` legge lo stato del pannello di lettura, calcola i tempi *e* disegna — ed è il motivo per cui una modifica al pannello può rompere il livello 1. Ogni intervento nuovo va nella direzione giusta, non peggiora la situazione.

**I parametri fisici e di tuning non si toccano senza conferma esplicita.** Molle (`HOME_K`, `EDGE_K`, `DMP`), smorzamenti, `FLOAT_PHASES`, gap, durate delle transizioni, seed di rough: sono valori tarati a occhio, lavoro di design. Non sono numeri arbitrari da arrotondare.

**Ogni parametro regolabile passa da `schema.ts`** (dall'attività 3 in poi): nome, tipo, min/max, default, livello, etichetta in italiano. Mai una `let` globale sparsa più il suo `<input>` più il suo listener.

**L'entry principale non importa mai moduli di `src/studio/`.** Il codice del pannello deve restare in un chunk che i visitatori di `/` non scaricano. Lo smoke test lo verifica sulle richieste di rete della home.

**Le sovrascritture di `localStorage` valgono solo dentro `/studio`.** La home legge unicamente il `config.json` committato: altrimenti Giulia vedrebbe un sito diverso da quello dei visitatori e ogni conferma visiva sarebbe falsata.

## Peso e fluidità

Sono requisiti, non extra: è un portfolio, e la prima impressione è il tempo di caricamento. Prima di aggiungere una dipendenza o un asset, chiedi se serve davvero.

## Nomenclatura

Livelli 0-1-2 e nomi degli elementi: vedi il `CLAUDE.md` della root. La vecchia numerazione L1/L2/L3 di `juga-space/` è dismessa.
