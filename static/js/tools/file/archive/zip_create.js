// path: static/js/tools/file/archive/zip_create.js
import { loadFflate } from "../_libs.js";
import { checkSize, makeFile, createProgressBox } from "../_helpers.js";

const compute = async (inputs) => {
  const files = inputs.files || [];
  if (!Array.isArray(files) || files.length < 1) {
    throw new Error("حداقل یک فایل انتخاب کنید");
  }
  files.forEach((f) => checkSize(f, 200));

  const box = createProgressBox("بارگذاری fflate از CDN...");
  try {
    const fflate = await loadFflate();
    const entries = {};
    const usedNames = new Set();
    for (const f of files) {
      box.setStatus(`افزودن ${f.name}...`);
      let name = f.name || "file";
      if (usedNames.has(name)) {
        const dotIdx = name.lastIndexOf(".");
        const base = dotIdx > 0 ? name.slice(0, dotIdx) : name;
        const ext = dotIdx > 0 ? name.slice(dotIdx) : "";
        let n = 1;
        while (usedNames.has(`${base}-${n}${ext}`)) n++;
        name = `${base}-${n}${ext}`;
      }
      usedNames.add(name);
      entries[name] = new Uint8Array(await f.arrayBuffer());
    }
    box.setStatus("ساخت ZIP...");
    const zipped = fflate.zipSync(entries, { level: 6 });
    const blob = new Blob([zipped], { type: "application/zip" });
    const outFile = makeFile(blob, inputs.name || "archive.zip", "application/zip");
    return {
      file: outFile,
      file_count: files.length,
      size_kb: Math.round(blob.size / 1024 * 10) / 10,
    };
  } finally {
    box.remove();
  }
};

export default {
  id: "file_converter.archive.zip_create",
  slug: "zip-create",
  title: "ساخت ZIP",
  description: "بسته‌بندی چند فایل در ZIP (با fflate از CDN)",
  category: "file_converter/archive",
  tags: ["zip", "بسته", "آرشیو"],
  inputs: [
    {
      name: "files", type: "file", label: "فایل‌ها (چندتایی)",
      required: true, multiple: true,
    },
    { name: "name", type: "text", label: "نام فایل ZIP (پیش‌فرض: archive.zip)", required: false },
  ],
  outputs: [
    { name: "file", type: "file", label: "فایل ZIP" },
    { name: "file_count", type: "number", label: "تعداد فایل" },
    { name: "size_kb", type: "number", label: "حجم", unit: "KB" },
  ],
  acceptsChain: ["file"],
  producesChain: ["application/zip", "file"],
  compute,
  examples: [],
};