// Finds a town as it's typed. The list is in small files by first two letters, so only a little is ever fetched.
// Places from GeoNames, geonames.org, under CC BY 4.0.
const LETTERS = { ł: "l", ø: "o", đ: "d", ß: "ss", æ: "ae", œ: "oe", ı: "i", þ: "th", ð: "d", ħ: "h" };
export const fold = (t) => t.toLowerCase().replace(/[łøđßæœıþðħ]/g, (c) => LETTERS[c]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’`.ʻ]/g, "").replace(/[\s-]+/g, " ").trim();
const kept = {}, load = (k) => kept[k] ||= fetch(`assets/data/towns/${k}.json`).then((r) => { if (r.status === 404) return { zones: [], rows: [] }; if (!r.ok) throw new Error(); return r.json(); }).catch(() => { delete kept[k]; throw new Error("The town list isn't answering. Please check your connection and try again."); });
export async function towns(q, get = load) {
  const [name, ...rest] = q.split(",").map(fold); if (!name || !/^[a-z]./.test(name)) return []; const list = await get(name.slice(0, 2).replace(/[^a-z]/g, "_")), seen = new Set(), exact = [], begins = [];
  for (const [key, label, latitude, longitude, zone] of list.rows) { if (!key.startsWith(name) || seen.has(label) || !rest.every((r) => fold(label).includes(r))) continue; seen.add(label); (key === name ? exact : begins).push({ name: label, latitude, longitude, zone: list.zones[zone] }); }
  return [...exact.slice(0, 5), ...begins, ...exact.slice(5)].slice(0, 8);
}
