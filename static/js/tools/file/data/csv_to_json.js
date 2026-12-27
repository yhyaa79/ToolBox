// path: static/js/tools/file/data/csv_to_json.js
import { parseCsv, readFileAsText, checkSize, sanitizeName, makeFile } from "../_helpers.js";

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل CSV را انتخاب کنید");
  checkSize(file, 50);
  const text = await readFileAsText(file);
  if (!text.trim()) throw new Error("فایل خالی است");
  const sep = inputs.separator || ",";
  const rows = parseCsv(text, sep);
  if (rows.length < 2) throw new Error("CSV باید حداقل دو خط داشته باشد (سرستون + داده)");
  const header = rows[0];
  const data = rows.slice(1).map((r) => {
    const obj = {};
    for (let i = 0; i < header.length; i++) obj[header[i]] = r[i] ?? "";
    return obj;
  });
  const json = JSON.stringify(data, null, 2);
  const base = sanitizeName(file.name);
  const outFile = makeFile(new Blob([json], { type: "application/json" }), `${base}.json`, "application/json");
  return { json, file: outFile, row_count: data.length };
};

export default {
  id: "file_converter.data.csv_to_json",
  slug: "csv-file-to-json",
  title: "CSV به JSON",
  description: "تبدیل فایل CSV به JSON (خروجی فایل)",
  category: "file_converter/data",
  tags: ["csv", "json", "تبدیل"],
  inputs: [
    { name: "file", type: "file", label: "فایل CSV", accept: "text/csv,.csv,.txt", required: true },
    {
      name: "separator", type: "select", label: "جداکننده", required: false,
      options: [
        { value: ",", label: "کاما (,)" },
        { value: ";", label: "سمی‌کالن (;)" },
        { value: "\t", label: "تب" },
      ],
    },
  ],
  outputs: [
    { name: "json", type: "text", label: "دادهٔ ساختاریافته" },
    { name: "file", type: "file", label: "فایل جیسون" },
    { name: "row_count", type: "number", label: "تعداد ردیف" },
  ],
  acceptsChain: ["text/csv", "text/plain", "file"],
  producesChain: ["application/json", "json", "file"],
  compute,
  examples: [
    {
      inputs: { file: new File(["name,age\nA,30\nB,25"], "t.csv", { type: "text/csv" }), separator: "," },
      validate: (out) => out.row_count === 2 && JSON.parse(out.json).length === 2,
    },
  ],
};