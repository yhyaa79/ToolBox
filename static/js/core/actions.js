import {icon} from './icons.js';

export const actionGlyph = label => {
  const rules = [
    [/حذف/, 'trash'], [/کپی|تکثیر/, 'copy'], [/ویرایش|تغییر نام/, 'edit'],
    [/اجرا/, 'play'], [/افزودن از|بازیابی/, 'upload'], [/پشتیبان|دریافت بسته|دانلود/, 'download'],
    [/اشتراک|ارسال|انتشار/, 'share'], [/جدید|افزودن/, 'plus'], [/ذخیره/, 'save'],
    [/لینک/, 'link'],
    [/انصراف|بستن/, 'close'], [/مشاهده|باز کردن/, 'expand'], [/بازگشت|همهٔ/, 'arrow'],
    [/دفترچه/, 'notebook'], [/حفظ/, 'shield'],
  ];
  return rules.find(([pattern]) => pattern.test(label))?.[1] || 'chevron';
};

export function decorateAction(node, label, {glyph = actionGlyph(label), text = false} = {}) {
  node.replaceChildren(); node.insertAdjacentHTML('beforeend', icon(glyph));
  node.setAttribute('aria-label', label); node.title = label; node.dataset.tip = label;
  if (text) { const span = document.createElement('span'); span.textContent = label; node.append(span); }
  else node.classList.add('action-icon');
  return node;
}

export function actionButton(label, onClick, className = 'btn btn-ghost', options = {}) {
  const node = document.createElement('button'); node.type = 'button'; node.className = className;
  decorateAction(node, label, {text: className.includes('btn-primary'), ...options});
  node.addEventListener('click', event => { Promise.resolve().then(() => onClick(event)).catch(error => {
    import('./ui.js').then(ui => ui.toast(error.message || 'انجام نشد', 'error'));
  }); });
  return node;
}

export function actionLink(label, href, options = {}) {
  const node = document.createElement('a'); node.href = href; node.className = 'btn btn-ghost';
  return decorateAction(node, label, options);
}
