// path: static/js/tools/text/format/xml_format.js
function prettyXml(xml, indent = "  ") {
  let formatted = "";
  let pad = 0;
  xml = xml.replace(/>\s*</g, "><");
  xml.split(/(?=<)/).forEach((node) => {
    if (/^<\/\w/.test(node)) pad -= 1;
    formatted += indent.repeat(Math.max(0, pad)) + node.trim() + "\n";
    if (/^<\w[^>]*[^\/]>/.test(node) && !/^<.*<\/.*>$/.test(node)) pad += 1;
  });
  return formatted.trim();
}

function calc(inputs) {
  const text = String(inputs.text ?? "").trim();
  if (!text) throw new Error("XML ورودی را وارد کنید");
  const doc = new DOMParser().parseFromString(text, "application/xml");
  const err = doc.querySelector("parsererror");
  if (err) throw new Error("XML نامعتبر: " + (err.textContent || "خطای پارس").slice(0, 200));
  return { result: prettyXml(text) };
}

export default {
  id: "text_tools.format.xml_format",
  slug: "xml-format",
  title: "فرمت XML",
  description: "زیبا کردن XML با تورفتگی",
  category: "text_tools/format",
  tags: ["xml", "فرمت", "زیبا"],
  inputs: [{ name: "text", type: "textarea", label: "XML ورودی", required: true }],
  outputs: [{ name: "result", type: "text", label: "سند نشانه‌گذاری‌شده" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { text: "<root><a>1</a><b>2</b></root>" },
      expect: calc({ text: "<root><a>1</a><b>2</b></root>" }) },
  ],
};