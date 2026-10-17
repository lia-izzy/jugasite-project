import { defineConfig } from 'vite';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const qui = p => fileURLToPath(new URL(p, import.meta.url));
const leggiContenuti = () => ({
  site: JSON.parse(readFileSync(qui('./src/content/site.json'), 'utf8')),
  media: JSON.parse(readFileSync(qui('./src/content/media.json'), 'utf8'))
});

// Controllo dei contenuti, a ogni avvio di dev e build: se site.json cita un progetto che non c'è,
// un'immagine non convertita (manca npm run media) o un video che non esiste, la build si ferma e
// Cloudflare non pubblica: online resta la versione di prima. Un testo troppo lungo per il post-it
// è solo un avviso.
// battute che stanno nel post-it quadrato (288px sul desktop, 280 su telefono) a 18px con la riga dei
// link: 158-182 secondo le parole (misurate il 12/10; erano 176 a 16px, quando si allungava)
const POSTIT_MAX = 155;
// battute della descrizione che Google mostra nei risultati prima di tagliarla
const DESCRIZIONE_MAX = 160;

function controllaContenuti(){
  const { site, media } = leggiContenuti();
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
  if(!existsSync(qui(`./public/${site.site.image}`))) errori.push(`l'anteprima dei link "public/${site.site.image}" non esiste`);
  if(site.site.description.length > DESCRIZIONE_MAX) avvisi.push(`la descrizione del sito ha ${site.site.description.length} battute, Google ne mostra ~${DESCRIZIONE_MAX}`);
  return { errori, avvisi };
}

// SEO (spec 2026-10-17-seo-di-base.md): titolo, descrizione, anteprima dei link e dati strutturati
// nascono da site.json ("site", About e progetti), così i testi stanno in un posto solo.
const attributo = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function datiStrutturati({ site, media }){
  const { url, name, person } = site.site;
  const about = site.projects[site.about.project];
  const idPersona = `${url}/#person`;
  const progetti = Object.entries(site.projects).filter(([id]) => id !== site.about.project);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': `${url}/#website`, url: `${url}/`, name, inLanguage: 'en', publisher: { '@id': idPersona } },
      {
        '@type': 'Person', '@id': idPersona, name: person.name, alternateName: person.alternateName,
        jobTitle: person.jobTitle, description: about.text.join(' '), url: `${url}/`,
        image: url + media[about.image].src,
        address: { '@type': 'PostalAddress', addressLocality: person.city, addressCountry: person.country },
        sameAs: (about.links || []).map(l => l.url)
      },
      ...progetti.map(([id, p]) => ({
        '@type': 'CreativeWork', '@id': `${url}/#${id}`, name: p.title,
        ...(p.year && { dateCreated: p.year }), ...(p.type && { genre: p.type }),
        description: p.text.join(' '), image: url + media[p.image].src,
        ...(p.links?.length && { sameAs: p.links.map(l => l.url) }),
        creator: { '@id': idPersona }
      }))
    ]
  };
}

function testa(contenuti){
  const { url, name, title, description, image, imageAlt } = contenuti.site.site;
  const meta = [
    `<meta name="description" content="${attributo(description)}">`,
    `<link rel="canonical" href="${url}/">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${attributo(name)}">`,
    `<meta property="og:title" content="${attributo(title)}">`,
    `<meta property="og:description" content="${attributo(description)}">`,
    `<meta property="og:url" content="${url}/">`,
    `<meta property="og:image" content="${url}/${image}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${attributo(imageAlt)}">`,
    `<meta property="og:locale" content="en_US">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    // "<" scritto come \u003c: un testo con "</script>" non può chiudere il blocco prima del tempo
    `<script type="application/ld+json">${JSON.stringify(datiStrutturati(contenuti)).replace(/</g, '\\u003c')}</script>`
  ];
  return `<title>${attributo(title)}</title>\n` + meta.join('\n');
}

export default defineConfig({
  plugins: [{
    name: 'controllo-contenuti',
    buildStart(){
      const { errori, avvisi } = controllaContenuti();
      avvisi.forEach(a => this.warn(a));
      if(errori.length) this.error('contenuti non validi:\n  - ' + errori.join('\n  - '));
    },
    // il <title> di index.html è un segnaposto: lo sostituisce la testa scritta da site.json
    transformIndexHtml(html){
      return html.replace(/<title>[\s\S]*?<\/title>/, testa(leggiContenuti()));
    },
    generateBundle(){
      const { url } = leggiContenuti().site.site;
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${url}/sitemap.xml\n` });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source:
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${url}/</loc></url>\n</urlset>\n` });
    }
  }]
});
