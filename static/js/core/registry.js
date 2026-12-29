// path: static/js/core/registry.js
// Fetches manifest, provides search/filter, dynamic import of tool modules.

let _manifestPromise = null;

export async function loadManifest(url = "/static/js/tools/manifest.json") {
  if (_manifestPromise) return _manifestPromise;
  _manifestPromise = (async () => {
    const res = await fetch(url, { credentials: "same-origin", cache: "no-cache" });
    if (!res.ok) throw new Error("بارگذاری manifest با خطا مواجه شد");
    const data = await res.json();
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.tools)) return data.tools;
    return [];
  })();
  return _manifestPromise;
}

export function findToolBySlug(manifest, slug) {
  return manifest.find((t) => t.slug === slug) || null;
}

export function filterTools(manifest, { query = "", category = "" } = {}) {
  const q = query.trim().toLowerCase();
  return manifest.filter((t) => {
    if (category && t.category !== category) return false;
    if (!q) return true;
    const hay = [
      t.title, t.description, t.slug, t.category,
      ...(t.tags || []),
    ].join(" ").toLowerCase();
    return hay.includes(q);
  });
}

export function findCompatibleTools(manifest, producedTypes, excludeSlug) {
  const types = new Set(producedTypes || []);
  return manifest.filter((t) => {
    if (t.slug === excludeSlug) return false;
    const accepts = t.acceptsChain || [];
    for (const a of accepts) {
      if (types.has(a)) return true;
      // Wildcard: "image/*" accepts "image/png"
      if (a.endsWith("/*")) {
        const prefix = a.slice(0, -1);
        for (const p of types) if (p.startsWith(prefix)) return true;
      }
      // Produced "image/*" accepts "image/png" consumer
      if (producedTypes.includes(a)) return true;
    }
    return false;
  });
}

export async function importTool(meta) {
  // Module path in manifest is relative to /static/
  const url = `/static/${meta.module}?v=collections-8`;
  const mod = await import(/* @vite-ignore */ url);
  const tool = Array.isArray(mod.default) ? findToolBySlug(mod.default, meta.slug) : mod.default;
  if (!tool) throw new Error("ابزار در ماژول پیدا نشد");
  return tool;
}
