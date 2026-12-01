// Avvisa Bing, Yandex e gli altri motori IndexNow degli URL nuovi o modificati.
// Uso: node _blog/indexnow.mjs https://lascito.eu/blog/slug/ [altri URL]   (senza argomenti: tutta la sitemap)
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const key = readFileSync(join(ROOT, "_blog/indexnow-key.txt"), "utf8").trim();
let urls = process.argv.slice(2);
if (!urls.length) urls = [...readFileSync(join(ROOT, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const r = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: "lascito.eu", key, keyLocation: `https://lascito.eu/${key}.txt`, urlList: urls }) });
console.log(`IndexNow: ${r.status} ${r.statusText} · ${urls.length} URL`);
