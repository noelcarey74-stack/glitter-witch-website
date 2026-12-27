// One login for everybody: customers go to their own page, Glitter Witch's two addresses go to the desk. The same login works in the app.
import { ask as plain } from "./shop.js";
const G = window.GW || {}, AUTH = (G.signIn || "").replace(/\/token\?.*$/, ""), KEEP = "gw-login";
const el = (tag, how = {}, ...kids) => { const e = Object.assign(document.createElement(tag), how); e.append(...kids.filter((k) => k != null)); return e; };
// Private windows can refuse storage. The login still works, it just won't be remembered.
let mine = null; const boxes = () => { try { return [sessionStorage, localStorage]; } catch { return []; } };
const read = () => { if (mine) return mine; for (const b of boxes()) try { const s = JSON.parse(b.getItem(KEEP)); if (s) return mine = s; } catch {} return null; };
/** Customers stay logged in on their own phone. The desk is forgotten when the window closes. */
function keep(s) { mine = s; for (const b of boxes()) try { b.removeItem(KEEP); } catch {} if (s) try { (s.staff ? sessionStorage : localStorage).setItem(KEEP, JSON.stringify(s)); } catch {} }
async function auth(path, body, token) {
  let r; try { r = await fetch(AUTH + path, { method: "POST", headers: { "Content-Type": "application/json", ...(G.key ? { apikey: G.key } : {}), ...(token ? { Authorization: "Bearer " + token } : {}) }, body: JSON.stringify(body) }); } catch { throw new Error("We can't reach Glitter Witch just now. Please check your connection and try again."); }
  const a = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(a.msg || a.message || ""), { status: r.status, code: a.error_code }); return a;
}
const taken = (a, was = {}) => ({ ...was, token: a.access_token, again: a.refresh_token, until: Date.now() + (a.expires_in || 3600) * 1000 });
let renewing; const renew = () => renewing ||= (async () => { const s = read(); if (!s?.again) return false; try { keep(taken(await auth("/token?grant_type=refresh_token", { refresh_token: s.again }), s)); return true; } catch (e) { if (e.status) { keep(null); return false; } throw e; } finally { renewing = null; } })();
export const loggedIn = () => !!read();
/** Asks the shop as whoever is logged in, quietly renewing the login when its hour is up. */
export async function ask(body) {
  let s = read(); if (s?.token && s.until < Date.now() + 6e4) { await renew(); s = read(); } const go = (x) => plain(x?.pass ? { ...body, pass: x.pass } : body, x?.token);
  try { return await go(s); } catch (e) { if (e.status !== 401 || !s?.again || !await renew()) { if (e.status === 401) keep(null); throw e; } return go(read()); }
}
export function logOut() { const s = read(); keep(null); if (s?.token) auth("/logout?scope=local", {}, s.token).catch(() => {}); location.href = "login.html"; }
/** An emailed button or code does the same job as a password, for customers only. */
export async function openWith(how) { const a = await plain({ action: "my.open", ...how }); keep({ pass: a.pass }); }

