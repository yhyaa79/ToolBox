// path: static/js/tools/image/meta/exif_view.js
// Read EXIF metadata locally. Uses exifr from CDN (lazy-loaded).
import { validateImageFile } from "../_helpers.js";

const CDN_URL = "https://cdn.jsdelivr.net/npm/exifr@7.1.3/dist/full.umd.js";

async function loadExifr() {
  if (window.exifr) return window.exifr;
  const mod = await import(/* @vite-ignore */ CDN_URL);
  return mod.default || window.exifr || mod;
}

const compute = async (inputs) => {
  const file = inputs.file;
  validateImageFile(file);

  let exifr;
  try {
    exifr = await loadExifr();
  } catch (e) {
    throw new Error(
      "کتابخانه EXIF بارگذاری نشد. اتصال اینترنت را بررسی کنید. (" +
      (e.message || e) + ")"
    );
  }
  let data;
  try {
    data = await exifr.parse(file, {
      gps: true, tiff: true, exif: true, icc: false, iptc: false, xmp: false,
    });
  } catch (e) {
    return {
      exif_json: "{}",
      summary: "EXIF خوانده نشد یا وجود ندارد",
      gps_alert: "—",
    };
  }
  if (!data || Object.keys(data).length === 0) {
    return {
      exif_json: "{}",
      summary: "هیچ داده EXIF یافت نشد (فایل تمیز است)",
      gps_alert: "—",
    };
  }
  const hasGps = !!(data.latitude && data.longitude);
  const gps_alert = hasGps
    ? `⚠️ موقعیت مکانی در فایل ذخیره شده: ${data.latitude.toFixed(5)}, ${data.longitude.toFixed(5)} — در ابزار «حذف متادیتا» پاک کنید.`
    : "موقعیت مکانی ذخیره نشده";
  return {
    exif_json: JSON.stringify(data, null, 2),
    summary: `${Object.keys(data).length} فیلد EXIF یافت شد`,
    gps_alert,
  };
};

export default {
  id: "image_tools.meta.exif_view",
  slug: "exif-view",
  title: "مشاهده EXIF",
  description: "خواندن متادیتای EXIF (شامل GPS، دوربین، تاریخ) — بدون آپلود",
  category: "image_tools/meta",
  tags: ["exif", "متادیتا", "gps"],
  inputs: [
    { name: "file", type: "file", label: "فایل تصویر", accept: "image/*", required: true },
  ],
  outputs: [
    { name: "summary", type: "text", label: "خلاصه" },
    { name: "gps_alert", type: "text", label: "هشدار موقعیت مکانی" },
    { name: "exif_json", type: "text", label: "داده EXIF (JSON)" },
  ],
  acceptsChain: ["image/*"],
  producesChain: ["text"],
  compute,
  examples: [],
};