// path: static/js/core/icons.js
// آیکون‌های SVG داخلی (بدون وابستگی خارجی، سازگار با CSP)

const P = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  notebook: '<rect x="5" y="3" width="15" height="18" rx="2.5"/><path d="M9 3v18M3 7h4M3 12h4M3 17h4M12 8h5M12 12h5"/>',
  workflow: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><path d="M17.5 14V8a1.5 1.5 0 0 0-1.5-1.5h-3M6.5 10v6a1.5 1.5 0 0 0 1.5 1.5h3M10 15l2.5 2.5L10 20"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/>',
  link: '<path d="m10 13 4-4M8 16l-1 1a4.2 4.2 0 0 1-6-6l4-4a4.2 4.2 0 0 1 6 0M16 8l1-1a4.2 4.2 0 0 1 6 6l-4 4a4.2 4.2 0 0 1-6 0" transform="translate(1 0) scale(.92 1)"/>',
  edit: '<path d="m15 4 5 5M4 20l5-1L20 8a2 2 0 0 0-5-5L4 14Z"/>',
  save: '<path d="M5 3h12l4 4v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2Z"/><path d="M7 3v6h10V3M7 21v-8h10v8"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  chevron: '<path d="m14 7-5 5 5 5"/>',
  number: '<path d="M10 3 8 21M16 3l-2 18M4 9h16M3 15h16"/>',
  device: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  shield: '<path d="m12 3 8 3v5c0 5-4 8-8 10-4-2-8-5-8-10V6Z"/><path d="m8 12 3 3 5-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
  pdf: '<path d="M6 3h8l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v5h5M8 13h8M8 17h5"/>',
  audio: '<path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  video: '<rect x="3" y="5" width="13" height="14" rx="3"/><path d="m16 10 5-3v10l-5-3"/>',
  ruler: '<rect x="2" y="8" width="20" height="8" rx="2"/><path d="M6 8v3M10 8v4M14 8v3M18 8v4"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  code: '<path d="m8 8-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  zip: '<path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"/><path d="M12 11v2M12 15v2"/>',
  color: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  paste: '<rect x="5" y="5" width="14" height="16" rx="3"/><path d="M9 5V3h6v2M9 12h6M9 16h4"/>',
  play: '<path d="M7 5v14l12-7Z"/>',
  wand: '<path d="m4 20 11-11M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1ZM19 12l.7 1.3 1.3.7-1.3.7L19 16l-.7-1.3L17 14l1.3-.7Z"/>',
  refresh: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>',
  history: '<path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5M4 4v4.5h4.5M12 8v5l3 2"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9Z"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  transfer: '<path d="M20 5v5a4 4 0 0 1-4 4H4m5-5-5 5 5 5"/><path d="M15 5h5"/>',
  arrow: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  zoomIn: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6M11 8v6"/>',
  zoomOut: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6"/>',
  eraser: '<path d="m7 20-3.6-3.6a2 2 0 0 1 0-2.8l9.9-9.9a2 2 0 0 1 2.8 0l4.2 4.2a2 2 0 0 1 0 2.8L11 20Zm2-11 7 7M7 20h14"/>',
  pasteIn: '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1.5"/><path d="M12 10.5v6M9.5 14l2.5 2.5 2.5-2.5"/>',
  expand: '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>',
  exchange: '<path d="M4 8h16l-4-4M20 16H4l4 4"/>',
  swap: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>',
  file: '<path d="M6 3h8l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v5h5"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
};

