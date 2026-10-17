# SEO di base — Juga Space

**Data:** 2026-10-17 · **Oggetto:** `app/index.html`, `app/vite.config.js`, `app/src/content/site.json` (+ schema), `app/public/` · **Scopo:** far capire ai motori di ricerca e alle anteprime dei social chi è Giulia e cosa fa, senza cambiare il sito.

Fonte: analisi dei contenuti del 17/10 (`/design:ux-copy`). Il sito oggi, per un motore di ricerca, è quasi vuoto: i testi dei progetti entrano nella pagina solo al clic su un cerchio (`#read-title`, `#read-body`), e Google non clicca. In `<head>` mancano descrizione, anteprima per i social, favicon, canonical e dati strutturati; in `public/` mancano `robots.txt` e `sitemap.xml`.

Questa attività sistema **i metadati e i testi**. Far leggere a Google i testi dei progetti è un'attività a parte (§8).

---

## 1. Decisioni di Giulia (17/10)

- **Nome del sito: Juga Space** (GIUlia GAlizzi). "Jugacreator" / "juga.creator" è l'handle di Instagram e della Gmail.
- **Città: Bergamo.**
- **Dominio: `https://jugaspace.xyz`**, comprato su Cloudflare, attivo, unico dominio. Risponde già col sito (verificato il 17/10). `www.jugaspace.xyz` invece non risponde.

## 2. Testi

| Dove | Oggi | Nuovo | Stato |
|---|---|---|---|
| Titolo della scheda (`<title>`) | Juga Space — Giulia Galizzi, Creative Technologist | **Juga Space \| Giulia Galizzi \| Creative Technologist** (51 battute) | ✅ approvato |
| Descrizione (`meta description`, anche `og:description`) | — | **Juga Space is the portfolio of Giulia Galizzi, creative technologist based in Bergamo: audio-reactive visuals in TouchDesigner, VJ sets, motion design.** (151) | ✅ approvato |
| About (`site.json` → `giulia.text`) | I'm Giulia, a multimedia creative: websites, audio-reactive visuals, photo and video, between hand, digital and AI. | **I'm Giulia Galizzi, a creative technologist based in Bergamo: websites, audio-reactive visuals, photo and video, between hand, digital and AI.** (142, nel post-it) | ✅ approvato |
| Copyright (`index.html`, `#page-copyright`) | © 2026 Giulia Galizzi (jugacreator) | **© 2026 Giulia Galizzi (Jugacreator)** | ✅ approvato |
| Ruolo di BLE BLE (`ble-ble.role`) | Motion Graphic | **Motion Designer** | ✅ approvato |

L'apostrofo di "I'm" resta quello tipografico (’), come oggi. Nella descrizione e nel titolo non conta il font: li scrive il browser o il motore di ricerca.

## 3. Metadati in `<head>` (`app/index.html`)

Subito dopo `<title>`, in quest'ordine:

```html
<meta name="description" content="…descrizione del §2…">
<link rel="canonical" href="https://jugaspace.xyz/">
<link rel="icon" href="/favicon.png" type="image/png" sizes="48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Juga Space">
<meta property="og:title" content="Juga Space | Giulia Galizzi | Creative Technologist">
<meta property="og:description" content="…descrizione del §2…">
<meta property="og:url" content="https://jugaspace.xyz/">
<meta property="og:image" content="https://jugaspace.xyz/anteprima.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="…">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
```

Canonical e `og:url` assoluti: l'indirizzo `workers.dev` del Worker resta raggiungibile, e così Google sa che quello vero è il dominio.

## 4. Dati strutturati (JSON-LD), generati alla build

Un `<script type="application/ld+json">` scritto dal plugin che c'è già in `vite.config.js` (`transformIndexHtml`), ricavato da `site.json`: i contenuti restano in un posto solo.

