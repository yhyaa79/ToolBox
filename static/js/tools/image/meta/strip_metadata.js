// path: static/js/tools/image/meta/strip_metadata.js
import {
  validateImageFile, convertImage, stripExtension, makeOutputFile,
} from "../_helpers.js";

const compute = async (inputs) => {
  const file = inputs.file;
  validateImageFile(file);
  const format = inputs.format || "jpg";
  const mime = format === "jpg" ? "image/jpeg"
    : format === "webp" ? "image/webp" : "image/png";
  const quality = (Number(inputs.quality) || 92) / 100;
  const res = await convertImage(file, mime, { quality });
  const outFile = makeOutputFile(
    res.blob, `${stripExtension(file.name)}-stripped`, format, mime
  );
  return {
    file: outFile,
    size_before_kb: Math.round(file.size / 1024 * 10) / 10,
    size_after_kb: Math.round(res.blob.size / 1024 * 10) / 10,
    metadata_note: "همه متادیتا (EXIF / GPS / IPTC) حذف شد",
  };
};

export default {
  id: "image_tools.meta.strip_metadata",
  slug: "strip-metadata",
  title: "حذف متادیتا",
  description: "حذف کامل EXIF/GPS/IPTC با بازکدگذاری تصویر",
  category: "image_tools/meta",
  tags: ["متادیتا", "exif", "حریم خصوصی"],
  inputs: [
    { name: "file", type: "file", label: "فایل تصویر", accept: "image/*", required: true },
    {
      name: "format", type: "select", label: "فرمت خروجی", required: true,
      options: [
        { value: "jpg", label: "JPG" },
        { value: "png", label: "PNG" },
        { value: "webp", label: "WebP" },
      ],
    },
    { name: "quality", type: "number", label: "کیفیت (۱ تا ۱۰۰)", required: false },
  ],
  outputs: [
    { name: "file", type: "file", label: "تصویر تمیز" },
    { name: "size_before_kb", type: "number", label: "حجم قبل", unit: "KB" },
    { name: "size_after_kb", type: "number", label: "حجم بعد", unit: "KB" },
    { name: "metadata_note", type: "text", label: "نتیجه" },
  ],
  acceptsChain: ["image/*"],
  producesChain: ["image/*", "file"],
  compute,
  examples: [],
};