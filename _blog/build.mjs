// Lascito · blog statico, senza dipendenze.
// Uso (dalla cartella lascito-sito):  node _blog/build.mjs
// Scrive: blog/index.html, blog/<slug>/index.html, blog/feed.xml, sitemap.xml, llms.txt
// Ogni articolo chiude con «## Domande frequenti» (3-4 domande «###»): vengono anche in JSON-LD FAQPage.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://lascito.eu";
const AUTORE = { name: "Ivano Sciretta", url: "https://www.ivanosciretta.tech" };

// ---------- markdown minimo: titoli, paragrafi, elenchi, citazioni, grassetto, corsivo, link ----------
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = (s) => esc(s)
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${u}"${/^https?:/.test(u) && !u.startsWith(SITE) ? ' rel="noopener" target="_blank"' : ""}>${t}</a>`)
  .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
  .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
function md(src) {
  const out = []; let list = null, para = [], quote = [];
  const flush = () => {
    if (para.length) { out.push(`<p>${inline(para.join(" "))}</p>`); para = []; }
    if (list) { out.push(`<${list.t}>${list.items.map((i) => `<li>${inline(i)}</li>`).join("")}</${list.t}>`); list = null; }
    if (quote.length) { out.push(`<blockquote><p>${inline(quote.join(" "))}</p></blockquote>`); quote = []; }
  };
  for (const raw of src.split("\n")) {
    const l = raw.trimEnd(); let m;
    if (!l.trim()) { flush(); continue; }
    if ((m = l.match(/^(#{2,3})\s+(.*)/))) { flush(); const id = slugify(m[2]); out.push(`<h${m[1].length} id="${id}">${inline(m[2])}</h${m[1].length}>`); continue; }
    if ((m = l.match(/^>\s?(.*)/))) { if (para.length || list) flush(); quote.push(m[1]); continue; }
    if ((m = l.match(/^[-*]\s+(.*)/))) { if (para.length || quote.length) flush(); if (!list || list.t !== "ul") { flush(); list = { t: "ul", items: [] }; } list.items.push(m[1]); continue; }
    if ((m = l.match(/^\d+\.\s+(.*)/))) { if (para.length || quote.length) flush(); if (!list || list.t !== "ol") { flush(); list = { t: "ol", items: [] }; } list.items.push(m[1]); continue; }
    if (list) { list.items[list.items.length - 1] += " " + l.trim(); continue; }
    para.push(l.trim());
  }
  flush(); return out.join("\n");
}
function slugify(s) { return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
function frontmatter(txt) {
  const m = txt.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/); if (!m) throw new Error("frontmatter mancante");
  const meta = {}; for (const r of m[1].split("\n")) { const k = r.match(/^(\w+):\s*(.*)$/); if (k) meta[k[1]] = k[2].replace(/^["']|["']$/g, ""); }
  meta.tags = meta.tags ? meta.tags.replace(/^\[|\]$/g, "").split(",").map((t) => t.trim()).filter(Boolean) : [];
  meta.draft = meta.draft === "true"; return { meta, body: m[2] };
}
const dataIt = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Rome" });

// FAQ: la sezione «## Domande frequenti» del testo (ogni domanda è un «###», la risposta sono i paragrafi sotto)
// diventa anche lo schema FAQPage. Il testo resta l'unica fonte: nessun campo da tenere allineato a mano.
const piano = (t) => t.replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1$2").replace(/\s+/g, " ").trim();
function estraiFaq(body) {
  const m = body.match(/^##\s+Domande frequenti\s*$([\s\S]*?)(?=^##\s(?!#)|(?![\s\S]))/m); if (!m) return [];
  return m[1].split(/^###\s+/m).slice(1).map((blocco) => {
    const [q, ...r] = blocco.split("\n"); return { q: piano(q), a: piano(r.join(" ")) };
  }).filter((x) => x.q && x.a);
}

// ---------- articoli ----------
const dir = join(ROOT, "_blog/posts");
const posts = readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => {
  const { meta, body } = frontmatter(readFileSync(join(dir, f), "utf8"));
  for (const k of ["title", "description", "date", "slug"]) if (!meta[k]) throw new Error(`${f}: manca ${k}`);
  if (meta.description.length > 160) console.warn(`! ${f}: description di ${meta.description.length} caratteri (meglio ≤ 155)`);
  const html = md(body); const parole = body.split(/\s+/).filter(Boolean).length;
  const faq = estraiFaq(body);
  if (!faq.length) console.warn(`! ${f}: nessuna sezione «## Domande frequenti» (3-4 domande con ### per ognuna): manca lo schema FAQPage`);
  else if (faq.length < 3 || faq.length > 5) console.warn(`! ${f}: ${faq.length} domande nelle FAQ (meglio 3-4)`);
  return { ...meta, updated: meta.updated || meta.date, html, faq, minuti: Math.max(1, Math.round(parole / 220)), url: `${SITE}/blog/${meta.slug}/` };
}).filter((p) => !p.draft).sort((a, b) => b.date.localeCompare(a.date));

// ---------- impaginazione condivisa ----------
const ICON = readFileSync(join(ROOT, "index.html"), "utf8").match(/<link rel="icon"[^>]+>/)?.[0] ?? "";
const SVG = readFileSync(join(ROOT, "index.html"), "utf8").match(/<path id="lp1"[\s\S]*?<\/symbol>/)?.[0] ?? "";
const brand = `<a class="brand" href="/" aria-label="Lascito, torna alla home"><svg class="bsym" viewBox="0 0 100 100" aria-hidden="true"><use href="#lsym"/></svg><svg class="bwm" viewBox="0 -64 282 68" aria-hidden="true"><use href="#lwm" fill="#f5efe2"/><circle cx="274" cy="-4" r="4.6" fill="#cc956c"/></svg></a>`;
const CSS = `:root{--ink:#0B0910;--ink-2:#15121B;--ivory:#F4EEE3;--muted:#C2B8A8;--faint:#8E8579;--gold:#E2B46C;--gold-2:#F2D39A;--line:rgba(244,238,227,.12);
--serif:"Cormorant Garamond","Iowan Old Style",Georgia,serif;--sans:"Inter",system-ui,-apple-system,"Segoe UI",sans-serif;color-scheme:dark}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--ink);color:var(--ivory);font-family:var(--sans);font-size:17px;line-height:1.7;-webkit-font-smoothing:antialiased;overflow-x:clip}
a{color:var(--gold-2);text-underline-offset:.2em;text-decoration-thickness:1px}a:hover{color:var(--gold)}
.wrap{width:min(1080px,100%);margin:0 auto;padding-inline:max(20px,env(safe-area-inset-left,0px)) max(20px,env(safe-area-inset-right,0px))}
header.top{position:sticky;top:0;z-index:10;background:rgba(11,9,16,.82);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
header.top .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;height:64px}
.brand{display:inline-flex;align-items:center;gap:9px;line-height:0}.brand .bsym{width:28px;height:28px}.brand .bwm{height:20px;width:83px;margin-top:6px}
nav.links{display:flex;align-items:center;gap:22px;font-size:13px;letter-spacing:.08em;text-transform:uppercase}
nav.links a{color:var(--muted);text-decoration:none}nav.links a[aria-current]{color:var(--ivory)}
nav.links .cta{color:#1a1208;background:var(--gold);padding:9px 16px;border-radius:999px;font-weight:600;letter-spacing:.06em;white-space:nowrap}
nav.links .cta:hover{background:var(--gold-2);color:#1a1208}
.eyebrow{font-size:11.5px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:var(--gold)}
h1,h2,h3{font-family:var(--serif);font-weight:500;line-height:1.12;text-wrap:balance;margin:0}
.hero{padding-block:clamp(56px,10vw,112px) 32px}.hero h1{font-size:clamp(42px,7vw,76px);margin-top:14px}
.hero p{color:var(--muted);max-width:56ch;font-size:18px;margin-top:18px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));gap:20px;padding-block:24px 96px}
.card{display:flex;flex-direction:column;gap:12px;padding:28px;border:1px solid var(--line);border-radius:18px;background:linear-gradient(180deg,rgba(244,238,227,.035),rgba(244,238,227,0));text-decoration:none;color:inherit;transition:border-color .3s,transform .3s}
.card:hover{border-color:rgba(226,180,108,.45);transform:translateY(-2px);color:inherit}
.card h2{font-size:28px}.card p{color:var(--muted);margin:0;font-size:15.5px;line-height:1.6}
.meta{font-size:12.5px;color:var(--faint);letter-spacing:.04em}
.card .go{margin-top:auto;color:var(--gold-2);font-size:13px;letter-spacing:.08em;text-transform:uppercase}
article{padding-block:clamp(40px,8vw,88px) 40px}
.crumb{font-size:12.5px;color:var(--faint);margin-bottom:26px}.crumb a{color:var(--faint)}
article header h1{font-size:clamp(38px,6.4vw,64px);margin-top:14px;max-width:20ch}
article header .lead{font-family:var(--serif);font-size:clamp(21px,2.6vw,26px);line-height:1.4;color:var(--muted);max-width:40ch;margin-top:20px}
article header .meta{margin-top:22px;padding-bottom:30px;border-bottom:1px solid var(--line)}
.prose{max-width:68ch;margin-top:36px}
.prose p,.prose li{color:#E7E0D3}.prose p{margin:0 0 1.15em}
.prose h2{font-size:clamp(28px,3.6vw,36px);margin:1.8em 0 .55em}.prose h3{font-size:24px;margin:1.5em 0 .4em}
.prose ul,.prose ol{padding-left:1.2em;margin:0 0 1.3em}.prose li{margin:.35em 0}.prose li::marker{color:var(--gold)}
.prose strong{color:var(--ivory);font-weight:600}
.prose blockquote{margin:1.8em 0;padding:4px 0 4px 22px;border-left:2px solid var(--gold)}
.prose blockquote p{font-family:var(--serif);font-style:italic;font-size:24px;line-height:1.45;color:var(--ivory);margin:0}
.join{max-width:68ch;margin:56px 0 0;padding:30px;border-radius:18px;border:1px solid rgba(226,180,108,.35);background:radial-gradient(120% 140% at 0% 0%,rgba(226,180,108,.12),transparent 60%)}
.join h2{font-size:30px}.join p{color:var(--muted);margin:10px 0 18px}
.btn{display:inline-block;background:var(--gold);color:#1a1208;padding:12px 22px;border-radius:999px;font-weight:600;text-decoration:none;font-size:15px}.btn:hover{background:var(--gold-2);color:#1a1208}
.more{padding-block:56px 96px;border-top:1px solid var(--line);margin-top:64px}.more h2{font-size:30px;margin-bottom:6px}.more .grid{padding-block:18px 0}
footer{border-top:1px solid var(--line);padding-block:44px calc(44px + env(safe-area-inset-bottom,0px));color:var(--faint);font-size:13px}
footer .wrap{display:flex;flex-wrap:wrap;gap:18px 40px;justify-content:space-between}footer a{color:inherit}footer .brand .bwm{height:18px;width:75px}footer .brand .bsym{width:24px;height:24px}
@media (max-width:560px){nav.links .hide-s{display:none}nav.links{gap:14px;font-size:12px}nav.links .cta{padding:8px 13px}.card{padding:22px}}`;
const head = ({ title, description, url, type = "website", ld = [], extra = "" }) => `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#0B0910">
<meta property="og:site_name" content="Lascito">
<meta property="og:locale" content="it_IT">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="application/rss+xml" title="Lascito · Blog" href="${SITE}/blog/feed.xml">
${ICON}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,400&family=Inter:wght@400;500;600&display=swap">
${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x)}</script>`).join("\n")}
${extra}<style>${CSS}</style>
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${SVG}</defs></svg>
<header class="top"><div class="wrap">${brand}<nav class="links" aria-label="Principale"><a class="hide-s" href="/">Il progetto</a><a href="/blog/" aria-current="page">Blog</a><a class="cta" href="/#lista">Lista d'attesa</a></nav></div></header>`;
const foot = `<footer><div class="wrap"><div>${brand}<p style="margin-top:8px">Il sapere passa di mano.</p></div><div style="max-width:52ch">Lascito non sostituisce il testamento: lo affianca, e spiega a chi lo riceve come si guida l'azienda.</div><div><a href="/blog/">Blog</a> · <a href="/blog/feed.xml">RSS</a> · <a href="${AUTORE.url}" rel="author">Un progetto di Ivano Sciretta</a></div></div></footer>
</body></html>`;
const card = (p) => `<a class="card" href="/blog/${p.slug}/"><span class="meta">${dataIt(p.date)} · ${p.minuti} min</span><h2>${esc(p.title)}</h2><p>${esc(p.description)}</p><span class="go">Leggi →</span></a>`;
const ORG = { "@type": "Organization", name: "Lascito", url: SITE + "/", logo: SITE + "/og.jpg", founder: { "@type": "Person", ...AUTORE } };

// ---------- scrittura ----------
const out = join(ROOT, "blog"); try { if (existsSync(out)) rmSync(out, { recursive: true }); } catch { /* non cancellabile: si sovrascrive */ } mkdirSync(out, { recursive: true });
writeFileSync(join(out, "index.html"), head({
  title: "Blog · Lascito — passaggio generazionale e sapere d'impresa",
  description: "Come si trasmette il modo di guidare un'azienda: passaggio generazionale, sapere del fondatore, domande da fare prima che sia tardi.",
  url: SITE + "/blog/",
  ld: [{ "@context": "https://schema.org", "@type": "Blog", name: "Lascito · Blog", url: SITE + "/blog/", inLanguage: "it-IT", publisher: ORG,
    blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: p.url, datePublished: p.date })) }],
}) + `
<main class="wrap"><section class="hero"><span class="eyebrow">Il blog di Lascito</span><h1>Quello che sai, prima che passi di mano.</h1><p>Passaggio generazionale, sapere del fondatore, il mestiere di guidare un'azienda e come farlo arrivare a chi viene dopo.</p></section>
<section class="grid" aria-label="Articoli">${posts.map(card).join("\n")}</section></main>
` + foot);

for (const p of posts) {
  const correlati = posts.filter((q) => q.slug !== p.slug).map((q) => [q, q.tags.filter((t) => p.tags.includes(t)).length]).sort((a, b) => b[1] - a[1] || b[0].date.localeCompare(a[0].date)).slice(0, 2).map(([q]) => q);
  mkdirSync(join(out, p.slug), { recursive: true });
  writeFileSync(join(out, p.slug, "index.html"), head({
    title: `${p.title} · Lascito`, description: p.description, url: p.url, type: "article",
    extra: `<meta property="article:published_time" content="${p.date}"><meta property="article:modified_time" content="${p.updated}">\n`,
    ld: [
      { "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.description, url: p.url, mainEntityOfPage: p.url, inLanguage: "it-IT",
        datePublished: p.date, dateModified: p.updated, image: SITE + "/og.jpg", keywords: p.tags.join(", "), author: { "@type": "Person", ...AUTORE }, publisher: ORG },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Lascito", item: SITE + "/" }, { "@type": "ListItem", position: 2, name: "Blog", item: SITE + "/blog/" }, { "@type": "ListItem", position: 3, name: p.title, item: p.url }] },
      ...(p.faq.length ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: p.faq.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) }] : []),
    ],
  }) + `
<main class="wrap"><article><header><nav class="crumb" aria-label="Percorso"><a href="/">Lascito</a> / <a href="/blog/">Blog</a></nav><span class="eyebrow">${esc(p.tags[0] ?? "Lascito")}</span><h1>${esc(p.title)}</h1><p class="lead">${esc(p.description)}</p><p class="meta">${esc(AUTORE.name)} · <time datetime="${p.date}">${dataIt(p.date)}</time> · ${p.minuti} min di lettura</p></header>
<div class="prose">${p.html}</div>
<aside class="join"><span class="eyebrow">Programma pilota · 10 famiglie</span><h2>Scrivi il primo capitolo.</h2><p>Lascito raccoglie a voce come guidi l'azienda, lo ordina e lo consegna a chi viene dopo. Chi entra ora ha priorità e un colloquio di venti minuti.</p><a class="btn" href="/?da=${p.slug}#lista">Entra nella lista d'attesa</a></aside></article>
${correlati.length ? `<section class="more"><h2>Continua a leggere</h2><div class="grid">${correlati.map(card).join("")}</div></section>` : ""}</main>
` + foot);
}

