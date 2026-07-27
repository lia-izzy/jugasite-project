import rough from 'roughjs';

const svgNS = 'http://www.w3.org/2000/svg';
const svg = document.getElementById('stage');

// controlli per livello: mostra solo il gruppo del livello attivo
// (data-level dei gruppi = valore di `level`)
const levelGroups = document.querySelectorAll('.level-group');
function showLevelControls(){
  levelGroups.forEach(g => g.style.display = Number(g.dataset.level) === level ? 'flex' : 'none');
}

const rc = rough.svg(svg);
const label = document.getElementById('state-label');
const fpsSlider = document.getElementById('fps');
const fpsOut = document.getElementById('fps-out');
const rerollBtn = document.getElementById('reroll');
const imgSizeSlider = document.getElementById('sat-size');
const imgSizeOut = document.getElementById('sat-size-out');

const W = 1200, H = 780;
const R = 50;
const FAN_OFFSET = R * 0.1;
const PROJECT_RING_R = 80;
const RAY_LEN = 55;
const LINE_DURATION = 450;
const DRAW_SPEED = RAY_LEN / LINE_DURATION;

// --- livello 0 -> 1: dal logoNode al piccolo hubNode + nodi categoria ---
const L0_SCALE = 3.4;
let GROW_MS = 1600;        // durata dello zoom livello 0 -> 1 (regolabile da UI)
const SEED_SCALE = 0.18;     // scala dei mini-satelliti attorno al logo al livello 0
const SEED_RING_GAP = 28;   // distanza dei mini-satelliti dal bordo del logo
let level = 0;             // 0 = logo/apertura, 1 = costellazione, 2 = lettura progetto
let growStart = 0;
let logoOpacity = 1, aboutLabelOpacity = 0;

// livello 2: click su uno dei tre cerchi -> split-screen. Il cerchio
// migra a sinistra con le preview orbitanti; una preview (readIdx) è in
// lettura nel pannello destro, bordato con la sua stessa cornice rough.
let focusNode = null, focusStart = 0, focusDir = 1, focusT = 0;
let readIdx = 0;
const FOCUS_C = { x: W * 0.27, y: H / 2 };  // centro del cerchio in focus (metà sinistra)
let FOCUS_SCALE = 3.4; // grandezza del cerchio in focus (UI, livello 2)
let FOCUS_GAP = 30;    // distanza delle immagini-satellite dal bordo del cerchio in focus (UI)
const SATELLITE_SCALE = 0.28;  // scala di hubNode quando diventa satellite del cerchio in focus
// al livello 2 le altre categorie tornano seedNode di hubNode (come al livello 0):
// il rapporto seme/logo del livello 0 qui sarebbe sotto il pixel, quindi si tara
// sul raggio di hubNode rimpicciolito.
let SEED_OF_HUB = 0.55;        // raggio del seedNode rispetto a hubNode (UI)
let SEED_GAP_2 = 6;            // distanza del seedNode dal bordo di hubNode (UI)
const SEED_SPIN = 1.1;         // rad/s: orbita dei seedNode attorno a hubNode (indipendente da ORBIT_SPEED)
const BLINK_MS = 260;  // mezzo periodo del lampeggio a due colori dell'icona in hover
const ICON_BLINK = '#EFFF0F'; // secondo colore del lampeggio (giallo del logo)
const PANEL = { x: 648, y: 40, w: 512, h: 700 }; // pannello lettura nel viewBox

// contenuti placeholder del pannello, per immagine
const READ_CONTENT = {
  'game-over.jpg':   { title:'Game Over',    body:['Un progetto interattivo nato da un errore di gioco diventato estetica. La schermata di fine partita come spazio narrativo.','Prototipato con controlli fisici e feedback sonoro; qui il testo è segnaposto per valutare il layout di lettura.'] },
  'ble-ble.jpg':     { title:'Ble Ble',      body:['Motion design su ritmo parlato: le forme seguono la scansione delle sillabe.','Testo segnaposto: due paragrafi bastano a verificare interlinea, misura e scroll del pannello.'] },
  'dune.jpg':        { title:'Dune',         body:['Studio concept su paesaggi minimi: sabbia, luce, una linea d’orizzonte che respira.','Ogni immagine della serie esplora una palette ridotta.','Terzo paragrafo segnaposto per forzare lo scroll e verificarne il comportamento.'] },
  'planet-rock.jpg': { title:'Planet Rock',  body:['Worldbuilding in formato poster: un pianeta, una texture, un titolo.','Testo segnaposto per il prototipo del pannello di lettura.'] },
  'dancers-map.jpg': { title:'Dancers Map',  body:['Mappa coreografica: i movimenti dei danzatori tracciati come sentieri.','Il segno grafico nasce dalla registrazione video, poi ridisegnato a mano.'] },
  'giulia.jpg':      { title:'Giulia',       body:['Ritratto. Segnaposto.'] }
};

// logo: 12 frame estratti dalla gif (playback ricronometrabile, impossibile su una <img> gif)
const LOGO_FRAMES = Array.from({length: 12}, (_, i) => `/logo-frames/${i}.png`);
const LOGO_FRAME_MS = 110;    // ritardo nativo per frame della gif
LOGO_FRAMES.forEach(src => { const im = new Image(); im.src = src; }); // preload
let gifSpeed = 1, gifIdx = 0, lastGif = 0;
let DISC_FILL = '#EFFF0F';   // sfondo (giallo) del nodo-logo, regolabile da UI

