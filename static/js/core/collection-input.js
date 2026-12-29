import { icon } from './icons.js?v=collection-style-9';
import { collectionSpecs } from './collection-specs.js?v=collections-8';

export const collectionSpec = (tool, spec) => collectionSpecs[tool.slug]?.[spec.name];
const normalizeNumber = value => String(value).trim()
  .replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776))
  .replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632))
  .replaceAll('٫', '.').replaceAll('٬', '');

export function parseCollection(value, config) {
  const raw = String(value ?? '');
  if (!raw) return [];
  if (config.format === 'json') {
    const parsed = JSON.parse(raw);
    validateShape(parsed, config.schema);
    return parsed;
  }
  if (config.format === 'keyValue') return raw.split(/\r?\n/).filter(s => s.trim()).map(line => {
    const index = line.indexOf(config.separator);
    if (index < 1) throw Error('کلید و مقدار را وارد کنید');
    return { key: line.slice(0, index).trim(), value: line.slice(index + 1).trim() };
  });
  if (config.format === 'pairs') return raw.split(/\r?\n/).filter(s => s.trim()).map(line => {
    const parts = normalizeNumber(line).split(/[,،\s]+/);
    if (parts.length !== 2) throw Error('هر خرید باید قیمت و مقدار داشته باشد');
    return { price: parts[0], amount: parts[1] };
  });
  return config.format === 'numbers'
    ? normalizeNumber(raw).split(/[\s,،;؛]+/)
    : raw.replace(/\r\n?/g, '\n').split('\n');
}

// Reject incompatible history/transfer data before replacing the current editor state.
function validateShape(value, schema) {
  if (schema.type === 'array') {
    if (!Array.isArray(value)) throw Error('فهرست معتبر وارد کنید');
    value.forEach(x => validateShape(x, schema.item));
  } else if (schema.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        Object.keys(schema.fields).some(key => !Object.hasOwn(value, key))) throw Error('ردیف کامل وارد کنید');
    Object.entries(schema.fields).forEach(([key, child]) => validateShape(value[key], child));
  }
}

// Blank numeric cells must never silently become zero (including nested matrix cells).
export function typedCollection(value, schema) {
  if (schema.type === 'array') return value.map(x => typedCollection(x, schema.item));
  if (schema.type === 'object') return Object.fromEntries(Object.entries(schema.fields)
    .map(([key, child]) => [key, typedCollection(value[key], child)]));
  if (schema.type === 'number') {
    const raw = normalizeNumber(value);
    const n = Number(raw);
    if (!raw || !Number.isFinite(n)) throw Error('تمام خانه‌های عددی را با عدد معتبر پر کنید');
    return n;
  }
  if (schema.type === 'boolean') return !!value;
  return String(value ?? '');
}

export function serializeCollection(value, config) {
  const typed = typedCollection(value, config.schema);
  if (config.format === 'json') return typed.length ? JSON.stringify(typed) : '';
  if (config.format === 'keyValue') return typed.map(x => `${x.key}${config.separator}${x.value}`).join('\n');
  if (config.format === 'pairs') return typed.map(x => `${x.price} ${x.amount}`).join('\n');
  return typed.join(config.format === 'numbers' ? ' ' : '\n');
}

function blank(schema) {
  if (schema.type === 'array') return [];
  if (schema.type === 'object') return Object.fromEntries(Object.entries(schema.fields).map(([k, s]) => [k, blank(s)]));
  return schema.type === 'boolean' ? false : '';
}

