// path: static/js/tools/text/dev/minify_css.js
function calc(inputs) {
  const css = String(inputs.css ?? "");
  if (!css.trim()) throw new Error("CSS ورودی را وارد کنید");
  const min = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{}:;,])\s*/g, "$1")
    .replace(/;}/g, "}")
    .trim();
  return { result: min };
}

export default {
  id: "text_tools.dev.minify_css",
  slug: "minify-css",
  title: "مینی‌فای CSS",
  description: "حذف فاصله‌ها و کامنت‌های CSS",
  category: "text_tools/dev",
  tags: ["css", "minify", "فشرده"],
  inputs: [{ name: "css", type: "textarea", label: "CSS ورودی", required: true }],
  outputs: [{ name: "result", type: "text", label: "شیوه‌نامهٔ فشرده" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { css: "body {\n  color: red;\n  /* comment */\n  margin: 0;\n}" },
      expect: calc({ css: "body {\n  color: red;\n  /* comment */\n  margin: 0;\n}" }) },
  ],
};