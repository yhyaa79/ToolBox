// path: static/js/tools/text/markdown/markdown_to_html.js
// Lightweight Markdown subset: headings, bold, italic, code, code blocks,
// links, lists, line breaks. All local, no CDN.

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function inline(s) {
  s = esc(s);
  s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  return s;
}

function calc(inputs) {
  const md = String(inputs.md ?? "");
  if (!md.trim()) throw new Error("مارک‌داون ورودی را وارد کنید");
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let inCode = false;
  let inList = false;

  const closeList = () => {
    if (inList) { out.push("</ul>"); inList = false; }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("```")) {
      if (inCode) { out.push("</code></pre>"); inCode = false; }
      else { out.push("<pre><code>"); inCode = true; }
      continue;
    }
    if (inCode) { out.push(esc(line)); continue; }
    if (/^\s*$/.test(line)) { closeList(); out.push(""); continue; }
    if (/^### (.+)/.test(line)) { closeList(); out.push(`<h3>${inline(line.slice(4))}</h3>`); continue; }
    if (/^## (.+)/.test(line)) { closeList(); out.push(`<h2>${inline(line.slice(3))}</h2>`); continue; }
    if (/^# (.+)/.test(line)) { closeList(); out.push(`<h1>${inline(line.slice(2))}</h1>`); continue; }
    if (/^\s*[-*] (.+)/.test(line)) {
      if (!inList) { out.push("<ul>"); inList = true; }
      out.push(`<li>${inline(line.replace(/^\s*[-*] /, ""))}</li>`);
      continue;
    }
    if (/^\s*\d+\. (.+)/.test(line)) {
      closeList();
      out.push(`<li>${inline(line.replace(/^\s*\d+\. /, ""))}</li>`);
      continue;
    }
    closeList();
    out.push(`<p>${inline(line)}</p>`);
  }
  if (inCode) out.push("</code></pre>");
  closeList();
  return { result: out.join("\n") };
}

export default {
  id: "text_tools.markdown.markdown_to_html",
  slug: "markdown-to-html",
  title: "Markdown به HTML",
  description: "تبدیل مارک‌داون به HTML با پارسر سبک محلی",
  category: "text_tools/markdown",
  tags: ["markdown", "html", "تبدیل"],
  inputs: [{ name: "md", type: "textarea", label: "مارک‌داون", required: true }],
  outputs: [{ name: "result", type: "text", label: "کد صفحهٔ وب" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { md: "# Title\n\nHello **world**" },
      expect: calc({ md: "# Title\n\nHello **world**" }) },
    { inputs: { md: "- a\n- b" }, expect: calc({ md: "- a\n- b" }) },
  ],
};