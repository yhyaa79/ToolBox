// path: static/js/tools/image/util/favicon_generator.js
// Generate multiple icon sizes and bundle into a ZIP. Uses fflate from CDN.
import {
  validateImageFile, decodeImage, stripExtension, makeOutputFile,
} from "../_helpers.js";

const CDN_URL = "https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js";

async function loadFflate() {
  if (window.fflate) return window.fflate;
  const mod = await import(/* @vite-ignore */ CDN_URL);
  return mod;
}

function createCanvas(w, h) {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

async function toBlob(canvas, mime) {
  if (canvas instanceof OffscreenCanvas) {
    return await canvas.convertToBlob({ type: mime });
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("کدگذاری ناموفق"))),
      mime
    );
  });
}

const compute = async (inputs) => {
  const file = inputs.file;
  validateImageFile(file);
  const sizes = [16, 32, 48, 180, 512];
  const decoded = await decodeImage(file);

  let fflate;
  try {
    fflate = await loadFflate();
  } catch (e) {
    throw new Error(
      "کتابخانه ZIP (fflate) بارگذاری نشد. اتصال اینترنت را بررسی کنید. (" +
      (e.message || e) + ")"
    );
  }

  const files = {};
  for (const size of sizes) {
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(decoded.image, 0, 0, size, size);
    const blob = await toBlob(canvas, "image/png");
    const bytes = new Uint8Array(await blob.arrayBuffer());
    files[`icon-${size}x${size}.png`] = bytes;
  }
  if (decoded.image.close) decoded.image.close();

  const zipped = fflate.zipSync(files);
  const blob = new Blob([zipped], { type: "application/zip" });
  const outFile = makeOutputFile(
    blob, `favicons-${stripExtension(file.name)}`, "zip", "application/zip"
  );
  return {
    file: outFile,
    sizes: sizes.map((s) => `${s}×${s}`).join("، "),
    size_kb: Math.round(blob.size / 1024 * 10) / 10,
    metadata_note: "متادیتا حذف شد",
  };
};

export default {
  id: "image_tools.util.favicon_generator",
  slug: "favicon-generator",
  title: "تولید Favicon",
  description: "تولید آیکون‌های ۱۶، ۳۲، ۴۸، ۱۸۰، ۵۱۲ و بسته ZIP",
  category: "image_tools/util",
  tags: ["favicon", "آیکون", "zip"],
  inputs: [
    { name: "file", type: "file", label: "فایل تصویر مربعی", accept: "image/*", required: true },
  ],
  outputs: [
    { name: "file", type: "file", label: "بستهٔ فشرده" },
    { name: "sizes", type: "text", label: "اندازه‌ها" },
    { name: "size_kb", type: "number", label: "حجم بستهٔ فشرده", unit: "KB" },
    { name: "metadata_note", type: "text", label: "حریم خصوصی" },
  ],
  acceptsChain: ["image/*"],
  producesChain: ["application/zip", "file"],
  compute,
  examples: [],
};