const rfc = (d) => new Date(d + "T08:00:00Z").toUTCString();
writeFileSync(join(out, "feed.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Lascito · Blog</title><link>${SITE}/blog/</link><description>Passaggio generazionale e sapere d'impresa.</description><language>it-it</language><atom:link href="${SITE}/blog/feed.xml" rel="self" type="application/rss+xml"/>
${posts.map((p) => `<item><title>${esc(p.title)}</title><link>${p.url}</link><guid>${p.url}</guid><pubDate>${rfc(p.date)}</pubDate><description>${esc(p.description)}</description></item>`).join("\n")}
</channel></rss>
`);

const oggi = new Date().toISOString().slice(0, 10);
const ultimo = posts[0]?.updated ?? oggi;
writeFileSync(join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${SITE}/</loc><lastmod>${oggi}</lastmod></url>
<url><loc>${SITE}/blog/</loc><lastmod>${ultimo}</lastmod></url>
${posts.map((p) => `<url><loc>${p.url}</loc><lastmod>${p.updated}</lastmod></url>`).join("\n")}
</urlset>
`);
writeFileSync(join(ROOT, "llms.txt"), `# Lascito

> Lascito raccoglie a voce come il fondatore guida l'azienda, lo ordina con l'intelligenza artificiale e lo consegna a chi viene dopo, con tempi e destinatari scelti da lui. Non sostituisce il testamento: lo affianca. Programma pilota su invito. Progetto di Ivano Sciretta.

- [Il progetto](${SITE}/): cos'è Lascito e come funziona
- [Lista d'attesa](${SITE}/#lista): programma pilota per 10 famiglie

## Blog
${posts.map((p) => `- [${p.title}](${p.url}): ${p.description}`).join("\n")}
`);
console.log(`Blog: ${posts.length} articoli · sitemap, feed e llms.txt aggiornati`);
