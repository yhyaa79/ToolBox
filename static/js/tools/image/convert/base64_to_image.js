// path: static/js/tools/image/convert/base64_to_image.js
import { dataURLToBlob, makeOutputFile } from "../_helpers.js";

const compute = async (inputs) => {
  const dataURL = String(inputs.base64 || "").trim();
  if (!dataURL) throw new Error("مقدار Base64 را وارد کنید");
  if (!dataURL.startsWith("data:")) {
    throw new Error("ورودی باید به شکل data:image/...;base64,... باشد");
  }
  let blob;
  try {
    blob = await dataURLToBlob(dataURL);
  } catch (e) {
    throw new Error("داده Base64 نامعتبر است: " + (e.message || e));
  }
  if (!blob.type.startsWith("image/")) {
    throw new Error("داده Base64 مربوط به تصویر نیست");
  }
  const ext = (blob.type.split("/")[1] || "png").split("+")[0];
  const outFile = makeOutputFile(blob, "decoded-image", ext, blob.type);
  return {
    file: outFile,
    format: blob.type,
    size_kb: Math.round(blob.size / 1024 * 10) / 10,
  };
};

export default {
  id: "image_tools.convert.base64_to_image",
  slug: "base64-to-image",
  title: "Base64 به تصویر",
  description: "تبدیل data URL به فایل تصویر",
  category: "image_tools/convert",
  tags: ["base64", "decode", "تصویر"],
  inputs: [
    { name: "base64", type: "textarea", label: "Data URL (data:image/...;base64,...)",
      required: true },
  ],
  outputs: [
    { name: "file", type: "file", label: "فایل تصویر" },
    { name: "format", type: "text", label: "فرمت" },
    { name: "size_kb", type: "number", label: "حجم", unit: "KB" },
  ],
  acceptsChain: ["text"],
  producesChain: ["image/*", "file"],
  compute,
  examples: [],
};