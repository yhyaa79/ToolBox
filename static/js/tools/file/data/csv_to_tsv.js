// path: static/js/tools/file/data/csv_to_tsv.js
import { readFileAsText, checkSize, sanitizeName, makeFile, parseCsv, rowsToCsv } from "../_helpers.js";

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل CSV را انتخاب کنید");
  checkSize(file, 50);
  const text = await readFileAsText(file);
  const rows = parseCsv(text, inputs.separator || ",");
  if (rows.length === 0) throw new Error("فایل خالی است");
  const tsv = rowsToCsv(rows, "\t");
  const base = sanitizeName(file.name);
  const outFile = makeFile(new Blob([tsv], { type: "text/tab-separated-values;charset=utf-8" }), `${base}.tsv`, "text/tab-separated-values");
  return { tsv, file: outFile, row_count: rows.length };
};

export default {
  id: "file_converter.data.csv_to_tsv",
  slug: "csv-to-tsv",
  title: "CSV به TSV",
  description: "تبدیل CSV به TSV",
  category: "file_converter/data",
  tags: ["csv", "tsv", "تبدیل"],
  inputs: [
    { name: "file", type: "file", label: "فایل CSV", accept: "text/csv,.csv,.txt", required: true },
    {
      name: "separator", type: "select", label: "جداکننده ورودی", required: false,
      options: [
        { value: ",", label: "کاما (,)" },
        { value: ";", label: "سمی‌کالن (;)" },
      ],
    },
  ],
  outputs: [
    { name: "tsv", type: "text", label: "جدول با جداکنندهٔ تب" },
    { name: "file", type: "file", label: "فایل تی‌اس‌وی" },
    { name: "row_count", type: "number", label: "تعداد ردیف" },
  ],
  acceptsChain: ["text/csv", "text/plain", "file"],
  producesChain: ["text/tab-separated-values", "file"],
  compute,
  examples: [],
};