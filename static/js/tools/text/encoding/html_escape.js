// path: static/js/tools/text/encoding/html_escape.js
function calc(inputs) {
  const text = String(inputs.text ?? "");
  if (!text) throw new Error("متن را وارد کنید");
  return {
    result: text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;"),
  };
}

export default {
  id: "text_tools.encoding.html_escape",
  slug: "html-escape",
  title: "فرار HTML",
  description: "تبدیل کاراکترهای خاص به entity",
  category: "text_tools/encoding",
  tags: ["html", "escape", "entity"],
  inputs: [{ name: "text", type: "textarea", label: "متن ورودی", required: true }],
  outputs: [{ name: "result", type: "text", label: "کد صفحهٔ وب" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { text: "<div>a & b</div>" }, expect: calc({ text: "<div>a & b</div>" }) },
    { inputs: { text: "\"quote\" 'apos'" }, expect: calc({ text: "\"quote\" 'apos'" }) },
  ],
};