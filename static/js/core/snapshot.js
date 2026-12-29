// Preserve values, including binary files. Display never evaluates snapshot content.
export const MAX_FILES = 8 * 1024 * 1024;
export const MAX_BODY = 12 * 1024 * 1024;
const forbidden = new Set(['__proto__', 'constructor', 'prototype']);

export async function encodeSnapshot(slug, inputs, outputs) {
  let bytes = 0, nodes = 0;
  async function encode(value, depth = 0) {
    if (depth > 24 || ++nodes > 100000) throw Error('ساختار نتیجه برای اشتراک بیش از حد بزرگ است');
    if (value instanceof Blob) {
      bytes += value.size;
      if (bytes > MAX_FILES) throw Error('برای اشتراک، مجموع فایل‌های ورودی و خروجی باید حداکثر ۸ مگابایت باشد');
      const array = new Uint8Array(await value.arrayBuffer());
      let binary = '';
      for (let i = 0; i < array.length; i += 8192) binary += String.fromCharCode(...array.subarray(i, i + 8192));
      return {$type: 'file', name: typeof value.name === 'string' ? value.name.slice(0, 255) : null, mime: value.type, lastModified: value.lastModified || 0, data: btoa(binary)};
    }
    if (Array.isArray(value)) return Promise.all(value.map(x => encode(x, depth + 1)));
    if (value && typeof value === 'object') {
      const result = {};
      for (const [key, child] of Object.entries(value)) {
        if (forbidden.has(key) || key === '$type') throw Error('ساختار نتیجه پشتیبانی نمی‌شود');
        result[key] = await encode(child, depth + 1);
      }
      return result;
    }
    if (value === undefined) return null;
    if (typeof value === 'number' && !Number.isFinite(value)) throw Error('نتیجه شامل عدد نامعتبر است');
    if (value !== null && !['string', 'number', 'boolean'].includes(typeof value)) throw Error('این نوع نتیجه قابل اشتراک نیست');
    return value;
  }
  const payload = {version: 1, slug, inputs: await encode(inputs), outputs: await encode(outputs)};
  if (new TextEncoder().encode(JSON.stringify(payload)).length > MAX_BODY) throw Error('محتوا برای اشتراک بیش از حد بزرگ است');
  return payload;
}

export function decodeSnapshot(payload, slug) {
  if (payload?.version !== 1 || payload.slug !== slug || !payload.inputs || !payload.outputs || typeof payload.inputs !== 'object' || typeof payload.outputs !== 'object' || Array.isArray(payload.inputs) || Array.isArray(payload.outputs)) throw Error('این اشتراک متعلق به این ابزار نیست یا معتبر نیست');
  let bytes = 0, nodes = 0;
  function decode(value, depth = 0) {
    if (depth > 24 || ++nodes > 100000) throw Error('ساختار اشتراک نامعتبر است');
    if (Array.isArray(value)) return value.map(x => decode(x, depth + 1));
    if (value && typeof value === 'object') {
      if (Object.keys(value).some(k => forbidden.has(k))) throw Error('ساختار اشتراک نامعتبر است');
      if (value.$type === 'file') {
        if (typeof value.data !== 'string') throw Error('فایل اشتراکی نامعتبر است');
        bytes += Math.floor(value.data.length * 3 / 4);
        if (bytes > MAX_FILES + 1024) throw Error('فایل اشتراکی بزرگ‌تر از حد مجاز است');
        const binary = atob(value.data);
        const content = Uint8Array.from(binary, c => c.charCodeAt(0));
        if (value.name === null) return new Blob([content], {type: String(value.mime || '')});
        return new File([content], String(value.name ?? 'file'), {type: String(value.mime || ''), lastModified: Number(value.lastModified) || 0});
      }
      if ('$type' in value) throw Error('نوع اشتراک پشتیبانی نمی‌شود');
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, decode(v, depth + 1)]));
    }
    return value;
  }
  return {inputs: decode(payload.inputs), outputs: decode(payload.outputs)};
}
