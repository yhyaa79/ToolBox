import { area, check, choice, digits, field, group, integer, num } from "./shared.js";

const tool = group("text_tools/persian", "متن");
const text = area("text", "متن");
const lines = text => text.split(/\r\n?|\n/);
const persian = value => digits(value).replace(/[0-9]/g, c => "۰۱۲۳۴۵۶۷۸۹"[c]);
const normalize = value => value.replace(/ك/g, "ک").replace(/[يى]/g, "ی");

function words(value) {
  const ones = ["", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه"];
  const teens = ["ده", "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شانزده", "هفده", "هجده", "نوزده"];
  const tens = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"];
  const hundreds = ["", "صد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"];
  if (!value) return "صفر";
  const parts = [];
  let n = Math.abs(integer(value));
  for (const scale of ["", "هزار", "میلیون", "میلیارد", "تریلیون"]) {
    const chunk = n % 1000;
    n = Math.floor(n / 1000);
    if (!chunk) continue;
    const rest = chunk % 100;
    const small = rest >= 10 && rest < 20 ? [teens[rest - 10]] : [tens[Math.floor(rest / 10)], ones[rest % 10]];
    parts.unshift([hundreds[Math.floor(chunk / 100)], ...small].filter(Boolean).join(" و ") + (scale ? " " + scale : ""));
  }
  return (value < 0 ? "منفی " : "") + parts.join(" و ");
}

export default [
  tool("persian-digits", "تبدیل ارقام فارسی و انگلیسی", "تبدیل رقم‌های فارسی، عربی و لاتین در متن",
    [text, choice("target", "نوع رقم", { fa: "فارسی", en: "انگلیسی", ar: "عربی" })],
    { text: "سال 2025", target: "fa" }, ({ text, target }) => {
      if (target === "fa") return persian(text);
      if (target === "en") return digits(text);
      return digits(text).replace(/[0-9]/g, c => "٠١٢٣٤٥٦٧٨٩"[c]);
    }),
  tool("persian-normalize", "یکسان‌سازی حروف فارسی", "تبدیل ي و ى و ك به ی و ک و حذف کشیدگی",
    [text], { text: "كتابــ‌ هاي من" }, ({ text }) => normalize(text).replace(/ـ/g, "")),
  tool("remove-diacritics", "حذف اعراب", "حذف حرکت‌ها و تشدید از متن فارسی و عربی",
    [text], { text: "سَلام" }, ({ text }) => text.replace(/[\u064B-\u0652\u0670]/g, "")),
  tool("persian-spacing", "اصلاح فاصله و نشانه‌گذاری", "تنظیم فاصله‌ها و تبدیل ویرگول، پرسش و نقطه‌ویرگول لاتین در متن فارسی",
    [text], { text: "سلام ,  خوبی?" }, ({ text }) => lines(text).map(line => line.trim()
      .replace(/[ \t]+/g, " ").replace(/[,;?]/g, c => ({ ",": "،", ";": "؛", "?": "؟" })[c])
      .replace(/ +([،؛؟!])/g, "$1").replace(/([،؛؟!])(?=[\p{L}\p{N}])/gu, "$1 ")).join("\n")),
  tool("number-to-persian-words", "عدد به حروف فارسی", "نوشتن عدد صحیح مثبت یا منفی تا ۱۵ رقم به حروف",
    [num("value", "عدد صحیح", -999999999999999, 999999999999999)], { value: 250104 },
    ({ value }) => words(value)),
  tool("persian-slug", "ساخت نامک فارسی", "ساخت نامک با خط تیره برای نشانی صفحه",
    [text], { text: "آموزش برنامه‌نویسی ۱۴۰۴" }, ({ text }) => digits(normalize(text))
      .normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "")),
  tool("word-frequency", "فراوانی کلمات", "شمارش واژه‌ها با یکسان‌سازی حروف فارسی و نمایش پرتکرارترین‌ها",
    [text, num("limit", "تعداد واژه‌ها", 1, 1000)], { text: "کتاب خوب و كتاب تازه", limit: 10 },
    ({ text, limit }) => {
      const counts = new Map();
      for (const word of normalize(text).toLowerCase().match(/[\p{L}\p{N}]+(?:‌[\p{L}\p{N}]+)*/gu) || []) {
        counts.set(word, (counts.get(word) || 0) + 1);
      }
      return [...counts].sort((a, b) => b[1] - a[1]).slice(0, integer(limit))
        .map(([word, count]) => word + " — " + persian(count)).join("\n");
    }),
  tool("line-numbering", "شماره‌گذاری خطوط", "افزودن شمارهٔ فارسی به هر خط از عدد دلخواه",
    [text, num("start", "شمارهٔ آغاز", 0)], { text: "اول\nدوم", start: 1 },
    ({ text, start }) => lines(text).map((line, i) => persian(integer(start) + i) + ". " + line).join("\n")),
  tool("line-filter", "فیلتر خطوط", "نگه داشتن یا حذف خطوط حاوی یک عبارت دقیق",
    [text, field("query", "عبارت"), choice("mode", "عملیات", { keep: "نگه داشتن", remove: "حذف" })],
    { text: "سیب\nگلابی\nسیب سبز", query: "سیب", mode: "keep" },
    ({ text, query, mode }) => lines(text).filter(line => line.includes(query) === (mode === "keep")).join("\n")),
  tool("text-replace", "جستجو و جایگزینی متن", "جایگزینی همهٔ موارد یک عبارت با متن دلخواه یا حذف آن",
    [text, field("query", "عبارت مورد جستجو"), { ...field("replacement", "جایگزین"), required: false, default: "" }],
    { text: "تهران، تهران", query: "تهران", replacement: "شیراز" },
    ({ text, query, replacement }) => {
      const parts = text.split(query);
      check(text.length + (parts.length - 1) * (replacement.length - query.length) <= 1000000, "خروجی بیش از حد بزرگ است");
      return parts.join(replacement);
    }),
];
