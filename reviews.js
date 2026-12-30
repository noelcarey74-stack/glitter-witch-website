// Approved reviews, on the home page and beside the product they're about. Until there is one, nothing shows at all.
import { ask } from "./shop.js";
const el = (tag, how = {}, ...kids) => { const e = Object.assign(document.createElement(tag), how); e.append(...kids.filter((k) => k != null)); return e; };
export const starsOf = (n) => { const s = el("p", { className: "review-stars" }, "★".repeat(n), el("i", { textContent: "★".repeat(5 - n) })); s.setAttribute("role", "img"); s.setAttribute("aria-label", `${n} star${n === 1 ? "" : "s"} out of 5`); return s; };
const room = document.querySelector("[data-reviews]");
if (room && window.GW?.api) try {
  const only = room.dataset.reviews, all = (await ask({ action: "reviews" })).reviews.filter((r) => !only || r.kind === only);
  if (all.length) {
    const month = (t) => new Date(t).toLocaleDateString("en-IE", { month: "long", year: "numeric" }), card = (r) => el("article", { className: "review" }, starsOf(r.stars), el("p", { className: "review-words", textContent: r.words }), el("p", { className: "review-who" }, el("b", { textContent: r.name || "A Glitter Witch customer" }), el("span", { textContent: `✓ Verified customer · ${only ? "" : r.product + " · "}${month(r.at)}` })), r.reply ? el("div", { className: "review-reply" }, el("b", { textContent: "Glitter Witch replied" }), el("p", { textContent: r.reply })) : null);
    const list = el("div", { className: "review-list" }), more = el("button", { type: "button", className: "btn btn-secondary", textContent: "Show more reviews" }); let n = 0;
    const next = () => { list.append(...all.slice(n, n + 6).map(card)); n += 6; more.hidden = n >= all.length; }; more.onclick = next; next();
    room.append(el("div", { className: "container" }, el("div", { className: "section-heading" }, el("div", { className: "eyebrow", textContent: "From our customers" }), el("h2", { textContent: "What our customers say." })), list, el("div", { className: "button-row review-more" }, more), el("p", { className: "quiet review-how" }, "Only people who have bought from us can leave a review. ", el("a", { href: "policies.html#reviews", textContent: "How reviews work" })))); room.hidden = false;
  }
} catch (e) { console.error("Reviews not shown", e.message); }
