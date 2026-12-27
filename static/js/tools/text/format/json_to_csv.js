// path: static/js/tools/text/format/json_to_csv.js
function escapeCsv(v) {
  const s = v === null || v === undefined ? "" : String(v);
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function calc(inputs) {
  const text = String(inputs.text ?? "").trim();
  if (!text) throw new Error("JSON ورودی را وارد کنید");
  let arr;
  try {
    arr = JSON.parse(text);
  } catch (e) {
    throw new Error("JSON نامعتبر: " + e.message);
  }
  if (!Array.isArray(arr)) throw new Error("JSON باید آرایه‌ای از اشیاء باشد");
  if (arr.length === 0) throw new Error("آرایه خالی است");
  const sep = inputs.separator || ",";
  const keys = [...new Set(arr.flatMap((o) => (o && typeof o === "object") ? Object.keys(o) : []))];
  if (keys.length === 0) throw new Error("اشیاء کلیدی ندارند");
  const lines = [keys.map(escapeCsv).join(sep)];
  for (const row of arr) {
    lines.push(keys.map((k) => escapeCsv(row ? row[k] : "")).join(sep));
  }
  return { result: lines.join("\n") };
}

export default {
  id: "text_tools.format.json_to_csv",
  slug: "json-to-csv",
  title: "JSON به CSV",
  description: "تبدیل آرایه JSON به CSV",
  category: "text_tools/format",
  tags: ["json", "csv", "تبدیل"],
  inputs: [
    { name: "text", type: "textarea", label: "آرایه JSON", required: true },
    {
      name: "separator", type: "select", label: "جداکننده", required: false,
      options: [
        { value: ",", label: "کاما (,)" },
        { value: ";", label: "سمی‌کالن (;)" },
        { value: "\t", label: "تب" },
      ],
    },
  ],
  outputs: [{ name: "result", type: "text", label: "جدول با جداکنندهٔ ویرگول" }],
  acceptsChain: ["json", "text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { text: '[{"name":"A","age":30},{"name":"B","age":25}]', separator: "," },
      expect: calc({ text: '[{"name":"A","age":30},{"name":"B","age":25}]', separator: "," }) },
    { inputs: { text: '[{"x":"a,b","y":1}]', separator: "," },
      expect: calc({ text: '[{"x":"a,b","y":1}]', separator: "," }) },
  ],
};