// interpola due colori esadecimali (t=0 -> a, t=1 -> b)
function hexLerp(a, b, t){
  const pa = [1,3,5].map(i => parseInt(a.slice(i, i+2), 16));
  const pb = [1,3,5].map(i => parseInt(b.slice(i, i+2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0'));
  return '#' + c.join('');
}

const CENTER = { x: W/2, y: H/2 };
let ORBIT_R = 250;
let FLOAT_FILL = 0.85;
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
const COLORS = { idle: '#086EFF', hover: '#FF5600', selected: '#FF5600' };
const LABELS = { idle: 'riposo', hover: 'hover', selected: 'selezionato' };
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

const MEDIA = '/media/';
const IMG_RATIO = {
  'ble-ble.jpg':      599/600,
  'game-over.jpg':    600/450,
  'dune.jpg':         600/600,
  'planet-rock.jpg':  600/370,
  'dancers-map.jpg':  600/425,
  'giulia.jpg':        600/398
};
let IMG_BASE = Number(imgSizeSlider.value);
const DOT_SIZE = 10;   // lato del projectDot (puntino) in orbita al livello 1 (fisso)
let THUMB_SIZE = 130;  // lato del projectThumb quando il cerchio passa al livello 2 (UI)

const NODES = [
  { id:'interactive', name:'Interactive', images:['game-over.jpg'] },
  { id:'motion',      name:'Motion',      images:['ble-ble.jpg'] },
  { id:'concept',     name:'Concept',     images:['dune.jpg','planet-rock.jpg','dancers-map.jpg'] },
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
  n.selected = false;
  n.fanStart = 0;
  n.appeared = [];
  n.fanImgEls = [];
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
  F.x = ax + (FOCUS_C.x - ax) * focusT; // split-screen: il cerchio va a sinistra
  F.y = ay + (FOCUS_C.y - ay) * focusT;
  // solo hubNode rimpicciolisce e prende l'ultimo slot libero sull'anello di F,
  // orbitando insieme alle immagini di progetto (slot assegnati in enterLevel2)
  const ring = PROJECT_RING_R + (R * FOCUS_SCALE + FOCUS_GAP - PROJECT_RING_R) * focusT;
  const spin = REDUCED ? 0 : (now / 1000) * ORBIT_SPEED;
  const step = 2*Math.PI / (F.projectSlots.length + 1);
  const lerpTo = (o, sx, sy, sc) => {
    const ox = o.tx !== undefined ? o.tx : o.baseX;
    const oy = o.ty !== undefined ? o.ty : o.baseY;
    o.x = ox + (sx - ox) * focusT;
    o.y = oy + (sy - oy) * focusT;
    o.scale = 1 + (sc - 1) * focusT;
    o.vx = 0; o.vy = 0;
  };
  const ah = F.slotBase + F.projectSlots.length * step + spin;
  lerpTo(hubNode, F.x + ring * Math.cos(ah), F.y + ring * Math.sin(ah), SATELLITE_SCALE);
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
  if(g >= 1 && focusDir === -1){ // ritorno completato: la fisica riprende
    if(intro) finishIntro(); // niente animazione di chiusura senza più un focusNode
    NODES.forEach(o => { o.pinned = false; o.vx = 0; o.vy = 0; o.scale = 1; });
    focusNode = null; focusT = 0; level = 1;
    showLevelControls();
    NODES.forEach(n => n.hitEl.style.cursor = 'grab');
    label.textContent = 'livello 1';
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
      im.href = MEDIA + file;
      im.borderDuration = 2 * (im.w + im.h) / DRAW_SPEED;
      return { baseA: a, im, ray: RAY_LEN + (i % 2) * 48 };
    });
  });
}

function getPaths(el){
  const inner = el.querySelectorAll ? el.querySelectorAll('path') : [];
  if(inner.length) return Array.from(inner);
  return el.tagName && el.tagName.toLowerCase() === 'path' ? [el] : [];
}
function dirKey(s){
  return Math.abs(s.dx) >= Math.abs(s.dy) ? (s.dx > 0 ? 'e' : 'w') : (s.dy > 0 ? 's' : 'n');
}
function cornersFor(key, box){
  const { bx, by, w, h } = box;
  const TL={x:bx,y:by}, TR={x:bx+w,y:by}, BR={x:bx+w,y:by+h}, BL={x:bx,y:by+h};
  if(key === 'n') return { anchor:{x:bx+w/2,y:by+h}, order:[BR,TR,TL,BL] };
  if(key === 'e') return { anchor:{x:bx,y:by+h/2},   order:[TL,TR,BR,BL] };
  if(key === 's') return { anchor:{x:bx+w/2,y:by},   order:[TL,BL,BR,TR] };
  return { anchor:{x:bx+w,y:by+h/2}, order:[TR,TL,BL,BR] };
}
function nodeState(n){
  if(n.selected || n === focusNode) return 'selected'; // in focus il cerchio resta acceso
  if(n.hovering) return 'hover';
  return 'idle';
}
// stato di apertura: − = aperto (click chiude), + = chiuso (click apre)
function nodeOpen(n){
  return n === focusNode ? focusT > 0.5 : n.selected;
}

