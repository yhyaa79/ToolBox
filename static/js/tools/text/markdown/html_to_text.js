// path: static/js/tools/text/markdown/html_to_text.js
function calc(inputs) {
  const html = String(inputs.html ?? "");
  if (!html.trim()) throw new Error("HTML ورودی را وارد کنید");
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script, style").forEach((el) => el.remove());
  const text = (doc.body.textContent || "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n\n")
    .trim();
  return { result: text };
}

export default {
  id: "text_tools.markdown.html_to_text",
  slug: "html-to-text",
  title: "HTML به متن",
  description: "استخراج متن خالص از HTML",
  category: "text_tools/markdown",
  tags: ["html", "text", "استخراج"],
  inputs: [{ name: "html", type: "textarea", label: "HTML ورودی", required: true }],
  outputs: [{ name: "result", type: "text", label: "متن" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { html: "<div>Hello <b>world</b>!</div>" },
      expect: calc({ html: "<div>Hello <b>world</b>!</div>" }) },
    { inputs: { html: "<p>a</p><p>b</p>" }, expect: calc({ html: "<p>a</p><p>b</p>" }) },
  ],
};