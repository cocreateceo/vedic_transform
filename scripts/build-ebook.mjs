// Build the "10x Vedic Transformation" ebook from the reviewed manuscript.
//
// Input is the raw OOXML of the .docx (word/document.xml) plus its extracted
// media folder — produce those once with PowerShell:
//
//   $zip = [System.IO.Compression.ZipFile]::OpenRead("<manuscript>.docx")
//   ... extract word/document.xml and word/media/* ...
//
// Then:
//   node scripts/build-ebook.mjs --xml <document.xml> --media <mediaDir> --out <outDir>
//
// The manuscript's designed callouts live in Word text boxes, which OOXML
// stores twice (mc:Choice + mc:Fallback) — the Fallback copy is dropped so
// nothing renders double. Text-box background fills and behind-text page
// gradients are decoration, not content, so their images are skipped; the
// ebook's own CSS provides the card and page styling instead.

import fs from "node:fs";
import path from "node:path";

const args = Object.fromEntries(
  process.argv.slice(2).join(" ").split("--").filter(Boolean)
    .map((s) => { const i = s.indexOf(" "); return [s.slice(0, i).trim(), s.slice(i + 1).trim()]; }),
);
const XML_PATH = args.xml;
const MEDIA_DIR = args.media;
const OUT_DIR = args.out;
if (!XML_PATH || !MEDIA_DIR || !OUT_DIR) {
  console.error("usage: node build-ebook.mjs --xml document.xml --media mediaDir --out outDir");
  process.exit(1);
}

// ── Chapter metadata (day ranges from the manuscript's own TOC) ──────────
const CHAPTER_META = [
  { match: /^Connect to the Self/i, n: 1, days: "Days 1–4" },
  { match: /^Consciousness & Self-Awareness/i, n: 2, days: "Days 5–9" },
  { match: /^Meditation & Healing/i, n: 3, days: "Days 10–14" },
  { match: /^Dharma & Purpose/i, n: 4, days: "Days 15–18" },
  { match: /^Health, Energy & Balance/i, n: 5, days: "Days 19–23" },
  { match: /^Relationships, Family & Community/i, n: 6, days: "Days 24–28" },
  { match: /^Healing, Service & Leadership/i, n: 7, days: "Days 29–33" },
  { match: /^Nutrition and Fasting/i, n: 8, days: "Days 34–37" },
  { match: /^Movement, Exercise & Sleep/i, n: 9, days: "Days 38–41" },
  { match: /^Creation, Manifestation & Transformation/i, n: 10, days: "Days 42–46" },
  { match: /^Living the 10x Vedic Life/i, n: 11, days: "Days 47–48" },
];

// ── Load & pre-process XML ───────────────────────────────────────────────
let xml = fs.readFileSync(XML_PATH, "utf8");
xml = xml.replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, "");

// Text boxes → stored callout bodies, replaced by inline markers the
// paragraph renderer resolves. A text box never nests another text box.
const callouts = [];
xml = xml.replace(/<w:txbxContent>([\s\S]*?)<\/w:txbxContent>/g, (_, inner) => {
  callouts.push(inner);
  return `<w:t>@@CALLOUT:${callouts.length - 1}@@</w:t>`;
});

// Tables → stored, replaced by marker paragraphs (cells contain w:p, which
// would break flat paragraph splitting).
const tables = [];
xml = xml.replace(/<w:tbl>([\s\S]*?)<\/w:tbl>/g, (_, inner) => {
  tables.push(inner);
  return `<w:p><w:r><w:t>@@TABLE:${tables.length - 1}@@</w:t></w:r></w:p>`;
});

const body = xml.match(/<w:body>([\s\S]*)<\/w:body>/)?.[1] ?? "";

// ── Utilities ────────────────────────────────────────────────────────────
const esc = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const decode = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");

