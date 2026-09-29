// PROTOTIPO: rough.js qui è globale (CDN, script non-module, come gli altri
// file di design-prototype/) invece che import da npm — unico adattamento
// tecnico rispetto a app/src/main.js, nessuna modifica di logica.
const svgNS = 'http://www.w3.org/2000/svg';
const svg = document.getElementById('stage');

const rc = rough.svg(svg);

const W = 1200, H = 780;
const R = 50;
const PROJECT_RING_R = 80;

// --- livello 0 -> 1: dal logoNode al piccolo hubNode + nodi categoria ---
const L0_SCALE = 3.4;
const GROW_MS = 1600;       // durata dello zoom livello 0 -> 1
const SEED_SCALE = 0.18;    // scala dei mini-satelliti attorno al logo al livello 0
const SEED_RING_GAP = 28;   // distanza dei mini-satelliti dal bordo del logo
let level = 0;              // 0 = logo/apertura, 1 = costellazione, 2 = lettura progetto
let growStart = 0;
// dopo la passata di chiusura al click, il bordo di hubNode smette di essere il
// tratto vivo p5 e diventa il cerchio rough boiling, come i categoryNode
let scribbleClosed = false;
let logoOpacity = 1, aboutLabelOpacity = 0;

// livello 2: click su uno dei tre cerchi -> split-screen. Il cerchio
// migra a sinistra con le preview orbitanti; una preview (readIdx) è in
// lettura nel pannello destro, bordato con la sua stessa cornice rough.
let focusNode = null, focusStart = 0, focusDir = 1, focusT = 0;
let readIdx = 0;
// PROVA: al livello 2 il cerchio in focus diventa l'intestazione della pagina, piccolo, a
// sinistra. Raggio 45: basta per "Immagine", l'etichetta più lunga delle categorie.
const FOCUS_SCALE = 0.9;  // grandezza del cerchio in focus (raggio 45)
// satellite a 125 dal centro (45 + 80). Era 155: la parte destra dell'orbita arrivava
// oltre x 420, dove inizia l'immagine in lettura, e le thumb, le loro tratteggiate e About
// ci passavano sotto. Con 125 l'orbita resta a sinistra dell'immagine (vedi centroFocus).
const FOCUS_GAP = 80;
// Il satellite (About coi suoi semi, o le tre categorie se About è in focus) gira di nuovo
// a giro completo attorno al cerchio in focus. Il cerchio si posiziona dal bordo della
// pagina color crema dello sfondo: il punto più a sinistra dell'orbita resta a
// MARGINE_PAGINA dal bordo, così il satellite non esce mai dal quaderno. In verticale
// l'orbita passa sotto la firma, non sopra.
const SAT_R = R * FOCUS_SCALE + FOCUS_GAP;
const SAT_GIRO = 0.3;           // rad/s: un giro in ~21 s
const SAT_A0 = Math.PI;         // angolo di partenza (a sinistra, vicino al bordo); fermo qui con "riduci movimento"
const MARGINE_PAGINA = 10;      // distanza dell'orbita dal bordo della pagina
const FIRMA_FONDO = 105;        // y dove finisce "(Juga Space)" nel viewBox
// pagina color crema nella scansione di sfondo e sua scala: valori gemelli di #stage-bg
// in postit-prova.html (scansione 3506x2550, pagina 2480x1715 da x 555 / y 300; immagine
// larga quanto serve a coprire la finestra, almeno la pagina al 96% del lato che la limita,
// col centro della pagina al centro della finestra finché l'immagine non si stacca dai bordi)
const SCAN_W = 3506, SCAN_H = 2550, PAG_X = 555, PAG_Y = 300;
const PAG_W = 2480, PAG_H = 1715, PAG_FIT = 0.96;
let paginaCache = null;
addEventListener('resize', () => { paginaCache = null; });
function paginaVB(){ // rettangolo della pagina nel viewBox
  if(paginaCache) return paginaCache;
  const vw = innerWidth, vh = innerHeight;
  const s = Math.max(vw / SCAN_W, vh / SCAN_H,                    // copre la finestra
                     PAG_FIT * Math.min(vw / PAG_W, vh / PAG_H)); // px schermo per px della scansione
  const cx = PAG_X + PAG_W/2, cy = PAG_Y + PAG_H/2;               // centro della pagina nella scansione
  const ix = clamp(vw/2 - cx * s, vw - SCAN_W * s, 0);            // angolo dell'immagine sullo schermo
  const iy = clamp(vh/2 - cy * s, vh - SCAN_H * s, 0);
  // se la finestra taglia la pagina conta solo la parte visibile
  const x0 = Math.max(ix + PAG_X * s, 0), y0 = Math.max(iy + PAG_Y * s, 0);
  const x1 = Math.min(ix + (PAG_X + PAG_W) * s, vw), y1 = Math.min(iy + (PAG_Y + PAG_H) * s, vh);
  const r = svg.getBoundingClientRect(), k = W / r.width;
  paginaCache = { x: (x0 - r.left) * k, y: (y0 - r.top) * k, w: (x1 - x0) * k, h: (y1 - y0) * k };
  return paginaCache;
}
function centroFocus(F){
  // quanto sporge l'orbita dal centro: raggio + ingombro del satellite (+3 di tratto rough)
  const sat = F === hubNode ? R * SATELLITE_SCALE
                            : R * SATELLITE_SCALE + 2 * R * SATELLITE_SCALE * SEED_OF_HUB + SEED_GAP_2;
  const est = SAT_R + sat + 3;
  const p = paginaVB();
  return { x: p.x + MARGINE_PAGINA + est, y: Math.max(p.y, FIRMA_FONDO) + MARGINE_PAGINA + est };
}
const angoloSatellite = now => SAT_A0 + (REDUCED ? 0 : (now / 1000) * SAT_GIRO);
// Le thumb girano a giro completo sull'orbita del satellite About, come in app/src/main.js:
// k thumb + About equidistanti su k+1 posti, tutti alla stessa velocità (angoloSatellite),
// quindi non si incontrano mai. About in focus: la sua unica thumb (sempre in lettura, si
// vede solo in volo) resta ferma in basso, come in app. Con "riduci movimento" è tutto fermo.
function angoloThumb(n, i, now){
  if(n === hubNode) return Math.PI / 2;
  return angoloSatellite(now) + (i + 1) * (2*Math.PI / (n.projectSlots.length + 1));
}
const raggioArco = () => SAT_R; // le thumb stanno sull'orbita del satellite
// Lato delle thumb. (1) L'anello ruota: due vicine sono prima o poi in diagonale, e due
// rettangoli dritti non si toccano solo se distano un lato + THUMB_SPAZIO in orizzontale o
// in verticale; nel caso peggiore (45°) è la distanza tra i posti / √2. (2) Il focusNode è
// posizionato sull'ingombro del satellite (centroFocus): una thumb non deve sporgere
// dall'anello più di lui, altrimenti esce dalla pagina a sinistra e tocca la firma in alto.
const THUMB_SPAZIO = 12;
function thumbSize(n){
  if(n === hubNode) return THUMB_SIZE;
  const passo = 2*Math.PI / (n.projectSlots.length + 1);
  const traVicine = 2 * SAT_R * Math.sin(passo / 2) / Math.SQRT2 - THUMB_SPAZIO;
  const dentroPagina = 2 * (R * SATELLITE_SCALE + 2 * R * SATELLITE_SCALE * SEED_OF_HUB + SEED_GAP_2);
  return Math.min(THUMB_SIZE, traVicine, dentroPagina);
}
// passaggio morbido da un angolo all'altro lungo l'arco più breve
function mescolaAngolo(a, b, t){
  const d = ((b - a) % (2*Math.PI) + 3*Math.PI) % (2*Math.PI) - Math.PI;
  return a + d * t;
}
const SATELLITE_SCALE = 0.28;  // scala di hubNode quando diventa satellite del cerchio in focus
// al livello 2 le altre categorie tornano seedNode di hubNode (come al livello 0):
// il rapporto seme/logo del livello 0 qui sarebbe sotto il pixel, quindi si tara
// sul raggio di hubNode rimpicciolito.
const SEED_OF_HUB = 0.65;      // raggio del seedNode rispetto a hubNode
const SEED_GAP_2 = 12;          // distanza del seedNode dal bordo di hubNode
const SEED_SPIN = 1.1;         // rad/s: orbita dei seedNode attorno a hubNode (indipendente da ORBIT_SPEED)
const BLINK_MS = 260;  // mezzo periodo del lampeggio a due colori dell'icona in hover
const ICON_BLINK = '#EDFF00'; // secondo colore del lampeggio (giallo del logo, moodboard)
const PANEL = { x: 420, y: 172, w: 310, h: 310 }; // PROVA: rettangolo dell'immagine in lettura nel viewBox (ripieghi)

// contenuti del pannello, per immagine. La riga anno/ruolo/tipo-progetto è per
// ora il primo paragrafo del corpo (testo semplice, nessuno stile dedicato):
// tornerà un campo a parte quando l'attività 6 porterà lo schema dei contenuti.
// PROVA post-it: meta (anno/ruolo/tipologia) separato dal body, va sotto il titolo
// fuori dal post-it. Testi riscritti entro ~150 battute: a 16px su un portatile
// 1280x720 il post-it ne contiene al massimo 176 (misurato). Ordine fisso: cos'è ->
// come (strumenti) -> cosa ne esce. Solo in questo file di prova, non in app/.
const READ_CONTENT = {
  'game-over.jpg':   { title:'Game Over',    meta:'2025 · Visual Artist · Progetto personale', body:[
    'Videoclip audio-reattiva: la traccia composta in Ableton diventa movimento con TouchDesigner. Un’estetica dinamica, quasi videoludica.'
  ] },
  'ble-ble.jpg':     { title:'BLE BLE',      meta:'2026 · Motion Graphic · Case study', body:[
    'Campagna adv per BLE, evento di musica alternativa: in TouchDesigner il suono deforma il logo. Un loop motion per la città, i reel e i social.'
  ] },
  'dune.jpg':        { title:'Dune',         meta:'2025 · Graphic Designer · Progetto personale', body:[
    'Copertina per Dune nata da uno scatto analogico mancato, che ricorda le dune del deserto. Bianco e nero e Photoshop: l’errore diventa racconto.'
  ] },
  'planet-rock.jpg': { title:'planetRock',   meta:'2025 · Visual Artist · Progetto in collaborazione', body:[
    'La ripresa di un torrente diventa clip oniriche e acide, tra glitch e distorsioni in TouchDesigner. Uno sguardo su realtà alternative.'
  ] },
  'dancers-map.jpg': { title:'Dancers Map',  meta:'2025 · Visual Artist · Progetto in collaborazione', body:[
    'Ricerca video su corpo, suono e spazio digitale: in TouchDesigner la danza reagisce alla musica e il gesto cambia natura, si deforma.'
  ] },
  // PROVA video: progetti segnaposto, titoli e testi provvisori da sostituire
  'edgefx':          { title:'EdgeFX',        meta:'Anno · Ruolo · Tipologia', body:[
    'Testo provvisorio: qui va la descrizione del progetto, cos’è, come è fatto e cosa ne esce.'
  ] },
  'gated-commune':   { title:'Gated Commune', meta:'Anno · Ruolo · Tipologia', body:[
    'Testo provvisorio: qui va la descrizione del progetto, cos’è, come è fatto e cosa ne esce.'
  ] },
  'flower':          { title:'Flower',        meta:'Anno · Ruolo · Tipologia', body:[
    'Testo provvisorio: qui va la descrizione del progetto, cos’è, come è fatto e cosa ne esce.'
  ] },
  'short-stories':   { title:'Short Stories', meta:'Anno · Ruolo · Tipologia', body:[
    'Testo provvisorio: qui va la descrizione del progetto, cos’è, come è fatto e cosa ne esce.'
  ] },
  'blood-eye':       { title:'Blood Eye',     meta:'Anno · Ruolo · Tipologia', body:[
    'Testo provvisorio: qui va la descrizione del progetto, cos’è, come è fatto e cosa ne esce.'
  ] },
  'giulia.jpg':      { title:'Giulia',       meta:'', body:[
    'Sono Giulia, creativa multimediale: siti, visual audio-reattivi, foto e video, tra mano, digitale e AI.'
  ], links:[
    { label:'Instagram', url:'https://www.instagram.com/juga.creator/' },
    { label:'LinkedIn',  url:'https://www.linkedin.com/in/giulia-galizzi-b16694274/' },
    { label:'YouTube',   url:'https://www.youtube.com/@Juga-creator' }
  ] }
};

