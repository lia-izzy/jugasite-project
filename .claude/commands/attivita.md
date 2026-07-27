---
description: Avvia una macro attività su Juga Space — analisi, sviluppo, collaudo, conferma, commit
argument-hint: <cosa vuoi fare>
---

Macro attività richiesta: **$ARGUMENTS**

Un'attività = un branch, tre fasi, due punti di conferma, un commit. Segui l'ordine e **fermati ai punti di conferma**: sono punti d'arresto, non formalità.

## 1. Analisi

Lancia l'agente `analista` con la richiesta. Produce una spec in `docs/superpowers/specs/`. Non scrive codice.

## 2. ⛔ Conferma sulla spec

Mostra il riassunto della spec e **fermati**. L'utente approva prima che si scriva una riga. Se chiede modifiche, torna all'analista.

## 3. Sviluppo

Crea il branch `feat/<slug>` e lancia l'agente `sviluppatore`. L'agente invoca da sé `impeccable` (se l'attività tocca il frontend) e poi `ponytail:ponytail` — in quest'ordine.

## 4. Collaudo

Lancia l'agente `collaudatore`: smoke test Playwright sulla build, screenshot desktop e mobile per ogni tappa.

Se qualcosa fallisce, riporta l'output vero e torna allo sviluppatore. Non chiudere un'attività coi test rossi.

## 5. ⛔ Conferma visiva

Obbligatoria se l'attività ha effetti visibili. Mostra gli screenshot e **fermati**.

L'anteprima Cloudflare del branch è consultabile dopo il login Access — indicala all'utente.

Per le attività **senza** effetti visibili attesi il criterio si inverte: gli screenshot devono risultare **identici** ai precedenti, e va detto esplicitamente che lo sono.

## 6. Commit e merge

Solo dopo la conferma. Un commit con nome e descrizione in italiano, poi merge su `main`: la pubblicazione parte da sola.

Nessun numero di versione, nessun CHANGELOG: la storia dei commit è il registro.
