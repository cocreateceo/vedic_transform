// Demonstration scenes: a TypeScript port of the 2026-12 practice walkthrough
// prototype (instructor.js + art.js). All figures and motion are local
// vector drawings, and each scene is a pure function of elapsed time that
// returns an SVG string. Keep the drawing code faithful to the prototype;
// the coordinates are hand-tuned.
//
// renderDemo(token, step, seconds, opts) is the public entry point.

import { demoLesson, type DemoLesson } from "./lessons";

/* ------------------------------------------------------------------ */
/* Primitives                                                          */
/* ------------------------------------------------------------------ */

type Pt = number[];

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => (1 - Math.cos(Math.PI * clamp(x))) / 2;
const mix = (a: number, b: number, r: number) => a + (b - a) * r;
const each = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join("");
const esc = (v: unknown) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[x] as string,
  );

const grp = (inside: string, tr = "translate(0 0)", o: number = 1) =>
  `<g transform="${tr || "translate(0 0)"}" opacity="${o}">${inside}</g>`;
const txt = (x: number, y: number, v: string, size = 19, color = "#fff8e4", anchor = "middle", bold = 700) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="DM Sans, DejaVu Sans, sans-serif" font-size="${size}" font-weight="${bold}" fill="${color}">${esc(v)}</text>`;
const line = (d: string, c = "#ffe0a1", w: number = 2, fill = "none") =>
  `<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d: string, c: string) => line(d, "none", 0, c);
const circle = (x: number, y: number, r: number, c: string, other = "") =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${other}/>`;
const box = (x: number, y: number, w: number, h: number, r: number, c: string, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${extra}/>`;
const grad = (id: string, ...cols: string[]) =>
  `<linearGradient id="${id}" x2="0.4" y2="1">${cols
    .map((c, i) => `<stop offset="${i / (cols.length - 1)}" stop-color="${c}"/>`)
    .join("")}</linearGradient>`;

function definitions(prefix: string) {
  return (
    "<defs>" +
    grad("skin", "#ffcc92", "#df8b58", "#bc5b3c") +
    grad("cloth", "#fff1a1", "#f79943", "#d84f36") +
    grad("jade", "#62dfc1", "#18828a", "#08536a") +
    grad("hair", "#533334", "#241d33", "#14192b") +
    '<radialGradient id="light"><stop stop-color="#fff3ae" stop-opacity=".66"/><stop offset=".66" stop-color="#ffc46a" stop-opacity=".23"/><stop offset="1" stop-color="#ffc763" stop-opacity="0"/></radialGradient></defs>'
  ).replaceAll('id="', 'id="' + prefix);
}

function dotAt(x: number, y: number, t: number, col = "#baffea") {
  return grp(
    circle(0, 0, 14 + 7 * Math.sin(t * 3), "none", `stroke="${col}" stroke-width="1.8" opacity=".61"`) +
      circle(0, 0, 9, col, 'opacity=".4"') +
      circle(0, 0, 4.5, "#ffffff"),
    `translate(${x} ${y})`,
  );
}

function tag(x: number, y: number, label: string, side: number, t: number, col = "#9bffea", destY = y) {
  const left = side === 0,
    a = left ? 15 : 625,
    w = Math.min(199, label.length * 10.65 + 27),
    bx = left ? a : a - w,
    to = left ? bx + w : bx;
  return (
    line(`M${x} ${y} L${mix(x, to, 0.6)} ${destY} H${to}`, col, 1.8) +
    dotAt(x, y, t, col) +
    box(bx, destY - 21, w, 42, 14, "#082d3b", 'stroke="' + col + '" stroke-width="1.15"') +
    txt(bx + w / 2, destY + 6, label, 18, col)
  );
}

function halo(t: number) {
  return (
    circle(320, 196, 216, "url(#light)") +
    grp(
      each(2, (i) => circle(0, 0, 166 + i * 8, "none", 'stroke="#ffeaa2" stroke-width="1.2" opacity=".44"')) +
        each(56, (i) => grp(circle(0, 174, i % 7 ? 1.5 : 3, "#ffeeb8"), `rotate(${(i * 360) / 56})`, 0.8)),
      `translate(320 196) rotate(${t * 1.3})`,
    )
  );
}

const mir = (s: string) => s + grp(s, "translate(640 0) scale(-1 1)");

/* ------------------------------------------------------------------ */
/* Seated instructor                                                   */
/* ------------------------------------------------------------------ */

function face(blink = 0) {
  return (
    circle(320, 41, 26, "url(#hair)") +
    line("M302 43Q310 18 334 30M309 46Q320 28 342 39", "#88504c", 2) +
    line("M298 48 Q320 38 341 48", "#ffcb65", 5) +
    shape("M278 95Q267 39 320 41Q375 40 363 98L352 119H289Z", "url(#hair)") +
    mir(shape("M286 85 Q271 76 280 101Q285 114 292 104Z", "#d67751") + circle(284, 109, 4, "#ffdc76")) +
    shape(
      "M284 80Q285 48 320 52 Q360 51 356 88 L351 110 Q342 127 325 132 Q320 134 313 131 Q289 118 288 107Z",
      "url(#skin)",
    ) +
    shape("M279 90 Q272 42 320 40Q367 41 362 89Q340 82 322 57Q312 72 279 90Z", "url(#hair)") +
    mir(
      line("M292 87Q301 81 311 87", "#572d2a", 2.5) +
        line("M293 93q9 6 17 0M294 94l-3 -2", "#362331", 2.5) +
        grp(circle(302, 94, 3, "#492734"), "", blink),
    ) +
    line("M320 94l-3 10q2 2 6 0", "#aa5233", 1.8) +
    line("M312 113Q320 117 328 113", "#913d38", 2.4) +
    circle(320, 81, 3.1, "#b93828")
  );
}

function palm() {
  return (
    shape("M192 287C185 294 172 295 166 296Q161 297 160 301Q159 306 168 306L190 309Q202 309 211 295Z", "url(#skin)") +
    line("M167 302l14 2m-8 -6 10 1", "#a05035", 1.2) +
    line("M196 296Q189 290 180 293", "#ffbe80", 6) +
    line("M193 285l13 13", "#ffdb69", 5)
  );
}