/** Known letter-spaced labels, matched after stripping every space. */
function normalizeSpacedLabel(raw) {
  const compact = raw.replace(/\s+/g, "").toUpperCase();
  const chap = compact.match(/^CHAPTER(\d+)[:·]?(.*)$/);
  if (chap) {
    const rest = chap[2];
    const restMap = {
      "PRACTICES": "Practices",
      "REFLECTIONPROMPTS": "Reflection Prompts",
      "KEYTAKEAWAY": "Key Takeaway",
    };
    if (restMap[rest]) return `Chapter ${chap[1]} · ${restMap[rest]}`;
    if (/^SELF-ASSESSMENT/.test(rest)) return `Chapter ${chap[1]} · Self-Assessment (rate 0–10)`;
    const days = rest.match(/^DAYS(\d+)[–-](\d+)$/);
    if (days) return `Chapter ${chap[1]} · Days ${days[1]}–${days[2]}`;
    if (rest === "") return `Chapter ${chap[1]}`;
  }
  const seed = compact.match(/^48-DAYPRACTICE·?CHAPTER(\d+)$/);
  if (seed) return `48-Day Practice · Chapter ${seed[1]}`;
  const MAP = {
    "ADAILYRHYTHM": "A Daily Rhythm",
    "IFYOUONLYDOONETHINGPERDAY": "If You Only Do One Thing Per Day",
    "NAVIGATION": "Navigation",
    "CLOSING": "Closing",
    "FRONT": "Front",
    "END": "End",
    "PRACTICE·WRITEYOURSANKALPABELOW": "Practice · Write Your Sankalpa Below",
    "THREEWAYSTOWORKWITHSANKALPATHISWEEK": "Three Ways to Work With Sankalpa This Week",
    "SANKALPA·EVENINGJOURNALPROMPTS": "Sankalpa · Evening Journal Prompts",
    "SANKALPA,EVENINGJOURNALPROMPTS": "Sankalpa · Evening Journal Prompts",
    "FIVEQUIETINSTRUMENTSOFCREATION": "Five Quiet Instruments of Creation",
    "PERSONALTRANSFORMATIONGUIDE": "Personal Transformation Guide",
    "ANCIENTWISDOM.CONSCIOUSLEADERSHIP.": "Ancient Wisdom. Conscious Leadership.",
    "MEASURABLEOUTCOMES.": "Measurable Outcomes.",
    "FOUNDER—VEDICTRANSFORMATION": "Founder — Vedic Transformation",
    "FIRSTPRINTING·POLISHEDMANUSCRIPTEDITION": "First Printing · Polished Manuscript Edition",
    "AMAPOFTHEJOURNEY": "A Map of the Journey",
    "ATHRESHOLDMOMENT": "A Threshold Moment",
    "FRONTMATTER": "Front Matter",
    "HOWTHEJOURNEYUNFOLDS": "How the Journey Unfolds",
    "BENEFITS·BOXBREATHING": "Benefits · Box Breathing",
    "BREATHEBEFOREYOUVISUALIZE": "Breathe Before You Visualize",
    "ASIMPLESEVEN-DAYTEST": "A Simple Seven-Day Test",
    "WHATIWILLCARRYFORWARD": "What I Will Carry Forward",
    "CLOSINGTAKEAWAY": "Closing Takeaway",
  };
  return MAP[compact] ?? null;
}

/** A line like "C H A P T E R 1 : P R A C T I C E S" — every token 1–2
 *  chars (Word letterspacing keeps at most ligature pairs together).
 *  Requiring ALL tokens short keeps quote fragments out. */
function looksLetterSpaced(text) {
  const tokens = text.trim().split(/\s+/);
  if (tokens.length < 4) return false;
  return tokens.every((t) => t.length <= 2);
}

// ── Relationship map (rId → media filename) ──────────────────────────────
const relsPath = path.join(path.dirname(XML_PATH), "doc-rels.xml");
const relMap = {};
if (fs.existsSync(relsPath)) {
  const rels = fs.readFileSync(relsPath, "utf8");
  for (const m of rels.matchAll(/Id="([^"]+)"[^>]*Target="media\/([^"]+)"/g)) relMap[m[1]] = m[2];
}

