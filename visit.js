// Adds to today's totals: pages opened, our own buttons pressed, and which site sent them. Nothing about the person is sent or kept, and nothing is saved on a visitor's phone.
const ROBOT = /bot|crawl|spider|headless|lighthouse|inspectiontool|googleother|externalhit|preview/i;
const INSIDE = [["instagram", /Instagram/], ["facebook", /FBAN|FBAV|FB_IAB/], ["tiktok", /musical_ly|Bytedance|TikTok/i], ["snapchat", /Snapchat/]];
const FROM = [["instagram", /(^|\.)instagram\.com$/], ["facebook", /(^|\.)(facebook\.com|fb\.me|messenger\.com)$/], ["tiktok", /(^|\.)tiktok\.com$/], ["snapchat", /(^|\.)snapchat\.com$/], ["search", /(^|\.)(google\.[a-z.]+|com\.google\.android\.googlequicksearchbox|bing\.com|duckduckgo\.com|search\.yahoo\.com|ecosia\.org)$/]];
/** Where a visit came from, or null when it isn't a new visit: moving about the site, coming back from paying, going back or refreshing, robots, and whoever is logged in to the desk. */
export function cameFrom({ agent = "", referrer = "", host, search = "", move = "navigate", staff = false, robot = false }) {
  if (staff || robot || ROBOT.test(agent.replace(/cubot/gi, "")) || !["navigate", "prerender"].includes(move)) return null;
  let from = ""; try { from = new URL(referrer).hostname.toLowerCase(); } catch {}
  const bare = (h) => h.replace(/^www\./, ""), q = new URLSearchParams(search); if (from && (bare(from) === bare(host) || from === "checkout.stripe.com") || q.has("back") || q.has("in")) return null;
  return (INSIDE.find(([, r]) => r.test(agent)) || FROM.find(([, r]) => r.test(from)) || (q.has("fbclid") ? ["facebook"] : ["other"]))[0];
}
const PLACES = ["facebook", "instagram", "tiktok", "snapchat", "search", "other"];
export const PAGES = ["index", "stars", "readings", "name-a-star", "print-your-stars", "books", "about", "qualifications", "guidance", "faq", "contact", "policies"];
/** "/books.html" and "/books" are both the books page; "/" is home; anything private is null. */
export const pageOf = (path) => { const n = path.split("/").pop().replace(/\.html$/, "") || "index"; return PAGES.includes(n) ? n : null; };
export const deviceOf = (agent = "", touch = 0) => /iPad|Tablet|Silk/.test(agent) || /Android/.test(agent) && !/Mobile/.test(agent) || /Macintosh/.test(agent) && touch > 1 ? "tablet" : /iPhone|iPod|Android|Mobile/.test(agent) ? "phone" : "computer";
/** What opening this page counts as, or null when it isn't a new look: a refresh, going back, coming back from paying or logging in, robots and the desk. */
export function look({ path, touch, ...v }) {
  const page = pageOf(path), q = new URLSearchParams(v.search || ""), { agent = "", host, move = "navigate", staff = false, robot = false } = v;
  if (!page || staff || robot || ROBOT.test(agent.replace(/cubot/gi, "")) || !["navigate", "prerender"].includes(move) || q.has("back") || q.has("in")) return null;
  const arrive = cameFrom(v); if (arrive) return { page, from: arrive, arrive: true, device: deviceOf(agent, touch) };
  let was; try { was = new URL(v.referrer); } catch {} if (!was || was.hostname.replace(/^www\./, "") !== host.replace(/^www\./, "")) return null;
  const came = pageOf(was.pathname), via = q.get("via"); return { page, from: PLACES.includes(via) ? via : "site", ...(came && came !== page ? { came } : {}) };
}
/** Which of our buttons a link is: a book on Amazon, or the email address. */
export const pressed = (href) => /^https:\/\/www\.amazon\.(ie|co\.uk)\/dp\/(\w{10})/.exec(href)?.[2] || (/^mailto:/.test(href) ? "email" : null);
if (typeof document !== "undefined" && window.GW?.api) {
  // The phones and computers the desk is used on never count, logged in or not.
  let staff = false; try { staff = !!JSON.parse(sessionStorage.getItem("gw-login"))?.staff || localStorage.getItem("gw-desk-here") === "1"; } catch {}
  const v = { agent: navigator.userAgent, touch: navigator.maxTouchPoints, referrer: document.referrer, host: location.hostname, path: location.pathname, search: location.search, move: performance.getEntriesByType?.("navigation")[0]?.type, staff, robot: navigator.webdriver };
  const tell = (b) => fetch(window.GW.api, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).catch(() => {}), seen = look(v);
  let zone; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {}
  if (seen) tell({ action: "seen", ...seen, ...(seen.arrive ? { zone } : {}) }); // The shop turns the time zone into a country, and keeps only that.
  const here = new URL(location.href); if (here.searchParams.has("via")) { here.searchParams.delete("via"); history.replaceState(history.state, "", here); }
  const still = !staff && !navigator.webdriver && !ROBOT.test(navigator.userAgent.replace(/cubot/gi, "")), from = seen?.from || "site";
  if (still) {
    const click = (e) => {
      if (e.type === "auxclick" && e.button !== 1) return; const a = e.target.closest?.("a[href]"); if (!a) return; const what = pressed(a.href); if (what) return void tell({ action: "click", what, from });
      // Where they first came from goes along in the link, so nothing has to be saved on their phone. The next page takes it out of its address again.
      const to = new URL(a.href), page = to.host === location.host && pageOf(to.pathname); if (!page || from === "site" || page === pageOf(location.pathname)) return;
      const was = a.getAttribute("href"); to.searchParams.set("via", from); a.href = to; setTimeout(() => a.setAttribute("href", was));
    };
    document.addEventListener("click", click); document.addEventListener("auxclick", click);
    // The order button counts once for each time the page is opened, and not again after coming back from logging in or paying.
    const kind = document.querySelector("main")?.dataset.kind, form = ["star", "map", "reading"].includes(kind) && document.querySelector(".shop-form"), back = new URLSearchParams(v.search); if (form && !back.has("in") && !back.has("back")) form.addEventListener("submit", () => tell({ action: "click", what: "order-" + kind, from }), { once: true });
  }
}