function seated(t: number, full: number, relax = 1, blink = 0, sip = -1, bow = 0) {
  const up = -4 * full - 6 * (1 - relax),
    top = 159 + up,
    co = "url(#cloth)",
    sk = "url(#skin)",
    hand = sip >= 0 ? ease(Math.min(sip * 3, (1 - sip) * 3)) : 0;
  const wrist = [mix(211, 300, hand), mix(276, 148, hand)],
    elbow = [mix(240, 218, hand), mix(244, 213, hand)];
  let out =
    `<ellipse cx="320" cy="393" rx="212" ry="20" fill="#061e37" opacity=".42"/>` +
    box(190, 337, 260, 58, 29, "#913458") +
    box(194, 344, 252, 38, 19, "#cf4e52") +
    line("M199 371Q320 392 441 371", "#fcaf59", 3) +
    shape("M254 251L386 251L404 328H236Z", "#0e5361") +
    mir(
      shape("M300 290Q244 285 215 282Q142 268 136 311Q130 345 205 369L284 380L340 337Z", "url(#jade)") +
        line("M148 316Q174 338 212 337", "#57c3b6", 3),
    ) +
    shape("M222 331Q242 306 262 309L397 345L334 378L248 379Z", "#084958") +
    shape("M234 353Q261 345 279 359L295 373Q261 383 230 371Q208 362 214 355Q216 351 234 353", "url(#skin)") +
    shape("M265 351C302 351 361 297 418 303Q470 308 432 345Q388 365 282 380Q267 365 265 351", "url(#jade)") +
    line("M271 350q1 18 16 28", "#f9d475", 4) +
    line("M319 351Q377 327 409 323", "#6dc6ba", 2.7) +
    shape("M156 313Q180 296 215 307L363 351L352 381Q213 367 181 350Q153 339 156 313", "url(#jade)") +
    shape("M358 352Q373 351 393 341Q416 332 426 342Q432 356 398 370L352 380Z", "url(#skin)") +
    line("M357 351l-10 28", "#ffdd7b", 4) +
    line("M186 324Q240 349 304 357", "#61b8ad", 2.3);
  const body =
    shape("M303 110L338 111V133Q339 145 365 151L323 204L276 151Q299 144 302 134Z", sk) +
    shape(
      "M276 146Q244 152 249 196Q269 217 259 259L250 287Q313 305 392 284L378 252Q374 220 391 196Q395 154 365 145L351 142Q319 183 289 142Z",
      co,
    ) +
    shape("M264 210Q318 251 378 212Q363 255 389 280Q314 292 254 281Q277 241 264 210", "#b04435") +
    shape("M352 141Q372 143 382 155Q373 216 256 275L263 240Q336 192 352 141", "#ffcd62") +
    line("M370 147Q356 208 261 260", "#ffed99", 3) +
    line("M279 273q45 17 88-5m-71 16q31 6 66-3", "#ee7640", 3) +
    grp(face(blink), `translate(0 ${bow * 13}) rotate(${bow * 4} 320 130)`);
  out += grp(body, `translate(320 ${up}) scale(${1 + full * 0.036} ${1 - up / 285}) translate(-320 0)`);
  const arm = (l: boolean, ex: number, ey: number, wx: number, wy: number) =>
    grp(
      line(`M261 ${top + 19}L${ex} ${ey}L${wx} ${wy}`, "#ba5e40", 27) +
        line(`M260 ${top + 17}L${ex - 2} ${ey - 1}L${wx} ${wy}`, "#ea995f", 22) +
        line(`M263 ${top + 11}L250 ${top + 46}`, "#fd9c46", 38) +
        line(`M233 ${top + 40}l34 12`, "#ffda75", 5) +
        (l && sip >= 0 ? "" : palm()),
      l ? "" : "translate(640 0) scale(-1 1)",
    );
  out += arm(true, elbow[0], elbow[1], wrist[0], wrist[1]) + arm(false, 240, 244, 200, 292);
  if (sip < 0) out += line("M211 276L200 291", "#ef9f68", 21) + palm();
  else
    out += grp(
      shape("M-18-36H18L14 6H-14Z", "#b0f4fb") +
        shape("M-16-24H16L13 5H-13Z", "#36bfc5") +
        line("M-18-36H18L14 6H-14Z", "#f8fffc", 2) +
        line("M-16-2Q-7 2 4-4", "#f39d65", 11),
      `translate(${wrist[0]} ${wrist[1]}) rotate(${hand * 24})`,
    );
  return out;
}

function wind(t: number, enter: boolean) {
  const c = enter ? "#9fffee" : "#ffe38c";
  return (
    each(3, (j) => {
      const y = 124 + 16 * j;
      return (
        line(`M332 105C386 109 406 ${y + 45} 485 ${y}`, c, 1.35, "none").replace(
          "stroke-width",
          'opacity=".56" stroke-width',
        ) +
        each(5, (k) => {
          let u = (k / 5 + t * 0.33 + j * 0.12) % 1;
          if (enter) u = 1 - u;
          const x = 332 + 153 * u;
          return grp(
            circle(x, 105 + (y - 105) * u + (25 + j * 4) * Math.sin(Math.PI * u), 3.5 - k * 0.24, c),
            "",
            Math.sin(u * Math.PI),
          );
        })
      );
    }) + line(enter ? "M355 103L340 107L350 119" : "M469 124L485 124L478 139", c, 3.4)
  );
}

function seatedDemo(mode: string, t: number, q: number, phase: number, _progress: number, full: number) {
  const relax = mode === "posture" ? ease(t / 3) : 1;
  let out =
    halo(t) +
    seated(
      t,
      full,
      relax,
      mode === "return" ? ease(t / 4) : 0,
      mode === "sip" ? q : -1,
      mode === "bow" ? Math.sin(q * Math.PI) : 0,
    );
  const mint = "#9dffec",
    gold = "#ffdb8a";
  const note = (x: number, y: number, w: string, s = 0, c = mint, dy = y) => tag(x, y, w, s, t, c, dy);
  if (mode === "sip") return out + note(381, 176, "Relax shoulders", 1, mint, 153) + note(177, 299, "Hand at rest", 0, gold, 250);
  if (mode === "breath" || mode === "air") {
    if (phase === 1 || phase === 2) out += wind(t, phase === 1);
    if (phase === 0) return out + note(261, 170, "Shoulders soft", 0, mint, 136) + note(455, 299, "Hands rest", 1, gold, 247);
    if (phase === 3 && mode === "air")
      return (
        out +
        note(320, 100, "Return here", 0, mint, 84) +
        grp(box(433, 38, 152, 42, 20, "#194458") + txt(509, 65, "A thought", 18), "translate(" + 34 * q + " " + -18 * q + ")", 1 - ease(q))
      );
    return (
      out +
      note(322, 104, "Feel the air", 0, mint, 76) +
      note(375 + full * 3, 233, phase === 1 ? "Ribs widen" : phase === 2 ? "Ribs soften" : "Stay at ease", 1, gold, 211) +
      mir(line("M280 223 q17 12 32 12", mint, 2.8).replace("stroke-width", `opacity="${0.34 + full * 0.65}" stroke-width`))
    );
  }
  if (mode === "listen")
    return (
      out +
      each(3, (j) =>
        grp(line("M385 58Q416 99 385 140", mint, 3), `translate(${(t * 28 + j * 44) % 132} 0)`, 1 - ((t * 28 + j * 44) % 132) / 132),
      ) +
      note(284, 99, "Listen here", 0) +
      note(191, 298, "Feel your hands", 0, gold, 250)
    );
  if (mode === "return") return out + note(301, 94, "Open gently", 0) + note(451, 299, "Move fingers", 1, gold, 254) + dotAt(390, 363, t);
  if (mode === "focus") return out + note(320, 202, "Notice here", 0) + note(456, 296, "Rest hands", 1, gold, 241);
  return (
    out +
    note(262, 169 - 5 * (1 - relax), "Soften here", 0, mint, 133) +
    note(453, 297, "Rest hands", 1, gold, 238) +
    note(318, 48, "Sit tall", 1, gold, 55)
  );
}

