// path: static/js/tools/image/edit/resize.js
import {
  validateImageFile, decodeImage, convertImage, stripExtension, makeOutputFile,
} from "../_helpers.js";

const compute = async (inputs) => {
  const file = inputs.file;
  validateImageFile(file);
  const mode = inputs.mode || "width";
  const format = inputs.format || "png";
  const quality = (Number(inputs.quality) || 92) / 100;

  const decoded = await decodeImage(file);
  const { width: origW, height: origH } = decoded;
  if (decoded.image.close) decoded.image.close();

  let w, h;
  if (mode === "width") {
    w = Math.round(Number(inputs.width));
    if (!w || w <= 0) throw new Error("عرض نامعتبر");
    h = Math.round(origH * (w / origW));
  } else if (mode === "height") {
    h = Math.round(Number(inputs.height));
    if (!h || h <= 0) throw new Error("ارتفاع نامعتبر");
    w = Math.round(origW * (h / origH));
  } else {
    w = Math.round(Number(inputs.width));
    h = Math.round(Number(inputs.height));
    if (!w || !h || w <= 0 || h <= 0) throw new Error("ابعاد نامعتبر");
  }
  if (w > 16384 || h > 16384) throw new Error("ابعاد خیلی بزرگ (حداکثر ۱۶۳۸۴)");

  const mime = format === "jpg" ? "image/jpeg"
    : format === "webp" ? "image/webp" : "image/png";
  const res = await convertImage(file, mime, { width: w, height: h, quality });
  const ext = format === "jpg" ? "jpg" : format;
  const outFile = makeOutputFile(
    res.blob, `${stripExtension(file.name)}-${w}x${h}`, ext, mime
  );
  return {
    file: outFile,
    width: w,
    height: h,
    size_kb: Math.round(res.blob.size / 1024 * 10) / 10,
    metadata_note: "متادیتا (EXIF/GPS) حذف شد",
  };
};

export default {
  id: "image_tools.edit.resize",
  slug: "resize",
  title: "تغییر اندازه تصویر",
  description: "تغییر عرض/ارتفاع با حفظ نسبت یا ابعاد دلخواه",
  category: "image_tools/edit",
  tags: ["resize", "ابعاد", "اندازه"],
  inputs: [
    { name: "file", type: "file", label: "فایل تصویر", accept: "image/*", required: true },
    {
      name: "mode", type: "select", label: "حالت", required: true,
      options: [
        { value: "width", label: "بر اساس عرض (حفظ نسبت)" },
        { value: "height", label: "بر اساس ارتفاع (حفظ نسبت)" },
        { value: "both", label: "ابعاد دلخواه (بدون حفظ نسبت)" },
      ],
    },
    { name: "width", visibleWhen: {field: "mode", values: ["width", "both"]}, min: 1, max: 16384, type: "number", label: "عرض", unit: "px", required: false },
    { name: "height", visibleWhen: {field: "mode", values: ["height", "both"]}, min: 1, max: 16384, type: "number", label: "ارتفاع", unit: "px", required: false },
    {
      name: "format", advanced: true, type: "select", label: "فرمت خروجی", required: true,
      options: [
        { value: "png", label: "PNG" },
        { value: "jpg", label: "JPG" },
        { value: "webp", label: "WebP" },
      ],
    },
    { name: "quality", advanced: true, min: 1, max: 100, default: 92, type: "number", label: "کیفیت (۱ تا ۱۰۰)", required: false },
  ],
  outputs: [
    { name: "file", type: "file", label: "تصویر خروجی" },
    { name: "width", visibleWhen: {field: "mode", values: ["width", "both"]}, min: 1, max: 16384, type: "number", label: "عرض", unit: "px" },
    { name: "height", visibleWhen: {field: "mode", values: ["height", "both"]}, min: 1, max: 16384, type: "number", label: "ارتفاع", unit: "px" },
    { name: "size_kb", type: "number", label: "حجم", unit: "KB" },
    { name: "metadata_note", type: "text", label: "حریم خصوصی" },
  ],
  acceptsChain: ["image/*"],
  producesChain: ["image/*", "file"],
  compute,
  examples: [],
};