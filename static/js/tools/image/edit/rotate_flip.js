// path: static/js/tools/image/edit/rotate_flip.js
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

  const rotate = Number(inputs.rotate) || 0;
  const flipH = inputs.flip_h === true;
  const flipV = inputs.flip_v === true;
  const angle = (rotate * Math.PI) / 180;
  const cos = Math.abs(Math.cos(angle));
  const sin = Math.abs(Math.sin(angle));
  const newW = Math.round(width * cos + height * sin);
  const newH = Math.round(width * sin + height * cos);

  const canvas = createCanvas(newW, newH);
  const ctx = canvas.getContext("2d");
  ctx.translate(newW / 2, newH / 2);
  ctx.rotate(angle);
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  ctx.drawImage(image, -width / 2, -height / 2);
  const blob = await toBlob(canvas, "image/png", 0.92);
  if (image.close) image.close();

  const outFile = makeOutputFile(
    blob, `${stripExtension(file.name)}-rotated`, "png", "image/png"
  );
  return {
    file: outFile,
    width: newW,
    height: newH,
    size_kb: Math.round(blob.size / 1024 * 10) / 10,
    metadata_note: "متادیتا (EXIF/GPS) حذف شد",
  };
};

export default {
  id: "image_tools.edit.rotate_flip",
  slug: "rotate-flip",
  title: "چرخش و آینه",
  description: "چرخش ۹۰/۱۸۰/۲۷۰ درجه و آینه افقی/عمودی",
  category: "image_tools/edit",
  tags: ["rotate", "چرخش", "flip", "آینه"],
  inputs: [
    { name: "file", type: "file", label: "فایل تصویر", accept: "image/*", required: true },
    {
      name: "rotate", type: "select", label: "چرخش", required: true,
      options: [
        { value: "0", label: "بدون چرخش" },
        { value: "90", label: "۹۰ درجه" },
        { value: "180", label: "۱۸۰ درجه" },
        { value: "270", label: "۲۷۰ درجه" },
      ],
    },
    { name: "flip_h", type: "checkbox", label: "آینه افقی", required: false },
    { name: "flip_v", type: "checkbox", label: "آینه عمودی", required: false },
  ],
  outputs: [
    { name: "file", type: "file", label: "تصویر خروجی" },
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