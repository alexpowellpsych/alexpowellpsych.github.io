// Print the body text of a PubMed Central article (open-access XML via E-utilities) for reading before citing.
// Usage: node scripts/pmc-text.mjs PMC1234567 [maxChars]
const [id, max = "12000"] = process.argv.slice(2);
const res = await fetch(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pmc&id=${id.replace(/^PMC/, "")}&tool=psychedelics-reference`);
const xml = await res.text();
const body = (xml.match(/<body>[\s\S]*<\/body>/)?.[0] ?? xml)
  .replace(/<xref[^>]*>[\s\S]*?<\/xref>/g, "")
  .replace(/<(title)>/g, "\n## ").replace(/<\/(p|title|sec)>/g, "\n")
  .replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n");
console.log(body.slice(0, +max));