const room = document.querySelector("[data-login]");
/** Somebody halfway through an order goes back to it. Remembered for a day, in case the confirming email opens a new window. */
const PAGES = { star: "name-a-star.html", map: "print-your-stars.html", reading: "readings.html" };
const buying = () => { let k = new URLSearchParams(location.search).get("for"); if (!k) try { const w = JSON.parse(localStorage.getItem("gw-waiting")); if (w?.at > Date.now() - 864e5) k = w.kind; } catch {} return Object.hasOwn(PAGES, k || "") ? PAGES[k] : ""; };
async function onward() { const a = await ask({ action: "me.open" }); if (a.staff) keep({ ...read(), staff: true }); location.replace(a.staff ? "desk.html" : buying() ? buying() + "?in=1" : "my.html"); }
async function start() { if (loggedIn()) try { return await onward(); } catch (e) { if (e.status !== 401) { login(); return tell(e.message); } } if (new URLSearchParams(location.search).has("for")) join(); else login(); }
function tell(t, good) { const p = room.querySelector(".tell") || room.querySelector("form").appendChild(el("p")); p.className = "tell " + (good ? "good" : "shop-message"); p.setAttribute("role", good ? "status" : "alert"); p.textContent = t; }
const field = (label, input, note) => el("div", { className: "field" }, el("label", { htmlFor: input.id, textContent: label }), input, note ? el("small", { textContent: note }) : null);
const mail = (value) => el("input", { type: "email", id: "email", autocomplete: "username", inputMode: "email", required: true, maxLength: 200, value: value || "" });
const word = (how) => el("input", { type: "password", id: "password", autocomplete: how, required: true, maxLength: 72 });
const link = (text, does) => { const b = el("button", { type: "button", className: "text-button", textContent: text }); b.onclick = async () => { b.disabled = true; try { await does(); } catch (e) { tell(e.message || "That didn't go through. Please try again."); } b.disabled = false; }; return b; };
function form(title, words, fields, button, does, ...more) {
  const go = el("button", { className: "btn btn-primary order-button", textContent: button }), f = el("form", { className: "shop-form", noValidate: true }, ...fields, go, ...more);
  f.onsubmit = async (e) => { e.preventDefault(); const bad = [...f.querySelectorAll("input")].find((i) => !i.checkValidity()); if (bad) { bad.focus(); return tell(bad.type === "email" ? "Please check your email address." : bad.type === "password" ? "Please type your password." : "Please type the code from the email."); } go.disabled = true; try { await does(); } catch (x) { tell(x.message || "That didn't go through. Please try again."); } go.disabled = false; };
  room.replaceChildren(el("div", { className: "section-heading" }, el("div", { className: "eyebrow", textContent: "Your own page" }), el("h1", { textContent: title }), el("p", { textContent: words })), f); return f;
}
function login(was) {
  const email = mail(was), pass = word("current-password"), typed = () => { if (email.value.trim() && email.checkValidity()) return email.value.trim(); email.focus(); throw new Error("Type your email address first, then press that again."); };
  form("Log in", buying() ? "Then you'll go straight back to your order. Everything you typed is kept." : "One login for your readings, your stars and your messages. If you have the Glitter Witch app, use the same one.", [field("Email address", email), field("Password", pass)], "Log in", async () => {
    try { keep(taken(await auth("/token?grant_type=password", { email: email.value.trim(), password: pass.value }))); } catch (e) { throw new Error(e.code === "email_not_confirmed" ? "Please press the button in the email we sent you first. It may be in your spam folder." : e.status === 429 ? "That's a lot of tries. Please wait a few minutes, then try again." : e.status >= 400 && e.status < 500 ? "That email or password isn't right." : e.message); }
    await onward();
  }, link("Forgot your password?", async () => { try { await auth("/recover", { email: typed() }); } catch (e) { if (e.status === 429) throw new Error("An email was sent a moment ago. Please wait a minute, then try again."); throw e; } tell("If that address has a login, an email is on its way with a button to choose a new password. Please check your spam folder too.", true); }),
  link("New here? Make your login", () => join(email.value.trim())), link("Ordered already? Email me a code instead", async () => { const e = typed(); await plain({ action: "my.link", email: e }); code(e); }));
  if (G.practice) room.querySelector("form").append(el("p", { className: "quiet", textContent: "To try it: mary@example.com is a customer, carol@example.com is the desk. The password for both is the word practice." }));
}
function join(was) {
  const email = mail(was), pass = word("new-password"); pass.minLength = 6;
  form(buying() ? "Nearly there. Make your login" : "Make your login", buying() ? "It's free, and it keeps everything you buy on your own page, so you can open it any time. Then you'll go straight back to your order." : "Use the same email address you order with, and everything you've ordered will be there.", [field("Email address", email), field("Choose a password", pass, "At least 6 characters.")], "Make my login", async () => {
    if (pass.value.length < 6) throw new Error("Your password must be at least 6 characters.");
    try { await auth("/signup", { email: email.value.trim(), password: pass.value }); } catch (e) { throw new Error(e.code === "weak_password" ? "Please choose a stronger password." : e.code === "user_already_exists" ? "That address already has a login. Please log in instead." : e.status === 429 ? "An email was sent a moment ago. Please wait a minute, then try again." : "That didn't go through. Please try again."); }
    const to = email.value.trim(); login(to); tell(`We've sent an email to ${to}. Press the button in it, then come back and log in. Look in your spam folder too, and mark it as not spam if it's there. If you already had a login, just use that.`, true);
  }, link("I already have a login", () => login(email.value.trim())));
}
function code(email) {
  const c = el("input", { type: "text", id: "code", autocomplete: "one-time-code", autocapitalize: "characters", spellcheck: false, required: true, maxLength: 12, placeholder: "ABCD-2345" });
  form("Check your email", `If you've ordered with ${email}, a code is on its way. If you can't see it, look in your spam folder.`, [field("The code from the email", c, "It lasts half an hour. We send one every ten minutes at most, so there's no need to ask twice.")], "Open my page", async () => { await openWith({ email, code: c.value }); await onward(); }, link("Back to log in", () => login(email)));
}
if (room) start();
