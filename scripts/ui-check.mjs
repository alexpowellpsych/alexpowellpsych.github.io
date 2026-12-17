// Layout check in a real browser (headless Microsoft Edge or Chrome via the DevTools protocol).
// For each page × viewport × colour scheme it reports horizontal overflow (and which elements cause it),
// and saves a screenshot.
//
//   npm run preview            (in another terminal; serves dist/ on http://localhost:4321)
//   node scripts/ui-check.mjs [baseUrl] [outDir] [path ...]
//
// Exit code 1 if any page overflows horizontally.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [base = "http://localhost:4321", outDir = "ui-check", ...paths] = process.argv.slice(2);
const PAGES = paths.length ? paths : ["/", "/psilocybin/", "/methods/", "/glossary/", "/references/", "/search/", "/lsd/"];
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844, mobile: true },
  { name: "tablet", width: 820, height: 1180, mobile: true },
  { name: "desktop", width: 1366, height: 900, mobile: false },
];
const SCHEMES = ["light", "dark"];
const BROWSERS = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];
const exe = BROWSERS.find(existsSync);
if (!exe) throw new Error("No Edge or Chrome found");
mkdirSync(outDir, { recursive: true });

const port = 9300 + Math.floor(Math.random() * 500);
const browser = spawn(exe, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), "ui-check-"))}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let target;
for (let i = 0; i < 50 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page"); } catch { await sleep(200); }
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
const waiters = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  else if (m.method) waiters.filter((w) => w.method === m.method).forEach((w) => { w.resolve(m.params); waiters.splice(waiters.indexOf(w), 1); });
});
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const n = ++id; pending.set(n, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
  ws.send(JSON.stringify({ id: n, method, params }));
});
const once = (method) => new Promise((resolve) => waiters.push({ method, resolve }));
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;

await send("Page.enable");
await send("Runtime.enable");
const problems = [];
for (const vp of VIEWPORTS) {
  await send("Emulation.setDeviceMetricsOverride", { width: vp.width, height: vp.height, deviceScaleFactor: 1, mobile: vp.mobile });
  for (const scheme of SCHEMES) {
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
    for (const path of PAGES) {
      const blank = once("Page.loadEventFired");
      await send("Page.navigate", { url: "about:blank" }); // a same-page #hash change fires no load event
      await blank;
      const loaded = once("Page.loadEventFired");
      await send("Page.navigate", { url: base + path });
      await loaded;
      await sleep(250);
      const r = await evaluate(`(() => {
        const vw = document.documentElement.clientWidth;
        const wide = [...document.querySelectorAll("body *")].filter((el) => {
          const b = el.getBoundingClientRect();
          return b.width > 0 && b.right > vw + 1 && getComputedStyle(el).position !== "fixed" && !el.closest(".table-wrap, [popover], pre");
        }).slice(0, 5).map((el) => el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\\s+/).slice(0, 2).join(".") : "") + " (" + Math.round(el.getBoundingClientRect().right) + "px)");
        return { scroll: document.documentElement.scrollWidth, vw, wide, theme: getComputedStyle(document.documentElement).colorScheme, bg: getComputedStyle(document.body).backgroundColor };
      })()`);
      const over = r.scroll > r.vw + 1;
      const label = `${vp.name.padEnd(7)} ${scheme.padEnd(5)} ${path}`;
      console.log(`${over ? "OVERFLOW" : "ok      "} ${label}  (page ${r.scroll}px / viewport ${r.vw}px, color-scheme ${r.theme})${over ? "\n           " + r.wide.join(", ") : ""}`);
      if (over) problems.push(label);
      const shot = await send("Page.captureScreenshot", { format: "png" });
      writeFileSync(join(outDir, `${vp.name}-${scheme}-${path.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "home"}.png`), Buffer.from(shot.data, "base64"));
    }
  }
}
ws.close();
browser.kill();
console.log(problems.length ? `\n${problems.length} page views overflow horizontally` : "\nNo horizontal overflow");
process.exit(problems.length ? 1 : 0);
