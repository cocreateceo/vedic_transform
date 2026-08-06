// Validates the Morning Routine guided-voice clips against
// scripts/session-audio-manifest.json:
//   - file + .hash sidecar exist, non-zero
//   - mp3 decodes, and its real duration fits the clip's maxSeconds budget
// Run AFTER generating audio:
//   $env:NODE_PATH="C:\Users\patta\AppData\Roaming\npm\node_modules"
//   node scripts/validate-session-audio.mjs
// Decoding happens in Chromium (no local audio deps needed).

import { readFileSync, existsSync, statSync } from "fs";
import { pathToFileURL } from "url";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
let pw;
try { pw = require("playwright"); } catch { pw = require("@playwright/test"); }

// Optional: --base-url http://127.0.0.1:3000 decodes clips over HTTP from a
// running `npm start` (file:// audio is blocked in bare Chromium contexts —
// HTTP is the reliable path for the real acceptance run). Also verifies 200s.
const argIdx = process.argv.findIndex((a) => a === "--base-url" || a.startsWith("--base-url="));
const baseUrl =
  argIdx === -1
    ? null
    : (process.argv[argIdx].includes("=")
        ? process.argv[argIdx].split("=")[1]
        : process.argv[argIdx + 1]
      )?.replace(/\/$/, "") ?? null;

const manifest = JSON.parse(readFileSync("scripts/session-audio-manifest.json", "utf8"));
const failures = [];
const results = [];

const present = manifest.clips.filter((c) => existsSync(c.path));
for (const clip of manifest.clips) {
  if (!existsSync(clip.path)) { failures.push(`MISSING  ${clip.path}`); continue; }
  if (statSync(clip.path).size === 0) failures.push(`EMPTY    ${clip.path}`);
  if (!existsSync(`${clip.path}.hash`)) failures.push(`NO HASH  ${clip.path}.hash`);
}

if (present.length) {
  const browser = await pw.chromium.launch();
  const page = await (await browser.newContext()).newPage();
  for (const clip of present) {
    const url = baseUrl
      ? `${baseUrl}/${clip.path.replace(/^public\//, "")}`
      : pathToFileURL(clip.path).href;
    const duration = await page.evaluate(
      (src) =>
        new Promise((resolve) => {
          const a = new Audio(src);
          a.onloadedmetadata = () => resolve(a.duration);
          a.onerror = () => resolve(-1);
          setTimeout(() => resolve(-2), 5000);
        }),
      url,
    );
    if (duration < 0) failures.push(`UNDECODABLE ${clip.path}`);
    else {
      results.push(`${duration.toFixed(2)}s / max ${clip.maxSeconds}s  ${clip.path}`);
      if (duration > clip.maxSeconds)
        failures.push(`TOO LONG ${clip.path}: ${duration.toFixed(2)}s > ${clip.maxSeconds}s${clip.fitNote ? ` (${clip.fitNote})` : ""}`);
    }
  }
  await browser.close();
}

console.log(`clips present: ${present.length}/${manifest.clips.length}`);
results.forEach((r) => console.log("  ok", r));
if (failures.length) {
  console.error("FAILURES:");
  failures.forEach((f) => console.error("  ", f));
  process.exit(1);
}
console.log("AUDIO VALIDATION PASSED");
