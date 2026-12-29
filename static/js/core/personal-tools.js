import * as store from './personal-store.js?v=discover-5';
import * as ui from './ui.js';
import {encodeSnapshot, decodeSnapshot} from './snapshot.js';
import {icon} from './icons.js';
import {normalize} from './search.js';
import {actionButton, decorateAction} from './actions.js';

const button = (text, action, className = 'btn btn-ghost') => {
  return actionButton(text, action, className, {text: className.includes('btn-primary') || className === 'notebook-option'});
};
export const reportError = error => ui.toast(error.message || String(error), 'error', 6000);
export const csrf = () => decodeURIComponent(document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/)?.[1] || '');

export function noteEditor({note, value = '', onSave = () => {}} = {}) {
  const form = document.createElement('form'); form.className = 'workspace-form note-editor';
  form.innerHTML = `<label class="note-body-label"><span class="sr-only">یادداشت</span><textarea name="value" rows="9" placeholder="بنویسید…" required dir="auto"></textarea></label>
    <p role="status" class="form-error"></p>
    <div class="editor-submit"><button class="btn btn-primary" type="submit" aria-label="ذخیرهٔ یادداشت">${icon('check')}<span>ذخیره</span></button></div>`;
  form.elements.value.value = note?.value ?? String(value);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = form.querySelector('[type=submit]'); submit.disabled = true;
    try {
      const text = form.elements.value.value;
      if (!text.trim()) throw Error('یادداشت را بنویسید');
      let bookId = note?.bookId;
      if (!bookId) {
        const books = await store.all('book');
        bookId = books[0]?.id || (await store.put({id: store.identifier(), kind: 'book', title: 'یادداشت‌ها'})).id;
      }
      await store.put({id: note?.id || store.identifier(), kind: 'note', title: text.trim().split(/\r?\n/)[0].slice(0, 100), bookId, type: store.noteType(text), value: text});
      ui.closeModal(); document.dispatchEvent(new Event('notebooks-changed')); await onSave();
    } catch (error) { form.querySelector('[role=status]').textContent = error.message; }
    finally { submit.disabled = false; }
  });
  ui.openModal({title: 'یادداشت', content: form, className: 'note-modal'});
  form.elements.value.focus();
}

export function enhanceNotebookInputs(form, tool) {
  const controls = new WeakMap();
  const popover = document.createElement('div');
  popover.id = 'note-suggestions-' + store.identifier();
  popover.className = 'input-note-popover'; popover.hidden = true;
  popover.setAttribute('role', 'dialog'); popover.setAttribute('aria-label', 'یادداشت‌های پیشنهادی');
  document.body.append(popover);
  let notes = [], active = null, suppressFocus = false;
  const close = () => { popover.hidden = true; active?.removeAttribute('aria-expanded'); };
  const position = () => {
    if (popover.hidden || !active?.isConnected) return;
    const rect = active.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) return close();
    const width = Math.min(Math.max(rect.width, 260), 380, innerWidth - 24);
    popover.style.width = width + 'px';
    const height = popover.getBoundingClientRect().height;
    const below = innerHeight - rect.bottom - 12;
    const top = below >= Math.min(height, 160) || rect.top < below ? rect.bottom + 6 : rect.top - height - 6;
    popover.style.left = Math.max(12, Math.min(rect.right - width, innerWidth - width - 12)) + 'px';
    popover.style.top = Math.max(8, Math.min(top, innerHeight - height - 8)) + 'px';
  };
  const show = () => {
    if (!active || active.disabled || active.readOnly) return close();
    const query = normalize(active.value);
    const matches = notes.filter(note => note.type === controls.get(active) && (!query || normalize(note.title + ' ' + note.value).includes(query))).slice(0, 12);
    if (!matches.length) return close();
    popover.replaceChildren();
    for (const note of matches) {
      const option = document.createElement('button'); option.type = 'button'; option.className = 'input-note-option';
      const title = document.createElement('strong'); title.textContent = note.title; option.append(title);
      if (note.value.trim() !== note.title) { const preview = document.createElement('small'); preview.textContent = note.value.slice(0, 100); option.append(preview); }
      option.addEventListener('click', () => {
        const input = active;
        input.value = controls.get(input) === 'number' ? String(store.numeric(note.value)) : note.value;
        input.dispatchEvent(new Event('input', {bubbles: true})); input.dispatchEvent(new Event('change', {bubbles: true}));
        suppressFocus = true; input.focus({preventScroll: true}); suppressFocus = false; close();
      });
      popover.append(option);
    }
    popover.hidden = false; active.setAttribute('aria-expanded', 'true'); position();
  };
  const reload = async () => { notes = await store.all('note'); };
  const open = async input => {
    if (suppressFocus) return;
    active = input; show();
    try { await reload(); if (active === input && document.activeElement === input) show(); } catch { close(); }
  };
  const attach = (input, type) => {
    if (controls.has(input) || input.type === 'hidden') return;
    controls.set(input, type);
    input.setAttribute('aria-controls', popover.id); input.setAttribute('aria-haspopup', 'dialog');
    input.addEventListener('focus', () => open(input)); input.addEventListener('click', () => { if (popover.hidden) open(input); });
    input.addEventListener('input', () => { active = input; show(); });
    input.addEventListener('keydown', event => {
      if (event.key === 'Escape') close();
      if (event.key === 'ArrowDown') { if (popover.hidden) show(); if (!popover.hidden) { event.preventDefault(); popover.querySelector('button')?.focus(); } }
    });
    input.addEventListener('blur', event => { if (!popover.contains(event.relatedTarget)) close(); });
  };
  popover.addEventListener('pointerdown', event => { if (event.target.closest('button')) event.preventDefault(); });
  popover.addEventListener('focusout', event => { if (event.relatedTarget !== active && !popover.contains(event.relatedTarget)) close(); });
  popover.addEventListener('keydown', event => {
    const choices = [...popover.querySelectorAll('button')], index = choices.indexOf(document.activeElement);
    if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); choices[(index + (event.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length]?.focus(); }
    if (event.key === 'Escape') { event.preventDefault(); suppressFocus = true; active?.focus(); suppressFocus = false; close(); }
  });
  document.addEventListener('pointerdown', event => { if (event.target !== active && !popover.contains(event.target)) close(); });
  document.addEventListener('notebooks-changed', () => reload().then(() => { if (document.activeElement === active) show(); }).catch(() => {}));
  window.addEventListener('focus', () => reload().catch(() => {}));
  window.addEventListener('resize', position); window.addEventListener('scroll', position, true);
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
  scan(); new MutationObserver(scan).observe(form, {childList: true, subtree: true}); reload().catch(() => {});
}

