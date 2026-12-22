// path: static/js/tools/text/text/case_convert.js
function splitWords(s) {
  return s
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_\-\s]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function calc(inputs) {
  const text = String(inputs.text ?? "");
  if (!text) throw new Error("متن را وارد کنید");
  const mode = inputs.mode || "upper";
  const words = splitWords(text);
  let out;
  switch (mode) {
    case "upper": out = text.toUpperCase(); break;
    case "lower": out = text.toLowerCase(); break;
    case "title": out = words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" "); break;
    case "camel":
      out = words.length ? words[0].toLowerCase() +
        words.slice(1).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join("") : "";
      break;
    case "snake": out = words.map((w) => w.toLowerCase()).join("_"); break;
    case "kebab": out = words.map((w) => w.toLowerCase()).join("-"); break;
    default: throw new Error("حالت نامعتبر");
  }
  return { result: out };
}

export default {
  id: "text_tools.text.case_convert",
  slug: "case-convert",
  title: "تبدیل حالت متن",
  description: "upper، lower، title، camel، snake، kebab",
  category: "text_tools/text",
  tags: ["case", "حالت", "متن"],
  inputs: [
    { name: "text", type: "textarea", label: "متن", required: true },
    {
      name: "mode", type: "select", label: "حالت خروجی", required: true,
      options: [
        { value: "upper", label: "UPPER CASE" },
        { value: "lower", label: "lower case" },
        { value: "title", label: "Title Case" },
        { value: "camel", label: "camelCase" },
        { value: "snake", label: "snake_case" },
        { value: "kebab", label: "kebab-case" },
      ],
    },
  ],
  outputs: [{ name: "result", type: "text", label: "نتیجه" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { text: "hello world", mode: "upper" }, expect: calc({ text: "hello world", mode: "upper" }) },
    { inputs: { text: "Hello World", mode: "snake" }, expect: calc({ text: "Hello World", mode: "snake" }) },
  ],
};