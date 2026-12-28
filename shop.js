// Ordering, previews and the customer's own page.
import { towns } from "./lib/towns.js"; import { lines as marked } from "./lib/marks.js";
const G = window.GW || {}, $ = (s, on = document) => on.querySelector(s), $$ = (s, on = document) => [...on.querySelectorAll(s)];
export async function ask(body, token) {
  let r, answer; try { r = await fetch(G.api, { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, body: JSON.stringify(body) }); answer = await r.json(); } catch { throw new Error("We can't reach Glitter Witch just now. Please check your connection and try again."); }
  if (!r.ok) throw Object.assign(new Error(answer.message || "Something went wrong. Please try again."), { status: r.status }); return answer;
}
const euro = (c) => c % 100 ? `€${(c / 100).toFixed(2)}` : `€${c / 100}`, main = $("main"), kind = main?.dataset.kind;
const box = $(".shop-message"), say = (t, good) => { if (!box) return; box.textContent = t || ""; box.hidden = !t; box.classList.toggle("good", !!good); if (t) box.scrollIntoView({ block: "center", behavior: "smooth" }); };

const offers = $("[data-price]") && ask({ action: "offers" }).then((o) => {
  $$("[data-price]").forEach((e) => { e.textContent = euro(o.prices[e.dataset.price || kind]); });
  const left = $("[data-left]"); if (left) { left.textContent = o.readings_left ? `Your reading will be with you ${o.turnaround}.${o.readings_left <= 3 ? ` ${o.readings_left} left this week.` : ""}` : "This week's readings are all taken. Please come back in a few days."; if (!o.readings_left) $(".order-button").disabled = true; }
  return o;
}).catch((e) => { if (kind) say(e.message); });

if (kind === "keepsake") keepsake(); else if (kind) order();

