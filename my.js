// The customer's own page: every order in one place. No password: a button sent to their email signs them in.
import { ask } from "./shop.js";
const $ = (s) => document.querySelector(s), title = $("[data-title]"), words = $("[data-words]"), room = $("[data-my]"), box = $(".shop-message"), KEEP = "gw-my";
const el = (tag, how = {}, ...kids) => { const e = Object.assign(document.createElement(tag), how); e.append(...kids.filter((k) => k != null)); return e; };
const say = (t) => { box.textContent = t || ""; box.hidden = !t; };
// Private windows can refuse storage. The page still works, it just won't remember them.
const kept = { get: () => { try { return localStorage.getItem(KEEP); } catch { return null; } }, set: (v) => { try { v ? localStorage.setItem(KEEP, v) : localStorage.removeItem(KEEP); } catch {} } };

function signIn(note) {
  title.textContent = "Everything you've ordered, in one place"; words.textContent = "Type the email address you ordered with and we'll send you a button to open your page. No password needed."; say(note);
  const email = el("input", { type: "email", id: "email", autocomplete: "email", inputMode: "email", required: true, maxLength: 200 }), button = el("button", { className: "btn btn-primary order-button", textContent: "Email me my button" });
  const form = el("form", { className: "shop-form", noValidate: true }, el("div", { className: "field" }, el("label", { htmlFor: "email", textContent: "Your email address" }), email), button);
  form.onsubmit = async (e) => { e.preventDefault(); say(""); button.disabled = true; try { await ask({ action: "my.link", email: email.value }); sent(email.value.trim()); } catch (err) { say(err.message); button.disabled = false; } };
  room.replaceChildren(form);
}
function sent(email) {
  title.textContent = "Please check your email"; words.textContent = `If you've ordered with ${email}, an email is on its way with a button and a code. Press the button, or type the code here. If you can't see it, look in your spam folder: buttons are often switched off in there, but the code still works.`;
  const code = el("input", { type: "text", id: "code", autocomplete: "one-time-code", autocapitalize: "characters", spellcheck: false, required: true, maxLength: 12, placeholder: "ABCD-2345" }), button = el("button", { className: "btn btn-primary order-button", textContent: "Open my page" });
  const form = el("form", { className: "shop-form", noValidate: true }, el("div", { className: "field" }, el("label", { htmlFor: "code", textContent: "The code from the email" }), code, el("small", { textContent: "It lasts half an hour. We send one email every ten minutes at most, so there's no need to ask twice." })), button);
  form.onsubmit = async (e) => { e.preventDefault(); say(""); if (!code.value.trim()) return say("Please type the code from the email."); button.disabled = true; try { await show({ email, code: code.value }); } finally { button.disabled = false; } };
  room.replaceChildren(form, el("div", { className: "button-row", style: "margin-top:1.4rem" }, Object.assign(el("button", { type: "button", className: "btn btn-secondary", textContent: "Try another email" }), { onclick: () => signIn() })));
}
async function show(how) {
  let a; if (!how.code) { title.textContent = "Opening your page…"; words.textContent = ""; }
  try { a = await ask({ action: "my.open", ...how }); } catch (e) { if (how.code) return say(e.message); if (e.status === 401) { kept.set(null); return signIn(how.link ? e.message : ""); } title.textContent = "We couldn't open your page"; say(e.message); return room.replaceChildren(el("div", { className: "button-row" }, Object.assign(el("button", { type: "button", className: "btn btn-primary", textContent: "Try again" }), { onclick: () => show(how) }))); }
  kept.set(a.pass); say(""); title.textContent = "Your orders"; words.textContent = `Signed in as ${a.email}`;
  const when = (t) => new Date(t).toLocaleDateString("en-IE", { day: "numeric", month: "long", year: "numeric" });
  room.replaceChildren(a.orders.length ? el("ul", { className: "my-orders" }, ...a.orders.map((o) => el("li", {}, el("h2", { textContent: `${o.product}: ${o.who}` }), el("p", { textContent: `${when(o.paid_at)} · €${(o.cents / 100).toFixed(2)} · Order ${o.number}` }), o.link ? el("a", { className: "btn btn-primary", href: o.link, textContent: "Open and download" }) : el("p", { textContent: o.status === "refunded" ? "Refunded" : `Not ready to open yet. Glitter Witch is finishing your reading, and it will be with you ${a.turnaround}. We'll email you, and your download button will appear here.` })))) : el("p", { className: "quiet", textContent: "There are no orders here yet." }),
    el("div", { className: "button-row" }, el("a", { className: "btn btn-secondary", href: "stars.html", textContent: "Order something new" }), Object.assign(el("button", { type: "button", className: "btn btn-secondary", textContent: "Sign out" }), { onclick: () => { kept.set(null); signIn(); } })));
}
function start() { const link = decodeURIComponent(location.hash.slice(1)); if (link) history.replaceState(null, "", location.pathname); if (link) show({ link }); else if (kept.get()) show({ pass: kept.get() }); else signIn(); }
addEventListener("hashchange", () => location.hash && start()); start();