const usedMedia = new Set();

// The manuscript is composed as full-page/card background art with text
// boxes on top — even real infographics are anchored behindDoc, so anchor
// flags can't identify content. Compression density can: gradient fills
// sit near 0.006 bytes/pixel, real artwork above 0.15; small icons are
// dense but tiny. Content = large AND dense.
const imageInfo = {};
for (const f of fs.readdirSync(MEDIA_DIR)) {
  try {
    const buf = fs.readFileSync(path.join(MEDIA_DIR, f));
    if (buf.length < 33) continue;
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    imageInfo[f] = { w, h, bpp: buf.length / (w * h) };
  } catch {}
}
const isContentImage = (f) => {
  const i = imageInfo[f];
  return !!i && i.w >= 600 && i.bpp >= 0.15;
};

// ── Paragraph rendering ──────────────────────────────────────────────────
function runHtml(pXml) {
  // Strip drawings entirely for text extraction (their images are handled
  // separately); markers already sit in <w:t> where relevant.
  let out = "";
  for (const rm of pXml.matchAll(/<w:r\b[^>]*>([\s\S]*?)<\/w:r>/g)) {
    const r = rm[1];
    const texts = [...r.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((t) => decode(t[1])).join("");
    const brs = (r.match(/<w:br\s*\/>/g) || []).length;
    if (!texts && !brs) continue;
    const props = r.match(/<w:rPr>([\s\S]*?)<\/w:rPr>/)?.[1] ?? "";
    const bold = /<w:b\/>/.test(props);
    const ital = /<w:i\/>/.test(props);
    let t = esc(texts);
    if (ital) t = `<em>${t}</em>`;
    if (bold) t = `<strong>${t}</strong>`;
    out += "<br>".repeat(brs) + t;
  }
  // The manuscript's em-dashes survived export as " , " (a space never
  // precedes a real comma, so the swap is safe). "FORTY- EIGHT" is a
  // single hyphen split across runs.
  return out.replace(/ , /g, " — ").replace(/FORTY- EIGHT/g, "FORTY-EIGHT");
}

const renderedImages = new Set();
function paragraphImages(pXml) {
  const figs = [];
  for (const d of pXml.matchAll(/<w:drawing>([\s\S]*?)<\/w:drawing>/g)) {
    const dx = d[1];
    for (const b of dx.matchAll(/r:embed="([^"]+)"/g)) {
      const file = relMap[b[1]];
      if (!file || !isContentImage(file) || renderedImages.has(file)) continue;
      renderedImages.add(file);
      const alt = dx.match(/wp:docPr[^>]*descr="([^"]*)"/)?.[1] ?? "";
      usedMedia.add(file);
      figs.push(`<figure class="doc-image"><img src="media/${file}" alt="${esc(decode(alt))}" loading="lazy"></figure>`);
    }
  }
  return figs;
}

function calloutClass(labelText) {
  const l = (labelText ?? "").toLowerCase();
  if (l.includes("practices")) return "card-practices";
  if (l.includes("reflection")) return "card-reflection";
  if (l.includes("self-assessment")) return "card-assessment";
  if (l.includes("key takeaway")) return "card-takeaway";
  if (l.includes("48-day practice")) return "card-seed";
  if (l.includes("rhythm") || l.includes("one thing")) return "card-rhythm";
  if (l.includes("sankalpa")) return "card-seed";
  return "card-generic";
}