/* ------------------------------------------------------------------ */
/* Standing figure (yoga and movement)                                 */
/* Joints: head, shoulder, pelvis, l-elbow, l-wrist, r-elbow, r-wrist, */
/* l-knee, l-ankle, r-knee, r-ankle — x,y pairs.                       */
/* ------------------------------------------------------------------ */

const standing = [0, -72, 0, -48, 0, 6, -19, -18, -14, 6, 19, -18, 14, 6, -10, 40, -11, 76, 10, 40, 11, 76];
const reach = [0, -79, 0, -55, 0, -2, -28, -76, -12, -98, 28, -76, 12, -98, -24, 32, -42, 69, 24, 32, 42, 69];
const squat = [20, -35, 12, -13, -16, 27, 32, -15, 56, -14, 34, -10, 58, -11, 15, 43, 3, 76, 20, 42, 7, 76];
const plank = [-75, -3, -54, 8, 1, 26, -55, 41, -57, 74, -48, 42, -45, 74, 35, 46, 66, 74, 33, 48, 60, 74];
const low = [-78, 48, -59, 57, -4, 63, -28, 46, -46, 74, -22, 45, -39, 74, 31, 66, 68, 74, 31, 66, 62, 74];
const stride = [0, -35, 0, -12, -3, 41, -14, 13, -12, 40, 15, 12, 12, 40, -42, 41, -44, 76, 25, 67, 61, 75];
const knee = [1, -71, 0, -47, -1, 6, -24, -31, -15, -55, 18, -19, 25, 3, -36, 1, -33, 34, 7, 40, 8, 76];
const climb = [-75, -4, -54, 8, 1, 22, -55, 41, -57, 74, -48, 42, -45, 74, -30, 39, 5, 57, 33, 48, 60, 74];
const bent = [-59, 13, -37, 18, 10, 42, -44, 47, -47, 74, -37, 46, -39, 74, -22, 45, 3, 75, -19, 45, 9, 75];
const poses: Pt[] = [
  standing,
  [-34, 44, -29, 23, 0, 6, -40, 44, -39, 73, -30, 46, -30, 73, -14, 39, 1, 76, -7, 39, 8, 76],
  [-46, 18, -33, -2, 3, -34, -58, 32, -77, 76, -52, 32, -70, 76, 32, 16, 66, 76, 26, 19, 58, 76],
  [-66, 0, -57, 24, -5, 70, -42, 48, -53, 76, -36, 49, -44, 76, 34, 74, 74, 76, 30, 74, 68, 76],
  [-6, -51, 0, -27, 0, 23, -41, -27, -72, -27, 41, -27, 72, -27, -48, 30, -48, 76, 30, 51, 65, 76],
  [0, -70, 0, -46, 0, 5, -25, -17, 0, -32, 25, -17, 0, -32, -38, 25, -6, 47, 6, 40, 6, 76],
  [-44, 62, -21, 49, 30, 53, -53, 65, -84, 76, -47, 66, -79, 76, -7, 72, 40, 76, 1, 73, 46, 76],
  [-83, 67, -60, 68, 0, 69, -39, 74, -13, 75, -42, 63, -13, 65, 38, 72, 80, 74, 38, 66, 80, 67],
];
const flipped = (arr: Pt) => arr.map((n, i) => (i % 2 ? n : -n));
const sequences: Pt[][] = [
  [standing, reach],
  [standing, squat],
  [plank, low],
  [standing, stride, standing, flipped(stride)],
  [plank, plank],
  [standing, knee, standing, flipped(knee)],
  [plank, climb, plank, [...plank.slice(0, 14), ...climb.slice(18), ...climb.slice(14, 18)]],
  [standing, squat, bent, plank, bent, squat],
];

// Every yoga sequence has an entry, a hold and an exit.
const kneeling = [-44, 8, -31, 24, 21, 27, -39, 50, -40, 76, -31, 51, -31, 76, 17, 75, 54, 76, 25, 71, 61, 76];
const prone = [-77, 65, -54, 66, -3, 70, -29, 55, -57, 76, -23, 55, -48, 76, 36, 74, 74, 76, 33, 74, 68, 76];
const wide = [-3, -58, 0, -34, 0, 17, -21, -4, -18, 20, 22, -4, 19, 20, -27, 46, -48, 76, 35, 44, 65, 76];
const treeStart = [0, -71, 0, -47, 0, 5, -22, -16, -12, 5, 22, -16, 12, 5, -18, 38, -10, 76, 6, 40, 6, 76];
const bentRest = [-83, 67, -60, 68, 0, 69, -39, 74, -13, 75, -42, 63, -13, 65, 14, 35, 40, 74, 20, 32, 46, 68];
const mountainStart = [0, -68, 0, -45, 0, 6, -19, -25, -19, 4, 19, -25, 19, 4, -12, 41, -11, 76, 12, 41, 11, 76];
const starts: Pt[] = [mountainStart, standing, kneeling, prone, wide, treeStart, kneeling, bentRest];

const poseHelp = [
  ["Place feet", "Relax arms", "Stand tall", "Try it seated with both feet on the floor."],
  ["Bend knees", "Hinge at hips", "Rise slowly", "Use a small forward tilt with hands on thighs."],
  ["Hands down", "Hips up", "Knees down", "Stay on hands and knees if that suits you."],
  ["Lie face down", "Lift chest", "Lower slowly", "Keep the lift small. Allow the elbows to stay bent."],
  ["Step wide", "Bend front knee", "Stand evenly", "Shorten the stance and keep the bend small."],
  ["Ground one foot", "Find balance", "Set foot down", "Use a wall and keep raised toes on the floor."],
  ["Start kneeling", "Hips back", "Come back up", "Choose a supported seat if kneeling is uncomfortable."],
  ["Bend knees", "Rest legs", "Bend knees", "Keep your knees bent or supported throughout."],
];
const moveHelp = [
  ["Feet together", "Arms up", "Return softly", "Step one foot out at a time instead of jumping."],
  ["Stand tall", "Sit back", "Stand up", "Use a small bend or sit into a sturdy chair."],
  ["Hands down", "Lower together", "Press up", "Try the movement standing against a wall."],
  ["Feet together", "Step back", "Step in", "Keep a hand near a support and shorten the step."],
  ["Plant hands", "Steady trunk", "Lower knees", "Rest on your knees when you need to."],
  ["Stand tall", "Lift one knee", "Change sides", "March slowly with a low knee lift."],
  ["Plant hands", "Knee forward", "Change legs", "Use a steady raised support and move slowly."],
  ["Bend knees", "Step back", "Step in and rise", "Try just a small squat and stand. Leave out the jump."],
];
const contactJoint = [8, 2, 2, 1, 7, 8, 2, 10],
  moveJoint = [4, 2, 1, 7, 2, 7, 7, 4];

