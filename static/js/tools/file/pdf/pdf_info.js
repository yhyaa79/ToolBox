// path: static/js/tools/file/pdf/pdf_info.js
import { loadPdfJs } from "../_libs.js";
import { checkSize, createProgressBox } from "../_helpers.js";

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل PDF را انتخاب کنید");
  checkSize(file, 100);

  const box = createProgressBox("بارگذاری pdf.js از CDN...");
  try {
    const pdfjs = await loadPdfJs();
    const data = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjs.getDocument({ data }).promise;
    let meta = {};
    try {
      const m = await pdf.getMetadata();
      meta = m.info || {};
    } catch { /* ignore */ }

    const firstPage = await pdf.getPage(1);
    const vp = firstPage.getViewport({ scale: 1 });

    const metadata_lines = Object.entries(meta)
      .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== "")
      .map(([k, v]) => `${k}: ${v}`)
      .join("\n");

    return {
      page_count: pdf.numPages,
      size_kb: Math.round(file.size / 1024 * 10) / 10,
      page_width_pt: Math.round(vp.width * 100) / 100,
      page_height_pt: Math.round(vp.height * 100) / 100,
      metadata: metadata_lines || "بدون متادیتا",
    };
  } finally {
    box.remove();
  }
};

export default {
  id: "file_converter.pdf.pdf_info",
  slug: "pdf-info",
  title: "اطلاعات PDF",
  description: "تعداد صفحه، اندازه، متادیتا (با pdf.js)",
  category: "file_converter/pdf",
  tags: ["pdf", "اطلاعات", "متادیتا"],
  inputs: [
    { name: "file", type: "file", label: "فایل PDF", accept: "application/pdf,.pdf", required: true },
  ],
  outputs: [
    { name: "page_count", type: "number", label: "تعداد صفحه" },
    { name: "size_kb", type: "number", label: "حجم", unit: "KB" },
    { name: "page_width_pt", type: "number", label: "عرض صفحه اول", unit: "pt" },
    { name: "page_height_pt", type: "number", label: "ارتفاع صفحه اول", unit: "pt" },
    { name: "metadata", type: "text", label: "متادیتا" },
  ],
  acceptsChain: ["application/pdf", "pdf", "file"],
  producesChain: ["text", "number"],
  compute,
  examples: [],
};