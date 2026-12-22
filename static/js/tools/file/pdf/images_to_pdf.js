// path: static/js/tools/file/pdf/images_to_pdf.js
import { loadPdfLib } from "../_libs.js";
import { checkSize, makeFile, createProgressBox } from "../_helpers.js";

const compute = async (inputs) => {
  const files = inputs.files || [];
  if (!Array.isArray(files) || files.length < 1) {
    throw new Error("حداقل یک تصویر انتخاب کنید");
  }
  files.forEach((f) => checkSize(f, 50));

  const box = createProgressBox("بارگذاری pdf-lib از CDN...");
  try {
    const { PDFDocument } = await loadPdfLib();
    const doc = await PDFDocument.create();

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      box.setStatus(`اضافه کردن تصویر ${i + 1} از ${files.length}...`);
      const bytes = new Uint8Array(await f.arrayBuffer());
      let image;
      if (/png$/i.test(f.type) || /\.png$/i.test(f.name)) {
        image = await doc.embedPng(bytes);
      } else if (/jpe?g$/i.test(f.type) || /\.jpe?g$/i.test(f.name)) {
        image = await doc.embedJpg(bytes);
      } else {
        // Convert other image types to PNG via canvas
        const bmp = await createImageBitmap(f);
        const c = document.createElement("canvas");
        c.width = bmp.width; c.height = bmp.height;
        c.getContext("2d").drawImage(bmp, 0, 0);
        const blob = await new Promise((r) => c.toBlob(r, "image/png"));
        const pngBytes = new Uint8Array(await blob.arrayBuffer());
        image = await doc.embedPng(pngBytes);
      }
      const page = doc.addPage([image.width, image.height]);
      page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
    }

    box.setStatus("ذخیره PDF...");
    const outBytes = await doc.save();
    const outBlob = new Blob([outBytes], { type: "application/pdf" });
    const outFile = makeFile(outBlob, "images.pdf", "application/pdf");
    return {
      file: outFile,
      page_count: files.length,
      size_kb: Math.round(outBlob.size / 1024 * 10) / 10,
    };
  } finally {
    box.remove();
  }
};

export default {
  id: "file_converter.pdf.images_to_pdf",
  slug: "images-to-pdf",
  title: "تصاویر به PDF",
  description: "چند تصویر به یک PDF چندصفحه‌ای (با pdf-lib)",
  category: "file_converter/pdf",
  tags: ["pdf", "تصویر", "چندصفحه"],
  inputs: [
    {
      name: "files", type: "file", label: "تصاویر (چندتایی)",
      accept: "image/*", required: true, multiple: true,
    },
  ],
  outputs: [
    { name: "file", type: "file", label: "PDF ساخته‌شده" },
    { name: "page_count", type: "number", label: "تعداد صفحه" },
    { name: "size_kb", type: "number", label: "حجم", unit: "KB" },
  ],
  acceptsChain: ["image/*", "file"],
  producesChain: ["application/pdf", "pdf", "file"],
  compute,
  examples: [],
};