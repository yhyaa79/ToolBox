// path: static/js/tools/image/convert/heic_to_jpg.js
// HEIC/HEIF -> JPG via heic2any WASM from CDN (lazy-loaded on demand).
import {
  validateImageFile, convertImage, stripExtension, makeOutputFile,
} from "../_helpers.js";

const CDN_URL = "https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js";

async function loadHeic2Any() {
  if (window.heic2any) return window.heic2any;
  const mod = await import(/* @vite-ignore */ CDN_URL);
  const fn = mod.default || window.heic2any;
  if (!fn) throw new Error("کتابخانه heic2any بارگذاری نشد");
  return fn;
}

const compute = async (inputs) => {
  const file = inputs.file;
  validateImageFile(file);
  const isHeic = /\.(heic|heif)$/i.test(file.name) ||
    file.type === "image/heic" || file.type === "image/heif";
  if (!isHeic) throw new Error("فایل باید HEIC یا HEIF باشد");

  let heic2any;
  try {
    heic2any = await loadHeic2Any();
  } catch (e) {
    throw new Error(
      "کتابخانه HEIC بارگذاری نشد. اتصال اینترنت را بررسی کنید یا تصویر را دستی تبدیل کنید. (" +
      (e.message || e) + ")"
    );
  }

  let pngBlob;
  try {
    pngBlob = await heic2any({ blob: file, toType: "image/png" });
  } catch (e) {
    throw new Error("تبدیل HEIC ناموفق بود: " + (e.message || e));
  }
  if (Array.isArray(pngBlob)) pngBlob = pngBlob[0];

  // Re-encode PNG -> JPG via canvas to normalize and strip metadata.
  const pngFile = new File(
    [pngBlob], stripExtension(file.name) + ".png", { type: "image/png" }
  );
  const jpg = await convertImage(pngFile, "image/jpeg", { quality: 0.92 });
  const outFile = makeOutputFile(
    jpg.blob, stripExtension(file.name), "jpg", "image/jpeg"
  );
  return {
    file: outFile,
    width: jpg.width,
    height: jpg.height,
    size_kb: Math.round(jpg.blob.size / 1024 * 10) / 10,
    metadata_note: "متادیتا (EXIF/GPS) حذف شد",
  };
};

export default {
  id: "image_tools.convert.heic_to_jpg",
  slug: "heic-to-jpg",
  title: "HEIC به JPG",
  description: "تبدیل HEIC/HEIF به JPG (نیاز به کتابخانه WASM از CDN)",
  category: "image_tools/convert",
  tags: ["heic", "heif", "jpg", "iphone"],
  inputs: [
    { name: "file", type: "file", label: "فایل HEIC/HEIF",
      accept: "image/heic,image/heif,.heic,.heif", required: true },
  ],
  outputs: [
    { name: "file", type: "file", label: "تصویر جی‌پی‌جی" },
    { name: "width", type: "number", label: "عرض", unit: "px" },
    { name: "height", type: "number", label: "ارتفاع", unit: "px" },
    { name: "size_kb", type: "number", label: "حجم", unit: "KB" },
    { name: "metadata_note", type: "text", label: "حریم خصوصی" },
  ],
  acceptsChain: ["image/*"],
  producesChain: ["image/jpeg", "file"],
  compute,
  examples: [],
};