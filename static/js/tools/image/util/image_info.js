// path: static/js/tools/image/util/image_info.js
import { validateImageFile, decodeImage } from "../_helpers.js";

function createCanvas(w, h) {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

function gcd(a, b) { return b ? gcd(b, a % b) : a; }

const compute = async (inputs) => {
  const file = inputs.file;
  validateImageFile(file);
  const decoded = await decodeImage(file);
  const { image, width, height } = decoded;

  let has_alpha = false;
  if (file.type === "image/png" || file.type === "image/webp" ||
      /\.(png|webp)$/i.test(file.name)) {
    const canvas = createCanvas(1, 1);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0, 1, 1);
    const px = ctx.getImageData(0, 0, 1, 1).data;
    has_alpha = px[3] < 255;
  }
  if (image.close) image.close();

  const g = gcd(width, height);
  return {
    width, height,
    aspect_ratio: `${width / g}:${height / g}`,
    megapixels: Math.round((width * height / 1e6) * 100) / 100,
    file_type: file.type || "نامعلوم",
    file_size_kb: Math.round(file.size / 1024 * 10) / 10,
    has_alpha: has_alpha ? "بله" : "خیر",
  };
};

export default {
  id: "image_tools.util.image_info",
  slug: "image-info",
  title: "اطلاعات تصویر",
  description: "ابعاد، فرمت، حجم، نسبت ابعاد و شفافیت",
  category: "image_tools/util",
  tags: ["اطلاعات", "ابعاد", "info"],
  inputs: [
    { name: "file", type: "file", label: "فایل تصویر", accept: "image/*", required: true },
  ],
  outputs: [
    { name: "width", type: "number", label: "عرض", unit: "px" },
    { name: "height", type: "number", label: "ارتفاع", unit: "px" },
    { name: "aspect_ratio", type: "text", label: "نسبت ابعاد" },
    { name: "megapixels", type: "number", label: "مگاپیکسل" },
    { name: "file_type", type: "text", label: "فرمت" },
    { name: "file_size_kb", type: "number", label: "حجم فایل", unit: "KB" },
    { name: "has_alpha", type: "text", label: "شفافیت دارد؟" },
  ],
  acceptsChain: ["image/*"],
  producesChain: ["text", "number"],
  compute,
  examples: [],
};