let boilSeed = 1;
let ms = 1000 / Number(fpsSlider.value);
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
// cornici rough vivono in boilLayer e boilano col seed. hubNode non ne ha.
const projectLayer = mkLayer();
categoryNodes.forEach(n => {
  n.projectEls = n.images.map((file, i) => {
    const el = document.createElementNS(svgNS, 'image');
    el.setAttribute('href', MEDIA + file);
    el.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    el.style.display = 'none';
    el.addEventListener('click', () => { // swap animato: questa preview va in lettura
      if(level === 2 && n === focusNode && !readSwap && !intro && i !== readIdx) startSwap(n, i);
    });
    projectLayer.appendChild(el);
    return el;
  });
});

// pannello di lettura (contenuto HTML; il bordo rough vive in drawBoil)
const readPanel = document.getElementById('read-panel');
const readTitle = document.getElementById('read-title');
const readBody = document.getElementById('read-body');
const readImg = document.getElementById('read-img');
function setPanel(n, i){
  readIdx = i;
  const file = n.images[i];
  const c = READ_CONTENT[file];
  readTitle.textContent = c.title;
  readBody.replaceChildren(...c.body.map(t => {
    const p = document.createElement('p'); p.textContent = t; return p;
  }));
  readImg.src = MEDIA + file;
  // aspect-ratio noto -> il box dell'immagine ha altezza certa anche prima del
  // load: le misure (inRect dello swap, rect d'arrivo dell'ingresso) sono stabili.
  readImg.style.width = '100%';
  readImg.style.aspectRatio = IMG_RATIO[file];
  readPanel.scrollTop = 0;
}

// --- ingresso al livello 2 ----------------------------------------------------
// Tre tempi, lineari: (A) il projectDot in lettura vola dall'anello al suo posto
// nel pannello, crescendo; (B) la sua cornice si apre dall'immagine fino al
// rettangolo del readPanel; (C) testo e descrizione sfumano dentro (classe
// `swapping`, la stessa dello swap).
let intro = null;          // { start, rect0, rect1 }
let INTRO_A_MS = 900;      // fase A: viaggio dell'immagine (UI)
let INTRO_B_MS = 600;      // fase B: apertura del bordo fino al pannello (UI)
function finishIntro(){
  intro = null;
  readPanel.classList.remove('swapping'); // fase C: entrano titolo e testo
}

// --- swap lettura <-> preview -------------------------------------------------
// Sequenziale in due fasi distinte, con durate indipendenti (UI):
//  fase A (SWAP_A_MS): l'immagine in lettura si chiude, si rimpicciolisce e va
//    sull'anello come preview; il bordo del pannello la insegue fino allo slot.
//  fase B (SWAP_B_MS): SOLO dopo che A è finita, la preview selezionata cresce
//    dallo slot fino al pannello e diventa la nuova lettura.
let readSwap = null; // { from, to, outRect, inRect, start }
let SWAP_A_MS = 450; // durata fase A: lettura -> preview (UI)
let SWAP_B_MS = 450; // durata fase B: preview -> lettura (UI)
const lerpRect = (a, b, t) => ({ x: a.x+(b.x-a.x)*t, y: a.y+(b.y-a.y)*t,
                                 w: a.w+(b.w-a.w)*t, h: a.h+(b.h-a.h)*t });
