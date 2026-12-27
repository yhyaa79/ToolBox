// path: static/js/tools/text/encoding/base64_encode.js
import { utf8ToBase64 } from "../_helpers.js";

function calc(inputs) {
  const text = String(inputs.text ?? "");
  if (!text) throw new Error("متن را وارد کنید");
  return { result: utf8ToBase64(text) };
}

export default {
  id: "text_tools.encoding.base64_encode",
  slug: "base64-encode",
  title: "کدگذاری Base64",
  description: "تبدیل متن به Base64 با پشتیبانی کامل UTF-8",
  category: "text_tools/encoding",
  tags: ["base64", "کدگذاری", "encoding"],
  inputs: [{ name: "text", type: "textarea", label: "متن ورودی", required: true }],
  outputs: [{ name: "result", type: "text", label: "متن کدگذاری‌شده" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { text: "hello" }, expect: calc({ text: "hello" }) },
    { inputs: { text: "سلام" }, expect: calc({ text: "سلام" }) },
  ],
};