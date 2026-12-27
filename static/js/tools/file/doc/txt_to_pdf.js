// path: static/js/tools/file/doc/txt_to_pdf.js
// Renders plain text to PDF via canvas (handles Persian/RTL correctly).
// Text becomes image; not selectable. Trade-off noted in the output.
import { loadPdfLib } from "../_libs.js";
import { readFileAsText, checkSize, sanitizeName, makeFile, createProgressBox } from "../_helpers.js";

function wrapText(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function renderTextToCanvas(text, opts) {
  const { fontSize, pageWidth, pageHeight, padding, direction } = opts;
  const measureCanvas = document.createElement("canvas");
  measureCanvas.width = pageWidth;
  measureCanvas.height = pageHeight;
  const mctx = measureCanvas.getContext("2d");
  mctx.font = `${fontSize}px "Vazirmatn", -apple-system, "Segoe UI", Tahoma, sans-serif`;

  const maxWidth = pageWidth - padding * 2;
  const allLines = [];
  for (const para of text.split(/\n/)) {
    if (para.trim() === "") { allLines.push(""); continue; }
    const wrapped = wrapText(mctx, para, maxWidth);
    allLines.push(...wrapped);
  }
  const lineHeight = fontSize * 1.5;
  const linesPerPage = Math.floor((pageHeight - padding * 2) / lineHeight);
  const pages = [];
  for (let i = 0; i < allLines.length; i += linesPerPage) {
    pages.push(allLines.slice(i, i + linesPerPage));
  }
  if (pages.length === 0) pages.push([""]);

  const canvases = [];
  for (const lines of pages) {
    const c = document.createElement("canvas");
    c.width = pageWidth;
    c.height = pageHeight;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, pageWidth, pageHeight);
    ctx.fillStyle = "#000000";
    ctx.font = `${fontSize}px "Vazirmatn", -apple-system, "Segoe UI", Tahoma, sans-serif`;
    ctx.direction = direction;
    ctx.textAlign = direction === "rtl" ? "right" : "left";
    ctx.textBaseline = "top";
    const x = direction === "rtl" ? pageWidth - padding : padding;
    let y = padding;
    for (const line of lines) {
      if (line) ctx.fillText(line, x, y);
      y += lineHeight;
    }
    canvases.push(c);
  }
  return canvases;
}

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل متنی را انتخاب کنید");
  checkSize(file, 50);
  const text = await readFileAsText(file);
  if (!text.trim()) throw new Error("فایل خالی است");

  const box = createProgressBox("پردازش متن...");
  try {
    // Detect if content is predominantly RTL
    const persianChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
    const totalChars = text.length || 1;
    const isRtl = persianChars / totalChars > 0.1;
    const direction = inputs.direction === "auto"
      ? (isRtl ? "rtl" : "ltr")
      : (inputs.direction || (isRtl ? "rtl" : "ltr"));

    const fontSize = Number(inputs.font_size) || 14;
    const pageWidth = 595; // A4 at 72dpi in points
    const pageHeight = 842;

    box.setStatus("رندر متن به تصویر...");
    // Render at 2x for higher quality
    const scale = 2;
    const canvases = await renderTextToCanvas(text, {
      fontSize: fontSize * scale,
      pageWidth: pageWidth * scale,
      pageHeight: pageHeight * scale,
      padding: 40 * scale,
      direction,
    });

    box.setStatus("بارگذاری pdf-lib از CDN...");
    const { PDFDocument } = await loadPdfLib();
    const doc = await PDFDocument.create();

    for (let i = 0; i < canvases.length; i++) {
      box.setStatus(`صفحه ${i + 1} از ${canvases.length}...`);
      const c = canvases[i];
      const pngBlob = await new Promise((r) => c.toBlob(r, "image/png"));
      const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
      const image = await doc.embedPng(pngBytes);
      const page = doc.addPage([pageWidth, pageHeight]);
      page.drawImage(image, { x: 0, y: 0, width: pageWidth, height: pageHeight });
    }

    box.setStatus("ذخیره PDF...");
    const outBytes = await doc.save();
    const outBlob = new Blob([outBytes], { type: "application/pdf" });
    const base = sanitizeName(file.name);
    const outFile = makeFile(outBlob, `${base}.pdf`, "application/pdf");
    return {
      file: outFile,
      page_count: canvases.length,
      size_kb: Math.round(outBlob.size / 1024 * 10) / 10,
      direction,
      note: "متن به تصویر رندر شد تا فارسی/RTL درست نمایش داده شود. متن PDF قابل انتخاب نیست. برای متن قابل انتخاب از ابزارهای دیگر (مثل تبدیل مرورگر) استفاده کنید.",
    };
  } finally {
    box.remove();
  }
};

export default {
  id: "file_converter.doc.txt_to_pdf",
  slug: "txt-to-pdf",
  title: "متن به PDF",
  description: "تبدیل متن ساده به PDF (رندر Canvas؛ فارسی/RTL پشتیبانی می‌شود)",
  category: "file_converter/doc",
  tags: ["txt", "pdf", "متن"],
  inputs: [
    { name: "file", type: "file", label: "فایل متنی", accept: ".txt,text/plain", required: true },
    {
      name: "direction", type: "select", label: "جهت متن", required: false,
      options: [
        { value: "auto", label: "تشخیص خودکار" },
        { value: "rtl", label: "راست به چپ (فارسی)" },
        { value: "ltr", label: "چپ به راست (لاتین)" },
      ],
    },
    { name: "font_size", type: "number", label: "اندازه فونت (پیش‌فرض: ۱۴)", required: false },
  ],
  outputs: [
    { name: "file", type: "file", label: "سند پی‌دی‌اف" },
    { name: "page_count", type: "number", label: "تعداد صفحه" },
    { name: "size_kb", type: "number", label: "حجم", unit: "KB" },
    { name: "direction", type: "text", label: "جهت اعمال‌شده" },
    { name: "note", type: "text", label: "توضیح" },
  ],
  acceptsChain: ["text/plain", "file"],
  producesChain: ["application/pdf", "pdf", "file"],
  compute,
  examples: [],
};