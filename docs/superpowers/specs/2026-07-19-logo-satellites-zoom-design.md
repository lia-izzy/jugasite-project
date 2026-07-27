# Zoom satelliti-logo → cerchi principali (prototipo v3)

Data: 2026-07-19
Stato: approvato dall'utente (brainstorming in sessione)
File target: `design-prototype/style-prototipe/roughjs_intro_logo_to_about_v3.html` (modifica in place)

## Problema

Oggi, al click sul nodo-logo, gli orbitanti (Concept, Interactive, Motion)
nascono dal nulla: `scale 0 → 1` con pop `easeOutBack` sfalsato. L'effetto
richiesto è uno **zoom continuo**: durante l'intro il logo ha già 3 mini-satelliti
visibili che, al click, si ingrandiscono fino a diventare i cerchi finali nelle
posizioni corrette, mentre compaiono le linee tratteggiate verso About.

## Decisioni (dalle domande di chiarimento)

- **Aspetto**: mini-cerchi viola boil — versioni in miniatura dei cerchi finali
  (già "loro", lo zoom si legge come continuità). Niente etichette in mini.
- **Orbita in intro**: sì, ruotano lentamente attorno al logo (`ORBIT_SPEED`);
  al click ognuno parte dalla posizione in cui si trova.
- **Timing**: crescita **simultanea** dei 3, sincronizzata col restringimento
  del logo (`GROW_MS`). Il pop `easeOutBack` + `STAGGER` viene rimosso.

## Architettura (approccio A: gli orbitanti SONO i satelliti)

Nessun elemento nuovo. Gli orbitanti esistono già in `NODES`; cambiano solo
scala e regia della posizione nelle fasi intro/morph.

### Fase intro

- Nuovo stato per orbitante: `pinned = true`, `morphT = 0`, `scale = SAT_MINI`
  (costante, ~0.18 → raggio ~9px).
- **Posizione pilotata** (non fisica): su un anello attorno al logo
  `about.x/y + (R·about.scale + SAT_RING_GAP) · [cos/sin](−π/2 + i·2π/3 + spin)`
  con `spin = now/1000 · ORBIT_SPEED` (stesso spin dei dot esistenti) e
  `SAT_RING_GAP ≈ 28`.
- **Fisica**: gli orbitanti `pinned` sono esclusi da home-spring, molle EDGES e
  collisioni (la collisione usa `R` pieno e li scaglierebbe via dal logo
  grande). La posizione viene assegnata dopo `physics()` nel frame loop.
- **Niente tratteggiate** in intro: l'opacità delle connessioni passa da
  `clamp(b.scale)` a `morphT`.
- Etichette orbitanti: opacità = `morphT` (invisibili in intro).
- Hit circles orbitanti: raggio 0 in intro (comportamento attuale, invariato).

### Al click (morph)

- Per ogni orbitante: freeze del punto di partenza `(mx, my)` = posizione
  satellite al momento del click.
- Per `GROW_MS` ms, `t = easeOutCubic(elapsed/GROW_MS)`, simultaneo per i 3:
  - posizione = lerp `(mx,my) → (tx,ty)` (ancora fluttuante calcolata dalla
    fisica: `baseX/Y + floatOffset`);
  - `scale = SAT_MINI + (1 − SAT_MINI)·t`;
  - `morphT = t` → le tratteggiate e le etichette compaiono col morph
    (richiesta: le linee appaiono mentre i satelliti crescono).
- A `t = 1`: `pinned = false`, velocità zero — posizione ≡ ancora, la fisica
  riprende senza discontinuità. Da lì tutto identico a oggi (drag, selezione,
  satelliti-immagine).

### Rimozioni

- Ramo orbitanti di `updateIntro` con `easeOutBack` + `STAGGER` (la costante
  `STAGGER` resta inutilizzata solo se non serve altrove: rimuoverla).

## Reset e reduced motion

- ↻ riavvia intro: `pinned = true`, `morphT = 0`, `scale = SAT_MINI` sugli
  orbitanti (più gli azzeramenti già esistenti).
- `prefers-reduced-motion`: il meccanismo attuale (growStart arretrato → salto
  allo stato finale) porta `t = 1` immediato: `morphT = 1`, `pinned = false`,
  scale piena. Nessun caso speciale nuovo.

## Fuori scope

- I dot-satellite arancioni esistenti dei nodi in fase live restano invariati.
- Nessuna modifica a v1/v2, al bordo p5, né al sito juga-space.

## Verifica

Visiva nel browser: in intro 3 mini-cerchi viola orbitano attorno al logo;
al click crescono simultaneamente viaggiando verso le posizioni d'anello mentre
le tratteggiate sfumano in ingresso; a fine morph drag e comportamento live
identici a prima; ↻ riavvia ripristina i mini-satelliti. Sintassi: `node --check`
sullo script estratto (prassi v3).
