// Revisione del 13/10 (provata in prova.html): nella colonna il livello 2 va in ordine inverso.
// Dall'alto: Go back, foto o video, titolo, meta, post-it, e in fondo la costellazione (cerchio in
// focus, thumb, About coi semi). La tratteggiata dal cerchio in focus alla foto fa da filo tra la foto
// in cima e la categoria in fondo, passando sotto il post-it e interrotta dietro titolo e meta
// (mascheraLettura); toccando una thumb o un satellite in fondo la pagina risale con lo scambio;
// "tap" ha la freccia fissa e corta verso l'orbita. Con la stessa revisione, le correzioni
// dell'audit (accessibilità e aree di tocco). Il desktop non cambia.
// Revisione del 15/10 (provata in prova.html): ritmo del movimento (titolo che non lampeggia, post-it
// di lato nella colonna, piè di pagina in dissolvenza, inviti a scena posata, scambio in due tempi,
// semi di About più lenti sul desktop) e ascoltatori di scroll non passivi solo a zoom aperto.
// Revisione del 16/10: post-it di nuovo in diagonale anche nella colonna, logo senza fotogrammi vuoti.
// Juga Space — portato dal prototipo approvato design-prototype/postit-responsive.js. Rispetto al
// prototipo: rough.js da npm, contenuti da content/site.json (misure delle immagini da
// content/media.json, scritto da npm run media), media in WebP, niente p5 (lo scarabocchio del logo
// ha un loop suo), la pausa non si ricorda tra una visita e l'altra.
import rough from 'roughjs';
import site from './content/site.json';
import media from './content/media.json';

const svgNS = 'http://www.w3.org/2000/svg';
const svg = document.getElementById('stage');

const svgFoto = document.getElementById('stage-foto');
const scene = document.getElementById('scene');

const rc = rough.svg(svg);

// PROVA responsive: due impaginazioni (spec 2026-09-29-postit-responsive.md). "Scena" = il desktop
// di sempre, viewBox 1200x780. "Colonna" = telefono, tablet in verticale, zoom forte: viewBox largo
// 540 (a 390px un cerchio misura ~72px) e alto quanto lo spazio tra intestazione e piè di pagina,
// almeno H_MIN_COLONNA; al livello 2 la scena cresce col pannello di lettura e la pagina scorre.
// Stessa media query del CSS di postit-responsive.html: vanno cambiate insieme.
const MQ_COLONNA = matchMedia('(orientation: portrait), (max-width: 899px)');
// Altezza minima 640 (era 780): col braccio in alto accorciato (RY_MAX_COLONNA) il triangolo ci sta
// con margine, e su finestre basse (telefono in orizzontale, zoom) la costellazione scorre meno.
const W_COLONNA = 540, H_MIN_COLONNA = 640;
let colonna = MQ_COLONNA.matches;
// Revisione del 12/10: dispositivi senza hover (telefono, tablet). Al livello 2 i nomi di satelliti e semi
// restano sempre accanto al cerchio (drawBoil, nomeFisso) e l'invito sulle thumb dice "tap"
const SENZA_HOVER = matchMedia('(hover: none)');
let W = 1200, H = 780;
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
// tratto vivo e diventa il cerchio rough boiling, come i categoryNode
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
const FIRMA_FONDO = 105;        // y dove finisce la riga sotto il nome ("(Creative Technologist)") nel viewBox
// pagina color crema nella scansione di sfondo e sua scala: valori gemelli di #stage-bg
// in postit-prova.html (scansione 3506x2550, pagina 2480x1715 da x 555 / y 300; immagine
// larga quanto serve a coprire la finestra, almeno la pagina al 96% del lato che la limita,
// col centro della pagina al centro della finestra finché l'immagine non si stacca dai bordi)
const SCAN_W = 3506, SCAN_H = 2550, PAG_X = 555, PAG_Y = 300;
const PAG_W = 2480, PAG_H = 1715, PAG_FIT = 0.96;
let paginaCache = null;
addEventListener('resize', () => { paginaCache = null; });
// rettangolo della pagina sullo schermo, in px, anche dove esce dalla finestra. Nella colonna lo
// sfondo usa la regola di #stage-bg dentro la media query: la pagina copre sempre la finestra.
function paginaPx(){
  const vw = innerWidth, vh = innerHeight;
  const s = colonna ? Math.max(1.4137 * vw, 2.0443 * vh) / SCAN_W  // CSS: --s: max(141.37vw, 204.43vh)
          : Math.max(vw / SCAN_W, vh / SCAN_H,                    // copre la finestra
                     PAG_FIT * Math.min(vw / PAG_W, vh / PAG_H)); // px schermo per px della scansione
  const cx = PAG_X + PAG_W/2, cy = PAG_Y + PAG_H/2;               // centro della pagina nella scansione
  const ix = clamp(vw/2 - cx * s, vw - SCAN_W * s, 0);            // angolo dell'immagine sullo schermo
  const iy = clamp(vh/2 - cy * s, vh - SCAN_H * s, 0);
  return { x: ix + PAG_X * s, y: iy + PAG_Y * s, w: PAG_W * s, h: PAG_H * s };
}
function paginaVB(){ // rettangolo della pagina nel viewBox
  if(paginaCache) return paginaCache;
  const vw = innerWidth, vh = innerHeight, p = paginaPx();
  // se la finestra taglia la pagina conta solo la parte visibile
  const x0 = Math.max(p.x, 0), y0 = Math.max(p.y, 0);
  const x1 = Math.min(p.x + p.w, vw), y1 = Math.min(p.y + p.h, vh);
  const r = svg.getBoundingClientRect(), k = W / r.width;
  paginaCache = { x: (x0 - r.left) * k, y: (y0 - r.top) * k, w: (x1 - x0) * k, h: (y1 - y0) * k };
  return paginaCache;
}
// --- colonna, livello 2 --------------------------------------------------------------------------
// Tutto sull'asse centrale, dall'alto: la fascia dei nodi, la foto in lettura, titolo e meta, il
// post-it. Nella fascia (FASCIA_COLONNA unità; il pannello HTML parte lì sotto: margin-top di
// #read-panel nel CSS, vanno cambiati insieme) il cerchio in focus sta al centro, più grande che sul
// desktop. Attorno gli gira la stessa orbita del desktop (revisione dell'01/10: prima ognuno
// galleggiava fermo al suo posto): About satellite coi suoi semi e le thumb, equidistanti, alla
// stessa velocità (angoloSatellite, angoloThumb), su un raggio più largo di quello del desktop
// perché qui cerchio e thumb sono più grandi.
// Revisione del 12/10: cerchio in focus e cerchi che gli girano attorno a 0,75x (era 1.2, raggio 60); orbita
// (SAT_R_COLONNA) e thumb restano come prima: le thumb, cioè i progetti, pesano di più
const FOCUS_SCALE_COLONNA = 0.9;   // raggio 45 unità, ~34px a 402px di larghezza
const THUMB_COLONNA = 96;          // ~72px a 402px, sopra i 44px del tocco (era 110 a posti fissi)
// raggio dell'orbita: la thumb più vicina al cerchio, di sbieco (mezza diagonale 96/√2 = 68), resta
// a 12 unità dal suo bordo (60 + 68 + 12). About coi semi ingombra meno di una thumb (62).
const SAT_R_COLONNA = 140;
// fascia dei nodi: l'orbita più le thumb (140 + 68 = 208 sopra e sotto il centro), più un margine
const FASCIA_COLONNA = 440;
const FOCUS_COLONNA = { x: 270, y: FASCIA_COLONNA / 2 };
// Revisione del 13/10: la fascia dei nodi sta in fondo al pannello di lettura (il suo padding basso, nel CSS), quindi
// il cerchio in focus sta FASCIA_COLONNA / 2 sopra il fondo del pannello. Quando cambia progetto il
// pannello cambia altezza (foto verticale o orizzontale, titolo su una o due righe): il cerchio ci
// arriva scivolando (seguiFondo, a ogni fotogramma) invece di saltare sotto il dito.
const FONDO_MS = 140; // costante di tempo dello scivolamento
let fondoY = null;    // centro della fascia adesso, nel viewBox; null = da prendere subito al suo posto
const fondoPannelloVB = () => (readPanel.offsetTop + readPanel.offsetHeight) * W / (scene.clientWidth || 1);
function focusColonna(){
  const y = fondoPannelloVB() - FASCIA_COLONNA / 2;
  if(fondoY === null || REDUCED) fondoY = y;
  return { x: FOCUS_COLONNA.x, y: fondoY };
}
function seguiFondo(dt){
  if(!colonna || !focusNode || fondoY === null) return;
  const y = fondoPannelloVB() - FASCIA_COLONNA / 2;
  fondoY += (y - fondoY) * (1 - Math.exp(-Math.min(dt, 100) / FONDO_MS));
}
const MEDIA_COLONNA_W = 480;       // larghezza utile del pannello nel viewBox (CSS: 540 - 2 * 30 unità)
const MEDIA_MAX_H_COLONNA = 440;   // i verticali (BLE BLE) e i quadrati si fermano qui, al centro

function centroFocus(F){
  if(colonna) return focusColonna();
  // quanto sporge l'orbita dal centro (+3 di tratto rough): con una categoria in focus l'orbita del
  // satellite About coi suoi semi; con About in focus le categorie vicine alla sua circonferenza
  const est = F === hubNode ? raggioSatAbout(FOCUS_SCALE) + R * SAT_SCALE_ABOUT + 3
                            : SAT_R + ingombroHubSat() + 3;
  const p = paginaVB();
  // in verticale sta sull'asse della foto in lettura (PANEL.cy), mai più su di quanto serve
  // perché l'orbita passi sotto la firma
  return { x: p.x + MARGINE_PAGINA + est,
           y: Math.max(Math.max(p.y, FIRMA_FONDO) + MARGINE_PAGINA + est, PANEL.cy) };
}
const angoloSatellite = now => SAT_A0 + (REDUCED ? 0 : (amb(now) / 1000) * SAT_GIRO);
// Le thumb girano a giro completo sull'orbita del satellite About, come in app/src/main.js:
// k thumb + About equidistanti su k+1 posti, tutti alla stessa velocità (angoloSatellite),
// quindi non si incontrano mai. About in focus: la sua unica thumb (sempre in lettura, si
// vede solo in volo) resta ferma in basso, come in app. Con "riduci movimento" è tutto fermo.
function angoloThumb(n, i, now){
  if(n === hubNode) return Math.PI / 2;
  return angoloSatellite(now) + (i + 1) * (2*Math.PI / (n.projectSlots.length + 1));
}
// le thumb stanno sull'orbita del satellite; con lo zoom aperto l'orbita si stringe (catena, zc.a)
const raggioArcoBase = () => colonna ? SAT_R_COLONNA : SAT_R;
const raggioArco = () => raggioArcoBase() + (raggioArcoZoom() - raggioArcoBase()) * zc.a;
// Lato delle thumb sull'orbita di raggio r. (1) L'anello ruota: due vicine sono prima o poi in
// diagonale, e due rettangoli dritti non si toccano solo se distano un lato + THUMB_SPAZIO in
// orizzontale o in verticale; nel caso peggiore (45°) è la distanza tra i posti / √2. (2) Il
// focusNode è posizionato sull'ingombro del satellite (centroFocus): una thumb non deve sporgere
// dall'anello più di lui, altrimenti esce dalla pagina a sinistra e tocca la firma in alto.
const THUMB_SPAZIO = 12;
function latoThumb(n, r){
  if(n === hubNode) return colonna ? THUMB_COLONNA : THUMB_SIZE;
  const passo = 2*Math.PI / (n.projectSlots.length + 1);
  const traVicine = 2 * r * Math.sin(passo / 2) / Math.SQRT2 - THUMB_SPAZIO;
  // nella colonna il cerchio sta al centro: niente bordo pagina a cui badare, solo le vicine
  if(colonna) return Math.min(THUMB_COLONNA, traVicine);
  const dentroPagina = 2 * ingombroHubSat();
  return Math.min(THUMB_SIZE, traVicine, dentroPagina);
}
function thumbSize(n){
  const base = latoThumb(n, raggioArcoBase());
  return zc.t > 0 ? base + (thumbZoom(n) - base) * zc.t : base;
}
// passaggio morbido da un angolo all'altro lungo l'arco più breve
function mescolaAngolo(a, b, t){
  const d = ((b - a) % (2*Math.PI) + 3*Math.PI) % (2*Math.PI) - Math.PI;
  return a + d * t;
}
// --- satelliti e semi del livello 2 (revisioni del 30/09 e dell'01/10) ---------------------------------
// Con una categoria in focus, About le fa da satellite (col logo) e le altre categorie gli girano
// attorno da semi, come attorno al logo al livello 0. Con About in focus, le categorie gli girano
// vicine alla circonferenza, come i semi del livello 0 ma più grandi e con l'iniziale. Tutti si
// toccano e portano al loro livello 2 (cambiaFocus): per questo sono più grandi di prima (About
// satellite 0,28, semi 0,18) e il cerchio di tocco non scende sotto TOCCO_MIN.
const HUB_SAT_SCALE = 0.32, HUB_SAT_SCALE_COLONNA = 0.3;      // About satellite di una categoria (colonna: era 0.4)
const SEME_SCALE = 0.24, SEME_SCALE_COLONNA = 0.195;          // le altre categorie attorno ad About (colonna: era 0.26)
const SEME_GAP = 12, SEME_GAP_COLONNA = 12;                   // distanza del seme dal bordo di About (colonna: era 16)
const SAT_SCALE_ABOUT = 0.4, SAT_SCALE_ABOUT_COLONNA = 0.34;  // le categorie attorno ad About in focus (colonna: era 0.45)
const SAT_GAP_ABOUT = 12;                                     // loro distanza dal bordo di About
const TOCCO_MIN = 22, TOCCO_MIN_COLONNA = 30;                 // raggio minimo del cerchio di tocco (~25px, ~22px)
// Revisione del 13/10 (audit): sullo schermo il cerchio di tocco di satelliti e semi non scende sotto 22px
// di raggio (44px di diametro), qualunque sia la larghezza della scena: su iPhone SE i 30 unità della
// colonna erano 18px. Più grandi si sovrappongono di più: decide cerchioPiuVicino.
const TOCCO_MIN_PX = 22;
const toccoMin = () => Math.max(colonna ? TOCCO_MIN_COLONNA : TOCCO_MIN, TOCCO_MIN_PX * W / (svg.clientWidth || W));
const scalaHubSat = () => colonna ? HUB_SAT_SCALE_COLONNA : HUB_SAT_SCALE;
const scalaSeme = () => colonna ? SEME_SCALE_COLONNA : SEME_SCALE;
const gapSeme = () => colonna ? SEME_GAP_COLONNA : SEME_GAP;
const scalaSatAbout = () => colonna ? SAT_SCALE_ABOUT_COLONNA : SAT_SCALE_ABOUT;
// ingombro di About satellite coi suoi semi, dal suo centro
const ingombroHubSat = () => R * scalaHubSat() + 2 * R * scalaSeme() + gapSeme();
// raggio dell'orbita delle categorie attorno ad About in focus, per la scala che About ha adesso
const raggioSatAbout = scalaF => R * scalaF + SAT_GAP_ABOUT + R * scalaSatAbout();
// --- la costellazione durante lo zoom sul media (revisione dell'01/10) ------------------------------
// Mentre il media si solleva, la costellazione si stringe a catena invece di rimpicciolirsi tutta
// insieme: prima il cerchio in focus scende alla grandezza che About ha da satellite, poi le sue
// thumb lo seguono nella stessa proporzione, infine About coi semi (o le categorie attorno ad About in
// focus) diventa di poco più piccolo e si avvicina. Le tratteggiate spariscono. Alla chiusura la
// stessa strada all'indietro. La costellazione non si sposta: se il media è grande le passa sopra,
// come una foto posata sul foglio. zc = avanzamento di ogni anello (0 = lettura, 1 = zoom aperto):
// lo calcola catenaZoom, più in basso.
const ZOOM_RID = 0.8;      // About satellite, semi e categorie attorno ad About: "di poco più piccoli"
const ZOOM_VICINO = 10;    // spazio tra il bordo del cerchio in focus e l'ingombro di About coi semi
const ZC_ZERO = { f: 0, t: 0, a: 0 };
let zc = ZC_ZERO;
const scalaFocus = () => colonna ? FOCUS_SCALE_COLONNA : FOCUS_SCALE;
// grandezze d'arrivo (zc = 1): il focus come About satellite, About, semi e loro distanza ridotti insieme
const ingombroHubSatZoom = () => ingombroHubSat() * ZOOM_RID;
const raggioArcoZoom = () => R * scalaHubSat() + ZOOM_VICINO + ingombroHubSatZoom();
function thumbZoom(n){
  const rz = raggioArcoZoom();
  return Math.min(latoThumb(n, raggioArcoBase()) * scalaHubSat() / scalaFocus(), // come il focus
                  latoThumb(n, rz),                                                  // tra vicine
                  (rz - R * scalaHubSat() - THUMB_SPAZIO) * Math.SQRT2);             // lontano dal focus
}
const SEED_SPIN = 1.1;         // rad/s: orbita dei semi attorno ad About satellite (indipendente da ORBIT_SPEED)
// Revisione del 15/10 (movimento): sul desktop i semi girano a metà velocità. Lì About satellite sta sul
// filo tra il cerchio in focus e la foto, ed era il movimento continuo più veloce dentro l'asse di lettura.
// Nella colonna restano come prima (revisione del 13/10: "devono muoversi come prima")
const SEED_SPIN_DESKTOP = SEED_SPIN * 0.5;
const BLINK_MS = 260;  // mezzo periodo del lampeggio a due colori dell'icona in hover
const ICON_BLINK = '#EDFF00'; // secondo colore del lampeggio (giallo del logo, moodboard)
// il "−" del cerchio in focus dice "chiudi": comincia a lampeggiare da solo, senza hover, dopo
// questi ms dall'arrivo al livello 2 (cerchio posato)
const MENO_ATTESA = 3000;
// immagine in lettura nel viewBox: centrata al centro del riquadro, sull'asse del copyright, larga
// PANEL.w. Sullo stesso asse orizzontale stanno il cerchio in focus (centroFocus) e la colonna di
// testo (#read-head, centrata in verticale dal CSS).
const PANEL = { cx: 600, cy: 390, w: 310 };

// contenuti del pannello, per id del progetto, da content/site.json. Sotto il titolo, fuori dal
// post-it, la riga anno · ruolo · tipo. Il testo del post-it sta entro ~150 battute: nel quadrato
// (288px sul desktop, 280 su telefono) a 18px, con la riga dei link, ne stanno 158-182 secondo le
// parole (misurato il 12/10; la build avvisa oltre 155).
// Ordine fisso: cos'è -> come (strumenti) -> cosa ne esce. Link su una riga loro in fondo al post-it.
const READ_CONTENT = Object.fromEntries(Object.entries(site.projects).map(([id, p]) => [id, {
  title: p.title,
  meta: [p.year, p.role, p.type].filter(Boolean).join(' · '),
  body: p.text,
  links: p.links,
  alt: p.alt || p.title
}]));