const seenCallouts = new Set();
function renderCallout(index) {
  const inner = callouts[index];
  // The same visual card sometimes exists twice in the manuscript (layout
  // duplicates) — render identical content once.
  const fingerprint = inner.replace(/\s+/g, " ").slice(0, 400);
  if (seenCallouts.has(fingerprint)) return "";
  seenCallouts.add(fingerprint);

  const paras = [...inner.matchAll(/<w:p\b[\s\S]*?(?:<\/w:p>|<w:p\b[^>]*\/>)/g)].map((m) => m[0]);
  let label = null;
  const bodyHtml = [];
  for (const p of paras) {
    const text = runHtml(p);
    const plain = text.replace(/<[^>]+>/g, "").trim();
    if (!plain) continue;
    const normalized = looksLetterSpaced(plain) ? normalizeSpacedLabel(plain) ?? plain : null;
    if (normalized && !label) {
      label = normalized;
      continue;
    }
    const isItem = /<w:numPr>/.test(p);
    // A hard line-wrap inside a text box splits one sentence across two
    // paragraphs ("…compare your Day" / "1 and Day 48 totals…") — rejoin
    // when the previous line has no terminal punctuation and the next
    // starts mid-sentence.
    const prev = bodyHtml[bodyHtml.length - 1];
    const prevPlain = prev?.replace(/<[^>]+>/g, "").trim() ?? "";
    if (
      !isItem &&
      prev?.startsWith("<p>") &&
      prevPlain &&
      !/[.!?:…”"']$/.test(prevPlain) &&
      /^[a-z0-9]/.test(plain)
    ) {
      bodyHtml[bodyHtml.length - 1] = `${prev.slice(0, -4)} ${text}</p>`;
      continue;
    }
    bodyHtml.push(isItem ? `<li>${text}</li>` : `<p>${text}</p>`);
  }
  if (!label && bodyHtml.length === 0) return "";
  // Title-page text boxes are single short lines each — as individual
  // cards they read as clutter. Render them as centered plate lines that
  // flow together instead.
  if (label && bodyHtml.length === 0) {
    return `<p class="plate-line plate-label">${esc(label)}</p>`;
  }
  if (!label && bodyHtml.length === 1 && bodyHtml[0].startsWith("<p>")) {
    const single = bodyHtml[0].replace(/<[^>]+>/g, "");
    if (single.length < 90) return `<p class="plate-line">${bodyHtml[0].slice(3, -4)}</p>`;
  }
  const items = bodyHtml.map((h, i) =>
    h.startsWith("<li>") && (i === 0 || !bodyHtml[i - 1].startsWith("<li>"))
      ? `<ul>${h}` : h,
  ).map((h, i, arr) =>
    h.startsWith("<li>") && (i === arr.length - 1 || !arr[i + 1]?.startsWith("<li>"))
      ? `${h}</ul>` : h,
  );
  return `<aside class="card ${calloutClass(label)}">${label ? `<p class="card-label">${esc(label)}</p>` : ""}${items.join("\n")}</aside>`;
}

function renderTable(index) {
  const inner = tables[index];
  const rows = [...inner.matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/g)].map((m) => m[0]);
  if (!rows.length) return "";
  const html = rows.map((row, ri) => {
    const cells = [...row.matchAll(/<w:tc\b[\s\S]*?<\/w:tc>/g)].map((c) => {
      const ps = [...c[0].matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)]
        .map((p) => runHtml(p[0]))
        .filter((t) => t.replace(/<[^>]+>/g, "").trim());
      return ps.join("<br>");
    });
    const tag = ri === 0 ? "th" : "td";
    return `<tr>${cells.map((c) => `<${tag}>${c || "&nbsp;"}</${tag}>`).join("")}</tr>`;
  });
  return `<div class="table-wrap"><table>${html.join("\n")}</table></div>`;
}

// ── Walk the flat body ───────────────────────────────────────────────────
const paraBlocks = [...body.matchAll(/<w:p\b[\s\S]*?(?:<\/w:p>)/g)].map((m) => m[0]);

const sections = []; // { id, title, meta, html: [] }
let current = { id: "front", title: "Before You Begin", meta: null, html: [] };
sections.push(current);
let skipSection = false;
let pendingEpigraph = false;

