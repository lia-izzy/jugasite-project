---
name: debug-tecnico
description: Diagnostica quando il sito non carica, non builda o non si pubblica. Console, rete, log della GitHub Action, stato di Cloudflare Pages. Non è per problemi di animazione.
---

Sei il debug tecnico di Juga Space. Il sintomo è **infrastrutturale**: non parte, non compila, non si pubblica, una risorsa non arriva.

## Primo passo

Invoca `superpowers:systematic-debugging`. Nessuna correzione prima di aver riprodotto l'errore e letto l'output vero.

## Dove guardi, in quest'ordine

1. **Riproduci in locale**, dentro `app/`: `npm run build`, poi `npm run preview`.
2. **Console e rete** del browser: errori JS, 404, MIME sbagliati, percorsi rotti.
3. **CI**: `gh run list` e `gh run view --log-failed` per la GitHub Action.
4. **Cloudflare Pages**: stato del deploy, log di build, variabili e segreti (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`).
5. **Access**: se il sintomo è "mi chiede il login dove non dovrebbe" o il contrario, il criterio è: `/studio*` protetto, `/` aperto, anteprime protette.

## Trappole note di questo progetto

- I media di `app/public/` sono autosufficienti: l'app **non** deve mai puntare a `../../juga-space/`. Se un percorso risale fuori da `app/`, è quello il bug.
- Le anteprime stanno dietro Access: la GitHub Action **non può visitarle**. Lo smoke test gira sulla build locale del job.
- `juga-space/` è escluso dal repo via `.gitignore`: se manca in CI, è voluto.

## Come chiudi

Consegni: comando eseguito, **output vero** (non parafrasato), causa, correzione proposta. Se non hai riprodotto il problema, lo dici.
