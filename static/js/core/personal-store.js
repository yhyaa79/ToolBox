// Local notes. Existing record IDs and legacy notebook associations stay intact.
const DB = 'tbox-personal-v1';
const BLOCKED = new Set(['__proto__', 'prototype', 'constructor']);
export const identifier = () => crypto.randomUUID();
export const numeric = value => {
  const raw = String(value).trim().replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632)).replaceAll('٫', '.').replace(/[٬,]/g, '');
  if (!raw || !Number.isFinite(Number(raw))) throw Error('یک عدد معتبر وارد کنید');
  return Number(raw);
};

export function noteType(value) {
  const text = String(value).trim().replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776)).replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632));
  const format = /^[+-]?(?:(?:\d+|\d{1,3}(?:[,٬]\d{3})+)(?:[.٫]\d+)?|[.٫]\d+)$/;
  if (!format.test(text)) return 'text';
  try { numeric(text); return 'number'; } catch { return 'text'; }
}

export function validRecord(record) {
  if (!record || typeof record !== 'object' || typeof record.id !== 'string' || record.id.length > 100 || !record.id) throw Error('شناسهٔ نامعتبر');
  const json = JSON.stringify(record);
  if (json.length > 2_000_000) throw Error('این مورد بیش از حد بزرگ است');
  JSON.parse(json, (key, value) => { if (BLOCKED.has(key)) throw Error('ساختار نامعتبر'); return value; });
  if (!['book', 'note'].includes(record.kind)) throw Error('نوع مورد نامعتبر');
  if ((typeof record.title !== 'string' || !record.title.trim() || record.title.length > 200)) throw Error('عنوان را تا ۲۰۰ نویسه وارد کنید');
  if (record.kind === 'note') {
    if (typeof record.bookId !== 'string' || !record.bookId || !['text', 'number'].includes(record.type) || typeof record.value !== 'string' || !record.value.trim()) throw Error('محتوای دفترچه را وارد کنید');
    if (record.type === 'number') numeric(record.value);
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
  return {version: 1, records: (await all()).filter(x => ['book', 'note'].includes(x.kind))};
}

export async function importBackup(data) {
  if (data?.version !== 1 || !Array.isArray(data.records) || data.records.length > 20000) throw Error('فایل پشتیبان معتبر نیست');
  const records = data.records.map(validRecord);
  if (records.some(x => !['book', 'note'].includes(x.kind)) || new Set(records.map(x => x.id)).size !== records.length) throw Error('فایل پشتیبان نامعتبر است');
  const books = new Set(records.filter(x => x.kind === 'book').map(x => x.id));
  if (records.some(x => x.kind === 'note' && !books.has(x.bookId))) throw Error('دفترچهٔ بعضی یادداشت‌ها موجود نیست');
  // Remap imported IDs: imports never overwrite or delete the user's current work.
  const ids = new Map(records.map(x => [x.id, identifier()]));
  await transaction('readwrite', store => records.forEach(x => store.put({
    ...x, id: ids.get(x.id), ...(x.kind === 'note' ? {bookId: ids.get(x.bookId)} : {}),
  })));
  return records.length;
}
