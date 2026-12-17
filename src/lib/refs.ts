import type { CollectionEntry } from "astro:content";

export type Ref = CollectionEntry<"references">["data"];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const cited = (iso?: string) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return ` [cited ${y} ${MONTHS[+m - 1]} ${+d}]`;
};
const end = (s: string) => (/[.?!]$/.test(s) ? s : s + ".");

/** Vancouver (ICMJE / NLM) style, plain text. Six authors, then "et al." */
export function vancouver(r: Ref): string {
  const who = r.authors.length
    ? r.authors.length > 6 ? r.authors.slice(0, 6).join(", ") + ", et al." : r.authors.join(", ") + "."
    : r.corporateAuthor ? end(r.corporateAuthor) : "";
  if (r.kind === "article") {
    const vol = r.volume ? `;${r.volume}` : "";
    const iss = r.issue ? `(${r.issue})` : "";
    const pg = r.pages ? `:${r.pages}` : "";
    const ids = [r.doi && `doi:${r.doi}`, r.pmid && `PMID: ${r.pmid}`, r.pmcid && `PMCID: ${r.pmcid}`].filter(Boolean).join(". ");
    return `${who} ${end(r.title)} ${r.journal}. ${r.year}${vol}${iss}${pg}.${ids ? " " + ids + "." : ""}`.replace(/\s+/g, " ").trim();
  }
  if (r.kind === "trial-registration") {
    return `${who} ${end(r.title)} ${r.journal ?? "Trial registry"} identifier: ${r.registryId}. ${r.year}${cited(r.accessed)}. Available from: ${r.url}`.trim();
  }
  return `${who} ${r.title} [Internet]. ${r.journal ? r.journal + "; " : ""}${r.year}${cited(r.accessed)}. Available from: ${r.url}`.trim();
}

/** "Carhart-Harris 2021" style label for tooltips. */
/** Surname from "Dos Santos RG" -> "Dos Santos" (drops the trailing initials). */
const surname = (a: string) => { const p = a.split(" "); return p.length > 1 ? p.slice(0, -1).join(" ") : a; };

/** "Goodwin et al. 2022"; registry entries use their ID; author-less items use the journal. */
export function authorYear(r: Ref): string {
  if (!r.authors.length && r.registryId) return `${r.registryId} (registry)`;
  const first = (r.authors[0] && surname(r.authors[0])) ?? r.corporateAuthor ?? r.journal ?? "Anon.";
  const etal = r.authors.length > 2 ? " et al." : r.authors.length === 2 ? ` & ${surname(r.authors[1])}` : "";
  return `${first}${etal} ${r.year}`;
}

export function shortRef(r: Ref): string {
  const first = (r.authors[0] && surname(r.authors[0])) ?? r.corporateAuthor ?? r.journal ?? "Anon.";
  const etal = r.authors.length > 2 ? " et al." : r.authors.length === 2 ? ` & ${surname(r.authors[1])}` : "";
  return `${first}${etal} ${r.year}. ${r.title}`.slice(0, 160);
}

export const DESIGN_LABEL: Record<Ref["evidenceDesign"], string> = {
  "systematic-review": "Systematic review",
  "scoping-review": "Scoping review",
  "meta-analysis": "Meta-analysis",
  rct: "Randomised controlled trial",
  "non-randomised-trial": "Non-randomised trial",
  observational: "Observational study",
  preclinical: "Preclinical (animal or cell)",
  "case-report": "Case report",
  "narrative-review": "Narrative review",
  guidance: "Guidance",
  legal: "Legislation",
  other: "Other source",
};

/** Ordered list of cited reference ids, by first appearance in a block of MDX/Astro source. */
export function citeOrder(source: string): string[] {
  const out: string[] = [];
  for (const m of source.matchAll(/<Cite\b[^>]*?\bid=["']([^"']*)["']/g)) {
    for (const id of m[1].split(",").map((s) => s.trim()).filter(Boolean)) if (!out.includes(id)) out.push(id);
  }
  return out;
}
