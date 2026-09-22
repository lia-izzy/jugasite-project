# CLAUDE.md — app

Regole dell'applicazione Juga Space. Valgono in aggiunta al `CLAUDE.md` della root.

## Comandi

```bash
npm run dev       # dev server Vite su localhost:5173
npm run build     # build produzione in dist/
npm run preview   # preview della build — è qui che girano gli smoke test
```

## Stato attuale

L'app è il prototipo `roughjs_v14_file1_grandezza-immagini-fix.html` (che include tutto v13) reso buildabile, **senza il pannello di taratura**: `index.html` ha solo `#stage-wrap` (SVG + sfondo a quadretti + `readPanel`), niente markup di controlli. `src/main.js` ha solo scena, stato dei tre livelli ed elementi nominati nel `CLAUDE.md` di root — nessun listener di pannello, nessuna persistenza `localStorage`/JSON. rough.js arriva da npm; **p5.js è ancora un tag CDN** in `index.html` e serve solo da loop e generatore di punti per lo scarabocchio del livello 0 — viene rimosso nell'attività 2.

I ~25 parametri che il pannello pilotava (molle escluse, quelle non erano mai state esposte) sono **costanti hardcodate** ai valori di default che il pannello mostrava: `sat-size`/`fps`/`orbit-r`/`focus-size` e affini. Restano così finché `schema.ts` (attività 3) e `/studio` (attività 5) non li rendono di nuovo regolabili altrove — a quel punto `/studio` va ricostruito da zero, non spostato, perché qui il pannello è stato cancellato e non nascosto. Font etichette di default: **"Myfont"** (ex "My Write", non più Caveat); font "Myfont2" (ex "My Font") attivo nel corpo del `readPanel`; sfondo a quadretti con scena in `multiply`. Il pulsante "torna al livello 0" non esiste più: una volta usciti dal livello 0, si rientra solo ricaricando la pagina (il livello 0 è una firma d'apertura una tantum, non uno stato di ritorno).

Il meccanismo "hubFan" (il ventaglio di immagini che il click su About apriva in v12) non esiste più: About si comporta come le altre categorie ed entra nel livello 2 con la sua unica immagine.

I media in `public/media/`, `public/logo-frames/`, `public/fonts/` e `public/texture/` sono copie: `app/` è **autosufficiente** e non deve mai puntare a `../../juga-space/` né a `design-prototype/`. Se un percorso risale fuori da `app/`, è un bug.

**Nota di peso**: `public/texture/squared-paper-texture.jpg` pesa circa 8 MB, copiata così com'è dal prototipo. Confligge con la regola "peso e fluidità" qui sotto; non ottimizzata in questa attività perché non richiesto dalla spec — da rivedere (ridimensionamento/compressione) in un passaggio successivo.

La struttura a moduli descritta nella spec di setup (`docs/superpowers/specs/2026-07-25-setup-progetto-design.md`, §6) nasce con le attività 3-5 (`content/` con la 6). **I file si creano quando l'attività che li richiede arriva, non in anticipo.** TypeScript entra insieme ai moduli, non prima.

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
