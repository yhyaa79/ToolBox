// path: static/js/tools/text/text/reverse.js
function calc(inputs) {
  const text = String(inputs.text ?? "");
  if (!text) throw new Error("متن را وارد کنید");
  return { result: [...text].reverse().join("") };
}

export default {
  id: "text_tools.text.reverse",
  slug: "reverse",
  title: "معکوس متن",
  description: "معکوس کردن ترتیب کاراکترها",
  category: "text_tools/text",
  tags: ["reverse", "معکوس", "متن"],
  inputs: [{ name: "text", type: "textarea", label: "متن", required: true }],
  outputs: [{ name: "result", type: "text", label: "نتیجه" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { text: "hello" }, expect: calc({ text: "hello" }) },
    { inputs: { text: "سلام" }, expect: calc({ text: "سلام" }) },
  ],
};