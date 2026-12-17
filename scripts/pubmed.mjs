// PubMed helper. Reference metadata always comes from PubMed itself, never from memory.
//
//   node scripts/pubmed.mjs search "<query>" [max]      list matches (PMID, year, type, title)
//   node scripts/pubmed.mjs abstract <pmid> [<pmid>...]  print abstracts to read before citing
//   node scripts/pubmed.mjs add <id> <pmid> <evidenceDesign> "<what it supports>" [--pmc]
//                                                         add or update an entry in src/data/references.json
//   node scripts/pubmed.mjs verify                        re-fetch every PMID; exit 1 if title, year or DOI differ
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const REFS = join(root, "src/data/references.json");
const EU = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";
const TOOL = "&tool=psychedelics-reference";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const today = () => new Date().toISOString().slice(0, 10);

async function get(url, tries = 4) {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url + TOOL);
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      await sleep(380); // stay under 3 requests a second
      return await res.text();
    } catch (e) {
      if (i >= tries - 1) throw e;
      await sleep(1500 * (i + 1));
    }
  }
}

const decode = (s) =>
  s.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const one = (xml, re) => { const m = xml.match(re); return m ? decode(m[1]) : undefined; };

async function efetch(pmids) {
  const xml = await get(`${EU}/efetch.fcgi?db=pubmed&retmode=xml&id=${pmids.join(",")}`);
  return xml.split(/<PubmedArticle>/).slice(1).map(parseArticle);
}

