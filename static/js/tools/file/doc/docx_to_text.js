// path: static/js/tools/file/doc/docx_to_text.js
import { loadMammoth } from "../_libs.js";
import { checkSize, sanitizeName, makeFile, createProgressBox, fileToBytes } from "../_helpers.js";

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل DOCX را انتخاب کنید");
  checkSize(file, 50);
  const format = inputs.format || "text";

  const box = createProgressBox("بارگذاری mammoth.js از CDN...");
  try {
    const mammoth = await loadMammoth();
    box.setStatus("استخراج متن...");
    const bytes = await fileToBytes(file);
    const opts = format === "html"
      ? {}
      : { styleMap: ["p[style-name='Heading 1'] => h1:fresh",
                     "p[style-name='Heading 2'] => h2:fresh"] };
    let result;
    try {
      result = await mammoth.convertToHtml({ arrayBuffer: bytes.buffer }, opts);
    } catch (e) {
      throw new Error("DOCX نامعتبر یا رمزگذاری‌شده: " + (e.message || e));
    }
    const html = result.value || "";
    const text = html.replace(/<[^>]+>/g, "").replace(/\n{3,}/g, "\n\n").trim();
    const base = sanitizeName(file.name);
    const outMime = format === "html" ? "text/html" : "text/plain";
    const outExt = format === "html" ? "html" : "txt";
    const outContent = format === "html" ? html : text;
    const outFile = makeFile(
      new Blob([outContent], { type: outMime + ";charset=utf-8" }),
      `${base}.${outExt}`, outMime
    );
    return {
      text: format === "html" ? html : text,
      file: outFile,
      format,
      message_count: (result.messages || []).length,
    };
  } finally {
    box.remove();
  }
};

export default {
  id: "file_converter.doc.docx_to_text",
  slug: "docx-to-text",
  title: "DOCX به متن",
  description: "استخراج متن از Word (با mammoth.js از CDN)",
  category: "file_converter/doc",
  tags: ["docx", "word", "متن"],
  inputs: [
    { name: "file", type: "file", label: "فایل DOCX", accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document", required: true },
    {
      name: "format", type: "select", label: "فرمت خروجی", required: true,
      options: [
        { value: "text", label: "متن ساده" },
        { value: "html", label: "HTML" },
      ],
    },
  ],
  outputs: [
    { name: "text", type: "text", label: "متن استخراج‌شده" },
    { name: "file", type: "file", label: "فایل خروجی" },
    { name: "format", type: "text", label: "فرمت" },
    { name: "message_count", type: "number", label: "تعداد هشدارها" },
  ],
  acceptsChain: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "file"],
  producesChain: ["text", "file"],
  compute,
  examples: [],
};