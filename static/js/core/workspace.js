import * as store from './personal-store.js';
import * as registry from './registry.js';
import * as ui from './ui.js';
import {noteEditor, downloadJSON, reportError, enhanceNotebookInputs, csrf} from './personal-tools.js';
import {renderOffline} from './offline-client.js';

const root = document.getElementById('workspace-content');
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };
const btn = (text, action, cls = 'btn btn-ghost') => { const b = el('button', text, cls); b.type = 'button'; b.addEventListener('click', () => Promise.resolve().then(action).catch(reportError)); return b; };
const link = (text, href) => { const a = el('a', text, 'btn btn-ghost'); a.href = href; return a; };
let manifest;

function confirmDelete(message, action) {
  const content = el('div', undefined, 'workspace-form'); content.append(el('p', message));
  content.append(btn('حذف', async () => { await action(); ui.closeModal(); await render(); }, 'btn danger'), btn('انصراف', ui.closeModal));
  ui.openModal({title: 'حذف این مورد؟', content});
}

function titleEditor(record, kind, after) {
  const form = el('form', undefined, 'workspace-form'); const label = el('label', 'نام');
  const input = el('input'); input.required = true; input.maxLength = 200; input.value = record?.title || ''; label.append(input);
  const submit = el('button', 'ذخیره', 'btn btn-primary'); submit.type = 'submit';
  const status = el('p'); status.setAttribute('role', 'status');
  form.append(label, status, submit);
  form.addEventListener('submit', async e => { e.preventDefault(); try { await store.put({...record, id: record?.id || store.identifier(), kind, title: input.value.trim()}); ui.closeModal(); await after(); } catch (error) { status.textContent = error.message; } });
  ui.openModal({title: record ? 'ویرایش نام' : 'دفترچهٔ جدید', content: form});
}

function backupActions() {
  const row = el('div', undefined, 'workspace-actions');
  const upload = el('input'); upload.type = 'file'; upload.accept = '.json,application/json'; upload.hidden = true;
  upload.addEventListener('change', async () => {
    try {
      const file = upload.files[0]; if (!file) return;
      if (file.size > 20 * 1024 * 1024) throw Error('پشتیبان باید حداکثر ۲۰ مگابایت باشد');
      const count = await store.importBackup(JSON.parse(await file.text())); ui.toast(`${count.toLocaleString('fa')} مورد اضافه شد؛ موارد قبلی حفظ شدند`); document.dispatchEvent(new Event('notebooks-changed')); await render();
    } catch (error) { reportError(error); } finally { upload.value = ''; }
  });
  row.append(btn('دریافت پشتیبان', async () => downloadJSON(await store.exportBackup(), 'toolbox-personal-backup.json')), btn('افزودن از پشتیبان', () => upload.click()), upload);
  return row;
}