// logo: 12 frame estratti dalla gif (playback ricronometrabile, impossibile su una <img> gif)
const LOGO_FRAMES = Array.from({length: 12}, (_, i) => `/pagina/logo-frames/${i}.webp`);
const LOGO_FRAME_MS = 110;    // ritardo nativo per frame della gif
// Revisione del 16/10: i fotogrammi restano in memoria già decodificati (decode), così il logo non aspetta
// mai un'immagine
const logoPreload = LOGO_FRAMES.map(src => { const im = new Image(); im.src = src; im.decode().catch(() => {}); return im; });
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

let CENTER = { x: W/2, y: H/2 };
// revisione del 30/09: le categorie più vicine ad About (erano a 290). Il galleggiamento scende con
// la distanza (era ±90): About galleggia di ±16, quindi nel caso peggiore due cerchi restano a
// 230 - 60 - 16 = 154 unità, oltre i 106 dell'urto (2R + NODE_GAP).
const ORBIT_R = 230;
const FLOAT_FILL = 1.0;
const FLOAT_SLOW = 2.5;
const ORBIT_HALF = 60;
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

// --- pausa (P2.8): orologio "ambiente" ------------------------------------------------------------
// Il movimento continuo (orbite, galleggiamento, tremolio dei tratti, etichette, logo, tratto vivo,
// lampeggio) non legge più il tempo reale ma amb(now), che in pausa si ferma e alla ripresa riparte
// da dove era: niente salti. Le transizioni che partono da un clic (livelli, scambi, post-it, zoom)
// restano sul tempo reale, così funzionano anche in pausa. I video in pausa si fermano (render).
let pausa = false, pausaDa = null, pausaTot = 0;
const amb = now => (pausaDa !== null ? pausaDa : now) - pausaTot;

// Immagine di ogni progetto e suo loop video, se ce l'ha. Per i progetti con video l'immagine è la
// copertina (primo fotogramma del loop): thumb e immagine che vola verso la lettura coincidono col
// video, e il passaggio non salta. Le proporzioni vengono da media.json, misurate sui file.
const immagineDi = id => media[site.projects[id].image];
const mediaHref = id => immagineDi(id).src;
const IMG_RATIO = Object.fromEntries(Object.keys(site.projects).map(id => [id, immagineDi(id).w / immagineDi(id).h]));
const VIDEO = Object.fromEntries(Object.entries(site.projects).filter(([, p]) => p.video)
  .map(([id, p]) => [id, '/video/' + p.video]));
const IMG_BASE = 220;  // grandezza immagini (livello 1)
const IMG_BASE_DEFAULT = IMG_BASE; // riferimento: DOT_SIZE è la taglia del dot quando IMG_BASE è al default
const DOT_SIZE = 10;   // lato base del projectDot in orbita al livello 1, scala con IMG_BASE
const THUMB_SIZE = 120;  // lato del projectThumb al livello 2 (PROVA: 140 -> 120 per starci sull'arco senza toccarsi)

