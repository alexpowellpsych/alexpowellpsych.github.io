// Fails the build if anything cites a reference, glossary term or study that does not exist.
// Checks: <Cite id="a,b"> and <Term id="x"> in MDX/Astro files; referenceId(s) and cite arrays in JSON data.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

const refs = read("src/data/references.json");
const glossary = read("src/data/glossary.json");
const errors = [];
const warnings = [];

const refIds = new Set();
for (const r of refs) {
  if (refIds.has(r.id)) errors.push(`references.json: duplicate id ${r.id}`);
  refIds.add(r.id);
}
const pmids = new Map();
for (const r of refs) if (r.pmid) {
  if (pmids.has(r.pmid)) errors.push(`references.json: PMID ${r.pmid} stored twice (${pmids.get(r.pmid)}, ${r.id})`);
  pmids.set(r.pmid, r.id);
}
const termIds = new Set(glossary.map((g) => g.id));
const used = new Set();

const cite = (ids, where) => {
  for (const id of ids) {
    used.add(id);
    if (!refIds.has(id)) errors.push(`${where}: cites "${id}", which is not in references.json`);
  }
};

// MDX and Astro sources (content and pages; components only document the syntax)
for (const f of ["src/content", "src/pages"].flatMap((d) => walk(join(root, d))).filter((f) => /\.(mdx|astro)$/.test(f))) {
  const text = readFileSync(f, "utf8");
  const rel = relative(root, f).replaceAll("\\", "/");
  const line = (i) => text.slice(0, i).split("\n").length;
  for (const m of text.matchAll(/<Cite\b[^>]*?\bid=["']([^"']*)["']/g)) {
    const ids = m[1].split(",").map((s) => s.trim()).filter(Boolean);
    if (!ids.length) errors.push(`${rel}:${line(m.index)}: empty <Cite>`);
    cite(ids, `${rel}:${line(m.index)}`);
  }
  for (const m of text.matchAll(/<Term\b[^>]*?\bid=["']([^"']*)["']/g)) {
    if (!termIds.has(m[1])) errors.push(`${rel}:${line(m.index)}: <Term id="${m[1]}"> is not in glossary.json`);
  }
  if (/\.mdx$/.test(f)) {
    // a claim with no citation inside it is not allowed
    for (const m of text.matchAll(/<Claim\b[^>]*>([\s\S]*?)<\/Claim>/g)) {
      if (!/<Cite\b/.test(m[1])) errors.push(`${rel}:${line(m.index)}: <Claim> without a <Cite>`);
    }
  }
}

// JSON data: any referenceId, referenceIds or cite field
const scan = (node, where) => {
  if (Array.isArray(node)) node.forEach((n, i) => scan(n, `${where}[${n?.id ?? i}]`));
  else if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      if (k === "referenceId") cite([v], where);
      else if (k === "referenceIds" || k === "cite") cite(v, where);
      else scan(v, where);
    }
  }
};
for (const f of walk(join(root, "src/data")).filter((f) => f.endsWith(".json") && !f.endsWith("references.json"))) {
  scan(JSON.parse(readFileSync(f, "utf8")), relative(root, f).replaceAll("\\", "/"));
}

for (const id of refIds) if (!used.has(id)) warnings.push(`references.json: ${id} is not cited anywhere`);
if (warnings.length) console.warn("Citation warnings:\n  " + warnings.join("\n  "));
if (errors.length) {
  console.error("Citation check failed:\n  " + errors.join("\n  "));
  process.exit(1);
}
console.log(`Citations OK: ${used.size} of ${refIds.size} references cited, ${termIds.size} glossary terms`);
