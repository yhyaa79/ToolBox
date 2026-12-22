// path: static/js/tools/text/encoding/jwt_decode.js
import { base64ToUtf8 } from "../_helpers.js";

function decodePart(part) {
  let s = part.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return base64ToUtf8(s);
}

function calc(inputs) {
  const token = String(inputs.token ?? "").trim();
  if (!token) throw new Error("توکن JWT را وارد کنید");
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("JWT باید ۳ بخش داشته باشد (header.payload.signature)");
  let header, payload;
  try {
    header = JSON.parse(decodePart(parts[0]));
    payload = JSON.parse(decodePart(parts[1]));
  } catch (e) {
    throw new Error("JWT نامعتبر: " + (e.message || e));
  }
  return {
    result: JSON.stringify({ header, payload }, null, 2),
    warning: "هشدار: امضای توکن بررسی نشده است. این خروجی فقط برای دیباگ است.",
  };
}

export default {
  id: "text_tools.encoding.jwt_decode",
  slug: "jwt-decode",
  title: "رمزگشایی JWT",
  description: "نمایش Header و Payload یک JWT — بدون بررسی امضا",
  category: "text_tools/encoding",
  tags: ["jwt", "توکن", "decode"],
  inputs: [{ name: "token", type: "textarea", label: "توکن JWT", required: true }],
  outputs: [
    { name: "result", type: "text", label: "محتوا (JSON)" },
    { name: "warning", type: "text", label: "هشدار" },
  ],
  acceptsChain: ["text"], producesChain: ["text", "json"],
  compute: calc,
  examples: [
    { inputs: { token: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig" },
      expect: calc({ token: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig" }) },
  ],
};