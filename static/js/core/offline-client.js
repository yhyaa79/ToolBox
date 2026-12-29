import * as storage from './storage.js';
import {escapeHtml} from './ui.js';

export async function worker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) throw Error('آفلاین به HTTPS یا localhost و مرورگر پشتیبان نیاز دارد');
  await navigator.serviceWorker.register('/sw.js', {scope: '/', updateViaCache: 'none'});
  const registration = await navigator.serviceWorker.ready;
  return registration.active;
}

export async function message(action, id, progress = () => {}) {
  const active = await worker();
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel(); let timer;
    const timeout = () => { clearTimeout(timer); timer = setTimeout(() => { channel.port1.close(); reject(Error('پاسخی از بخش آفلاین دریافت نشد؛ صفحه را تازه کنید')); }, 60000); };
    timeout();
    channel.port1.onmessage = event => {
      const data = event.data; timeout();
      if (data.progress) progress(data);
      if (data.done || data.error) { clearTimeout(timer); channel.port1.close(); data.error ? reject(Error(data.error)) : resolve(data); }
    };
    active.postMessage({action, id}, [channel.port2]);
  });
}

const size = n => `${(n / 1024 / 1024).toLocaleString('fa', {maximumFractionDigits: 1})} مگابایت`;

export async function renderOffline(root) {
  root.innerHTML = `<h2>همیشه همراه</h2><p>فقط بسته‌هایی که کامل دریافت شده‌اند آفلاین اجرا می‌شوند. دفترچه‌ها و دستورکارها هم در همین مرورگر در دسترس می‌مانند.</p>
    <p class="field-hint">ابزارهای وابسته به سرویس بیرونی یا فایل‌های سنگینِ دریافت‌نشده در این بسته‌ها نیستند. اشتراک عمومی برای ساخت و دریافت لینک به اینترنت نیاز دارد.</p>
    <p id="offline-connection" role="status"></p><p id="offline-storage"></p><div id="offline-packs" class="workspace-grid"></div>`;
  const state = root.querySelector('#offline-connection'); const list = root.querySelector('#offline-packs');
  const connection = () => { state.textContent = navigator.onLine ? 'اتصال شبکه برقرار است؛ وضعیت واقعی دریافت هنگام دانلود بررسی می‌شود.' : 'آفلاین هستید؛ بسته‌های دریافت‌شده قابل استفاده‌اند.'; };
  connection();
  window.addEventListener('online', connection, {once: true}); window.addEventListener('offline', connection, {once: true});
  let packs = storage.get('offline-catalog', []);
  try {
    const response = await fetch('/offline/catalog.json'); if (!response.ok) throw Error('فهرست دریافت نشد');
    packs = (await response.json()).packs; storage.set('offline-catalog', packs);
  } catch { /* The installed inventory is authoritative while offline. */ }
  let downloaded;
  try { downloaded = (await message('list')).packs; }
  catch (error) { state.textContent = error.message; return; }
  if (!packs.length) packs = downloaded.map(p => ({...p, assets: [], pages: []}));
  const draw = () => {
    list.innerHTML = '';
    for (const pack of packs) {
      const saved = downloaded.find(p => p.id === pack.id); const current = saved?.version === pack.version;
      const card = document.createElement('article'); card.className = 'workspace-card';
      card.innerHTML = `<h3>${escapeHtml(pack.title)}</h3><p>${Number(pack.count).toLocaleString('fa')} ابزار · ${size(saved?.bytes || pack.bytes)}${saved ? '' : ' + صفحه‌های ابزار'}</p>
        <p class="field-hint">${saved ? current ? 'آمادهٔ استفادهٔ آفلاین' : 'نسخهٔ جدید آمادهٔ دریافت است؛ نسخهٔ فعلی تا تکمیل دریافت حفظ می‌شود.' : 'هنوز دریافت نشده'}</p>
        <progress max="100" value="0" hidden aria-label="پیشرفت دریافت"></progress><p role="status"></p><div class="workspace-actions">
        <button type="button" class="btn btn-primary" data-action="download">${saved ? 'بررسی و دریافت دوباره' : 'دریافت بسته'}</button>
        ${saved ? '<button type="button" class="btn btn-ghost" data-action="remove">حذف بسته</button>' : ''}</div>`;
      const status = card.querySelector('[role=status]'); const progress = card.querySelector('progress');
      card.addEventListener('click', async event => {
        const action = event.target.closest('[data-action]')?.dataset.action; if (!action) return;
        list.querySelectorAll('button').forEach(b => { b.disabled = true; });
        try {
          if (action === 'download') {
            if (navigator.storage?.estimate) {
              const {quota, usage} = await navigator.storage.estimate();
              if (quota && quota - usage < pack.bytes) throw Error('فضای مرورگر برای دریافت بسته کافی نیست؛ بخشی از حافظه را آزاد کنید');
            }
            status.textContent = 'در حال دریافت؛ تا پایان، این صفحه را باز نگه دارید.'; progress.hidden = false;
            await message('download', pack.id, data => { progress.value = Math.round(data.completed / data.total * 100); status.textContent = `${data.completed.toLocaleString('fa')} از ${data.total.toLocaleString('fa')} فایل · ${size(data.bytes)}`; });
          } else await message('remove', pack.id);
          downloaded = (await message('list')).packs; draw();
        } catch (error) { status.textContent = `${error.message}. بستهٔ ناقص فعال نمی‌شود.`; progress.hidden = true; }
        finally { list.querySelectorAll('button').forEach(b => { b.disabled = false; }); }
      });
      if (saved) {
        const details = document.createElement('details'); const summary = document.createElement('summary'); summary.textContent = 'ابزارهای دریافت‌شده'; details.append(summary);
        const tools = document.createElement('div'); tools.className = 'offline-tool-list';
        const response = storage.get('offline-tool-names', {});
        for (const slug of saved.slugs) { const a = document.createElement('a'); a.href = `/tool/${encodeURIComponent(slug)}/`; a.textContent = response[slug] || slug; tools.append(a); }
        details.append(tools); card.append(details);
      }
      list.append(card);
    }
    if (!packs.length) state.textContent = 'برای دریافت فهرست بسته‌ها، یک بار به اینترنت وصل شوید.';
  };
  try { const response = await fetch('/static/js/tools/manifest.json'); if (response.ok) { const data = await response.json(); storage.set('offline-tool-names', Object.fromEntries(data.tools.map(t => [t.slug, t.title]))); } } catch { /* Names are optional. */ }
  draw();
  if (navigator.storage?.persist) {
    const button = document.createElement('button'); button.className = 'btn btn-ghost'; button.textContent = 'درخواست حفظ داده‌ها در مرورگر';
    button.addEventListener('click', async () => { const granted = await navigator.storage.persist(); button.textContent = granted ? 'حفظ داده‌ها تأیید شد' : 'مرورگر اجازه نداد؛ از دفترچه‌ها پشتیبان بگیرید'; }); root.append(button);
  }
  if (navigator.storage?.estimate) {
    const {usage, quota} = await navigator.storage.estimate();
    root.querySelector('#offline-storage').textContent = `حافظهٔ استفاده‌شدهٔ سایت: ${size(usage || 0)} از حدود ${size(quota || 0)}. پاک‌کردن داده‌های سایت، دفترچه‌ها و بسته‌ها را هم پاک می‌کند.`;
  }
}

// Registration is lightweight and never downloads a pack without a user action.
if (typeof window !== 'undefined' && !location.protocol.startsWith('chrome-extension') && !location.protocol.startsWith('moz-extension') && !location.protocol.startsWith('edge-extension')) {
  if ('serviceWorker' in navigator && window.isSecureContext) worker().catch(() => {});
}
