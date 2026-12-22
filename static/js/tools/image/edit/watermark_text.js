// path: static/js/tools/image/edit/watermark_text.js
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
  const text = String(inputs.text || "").trim();
  if (!text) throw new Error("متن واترمارک را وارد کنید");
  const position = inputs.position || "bottom-right";
  const opacity = Math.min(1, Math.max(0.05, (Number(inputs.opacity) || 50) / 100));
  const sizePct = Math.min(30, Math.max(2, Number(inputs.size) || 5));
  const color = inputs.color || "#ffffff";

  const decoded = await decodeImage(file);
  const { image, width, height } = decoded;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0);

  const fontSize = Math.round((Math.min(width, height) * sizePct) / 100);
  ctx.font = `bold ${fontSize}px sans-serif`;
  ctx.globalAlpha = opacity;
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  const metrics = ctx.measureText(text);
  const pad = Math.round(fontSize * 0.4);
  let x, y;
  switch (position) {
    case "top-left": x = pad; y = pad + fontSize / 2; break;
    case "top-right": x = width - metrics.width - pad; y = pad + fontSize / 2; break;
    case "bottom-left": x = pad; y = height - pad - fontSize / 2; break;
    case "center":
      x = (width - metrics.width) / 2;
      y = height / 2;
      break;
    case "bottom-right":
    default:
      x = width - metrics.width - pad;
      y = height - pad - fontSize / 2;
      break;
  }
  // dark outline for readability
  ctx.globalAlpha = opacity * 0.6;
  ctx.strokeStyle = "#000";
  ctx.lineWidth = Math.max(1, fontSize * 0.08);
  ctx.strokeText(text, x, y);
  ctx.globalAlpha = opacity;
  ctx.fillText(text, x, y);

  const blob = await toBlob(canvas, "image/png", 0.92);
  if (image.close) image.close();

  const outFile = makeOutputFile(
    blob, `${stripExtension(file.name)}-watermarked`, "png", "image/png"
  );
  return {
    file: outFile,
    width, height,
    size_kb: Math.round(blob.size / 1024 * 10) / 10,
    metadata_note: "متادیتا (EXIF/GPS) حذف شد",
  };
};

export default {
  id: "image_tools.edit.watermark_text",
  slug: "watermark-text",
  title: "واترمارک متنی",
  description: "افزودن متن واترمارک با موقعیت و شفافیت دلخواه",
  category: "image_tools/edit",
  tags: ["watermark", "واترمارک", "متن"],
  inputs: [
    { name: "file", type: "file", label: "فایل تصویر", accept: "image/*", required: true },
    { name: "text", type: "text", label: "متن واترمارک", required: true },
    {
      name: "position", type: "select", label: "موقعیت", required: true,
      options: [
        { value: "top-left", label: "بالا-چپ" },
        { value: "top-right", label: "بالا-راست" },
        { value: "bottom-left", label: "پایین-چپ" },
        { value: "bottom-right", label: "پایین-راست" },
        { value: "center", label: "مرکز" },
      ],
    },
    { name: "opacity", type: "number", label: "شفافیت (۵ تا ۱۰۰)", unit: "٪", required: false },
    { name: "size", type: "number", label: "اندازه متن (۲ تا ۳۰)", unit: "٪", required: false },
    { name: "color", type: "text", label: "رنگ متن (مثال: #ffffff)", required: false },
  ],
  outputs: [
    { name: "file", type: "file", label: "تصویر واترمارک‌شده" },
    { name: "width", type: "number", label: "عرض", unit: "px" },
    { name: "height", type: "number", label: "ارتفاع", unit: "px" },
    { name: "size_kb", type: "number", label: "حجم", unit: "KB" },
    { name: "metadata_note", type: "text", label: "حریم خصوصی" },
  ],
  acceptsChain: ["image/*"],
  producesChain: ["image/*", "file"],
  compute,
  examples: [],
};