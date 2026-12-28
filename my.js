// The customer's own page: today's affirmation, every order, messages both ways and their details.
import { ask, loggedIn, logOut, openWith } from "./login.js"; import { ask as plain } from "./shop.js"; import { towns } from "./lib/towns.js";
const G = window.GW || {}, $ = (s) => document.querySelector(s), title = $("[data-title]"), words = $("[data-words]"), room = $("[data-my]"), box = $(".shop-message");
const el = (tag, how = {}, ...kids) => { const e = Object.assign(document.createElement(tag), how); e.append(...kids.filter((k) => k != null)); return e; };
const say = (t) => { box.textContent = t || ""; box.hidden = !t; if (t) box.scrollIntoView({ block: "center", behavior: "smooth" }); };
const day = (t) => new Date(t).toLocaleDateString("en-IE", { day: "numeric", month: "long", year: "numeric" });
const btn = (text, does, first) => { const b = el("button", { type: "button", className: "btn " + (first ? "btn-primary" : "btn-secondary"), textContent: text }); b.onclick = async () => { b.disabled = true; say(""); try { await does(); } catch (e) { if (e.status === 401) return location.replace("login.html"); say(e.message); } b.disabled = false; }; return b; };
const card = (name, wide, ...kids) => el("section", { className: "card" + (wide ? " wide" : "") }, el("h2", { textContent: name }), ...kids);
const COUNTRIES = "IE AT BE BG HR CY CZ DK EE FI FR DE GR HU IT LV LT LU MT NL PL PT RO SK SI ES SE".split(" "), land = new Intl.DisplayNames(["en"], { type: "region" });

