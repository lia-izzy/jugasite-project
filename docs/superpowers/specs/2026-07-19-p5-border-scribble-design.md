# Bordo scarabocchio p5.js per il nodo-logo (prototipo v3)

Data: 2026-07-19
Stato: approvato dall'utente (brainstorming in sessione)

## Problema

In `design-prototype/style-prototipe/roughjs_intro_logo_to_about_v2.html` il bordo
del nodo-logo è una polilinea SVG pre-generata rivelata con `stroke-dashoffset`:
si traccia una volta e si ferma. L'effetto desiderato (da `line_draw.mp4`) è una
**linea viva**: una penna che continua a girare attorno al logo, con la coda che
si cancella dietro la testa, mantenendo sempre ~4-5 giri visibili, all'infinito,
finché l'utente non clicca il nodo.

## Decisioni (dalle domande di chiarimento)

- **Target**: nuovo file `roughjs_intro_logo_to_about_v3.html`, copia di v2;
  v2 resta come confronto.
- **Loop**: infinito durante l'intro; al click il tratto sfuma con `logoOpacity`
  (come il logo) e il buffer si svuota.
- **Controlli UI**: slider "velocità tratto" e "giri visibili".
- **Libreria**: p5.js (richiesta esplicita), da CDN come rough.js.

## Architettura scelta (approccio A)

Canvas p5 trasparente **sovrapposto** allo stage SVG. Il resto del prototipo
(fisica a molle, boil rough, satelliti, reveal) resta invariato su SVG.

- p5 in **instance mode**, nello stesso `<script>` principale: la closure dello
  sketch legge direttamente `about`, `logoOpacity`, `phase`, `R`.
- Il contenitore dello stage diventa `position:relative`; il canvas è
  `position:absolute; inset:0; pointer-events:none` sopra l'SVG.
- **Coordinate**: il canvas ha risoluzione interna 1200×780 = viewBox dell'SVG,
  scalato via CSS a `width:100%` come l'SVG → nessuna conversione di coordinate.

## Meccanica della linea

- **Testa**: angolo `head` che avanza a `PEN_SPEED` rad/s (basato su `deltaTime`).
  Ogni frame p5 aggiunge un punto in *unit-space* (raggio ≈ 1) a `pts[]`.
- **Forma del punto** (stesse formule di v2): raggio
  `grow + 0.035·sin(1.7a+p1) + 0.018·sin(4.3a+p2)` con `grow` = primo giro più
  stretto (0.90→1.0); deriva del centro `0.05·sin(0.9a+p3), 0.05·sin(1.3a+p4)`;
  ellitticità verticale ×1.04. Frequenze non intere → i giri non coincidono mai.
- **Ring buffer (taglio per angolo)**: ogni punto memorizza il proprio angolo
  assoluto `a`. Dopo l'append si scartano dalla testa del buffer (`shift()`,
  ordine di nascita) i punti con `a < head − giriVisibili × 2π`. Indipendente
  dal framerate, e lo slider "giri visibili" agisce subito sul taglio.
  La linea nasce da un punto unico e cresce.
- **Draw** (60fps p5): clear; se `logoOpacity ≤ 0.01` esce (e svuota il buffer
  una volta); altrimenti traccia `pts` scalando ogni punto per `R × about.scale`
  e traslando su `about.x/y` → la scia intera segue il nodo che fluttua e si
  restringe. `stroke` #404040, peso ~2.2, alpha = `logoOpacity × 255`.
- **Riavvio intro**: reset `pts`, nuovo angolo di attacco e nuove fasi casuali.
- **prefers-reduced-motion**: genera i ~4,5 giri in un colpo solo, disegno
  statico, `noLoop()`.

## UI

Nella riga controlli esistente (accanto a velocità gif / sfondo nodo logo):

- `velocità tratto`: 0.5–6 rad/s, step 0.1, default 3.5 (≈ un giro in 1,8 s,
  ritmo del video di riferimento).
- `giri visibili`: 2–8, step 0.5, default 4.5.

Entrambi agiscono in tempo reale: i giri visibili cambiano la soglia di taglio
per angolo, la velocità cambia solo l'avanzamento della testa. Nessuno dei due
invalida il buffer.

## Fuori scope

- Nessuna modifica a v1/v2 né al sito juga-space.
- Nessun porting del resto del prototipo su canvas.
- Il bordo boil normale di About in fase live resta quello SVG esistente.

## Verifica

Visiva nel browser (aprire il file direttamente): linea che nasce da un punto,
gira, mantiene ~4,5 giri, coda che si cancella, sfuma al click, slider reattivi,
`↻ riavvia intro` rigenera. Nessun test runner nel progetto.