// Keep a named control for history, examples, chaining and the existing compute contracts.
export function buildCollectionRow(spec, config) {
  const row = document.createElement('div');
  row.className = 'form-row full-row collection-field';
  row.dataset.inputName = spec.name;
  row.dataset.fieldType = 'collection';
  const heading = document.createElement('div');
  heading.className = 'form-label';
  heading.id = `label-${spec.name}`;
  heading.textContent = config.label;
  const editor = document.createElement('div');
  editor.className = 'collection-editor';
  editor.setAttribute('role', 'group');
  editor.setAttribute('aria-labelledby', heading.id);
  const bridge = document.createElement('input');
  bridge.type = 'hidden';
  bridge.name = spec.name;
  bridge.id = `input-${spec.name}`;
  const error = document.createElement('div');
  error.id = `error-${spec.name}`;
  error.dataset.errorFor = spec.name;
  error.className = 'form-error';
  error.setAttribute('aria-live', 'polite');
  let value = [blank(config.schema.item)];
  let sequence = 0;
  const changed = () => {
    row.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
    bridge.removeAttribute('aria-invalid');
    error.textContent = '';
    bridge.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const button = (glyph, action, className) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = className; b.innerHTML = icon(glyph);
    b.addEventListener('click', action); return b;
  };
  function renderNode(schema, current, set, path) {
    const node = document.createElement('div');
    if (schema.type === 'array') {
      node.className = 'collection-list';
      const entries = document.createElement('div');
      entries.className = 'collection-entries';
      const redraw = () => {
        entries.replaceChildren();
        current.forEach((item, index) => {
          const entry = document.createElement('div'); entry.className = 'collection-entry';
          const number = document.createElement('span'); number.className = 'collection-index';
          number.textContent = (index + 1).toLocaleString('fa-IR');
          const child = renderNode(schema.item, item, next => { current[index] = next; }, `${path}، ردیف ${index + 1}`);
          const remove = button('trash', () => {
            current.splice(index, 1); set(current); redraw(); changed();
            (entries.children[index]?.querySelector('input, button') || add).focus();
          }, 'icon-btn collection-remove');
          remove.dataset.tip = 'حذف ردیف';
          remove.setAttribute('aria-label', `حذف ${path}، ردیف ${index + 1}`);
          entry.append(number, child, remove); entries.appendChild(entry);
        });
      };
      const add = button('plus', () => {
        current.push(blank(schema.item)); set(current); redraw(); changed();
        entries.lastElementChild?.querySelector('input, button')?.focus();
      }, 'collection-add');
      add.dataset.tip = 'افزودن ردیف';
      add.setAttribute('aria-label', `افزودن ردیف ${path}`);
      node.append(entries, add); redraw();
    } else if (schema.type === 'object') {
      node.className = 'collection-cells';
      for (const [key, child] of Object.entries(schema.fields)) {
        node.appendChild(renderNode(child, current[key], next => { current[key] = next; }, `${path}، ${child.label || key}`));
      }
    } else {
      node.className = 'form-row collection-cell';
      node.dataset.fieldType = schema.type === 'boolean' ? 'checkbox' : schema.type;
      const label = document.createElement('label');
      label.className = 'form-label';
      const control = document.createElement('input');
      control.id = `collection-${spec.name}-${++sequence}`;
      label.htmlFor = control.id;
      label.textContent = schema.label || 'مقدار';
      control.setAttribute('aria-label', path);
      control.setAttribute('aria-describedby', error.id);
      if (schema.type === 'boolean') { control.type = 'checkbox'; control.checked = !!current; }
      else {
        control.type = 'text'; control.value = current ?? '';
        if (schema.type === 'number') { control.inputMode = 'decimal'; control.dir = 'ltr'; }
        else control.dir = 'auto';
      }
      control.addEventListener('input', () => {
        set(schema.type === 'boolean' ? control.checked : control.value); changed();
      });
      node.append(label, control);
    }
    return node;
  }
  const render = () => editor.replaceChildren(renderNode(config.schema, value, next => { value = next; }, config.label));
  bridge.getCollectionValue = () => value;
  Object.defineProperty(bridge, 'value', {
    configurable: true,
    get: () => serializeCollection(value, config),
    set: raw => { value = parseCollection(raw, config); render(); },
  });
  bridge.focus = () => (editor.querySelector('[aria-invalid="true"]') || editor.querySelector('input, button'))?.focus();
  bridge.validateCollection = () => {
    try { return serializeCollection(value, config); }
    catch (e) {
      editor.querySelectorAll('input').forEach(input => {
        if (input.inputMode === 'decimal' && (!normalizeNumber(input.value) || !Number.isFinite(Number(normalizeNumber(input.value))))) input.setAttribute('aria-invalid', 'true');
      });
      throw e;
    }
  };
  row.append(heading, bridge, editor, error);
  row.resetCollection = () => { value = spec.default ? parseCollection(spec.default, config) : [blank(config.schema.item)]; render(); };
  row.resetCollection();
  return row;
}

// Related numeric lists share rows, so adding/removing a data point also changes its weight/Y value.
export function buildLinkedCollectionRow(specs, configs) {
  const primary = specs[0];
  const labels = Object.fromEntries(specs.map(spec => [spec.name,
    spec.name === 'weights' || (spec.name === 'other' && /وزنی/.test(configs.title || '')) ? 'وزن' :
      spec.name === 'other' ? 'مقدار دوم (Y)' : 'مقدار (X)']));
  const combined = {
    format: 'json', label: 'داده‌ها', schema: { type: 'array', item: { type: 'object', fields:
      Object.fromEntries(specs.map(spec => [spec.name, {type: 'number', label: labels[spec.name]}])),
    } },
  };
  const row = buildCollectionRow(primary, combined);
  const first = row.querySelector('input[type="hidden"]');
  const setCombined = Object.getOwnPropertyDescriptor(first, 'value').set;
  const validateCombined = first.validateCollection;
  for (const spec of specs) {
    const bridge = spec === primary ? first : document.createElement('input');
    bridge.type = 'hidden'; bridge.name = spec.name; bridge.id = `input-${spec.name}`;
    if (spec !== primary) {
      const error = document.createElement('div'); error.className = 'form-error';
      error.id = `error-${spec.name}`; error.dataset.errorFor = spec.name;
      error.setAttribute('aria-live', 'polite');
      row.append(bridge, error);
      bridge.focus = first.focus;
    }
    const read = () => serializeCollection(first.getCollectionValue().map(x => x[spec.name]), configs[spec.name]);
    Object.defineProperty(bridge, 'value', {
      configurable: true, get: read,
      set: raw => {
        const incoming = parseCollection(raw, configs[spec.name]);
        const previous = first.getCollectionValue();
        const next = Array.from({length: Math.max(incoming.length, previous.length)}, (_, i) =>
          Object.fromEntries(specs.map(s => [s.name, s.name === spec.name ? incoming[i] ?? '' : previous[i]?.[s.name] ?? ''])));
        setCombined(JSON.stringify(next));
      },
    });
    bridge.validateCollection = () => { validateCombined(); return read(); };
  }
  return row;
}
