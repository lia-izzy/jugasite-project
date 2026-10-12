import { defineConfig } from 'vite';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const qui = p => fileURLToPath(new URL(p, import.meta.url));

// Controllo dei contenuti, a ogni avvio di dev e build: se site.json cita un progetto che non c'è,
// un'immagine non convertita (manca npm run media) o un video che non esiste, la build si ferma e
// Cloudflare non pubblica: online resta la versione di prima. Un testo troppo lungo per il post-it
// è solo un avviso.
// battute che stanno nel post-it quadrato (288px sul desktop, 280 su telefono) a 18px con la riga dei
// link: 158-182 secondo le parole (misurate il 12/10; erano 176 a 16px, quando si allungava)
const POSTIT_MAX = 155;

function controllaContenuti(){
  const site = JSON.parse(readFileSync(qui('./src/content/site.json'), 'utf8'));
  const media = JSON.parse(readFileSync(qui('./src/content/media.json'), 'utf8'));
  const errori = [], avvisi = [];
  const citati = [...site.categories.flatMap(c => c.projects), site.about.project];
  citati.forEach(id => { if(!site.projects[id]) errori.push(`il progetto "${id}" è citato ma non esiste in "projects"`); });
  Object.entries(site.projects).forEach(([id, p]) => {
    if(!citati.includes(id)) avvisi.push(`il progetto "${id}" non sta in nessuna categoria: non si vede`);
    if(!media[p.image]) errori.push(`"${id}": l'immagine "${p.image}" non è in media.json (è in media-sorgenti/progetti/? poi npm run media)`);
    if(p.video && !existsSync(qui(`./public/video/${p.video}`))) errori.push(`"${id}": il video "public/video/${p.video}" non esiste`);
    const battute = p.text.join(' ').length;
    if(battute > POSTIT_MAX) avvisi.push(`"${id}": il testo ha ${battute} battute, il post-it ne tiene ~${POSTIT_MAX}`);
  });
  return { errori, avvisi };
}

export default defineConfig({
  plugins: [{
    name: 'controllo-contenuti',
    buildStart(){
      const { errori, avvisi } = controllaContenuti();
      avvisi.forEach(a => this.warn(a));
      if(errori.length) this.error('contenuti non validi:\n  - ' + errori.join('\n  - '));
    }
  }]
});