function jointDemo(art: string, index: number, t: number, q: number, side: number, still = false) {
  const yoga = art === "pose",
    k = yoga ? index : (index / 2) % 8,
    notes = yoga ? poseHelp[k] : moveHelp[k];
  let coords: Pt,
    focus = (yoga ? contactJoint : moveJoint)[k];
  if (yoga || k === 4) {
    const a = yoga ? starts[k] : kneeling,
      b = yoga ? poses[k] : plank;
    const f = still ? 1 : ease(Math.min(q / 0.31, (1 - q) / 0.22));
    coords = a.map((x, i) => mix(x, b[i], f));
    // The spine pivots around the hips in a forward fold. The head remains beyond the shoulders.
    if (yoga && k === 1) {
      const angle = 2.31 * f,
        hip = 6 + 5 * f,
        dx = -Math.sin(angle),
        dy = -Math.cos(angle);
      const x = dx * 48,
        y = hip + dy * 48;
      coords = [
        x + dx * 21, y + dy * 21, x, y, 0, hip,
        x - 12, Math.min(55, y + 25), x - 12, Math.min(75, y + 54),
        x + 4, Math.min(55, y + 25), x + 4, Math.min(75, y + 54),
        -10 - 9 * f, 40 + 4 * f, -10, 76, 10 - 14 * f, 40 + 4 * f, 10, 76,
      ];
    }
    if (yoga && k === 0) focus = q < 0.24 ? 8 : q < 0.79 ? 4 : 0;
    if (yoga && k === 5) focus = q < 0.24 ? 10 : 8;
    if (yoga && k === 2) focus = q < 0.24 ? 4 : q < 0.79 ? 2 : 7;
    if (yoga && k === 7) focus = q < 0.24 || q > 0.79 ? 7 : 10;
    if (side && yoga && [4, 5].includes(k)) coords = flipped(coords);
  } else {
    const seq = sequences[k],
      range = seq.length === 4 ? 2 : seq.length;
    const at = still ? 1 : q * range,
      idx = Math.floor(at) % range;
    const arr = (j: number) => seq[(j + (side && seq.length === 4 ? 2 : 0)) % seq.length];
    coords = arr(idx).map((x, i) => mix(x, arr(idx + 1)[i], ease(at % 1)));
    if (k === 6 && side) focus = 9;
    if (k === 1) {
      coords[16] = -8;
      coords[20] = 9;
      coords[17] = coords[21] = 76;
    }
    if (k === 0) {
      const a = Math.PI * ease(1 - Math.abs(1 - 2 * q)),
        h = coords[3] + 4;
      for (const sign of [-1, 1]) {
        const start = sign === -1 ? 6 : 10;
        coords[start] = sign * (10 + Math.sin(a) * 28);
        coords[start + 1] = h + Math.cos(a) * 27;
        coords[start + 2] = sign * (14 + Math.sin(a) * 53);
        coords[start + 3] = h + Math.cos(a) * 44;
      }
    }
    if (k === 7) {
      const a = [...bent],
        b = [...plank];
      for (const pose of [a, b]) {
        pose[8] = -49;
        pose[12] = -41;
        pose[9] = pose[13] = 74;
      }
      const at2 = Math.min(1, Math.max(0, (q - 0.23) / 0.54)),
        range2 = Math.min(at2 * 2, (1 - at2) * 2);
      if (q > 0.23 && q < 0.77) {
        coords = a.map((v, i) => mix(v, b[i], ease(range2)));
        for (let j = 0; j < 2; j++) {
          const r = ease(range2 * 2 - j);
          for (let m = 14 + 4 * j; m < 18 + 4 * j; m++) coords[m] = mix(a[m], b[m], r);
          coords[17 + 4 * j] -= 14 * Math.sin(Math.PI * r);
        }
      } else {
        const f = ease(Math.min(q, 1 - q) / 0.23);
        coords = standing.map((v, i) => mix(v, a[i], f));
      }
    }
  }
  const [hx, hy, sx, sy, px, py] = coords;
  const node = (n: number): [number, number] => [coords[2 * n], coords[2 * n + 1]],
    point = (i: number) => node(i).join(","),
    torso = `M${sx} ${sy}L${px} ${py}`;
  function leg(i: number, back: boolean) {
    const [x, y] = node(i + 1),
      [xx, yy] = node(i);
    return (
      line(`M${px} ${py}L${xx} ${yy}L${x} ${y}`, back ? "#164761" : "#14aaad", 12) +
      line(`M${px} ${py}L${xx} ${yy}`, back ? "#21657c" : "#33c6bb", 15) +
      line(`M${x} ${y}l${x < 0 ? -5 : 5} 1`, back ? "#e19166" : "#ffd09d", 7)
    );
  }
  function arm(i: number, back: boolean) {
    const [wx, wy] = node(i + 1);
    return (
      line(`M${sx} ${sy}L${point(i)}L${point(i + 1)}`, back ? "#df8a55" : "#ffcf8d", 8.5) +
      line(`M${sx} ${sy}L${mix(sx, node(i)[0], 0.42)} ${mix(sy, node(i)[1], 0.42)}`, back ? "#c45532" : "#f68839", 12.5) +
      circle(wx, wy, 4.8, back ? "#de9665" : "#ffd1a5")
    );
  }
  const human =
    leg(9, true) +
    arm(5, true) +
    line(`M${hx} ${hy}L${sx} ${sy}`, "#e6955e", 10) +
    line(torso, "#ad493c", 24) +
    line(torso, "#ff9d37", 21) +
    line(`M${sx} ${sy}L${mix(sx, px, 0.46)} ${mix(sy, py, 0.46)}`, "#ffce57", 24) +
    leg(7, false) +
    arm(3, false) +
    grp(
      circle(0, -2, 13, "#271e34") +
        circle(0, -14, 5, "#422039") +
        circle(0, 1, 11, "url(#skin)") +
        shape("M-12-1Q-10-19 3-13Q14-10 12 0Q4-3 2-7Q0-3-12-1", "#412239") +
        line("M-7 0q2 3 4 0m5 0q2 3 4 0", "#492838", 1.2) +
        line("M-3 5q3 3 6 0", "#973d32", 1.1),
      `translate(${hx} ${hy}) rotate(${(Math.atan2(hx - sx, sy - hy) * 180) / Math.PI})`,
    );
  const z = 2.04,
    X = 320 + coords[focus * 2] * z,
    Y = 211 + coords[focus * 2 + 1] * z;
  let direction = X < 320 ? 1 : 0;
  if (!yoga && [2, 4, 6, 7].includes(k)) direction = 1;
  return (
    halo(t) +
    shape("M109 360H531L585 388H55Z", "#207875") +
    line("M65 385H575", "#a7ead1", 3) +
    grp(human, `translate(320 211) scale(${z})`) +
    tag(
      X,
      Y,
      notes[q < 0.24 ? 0 : q < 0.79 ? 1 : 2],
      direction,
      t,
      "#ffe1a1",
      Math.max(52, Math.min(!yoga && [2, 4, 6, 7].includes(k) ? 126 : 278, Y - 57)),
    ) +
    (yoga && [4, 5].includes(k) ? txt(320, 420, side ? "SECOND SIDE" : "FIRST SIDE", 17, "#ffedbd") : "")
  );
}

/* ------------------------------------------------------------------ */
/* Reclined figure, clock, mala, offerings, sample cards, room         */
/* ------------------------------------------------------------------ */