function orders(a) {
  const list = a.orders.map((o) => el("li", {}, el("h3", { textContent: `${o.product}: ${o.who}` }), el("p", { textContent: `${day(o.paid_at)} · €${(o.cents / 100).toFixed(2)} · Order ${o.number}` }), o.link ? el("a", { className: "btn btn-primary", href: o.link, textContent: "Open and download" }) : el("p", { className: "gold", textContent: o.status === "refunded" ? "Refunded" : `Not ready to open yet. Glitter Witch is finishing your reading, and it will be with you ${a.turnaround}. We'll email you, and your download button will appear here.` })));
  return card("My orders", false, list.length ? el("ul", { className: "rows" }, ...list) : el("p", { textContent: "There are no orders here yet. If you've bought something, make sure you're logged in with the same email address you ordered with." }), el("div", { className: "button-row" }, el("a", { className: "btn btn-secondary", href: "stars.html", textContent: a.orders.length ? "Order something new" : "See stars and readings" })));
}
function talk(a) {
  const list = el("div", { className: "talk" }), area = el("textarea", { id: "words", rows: 3, maxLength: 1500, placeholder: "Write to Glitter Witch" }); area.setAttribute("aria-label", "Write to Glitter Witch");
  const draw = (all) => { list.replaceChildren(...(all.length ? all.map((m) => el("p", { className: "bubble" + (m.us ? " us" : "") }, el("b", { textContent: m.us ? "Glitter Witch" : "You" }), el("small", { textContent: " · " + day(m.at) }), el("span", { textContent: m.words }))) : [el("p", { textContent: "Ask about your order or your reading, or just say hello." })])); list.scrollTop = list.scrollHeight; }; draw(a.messages);
  setTimeout(() => { list.scrollTop = list.scrollHeight; });
  return card("Messages", false, list, area, btn("Send", async () => { if (!area.value.trim()) return area.focus(); draw((await ask({ action: "me.message", words: area.value })).messages); area.value = ""; }, true), el("small", { className: "quiet", textContent: "We'll email you when there's an answer." }));
}
function saying(a) {
  // The morning email is only offered once something sends it: "morning" in shop-settings.js.
  if (!G.morning && !a.daily) return a.saying ? card("Today's affirmation", true, el("p", { className: "saying", textContent: a.saying })) : null;
  const tick = el("input", { type: "checkbox", checked: a.daily }); tick.onchange = async () => { tick.disabled = true; say(""); try { tick.checked = (await ask({ action: "me.daily", on: tick.checked })).daily; } catch (e) { tick.checked = !tick.checked; say(e.message); } tick.disabled = false; };
  return card("Today's affirmation", true, el("p", { className: "saying", textContent: a.saying || "A new one is on its way." }), el("label", { className: "tick" }, tick, el("span", { textContent: "Email me an affirmation every morning. I can stop whenever I like." })));
}
function details(a) {
  const holder = card("My details", true), d = a.details, hour = (t) => t || "time not known";
  const show = () => holder.replaceChildren(el("h2", { textContent: "My details" }), ...(d ? [el("div", { className: "facts" }, ...[["Name", d.name], ["Born", d.date && `${day(d.date + "T12:00")}, ${hour(d.time)}`], ["Birthplace", d.place?.name], ["Lives in", d.country && land.of(d.country)], ["Email", a.email]].filter(([, v]) => v).map(([k, v]) => el("p", {}, el("b", { textContent: k }), el("span", { textContent: v }))))] : [el("p", { textContent: "Save your details and your next reading form will be filled in for you. You don't have to." })]), el("div", { className: "button-row" }, btn(d ? "Change my details" : "Add my details", edit), ...(d ? [btn("Remove my details", async () => { await ask({ action: "me.forget" }); a.details = null; holder.replaceWith(details(a)); })] : [])));
  const edit = () => {
    const name = el("input", { id: "n", maxLength: 50, autocomplete: "name", value: d?.name || a.name || "" }), date = el("input", { id: "d", type: "date", min: "1900-01-01", value: d?.date || "" }), time = el("input", { id: "t", type: "time", value: d?.time || "" }), town = el("input", { id: "o", autocomplete: "off", value: d?.place?.name || "" }), found = el("div", { className: "found" }), country = el("select", { id: "c" }, el("option", { value: "", textContent: "Choose your country" }), ...[...COUNTRIES, ...(a.world || [])].map((c) => [c, land.of(c)]).sort((x, y) => (y[0] === "IE") - (x[0] === "IE") || x[1].localeCompare(y[1])).map(([c]) => el("option", { value: c, textContent: land.of(c) }))); country.value = d?.country || ""; let place = d?.place || null, turn = 0;
    town.oninput = async () => { const mine = ++turn; place = null; found.replaceChildren(); if (town.value.trim().length < 2) return; try { const r = await towns(town.value.trim()); if (mine !== turn) return; found.replaceChildren(...(r.length ? r.slice(0, 6).map((p) => { const b = el("button", { type: "button", textContent: p.name }); b.onclick = () => { place = p; town.value = p.name; found.replaceChildren(); }; return b; }) : [el("p", { textContent: "No town found. Try the nearest bigger town." })])); } catch (e) { say(e.message); } };
    const f = (label, input, more) => el("div", { className: "field" }, el("label", { htmlFor: input.id, textContent: label }), input, more);
    holder.replaceChildren(el("h2", { textContent: "My details" }), el("div", { className: "two" }, f("Your name", name), f("Country you live in", country), f("Date of birth", date), f("Time of birth, if you know it", time), f("Town you were born in", town, found)), el("div", { className: "button-row" }, btn("Save my details", async () => { if (town.value.trim() && !place) throw new Error("Please choose your town from the list, so its exact position is known."); a.details = (await ask({ action: "me.details", details: { name: name.value, date: date.value, time: time.value, place, country: country.value } })).details; holder.replaceWith(details(a)); }, true), btn("Cancel", show)));
  };
  show(); return holder;
}
async function show() {
  let a; try { a = await ask({ action: "me.open" }); } catch (e) { if (e.status === 401) return location.replace("login.html"); title.textContent = "We couldn't open your page"; say(e.message); return room.replaceChildren(el("div", { className: "button-row" }, btn("Try again", show, true))); }
  if (a.staff) return location.replace("desk.html"); say("");
  title.textContent = a.name ? `Welcome, ${a.name.split(" ")[0]}` : "Welcome"; words.textContent = `Logged in as ${a.email}`;
  room.replaceChildren(el("div", { className: "cards" }, saying(a), orders(a), talk(a), details(a)), el("div", { className: "button-row" }, btn("Log out", async () => logOut())));
}
async function start() {
  const hash = decodeURIComponent(location.hash.slice(1)); if (hash) history.replaceState(null, "", location.pathname);
  if (hash.startsWith("stop.")) { try { await plain({ action: "me.stop", pass: hash.slice(5) }); title.textContent = "The morning emails have stopped"; words.textContent = "You won't get any more affirmations by email. You can turn them back on from your page whenever you like."; } catch (e) { title.textContent = "That didn't work"; say(e.message); } return room.replaceChildren(el("div", { className: "button-row" }, el("a", { className: "btn btn-secondary", href: "login.html", textContent: "Open my page" }))); }
  if (hash) try { await openWith({ link: hash }); } catch (e) { if (!loggedIn()) { title.textContent = "Please log in"; say(e.message); return room.replaceChildren(el("div", { className: "button-row" }, el("a", { className: "btn btn-primary", href: "login.html", textContent: "Log in" }))); } }
  if (!loggedIn()) return location.replace("login.html"); await show();
}
addEventListener("hashchange", () => location.hash && start()); start();
