// path: static/js/tools/text/encoding/url_decode.js
function calc(inputs) {
  const text = String(inputs.text ?? "");
  if (!text) throw new Error("متن را وارد کنید");
  try {
    return { result: decodeURIComponent(text) };
  } catch {
    throw new Error("ورودی percent-encoding نامعتبر است");
  }
}

export default {
  id: "text_tools.encoding.url_decode",
  slug: "url-decode",
  title: "رمزگشایی URL",
  description: "رمزگشایی percent-encoding",
  category: "text_tools/encoding",
  tags: ["url", "decode"],
  inputs: [{ name: "text", type: "textarea", label: "ورودی کدگذاری‌شده", required: true }],
  outputs: [{ name: "result", type: "text", label: "متن" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { text: "hello%20world" }, expect: calc({ text: "hello%20world" }) },
    { inputs: { text: "%D8%B3%D9%84%D8%A7%D9%85" }, expect: calc({ text: "%D8%B3%D9%84%D8%A7%D9%85" }) },
  ],
};