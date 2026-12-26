import { area, check, field, group } from "./shared.js";

const tool = group("web/data", "وب و داده");
const json = area("text", "JSON");
const address = field("url", "نشانی کامل صفحه");
const sample = { url: "https://example.org/news?id=8&utm_source=mail#top" };

function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("ساختار JSON معتبر نیست");
  }
}

function urlOf(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("نشانی کامل را با https:// یا http:// وارد کنید");
  }
  check(["http:", "https:"].includes(url.protocol), "فقط نشانی‌های HTTP و HTTPS پشتیبانی می‌شوند");
  return url;
}

function params(search) {
  const values = Object.create(null);
  for (const [key, value] of search) {
    (values[key] ??= []).push(value);
  }
  return JSON.stringify(values, null, 2);
}

export default [
  tool("json-pointer", "استخراج مقدار از JSON", "انتخاب مقدار با مسیر JSON Pointer مانند /items/0/name",
    [json, field("path", "مسیر")], { text: '{"items":[{"name":"Ali"}]}', path: "/items/0/name" },
    ({ text, path }) => {
      check(path.startsWith("/") && !/~(?![01])/u.test(path), "مسیر باید با / شروع شود");
      let value = parse(text);
      for (const part of path.slice(1).split("/")) {
        const key = part.replaceAll("~1", "/").replaceAll("~0", "~");
        check(value !== null && typeof value === "object" && Object.hasOwn(value, key), "مسیر پیدا نشد");
        value = value[key];
      }
      return JSON.stringify(value, null, 2);
    }),
  tool("json-keys", "فهرست کلیدهای JSON", "نمایش کلیدهای سطح اول یک شیء به صورت آرایه",
    [json], { text: '{"name":"Ali","age":20}' }, ({ text }) => {
      const obj = parse(text);
      check(obj && typeof obj === "object" && !Array.isArray(obj), "یک شیء JSON وارد کنید");
      return JSON.stringify(Object.keys(obj), null, 2);
    }),
  tool("jsonl-to-json", "تبدیل JSONL به JSON", "تبدیل مقادیر JSON در خطوط جداگانه به آرایه",
    [area("text", "JSONL")], { text: '{"id":1}\n{"id":2}' }, ({ text }) => {
      const rows = [];
      text.split(/\r\n?|\n/).forEach((line, i) => {
        if (!line.trim()) return;
        try {
          JSON.parse(line);
        } catch {
          throw new Error("JSON نامعتبر در خط " + (i + 1));
        }
        rows.push(line.trim());
      });
      return "[" + rows.join(",\n") + "]";
    }),
  tool("json-to-jsonl", "تبدیل JSON به JSONL", "نوشتن هر عضو آرایهٔ JSON در یک خط",
    [json], { text: '[{"id":1},{"id":2}]' }, ({ text }) => {
      const rows = parse(text);
      check(Array.isArray(rows) && rows.length, "آرایهٔ غیرخالی وارد کنید");
      return rows.map(row => JSON.stringify(row)).join("\n");
    }),
  tool("url-parts", "تجزیهٔ نشانی وب", "نمایش دامنه، پورت، مسیر، پارامترها و قطعهٔ پایانی URL",
    [address], sample, ({ url }) => {
      const u = urlOf(url);
      return ["پروتکل — " + u.protocol, "دامنه — " + u.hostname,
        "پورت — " + (u.port || (u.protocol === "https:" ? 443 : 80)),
        "مسیر — " + u.pathname, "قطعه — " + (u.hash || "ندارد"), params(u.searchParams)].join("\n");
    }),
  tool("query-to-json", "پارامترهای URL به JSON", "تبدیل رشتهٔ پرس‌وجو به آرایهٔ مقادیر برای هر کلید",
    [area("text", "رشتهٔ پرس‌وجو")], { text: "?tag=red&tag=blue" },
    ({ text }) => params(new URLSearchParams(text.trim()))),
  tool("utm-builder", "ساخت لینک کمپین UTM", "افزودن منبع، رسانه و نام کمپین به نشانی صفحه",
    [address, field("source", "منبع"), field("medium", "رسانه"), field("campaign", "نام کمپین")],
    { ...sample, source: "newsletter", medium: "email", campaign: "spring" },
    ({ url, source, medium, campaign }) => {
      const u = urlOf(url);
      for (const [key, value] of Object.entries({ source, medium, campaign })) {
        check(value.trim(), "فیلدهای کمپین را کامل کنید");
        u.searchParams.set("utm_" + key, value.trim());
      }
      return u.href;
    }),
  tool("url-clean", "حذف پارامترهای ردیابی", "حذف پارامترهای UTM و شناسه‌های gclid و fbclid از لینک",
    [address], sample, ({ url }) => {
      const u = urlOf(url);
      for (const key of new Set(u.searchParams.keys())) {
        if (/^(utm_|gclid$|fbclid$)/i.test(key)) u.searchParams.delete(key);
      }
      return u.href;
    }),
  tool("unicode-points", "کد یونیکد نویسه‌ها", "نمایش کد هر نویسه به صورت U+ و مقدار شانزده‌شانزدهی",
    [area("text", "متن")], { text: "سلام 👋" }, ({ text }) =>
      Array.from(text, c => "U+" + c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")).join(" ")),
  tool("utf8-size", "حجم متن UTF-8", "اندازهٔ متن بر حسب بایت و کیبی‌بایت و تعداد نویسه‌های یونیکد",
    [area("text", "متن")], { text: "سلام" }, ({ text }) => {
      const bytes = new TextEncoder().encode(text).length;
      return bytes + " بایت\n" + (bytes / 1024) + " کیبی‌بایت\n" + Array.from(text).length + " نویسه";
    }),
];
