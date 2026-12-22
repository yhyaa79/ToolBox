// path: static/js/tools/image/edit/grayscale.js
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

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, width, height);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    const g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    d[i] = d[i + 1] = d[i + 2] = g;
  }
  ctx.putImageData(data, 0, 0);

  const blob = await toBlob(canvas, "image/png", 0.92);
  if (image.close) image.close();

  const outFile = makeOutputFile(
    blob, `${stripExtension(file.name)}-gray`, "png", "image/png"
  );
  return {
    file: outFile,
    width, height,
    size_kb: Math.round(blob.size / 1024 * 10) / 10,
    metadata_note: "متادیتا (EXIF/GPS) حذف شد",
  };
};

export default {
  id: "image_tools.edit.grayscale",
  slug: "grayscale",
  title: "سیاه و سفید",
  description: "تبدیل تصویر به خاکستری",
  category: "image_tools/edit",
  tags: ["grayscale", "خاکستری", "سیاه سفید"],
  inputs: [
    { name: "file", type: "file", label: "فایل تصویر", accept: "image/*", required: true },
  ],
  outputs: [
    { name: "file", type: "file", label: "تصویر خاکستری" },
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