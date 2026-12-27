// path: static/js/tools/file/pdf/pdf_to_images.js
import { loadPdfJs, loadFflate } from "../_libs.js";
import {
  checkSize, sanitizeName, makeFile, createProgressBox,
} from "../_helpers.js";

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل PDF را انتخاب کنید");
  checkSize(file, 100);
  const format = inputs.format || "png";
  const scale = Number(inputs.scale) || 2;
  if (scale < 0.5 || scale > 4) throw new Error("مقیاس باید بین ۰٫۵ تا ۴ باشد");

  const box = createProgressBox("بارگذاری pdf.js از CDN...");
  try {
    const pdfjs = await loadPdfJs();
    const fflate = await loadFflate();

    box.setStatus("خواندن PDF...");
    const data = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjs.getDocument({ data }).promise;
    const base = sanitizeName(file.name);
    const mime = format === "png" ? "image/png" : "image/jpeg";
    const ext = format;
    const files = [];
    const zipEntries = {};

    for (let i = 1; i <= pdf.numPages; i++) {
      box.setStatus(`رندر صفحه ${i} از ${pdf.numPages}...`);
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d");
      await page.render({ canvasContext: ctx, viewport }).promise;
      const blob = await new Promise((resolve) => {
        canvas.toBlob(
          (b) => resolve(b),
          mime,
          format === "jpeg" ? 0.9 : undefined
        );
      });
      const name = `${base}-page-${String(i).padStart(3, "0")}.${ext}`;
      const f = makeFile(blob, name, mime);
      files.push(f);
      zipEntries[name] = new Uint8Array(await blob.arrayBuffer());
    }

    box.setStatus("ساخت ZIP...");
    const zipBytes = fflate.zipSync(zipEntries, { level: 6 });
    const zipBlob = new Blob([zipBytes], { type: "application/zip" });
    const zip = makeFile(zipBlob, `${base}-images.zip`, "application/zip");

    return {
      files,
      zip,
      page_count: pdf.numPages,
      format,
      note: "PDF شما آپلود نشد؛ رندر در مرورگر انجام شد",
    };
  } finally {
    box.remove();
  }
};

export default {
  id: "file_converter.pdf.pdf_to_images",
  slug: "pdf-to-images",
  title: "PDF به تصاویر",
  description: "تبدیل هر صفحه PDF به PNG یا JPEG + بسته ZIP (با pdf.js از CDN)",
  category: "file_converter/pdf",
  tags: ["pdf", "تصویر", "تبدیل"],
  inputs: [
    { name: "file", type: "file", label: "فایل PDF", accept: "application/pdf,.pdf", required: true },
    {
      name: "format", type: "select", label: "فرمت خروجی", required: true,
      options: [
        { value: "png", label: "PNG (کیفیت بالاتر)" },
        { value: "jpeg", label: "JPEG (سبک‌تر)" },
      ],
    },
    { name: "scale", type: "number", label: "مقیاس (۰٫۵ تا ۴)", required: true },
  ],
  outputs: [
    { name: "zip", type: "file", label: "بستهٔ فشردهٔ همهٔ تصاویر" },
    { name: "files", type: "file", label: "تصاویر" },
    { name: "page_count", type: "number", label: "تعداد صفحه" },
    { name: "format", type: "text", label: "فرمت" },
    { name: "note", type: "text", label: "حریم خصوصی" },
  ],
  acceptsChain: ["application/pdf", "pdf", "file"],
  producesChain: ["image/*", "application/zip", "file"],
  compute,
  examples: [],
};