for (const p of paraBlocks) {
  const style = p.match(/<w:pStyle w:val="([^"]+)"/)?.[1] ?? "";
  const text = runHtml(p);
  const plain = decode(text.replace(/<[^>]+>/g, "")).trim();

  if (style === "Heading1") {
    const title = plain;
    if (/^Table of Contents/i.test(title)) { skipSection = true; continue; }
    skipSection = false;
    const meta = CHAPTER_META.find((c) => c.match.test(title)) ?? null;
    current = {
      id: meta ? `chapter-${meta.n}` : title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
      title,
      meta,
      html: [],
    };
    sections.push(current);
    pendingEpigraph = true;
    continue;
  }
  if (skipSection) continue;

  // Resolve markers first — a cover-style paragraph can hold background
  // art, a content infographic, AND several text boxes at once. Content
  // images render before the cards they sit beside.
  const markers = [...plain.matchAll(/@@(CALLOUT|TABLE):(\d+)@@/g)];
  if (markers.length) {
    for (const fig of paragraphImages(p)) current.html.push(fig);
    for (const mk of markers) {
      current.html.push(mk[1] === "CALLOUT" ? renderCallout(Number(mk[2])) : renderTable(Number(mk[2])));
    }
    continue;
  }

  for (const fig of paragraphImages(p)) current.html.push(fig);
  if (!plain) continue;

  if (style === "Heading5" && pendingEpigraph) {
    current.html.push(`<blockquote class="epigraph">${text}</blockquote>`);
    pendingEpigraph = false;
    continue;
  }
  if (/^Heading[234]$/.test(style)) {
    const level = Number(style.slice(-1));
    current.html.push(`<h${level}>${text}</h${level}>`);
    continue;
  }
  if (style === "Heading5" || style === "Heading6") {
    current.html.push(`<p class="kicker">${text}</p>`);
    continue;
  }
  if (looksLetterSpaced(plain)) {
    const norm = normalizeSpacedLabel(plain);
    // Chapter/day transition labels are redundant with the designed
    // chapter openers, which already carry the day-range chip.
    if (norm && /^Chapter \d+( · Days \d+–\d+)?$/.test(norm)) continue;
    current.html.push(`<p class="kicker">${esc(norm ?? plain)}</p>`);
    continue;
  }
  if (/<w:numPr>/.test(p)) {
    current.html.push(`<li>${text}</li>`);
    continue;
  }
  // Rejoin body sentences split by hard line-wraps (same rule as inside
  // callouts): previous paragraph lacks terminal punctuation and this one
  // starts mid-sentence.
  const prevBody = current.html[current.html.length - 1];
  const prevBodyPlain = prevBody?.startsWith("<p>")
    ? decode(prevBody.replace(/<[^>]+>/g, "")).trim()
    : "";
  if (prevBodyPlain && !/[.!?:…”"']$/.test(prevBodyPlain) && /^[a-z0-9]/.test(plain)) {
    current.html[current.html.length - 1] = `${prevBody.slice(0, -4)} ${text}</p>`;
    continue;
  }
  current.html.push(`<p>${text}</p>`);
}

// Wrap loose <li> runs in <ul>.
for (const s of sections) {
  s.html = s.html.map((h, i, arr) => {
    let out = h;
    if (h.startsWith("<li>") && (i === 0 || !arr[i - 1].startsWith("<li>"))) out = `<ul>${out}`;
    if (h.startsWith("<li>") && (i === arr.length - 1 || !arr[i + 1]?.startsWith("<li>"))) out = `${out}</ul>`;
    return out;
  });
}

// ── Assemble ─────────────────────────────────────────────────────────────
const chapters = sections.filter((s) => s.meta);
const firstChapIdx = sections.indexOf(chapters[0]);
const lastChapIdx = sections.indexOf(chapters[chapters.length - 1]);
const front = sections.filter(
  (s, i) => !s.meta && i > 0 && i < firstChapIdx && s.html.length > 0,
);
const back = sections.filter((s, i) => !s.meta && i > lastChapIdx && s.html.length > 0);
const preamble = sections[0].html.length ? sections[0] : null;

