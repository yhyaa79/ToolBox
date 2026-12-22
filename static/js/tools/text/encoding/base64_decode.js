// path: static/js/tools/text/encoding/base64_decode.js
import { base64ToUtf8 } from "../_helpers.js";

function calc(inputs) {
  const b64 = String(inputs.b64 ?? "").trim().replace(/\s+/g, "");
  if (!b64) throw new Error("ورودی Base64 را وارد کنید");
  try {
    return { result: base64ToUtf8(b64) };
  } catch {
    throw new Error("ورودی Base64 نامعتبر است");
  }
}

export default {
  id: "text_tools.encoding.base64_decode",
  slug: "base64-decode",
  title: "رمزگشایی Base64",
  description: "تبدیل Base64 به متن UTF-8",
  category: "text_tools/encoding",
  tags: ["base64", "رمزگشایی", "decode"],
  inputs: [{ name: "b64", type: "textarea", label: "ورودی Base64", required: true }],
  outputs: [{ name: "result", type: "text", label: "متن" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { b64: "aGVsbG8=" }, expect: calc({ b64: "aGVsbG8=" }) },
    { inputs: { b64: "2LPZhNin" }, expect: calc({ b64: "2LPZhNin" }) },
  ],
};