async function notebooks() {
  const books = await store.all('book'), notes = await store.all('note');
  const header = el('div', undefined, 'workspace-section-head'); header.append(el('h2', 'دفترچه‌های من'), btn('دفترچهٔ جدید', () => titleEditor(null, 'book', render), 'btn btn-primary')); root.append(header, backupActions());
  if (!books.length) { root.append(el('p', 'اولین دفترچه‌تان را بسازید؛ یادداشت‌های آن در ورودی‌های مرتبط ابزارها پیشنهاد می‌شوند.', 'workspace-empty')); return; }
  const layout = el('div', undefined, 'notebook-layout'); const sidebar = el('nav', undefined, 'notebook-books'); sidebar.setAttribute('aria-label', 'انتخاب دفترچه'); const pane = el('div');
  let selected = sessionStorage.getItem('tbox-selected-book'); if (!books.some(b => b.id === selected)) selected = books[0].id;
  const show = () => {
    sessionStorage.setItem('tbox-selected-book', selected); sidebar.replaceChildren(); pane.replaceChildren(); const book = books.find(b => b.id === selected);
    for (const b of books) { const choice = btn(`${b.title} (${notes.filter(n => n.bookId === b.id).length.toLocaleString('fa')})`, () => { selected = b.id; show(); }, 'notebook-book' + (b.id === selected ? ' active' : '')); choice.setAttribute('aria-pressed', String(b.id === selected)); sidebar.append(choice); }
    const actions = el('div', undefined, 'workspace-section-head'); actions.append(el('h3', book.title), btn('یادداشت جدید', () => noteEditor({bookId: selected, onSave: render}), 'btn btn-primary'), btn('تغییر نام', () => titleEditor(book, 'book', render)), btn('حذف دفترچه', () => confirmDelete('دفترچه و همهٔ یادداشت‌های داخل آن از این مرورگر حذف می‌شوند.', () => store.remove(book.id))));
    const search = el('input'); search.type = 'search'; search.placeholder = 'جستجو در این دفترچه'; search.setAttribute('aria-label', search.placeholder);
    const list = el('div', undefined, 'notebook-notes');
    const draw = () => {
      list.replaceChildren(); const query = search.value.toLocaleLowerCase('fa'); const matches = notes.filter(n => n.bookId === selected && `${n.title} ${n.value}`.toLocaleLowerCase('fa').includes(query));
      for (const note of matches) {
        const card = el('article', undefined, 'workspace-card'); const head = el('div', undefined, 'workspace-section-head'); head.append(el('h4', note.title), el('small', note.type === 'number' ? 'عدد' : 'متن', 'workspace-badge'));
        const preview = el('pre', note.value.slice(0, 1000), 'note-preview'); preview.dir = 'auto';
        const controls = el('div', undefined, 'workspace-actions'); controls.append(btn('ویرایش', () => noteEditor({note, onSave: render})), btn('کپی', () => ui.copyToClipboard(note.value)), btn('حذف', () => confirmDelete('این یادداشت حذف شود؟', () => store.remove(note.id)))); card.append(head, preview, controls); list.append(card);
      }
      if (!matches.length) list.append(el('p', 'یادداشتی پیدا نشد. یک متن یا عدد اضافه کنید.', 'workspace-empty'));
    };
    search.addEventListener('input', draw); pane.append(actions, search, list); draw();
  };
  layout.append(sidebar, pane); root.append(layout); show();
}

function toolPicker(value, change) {
  const input = el('input'); input.type = 'search'; input.placeholder = 'جستجوی ابزار مرحله'; input.setAttribute('aria-label', input.placeholder);
  const select = el('select'); select.setAttribute('aria-label', 'ابزار مرحله');
  const draw = () => {
    const q = input.value.toLocaleLowerCase('fa'); const choices = manifest.filter(t => t.slug === value || `${t.title} ${t.slug}`.toLocaleLowerCase('fa').includes(q));
    select.replaceChildren(...choices.map(t => Object.assign(el('option', t.title), {value: t.slug}))); select.value = value;
  };
  select.addEventListener('change', () => { value = select.value; Promise.resolve(change(value)).catch(reportError); }); input.addEventListener('input', draw); draw();
  const wrap = el('div', undefined, 'tool-picker'); wrap.append(input, select); return wrap;
}

function fieldControl(spec, value, id) {
  const wrap = el('div', undefined, 'recipe-field'); const title = el('label', spec.label + (spec.unit ? ` (${spec.unit})` : '')); title.htmlFor = id; wrap.append(title);
  let control;
  if (spec.type === 'select') { control = el('select'); for (const option of spec.options || []) control.append(Object.assign(el('option', option.label), {value: option.value})); }
  else if (spec.type === 'textarea') { control = el('textarea'); control.rows = 3; }
  else { control = el('input'); control.type = spec.type === 'number' ? 'text' : ['file', 'date', 'checkbox'].includes(spec.type) ? spec.type : 'text'; }
  control.id = id; control.name = spec.name;
  if (spec.type === 'file') { control.multiple = !!spec.multiple; control.accept = spec.accept || ''; }
  else if (spec.type === 'checkbox') control.checked = !!(value ?? spec.default);
  else control.value = value ?? spec.default ?? (spec.type === 'select' ? spec.options?.[0]?.value || '' : '');
  if (spec.type === 'number') { control.inputMode = 'decimal'; control.dir = 'ltr'; } else if (spec.type !== 'checkbox') control.dir = 'auto';
  wrap.append(control); return {wrap, control};
}

