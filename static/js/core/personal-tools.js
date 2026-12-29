import * as store from './personal-store.js';
import * as ui from './ui.js';
import {encodeSnapshot, decodeSnapshot} from './snapshot.js';

const button = (text, action, className = 'btn btn-ghost') => {
  const el = document.createElement('button'); el.type = 'button'; el.className = className; el.textContent = text;
  el.addEventListener('click', action); return el;
};
export const reportError = error => ui.toast(error.message || String(error), 'error', 6000);
export const csrf = () => decodeURIComponent(document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/)?.[1] || '');

export function downloadJSON(value, name) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], {type: 'application/json'}));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function noteEditor({note, bookId, value = '', type = 'text', onSave = () => {}} = {}) {
  const form = document.createElement('form'); form.className = 'workspace-form';
  form.innerHTML = `<label>عنوان<input name="title" maxlength="200" required></label>
    <label>دفترچه<select name="book" required></select></label>
    <label>نوع محتوا<select name="type"><option value="text">متن</option><option value="number">عدد</option></select></label>
    <label>محتوا<textarea name="value" rows="7" required dir="auto"></textarea></label>
    <p class="field-hint">فقط در همین مرورگر ذخیره می‌شود.</p><p role="status" class="form-error"></p>
    <button class="btn btn-primary" type="submit">ذخیره در دفترچه</button>`;
  form.elements.title.value = note?.title || '';
  form.elements.type.value = note?.type || type;
  form.elements.value.value = note?.value ?? String(value);
  ui.openModal({title: note ? 'ویرایش یادداشت' : 'یادداشت جدید', content: form});
  (async () => {
    let books = await store.all('book');
    if (!books.length) books = [await store.put({id: store.identifier(), kind: 'book', title: 'دفترچهٔ من'})];
    form.elements.book.replaceChildren(...books.map(x => Object.assign(document.createElement('option'), {value: x.id, textContent: x.title})));
    form.elements.book.value = note?.bookId || bookId || books[0].id;
  })().catch(reportError);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    try {
      await store.put({id: note?.id || store.identifier(), kind: 'note', title: form.elements.title.value.trim(), bookId: form.elements.book.value, type: form.elements.type.value, value: form.elements.value.value});
      ui.closeModal(); ui.toast('یادداشت ذخیره شد'); document.dispatchEvent(new Event('notebooks-changed')); onSave();
    } catch (error) { form.querySelector('[role=status]').textContent = error.message; }
  });
}

