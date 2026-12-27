// People often type their name in small letters or capitals. "noel carey" and "NOEL CAREY" become "Noel Carey"; anything mixed is left alone.
const PEOPLE = ["name", "buyer", "recipient", "person_one", "person_two"];
export const proper = (n) => { if (typeof n !== "string" || (n !== n.toLowerCase() && (n !== n.toUpperCase() || n.replace(/[^\p{L}]/gu, "").length < 4))) return n; return n.toLowerCase().replace(/(^|[\s\-(]|(?<=(^|\s)[od])['’])(\p{L})/gu, (all, before, _, letter) => before + letter.toUpperCase()).replace(/\b(And|Of)\b/g, (w) => w.toLowerCase()); };
export const properly = (d) => ({ ...d, ...Object.fromEntries(PEOPLE.filter((k) => d[k]).map((k) => [k, proper(d[k])])) });
