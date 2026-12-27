// path: static/js/tools/file/data/json_to_csv.js
import { readFileAsText, checkSize, sanitizeName, makeFile, rowsToCsv } from "../_helpers.js";

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل JSON را انتخاب کنید");
  checkSize(file, 50);
  const text = await readFileAsText(file);
  let arr;
  try { arr = JSON.parse(text); } catch (e) { throw new Error("JSON نامعتبر: " + e.message); }
  if (!Array.isArray(arr)) throw new Error("JSON باید آرایه‌ای از اشیاء باشد");
  if (arr.length === 0) throw new Error("آرایه خالی است");
  const sep = inputs.separator || ",";
  const keys = [...new Set(arr.flatMap((o) => (o && typeof o === "object") ? Object.keys(o) : []))];
  if (keys.length === 0) throw new Error("اشیاء کلیدی ندارند");
  const rows = [keys, ...arr.map((r) => keys.map((k) => (r ? r[k] : "")))];
  const csv = rowsToCsv(rows, sep);
  const base = sanitizeName(file.name);
  const outFile = makeFile(new Blob([csv], { type: "text/csv;charset=utf-8" }), `${base}.csv`, "text/csv");
  return { csv, file: outFile, row_count: arr.length };
};

export default {
  id: "file_converter.data.json_to_csv",
  slug: "json-file-to-csv",
  title: "JSON به CSV",
  description: "تبدیل فایل JSON (آرایه اشیاء) به CSV",
  category: "file_converter/data",
  tags: ["json", "csv", "تبدیل"],
  inputs: [
    { name: "file", type: "file", label: "فایل JSON", accept: "application/json,.json", required: true },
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
    { name: "csv", type: "text", label: "جدول با جداکنندهٔ ویرگول" },
    { name: "file", type: "file", label: "فایل سی‌اس‌وی" },
    { name: "row_count", type: "number", label: "تعداد ردیف" },
  ],
  acceptsChain: ["application/json", "text/plain", "file"],
  producesChain: ["text/csv", "file"],
  compute,
  examples: [
    {
      inputs: { file: new File(['[{"name":"A","age":30}]'], "t.json", { type: "application/json" }), separator: "," },
      validate: (out) => out.row_count === 1 && out.csv.includes("name,age"),
    },
  ],
};