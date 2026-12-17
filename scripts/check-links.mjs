// Checks every link in the built site (dist/).
//   node scripts/check-links.mjs             internal links and #anchors; exit 1 if any are broken
//   node scripts/check-links.mjs --external  also requests every external URL and reports failures
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const dist = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const pages = walk(dist).filter((f) => f.endsWith(".html") && !f.includes(`${"pagefind"}`));
const idsCache = new Map();
const ids = (file) => {
  if (!idsCache.has(file)) idsCache.set(file, new Set([...readFileSync(file, "utf8").matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  return idsCache.get(file);
};
const target = (path) => {
  const p = decodeURIComponent(path).replace(/^\//, "");
  for (const c of [join(dist, p), join(dist, p, "index.html"), join(dist, p + ".html")]) if (existsSync(c) && statSync(c).isFile()) return c;
  return null;
};

const broken = [];
const external = new Map();
let count = 0;
for (const file of pages) {
  const html = readFileSync(file, "utf8");
  const page = "/" + relative(dist, file).replaceAll("\\", "/").replace(/index\.html$/, "");
  for (const m of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    const url = m[1].replace(/&amp;/g, "&");
    count++;
    if (/^(mailto:|tel:|javascript:|data:)/.test(url)) continue;
    if (/^https?:\/\//.test(url)) { if (!external.has(url)) external.set(url, page); continue; }
    const [path, hash] = url.split("#");
    const abs = path === "" ? page : path.startsWith("/") ? path : new URL(path, "http://x" + page).pathname;
    const t = target(abs);
    if (!t) { broken.push(`${page}: ${url} (no such page)`); continue; }
    if (hash && t.endsWith(".html") && !ids(t).has(decodeURIComponent(hash))) broken.push(`${page}: ${url} (no element with id "${hash}")`);
  }
}

console.log(`Links: ${count} checked across ${pages.length} pages, ${external.size} distinct external URLs`);
if (process.argv.includes("--external")) {
  const fails = [];
  const urls = [...external.keys()];
  let i = 0;
  const worker = async () => {
    while (i < urls.length) {
      const url = urls[i++];
      let status = 0;
      for (const method of ["HEAD", "GET"]) {
        try {
          // doi.org: a redirect proves the DOI is registered. Publishers often refuse automated requests, so do not follow it.
          const isDoi = url.startsWith("https://doi.org/");
          const res = await fetch(url, { method, redirect: isDoi ? "manual" : "follow", headers: { "user-agent": "Mozilla/5.0 (link check)" }, signal: AbortSignal.timeout(20000) });
          status = res.status;
          if (res.ok || (isDoi && status >= 300 && status < 400)) { status = res.ok ? status : 200; break; }
        } catch (e) { status = e.name === "TimeoutError" ? "timeout" : "error"; }
      }
      if (!(typeof status === "number" && status < 400)) fails.push(`${status}  ${url}  (on ${external.get(url)})`);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  console.log(fails.length ? `External links that did not load (${fails.length}):\n  ${fails.sort().join("\n  ")}` : "External links: all loaded");
}
if (broken.length) {
  console.error(`Broken internal links (${broken.length}):\n  ` + broken.join("\n  "));
  process.exit(1);
}
console.log("Internal links OK");