function showLink(url, expiresAt) {
  const content = document.createElement('div'); content.className = 'workspace-form';
  const input = document.createElement('input'); input.type = 'url'; input.readOnly = true; input.dir = 'ltr'; input.value = new URL(url, location.origin).href; input.setAttribute('aria-label', 'لینک اشتراک');
  const status = document.createElement('p'); status.className = 'field-hint';
  status.textContent = expiresAt ? `فعال تا ${new Date(expiresAt).toLocaleDateString('fa-IR')}` : 'بدون محتوا';
  const linkRow = document.createElement('div'); linkRow.className = 'share-link-row';
  linkRow.append(input, button('کپی لینک', () => ui.copyToClipboard(input.value))); content.append(linkRow);
  if (navigator.share) content.append(button('ارسال…', () => navigator.share({title: document.title, url: input.value}).catch(error => { if (error.name !== 'AbortError') reportError(error); })));
  content.append(status); ui.openModal({title: 'اشتراک‌گذاری', content, className: 'share-modal'});
}

export function shareTool(slug) { showLink(`/tool/${encodeURIComponent(slug)}/`); }

export function shareResult(slug, inputs, outputs, title) {
  const content = document.createElement('div'); content.className = 'workspace-form';
  content.innerHTML = `<p class="share-caption">ورودی‌ها و خروجی‌ها روی سرور ذخیره و با لینک قابل مشاهده می‌شوند.</p>
    <div class="share-limits"><span>۳۰ روز</span><span>تا ۸ مگابایت</span></div>
    <label class="share-consent"><input type="checkbox" name="consent"> انتشار عمومی این محتوا</label><p role="status"></p>`;
  const publish = button('ساخت لینک عمومی', async () => {
    publish.disabled = true; const status = content.querySelector('[role=status]'); status.textContent = 'در حال ساخت لینک…';
    try {
      const snapshot = await encodeSnapshot(slug, inputs, outputs);
      const response = await fetch('/api/shares/', {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json', 'X-CSRFToken': csrf()}, body: JSON.stringify(snapshot)});
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'ساخت لینک انجام نشد');
      showLink(result.url, result.expiresAt);
    } catch (error) { status.textContent = error.message || 'اتصال به سرور برقرار نشد'; publish.disabled = !content.querySelector('[name=consent]').checked; }
  }, 'btn btn-primary');
  decorateAction(publish, 'ساخت لینک عمومی', {glyph: 'share', text: true});
  publish.disabled = true;
  content.querySelector('[name=consent]').addEventListener('change', e => { publish.disabled = !e.target.checked; });
  content.append(publish); ui.openModal({title: 'اشتراک نتیجه', content, className: 'share-modal'});
}

export async function restoreSnapshot(slug) {
  const params = new URLSearchParams(location.search);
  if (params.has('share')) {
    const response = await fetch(`/api/shares/${encodeURIComponent(params.get('share'))}/`, {cache: 'no-store'});
    const result = await response.json(); if (!response.ok) throw Error(result.error || 'دریافت اشتراک انجام نشد');
    return {...decodeSnapshot(result.snapshot, slug), shared: true};
  }
  return null;
}

export function initPersonalTools({tool}) {
  const toolbar = document.getElementById('personal-tool-actions'); if (!toolbar) return;
  toolbar.append(button('اشتراک ابزار', () => shareTool(tool.slug)));
  enhanceNotebookInputs(document.getElementById('tool-form'), tool);
}

export function resultActions({tool, inputs, outputs}) {
  document.getElementById('personal-result-actions')?.remove();
  const row = document.createElement('span'); row.id = 'personal-result-actions'; row.className = 'personal-result-actions';
  row.append(button('اشتراک با محتوا', () => shareResult(tool.slug, inputs, outputs, tool.title)));
  const values = Object.entries(outputs).filter(([, value]) => typeof value === 'string' || typeof value === 'number');
  if (values.length) row.append(button('ذخیرهٔ یادداشت', () => {
    if (values.length === 1) return noteEditor({value: values[0][1], type: typeof values[0][1] === 'number' ? 'number' : 'text'});
    const content = document.createElement('div'); content.className = 'workspace-form';
    for (const [name, value] of values) content.append(actionButton(tool.outputs.find(x => x.name === name)?.label || name, () => noteEditor({value, type: typeof value === 'number' ? 'number' : 'text'}), 'result-choice', {glyph: typeof value === 'number' ? 'number' : 'text', text: true}));
    ui.openModal({title: 'کدام خروجی ذخیره شود؟', content});
  }));
  document.querySelector('#output-panel > .panel-title').append(row);
}