function order() {
  let mine; const form = $(".shop-form"), places = {}, saved = "gw-" + kind, field = (n) => form.elements[n];
  const read = () => { const d = {}; for (const e of form.elements) if (e.name && e.name !== "focus" && e.name !== "email") d[e.name] = e.value.trim(); if (kind === "reading") d.focus = $$("[name=focus]:checked").map((e) => e.value); d.place = places.place || null; return d; };
  /* the town list */
  $$(".place").forEach((holder) => {
    const id = holder.dataset.place, input = $("input", holder), list = $("ul", holder); let found = [], at = -1, timer, turn = 0;
    const close = () => { list.hidden = true; at = -1; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); };
    const pick = (p) => { places[id] = p; input.value = p.name; holder.classList.add("chosen"); holder.classList.remove("wrong"); close(); changed(); };
    const draw = () => { list.replaceChildren(...(found.length ? found.map((p, i) => { const li = document.createElement("li"); li.id = `${id}-${i}`; li.role = "option"; li.textContent = p.name; li.setAttribute("aria-selected", String(i === at)); li.onpointerdown = (e) => e.preventDefault(); li.onclick = () => pick(p); return li; }) : [Object.assign(document.createElement("li"), { textContent: "No town found. Try the nearest bigger town." })])); list.hidden = false; input.setAttribute("aria-expanded", "true"); if (at >= 0) input.setAttribute("aria-activedescendant", `${id}-${at}`); };
    input.addEventListener("input", () => { const had = places[id]; delete places[id]; holder.classList.remove("chosen"); if (had) changed(); clearTimeout(timer); const q = input.value.trim(), mine = ++turn; if (q.length < 2) return close(); timer = setTimeout(async () => { try { const r = await towns(q); if (mine !== turn) return; found = r; at = -1; draw(); } catch (e) { say(e.message); } }, 220); });
    input.addEventListener("keydown", (e) => { if (list.hidden || !found.length) return; if (["ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : found.length - 1 + (at < 0))) % found.length; draw(); } else if (e.key === "Enter") { e.preventDefault(); pick(found[Math.max(at, 0)]); } else if (e.key === "Escape") close(); });
    input.addEventListener("blur", close);
  });
  /* back from the payment page: everything typed is still here */
  // Somebody logged in doesn't have to type what they have already told us. Nothing they typed here is touched.
  const login = import("./login.js"), whoBox = $("[data-who]"), just = new URLSearchParams(location.search).has("in");
  /** Off to log in, with everything typed kept for when they come back, even if their email opens a new window. */
  const toLogin = () => { remember(); try { localStorage.setItem("gw-waiting", JSON.stringify({ kind, at: Date.now(), was: sessionStorage.getItem(saved) })); } catch {} location.assign("login.html?for=" + kind); };
  login.then(async (l) => { if (!l.loggedIn()) return; const a = await l.ask({ action: "me.open" }); if (a.staff) { whoBox.textContent = "You're logged in to the desk. To buy something, log out and use a different email address."; return; } field("email").value = a.email; const out = Object.assign(document.createElement("button"), { type: "button", className: "text-button", textContent: "Not you? Log out" }); out.onclick = () => l.logOut(); whoBox.replaceChildren(document.createTextNode(`Logged in as ${a.email}. Your order and receipt are sent there, and kept on your own page.`), out); const d = a.details || {}, fill = (n, v) => { const f = field(n); if (f && !f.value && v) f.value = v; }; mine = d.country; fill("country", d.country); if (land.selectedIndex < 0) land.value = ""; fill("buyer", d.name || a.name); if (kind === "reading") { fill("name", d.name || a.name); fill("date", d.date); fill("time", d.time); const holder = $(".place[data-place=place]"), town = holder && $("input", holder); if (d.place && town && !town.value) { places.place = d.place; town.value = d.place.name; holder.classList.add("chosen"); } } changed(); }).catch(() => {});
  try { const kept = JSON.parse(localStorage.getItem("gw-waiting")); if (kept?.kind === kind) { localStorage.removeItem("gw-waiting"); if (!sessionStorage.getItem(saved) && kept.was && kept.at > Date.now() - 864e5) sessionStorage.setItem(saved, kept.was); } } catch {}
  try { const was = JSON.parse(sessionStorage.getItem(saved)); if (was) { for (const [k, v] of Object.entries(was.details)) if (typeof v === "string" && field(k)) field(k).value = v; (was.details.focus || []).forEach((k) => { $(`[name=focus][value=${k}]`).checked = true; }); if (was.details.place) { places.place = was.details.place; $("#place").value = was.details.place.name; $("#place").closest(".place").classList.add("chosen"); } } } catch {}
  if (new URLSearchParams(location.search).has("back")) say("Nothing was charged. Your details are still here if you'd like to carry on."); else if (just) say("You're logged in, and everything you typed is still here. Tick the box, then press the button to pay.", true);
  /* further away: only when the shop says so, and never for readings */
  const land = $("#country"), about = land.closest(".field").querySelector("small");
  offers?.then((o) => { if (!o?.world || kind === "reading") return;
    const names = new Intl.DisplayNames(["en"], { type: "region" }), group = Object.assign(document.createElement("optgroup"), { label: "Rest of the world" }); group.append(...o.world.map((c) => [c, names.of(c)]).sort((x, y) => x[1].localeCompare(y[1])).map(([c, n]) => new Option(n, c))); land.append(group);
    const tell = () => { about.textContent = o.world.includes(land.value) ? "Your payment goes through Link, a Stripe company. The price includes any tax, and Link emails your receipt." : "We sell to Ireland, the EU, Britain, America and many more."; };
    if (!land.value) { let was; try { was = JSON.parse(sessionStorage.getItem(saved))?.details.country; } catch {} if (was || mine) land.value = was || mine; if (land.selectedIndex < 0) land.value = ""; } land.addEventListener("change", tell); tell();
  });
  /* the live preview */
  const papers = $("[data-papers]"); let timer, turn = 0, tools;
  const EXAMPLE = { place: { name: "Cork, Ireland", latitude: 51.898, longitude: -8.4706, zone: "Europe/Dublin" }, date: "2026-06-20", time: "23:30" };
  const SAMPLE = "## What 2027 has in store for you\n\n### Patience and staying power\n\nThings may move slower than you'd like, and it will try your patience. Go at a pace you can keep, and don't take a delay as a no. You'll feel it most around early March.\n\n### A year to be seen\n\nYou'll want to say yes to everything. There is real growth here, but pick the one thing that matters most and put your heart into that, rather than spreading yourself thin. You'll feel it most around late November.\n\n### Where life opens up for you\n\nFrom the start of the year until late July, Jupiter, the planet of growth and good fortune, shines on your everyday life. A better routine, a kinder working day and small good habits make a bigger difference than any grand plan. From late July to the end of the year, the good energy moves on to the people who walk beside you. Love, close friendship and good partnerships are where you grow this year.\n\n### Where to go gently\n\nAll through the year, Saturn asks you to take care with what you spend your money and your energy on. Simple and steady suits you.";
  async function preview() {
    const mine = ++turn; try {
      tools ||= await import("./lib/papers.js"); let d = read(), label = "Preview";
      if (kind === "map") { if (!d.date || !d.time || !d.place || !/^\d{4}-/.test(d.date) || d.date < "1900") { d = { ...d, ...EXAMPLE, title: d.title || "Our Wedding Day", message: d.message || "Under this very sky, we began.", person_one: d.person_one || "Aoife", person_two: d.person_two || (d.person_one ? "" : "Seán") }; label = "Example, until you fill in the date, time and place"; } d.title ||= "Your Title"; }
      if (kind === "star") { if (!d.star_name) { d = { ...d, star_name: "Aoife's Star", recipient: d.recipient || "Aoife", message: d.message || "Always shining." }; label = "Example"; } if (d.date && d.date < "1900") d.date = ""; }
      if (kind === "reading") { d = { name: d.name || "Aoife", date: d.date > "1900" ? d.date : "1988-03-14", time: d.time, place: d.place || EXAMPLE.place }; label = "An example of the pages inside"; }
      const made = await tools.papersFor(kind, d, kind === "reading" ? { reading: SAMPLE } : {}); if (mine !== turn) return;
      papers.replaceChildren(...made.map((p) => tools.show(p, 720, true))); papers.classList.toggle("pair", made.length > 1); $(".preview-label").textContent = label;
    } catch (e) { if (mine === turn) papers.replaceChildren(Object.assign(document.createElement("p"), { className: "quiet", textContent: "The preview couldn't open on this device. You can still order." })); console.error(e); }
  }
  function remember() { try { sessionStorage.setItem(saved, JSON.stringify({ details: read() })); } catch {} }
  function changed() { remember(); clearTimeout(timer); timer = setTimeout(preview, 350); }
  form.addEventListener("input", (e) => { e.target.closest(".field")?.classList.remove("wrong"); if (box && !box.hidden) say(""); changed(); });
  form.addEventListener("change", (e) => { if (e.target.name === "focus" && $$("[name=focus]:checked").length > 2) { e.target.checked = false; say("Please choose just two, so each gets the time it deserves."); } });
  // Stripe's page can take a while on a phone, so the button says what is happening, and the phone gets to know Stripe early.
  let signed = false; login.then((l) => { signed = l.loggedIn(); }).catch(() => {}); const press = $(".order-button"), face = [...press.childNodes]; const wait = (on) => { press.disabled = on; if (on) press.textContent = signed ? "One moment, opening the payment page…" : "One moment…"; else press.replaceChildren(...face); };
  // Nobody should press "Order" and be surprised by a login. Until they are logged in, the button says what really comes next.
  login.then((l) => { if (l.loggedIn()) return; const price = $("[data-price]", press); face.splice(0, face.length, document.createTextNode("Next: your free login")); if (!press.disabled) press.replaceChildren(...face); whoBox.textContent = `Two quick steps: first your free login, then you pay${price?.textContent ? " " + price.textContent : ""} on Stripe's secure page. Your order is then always on your own page.`; }).catch(() => {});
  document.head.append(Object.assign(document.createElement("link"), { rel: "preconnect", href: "https://checkout.stripe.com" }));
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); say(""); const button = $(".order-button"); if (button.disabled) return;
    const wrong = $$("[required]", form).find((i) => !i.value.trim() || !i.checkValidity()) || (($("#place").required || $("#place").value.trim()) && !places.place ? $("#place") : null);
    if (wrong) { wrong.closest(".field").classList.add("wrong"); wrong.focus(); return say(wrong.id === "country" ? "Please choose the country you live in." : wrong.id === "place" ? "Please choose the town from the list, so its exact position is known." : `Please fill in: ${$("label", wrong.closest(".field")).textContent}.`); }
    if (kind === "reading" && !read().focus.length) return say("Please choose one or two things for your reading to look at.");
    if (!$("#consent").checked) return say("Please tick the box just above the button.");
    wait(true); try { const l = await login; if (!l.loggedIn()) return toLogin(); const { url } = await l.ask({ action: "order", kind, email: field("email").value, consent: true, details: read() }); location.assign(url); } catch (err) { if (err.status === 401) return toLogin(); say(err.message); wait(false); }
  });
  addEventListener("pageshow", (e) => { if (e.persisted) wait(false); });
  if ($("#date")) $("#date").min = "1900-01-01"; preview().then(() => { if (just && !box.hidden) box.scrollIntoView({ block: "center", behavior: "instant" }); });
}

