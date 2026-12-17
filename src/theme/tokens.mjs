// Colour tokens: the single source of truth for both themes.
// `npm run themes` (also run by `npm run build`) writes src/styles/themes.css and fails if any
// pairing below misses WCAG 2.2 AA (4.5:1 for text, 3:1 for UI parts and graphics).
//
// Naming: --c-<role>[-<variant>]
//   neutral: bg, surface, raised, inset, text, muted, border, border-strong, control, focus
//   substance accents: psilocybin, lsd, dmt  (each with -text, -subtle, -on)
//   callouts: warn, danger, info  (each with -bg, -text, -border)
// Theme choice: no class on <html> follows the OS; class="theme-light" or "theme-dark" forces one.

export const auto = { fallback: "light", light: "light", dark: "dark" };

export const themes = {
  light: {
    scheme: "light",
    colors: {
      bg: "#fbfcfd",
      surface: "#ffffff",
      raised: "#f1f4f7",
      inset: "#f6f8fa",
      text: "#17202a",
      muted: "#4a5565",
      border: "#dde2e8",
      "border-strong": "#b9c1cc",
      control: "#7b8595",
      focus: "#2353c4",
      link: "#1f4fb8",

      psilocybin: "#0f6b63",
      "psilocybin-text": "#0d6159",
      "psilocybin-subtle": "#e3f2ef",
      "psilocybin-on": "#ffffff",
      lsd: "#4338ca",
      "lsd-text": "#3f35bd",
      "lsd-subtle": "#ecebfb",
      "lsd-on": "#ffffff",
      dmt: "#9a4a0b",
      "dmt-text": "#8a420a",
      "dmt-subtle": "#f9ecdf",
      "dmt-on": "#ffffff",

      "warn-bg": "#fff5e1",
      "warn-text": "#6a4400",
      "warn-border": "#a06a0a",
      "danger-bg": "#fdecec",
      "danger-text": "#9b1c1c",
      "danger-border": "#c93a3a",
      "info-bg": "#eaf1fd",
      "info-text": "#1c3f8f",
      "info-border": "#5a7fd0",
    },
  },
  dark: {
    scheme: "dark",
    colors: {
      bg: "#12161c",
      surface: "#181d25",
      raised: "#212834",
      inset: "#0f1318",
      text: "#e8ecf1",
      muted: "#a8b2c0",
      border: "#2f3846",
      "border-strong": "#465264",
      control: "#738094",
      focus: "#8fb0ff",
      link: "#93b4ff",

      psilocybin: "#5cc4b5",
      "psilocybin-text": "#6fcfc1",
      "psilocybin-subtle": "#16302d",
      "psilocybin-on": "#06201c",
      lsd: "#a5b4fc",
      "lsd-text": "#b3c0fd",
      "lsd-subtle": "#232647",
      "lsd-on": "#12153a",
      dmt: "#f0b36b",
      "dmt-text": "#f3bf80",
      "dmt-subtle": "#33251a",
      "dmt-on": "#2a1704",

      "warn-bg": "#2e2412",
      "warn-text": "#f5d48f",
      "warn-border": "#b98a2e",
      "danger-bg": "#341a1a",
      "danger-text": "#ffb4ac",
      "danger-border": "#d06459",
      "info-bg": "#18233a",
      "info-text": "#b8cdfb",
      "info-border": "#5f7fc4",
    },
  },
};

const TEXT = 4.5;
const UI = 3;
const SURFACES = ["bg", "surface", "raised", "inset"];

export const pairs = [
  { fg: "text", min: TEXT, on: [...SURFACES, "psilocybin-subtle", "lsd-subtle", "dmt-subtle", "warn-bg", "danger-bg", "info-bg"] },
  { fg: "muted", min: TEXT, on: [...SURFACES, "psilocybin-subtle", "lsd-subtle", "dmt-subtle"] },
  { fg: "link", min: TEXT, on: [...SURFACES, "warn-bg", "danger-bg", "info-bg"] },
  // substance accent used as text (headings, labels) on page surfaces and its own tint
  ...["psilocybin", "lsd", "dmt"].flatMap((s) => [
    { fg: `${s}-text`, min: TEXT, on: [...SURFACES, `${s}-subtle`] },
    { fg: `${s}-on`, min: TEXT, on: [s] },
    { fg: s, min: UI, on: SURFACES },
  ]),
  { fg: "warn-text", min: TEXT, on: ["warn-bg"] },
  { fg: "danger-text", min: TEXT, on: ["danger-bg"] },
  { fg: "info-text", min: TEXT, on: ["info-bg"] },
  { fg: "warn-border", min: UI, on: ["warn-bg", "bg"] },
  { fg: "danger-border", min: UI, on: ["danger-bg", "bg"] },
  { fg: "info-border", min: UI, on: ["info-bg", "bg"] },
  { fg: "control", min: UI, on: SURFACES },
  { fg: "focus", min: UI, on: [...SURFACES, "psilocybin-subtle", "lsd-subtle", "dmt-subtle"] },
  // established badge: inverted chip (bg colour on text colour)
  { fg: "surface", min: TEXT, on: ["text"] },
];
