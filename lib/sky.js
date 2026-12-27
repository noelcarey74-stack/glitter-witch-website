// The real sky, worked out on the spot: used by the pages and by the server.
// Planet positions: E. M. Standish's published orbital elements (JPL, good for 1800-2050). Moon: Meeus's main terms.
const RAD = Math.PI / 180;
export const turn = (d) => ((d % 360) + 360) % 360;
const sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD), tan = (d) => Math.tan(d * RAD);
const atan2 = (y, x) => turn(Math.atan2(y, x) / RAD);
export const apart = (a, b) => { const d = Math.abs(turn(a - b)); return d > 180 ? 360 - d : d; };
export const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
export const signOf = (d) => SIGNS[Math.floor(turn(d) / 30)];

/* ---------- dates and places ---------- */
export const validDate = (t) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(t || ""); if (!m) return false; const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3])); return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3]; };
export const validTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || "");
/** Minutes ahead of Greenwich in that place at that moment, old clock rules included. */
function offsetAt(ms, zone) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
}
/** The moment in the world when the clock in that place showed this date and time. */
export function moment(date, time, zone) {
  const wall = Date.parse(`${date}T${time}:00Z`);
  let ms = wall - offsetAt(wall, zone); ms = wall - offsetAt(ms, zone);
  return new Date(ms);
}
const LONG = { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" };
export const longDate = (t) => new Intl.DateTimeFormat("en-GB", LONG).format(new Date(t + "T00:00:00Z"));
export const clock = (t) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

/* ---------- planets ---------- */
const days = (at) => (at.getTime() - Date.UTC(2000, 0, 1, 12)) / 864e5;
// a, e, I, L, long. of perihelion, long. of node; then how each changes in a century.
const ORBITS = {
  Mercury: [.38709927, .20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, .00000037, .00001906, -.00594749, 149472.67411175, .16047689, -.12534081],
  Venus: [.72333566, .00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, .0000039, -.00004107, -.0007889, 58517.81538729, .00268329, -.27769418],
  Earth: [1.00000261, .01671123, -.00001531, 100.46457166, 102.93768193, 0, .00000562, -.00004392, -.01294668, 35999.37244981, .32327364, 0],
  Mars: [1.52371034, .0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, .00001847, .00007882, -.00813131, 19140.30268499, .44441088, -.29257343],
  Jupiter: [5.202887, .04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -.00011607, -.00013253, -.00183714, 3034.74612775, .21252668, .20469106],
  Saturn: [9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -.0012506, -.00050991, .00193609, 1222.49362201, -.41897216, -.28867794],
  Uranus: [19.18916464, .04725744, .77263783, 313.23810451, 170.9542763, 74.01692503, -.00196176, -.00004397, -.00242939, 428.48202785, .40805281, .04240589],
  Neptune: [30.06992276, .00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, .00026291, .00005105, .00035372, 218.45945325, -.32241464, -.00508664],
  Pluto: [39.48211675, .2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684, -.00031596, .0000517, .00004818, 145.20780515, -.04062942, -.01183482],
};
function around(name, T) {
  const o = ORBITS[name], [a, e, I, L, w, O] = [0, 1, 2, 3, 4, 5].map((i) => o[i] + o[i + 6] * T), M = turn(L - w);
  let E = M + e / RAD * sin(M); for (let i = 0; i < 8; i++) E -= (E - e / RAD * sin(E) - M) / (1 - e * cos(E));
  const x = a * (cos(E) - e), y = a * Math.sqrt(1 - e * e) * sin(E), p = w - O;
  return [(cos(p) * cos(O) - sin(p) * sin(O) * cos(I)) * x + (-sin(p) * cos(O) - cos(p) * sin(O) * cos(I)) * y, (cos(p) * sin(O) + sin(p) * cos(O) * cos(I)) * x + (-sin(p) * sin(O) + cos(p) * cos(O) * cos(I)) * y];
}
const MOON = [[0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],[0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],[2,-1,-1,0,57066],[2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],[0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],[4,0,-1,0,10675],[0,0,3,0,10034],[4,0,-2,0,8548],[2,1,-1,0,-7888],[2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],[2,-1,1,0,4036]];
export const PLANETS = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
/** Where a planet stands in the zodiac, in degrees from the start of Aries. */
export function place(name, at) {
  const T = (days(at) + 69 / 86400) / 36525;
  if (name === "Sun") { const M = 357.52911 + 35999.05029 * T; return turn(280.46646 + 36000.76983 * T + (1.914602 - .004817 * T) * sin(M) + .019993 * sin(2 * M) + .000289 * sin(3 * M) - .00569); }
  if (name === "Moon") { const D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, N = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T; return turn(218.3164477 + 481267.88123421 * T + MOON.reduce((s, [d, m, n, f, c]) => s + c * sin(d * D + m * M + n * N + f * F), 0) / 1e6); }
  const [px, py] = around(name, T), [ex, ey] = around("Earth", T);
  return turn(atan2(py - ey, px - ex) + 1.39697 * T);
}
export const backwards = (name, at) => { const a = place(name, new Date(at - 432e5)), b = place(name, new Date(+at + 432e5)); return turn(b - a) > 180; };

/* ---------- a birth chart ---------- */
/** Rising sign, midheaven and the twelve houses (Placidus, as in the app; equal houses in the far north). */
export function angles(at, latitude, longitude) {
  const d = days(at), e = 23.4393 - .013 * d / 36525, R = turn(280.46061837 + 360.98564736629 * d + longitude);
  const rising = atan2(cos(R), -(sin(R) * cos(e) + tan(latitude) * sin(e))), top = atan2(sin(R), cos(R) * cos(e)), cusps = [];
  if (Math.abs(latitude) > 65) for (let i = 0; i < 12; i++) cusps.push(turn(rising + 30 * i));
  else {
    const cusp = (base, part) => { let r = R + base; for (let i = 0; i < 40; i++) r = R + base + part * Math.asin(tan(latitude) * tan(e) * sin(r)) / RAD; return atan2(sin(r), cos(r) * cos(e)); };
    const c = { 1: rising, 2: cusp(120, 2 / 3), 3: cusp(150, 1 / 3), 10: top, 11: cusp(30, 1 / 3), 12: cusp(60, 2 / 3) };
    for (const h of [10, 11, 12, 1, 2, 3]) c[(h + 5) % 12 + 1] = turn(c[h] + 180);
    for (let h = 1; h <= 12; h++) cusps.push(c[h]);
  }
  return { rising, top, cusps };
}
export const houseOf = (d, cusps) => cusps.findIndex((c, i) => turn(d - c) < turn(cusps[(i + 1) % 12] - c)) + 1;

/* ---------- the stars overhead ---------- */
/** Every star above the horizon, as the app's own server places them. x counts towards the east. */
export function overhead(stars, at, latitude, longitude) {
  const d = days(at), T = d / 36525, R = turn(280.46061837 + 360.98564736629 * d + longitude), z = .6406161 * T, q = .556753 * T, out = [];
  for (const [hr, ra, de, magnitude, name] of stars) {
    const a = cos(de) * sin(ra + z), b = cos(q) * cos(de) * cos(ra + z) - sin(q) * sin(de), c = sin(q) * cos(de) * cos(ra + z) + cos(q) * sin(de);
    const H = R - (atan2(a, b) + z), dec = Math.asin(c) / RAD;
    let high = Math.asin(sin(latitude) * sin(dec) + cos(latitude) * cos(dec) * cos(H)) / RAD;
    if (high > -1) high += 1.02 / tan(high + 10.3 / (high + 5.11)) / 60;
    if (high <= 0) continue;
    const way = atan2(-cos(dec) * sin(H), sin(dec) * cos(latitude) - cos(dec) * cos(H) * sin(latitude)), r = (90 - high) / 90;
    out.push({ hr, name, magnitude, x: r * sin(way), y: -r * cos(way), size: Math.max(.75, Math.min(5, 4.3 - magnitude * .55)) });
  }
  return out.sort((m, n) => m.magnitude - n.magnitude);
}
/** The real stars around one star, up to 12 degrees away. */
export function around12(stars, hr) {
  const [, , ra0, de0] = [0, ...stars.find((s) => s[0] === hr)], edge = tan(12), out = [];
  for (const [n, ra, de, magnitude, name] of stars) {
    const c = sin(de0) * sin(de) + cos(de0) * cos(de) * cos(ra - ra0); if (c < cos(17)) continue;
    out.push({ hr: n, name: name || `HR ${n}`, magnitude, ra, de, x: -cos(de) * sin(ra - ra0) / c / edge, y: -(cos(de0) * sin(de) - sin(de0) * cos(de) * cos(ra - ra0)) / c / edge, target: n === hr });
  }
  return out;
}
/** Finds each star's name a clear spot beside it: above, below, right, left or a corner. A name with no clear spot is left out.
 *  dots {x, y, r}; names {x, y, r, wide, tall} best first; taken are boxes already in use; inside(x, y) says what is still on the map. */
export function placeNames(dots, names, taken, inside, most) {
  const used = [...taken], out = [], gap = 2.4, room = 1.2;
  for (const n of names) {
    if (out.length >= most) break; const up = n.r + gap + n.tall / 2, side = n.r + gap + n.wide / 2;
    const spot = [[0, -up], [0, up], [side, 0], [-side, 0], [side, -up], [-side, -up], [side, up], [-side, up]].map(([dx, dy]) => ({ x: n.x + dx, y: n.y + dy, left: n.x + dx - n.wide / 2, right: n.x + dx + n.wide / 2, top: n.y + dy - n.tall / 2, bottom: n.y + dy + n.tall / 2 })).find((b) =>
      [[b.left, b.top], [b.right, b.top], [b.left, b.bottom], [b.right, b.bottom]].every(([x, y]) => inside(x, y)) &&
      dots.every((d) => Math.hypot(d.x - Math.max(b.left, Math.min(d.x, b.right)), d.y - Math.max(b.top, Math.min(d.y, b.bottom))) >= d.r + room) &&
      used.every((u) => b.left > u.right + 3 || b.right < u.left - 3 || b.top > u.bottom + 2 || b.bottom < u.top - 2));
    if (spot) { used.push(spot); out.push({ ...n, at: spot }); }
  }
  return out;
}
const two = (n) => String(n).padStart(2, "0");
export const rightAscension = (d) => { const t = Math.round(turn(d) / 15 * 36000) % 864000; return `${two(Math.floor(t / 36000))}h ${two(Math.floor(t / 600) % 60)}m ${(t % 600 / 10).toFixed(1).padStart(4, "0")}s`; };
export const declination = (d) => { const t = Math.round(Math.abs(d) * 36000); return `${d < 0 ? "−" : "+"}${two(Math.floor(t / 36000))}° ${two(Math.floor(t / 600) % 60)}′ ${(t % 600 / 10).toFixed(1).padStart(4, "0")}″`; };
