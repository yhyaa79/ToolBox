import * as store from './personal-store.js?v=discover-5';
import * as ui from './ui.js';
import {noteEditor} from './personal-tools.js?v=discover-5';
import {icon} from './icons.js';
import {actionButton} from './actions.js';

const root = document.getElementById('workspace-content');
const actions = document.getElementById('page-actions');

async function renderNotes() {
  const notes = (await store.all('note')).sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
  actions.replaceChildren(actionButton('جدید', () => noteEditor({onSave: renderNotes}), 'btn btn-primary', {glyph: 'plus'}));
  root.replaceChildren();
  if (!notes.length) {
    const empty = document.createElement('p'); empty.className = 'notes-empty'; empty.textContent = 'هنوز یادداشتی ندارید'; root.append(empty); return;
  }
  const list = document.createElement('div'); list.className = 'notes-list';
  for (const note of notes) {
    const row = document.createElement('article'); row.className = 'note-row';
    const open = document.createElement('button'); open.type = 'button'; open.className = 'note-open';
    const title = document.createElement('span'); title.className = 'note-row-title'; title.textContent = note.title;
    open.append(title);
    if (note.value.trim() !== note.title) {
      const preview = document.createElement('span'); preview.className = 'note-row-preview';
      preview.textContent = note.value.startsWith(note.title) ? note.value.slice(note.title.length).trim() : note.value;
      if (preview.textContent) open.append(preview);
    }
    open.addEventListener('click', () => noteEditor({note, onSave: renderNotes}));
    const remove = actionButton('حذف یادداشت', () => {
      const content = document.createElement('div'); content.className = 'workspace-actions';
      content.append(actionButton('حذف', async () => {
        await store.remove(note.id); ui.closeModal(); document.dispatchEvent(new Event('notebooks-changed')); await renderNotes();
      }, 'btn danger', {text: true}), actionButton('انصراف', ui.closeModal));
      ui.openModal({title: 'یادداشت حذف شود؟', content});
    });
    row.append(open, remove); list.append(row);
  }
  root.append(list);
}

async function render() {
  try {
    await renderNotes();
  } catch (error) {
    const message = document.createElement('p'); message.className = 'form-error'; message.textContent = error.message || 'بارگذاری انجام نشد'; root.replaceChildren(message);
  }
}
window.addEventListener('pageshow', event => { if (event.persisted) render(); });
render();