function reclined(t: number, point: number | null) {
  const dots = [[256, 247], [238, 174], [422, 197], [255, 133], [236, 155], [456, 168], [308, 190], [156, 185]],
    [x, y] = dots[point ?? 0];
  const a =
    halo(t) +
    box(67, 224, 506, 32, 16, "#128b91") +
    box(88, 203, 112, 24, 12, "#69d0b5") +
    line("M224 189L320 193L410 199L506 200", "#1d7587", 42) +
    line("M347 201L426 205L538 208", "#39bfaf", 32) +
    line("M510 208L542 197", "#f8b985", 15) +
    line("M189 187L213 185L317 190", "#f99e34", 61) +
    circle(152, 186, 36, "url(#hair)") +
    circle(163, 184, 28, "url(#skin)") +
    line("M153 172q4 5 9 0", "#672e2e", 2.7) +
    line("M215 181Q224 217 255 232L290 231", "#ffc48d", 18) +
    line("M210 167Q231 129 272 135", "#df945b", 17);
  return point == null
    ? a
    : a +
        tag(
          x,
          y,
          ["Right palm", "Right arm", "Right leg", "Left palm", "Left arm", "Left leg", "Back", "Forehead"][point],
          x < 320 ? 0 : 1,
          t,
          "#fff0b7",
          point === 0 ? 301 : 88,
        );
}

// The prototype styled the dial's text with CSS classes; here the text
// attributes are inline so the SVG is self-contained.
const DIAL_TEXT = 'fill="#fff8e9" stroke="none" text-anchor="middle" font-family="DM Sans, DejaVu Sans, sans-serif"';
function dial(hourRotate: number, minuteRotate: number, stamp: string, ampm: string) {
  const ticks = each(
    60,
    (i) =>
      '<path transform="rotate(' + i * 6 + ')" stroke-width="' + (i % 5 ? 0.85 : 2.3) + '" opacity="' + (i % 5 ? 0.5 : 1) +
      '" d="M0 -113V-' + (i % 5 ? 109 : 104) + '"/>',
  );
  const digits = each(
    12,
    (i) =>
      '<text x="' + 92 * Math.sin((i * Math.PI) / 6) + '" y="' + (-92 * Math.cos((i * Math.PI) / 6) + 5) + '" ' + DIAL_TEXT +
      ' font-size="15">' + (i || 12) + "</text>",
  );
  return (
    '<circle r="117" fill="#102c36" fill-opacity=".68" stroke-opacity=".6"/>' +
    ticks +
    digits +
    '<g><path d="M-29 -28h58M-18 -23h36M-11 -18h22M-15 -28a15 15 0 0 1 30 0M0 -56v7M-19 -47l5 5M19 -47l-5 5M-27 -37l5 2M27 -37l-5 2" stroke-width="2"/></g>' +
    `<path transform="rotate(${hourRotate})" stroke="#ffbb67" stroke-width="5.3" d="M0 6V-55"/>` +
    `<path transform="rotate(${minuteRotate})" stroke="#fff6dc" stroke-width="3.5" d="M0 9V-75"/>` +
    '<circle r="5" fill="#ffb354"/><circle r="2" fill="#3c3a31" stroke="none"/>' +
    `<text x="-8" y="42" ${DIAL_TEXT} font-size="20" font-weight="700">${esc(stamp)}</text>` +
    `<text x="-8" y="56" ${DIAL_TEXT} font-size="11" font-weight="700" letter-spacing="1.6">${ampm}</text>`
  );
}

function clockDemo(t: number, wakeTime = "05:00") {
  const [hour, min] = (/^\d{1,2}:\d{2}$/.test(wakeTime) ? wakeTime : "05:00").split(":").map(Number);
  const v = ease(t / 3);
  const stamp = (hour % 12 || 12) + ":" + String(min).padStart(2, "0");
  const s = dial((hour % 12) * 30 + min * 0.5 - 8 + 8 * v, min * 6 - 96 + 96 * v, stamp, hour >= 12 ? "PM" : "AM");
  return (
    halo(t) +
    grp(
      `<g fill="none" stroke="#ffe097" color="#ffe097" text-anchor="middle" stroke-linecap="round" stroke-linejoin="round">${s}</g>`,
      "translate(320 204) scale(1.51)",
    ) +
    txt(320, 421, "Your own wake time works too", 19)
  );
}

function mala(t: number, q: number) {
  const v = q * 4,
    n = Math.floor(v),
    f = v - n;
  return (
    halo(t) +
    each(27, (i) =>
      grp(
        circle(0, -148, 13, i < n ? "#bbffdd" : i === n ? "#ffc45d" : "#b45538", 'stroke="#ffd58c" stroke-width="2"'),
        "translate(320 202) rotate(" + (i * 360) / 27 + ")",
      ),
    ) +
    grp(dotAt(0, -148, t), "translate(320 202) rotate(" + (n * 360) / 27 + ")") +
    txt(320, 178, "Om", 34) +
    txt(320, 220, "Example · " + n + " / 27", 20) +
    grp(box(209, 255, 222, 46, 23, "#ffcc70") + txt(320, 284, "Count repetition", 18, "#082d39"), "translate(0 " + 5 * ease((f - 0.68) / 0.23) + ")") +
    grp(
      line("M0 14V-8M0 5l17 6 2 18m-19-2-11-13", "#173144", 12) + line("M0 14V-8M0 5l17 6 2 18m-19-2-11-13", "#ffd098", 8),
      `translate(345 ${341 - 39 * Math.sin((f * Math.PI) / 2)})`,
    )
  );
}

function offering(i: number, t: number, q: number) {
  const y = 50 * (1 - ease(q * 1.7)),
    flame = shape("M0-78C-10-46-40-23 0 0C35-17 10-47 0-78", "#ff9141") + shape("M0-46Q-18-12 0-5Q12-16 0-46", "#fff4b0");
  const object = [
    each(10, (j) => grp(shape("M0 0Q-48-51 0-92Q48-51 0 0", "#ffd674"), "rotate(" + 36 * j + ")", 0.55)) + circle(0, 0, 38, "#fff3ce"),
    box(-87, -50, 174, 70, 29, "#db484c") + line("M-80-14H80", "#ffc26f", 6),
    shape("M-44-90Q-33-61-59-37Q-84 13 0 14Q84 13 59-37Q33-61 44-90Z", "#e9a335") + box(-46, -95, 92, 12, 6, "#89e5da"),
    each(8, (j) => grp(shape("M0 0Q-49-41 0-89Q49-41 0 0", j % 2 ? "#fd738b" : "#ffb0b5"), "rotate(" + j * 45 + ")")) + circle(0, 0, 25, "#ffd14c"),
    line("M-11 14L16-91", "#ffb570", 7) + line(`M16-91Q${38 * Math.sin(t)}-124 9-151T22-204`, "#ffeace", 5),
    shape("M-90-5Q0 116 90-5Z", "#f28b37") + line("M-84-5H84", "#ffda86", 7) + grp(flame, "scale(1 " + (1 + Math.sin(t * 4) * 0.06) + ")"),
    circle(-34, -25, 41, "#ffc154") + circle(29, -25, 38, "#fc7259") + shape("M0-58Q6-110 51-96Q39-63 0-58", "#79dd9e"),
  ][i] ?? "";
  return (
    halo(t) +
    box(148, 281, 344, 22, 10, "#ffbe6d") +
    box(164, 303, 312, 35, 7, "#9d3951") +
    grp(object, `translate(320 ${(i === 4 ? 265 : i === 5 ? 231 : i === 1 || i === 2 || i === 6 ? 263 : 188) + y})`, ease(0.25 + q * 3))
  );
}

