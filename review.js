// Where a customer writes their review. It opens from the button in their email.
import { ask } from "./shop.js"; import { starsOf } from "./reviews.js";
const room = document.querySelector("[data-review]"), title = document.querySelector("[data-title]"), words = document.querySelector("[data-words]"), eyebrow = document.querySelector("[data-product]");
const el = (tag, how = {}, ...kids) => { const e = Object.assign(document.createElement(tag), how); e.append(...kids.filter((k) => k != null)); return e; };
const hash = decodeURIComponent(location.hash.slice(1)), no = hash.startsWith("no."), link = no ? hash.slice(3) : hash, SAYS = ["", "Not for me", "Could be better", "It was good", "Really good", "I loved it"];
const head = (t, w) => { title.textContent = t; words.textContent = w; }, note = el("p", { className: "shop-message", hidden: true }); note.setAttribute("role", "alert"); const say = (t) => { note.textContent = t; note.hidden = !t; if (t) note.scrollIntoView({ block: "center", behavior: "smooth" }); };
const button = (text, does, first) => { const b = el("button", { type: "button", className: "btn " + (first ? "btn-primary" : "btn-secondary"), textContent: text }); b.onclick = async () => { b.disabled = true; say(""); try { await does(b); } catch (e) { say(e.message); } b.disabled = false; }; return b; };
const written = (r) => el("article", { className: "review" }, starsOf(r.stars), el("p", { className: "review-words", textContent: r.words }), el("p", { className: "review-who" }, el("b", { textContent: r.named && r.name ? r.name : "A Glitter Witch customer" })), r.reply ? el("div", { className: "review-reply" }, el("b", { textContent: "Glitter Witch replied" }), el("p", { textContent: r.reply })) : null);

function form(r) {
  head(r.name ? `What did you think, ${r.name}?` : "What did you think?", "Choose your stars and write a few honest words. Good or bad, it all helps."); let stars = 0;
  const says = el("p", { className: "star-says", textContent: "Tap a star" }), picks = [1, 2, 3, 4, 5].map((n) => { const i = el("input", { type: "radio", name: "stars", value: n }); i.setAttribute("aria-label", `${n} star${n === 1 ? "" : "s"}: ${SAYS[n]}`); i.onchange = () => { stars = n; say(""); says.textContent = SAYS[n]; picks.forEach((p, k) => p.classList.toggle("on", k < n)); }; return el("label", {}, i, el("span", { textContent: "★", ariaHidden: "true" })); });
  const area = el("textarea", { id: "words", maxLength: 800, rows: 5 }), who = (value, text, checked) => el("label", {}, el("input", { type: "radio", name: "who", value, checked }), text), pickStars = el("fieldset", { className: "star-pick" }, el("legend", { textContent: "Your stars" }), el("div", {}, ...picks), says);
  const names = r.name ? el("fieldset", { className: "focus" }, el("legend", { textContent: "How should we show you?" }), who("name", `${r.name} (first name only)`, true), who("none", "A Glitter Witch customer", false)) : null;
  room.replaceChildren(el("div", { className: "shop-form" }, pickStars, el("div", { className: "field" }, el("label", { htmlFor: "words", textContent: "Your review" }), area, el("small", { textContent: "Please leave out anything private, such as your address or birth details." })), names, note,
    button("Send my review", async () => { if (!stars) return say("Please choose how many stars."); if (!area.value.trim()) { area.focus(); return say("Please write a few words first."); } show(await ask({ action: "review.write", link, stars, words: area.value, named: !!room.querySelector("[value=name]:checked") }), true); }, true),
    el("p", { className: "quiet" }, "Glitter Witch reads every review before it goes on the website. Your email and full name are never shown. ", el("a", { href: "policies.html#reviews", textContent: "How reviews work" }))));
  room.querySelector(".shop-form > .btn").classList.add("order-button");
}
function show(r, fresh) {
  eyebrow.textContent = r.product; if (["asked", "no_thanks", "taken_back"].includes(r.state)) return form(r);
  if (r.state === "to_check") head("Thank you", "Glitter Witch has your review and reads every one before it goes on the website."); if (r.state === "shown") head("Your review is on the website", "Thank you for helping other people choose."); if (r.state === "turned_down") head("We couldn't show your review", `The reason: ${r.reason[0].toLowerCase()}${r.reason.slice(1)}. You're welcome to take it back and write it again.`);
  let sure = false; const back = button("Take my review back", async () => { if (!sure) { sure = true; back.textContent = "Yes, take it back"; return; } show(await ask({ action: "review.back", link })); });
  room.replaceChildren(written(r), note, el("div", { className: "button-row" }, el("a", { className: "btn btn-primary", href: "index.html", textContent: "Visit Glitter Witch" }), back), el("p", { className: "quiet", textContent: "It's your review. You can take it back or change it here whenever you like." })); if (fresh) scrollTo({ top: 0, behavior: "smooth" });
}
if (!link) head("This page opens from your email", "Please press the button in the email we sent you.");
else try {
  if (no) { await ask({ action: "review.stop", link }); head("That's no problem", "We won't ask you again. Thank you for choosing Glitter Witch."); room.replaceChildren(el("div", { className: "button-row" }, el("a", { className: "btn btn-secondary", href: "index.html", textContent: "Visit Glitter Witch" }))); }
  else show(await ask({ action: "review.open", link }));
} catch (e) { head("That didn't open", e.message); }
