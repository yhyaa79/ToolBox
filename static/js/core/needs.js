import {normalize, searchTokens, scoreFields, search} from './search.js?v=discover-5';

// Every task names an outcome and an ordered shortlist of existing tools.
const need = (id, title, glyph, aliases, tools) => ({id, title, glyph, aliases, tools});
export const needs = [
  need('smaller-image', 'حجم عکسم را کم کنم', 'image', ['کم کردن حجم عکس', 'فشرده سازی تصویر', 'عکس کم حجم', 'compress photo image shrink'], ['compress', 'resize', 'any-to-webp', 'strip-metadata']),
  need('photos-pdf', 'عکس‌هایم را PDF کنم', 'pdf', ['عکس به pdf', 'تصویر به pdf', 'ساخت پی دی اف از عکس', 'images to pdf'], ['images-to-pdf', 'image-to-pdf']),
  need('video-audio', 'صدای ویدیو را جدا کنم', 'audio', ['ویدیو به صدا', 'فیلم به mp3', 'استخراج صدا', 'جدا کردن آهنگ فیلم', 'video to audio mp3'], ['mp4-to-mp3', 'extract-audio', 'mp4-to-wav', 'mp4-to-m4a']),
  need('persian-text', 'متن فارسی را مرتب کنم', 'text', ['اصلاح متن فارسی', 'ویرایش فاصله حروف عربی', 'یکدست کردن نوشته', 'فارسی ساز', 'persian cleanup'], ['persian-normalize', 'persian-spacing', 'persian-digits', 'remove-diacritics', 'keyboard-layout-repair']),
  need('convert-date', 'تاریخ شمسی و میلادی را تبدیل کنم', 'calendar', ['تبدیل تاریخ', 'شمسی به میلادی', 'میلادی به شمسی', 'تقویم', 'date calendar jalali'], ['date-converter', 'date-diff-calculator', 'age-calculator']),
  need('smaller-video', 'حجم فیلمم را کم کنم', 'video', ['کم کردن حجم ویدیو', 'فشرده سازی فیلم', 'ویدیو کم حجم', 'compress video shrink movie'], ['video-compress', 'change-resolution', 'trim']),
  need('merge-pdf', 'چند PDF را یکی کنم', 'pdf', ['ادغام pdf', 'چسباندن پی دی اف', 'ترکیب فایل pdf', 'merge combine pdf'], ['pdf-merge', 'pdf-info']),
  need('split-pdf', 'صفحه‌های PDF را جدا کنم', 'pdf', ['جداسازی صفحات', 'تفکیک pdf', 'برش پی دی اف', 'split pdf pages'], ['pdf-split', 'pdf-to-images', 'pdf-info']),
  need('smaller-pdf', 'حجم PDF را کم کنم', 'pdf', ['فشرده سازی pdf', 'کاهش حجم پی دی اف', 'compress pdf'], ['pdf-compress', 'pdf-info']),
  need('pdf-text', 'متن PDF را بیرون بیاورم', 'text', ['pdf به متن', 'استخراج متن پی دی اف', 'pdf to text extract'], ['pdf-to-text', 'pdf-info']),
  need('word-text', 'متن فایل Word را بگیرم', 'file', ['ورد به متن', 'word docx to text', 'استخراج متن ورد'], ['docx-to-text', 'persian-normalize', 'word-count']),
  need('text-pdf', 'نوشته‌ام را PDF کنم', 'pdf', ['متن به pdf', 'markdown به pdf', 'ساخت پی دی اف متن', 'text to pdf'], ['txt-to-pdf', 'markdown-to-pdf']),
  need('image-format', 'فرمت عکسم را عوض کنم', 'image', ['تبدیل فرمت عکس', 'تصویر png jpg webp heic', 'convert image format'], ['any-to-jpg', 'any-to-png', 'any-to-webp', 'heic-to-jpg']),
  need('resize-image', 'اندازهٔ عکسم را تغییر بدهم', 'image', ['تغییر ابعاد عکس', 'سایز تصویر', 'کوچک کردن اندازه عکس', 'resize dimensions pixels'], ['resize', 'crop', 'scaled-dimensions', 'aspect-ratio']),
  need('crop-image', 'عکسم را برش بزنم', 'image', ['برش تصویر', 'کراپ عکس', 'crop photo'], ['crop', 'resize', 'rotate-flip']),
  need('watermark', 'روی عکس نوشته بگذارم', 'image', ['واترمارک عکس', 'نوشتن روی تصویر', 'متن روی عکس', 'watermark text on photo'], ['watermark-text', 'resize']),
  need('private-photo', 'اطلاعات مکانی عکس را پاک کنم', 'lock', ['حذف موقعیت عکس', 'پاک کردن gps exif متادیتا', 'حریم خصوصی تصویر', 'remove photo metadata'], ['strip-metadata', 'exif-view', 'image-info']),
  need('pdf-images', 'صفحه‌های PDF را عکس کنم', 'image', ['pdf به عکس', 'pdf به تصویر', 'پی دی اف به jpg png', 'pdf to images'], ['pdf-to-images', 'pdf-split']),
  need('audio-format', 'فرمت فایل صوتی را عوض کنم', 'audio', ['تبدیل صدا', 'تبدیل ویس آهنگ', 'wav mp3 m4a ogg flac convert audio'], ['wav-to-mp3', 'm4a-to-mp3', 'ogg-to-mp3', 'flac-to-mp3', 'mp3-to-wav', 'mp3-to-ogg']),
  need('trim-audio', 'بخشی از صدا را ببرم', 'audio', ['برش صدا', 'کوتاه کردن آهنگ', 'بریدن ویس', 'trim audio cut'], ['audio-trim', 'audio-info']),
  need('trim-video', 'بخشی از فیلم را ببرم', 'video', ['برش ویدیو', 'بریدن فیلم', 'کوتاه کردن کلیپ', 'trim video cut'], ['trim', 'video-compress']),
  need('mute-video', 'صدای فیلم را حذف کنم', 'video', ['بی صدا کردن ویدیو', 'حذف صدای ویدیو', 'mute video remove audio'], ['mute', 'extract-audio']),
  need('video-format', 'فرمت فیلمم را عوض کنم', 'video', ['تبدیل ویدیو', 'mov mkv webm mp4 format convert video'], ['mov-to-mp4', 'mkv-to-mp4', 'webm-to-mp4', 'mp4-to-webm']),
  need('make-gif', 'از فیلم GIF بسازم', 'video', ['ویدیو به گیف', 'فیلم به gif', 'video gif'], ['video-to-gif', 'trim']),
  need('volume', 'بلندی صدا را یکدست کنم', 'audio', ['تنظیم حجم صدا', 'نرمال سازی بلندی صوت', 'audio volume loudness normalize'], ['normalize-volume', 'change-bitrate', 'audio-info']),
  need('excel-csv', 'فایل Excel و CSV را تبدیل کنم', 'file', ['اکسل به csv', 'csv به اکسل', 'excel xlsx csv tsv'], ['xlsx-to-csv', 'csv-to-xlsx', 'csv-to-tsv', 'tsv-to-csv']),
  need('json-csv', 'جدول و JSON را تبدیل کنم', 'code', ['csv به json', 'json به csv', 'داده جدولی', 'table json csv'], ['csv-to-json', 'json-to-csv', 'csv-file-to-json', 'json-file-to-csv']),
  need('clean-table', 'جدولم را پاک‌سازی کنم', 'file', ['تمیز کردن csv', 'حذف ردیف تکراری', 'خانه خالی جدول', 'csv cleanup deduplicate'], ['csv-profile', 'csv-trim-cells', 'csv-dedupe-rows', 'csv-fill-empty', 'csv-select-columns']),
  need('format-code', 'JSON یا کد را مرتب کنم', 'code', ['فرمت کد', 'زیبا سازی json xml sql', 'json formatter beautify code'], ['json-format', 'xml-format', 'sql-format', 'minify-js', 'minify-css']),
  need('text-duplicates', 'تکراری‌های متن را حذف کنم', 'text', ['حذف خطوط تکراری', 'حذف متن تکراری', 'duplicate lines paragraphs'], ['remove-duplicates-lines', 'duplicate-paragraph-report', 'sort-lines']),
  need('compare-text', 'دو متن را مقایسه کنم', 'text', ['تفاوت دو نوشته', 'مقایسه متن', 'فرق دو متن', 'text diff compare'], ['line-diff-report', 'compare-line-sets']),
  need('subtitle', 'زمان زیرنویس را درست کنم', 'video', ['اصلاح زیرنویس', 'هماهنگ کردن srt', 'تاخیر زیرنویس', 'subtitle timing shift'], ['srt-shift-timing', 'srt-scale-timing', 'srt-quality-report', 'srt-to-webvtt']),
  need('number-words', 'عدد را به حروف بنویسم', 'number', ['عدد به حروف', 'تومان به حروف', 'number persian words'], ['number-to-persian-words', 'persian-digits']),
  need('percent-discount', 'درصد و تخفیف را حساب کنم', 'calc', ['محاسبه درصد', 'حساب تخفیف', 'قیمت تخفیف خورده', 'percent discount'], ['percentage-calculator', 'discount-stack', 'vat-calculator']),
  need('loan', 'قسط وام را حساب کنم', 'calc', ['اقساط وام', 'قسط ماهانه', 'بهره وام', 'loan monthly payment'], ['loan-calculator', 'compound-interest-calculator']),
  need('convert-units', 'وزن، طول یا دما را تبدیل کنم', 'ruler', ['تبدیل واحد', 'کیلو به گرم', 'متر سانتی متر', 'دما سلسیوس فارنهایت', 'convert units weight temperature'], ['unit-converter', 'cm-to-m', 'm-to-cm']),
  need('zip-files', 'فایل‌هایم را ZIP کنم', 'zip', ['فشرده کردن فایل', 'ساخت زیپ', 'بسته بندی فایل', 'create zip archive'], ['zip-create']),
  need('unzip-files', 'فایل فشرده را باز کنم', 'zip', ['باز کردن زیپ', 'استخراج فایل', 'باز کردن zip tar', 'unzip extract archive'], ['zip-extract', 'tar-extract']),
  need('colors', 'رنگ‌های مناسب پیدا کنم', 'color', ['انتخاب رنگ', 'پالت رنگ', 'رنگ مکمل', 'color palette contrast'], ['palette-extract', 'color-shades', 'color-mix', 'color-contrast', 'css-gradient']),
  need('study', 'برای مطالعه برنامه بریزم', 'calendar', ['برنامه مطالعه', 'درس خواندن', 'زمان درس', 'study plan focus'], ['study-plan', 'work-session-plan', 'goal-progress']),
];