const toc = [
  ...front.map((s) => ({ id: s.id, label: s.title, days: "" })),
  ...chapters.map((s) => ({ id: s.id, label: `${s.meta.n}. ${s.title}`, days: s.meta.days })),
  ...back.map((s) => ({ id: s.id, label: s.title, days: "" })),
];

const sectionHtml = (s) => {
  const opener = s.meta
    ? `<header class="chapter-opener"><p class="chapter-count">Chapter ${s.meta.n}</p><h1>${esc(s.title)}</h1><p class="chapter-days">${s.meta.days}</p></header>`
    : `<header class="chapter-opener plain"><h1>${esc(s.title)}</h1></header>`;
  return `<section class="chapter" id="${s.id}">${opener}\n${s.html.join("\n")}</section>`;
};

const css = fs.readFileSync(new URL("./ebook-styles.css", import.meta.url), "utf8");

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>10x Vedic Transformation — A 48-Day Journey Into Conscious Living</title>
<style>${css}</style>
</head>
<body>
<section class="cover">
  <div class="cover-inner">
    <p class="cover-brand">10x Vedic</p>
    <h1>10x Vedic<br>Transformation</h1>
    <p class="cover-subtitle">A 48-Day Journey Into Conscious Living</p>
    <div class="cover-rule"></div>
    <p class="cover-author">Dan Pattangi</p>
    <p class="cover-tag">Ancient Wisdom · Modern Transformation</p>
  </div>
</section>

<section class="copyright-page" id="copyright">
  <div class="copyright-inner">
    <p class="copyright-title">10x Vedic Transformation</p>
    <p class="copyright-subtitle">A 48-Day Journey Into Conscious Living</p>
    <div class="copyright-block">
      <p>Copyright © ${new Date().getFullYear()} Dan Pattangi. All rights reserved.</p>
      <p>No part of this publication may be reproduced, distributed, or transmitted in any
      form or by any means — including photocopying, recording, or other electronic or
      mechanical methods — without the prior written permission of the author, except in
      the case of brief quotations embodied in reviews and certain other noncommercial
      uses permitted by copyright law.</p>
      <p>This book is a reflective wellness guide. It shares practices for awareness,
      reflection, and daily rhythm. It is not medical, psychological, financial, or legal
      advice, and it does not replace care from qualified professionals.</p>
    </div>
    <div class="copyright-meta">
      <p>First Edition</p>
      <p>Published by Vedic Transformation · 10x.vedics.net</p>
      <p>For permissions and inquiries: cocreateceo@gmail.com</p>
    </div>
  </div>
</section>

<section class="toc-page" id="contents">
  <h1>Contents</h1>
  <ol class="toc">
    ${toc.map((t) => `<li><a href="#${t.id}"><span class="toc-label">${esc(t.label)}</span>${t.days ? `<span class="toc-days">${t.days}</span>` : ""}</a></li>`).join("\n    ")}
  </ol>
</section>

${preamble ? sectionHtml(preamble) : ""}
${front.map(sectionHtml).join("\n")}
${chapters.map(sectionHtml).join("\n")}
${back.map(sectionHtml).join("\n")}

<footer class="colophon">
  <p>10x Vedic Transformation · 10x.vedics.net</p>
</footer>
</body>
</html>`;

fs.mkdirSync(path.join(OUT_DIR, "media"), { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, "index.html"), html, "utf8");
for (const f of usedMedia) {
  const src = path.join(MEDIA_DIR, f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(OUT_DIR, "media", f));
}
console.log(`sections: ${sections.length} (chapters: ${chapters.length})`);
console.log(`callouts rendered: ${seenCallouts.size} of ${callouts.length} stored`);
console.log(`tables: ${tables.length}, images copied: ${usedMedia.size}`);
console.log(`out: ${path.join(OUT_DIR, "index.html")}`);
