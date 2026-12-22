// path: static/js/tools/file/archive/zip_extract.js
import { loadFflate } from "../_libs.js";
import { checkSize, makeFile, createProgressBox, fileToBytes } from "../_helpers.js";

function guessMime(name) {
  const ext = (name.split(".").pop() || "").toLowerCase();
  const map = {
    txt: "text/plain", html: "text/html", css: "text/css", js: "text/javascript",
    json: "application/json", xml: "application/xml", csv: "text/csv",
    png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif",
    webp: "image/webp", svg: "image/svg+xml", pdf: "application/pdf",
    zip: "application/zip", mp3: "audio/mpeg", mp4: "video/mp4",
  };
  return map[ext] || "application/octet-stream";
}

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل ZIP را انتخاب کنید");
  checkSize(file, 200);

  const box = createProgressBox("بارگذاری fflate از CDN...");
  try {
    const fflate = await loadFflate();
    const bytes = await fileToBytes(file);
    box.setStatus("استخراج فایل‌ها...");
    let entries;
    try {
      entries = fflate.unzipSync(bytes);
    } catch (e) {
      throw new Error("فایل ZIP نامعتبر یا رمزگذاری‌شده است: " + (e.message || e));
    }
    const names = Object.keys(entries);
    const files = [];
    let totalSize = 0;
    for (const name of names) {
      if (name.endsWith("/")) continue; // directory entry
      const data = entries[name];
      const mime = guessMime(name);
      const blob = new Blob([data], { type: mime });
      files.push(makeFile(blob, name.split("/").pop() || name, mime));
      totalSize += data.length;
    }
    return {
      files,
      entry_count: files.length,
      total_size_kb: Math.round(totalSize / 1024 * 10) / 10,
    };
  } finally {
    box.remove();
  }
};

export default {
  id: "file_converter.archive.zip_extract",
  slug: "zip-extract",
  title: "استخراج ZIP",
  description: "استخراج فایل‌های ZIP در مرورگر (با fflate)",
  category: "file_converter/archive",
  tags: ["zip", "استخراج", "آرشیو"],
  inputs: [
    { name: "file", type: "file", label: "فایل ZIP", accept: "application/zip,.zip", required: true },
  ],
  outputs: [
    { name: "files", type: "file", label: "فایل‌های استخراج‌شده" },
    { name: "entry_count", type: "number", label: "تعداد فایل" },
    { name: "total_size_kb", type: "number", label: "حجم کل", unit: "KB" },
  ],
  acceptsChain: ["application/zip", "file"],
  producesChain: ["file"],
  compute,
  examples: [],
};