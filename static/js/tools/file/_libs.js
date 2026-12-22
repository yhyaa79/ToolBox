// path: static/js/tools/file/_libs.js
// Lazy loaders for CDN libraries. All computation is local.
// CSP allows script-src + connect-src from https://cdn.jsdelivr.net

const CDN = {
  pdfjs: "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js",
  pdfjsWorker: "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js",
  pdflib: "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js",
  xlsx: "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js",
  fflate: "https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js",
  mammoth: "https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js",
  jsyaml: "https://cdn.jsdelivr.net/npm/js-yaml@4.1.0/dist/js-yaml.min.js",
};

const _loaded = new Map();

export async function loadScript(name, url) {
  if (window[name]) return window[name];
  const script = document.createElement("script");
  script.src = url;
  script.crossOrigin = "anonymous";
  document.head.appendChild(script);
  await new Promise((resolve, reject) => {
    script.onload = resolve;
    script.onerror = () => reject(new Error(`بارگذاری کتابخانه از CDN ناموفق بود: ${name}`));
  });
  if (!window[name]) {
    throw new Error(`کتابخانه ${name} بارگذاری شد اما در دسترس نیست`);
  }
  return window[name];
}

export async function loadPdfJs() {
  if (_loaded.has("pdfjs")) return _loaded.get("pdfjs");
  await loadScript("pdfjsLib", CDN.pdfjs);
  if (!window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
    // Load worker as blob to stay compatible with worker-src 'self' blob: CSP
    const wb = await fetch(CDN.pdfjsWorker).then((r) => {
      if (!r.ok) throw new Error("دانلود worker pdf.js ناموفق");
      return r.blob();
    });
    const blobUrl = URL.createObjectURL(wb);
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = blobUrl;
  }
  _loaded.set("pdfjs", window.pdfjsLib);
  return window.pdfjsLib;
}

export async function loadPdfLib() {
  if (_loaded.has("pdflib")) return _loaded.get("pdflib");
  await loadScript("PDFLib", CDN.pdflib);
  _loaded.set("pdflib", window.PDFLib);
  return window.PDFLib;
}

export async function loadSheetJs() {
  if (_loaded.has("xlsx")) return _loaded.get("xlsx");
  await loadScript("XLSX", CDN.xlsx);
  _loaded.set("xlsx", window.XLSX);
  return window.XLSX;
}

export async function loadFflate() {
  if (_loaded.has("fflate")) return _loaded.get("fflate");
  const mod = await import(/* @vite-ignore */ CDN.fflate);
  _loaded.set("fflate", mod);
  return mod;
}

export async function loadMammoth() {
  if (_loaded.has("mammoth")) return _loaded.get("mammoth");
  await loadScript("mammoth", CDN.mammoth);
  _loaded.set("mammoth", window.mammoth);
  return window.mammoth;
}

export async function loadJsYaml() {
  if (_loaded.has("jsyaml")) return _loaded.get("jsyaml");
  await loadScript("jsyaml", CDN.jsyaml);
  _loaded.set("jsyaml", window.jsyaml);
  return window.jsyaml;
}