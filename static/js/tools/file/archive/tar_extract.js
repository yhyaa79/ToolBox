// path: static/js/tools/file/archive/tar_extract.js
import { loadFflate } from "../_libs.js";
import { checkSize, makeFile, createProgressBox, fileToBytes } from "../_helpers.js";

function guessMime(name) {
  const ext = (name.split(".").pop() || "").toLowerCase();
  const map = {
    txt: "text/plain", json: "application/json", csv: "text/csv",
    png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
    pdf: "application/pdf", md: "text/markdown", html: "text/html",
  };
  return map[ext] || "application/octet-stream";
}

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل tar یا tar.gz را انتخاب کنید");
  checkSize(file, 200);
  const isGzip = /\.(tar\.gz|tgz)$/i.test(file.name || "") ||
    file.type === "application/gzip";

  const box = createProgressBox("بارگذاری fflate از CDN...");
  try {
    const fflate = await loadFflate();
    let bytes = await fileToBytes(file);
    if (isGzip) {
      box.setStatus("باز کردن gzip...");
      try {
        bytes = fflate.gunzipSync(bytes);
      } catch (e) {
        throw new Error("فایل gzip نامعتبر: " + (e.message || e));
      }
    }
    box.setStatus("استخراج محتوای tar...");
    let entries;
    try {
      entries = fflate.untarSync(bytes);
    } catch (e) {
      throw new Error("فایل tar نامعتبر است: " + (e.message || e));
    }
    const names = Object.keys(entries);
    const files = [];
    let totalSize = 0;
    for (const name of names) {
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
  id: "file_converter.archive.tar_extract",
  slug: "tar-extract",
  title: "استخراج TAR",
  description: "استخراج فایل‌های tar / tar.gz (با fflate)",
  category: "file_converter/archive",
  tags: ["tar", "استخراج", "آرشیو"],
  inputs: [
    { name: "file", type: "file", label: "فایل tar یا tar.gz", accept: ".tar,.tgz,.tar.gz,application/x-tar,application/gzip", required: true },
  ],
  outputs: [
    { name: "files", type: "file", label: "فایل‌های استخراج‌شده" },
    { name: "entry_count", type: "number", label: "تعداد فایل" },
    { name: "total_size_kb", type: "number", label: "حجم کل", unit: "KB" },
  ],
  acceptsChain: ["application/x-tar", "application/gzip", "file"],
  producesChain: ["file"],
  compute,
  examples: [],
};