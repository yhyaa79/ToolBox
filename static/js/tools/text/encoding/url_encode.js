// path: static/js/tools/text/encoding/url_encode.js
function calc(inputs) {
  const text = String(inputs.text ?? "");
  if (!text) throw new Error("متن را وارد کنید");
  return { result: encodeURIComponent(text) };
}

export default {
  id: "text_tools.encoding.url_encode",
  slug: "url-encode",
  title: "کدگذاری URL",
  description: "کدگذاری percent-encoding برای URL",
  category: "text_tools/encoding",
  tags: ["url", "encode", "percent"],
  inputs: [{ name: "text", type: "textarea", label: "متن ورودی", required: true }],
  outputs: [{ name: "result", type: "text", label: "کدگذاری‌شده" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { text: "hello world" }, expect: calc({ text: "hello world" }) },
    { inputs: { text: "سلام دنیا" }, expect: calc({ text: "سلام دنیا" }) },
  ],
};