export function icon(name, cls = "") {
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || P.grid}</svg>`;
}

// ترتیب مهم است: موارد خاص‌تر اول
const KINDS = [
  { re: /pdf|پی.?دی.?اف/, icon: "pdf", hue: 4 },
  { re: /image|photo|heic|jpe?g|png|webp|svg|عکس|تصویر/, icon: "image", hue: 275 },
  { re: /video|ویدیو|ویدئو|فیلم/, icon: "video", hue: 330 },
  { re: /audio|mp3|sound|صدا|صوت|موسیقی/, icon: "audio", hue: 24 },
  { re: /zip|archive|compress-file|فشرده/, icon: "zip", hue: 40 },
  { re: /color|رنگ/, icon: "color", hue: 310 },
  { re: /date|time|calendar|تاریخ|زمان|سن/, icon: "calendar", hue: 190 },
  { re: /unit|length|weight|convert-unit|واحد|متر|وزن|طول|دما/, icon: "ruler", hue: 155 },
  { re: /hash|password|secur|encrypt|رمز|امنیت/, icon: "lock", hue: 100 },
  { re: /json|csv|xml|yaml|code|dev|base64|url|برنامه|داده/, icon: "code", hue: 205 },
  { re: /math|calc|number|finance|ریاضی|عدد|محاسب|مالی/, icon: "calc", hue: 130 },
  { re: /text|string|word|متن|نوشته/, icon: "text", hue: 225 },
];

export function kindOf(...parts) {
  for (const p of parts) {
    const s = String(p || "").toLowerCase();
    const k = s && KINDS.find((x) => x.re.test(s));
    if (k) return k;
  }
  return { icon: "grid", hue: 240 };
}

export function toolKind(t) {
  return kindOf(t?.slug, t?.title, (t?.tags || []).join(" "), t?.category);
}

// نام فارسی دسته‌ها. اگر دسته‌ای نام دلخواه می‌خواهد، همین‌جا اضافه کنید.
const CAT_NAMES = {
  text: "متن", string: "متن", writing: "متن",
  image: "عکس", images: "عکس", photo: "عکس", img: "عکس",
  pdf: "PDF", document: "اسناد", documents: "اسناد", doc: "اسناد", office: "اسناد",
  audio: "صدا", sound: "صدا", video: "ویدیو", media: "صدا و ویدیو", multimedia: "صدا و ویدیو",
  unit: "تبدیل واحد", units: "تبدیل واحد", converter: "تبدیل", converters: "تبدیل", convert: "تبدیل", conversion: "تبدیل",
  dev: "برنامه‌نویسی", developer: "برنامه‌نویسی", programming: "برنامه‌نویسی", code: "برنامه‌نویسی", web: "وب",
  data: "داده", math: "ریاضی", calculator: "ماشین‌حساب", calculators: "ماشین‌حساب", calc: "ماشین‌حساب",
  date: "تاریخ و زمان", datetime: "تاریخ و زمان", time: "تاریخ و زمان",
  color: "رنگ", colors: "رنگ", design: "طراحی",
  security: "امنیت", crypto: "امنیت", encoding: "کدگذاری", encode: "کدگذاری", encoder: "کدگذاری", encoders: "کدگذاری",
  file: "فایل", files: "فایل", archive: "فشرده‌سازی", compress: "فشرده‌سازی", compression: "فشرده‌سازی",
  finance: "مالی", network: "شبکه", seo: "سئو", health: "سلامت", education: "آموزش",
  generator: "تولیدکننده", generators: "تولیدکننده", random: "تصادفی", utility: "کاربردی", utilities: "کاربردی", utils: "کاربردی",
  general: "عمومی", misc: "متفرقه", other: "متفرقه",
};

const FILLER = new Set(["tool", "tools", "and", "the"]);

export function catName(c, sample) {
  const raw = String(c || "").trim();
  if (/[\u0600-\u06FF]/.test(raw)) return raw;
  const key = raw.toLowerCase();
  if (CAT_NAMES[key]) return CAT_NAMES[key];
  const words = key.split(/[^a-z0-9]+/).filter((w) => w && !FILLER.has(w));
  const names = [...new Set(words.map((w) => CAT_NAMES[w]).filter(Boolean))];
  // «تبدیل واحد» خودش کلمه‌ی «تبدیل» را دارد
  const unique = names.filter((n) => !names.some((m) => m !== n && m.includes(n)));
  if (unique.length) return unique.slice(0, 2).join(" و ");
  const guess = KINDS.find((k) => k.re.test(key)) || (sample && KINDS.find((k) => k.re.test(sample.toLowerCase())));
  return guess ? CAT_NAMES[guess.icon] || { pdf: "PDF", image: "عکس", video: "ویدیو", audio: "صدا", zip: "فشرده‌سازی", color: "رنگ", calendar: "تاریخ و زمان", ruler: "تبدیل واحد", lock: "امنیت", code: "برنامه‌نویسی", calc: "ماشین‌حساب", text: "متن" }[guess.icon] : "متفرقه";
}