function parseArticle(a) {
  const pmid = one(a, /<PMID[^>]*>(\d+)<\/PMID>/);
  const art = a.match(/<Article[ >][\s\S]*?<\/Article>/)?.[0] ?? "";
  const authors = [];
  for (const m of (art.match(/<AuthorList[\s\S]*?<\/AuthorList>/)?.[0] ?? "").matchAll(/<Author\b[\s\S]*?<\/Author>/g)) {
    const au = m[0];
    const last = one(au, /<LastName>([\s\S]*?)<\/LastName>/);
    const ini = one(au, /<Initials>([\s\S]*?)<\/Initials>/);
    const coll = one(au, /<CollectiveName>([\s\S]*?)<\/CollectiveName>/);
    if (last) authors.push(ini ? `${last} ${ini}` : last);
    else if (coll) authors.push(coll);
  }
  const year =
    one(art, /<JournalIssue[\s\S]*?<PubDate>[\s\S]*?<Year>(\d{4})<\/Year>/) ??
    one(art, /<MedlineDate>(\d{4})/) ??
    one(a, /<ArticleDate[\s\S]*?<Year>(\d{4})<\/Year>/);
  const abstract = [...(art.match(/<Abstract>[\s\S]*?<\/Abstract>/)?.[0] ?? "").matchAll(/<AbstractText([^>]*)>([\s\S]*?)<\/AbstractText>/g)]
    .map((m) => { const label = m[1].match(/Label="([^"]+)"/)?.[1]; return (label ? label + ": " : "") + decode(m[2]); })
    .join("\n");
  const types = [...art.matchAll(/<PublicationType[^>]*>([\s\S]*?)<\/PublicationType>/g)].map((m) => decode(m[1]));
  return {
    pmid,
    authors,
    title: one(art, /<ArticleTitle>([\s\S]*?)<\/ArticleTitle>/)?.replace(/\.$/, ""),
    journal: one(art, /<ISOAbbreviation>([\s\S]*?)<\/ISOAbbreviation>/) ?? one(art, /<Title>([\s\S]*?)<\/Title>/),
    year: year ? +year : undefined,
    volume: one(art, /<Volume>([\s\S]*?)<\/Volume>/),
    issue: one(art, /<Issue>([\s\S]*?)<\/Issue>/),
    pages: one(art, /<MedlinePgn>([\s\S]*?)<\/MedlinePgn>/) ?? one(art, /<ELocationID EIdType="pii"[^>]*>([\s\S]*?)<\/ELocationID>/),
    doi: one(a, /<ArticleId IdType="doi">([\s\S]*?)<\/ArticleId>/) ?? one(art, /<ELocationID EIdType="doi"[^>]*>([\s\S]*?)<\/ELocationID>/),
    pmcid: one(a, /<ArticleId IdType="pmc">(PMC\d+)<\/ArticleId>/),
    types,
    abstract,
  };
}

const load = () => JSON.parse(readFileSync(REFS, "utf8"));
const save = (refs) => writeFileSync(REFS, JSON.stringify(refs, null, 2) + "\n");
const norm = (s) => (s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

const [cmd, ...args] = process.argv.slice(2);

if (cmd === "search") {
  const [q, max = "15"] = args;
  const ids = JSON.parse(await get(`${EU}/esearch.fcgi?db=pubmed&retmode=json&retmax=${max}&term=${encodeURIComponent(q)}`)).esearchresult.idlist;
  if (!ids.length) { console.log("no results"); process.exit(0); }
  for (const r of await efetch(ids)) {
    const t = r.types.filter((x) => !/^(Journal Article|Research Support|English Abstract)/.test(x)).join(", ");
    console.log(`${r.pmid}  ${r.year}  ${r.authors[0] ?? "-"}  [${t}]  ${r.title}  (${r.journal})${r.pmcid ? "  " + r.pmcid : ""}`);
  }
} else if (cmd === "abstract") {
  for (const r of await efetch(args)) {
    console.log(`\n=== PMID ${r.pmid} | ${r.authors.slice(0, 3).join(", ")}${r.authors.length > 3 ? " et al" : ""} | ${r.year} | ${r.journal} | ${r.pmcid ?? "no PMC"}\n${r.title}\n[${r.types.join("; ")}]\n${r.abstract || "(no abstract)"}`);
  }
} else if (cmd === "add") {
  const [id, pmid, design, supports] = args;
  if (!supports) throw new Error('usage: add <id> <pmid> <evidenceDesign> "<what it supports>" [--pmc]');
  const [r] = await efetch([pmid]);
  if (!r || r.pmid !== pmid) throw new Error(`PMID ${pmid} not found`);
  const refs = load();
  const entry = {
    id, kind: "article", authors: r.authors, title: r.title, journal: r.journal, year: r.year,
    ...(r.volume && { volume: r.volume }), ...(r.issue && { issue: r.issue }), ...(r.pages && { pages: r.pages }),
    pmid, ...(r.pmcid && { pmcid: r.pmcid }), ...(r.doi && { doi: r.doi }),
    url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
    evidenceDesign: design,
    verified: { date: today(), method: args.includes("--pmc") ? "pmc-fulltext" : "pubmed-abstract", supports },
  };
  const i = refs.findIndex((x) => x.id === id);
  const clash = refs.find((x) => x.pmid === pmid && x.id !== id);
  if (clash) throw new Error(`PMID ${pmid} is already stored as ${clash.id}`);
  if (i >= 0) refs[i] = entry; else refs.push(entry);
  save(refs);
  console.log(`${i >= 0 ? "updated" : "added"} ${id}: ${r.authors[0]} ${r.year}. ${r.title}. ${r.journal}`);
} else if (cmd === "verify") {
  if (process.env.SKIP_PUBMED) { console.warn("PubMed check skipped (SKIP_PUBMED is set)"); process.exit(0); }
  const refs = load().filter((r) => r.pmid);
  const bad = [];
  for (let i = 0; i < refs.length; i += 150) {
    const chunk = refs.slice(i, i + 150);
    const got = new Map((await efetch(chunk.map((r) => r.pmid))).map((r) => [r.pmid, r]));
    for (const r of chunk) {
      const p = got.get(r.pmid);
      if (!p) { bad.push(`${r.id}: PMID ${r.pmid} not found`); continue; }
      if (norm(p.title) !== norm(r.title)) bad.push(`${r.id}: title differs from PubMed ("${p.title}")`);
      if (p.year !== r.year) bad.push(`${r.id}: year ${r.year}, PubMed says ${p.year}`);
      if ((p.doi ?? "").toLowerCase() !== (r.doi ?? "").toLowerCase()) bad.push(`${r.id}: DOI ${r.doi}, PubMed says ${p.doi}`);
    }
  }
  if (bad.length) { console.error("PubMed check failed:\n  " + bad.join("\n  ")); process.exit(1); }
  console.log(`PubMed check OK: ${refs.length} references match PubMed`);
} else {
  console.log("commands: search | abstract | add | verify");
}