async function keepsake() {
  const title = $("[data-title]"), words = $("[data-words]"), actions = $("[data-actions]"), papers = $("[data-papers]"), link = decodeURIComponent(location.hash.slice(1)); let tries = 0;
  if (!link) { title.textContent = "This page opens from your email."; words.textContent = "Please press the button in the email we sent you."; return; }
  async function look() {
    let o; try { o = await ask({ action: "keepsake", link }); } catch (e) { title.textContent = "We couldn't open your order"; return say(e.message); }
    $("[data-product]").textContent = o.product;
    if (o.status === "waiting") { title.textContent = tries < 20 ? "Waiting for your payment…" : "We haven't seen a payment yet"; words.textContent = tries < 20 ? "This only takes a moment." : "If you have paid, please wait a minute and open this page again."; if (tries++ < 20) setTimeout(look, 2000); return; }
    for (const k of ["star", "map", "reading"]) sessionStorage.removeItem("gw-" + k);
    if (o.status === "refunded") { title.textContent = "This order was refunded"; words.textContent = "If that's a surprise, please reply to your email and we'll help."; return; }
    if (o.status === "being_written") { title.textContent = "Thank you. Your reading is with Glitter Witch."; words.textContent = `It will be with you ${o.turnaround}. We'll email you as soon as it's ready, and it will open on this same page. If you can't see our email, look in your spam folder and mark it as not spam, or its button may be switched off.`; return; }
    title.textContent = { star: "Your star is ready", map: "Your stars are ready", reading: "Your 2027 reading is ready" }[o.kind]; words.textContent = "We've emailed you this page too, so you can come back to it. If you can't see the email, look in your spam folder and mark it as not spam, or its button may be switched off. Save your pages as a PDF to keep or print."; papers.innerHTML = '<p class="quiet">Drawing your pages…</p>';
    try {
      const tools = await import("./lib/papers.js"), made = await tools.papersFor(o.kind, o.details, o.result); papers.replaceChildren(...made.map((p) => tools.show(p, 1100))); actions.hidden = false; actions.replaceChildren();
      const button = (text, does, first) => { const b = Object.assign(document.createElement("button"), { type: "button", className: "btn " + (first ? "btn-primary" : "btn-secondary"), textContent: text }); b.onclick = async () => { b.disabled = true; b.textContent = "One moment…"; say(""); try { await does(); } catch (e) { if (e.name !== "AbortError") { console.error(e); say("That didn't work on this device. Please try again, or open the email on a computer."); } } b.disabled = false; b.textContent = text; }; actions.append(b); };
      const pdfs = {}, make = async (list, name) => pdfs[name] ||= new File([await tools.pdf(list)], name + ".pdf", { type: "application/pdf" });
      const save = async (list, name) => { const f = await make(list, name), a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(f), download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
      const sets = o.kind === "reading" ? [["Save my reading", made, made[0].file]] : made.map((p) => [`Save the ${{ "Night sky poster": "poster", "Find My Star map": "star map" }[p.title] || "certificate"}`, [p], p.file]);
      // An iPhone only shows a PDF when a page tries to download one, so there the button opens the phone's own menu, with Save to Files in it.
      const canShare = !!navigator.canShare?.({ files: [new File([""], "a.pdf", { type: "application/pdf" })] }), iPhone = canShare && (/iP(hone|ad|od)/.test(navigator.userAgent) || navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
      const share = async (some) => { const files = []; for (const [, list, name] of some) files.push(await make(list, name)); try { await navigator.share({ files }); } catch (e) { if (e.name === "NotAllowedError") say("Your pages are ready now. Please press the button once more."); else throw e; } };
      if (iPhone) words.textContent = `To keep it, press ${sets.length === 1 ? "the gold button" : "a Save button"} and choose Save to Files. You can print it or send it to somebody from there too. We've emailed you this page, so you can always come back to it.`;
      sets.forEach((s, i) => button(iPhone && sets.length === 1 ? "Save or share my reading" : s[0], () => iPhone ? share([s]) : save(s[1], s[2]), !i));
      // Made ahead of time, because a phone only opens its menu straight after a press.
      const ahead = (async () => { for (const [, list, name] of sets) await make(list, name); })().catch(() => {}); if (iPhone) { const all = [...actions.children], text = all.map((b) => b.textContent); all.forEach((b) => { b.disabled = true; b.textContent = "Getting it ready…"; }); ahead.then(() => all.forEach((b, i) => { b.disabled = false; b.textContent = text[i]; })); }
      if (canShare && !(iPhone && sets.length === 1)) button("Share", () => share(sets));
      if (o.kind === "reading") { const plain = document.createElement("details"); plain.className = "sample"; plain.append(Object.assign(document.createElement("summary"), { textContent: "Read it as plain words" })); marked(o.result.reading).forEach((l) => l.kind === "page" || plain.append(Object.assign(document.createElement({ head: "h3", small: "h4" }[l.kind] || "p"), { textContent: (l.kind === "point" ? "✦ " : "") + l.text }))); papers.after(plain); }
    } catch (e) { console.error(e); papers.replaceChildren(); say("Your order is safe, but the pages couldn't be drawn on this device. Please try again, or open the email on another phone or computer."); }
  }
  look();
}