// rect dello slot i sull'anello del cerchio in focus, com'è ADESSO: segue focusT,
// quindi a focusT=0 è esattamente il projectDot del livello 1.
function focusSlotRect(n, i, now){
  const ring = PROJECT_RING_R + (R * FOCUS_SCALE + FOCUS_GAP - PROJECT_RING_R) * focusT;
  const p = projectSlotPoints(n, now, ring)[i];
  const size = DOT_SIZE + (THUMB_SIZE - DOT_SIZE) * focusT;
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
  const outRect = rectToVB(readImg.getBoundingClientRect()); // immagine in lettura, ora
  readPanel.classList.add('swapping'); // testo/immagine HTML sfumano via
  setPanel(n, i); // contenuto nuovo già impostato (nascosto) -> layout misurabile
  let inRect = rectToVB(readImg.getBoundingClientRect());
  if(!(inRect.w > 4 && inRect.h > 4)){ // immagine non ancora caricata: stima dal ratio
    const ratio = IMG_RATIO[n.images[i]], w = PANEL.w * 0.8;
    inRect = { x: PANEL.x + PANEL.w*0.1, y: PANEL.y + PANEL.h*0.35, w, h: w / ratio };
  }
  readSwap = { from, to: i, outRect, inRect, start: performance.now() };
  if(REDUCED){ finishSwap(); render(performance.now()); }
}
function finishSwap(){
  readSwap = null;
  readPanel.classList.remove('swapping'); // contenuto nuovo sfuma in ingresso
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
scribbleEl.setAttribute('stroke-width', '2.2');
scribbleEl.setAttribute('stroke-linejoin', 'round');
scribbleEl.setAttribute('stroke-linecap', 'round');
scribbleLayer.appendChild(scribbleEl);
// le immagini (projectDot / projectThumb / immagine in lettura) devono stare sopra
// logo di hubNode, cerchi ed etichette: appendChild su un figlio già presente lo
// sposta in fondo, quindi projectLayer sale sopra boilLayer, logoLayer e labelLayer.
svg.appendChild(projectLayer);
const fanLineLayer = mkLayer();
NODES.forEach(n => { n.fanGroup = mkLayer(); });
const fanFrameLayer = mkLayer();

const fontSel = document.getElementById('font-sel');
const txtFps = document.getElementById('txt-fps');
const txtFpsOut = document.getElementById('txt-fps-out');
const txtInt = document.getElementById('txt-int');
const txtIntOut = document.getElementById('txt-int-out');
const FONT_SIZE = { 'Caveat': 22, 'Patrick Hand': 17, 'Gochi Hand': 17, 'Shadows Into Light': 19 };
let textMs = 1000 / Number(txtFps.value);
let lastText = 0;

NODES.forEach(n => {
  const t = document.createElementNS(svgNS, 'text');
  t.setAttribute('x', n.x); t.setAttribute('y', n.y + 6);
  t.setAttribute('text-anchor', 'middle');
  t.textContent = n.name;
  labelLayer.appendChild(t);
  n.labelEl = t;
});
let labelSize = 22; // corpo base delle etichette (drawBoil lo scala sui satelliti)
function applyFont(){
  const f = fontSel.value;
  labelSize = FONT_SIZE[f];
  NODES.forEach(n => { n.labelEl.style.font = `600 ${FONT_SIZE[f]}px "${f}", cursive`; });
  readTitle.style.font = `700 ${Math.round(FONT_SIZE[f]*1.8)}px "${f}", cursive`;
}
applyFont();

function jitterLabels(){
  const k = Number(txtInt.value) / 100;
  NODES.forEach(n => {
    const rot = Array.from(n.name, () => ((Math.random() * 2 - 1) * 8 * k).toFixed(1)).join(' ');
    n.labelEl.setAttribute('rotate', rot);
    const dx = (Math.random() * 2 - 1) * 2 * k;
    const dy = (Math.random() * 2 - 1) * 2 * k;
    const tilt = (Math.random() * 2 - 1) * 2.5 * k;
    n.labelEl.setAttribute('transform', `translate(${dx.toFixed(1)} ${dy.toFixed(1)}) rotate(${tilt.toFixed(1)} ${n.x} ${n.y})`);
  });
}

function projectSlotAngle(n, s, now){
  const spin = REDUCED ? 0 : (now / 1000) * ORBIT_SPEED;
  return s.baseA + spin;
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
  // ingresso al livello 2: A lineare (dot -> posto nel pannello), B lineare
  // (cornice dell'immagine -> rettangolo del pannello). Niente easing: il moto
  // è lineare come richiesto, così l'immagine "accompagna" il cerchio in focus.
  let ir = null;
  if(intro && intro.out){
    // chiusura: le stesse due fasi al contrario. Prima il bordo si richiude dal
    // pannello sull'immagine, poi immagine e cornice tornano al projectDot (rect
    // vivo: a focusT=0 coincide col puntino sull'anello del livello 1).
    const el = now - intro.start;
    const tB = clamp(el / INTRO_B_MS, 0, 1);
    const tA = clamp((el - INTRO_B_MS) / INTRO_A_MS, 0, 1);
    const img = tA > 0 ? lerpRect(intro.rect1, focusSlotRect(focusNode, readIdx, now), tA)
                       : intro.rect1;
    ir = { img, border: tA > 0 ? img : lerpRect(PANEL, intro.rect1, tB) };
  } else if(intro){
    const el = now - intro.start;
    const tA = clamp(el / INTRO_A_MS, 0, 1);
    const tB = clamp((el - INTRO_A_MS) / INTRO_B_MS, 0, 1);
    const img = lerpRect(intro.rect0, intro.rect1, tA);
    ir = { img, border: tA < 1 ? img : lerpRect(intro.rect1, PANEL, tB) };
  }
  // raggio dell'anello preview in focus: distanza-gap oltre il bordo del cerchio
  const focusRingTarget = R * FOCUS_SCALE + FOCUS_GAP;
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
    const showProjects = n !== hubNode && vr >= R*0.5; // niente preview su About né sui cerchi rimpiccioliti
    if(n !== hubNode) n.projectEls.forEach(el => { el.style.display = showProjects ? '' : 'none'; });
    if(showProjects){
      const op = clamp(n === hubNode ? 1 : n.morphT, 0, 1);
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
          const im = p.im, k = THUMB_SIZE / Math.max(im.w, im.h);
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
        const size = isFocus ? DOT_SIZE + (THUMB_SIZE - DOT_SIZE) * focusT : DOT_SIZE;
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
        // in focus le preview orbitanti sono cliccabili (swap col pannello)
        el.style.pointerEvents = isFocus && focusT > 0.9 && !intro ? 'all' : 'none';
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
    // Al livello 0 il bordo boil è spento: al suo posto c'è lo scarabocchio vivo p5
    // (il boil resta solo sul riempimento).
    const fill = n === hubNode ? hexLerp(COLORS[state], DISC_FILL, logoOpacity) : COLORS[state];
    const stroke = (n === hubNode && logoOpacity > 0.01) ? 'none' : '#404040';
    const circleEl = rc.circle(n.x, n.y, vr*2, {
      fill, fillStyle:'solid', stroke, strokeWidth:2.5,
      roughness:2.2, bowing:3, seed: boilSeed + n.seedBase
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

  // bordo del pannello di lettura: la stessa cornice rough (stesso seed, stesso
  // tratto) che copriva la preview ora in lettura, allargata al pannello.
  // Durante lo swap si anima: si stringe sull'immagine uscente, poi si riallarga
  // dal contenuto entrante fino al pannello.
  // in chiusura la cornice esiste solo finché dura l'animazione di rientro
  if(focusNode && (intro || (focusDir === 1 && focusT > 0.02))){
    let rect = PANEL, seedIdx = readIdx, contentTarget = null;
    if(ir){ rect = ir.border; contentTarget = ir.img; } // ingresso: cornice dell'immagine che si apre
    if(sw){
      // il bordo insegue l'elemento attivo: A si chiude dal pannello allo slot
      // della preview uscente; B si riapre dallo slot della entrante al pannello.
      const ringF = PROJECT_RING_R + (focusRingTarget - PROJECT_RING_R) * focusT;
      const pp = projectSlotPoints(focusNode, now, ringF)[sw.activeIdx];
      const im = pp.im, k = THUMB_SIZE / Math.max(im.w, im.h);
      const pw = im.w*k, ph = im.h*k;
      const slot = { x: pp.sx - pw/2, y: pp.sy - ph/2, w: pw, h: ph };
      rect = sw.phaseA ? lerpRect(PANEL, slot, sw.tA) : lerpRect(slot, PANEL, sw.tB);
      // il contenuto (immagine) segue outRect->slot (A) e slot->inRect (B):
      // la tratteggiata si aggancia qui così non si stacca mai dal contenuto.
      contentTarget = sw.phaseA ? lerpRect(readSwap.outRect, slot, sw.tA)
                                : lerpRect(slot, readSwap.inRect, sw.tB);
      seedIdx = sw.activeIdx;
    }
    const border = rc.rectangle(rect.x, rect.y, rect.w, rect.h, {
      stroke:'#404040', strokeWidth:1.5, roughness:1.6, bowing:1.5,
      seed: boilSeed + focusNode.seedBase + seedIdx*13, disableMultiStroke: true
    });
    // durante l'ingresso la cornice è già piena: è la stessa del dot, non deve sfumare
    getPaths(border).forEach(pp => pp.style.opacity = intro ? 1 : focusT);
    boilLayer.appendChild(border);

    // tratteggiata dal bordo di F al contenuto in lettura. Durante lo swap insegue
    // l'elemento attivo (uscente che si chiude / entrante che cresce); a riposo
    // punta al lato sinistro del pannello.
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
    // resta solo quello tra hubNode e il cerchio in focus
    const op = clamp(b.morphT, 0, 1) * (focusNode && b !== focusNode ? 1 - focusT : 1);
    getPaths(el).forEach(pp => { pp.style.strokeDasharray = '9 7'; pp.style.opacity = op; });
    l1LinkLayer.appendChild(el);
  });
}

function updateHubFan(now){
  fanLineLayer.replaceChildren();
  fanFrameLayer.replaceChildren();
  NODES.filter(n => n.selected).forEach(n => {
    const elapsed = REDUCED ? Infinity : now - n.fanStart;
    const lineProgress = Math.min(elapsed / LINE_DURATION, 1);
    projectSlotPoints(n, now).forEach((p, i) => {
      const x1 = n.x + (PROJECT_RING_R + FAN_OFFSET) * p.dx,          y1 = n.y + (PROJECT_RING_R + FAN_OFFSET) * p.dy;
      const x2 = n.x + (PROJECT_RING_R + FAN_OFFSET + p.ray) * p.dx,  y2 = n.y + (PROJECT_RING_R + FAN_OFFSET + p.ray) * p.dy;
      const lineEl = rc.line(x1, y1, x2, y2, {
        stroke:'#404040', strokeWidth:2, roughness:1.8, bowing:1,
        seed: boilSeed + n.seedBase + i*17 + 3, disableMultiStroke: true
      });
      getPaths(lineEl).forEach(pp => {
        const len = pp.getTotalLength();
        pp.style.strokeDasharray = len;
        pp.style.strokeDashoffset = len * (1 - lineProgress);
      });
      fanLineLayer.appendChild(lineEl);
      const borderElapsed = elapsed - LINE_DURATION;
      if(borderElapsed >= 0){
        const im = p.im;
        const off = (Math.abs(p.dx) * im.w + Math.abs(p.dy) * im.h) / 2;
        const cx = x2 + off * p.dx, cy = y2 + off * p.dy;
        const box = { bx: cx - im.w/2, by: cy - im.h/2, w: im.w, h: im.h };
        if(!n.appeared[i]){
          const imageEl = document.createElementNS(svgNS, 'image');
          imageEl.setAttribute('href', p.im.href);
          imageEl.setAttribute('width', box.w); imageEl.setAttribute('height', box.h);
          imageEl.setAttribute('preserveAspectRatio', 'xMidYMid meet');
          n.fanGroup.appendChild(imageEl);
          n.fanImgEls[i] = imageEl;
          n.appeared[i] = true;
        }
        n.fanImgEls[i].setAttribute('x', box.bx);
        n.fanImgEls[i].setAttribute('y', box.by);
        const borderProgress = Math.min(borderElapsed / p.im.borderDuration, 1);
        const { anchor, order } = cornersFor(dirKey(p), box);
        const pts = [anchor, ...order, anchor].map(pt => [pt.x, pt.y]);
        const borderEl = rc.linearPath(pts, {
          stroke:'#404040', strokeWidth:2.5, roughness:2.2, bowing:2.5,
          seed: boilSeed + n.seedBase + i*23 + 7, disableMultiStroke: true
        });
        getPaths(borderEl).forEach(pp => {
          const len = pp.getTotalLength();
          pp.style.strokeDasharray = len;
          pp.style.strokeDashoffset = len * (1 - borderProgress);
        });
        fanFrameLayer.appendChild(borderEl);
      }
    });
  });
}

function startHubFan(n){
  n.fanStart = performance.now();
  n.appeared = n.projectSlots.map(() => false);
  n.fanImgEls = n.projectSlots.map(() => null);
}
function clearHubFan(n){
  while(n.fanGroup.firstChild) n.fanGroup.removeChild(n.fanGroup.firstChild);
  n.appeared = []; n.fanImgEls = [];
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
  updateHubFan(now);
  updateLogo(now);
  // pannello di lettura: entra/esce col focus
  readPanel.style.opacity = focusT;
  readPanel.style.display = focusNode && focusT > 0.02 ? '' : 'none';
}

function frame(now){
  updateLevel0(now);
  physics(now);
  updateFocus(now);
  if(intro && now - intro.start >= INTRO_A_MS + INTRO_B_MS) finishIntro();
  if(readSwap && now - readSwap.start >= SWAP_A_MS + SWAP_B_MS) finishSwap();
  if(now - lastDraw >= ms){ render(now); boilSeed++; lastDraw = now; }
  if(now - lastText >= textMs){ jitterLabels(); lastText = now; }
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
    if(level === 2){ if(n === focusNode && !readSwap && !intro) reverseFocus(); return; }
    if(n === hubNode){
      // About mantiene la vecchia selezione (fan di immagini)
      const wasSelected = n.selected;
      NODES.forEach(o => { if(o.selected){ o.selected = false; clearHubFan(o); } });
      n.selected = !wasSelected;
      if(n.selected){ startHubFan(n); }
      sync(n);
      return;
    }
    enterLevel2(n); // i tre cerchi: niente più "selezionato", si entra nel livello immagini
  });
  hitLayer.appendChild(hit);
  n.hitEl = hit;
});
svg.appendChild(hitLayer);

