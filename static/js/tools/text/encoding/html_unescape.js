// path: static/js/tools/text/encoding/html_unescape.js
function calc(inputs) {
  const text = String(inputs.text ?? "");
  if (!text) throw new Error("متن را وارد کنید");
  return {
    result: text
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'"),
  };
}

export default {
  id: "text_tools.encoding.html_unescape",
  slug: "html-unescape",
  title: "رمزگشایی HTML",
  description: "تبدیل entity به کاراکتر اصلی",
  category: "text_tools/encoding",
  tags: ["html", "unescape", "entity"],
  inputs: [{ name: "text", type: "textarea", label: "ورودی HTML entity", required: true }],
  outputs: [{ name: "result", type: "text", label: "متن" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { text: "&lt;div&gt;x&lt;/div&gt;" }, expect: calc({ text: "&lt;div&gt;x&lt;/div&gt;" }) },
    { inputs: { text: "a &amp; b" }, expect: calc({ text: "a &amp; b" }) },
  ],
};