function readControl(control, spec) {
  if (spec.type === 'file') return spec.multiple ? [...control.files] : control.files[0] || null;
  return spec.type === 'checkbox' ? control.checked : control.value;
}

async function recipeEditor(recipe) {
  const draft = structuredClone(recipe); const header = el('div', undefined, 'workspace-section-head'); header.append(link('همهٔ دستورکارها', '#recipes'), el('h2', 'تنظیمات و مراحل دستورکار')); root.append(header);
  const form = el('form', undefined, 'workspace-form'); form.noValidate = true;
  const nameLabel = el('label', 'نام دستورکار'); const name = el('input'); name.value = draft.title; name.maxLength = 200; nameLabel.append(name);
  const steps = el('div', undefined, 'recipe-steps'); const status = el('p'); status.setAttribute('role', 'status');
  const redraw = async () => {
    steps.replaceChildren(); const tools = await Promise.all(draft.steps.map(step => registry.importTool(manifest.find(t => t.slug === step.slug) || {})));
    for (const [index, step] of draft.steps.entries()) {
      const tool = tools[index]; const card = el('section', undefined, 'workspace-card recipe-step'); const heading = el('div', undefined, 'workspace-section-head'); heading.append(el('h3', `مرحلهٔ ${(index + 1).toLocaleString('fa')}`));
      if (draft.steps.length > 1) heading.append(btn('حذف مرحله', async () => { draft.steps.splice(index, 1); draft.steps.slice(index).forEach(s => { s.bindings = {}; }); status.textContent = 'اتصال مراحل بعدی پاک شد؛ دوباره آن‌ها را انتخاب کنید.'; await redraw(); }));
      card.append(heading, toolPicker(step.slug, async slug => { step.slug = slug; step.settings = {}; step.bindings = {}; draft.steps.slice(index + 1).forEach(s => { s.bindings = {}; }); await redraw(); }));
      for (const spec of tool.inputs || []) {
        const row = el('div', undefined, 'recipe-setting'); const source = el('select'); source.setAttribute('aria-label', `منبع ${spec.label}`);
        source.append(Object.assign(el('option', spec.type === 'file' ? 'انتخاب فایل هنگام اجرا' : 'ورودی دستی / تنظیم ذخیره‌شده'), {value: ''}));
        for (let previous = 0; previous < index; previous++) for (const output of tools[previous].outputs || []) {
          if (spec.type === 'file' && output.type !== 'file') continue;
          if (spec.type !== 'file' && output.type === 'file') continue;
          source.append(Object.assign(el('option', `خروجی مرحلهٔ ${previous + 1}: ${output.label}`), {value: `${previous}:${output.name}`}));
        }
        const binding = step.bindings[spec.name]; source.value = binding ? `${binding.step}:${binding.output}` : '';
        if (binding && !source.value) delete step.bindings[spec.name];
        const {wrap, control} = fieldControl(spec, step.settings[spec.name], `recipe-${index}-${spec.name}`);
        control.disabled = !!source.value || spec.type === 'file';
        if (spec.type === 'file') { const hint = el('small', 'فایل‌ها در دستورکار ذخیره نمی‌شوند؛ هنگام اجرا انتخاب کنید.', 'field-hint'); wrap.append(hint); }
        else if (step.settings[spec.name] === undefined && control.value !== '') step.settings[spec.name] = readControl(control, spec);
        control.addEventListener('input', () => { step.settings[spec.name] = readControl(control, spec); }); control.addEventListener('change', () => { step.settings[spec.name] = readControl(control, spec); });
        source.addEventListener('change', () => {
          if (source.value) { const colon = source.value.indexOf(':'); step.bindings[spec.name] = {step: Number(source.value.slice(0, colon)), output: source.value.slice(colon + 1)}; }
          else delete step.bindings[spec.name];
          control.disabled = !!source.value || spec.type === 'file';
        });
        row.append(wrap); if (index) row.append(source); card.append(row);
      }
      steps.append(card);
    }
  };
  const actions = el('div', undefined, 'workspace-actions'); const save = el('button', 'ذخیرهٔ تغییرات', 'btn btn-primary'); save.type = 'submit';
  actions.append(btn('افزودن مرحله', async () => { if (draft.steps.length >= 30) throw Error('حداکثر ۳۰ مرحله در هر دستورکار'); draft.steps.push({slug: manifest.find(t => t.slug === 'word-count')?.slug || manifest[0].slug, settings: {}, bindings: {}}); await redraw(); }), save,
    btn('اجرای دستورکار', async () => { draft.title = name.value.trim(); store.validRecord(draft); await runRecipe(draft); }));
  form.addEventListener('submit', async e => { e.preventDefault(); try { draft.title = name.value.trim(); await store.put(draft); status.textContent = 'دستورکار ذخیره شد.'; } catch (error) { status.textContent = error.message; } });
  form.append(nameLabel, steps, status, actions); root.append(form); await redraw();
}

