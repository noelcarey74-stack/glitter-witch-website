// The few marks Carol can use in a reading: ## heading, ### small heading, * bullet point, and --- by itself for a new page.
// A phone often turns --- into one long dash, so a line of nothing but dashes counts, however many there are.
export function lines(text) {
  return text.trim().split(/\n+/).map((l) => l.trim()).filter(Boolean).map((l) => {
    if (/^[-–—][-–—\s]*$/.test(l)) return { kind: "page", text: "" };
    const m = /^(#{2,3}|[*•-])\s+(.+)$/.exec(l); return m ? { kind: m[1] === "##" ? "head" : m[1] === "###" ? "small" : "point", text: m[2] } : { kind: "words", text: l };
  });
}