// categorie per "cosa muove il lavoro" (il ruolo concreto resta nella riga sotto il titolo), più
// About, che è il logo. images = gli id dei progetti, nell'ordine delle thumb.
const NODES = [
  ...site.categories.map(c => ({ id: c.id, name: c.name, images: c.projects })),
  { id:'about', name: site.about.name, images: [site.about.project] }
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

hubNode.halfX = hubNode.halfY = 16;

// Colonna, livello 1: il triangolo del desktop su un'ellisse più alta che larga. About sta un po'
// sotto la metà (il triangolo è più alto sopra che sotto: così risulta centrato), ry cresce con
// l'altezza della scena fino a 250 (era 340: il braccio in alto era 1,5 volte quelli in basso e il
// triangolo si leggeva come una "Y"; ora 1,3). Galleggiamento ridotto in orizzontale: i bordi sono vicini.
const RX_COLONNA = 175, RY_MAX_COLONNA = 250;
const HALF_X_COLONNA = 30, HALF_Y_COLONNA = 50;
function layoutCategoryNodes(){
  const N = categoryNodes.length;
  const ry = colonna ? Math.min(RY_MAX_COLONNA, (H/2 - 150) / 0.75) : ORBIT_R;
  const rx = colonna ? RX_COLONNA : ORBIT_R;
  CENTER = { x: W/2, y: colonna ? H/2 + ry/4 : H/2 };
  // al livello 0 c'è solo il logo: sta al centro della scena, e scende al suo posto nel
  // triangolo mentre la costellazione si apre (enterLevel1)
  hubNode.baseX = CENTER.x; hubNode.baseY = level === 0 ? H/2 : CENTER.y;
  // parte già al suo posto: da CENTER (nella colonna più in basso) la molla lo trascinava su
  if(hubNode.x === undefined){ hubNode.x = hubNode.baseX; hubNode.y = hubNode.baseY; }
  categoryNodes.forEach((n, i) => {
    const ang = -Math.PI/2 + i * (2*Math.PI / N);
    n.baseX = CENTER.x + rx * Math.cos(ang);
    n.baseY = CENTER.y + ry * Math.sin(ang);
    if(n.x === undefined){ n.x = n.baseX; n.y = n.baseY; }
    n.halfX = colonna ? HALF_X_COLONNA : ORBIT_HALF;
    n.halfY = colonna ? HALF_Y_COLONNA : ORBIT_HALF;
    // lunghezza a riposo della molla del categoryLink: la distanza tra le posizioni base
    // (sul desktop vale ORBIT_R per tutte, come prima)
    n.restLen = Math.hypot(n.baseX - CENTER.x, n.baseY - CENTER.y);
  });
}

// Geometria della scena per l'impaginazione corrente. In colonna H è lo spazio tra intestazione e
// piè di pagina, nelle unità del viewBox; si ricalcola solo se cambiano impaginazione o larghezza,
// o se l'altezza varia di oltre 120px: sul telefono la barra degli indirizzi che compare e sparisce
// mentre si scorre farebbe sobbalzare la costellazione.
let geomUltima = null;
function calcolaGeometria(forza){
  colonna = MQ_COLONNA.matches;
  const vw = innerWidth, vh = innerHeight, g = geomUltima;
  if(!forza && g && g.colonna === colonna && g.vw === vw && Math.abs(g.vh - vh) <= 120) return false;
  geomUltima = { colonna, vw, vh };
  if(colonna){
    W = W_COLONNA;
    const sw = scene.clientWidth || Math.min(vw, 600);
    const alto = document.getElementById('page-top').offsetHeight;
    const basso = document.querySelector('footer').offsetHeight;
    H = Math.max(H_MIN_COLONNA, Math.round(W * (vh - alto - basso) / sw));
    scene.style.setProperty('--scene-min', (H * sw / W).toFixed(1) + 'px');
  } else {
    W = 1200; H = 780;
    scene.style.removeProperty('--scene-min');
  }
  paginaCache = null;
  layoutCategoryNodes();
  aggiornaViewBox(true);
  return true;
}
// I due SVG coprono tutta #scene. In colonna, al livello 2, la scena cresce col pannello di lettura:
// il viewBox si allunga con lei (stessa larghezza, quindi stessa scala) così le thumb sotto la foto
// restano dentro l'SVG e ricevono i clic. xMinYMin: la scala la dà solo la larghezza.
let vbH = 0;
function aggiornaViewBox(forza){
  const h = colonna ? Math.max(H, W * scene.clientHeight / (scene.clientWidth || 1)) : H;
  if(!forza && Math.abs(h - vbH) < 0.5) return;
  vbH = h;
  const vb = `0 0 ${W} ${h.toFixed(1)}`;
  svg.setAttribute('viewBox', vb);
  svgFoto.setAttribute('viewBox', vb);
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
calcolaGeometria(true);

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
    const spin = REDUCED ? 0 : (amb(now) / 1000) * ORBIT_SPEED;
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
  aspettoAbout();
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

// Logo o scritta "About" sul cerchio di About, dal livello 1 in poi. La chiamano updateLevel0 e
// render: con "riduci movimento" il loop non gira, e prima l'hover e il focus non lo cambiavano mai.
function aspettoAbout(){
  if(level === 0) return;
  // il logo resta durante e dopo la transizione; in hover (livello 1) al suo
  // posto compare la scritta "About", con scambio istantaneo (niente smoothing). Da satellite, al
  // livello 2, il logo resta e il nome compare accanto (drawBoil, nomeFuori).
  hubNode.hoverT = hubNode.hovering && level === 1 ? 1 : 0;
  // About in focus è "attivo" come le categorie aperte (revisione del 30/09): corallo, "About" in
  // nero e il "−". Lo è da subito, al clic: l'hover lo mostrava già attivo, e se l'aspetto seguiva
  // l'apertura (focusT) per un istante tornava il logo giallo (revisione dell'01/10). Alla chiusura
  // resta attivo per tutto il ritorno e torna logo solo all'arrivo, quando focusNode si svuota: come
  // una categoria, che resta corallo finché non è al suo posto (seconda revisione dell'01/10: prima
  // "About" sfumava nel logo durante il ritorno). Il logo torna anche quando un passaggio diretto
  // (cambiaFocus) lo porta via dal centro. Da satellite di una categoria About tiene il logo.
  let attivo = 0;
  if(focusNode === hubNode) attivo = 1;
  else if(cambio && cambio.vecchio === hubNode) attivo = 1 - focusT;
  logoOpacity = 1 - Math.max(hubNode.hoverT, attivo);
  aboutLabelOpacity = Math.max(hubNode.hoverT, attivo);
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
  // punto di partenza: l'ancora fluttuante più lo scarto che il cerchio aveva da lei al clic
  // (partenzaFocus). Dall'ancora sola il cerchio saltava al primo fotogramma: al livello 1 molle
  // e collisioni lo tengono fino a ~35 unità lontano da lei. Nel passaggio diretto tra due cerchi
  // (cambiaFocus) lo scarto è dalla disposizione di prima, e anche la scala di partenza (sc0) è
  // quella di prima: ognuno va dritto dal suo posto al nuovo, con la curva dei passaggi di livello.
  const origine = o => ({ x: (o.tx !== undefined ? o.tx : o.baseX) + (o.dx0 || 0),
                          y: (o.ty !== undefined ? o.ty : o.baseY) + (o.dy0 || 0) });
  const lerpTo = (o, sx, sy, sc) => {
    const { x: ox, y: oy } = origine(o), s0 = o.sc0 !== undefined ? o.sc0 : 1;
    o.x = ox + (sx - ox) * focusT;
    o.y = oy + (sy - oy) * focusT;
    o.scale = s0 + (sc - s0) * focusT;
    o.vx = 0; o.vy = 0;
  };
  // split-screen: il cerchio va a sinistra, vicino al bordo della pagina (nella colonna in alto).
  // Con lo zoom aperto la costellazione si stringe a catena, al suo posto
  zc = catenaZoom(now);
  const C = centroFocus(F);
  lerpTo(F, C.x, C.y, scalaFocus() + (scalaHubSat() - scalaFocus()) * zc.f);
  const ring = PROJECT_RING_R + (raggioArco() - PROJECT_RING_R) * focusT; // orbita di About satellite
  const giro = angoloSatellite(now);
  const rid = 1 + (ZOOM_RID - 1) * zc.a; // ultimo anello della catena: About e le altre categorie
  if(F === hubNode){
    // About in focus: le categorie gli girano vicine alla circonferenza, come i semi attorno al logo
    // al livello 0 (stessi angoli, stesso giro), sul desktop come nella colonna. Niente tratteggiate;
    // si toccano e portano al loro livello 2 (revisione dell'01/10).
    const sc = scalaSatAbout() * rid;
    const r = R * F.scale + SAT_GAP_ABOUT * rid + R * sc; // raggioSatAbout, con la catena
    const spin = REDUCED ? 0 : (amb(now) / 1000) * ORBIT_SPEED;
    categoryNodes.forEach((o, j) => {
      const a = -Math.PI/2 + j * (2*Math.PI / categoryNodes.length) + spin;
      lerpTo(o, F.x + r * Math.cos(a), F.y + r * Math.sin(a), sc);
    });
  } else {
    // About rimpicciolisce e gira attorno a F a giro completo, sul desktop come nella colonna
    lerpTo(hubNode, F.x + ring * Math.cos(giro), F.y + ring * Math.sin(giro), scalaHubSat() * rid);
    // le altre categorie tornano semi: cerchi piccoli che girano attorno ad About (SEED_SPIN)
    // mentre About gira attorno a F. Si toccano anche loro.
    const seedR = R * scalaSeme() * rid;
    const seedRing = R * hubNode.scale + seedR + gapSeme() * rid;
    const seeds = categoryNodes.filter(o => o !== F);
    const seedSpin = REDUCED ? 0 : (amb(now) / 1000) * (colonna ? SEED_SPIN : SEED_SPIN_DESKTOP);
    seeds.forEach((o, j) => {
      const a = -Math.PI/2 + j * (2*Math.PI / seeds.length) + seedSpin;
      lerpTo(o, hubNode.x + seedRing * Math.cos(a), hubNode.y + seedRing * Math.sin(a), scalaSeme() * rid);
    });
  }
  // passaggio diretto finito: la disposizione di partenza non serve più (finisciCambio)
  if(cambio && focusDir === 1 && g >= 1) finisciCambio();
  if(g >= 1 && focusDir === -1){ // ritorno completato: la fisica riprende
    fondoY = null; // Revisione del 13/10: la fascia dei nodi si rimisura al prossimo ingresso
    if(intro) finishIntro(); // niente animazione di chiusura senza più un focusNode
    pending = null;
    NODES.forEach(o => { o.pinned = false; o.vx = 0; o.vy = 0; o.scale = 1; o.sc0 = 1; o.hovering = false; });
    focusNode = null; focusT = 0; level = 1;
    // Revisione del 15/10 (movimento): nella colonna, tornando alla mappa, la pagina si accorcia e Pausa e
    // copyright entravano di colpo nella finestra, unici senza animazione: ora sfumano
    if(colonna && !REDUCED) piede.animate([{ opacity: 0 }, { opacity: 1 }], { duration: PIEDE_MS, easing: 'cubic-bezier(.25,1,.5,1)' });
    aggiornaTastiera();
    NODES.forEach(n => n.hitEl.style.cursor = 'grab');
  }
}

const piede = document.querySelector('footer'), PIEDE_MS = 300; // revisione del 15/10 (movimento)
function floatOffset(n, t){
  const ox = (n.halfX*FLOAT_FILL) * (0.6*Math.sin(t*n.wx1 + n.px1) + 0.4*Math.sin(t*n.wx2 + n.px2));
  const oy = (n.halfY*FLOAT_FILL) * (0.6*Math.sin(t*n.wy1 + n.py1) + 0.4*Math.sin(t*n.wy2 + n.py2));
  return [ox, oy];
}

// Livello 0 (revisione dell'01/10): il logo oscilla sempre. Col galleggiamento di About (±16 unità,
// periodi di 24-35 s) all'apertura si vedeva solo l'assestamento della molla, poi il logo pareva
// fermarsi proprio mentre arrivava "open me". Qui gira su un'ellisse: la velocità non scende mai a
// zero (al minimo vale ω·LOGO_OSC_Y). La seconda armonica, piccola, toglie la regolarità del giro.
const LOGO_OSC_X = 13, LOGO_OSC_Y = 9, LOGO_OSC_W = (2*Math.PI) / 6.5; // unità, rad/s
function oscillazioneLogo(t){
  const a = t * LOGO_OSC_W, b = t * LOGO_OSC_W * 2.3 + 1.1;
  return [LOGO_OSC_X * (Math.sin(a) + 0.15 * Math.sin(b)), LOGO_OSC_Y * (Math.cos(a) + 0.15 * Math.cos(b))];
}

function physics(now){
  const t = amb(now) / 1000; // ancore fluttuanti: in pausa si fermano, le molle no (il trascinamento resta)
  NODES.forEach(n => {
    const [fx, fy] = level === 0 && n === hubNode ? oscillazioneLogo(t) : floatOffset(n, t);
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
    const f = (d - b.restLen) * EDGE_K, ux = dx/d, uy = dy/d;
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
  // passaggio diretto: il nuovo cerchio è aperto da subito, il vecchio fino a metà
  if(cambio) return n === focusNode || (n === cambio.vecchio && focusT < 0.5);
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
// Revisione del 12/10: la tratteggiata dal cerchio in focus alla foto in lettura, sotto i cerchi. In boilLayer
// era disegnata dopo di loro e passava sopra i satelliti che le girano attorno (con About in focus le
// categorie, vicine alla sua circonferenza, la attraversano di continuo). Si svuota con boilLayer.
const letturaLinkLayer = mkLayer();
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
    el.setAttribute('aria-label', `Read ${READ_CONTENT[file].title}`);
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
const readBody = document.getElementById('read-body');
const readImg = document.getElementById('read-img');
// Revisione del 13/10 (audit): nella colonna l'ordine del Tab (quello del DOM) segue quello visivo. Il pannello di
// lettura va prima della scena (il CSS lo tiene sopra gli SVG con z-index) e "Go back" prima della
// foto: Go back, foto, link del post-it, costellazione. Sul desktop torna tutto com'era: costellazione
// a sinistra, poi foto e testo, Go back in fondo alla colonna di testo.
const readHead = document.getElementById('read-head');
const readBack = document.getElementById('read-back');
function ordinaDom(){
  if(colonna){
    if(scene.firstElementChild !== readPanel) scene.insertBefore(readPanel, svg);
    if(readPanel.firstElementChild !== readBack) readPanel.insertBefore(readBack, readPanel.firstElementChild);
  } else {
    if(readPanel.previousElementSibling !== svgFoto) svgFoto.after(readPanel);
    if(readBack.parentNode !== readHead) readHead.appendChild(readBack);
  }
}
// Revisione del 13/10 (audit): lo zoom si apre da un pulsante vero, invisibile, subito dopo il media (prima il media
// stesso aveva role=button, che sul <video> non è ammesso). Tocco e clic sul media aprono lo zoom come
// prima; da tastiera il focus sta sul pulsante e il contorno si disegna attorno al media (.media-focus).
const readZoom = document.getElementById('read-zoom');
readZoom.addEventListener('click', alternaZoom);
readZoom.addEventListener('focus', () => { if(readZoom.matches(':focus-visible')) readMedia().classList.add('media-focus'); });
readZoom.addEventListener('blur', () => document.querySelectorAll('.media-focus').forEach(e => e.classList.remove('media-focus')));
// PROVA video: un <video> per progetto, creato la prima volta che va in lettura e poi tenuto.
// Cambiare o togliere la sorgente di un video in riproduzione blocca il thread principale per
// ~100 ms (misurato): capitava al clic, proprio mentre l'immagine partiva in volo, ed era uno degli
// scatti dell'ingresso e dello scambio. Ora chi esce va solo in pausa, che non costa nulla.
const videiLettura = {};
let readVideo = null; // il video in lettura adesso; null se il progetto ha un'immagine
function videoDi(file){
  if(!videiLettura[file]){
    const v = document.createElement('video');
    v.className = 'read-video';
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('disablepictureinpicture', '');
    v.style.display = 'none';
    v.poster = mediaHref(file); // la copertina: identica alla thumb in volo
    v.setAttribute('aria-label', READ_CONTENT[file].alt);
    v.src = VIDEO[file];
    // tocco o clic: zoom (da tastiera c'è il pulsante #read-zoom)
    v.addEventListener('click', alternaZoom);
    readImg.after(v);
    videiLettura[file] = v;
  }
  return videiLettura[file];
}
// l'elemento in lettura adesso: il video per i progetti in VIDEO, altrimenti l'immagine
const readMedia = () => readVideo || readImg;
// rettangolo del media in lettura nel viewBox: centrato in PANEL.cx/cy. Largo PANEL.w; i verticali
// (BLE BLE, 9:16) sarebbero alti ~550 e finirebbero su firma e copyright: si fermano a MEDIA_MAX_H
// di altezza.
const MEDIA_MAX_H = 440;
function mediaBox(ratio){
  const h = Math.min(PANEL.w / ratio, MEDIA_MAX_H), w = h * ratio;
  return { x: PANEL.cx - w/2, y: PANEL.cy - h/2, w, h };
}
// posizione e larghezza del media in lettura: sul desktop dal rettangolo nel viewBox (mediaBox), in
// colonna sta nel flusso, largo quanto il pannello; verticali e quadrati si fermano a
// MEDIA_MAX_H_COLONNA di altezza e stanno al centro
let fileInLettura = null;
// Frecce disegnate a mano (revisione del 30/09): SVG in linea, tratto irregolare nel colore del testo,
// ruotano col post-it. ↗ dopo i link che portano fuori dal sito; la ← di "go back" sta
// nell'HTML con lo stesso stile (.freccia).
const FRECCIA_FUORI = 'M4.6 19.2C7.2 16.9 9.9 14.3 12.6 11.6C14.5 9.7 16.3 7.7 18.1 5.6' +
                      'M10.8 5.3C13.2 5 15.8 4.9 18.4 5.1C18.7 7.6 18.6 10.1 18.3 12.5';
function freccia(d){
  const s = document.createElementNS(svgNS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', 'freccia');
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('focusable', 'false');
  const p = document.createElementNS(svgNS, 'path');
  p.setAttribute('d', d);
  s.appendChild(p);
  return s;
}
// Sottolineatura a mano dei link del post-it (revisione dell'01/10): lo stesso tratto di "back to the
// map" (nell'HTML), che si disegna in hover. Lo stile è in .sottolineatura.
const SOTTOLINEATURA = 'M1.5 6.2C12.5 4.4 22.8 7.6 35.6 5.6C47.9 3.7 58.2 6.9 70.4 5.4C80.6 4.1 90.1 6.3 98.6 4.2';
function sottolineatura(){
  const s = document.createElementNS(svgNS, 'svg');
  s.setAttribute('viewBox', '0 0 100 10');
  s.setAttribute('preserveAspectRatio', 'none');
  s.setAttribute('class', 'sottolineatura');
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('focusable', 'false');
  const p = document.createElementNS(svgNS, 'path');
  p.setAttribute('pathLength', '1');
  p.setAttribute('d', SOTTOLINEATURA);
  s.appendChild(p);
  return s;
}
// Revisione del 12/10: tratto di evidenziatore sotto l'etichetta dei link (e di "go back"), nel giallo-verde
// del logo: una passata larga con le punte tagliate di sbieco, come la punta a scalpello di un
// pennarello, più un ripasso più corto al centro che la fa più carica dove si sovrappone. Lo stile
// è in .evidenziatore; il viewBox si stira sulla larghezza dell'etichetta.
const EVIDENZIATORE = [
  'M3.2 3.6C18 2.4 34 3.9 51 2.9C66 2.1 82 3.4 97.4 2.2L99.2 16.4C84 17.6 67 16.1 50 17.3C33 18.4 17 16.6 .8 18.1Z',
  'M9 7.2C26 6.1 44 7.6 62 6.4C75 5.6 87 6.8 94.6 6L95.8 13.2C81 14.1 63 12.9 45 14C29 14.9 18 13.7 7.4 14.9Z'
];
function evidenziatore(){
  const s = document.createElementNS(svgNS, 'svg');
  s.setAttribute('viewBox', '0 0 100 20');
  s.setAttribute('preserveAspectRatio', 'none');
  s.setAttribute('class', 'evidenziatore');
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('focusable', 'false');
  EVIDENZIATORE.forEach((d, k) => {
    const p = document.createElementNS(svgNS, 'path');
    p.setAttribute('d', d);
    if(k) p.setAttribute('class', 'ripasso');
    s.appendChild(p);
  });
  return s;
}
document.querySelector('#read-back .testo-back').prepend(evidenziatore());
function dimensionaMedia(){
  if(!fileInLettura) return;
  const ratio = IMG_RATIO[fileInLettura], el = readMedia();
  if(colonna){
    el.style.left = el.style.top = '';
    el.style.width = Math.min(100, MEDIA_MAX_H_COLONNA * ratio / MEDIA_COLONNA_W * 100) + '%';
  } else {
    const box = mediaBox(ratio);
    el.style.left = (box.x / W * 100) + '%';
    el.style.top = (box.y / H * 100) + '%';
    el.style.width = (box.w / W * 100) + '%';
  }
}
function setPanel(n, i){
  readIdx = i;
  const file = n.images[i];
  fileInLettura = file;
  const c = READ_CONTENT[file];
  readTitle.textContent = c.title;
  // il "·" resta attaccato alla parola prima: andando a capo non finisce a inizio riga
  readMeta.textContent = (c.meta || '').replace(/ · /g, ' · ');
  const body = c.body;
  // tutto il testo in un unico blocco .postit-testo: ruota insieme, allineato al
  // foglietto inclinato della scansione (regola nell'HTML). Le copie delle animazioni
  // clonano #read-body e ereditano la stessa rotazione.
  const testo = document.createElement('div');
  testo.className = 'postit-testo';
  testo.append(...body.map(t => {
    const p = document.createElement('p'); p.textContent = t; return p;
  }));
  // link: i social di About, il link del progetto per gli altri. Tutti su una riga,
  // separati da " · ": su tre righe a 1280x720 il post-it debordava di 19px. Dopo ogni etichetta
  // la freccia a mano. Link, freccia e "·" che segue stanno in un gruppo che non va a capo
  // (.link-gruppo): la freccia è un elemento in linea e da sola apriva un punto di a capo, e il
  // "·" finiva a inizio riga. Si va a capo solo tra un gruppo e l'altro.
  if(c.links && c.links.length){
    const p = document.createElement('p');
    c.links.forEach(({ label, url }, k) => {
      const gruppo = document.createElement('span');
      gruppo.className = 'link-gruppo';
      const a = document.createElement('a');
      // la sottolineatura a mano sta sotto l'etichetta, non sotto la freccia
      const testoLink = document.createElement('span');
      testoLink.className = 'testo-link';
      testoLink.append(label);
      if(url) testoLink.append(evidenziatore(), sottolineatura());
      a.append(testoLink, freccia(FRECCIA_FUORI));
      // un link senza indirizzo non avrebbe href: si vedrebbe ma non si attiverebbe
      if(url){
        a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.setAttribute('aria-label', `${label} (opens in a new tab)`);
      }
      gruppo.appendChild(a);
      if(k < c.links.length - 1) gruppo.append(' ·');
      p.append(gruppo);
      if(k < c.links.length - 1) p.append(' ');
    });
    testo.appendChild(p);
  }
  readBody.replaceChildren(testo);
  // il media uscente si nasconde (un video va solo in pausa, vedi videoDi)
  if(readVideo){ readVideo.pause(); readVideo.style.display = 'none'; }
  readVideo = VIDEO[file] ? videoDi(file) : null;
  readImg.style.display = readVideo ? 'none' : 'block';
  if(readVideo){
    readVideo.style.display = 'block';
    // il loop riparte dal primo fotogramma, uguale alla thumb appena volata
    if(readVideo.currentTime) readVideo.currentTime = 0;
  } else {
    readImg.src = mediaHref(file);
    readImg.alt = c.alt; // la descrizione da site.json (alt), o il titolo se manca
  }
  // aspect-ratio noto -> il box del media ha altezza certa anche prima del
  // load: le misure (inRect dello swap, rect d'arrivo dell'ingresso) sono stabili.
  const m = readMedia();
  m.style.aspectRatio = IMG_RATIO[file];
  // il media in lettura si ingrandisce (zoom): da tastiera e col lettore di schermo dal pulsante #read-zoom
  readZoom.setAttribute('aria-label', `Enlarge ${c.title}`);
  document.querySelectorAll('.media-focus').forEach(e => e.classList.remove('media-focus'));
  dimensionaMedia();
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
let pending = null; // { tipo:'swap', n, i } | { tipo:'chiudi' } | { tipo:'apri', n }
let cambio = null;  // passaggio diretto tra due cerchi in focus in corso (cambiaFocus)
function occupato(){ return !!intro || !!readSwap || !!cambio; }
function chiediSwap(n, i){
  if(level !== 2 || n !== focusNode || focusDir !== 1) return;
  chiudiCta('thumb'); // cliccata una thumb (anche da tastiera): "click" ha fatto il suo lavoro
  if(occupato()){
    if(!pending || pending.tipo !== 'chiudi') pending = { tipo:'swap', n, i };
    return;
  }
  if(i !== readIdx) startSwap(n, i);
}
function chiediChiusura(){
  if(level !== 2 || focusDir === -1) return; // già in chiusura (la riapertura è di alternaLettura)
  // a metà ingresso: torna indietro subito da dov'è (reverseFocus riparte dall'immagine in volo).
  // In coda, l'immagine finiva di atterrare, il post-it si incollava e subito si staccava. Durante
  // un passaggio diretto (cambio) no: la chiusura aspetta che il nuovo cerchio sia al suo posto.
  if(intro && !readSwap && !cambio){ reverseFocus(); return; }
  if(occupato()){ pending = { tipo:'chiudi' }; return; }
  reverseFocus();
}
// Satelliti e semi navigabili: il tocco porta al livello 2 del loro cerchio (cambiaFocus)
function chiediApri(n){
  if(level !== 2 || n === focusNode || focusDir !== 1) return;
  if(occupato()){
    if(!pending || pending.tipo !== 'chiudi') pending = { tipo:'apri', n };
    return;
  }
  cambiaFocus(n);
}
// Passaggio diretto da un cerchio in focus a un altro (revisione dell'01/10): un solo movimento, con
// la curva e la durata dei passaggi di livello (GROW_MS, easeOutCubic), senza ripassare dalla mappa.
// Ogni cerchio va dritto dal suo posto al nuovo (updateFocus, origini e scale di partenza), il nuovo
// cresce e prende il centro, il vecchio rimpicciolisce e ritira dentro di sé le sue thumb, mentre
// quelle del nuovo gli escono dal centro. La foto in lettura torna dentro il vecchio cerchio e quella
// nuova esce dal nuovo (drawBoil); il post-it si stacca subito e il nuovo si incolla quando la foto è
// arrivata (finishIntro), come all'ingresso.
function ruoloDi(o, F){ // che cosa è un cerchio con F in focus: 'focus' | 'sat' | 'seme'
  if(o === F) return 'focus';
  return F === hubNode || o === hubNode ? 'sat' : 'seme';
}
function cambiaFocus(n){
  const now = performance.now();
  const vecchio = focusNode;
  const outRect = rectToVB(readMedia().getBoundingClientRect()); // la foto in lettura, adesso
  NODES.forEach(o => {
    // da dove parte ognuno: scarto dalla sua ancora e scala di adesso
    o.dx0 = o.x - (o.tx !== undefined ? o.tx : o.baseX);
    o.dy0 = o.y - (o.ty !== undefined ? o.ty : o.baseY);
    o.sc0 = o.scale;
    o.hovering = false;
  });
  cambio = { vecchio, nuovo: n, idx: readIdx, outRect, start: now,
             ruoli: new Map(NODES.map(o => [o, ruoloDi(o, vecchio)])) }; // per le etichette (drawBoil)
  // Revisione del 13/10: nella colonna si tocca il satellite in fondo, e la foto nuova esce dal cerchio e sale in
  // cima: la pagina risale con lei, così la si vede posarsi. Il post-it sa che la pagina scorrerà.
  const risalita = colonna ? Math.max(scrollY, 0) : 0;
  staccaPostit(risalita);              // il post-it del progetto uscente si stacca
  nascondiTestoSubito(); // titolo e meta escono subito; il media lo nasconde render()
  if(risalita) riportaSu(INTRO_A_MS);
  focusNode = n; focusDir = 1; focusStart = now;
  n.daCentro = true;                   // le thumb del nuovo cerchio gli escono dal centro
  setPanel(n, 0);
  intro = { start: now, daCentro: n, rect1: rectToVB(readMedia().getBoundingClientRect()) };
  segnaLettura(n); // sostituisce la voce della lettura: indietro torna alla mappa
  delete ctaVisibili.thumb;                    // nuova sezione: "click" riparte da capo
  programmaCta('thumb', CTA_DOPO); // revisione del 15/10 (movimento)
  aggiornaTastiera();
  rifocalizza = false;
  if(REDUCED){
    focusStart -= GROW_MS + 100; // salto allo stato finale
    finishIntro();
    updateFocus(performance.now());
    render(performance.now());
  }
}
// fine del passaggio diretto: le origini tornano quelle del livello 1 (ancore, scala 1), così la
// prossima chiusura riporta alla costellazione. A focusT 1 il cambio non si vede.
function finisciCambio(){
  const c = cambio;
  cambio = null;
  c.nuovo.daCentro = false;
  NODES.forEach(o => { o.dx0 = 0; o.dy0 = 0; o.sc0 = 1; });
  aggiornaTastiera();
  NODES.forEach(o => o.hitEl.style.cursor = (o === focusNode || satelliteDaAprire(o) ? 'pointer' : 'default'));
  eseguiInCoda();
}
function eseguiInCoda(){
  const p = pending;
  pending = null;
  if(!p) return;
  if(p.tipo === 'chiudi') chiediChiusura();
  else if(p.tipo === 'apri') chiediApri(p.n);
  else chiediSwap(p.n, p.i);
}

// --- cronologia (P1.20): il gesto indietro chiude zoom e lettura invece di uscire dal sito ---------
// All'ingresso nel livello 2 una voce { lettura }, sullo zoom una { lettura, zoom }. Cerchio, Esc e
// "go back" tolgono la loro voce con history.back() e chiudono dal popstate: la cronologia
// resta pulita. Il passaggio da un satellite a un altro cerchio sostituisce la voce (replaceState).
function segnaLettura(n){
  const st = { lettura: n.id };
  if(history.state && history.state.lettura) history.replaceState(st, '');
  else history.pushState(st, '');
}
// chiusura dall'interfaccia: cerchio in focus, Esc, "go back"
function chiudiLettura(){
  if(level !== 2) return;
  if(focusDir === -1) return; // già in chiusura
  if(history.state && history.state.lettura && !history.state.zoom) history.back(); // -> popstate
  else chiediChiusura();
}
// tocco sul cerchio in focus: chiude; a metà chiusura riapre subito, da dove si trova
function alternaLettura(){
  if(level !== 2) return;
  if(focusDir === -1){ reverseFocus(); segnaLettura(focusNode); return; }
  chiudiLettura();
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
const POSTIT_MS = 420;        // durata dell'appiattimento di ogni giunto
const POSTIT_STAGGER_MS = 45; // ritardo tra un giunto e il successivo, dall'alto in basso
const POSTIT_EASE = 'cubic-bezier(.25,1,.5,1)'; // ease-out-quart, nessun rimbalzo
// Come un post-it vero, uguale per tutti i progetti e in tutti i passaggi (apertura, scambio tra
// thumb, passaggio tra cerchi, chiusura), senza dissolvenze né cambi di grandezza (revisione
// dell'01/10: prima entrava da trasparente e usciva sfumando, e la caduta fissa in px pesava diversa
// sui post-it corti e su quelli lunghi). Entra in linea retta da fuori della finestra, in alto a
// destra, ancora arricciato; arrivato, si appiattisce dall'alto in basso, come premuto da una mano.
// Esce col gesto inverso: si stacca dal fondo, poi è tirato via in linea retta, nella stessa
// direzione da cui era arrivato, finché non esce dalla finestra.
const POSTIT_VOLO_MS = 520;           // arrivo da fuori, rallentando
const POSTIT_PREME_DOPO = 0.6;        // l'appiattimento parte quando il volo è a questo punto
const POSTIT_VOLO_EASE = 'cubic-bezier(.33, 1, .68, 1)';   // easeOutCubic, come i passaggi dei nodi
const POSTIT_PEEL_DEG = 3.6;          // curvatura per giunto a fine distacco (più dell'entrata: è tirato)
const POSTIT_OUT_MS = 300;            // durata del sollevamento di ogni giunto
const POSTIT_OUT_STAGGER_MS = 35;     // ritardo tra un giunto e il precedente, dal basso in alto
const POSTIT_VIA_DOPO = 150;          // il foglio parte quando il fondo si è già sollevato
const POSTIT_VIA_MS = 460;            // tirato via, accelerando
const POSTIT_OUT_EASE = 'cubic-bezier(.5,0,.75,0)';        // ease-in-quart
const POSTIT_VIA_EASE = 'cubic-bezier(.32, 0, .67, 0)';    // easeInCubic, speculare all'arrivo
const POSTIT_PENDENZA = 0.22;         // spostamento laterale per ogni px di salita (verso destra)
// di quanto spostare il foglio perché esca del tutto dalla finestra, in alto a destra
// risalita: di quanto la pagina scorrerà verso l'alto intanto (chiusura dal fondo della colonna,
// riportaSu): il contenuto scende con lei, e senza questo il foglio si fermava ancora in vista
// Revisione del 16/10: nella colonna il post-it entra ed esce come sul desktop, in diagonale dall'alto a
// destra. La revisione del 15/10 lo faceva arrivare di lato, in orizzontale: scivolava di fianco e si
// perdeva l'idea del foglio di carta che si arriccia e viene premuto (Giulia, 16/10)
function fuoriFinestra(el, risalita = 0){
  const r = el.getBoundingClientRect(), dy = -(r.bottom + 40 + risalita);
  return `translate(${-dy * POSTIT_PENDENZA}px, ${dy}px)`;
}
const POSTIT_SHADOW = 'drop-shadow(2px 3px 3px rgba(64,64,64,.25)) drop-shadow(5px 10px 14px rgba(64,64,64,.15))';
let postitAnim = null, postitOut = null;
// toglie le fasce di animazioni in corso (entrata e uscita) e rimette visibile il vero #read-body
function cancelPostit(){
  if(postitAnim){ postitAnim.remove(); postitAnim = null; }
  if(postitOut){ postitOut.remove(); postitOut = null; }
  readBody.style.visibility = '';
}
// ridisegna il #read-body di adesso come catena di fasce incernierate (vedi sopra)
function costruisciFasce(contenitore){
  const w = readBody.offsetWidth, h = readBody.offsetHeight;
  if(!w || !h) return null;
  const bandH = h / POSTIT_BANDS;
  // le fasce stanno nel contenitore (#read-panel all'entrata, #scene all'uscita), il post-it
  // dentro la colonna #read-head: posizione misurata rispetto al contenitore. In colonna il
  // pannello non parte più da 0,0 della scena, quindi il contenitore conta.
  const rb = readBody.getBoundingClientRect(), rp = contenitore.getBoundingClientRect();
  const wrap = document.createElement('div');
  wrap.style.cssText = `position:absolute;left:${rb.left - rp.left}px;top:${rb.top - rp.top}px;` +
    `width:${w}px;height:${h}px;perspective:900px;pointer-events:none`;
  const joints = [];
  let parent = wrap;
  for(let i = 0; i < POSTIT_BANDS; i++){
    const band = document.createElement('div');
    // will-change: ogni fascia ha il suo strato sulla scheda grafica, che la ruota senza ridipingerla
    band.style.cssText = `position:absolute;left:0;top:${i ? bandH : 0}px;width:${w}px;height:${bandH}px;` +
      'transform-style:preserve-3d;transform-origin:top center;will-change:transform';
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
function staccaPostit(risalita = 0){
  const inCorso = postitAnim; // un'entrata a metà: si stacca comunque dal foglio pieno
  if(postitAnim){ postitAnim.remove(); postitAnim = null; }
  if(postitOut){ postitOut.remove(); postitOut = null; }
  if(REDUCED || readBody.style.visibility === 'hidden' && !inCorso) return;
  readBody.style.visibility = '';
  const f = costruisciFasce(readPanel.parentNode);
  if(!f) return;
  const { wrap, joints } = f;
  // niente dissolvenza: il foglietto sta fuori da #read-panel (i cui figli sfumano con
  // .swapping), nella scena che lo contiene, misurato rispetto a lei; il
  // colore del testo, che prima ereditava dal pannello, va ripreso a mano.
  wrap.classList.add('postit-uscita');
  wrap.style.filter = POSTIT_SHADOW; // fissa: animare il filtro lo ridipinge a ogni fotogramma
  wrap.style.color = getComputedStyle(readPanel).color;
  readPanel.parentNode.appendChild(wrap);
  readBody.style.visibility = 'hidden';
  postitOut = wrap;
  const n = POSTIT_BANDS - 1;
  joints.forEach((band, j) => {
    if(j === 0) return; // bordo adesivo: cede per ultimo, con la salita d'insieme
    band.animate([{ transform: 'rotateX(0deg)' },
                  { transform: `rotateX(${POSTIT_PEEL_DEG * j}deg)` }], // positivo: verso chi guarda
                 { duration: POSTIT_OUT_MS, delay: (n - j) * POSTIT_OUT_STAGGER_MS,
                   easing: POSTIT_OUT_EASE, fill: 'forwards' });
  });
  wrap.animate([{ transform: 'translate(0, 0)' }, { transform: fuoriFinestra(wrap, risalita) }],
               { duration: POSTIT_VIA_MS, delay: POSTIT_VIA_DOPO, easing: POSTIT_VIA_EASE, fill: 'forwards' })
    .finished.then(() => { if(postitOut === wrap){ wrap.remove(); postitOut = null; } });
}
function stickPostit(){
  cancelPostit();
  if(REDUCED) return; // resta la sola dissolvenza già esistente
  const f = costruisciFasce(readPanel);
  if(!f) return;
  const { wrap, joints } = f;
  // l'ombra c'è per tutta l'entrata e segue la curva del foglio: prima mancava e arrivava solo
  // alla fine, quando le fasce lasciavano il posto al post-it vero
  wrap.style.filter = POSTIT_SHADOW;
  readPanel.appendChild(wrap);
  readBody.style.visibility = 'hidden';
  postitAnim = wrap;

  // arriva da fuori in linea retta, arricciato; l'appiattimento parte verso la fine del volo
  wrap.animate([{ transform: fuoriFinestra(wrap) }, { transform: 'translate(0, 0)' }],
               { duration: POSTIT_VOLO_MS, easing: POSTIT_VOLO_EASE, fill: 'backwards' });
  const preme = POSTIT_VOLO_MS * POSTIT_PREME_DOPO;
  let last = null;
  joints.forEach((band, j) => {
    if(j === 0) return; // bordo adesivo: fermo
    last = band.animate([{ transform: `rotateX(${POSTIT_CURL_DEG * j}deg)` }, // positivo: verso chi guarda
                         { transform: 'rotateX(0deg)' }],
                        { duration: POSTIT_MS, delay: preme + j * POSTIT_STAGGER_MS, easing: POSTIT_EASE, fill: 'backwards' });
  });
  last.finished.then(() => {
    if(postitAnim !== wrap) return; // superata da un ingresso successivo
    // fasce e post-it vero sono identici, ombra compresa: il cambio non si vede
    wrap.remove(); postitAnim = null;
    readBody.style.visibility = '';
  });
}
function applyTextFade(){ readPanel.style.setProperty('--read-fade', (TEXT_FADE_MS / 1000).toFixed(2) + 's'); }
// Revisione del 15/10 (movimento): scambio e passaggio diretto nascondono il testo e subito dopo setPanel ci
// scrive il progetto nuovo: la dissolvenza d'uscita mostrava già il titolo nuovo (compariva, spariva e
// tornava a fine volo). Qui il testo vecchio sparisce nello stesso fotogramma, senza transizione; il
// nuovo entra in dissolvenza come prima (mostraLettura).
function nascondiTestoSubito(){
  readPanel.style.setProperty('--read-fade', '0s');
  readPanel.classList.add('swapping');
  void getComputedStyle(readTitle).opacity; // applica l'opacità 0 adesso, senza transizione
  applyTextFade();
}

// --- swap lettura <-> preview -------------------------------------------------
// Una sola sequenza continua: l'immagine in lettura torna thumb e la thumb scelta sale in lettura
// NELLO STESSO movimento, incrociandosi, con un'unica curva che accelera e rallenta dolcemente.
// Prima erano due fasi in fila (la prima frenava fino a fermarsi, la seconda ripartiva da ferma)
// e a metà la thumb entrante saltava sopra l'uscente appena atterrata: il doppio scatto visto
// alla revisione. Cornici e tratteggiate seguono le due immagini per tutto il tragitto.
let readSwap = null; // { from, to, outRect, inRect, start }
const SWAP_MS = 750;
// Revisione del 15/10 (movimento): nella colonna lo scambio tra thumb aspetta che il post-it vecchio abbia
// cominciato ad andarsene, prima che le due foto si incrocino e la pagina risalga
const SCAMBIO_ATTESA_COLONNA = 150;
const easeInOutCubic = t => t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2;
const lerpRect = (a, b, t) => ({ x: a.x+(b.x-a.x)*t, y: a.y+(b.y-a.y)*t,
                                 w: a.w+(b.w-a.w)*t, h: a.h+(b.h-a.h)*t });
// rect dello slot i sull'anello del cerchio in focus, com'è ADESSO: segue focusT,
// quindi a focusT=0 è esattamente il projectDot del livello 1.
function focusSlotRect(n, i, now){
  const ring = PROJECT_RING_R + (raggioArco(n) - PROJECT_RING_R) * focusT;
  const p = projectSlotPoints(n, now, ring)[i];
  const dotSize = DOT_SIZE * IMG_BASE / IMG_BASE_DEFAULT;
  const size = n.daCentro ? thumbSize(n) * focusT : dotSize + (thumbSize(n) - dotSize) * focusT;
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
  // Revisione del 13/10: nella colonna la thumb toccata sta in fondo e la foto in cima: la pagina risale insieme
  // allo scambio (stessa durata), e la foto nuova si posa davanti agli occhi
  const risalita = colonna ? Math.max(scrollY, 0) : 0;
  staccaPostit(risalita); // prima di setPanel: si stacca il post-it col testo del progetto uscente
  // Revisione del 15/10 (movimento): nella colonna prima esce il post-it vecchio, poi le foto si incrociano e
  // la pagina risale (SCAMBIO_ATTESA_COLONNA): prima partivano tutti insieme
  const attesa = colonna && !REDUCED ? SCAMBIO_ATTESA_COLONNA : 0;
  if(risalita) riportaSu(SWAP_MS, attesa);
  nascondiTestoSubito(); // il testo esce subito; il media lo nasconde render()
  setPanel(n, i); // contenuto nuovo già impostato (nascosto) -> layout misurabile
  let inRect = rectToVB(readMedia().getBoundingClientRect());
  if(!(inRect.w > 4 && inRect.h > 4)) inRect = mediaBox(IMG_RATIO[n.images[i]]); // non ancora misurabile: stima dal ratio
  readSwap = { from, to: i, outRect, inRect, start: performance.now() + attesa };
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
// Revisione del 16/10: un'<image> per fotogramma, sovrapposte; si vede solo quella di gifIdx (mostraFotogramma).
// Prima un'unica <image> cambiava href a ogni fotogramma: sui telefoni il browser a volte non aveva
// pronta l'immagine nuova e per qualche istante il cerchio giallo restava vuoto
const logoImg = document.createElementNS(svgNS, 'g');
logoImg.setAttribute('clip-path', 'url(#logoClip)');
const logoFotogrammi = LOGO_FRAMES.map((src, i) => {
  const im = document.createElementNS(svgNS, 'image');
  im.setAttribute('href', src);
  im.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  im.style.visibility = i ? 'hidden' : '';
  logoImg.appendChild(im);
  return im;
});
function mostraFotogramma(prima, dopo){
  logoFotogrammi[prima].style.visibility = 'hidden';
  logoFotogrammi[dopo].style.visibility = '';
}
logoLayer.appendChild(logoImg);
// il bordo del nodo-logo non è un path rough: è lo scarabocchio vivo (in
// fondo al file) disegnato però in questa polyline SVG, non su un canvas sopra lo
// stage: su canvas coprirebbe le immagini (projectDot / lettura) al livello 2.

const labelLayer = mkLayer();
// Revisione del 13/10 (audit): i nomi disegnati accanto e dentro i cerchi li dice già il nome del pulsante ("Open VJ"):
// nascosti al lettore di schermo, che li leggeva due volte
labelLayer.setAttribute('aria-hidden', 'true');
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
// Revisione del 13/10 (audit): dietro ogni thumb un'area di tocco quadrata e trasparente, larga quanto il lato più
// lungo e mai meno di 44px: su iPhone SE le thumb orizzontali erano alte 32px. Sta sotto le immagini
// (che restano toccabili e raggiungibili col Tab come prima), la posiziona drawBoil.
const thumbHitLayer = document.createElementNS(svgNS, 'g');
projectLayer.before(thumbHitLayer);
NODES.forEach(n => {
  n.hitThumbs = n.images.map((file, i) => {
    const r = document.createElementNS(svgNS, 'rect');
    r.setAttribute('fill', 'transparent');
    r.setAttribute('aria-hidden', 'true');
    r.style.cssText = 'display:none;pointer-events:all;cursor:pointer';
    r.addEventListener('click', () => chiediSwap(n, i));
    thumbHitLayer.appendChild(r);
    return r;
  });
});

// font delle etichette e del titolo in lettura: "Headline" di Giulia (@font-face in index.html; i
// segni che non ha cadono su "Special Elite"). Un solo font, una sola taglia.
const LABEL_FONT = 'Headline';
// Revisione del 12/10: +2px. Nella colonna un'unità del viewBox vale ~0,72px (390px / 540): +3 unità
const LABEL_FONT_SIZE = 22, LABEL_FONT_SIZE_COLONNA = 23;
const READ_TITLE_FONT_SIZE = 42; // scollegato da LABEL_FONT_SIZE: taratura a occhio separata
const textMs = 1000 / 15; // fps del jitter delle etichette
let lastText = 0;
const corpoEtichetta = () => colonna ? LABEL_FONT_SIZE_COLONNA : LABEL_FONT_SIZE; // drawBoil lo scala sui satelliti

NODES.forEach(n => {
  const t = document.createElementNS(svgNS, 'text');
  t.setAttribute('x', n.x); t.setAttribute('y', n.y + 6);
  t.setAttribute('text-anchor', 'middle');
  t.textContent = n.name;
  labelLayer.appendChild(t);
  n.labelEl = t;
});
function applyFont(){
  NODES.forEach(n => { n.labelEl.style.font = `600 ${LABEL_FONT_SIZE}px "${LABEL_FONT}", "Special Elite", cursive`; });
  // la grandezza del titolo sta nel CSS (clamp sulla larghezza della scena, max READ_TITLE_FONT_SIZE)
  readTitle.style.fontFamily = `"${LABEL_FONT}", "Special Elite", cursive`;
  readTitle.style.fontWeight = '700';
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
  const spin = REDUCED ? 0 : (amb(now) / 1000) * ORBIT_SPEED;
  const orbitA = s.baseA + spin;
  if(n !== focusNode) return orbitA;
  // al livello 2 le thumb scivolano dall'orbita del livello 1 al loro posto sull'anello
  // condiviso con About (con focusT), poi girano con lui
  return mescolaAngolo(orbitA, angoloThumb(n, n.projectSlots.indexOf(s), now), focusT);
}
// Posto di una thumb come se n fosse in focus, con un peso 0..1 (0 = al centro del cerchio): le thumb
// escono dal centro del nuovo cerchio in focus e rientrano in quello vecchio (cambiaFocus)
function puntoThumb(n, i, now, peso){
  const a = angoloThumb(n, i, now), r = raggioArco(n) * peso;
  return { dx: Math.cos(a), dy: Math.sin(a), sx: n.x + r * Math.cos(a), sy: n.y + r * Math.sin(a) };
}
function projectSlotPoints(n, now, ring = PROJECT_RING_R){
  // passaggio diretto: le thumb del nuovo cerchio in focus escono dal suo centro (con focusT)
  if(n === focusNode && n.daCentro) return n.projectSlots.map((s, i) => ({ ...s, ...puntoThumb(n, i, now, focusT) }));
  return n.projectSlots.map(s => {
    const a = projectSlotAngle(n, s, now);
    const dx = Math.cos(a), dy = Math.sin(a);
    return { ...s, dx, dy, sx: n.x + ring * dx, sy: n.y + ring * dy };
  });
}

// Cornici e tratteggiate delle immagini, in un punto solo: così la foto in lettura, le thumb e
// quelle in volo tra i due posti hanno lo stesso tratto, e passano dall'una all'altra forma senza
// salti. m = quanto l'immagine è "foto in lettura" (1) invece che thumb o projectDot (0).
const PAD_LETTURA = 8; // la cornice della foto in lettura sta un filo fuori dall'immagine
let rectInVolo = null;  // dove sta adesso l'immagine in volo d'ingresso/chiusura (per reverseFocus)
function cornice(r, pad, seed, op){
  const el = rc.rectangle(r.x - pad, r.y - pad, r.w + 2*pad, r.h + 2*pad, {
    stroke:'#404040', strokeWidth:1.5, roughness:1.6, bowing:1.5,
    seed: boilSeed + seed, disableMultiStroke: true
  });
  getPaths(el).forEach(pp => pp.style.opacity = op);
  boilLayer.appendChild(el);
}
// tratteggiata dal bordo del cerchio F al bordo dell'immagine r. Sulle thumb l'arrivo sta lungo la
// direzione dal cerchio, sulla foto è il punto del bordo per componenti (com'era): m passa dall'uno
// all'altro, la partenza sul cerchio punta sempre all'arrivo.
function tratteggiata(F, r, m, seed, op, strato = boilLayer){
  const vr = R * F.scale;
  const cx = r.x + r.w/2, cy = r.y + r.h/2;
  const ed = Math.hypot(cx - F.x, cy - F.y) || 1, ux = (cx - F.x) / ed, uy = (cy - F.y) / ed;
  const off = (Math.abs(ux)*r.w + Math.abs(uy)*r.h) / 2;
  const px = cx - ux * (off + (r.w/2 - off) * m), py = cy - uy * (off + (r.h/2 - off) * m);
  const d = Math.hypot(px - F.x, py - F.y) || 1;
  const ln = rc.line(F.x + vr*(px - F.x)/d, F.y + vr*(py - F.y)/d, px, py, {
    stroke:'#404040', strokeWidth:2.5, roughness:2.2, bowing:2.5,
    seed: boilSeed + seed, disableMultiStroke: true
  });
  getPaths(ln).forEach(pp => { pp.style.strokeDasharray = '9 7'; pp.style.opacity = op; });
  strato.appendChild(ln);
}

// Passaggio diretto (cambiaFocus): il vecchio cerchio in focus ritira le thumb dentro di sé mentre
// rimpicciolisce (col suo stesso avanzamento, focusT), e la foto che era in lettura ci torna dentro
// con la curva del volo d'ingresso. Cornici e tratteggiate le seguono e si spengono con loro.
function disegnaRitiro(n, now){
  const peso = 1 - focusT;
  const tv = easeInOutCubic(clamp((now - cambio.start) / INTRO_A_MS, 0, 1));
  n.projectSlots.forEach((s, i) => {
    const el = n.projectEls[i];
    el.style.pointerEvents = 'none';
    if(el.getAttribute('tabindex') !== '-1') el.setAttribute('tabindex', '-1');
    let rect, m = 0, op = peso;
    if(i === cambio.idx){ // la foto in lettura torna al centro del suo cerchio
      if(tv >= 1){ el.style.display = 'none'; return; }
      rect = lerpRect(cambio.outRect, { x: n.x, y: n.y, w: 0, h: 0 }, tv);
      m = 1 - tv; op = 1 - tv;
      if(el.nextSibling) projectLayer.appendChild(el); // sopra le altre immagini
    } else {
      if(peso <= 0.02){ el.style.display = 'none'; return; }
      const p = puntoThumb(n, i, now, peso);
      const k = thumbSize(n) * peso / Math.max(s.im.w, s.im.h), pw = s.im.w * k, ph = s.im.h * k;
      rect = { x: p.sx - pw/2, y: p.sy - ph/2, w: pw, h: ph };
    }
    el.style.display = '';
    el.style.opacity = 1;
    el.setAttribute('x', rect.x); el.setAttribute('y', rect.y);
    el.setAttribute('width', rect.w); el.setAttribute('height', rect.h);
    cornice(rect, PAD_LETTURA * m, n.seedBase + i*13, 1);
    tratteggiata(n, rect, m, n.seedBase + (i === cambio.idx ? 71 : i*29 + 5), op);
  });
}

function drawBoil(now){
  boilLayer.replaceChildren();
  NODES.forEach(n => n.hitThumbs.forEach(r => { if(r.style.display !== 'none') r.style.display = 'none'; })); // revisione del 13/10 (audit)
  letturaLinkLayer.replaceChildren();
  // scambio: un solo avanzamento s (0 -> 1) per le due immagini che si incrociano
  const sw = readSwap ? { s: easeInOutCubic(clamp((now - readSwap.start) / SWAP_MS, 0, 1)) } : null;
  // ingresso (dot -> foto) e chiusura (foto -> dot, rect vivo: a focusT=0 coincide col puntino
  // sull'anello del livello 1). Curva che parte e arriva dolce: prima era lineare e si fermava di colpo.
  let ir = null;
  if(intro){
    const t = easeInOutCubic(clamp((now - intro.start) / INTRO_A_MS, 0, 1));
    // passaggio diretto (cambiaFocus): la foto nuova esce dal centro del nuovo cerchio, che si muove
    const r0 = intro.daCentro ? { x: intro.daCentro.x, y: intro.daCentro.y, w: 0, h: 0 } : intro.rect0;
    ir = intro.out ? { img: lerpRect(intro.rect1, focusSlotRect(focusNode, readIdx, now), t), m: 1 - t }
                   : { img: lerpRect(r0, intro.rect1, t), m: t };
  }
  rectInVolo = ir ? ir.img : null;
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
    // tornato seme di hubNode (una categoria in focus). Con About in focus le categorie restano
    // satelliti con l'iniziale: si toccano e portano al loro livello 2 (revisione del 30/09).
    const isSeed = focusNode && n !== focusNode && n !== hubNode && focusNode !== hubNode;
    const isFocus = n === focusNode;
    // passaggio diretto: il vecchio cerchio in focus ritira dentro di sé le thumb e la foto in lettura
    const ritiro = cambio && n === cambio.vecchio;
    if(ritiro) disegnaRitiro(n, now);
    // niente preview sui cerchi rimpiccioliti né sul logo del livello 0; al livello 1
    // anche About ha il suo projectDot (il ritratto) in orbita come le categorie. Il nuovo cerchio
    // di un passaggio diretto le mostra da subito: gli escono dal centro mentre cresce.
    const showProjects = !ritiro && (n !== hubNode || level !== 0) && (vr >= R*0.5 || (isFocus && (n.daCentro || zc.f > 0)));
    if(!ritiro) n.projectEls.forEach(el => { el.style.display = showProjects ? '' : 'none'; });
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
        // scambio: l'uscente (foto -> posto della thumb scelta) e l'entrante (posto -> foto)
        // viaggiano insieme sulla stessa curva; posto vivo, così seguono il galleggiamento.
        // Cornice e tratteggiata cambiano forma con loro (m), da thumb a foto e viceversa.
        if(sw && isFocus && (i === readSwap.from || i === readSwap.to)){
          const k = thumbSize(n) / Math.max(p.im.w, p.im.h), pw = p.im.w * k, ph = p.im.h * k;
          const slot = { x: p.sx - pw/2, y: p.sy - ph/2, w: pw, h: ph };
          const entra = i === readSwap.to, m = entra ? sw.s : 1 - sw.s;
          const rect = entra ? lerpRect(slot, readSwap.inRect, sw.s) : lerpRect(readSwap.outRect, slot, sw.s);
          el0.style.display = '';
          el0.style.opacity = 1;
          el0.style.pointerEvents = 'none';
          el0.setAttribute('x', rect.x); el0.setAttribute('y', rect.y);
          el0.setAttribute('width', rect.w); el0.setAttribute('height', rect.h);
          cornice(rect, PAD_LETTURA * m, n.seedBase + i*13, 1);
          tratteggiata(n, rect, m, n.seedBase + i*29 + 5, focusT);
          return;
        }
        // la foto in lettura non sta sull'anello; a chiusura finita è di nuovo un projectDot
        if(isFocus && !sw && focusDir === 1 && i === readIdx){ el0.style.display = 'none'; return; }
        const im = p.im;
        const full = Math.max(im.w, im.h);
        const dotSize = DOT_SIZE * IMG_BASE / IMG_BASE_DEFAULT;
        const size = !isFocus ? dotSize
                   : n.daCentro ? thumbSize(n) * focusT // passaggio diretto: crescono dal centro
                   : dotSize + (thumbSize(n) - dotSize) * focusT;
        const k = size / full;
        const pw = im.w * k, ph = im.h * k;
        // tratteggiata dal bordo di F al bordo interno dell'immagine (solo livello 2); con lo zoom
        // aperto si spegne mentre la thumb si stringe (catena, zc.t)
        const opTratto = focusT * (1 - zc.t);
        if(isFocus && opTratto > 0.02)
          tratteggiata(n, { x: p.sx - pw/2, y: p.sy - ph/2, w: pw, h: ph }, 0, n.seedBase + i*29 + 5, opTratto);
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
        if(cliccabile){ // revisione del 13/10 (audit): area di tocco quadrata, almeno 44px
          const lato = Math.max(pw, ph, 2 * TOCCO_MIN_PX * W / (svg.clientWidth || W)), hr = n.hitThumbs[i];
          hr.setAttribute('x', p.sx - lato/2); hr.setAttribute('y', p.sy - lato/2);
          hr.setAttribute('width', lato); hr.setAttribute('height', lato);
          hr.style.display = '';
        }
        cornice({ x: p.sx - pw/2, y: p.sy - ph/2, w: pw, h: ph }, 0, n.seedBase + i*13, op);
      });
      // nello scambio l'entrante passa sopra l'uscente per tutto il tragitto (prima i due si
      // scambiavano di strato a metà, ed era uno scatto)
      if(sw && isFocus){
        projectLayer.appendChild(n.projectEls[readSwap.from]);
        projectLayer.appendChild(n.projectEls[readSwap.to]);
      }
    }
    // About: sfondo giallo (DISC_FILL) mentre il logo è visibile, poi vira al viola idle.
    // Finché il bordo di hubNode è il tratto vivo (livello 0 e passata di chiusura
    // in corso) il boil rough del bordo è spento: resta solo sul riempimento. Chiusa
    // la passata (scribbleClosed) il bordo passa al cerchio rough, come i categoryNode.
    // Passaggio diretto: il vecchio cerchio in focus passa dal corallo al suo colore mentre
    // rimpicciolisce (prima saltava al viola al tocco); il nuovo è corallo da subito, come al clic.
    const base = ritiro ? hexLerp(COLORS.selected, COLORS[state], focusT) : COLORS[state];
    const fill = n === hubNode ? hexLerp(base, DISC_FILL, logoOpacity) : base;
    const stroke = (n === hubNode && logoOpacity > 0.01 && !scribbleClosed) ? 'none' : '#404040';
    // curveFitting 0.99 (default 0.95): con roughness 2.2 rough.js può variare ciascun
    // raggio dell'ellisse fino a ~±11% e il cerchio diventava ovale a ogni scatto; così
    // resta entro ~±3%. Il tremolio del tratto (roughness) non cambia.
    const circleEl = rc.circle(n.x, n.y, vr*2, {
      fill, fillStyle:'solid', stroke, strokeWidth:2.5,
      roughness:2.2, bowing:3, curveFitting:0.99, seed: boilSeed + n.seedBase
    });
    boilLayer.appendChild(circleEl);
    // da satellite l'etichetta si riduce all'iniziale della categoria e rimpicciolisce
    // col cerchio (About non ha etichetta: al suo posto resta il logo)
    // "VJ" resta intero: una lettera sola non si riconoscerebbe
    const iniziale = n.name.length > 2 ? n.name[0] : n.name;
    let testo, txtOp, scura, icona;
    if(cambio && n !== hubNode){
      // passaggio diretto: ognuno passa dal ruolo di prima (cambio.ruoli) a quello nuovo. Se cambia,
      // l'etichetta si spegne e si riaccende attorno a metà (come cambioNome), col testo nuovo
      const da = cambio.ruoli.get(n), a = ruoloDi(n, focusNode), r = focusT < 0.5 ? da : a;
      testo = r === 'focus' ? n.name : iniziale;
      txtOp = clamp(n.morphT, 0, 1) * (r === 'seme' ? 0 : 1) * (da === a ? 1 : clamp(Math.abs(focusT - 0.5) * 5, 0, 1));
      scura = r === 'focus' || state !== 'idle'; // scura sul corallo
      icona = r === 'focus';
    } else {
      testo = isSat ? iniziale : n.name;
      // i semi non hanno etichetta (come al livello 0): svanisce mentre rimpicciolisce. Sui cerchi
      // che diventano satelliti il nome lascia il posto all'iniziale a metà transizione: l'etichetta
      // si spegne e si riaccende attorno a quel punto invece di cambiare testo di colpo.
      const cambioNome = focusNode && n !== focusNode ? clamp(Math.abs(focusT - 0.5) * 5, 0, 1) : 1;
      txtOp = n === hubNode ? aboutLabelOpacity
                            : clamp(n.morphT, 0, 1) * (isSeed ? 1 - focusT : 1) * cambioNome;
      scura = state !== 'idle';
      // About ha il "−" solo in focus (attivo) e, nel passaggio diretto, finché lascia il centro
      // il cerchio in focus stretto dallo zoom (catena, zc.f) è grande come un satellite: niente "−"
      icona = (n !== hubNode || n === focusNode || (ritiro && focusT < 0.5)) && !isSat
              && !(cambio && n === focusNode && focusT < 0.5) && !(isFocus && zc.f > 0.5);
    }
    // Satellite o seme toccabile in hover (o col focus da tastiera): il nome per intero accanto al
    // cerchio, a matita, invece che dentro (revisione dell'01/10)
    const toccabile = !cambio && level === 2 && n !== focusNode && satelliteToccabile(n);
    const nomeFisso = toccabile && SENZA_HOVER.matches;
    const nomeFuori = toccabile && n.hovering;
    if(nomeFisso){
      testo = n.name; icona = false;
      const corpo = colonna ? 25 : 20;
      n.labelEl.setAttribute('text-anchor', 'middle');
      n.labelEl.style.fill = '#404040';
      n.labelEl.style.fontSize = corpo + 'px';
      if(n.labelEl.textContent !== testo) n.labelEl.textContent = testo;
      const p = posNomeFisso(n, vr, corpo);
      n.labelEl.setAttribute('x', p.x);
      n.labelEl.setAttribute('y', p.y);
      // compare mentre il cerchio finisce di posarsi (satelliteToccabile parte da focusT 0,9)
      txtOp = p.op * clamp((focusT - 0.9) / 0.1, 0, 1);
    } else if(nomeFuori){
      testo = n.name; txtOp = 1; icona = false;
      n.labelEl.setAttribute('x', n.x + vr + 6);
      n.labelEl.setAttribute('text-anchor', 'start');
      n.labelEl.style.fill = '#404040';
      n.labelEl.style.fontSize = (colonna ? 25 : 20) + 'px';
    } else {
      n.labelEl.setAttribute('text-anchor', 'middle');
      n.labelEl.style.fill = scura ? '#1a1a1a' : '#ffffff';
      // decimi di px, non px interi: arrotondata, l'etichetta scalava a gradini mentre il cerchio
      // rimpiccioliva
      n.labelEl.style.fontSize = (corpoEtichetta() * Math.min(1, n.scale * 1.6)).toFixed(1) + 'px';
    }
    if(n.labelEl.textContent !== testo) n.labelEl.textContent = testo;
    n.labelEl.style.opacity = txtOp;
    // icona +/− in alto a destra dentro il cerchio (non su About, non sui satelliti:
    // non ci starebbe). In hover lampeggia alternando due colori. Il "−" del cerchio in focus
    // lampeggia da solo, MENO_ATTESA dopo che si è posato: indica dove si chiude il livello 2.
    // Fermo mentre si esce, nel passaggio diretto e con lo zoom.
    if(txtOp > 0.02 && level !== 0 && icona){
      const s = vr * 0.16, ix = n.x + vr * 0.48, iy = n.y - vr * 0.48;
      const segs = [[ix - s, iy, ix + s, iy]];
      if(!nodeOpen(n)) segs.push([ix, iy - s, ix, iy + s]);
      const invitoChiudi = n === focusNode && focusDir === 1 && !cambio && !zoom
                           && now - focusStart > GROW_MS + MENO_ATTESA;
      const blinkOn = (state === 'hover' || invitoChiudi) && !REDUCED && !pausa
                      && Math.floor(now / BLINK_MS) % 2 === 1;
      const col = blinkOn ? ICON_BLINK : (scura ? '#1a1a1a' : '#ffffff');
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

  // cornice e tratteggiata della foto in lettura (il pannello non ha bordo). Ingresso e chiusura:
  // seguono l'immagine che vola (ir), e la cornice si allarga/stringe da quella del dot a quella
  // della foto. Lettura ferma: agganciate al rect reale del media, così seguono anche lo
  // scorrimento. Nello scambio le disegna il ciclo delle thumb, per le due immagini in volo.
  // La cornice è sempre piena: prima sfumava con focusT e, al passaggio dalla copia SVG alla foto
  // HTML, calava di colpo al 87%.
  // Con lo zoom aperto la cornice la disegna lo zoom (sopra il velo): qui niente, né tratteggiata.
  if(focusNode && !sw && !zoom && (intro || (focusDir === 1 && focusT > 0.02))){
    let rect = null, m = 1;
    if(ir){ rect = ir.img; m = ir.m; }
    else {
      const r = readMedia().getBoundingClientRect(); // lettura ferma: rect vivo dell'immagine
      if(r.width > 4 && r.height > 4) rect = rectToVB(r);
    }
    if(rect){
      cornice(rect, PAD_LETTURA * m, focusNode.seedBase + readIdx*13, 1);
      tratteggiata(focusNode, rect, m, focusNode.seedBase + 71, focusT, letturaLinkLayer);
    }
  }
  mascheraLettura();
}

// Revisione del 13/10: nella colonna la tratteggiata dal cerchio in focus (in fondo) alla foto (in cima) scende al
// centro della pagina e attraversa titolo, meta e post-it. Il post-it, foglio vero sopra la scena, la
// copre da solo: la linea gli passa sotto e riemerge dal suo bordo basso. Titolo e meta invece sono
// inchiostro sul foglio come lei: lì la linea si interrompe, con un po' d'aria attorno alle lettere,
// come quando si scrive sopra un tratto lasciando lo spazio. La maschera si aggiorna a ogni
// fotogramma (le scritte cambiano col progetto); mentre titolo e meta sono nascosti (ingresso,
// scambio, chiusura) la linea resta intera. Stessa regola per i nomi fissi di About e dei semi, che le
// passano davanti quando il grappolo gira in cima all'orbita, e che la tratteggiata tra il cerchio in
// focus e About (l1LinkLayer) attraversa quando un seme sta tra i due.
const MASCHERA_ARIA = 10; // unità del viewBox attorno a titolo e meta
const mascheraEl = document.createElementNS(svgNS, 'mask');
mascheraEl.id = 'lineaSottoTesto';
mascheraEl.setAttribute('maskUnits', 'userSpaceOnUse');
defs.appendChild(mascheraEl);
const mascheraFondo = document.createElementNS(svgNS, 'rect');
mascheraFondo.setAttribute('fill', '#fff');
mascheraEl.appendChild(mascheraFondo);
const mascheraBuchi = [readTitle, readMeta, ...NODES].map(() => {
  const r = document.createElementNS(svgNS, 'rect');
  r.setAttribute('fill', '#000');
  r.setAttribute('rx', 6);
  mascheraEl.appendChild(r);
  return r;
});
function mascheraLettura(){
  const attiva = colonna && focusNode;
  const strati = [letturaLinkLayer, l1LinkLayer];
  if(!attiva){
    strati.forEach(g => { if(g.hasAttribute('mask')) g.removeAttribute('mask'); });
    return;
  }
  // il fondo copre tutta la scena, con margine: la tratteggiata non ne esce mai
  mascheraFondo.setAttribute('x', -100); mascheraFondo.setAttribute('y', -100);
  mascheraFondo.setAttribute('width', W + 200); mascheraFondo.setAttribute('height', vbH + 200);
  const buco = (b, r) => {
    b.setAttribute('x', r.x - MASCHERA_ARIA); b.setAttribute('y', r.y - MASCHERA_ARIA / 2);
    b.setAttribute('width', Math.max(0, r.w + 2 * MASCHERA_ARIA)); b.setAttribute('height', Math.max(0, r.h + MASCHERA_ARIA));
  };
  const nulla = { x: 0, y: 0, w: -2 * MASCHERA_ARIA, h: -MASCHERA_ARIA };
  const testoVisibile = !readPanel.classList.contains('swapping');
  [readTitle, readMeta].forEach((el, k) => buco(mascheraBuchi[k], testoVisibile ? rectToVB(el.getBoundingClientRect()) : nulla));
  // nomi accanto ai cerchi (non quelli dentro: lì la linea non arriva, si ferma al bordo)
  NODES.forEach((n, k) => {
    const fuori = n !== focusNode && satelliteToccabile(n) && SENZA_HOVER.matches && +n.labelEl.style.opacity > 0.05;
    let r = nulla;
    if(fuori){ const bb = n.labelEl.getBBox(); r = { x: bb.x, y: bb.y, w: bb.width, h: bb.height }; }
    buco(mascheraBuchi[2 + k], r);
  });
  strati.forEach(g => { if(!g.hasAttribute('mask')) g.setAttribute('mask', 'url(#lineaSottoTesto)'); });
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
    // Con About in focus le tratteggiate verso le categorie (ora satelliti navigabili) spariscono,
    // sul desktop come nella colonna (revisione del 30/09)
    const fade = focusNode && (focusNode === hubNode || b !== focusNode);
    // con lo zoom aperto anche quella verso il cerchio in focus sparisce, mentre About si avvicina (zc.a)
    let op = clamp(b.morphT, 0, 1) * (fade ? 1 - focusT : 1) * (1 - zc.a);
    // passaggio diretto: si vede solo la tratteggiata verso la categoria in focus. Passa da com'era
    // col vecchio cerchio a come sarà col nuovo, con lo stesso avanzamento dei cerchi
    if(cambio){
      const vis = F => F && F !== hubNode && b === F ? 1 : 0;
      op = clamp(b.morphT, 0, 1) * (vis(cambio.vecchio) + (vis(focusNode) - vis(cambio.vecchio)) * focusT);
    }
    getPaths(el).forEach(pp => { pp.style.strokeDasharray = '9 7'; pp.style.opacity = op; });
    l1LinkLayer.appendChild(el);
  });
}

function updateLogo(now){
  const vr = R * hubNode.scale;
  const cr = vr * 0.92;             // footprint del logo entro il disco (piccolo margine dal bordo boil)
  const lr = cr / Math.SQRT2;       // il png è quadrato: inscritto nel cerchio di clip -> nessun angolo tagliato
  logoClipC.setAttribute('cx', hubNode.x); logoClipC.setAttribute('cy', hubNode.y); logoClipC.setAttribute('r', cr);
  logoFotogrammi.forEach(im => {
    im.setAttribute('x', hubNode.x - lr); im.setAttribute('y', hubNode.y - lr);
    im.setAttribute('width', lr*2); im.setAttribute('height', lr*2);
  });
  logoLayer.style.opacity = logoOpacity;
  // visibility, non display: none (revisione del 16/10). Con display: none il browser può buttare
  // l'immagine decodificata, e quando il logo tornava (chiusura di About) il cerchio restava vuoto
  logoLayer.style.visibility = logoOpacity <= 0.01 ? 'hidden' : '';
}

function render(now){
  // pannello di lettura: c'è per tutto il livello 2. Non sfuma più con focusT: il testo entra ed
  // esce con .swapping, e il media non deve mai essere trasparente (vedi sotto).
  // Revisione del 12/10: prima del viewBox, non in fondo. Nella colonna, a fine chiusura, il pannello che
  // spariva dopo il disegno accorciava la scena con il viewBox ancora lungo: per un fotogramma la
  // costellazione si rimpiccioliva e saltava di lato (su iPad in verticale, 130-290px), poi tornava.
  readPanel.style.display = focusNode ? '' : 'none';
  aggiornaViewBox();
  aspettoAbout();
  NODES.forEach(n => {
    n.labelEl.setAttribute('x', n.x);
    n.labelEl.setAttribute('y', n.y + 6);
    applyJitter(n);
    n.hitEl.setAttribute('cx', n.x);
    n.hitEl.setAttribute('cy', n.y);
    let hr;
    if(level === 0) hr = n === hubNode ? R * hubNode.scale + 8 : 0;
    // in focus si clicca F (chiude) e i satelliti navigabili (portano al loro livello 2): nella
    // colonna il loro cerchio di tocco arriva almeno a 44px
    else if(focusNode) hr = n === focusNode ? R * n.scale + 8
                          : satelliteToccabile(n) ? Math.max(R * n.scale + 8, toccoMin()) : 0;
    else hr = R + 8;
    n.hitEl.setAttribute('r', hr);
  });
  drawBoil(now);
  updateL1Links(now);
  updateLogo(now);
  disegnaCta(now);
  disegnaZoom(now);
  // passaggio di consegne tra la copia SVG in volo e il media HTML: mentre un'immagine vola
  // (ingresso, scambio, chiusura) il media HTML è nascosto, poi ricompare pieno nello stesso
  // fotogramma in cui la copia sparisce. Stesso file, stesso rettangolo: non si vede il cambio.
  // Prima sfumava da 0 in 80 ms mentre la copia era già sparita, e per un istante non c'era niente.
  const inVolo = !!(intro || readSwap);
  const vis = inVolo ? 'hidden' : '';
  const media = readMedia();
  if(media.style.visibility !== vis) media.style.visibility = vis;
  // PROVA video: il loop gira solo mentre la lettura è a video e ferma; parte dal primo
  // fotogramma, identico alla copertina in volo. Con "riduci movimento" non parte mai, in pausa si ferma.
  if(readVideo){
    const videoVisibile = readPanel.style.display !== 'none' && !inVolo;
    if(videoVisibile && readVideo.paused && !REDUCED && !pausa) readVideo.play().catch(() => {});
    else if((!videoVisibile || pausa) && !readVideo.paused) readVideo.pause();
  }
}

let ultimoFrame = null; // Revisione del 13/10: per lo scivolamento della fascia dei nodi (seguiFondo)
function frame(now){
  updateLevel0(now);
  physics(now);
  seguiFondo(ultimoFrame === null ? 0 : now - ultimoFrame);
  ultimoFrame = now;
  updateFocus(now);
  if(intro && !intro.out && now - intro.start >= INTRO_A_MS) finishIntro(); // fase A finita -> dissolvenza testo
  if(readSwap && now - readSwap.start >= SWAP_MS) finishSwap();
  // la FORMA del tratto a mano cambia a 14 fps (boilSeed); le POSIZIONI si
  // aggiornano a ogni fotogramma: stesso seed = stesso tratto, solo spostato,
  // quindi il tremolio resta quello voluto e i movimenti sono fluidi. In pausa tratti,
  // etichette e logo restano fermi; il loop gira comunque per le transizioni dei clic.
  if(!pausa && now - lastDraw >= ms){ boilTick++; boilSeed = seedSparso(boilTick); lastDraw = now; }
  if(!pausa && now - lastText >= textMs){ jitterLabels(); lastText = now; }
  render(now);
  // playback gif ricronometrato: avanza il frame solo mentre il logo è visibile
  if(!pausa && logoOpacity > 0.01 && now - lastGif >= LOGO_FRAME_MS / gifSpeed){
    const prima = gifIdx;
    gifIdx = (gifIdx + 1) % LOGO_FRAMES.length;
    mostraFotogramma(prima, gifIdx);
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
    // al livello 1 tutti i cerchi, al livello 2 i satelliti navigabili si accendono come in hover
    if(level !== 1 && !satelliteToccabile(n)) return;
    // l'hover non chiude l'invito: dopo il clic sul logo il puntatore resta fermo sopra About, e
    // l'invito se ne andrebbe prima di comparire. Lo chiudono clic, trascinamento e tastiera.
    if(e.pointerType === 'mouse' || e.pointerType === 'pen'){ n.hovering = true; sync(n); }
  });
  hit.addEventListener('pointerleave', e => {
    if(e.pointerType === 'mouse' || e.pointerType === 'pen'){ n.hovering = false; sync(n); }
  });
  // Revisione del 12/10: trascinamento col dito (telefono e tablet). touch-action:none sui cerchi SVG non
  // basta (Safari su iOS non lo applica agli elementi interni all'SVG): il tocco partiva come
  // scorrimento della pagina, arrivava pointercancel e il nodo restava fermo. Al livello 1 il
  // touchstart si annulla, così il dito trascina il cerchio; il browser però non manda più il click,
  // e il tocco senza trascinamento apre il livello 2 da fineTrascinamento. Ai livelli 0 e 2 il tocco
  // resta quello normale (al livello 2 la colonna deve poter scorrere anche partendo da un cerchio).
  hit.addEventListener('touchstart', e => { if(level === 1) e.preventDefault(); }, { passive: false });
  hit.addEventListener('pointerdown', e => {
    if(level !== 1) return; // al livello 0: nessun drag, solo il click d'ingresso
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    if(dragNode) return; // un secondo dito non ruba il cerchio al primo
    const p = toSvg(e), tocco = e.pointerType !== 'mouse';
    dragNode = n;
    dragInfo = { offX: n.x - p.x, offY: n.y - p.y, sx: p.x, sy: p.y, curX: n.x, curY: n.y, moved: false,
                 id: e.pointerId, tocco, cx: e.clientX, cy: e.clientY };
    // col dito il cerchio preso si accende come in hover: si vede quale si sta muovendo
    if(tocco){ n.hovering = true; sync(n); }
    e.preventDefault();
  });
  hit.addEventListener('click', e => {
    // il tocco l'ha già gestito fineTrascinamento: un click vero subito dopo sarebbe un doppione
    if(e.isTrusted && performance.now() - toccoGestito < 600) return;
    if(level === 0){ if(n === hubNode) enterLevel1(); return; }
    if(justDragged && performance.now() - justDragged < 250) return;
    if(level === 2){
      // Revisione del 13/10 (audit): dove i cerchi di tocco si sovrappongono vince il più vicino al dito, non quello
      // che sta sopra nel DOM (About, l'ultimo, si prendeva i tocchi destinati ai suoi semi)
      const m = cerchioPiuVicino(n, e);
      if(m === focusNode) alternaLettura();
      else if(satelliteDaAprire(m)) chiediApri(m); // satellite: porta al suo livello 2
      return;
    }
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
  hit.addEventListener('focus', () => {
    if(level === 1 || satelliteToccabile(n)){ n.hovering = true; sync(n); }
    if(level === 1) chiudiCta('apri', 'trascina'); // da tastiera non si trascina: via tutte e due
  });
  hit.addEventListener('blur', () => { n.hovering = false; sync(n); });
  hitLayer.appendChild(hit);
  n.hitEl = hit;
});
svg.appendChild(hitLayer);

// Satelliti e semi che portano al loro livello 2 (revisioni del 30/09 e dell'01/10): al livello 2
// ogni cerchio che non è in focus si tocca (cambiaFocus). "Toccabile" = a transizione finita, per
// clic e hover; durante un passaggio diretto i tocchi vanno in coda.
function satelliteDaAprire(n){
  // revisione dell'01/10: anche i semi (le altre categorie attorno ad About satellite) si toccano
  return level === 2 && !!focusNode && n !== focusNode;
}
function satelliteToccabile(n){
  return satelliteDaAprire(n) && focusDir === 1 && focusT > 0.9 && !cambio;
}
// Revisione del 13/10 (audit): fra i cerchi toccabili del livello 2 il cui cerchio di tocco contiene il punto, quello
// col bordo disegnato più vicino al dito. Invio e Spazio (clic sintetico, senza coordinate) restano
// sul cerchio col focus.
function cerchioPiuVicino(n, e){
  if(!e.isTrusted) return n;
  const p = toSvg(e);
  let meglio = n, dMeglio = Infinity;
  NODES.forEach(o => {
    if(o !== focusNode && !satelliteToccabile(o)) return;
    const r = +o.hitEl.getAttribute('r'), d = Math.hypot(p.x - o.x, p.y - o.y);
    if(r <= 0 || d > r) return;
    const daBordo = d - R * o.scale;
    if(daBordo < dMeglio){ dMeglio = daBordo; meglio = o; }
  });
  return meglio;
}
// Revisione del 12/10: dove sta il nome fisso di un satellite o di un seme (dispositivi senza hover), fuori
// dal cerchio e lontano da quello che gli gira attorno:
// - categoria attorno ad About in focus: sul prolungamento del raggio da About, verso l'esterno;
// - About satellite di una categoria: sul prolungamento del raggio dal cerchio in focus, oltre
//   l'anello dei suoi semi;
// - seme: di fianco, perpendicolare all'asse focus -> About, dalla parte in cui sta il seme. I due
//   semi girano opposti e stanno sempre da parti diverse: i nomi non si incrociano e nessuno finisce
//   sul nome di About o sul cerchio in focus. Quando il seme attraversa l'asse il nome cambia lato:
//   si spegne e si riaccende (op).
function posNomeFisso(n, vr, corpo){
  const largo = larghezzaNome(n, corpo) / 2, alto = corpo * 0.4;
  // centro del nome a distanza d dal centro del cerchio lungo (ux, uy), più l'ingombro del testo
  // in quella direzione; y è la linea di base
  // Se il nome uscirebbe dalla pagina a destra o a sinistra (tablet in orizzontale, About in focus
  // contro il bordo) va sopra o sotto il cerchio.
  const p = paginaVB();
  const fuori = (ux, uy, d) => {
    const k = d + 6 + Math.abs(ux) * largo + Math.abs(uy) * alto, x = n.x + ux * k;
    if(Math.abs(ux) > 0.01 && (x - largo < p.x + 8 || x + largo > p.x + p.w - 8)) return fuori(0, uy < 0 ? -1 : 1, d);
    return { x, y: n.y + uy * k + corpo * 0.35 };
  };
  const F = focusNode;
  if(F === hubNode){
    const dx = n.x - F.x, dy = n.y - F.y, d = Math.hypot(dx, dy) || 1;
    return { ...fuori(dx / d, dy / d, vr), op: 1 };
  }
  const ax = hubNode.x - F.x, ay = hubNode.y - F.y, al = Math.hypot(ax, ay) || 1;
  const ux = ax / al, uy = ay / al;
  if(n === hubNode) return { ...fuori(ux, uy, ingombroHubSat()), op: 1 };
  const sx = n.x - hubNode.x, sy = n.y - hubNode.y, sl = Math.hypot(sx, sy) || 1;
  const seno = (ux * sy - uy * sx) / sl; // seno dell'angolo tra l'asse e il seme
  const lato = seno >= 0 ? 1 : -1;
  return { ...fuori(-uy * lato, ux * lato, vr), op: clamp((Math.abs(seno) - 0.2) / 0.2, 0, 1) };
}
// larghezza del nome per intero al corpo dato, misurata sull'etichetta (che lo mostra già); finché i
// font non sono caricati è una stima e non si tiene
function larghezzaNome(n, corpo){
  const c = n.largNome || (n.largNome = {});
  if(c[corpo]) return c[corpo];
  const w = n.labelEl.getComputedTextLength();
  if(document.fonts.status === 'loaded' && w > 0) c[corpo] = w;
  return w || corpo * 0.55 * n.name.length;
}

// PROVA accessibilità: quali cerchi si raggiungono col Tab e cosa annunciano, per livello.
// Livello 0: solo il logo. Livello 1: tutti. Livello 2: il cerchio in focus, che chiude, e i
// satelliti navigabili, che aprono.
function aggiornaTastiera(){
  NODES.forEach(n => {
    const attivo = level === 1 || (level === 0 && n === hubNode) || (level === 2 && n === focusNode)
                   || satelliteDaAprire(n);
    n.hitEl.setAttribute('tabindex', attivo ? '0' : '-1');
    n.hitEl.setAttribute('aria-hidden', attivo ? 'false' : 'true');
    n.hitEl.setAttribute('aria-label',
      level === 0 ? 'Enter Juga Space' :
      level === 2 && n === focusNode ? `Close ${n.name} and go back to the map` : `Open ${n.name}`);
  });
}
aggiornaTastiera();
// Esc chiude lo zoom se è aperto, altrimenti la lettura (come il clic sul cerchio in focus)
window.addEventListener('keydown', e => {
  if(e.key !== 'Escape') return;
  if(zoom){ chiudiZoom(); return; }
  if(level === 2) chiudiLettura();
});

function enterLevel1(){
  if(level !== 0) return;
  level = 1;
  hubNode.baseY = CENTER.y; // colonna: il logo scende al suo posto nel triangolo
  if(REDUCED){ hubNode.x = hubNode.baseX; hubNode.y = hubNode.baseY; }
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
  // l'invito del livello 0 se ne va; quello del livello 1 aspetta che la costellazione sia aperta
  chiudiCta('logo');
  programmaCta('apri', CTA_DOPO);     // revisione del 15/10 (movimento)
  programmaCta('trascina', CTA_DOPO);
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
  segnaLettura(n); // una voce nella cronologia: il gesto indietro chiude la lettura
  chiudiCta('apri', 'trascina');
  programmaCta('thumb', CTA_DOPO); // "click", appena il cerchio si è posato a vista
  aggiornaTastiera();
  rifocalizza = false; // uno scambio da tastiera rimasto a metà non sposta il focus qui
  // rect di partenza: il projectDot in lettura dov'è adesso, sull'anello del livello 1
  const p0 = projectSlotPoints(n, performance.now())[0];
  const dotSize = DOT_SIZE * IMG_BASE / IMG_BASE_DEFAULT;
  const k0 = dotSize / Math.max(p0.im.w, p0.im.h);
  const w0 = p0.im.w * k0, h0 = p0.im.h * k0;
  setPanel(n, 0); // all'ingresso la prima immagine è in lettura
  readPanel.classList.add('swapping'); // testo nascosto fino alla fase B
  fondoY = null; // Revisione del 13/10: il fondo del pannello (dove va la costellazione) si misura al primo fotogramma
  readPanel.style.display = ''; // serve visibile per misurare il rect d'arrivo
  const rect1 = rectToVB(readMedia().getBoundingClientRect());
  intro = { start: performance.now(),
            rect0: { x: p0.sx - w0/2, y: p0.sy - h0/2, w: w0, h: h0 },
            rect1 };
  // i projectDot restano equispaziati attorno al cerchio come al livello 1: il posto per
  // About sull'anello lo fa angoloThumb (k thumb + About su k+1 posti). Prima qui si
  // riscrivevano gli angoli base su k+1 posti, e tornati al livello 1 i dot restavano
  // sbilanciati, con un buco dove al livello 2 stava About.
  // dal livello 1 tutti partono da scala 1 (sc0: la scala di partenza di updateFocus)
  NODES.forEach(o => { o.pinned = true; o.hovering = false; o.vx = 0; o.vy = 0; o.sc0 = 1; });
  // scarto tra posizione reale e ancora fluttuante al clic: updateFocus parte da qui (niente salto)
  // e ci torna a chiusura finita, dove la fisica lo riassorbe con le sue molle
  NODES.forEach(o => {
    o.dx0 = o.x - (o.tx !== undefined ? o.tx : o.baseX);
    o.dy0 = o.y - (o.ty !== undefined ? o.ty : o.baseY);
  });
  NODES.forEach(o => o.hitEl.style.cursor = (o === n || satelliteDaAprire(o) ? 'pointer' : 'default'));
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
  // un'immagine a metà volo (ingresso o chiusura): il nuovo volo riparte da dov'è. Prima si
  // completava di colpo il volo in corso e l'immagine saltava alla foto piena.
  const volo = intro ? rectInVolo : null;
  const testoMostrato = !readPanel.classList.contains('swapping') || !!postitAnim;
  intro = null;
  if(focusDir === -1){
    // chiusura: il pannello si richiude sull'immagine, che torna projectDot
    // il post-it si stacca (anche se si stava ancora incollando)
    if(testoMostrato) staccaPostit(Math.max(scrollY, 0));
    // PROVA accessibilità: se il focus era su una thumb o nel post-it, che stanno per
    // sparire, torna sul cerchio che si chiude (resta raggiungibile al livello 1). preventScroll:
    // il focus portava la pagina in cima di colpo (da "Go back", in fondo alla colonna); la
    // riporta su riportaSu, insieme alla chiusura
    const att = document.activeElement;
    if(att && (projectLayer.contains(att) || readPanel.contains(att))) focusNode.hitEl.focus({ preventScroll: true });
    riportaSu();
    rifocalizza = false;
    readPanel.classList.add('swapping'); // titolo e testo escono subito
    intro = { start: performance.now(), out: true,
              rect1: volo || rectToVB(readMedia().getBoundingClientRect()) };
  } else if(volo){
    // riapertura a metà chiusura: l'immagine torna alla foto da dov'è; testo e post-it arrivano
    // a fine volo (finishIntro)
    intro = { start: performance.now(), rect0: volo, rect1: rectToVB(readMedia().getBoundingClientRect()) };
  } else {
    mostraLettura();
  }
  if(REDUCED){
    focusStart -= GROW_MS + 100; // salto allo stato finale della nuova direzione
    if(intro) finishIntro();
    updateFocus(performance.now());
    render(performance.now());
  }
}

// Revisione del 12/10: chiusura dal fondo della lettura (colonna, "Go back"): la pagina torna in cima con la
// curva e la durata della chiusura (GROW_MS, easeOutCubic), insieme alla foto che rientra nel cerchio.
// Prima saltava in cima in un fotogramma: il focus sul cerchio e il ripristino dello scorrimento
// del browser all'indietro nella cronologia (scrollRestoration manuale). Un dito o la rotella
// fermano la risalita.
if('scrollRestoration' in history) history.scrollRestoration = 'manual';
let animRisalita = 0;
// Revisione del 13/10: la durata è un parametro: lo scambio tra thumb e il passaggio a un satellite risalgono col
// volo della loro foto (SWAP_MS, INTRO_A_MS)
function riportaSu(durata = GROW_MS, attesa = 0){ // attesa: revisione del 15/10, vedi startSwap
  cancelAnimationFrame(animRisalita);
  const y0 = scrollY;
  if(y0 < 1) return;
  if(REDUCED){ scrollTo(0, 0); return; }
  const t0 = performance.now() + attesa;
  const passo = now => {
    const t = clamp((now - t0) / durata, 0, 1);
    scrollTo(0, y0 * (1 - easeOutCubic(t)));
    if(t < 1) animRisalita = requestAnimationFrame(passo);
  };
  animRisalita = requestAnimationFrame(passo);
}
['touchstart', 'wheel'].forEach(tipo => addEventListener(tipo, () => cancelAnimationFrame(animRisalita), { passive: true }));

function toSvg(e){
  const pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  const p = pt.matrixTransform(svg.getScreenCTM().inverse());
  return { x: p.x, y: p.y };
}
// soglia del trascinamento col dito, in px dello schermo: il polpastrello si sposta di qualche px
// anche in un tocco fermo, e nella colonna 6 unità del viewBox sono appena ~4px
const SOGLIA_TOCCO_PX = 10;
let toccoGestito = -Infinity; // quando fineTrascinamento ha aperto da un tocco (vedi il click dei cerchi)
window.addEventListener('pointermove', e => {
  if(!dragNode || e.pointerId !== dragInfo.id) return;
  const p = toSvg(e);
  dragInfo.curX = p.x + dragInfo.offX;
  dragInfo.curY = p.y + dragInfo.offY;
  const mosso = dragInfo.tocco ? Math.hypot(e.clientX - dragInfo.cx, e.clientY - dragInfo.cy) > SOGLIA_TOCCO_PX
                               : Math.hypot(p.x - dragInfo.sx, p.y - dragInfo.sy) > 6;
  if(mosso){ dragInfo.moved = true; chiudiCta('trascina'); }
});
function fineTrascinamento(e){
  if(!dragNode || e.pointerId !== dragInfo.id) return;
  const n = dragNode, { moved, tocco } = dragInfo;
  if(moved) justDragged = performance.now();
  dragNode = null; dragInfo = null;
  if(!tocco) return;
  n.hovering = false; sync(n);
  // tocco fermo sul cerchio: è un clic (il touchstart annullato ha tolto quello del browser)
  if(!moved && e.type === 'pointerup' && level === 1){
    toccoGestito = performance.now();
    n.hitEl.dispatchEvent(new MouseEvent('click'));
  }
}
window.addEventListener('pointerup', fineTrascinamento);
window.addEventListener('pointercancel', fineTrascinamento);

function sync(n){
  if(REDUCED) render(performance.now());
}

// --- bordo scarabocchio ------------------------------------------------------
// Ha un loop requestAnimationFrame suo, a 60 fps come quello di p5, che nel prototipo faceva solo da
// loop (tolto: ~1 MB in meno). Il tratto viene scritto nella polyline `scribbleEl` dentro l'SVG (coordinate = viewBox, zero conversioni), in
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
const CLOSE_FADE_MS = 200; // dissolvenza del tratto vivo mentre subentra il cerchio rough
let scribbleReset = () => {}, scribbleRedraw = () => {}, scribbleClose = () => {};

{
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
      draw(0);
    }
  }

  scribbleReset = reset;
  scribbleRedraw = () => draw(0);
  scribbleClose = () => {
    if(closing || closed) return;
    if(REDUCED){ // niente passata: stato finale subito, il bordo è già il cerchio rough
      closed = true; scribbleClosed = true;
      pts.length = 0; scribbleEl.setAttribute('points', '');
      draw(0);
      return;
    }
    closing = true;
    closeStartA = pts.length ? pts[pts.length-1].a : head;
    closeStart = performance.now();
  };

  // dt = ms dal fotogramma disegnato prima
  function draw(dt){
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
      } else if(pausa){
        // in pausa la penna si ferma. Se non ha ancora tracciato nulla il bordo parte già
        // disegnato, come con "riduci movimento"
        if(!pts.length){
          for(let a = startA; a <= startA + VIS_LOOPS*2*Math.PI; a += STEP_A) pts.push(unitPoint(a));
          head = pts[pts.length-1].a;
        }
      } else {
        head += PEN_SPEED * Math.min(dt, 100) / 1000; // cap: niente balzi al rientro dal tab
        while((pts.length ? pts[pts.length-1].a : -Infinity) < head)
          pts.push(unitPoint(pts.length ? pts[pts.length-1].a + STEP_A : startA));
        while(pts.length && pts[0].a < head - VIS_LOOPS*2*Math.PI) pts.shift();
      }
    }
    scribbleEl.setAttribute('points',
      pts.map(q => `${hubNode.x + q.x*vr},${hubNode.y + q.y*vr}`).join(' '));
    scribbleEl.style.opacity = logoOpacity;
  }

  reset();
  if(!REDUCED){
    // come p5: al massimo 60 fotogrammi al secondo, anche sugli schermi a 120 Hz
    let ultimo = null;
    const loop = now => {
      requestAnimationFrame(loop);
      if(ultimo !== null && now - ultimo < 1000/60 - 2) return;
      draw(ultimo === null ? 0 : now - ultimo);
      ultimo = now;
    };
    requestAnimationFrame(loop);
  }
}

// --- invito a mano (CTA), livelli 0, 1 e 2 (revisione del 30/09) ------------------------------------
// Una nota a matita con una freccia disegnata, come sugli appunti: al livello 0 "open me" verso il
// logo; al livello 1 "open" verso la categoria in alto e, poco dopo, "drag" verso quella in basso a
// sinistra (revisione dell'01/10: era solo "open a circle"), con la freccia che segue il cerchio mentre
// galleggia; al livello 2 (revisione del 04/10) "click" verso la thumb più vicina, per cambiare
// progetto. "open me" compare CTA_ATTESA dopo il caricamento della pagina, le altre appena la loro
// sezione è aperta, senza interazioni: prima il testo, poi la freccia che si disegna. Ognuna sparisce quando si fa quello che
// dice (aprire, trascinare, cliccare una thumb) e non torna più; il livello 2 chiude quelle del
// livello 1, la tastiera quelle del suo livello. Inchiostro in multiply come il resto della scena;
// nascoste al lettore di schermo, perché cerchi e thumb hanno già un nome. Senza animazione con
// "riduci movimento" o in pausa.
// Revisione del 12/10: "open me" 1 s dopo il caricamento della pagina (era 3 s). Gli inviti dei livelli 1 e 2
// arrivano subito, appena la sezione è aperta: "open" e "drag" quando tutte le categorie sono
// comparse (GROW_MS), "click" quando il cerchio in focus si è posato (GROW_MS). Prima aspettavano
// altri 3 s, e "drag" 0,9 s dopo "open".
const CTA_ATTESA = 1000, CTA_TESTO_MS = 350, CTA_FRECCIA_MS = 650, CTA_VIA_MS = 250;
// Revisione del 15/10 (movimento): "open", "drag" e "click" partono al 65% di GROW_MS. Con easeOutCubic a
// quel punto il movimento ha fatto il 96% della strada: la scena è già posata a vista, e alla fine della
// coda (GROW_MS) restavano ~900ms senza niente da guardare
const CTA_DOPO = Math.round(GROW_MS * 0.65);
const CTA_TESTI = { logo: 'open me', apri: 'open', trascina: 'drag', thumb: 'click' };
// Revisione del 12/10: sui dispositivi senza hover le thumb si toccano, non si cliccano
const testoCta = chiave => chiave === 'thumb' && SENZA_HOVER.matches ? 'tap' : CTA_TESTI[chiave];
const CTA_LIVELLO = { logo: 0, apri: 1, trascina: 1, thumb: 2 };
const CTA_SEME = { logo: 0, apri: 0, trascina: 10, thumb: 20 }; // ogni nota il suo tratto, fisso
const CTA_CORPO = 28, CTA_CORPO_COLONNA = 31; // corpo del testo, in unità della scena (revisione del 12/10: +2px)
const ctaLayer = mkLayer();
ctaLayer.setAttribute('aria-hidden', 'true');
const ctaVisibili = {};                                   // chiave -> { t0, via }
const ctaFatta = { logo: false, apri: false, trascina: false, thumb: false }; // già vista o superata: non torna
const ctaTimer = {};
// la nota ha senso adesso? Ai livelli 0 e 1 senza cerchio in focus; al livello 2 con una categoria in
// focus, aperta e non in passaggio diretto (About non ha thumb da cliccare: la sua unica immagine è
// sempre in lettura)
function ctaAmmessa(chiave){
  if(level !== CTA_LIVELLO[chiave]) return false;
  if(level !== 2) return !focusNode;
  // anche a passaggio diretto quasi finito (CTA_DOPO), non solo dopo (revisione del 15/10)
  return !!focusNode && focusNode !== hubNode && focusDir === 1 && (!cambio || performance.now() - cambio.start >= CTA_DOPO);
}
function programmaCta(chiave, attesa){
  clearTimeout(ctaTimer[chiave]);
  if(ctaFatta[chiave]) return;
  ctaTimer[chiave] = setTimeout(() => {
    if(!ctaAmmessa(chiave) || ctaFatta[chiave]) return;
    ctaVisibili[chiave] = { t0: performance.now(), via: 0 };
    if(REDUCED) render(performance.now());
  }, attesa);
}
function chiudiCta(...chiavi){
  chiavi.forEach(chiave => {
    if(ctaFatta[chiave]) return;
    ctaFatta[chiave] = true;
    clearTimeout(ctaTimer[chiave]);
    const c = ctaVisibili[chiave];
    if(c && !c.via) c.via = performance.now();
    if(REDUCED) delete ctaVisibili[chiave];
  });
  if(REDUCED) render(performance.now());
}
// punto di controllo di una curva s -> e piegata di "piega" unità sulla perpendicolare
function piegaCurva(s, e, piega){
  const dx = e.x - s.x, dy = e.y - s.y, d = Math.hypot(dx, dy) || 1;
  return { x: (s.x + e.x) / 2 - dy / d * piega, y: (s.y + e.y) / 2 + dx / d * piega };
}
// Revisione del 13/10: "tap" (colonna) e "click" (desktop) hanno la freccia ferma e corta (TAP_FRECCIA unità),
// puntata su un punto fisso dell'orbita: la punta si ferma poco fuori dalla thumb che passa sotto di
// lei (mezza diagonale + 8), vicina ma senza toccarla, e indica quello che le passa davanti. Nella
// colonna in basso a sinistra dell'orbita, il tratto più lontano dal post-it; sul desktop in basso,
// appena a sinistra (a sinistra c'è il bordo della pagina, a destra la foto in lettura)
const TAP_ANGOLO = 3 * Math.PI / 4, TAP_ANGOLO_DESKTOP = 0.6 * Math.PI, TAP_FRECCIA = 46;
function geometriaTap(){
  const F = focusNode, corpo = colonna ? CTA_CORPO_COLONNA : CTA_CORPO;
  const angolo = colonna ? TAP_ANGOLO : TAP_ANGOLO_DESKTOP;
  const meta = corpo * 0.23 * testoCta('thumb').length;
  const ux = Math.cos(angolo), uy = Math.sin(angolo); // dal centro verso fuori
  const ro = raggioArco(F), lato = thumbSize(F);
  const ox = F.x + ro * ux, oy = F.y + ro * uy;              // punto dell'orbita indicato
  const fuori = lato * Math.SQRT1_2 + 8;                      // mezza diagonale della thumb + aria
  const e = { x: ox + ux * fuori, y: oy + uy * fuori };
  const s = { x: e.x + ux * TAP_FRECCIA, y: e.y + uy * TAP_FRECCIA };
  const c = { x: s.x + ux * (meta + 8), y: s.y + uy * (corpo * 0.45 + 4) }; // centro della scritta
  return { x: c.x, y: c.y + corpo * 0.35, ancora: 'middle', rot: -4, s, e, piega: 4 };
}
// "click" / "tap" (livello 2): nota e freccia ferme (geometriaTap)
function geometriaClick(now){ return geometriaTap(); }
// dove sta la nota (testo) e da dove a dove va la freccia (s -> e), per invito e impaginazione
// Revisione del 13/10: gli inviti dei livelli 0 e 1 ("open me", "open", "drag") stanno fermi. Nota e freccia si
// misurano dal posto di riposo del cerchio (baseX/baseY, la sua ancora senza galleggiamento) e non
// dal cerchio vivo, che galleggia: la freccia ha sempre la stessa direzione e la stessa lunghezza. La
// punta si ferma oltre il cerchio di quanto lui può spostarsi in quella direzione (ampiezza del
// galleggiamento in x e in y, halfX/halfY o l'oscillazione del logo), più CTA_ARIA: il cerchio non le
// arriva mai sopra. Se lo si trascina via, la freccia resta dov'è (e "drag" sparisce, come prima).
const CTA_ARIA = 10;
function puntaFissa(bx, by, vr, ampX, ampY, a){
  const c = Math.cos(a), sn = Math.sin(a), d = vr + ampX * Math.abs(c) + ampY * Math.abs(sn) + CTA_ARIA;
  return { x: bx + d * c, y: by + d * sn };
}
function geometriaCta(chiave, now){
  if(chiave === 'thumb') return geometriaClick(now);
  if(chiave === 'trascina'){
    const n = categoryNodes[2], bx = n.baseX, by = n.baseY; // la categoria in basso a sinistra
    if(colonna){ // sotto il cerchio, freccia in su
      const e = puntaFissa(bx, by, R, n.halfX, n.halfY, Math.PI / 2);
      return { x: bx, y: by + 172, ancora: 'middle', rot: -3,
               s: { x: bx - 6, y: by + 146 }, e, piega: 14 };
    }
    // in basso a sinistra del cerchio, freccia verso destra in su
    const e = puntaFissa(bx, by, R, n.halfX, n.halfY, 2.6);
    return { x: bx - 178, y: by + 122, ancora: 'end', rot: 4,
             s: { x: bx - 172, y: by + 100 }, e, piega: -18 };
  }
  if(chiave === 'logo'){
    // la punta resta fuori anche dall'anello dei semi (raggio del logo + distanza + seme)
    const n = hubNode, bx = n.baseX, by = n.baseY, vr = R * L0_SCALE;
    const fuori = vr + SEED_RING_GAP + R * SEED_SCALE, ox = LOGO_OSC_X * 1.15, oy = LOGO_OSC_Y * 1.15;
    if(colonna){ // sotto il logo, freccia in su
      const e = puntaFissa(bx, by, fuori, ox, oy, Math.PI / 2 - 0.06);
      return { x: bx, y: by + vr + 128, ancora: 'middle', rot: -3,
               s: { x: bx + 30, y: by + vr + 100 }, e, piega: -14 };
    }
    const e = puntaFissa(bx, by, fuori, ox, oy, 0.72); // in basso a destra del logo
    return { x: bx + vr + 74, y: by + vr + 70, ancora: 'start', rot: -4,
             s: { x: bx + vr + 66, y: by + vr + 50 }, e, piega: 22 };
  }
  const n = categoryNodes[0], bx = n.baseX, by = n.baseY; // la categoria in alto
  if(colonna){ // in basso a destra del cerchio, freccia in su a sinistra
    const e = puntaFissa(bx, by, R, n.halfX, n.halfY, Math.PI / 4);
    return { x: bx + 100, y: by + 152, ancora: 'start', rot: -4,
             s: { x: bx + 112, y: by + 128 }, e, piega: 14 };
  }
  // a destra del cerchio, freccia verso sinistra
  const e = puntaFissa(bx, by, R, n.halfX, n.halfY, -0.12);
  return { x: bx + 196, y: by + 36, ancora: 'start', rot: -4,
           s: { x: bx + 190, y: by + 14 }, e, piega: 20 };
}
// disegna solo una parte (0..1) dei tratti di un gruppo rough, dall'inizio: la freccia "si disegna"
function tracciaParziale(g, parte){
  getPaths(g).forEach(p => {
    const L = p.getTotalLength();
    p.style.strokeDasharray = `${L} ${L}`;
    p.style.strokeDashoffset = L * (1 - parte);
  });
}
function disegnaCta(now){
  ctaLayer.replaceChildren();
  Object.keys(ctaVisibili).forEach(chiave => disegnaUnaCta(chiave, now));
}
function disegnaUnaCta(chiave, now){
  const cta = ctaVisibili[chiave];
  if(!ctaAmmessa(chiave)){ delete ctaVisibili[chiave]; return; }
  if(zoom || intro) return; // a zoom aperto o mentre la foto vola, la nota aspetta
  const anima = !REDUCED && !pausa;
  const e = now - cta.t0;
  let op = anima ? clamp(e / CTA_TESTO_MS, 0, 1) : 1;
  const traccia = anima ? easeOutCubic(clamp((e - CTA_TESTO_MS * 0.6) / CTA_FRECCIA_MS, 0, 1)) : 1;
  if(cta.via){
    const v = anima ? clamp((now - cta.via) / CTA_VIA_MS, 0, 1) : 1;
    if(v >= 1){ delete ctaVisibili[chiave]; return; }
    op *= 1 - v;
  }
  const g = geometriaCta(chiave, now);
  if(!g) return;
  // Revisione del 13/10: nella colonna "tap" sta in fondo alla pagina, fuori vista: aspetta che la si veda per
  // comparire e disegnare la freccia (t0 resta "adesso" finché la scritta è sotto il bordo)
  if(chiave === 'thumb' && colonna && !cta.via){
    const rs = svg.getBoundingClientRect(), ys = rs.top + g.y * rs.width / W;
    if(ys > innerHeight - 8){ cta.t0 = now; return; }
  }
  const ctaTesto = document.createElementNS(svgNS, 'text');
  ctaTesto.textContent = testoCta(chiave);
  ctaTesto.setAttribute('x', g.x);
  ctaTesto.setAttribute('y', g.y);
  ctaTesto.setAttribute('text-anchor', g.ancora);
  ctaTesto.setAttribute('transform', `rotate(${g.rot} ${g.x} ${g.y})`);
  ctaTesto.style.font = `${colonna ? CTA_CORPO_COLONNA : CTA_CORPO}px "Paragraph", "Special Elite", system-ui, sans-serif`;
  ctaTesto.style.fill = '#404040';
  ctaTesto.style.opacity = op;
  ctaLayer.appendChild(ctaTesto);
  if(traccia <= 0) return;
  // asta: curva quadratica campionata, tratto rough che vibra col resto (boilSeed); punta a due tratti
  const c = piegaCurva(g.s, g.e, g.piega);
  const punti = [];
  for(let k = 0; k <= 10; k++){
    const t = k / 10, u = 1 - t;
    punti.push([u*u*g.s.x + 2*u*t*c.x + t*t*g.e.x, u*u*g.s.y + 2*u*t*c.y + t*t*g.e.y]);
  }
  const tratto = { stroke:'#404040', strokeWidth:2, roughness:1.1, bowing:1, disableMultiStroke:true };
  const seme = boilSeed + 401 + CTA_SEME[chiave];
  const asta = rc.curve(punti, { ...tratto, seed: seme });
  asta.style.opacity = op;
  ctaLayer.appendChild(asta);
  tracciaParziale(asta, clamp(traccia / 0.8, 0, 1));
  const punta = clamp((traccia - 0.8) / 0.2, 0, 1);
  if(punta <= 0) return;
  // la punta non supera ~metà dell'asta: su una freccia corta resterebbe solo lei
  const ang = Math.atan2(g.e.y - c.y, g.e.x - c.x);
  const L = Math.min(colonna ? 16 : 13, Math.hypot(g.e.x - g.s.x, g.e.y - g.s.y) * 0.45);
  [-0.5, 0.5].forEach((d, k) => {
    const a = ang + Math.PI + d;
    const ln = rc.line(g.e.x, g.e.y, g.e.x + L * Math.cos(a), g.e.y + L * Math.sin(a), { ...tratto, seed: seme + 1 + k });
    ln.style.opacity = op;
    ctaLayer.appendChild(ln);
    tracciaParziale(ln, punta);
  });
}

// --- zoom sul media in lettura (revisione del 30/09) ------------------------------------------------
// Tocco o clic sul video (o sull'immagine) in lettura: il media vola al centro della finestra, grande
// quanto ci sta, sopra un velo che copre il resto (#zoom): il quaderno dello sfondo, senza la scena
// (revisione dell'01/10, prima era color carta quasi bianco). Si muove il media stesso con un
// transform: resta al suo posto nel flusso (sotto il velo non salta niente) e il video non si ferma.
// Stessa curva e durata dello scambio tra thumb. La cornice a mano la disegna disegnaZoom sopra il velo
// e vibra con gli altri tratti; parte dalla misura della cornice in lettura, così il passaggio non si
// vede. Si chiude con un tocco ovunque, con la ×, con Esc o col gesto indietro (voce { zoom }).
const ZOOM_MS = SWAP_MS;
const ZOOM_EASE = 'cubic-bezier(.65, 0, .35, 1)'; // ease-in-out cubica, come easeInOutCubic
const ZOOM_PAD = 14; // margine della cornice attorno al media ingrandito, in px
const zoomEl = document.getElementById('zoom');
const zoomVelo = document.getElementById('zoom-velo');
const zoomSegni = document.getElementById('zoom-segni');
const zoomChiudi = document.getElementById('zoom-chiudi');
const stageWrap = document.getElementById('stage-wrap');
const rcZoom = rough.svg(zoomSegni);
let zoom = null; // { el, fine, anim, t0, chiusura }
// rettangolo d'arrivo in px (revisioni dell'01/10). Il media si solleva dal foglio come una foto e
// passa sopra a tutto il resto, che resta fermo: titolo, meta, post-it, uscita, firma, mail, copyright,
// pausa e anche la costellazione stretta a catena, se il media è abbastanza grande da arrivarci.
// Grandezza massima: il media resta dentro la pagina color crema dello sfondo, a ZOOM_PAGINA dai suoi
// bordi, e sta al centro della pagina. Sopra e sotto lascia lo stesso spazio (ZOOM_SOPRA), così
// resta al centro e la × ci sta sopra, dentro la pagina anche lei. Nella colonna la pagina copre la
// finestra e decidono i margini della finestra.
const ZOOM_PAGINA = 30, ZOOM_SOPRA = 48;
function spazioZoom(){
  const vw = innerWidth, vh = innerHeight, p = paginaPx();
  const g = clamp(Math.min(vw, vh) * 0.04, 12, 48);
  return { left: Math.max(g, p.x + ZOOM_PAGINA), right: Math.min(vw - g, p.x + p.w - ZOOM_PAGINA),
           top: Math.max(g, p.y + ZOOM_PAGINA) + ZOOM_SOPRA, bottom: Math.min(vh - g, p.y + p.h - ZOOM_PAGINA) - ZOOM_SOPRA };
}
function rettangoloZoom(el){
  const sp = spazioZoom();
  const ratio = IMG_RATIO[fileInLettura] || el.offsetWidth / el.offsetHeight;
  let w = Math.min(sp.right - sp.left, Math.max(0, sp.bottom - sp.top) * ratio);
  const nat = el.videoWidth || el.naturalWidth || 0;
  if(nat) w = Math.min(w, nat * 1.75); // oltre, i video a 720px si sgranano troppo
  w = Math.max(w, el.getBoundingClientRect().width); // non rimpicciolisce mai
  const h = w / ratio;
  return { x: (sp.left + sp.right - w) / 2, y: (sp.top + sp.bottom - h) / 2, w };
}
// transform che porta il media dal suo posto al rettangolo d'arrivo (misurato senza transform)
function trasformaZoom(el){
  const r0 = el.getBoundingClientRect(), r1 = rettangoloZoom(el);
  return `translate(${r1.x - r0.left}px, ${r1.y - r0.top}px) scale(${r1.w / r0.width})`;
}
// Avanzamento della catena (vedi ZOOM_RID), con la curva dei passaggi di livello dei nodi
// (easeOutCubic). Tre anelli sfalsati di CATENA_PASSO (cerchio in focus, thumb, About coi semi),
// ognuno lungo ZOOM_MS - 2 passi: la catena finisce col media. Alla chiusura il tempo scorre
// all'indietro dal punto raggiunto: gli anelli tornano in ordine inverso, con la curva speculare, e se
// lo zoom si chiude a metà apertura si riparte da lì, senza salti. Con "riduci movimento" niente catena.
const CATENA_PASSO = 90; // ms tra un anello della catena e il successivo
function catenaZoom(now){
  if(!zoom || REDUCED) return ZC_ZERO;
  const e = zoom.chiusura ? Math.max(0, zoom.catenaDa - (now - zoom.t0)) : Math.min(now - zoom.t0, ZOOM_MS);
  const dur = ZOOM_MS - 2 * CATENA_PASSO;
  const anello = j => easeOutCubic(clamp((e - j * CATENA_PASSO) / dur, 0, 1));
  return { f: anello(0), t: anello(1), a: anello(2) };
}
// ombra della foto sollevata, per la scala s a cui arriva; a terra nessuna ombra (stesse due voci,
// così il passaggio tra le due si interpola)
const OMBRA_A_TERRA = '0 0 0 rgba(64,64,64,0), 0 0 0 rgba(64,64,64,0)';
const ombraFoto = s => `0 ${20 / s}px ${46 / s}px rgba(64,64,64,.30), 0 ${5 / s}px ${12 / s}px rgba(64,64,64,.20)`;
function apriZoom(daStoria){
  if(zoom || level !== 2 || focusDir !== 1 || occupato()) return;
  const el = readMedia();
  if(el.getBoundingClientRect().width < 4) return;
  zoom = { el, t0: performance.now(), chiusura: false };
  scorrimentoBloccato(true); // revisione del 15/10
  // con zoom già impostato la cornice e la tratteggiata della lettura spariscono. Prima di misurare:
  // il ridisegno può spostare il media, e una trasformazione presa prima lo portava fuori posto
  render(performance.now());
  zoom.fine = trasformaZoom(el);
  // la foto si solleva: l'ombra cresce col volo (valori divisi per la scala d'arrivo, così a fine
  // corsa ha la misura voluta sullo schermo)
  zoom.ombra = ombraFoto(rettangoloZoom(el).w / el.getBoundingClientRect().width);
  const fine = zoom.fine;
  stageWrap.classList.add('zoom-aperto');
  el.classList.add('media-zoom');
  zoomEl.hidden = false;
  zoomEl.setAttribute('aria-label', `${READ_CONTENT[fileInLettura].title}, enlarged`);
  const dur = REDUCED ? 0 : ZOOM_MS;
  zoom.anim = el.animate([{ transform: 'none', boxShadow: OMBRA_A_TERRA }, { transform: fine, boxShadow: zoom.ombra }],
                         { duration: dur, easing: ZOOM_EASE, fill: 'forwards' });
  // il velo (il quaderno) resta trasparente: raccoglie solo il tocco che chiude
  zoomChiudi.animate([{ opacity: 0 }, { opacity: 1 }],
                     { duration: 200, delay: REDUCED ? 0 : ZOOM_MS - 120, fill: 'both' });
  if(!daStoria) history.pushState({ ...(history.state || {}), zoom: true }, '');
  zoomChiudi.focus({ preventScroll: true });
  render(performance.now());
}
function chiudiZoom(daStoria){
  if(!zoom || zoom.chiusura) return;
  const z = zoom;
  // la catena torna indietro da dove è arrivata (catenaZoom)
  z.catenaDa = Math.min(performance.now() - z.t0, ZOOM_MS);
  z.chiusura = true;
  z.t0 = performance.now();
  // dall'interfaccia si toglie anche la voce dello zoom: il popstate lo trova già in chiusura
  if(!daStoria && history.state && history.state.zoom) history.back();
  const dur = REDUCED ? 0 : ZOOM_MS;
  z.anim.cancel();
  const via = z.el.animate([{ transform: z.fine, boxShadow: z.ombra }, { transform: 'none', boxShadow: OMBRA_A_TERRA }],
                           { duration: dur, easing: ZOOM_EASE });
  zoomChiudi.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' });
  // la costellazione torna com'era per la stessa strada, insieme al media (catenaZoom)
  via.finished.then(() => {
    zc = ZC_ZERO;
    paginaCache = null; // un resize a zoom aperto l'avrebbe misurata sulla scena ingrandita
    stageWrap.classList.remove('zoom-aperto');
    z.el.classList.remove('media-zoom');
    zoomEl.hidden = true;
    [zoomVelo, zoomChiudi].forEach(e => e.getAnimations().forEach(a => a.cancel()));
    zoomSegni.replaceChildren();
    if(zoom === z){ zoom = null; scorrimentoBloccato(false); }
    readZoom.focus({ preventScroll: true }); // il focus torna al pulsante dello zoom (revisione del 13/10, audit)
    render(performance.now());
  });
}
// finestra ridimensionata a zoom aperto: il media resta grande e centrato nella finestra nuova
function riallineaZoom(){
  zoom.anim.cancel(); // si misura senza transform
  zoom.fine = trasformaZoom(zoom.el);
  zoom.ombra = ombraFoto(rettangoloZoom(zoom.el).w / zoom.el.getBoundingClientRect().width);
  zoom.anim = zoom.el.animate([{ transform: zoom.fine, boxShadow: zoom.ombra }, { transform: zoom.fine, boxShadow: zoom.ombra }],
                              { duration: 0, fill: 'forwards' });
  zoom.t0 = performance.now() - ZOOM_MS - 1000; // cornice già alla misura piena, × già disegnata
}
function alternaZoom(){ if(zoom) chiudiZoom(); else apriZoom(); }
// cornice a mano e × seguono il media mentre vola: la cornice passa da quella della lettura (margine
// e tratto della scena, in px) a quella dello zoom
function disegnaZoom(now){
  if(!zoom) return;
  const r = zoom.el.getBoundingClientRect(); // col transform in corso
  const e = REDUCED ? 1 : clamp((now - zoom.t0) / ZOOM_MS, 0, 1);
  const p = zoom.chiusura ? 1 - easeInOutCubic(e) : easeInOutCubic(e);
  // px per unità della scena
  const k = (svg.clientWidth || svg.getBoundingClientRect().width) / W;
  const pad = PAD_LETTURA * k + (ZOOM_PAD - PAD_LETTURA * k) * p;
  const cornice = rcZoom.rectangle(r.left - pad, r.top - pad, r.width + 2*pad, r.height + 2*pad, {
    stroke:'#404040', strokeWidth: 1.5 * k + (2 - 1.5 * k) * p, roughness:1.6, bowing:1.5,
    seed: boilSeed + 7, disableMultiStroke: true
  });
  zoomSegni.replaceChildren(cornice);
  // la × sopra l'angolo in alto a destra della cornice, sempre dentro la finestra (col suo contorno di focus)
  const xl = Math.min(r.right + pad - 40, innerWidth - 52), xt = Math.max(8, r.top - pad - 46);
  zoomChiudi.style.left = xl + 'px';
  zoomChiudi.style.top = xt + 'px';
  disegnaX(xl + 22, xt + 22, now);
}
// × disegnata a mano (revisione dell'01/10, prima era un SVG fisso nel pulsante): due tratti a matita
// ripassati (doppio tratto di rough), che vibrano con la cornice (boilSeed). Il primo scende quasi
// dritto con un attacco piegato; il secondo è più lungo, s'incurva verso l'esterno, incrocia fuori
// centro e chiude con un piccolo ricciolo, come una × fatta di fretta. All'apertura si tracciano uno
// dopo l'altro quando il media sta arrivando, come la freccia dell'invito; alla chiusura sfumano.
// Punti in px attorno al centro del pulsante.
const X_TRATTI = [[[-13, -11], [-11, -11.5], [-7, -7], [-1, -0.5], [5, 6], [10, 11.5], [12, 14]],
                  [[11, -14], [9, -10], [5, -4.5], [-1, 2.5], [-6, 8.5], [-11, 13], [-13.5, 13.5], [-12, 11.5]]];
const X_INIZIO = ZOOM_MS * 0.75, X_TRATTO_MS = 190, X_VIA_MS = 120;
function disegnaX(cx, cy, now){
  const e = now - zoom.t0;
  const op = zoom.chiusura ? (REDUCED ? 0 : 1 - clamp(e / X_VIA_MS, 0, 1)) : 1;
  if(op <= 0) return;
  const parti = zoom.chiusura || REDUCED ? [1, 1]
    : [0, 1].map(j => clamp((e - X_INIZIO - j * X_TRATTO_MS * 1.15) / X_TRATTO_MS, 0, 1));
  X_TRATTI.forEach((punti, j) => {
    if(parti[j] <= 0) return;
    const g = rcZoom.curve(punti.map(([x, y]) => [cx + x, cy + y]), {
      stroke:'#404040', strokeWidth: 1.9, roughness: 1.3, bowing: 1.2, seed: boilSeed + 11 + j
    });
    g.style.opacity = op;
    zoomSegni.appendChild(g);
    tracciaParziale(g, easeOutCubic(parti[j]));
  });
}
readImg.addEventListener('click', alternaZoom);
zoomEl.addEventListener('click', () => chiudiZoom()); // velo e ×: un tocco ovunque chiude
// a zoom aperto la pagina sotto non scorre, e il Tab resta sulla ×
// Revisione del 15/10: i due ascoltatori non passivi ci sono solo a zoom aperto. Attivi sempre, a ogni
// movimento del dito il browser aspettava il JavaScript prima di scorrere la pagina: al livello 2,
// col JavaScript occupato dall'animazione, sul telefono lo scorrimento arrivava a scatti
const bloccaScorrimento = e => e.preventDefault();
function scorrimentoBloccato(si){
  const f = si ? addEventListener : removeEventListener;
  f('wheel', bloccaScorrimento, { passive: false });
  f('touchmove', bloccaScorrimento, { passive: false });
}
addEventListener('keydown', e => {
  if(!zoom) return;
  if(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) e.preventDefault();
  if(e.key === 'Tab'){ e.preventDefault(); zoomChiudi.focus({ preventScroll: true }); }
});

// --- cronologia: popstate --------------------------------------------------------------------------
// Voci: base -> { lettura } -> { lettura, zoom }. Indietro chiude la voce corrente; avanti la riapre.
addEventListener('popstate', e => {
  const st = e.state || {};
  if(zoom && !st.zoom){ chiudiZoom(true); return; }
  if(st.zoom && !zoom && level === 2 && focusDir === 1 && !occupato()){ apriZoom(true); return; }
  if(level === 2 && focusDir === 1 && !st.lettura){ chiediChiusura(); return; }
  if(st.lettura && level === 1 && !focusNode){
    const n = NODES.find(o => o.id === st.lettura);
    if(n) enterLevel2(n);
  }
});
// dopo un ricaricamento la voce di una lettura resterebbe: si riparte sempre dalla voce base
if(history.state && (history.state.lettura || history.state.zoom)) history.replaceState(null, '');

// copyright: l'anno è sempre quello corrente, senza ricordarsi di cambiarlo a gennaio
document.getElementById('copyright-anno').textContent = new Date().getFullYear();

// uscita visibile dal livello 2: "← go back", in fondo alla lettura
document.getElementById('read-back').addEventListener('click', chiudiLettura);

// --- pausa: il pulsante (P2.8) ----------------------------------------------------------------------
// Icone di Giulia (pagina/icone/). Ferma il movimento continuo tramite l'orologio amb() e i video
// (render). La scelta non si ricorda: a ogni visita il sito riparte in movimento. Con "riduci
// movimento" non c'è niente da fermare e il pulsante resta nascosto.
const pausaBtn = document.getElementById('pausa');
const pausaIcona = pausaBtn.querySelector('img');
const pausaTesto = pausaBtn.querySelector('.pausa-testo');
function impostaPausa(v){
  if(v === pausa) return;
  const now = performance.now();
  pausa = v;
  if(v) pausaDa = now;
  else { pausaTot += now - pausaDa; pausaDa = null; }
  pausaIcona.src = v ? '/pagina/icone/play.webp' : '/pagina/icone/pausa.webp';
  pausaTesto.textContent = v ? 'Play' : 'Pause'; // la parola sotto l'icona dice cosa fa il pulsante (revisione del 12/10: con la maiuscola)
  pausaBtn.setAttribute('aria-label', v ? 'Play animations' : 'Pause animations');
  render(now);
}
if(!REDUCED){
  new Image().src = '/pagina/icone/play.webp'; // precaricata: al primo clic l'icona cambia senza vuoti
  pausaBtn.hidden = false;
  pausaBtn.addEventListener('click', () => impostaPausa(!pausa));
}

// --- cambio di finestra / d'impaginazione -----------------------------------
// Nuova geometria: al livello 0 e 1 i nodi saltano alle nuove posizioni base (un volo attraverso lo
// schermo non avrebbe senso); al livello 2 le posizioni le ricalcola updateFocus e basta
// ridimensionare il media. Lo zoom aperto si riallinea alla finestra nuova.
function suCambioFinestra(forza){
  if(calcolaGeometria(forza === true)){
    if(level < 2 && !focusNode) NODES.forEach(n => {
      if(n.pinned && n !== hubNode) return; // semi del livello 0: li pilota updateLevel0
      n.x = n.baseX; n.y = n.baseY; n.vx = 0; n.vy = 0;
    });
    dimensionaMedia();
    fondoY = null; // Revisione del 13/10: nuova larghezza, la fascia dei nodi si riprende al suo posto
    if(level === 0) updateLevel0(performance.now());
    ordinaDom(); // revisione del 13/10 (audit)
  }
  if(zoom && !zoom.chiusura) riallineaZoom();
  render(performance.now());
}
addEventListener('resize', suCambioFinestra);
MQ_COLONNA.addEventListener('change', suCambioFinestra);
// l'altezza di intestazione e piè di pagina cambia quando arrivano i font scritti a mano
document.fonts.ready.then(() => suCambioFinestra(true));

// --- avvio ---------------------------------------------------------------
ordinaDom(); // revisione del 13/10 (audit)
applyTextFade();
layoutProjectSlots();
updateLevel0(performance.now()); // primo paint già coi mini-satelliti sull'anello
render(performance.now());
jitterLabels();
// "open me" CTA_ATTESA dopo il caricamento della pagina (immagini e font compresi)
if(document.readyState === 'complete') programmaCta('logo', CTA_ATTESA);
else addEventListener('load', () => programmaCta('logo', CTA_ATTESA), { once: true });
if(!REDUCED) requestAnimationFrame(frame);
