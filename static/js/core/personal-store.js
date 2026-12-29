// Local, transactional storage. No notebook or recipe content is sent to the server.
const DB = 'tbox-personal-v1';
const BLOCKED = new Set(['__proto__', 'prototype', 'constructor']);
export const identifier = () => crypto.randomUUID();
export const numeric = value => {
  const raw = String(value).trim().replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632)).replaceAll('٫', '.').replace(/[٬,]/g, '');
  if (!raw || !Number.isFinite(Number(raw))) throw Error('یک عدد معتبر وارد کنید');
  return Number(raw);
};

export function validRecord(record) {
  if (!record || typeof record !== 'object' || typeof record.id !== 'string' || record.id.length > 100 || !record.id) throw Error('شناسهٔ نامعتبر');
  const json = JSON.stringify(record);
  if (json.length > 2_000_000) throw Error('این مورد بیش از حد بزرگ است');
  JSON.parse(json, (key, value) => { if (BLOCKED.has(key)) throw Error('ساختار نامعتبر'); return value; });
  if (!['book', 'note', 'recipe', 'share', 'run'].includes(record.kind)) throw Error('نوع مورد نامعتبر');
  if (record.kind !== 'run' && (typeof record.title !== 'string' || !record.title.trim() || record.title.length > 200)) throw Error('عنوان را تا ۲۰۰ نویسه وارد کنید');
  if (record.kind === 'note') {
    if (typeof record.bookId !== 'string' || !record.bookId || !['text', 'number'].includes(record.type) || typeof record.value !== 'string' || !record.value.trim()) throw Error('محتوای دفترچه را وارد کنید');
    if (record.type === 'number') numeric(record.value);
  }
  if (record.kind === 'recipe') {
    if (!Array.isArray(record.steps) || !record.steps.length || record.steps.length > 30) throw Error('دستورکار باید بین ۱ تا ۳۰ مرحله داشته باشد');
    for (const [index, step] of record.steps.entries()) {
      if (!step || typeof step.slug !== 'string' || !step.settings || typeof step.settings !== 'object' || Array.isArray(step.settings) || !step.bindings || typeof step.bindings !== 'object' || Array.isArray(step.bindings)) throw Error('مرحلهٔ نامعتبر');
      if (Object.values(step.settings).some(v => !['string', 'number', 'boolean'].includes(typeof v))) throw Error('فقط تنظیمات ساده ذخیره می‌شوند');
      for (const binding of Object.values(step.bindings)) {
        if (!binding || !Number.isInteger(binding.step) || binding.step < 0 || binding.step >= index || typeof binding.output !== 'string') throw Error('هر مرحله فقط می‌تواند از خروجی مراحل قبلی استفاده کند');
      }
    }
  }
  return record;
}

async function transaction(mode, action) {
  if (!globalThis.indexedDB) throw Error('ذخیرهٔ محلی در این مرورگر در دسترس نیست');
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('records', {keyPath: 'id'});
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(Error('باز کردن حافظهٔ محلی ممکن نشد'));
    request.onblocked = () => reject(Error('برای آماده‌سازی حافظه، برگه‌های قدیمی سایت را ببندید'));
  });
  return new Promise((resolve, reject) => {
    const tx = db.transaction('records', mode);
    let result;
    tx.oncomplete = () => { db.close(); resolve(result); };
    tx.onerror = tx.onabort = () => { db.close(); reject(Error('ذخیره انجام نشد؛ فضای مرورگر یا مجوز ذخیره‌سازی را بررسی کنید')); };
    action(tx.objectStore('records'), value => { result = value; });
  });
}

export const all = (kind) => transaction('readonly', (store, done) => {
  store.getAll().onsuccess = e => done(e.target.result.filter(x => !kind || x.kind === kind));
});
export const get = id => transaction('readonly', (store, done) => { store.get(id).onsuccess = e => done(e.target.result); });
export const put = record => {
  validRecord(record);
  const saved = {...record, updatedAt: new Date().toISOString()};
  return transaction('readwrite', (store, done) => { store.put(saved); done(saved); });
};
export const remove = id => transaction('readwrite', store => {
  store.delete(id);
  store.getAll().onsuccess = e => e.target.result.filter(x => x.kind === 'note' && x.bookId === id).forEach(x => store.delete(x.id));
});

export async function exportBackup() {
  return {version: 1, records: (await all()).filter(x => ['book', 'note', 'recipe'].includes(x.kind))};
}

export async function importBackup(data) {
  if (data?.version !== 1 || !Array.isArray(data.records) || data.records.length > 20000) throw Error('فایل پشتیبان معتبر نیست');
  const records = data.records.map(validRecord);
  if (records.some(x => !['book', 'note', 'recipe'].includes(x.kind)) || new Set(records.map(x => x.id)).size !== records.length) throw Error('فایل پشتیبان نامعتبر است');
  const books = new Set(records.filter(x => x.kind === 'book').map(x => x.id));
  if (records.some(x => x.kind === 'note' && !books.has(x.bookId))) throw Error('دفترچهٔ بعضی یادداشت‌ها موجود نیست');
  // Remap imported IDs: imports never overwrite or delete the user's current work.
  const ids = new Map(records.map(x => [x.id, identifier()]));
  await transaction('readwrite', store => records.forEach(x => store.put({
    ...x, id: ids.get(x.id), ...(x.kind === 'note' ? {bookId: ids.get(x.bookId)} : {}),
  })));
  return records.length;
}

export function resolveInputs(step, tool, previous, supplied = {}) {
  const result = {...step.settings, ...supplied};
  for (const [name, binding] of Object.entries(step.bindings)) {
    if (!Object.hasOwn(previous[binding.step] || {}, binding.output)) throw Error('خروجی متصل‌شده در مرحلهٔ قبلی وجود ندارد');
    let value = previous[binding.step][binding.output];
    const spec = tool.inputs.find(x => x.name === name);
    if (!spec) throw Error('ورودی متصل‌شده دیگر در ابزار وجود ندارد');
    if (spec.type === 'file') {
      value = spec.multiple ? [value].flat() : Array.isArray(value) ? value[0] : value;
      if ((spec.multiple ? value : [value]).some(x => !(x instanceof Blob))) throw Error('این ورودی به خروجی فایل نیاز دارد');
    } else if (spec.type === 'number') value = numeric(value);
    else if (typeof value !== 'string' && spec.type !== 'checkbox') value = typeof value === 'object' ? JSON.stringify(value) : String(value);
    result[name] = value;
  }
  for (const spec of tool.inputs) {
    if (result[spec.name] === undefined && spec.default !== undefined) result[spec.name] = spec.default;
    const value = result[spec.name];
    if (spec.visibleWhen && !spec.visibleWhen.values.includes(result[spec.visibleWhen.field])) continue;
    if (spec.required && (value == null || value === '' || (spec.type === 'file' && Array.isArray(value) && !value.length))) throw Error(`${spec.label} را وارد کنید`);
    if (spec.type === 'number' && value != null && value !== '') {
      const n = numeric(value);
      if ((spec.min !== undefined && n < spec.min) || (spec.max !== undefined && n > spec.max)) throw Error(`${spec.label} خارج از محدوده است`);
      result[spec.name] = n;
    }
    if (spec.type === 'file' && value != null) {
      const files = spec.multiple ? value : [value];
      if (!Array.isArray(files) || files.some(x => !(x instanceof Blob))) throw Error(`${spec.label} باید فایل باشد`);
    }
    if (spec.options && value !== undefined && !spec.options.some(x => String(x.value) === String(value))) throw Error(`${spec.label} معتبر نیست`);
  }
  return result;
}