interface ProtoStep {
  name: string;
  art: string;
  cue: string;
  prompt?: string;
}
interface ProtoPractice {
  id: string;
  kind: string;
  steps: ProtoStep[];
}

const EXAMPLE_ENTRIES: Record<string, string[]> = {
  gratitude: ["A quiet walk", "My sister listened after work.", "Sunlight warmed the kitchen.", "Clean water from the tap.", "Thank you for listening."],
  reset: [
    "I have to finish everything.",
    "I feel rushed.",
    "I notice the thought that I am late.",
    "I can finish one thing at a time.",
    "I will choose one task now.",
    "I can begin with one task.",
  ],
  manifest: ["I want to listen carefully.", "I put my phone away at lunch.", "I will ask one question first.", "I will make time to listen."],
  morning: ["", "", "", "", "A friend made me tea.", "At lunch I will put my phone down."],
  nidra: ["", "I will bring patience to today."],
  reflect: ["I noticed my shoulders soften."],
};

function cardExample(p: ProtoPractice, i: number, t: number, q: number) {
  const step = p.steps[i],
    isQuiz = p.kind === "quiz",
    list = p.kind === "list",
    log = p.kind === "window";
  const example = EXAMPLE_ENTRIES[p.id]?.[i] || step.name;
  const opts = isQuiz
    ? (step.prompt ?? "").split("/")
    : log
      ? ["Start   ·   Mon   8 PM", "End    ·   Tue    8 AM", "Review   ·   12 hours"]
      : list
        ? [step.name, "Skip this step"]
        : null;
  let a =
    halo(t) +
    box(72, 46, 496, 331, 26, "#fff5dd") +
    txt(108, 94, isQuiz ? "SAMPLE ANSWER" : list ? "SAMPLE CHECKLIST" : log ? "EXAMPLE LOG" : "EXAMPLE NOTE", 17, "#ae5128", "start") +
    txt(108, 142, isQuiz ? step.cue : step.name, 21, "#132f39", "start");
  if (opts) {
    const active = log ? Math.min(2, Math.floor(q * 3)) : list && [3, 5, 6].includes(i) ? 1 : isQuiz ? i % 3 : 0;
    a += opts
      .map(
        (v, j) =>
          box(103, 166 + 60 * j, 432, 49, 14, j === active && q > 0.23 ? "#96e7c7" : "#ece3d1") +
          txt(120, 197 + 60 * j, v, 19, "#14333c", "start") +
          circle(507, 191 + 60 * j, 10, j === active && q > 0.23 ? "#086356" : "none", 'stroke="#00766a" stroke-width="2"'),
      )
      .join("");
    return a + dotAt(506, 190 + 60 * active + 41 * (1 - ease(q * 4)), t, "#ea6e30");
  }
  const chars = example.slice(0, Math.ceil(example.length * ease(q * 1.42)));
  const words = chars.split(" "),
    rows = [""];
  for (const w of words)
    if (rows[rows.length - 1].length + w.length < 31) rows[rows.length - 1] += w + " ";
    else rows.push(w + " ");
  return (
    a +
    each(3, (j) => line(`M109 ${228 + j * 47}H530`, "#ccbda6", 1.5)) +
    rows.map((w, j) => txt(110, 216 + 47 * j, w.trimEnd() + (j === rows.length - 1 ? "│" : ""), 22, "#0c635b", "start", 400)).join("")
  );
}

// Short bedtime and visualization scenes model actions in a quiet room.
function roomExample(q: number, t: number, daytime = false) {
  const dim = daytime ? 0 : ease(q * 2.4),
    down = ease((q - 0.25) * 2.6);
  const wall = box(65, 37, 510, 319, 25, daytime ? "#fdc777" : "#4b507e") + grp(box(65, 37, 510, 319, 25, "#172741"), "", dim * 0.8);
  const win =
    box(115, 68, 185, 159, 10, daytime ? "#70cbd3" : "#143860") +
    circle(238, 121, 29, daytime ? "#ffed9a" : "#fff2ce") +
    (daytime ? "" : circle(251, 113, 27, "#143860")) +
    shape("M115 208L178 151L211 187L265 168L300 193V225H115Z", "#247074") +
    line("M207 68V229M115 160H300", "#d5a372", 6);
  const light = grp(circle(460, 171, 119, "url(#light)") + circle(460, 174, 25, "#ffe89c"), "", 1 - dim);
  const lamp = line("M460 162V275M423 275H495", "#e1a875", 9) + shape("M423 116H492L521 189H394Z", daytime ? "#da6442" : "#dc995b") + light;
  const table = box(59, 279, 521, 25, 9, "#c07950") + box(80, 304, 480, 49, 5, "#814434");
  const phone = grp(
    box(-29, -53, 58, 106, 9, "#06253f", 'stroke="#ffcf8c" stroke-width="3"') +
      grp(box(-23, -44, 46, 78, 7, "#46d2c6") + line("M-14-23H14M-14-11H7", "#fff", 4), "", 1 - down),
    `translate(${345 - down * 22} ${217 + 28 * down}) rotate(${90 * down})`,
  );
  const cup = box(155, 219, 62, 56, 10, "#fff7cd") + line("M218 231q32 16 0 30", "#fff7cd", 8) + line(`M186 207q${Math.sin(t * 2) * 14} -11 -1-24`, "#fff4dd", 3);
  return (
    halo(t) + wall + win + lamp + table + cup + phone +
    (q < 0.35
      ? tag(daytime ? 178 : 459, daytime ? 242 : 182, daytime ? "Lunch break" : "Dim the lamp", daytime ? 1 : 0, t, "#ffdc81", 133)
      : tag(326, 243, daytime ? "Phone away" : "Screen off", 1, t, "#aefee6", 203)) +
    txt(320, 411, daytime ? "Imagine one small action" : "Make a little room for quiet", 20)
  );
}

/* ------------------------------------------------------------------ */
/* Breathing rhythm                                                    */
/* ------------------------------------------------------------------ */

/** [label, inhale, hold, exhale, rest] in seconds. */
export const BREATH_RHYTHMS: [string, number, number, number, number][] = [
  ["Gentle calm", 4, 0, 6, 0],
  ["Even flow", 5, 0, 5, 0],
  ["Gentle pause", 4, 2, 6, 0],
  ["Balanced focus", 4, 2, 4, 2],
  ["Box breathing", 4, 4, 4, 4],
];

function breathAt(at: number, beat: number, noHold?: boolean) {
  const r = BREATH_RHYTHMS[beat] ?? BREATH_RHYTHMS[0];
  let arr = r.slice(1) as number[];
  if (noHold) arr = [arr[0], 0, arr[2], 0];
  const per = arr.reduce((a, b) => a + b, 0);
  let within = at % per,
    i = 0;
  while (i < 3 && within >= arr[i]) {
    within -= arr[i];
    i++;
  }
  const progress = within / arr[i];
  const scale = i === 0 ? progress : i === 1 ? 1 : i === 2 ? 1 - progress : 0;
  return {
    title: ["Breathe in", "Hold gently", "Breathe out", "Rest"][i],
    number: Math.ceil(arr[i] - within),
    index: i,
    size: 0.61 + (0.39 * (1 - Math.cos(Math.PI * scale))) / 2,
    total: per,
  };
}

