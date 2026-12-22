// path: static/js/tools/file/pdf/pdf_merge.js
import { loadPdfLib } from "../_libs.js";
import { checkSize, sanitizeName, makeFile, createProgressBox, fileToBytes } from "../_helpers.js";

const compute = async (inputs) => {
  const files = inputs.files || [];
  if (!Array.isArray(files) || files.length < 2) {
    throw new Error("حداقل دو فایل PDF انتخاب کنید");
  }
  files.forEach((f) => checkSize(f, 100));

  const box = createProgressBox("بارگذاری pdf-lib از CDN...");
  try {
    const { PDFDocument } = await loadPdfLib();
    const merged = await PDFDocument.create();
    let totalPages = 0;

    for (let i = 0; i < files.length; i++) {
      box.setStatus(`ادغام فایل ${i + 1} از ${files.length}...`);
      const bytes = await fileToBytes(files[i]);
      const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const pages = await merged.copyPages(src, src.getPageIndices());
      pages.forEach((p) => merged.addPage(p));
      totalPages += pages.length;
    }

    box.setStatus("ذخیره PDF خروجی...");
    const outBytes = await merged.save();
    const outBlob = new Blob([outBytes], { type: "application/pdf" });
    const outFile = makeFile(outBlob, `merged-${sanitizeName(files[0].name)}.pdf`, "application/pdf");
    return {
      file: outFile,
      total_pages: totalPages,
      source_count: files.length,
      size_kb: Math.round(outBlob.size / 1024 * 10) / 10,
    };
  } finally {
    box.remove();
  }
};

export default {
  id: "file_converter.pdf.pdf_merge",
  slug: "pdf-merge",
  title: "ادغام PDF",
  description: "ادغام چند PDF در یک فایل (با pdf-lib از CDN)",
  category: "file_converter/pdf",
  tags: ["pdf", "ادغام", "merge"],
  inputs: [
    {
      name: "files", type: "file", label: "فایل‌های PDF (چندتایی)",
      accept: "application/pdf,.pdf", required: true, multiple: true,
    },
  ],
  outputs: [
    { name: "file", type: "file", label: "PDF ادغام‌شده" },
    { name: "total_pages", type: "number", label: "تعداد صفحه کل" },
    { name: "source_count", type: "number", label: "تعداد فایل منبع" },
    { name: "size_kb", type: "number", label: "حجم", unit: "KB" },
  ],
  acceptsChain: ["application/pdf", "pdf", "file"],
  producesChain: ["application/pdf", "pdf", "file"],
  compute,
  examples: [],
};