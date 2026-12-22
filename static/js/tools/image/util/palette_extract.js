// path: static/js/tools/image/util/palette_extract.js
import { validateImageFile, decodeImage } from "../_helpers.js";

function createCanvas(w, h) {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

const compute = async (inputs) => {
  const file = inputs.file;
  validateImageFile(file);
  const decoded = await decodeImage(file);
  const { image, width, height } = decoded;

  const maxDim = 100;
  const scale = Math.min(1, maxDim / Math.max(width, height));
  const sw = Math.max(1, Math.round(width * scale));
  const sh = Math.max(1, Math.round(height * scale));

  const canvas = createCanvas(sw, sh);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0, sw, sh);
  const data = ctx.getImageData(0, 0, sw, sh).data;
  if (image.close) image.close();

  const buckets = new Map();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const r = data[i] & 0xe0;
    const g = data[i + 1] & 0xe0;
    const b = data[i + 2] & 0xe0;
    const key = (r << 16) | (g << 8) | b;
    buckets.set(key, (buckets.get(key) || 0) + 1);
  }
  const sorted = [...buckets.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const colors = sorted.map(([key]) => {
    const r = (key >> 16) & 0xff;
    const g = (key >> 8) & 0xff;
    const b = key & 0xff;
    return `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
  });
  return {
    palette: colors.join("، "),
    count: colors.length,
  };
};

export default {
  id: "image_tools.util.palette_extract",
  slug: "palette-extract",
  title: "استخراج پالت رنگ",
  description: "استخراج رنگ‌های غالب تصویر (حداکثر ۸ رنگ)",
  category: "image_tools/util",
  tags: ["پالت", "رنگ", "palette"],
  inputs: [
    { name: "file", type: "file", label: "فایل تصویر", accept: "image/*", required: true },
  ],
  outputs: [
    { name: "palette", type: "text", label: "پالت رنگ (HEX)" },
    { name: "count", type: "number", label: "تعداد رنگ" },
  ],
  acceptsChain: ["image/*"],
  producesChain: ["text"],
  compute,
  examples: [],
};