const AWARENESS_SCAN = [
  "Listen to the sounds around you.",
  "Feel the ground supporting your feet.",
  "Notice how your hands are resting.",
  "Let your shoulders soften.",
  "Notice your natural breath.",
  "Open your attention to the whole room.",
];
const NIDRA_SCAN = [
  "Notice the fingers and palm of your right hand.",
  "Bring your awareness to the right arm and shoulder.",
  "Feel the right hip, knee and foot.",
  "Notice the palm of the left hand.",
  "Bring your awareness to the left arm and shoulder.",
  "Feel your left hip, knee and foot.",
  "Notice your back resting on the ground.",
  "Let your face and forehead soften.",
];

/* ------------------------------------------------------------------ */
/* Lesson choice and frame                                             */
/* ------------------------------------------------------------------ */

interface SceneOpts {
  /** Breathing rhythm index into BREATH_RHYTHMS. */
  beat?: number;
  noHold?: boolean;
  /** Draw the still key frame (reduced motion). */
  still?: boolean;
  /** "HH:MM" for the wake-up clock. */
  wakeTime?: string;
  /** Prefix for SVG ids so figures on one page don't clash. */
  prefix?: string;
}

function lesson(p: ProtoPractice, i: number, s: SceneOpts = {}) {
  const a = p.steps[i],
    id = p.id;
  const scene = (kind: string, length = 12, why = "") => ({ kind, length, why });
  if (a.art === "move" || a.art === "pose") {
    const yoga = a.art === "pose",
      index = yoga ? i : (i / 2) % 8;
    return scene(a.art, yoga ? ([4, 5].includes(i) ? 22 : 12) : [7, 8, 8, 10, 10, 7, 8, 12][index], (yoga ? poseHelp : moveHelp)[index][3]);
  }
  if (a.art === "breath") return scene("breath", breathAt(0, s.beat || 0, s.noHold).total * 2, "Follow a comfortable rhythm. You can always stop and breathe normally.");
  if (a.art === "beads") return scene("beads", 12, "The tap comes after the whole phrase. The example counter resets as it loops.");
  if (id === "puja") return scene(i === 7 ? "bow" : "offering", 9, "Imagine the offering. You do not need to gather any objects.");
  if (id === "morning" && !i) return scene("clock", 12, "5 AM is an example. A time that fits your sleep and schedule is fine.");
  if ((id === "morning" && i === 1) || (id === "dinacharya" && i === 1)) return scene("sip", 8, "Take a comfortable sip if you wish. You may skip this step.");
  if ((id === "meditation" && a.art === "waves") || (id === "breathing" && i === 2))
    return scene("air", 21, "Watch one example. Follow your own breath without counting or holding.");
  if (id === "nidra" && i === 2) return scene("scan", 32, "Let your attention travel with the light. Keep the body still and supported.");
  if (id === "nidra" && i === 3) return scene("belly", 12);
  if ((id === "sleep" && i === 0) || (id === "manifest" && i === 1) || (id === "morning" && i === 5)) return scene("room", 11);
  if ((id === "sleep" && [2, 3, 4, 5].includes(i)) || (id === "nidra" && [0, 4, 5].includes(i))) return scene("rest", 14);
  if (["quiz", "window", "list", "write"].includes(p.kind) || (id === "morning" && [4, 5].includes(i)) || (id === "nidra" && i === 1))
    return scene(
      "example",
      9,
      p.kind === "window"
        ? "Sample past times only. This is an optional log."
        : p.kind === "quiz"
          ? "The highlighted answer is just an example. Choose your own."
          : p.kind === "list"
            ? "Only mark a step you actually did. Optional steps can be skipped."
            : "The words are an example. Use your own words or reflect silently.",
    );
  if (id === "morning" && i === 3) return scene("awareness", 24);
  if (/return|come back/i.test(a.name)) return scene("return", 10);
  if (/sound|quiet|silence|listen|open awareness/i.test(a.cue + " " + a.name)) return scene("listen", 13);
  if (/heart|stars/.test(a.art) || a.name === "Body awareness") return scene("focus", 12);
  if (a.name === "Seal") return scene("bow", 10);
  return scene("posture", 12);
}

