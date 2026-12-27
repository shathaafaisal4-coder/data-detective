// Builds a ready-to-upload copy of the website in a NEW folder:
//   the published package (../data-detective-launch, read only) + the player experience files.
// It never writes into the published package or into this project, and refuses an existing folder.
// Usage:  node scripts/stage-release.mjs ../data-detective-release-2026-12-08
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const launch = resolve(root, "..", "data-detective-launch");
const out = process.argv[2] && resolve(process.argv[2]);
if (!out) { console.log("Usage: node scripts/stage-release.mjs <new-folder>"); process.exit(2); }
const inside = (a, b) => { const r = relative(b, a); return r === "" || (!r.startsWith("..") && !r.startsWith("/") && !/^[A-Za-z]:/.test(r)); };
if (inside(out, launch) || inside(out, root)) { console.log("Refused: the release folder must be outside the published package and outside this project."); process.exit(2); }
if (existsSync(out)) { console.log("Refused: " + out + " already exists (nothing is overwritten)."); process.exit(2); }

// files of the player experience, relative to the game folder
const FILES = ["index.html", "leaderboard.html", "css/player-ui.css", "css/home.css", "js/home.js", "js/icons.js", "js/record.js", "js/fx.js", "css/premium.css",
  "js/player/isolate.js", "js/player/config.js", "js/player/rules.js", "js/player/core.js", "js/player/hooks.js", "js/player/views.js",
  "vendor/supabase/supabase.js", "vendor/supabase/LICENSE"];
// files that must be unchanged from the published game (the game itself)
const SAME = ["js/creator.js", "js/lottie-data.js"];
const sha = f => createHash("sha256").update(readFileSync(f)).digest("hex");

for (const f of SAME) if (sha(join(root, f)) !== sha(join(launch, "game", f))) { console.log("Stopped: " + f + " differs from the published game. Check it before releasing."); process.exit(1); }
const cfg = readFileSync(join(root, "js/player/config.js"), "utf8");
if (/sb_secret_|service_role"?\s*[,}]/.test(cfg.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, ""))) { console.log("Stopped: config.js looks like it contains a secret key."); process.exit(1); }

mkdirSync(out, { recursive: true });
cpSync(launch, out, { recursive: true });
for (const f of FILES) { mkdirSync(dirname(join(out, "game", f)), { recursive: true }); cpSync(join(root, f), join(out, "game", f)); }

const configured = /url:\s*"https:\/\/[^"]+"/.test(cfg) && /key:\s*"[^"]+"/.test(cfg);
const count = d => readdirSync(d).reduce((n, x) => n + (statSync(join(d, x)).isDirectory() ? count(join(d, x)) : 1), 0);
console.log(`Release staged in ${out}  (${count(out)} files)`);
console.log(`  added/updated in game/: ${FILES.join(", ")}`);
console.log(`  leaderboard: ${configured ? "configured (URL + publishable key present)" : "NOT configured (config.js empty: the game runs, the leaderboard stays off)"}`);
console.log("Nothing was uploaded. Review the folder, then follow DEPLOYMENT_GUIDE.md.");
