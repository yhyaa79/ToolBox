// path: static/js/tools/text/text/word_count.js
function calc(inputs) {
  const text = String(inputs.text ?? "");
  if (!text) throw new Error("متن را وارد کنید");
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const chars = text.length;
  const charsNoSpace = text.replace(/\s/g, "").length;
  const lines = text.split(/\r?\n/).length;
  // ~200 کلمه در دقیقه
  const readMin = words / 200;
  return {
    words,
    chars,
    chars_no_space: charsNoSpace,
    lines,
    read_minutes: Math.round(readMin * 10) / 10,
  };
}

export default {
  id: "text_tools.text.word_count",
  slug: "word-count",
  title: "شمارش کلمات",
  description: "تعداد کلمه، حرف، خط و زمان تخمینی خواندن",
  category: "text_tools/text",
  tags: ["شمارش", "کلمه", "خواندن"],
  inputs: [{ name: "text", type: "textarea", label: "متن", required: true }],
  outputs: [
    { name: "words", type: "number", label: "تعداد کلمه" },
    { name: "chars", type: "number", label: "تعداد کاراکتر" },
    { name: "chars_no_space", type: "number", label: "کاراکتر بدون فاصله" },
    { name: "lines", type: "number", label: "تعداد خط" },
    { name: "read_minutes", type: "number", label: "زمان خواندن", unit: "دقیقه" },
  ],
  acceptsChain: ["text"], producesChain: ["number", "text"],
  compute: calc,
  examples: [
    { inputs: { text: "hello world" }, expect: calc({ text: "hello world" }) },
    { inputs: { text: "a\nb\nc" }, expect: calc({ text: "a\nb\nc" }) },
  ],
};