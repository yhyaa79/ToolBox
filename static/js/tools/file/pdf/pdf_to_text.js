// path: static/js/tools/file/pdf/pdf_to_text.js
import { loadPdfJs } from "../_libs.js";
import { checkSize, sanitizeName, makeFile, createProgressBox } from "../_helpers.js";

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل PDF را انتخاب کنید");
  checkSize(file, 100);

  const box = createProgressBox("بارگذاری pdf.js از CDN...");
  try {
    const pdfjs = await loadPdfJs();
    const data = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjs.getDocument({ data }).promise;
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      box.setStatus(`استخراج متن صفحه ${i} از ${pdf.numPages}...`);
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const text = textContent.items.map((it) => it.str).join(" ");
      pages.push(text);
    }
    const fullText = pages.join("\n\n---\n\n");
    const base = sanitizeName(file.name);
    const outFile = makeFile(
      new Blob([fullText], { type: "text/plain;charset=utf-8" }),
      `${base}.txt`, "text/plain"
    );
    return {
      text: fullText,
      file: outFile,
      page_count: pdf.numPages,
      char_count: fullText.length,
    };
  } finally {
    box.remove();
  }
};

export default {
  id: "file_converter.pdf.pdf_to_text",
  slug: "pdf-to-text",
  title: "PDF به متن",
  description: "استخراج متن از PDF (با pdf.js از CDN)",
  category: "file_converter/pdf",
  tags: ["pdf", "متن", "استخراج"],
  inputs: [
    { name: "file", type: "file", label: "فایل PDF", accept: "application/pdf,.pdf", required: true },
  ],
  outputs: [
    { name: "text", type: "text", label: "متن استخراج‌شده" },
    { name: "file", type: "file", label: "فایل متنی" },
    { name: "page_count", type: "number", label: "تعداد صفحه" },
    { name: "char_count", type: "number", label: "تعداد کاراکتر" },
  ],
  acceptsChain: ["application/pdf", "pdf", "file"],
  producesChain: ["text", "file"],
  compute,
  examples: [],
};