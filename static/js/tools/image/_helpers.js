// path: static/js/tools/image/_helpers.js
// Shared helpers for image_tools. All processing happens in the browser.

export function validateImageFile(file) {
  if (!file) throw new Error("فایل تصویر را انتخاب کنید");
  const ok = file.type.startsWith("image/") ||
    /\.(heic|heif|svg|webp|png|jpg|jpeg|gif|bmp|avif)$/i.test(file.name);
  if (!ok) throw new Error("فایل انتخاب‌شده تصویر نیست");
  if (file.size === 0) throw new Error("فایل خالی است");
  if (file.size > 100 * 1024 * 1024) throw new Error("حجم فایل بیش از ۱۰۰ مگابایت است");
}

function createCanvas(w, h) {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

async function canvasToBlob(canvas, mime, quality) {
  if (canvas instanceof OffscreenCanvas) {
    return await canvas.convertToBlob({ type: mime, quality });
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("کدگذاری تصویر ناموفق"))),
      mime,
      quality
    );
  });
}

export async function decodeImage(file) {
  if (file.type === "image/svg+xml" || /\.svg$/i.test(file.name)) {
    return decodeSvg(file);
  }
  try {
    const bitmap = await createImageBitmap(file);
    return { image: bitmap, width: bitmap.width, height: bitmap.height };
  } catch {
    throw new Error(
      "فایل تصویری قابل خواندن نیست. ممکن است خراب یا فرمت پشتیبانی‌نشده باشد."
    );
  }
}

async function decodeSvg(file) {
  const text = await file.text();
  const blob = new Blob([text], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error("SVG قابل رندر نیست"));
      im.src = url;
    });
    let w = img.naturalWidth || img.width || 0;
    let h = img.naturalHeight || img.height || 0;
    if (!w || !h) {
      const vb = text.match(/viewBox=["']([^"']+)["']/);
      if (vb) {
        const parts = vb[1].split(/[\s,]+/).map(Number);
        if (parts.length === 4) { w = parts[2]; h = parts[3]; }
      }
    }
    if (!w || !h) { w = 512; h = 512; }
    return { image: img, width: w, height: h };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function convertImage(file, mime, options = {}) {
  const { image, width, height } = await decodeImage(file);
  let w = options.width || width;
  let h = options.height || height;
  if (options.width && !options.height) h = Math.round(height * (options.width / width));
  else if (options.height && !options.width) w = Math.round(width * (options.height / height));

  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext("2d");
  if (mime === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(image, 0, 0, w, h);
  const blob = await canvasToBlob(canvas, mime, options.quality ?? 0.92);
  if (image.close) image.close();
  return { blob, width: w, height: h, mime, metadata_stripped: true };
}

export function stripExtension(name) {
  return (name || "image").replace(/\.[^.]+$/, "");
}

export function makeOutputFile(blob, baseName, ext, mime) {
  return new File([blob], `${baseName}.${ext}`, { type: mime });
}

export async function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error("خواندن فایل ناموفق"));
    r.readAsDataURL(blob);
  });
}

export async function dataURLToBlob(dataURL) {
  const res = await fetch(dataURL);
  return res.blob();
}

// Builder for simple convert tools.
export function makeImageTool(cfg) {
  const {
    id, slug, title, description, category, tags,
    targetMime, targetExt, producesChain,
    quality = 0.92,
  } = cfg;

  const compute = async (inputs) => {
    const file = inputs.file;
    validateImageFile(file);
    const blob = await convertImage(file, targetMime, { quality });
    const outFile = makeOutputFile(
      blob.blob, stripExtension(file.name), targetExt, targetMime
    );
    return {
      file: outFile,
      width: blob.width,
      height: blob.height,
      size_kb: Math.round(blob.blob.size / 1024 * 10) / 10,
      metadata_note: "متادیتا (EXIF/GPS) حذف شد",
    };
  };

  return {
    id, slug, title, description, category, tags,
    inputs: [
      { name: "file", type: "file", label: "فایل تصویر", accept: "image/*", required: true },
    ],
    outputs: [
      { name: "file", type: "file", label: "تصویر خروجی" },
      { name: "width", type: "number", label: "عرض", unit: "px" },
      { name: "height", type: "number", label: "ارتفاع", unit: "px" },
      { name: "size_kb", type: "number", label: "حجم", unit: "KB" },
      { name: "metadata_note", type: "text", label: "حریم خصوصی" },
    ],
    acceptsChain: ["image/*"],
    producesChain,
    compute,
    examples: [],
  };
}