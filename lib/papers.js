// Draws the keepsakes, the same as the Glitter Witch app draws them (ui/Papers.kt), and makes the PDF in the customer's own browser.
import { properly } from "./names.js"; import { lines as marked } from "./marks.js";
import { overhead, around12, placeNames, rightAscension, declination, longDate, clock, moment } from "./sky.js";
const GOLD = "#E6B357", PALE = "#FADEA8", BRASS = "#D9A441", WHITE = "#FFFFFF";
const fade = (hex, much) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(",")},${much})`;
const HAND = '700 1px "GW Hand"', SERIF = '400 1px "GW Serif"', BOLD = '700 1px "GW Serif"', ITALIC = 'italic 400 1px "GW Serif"', MONO = '700 1px "GW Mono"';
const FACES = [["GW Hand", "DancingScript-Regular", { weight: "400 700" }], ["GW Serif", "NotoSerif-Regular", { weight: "400" }], ["GW Serif", "NotoSerif-Bold", { weight: "700" }], ["GW Serif", "NotoSerif-Italic", { weight: "400", style: "italic" }], ["GW Mono", "DroidSansMono", {}]];
export const A4 = [595.2756, 841.8898];

let ready; const pictures = {};
/** Lettering, artwork and stars, fetched once. */
export function prepare() {
  return ready ||= (async () => {
    await Promise.all(FACES.map(async ([name, file, how]) => document.fonts.add(await new FontFace(name, `url(assets/fonts/${file}.ttf)`, how).load())));
    await Promise.all(["poster_art", "star_art"].map((n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(pictures[n] = i); i.onerror = () => no(new Error("The artwork could not be opened.")); i.src = `assets/art/${n}.jpg`; })));
    const answer = await fetch("assets/data/stars.json"); if (!answer.ok) throw new Error("The stars could not be opened."); return answer.json();
  })().catch((e) => { ready = null; throw e; });
}

/* ---------- writing ---------- */
const ink = (size, color, face, apart = 0, shade = false) => ({ size, color, face, apart, shade });
const put_ = (g, ink) => { g.font = ink.face.replace("1px", ink.size + "px"); };
function wide(g, text, ink) { put_(g, ink); return g.measureText(text).width + ink.apart * [...text].length; }
function breakUp(g, text, ink, width) {
  const lines = [];
  for (const part of text.split("\n")) { let line = ""; for (const word of part.split(/\s+/)) { const more = line ? line + " " + word : word; if (line && wide(g, more, ink) > width) { lines.push(line); line = word; } else line = more; } lines.push(line); }
  return lines;
}
/** Words made to fit: the writing gets smaller, never cut off. */
function fit(g, text, ink, width, most, align = "center") {
  ink = { ...ink }; const least = ink.size * .35; let lines = breakUp(g, text, ink, width);
  while (ink.size > least && (lines.length > most || lines.some((l) => wide(g, l, ink) > width))) { ink.size *= .96; ink.apart *= .96; lines = breakUp(g, text, ink, width); }
  put_(g, ink); const m = g.measureText("Ég"), up = m.fontBoundingBoxAscent, line = up + m.fontBoundingBoxDescent;
  return { ink, lines, width, align, up, line, height: line * lines.length, widest: Math.max(...lines.map((l) => wide(g, l, ink))) };
}
/** Evens the lines out, so no word is left alone on the last one. */
function even(g, laid, text) { if (laid.lines.length < 2) return laid; let w = laid.width, best = laid; while ((w *= .97) > laid.width * .4) { const lines = breakUp(g, text, laid.ink, w); if (lines.length > laid.lines.length || lines.some((l) => wide(g, l, laid.ink) > w)) break; best = { ...laid, lines, widest: Math.max(...lines.map((l) => wide(g, l, laid.ink))) }; } return best; }
function put(g, laid, left, top) {
  const { ink, lines, width, align, up, line } = laid; g.save(); put_(g, ink); g.fillStyle = ink.color; g.textBaseline = "alphabetic"; g.textAlign = "left";
  if (ink.shade) { const s = Math.abs(g.getTransform().a); g.shadowColor = "rgba(0,0,0,.88)"; g.shadowBlur = ink.size * .2 * s; g.shadowOffsetY = ink.size * .03 * s; }
  lines.forEach((text, i) => { let x = left + (align === "center" ? (width - wide(g, text, ink)) / 2 : 0); const y = top + up + line * i; if (!ink.apart) g.fillText(text, x, y); else for (const c of text) { g.fillText(c, x, y); x += g.measureText(c).width + ink.apart; } });
  g.restore();
}
/** Words with their middle at a point. */
function words(g, text, x, y, width, ink, most = 1, align) { const laid = fit(g, text, ink, width, most, align); put(g, laid, x - width / 2, y - laid.height / 2); }

/* ---------- shapes ---------- */
function star(g, x, y, r, color, points = 5, inner = .42) { g.beginPath(); for (let i = 0; i < points * 2; i++) { const q = i % 2 ? r * inner : r, a = Math.PI * i / points - Math.PI / 2; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = color; g.fill(); }
const dot = (g, x, y, r, color) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = color; g.fill(); };
const hoop = (g, x, y, r, color, thick) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = color; g.lineWidth = thick; g.stroke(); };
const line = (g, a, y, b, color, thick) => { g.beginPath(); g.moveTo(a, y); g.lineTo(b, y); g.strokeStyle = color; g.lineWidth = thick; g.stroke(); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function picture(g, art, w, h) { const s = Math.max(w / art.width, h / art.height), cw = w / s, ch = h / s; g.drawImage(art, (art.width - cw) / 2, (art.height - ch) / 2, cw, ch, 0, 0, w, h); }
function calm(g, x, y, across, down) { g.save(); g.translate(x, y); g.scale(1, down / across); const f = g.createRadialGradient(0, 0, 0, 0, 0, across); f.addColorStop(0, "rgba(5,1,9,.85)"); f.addColorStop(.62, "rgba(5,1,9,.8)"); f.addColorStop(1, "rgba(5,1,9,0)"); dot(g, 0, 0, across, f); g.restore(); }
function within(g, x, y, r, draw) { g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); draw(); g.restore(); }

/** One thing under another down the middle of a page. */
function column(g, middle, room) {
  const parts = [];
  return {
    words(text, ink, side = 48, most = 1) { const laid = even(g, fit(g, text, ink, room - side * 2, most), text); parts.push([laid.height, (y) => put(g, laid, middle - laid.width / 2, y)]); },
    head(text) { this.words(text, ink(8.5, BRASS, BOLD, 1.5)); },
    rule(side, much, mark) { parts.push([mark ? 9 : 5, (y) => { const at = y + (mark ? 4.5 : 2.5), a = middle - room / 2 + side, b = middle + room / 2 - side, c = fade(BRASS, much); if (mark) { line(g, a, at, middle - 14, c, 1); line(g, middle + 14, at, b, c, 1); star(g, middle, at, 4, BRASS); } else line(g, a, at, b, c, 1); }]); },
    facts(list, side) { const each = (room - side * 2) / list.length, made = list.map(([n, v]) => [fit(g, n, ink(7, fade(WHITE, .66), BOLD, .8), each - 8, 1), fit(g, v, ink(11.5, WHITE, BOLD), each - 8, 2)]); parts.push([Math.max(...made.map(([n, v]) => n.height + 3 + v.height)), (y) => made.forEach(([n, v], i) => { const x = middle - room / 2 + side + each * i + 4; put(g, n, x, y); put(g, v, x, y + n.height + 3); })]); },
    lay(top, bottom) {
      const tall = parts.reduce((s, p) => s + p[0], 0), n = parts.length - 1, gap = Math.min((bottom - top - tall) / Math.max(n, 1), 17), scale = gap < 3 ? (bottom - top) / (tall + 3 * n) : 1, space = Math.max(gap, 3);
      g.save(); g.translate(middle, top); g.scale(scale, scale); g.translate(-middle, -top);
      let y = top + (scale === 1 ? (bottom - top - tall - space * n) / 2 : 0); parts.forEach(([h, draw]) => { draw(y); y += h + space; }); g.restore();
    },
  };
}

/* ---------- the papers ---------- */
const tidy = (t) => (t || "").trim().replace(/\s+/g, " ");
const file = (name, otherwise) => tidy(name).replace(/[^\p{L}\p{N} _-]/gu, "").trim().replace(/[ -]+/g, "-") || otherwise;
const names = (m) => [m.person_one, m.person_two].map(tidy).filter(Boolean).join(" & ");
const when = (m) => `${longDate(m.date)} · ${clock(m.time)}`;

function posterPaper(m, sky) {
  const w = 1000, h = 1000 * 297 / 210;
  return { title: "Night sky poster", file: `${file(m.title, "Night-Sky")}-Poster`, size: [w, h], draw(g) {
    picture(g, pictures.poster_art, w, h);
    const x = w * .4979, y0 = w * .6586, r = w * .2914, unit = w / 1400;
    within(g, x, y0, r, () => sky.slice(0, 1800).forEach((s) => { const a = x - s.x * r, b = y0 + s.y * r, size = clamp(s.size * .95, .7, 4.8) * unit; if (s.magnitude < 1.7) dot(g, a, b, size * 3.1, fade(PALE, .09)); dot(g, a, b, size, fade(WHITE, clamp(.42 + (6.5 - s.magnitude) / 7.96 * .58, .28, 1))); }));
    words(g, tidy(m.title), w / 2, h * .11, w * .78, ink(w * .06, PALE, HAND, 0, true));
    const gap = h * .0065, date = fit(g, when(m), ink(w * .0205, PALE, BOLD), w * .66, 1), text = tidy(m.message), below = [];
    if (names(m)) below.push(fit(g, names(m), ink(w * .039, PALE, HAND, 0, true), w * .78, 1));
    below.push(fit(g, m.place.name, ink(w * .0175, GOLD, BOLD), w * .78, 1));
    if (text) below.push(even(g, fit(g, text, ink(w * (text.length <= 120 ? .0205 : text.length <= 175 ? .0188 : .0172), PALE, ITALIC, 0, true), w * .66, 3), text));
    const pill = date.height + h * .0096; let y = h * .805 - (pill + below.reduce((s, b) => s + b.height + gap, 0)) / 2; const half = date.widest / 2 + w * .032;
    g.beginPath(); g.roundRect(w / 2 - half, y, half * 2, pill, pill / 2); g.fillStyle = "rgba(0,0,0,.56)"; g.fill(); g.strokeStyle = fade(GOLD, .78); g.lineWidth = w * .0011; g.stroke();
    put(g, date, w / 2 - date.width / 2, y + h * .0048); y += pill + gap; below.forEach((b) => { put(g, b, w / 2 - b.width / 2, y); y += b.height + gap; });
    const top = h * .8915, c = fade(GOLD, .44); line(g, w * .418, top, w * .488, c, w * .0008); line(g, w * .512, top, w * .582, c, w * .0008); star(g, w / 2, top, w * .006, GOLD, 4, .28);
    words(g, "GLITTER WITCH", w / 2, h * .905, w * .5, ink(w * .0165, GOLD, BOLD, w * .0024)); words(g, "WRITTEN IN THE STARS", w / 2, h * .9165, w * .5, ink(w * .0084, fade(PALE, .7), SERIF, w * .0014));
  } };
}
function mapCertificate(m, sky, code) {
  const [W, H] = A4;
  return { title: "Star map certificate", file: `${file(m.title, "Night-Sky")}-Certificate`, size: A4, draw(g) {
    picture(g, pictures.star_art, W, H); calm(g, W / 2, H * .5, 250, 300); const quiet = fade(WHITE, .8), y = H * .555, r = 96;
    let c = column(g, W / 2, 470); c.words("GLITTER WITCH", ink(13, BRASS, BOLD, 3.2)); c.rule(74, .28, true); c.words("CERTIFICATE OF", ink(10, BRASS, BOLD, 2.4)); c.words("The Night Sky", ink(33, GOLD, BOLD, 0, true)); c.words("This certifies that the stars shown here stood overhead", ink(10.5, quiet, SERIF));
    c.words(tidy(m.title), ink(36, PALE, HAND, 0, true), 30, 2); if (names(m)) c.words(names(m), ink(18, WHITE, BOLD)); c.lay(H * .1, y - r - 14);
    dot(g, W / 2, y, r, "rgba(4,2,14,.92)"); within(g, W / 2, y, r, () => sky.slice(0, 1800).forEach((s) => dot(g, W / 2 - s.x * r, y + s.y * r, clamp(s.size * .3, .22, 1.3), fade(WHITE, clamp(1.05 - s.magnitude / 7.2, .34, 1))))); hoop(g, W / 2, y, r + 1, GOLD, 1.4);
    c = column(g, W / 2, 440); c.facts([["DATE", longDate(m.date)], ["TIME", clock(m.time)]], 40); c.head("PLACE"); c.words(m.place.name, ink(13, WHITE, BOLD), 40, 2); c.words(`${sky.length.toLocaleString("en-GB")} catalogue stars stood above the horizon`, ink(9.5, quiet, SERIF)); c.rule(83, .16);
    c.head("CERTIFICATE NUMBER"); c.words(code, ink(12.5, BRASS, MONO)); c.words("WRITTEN IN THE STARS", ink(12, BRASS, BOLD, 1.8)); c.words("Star positions: Bright Star Catalogue V/50 · North at the top, east on the left, as when you look up", ink(7.3, quiet, SERIF)); c.lay(y + r + 14, H * .925);
  } };
}
function starCertificate(s, chosen) {
  const [W, H] = A4;
  return { title: "Star certificate", file: `${file(s.star_name, "My-Star")}-Certificate`, size: A4, draw(g) {
    picture(g, pictures.star_art, W, H); calm(g, W / 2, H * .795, 225, 140); const quiet = fade(WHITE, .78);
    const small = fit(g, "Symbolic registration within the private Glitter Witch Star Registry. The real astronomical object retains its recognised catalogue identity. This certificate does not confer astronomical naming rights or ownership.", ink(7.3, fade(WHITE, .82), SERIF), 310, 5), foot = H * .922 - small.height;
    put(g, small, (W - 310) / 2, foot); const c = column(g, W / 2, 470);
    c.words("GLITTER WITCH", ink(13, BRASS, BOLD, 3.2)); c.words("PRIVATE STAR REGISTRY", ink(9, quiet, BOLD, 1.7)); c.rule(74, .28, true);
    c.words("CERTIFICATE OF", ink(10, BRASS, BOLD, 2.4)); c.words("Star Registration", ink(33, GOLD, BOLD, 0, true)); c.words("This certifies that the symbolic star name", ink(10.5, quiet, SERIF));
    c.words(tidy(s.star_name) || "Your Star", ink(42, PALE, HAND, 0, true), 30, 2); c.words("has been recorded in the private Glitter Witch Star Registry.", ink(10.5, quiet, SERIF)); c.rule(83, .16);
    const about = [s.date && longDate(s.date), s.place?.name].filter(Boolean).join("  ·  "), who = tidy(s.recipient), what = tidy(s.occasion);
    if (who) { c.head("REGISTERED FOR"); c.words(who, ink(19, WHITE, BOLD)); } if (what) c.words(what, ink(13, BRASS, BOLD)); if (about) c.words(about, ink(9.5, fade(WHITE, .76), SERIF)); if (who || what || about) c.rule(83, .16);
    if (tidy(s.message)) { c.head("PERSONAL DEDICATION"); c.words(`“${tidy(s.message)}”`, ink(14, fade(WHITE, .92), ITALIC), 60, 4); c.rule(83, .16); }
    c.head("THE REAL ASTRONOMICAL STAR");
    if (chosen) {
      c.facts([["CATALOGUE", `HR-${chosen.hr}`], ["DESIGNATION", chosen.name], ["MAGNITUDE", chosen.magnitude.toFixed(2)]], 46); c.facts([["RIGHT ASCENSION · J2000", rightAscension(chosen.ra)], ["DECLINATION · J2000", declination(chosen.de)]], 46);
      c.words("Bright Star Catalogue V/50 · CDS VizieR", ink(8.5, quiet, SERIF)); c.rule(83, .16); c.head("GLITTER WITCH REGISTRY ID"); c.words(chosen.code, ink(14, BRASS, MONO));
    } else c.words("A real star, bright enough to see, is chosen for you when you order. Its catalogue number, exact position and your registry number are printed here.", ink(11, quiet, ITALIC), 70, 4);
    c.words("WRITTEN IN THE STARS", ink(12, BRASS, BOLD, 1.8)); c.lay(H * .094, foot - 9);
  } };
}
function findStar(s, chosen, stars) {
  const [W, H] = A4, field = around12(stars, chosen.hr);
  return { title: "Find My Star map", file: `${file(s.star_name, "My-Star")}-Find-My-Star`, size: A4, draw(g) {
    picture(g, pictures.poster_art, W, H); calm(g, W / 2, H * .83, 225, 100);
    const x = W * .4979, y = W * .6586, r = W * .2914, ring = fade(WHITE, .1); hoop(g, x, y, r * .66, ring, .8); hoop(g, x, y, r * .33, ring, .8);
    const size = (o) => clamp(6.3 - o.magnitude * .72, 1.2, 6.3) / 2, others = field.filter((o) => !o.target && Math.hypot(o.x, o.y) <= 1); others.forEach((o) => dot(g, x + o.x * r, y + o.y * r, size(o), fade(WHITE, clamp(1.05 - o.magnitude * .085, .42, .94))));
    const name = fit(g, tidy(s.star_name), ink(14, PALE, HAND, 0, true), 150, 2), small = ink(6.5, fade(WHITE, .76), BOLD), half = Math.max(name.widest, 40) / 2 + 4;
    const near = others.filter((o) => o.magnitude <= 3.5 && Math.hypot(o.x, o.y) > .3).sort((a, b) => a.magnitude - b.magnitude).map((o) => ({ name: o.name, x: x + o.x * r, y: y + o.y * r, r: size(o), wide: wide(g, o.name, small), tall: 6.5 }));
    placeNames(others.map((o) => ({ x: x + o.x * r, y: y + o.y * r, r: size(o) })), near, [{ left: x - 33, right: x + 33, top: y - 33, bottom: y + 33 }, { left: x - half, right: x + half, top: y + 33, bottom: y + 50 + name.height }], (a, b) => Math.hypot(a - x, b - y) < r * .95, 6).forEach((n) => words(g, n.name, n.at.x, n.at.y, 90, small));
    hoop(g, x, y, 31, ring, .8); hoop(g, x, y, 19, fade(BRASS, .78), 1.4); star(g, x, y, 10, BRASS); put(g, name, x - 75, y + 35); words(g, chosen.name, x, y + 42 + name.height, 150, ink(7.5, fade(WHITE, .76), SERIF));
    let c = column(g, W / 2, 380); c.words("GLITTER WITCH", ink(12, BRASS, BOLD, 3)); c.words("FIND MY STAR", ink(11, fade(WHITE, .84), BOLD, 2.6)); c.words(tidy(s.star_name), ink(38, PALE, HAND, 0, true), 16, 2); c.lay(H * .086, H * .212);
    c = column(g, W / 2, 400); c.words("24° REAL CATALOGUE STAR FIELD · J2000", ink(8.5, BRASS, BOLD, 1.4)); c.facts([["CATALOGUE", `HR-${chosen.hr}`], ["DESIGNATION", chosen.name], ["MAGNITUDE", chosen.magnitude.toFixed(2)]], 20); c.facts([["RIGHT ASCENSION · J2000", rightAscension(chosen.ra)], ["DECLINATION · J2000", declination(chosen.de)]], 20);
    if (s.place) c.words(`SPECIAL PLACE · ${s.place.name}`, ink(9.5, fade(WHITE, .84), BOLD)); c.words(`GLITTER WITCH REGISTRY ID · ${chosen.code}`, ink(9.5, BRASS, MONO), 20);
    c.words("The gold star marks the exact Bright Star Catalogue object assigned to this registration. Surrounding points are genuine nearby catalogue stars plotted from J2000 right ascension and declination.", ink(8, fade(WHITE, .84), SERIF), 40, 4); c.words("North at the top, east on the left, as when you look up · Not a live sky view", ink(8, BRASS, BOLD), 30); c.lay(H * .724, H * .925);
  } };
}
/** Carol's reading, as many pages as it needs. See marks.js for headings, bullet points and new pages. */
function readingPapers(d, text, year) {
  const [W, H] = A4, room = 400, left = (W - room) / 2, top = 118, foot = 742, g0 = document.createElement("canvas").getContext("2d"), pages = [[]]; let y = 0; const tall = foot - top;
  const blocks = marked(text).map(({ kind, text: l }) => kind === "page" ? { page: true } : kind === "head" ? { head: true, laid: fit(g0, l, ink(17, GOLD, BOLD, 0, true), room, 2) } : kind === "small" ? { small: true, laid: fit(g0, l, ink(12.8, PALE, BOLD, 0, true), room, 2) } : { point: kind === "point", laid: fit(g0, l, ink(11.6, "#FFF6E6", SERIF), kind === "point" ? room - 20 : room, 999, "left") });
  blocks.forEach((b, i) => {
    if (b.page) { if (pages.at(-1).length) { pages.push([]); y = 0; } return; }
    if (b.small) { const next = blocks[i + 1]?.laid; if (y + 6 + b.laid.height + 7 + Math.min(next?.height || 0, (next?.line || 0) * 2) > tall) { pages.push([]); y = 0; } if (y) y += 6; pages.at(-1).push([b.laid, y]); y += b.laid.height + 7; return; }
    if (b.head) { const next = blocks[i + 1]?.laid; if (y + b.laid.height + 26 + Math.min(next?.height || 0, (next?.line || 0) * 3) > tall) { pages.push([]); y = 0; } if (y) y += 10; pages.at(-1).push([b.laid, y, true]); y += b.laid.height + 14; return; }
    let lines = b.laid.lines; while (lines.length) { let can = Math.floor((tall - y) / b.laid.line); if (can < lines.length && (can < 2 || lines.length - can < 2)) can = can >= 4 && lines.length - can < 2 ? can - 2 : can < 2 ? 0 : can; const now = lines.slice(0, can); if (now.length) { pages.at(-1).push([{ ...b.laid, lines: now }, y, false, b.point ? lines === b.laid.lines ? "star" : "in" : ""]); y += now.length * b.laid.line + (b.point && blocks[i + 1]?.point ? 4 : 9); } lines = lines.slice(can); if (lines.length) { pages.push([]); y = 0; } }
  });
  if (pages.length > 1 && !pages.at(-1).length) pages.pop();
  const base = file(`${d.name} ${year} Reading`, "My-Reading");
  const cover = { title: "Your reading", file: base, size: A4, draw(g) {
    picture(g, pictures.star_art, W, H); calm(g, W / 2, H * .5, 235, 270); const c = column(g, W / 2, 440); c.words("GLITTER WITCH", ink(14, BRASS, BOLD, 3.4)); c.rule(90, .3, true); c.words(`Your ${year}`, ink(38, GOLD, BOLD, 0, true)); c.words("Written in the Stars", ink(38, PALE, HAND, 0, true), 20); c.rule(100, .2);
    c.head("A PERSONAL READING FOR"); c.words(tidy(d.name), ink(34, PALE, HAND, 0, true), 24, 2); c.words(`Born ${longDate(d.date)}${d.time ? " · " + clock(d.time) : ""}`, ink(12, WHITE, SERIF)); c.words(d.place.name, ink(12, WHITE, SERIF), 40, 2); c.rule(100, .2); c.words("With love", ink(26, PALE, HAND, 0, true)); c.words("GLITTER WITCH", ink(9, BRASS, BOLD, 2)); c.lay(H * .2, H * .78);
  } };
  return [cover, ...pages.map((list, n) => ({ title: `Page ${n + 1}`, file: base, size: A4, draw(g) {
    picture(g, pictures.star_art, W, H); g.fillStyle = "rgba(6,2,11,.80)"; g.beginPath(); g.roundRect(left - 26, 92, room + 52, H - 156, 16); g.fill(); g.strokeStyle = fade(BRASS, .32); g.lineWidth = .8; g.stroke();
    list.forEach(([laid, at, head, point]) => { put(g, laid, left + (point ? 20 : 0), top + at); if (point === "star") star(g, left + 8, top + at + laid.line * .54, 4, GOLD, 4, .38); if (head) line(g, W / 2 - 40, top + at + laid.height + 4, W / 2 + 40, fade(BRASS, .5), .8); });
    if (n === pages.length - 1) words(g, "For spiritual reflection and entertainment. Nothing here is a guaranteed outcome.", W / 2, foot + 6, room, ink(7.6, fade(WHITE, .8), ITALIC)); words(g, `GLITTER WITCH  ·  ${n + 1} OF ${pages.length}`, W / 2, foot + 21, room, ink(7.5, BRASS, BOLD, 1.4));
  } }))];
}

/** The papers for an order. Without a chosen star (before paying) there is only the certificate. */
export async function papersFor(kind, given, result = {}) {
  const details = properly(given);
  const stars = await prepare();
  if (kind === "star") return result.star ? [starCertificate(details, result.star), findStar(details, result.star, stars)] : [starCertificate(details)];
  if (kind === "map") { const sky = overhead(stars, moment(details.date, details.time, details.place.zone), details.place.latitude, details.place.longitude); return [posterPaper(details, sky), mapCertificate(details, sky, result.code || "Printed when you order")]; }
  return readingPapers(details, result.reading, 2027);
}
export function show(paper, across, preview) {
  const c = document.createElement("canvas"), [w, h] = paper.size, s = across / w; c.width = Math.round(across); c.height = Math.round(h * s); const g = c.getContext("2d"); g.scale(s, s); g.imageSmoothingQuality = "high"; paper.draw(g);
  if (preview) { g.save(); g.translate(w / 2, h / 2); g.rotate(-.6); g.globalAlpha = .15; for (let i = -2; i < 3; i++) words(g, "GLITTER WITCH PREVIEW", 0, i * h * .2, w * 1.1, ink(w * .062, WHITE, BOLD, w * .004)); g.restore(); }
  c.setAttribute("role", "img"); c.setAttribute("aria-label", paper.title); return c;
}
const bytesOf = (canvas) => new Promise((ok, no) => canvas.toBlob(async (b) => b ? ok(new Uint8Array(await b.arrayBuffer())) : no(new Error("This phone could not make the picture. Please try again.")), "image/jpeg", .9));
/** One PDF, a page for each paper, A4 with the paper filling the page. */
export async function pdf(papers) {
  const parts = [], at = []; let size = 0; const e = new TextEncoder(), add = (x) => { const b = typeof x === "string" ? e.encode(x) : x; parts.push(b); size += b.length; }, thing = (n, head, data) => { at[n] = size; add(`${n} 0 obj\n${head}`); if (data) { add("\nstream\n"); add(data); add("\nendstream"); } add("\nendobj\n"); };
  add("%PDF-1.4\n%\u00e2\u00e3\n"); thing(1, "<</Type/Catalog/Pages 2 0 R>>"); thing(2, `<</Type/Pages/Count ${papers.length}/Kids[${papers.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}]>>`);
  for (const [i, paper] of papers.entries()) {
    const c = show(paper, 1900), jpg = await bytesOf(c), n = 3 + i * 3, h = Math.min(A4[1], A4[0] * c.height / c.width), w = h * c.width / c.height, draw = `0.02 0.008 0.035 rg 0 0 ${A4[0]} ${A4[1]} re f q ${w.toFixed(3)} 0 0 ${h.toFixed(3)} ${((A4[0] - w) / 2).toFixed(3)} ${((A4[1] - h) / 2).toFixed(3)} cm /P Do Q`;
    thing(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${A4[0]} ${A4[1]}]/Resources<</XObject<</P ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`); thing(n + 1, `<</Length ${draw.length}>>`, draw); thing(n + 2, `<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>`, jpg); c.width = c.height = 0;
  }
  const start = size; add(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map((a) => String(a).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<</Size ${at.length}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}
