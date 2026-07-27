---
description: Diagnostica un sintomo su Juga Space, indirizzando all'agente di debug giusto
argument-hint: <sintomo>
---

Sintomo: **$ARGUMENTS**

Invoca `superpowers:systematic-debugging`, poi smista:

| Se il sintomo è… | Agente |
|---|---|
| l'animazione è sbagliata, storta, a scatti; qualcosa sta nel posto sbagliato, sfarfalla, sparisce | `debug-grafico` |
| non carica, non builda, non si pubblica; 404, errori in console, CI o Cloudflare rossi | `debug-tecnico` |

Se il sintomo è ambiguo, chiedi **una** domanda che separa i due casi: *«si vede ma è sbagliato»* oppure *«non si vede proprio»*.

L'agente **diagnostica e non corregge**. La correzione, se tocca il codice, passa dallo `sviluppatore` — che invoca `impeccable` e `ponytail` — e poi dal `collaudatore`.
