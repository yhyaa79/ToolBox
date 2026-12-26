import { enhanceCropForm } from "../_crop_ui.js";
// path: static/js/tools/image/edit/crop.js
import {
  validateImageFile, decodeImage, stripExtension, makeOutputFile,
} from "../_helpers.js";

function createCanvas(w, h) {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

async function toBlob(canvas, mime, quality) {
  if (canvas instanceof OffscreenCanvas) {
    return await canvas.convertToBlob({ type: mime, quality });
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("کدگذاری ناموفق"))),
      mime, quality
    );
  });
}

const compute = async (inputs) => {
  const file = inputs.file;
  validateImageFile(file);
  const decoded = await decodeImage(file);
  const { image, width, height } = decoded;

  const x = Math.max(0, Math.floor(Number(inputs.x) || 0));
  const y = Math.max(0, Math.floor(Number(inputs.y) || 0));
  const w = Math.floor(Number(inputs.width) || (width - x));
  const h = Math.floor(Number(inputs.height) || (height - y));
  if (w <= 0 || h <= 0) throw new Error("ابعاد کراپ نامعتبر");
  if (x + w > width || y + h > height) {
    throw new Error(`ناحیه کراپ خارج از تصویر است (تصویر اصلی: ${width}×${height})`);
  }

  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, x, y, w, h, 0, 0, w, h);
  const blob = await toBlob(canvas, "image/png", 0.92);
  if (image.close) image.close();

  const outFile = makeOutputFile(
    blob, `${stripExtension(file.name)}-crop-${x}_${y}_${w}x${h}`, "png", "image/png"
  );
  return {
    file: outFile,
    width: w,
    height: h,
    size_kb: Math.round(blob.size / 1024 * 10) / 10,
    metadata_note: "متادیتا (EXIF/GPS) حذف شد",
  };
};

export default {
  id: "image_tools.edit.crop",
  slug: "crop",
  title: "برش تصویر",
  description: "عکس را انتخاب کنید و با کشیدن روی آن، قسمت دلخواه را ببُرید.",
  category: "image_tools/edit",
  tags: ["crop", "برش", "بریدن"],
  inputs: [
    { name: "file", type: "file", label: "فایل تصویر", accept: "image/*", required: true },
    { name: "x", type: "number", advanced: true, min: 0, label: "مبدأ X", unit: "px", required: true },
    { name: "y", type: "number", advanced: true, min: 0, label: "مبدأ Y", unit: "px", required: true },
    { name: "width", type: "number", advanced: true, min: 1, label: "عرض", unit: "px", required: true },
    { name: "height", type: "number", advanced: true, min: 1, label: "ارتفاع", unit: "px", required: true },
  ],
  outputs: [
    { name: "file", type: "file", label: "تصویر برش‌خورده" },
    { name: "width", type: "number", advanced: true, min: 1, label: "عرض", unit: "px" },
    { name: "height", type: "number", advanced: true, min: 1, label: "ارتفاع", unit: "px" },
    { name: "size_kb", type: "number", label: "حجم", unit: "KB" },
    { name: "metadata_note", type: "text", label: "حریم خصوصی" },
  ],
  acceptsChain: ["image/*"],
  producesChain: ["image/*", "file"],
  compute,
  enhanceForm: enhanceCropForm,
  examples: [],
};