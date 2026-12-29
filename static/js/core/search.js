// path: static/js/core/search.js
// جستجوی هوشمند: یکسان‌سازی حروف فارسی، مترادف‌ها، غلط تایپی و ابزارهای مشابه

const SYNONYMS = [
  "عکس تصویر image img photo picture jpg jpeg png webp heic",
  "متن نوشته کلمه جمله text string word",
  "ویدیو ویدئو فیلم کلیپ video mp4 webm",
  "صدا صوت آهنگ موزیک موسیقی audio mp3 wav sound music",
  "pdf پیدیاف",
  "فشرده فشردهسازی کمحجم حجم compress compressor zip",
  "رنگ color colour",
  "تاریخ تقویم سن date calendar age",
  "زمان ساعت time",
  "رمز پسورد گذرواژه password hash",
  "متر طول سانتیمتر فاصله length meter distance",
  "وزن کیلو گرم weight",
  "دما حرارت temperature",
  "برعکس معکوس وارونه reverse",
  "برش بریدن کراپ crop cut trim",
  "اندازه سایز ابعاد resize size",
  "ادغام ترکیب چسباندن merge join",
  "جدا تقسیم استخراج split extract",
  "چرخش چرخاندن rotate",
  "شمارش تعداد شمارنده count counter",
  "کیوآر بارکد qr barcode",
  "عدد محاسبه ماشینحساب number calc calculator",
  "کد کدگذاری encode decode base64 json",
].map((g) => g.split(" "));

const STOP = new Set("به از و را رو یک در با برای تا میخوام میخواهم کنم کن کردن تبدیل ابزار to the convert".split(" "));

export function normalize(s) {
  return String(s ?? "")
    .toLowerCase()
    .replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/ة/g, "ه").replace(/[أإآ]/g, "ا")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/\u200c/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const GROUPS = SYNONYMS.map((g) => g.map(normalize));

function variants(token) {
  const out = new Map([[token, 1]]);
  for (const g of GROUPS) {
    const hit = g.some((w) => w === token || (token.length >= 3 && (w.startsWith(token) || (w.length >= 3 && token.startsWith(w)))));
    if (hit) for (const w of g) if (!out.has(w)) out.set(w, 0.6);
  }
  return out;
}

// غلط تایپی: حداکثر یک حرف کم، زیاد یا اشتباه (حرف اول یکسان)
function isTypo(a, b) {
  if (a[0] !== b[0] || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1);
}

export function searchTokens(query) {
  const tokens = normalize(query).split(' ').filter(Boolean);
  const useful = tokens.filter(token => !STOP.has(token));
  return useful.length ? useful : tokens;
}

export function scoreFields(fields, tokens) {
  const prepared = fields.map(([text, weight]) => ({words: normalize(text).split(' '), weight}));
  let score = 0, matched = 0;
  for (const token of tokens) {
    let best = 0;
    for (const [variant, factor] of variants(token)) {
      for (const {words, weight} of prepared) {
        if (words.some(word => word.startsWith(variant) || (variant.length >= 4 && word.includes(variant)))) best = Math.max(best, weight * factor);
      }
    }
    if (!best && token.length >= 4 && prepared.some(({words}) => words.some(word => isTypo(token, word)))) best = 2;
    if (best) matched++;
    score += best;
  }
  return {score: score * matched / (tokens.length || 1), matched};
}

export function search(manifest, query, categoryName) {
  const tokens = searchTokens(query);

  const scored = manifest.map((tool) => {
    const fields = [
      [tool.title, 6], [(tool.tags || []).join(" "), 5], [tool.slug, 4],
      [`${categoryName(tool)} ${tool.category}`, 3], [tool.description, 2],
    ];
    return {tool, ...scoreFields(fields, tokens)};
  });

  const found = scored.filter((x) => x.score > 0).sort((a, b) => b.score - a.score).map((x) => x.tool);
  const cats = new Set(found.slice(0, 3).map(categoryName));
  const related = manifest.filter((t) => !found.includes(t) && cats.has(categoryName(t))).slice(0, 6);
  return { found, related, scores: new Map(scored.map(entry => [entry.tool.slug, entry.score])) };
}
