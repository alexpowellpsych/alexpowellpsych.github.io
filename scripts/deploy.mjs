// Publish dist/ to the gh-pages branch, which GitHub Pages serves.
// Run with `npm run deploy` (it builds first). Needs a GitHub login with push access.
import { execSync } from "node:child_process";
import { writeFileSync, rmSync } from "node:fs";

const run = (cmd, cwd = "dist") => execSync(cmd, { cwd, stdio: "inherit" });
const remote = execSync("git remote get-url origin").toString().trim();
writeFileSync("dist/.nojekyll", ""); // serve folders starting with "_" such as _astro/
rmSync("dist/.git", { recursive: true, force: true });
run("git init -q -b gh-pages");
run("git add -A");
run('git -c user.name="site deploy" -c user.email="deploy@localhost" commit -q -m "Publish site"');
run(`git push -q -f ${remote} gh-pages`);
rmSync("dist/.git", { recursive: true, force: true });
console.log("Published. GitHub Pages updates within a few minutes.");