// logo: 12 frame estratti dalla gif (playback ricronometrabile, impossibile su una <img> gif)
const LOGO_FRAMES = Array.from({length: 12}, (_, i) => `../app/public/logo-frames/${i}.png`);
const LOGO_FRAME_MS = 110;    // ritardo nativo per frame della gif
LOGO_FRAMES.forEach(src => { const im = new Image(); im.src = src; }); // preload
const gifSpeed = 1;   // velocità di playback della gif del logo
let gifIdx = 0, lastGif = 0;
const DISC_FILL = '#EDFF00';   // sfondo (giallo) del nodo-logo, moodboard

// interpola due colori esadecimali (t=0 -> a, t=1 -> b)
function hexLerp(a, b, t){
  const pa = [1,3,5].map(i => parseInt(a.slice(i, i+2), 16));
  const pb = [1,3,5].map(i => parseInt(b.slice(i, i+2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0'));
  return '#' + c.join('');
}

const CENTER = { x: W/2, y: H/2 };
const ORBIT_R = 290;
const FLOAT_FILL = 1.0;
const FLOAT_SLOW = 2.5;
const ORBIT_HALF = 90;
const ORBIT_SPEED = 0.45;

const HOME_K = 0.025;
const EDGE_K = 0.05;
const DMP = 0.86;
const DRAG_LERP = 0.5;
const NODE_GAP = 6;
let dragNode = null, dragInfo = null, justDragged = 0;

// selezionato = stesso colore dell'hover: il cerchio aperto non "spegne" il tono
const COLORS = { idle: '#6155F5', hover: '#FF434A', selected: '#FF434A' }; // moodboard: periwinkle / corallo
const LABELS = { idle: 'riposo', hover: 'hover', selected: 'selezionato' };
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

const MEDIA = '../app/public/media/';
// PROVA video: questi progetti in lettura mostrano un loop di 5 s (muto, senza audio)
// al posto dell'immagine. Thumb e immagine che vola verso la lettura sono la copertina
// (primo fotogramma del loop, stesso nome .jpg): il passaggio al video non salta.
const VIDEO_DIR = './video/';
const VIDEO = {
  'game-over.jpg':   'game-over',
  'ble-ble.jpg':     'ble-ble',
  'dancers-map.jpg': 'dancers-map',  // stesso lavoro dell'immagine, da dancerOne_1 (bande nere tolte)
  'planet-rock.jpg': 'glitch',       // planetRock e "Glitch" sono lo stesso progetto: il loop è suo
  'edgefx':          'edgefx',
  'gated-commune':   'gated-commune',
  'flower':          'flower',
  'short-stories':   'short-stories',
  'blood-eye':       'blood-eye'
};
const mediaHref = file => VIDEO[file] ? VIDEO_DIR + VIDEO[file] + '.jpg' : MEDIA + file;
const IMG_RATIO = {
  'ble-ble.jpg':      406/720,  // copertina del video, verticale 9:16
  'game-over.jpg':    720/540,
  'dune.jpg':         600/600,
  'planet-rock.jpg':  540/406,  // copertina del video glitch
  'dancers-map.jpg':  720/540,  // copertina del video
  'giulia.jpg':        600/398,
  'edgefx':           720/406,
  'gated-commune':    720/406,
  'flower':           720/406,
  'short-stories':    1,
  'blood-eye':        720/406
};
const IMG_BASE = 220;  // grandezza immagini (livello 1)
const IMG_BASE_DEFAULT = IMG_BASE; // riferimento: DOT_SIZE è la taglia del dot quando IMG_BASE è al default
const DOT_SIZE = 10;   // lato base del projectDot in orbita al livello 1, scala con IMG_BASE
const THUMB_SIZE = 120;  // lato del projectThumb al livello 2 (PROVA: 140 -> 120 per starci sull'arco senza toccarsi)

const NODES = [
  // PROVA: categorie per "cosa muove il lavoro" (opzione B), non per ruolo: il ruolo
  // concreto resta scritto nel sottotitolo di ogni progetto
  { id:'suono',       name:'Suono',       images:['game-over.jpg','dancers-map.jpg','gated-commune'] },  // il suono comanda l'immagine
  { id:'immagine',    name:'Immagine',    images:['planet-rock.jpg','dune.jpg','flower'] },     // la materia dell'immagine
  { id:'segno',       name:'Segno',       images:['ble-ble.jpg','edgefx','short-stories','blood-eye'] }, // il segno che si deforma: tipografia, inchiostro, macchia
  { id:'about',       name:'About',       images:['giulia.jpg'] }
];
const hubNode = NODES.find(n => n.id === 'about');
const categoryNodes = NODES.filter(n => n.id !== 'about');

const FLOAT_PHASES = [
  [1.87, 4.64, 6.13, 1.63],
  [4.12, 1.89, 3.50, 2.48],
  [1.05, 1.02, 1.31, 5.69],
  [3.12, 1.38, 5.69, 6.26]
];
NODES.forEach((n, i) => {
  n.seedBase = 100 + i * 1000;
  n.hovering = false;
  n.vx = 0; n.vy = 0;
  n.scale = n.id === 'about' ? L0_SCALE : SEED_SCALE; // logoNode grande, semi mini
  n.pinned = n.id !== 'about'; // al livello 0 i semi sono pilotati sull'anello del logo
  n.morphT = 0;                // 0 = seme, 1 = nodo categoria pieno (guida linee/etichette)
});

hubNode.baseX = hubNode.x = CENTER.x;
hubNode.baseY = hubNode.y = CENTER.y;
hubNode.halfX = hubNode.halfY = 16;

function layoutCategoryNodes(){
  const N = categoryNodes.length;
  categoryNodes.forEach((n, i) => {
    const ang = -Math.PI/2 + i * (2*Math.PI / N);
    n.baseX = CENTER.x + ORBIT_R * Math.cos(ang);
    n.baseY = CENTER.y + ORBIT_R * Math.sin(ang);
    if(n.x === undefined){ n.x = n.baseX; n.y = n.baseY; }
    n.halfX = ORBIT_HALF;
    n.halfY = ORBIT_HALF;
  });
}
categoryNodes.forEach((n, i) => {
  const ph = FLOAT_PHASES[i % FLOAT_PHASES.length];
  const S = FLOAT_SLOW;
  n.wx1 = (2*Math.PI)/((7.3 + i*0.9)*S); n.px1 = ph[0];
  n.wx2 = (2*Math.PI)/((11.1 - i*0.6)*S); n.px2 = ph[1];
  n.wy1 = (2*Math.PI)/((8.7 + i*0.7)*S); n.py1 = ph[2];
  n.wy2 = (2*Math.PI)/((12.5 - i*0.8)*S); n.py2 = ph[3];
});
{ const ph = FLOAT_PHASES[3], S = FLOAT_SLOW;
  hubNode.wx1 = (2*Math.PI)/(9.5*S);  hubNode.px1 = ph[0];
  hubNode.wx2 = (2*Math.PI)/(13.0*S); hubNode.px2 = ph[1];
  hubNode.wy1 = (2*Math.PI)/(10.5*S); hubNode.py1 = ph[2];
  hubNode.wy2 = (2*Math.PI)/(14.0*S); hubNode.py2 = ph[3];
}
layoutCategoryNodes();

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);

const EDGES = categoryNodes.map(o => [hubNode, o]);

// scale/opacità in funzione della fase e del tempo dal click. Guida solo il
// disegno; la fisica gira sempre e tiene gli orbitanti (invisibili) alle ancore,
// così spuntano già in posizione senza voli.
function updateLevel0(now){
  if(level === 0){
    hubNode.scale = L0_SCALE;
    hubNode.morphT = 0; // niente projectDot sul logo
    logoOpacity = 1; aboutLabelOpacity = 0;
    // mini-satelliti pilotati sull'anello del logo, fuori dalla fisica: orbitano
    // lentamente (stesso spin dei dot) e seguono la fluttuazione di hubNode.
    const spin = REDUCED ? 0 : (now / 1000) * ORBIT_SPEED;
    const ringR = R * L0_SCALE + SEED_RING_GAP;
    categoryNodes.forEach((o, i) => {
      o.scale = SEED_SCALE; o.morphT = 0; o.pinned = true;
      const a = -Math.PI/2 + i * (2*Math.PI / categoryNodes.length) + spin;
      o.x = hubNode.x + ringR * Math.cos(a);
      o.y = hubNode.y + ringR * Math.sin(a);
      o.vx = 0; o.vy = 0;
    });
    return;
  }
  const e = now - growStart;
  const g = clamp(e / GROW_MS, 0, 1);
  const t = easeOutCubic(g);
  hubNode.scale = L0_SCALE + (1 - L0_SCALE) * t;
  hubNode.morphT = t; // il suo projectDot compare con lo zoom, come quelli delle categorie
  // il logo resta durante e dopo la transizione; in hover (livello 1) al suo
  // posto compare la scritta "About", con scambio istantaneo (niente smoothing)
  hubNode.hoverT = hubNode.hovering ? 1 : 0;
  // in focus About resta col logo (rimpicciolito): niente dissolvenza
  logoOpacity = 1 - hubNode.hoverT;
  aboutLabelOpacity = hubNode.hoverT;
  // morph simultaneo (lo "zoom"): ogni mini-satellite parte da dov'era al click
  // (mx,my) e cresce fino al cerchio pieno sull'ancora fluttuante; tratteggiate
  // ed etichette compaiono con morphT.
  categoryNodes.forEach(o => {
    if(!o.pinned || focusNode) return; // morph concluso, oppure siamo nel livello 2 (li pilota updateFocus)
    o.morphT = t;
    o.scale = SEED_SCALE + (1 - SEED_SCALE) * t;
    const tx = o.tx !== undefined ? o.tx : o.baseX; // fisica mai girata (reduced motion)
    const ty = o.ty !== undefined ? o.ty : o.baseY;
    // lerp polare attorno ad About: angolo lungo l'arco più corto, raggio anello->ancora
    const ta = Math.atan2(ty - hubNode.y, tx - hubNode.x);
    const tr = Math.hypot(tx - hubNode.x, ty - hubNode.y);
    let da = ta - o.ma0;
    da = Math.atan2(Math.sin(da), Math.cos(da)); // wrap in [-π, π]
    const a = o.ma0 + da * t;
    const r = o.mr0 + (tr - o.mr0) * t;
    o.x = hubNode.x + r * Math.cos(a);
    o.y = hubNode.y + r * Math.sin(a);
    if(g >= 1){ o.pinned = false; o.vx = 0; o.vy = 0; } // aggancio senza scarti
  });
}

// livello 2: F cresce fino a dimensione logo e migra al centro; il ritorno
// (focusDir = -1) ripercorre lo stesso tragitto. Chiamata dopo physics così
// l'ancora fluttuante (tx,ty) è fresca. Il resto della scena sfuma in drawBoil.
function updateFocus(now){
  if(!focusNode) return;
  const F = focusNode;
  const g = clamp((now - focusStart) / GROW_MS, 0, 1);
  const t = easeOutCubic(g);
  focusT = focusDir === 1 ? t : 1 - t;
  F.scale = 1 + (FOCUS_SCALE - 1) * focusT;
  const ax = F.tx !== undefined ? F.tx : F.baseX;
  const ay = F.ty !== undefined ? F.ty : F.baseY;
  const C = centroFocus(F);
  F.x = ax + (C.x - ax) * focusT; // split-screen: il cerchio va a sinistra, vicino al bordo della pagina
  F.y = ay + (C.y - ay) * focusT;
  const ring = PROJECT_RING_R + (SAT_R - PROJECT_RING_R) * focusT; // orbita dei satelliti
  const giro = angoloSatellite(now);
  const lerpTo = (o, sx, sy, sc) => {
    const ox = o.tx !== undefined ? o.tx : o.baseX;
    const oy = o.ty !== undefined ? o.ty : o.baseY;
    o.x = ox + (sx - ox) * focusT;
    o.y = oy + (sy - oy) * focusT;
    o.scale = 1 + (sc - 1) * focusT;
    o.vx = 0; o.vy = 0;
  };
  if(F === hubNode){
    // About in focus: le tre categorie diventano satelliti direttamente
    // sull'anello di F, senza il livello intermedio hubNode-satellite
    // girano a giro completo, equidistanti
    categoryNodes.forEach((o, j) => {
      const a = giro + j * (2*Math.PI / categoryNodes.length);
      lerpTo(o, F.x + ring * Math.cos(a), F.y + ring * Math.sin(a), SATELLITE_SCALE);
    });
  } else {
    // solo hubNode rimpicciolisce e gira attorno a F a giro completo
    lerpTo(hubNode, F.x + ring * Math.cos(giro), F.y + ring * Math.sin(giro), SATELLITE_SCALE);
    // le altre categorie tornano seedNode: mini-cerchi che orbitano attorno a
    // hubNode con un proprio spin (SEED_SPIN), mentre hubNode orbita attorno a F
    const seedR = R * SATELLITE_SCALE * SEED_OF_HUB;
    const seedRing = R * hubNode.scale + seedR + SEED_GAP_2;
    const seeds = categoryNodes.filter(o => o !== F);
    const seedSpin = REDUCED ? 0 : (now / 1000) * SEED_SPIN;
    seeds.forEach((o, j) => {
      const a = -Math.PI/2 + j * (2*Math.PI / seeds.length) + seedSpin;
      lerpTo(o, hubNode.x + seedRing * Math.cos(a), hubNode.y + seedRing * Math.sin(a),
             SATELLITE_SCALE * SEED_OF_HUB);
    });
  }
  if(g >= 1 && focusDir === -1){ // ritorno completato: la fisica riprende
    if(intro) finishIntro(); // niente animazione di chiusura senza più un focusNode
    pending = null;
    NODES.forEach(o => { o.pinned = false; o.vx = 0; o.vy = 0; o.scale = 1; });
    focusNode = null; focusT = 0; level = 1;
    aggiornaTastiera();
    NODES.forEach(n => n.hitEl.style.cursor = 'grab');
  }
}

function floatOffset(n, t){
  const ox = (n.halfX*FLOAT_FILL) * (0.6*Math.sin(t*n.wx1 + n.px1) + 0.4*Math.sin(t*n.wx2 + n.px2));
  const oy = (n.halfY*FLOAT_FILL) * (0.6*Math.sin(t*n.wy1 + n.py1) + 0.4*Math.sin(t*n.wy2 + n.py2));
  return [ox, oy];
}

function physics(now){
  const t = now / 1000;
  NODES.forEach(n => {
    const [fx, fy] = floatOffset(n, t);
    n.tx = n.baseX + fx; n.ty = n.baseY + fy;
    n.fx = 0; n.fy = 0;
  });
  NODES.forEach(n => {
    if(n === dragNode || n.pinned) return;
    n.fx += (n.tx - n.x) * HOME_K;
    n.fy += (n.ty - n.y) * HOME_K;
  });
  EDGES.forEach(([a, b]) => {
    if(a.pinned || b.pinned) return; // niente molle sui mini-satelliti pilotati
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1;
    const f = (d - ORBIT_R) * EDGE_K, ux = dx/d, uy = dy/d;
    if(a !== dragNode){ a.fx += ux*f; a.fy += uy*f; }
    if(b !== dragNode){ b.fx -= ux*f; b.fy -= uy*f; }
  });
  NODES.forEach(n => {
    if(n.pinned) return; // posizione assegnata da updateLevel0 (anello/morph)
    if(n === dragNode){
      const nx = n.x + (dragInfo.curX - n.x) * DRAG_LERP;
      const ny = n.y + (dragInfo.curY - n.y) * DRAG_LERP;
      n.vx = nx - n.x; n.vy = ny - n.y;
      n.x = clamp(nx, R + 20, W - R - 20);
      n.y = clamp(ny, R + 20, H - R - 20);
    } else {
      n.vx = (n.vx + n.fx) * DMP;
      n.vy = (n.vy + n.fy) * DMP;
      n.x = clamp(n.x + n.vx, R + 20, W - R - 20);
      n.y = clamp(n.y + n.vy, R + 20, H - R - 20);
    }
  });

  const minD = 2*R + NODE_GAP;
  for(let i = 0; i < NODES.length; i++) for(let j = i+1; j < NODES.length; j++){
    const a = NODES[i], b = NODES[j];
    if(a.pinned || b.pinned) continue; // la collisione a R pieno scaglierebbe via i mini
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01;
    if(d < minD){
      const push = minD - d, ux = dx/d, uy = dy/d;
      if(a === dragNode){ b.x += ux*push; b.y += uy*push; }
      else if(b === dragNode){ a.x -= ux*push; a.y -= uy*push; }
      else { a.x -= ux*push*0.5; a.y -= uy*push*0.5; b.x += ux*push*0.5; b.y += uy*push*0.5; }
    }
  }
  NODES.forEach(n => { n.x = clamp(n.x, R+20, W-R-20); n.y = clamp(n.y, R+20, H-R-20); });
}

function layoutProjectSlots(){
  NODES.forEach(n => {
    const count = n.images.length;
    const base = Math.atan2(n.y - H/2, n.x - W/2);
    n.projectSlots = n.images.map((file, i) => {
      const a = base + i * (2*Math.PI / count);
      const r = IMG_RATIO[file];
      const im = r >= 1 ? { w: IMG_BASE, h: IMG_BASE / r } : { w: IMG_BASE * r, h: IMG_BASE };
      im.href = mediaHref(file);
      return { baseA: a, im };
    });
  });
}

function getPaths(el){
  const inner = el.querySelectorAll ? el.querySelectorAll('path') : [];
  if(inner.length) return Array.from(inner);
  return el.tagName && el.tagName.toLowerCase() === 'path' ? [el] : [];
}
function nodeState(n){
  if(n === focusNode) return 'selected'; // in focus il cerchio resta acceso
  if(n.hovering) return 'hover';
  return 'idle';
}
// stato di apertura: − = aperto (click chiude), + = chiuso (click apre)
function nodeOpen(n){
  return n === focusNode && focusT > 0.5;
}

let boilSeed = 1;
// Il seed di ogni scatto non è più consecutivo: con seed 1, 2, 3… il generatore casuale
// di rough.js dà valori correlati e il raggio verticale dei cerchi avanzava a rampa
// (rapporto altezza/larghezza da 1.00 a 1.23, poi di colpo a 1.00): il cerchio "si
// allungava" in verticale. Un hash moltiplicativo del contatore disperde i seed.
let boilTick = 0;
const seedSparso = k => ((Math.imul(k, 2654435761) >>> 0) % 1073741823) + 1;
const ms = 1000 / 14; // fps boil
let lastDraw = 0;

function mkLayer(){
  const g = document.createElementNS(svgNS, 'g');
  g.setAttribute('style', 'pointer-events:none');
  svg.appendChild(g);
  return g;
}
const l1LinkLayer = mkLayer();
const boilLayer = mkLayer();

// projectDot (livello 1) / projectThumb (livello 2) dei nodi categoria: <image>
// persistenti (mai ricreate -> niente flicker), riposizionate ad ogni render; le
// cornici rough vivono in boilLayer e boilano col seed. hubNode ne ha una sola
// (il ritratto), visibile solo quando About stesso è il focusNode.
const projectLayer = mkLayer();
let rifocalizza = false; // PROVA accessibilità: vedi il keydown delle thumb e drawBoil
NODES.forEach(n => {
  n.projectEls = n.images.map((file, i) => {
    const el = document.createElementNS(svgNS, 'image');
    el.setAttribute('href', mediaHref(file));
    el.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    el.style.display = 'none';
    // swap animato: questa preview va in lettura (in coda se c'è un'animazione in corso)
    el.addEventListener('click', () => chiediSwap(n, i));
    // PROVA accessibilità: anche da tastiera (tabindex lo gestisce drawBoil, insieme ai clic)
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', `Leggi ${READ_CONTENT[file].title}`);
    el.setAttribute('tabindex', '-1');
    el.addEventListener('keydown', e => {
      if(e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      rifocalizza = true; // la thumb premuta va in lettura e sparisce: il focus passa a quella che torna in orbita
      chiediSwap(n, i);
    });
    projectLayer.appendChild(el);
    return el;
  });
});

// pannello di lettura (contenuto HTML; il bordo rough vive in drawBoil)
const readPanel = document.getElementById('read-panel');
const readTitle = document.getElementById('read-title');
const readMeta = document.getElementById('read-meta'); // PROVA post-it: anno/ruolo/tipologia, fuori dal post-it
// PROVA: testo segnaposto di esattamente 200 battute in tutti i post-it, per verificare
// che la lunghezza massima ci stia. false -> tornano le descrizioni vere di READ_CONTENT.
const USA_TESTO_PROVA = false;
const TESTO_PROVA_200 = 'Lorem Ipsum is simply dummy text of the printing and type-setting industry. Lorem Ipsum has been the industry’s standard dummy text ever since the 1500s, when an unknown printer took a galley of type.';
const readBody = document.getElementById('read-body');
const readImg = document.getElementById('read-img');
const readVideo = document.getElementById('read-video'); // PROVA video
// l'elemento in lettura adesso: il video per i progetti in VIDEO, altrimenti l'immagine
const readMedia = () => readVideo.style.display === 'none' ? readImg : readVideo;
// rettangolo del media in lettura nel viewBox. Largo PANEL.w; i verticali (BLE BLE, 9:16)
// sarebbero alti ~550 e finirebbero sul copyright: si fermano a MEDIA_MAX_H di altezza,
// centrati nello spazio dell'immagine.
const MEDIA_MAX_H = 440;
function mediaBox(ratio){
  if(PANEL.w / ratio <= MEDIA_MAX_H) return { x: PANEL.x, y: PANEL.y, w: PANEL.w, h: PANEL.w / ratio };
  const w = MEDIA_MAX_H * ratio;
  return { x: PANEL.x + (PANEL.w - w) / 2, y: PANEL.y, w, h: MEDIA_MAX_H };
}
function setPanel(n, i){
  readIdx = i;
  const file = n.images[i];
  const c = READ_CONTENT[file];
  readTitle.textContent = c.title;
  readMeta.textContent = c.meta || '';
  const body = USA_TESTO_PROVA ? [TESTO_PROVA_200] : c.body;
  // tutto il testo in un unico blocco .postit-testo: ruota insieme, allineato al
  // foglietto inclinato della scansione (regola nell'HTML). Le copie delle animazioni
  // clonano #read-body e ereditano la stessa rotazione.
  const testo = document.createElement('div');
  testo.className = 'postit-testo';
  testo.append(...body.map(t => {
    const p = document.createElement('p'); p.textContent = t; return p;
  }));
  // link social: solo il pannello About (giulia.jpg) li ha oggi. Tutti su una riga,
  // separati da " · ": su tre righe a 1280x720 il post-it debordava di 19px
  if(c.links && c.links.length){
    const p = document.createElement('p');
    c.links.forEach(({ label, url }, k) => {
      if(k) p.append(' · ');
      const a = document.createElement('a');
      a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = label;
      p.appendChild(a);
    });
    testo.appendChild(p);
  }
  readBody.replaceChildren(testo);
  const video = VIDEO[file];
  readImg.style.display = video ? 'none' : 'block';
  readVideo.style.display = video ? 'block' : 'none';
  if(video){
    // src ogni volta: il loop riparte dal primo fotogramma, uguale alla thumb appena volata
    readVideo.poster = VIDEO_DIR + video + '.jpg';
    readVideo.src = VIDEO_DIR + video + '.mp4';
    readVideo.setAttribute('aria-label', c.title);
  } else {
    readVideo.pause();
    readImg.src = MEDIA + file;
    readImg.alt = c.title; // PROVA accessibilità: l'immagine in lettura ha un nome
  }
  // aspect-ratio noto -> il box del media ha altezza certa anche prima del
  // load: le misure (inRect dello swap, rect d'arrivo dell'ingresso) sono stabili.
  const el = readMedia(), box = mediaBox(IMG_RATIO[file]);
  el.style.aspectRatio = IMG_RATIO[file];
  el.style.left = (box.x / W * 100) + '%';
  el.style.width = (box.w / W * 100) + '%';
  readPanel.scrollTop = 0;
}

// --- ingresso al livello 2 ----------------------------------------------------
// Due tempi: (A) il projectDot in lettura vola dall'anello al suo posto nel
// pannello, crescendo, con la sua cornice rough attorno; (B) finita la fase A,
// titolo e testo entrano in dissolvenza (classe `swapping` + --read-fade). Il
// pannello non ha cornice; la cornice rough resta attorno all'immagine.
let intro = null;          // { start, rect0, rect1 }
const INTRO_A_MS = 800;    // fase A: viaggio dell'immagine
const TEXT_FADE_MS = 80;  // fase B: durata della dissolvenza di titolo e testo
// fase B: entrano titolo e testo in dissolvenza e il post-it si incolla
function mostraLettura(){
  readPanel.classList.remove('swapping');
  stickPostit();
}
function finishIntro(){
  const eraChiusura = intro && intro.out;
  intro = null;
  // a fine chiusura il pannello sta svanendo: testo e post-it restano nascosti
  if(eraChiusura) return;
  mostraLettura();
  eseguiInCoda();
}

// --- coda dei clic -------------------------------------------------------------
// Un clic arrivato mentre un'animazione è in corso non va perso: si ricorda l'ultimo
// (un posto solo, vince l'ultimo) e si esegue appena l'animazione finisce. La
// chiusura ha la precedenza su uno scambio in coda.
let pending = null; // { tipo:'swap', n, i } | { tipo:'chiudi' }
function occupato(){ return !!intro || !!readSwap; }
function chiediSwap(n, i){
  if(level !== 2 || n !== focusNode || focusDir !== 1) return;
  if(occupato()){
    if(!pending || pending.tipo !== 'chiudi') pending = { tipo:'swap', n, i };
    return;
  }
  if(i !== readIdx) startSwap(n, i);
}
function chiediChiusura(){
  if(level !== 2) return;
  if(focusDir === -1){ reverseFocus(); return; } // a metà chiusura: riapre subito
  if(occupato()){ pending = { tipo:'chiudi' }; return; }
  reverseFocus();
}
function eseguiInCoda(){
  const p = pending;
  pending = null;
  if(!p) return;
  if(p.tipo === 'chiudi') chiediChiusura();
  else chiediSwap(p.n, p.i);
}

// PROVA post-it: ingresso "carta che si incolla". Un transform CSS muove solo un piano
// rigido; per far piegare il foglio, durante l'ingresso il post-it è ridisegnato come
// una catena di fasce orizzontali annidate, ognuna incernierata sotto la precedente
// (preserve-3d): gli angoli relativi si sommano e il foglio si curva. La prima fascia
// (bordo adesivo) resta ferma; le altre partono arricciate, più verso il fondo, e si
// appiattiscono una dopo l'altra dall'alto in basso, come una mano che preme il foglietto.
// Finito il movimento le fasce spariscono e torna il vero #read-body.
const POSTIT_BANDS = 8;       // fasce della catena
const POSTIT_CURL_DEG = 2.6;  // incremento di curvatura per giunto (fondo più arricciato)
const POSTIT_MS = 480;        // durata del movimento di ogni giunto
const POSTIT_STAGGER_MS = 55; // ritardo tra un giunto e il successivo, dall'alto in basso
const POSTIT_DROP_PX = 14;    // piccola discesa d'insieme mentre si posa
const POSTIT_EASE = 'cubic-bezier(.25,1,.5,1)'; // ease-out-quart, nessun rimbalzo
// uscita: il gesto inverso, si stacca il foglietto prendendolo dal fondo. Il bordo
// libero si solleva per primo, la curva risale verso l'alto, il bordo adesivo cede per
// ultimo e il foglio sale e sparisce di colpo, senza dissolvenza. Tempi ~75% dell'entrata
// (un'uscita deve essere più svelta), accelerazione in uscita (ease-in-quart).
const POSTIT_PEEL_DEG = 3.6;      // curvatura per giunto a fine distacco (più dell'entrata: è tirato)
const POSTIT_OUT_MS = 360;        // durata del movimento di ogni giunto
const POSTIT_OUT_STAGGER_MS = 40; // ritardo tra un giunto e il precedente, dal basso in alto
const POSTIT_LIFT_PX = 18;        // salita d'insieme mentre si stacca
const POSTIT_OUT_EASE = 'cubic-bezier(.5,0,.75,0)';
const POSTIT_SHADOW = 'drop-shadow(2px 3px 3px rgba(64,64,64,.25)) drop-shadow(5px 10px 14px rgba(64,64,64,.15))';
let postitAnim = null, postitOut = null;
// toglie le fasce di animazioni in corso (entrata e uscita) e rimette visibile il vero #read-body
function cancelPostit(){
  if(postitAnim){ postitAnim.remove(); postitAnim = null; }
  if(postitOut){ postitOut.remove(); postitOut = null; }
  readBody.style.visibility = '';
}
// ridisegna il #read-body di adesso come catena di fasce incernierate (vedi sopra)
function costruisciFasce(){
  const w = readBody.offsetWidth, h = readBody.offsetHeight;
  if(!w || !h) return null;
  const bandH = h / POSTIT_BANDS;
  // le fasce stanno in #read-panel, il post-it dentro la colonna #read-head: posizione
  // misurata rispetto al pannello (offsetLeft/Top sarebbero relativi alla colonna)
  const rb = readBody.getBoundingClientRect(), rp = readPanel.getBoundingClientRect();
  const wrap = document.createElement('div');
  wrap.style.cssText = `position:absolute;left:${rb.left - rp.left}px;top:${rb.top - rp.top}px;` +
    `width:${w}px;height:${h}px;perspective:900px;pointer-events:none`;
  const joints = [];
  let parent = wrap;
  for(let i = 0; i < POSTIT_BANDS; i++){
    const band = document.createElement('div');
    band.style.cssText = `position:absolute;left:0;top:${i ? bandH : 0}px;width:${w}px;height:${bandH}px;` +
      'transform-style:preserve-3d;transform-origin:top center';
    // ritaglia la sola fascia i del foglio; alta 1px in più, così si sovrappone alla
    // successiva e non restano cuciture sottili tra le fasce quando ruotano
    const clip = document.createElement('div');
    clip.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:calc(100% + 1px);overflow:hidden';
    const copy = readBody.cloneNode(true);
    copy.removeAttribute('id');
    copy.classList.add('postit-copy');
    Object.assign(copy.style, { position:'absolute', left:'0', top: (-i * bandH) + 'px',
      width: w + 'px', maxWidth:'none', margin:'0', filter:'none', visibility:'visible' });
    clip.appendChild(copy);
    band.appendChild(clip);
    parent.appendChild(band);
    joints.push(band);
    parent = band; // la fascia successiva è figlia di questa: gli angoli si sommano
  }
  return { wrap, joints };
}
// da chiamare PRIMA di cambiare il contenuto del pannello: fotografa il post-it attuale
function staccaPostit(){
  const inCorso = postitAnim; // un'entrata a metà: si stacca comunque dal foglio pieno
  if(postitAnim){ postitAnim.remove(); postitAnim = null; }
  if(postitOut){ postitOut.remove(); postitOut = null; }
  if(REDUCED || readBody.style.visibility === 'hidden' && !inCorso) return;
  readBody.style.visibility = '';
  const f = costruisciFasce();
  if(!f) return;
  const { wrap, joints } = f;
  // niente dissolvenza: il foglietto sta fuori da #read-panel (che sfuma con .swapping e,
  // in chiusura, con focusT), nel riquadro che lo contiene. Il pannello copre il riquadro
  // da 0,0 al 100%, quindi le coordinate misurate restano valide; il colore del testo,
  // che prima ereditava dal pannello, va ripreso a mano.
  wrap.classList.add('postit-uscita');
  wrap.style.filter = POSTIT_SHADOW;
  wrap.style.color = getComputedStyle(readPanel).color;
  readPanel.parentNode.appendChild(wrap);
  readBody.style.visibility = 'hidden';
  postitOut = wrap;
  const n = POSTIT_BANDS - 1;
  const totale = (n - 1) * POSTIT_OUT_STAGGER_MS + POSTIT_OUT_MS;
  joints.forEach((band, j) => {
    if(j === 0) return; // bordo adesivo: cede per ultimo, con la salita d'insieme
    band.animate([{ transform: 'rotateX(0deg)' },
                  { transform: `rotateX(${POSTIT_PEEL_DEG * j}deg)` }], // positivo: verso chi guarda
                 { duration: POSTIT_OUT_MS, delay: (n - j) * POSTIT_OUT_STAGGER_MS,
                   easing: POSTIT_OUT_EASE, fill: 'forwards' });
  });
  wrap.animate([{ transform: 'translateY(0)', filter: POSTIT_SHADOW },
                { transform: `translateY(${-POSTIT_LIFT_PX}px)`,
                  filter: 'drop-shadow(4px 14px 10px rgba(64,64,64,.12)) drop-shadow(10px 28px 30px rgba(64,64,64,.06))' }],
               { duration: totale, easing: POSTIT_OUT_EASE, fill: 'forwards' })
    .finished.then(() => { if(postitOut === wrap){ wrap.remove(); postitOut = null; } });
}
function stickPostit(){
  cancelPostit();
  if(REDUCED) return; // resta la sola dissolvenza già esistente
  const f = costruisciFasce();
  if(!f) return;
  const { wrap, joints } = f;
  readPanel.appendChild(wrap);
  readBody.style.visibility = 'hidden';
  postitAnim = wrap;

  wrap.animate([{ opacity: 0, transform: `translateY(${-POSTIT_DROP_PX}px)` },
                { opacity: 1, offset: .25 },
                { opacity: 1, transform: 'translateY(0)' }],
               { duration: POSTIT_MS, easing: POSTIT_EASE, fill: 'backwards' });
  let last = null;
  joints.forEach((band, j) => {
    if(j === 0) return; // bordo adesivo: fermo
    last = band.animate([{ transform: `rotateX(${POSTIT_CURL_DEG * j}deg)` }, // positivo: verso chi guarda
                         { transform: 'rotateX(0deg)' }],
                        { duration: POSTIT_MS, delay: j * POSTIT_STAGGER_MS, easing: POSTIT_EASE, fill: 'backwards' });
  });
  last.finished.then(() => {
    if(postitAnim !== wrap) return; // superata da un ingresso successivo
    wrap.remove(); postitAnim = null;
    readBody.style.visibility = '';
    // appena posato l'ombra "arriva" invece di comparire di colpo
    readBody.animate([{ filter: 'drop-shadow(0 0 0 rgba(64,64,64,0)) drop-shadow(0 0 0 rgba(64,64,64,0))' }, {}],
                     { duration: 220, easing: POSTIT_EASE });
  });
}
function applyTextFade(){ readPanel.style.setProperty('--read-fade', (TEXT_FADE_MS / 1000).toFixed(2) + 's'); }

// --- swap lettura <-> preview -------------------------------------------------
// Sequenziale in due fasi distinte, con durate indipendenti:
//  fase A (SWAP_A_MS): l'immagine in lettura si chiude, si rimpicciolisce e va
//    sull'anello come preview; il bordo del pannello la insegue fino allo slot.
//  fase B (SWAP_B_MS): SOLO dopo che A è finita, la preview selezionata cresce
//    dallo slot fino al pannello e diventa la nuova lettura.
let readSwap = null; // { from, to, outRect, inRect, start }
const SWAP_A_MS = 450; // durata fase A: lettura -> preview
const SWAP_B_MS = 550; // durata fase B: preview -> lettura
const lerpRect = (a, b, t) => ({ x: a.x+(b.x-a.x)*t, y: a.y+(b.y-a.y)*t,
                                 w: a.w+(b.w-a.w)*t, h: a.h+(b.h-a.h)*t });
// rect dello slot i sull'anello del cerchio in focus, com'è ADESSO: segue focusT,
// quindi a focusT=0 è esattamente il projectDot del livello 1.
function focusSlotRect(n, i, now){
  const ring = PROJECT_RING_R + (raggioArco(n) - PROJECT_RING_R) * focusT;
  const p = projectSlotPoints(n, now, ring)[i];
  const dotSize = DOT_SIZE * IMG_BASE / IMG_BASE_DEFAULT;
  const size = dotSize + (thumbSize(n) - dotSize) * focusT;
  const k = size / Math.max(p.im.w, p.im.h);
  const w = p.im.w * k, h = p.im.h * k;
  return { x: p.sx - w/2, y: p.sy - h/2, w, h };
}
// rect DOM (px schermo) -> rect nel viewBox dell'SVG
function rectToVB(r){
  const m = svg.getScreenCTM().inverse();
  const pt = svg.createSVGPoint();
  pt.x = r.left; pt.y = r.top; const p1 = pt.matrixTransform(m);
  pt.x = r.right; pt.y = r.bottom; const p2 = pt.matrixTransform(m);
  return { x: p1.x, y: p1.y, w: p2.x - p1.x, h: p2.y - p1.y };
}
function startSwap(n, i){
  const from = readIdx; // chi era in lettura, prima che setPanel cambi indice
  const outRect = rectToVB(readMedia().getBoundingClientRect()); // immagine in lettura, ora
  staccaPostit(); // prima di setPanel: si stacca il post-it col testo del progetto uscente
  readPanel.classList.add('swapping'); // testo/immagine HTML sfumano via
  setPanel(n, i); // contenuto nuovo già impostato (nascosto) -> layout misurabile
  let inRect = rectToVB(readMedia().getBoundingClientRect());
  if(!(inRect.w > 4 && inRect.h > 4)) inRect = mediaBox(IMG_RATIO[n.images[i]]); // non ancora misurabile: stima dal ratio
  readSwap = { from, to: i, outRect, inRect, start: performance.now() };
  if(REDUCED){ finishSwap(); render(performance.now()); }
}
function finishSwap(){
  readSwap = null;
  mostraLettura(); // contenuto nuovo sfuma in ingresso, post-it nuovo
  eseguiInCoda();
}

// logo clippato a cerchio, sopra il cerchio di About; sfuma durante il restringimento.
const defs = document.createElementNS(svgNS, 'defs');
svg.appendChild(defs);
const logoClip = document.createElementNS(svgNS, 'clipPath');
logoClip.id = 'logoClip';
const logoClipC = document.createElementNS(svgNS, 'circle');
logoClip.appendChild(logoClipC);
defs.appendChild(logoClip);
const logoLayer = mkLayer();
// nessun disco liscio: lo sfondo del logo È il cerchio boil di About (colorato DISC_FILL),
// così il giallo è animato/disegnato a mano e arriva al bordo esterno. Il logo (png a
// sfondo trasparente) ci sta sopra clippato.
const logoImg = document.createElementNS(svgNS, 'image');
logoImg.setAttribute('href', LOGO_FRAMES[0]);
logoImg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
logoImg.setAttribute('clip-path', 'url(#logoClip)');
logoLayer.appendChild(logoImg);
// il bordo del nodo-logo non è un path rough: è lo scarabocchio vivo (sketch p5 in
// fondo al file) disegnato però in questa polyline SVG, non su un canvas sopra lo
// stage: su canvas coprirebbe le immagini (projectDot / lettura) al livello 2.

const labelLayer = mkLayer();
const scribbleLayer = mkLayer();
const scribbleEl = document.createElementNS(svgNS, 'polyline');
scribbleEl.setAttribute('fill', 'none');
scribbleEl.setAttribute('stroke', '#404040');
scribbleEl.setAttribute('stroke-width', '3.5');
scribbleEl.setAttribute('stroke-linejoin', 'round');
scribbleEl.setAttribute('stroke-linecap', 'round');
scribbleLayer.appendChild(scribbleEl);
// le immagini (projectDot / projectThumb / immagine in lettura) devono stare sopra
// logo di hubNode, cerchi ed etichette, e a colori pieni: projectLayer passa nello SVG
// #stage-foto, sovrapposto a #stage con lo stesso viewBox ma senza multiply.
document.getElementById('stage-foto').appendChild(projectLayer);

// font delle etichette: "Myfont" (ex "My Write") è il default confermato (§7.3.1 della spec),
// non c'è più un selettore: un solo font, una sola taglia.
const LABEL_FONT = 'Myfont';
const LABEL_FONT_SIZE = 20;
const READ_TITLE_FONT_SIZE = 42; // scollegato da LABEL_FONT_SIZE: taratura a occhio separata
const textMs = 1000 / 15; // fps del jitter delle etichette
let lastText = 0;
let labelSize = LABEL_FONT_SIZE; // corpo base delle etichette (drawBoil lo scala sui satelliti)

NODES.forEach(n => {
  const t = document.createElementNS(svgNS, 'text');
  t.setAttribute('x', n.x); t.setAttribute('y', n.y + 6);
  t.setAttribute('text-anchor', 'middle');
  t.textContent = n.name;
  labelLayer.appendChild(t);
  n.labelEl = t;
});
function applyFont(){
  NODES.forEach(n => { n.labelEl.style.font = `600 ${LABEL_FONT_SIZE}px "${LABEL_FONT}", cursive`; });
  readTitle.style.font = `700 ${READ_TITLE_FONT_SIZE}px "${LABEL_FONT}", cursive`;
}
applyFont();

function jitterLabels(){
  const k = 0.15; // intensità del jitter (15%)
  NODES.forEach(n => {
    const rot = Array.from(n.name, () => ((Math.random() * 2 - 1) * 8 * k).toFixed(1)).join(' ');
    n.labelEl.setAttribute('rotate', rot);
    const dx = (Math.random() * 2 - 1) * 2 * k;
    const dy = (Math.random() * 2 - 1) * 2 * k;
    const tilt = (Math.random() * 2 - 1) * 2.5 * k;
    // i valori casuali cambiano a 15 fps; il transform lo ricalcola render() a ogni
    // fotogramma, così il centro di rotazione segue il nodo che si muove
    n.jit = { dx: dx.toFixed(1), dy: dy.toFixed(1), tilt: tilt.toFixed(1) };
    applyJitter(n);
  });
}
function applyJitter(n){
  const j = n.jit;
  if(j) n.labelEl.setAttribute('transform', `translate(${j.dx} ${j.dy}) rotate(${j.tilt} ${n.x} ${n.y})`);
}

function projectSlotAngle(n, s, now){
  // al livello 1 anche il ritratto di About orbita come i projectDot delle categorie;
  // in focus finisce comunque in lettura (è la sua unica immagine)
  const spin = REDUCED ? 0 : (now / 1000) * ORBIT_SPEED;
  const orbitA = s.baseA + spin;
  if(n !== focusNode) return orbitA;
  // al livello 2 le thumb scivolano dall'orbita del livello 1 al loro posto sull'anello
  // condiviso con About (con focusT), poi girano con lui
  return mescolaAngolo(orbitA, angoloThumb(n, n.projectSlots.indexOf(s), now), focusT);
}
function projectSlotPoints(n, now, ring = PROJECT_RING_R){
  return n.projectSlots.map(s => {
    const a = projectSlotAngle(n, s, now);
    const dx = Math.cos(a), dy = Math.sin(a);
    return { ...s, dx, dy, sx: n.x + ring * dx, sy: n.y + ring * dy };
  });
}

function drawBoil(now){
  boilLayer.replaceChildren();
  // timeline sequenziale dello swap (vedi commento su startSwap)
  let sw = null;
  if(readSwap){
    const el = now - readSwap.start;
    const phaseA = el < SWAP_A_MS;
    sw = { phaseA,
           tA: easeOutCubic(clamp(el / SWAP_A_MS, 0, 1)),
           tB: easeOutCubic(clamp((el - SWAP_A_MS) / SWAP_B_MS, 0, 1)),
           activeIdx: phaseA ? readSwap.from : readSwap.to };
  }
  // ingresso al livello 2: solo la fase A, lineare (dot -> posto nel pannello).
  // La cornice rough sta SEMPRE attorno all'immagine, non si allarga al pannello.
  let ir = null;
  if(intro && intro.out){
    // chiusura: immagine e cornice tornano al projectDot (rect vivo: a focusT=0
    // coincide col puntino sull'anello del livello 1).
    const el = now - intro.start;
    const tA = clamp(el / INTRO_A_MS, 0, 1);
    const img = lerpRect(intro.rect1, focusSlotRect(focusNode, readIdx, now), tA);
    ir = { img, border: img };
  } else if(intro){
    const el = now - intro.start;
    const tA = clamp(el / INTRO_A_MS, 0, 1);
    const img = lerpRect(intro.rect0, intro.rect1, tA);
    ir = { img, border: img };
  }
  // raggio dell'anello preview in focus: distanza-gap oltre il bordo del cerchio
  const focusRingTarget = focusNode ? raggioArco(focusNode) : 0;
  // il cerchio in focus va disegnato per primo: hubNode e i suoi semi gli orbitano
  // addosso e finirebbero sotto al riempimento
  const drawOrder = focusNode ? [focusNode, ...NODES.filter(n => n !== focusNode)] : NODES;
  drawOrder.forEach((n) => {
    const vr = R * n.scale;
    if(vr < 0.5){ n.labelEl.style.opacity = 0; return; }
    const state = nodeState(n);
    // satelliti orbitanti: dot arancioni solo su About; sui tre cerchi le
    // mini-preview delle immagini con cornice rough leggera (come in selezione).
    // In focus: le preview di F si allargano sull'anello (PROJECT_RING_R -> ORBIT_R,
    // THUMB_SIZE -> dimensione piena) con tratteggiata. Gli altri cerchi non
    // sfumano: rimpiccioliscono tenendo colore e identità (iniziale / logo).
    const isSat = focusNode && n !== focusNode && focusT > 0.5; // rimpicciolito a satellite
    const isSeed = focusNode && n !== focusNode && n !== hubNode; // tornato seme di hubNode
    const isFocus = n === focusNode;
    // niente preview sui cerchi rimpiccioliti né sul logo del livello 0; al livello 1
    // anche About ha il suo projectDot (il ritratto) in orbita come le categorie
    const showProjects = (n !== hubNode || level !== 0) && vr >= R*0.5;
    n.projectEls.forEach(el => { el.style.display = showProjects ? '' : 'none'; });
    if(showProjects){
      const op = clamp(n.morphT, 0, 1);
      const ring = isFocus ? PROJECT_RING_R + (focusRingTarget - PROJECT_RING_R) * focusT : PROJECT_RING_R;
      projectSlotPoints(n, now, ring).forEach((p, i) => {
        const el0 = n.projectEls[i];
        // ingresso: l'immagine in lettura non sta sull'anello, vola verso il pannello
        // (la cornice la disegna il bordo del pannello, che segue lo stesso rect)
        if(ir && isFocus && i === readIdx){
          if(el0.nextSibling) projectLayer.appendChild(el0); // sopra gli altri projectDot
          el0.style.display = '';
          el0.style.opacity = 1;
          el0.style.pointerEvents = 'none';
          el0.setAttribute('x', ir.img.x); el0.setAttribute('y', ir.img.y);
          el0.setAttribute('width', ir.img.w); el0.setAttribute('height', ir.img.h);
          return;
        }
        // solo l'elemento attivo dello swap è gestito a mano; l'altro resta preview
        if(sw && isFocus && i === sw.activeIdx){
          if(el0.nextSibling) projectLayer.appendChild(el0); // sopra gli altri projectDot
          const im = p.im, k = thumbSize(n) / Math.max(im.w, im.h);
          const pw = im.w*k, ph = im.h*k;
          const slot = { x: p.sx - pw/2, y: p.sy - ph/2, w: pw, h: ph }; // slot vivo sull'anello
          // A: lettura -> preview (outRect->slot); B: preview -> lettura (slot->inRect)
          const rect = sw.phaseA ? lerpRect(readSwap.outRect, slot, sw.tA)
                                 : lerpRect(slot, readSwap.inRect, sw.tB);
          el0.style.display = '';
          el0.style.opacity = 1;
          el0.style.pointerEvents = 'none';
          el0.setAttribute('x', rect.x); el0.setAttribute('y', rect.y);
          el0.setAttribute('width', rect.w); el0.setAttribute('height', rect.h);
          // la cornice la disegna il bordo del pannello, che insegue lo stesso slot
          return;
        }
        // la preview in lettura (o quella attiva nello swap) non sta sull'anello
        // a chiusura finita l'immagine è di nuovo un projectDot: torna sull'anello
        const hiddenIdx = sw && isFocus ? sw.activeIdx
                                        : (intro || focusDir === 1 ? readIdx : -1);
        if(isFocus && i === hiddenIdx){ el0.style.display = 'none'; return; }
        const im = p.im;
        const full = Math.max(im.w, im.h);
        const dotSize = DOT_SIZE * IMG_BASE / IMG_BASE_DEFAULT;
        const size = isFocus ? dotSize + (thumbSize(n) - dotSize) * focusT : dotSize;
        const k = size / full;
        const pw = im.w * k, ph = im.h * k;
        // tratteggiata dal bordo di F al bordo interno dell'immagine (solo livello 2)
        if(isFocus && focusT > 0.02){
          const off = (Math.abs(p.dx)*pw + Math.abs(p.dy)*ph) / 2;
          const ln = rc.line(n.x + vr*p.dx, n.y + vr*p.dy, p.sx - p.dx*off, p.sy - p.dy*off, {
            stroke:'#404040', strokeWidth:2.5, roughness:2.2, bowing:2.5,
            seed: boilSeed + n.seedBase + i*29 + 5, disableMultiStroke: true
          });
          getPaths(ln).forEach(pp => { pp.style.strokeDasharray = '9 7'; pp.style.opacity = focusT; });
          boilLayer.appendChild(ln);
        }
        const el = n.projectEls[i];
        el.setAttribute('x', p.sx - pw/2); el.setAttribute('y', p.sy - ph/2);
        el.setAttribute('width', pw); el.setAttribute('height', ph);
        el.style.opacity = op;
        // in focus le preview orbitanti sono cliccabili appena riconoscibili; un clic
        // durante l'ingresso finisce in coda (chiediSwap)
        const cliccabile = isFocus && focusDir === 1 && focusT > 0.3;
        el.style.pointerEvents = cliccabile ? 'all' : 'none';
        // col Tab si raggiungono solo le thumb cliccabili e non già in lettura
        const tab = cliccabile && i !== readIdx ? '0' : '-1';
        if(el.getAttribute('tabindex') !== tab){
          el.setAttribute('tabindex', tab);
          if(tab === '0' && rifocalizza){ rifocalizza = false; el.focus(); }
        }
        el.style.cursor = 'pointer';
        const frame = rc.rectangle(p.sx - pw/2, p.sy - ph/2, pw, ph, {
          stroke:'#404040', strokeWidth:1.5, roughness:1.6, bowing:1.5,
          seed: boilSeed + n.seedBase + i*13, disableMultiStroke: true
        });
        getPaths(frame).forEach(pp => pp.style.opacity = op);
        boilLayer.appendChild(frame);
      });
    }
    // About: sfondo giallo (DISC_FILL) mentre il logo è visibile, poi vira al viola idle.
    // Finché il bordo di hubNode è il tratto vivo p5 (livello 0 e passata di chiusura
    // in corso) il boil rough del bordo è spento: resta solo sul riempimento. Chiusa
    // la passata (scribbleClosed) il bordo passa al cerchio rough, come i categoryNode.
    const fill = n === hubNode ? hexLerp(COLORS[state], DISC_FILL, logoOpacity) : COLORS[state];
    const stroke = (n === hubNode && logoOpacity > 0.01 && !scribbleClosed) ? 'none' : '#404040';
    // curveFitting 0.99 (default 0.95): con roughness 2.2 rough.js può variare ciascun
    // raggio dell'ellisse fino a ~±11% e il cerchio diventava ovale a ogni scatto; così
    // resta entro ~±3%. Il tremolio del tratto (roughness) non cambia.
    const circleEl = rc.circle(n.x, n.y, vr*2, {
      fill, fillStyle:'solid', stroke, strokeWidth:2.5,
      roughness:2.2, bowing:3, curveFitting:0.99, seed: boilSeed + n.seedBase
    });
    boilLayer.appendChild(circleEl);
    n.labelEl.style.fill = state === 'idle' ? '#ffffff' : '#1a1a1a';
    // da satellite l'etichetta si riduce all'iniziale della categoria e rimpicciolisce
    // col cerchio (About non ha etichetta: al suo posto resta il logo)
    n.labelEl.textContent = isSat ? n.name[0] : n.name;
    n.labelEl.style.fontSize = Math.round(labelSize * Math.min(1, n.scale * 1.6)) + 'px';
    // i semi non hanno etichetta (come al livello 0): svanisce mentre rimpicciolisce
    const txtOp = n === hubNode ? aboutLabelOpacity
                                : clamp(n.morphT, 0, 1) * (isSeed ? 1 - focusT : 1);
    n.labelEl.style.opacity = txtOp;
    // icona +/− in alto a destra dentro il cerchio (non su About, non sui satelliti:
    // non ci starebbe). In hover lampeggia alternando due colori.
    if(txtOp > 0.02 && level !== 0 && n !== hubNode && !isSat){
      const s = vr * 0.16, ix = n.x + vr * 0.48, iy = n.y - vr * 0.48;
      const segs = [[ix - s, iy, ix + s, iy]];
      if(!nodeOpen(n)) segs.push([ix, iy - s, ix, iy + s]);
      const blinkOn = state === 'hover' && !REDUCED && Math.floor(now / BLINK_MS) % 2 === 1;
      const col = blinkOn ? ICON_BLINK : (state === 'idle' ? '#ffffff' : '#1a1a1a');
      segs.forEach(([x1, y1, x2, y2], k) => {
        const ic = rc.line(x1, y1, x2, y2, {
          stroke: col, strokeWidth: 2.5,
          roughness: 1.8, bowing: 1.5, seed: boilSeed + n.seedBase + 91 + k*7, disableMultiStroke: true
        });
        getPaths(ic).forEach(pp => pp.style.opacity = txtOp);
        boilLayer.appendChild(ic);
      });
    }
  });

  // cornice rough dell'IMMAGINE in lettura (il pannello non ha bordo). Ingresso e
  // chiusura: segue l'immagine che vola (ir). Swap: insegue l'elemento attivo tra
  // lettura e anello. Lettura ferma: agganciata al rect reale di readImg, così
  // segue anche lo scroll del pannello. Disegnata un filo più larga dell'immagine
  // per restare visibile nel margine trasparente (l'SVG sta sotto al pannello).
  if(focusNode && (intro || (focusDir === 1 && focusT > 0.02))){
    let rect = null, seedIdx = readIdx, contentTarget = null;
    if(ir){ rect = ir.border; contentTarget = ir.img; }
    else if(sw){
      const ringF = PROJECT_RING_R + (focusRingTarget - PROJECT_RING_R) * focusT;
      const pp = projectSlotPoints(focusNode, now, ringF)[sw.activeIdx];
      const im = pp.im, k = thumbSize(focusNode) / Math.max(im.w, im.h);
      const pw = im.w*k, ph = im.h*k;
      const slot = { x: pp.sx - pw/2, y: pp.sy - ph/2, w: pw, h: ph };
      // l'immagine attiva segue outRect->slot (A) e slot->inRect (B); la cornice
      // e la tratteggiata restano incollate a lei
      contentTarget = sw.phaseA ? lerpRect(readSwap.outRect, slot, sw.tA)
                                : lerpRect(slot, readSwap.inRect, sw.tB);
      rect = contentTarget;
      seedIdx = sw.activeIdx;
    } else {
      const r = readMedia().getBoundingClientRect(); // lettura ferma: rect vivo dell'immagine
      if(r.width > 4 && r.height > 4){ rect = rectToVB(r); contentTarget = rect; }
    }
    if(rect){
      const PAD = 8; // la cornice ring­a l'immagine restando nel margine trasparente
      const br = { x: rect.x - PAD, y: rect.y - PAD, w: rect.w + 2*PAD, h: rect.h + 2*PAD };
      const border = rc.rectangle(br.x, br.y, br.w, br.h, {
        stroke:'#404040', strokeWidth:1.5, roughness:1.6, bowing:1.5,
        seed: boilSeed + focusNode.seedBase + seedIdx*13, disableMultiStroke: true
      });
      // durante l'ingresso la cornice è già piena: è la stessa del dot, non deve sfumare
      getPaths(border).forEach(pp => pp.style.opacity = intro ? 1 : focusT);
      boilLayer.appendChild(border);
    }

    // tratteggiata dal bordo di F all'immagine in lettura. Durante lo swap insegue
    // l'elemento attivo (uscente che si chiude / entrante che cresce); senza
    // contenuto (immagine non ancora misurabile) punta al lato sinistro del pannello.
    const F = focusNode, vrF = R * F.scale;
    let px, py;
    if(contentTarget){
      const cx = contentTarget.x + contentTarget.w/2, cy = contentTarget.y + contentTarget.h/2;
      const ex = cx - F.x, ey = cy - F.y, ed = Math.hypot(ex, ey) || 1;
      px = cx - (ex/ed) * contentTarget.w/2; // punto sul bordo del contenuto verso F
      py = cy - (ey/ed) * contentTarget.h/2;
    } else {
      px = PANEL.x; py = PANEL.y + PANEL.h/2;
    }
    const dxp = px - F.x, dyp = py - F.y, dp = Math.hypot(dxp, dyp) || 1;
    const ln = rc.line(F.x + vrF*dxp/dp, F.y + vrF*dyp/dp, px, py, {
      stroke:'#404040', strokeWidth:2.5, roughness:2.2, bowing:2.5,
      seed: boilSeed + F.seedBase + 71, disableMultiStroke: true
    });
    getPaths(ln).forEach(pp => { pp.style.strokeDasharray = '9 7'; pp.style.opacity = focusT; });
    boilLayer.appendChild(ln);
  }
}

function updateL1Links(now){
  l1LinkLayer.replaceChildren();
  // le tratteggiate About <-> categorie restano anche in focus: la struttura del
  // grafo non si perde, si rimpicciolisce e ruota insieme ai satelliti
  const a = hubNode;
  const aR = R * a.scale;
  categoryNodes.forEach((b, idx) => {
    if(b.morphT < 0.03) return; // niente tratteggiate al livello 0: compaiono col morph
    const bR = R * b.scale;
    const ux = (b.x - a.x), uy = (b.y - a.y);
    const len = Math.hypot(ux, uy) || 1;
    const nx = ux / len, ny = uy / len;
    const ax = a.x + aR * nx,  ay = a.y + aR * ny;
    const bx = b.x - bR * nx,  by = b.y - bR * ny;
    const el = rc.line(ax, ay, bx, by, {
      stroke:'#404040', strokeWidth:2.5, roughness:2.2, bowing:2.5,
      seed: boilSeed + idx*131 + 17, disableMultiStroke: true
    });
    // il categoryLink verso i semi sparisce (al livello 0 i semi non ne hanno);
    // resta solo quello tra hubNode e il cerchio in focus. Quando è About stesso
    // il focusNode, le tre categorie orbitano da satelliti ma mantengono ognuna
    // la propria categoryLink (nessuna "sparisce" come nel caso di un focus categoria)
    const fade = focusNode && focusNode !== hubNode && b !== focusNode;
    const op = clamp(b.morphT, 0, 1) * (fade ? 1 - focusT : 1);
    getPaths(el).forEach(pp => { pp.style.strokeDasharray = '9 7'; pp.style.opacity = op; });
    l1LinkLayer.appendChild(el);
  });
}

function updateLogo(now){
  const vr = R * hubNode.scale;
  const cr = vr * 0.92;             // footprint del logo entro il disco (piccolo margine dal bordo boil)
  const lr = cr / Math.SQRT2;       // il png è quadrato: inscritto nel cerchio di clip -> nessun angolo tagliato
  logoClipC.setAttribute('cx', hubNode.x); logoClipC.setAttribute('cy', hubNode.y); logoClipC.setAttribute('r', cr);
  logoImg.setAttribute('x', hubNode.x - lr); logoImg.setAttribute('y', hubNode.y - lr);
  logoImg.setAttribute('width', lr*2); logoImg.setAttribute('height', lr*2);
  logoLayer.style.opacity = logoOpacity;
  logoLayer.style.display = logoOpacity <= 0.01 ? 'none' : '';
}

function render(now){
  NODES.forEach(n => {
    n.labelEl.setAttribute('x', n.x);
    n.labelEl.setAttribute('y', n.y + 6);
    applyJitter(n);
    n.hitEl.setAttribute('cx', n.x);
    n.hitEl.setAttribute('cy', n.y);
    let hr;
    if(level === 0) hr = n === hubNode ? R * hubNode.scale + 8 : 0;
    else if(focusNode) hr = n === focusNode ? R * n.scale + 8 : 0; // in focus si clicca solo F
    else hr = R + 8;
    n.hitEl.setAttribute('r', hr);
  });
  drawBoil(now);
  updateL1Links(now);
  updateLogo(now);
  // pannello di lettura: entra/esce col focus
  readPanel.style.opacity = focusT;
  readPanel.style.display = focusNode && focusT > 0.02 ? '' : 'none';
  // PROVA video: il loop gira solo mentre la lettura è a video; con "riduci movimento"
  // non parte mai e resta la copertina
  const videoVisibile = readPanel.style.display !== 'none' && readVideo.style.display !== 'none';
  if(videoVisibile && readVideo.paused && !REDUCED) readVideo.play().catch(() => {});
  else if(!videoVisibile && !readVideo.paused) readVideo.pause();
}

function frame(now){
  updateLevel0(now);
  physics(now);
  updateFocus(now);
  if(intro && !intro.out && now - intro.start >= INTRO_A_MS) finishIntro(); // fase A finita -> dissolvenza testo
  if(readSwap && now - readSwap.start >= SWAP_A_MS + SWAP_B_MS) finishSwap();
  // la FORMA del tratto a mano cambia a 14 fps (boilSeed); le POSIZIONI si
  // aggiornano a ogni fotogramma: stesso seed = stesso tratto, solo spostato,
  // quindi il tremolio resta quello voluto e i movimenti sono fluidi
  if(now - lastDraw >= ms){ boilTick++; boilSeed = seedSparso(boilTick); lastDraw = now; }
  if(now - lastText >= textMs){ jitterLabels(); lastText = now; }
  render(now);
  // playback gif ricronometrato: avanza il frame solo mentre il logo è visibile
  if(logoOpacity > 0.01 && now - lastGif >= LOGO_FRAME_MS / gifSpeed){
    gifIdx = (gifIdx + 1) % LOGO_FRAMES.length;
    logoImg.setAttribute('href', LOGO_FRAMES[gifIdx]);
    lastGif = now;
  }
  requestAnimationFrame(frame);
}

const hitLayer = document.createElementNS(svgNS, 'g');
NODES.forEach(n => {
  const hit = document.createElementNS(svgNS, 'circle');
  hit.setAttribute('cx', n.x); hit.setAttribute('cy', n.y); hit.setAttribute('r', R + 8);
  hit.setAttribute('fill', 'transparent');
  hit.setAttribute('style', `cursor:${n === hubNode ? 'pointer' : 'default'};pointer-events:all;touch-action:none`);
  hit.addEventListener('pointerenter', e => {
    if(level !== 1) return;
    if(e.pointerType === 'mouse' || e.pointerType === 'pen'){ n.hovering = true; sync(n); }
  });
  hit.addEventListener('pointerleave', e => {
    if(e.pointerType === 'mouse' || e.pointerType === 'pen'){ n.hovering = false; sync(n); }
  });
  hit.addEventListener('pointerdown', e => {
    if(level !== 1) return; // al livello 0: nessun drag, solo il click d'ingresso
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    const p = toSvg(e);
    dragNode = n;
    dragInfo = { offX: n.x - p.x, offY: n.y - p.y, sx: p.x, sy: p.y, curX: n.x, curY: n.y, moved: false };
    e.preventDefault();
  });
  hit.addEventListener('click', () => {
    if(level === 0){ if(n === hubNode) enterLevel1(); return; }
    if(justDragged && performance.now() - justDragged < 250) return;
    if(level === 2){ if(n === focusNode) chiediChiusura(); return; }
    enterLevel2(n); // qualunque cerchio, About incluso: si entra nel livello lettura
  });
  // PROVA accessibilità: il cerchio è un pulsante anche da tastiera. Invio/Spazio fanno
  // quello che fa il clic; al livello 1 il focus accende l'hover come il mouse.
  hit.setAttribute('role', 'button');
  hit.addEventListener('keydown', e => {
    if(e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault(); // Spazio non deve scorrere la pagina
    hit.dispatchEvent(new MouseEvent('click'));
  });
  hit.addEventListener('focus', () => { if(level === 1){ n.hovering = true; sync(n); } });
  hit.addEventListener('blur', () => { n.hovering = false; sync(n); });
  hitLayer.appendChild(hit);
  n.hitEl = hit;
});
svg.appendChild(hitLayer);

// PROVA accessibilità: quali cerchi si raggiungono col Tab e cosa annunciano, per livello.
// Livello 0: solo il logo. Livello 1: tutti. Livello 2: solo il cerchio in focus, che chiude.
function aggiornaTastiera(){
  NODES.forEach(n => {
    const attivo = level === 1 || (level === 0 && n === hubNode) || (level === 2 && n === focusNode);
    n.hitEl.setAttribute('tabindex', attivo ? '0' : '-1');
    n.hitEl.setAttribute('aria-hidden', attivo ? 'false' : 'true');
    n.hitEl.setAttribute('aria-label',
      level === 0 ? 'Entra in Juga Space' :
      level === 2 ? `Chiudi ${n.name} e torna alla mappa` : `Apri ${n.name}`);
  });
}
aggiornaTastiera();
// Esc chiude la lettura, come il clic sul cerchio in focus
window.addEventListener('keydown', e => {
  if(e.key === 'Escape' && level === 2) chiediChiusura();
});

function enterLevel1(){
  if(level !== 0) return;
  level = 1;
  aggiornaTastiera();
  NODES.forEach(n => n.hitEl.style.cursor = 'grab');
  // punto di partenza del morph in coordinate polari attorno ad About: lo spin
  // dell'anello è arbitrario al click, e un lerp rettilineo verso l'ancora può
  // attraversare il logo (mini "inghiottito" e riemerso dal centro). In polare
  // il raggio cresce sempre -> il percorso non entra mai nel logo.
  categoryNodes.forEach(o => {
    o.ma0 = Math.atan2(o.y - hubNode.y, o.x - hubNode.x);
    o.mr0 = Math.hypot(o.x - hubNode.x, o.y - hubNode.y);
  });
  growStart = performance.now();
  scribbleClose(); // il tratto vivo del bordo fa un'unica passata, chiude il cerchio, poi subentra il boil rough
  if(REDUCED){
    growStart -= GROW_MS + 100; // salto allo stato finale
    updateLevel0(performance.now());
    render(performance.now());
    scribbleRedraw(); // con noLoop il canvas non si pulisce da solo
  }
}

function enterLevel2(n){
  level = 2;
  pending = null;
  focusNode = n; focusDir = 1; focusStart = performance.now();
  aggiornaTastiera();
  rifocalizza = false; // uno scambio da tastiera rimasto a metà non sposta il focus qui
  // rect di partenza: il projectDot in lettura dov'è adesso, sull'anello del livello 1
  const p0 = projectSlotPoints(n, performance.now())[0];
  const dotSize = DOT_SIZE * IMG_BASE / IMG_BASE_DEFAULT;
  const k0 = dotSize / Math.max(p0.im.w, p0.im.h);
  const w0 = p0.im.w * k0, h0 = p0.im.h * k0;
  setPanel(n, 0); // all'ingresso la prima immagine è in lettura
  readPanel.classList.add('swapping'); // testo nascosto fino alla fase B
  readPanel.style.display = ''; // serve visibile per misurare il rect d'arrivo
  const rect1 = rectToVB(readMedia().getBoundingClientRect());
  intro = { start: performance.now(),
            rect0: { x: p0.sx - w0/2, y: p0.sy - h0/2, w: w0, h: h0 },
            rect1 };
  // i projectDot restano equispaziati attorno al cerchio come al livello 1: il posto per
  // About sull'anello lo fa angoloThumb (k thumb + About su k+1 posti). Prima qui si
  // riscrivevano gli angoli base su k+1 posti, e tornati al livello 1 i dot restavano
  // sbilanciati, con un buco dove al livello 2 stava About.
  NODES.forEach(o => { o.pinned = true; o.hovering = false; o.vx = 0; o.vy = 0; });
  NODES.forEach(o => o.hitEl.style.cursor = (o === n ? 'pointer' : 'default'));
  if(REDUCED){
    focusStart -= GROW_MS + 100; // salto allo stato finale
    finishIntro();               // niente viaggio/apertura: pannello già formato
    updateFocus(performance.now());
    render(performance.now());
  }
}
// click su F durante il focus: inverte la direzione dello zoom PARTENDO dalla
// grandezza corrente. Si retrodata focusStart con l'inversa dell'easing
// (g = 1 - cbrt(1 - t)) così il nuovo verso riparte esattamente da focusT,
// anche a metà animazione — niente riavvii da capo.
function reverseFocus(){
  focusDir = -focusDir;
  const target = focusDir === 1 ? focusT : 1 - focusT; // valore che easeOutCubic(g) deve avere ora
  const g = 1 - Math.cbrt(1 - clamp(target, 0, 1));
  focusStart = performance.now() - g * GROW_MS;
  pending = null; // cambio di direzione: la coda non vale più
  if(intro) finishIntro(); // eventuale rientro a metà: si riparte dallo stato pieno
  if(focusDir === -1){
    // chiusura: il pannello si richiude sull'immagine, che torna projectDot
    staccaPostit(); // il post-it si stacca (anche se si stava ancora incollando)
    // PROVA accessibilità: se il focus era su una thumb o nel post-it, che stanno per
    // sparire, torna sul cerchio che si chiude (resta raggiungibile al livello 1)
    const att = document.activeElement;
    if(att && (projectLayer.contains(att) || readPanel.contains(att))) focusNode.hitEl.focus();
    rifocalizza = false;
    readPanel.classList.add('swapping'); // titolo e testo escono subito
    intro = { start: performance.now(), rect1: rectToVB(readMedia().getBoundingClientRect()), out: true };
  } else {
    mostraLettura(); // riapertura a metà chiusura: testo e post-it tornano
  }
  if(REDUCED){
    focusStart -= GROW_MS + 100; // salto allo stato finale della nuova direzione
    if(intro) finishIntro();
    updateFocus(performance.now());
    render(performance.now());
  }
}

function toSvg(e){
  const pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  const p = pt.matrixTransform(svg.getScreenCTM().inverse());
  return { x: p.x, y: p.y };
}
window.addEventListener('pointermove', e => {
  if(!dragNode) return;
  const p = toSvg(e);
  dragInfo.curX = p.x + dragInfo.offX;
  dragInfo.curY = p.y + dragInfo.offY;
  if(Math.hypot(p.x - dragInfo.sx, p.y - dragInfo.sy) > 6) dragInfo.moved = true;
});
window.addEventListener('pointerup', () => {
  if(!dragNode) return;
  if(dragInfo.moved) justDragged = performance.now();
  dragNode = null; dragInfo = null;
});

function sync(n){
  if(REDUCED) render(performance.now());
}

// --- bordo scarabocchio p5.js -------------------------------------------------
// p5 fa solo da loop e da generatore di punti: il tratto viene scritto nella
// polyline `scribbleEl` dentro l'SVG (coordinate = viewBox, zero conversioni), in
// un layer sotto le immagini. Una penna avanza attorno al nodo-logo: ogni frame aggiunge punti in unit-space
// al buffer; i punti più vecchi di VIS_LOOPS giri muoiono nell'ordine di nascita
// (taglio per angolo, indipendente dal framerate). La linea nasce da un punto
// unico, cresce, e da lì gira all'infinito con la coda che si cancella. Al click
// (scribbleClose) la penna fa un'ultima passata di 2π con lo stesso easing del
// morph, la matassa si assottiglia a un solo cerchio, poi il tratto svanisce e il
// bordo passa al cerchio rough (scribbleClosed -> drawBoil), come i categoryNode.
const PEN_SPEED = 3.5;   // rad/s (~un giro in 1.8s, ritmo di line_draw.mp4)
const VIS_LOOPS = 4.5;   // giri visibili
const STEP_A = 0.06;     // passo angolare tra punti consecutivi
const CLOSE_FADE_MS = 200; // dissolvenza del tratto p5 mentre subentra il cerchio rough
let scribbleReset = () => {}, scribbleRedraw = () => {}, scribbleClose = () => {};

new p5(p => {
  let head, startA, ph, pts;
  // passata di chiusura: 2π dalla punta attuale in GROW_MS, poi dissolvenza
  let closing = false, closed = false, closeStartA = 0, closeStart = 0, closeFadeStart = 0;

  function unitPoint(a){
    const grow = 0.90 + 0.10 * Math.min((a - startA) / (2*Math.PI), 1); // 1° giro più stretto
    // frequenze non intere: il wobble non si ripete mai uguale al giro dopo
    const r = grow + 0.035*Math.sin(1.7*a + ph[0]) + 0.018*Math.sin(4.3*a + ph[1]);
    return { a, x: 0.05*Math.sin(0.9*a + ph[2]) + Math.cos(a)*r,
                y: 0.05*Math.sin(1.3*a + ph[3]) + Math.sin(a)*r*1.04 };
  }

  function reset(){
    startA = head = Math.random() * 2 * Math.PI;
    ph = [Math.random()*6.28, Math.random()*6.28, Math.random()*6.28, Math.random()*6.28];
    pts = [];
    closing = closed = false;
    scribbleClosed = false;
    if(REDUCED){ // statico: i giri già disegnati, nessun loop
      for(let a = startA; a <= startA + VIS_LOOPS*2*Math.PI; a += STEP_A) pts.push(unitPoint(a));
      p.redraw();
    }
  }

  p.setup = () => {
    // p5 serve solo come loop: il tratto finisce nella polyline SVG (scribbleEl),
    // il canvas resta nascosto e fuori dallo stage
    p.createCanvas(1, 1).elt.style.display = 'none';
    reset();
    if(REDUCED) p.noLoop();
    scribbleReset = reset;
    scribbleRedraw = () => p.redraw();
    scribbleClose = () => {
      if(closing || closed) return;
      if(REDUCED){ // niente passata: stato finale subito, il bordo è già il cerchio rough
        closed = true; scribbleClosed = true;
        pts.length = 0; scribbleEl.setAttribute('points', '');
        p.redraw();
        return;
      }
      closing = true;
      closeStartA = pts.length ? pts[pts.length-1].a : head;
      closeStart = performance.now();
    };
  };

  p.draw = () => {
    if(logoOpacity <= 0.01){
      if(pts.length) pts.length = 0;
      scribbleEl.setAttribute('points', '');
      return;
    }
    const vr = R * hubNode.scale;

    // passata chiusa: breve dissolvenza mentre drawBoil disegna il cerchio rough sotto
    if(closed){
      const f = Math.min((performance.now() - closeFadeStart) / CLOSE_FADE_MS, 1);
      if(f >= 1){
        if(pts.length){ pts.length = 0; scribbleEl.setAttribute('points', ''); }
        return;
      }
      scribbleEl.setAttribute('points',
        pts.map(q => `${hubNode.x + q.x*vr},${hubNode.y + q.y*vr}`).join(' '));
      scribbleEl.style.opacity = logoOpacity * (1 - f);
      return;
    }

    if(!REDUCED){
      if(closing){
        // un'unica passata di 2π dalla punta attuale, stesso easing del morph
        const g = Math.min((performance.now() - closeStart) / GROW_MS, 1);
        const target = closeStartA + 2*Math.PI * easeOutCubic(g);
        while((pts.length ? pts[pts.length-1].a : -Infinity) < target)
          pts.push(unitPoint(pts.length ? pts[pts.length-1].a + STEP_A : startA));
        // la finestra visibile scende da VIS_LOOPS giri a uno solo: la matassa si
        // assottiglia al cerchio pulito nell'istante in cui la passata finisce
        const cullWin = 2*Math.PI * (1 + (VIS_LOOPS - 1) * (1 - easeOutCubic(g)));
        while(pts.length && pts[0].a < target - cullWin) pts.shift();
        if(g >= 1){ closing = false; closed = true; closeFadeStart = performance.now(); scribbleClosed = true; }
      } else {
        head += PEN_SPEED * Math.min(p.deltaTime, 100) / 1000; // cap: niente balzi al rientro dal tab
        while((pts.length ? pts[pts.length-1].a : -Infinity) < head)
          pts.push(unitPoint(pts.length ? pts[pts.length-1].a + STEP_A : startA));
        while(pts.length && pts[0].a < head - VIS_LOOPS*2*Math.PI) pts.shift();
      }
    }
    scribbleEl.setAttribute('points',
      pts.map(q => `${hubNode.x + q.x*vr},${hubNode.y + q.y*vr}`).join(' '));
    scribbleEl.style.opacity = logoOpacity;
  };
});

// --- avvio ---------------------------------------------------------------
applyTextFade();
layoutProjectSlots();
updateLevel0(performance.now()); // primo paint già coi mini-satelliti sull'anello
render(performance.now());
jitterLabels();
if(!REDUCED) requestAnimationFrame(frame);
