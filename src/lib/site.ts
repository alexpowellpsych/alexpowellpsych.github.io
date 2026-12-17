export const SITE = {
  title: "Psychedelics Reference",
  description: "A cited reference to the research on psilocybin, LSD and DMT, written for a UK medical student.",
};

export const SUBSTANCE_NAV = [
  { href: "/psilocybin/", label: "Psilocybin", accent: "accent-psilocybin" },
  { href: "/lsd/", label: "LSD", accent: "accent-lsd" },
  { href: "/dmt/", label: "DMT", accent: "accent-dmt" },
];

export const PAGE_NAV = [
  { href: "/compare/", label: "Compare" },
  { href: "/studies/", label: "Studies" },
  { href: "/timeline/", label: "Timeline" },
  { href: "/spirituality/", label: "Spirituality" },
  { href: "/law-ethics/", label: "Law & ethics" },
  { href: "/safety/", label: "Safety" },
  { href: "/glossary/", label: "Glossary" },
  { href: "/references/", label: "References" },
  { href: "/methods/", label: "Methods" },
];

/** Format an ISO date as "17 December 2026". */
export const longDate = (iso: string) =>
  new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
