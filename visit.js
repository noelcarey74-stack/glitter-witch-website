// Adds one to today's count when somebody arrives from outside, and says which site sent them. Nothing about the person is sent or kept, and nothing is saved on their phone.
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
if (typeof document !== "undefined" && window.GW?.api) {
  let staff = false; try { staff = !!JSON.parse(sessionStorage.getItem("gw-login"))?.staff; } catch {}
  const from = cameFrom({ agent: navigator.userAgent, referrer: document.referrer, host: location.hostname, search: location.search, move: performance.getEntriesByType?.("navigation")[0]?.type, staff, robot: navigator.webdriver });
  if (from) fetch(window.GW.api, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "visit", from }) }).catch(() => {});
}