export function availableNeeds(manifest) {
  const slugs = new Set(manifest.map(tool => tool.slug));
  return needs.map(task => ({...task, tools: task.tools.filter(slug => slugs.has(slug))})).filter(task => task.tools.length);
}

export function toolsForNeed(manifest, id) {
  const task = needs.find(item => item.id === id);
  if (!task) return [];
  const lookup = new Map(manifest.map(tool => [tool.slug, tool]));
  return task.tools.map(slug => lookup.get(slug)).filter(Boolean);
}

const subjects = [
  ['عکس', 'تصویر', 'image', 'photo', 'picture', 'png', 'jpg', 'jpeg', 'webp', 'heic'],
  ['فیلم', 'ویدیو', 'ویدئو', 'video', 'movie', 'mp4', 'webm', 'mkv', 'mov'],
  ['صدا', 'صوت', 'ویس', 'آهنگ', 'audio', 'sound', 'mp3', 'wav', 'flac', 'ogg', 'm4a'],
  ['pdf', 'پیدیاف'], ['ورد', 'word', 'docx'], ['json', 'jsonl'], ['csv', 'اکسل', 'excel', 'xlsx', 'tsv'],
].map(group => group.map(normalize));
const hasSubject = (text, group) => normalize(text).split(' ').some(word => group.some(alias => word === alias || (alias.length >= 3 && word.startsWith(alias))));
const querySubjects = query => subjects.filter(group => hasSubject(query, group));
const inSubjects = (text, groups) => groups.every(group => hasSubject(text, group));

