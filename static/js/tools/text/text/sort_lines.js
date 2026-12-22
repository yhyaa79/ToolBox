// path: static/js/tools/text/text/sort_lines.js
function calc(inputs) {
  const text = String(inputs.text ?? "");
  if (!text) throw new Error("متن را وارد کنید");
  const mode = inputs.mode || "asc";
  const numeric = inputs.numeric === true;
  const lines = text.split(/\r?\n/);
  lines.sort((a, b) => {
    let cmp;
    if (numeric) {
      const na = parseFloat(a), nb = parseFloat(b);
      cmp = (Number.isFinite(na) ? na : 0) - (Number.isFinite(nb) ? nb : 0);
    } else {
      cmp = a.localeCompare(b, "fa");
    }
    return mode === "desc" ? -cmp : cmp;
  });
  return { result: lines.join("\n") };
}

export default {
  id: "text_tools.text.sort_lines",
  slug: "sort-lines",
  title: "مرتب‌سازی خطوط",
  description: "مرتب‌سازی الفبایی یا عددی خطوط",
  category: "text_tools/text",
  tags: ["sort", "مرتب", "خطوط"],
  inputs: [
    { name: "text", type: "textarea", label: "متن (چندخطی)", required: true },
    {
      name: "mode", type: "select", label: "ترتیب", required: true,
      options: [
        { value: "asc", label: "صعودی" },
        { value: "desc", label: "نزولی" },
      ],
    },
    { name: "numeric", type: "checkbox", label: "مرتب‌سازی عددی", required: false },
  ],
  outputs: [{ name: "result", type: "text", label: "نتیجه" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { text: "b\na\nc", mode: "asc", numeric: false },
      expect: calc({ text: "b\na\nc", mode: "asc", numeric: false }) },
    { inputs: { text: "10\n2\n1", mode: "asc", numeric: true },
      expect: calc({ text: "10\n2\n1", mode: "asc", numeric: true }) },
  ],
};