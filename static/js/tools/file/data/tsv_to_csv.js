// path: static/js/tools/file/data/tsv_to_csv.js
import { readFileAsText, checkSize, sanitizeName, makeFile, parseCsv, rowsToCsv } from "../_helpers.js";

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل TSV را انتخاب کنید");
  checkSize(file, 50);
  const text = await readFileAsText(file);
  const rows = parseCsv(text, "\t");
  if (rows.length === 0) throw new Error("فایل خالی است");
  const csv = rowsToCsv(rows, ",");
  const base = sanitizeName(file.name);
  const outFile = makeFile(new Blob([csv], { type: "text/csv;charset=utf-8" }), `${base}.csv`, "text/csv");
  return { csv, file: outFile, row_count: rows.length };
};

export default {
  id: "file_converter.data.tsv_to_csv",
  slug: "tsv-to-csv",
  title: "TSV به CSV",
  description: "تبدیل TSV (جداکننده tab) به CSV",
  category: "file_converter/data",
  tags: ["tsv", "csv", "تبدیل"],
  inputs: [
    { name: "file", type: "file", label: "فایل TSV", accept: ".tsv,text/tab-separated-values,.txt", required: true },
  ],
  outputs: [
    { name: "csv", type: "text", label: "جدول با جداکنندهٔ ویرگول" },
    { name: "file", type: "file", label: "فایل سی‌اس‌وی" },
    { name: "row_count", type: "number", label: "تعداد ردیف" },
  ],
  acceptsChain: ["text/tab-separated-values", "text/plain", "file"],
  producesChain: ["text/csv", "file"],
  compute,
  examples: [],
};