async function recipes(id) {
  manifest ||= await registry.loadManifest();
  if (id) { const recipe = await store.get(id); if (!recipe || recipe.kind !== 'recipe') throw Error('دستورکار پیدا نشد'); await recipeEditor(recipe); return; }
  const header = el('div', undefined, 'workspace-section-head'); header.append(el('h2', 'دستورکارهای من'), btn('دستورکار جدید', async () => {
    const recipe = await store.put({id: store.identifier(), kind: 'recipe', title: 'دستورکار جدید', steps: [{slug: 'word-count', settings: {}, bindings: {}}]}); location.hash = `recipes/${recipe.id}`;
  }, 'btn btn-primary')); root.append(header, el('p', 'تنظیمات یک ابزار یا چند مرحلهٔ متصل را ذخیره کنید و هر بار با ورودی تازه اجرا کنید.', 'field-hint'), backupActions());
  const list = el('div', undefined, 'workspace-grid'); root.append(list);
  for (const recipe of await store.all('recipe')) {
    const card = el('article', undefined, 'workspace-card'); card.append(el('h3', recipe.title), el('p', recipe.steps.map(s => manifest.find(t => t.slug === s.slug)?.title || s.slug).join(' ← '), 'field-hint'));
    const controls = el('div', undefined, 'workspace-actions'); controls.append(btn('اجرا', () => runRecipe(recipe), 'btn btn-primary'), link('ویرایش مراحل', `#recipes/${recipe.id}`), btn('تکثیر', async () => { await store.put({...recipe, id: store.identifier(), title: (recipe.title + ' — نسخهٔ دیگر').slice(0, 200)}); await render(); }), btn('حذف', () => confirmDelete('این دستورکار حذف شود؟', () => store.remove(recipe.id)))); card.append(controls); list.append(card);
  }
  if (!list.children.length) list.append(el('p', 'از بالای صفحهٔ هر ابزار، تنظیمات را به یک دستورکار تبدیل کنید یا همین‌جا دستورکار بسازید.', 'workspace-empty'));
}

