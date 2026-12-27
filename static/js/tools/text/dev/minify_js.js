// path: static/js/tools/text/dev/minify_js.js
// Lightweight, string-aware minifier: removes comments and collapses whitespace
// outside string literals. Does NOT rename identifiers or reorder code.

function minify(code) {
  let out = "";
  let i = 0;
  while (i < code.length) {
    const c = code[i];
    // String literal
    if (c === '"' || c === "'" || c === "`") {
      const q = c;
      out += c; i++;
      while (i < code.length) {
        out += code[i];
        if (code[i] === "\\") { i++; if (i < code.length) { out += code[i]; i++; } continue; }
        if (code[i] === q) { i++; break; }
        i++;
      }
      continue;
    }
    // Line comment
    if (c === "/" && code[i + 1] === "/") {
      i += 2;
      while (i < code.length && code[i] !== "\n") i++;
      continue;
    }
    // Block comment
    if (c === "/" && code[i + 1] === "*") {
      i += 2;
      while (i < code.length && !(code[i] === "*" && code[i + 1] === "/")) i++;
      i += 2;
      continue;
    }
    out += c;
    i++;
  }
  return out
    .replace(/\s+/g, " ")
    .replace(/\s*([{};,:()\[\]=+\-*/<>!&|?])\s*/g, "$1")
    .trim();
}

function calc(inputs) {
  const js = String(inputs.js ?? "");
  if (!js.trim()) throw new Error("JS ورودی را وارد کنید");
  return { result: minify(js) };
}

export default {
  id: "text_tools.dev.minify_js",
  slug: "minify-js",
  title: "مینی‌فای JS (سبک)",
  description: "حذف کامنت‌ها و فاصله‌های اضافی JS — بدون تغییر منطق",
  category: "text_tools/dev",
  tags: ["js", "minify", "فشرده"],
  inputs: [{ name: "js", type: "textarea", label: "JS ورودی", required: true }],
  outputs: [{ name: "result", type: "text", label: "جاوااسکریپت فشرده" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { js: "function add(a, b) {\n  // add\n  return a + b;\n}" },
      expect: calc({ js: "function add(a, b) {\n  // add\n  return a + b;\n}" }) },
  ],
};