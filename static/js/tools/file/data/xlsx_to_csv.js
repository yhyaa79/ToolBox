// path: static/js/tools/file/data/xlsx_to_csv.js
import { loadSheetJs } from "../_libs.js";
import { checkSize, sanitizeName, makeFile, rowsToCsv, createProgressBox, fileToBytes } from "../_helpers.js";

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل XLSX را انتخاب کنید");
  checkSize(file, 50);
  const box = createProgressBox("بارگذاری SheetJS از CDN...");
  try {
    const XLSX = await loadSheetJs();
    const bytes = await fileToBytes(file);
    const wb = XLSX.read(bytes, { type: "array" });
    const sheetName = wb.SheetNames[0];
    if (!sheetName) throw new Error("هیچ شیتی یافت نشد");
    const ws = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
    const csv = rowsToCsv(rows, inputs.separator || ",");
    const base = sanitizeName(file.name);
    const outFile = makeFile(new Blob([csv], { type: "text/csv;charset=utf-8" }), `${base}.csv`, "text/csv");
    return {
      csv,
      file: outFile,
      sheet_name: sheetName,
      row_count: rows.length,
    };
  } finally {
    box.remove();
  }
};

export default {
  id: "file_converter.data.xlsx_to_csv",
  slug: "xlsx-to-csv",
  title: "XLSX به CSV",
  description: "تبدیل اکسل به CSV (با SheetJS از CDN)",
  category: "file_converter/data",
  tags: ["xlsx", "csv", "اکسل"],
  inputs: [
    { name: "file", type: "file", label: "فایل XLSX", accept: ".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", required: true },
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
    { name: "sheet_name", type: "text", label: "نام شیت" },
    { name: "row_count", type: "number", label: "تعداد ردیف" },
  ],
  acceptsChain: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "file"],
  producesChain: ["text/csv", "file"],
  compute,
  examples: [],
};