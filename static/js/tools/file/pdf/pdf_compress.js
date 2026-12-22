// path: static/js/tools/file/pdf/pdf_compress.js
import { loadPdfLib, loadPdfJs } from "../_libs.js";
import { checkSize, sanitizeName, makeFile, createProgressBox, fileToBytes } from "../_helpers.js";

async function lightCompress(file) {
  const { PDFDocument } = await loadPdfLib();
  const bytes = await fileToBytes(file);
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const outBytes = await src.save({ useObjectStreams: true });
  return { outBytes, note: "بازنویسی با object streams (متن حفظ می‌شود)" };
}

async function heavyCompress(file, quality, scale) {
  const pdfjs = await loadPdfJs();
  const { PDFDocument } = await loadPdfLib();
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const out = await PDFDocument.create();

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    const jpgBlob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", quality));
    const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
    const image = await out.embedJpg(jpgBytes);
    const p = out.addPage([image.width, image.height]);
    p.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
  }

  const outBytes = await out.save();
  return {
    outBytes,
    note: "هر صفحه به JPEG تبدیل و دوباره در PDF جا گرفته (متن دیگر قابل انتخاب نیست)",
  };
}

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل PDF را انتخاب کنید");
  checkSize(file, 100);
  const mode = inputs.mode || "light";

  const box = createProgressBox("بارگذاری کتابخانه‌ها...");
  try {
    let result;
    if (mode === "light") {
      box.setStatus("بازنویسی سبک PDF...");
      result = await lightCompress(file);
    } else {
      box.setStatus("تبدیل صفحات به تصویر و بازسازی PDF...");
      result = await heavyCompress(file, Number(inputs.quality) || 0.7, 1.5);
    }
    const outBlob = new Blob([result.outBytes], { type: "application/pdf" });
    const base = sanitizeName(file.name);
    const outFile = makeFile(outBlob, `${base}-compressed.pdf`, "application/pdf");
    return {
      file: outFile,
      original_size_kb: Math.round(file.size / 1024 * 10) / 10,
      compressed_size_kb: Math.round(outBlob.size / 1024 * 10) / 10,
      savings_percent: Math.round((1 - outBlob.size / file.size) * 1000) / 10,
      note: result.note,
    };
  } finally {
    box.remove();
  }
};

export default {
  id: "file_converter.pdf.pdf_compress",
  slug: "pdf-compress",
  title: "فشرده‌سازی PDF",
  description: "فشرده‌سازی سبک (بازنویسی) یا شدید (تبدیل به تصویر)",
  category: "file_converter/pdf",
  tags: ["pdf", "فشرده", "compress"],
  inputs: [
    { name: "file", type: "file", label: "فایل PDF", accept: "application/pdf,.pdf", required: true },
    {
      name: "mode", type: "select", label: "حالت فشرده‌سازی", required: true,
      options: [
        { value: "light", label: "سبک (متن حفظ می‌شود)" },
        { value: "heavy", label: "شدید (تبدیل به تصویر؛ متن غیرقابل انتخاب)" },
      ],
    },
    { name: "quality", type: "number", label: "کیفیت JPEG (۰٫۱ تا ۰٫۹۵) — برای حالت شدید", required: false },
  ],
  outputs: [
    { name: "file", type: "file", label: "PDF فشرده" },
    { name: "original_size_kb", type: "number", label: "حجم قبل", unit: "KB" },
    { name: "compressed_size_kb", type: "number", label: "حجم بعد", unit: "KB" },
    { name: "savings_percent", type: "number", label: "کاهش", unit: "٪" },
    { name: "note", type: "text", label: "توضیح" },
  ],
  acceptsChain: ["application/pdf", "pdf", "file"],
  producesChain: ["application/pdf", "pdf", "file"],
  compute,
  examples: [],
};