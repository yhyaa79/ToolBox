// path: static/js/tools/file/pdf/pdf_split.js
import { loadPdfLib, loadFflate } from "../_libs.js";
import { checkSize, sanitizeName, makeFile, createProgressBox, fileToBytes } from "../_helpers.js";

function parseRanges(spec, total) {
  // "1-3,5,7-9" -> array of 1-based page numbers
  const pages = new Set();
  for (const part of String(spec || "").split(/[,،]+/).map((s) => s.trim()).filter(Boolean)) {
    const m = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (m) {
      const a = parseInt(m[1], 10), b = parseInt(m[2], 10);
      if (a < 1 || b > total || a > b) throw new Error(`محدوده نامعتبر: ${part}`);
      for (let p = a; p <= b; p++) pages.add(p);
    } else {
      const n = parseInt(part, 10);
      if (!n || n < 1 || n > total) throw new Error(`شماره صفحه نامعتبر: ${part}`);
      pages.add(n);
    }
  }
  return [...pages].sort((a, b) => a - b);
}

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل PDF را انتخاب کنید");
  checkSize(file, 100);
  const mode = inputs.mode || "ranges";

  const box = createProgressBox("بارگذاری pdf-lib از CDN...");
  try {
    const { PDFDocument } = await loadPdfLib();
    const fflate = await loadFflate();
    const bytes = await fileToBytes(file);
    const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const totalPages = src.getPageCount();
    const base = sanitizeName(file.name);
    const files = [];
    const zipEntries = {};

    if (mode === "each") {
      // Split into one PDF per page
      for (let i = 0; i < totalPages; i++) {
        box.setStatus(`ایجاد فایل صفحه ${i + 1} از ${totalPages}...`);
        const doc = await PDFDocument.create();
        const [p] = await doc.copyPages(src, [i]);
        doc.addPage(p);
        const outBytes = await doc.save();
        const name = `${base}-page-${String(i + 1).padStart(3, "0")}.pdf`;
        const blob = new Blob([outBytes], { type: "application/pdf" });
        files.push(makeFile(blob, name, "application/pdf"));
        zipEntries[name] = outBytes;
      }
    } else {
      const ranges = parseRanges(inputs.ranges, totalPages);
      box.setStatus(`تولید PDF از صفحات انتخاب‌شده (${ranges.length} صفحه)...`);
      const doc = await PDFDocument.create();
      const indices = ranges.map((n) => n - 1);
      const pages = await doc.copyPages(src, indices);
      pages.forEach((p) => doc.addPage(p));
      const outBytes = await doc.save();
      const name = `${base}-pages-${ranges.join("-")}.pdf`;
      const blob = new Blob([outBytes], { type: "application/pdf" });
      files.push(makeFile(blob, name, "application/pdf"));
      zipEntries[name] = outBytes;
    }

    box.setStatus("ساخت ZIP...");
    const zipBytes = fflate.zipSync(zipEntries, { level: 6 });
    const zip = makeFile(new Blob([zipBytes], { type: "application/zip" }), `${base}-split.zip`, "application/zip");

    return {
      files,
      zip,
      source_pages: totalPages,
      produced_count: files.length,
    };
  } finally {
    box.remove();
  }
};

export default {
  id: "file_converter.pdf.pdf_split",
  slug: "pdf-split",
  title: "تفکیک PDF",
  description: "تفکیک PDF بر اساس محدوده صفحات + ZIP (با pdf-lib)",
  category: "file_converter/pdf",
  tags: ["pdf", "تفکیک", "split"],
  inputs: [
    { name: "file", type: "file", label: "فایل PDF", accept: "application/pdf,.pdf", required: true },
    {
      name: "mode", type: "select", label: "حالت تفکیک", required: true,
      options: [
        { value: "ranges", label: "محدوده صفحات (مثال: 1-3,5,7-9)" },
        { value: "each", label: "هر صفحه به یک فایل جدا" },
      ],
    },
    { name: "ranges", type: "text", label: "محدوده صفحات (فقط برای حالت ranges)", required: false },
  ],
  outputs: [
    { name: "zip", type: "file", label: "بستهٔ فشرده" },
    { name: "files", type: "file", label: "فایل‌های پی‌دی‌اف" },
    { name: "source_pages", type: "number", label: "تعداد صفحه منبع" },
    { name: "produced_count", type: "number", label: "تعداد فایل تولیدشده" },
  ],
  acceptsChain: ["application/pdf", "pdf", "file"],
  producesChain: ["application/pdf", "application/zip", "file"],
  compute,
  examples: [],
};