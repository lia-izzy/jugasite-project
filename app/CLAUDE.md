# CLAUDE.md — app

Regole dell'applicazione Juga Space. Valgono in aggiunta al `CLAUDE.md` della root.

## Comandi

```bash
npm run dev       # dev server Vite su localhost:5173
npm run build     # build produzione in dist/
npm run preview   # preview della build — è qui che girano gli smoke test
```

## Stato attuale

L'app è il prototipo `roughjs_v12_file1_image-on-top.html` reso buildabile: `index.html` col markup e i controlli, `src/main.js` con tutto il codice in un file solo. rough.js arriva da npm; **p5.js è ancora un tag CDN** in `index.html` e serve solo da loop e generatore di punti per lo scarabocchio del livello 0 — viene rimosso nell'attività 2.

I media in `public/media/` e `public/logo-frames/` sono copie: `app/` è **autosufficiente** e non deve mai puntare a `../../juga-space/`. Se un percorso risale fuori da `app/`, è un bug.

La struttura a moduli descritta nella spec di setup (`docs/superpowers/specs/2026-07-25-setup-progetto-design.md`, §6) nasce con le attività 3-5. **I file si creano quando l'attività che li richiede arriva, non in anticipo.** TypeScript entra insieme ai moduli, non prima.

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