- **`WebSite`**: `name` "Juga Space", `url`, `publisher` → la persona.
- **`Person`**: `name` "Giulia Galizzi", `alternateName` ["Jugacreator", "juga.creator"], `jobTitle` "Creative Technologist", `address` Bergamo, IT (`addressLocality`, `addressCountry`), `url`, `image` (foto di About), `sameAs` = i link di About (Instagram, LinkedIn), `description` = testo di About.
- **Un `CreativeWork` per progetto**: `name`, `dateCreated` (`year`), `description` (`text`), `image` (URL assoluto del WebP), `genre` (`type`), `sameAs` (il link "View project", se c'è), `creator` → la persona.

È il primo punto da cui Google legge i testi dei progetti, ma non vale come testo della pagina: per quello serve il §8.

**Flower:** il 17/10 Giulia ha mandato una traccia del testo ("uno dei miei primi studi in TouchDesigner, una visual in loop che punta sul visivo; la ricerca va dall’immagine iniziale al movimento che smuove la texture e dissolve la forma"). Si va per la strada A, senza campo `draft`. Proposti `year` 2025 (il post Instagram è del 17/10/2025), `role` Visual Artist, `type` Personal project; il testo inglese si sceglie tra le bozze date in chat. Le due strade valutate:
- **A (consigliata):** Giulia manda i testi veri e Flower entra come gli altri.
- **B:** campo facoltativo `"draft": true` in `site.json` (e nello schema). Il progetto si vede sul sito come oggi, resta fuori dai dati strutturati, e la build lo segnala con un avviso. Si toglie quando arrivano i testi.

## 5. Testo alternativo delle immagini

Campo facoltativo **`alt`** per progetto in `site.json` (e nello schema). `main.js` lo usa per `#read-img` (`c.alt || c.title`, riga ~928), il JSON-LD per le immagini. Oggi l'`alt` è solo il titolo.

Per ora vale soprattutto per l'accessibilità: le immagini delle thumb stanno in `<image>` SVG e quella in lettura compare solo al clic, quindi Google non le vede. Servirà all'indice del §8. Bozze da approvare:

| Progetto | `alt` |
|---|---|
| game-over | Black-and-white kaleidoscope of glowing lines, a frame from the Game Over music video |
| dancers-map | A dancer's body warped into red, yellow and black shapes, a frame from Dancers Map |
| vtwo | Mirrored cyan and magenta chevrons on white, a frame from VTwo |
| planet-rock | A mountain stream turned into psychedelic glitch contours in blue, red and yellow |
| dune | Book mockup with a Dune cover: an orange dune under a violet sky, from a failed analog shot |
| flower | An orange glowing shape among dark grass, a frame from Flower |
| ble-ble | The word BLE repeated in black on neon yellow, warped by sound |
| giulia | Black-and-white portrait of Giulia Galizzi in front of a wall of fashion magazine cutouts |

## 6. File nuovi in `app/public/`

Vanno direttamente in `public/` come i video: non passano da `npm run media`, che converte tutto in WebP.

- **`robots.txt`**: tutto permesso, più `Sitemap: https://jugaspace.xyz/sitemap.xml`.
- **`sitemap.xml`**: una sola URL, `https://jugaspace.xyz/`.
- **`favicon.png`** (48×48) e **`apple-touch-icon.png`** (180×180): **il logo del livello 0 così com'è, col cerchio giallo disegnato a mano** (`logoScribble` + `logoFill`) e il segno nero (scelta di Giulia del 17/10). Si ricavano dalla stessa foto Playwright del livello 0, ritagliata sul `logoNode`. Fondo trasparente per la favicon, crema per l'icona Apple (iOS non tiene la trasparenza). Fatte una volta con sharp, ~1 e ~6 KB. Con `<link rel="icon">` Chrome non chiede più `/favicon.ico`, quindi nessuna richiesta fallita nello smoke test.
- **`anteprima.jpg`** (1200×630, JPG perché non tutti i social leggono il WebP, ~100 KB): l'immagine dei link condivisi. Scelto (17/10): **il livello 0** (il logo giallo sul quaderno, con la firma), fotografato una volta con Playwright a 1200×630. Il sito non la scarica mai: la leggono solo i social e i motori di ricerca.

Peso aggiunto per chi visita il sito: la favicon (~1 KB) e il JSON-LD nell'HTML (~3 KB, ~1 KB gzip).

## 7. Da fare a mano su Cloudflare e Google (Giulia, dopo la pubblicazione)

1. **Controllare a quale Worker è collegato il dominio** (Worker → Domini e route). Se è `jugacreator`, il Worker `jugaspace` probabilmente non serve più.
2. **`www.jugaspace.xyz`**: facoltativo, un reindirizzamento a `jugaspace.xyz` (Regole di reindirizzamento). Oggi non risponde.
3. **Indirizzo `workers.dev`**: col canonical non fa danni. Si può disattivare (Domini e route) quando il dominio funziona bene.
4. **Google Search Console**: aggiungere la proprietà di dominio `jugaspace.xyz` (Cloudflare la verifica da solo, via DNS), inviare `sitemap.xml`, poi chiedere l'indicizzazione della home.
5. **Controlli dopo la pubblicazione**: Test dei risultati multimediali di Google sui dati strutturati; Post Inspector di LinkedIn e Sharing Debugger di Facebook sull'anteprima (svuotano anche la cache dei vecchi link).

## 8. Fuori da questa attività

- **Indice dei progetti nell'HTML**, generato alla build da `site.json`: titolo, riga meta e testo di ogni progetto, scritti nella pagina e leggibili da Google senza clic. È **il prossimo passo più importante** per farsi trovare sui contenuti. Va deciso come non far leggere i progetti due volte ai lettori di schermo (una volta da lì, una dai pulsanti "Read …" della scena).
- **Una pagina per progetto** (link condivisibili, indicizzazione piena): è il caso in cui si riconsidera Astro, come dicono le decisioni in vigore.
- **Una versione in italiano**: il sito resta in inglese (decisione del 30/09).

## 9. Effetti visibili e verifica

Cosa cambia a video: il copyright ("Jugacreator"), l'About al livello 2, il ruolo di BLE BLE (se confermato), la favicon nella scheda del browser. Tutto il resto è in `<head>` o nei file nuovi.

- `npm run build` senza errori. Con la strada B del §4, l'avviso "flower è in bozza".
- Nel `dist/index.html`: metadati del §3 e JSON-LD valido. Il JSON-LD si controlla con un `JSON.parse` nello smoke test, ed eventualmente con validator.schema.org.
- `npm test` verde: zero errori in console, zero richieste fallite (favicon compresa).
- Screenshot desktop e mobile: uguali a prima, salvo copyright, About, BLE BLE e favicon.

## 10. Domande aperte

1. **BLE BLE**: "Motion Designer" al posto di "Motion Graphic"?
2. **Flower**: testi veri adesso (A) o `draft` (B)?
3. **`alt`**: le bozze del §5 vanno bene?
4. **Anteprima dei link**: il livello 0 va bene, o preferisci un'altra immagine (una foto di un progetto, il ritratto di About)?
