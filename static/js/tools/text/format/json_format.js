// path: static/js/tools/text/format/json_format.js
function calc(inputs) {
  const text = String(inputs.text ?? "").trim();
  if (!text) throw new Error("متن JSON را وارد کنید");
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    let lineInfo = "";
    const mLine = e.message && e.message.match(/line (\d+)/i);
    const mPos = e.message && e.message.match(/position (\d+)/);
    if (mLine) lineInfo = ` (خط ${mLine[1]})`;
    else if (mPos) {
      const pos = parseInt(mPos[1], 10);
      const line = text.slice(0, pos).split("\n").length;
      lineInfo = ` (خط ${line})`;
    }
    throw new Error(`JSON نامعتبر${lineInfo}: ${e.message}`);
  }
  const mode = inputs.mode || "pretty";
  const result = mode === "minify"
    ? JSON.stringify(parsed)
    : JSON.stringify(parsed, null, 2);
  return { result };
}

export default {
  id: "text_tools.format.json_format",
  slug: "json-format",
  title: "فرمت JSON",
  description: "زیبا یا فشرده کردن JSON با اعتبارسنجی و شماره خط",
  category: "text_tools/format",
  tags: ["json", "فرمت", "زیبا"],
  inputs: [
    { name: "text", type: "textarea", label: "JSON ورودی", required: true },
    {
      name: "mode", type: "select", label: "حالت", required: true,
      options: [
        { value: "pretty", label: "زیبا (تورفتگی)" },
        { value: "minify", label: "فشرده" },
      ],
    },
  ],
  outputs: [{ name: "result", type: "text", label: "دادهٔ ساختاریافته" }],
  acceptsChain: ["json", "text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { text: '{"a":1,"b":2}', mode: "pretty" },
      expect: calc({ text: '{"a":1,"b":2}', mode: "pretty" }) },
    { inputs: { text: '[1,2,3]', mode: "minify" },
      expect: calc({ text: '[1,2,3]', mode: "minify" }) },
  ],
};