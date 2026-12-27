// path: static/js/tools/file/doc/markdown_to_pdf.js
// Renders markdown to HTML, then HTML to canvas, then canvas to PDF pages.
// This approach handles Persian RTL text correctly (browser shapes it).
// Note: PDF text is not selectable (rendered as images).
import { loadPdfLib } from "../_libs.js";
import { readFileAsText, checkSize, sanitizeName, makeFile, createProgressBox } from "../_helpers.js";

function markdownToHtml(md) {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = (s) => esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let inCode = false, inList = false;
  const closeList = () => { if (inList) { out.push("</ul>"); inList = false; } };
  for (const line of lines) {
    if (line.startsWith("```")) {
      if (inCode) { out.push("</code></pre>"); inCode = false; }
      else { out.push("<pre><code>"); inCode = true; }
      continue;
    }
    if (inCode) { out.push(esc(line)); continue; }
    if (/^\s*$/.test(line)) { closeList(); continue; }
    let m;
    if ((m = line.match(/^### (.+)/))) { closeList(); out.push(`<h3>${inline(m[1])}</h3>`); continue; }
    if ((m = line.match(/^## (.+)/))) { closeList(); out.push(`<h2>${inline(m[1])}</h2>`); continue; }
    if ((m = line.match(/^# (.+)/))) { closeList(); out.push(`<h1>${inline(m[1])}</h1>`); continue; }
    if (/^\s*[-*] (.+)/.test(line)) {
      if (!inList) { out.push("<ul>"); inList = true; }
      out.push(`<li>${inline(line.replace(/^\s*[-*] /, ""))}</li>`);
      continue;
    }
    closeList();
    out.push(`<p>${inline(line)}</p>`);
  }
  if (inCode) out.push("</code></pre>");
  closeList();
  return out.join("\n");
}

async function renderHtmlToCanvas(html, width) {
  const wrapper = document.createElement("div");
  wrapper.style.cssText = `
    position: fixed; top: -99999px; left: 0;
    width: ${width}px; background: #fff; color: #000;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Tahoma, sans-serif;
    font-size: 15px; line-height: 1.6; padding: 40px;
    direction: rtl; text-align: right;
  `;
  wrapper.innerHTML = html;
  document.body.appendChild(wrapper);
  const height = Math.ceil(wrapper.getBoundingClientRect().height);
  document.body.removeChild(wrapper);
  if (height <= 0) throw new Error("محتوا خالی است");

  // Use SVG foreignObject to render HTML to image
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const fo = document.createElementNS("http://www.w3.org/2000/svg", "foreignObject");
  fo.setAttribute("width", "100%");
  fo.setAttribute("height", "100%");
  const xhtmlDiv = document.createElementNS("http://www.w3.org/1999/xhtml", "div");
  xhtmlDiv.setAttribute("xmlns", "http://www.w3.org/1999/xhtml");
  xhtmlDiv.setAttribute("style", `
    width: 100%; background: #fff; color: #000;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Tahoma, sans-serif;
    font-size: 15px; line-height: 1.6; padding: 40px;
    direction: rtl; text-align: right; box-sizing: border-box;
  `);
  xhtmlDiv.innerHTML = html;
  fo.appendChild(xhtmlDiv);
  svg.appendChild(fo);

  const svgString = new XMLSerializer().serializeToString(svg);
  const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error("رندر HTML به تصویر ناموفق بود"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d").drawImage(img, 0, 0);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const compute = async (inputs) => {
  const file = inputs.file;
  if (!file) throw new Error("فایل Markdown را انتخاب کنید");
  checkSize(file, 50);
  const md = await readFileAsText(file);
  if (!md.trim()) throw new Error("فایل خالی است");

  const box = createProgressBox("تبدیل Markdown به HTML...");
  try {
    const html = markdownToHtml(md);
    const width = 793; // A4 at 96dpi
    box.setStatus("رندر به تصویر...");
    const canvas = await renderHtmlToCanvas(html, width);

    box.setStatus("بارگذاری pdf-lib از CDN...");
    const { PDFDocument } = await loadPdfLib();
    const doc = await PDFDocument.create();

    // Slice canvas into A4-sized pages (1123px height at 96dpi ≈ A4 at 96dpi)
    const pageHeightPx = Math.round(width * 1.414); // A4 ratio
    const totalPages = Math.max(1, Math.ceil(canvas.height / pageHeightPx));
    for (let p = 0; p < totalPages; p++) {
      box.setStatus(`صفحه ${p + 1} از ${totalPages}...`);
      const sliceH = Math.min(pageHeightPx, canvas.height - p * pageHeightPx);
      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = sliceH;
      slice.getContext("2d").drawImage(
        canvas, 0, p * pageHeightPx, canvas.width, sliceH,
        0, 0, canvas.width, sliceH
      );
      const pngBlob = await new Promise((r) => slice.toBlob(r, "image/png"));
      const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
      const image = await doc.embedPng(pngBytes);
      const pdfPage = doc.addPage([width, sliceH]);
      pdfPage.drawImage(image, { x: 0, y: 0, width, height: sliceH });
    }

    box.setStatus("ذخیره PDF...");
    const outBytes = await doc.save();
    const outBlob = new Blob([outBytes], { type: "application/pdf" });
    const base = sanitizeName(file.name);
    const outFile = makeFile(outBlob, `${base}.pdf`, "application/pdf");
    return {
      file: outFile,
      page_count: totalPages,
      size_kb: Math.round(outBlob.size / 1024 * 10) / 10,
      note: "متن به تصویر رندر شد تا فارسی و RTL درست نمایش داده شود. متن PDF قابل انتخاب نیست.",
    };
  } finally {
    box.remove();
  }
};

export default {
  id: "file_converter.doc.markdown_to_pdf",
  slug: "markdown-to-pdf",
  title: "Markdown به PDF",
  description: "تبدیل مارک‌داون به PDF (رندر HTML→Canvas→PDF؛ فارسی پشتیبانی می‌شود)",
  category: "file_converter/doc",
  tags: ["markdown", "pdf", "تبدیل"],
  inputs: [
    { name: "file", type: "file", label: "فایل Markdown", accept: ".md,.markdown,text/markdown,text/plain", required: true },
  ],
  outputs: [
    { name: "file", type: "file", label: "سند پی‌دی‌اف" },
    { name: "page_count", type: "number", label: "تعداد صفحه" },
    { name: "size_kb", type: "number", label: "حجم", unit: "KB" },
    { name: "note", type: "text", label: "توضیح" },
  ],
  acceptsChain: ["text/markdown", "text/plain", "file"],
  producesChain: ["application/pdf", "pdf", "file"],
  compute,
  examples: [],
};