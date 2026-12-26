// path: static/js/tools/image/edit/compress.js
import {
  validateImageFile, convertImage, stripExtension, makeOutputFile,
} from "../_helpers.js";

const compute = async (inputs) => {
  const file = inputs.file;
  validateImageFile(file);
  const quality = (Number(inputs.quality) || 75) / 100;
  if (quality < 0.1 || quality > 1) throw new Error("کیفیت باید بین ۱۰ تا ۱۰۰ باشد");
  const format = inputs.format || "jpg";
  const mime = format === "jpg" ? "image/jpeg"
    : format === "webp" ? "image/webp" : "image/png";
  const res = await convertImage(file, mime, { quality });
  const outFile = makeOutputFile(
    res.blob, `${stripExtension(file.name)}-compressed`, format, mime
  );
  const before = file.size;
  const after = res.blob.size;
  return {
    file: outFile,
    original_size_kb: Math.round(before / 1024 * 10) / 10,
    compressed_size_kb: Math.round(after / 1024 * 10) / 10,
    savings_percent: Math.round((1 - after / before) * 1000) / 10,
    metadata_note: "متادیتا (EXIF/GPS) حذف شد",
  };
};

export default {
  id: "image_tools.edit.compress",
  slug: "compress",
  title: "فشرده‌سازی تصویر",
  description: "کاهش حجم با تنظیم کیفیت JPG/WebP — نمایش حجم قبل و بعد",
  category: "image_tools/edit",
  tags: ["compress", "فشرده", "کیفیت"],
  inputs: [
    { name: "file", type: "file", label: "فایل تصویر", accept: "image/*", required: true },
    { name: "quality", advanced: true, default: 75, min: 10, max: 100, type: "number", label: "کیفیت (۱۰ تا ۱۰۰)", required: true },
    {
      name: "format", advanced: true, type: "select", label: "فرمت خروجی", required: true,
      options: [
        { value: "jpg", label: "JPG" },
        { value: "webp", label: "WebP" },
        { value: "png", label: "PNG (بدون اتلاف)" },
      ],
    },
  ],
  outputs: [
    { name: "file", type: "file", label: "تصویر فشرده" },
    { name: "original_size_kb", type: "number", label: "حجم قبل", unit: "KB" },
    { name: "compressed_size_kb", type: "number", label: "حجم بعد", unit: "KB" },
    { name: "savings_percent", type: "number", label: "کاهش", unit: "٪" },
    { name: "metadata_note", type: "text", label: "حریم خصوصی" },
  ],
  acceptsChain: ["image/*"],
  producesChain: ["image/*", "file"],
  compute,
  examples: [],
};