// path: static/js/tools/image/convert/image_to_base64.js
import { validateImageFile, blobToDataURL } from "../_helpers.js";

const compute = async (inputs) => {
  const file = inputs.file;
  validateImageFile(file);
  const dataURL = await blobToDataURL(file);
  return {
    base64: dataURL,
    size_chars: dataURL.length,
    note: "فایل تصویر محلی خوانده شد؛ هیچ بایتی ارسال نشد",
  };
};

export default {
  id: "image_tools.convert.image_to_base64",
  slug: "image-to-base64",
  title: "تصویر به Base64",
  description: "تبدیل فایل تصویر به data URL با کدگذاری Base64",
  category: "image_tools/convert",
  tags: ["base64", "data url", "تصویر"],
  inputs: [
    { name: "file", type: "file", label: "فایل تصویر", accept: "image/*", required: true },
  ],
  outputs: [
    { name: "base64", type: "text", label: "نشانی داده" },
    { name: "size_chars", type: "number", label: "طول متن کدگذاری‌شده", unit: "کاراکتر" },
    { name: "note", type: "text", label: "حریم خصوصی" },
  ],
  acceptsChain: ["image/*"],
  producesChain: ["text"],
  compute,
  examples: [],
};