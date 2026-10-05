// npm run media — converte le immagini di media-sorgenti/ in WebP dentro public/, con la stessa
// struttura di cartelle (media-sorgenti/pagina/postit.png -> public/pagina/postit.webp), e scrive
// in src/content/media.json larghezza e altezza di ogni immagine dei progetti: le proporzioni non si
// scrivono più a mano. Si lancia in locale quando cambia un'immagine; i WebP e media.json si
// committano, così la build su Cloudflare non deve convertire niente.
// I video non passano da qui: i loop .mp4 si esportano con la ricetta ffmpeg di STATUS.md e vanno
// direttamente in public/video/.
import { readdir, mkdir, stat, writeFile } from 'node:fs/promises';
import { join, relative, dirname, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const APP = join(dirname(fileURLToPath(import.meta.url)), '..');
const SORGENTI = join(APP, 'media-sorgenti');
const PUBBLICO = join(APP, 'public');
const MANIFEST = join(APP, 'src/content/media.json');
const LATO_MAX = 2560; // lato lungo massimo: lo sfondo (3506 px) scende qui, le altre immagini sono già sotto
const QUALITA = 80;    // q80: sul logo identico a occhio al PNG, -70% di peso
const ESTENSIONI = new Set(['.jpg', '.jpeg', '.png']);

async function* immagini(dir){
  for(const voce of await readdir(dir, { withFileTypes: true })){
    const p = join(dir, voce.name);
    if(voce.isDirectory()) yield* immagini(p);
    else if(ESTENSIONI.has(extname(voce.name).toLowerCase())) yield p;
  }
}
const recente = async (dest, src) => {
  try { return (await stat(dest)).mtimeMs >= (await stat(src)).mtimeMs; } catch { return false; }
};

const manifest = {};
let convertite = 0, saltate = 0, prima = 0, dopo = 0;
for await (const src of immagini(SORGENTI)){
  const rel = relative(SORGENTI, src).replaceAll('\\', '/');
  const relWebp = rel.slice(0, -extname(rel).length) + '.webp';
  const dest = join(PUBBLICO, relWebp);
  if(await recente(dest, src)) saltate++;
  else {
    await mkdir(dirname(dest), { recursive: true });
    await sharp(src)
      .resize({ width: LATO_MAX, height: LATO_MAX, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: QUALITA, effort: 6 })
      .toFile(dest);
    convertite++;
    prima += (await stat(src)).size; dopo += (await stat(dest)).size;
  }
  // site.json chiama le immagini dei progetti col nome del file sorgente ("dune.jpg")
  if(rel.startsWith('progetti/')){
    const { width, height } = await sharp(dest).metadata();
    manifest[basename(rel)] = { src: '/' + relWebp, w: width, h: height };
  }
}
const ordinato = Object.fromEntries(Object.keys(manifest).sort().map(k => [k, manifest[k]]));
await writeFile(MANIFEST, JSON.stringify(ordinato, null, 2) + '\n');
const kb = b => Math.round(b / 1024) + ' KB';
console.log(`convertite ${convertite}, già aggiornate ${saltate}` +
            (convertite ? ` · ${kb(prima)} -> ${kb(dopo)}` : '') + ` · manifest: ${Object.keys(ordinato).length} immagini`);
