// path: static/js/tools/text/format/csv_to_json.js
function parseCsv(text, sep) {
  const rows = [];
  let row = [];
  let cur = "";
  let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') inQ = false;
      else cur += c;
    } else {
      if (c === '"') inQ = true;
      else if (c === sep) { row.push(cur); cur = ""; }
      else if (c === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
      else if (c === "\r") { /* skip */ }
      else cur += c;
    }
  }
  if (cur !== "" || row.length > 0) { row.push(cur); rows.push(row); }
  return rows.filter((r) => !(r.length === 1 && r[0] === ""));
}

function calc(inputs) {
  const text = String(inputs.text ?? "");
  if (!text.trim()) throw new Error("CSV ورودی را وارد کنید");
  const sep = inputs.separator || ",";
  const rows = parseCsv(text, sep);
  if (rows.length < 2) throw new Error("CSV باید حداقل دو خط داشته باشد (سرستون + داده)");
  const header = rows[0];
  const data = rows.slice(1).map((r) => {
    const obj = {};
    for (let i = 0; i < header.length; i++) obj[header[i]] = r[i] ?? "";
    return obj;
  });
  return { result: JSON.stringify(data, null, 2) };
}

export default {
  id: "text_tools.format.csv_to_json",
  slug: "csv-to-json",
  title: "CSV به JSON",
  description: "تبدیل CSV به آرایه JSON با پشتیبانی نقل‌قول و جداکننده",
  category: "text_tools/format",
  tags: ["csv", "json", "تبدیل"],
  inputs: [
    { name: "text", type: "textarea", label: "CSV ورودی", required: true },
    {
      name: "separator", type: "select", label: "جداکننده", required: false,
      options: [
        { value: ",", label: "کاما (,)" },
        { value: ";", label: "سمی‌کالن (;)" },
        { value: "\t", label: "تب" },
      ],
    },
  ],
  outputs: [{ name: "result", type: "text", label: "دادهٔ ساختاریافته" }],
  acceptsChain: ["text"], producesChain: ["json", "text"],
  compute: calc,
  examples: [
    { inputs: { text: "name,age\nA,30\nB,25", separator: "," },
      expect: calc({ text: "name,age\nA,30\nB,25", separator: "," }) },
    { inputs: { text: 'name,note\nA,"hello, world"', separator: "," },
      expect: calc({ text: 'name,note\nA,"hello, world"', separator: "," }) },
  ],
};