export function enhanceNotebookInputs(form, tool) {
  let notes = [], books = new Map();
  const reload = async () => {
    notes = await store.all('note'); books = new Map((await store.all('book')).map(x => [x.id, x.title]));
  };
  reload().catch(() => {});
  document.addEventListener('notebooks-changed', () => reload().catch(reportError));
  window.addEventListener('focus', () => reload().catch(() => {}));
  const attach = (input, type) => {
    if (input.dataset.notebookAttached || input.type === 'hidden') return;
    input.dataset.notebookAttached = 'true';
    const host = document.createElement('div'); host.className = 'notebook-helper';
    const list = document.createElement('div'); list.className = 'notebook-suggestions'; list.hidden = true;
    list.id = 'suggest-' + store.identifier(); list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'پیشنهاد از دفترچه‌ها');
    const toggle = button('از دفترچه', async () => {
      if (!list.hidden) return close();
      try { await reload(); show(false); } catch (error) { reportError(error); }
    }, 'notebook-toggle');
    toggle.setAttribute('aria-controls', list.id); toggle.setAttribute('aria-expanded', 'false');
    const close = () => { list.hidden = true; toggle.setAttribute('aria-expanded', 'false'); };
    const show = (filter = true) => {
      const query = filter ? input.value.trim().toLocaleLowerCase('fa') : '';
      const matches = notes.filter(n => n.type === type && (!query || `${n.title} ${n.value}`.toLocaleLowerCase('fa').includes(query))).slice(0, 12);
      list.replaceChildren();
      for (const note of matches) {
        const option = button('', () => {
          input.value = type === 'number' ? String(store.numeric(note.value)) : note.value;
          input.dispatchEvent(new Event('input', {bubbles: true})); input.dispatchEvent(new Event('change', {bubbles: true}));
          close(); input.focus(); close();
        }, 'notebook-option');
        const title = document.createElement('strong'); title.textContent = `${books.get(note.bookId) || 'دفترچه'} · ${note.title}`;
        const preview = document.createElement('small'); preview.textContent = note.value.slice(0, 100);
        option.append(title, preview); list.append(option);
      }
      if (!matches.length) { const empty = document.createElement('p'); empty.textContent = 'یادداشت مرتبطی ندارید؛ می‌توانید ورودی را خودتان بنویسید.'; list.append(empty); }
      list.append(button('ذخیرهٔ این ورودی در دفترچه', () => noteEditor({value: input.value, type}), 'notebook-option'));
      const manage = document.createElement('a'); manage.href = '/workspace/#notebooks'; manage.textContent = 'مدیریت دفترچه‌ها'; list.append(manage);
      list.hidden = false; toggle.setAttribute('aria-expanded', 'true');
    };
    host.append(toggle, list); input.after(host);
    // Keep focus on the editor until the suggestion click has completed.
    // Some browsers temporarily focus body between pointerdown and click.
    host.addEventListener('pointerdown', event => { if (event.target.closest('button')) event.preventDefault(); });
    input.addEventListener('focus', () => { if (notes.some(n => n.type === type)) show(); });
    input.addEventListener('input', () => { if (notes.some(n => n.type === type)) show(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowDown' && !list.hidden) { e.preventDefault(); list.querySelector('button')?.focus(); }
    });
    list.addEventListener('keydown', e => {
      const buttons = [...list.querySelectorAll('button,a')]; const i = buttons.indexOf(document.activeElement);
      if (e.key === 'Escape') { close(); input.focus(); close(); }
      if (['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); buttons[(i + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus(); }
    });
    const outer = input.closest('.form-row') || form;
    outer.addEventListener('focusout', event => { if (!outer.contains(event.relatedTarget)) setTimeout(close, 150); });
  };
  const scan = () => {
    for (const spec of tool.inputs || []) {
      const input = form.querySelector(`#input-${CSS.escape(spec.name)}`);
      if (input && ['text', 'textarea', 'number'].includes(spec.type)) attach(input, spec.type === 'number' ? 'number' : 'text');
    }
    for (const input of form.querySelectorAll('.collection-field input:not([type=hidden]), .collection-field textarea')) {
      if (['checkbox', 'file'].includes(input.type)) continue;
      attach(input, input.type === 'number' || input.inputMode === 'decimal' ? 'number' : 'text');
    }
  };
  scan(); new MutationObserver(scan).observe(form, {childList: true, subtree: true});
}

function showLink(url, expiresAt) {
  const content = document.createElement('div'); content.className = 'workspace-form';
  const input = document.createElement('input'); input.type = 'url'; input.readOnly = true; input.dir = 'ltr'; input.value = new URL(url, location.origin).href; input.setAttribute('aria-label', 'لینک اشتراک');
  const status = document.createElement('p'); status.className = 'field-hint';
  status.textContent = expiresAt ? `این لینک تا ${new Date(expiresAt).toLocaleDateString('fa-IR')} فعال است. از میز من می‌توانید آن را حذف کنید.` : 'این لینک فقط ابزار را باز می‌کند و هیچ محتوایی ندارد.';
  content.append(input, button('کپی لینک', () => ui.copyToClipboard(input.value), 'btn btn-primary'));
  if (navigator.share) content.append(button('ارسال…', () => navigator.share({title: document.title, url: input.value}).catch(error => { if (error.name !== 'AbortError') reportError(error); })));
  content.append(status); ui.openModal({title: 'اشتراک‌گذاری', content});
}

export function shareTool(slug) { showLink(`/tool/${encodeURIComponent(slug)}/`); }

export function shareResult(slug, inputs, outputs, title) {
  const content = document.createElement('div'); content.className = 'workspace-form';
  content.innerHTML = `<p>یک نسخه از <strong>همهٔ ورودی‌ها و خروجی‌های این نتیجه، از جمله فایل‌ها</strong> برای ۳۰ روز روی سرور ذخیره می‌شود. هر کسی لینک را داشته باشد می‌تواند آن‌ها را ببیند و دریافت کند.</p>
    <p>گیرنده همین صفحهٔ ابزار را با همین ورودی و خروجی می‌بیند؛ محاسبه دوباره اجرا نمی‌شود.</p>
    <p class="field-hint">حداکثر مجموع فایل‌ها: ۸ مگابایت. اطلاعات محرمانه را منتشر نکنید.</p>
    <label class="share-consent"><input type="checkbox" name="consent"> با ساخت لینک عمومیِ این محتوا موافقم.</label><p role="status"></p>`;
  const publish = button('ساخت لینک عمومی', async () => {
    publish.disabled = true; const status = content.querySelector('[role=status]'); status.textContent = 'در حال ساخت نسخهٔ اشتراک…';
    try {
      const snapshot = await encodeSnapshot(slug, inputs, outputs);
      const response = await fetch('/api/shares/', {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json', 'X-CSRFToken': csrf()}, body: JSON.stringify(snapshot)});
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'ساخت لینک انجام نشد');
      try { await store.put({id: result.token, kind: 'share', title, ...result}); }
      catch { downloadJSON(result, 'toolbox-share-delete-key.json'); }
      showLink(result.url, result.expiresAt);
    } catch (error) { status.textContent = error.message || 'اتصال به سرور برقرار نشد'; publish.disabled = !content.querySelector('[name=consent]').checked; }
  }, 'btn btn-primary');
  publish.disabled = true;
  content.querySelector('[name=consent]').addEventListener('change', e => { publish.disabled = !e.target.checked; });
  content.append(publish); ui.openModal({title: 'اشتراک ابزار با محتوا', content});
}

export async function restoreSnapshot(slug) {
  const params = new URLSearchParams(location.search);
  if (params.has('share')) {
    const response = await fetch(`/api/shares/${encodeURIComponent(params.get('share'))}/`, {cache: 'no-store'});
    const result = await response.json(); if (!response.ok) throw Error(result.error || 'دریافت اشتراک انجام نشد');
    return {...decodeSnapshot(result.snapshot, slug), shared: true};
  }
  if (params.has('run')) {
    const record = await store.get(params.get('run'));
    if (!record || record.kind !== 'run' || record.slug !== slug) throw Error('نتیجهٔ محلی در این مرورگر پیدا نشد');
    return {inputs: record.inputs, outputs: record.outputs};
  }
  return null;
}

export function saveRecipe(tool, inputs) {
  const content = document.createElement('form'); content.className = 'workspace-form';
  content.innerHTML = '<label>نام دستورکار<input name="title" maxlength="200" required></label><p class="field-hint">ورودی‌های متن، عدد و تنظیمات ذخیره می‌شوند. فایل‌ها ذخیره نمی‌شوند و هنگام اجرا دوباره انتخاب می‌شوند.</p><p role="status" class="form-error"></p><button class="btn btn-primary" type="submit">ذخیرهٔ دستورکار</button>';
  content.elements.title.value = tool.title;
  content.addEventListener('submit', async e => {
    e.preventDefault();
    try {
      const settings = Object.fromEntries((tool.inputs || []).filter(s => s.type !== 'file' && inputs[s.name] !== undefined && inputs[s.name] !== null).map(s => [s.name, inputs[s.name]]));
      const recipe = await store.put({id: store.identifier(), kind: 'recipe', title: content.elements.title.value.trim(), steps: [{slug: tool.slug, settings, bindings: {}}]});
      ui.closeModal(); location.href = `/workspace/#recipes/${recipe.id}`;
    } catch (error) { content.querySelector('[role=status]').textContent = error.message; }
  });
  ui.openModal({title: 'ذخیرهٔ تنظیمات و دستورکار', content});
}

export function initPersonalTools({tool, readInputs}) {
  const toolbar = document.getElementById('personal-tool-actions'); if (!toolbar) return;
  toolbar.append(button('اشتراک ابزار', () => shareTool(tool.slug)), button('ذخیرهٔ دستورکار', () => {
    try { saveRecipe(tool, readInputs()); } catch (error) { reportError(error); }
  }));
  const link = document.createElement('a'); link.href = '/workspace/'; link.className = 'btn btn-ghost'; link.textContent = 'میز من و دفترچه‌ها'; toolbar.append(link);
  enhanceNotebookInputs(document.getElementById('tool-form'), tool);
}

export function resultActions({tool, inputs, outputs}) {
  document.getElementById('personal-result-actions')?.remove();
  const row = document.createElement('div'); row.id = 'personal-result-actions'; row.className = 'personal-result-actions';
  row.append(button('اشتراک با محتوا', () => shareResult(tool.slug, inputs, outputs, tool.title)));
  const values = Object.entries(outputs).filter(([, value]) => typeof value === 'string' || typeof value === 'number');
  if (values.length) row.append(button('ذخیرهٔ نتیجه در دفترچه', () => {
    if (values.length === 1) return noteEditor({value: values[0][1], type: typeof values[0][1] === 'number' ? 'number' : 'text'});
    const content = document.createElement('div'); content.className = 'workspace-form';
    for (const [name, value] of values) content.append(button(tool.outputs.find(x => x.name === name)?.label || name, () => noteEditor({value, type: typeof value === 'number' ? 'number' : 'text'})));
    ui.openModal({title: 'کدام خروجی ذخیره شود؟', content});
  }));
  document.getElementById('output-panel').append(row);
}