function enterLevel1(){
  if(level !== 0) return;
  level = 1;
  showLevelControls();
  label.textContent = 'livello 1';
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
  if(REDUCED){
    growStart -= GROW_MS + 100; // salto allo stato finale
    updateLevel0(performance.now());
    render(performance.now());
    scribbleRedraw(); // con noLoop il canvas non si pulisce da solo
  }
}

function enterLevel2(n){
  NODES.forEach(o => { if(o.selected){ o.selected = false; clearHubFan(o); } });
  level = 2;
  showLevelControls();
  focusNode = n; focusDir = 1; focusStart = performance.now();
  // rect di partenza: il projectDot in lettura dov'è adesso, sull'anello del livello 1
  const p0 = projectSlotPoints(n, performance.now())[0];
  const k0 = DOT_SIZE / Math.max(p0.im.w, p0.im.h);
  const w0 = p0.im.w * k0, h0 = p0.im.h * k0;
  setPanel(n, 0); // all'ingresso la prima immagine è in lettura
  readPanel.classList.add('swapping'); // testo nascosto fino alla fase C
  readPanel.style.display = ''; // serve visibile per misurare il rect d'arrivo
  const rect1 = rectToVB(readImg.getBoundingClientRect());
  intro = { start: performance.now(),
            rect0: { x: p0.sx - w0/2, y: p0.sy - h0/2, w: w0, h: h0 },
            rect1 };
  // un solo giro di slot equispaziati sull'anello: prima le immagini di progetto,
  // poi hubNode (unico satellite in orbita) -> nessuna sovrapposizione
  n.slotBase = Math.atan2(n.y - H/2, n.x - W/2);
  const step = 2*Math.PI / (n.projectSlots.length + 1);
  n.projectSlots.forEach((s, i) => s.baseA = n.slotBase + i * step);
  NODES.forEach(o => { o.pinned = true; o.hovering = false; o.vx = 0; o.vy = 0; });
  label.textContent = `livello 2 · ${n.name}`;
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
  if(intro) finishIntro(); // eventuale rientro a metà: si riparte dallo stato pieno
  if(focusDir === -1){
    // chiusura: il pannello si richiude sull'immagine, che torna projectDot
    readPanel.classList.add('swapping'); // titolo e testo escono subito
    intro = { start: performance.now(), rect1: rectToVB(readImg.getBoundingClientRect()), out: true };
  }
  if(REDUCED){
    focusStart -= GROW_MS + 100; // salto allo stato finale della nuova direzione
    finishIntro();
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
  if(level === 1) label.textContent = `${n.name} — ${LABELS[nodeState(n)]}`;
  if(REDUCED) render(performance.now());
}

fpsSlider.addEventListener('input', () => {
  fpsOut.textContent = fpsSlider.value;
  ms = 1000 / Number(fpsSlider.value);
});
fontSel.addEventListener('change', applyFont);
txtFps.addEventListener('input', () => {
  txtFpsOut.textContent = txtFps.value;
  textMs = 1000 / Number(txtFps.value);
});
txtInt.addEventListener('input', () => {
  txtIntOut.textContent = txtInt.value;
  if(REDUCED || Number(txtInt.value) === 0) jitterLabels();
});

const orbitR = document.getElementById('orbit-r');
const orbitROut = document.getElementById('orbit-r-out');
const floatAmp = document.getElementById('float-amp');
const floatAmpOut = document.getElementById('float-amp-out');
orbitR.addEventListener('input', () => {
  orbitROut.textContent = orbitR.value;
  ORBIT_R = Number(orbitR.value);
  layoutCategoryNodes();
  if(REDUCED) render(performance.now());
});
floatAmp.addEventListener('input', () => {
  floatAmpOut.textContent = floatAmp.value;
  FLOAT_FILL = Number(floatAmp.value) / 100;
});

// velocità gif e colore sfondo del nodo-logo
const gifSpeedSlider = document.getElementById('gif-speed');
const gifSpeedOut = document.getElementById('gif-speed-out');
gifSpeedSlider.addEventListener('input', () => {
  gifSpeed = Number(gifSpeedSlider.value);
  gifSpeedOut.textContent = gifSpeed.toFixed(1) + '×';
});
const discColor = document.getElementById('disc-color');
discColor.addEventListener('input', () => {
  DISC_FILL = discColor.value;
  if(REDUCED) render(performance.now());
});

function resetProjectSlots(){
  NODES.forEach(n => { n.selected = false; clearHubFan(n); });
  layoutProjectSlots();
  if(level === 1) label.textContent = 'livello 1';
  if(REDUCED) render(performance.now());
}
const thumbSizeSlider = document.getElementById('prev-size');
const thumbSizeOut = document.getElementById('prev-size-out');
thumbSizeSlider.addEventListener('input', () => {
  THUMB_SIZE = Number(thumbSizeSlider.value);
  thumbSizeOut.textContent = thumbSizeSlider.value;
  if(REDUCED) render(performance.now());
});
const swapA = document.getElementById('swap-a'), swapAOut = document.getElementById('swap-a-out');
const swapB = document.getElementById('swap-b'), swapBOut = document.getElementById('swap-b-out');
swapA.addEventListener('input', () => { SWAP_A_MS = Number(swapA.value); swapAOut.textContent = swapA.value; });
swapB.addEventListener('input', () => { SWAP_B_MS = Number(swapB.value); swapBOut.textContent = swapB.value; });
const seedSize = document.getElementById('seed-size'), seedSizeOut = document.getElementById('seed-size-out');
const seedGap = document.getElementById('seed-gap'), seedGapOut = document.getElementById('seed-gap-out');
seedSize.addEventListener('input', () => { SEED_OF_HUB = Number(seedSize.value); seedSizeOut.textContent = SEED_OF_HUB.toFixed(2); if(REDUCED) render(performance.now()); });
seedGap.addEventListener('input', () => { SEED_GAP_2 = Number(seedGap.value); seedGapOut.textContent = seedGap.value; if(REDUCED) render(performance.now()); });
const introA = document.getElementById('intro-a'), introAOut = document.getElementById('intro-a-out');
const introB = document.getElementById('intro-b'), introBOut = document.getElementById('intro-b-out');
introA.addEventListener('input', () => { INTRO_A_MS = Number(introA.value); introAOut.textContent = introA.value; });
introB.addEventListener('input', () => { INTRO_B_MS = Number(introB.value); introBOut.textContent = introB.value; });
const focusSize = document.getElementById('focus-size'), focusSizeOut = document.getElementById('focus-size-out');
const focusGap = document.getElementById('focus-gap'), focusGapOut = document.getElementById('focus-gap-out');
focusSize.addEventListener('input', () => { FOCUS_SCALE = Number(focusSize.value); focusSizeOut.textContent = Number(focusSize.value).toFixed(1); if(REDUCED) render(performance.now()); });
focusGap.addEventListener('input', () => { FOCUS_GAP = Number(focusGap.value); focusGapOut.textContent = focusGap.value; if(REDUCED) render(performance.now()); });
rerollBtn.addEventListener('click', resetProjectSlots);
imgSizeSlider.addEventListener('input', () => {
  imgSizeOut.textContent = imgSizeSlider.value;
  IMG_BASE = Number(imgSizeSlider.value);
  resetProjectSlots();
});

// --- bordo scarabocchio p5.js -------------------------------------------------
// p5 fa solo da loop e da generatore di punti: il tratto viene scritto nella
// polyline `scribbleEl` dentro l'SVG (coordinate = viewBox, zero conversioni), in
// un layer sotto le immagini. Una penna avanza attorno al nodo-logo: ogni frame aggiunge punti in unit-space
// al buffer; i punti più vecchi di VIS_LOOPS giri muoiono nell'ordine di nascita
// (taglio per angolo, indipendente dal framerate). La linea nasce da un punto
// unico, cresce, e da lì gira all'infinito con la coda che si cancella.
let PEN_SPEED = 3.5;   // rad/s (~un giro in 1.8s, ritmo di line_draw.mp4)
let VIS_LOOPS = 4.5;   // giri visibili
const STEP_A = 0.06;   // passo angolare tra punti consecutivi
let scribbleReset = () => {}, scribbleRedraw = () => {};

new p5(p => {
  let head, startA, ph, pts;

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
  };

  p.draw = () => {
    if(logoOpacity <= 0.01){
      if(pts.length) pts.length = 0;
      scribbleEl.setAttribute('points', '');
      return;
    }
    if(!REDUCED){
      head += PEN_SPEED * Math.min(p.deltaTime, 100) / 1000; // cap: niente balzi al rientro dal tab
      while((pts.length ? pts[pts.length-1].a : -Infinity) < head)
        pts.push(unitPoint(pts.length ? pts[pts.length-1].a + STEP_A : startA));
      while(pts.length && pts[0].a < head - VIS_LOOPS*2*Math.PI) pts.shift();
    }
    const vr = R * hubNode.scale;
    scribbleEl.setAttribute('points',
      pts.map(q => `${hubNode.x + q.x*vr},${hubNode.y + q.y*vr}`).join(' '));
    scribbleEl.style.opacity = logoOpacity;
  };
});

