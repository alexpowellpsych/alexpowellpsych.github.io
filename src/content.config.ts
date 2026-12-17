// Content schemas. Astro validates every entry against these at build time; a mismatch stops the build.
// Cross-checks between collections (every cited id exists) live in scripts/check-citations.mjs.
import { defineCollection } from "astro:content";
import { file, glob } from "astro/loaders";
import { z } from "astro/zod";

export const SUBSTANCES = ["psilocybin", "lsd", "dmt"] as const;
const substance = z.enum(SUBSTANCES);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "use YYYY-MM-DD");
// YAML turns an unquoted 2026-12-17 into a Date; accept that and store the ISO string.
const fmDate = z.union([z.date().transform((d) => d.toISOString().slice(0, 10)), isoDate]);
const refId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "lower-case words joined by hyphens");

/** One MDX file per substance in src/content/substances/. */
const substances = defineCollection({
  loader: glob({ base: "./src/content/substances", pattern: "*.mdx" }),
  schema: z.object({
    name: z.string(),
    substance,
    order: z.number().int(),
    summary: z.string().max(320),
    otherNames: z.array(z.string()).default([]),
    ukStatus: z.string(),
    lastVerified: fmDate,
  }),
});

/** Every source cited anywhere on the site. Metadata is copied from PubMed or the source page by
 * scripts/add-reference.mjs, never typed by hand; `verified` records who checked what, and when. */
const references = defineCollection({
  loader: file("src/data/references.json"),
  schema: z
    .object({
      id: refId,
      kind: z.enum(["article", "trial-registration", "guideline", "legislation", "official-page"]),
      authors: z.array(z.string()).default([]),
      corporateAuthor: z.string().optional(),
      title: z.string(),
      journal: z.string().optional(),
      year: z.number().int().min(1900).max(2100),
      volume: z.string().optional(),
      issue: z.string().optional(),
      pages: z.string().optional(),
      pmid: z.string().regex(/^\d+$/).optional(),
      pmcid: z.string().regex(/^PMC\d+$/).optional(),
      doi: z.string().regex(/^10\.\d{4,9}\/\S+$/).optional(),
      registryId: z.string().optional(),
      url: z.string().url(),
      accessed: isoDate.optional(),
      evidenceDesign: z.enum([
        "systematic-review", "scoping-review", "meta-analysis", "rct", "non-randomised-trial", "observational",
        "preclinical", "case-report", "narrative-review", "guidance", "legal", "other",
      ]),
      verified: z.object({
        date: isoDate,
        method: z.enum(["pubmed-abstract", "pmc-fulltext", "registry", "official-page"]),
        supports: z.string().min(10),
      }),
    })
    .refine((r) => r.kind !== "article" || r.pmid || r.doi, { message: "articles need a PMID or DOI" }),
});

/** Clinical studies for the Studies table. Each one must also exist in references. */
const studies = defineCollection({
  loader: file("src/data/studies.json"),
  schema: z.object({
    id: refId,
    referenceId: refId,
    substances: z.array(z.enum([...SUBSTANCES, "ayahuasca"])).min(1),
    condition: z.string(),
    studyType: z.enum(["rct", "non-randomised-trial", "open-label", "observational", "meta-analysis", "systematic-review"]),
    phase: z.string().optional(),
    year: z.number().int(),
    n: z.number().int().positive(),
    design: z.string(),
    comparator: z.string(),
    blinding: z.string(),
    primaryOutcome: z.string(),
    result: z.string(),
    resultDirection: z.enum(["positive", "null", "negative", "mixed"]),
    followUp: z.string(),
    limitations: z.array(z.string()).min(1),
    funding: z.string(),
    registration: z.string().optional(),
  }),
});

const glossary = defineCollection({
  loader: file("src/data/glossary.json"),
  schema: z.object({
    id: refId,
    term: z.string(),
    aliases: z.array(z.string()).default([]),
    definition: z.string().max(420),
    referenceIds: z.array(refId).default([]),
  }),
});

const timeline = defineCollection({
  loader: file("src/data/timeline.json"),
  schema: z.object({
    id: refId,
    date: z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/),
    /** Shown instead of the date when the source gives only an approximate period, e.g. "1950s". */
    dateLabel: z.string().optional(),
    category: z.enum(["scientific", "legal", "cultural", "spiritual"]),
    substances: z.array(substance).min(1),
    title: z.string(),
    summary: z.string(),
    referenceIds: z.array(refId).min(1),
  }),
});

export const collections = { substances, references, studies, glossary, timeline };
