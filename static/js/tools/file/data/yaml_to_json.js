// path: static/js/tools/file/data/yaml_to_json.js
import { loadJsYaml } from "../_libs.js";
import { readFileAsText, checkSize, sanitizeName, makeFile, createProgressBox } from "../_helpers.js";

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل YAML را انتخاب کنید");
  checkSize(file, 50);
  const text = await readFileAsText(file);
  const box = createProgressBox("بارگذاری js-yaml از CDN...");
  try {
    const yaml = await loadJsYaml();
    let parsed;
    try { parsed = yaml.load(text); } catch (e) { throw new Error("YAML نامعتبر: " + e.message); }
    const json = JSON.stringify(parsed, null, 2);
    const base = sanitizeName(file.name);
    const outFile = makeFile(new Blob([json], { type: "application/json" }), `${base}.json`, "application/json");
    return { json, file: outFile };
  } finally {
    box.remove();
  }
};

export default {
  id: "file_converter.data.yaml_to_json",
  slug: "yaml-to-json",
  title: "YAML به JSON",
  description: "تبدیل YAML به JSON (js-yaml از CDN)",
  category: "file_converter/data",
  tags: ["yaml", "json", "تبدیل"],
  inputs: [
    { name: "file", type: "file", label: "فایل YAML", accept: "text/yaml,.yaml,.yml", required: true },
  ],
  outputs: [
    { name: "json", type: "text", label: "دادهٔ ساختاریافته" },
    { name: "file", type: "file", label: "فایل جیسون" },
  ],
  acceptsChain: ["text/yaml", "text/plain", "file"],
  producesChain: ["application/json", "json", "file"],
  compute,
  examples: [],
};