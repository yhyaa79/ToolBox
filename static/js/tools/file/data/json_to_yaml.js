// path: static/js/tools/file/data/json_to_yaml.js
import { loadJsYaml } from "../_libs.js";
import { readFileAsText, checkSize, sanitizeName, makeFile, createProgressBox } from "../_helpers.js";

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل JSON را انتخاب کنید");
  checkSize(file, 50);
  const text = await readFileAsText(file);
  let parsed;
  try { parsed = JSON.parse(text); } catch (e) { throw new Error("JSON نامعتبر: " + e.message); }
  const box = createProgressBox("بارگذاری js-yaml از CDN...");
  try {
    const yaml = await loadJsYaml();
    const out = yaml.dump(parsed, { indent: 2, lineWidth: 120 });
    const base = sanitizeName(file.name);
    const outFile = makeFile(new Blob([out], { type: "text/yaml;charset=utf-8" }), `${base}.yaml`, "text/yaml");
    return { yaml: out, file: outFile };
  } finally {
    box.remove();
  }
};

export default {
  id: "file_converter.data.json_to_yaml",
  slug: "json-to-yaml",
  title: "JSON به YAML",
  description: "تبدیل JSON به YAML (js-yaml از CDN)",
  category: "file_converter/data",
  tags: ["json", "yaml", "تبدیل"],
  inputs: [
    { name: "file", type: "file", label: "فایل JSON", accept: "application/json,.json", required: true },
  ],
  outputs: [
    { name: "yaml", type: "text", label: "دادهٔ ساختاریافته" },
    { name: "file", type: "file", label: "فایل یَمِل" },
  ],
  acceptsChain: ["application/json", "text/plain", "file"],
  producesChain: ["text/yaml", "file"],
  compute,
  examples: [],
};