const penSpeed = document.getElementById('pen-speed');
const penSpeedOut = document.getElementById('pen-speed-out');
penSpeed.addEventListener('input', () => {
  PEN_SPEED = Number(penSpeed.value);
  penSpeedOut.textContent = PEN_SPEED.toFixed(1);
});
const zoomMs = document.getElementById('zoom-ms');
const zoomMsOut = document.getElementById('zoom-ms-out');
zoomMs.addEventListener('input', () => {
  GROW_MS = Number(zoomMs.value);
  zoomMsOut.textContent = zoomMs.value;
});
const visLoops = document.getElementById('vis-loops');
const visLoopsOut = document.getElementById('vis-loops-out');
visLoops.addEventListener('input', () => {
  VIS_LOOPS = Number(visLoops.value);
  visLoopsOut.textContent = VIS_LOOPS.toFixed(1);
  if(REDUCED) scribbleReset(); // in statico rigenera i giri col nuovo valore
});

document.getElementById('reset').addEventListener('click', () => {
  level = 0;
  showLevelControls();
  label.textContent = 'livello 0';
  logoOpacity = 1; aboutLabelOpacity = 0; gifIdx = 0;
  focusNode = null; focusT = 0; focusDir = 1; // azzera anche il livello 2
  if(readSwap) finishSwap();
  if(intro) finishIntro();
  NODES.forEach(n => { n.selected = false; n.hovering = false; clearHubFan(n); });
  hubNode.scale = L0_SCALE;
  hubNode.pinned = false; // poteva essere satellite di un cerchio in focus
  categoryNodes.forEach(o => { o.scale = SEED_SCALE; o.pinned = true; o.morphT = 0; });
  NODES.forEach(n => n.hitEl.style.cursor = (n === hubNode ? 'pointer' : 'default'));
  layoutProjectSlots();
  scribbleReset(); // nuovo scarabocchio ad ogni riavvio
  updateLevel0(performance.now()); // riposiziona subito i mini sull'anello (serve con reduced motion)
  render(performance.now());
});