async function runRecipe(recipe) {
  const tools = await Promise.all(recipe.steps.map(step => {
    const meta = manifest.find(t => t.slug === step.slug); if (!meta) throw Error('یکی از ابزارهای دستورکار پیدا نشد'); return registry.importTool(meta);
  }));
  const form = el('form', undefined, 'workspace-form recipe-runner'); form.noValidate = true; const fields = [];
  recipe.steps.forEach((step, index) => {
    const tool = tools[index]; const card = el('section', undefined, 'workspace-card'); card.append(el('h3', `${index + 1}. ${tool.title}`)); const controls = {};
    for (const spec of tool.inputs || []) {
      if (step.bindings[spec.name]) { card.append(el('p', `${spec.label}: از خروجی مرحلهٔ ${step.bindings[spec.name].step + 1}`, 'field-hint')); continue; }
      const field = fieldControl(spec, step.settings[spec.name], `run-${index}-${spec.name}`); controls[spec.name] = field.control; card.append(field.wrap);
    }
    const refresh = () => {
      for (const spec of tool.inputs || []) {
        const control = controls[spec.name]; if (!control) continue;
        if (spec.visibleWhen && controls[spec.visibleWhen.field]) {
          const visible = spec.visibleWhen.values.includes(controls[spec.visibleWhen.field].value); control.closest('.recipe-field').hidden = !visible; control.disabled = !visible;
        }
        if (spec.dependsOn && controls[spec.dependsOn]) {
          const group = controls[spec.dependsOn].value.split(':')[0]; const value = control.value;
          control.replaceChildren(...spec.options.filter(o => o.value.startsWith(`${group}:`)).map(o => Object.assign(el('option', o.label), {value: o.value})));
          if ([...control.options].some(o => o.value === value)) control.value = value;
        }
      }
    };
    card.addEventListener('change', refresh); refresh(); fields.push(controls); form.append(card);
    // Notebook adapters use the normal tool control IDs, without duplicating document IDs.
    for (const spec of tool.inputs || []) if (controls[spec.name]) {
      controls[spec.name].id = `input-run-${index}-${spec.name}`;
      controls[spec.name].closest('.recipe-field').querySelector('label').htmlFor = controls[spec.name].id;
    }
    enhanceNotebookInputs(card, {...tool, inputs: tool.inputs.map(s => ({...s, name: `run-${index}-${s.name}`}))});
    card.dispatchEvent(new Event('change'));
  });
  const submit = el('button', 'اجرای همهٔ مراحل', 'btn btn-primary'); submit.type = 'submit';
  const status = el('p'); status.setAttribute('role', 'status'); const results = el('div', undefined, 'recipe-run-results');
  form.append(status, submit, results);
  let running = false, cancelled = false; const urls = [];
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (running) return; running = true; cancelled = false; results.replaceChildren();
    urls.splice(0).forEach(url => URL.revokeObjectURL(url));
    const editable = [...form.querySelectorAll('input,textarea,select,button')].filter(x => !x.disabled); editable.forEach(x => { x.disabled = true; });
    const previous = [];
    try {
      for (const [index, step] of recipe.steps.entries()) {
        if (cancelled) return;
        status.textContent = `مرحلهٔ ${index + 1} از ${recipe.steps.length}: ${tools[index].title}`;
        const supplied = Object.fromEntries(tools[index].inputs.filter(s => fields[index][s.name] && !step.bindings[s.name]).map(s => [s.name, readControl(fields[index][s.name], s)]));
        const inputs = store.resolveInputs(step, tools[index], previous, supplied);
        await new Promise(resolve => setTimeout(resolve, 0));
        const outputs = await tools[index].compute(inputs, {}); previous.push(outputs); if (cancelled) return;
        const card = el('article', undefined, 'workspace-card'); card.append(el('h3', `نتیجهٔ مرحلهٔ ${index + 1}`));
        for (const spec of tools[index].outputs || []) {
          const value = outputs[spec.name]; if (value == null) continue; card.append(el('strong', spec.label));
          if (value instanceof Blob || Array.isArray(value) && value.some(x => x instanceof Blob)) {
            for (const file of [value].flat()) if (file instanceof Blob) { const url = URL.createObjectURL(file); urls.push(url); const a = link('دریافت ' + (file.name || spec.label), url); a.download = file.name || 'result'; card.append(a); }
          } else { const preview = el('pre', typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value), 'note-preview'); preview.dir = 'auto'; card.append(preview); }
        }
        card.append(btn('باز کردن همین نتیجه در صفحهٔ ابزار', async () => {
          const record = await store.put({id: store.identifier(), kind: 'run', slug: step.slug, inputs, outputs}); location.href = `/tool/${encodeURIComponent(step.slug)}/?run=${record.id}`;
        })); results.append(card);
      }
      status.textContent = 'همهٔ مراحل با موفقیت انجام شدند.';
    } catch (error) { status.textContent = `اجرا در مرحلهٔ ${previous.length + 1} متوقف شد: ${error.message}`; }
    finally { running = false; editable.forEach(x => { x.disabled = false; }); }
  });
  ui.openModal({title: recipe.title, content: form, className: 'workspace-modal', onClose: () => { cancelled = true; urls.forEach(url => URL.revokeObjectURL(url)); }});
}

