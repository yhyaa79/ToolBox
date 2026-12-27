// path: static/js/tools/file/data/json_to_xml.js
import { readFileAsText, checkSize, sanitizeName, makeFile } from "../_helpers.js";

function escXml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toXml(name, val, indent = 0) {
  const pad = "  ".repeat(indent);
  if (val === null || val === undefined) return `${pad}<${name}/>`;
  if (Array.isArray(val)) {
    return val.map((item) => toXml(name, item, indent)).join("\n");
  }
  if (typeof val !== "object") return `${pad}<${name}>${escXml(val)}</${name}>`;

  const entries = Object.entries(val);
  const attrs = [];
  const children = [];
  for (const [k, v] of entries) {
    if (k.startsWith("@")) attrs.push(`${k.slice(1)}="${escXml(v)}"`);
    else children.push([k, v]);
  }
  const attrStr = attrs.length ? " " + attrs.join(" ") : "";
  if (children.length === 0) return `${pad}<${name}${attrStr}/>`;
  const inner = children.map(([k, v]) => toXml(k, v, indent + 1)).join("\n");
  return `${pad}<${name}${attrStr}>\n${inner}\n${pad}</${name}>`;
}

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل JSON را انتخاب کنید");
  checkSize(file, 50);
  const text = await readFileAsText(file);
  let parsed;
  try { parsed = JSON.parse(text); } catch (e) { throw new Error("JSON نامعتبر: " + e.message); }

  const rootName = inputs.root || "root";
  let xml;
  if (typeof parsed === "object" && !Array.isArray(parsed) && !parsed["@" + rootName]) {
    xml = `<?xml version="1.0" encoding="UTF-8"?>\n${toXml(rootName, parsed, 0)}`;
  } else {
    xml = `<?xml version="1.0" encoding="UTF-8"?>\n${toXml(rootName, parsed, 0)}`;
  }
  const base = sanitizeName(file.name);
  const outFile = makeFile(new Blob([xml], { type: "application/xml;charset=utf-8" }), `${base}.xml`, "application/xml");
  return { xml, file: outFile };
};

export default {
  id: "file_converter.data.json_to_xml",
  slug: "json-to-xml",
  title: "JSON به XML",
  description: "تبدیل JSON به XML (سازنده محلی)",
  category: "file_converter/data",
  tags: ["json", "xml", "تبدیل"],
  inputs: [
    { name: "file", type: "file", label: "فایل JSON", accept: "application/json,.json", required: true },
    { name: "root", type: "text", label: "نام ریشه (پیش‌فرض: root)", required: false },
  ],
  outputs: [
    { name: "xml", type: "text", label: "سند نشانه‌گذاری‌شده" },
    { name: "file", type: "file", label: "فایل اکس‌ام‌ال" },
  ],
  acceptsChain: ["application/json", "text/plain", "file"],
  producesChain: ["application/xml", "file"],
  compute,
  examples: [],
};