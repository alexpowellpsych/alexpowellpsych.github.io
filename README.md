# Psychedelics Reference

A personal research reference on psilocybin, LSD and DMT, written for a Year 1 medical student in the UK. It is a static website. Every factual claim links to a source that was opened and checked, and each claim carries an evidence badge (Established, Emerging or Speculative). The Methods page defines the badges.

Educational only. Not medical advice. No synthesis, sourcing or dosing guidance.

## What is in it

| Page | Path | Content |
|---|---|---|
| Home | `/` | Overview, search, a card for each substance |
| Psilocybin, LSD, DMT | `/psilocybin/`, `/lsd/`, `/dmt/` | Nine matching sections, from "at a glance" to "open questions" |
| Compare | `/compare/` | Side-by-side table, every cell cited |
| Studies | `/studies/` | 39 trials and meta-analyses; search, filter and sort |
| Timeline | `/timeline/` | 37 scientific, legal, cultural and spiritual events |
| Spirituality | `/spirituality/` | Mystical and spiritual experience: how it is measured, controlled studies, belief change, DMT entity reports, and critiques |
| Law and ethics | `/law-ethics/` | UK scheduling, research licensing, other countries, ethics |
| Safety | `/safety/` | When to call 999, what to do while waiting, UK support services, adverse effects |
| Glossary | `/glossary/` | 63 terms. They also appear as pop-up definitions across the site |
| References | `/references/` | All 153 sources in Vancouver style, with copy buttons |
| Methods | `/methods/` | Evidence badge criteria and how sources were checked |

## Run it on your computer

You need [Node.js](https://nodejs.org/) version 22.23 or newer. Check with `node --version`.

Open a terminal in this folder (`psychedelics-reference`) and run:

```sh
npm install        # once, to download the tools
npm run dev        # starts a local site, usually at http://localhost:4321
```

Search does not work in `npm run dev`. To see the finished site with search:

```sh
npm run build      # checks everything, then builds the site into dist/
npm run preview    # serves dist/ at http://localhost:4321
```

## Edit it

### Substance pages

The three pages are MDX files (Markdown with components) in `src/content/substances/`. The frontmatter at the top holds the name, summary (at most 320 characters), UK status and **lastVerified** date. Change the date when you re-check a page.

Components you can use inside MDX without importing them:

```mdx
<Claim level="established">          {/* or "emerging" / "speculative" */}

A sentence that makes a claim.<Cite id="goodwin-2022-trd" />

</Claim>

<Cite id="ref-a, ref-b" />            {/* one or more reference ids */}
<Term id="prodrug" />                  {/* glossary pop-up; shows the term */}
<Term id="prodrug">prodrugs</Term>     {/* glossary pop-up with your own wording */}
<Evidence kind="preclinical" />        {/* also: anecdotal, observational, case-report, uncontrolled, survey */}
<Limits title="...">...</Limits>       {/* amber box for weaknesses */}
<Callout title="..." tone="info">...</Callout>   {/* tone: info, danger, limits */}
<More summary="...">...</More>         {/* collapsible detail */}
```

Leave a blank line after `<Claim ...>` and before `</Claim>`, or the Markdown inside will not render.

### Adding a reference

References live in `src/data/references.json`. For anything on PubMed, let the script build the entry from PubMed itself. Do not type citation details by hand:

```sh
npm run pubmed -- search "psilocybin anorexia" 10      # find PMIDs
npm run pubmed -- abstract 12345678                    # read the abstract
npm run pubmed -- add my-ref-id 12345678 rct "What the source supports, in your own notes"
npm run pubmed -- add my-ref-id 12345678 rct "..." --pmc   # only if you read the full text
node scripts/pmc-text.mjs PMC1234567                   # print PMC full text
```

Design values: `systematic-review`, `scoping-review`, `meta-analysis`, `rct`, `non-randomised-trial`, `observational`, `preclinical`, `case-report`, `narrative-review`, `guidance`, `legal`, `other`.

For trial registrations and official web pages, copy an existing entry of the same `kind` (`trial-registration` or `official-page`) and edit it. Fill in `accessed` and `verified.supports`.

### Studies, timeline and glossary

These are JSON files in `src/data/` (`studies.json`, `timeline.json` and `glossary.json`). Their required fields are defined in `src/content.config.ts`, and the build stops with a message if a field is missing or wrong. Every study and timeline event must point to a reference id.

### Colours and themes

Colours are defined once in `src/theme/tokens.mjs`, for both light and dark mode. `npm run themes` regenerates `src/styles/themes.css` and fails if any text or control colour pair drops below WCAG AA contrast.

## Checks

`npm run build` runs all of these and stops at the first failure:

| Check | What fails it |
|---|---|
| `scripts/build-themes.mjs` | A colour pair below WCAG AA (4.5:1 text, 3:1 controls) |
| `scripts/check-citations.mjs` | A `<Cite>` or `referenceId` with no matching reference, a `<Claim>` without a citation, an unknown glossary term, or a duplicate id or PMID |
| `scripts/pubmed.mjs verify` | A reference whose title, year or DOI no longer matches PubMed. It needs internet access; set `SKIP_PUBMED=1` to skip it offline |
| Astro content schemas | Missing or invalid fields in the MDX frontmatter or JSON files |
| `scripts/check-links.mjs` | A broken internal link or `#anchor` |

Extra checks to run by hand:

```sh
npm run links                       # also tries every external link (takes a few minutes)
npm run preview                     # then, in a second terminal:
node scripts/ui-check.mjs           # sideways overflow on phone, tablet and desktop, light and dark
```

`ui-check.mjs` needs Microsoft Edge or Google Chrome installed. It saves screenshots in `ui-check/`.

## Deploy it

The site is live at **https://alexpowellpsych.github.io**, served by GitHub Pages from the `gh-pages` branch of the `alexpowellpsych.github.io` repository.

To publish changes:

```sh
npm run deploy      # builds the site, then uploads dist/ to the gh-pages branch
git add -A && git commit -m "What changed" && git push   # optional: back up the source to the main branch
```

GitHub takes a minute or two to update the live site. `npm run deploy` needs you to be logged in to GitHub (`gh auth login`).

The site is plain static files, so any other static host also works (Netlify, Cloudflare Pages, or any web server): run `npm run build` and upload the contents of `dist/`.

## Gaps

`GAPS.md` lists what was left out because it could not be verified, what was read only partly, and the judgement calls a reader should know about.