async function shares() {
  root.append(el('h2', 'اشتراک‌های من'), el('p', 'این فهرست مخصوص لینک‌هایی است که در همین مرورگر ساخته‌اید. حذف لینک، دسترسی عمومی آن را قطع می‌کند؛ نسخه‌های قبلاً دریافت‌شده را حذف نمی‌کند.', 'field-hint'));
  const list = el('div', undefined, 'workspace-grid'); root.append(list);
  for (const share of await store.all('share')) {
    const card = el('article', undefined, 'workspace-card'); const expired = new Date(share.expiresAt) <= new Date();
    card.append(el('h3', share.title), el('p', expired ? 'منقضی شده' : `فعال تا ${new Date(share.expiresAt).toLocaleDateString('fa')}`, 'field-hint'));
    const actions = el('div', undefined, 'workspace-actions');
    if (!expired) actions.append(link('مشاهده', share.url), btn('کپی لینک', () => ui.copyToClipboard(new URL(share.url, location.origin).href)));
    actions.append(btn(expired ? 'پاک کردن از فهرست' : 'حذف لینک عمومی', () => confirmDelete('لینک عمومی و محتوای آن حذف شود؟', async () => {
      if (!expired) { const response = await fetch(`/api/shares/${encodeURIComponent(share.token)}/`, {method: 'DELETE', headers: {'X-CSRFToken': csrf(), 'X-Delete-Token': share.deleteToken}}); if (!response.ok && response.status !== 404) throw Error('حذف لینک انجام نشد؛ اتصال و مجوز حذف را بررسی کنید'); }
      await store.remove(share.id);
    }))); card.append(actions); list.append(card);
  }
  if (!list.children.length) list.append(el('p', 'هنوز نتیجه‌ای را از این مرورگر به اشتراک نگذاشته‌اید.', 'workspace-empty'));
}

async function render() {
  const [tab = 'notebooks', id] = location.hash.slice(1).split('/');
  document.querySelectorAll('.workspace-tabs a').forEach(a => { a.classList.toggle('active', a.hash === '#' + tab); if (a.hash === '#' + tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  root.replaceChildren();
  try {
    if (tab === 'recipes') await recipes(id);
    else if (tab === 'shares') await shares();
    else if (tab === 'offline') await renderOffline(root);
    else await notebooks();
  } catch (error) { root.append(el('p', error.message || 'بارگذاری این بخش انجام نشد.', 'error-state')); }
}

window.addEventListener('hashchange', render);
window.addEventListener('pageshow', event => { if (event.persisted) render(); });
// Transient workflow results are available for one day, independently of saved recipes.
store.all('run').then(records => Promise.all(records.filter(x => Date.now() - new Date(x.updatedAt).getTime() > 86400000).map(x => store.remove(x.id)))).catch(() => {});
render();
