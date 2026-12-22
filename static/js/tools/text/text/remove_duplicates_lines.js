// path: static/js/tools/text/text/remove_duplicates_lines.js
function calc(inputs) {
  const text = String(inputs.text ?? "");
  if (!text) throw new Error("متن را وارد کنید");
  const caseSensitive = inputs.case_sensitive !== false;
  const seen = new Set();
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const key = caseSensitive ? line : line.toLowerCase();
    if (!seen.has(key)) { seen.add(key); out.push(line); }
  }
  return { result: out.join("\n") };
}

export default {
  id: "text_tools.text.remove_duplicates_lines",
  slug: "remove-duplicates-lines",
  title: "حذف خطوط تکراری",
  description: "حذف خطوط تکراری با حفظ ترتیب",
  category: "text_tools/text",
  tags: ["تکراری", "خط", "unique"],
  inputs: [
    { name: "text", type: "textarea", label: "متن (چندخطی)", required: true },
    { name: "case_sensitive", type: "checkbox", label: "حساس به حروف بزرگ/کوچک", required: false },
  ],
  outputs: [{ name: "result", type: "text", label: "نتیجه" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { text: "a\nb\na\nc", case_sensitive: true },
      expect: calc({ text: "a\nb\na\nc", case_sensitive: true }) },
  ],
};