function rankedNeeds(manifest, query) {
  const tokens = searchTokens(query), normalized = normalize(query), groups = querySubjects(query);
  const tasks = availableNeeds(manifest);
  if (!normalized) return tasks.map(task => ({task, score: 0}));
  return tasks.filter(task => inSubjects(task.title + ' ' + task.aliases.join(' '), groups)).map(task => {
    const result = scoreFields([[task.title, 6], [task.aliases.join(' '), 5]], tokens);
    const exact = task.aliases.some(alias => normalize(alias) === normalized) || normalize(task.title) === normalized;
    return {task, score: result.score + (exact ? 30 : 0), matched: result.matched};
  }).filter(item => item.matched >= Math.max(1, Math.ceil(tokens.length * .6)))
    .sort((a, b) => b.score - a.score);
}

export function findNeeds(manifest, query = '') { return rankedNeeds(manifest, query).map(item => item.task); }

export function searchWithNeeds(manifest, query, categoryName = tool => tool.category || '') {
  const direct = search(manifest, query, categoryName), ranked = rankedNeeds(manifest, query);
  if (!normalize(query)) return {found: [], tasks: findNeeds(manifest)};
  const scores = new Map(direct.scores);
  const groups = querySubjects(query), connected = new Set();
  for (const {task, score} of ranked.slice(0, 8)) {
    if (score < (ranked[0]?.score || 0) * .5) continue;
    task.tools.forEach((slug, index) => { connected.add(slug); scores.set(slug, Math.max(scores.get(slug) || 0, score * 2 / (1 + index * .35))); });
  }
  const normalized = normalize(query);
  for (const tool of manifest) if (normalize(tool.title) === normalized || normalize(tool.slug) === normalized) scores.set(tool.slug, (scores.get(tool.slug) || 0) + 1000);
  const found = manifest.filter(tool => (scores.get(tool.slug) || 0) > 0 && (connected.has(tool.slug) || inSubjects([tool.title, tool.slug, tool.category, tool.description, ...(tool.tags || [])].join(' '), groups)))
    .sort((a, b) => scores.get(b.slug) - scores.get(a.slug));
  return {found, tasks: ranked.map(item => item.task)};
}