function teach(p: ProtoPractice, i: number, at: number, opts: SceneOpts = {}) {
  const id = p.id,
    t = p.steps[i],
    { length, kind, why } = lesson(p, i, opts);
  const local = at % length,
    q = local / length,
    u = opts.still ? 0.52 : q,
    tm = opts.still ? length * 0.52 : local;
  let title = t.name,
    cue = t.cue,
    art = "",
    phase = 0,
    full = ease(1 - Math.abs((2 * (tm % 9)) / 9 - 1)),
    side = 0;
  const choose = (arr: string[][], j: number) => {
    phase = j;
    [title, cue] = arr[j];
  };
  if (kind === "air") {
    const cuts = [0, 5, 9, 14, 21];
    choose(
      [
        ["Settle into your seat", "Sit on a cushion or chair. Let your shoulders drop and rest your hands on your thighs."],
        ["Notice the breath in", "Feel the air enter at your nose. Notice if your lower ribs move a little."],
        ["Notice the breath out", "Feel the air leave. Let the ribs settle without pushing the breath out."],
        ["When your mind wanders", "Notice the thought, let it pass, and return to the next breath you can feel."],
      ],
      local < 5 ? 0 : local < 9 ? 1 : local < 14 ? 2 : 3,
    );
    const f = (local - cuts[phase]) / (cuts[phase + 1] - cuts[phase]);
    full = opts.still ? 0.5 : phase === 0 ? 0.2 * (1 - ease(f)) : phase === 1 ? ease(f) : phase === 2 ? 1 - ease(f) : 0.64 * ease(1 - Math.abs(f * 2 - 1));
    art = seatedDemo(kind, tm, opts.still ? 0.5 : f, phase, 0, full);
  } else if (kind === "breath") {
    const b = breathAt(local, opts.beat || 0, opts.noHold);
    phase = b.index;
    title = b.title + " · " + b.number;
    cue = [
      "Let the air come in gently. Keep your shoulders relaxed.",
      "Pause only if comfortable. You can return to natural breathing.",
      "Let your ribs soften as the air leaves.",
      "Rest briefly or breathe naturally.",
    ][phase];
    art = seatedDemo(kind, tm, u, [1, 4, 2, 4][phase], 0, opts.still ? 0.5 : (b.size - 0.61) / 0.39);
  } else if (kind === "pose" || kind === "move") {
    const yoga = kind === "pose",
      n = yoga ? i : (i / 2) % 8,
      notes = (yoga ? poseHelp : moveHelp)[n];
    const repeat = yoga ? ([4, 5].includes(i) ? 2 : 1) : n === 4 || n === 7 ? 1 : 2;
    side = Math.floor(q * repeat) % 2;
    const f = (q * repeat) % 1;
    phase = f < 0.24 ? 0 : f < 0.79 ? 1 : 2;
    art = jointDemo(kind, i, tm, opts.still ? 0.5 : f, side, opts.still);
    title = notes[phase] + (yoga && repeat === 2 ? (side ? " · Left side" : " · Right side") : "");
    cue =
      side && yoga && repeat === 2
        ? i === 4
          ? "Turn the left foot out. Let the left knee bend in line with your toes. Reach through both hands."
          : "Keep the right foot grounded. Rest your left toes on the floor or place your foot against the calf."
        : t.cue.split(" · ").at(-1) ?? t.cue;
  } else if (kind === "clock") {
    phase = Math.min(2, Math.floor(q * 3));
    title = ["Wake gently", "Sit up comfortably", "Begin with a breath"][phase];
    cue = [
      "Use the first light or your usual wake time as a cue to pause.",
      "Sit on a chair or cushion. Let your hands rest and look softly ahead.",
      "Notice a natural breath. Say quietly, “I am awake and present.”",
    ][phase];
    art = phase === 0 ? clockDemo(tm, opts.wakeTime) : seatedDemo(phase === 1 ? "posture" : "air", tm - 4, u, phase === 1 ? 0 : 1, 0, full);
  } else if (kind === "scan" || kind === "rest" || kind === "belly") {
    phase = kind === "scan" ? Math.min(7, Math.floor(q * 8)) : Math.min(2, Math.floor(q * 3));
    if (kind === "scan") cue = NIDRA_SCAN[phase];
    art = reclined(tm, kind === "scan" ? phase : [7, 6, 0][phase]);
    if (kind !== "scan") {
      const restTags: [number, number, string, number][] = [
        [156, 185, "Soften face", 0],
        [307, 196, "Feel support", 1],
        [267, 229, "Relax hands", 0],
      ];
      const [rx, ry, rl, rs] = restTags[phase];
      art =
        reclined(tm, null) +
        (kind === "belly" ? tag(314, 162 - 10 * full, "Feel movement", 1, tm, "#ffe399", 81) : tag(rx, ry, rl, rs, tm, "#ffdb91", phase === 2 ? 319 : 89));
    }
  } else if (kind === "room") {
    art = roomExample(u, tm, id !== "sleep");
    if (id !== "sleep") cue = "Imagine a specific moment, such as putting your phone away at lunch. Now picture your own action.";
    title = id === "sleep" ? (q < 0.35 ? "Dim the light" : "Set your screen aside") : "Picture one action";
  } else if (kind === "offering") art = offering(i, tm, u);
  else if (kind === "beads") art = mala(tm, u);
  else if (kind === "example") art = cardExample(p, i, tm, u);
  else if (kind === "awareness") {
    phase = Math.min(5, Math.floor(q * 6));
    cue = AWARENESS_SCAN[phase];
    if ([0, 5].includes(phase)) art = seatedDemo("listen", tm, u, 0, 0, full);
    else {
      const awareTags: [number, number, string, number][] = [
        [0, 0, "", 0],
        [377, 360, "Feel your feet", 1],
        [186, 297, "Feel your hands", 0],
        [258, 172, "Soften here", 0],
        [320, 104, "Feel the air", 1],
      ];
      const [ax, ay, al, as] = awareTags[phase];
      art = halo(tm) + seated(tm, full) + tag(ax, ay, al, as, tm, "#bbffed", phase === 1 ? 252 : 125);
    }
  } else {
    art = seatedDemo(kind, tm, u, 0, 0, full);
    if (kind === "sip") title = q < 0.35 ? "Lift the glass" : q < 0.66 ? "Take a small sip" : "Lower the glass";
    if (kind === "focus" && t.name === "Body awareness") {
      phase = Math.min(2, Math.floor(q * 3));
      cue = ["Let your shoulders soften.", "Release your jaw.", "Feel your abdomen move with your own breath."][phase];
      const focusTags: [number, number, string, number][] = [
        [262, 169, "Shoulders", 0],
        [340, 117, "Jaw", 1],
        [320, 251, "Abdomen", 0],
      ];
      const [fx, fy, fl, fs] = focusTags[phase];
      art = halo(tm) + seated(tm, full) + tag(fx, fy, fl, fs, tm);
    }
  }
  const pref = opts.prefix || "lesson-";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 440" width="100%" overflow="visible" role="img" aria-label="${esc(
    title + ". " + cue,
  )}">${definitions(pref)}${art.replaceAll("url(#", "url(#" + pref)}</svg>`;
  return { svg, title, cue, phase, kind, why, length, q, side };
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

export interface RenderDemoOptions extends Omit<SceneOpts, "prefix"> {
  /** Unique per figure instance; sanitized into an SVG id prefix. */
  idPrefix?: string;
}

export interface DemoFrame {
  /** Self-contained SVG markup, viewBox 0 0 640 440. */
  svg: string;
  /** Seconds one pass of the step's demonstration lasts (it loops). */
  duration: number;
  /** Live title, e.g. "Bend front knee · Right side" or "Breathe in · 3". */
  label: string;
  /** Live written cue for the current moment. */
  cue: string;
  /** Progress through one pass, 0–1. */
  progress: number;
  /** Scene kind: pose, move, breath, air, clock, scan, example… */
  kind: string;
  /** Scene-specific guidance, e.g. the easier option for a pose. */
  note: string;
  /** Yoga Warrior II / Tree and movement: "first" or "second" side. */
  side?: "first" | "second";
}

const CIRCUIT_REST = { art: "waves", cue: "Recover at your own pace." };

/** The prototype practice object and step index for one of our lessons. */
function protoFor(les: DemoLesson, step: number): { p: ProtoPractice; i: number } {
  if (les.protoId === "movement") {
    // The scene logic indexes movement by the prototype's interleaved
    // exercise/recovery list: exercise n sits at index 2n.
    const steps = les.steps.flatMap((s) => [
      { name: s.name, art: s.art, cue: s.cue },
      { name: "Recovery", ...CIRCUIT_REST },
    ]);
    return { p: { id: "movement", kind: les.kind, steps }, i: step * 2 };
  }
  return { p: { id: les.protoId, kind: les.kind, steps: les.steps }, i: step };
}

/** Seconds one pass of a step lasts, without drawing it. */
export function demoDuration(token: string, step: number, opts: RenderDemoOptions = {}): number {
  const les = demoLesson(token);
  if (!les || !les.steps[step]) return 0;
  const { p, i } = protoFor(les, step);
  return lesson(p, i, opts).length;
}

/**
 * Draw a step of a practice's demonstration at `seconds` of elapsed time
 * (wraps at the step's duration). Returns null for an unknown token or step.
 */
export function renderDemo(token: string, stepIndex: number, seconds: number, opts: RenderDemoOptions = {}): DemoFrame | null {
  const les = demoLesson(token);
  if (!les || !les.steps[stepIndex]) return null;
  const { p, i } = protoFor(les, stepIndex);
  const prefix = (opts.idPrefix ?? "demo").replace(/[^a-zA-Z0-9_-]/g, "") + "-";
  const f = teach(p, i, Math.max(0, seconds), { ...opts, prefix });
  const twoSided = f.kind === "move" || (f.kind === "pose" && [4, 5].includes(i));
  return {
    svg: f.svg,
    duration: f.length,
    label: f.title,
    cue: f.cue,
    progress: f.q,
    kind: f.kind,
    note: f.why,
    side: twoSided ? (f.side ? "second" : "first") : undefined,
  };
}
