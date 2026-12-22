// path: static/js/tools/file/data/csv_to_xlsx.js
import { loadSheetJs } from "../_libs.js";
import { readFileAsText, checkSize, sanitizeName, makeFile, parseCsv, createProgressBox } from "../_helpers.js";

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل CSV را انتخاب کنید");
  checkSize(file, 50);
  const box = createProgressBox("بارگذاری SheetJS از CDN...");
  try {
    const XLSX = await loadSheetJs();
    const text = await readFileAsText(file);
    const sep = inputs.separator || ",";
    const rows = parseCsv(text, sep);
    if (rows.length === 0) throw new Error("CSV خالی است");
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
    const bytes = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const base = sanitizeName(file.name);
    const outFile = makeFile(blob, `${base}.xlsx`, blob.type);
    return {
      file: outFile,
      row_count: rows.length,
      size_kb: Math.round(blob.size / 1024 * 10) / 10,
    };
  } finally {
    box.remove();
  }
};

export default {
  id: "file_converter.data.csv_to_xlsx",
  slug: "csv-to-xlsx",
  title: "CSV به XLSX",
  description: "تبدیل CSV به اکسل (با SheetJS از CDN)",
  category: "file_converter/data",
  tags: ["csv", "xlsx", "اکسل"],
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
    { name: "file", type: "file", label: "فایل XLSX" },
    { name: "row_count", type: "number", label: "تعداد ردیف" },
    { name: "size_kb", type: "number", label: "حجم", unit: "KB" },
  ],
  acceptsChain: ["text/csv", "text/plain", "file"],
  producesChain: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "file"],
  compute,
  examples: [],
};