// path: static/js/tools/image/convert/image_to_pdf.js
// Image -> PDF via pdf-lib from CDN (lazy-loaded on demand).
import {
  validateImageFile, convertImage, stripExtension, makeOutputFile,
} from "../_helpers.js";

const CDN_URL = "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js";

async function loadPdfLib() {
  if (window.PDFLib) return window.PDFLib;
  const mod = await import(/* @vite-ignore */ CDN_URL);
  return mod.default || window.PDFLib || mod;
}

const compute = async (inputs) => {
  const file = inputs.file;
  validateImageFile(file);

  let PDFLib;
  try {
    PDFLib = await loadPdfLib();
  } catch (e) {
    throw new Error(
      "کتابخانه pdf-lib بارگذاری نشد. اتصال اینترنت را بررسی کنید. (" +
      (e.message || e) + ")"
    );
  }
  const { PDFDocument } = PDFLib;
  const doc = await PDFDocument.create();

  let bytes;
  if (file.type === "image/png" || /\.png$/i.test(file.name)) {
    bytes = new Uint8Array(await file.arrayBuffer());
  } else if (file.type === "image/jpeg" || /\.(jpg|jpeg)$/i.test(file.name)) {
    bytes = new Uint8Array(await file.arrayBuffer());
  } else {
    // Convert to PNG first (handles webp/svg/etc.)
    const conv = await convertImage(file, "image/png");
    bytes = new Uint8Array(await conv.blob.arrayBuffer());
  }

  let image;
  if (file.type === "image/jpeg" || /\.(jpg|jpeg)$/i.test(file.name)) {
    image = await doc.embedJpg(bytes);
  } else {
    image = await doc.embedPng(bytes);
  }

  const page = doc.addPage([image.width, image.height]);
  page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });

  const pdfBytes = await doc.save();
  const blob = new Blob([pdfBytes], { type: "application/pdf" });
  const outFile = makeOutputFile(
    blob, stripExtension(file.name), "pdf", "application/pdf"
  );
  return {
    file: outFile,
    page_width: image.width,
    page_height: image.height,
    size_kb: Math.round(blob.size / 1024 * 10) / 10,
    metadata_note: "متادیتا حذف شد؛ PDF تازه تولید شد",
  };
};

export default {
  id: "image_tools.convert.image_to_pdf",
  slug: "image-to-pdf",
  title: "تصویر به PDF",
  description: "تبدیل تصویر به PDF تک‌صفحه‌ای (pdf-lib از CDN)",
  category: "image_tools/convert",
  tags: ["pdf", "تصویر", "تبدیل"],
  inputs: [
    { name: "file", type: "file", label: "فایل تصویر", accept: "image/*", required: true },
  ],
  outputs: [
    { name: "file", type: "file", label: "فایل پی‌دی‌اف" },
    { name: "page_width", type: "number", label: "عرض صفحه", unit: "px" },
    { name: "page_height", type: "number", label: "ارتفاع صفحه", unit: "px" },
    { name: "size_kb", type: "number", label: "حجم", unit: "KB" },
    { name: "metadata_note", type: "text", label: "حریم خصوصی" },
  ],
  acceptsChain: ["image/*"],
  producesChain: ["application/pdf", "file"],
  compute,
  examples: [],
};