// --- persistenza configurazione ---------------------------------------------
// I valori dei controlli UI formano lo stato della configurazione: "apply" li
// salva in localStorage (ripresi ad ogni reload) e scrive un file JSON scaricabile;
// "importa" ricarica quel file. applyConfig riusa gli handler esistenti dei
// controlli (dispatch dell'evento) invece di riassegnare le variabili a mano.
const CFG_KEY = 'juga-proto-v4';
const CFG_IDS = ['fps','font-sel','txt-fps','txt-int','gif-speed','disc-color',
                 'pen-speed','vis-loops','zoom-ms','sat-size','orbit-r','float-amp','prev-size',
                 'swap-a','swap-b','focus-size','focus-gap','intro-a','intro-b',
                 'seed-size','seed-gap'];
function collectConfig(){
  const cfg = {};
  CFG_IDS.forEach(id => cfg[id] = document.getElementById(id).value);
  return cfg;
}
function applyConfig(cfg){
  CFG_IDS.forEach(id => {
    if(cfg[id] == null) return;
    const el = document.getElementById(id);
    el.value = cfg[id];
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input'));
  });
}
function restoreConfig(){
  try{ const raw = localStorage.getItem(CFG_KEY); if(raw) applyConfig(JSON.parse(raw)); }
  catch(e){ /* config assente o corrotta: si usano i default */ }
}
const cfgStatus = document.getElementById('cfg-status');
function flashStatus(msg){ cfgStatus.textContent = msg; setTimeout(() => cfgStatus.textContent = '', 2000); }
document.getElementById('cfg-apply').addEventListener('click', () => {
  const cfg = collectConfig();
  localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
  const blob = new Blob([JSON.stringify(cfg, null, 2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'juga-proto-config.json'; a.click();
  URL.revokeObjectURL(a.href);
  flashStatus('salvato ✓');
});
document.getElementById('cfg-import').addEventListener('change', e => {
  const file = e.target.files[0];
  if(file) file.text().then(txt => {
    try{ applyConfig(JSON.parse(txt)); localStorage.setItem(CFG_KEY, JSON.stringify(collectConfig())); flashStatus('importato ✓'); }
    catch(err){ flashStatus('file non valido'); }
  });
  e.target.value = '';
});

restoreConfig(); // ripristina lo stato salvato prima del primo paint
layoutProjectSlots();
showLevelControls(); // mostra il gruppo del livello 0 (livello iniziale)
updateLevel0(performance.now()); // primo paint già coi mini-satelliti sull'anello
render(performance.now());
jitterLabels();
if(!REDUCED) requestAnimationFrame(frame);
