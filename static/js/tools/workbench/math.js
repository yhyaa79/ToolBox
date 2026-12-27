import { area, check, digits, format, group, integer, num } from "./shared.js";

const tool = group("calculator/statistics", "حساب و تاریخ");
const list = area("text", "اعداد با فاصله یا ویرگول");
const example = { text: "2, 4, 4, 6, 9" };
const positive = (name, label) => num(name, label, 0.000001);
const side = positive("side", "طول ضلع");
const radius = positive("radius", "شعاع");
const length = positive("length", "طول");
const width = positive("width", "عرض");
const height = positive("height", "ارتفاع");
const n = num("n", "تعداد کل", 0, 1000);
const k = num("k", "تعداد انتخاب", 0, 1000);

function values(text) {
  const tokens = digits(text).trim().split(/[\s,،;؛]+/);
  check(tokens.length <= 50000, "حداکثر ۵۰ هزار عدد وارد کنید");
  return tokens.map(token => {
    const value = Number(token.replace("٫", "."));
    check(/^[+-]?(?:\d+(?:[.٫]\d*)?|[.٫]\d+)(?:[eE][+-]?\d+)?$/.test(token)
      && Number.isFinite(value) && Math.abs(value) <= 1e12, "عدد نامعتبر — " + token.slice(0, 30));
    return value;
  });
}

function average(numbers) {
  return numbers.reduce((sum, value) => sum + value, 0) / numbers.length;
}

function report(entries) {
  return Object.entries(entries).map(([label, value]) => label + " — " + format(value)).join("\n");
}

function arrangements(n, k, ordered) {
  check(integer(k) <= integer(n), "تعداد انتخاب نباید از تعداد کل بیشتر باشد");
  let value = 1n;
  for (let i = 1; i <= k; i++) {
    value *= BigInt(n - i + 1);
    if (!ordered) value /= BigInt(i);
  }
  return value.toString();
}

export default [
  tool("descriptive-statistics", "آمار توصیفی", "تعداد، مجموع، میانگین، میانه، کمینه و بیشینهٔ داده‌ها",
    [list], example, ({ text }) => {
      const data = values(text).sort((a, b) => a - b);
      const n = data.length;
      const median = (data[Math.floor((n - 1) / 2)] + data[Math.floor(n / 2)]) / 2;
      return report({ "تعداد": n, "مجموع": data.reduce((a, b) => a + b), "میانگین": average(data),
        "میانه": median, "کمینه": data[0], "بیشینه": data[n - 1] });
    }),
  tool("standard-deviation", "انحراف معیار و واریانس", "محاسبهٔ پراکندگی جامعه و نمونه برای دست‌کم دو عدد",
    [list], example, ({ text }) => {
      const data = values(text);
      check(data.length >= 2, "حداقل دو عدد وارد کنید");
      const mean = average(data);
      const total = data.reduce((sum, x) => sum + (x - mean) ** 2, 0);
      const population = total / data.length;
      const sample = total / (data.length - 1);
      return report({ "واریانس جامعه": population, "انحراف معیار جامعه": Math.sqrt(population),
        "واریانس نمونه": sample, "انحراف معیار نمونه": Math.sqrt(sample) });
    }),
  tool("weighted-mean", "میانگین وزنی", "محاسبهٔ میانگین با وزن‌های نامنفی مانند تعداد واحدهای درسی",
    [list, area("weights", "وزن‌ها با همان ترتیب")], { text: "18 16 20", weights: "3 2 1" },
    ({ text, weights }) => {
      const data = values(text);
      const w = values(weights);
      check(data.length === w.length, "تعداد وزن‌ها باید با تعداد اعداد برابر باشد");
      const sum = w.reduce((a, b) => a + b);
      check(w.every(x => x >= 0) && sum > 0, "وزن‌ها باید نامنفی و مجموع آن‌ها مثبت باشد");
      return format(data.reduce((total, x, i) => total + x * w[i], 0) / sum);
    }),
  tool("quadratic-equation", "حل معادلهٔ درجه دوم", "ریشه‌های حقیقی و مختلط معادلهٔ ax² + bx + c = 0",
    [num("a", "ضریب a"), num("b", "ضریب b"), num("c", "ضریب c")], { a: 1, b: -5, c: 6 },
    ({ a, b, c }) => {
      check(a !== 0, "ضریب a باید غیرصفر باشد");
      const d = b * b - 4 * a * c;
      const center = -b / (2 * a);
      if (d < 0) return "ریشه — " + format(center) + " ± " + format(Math.sqrt(-d) / Math.abs(2 * a)) + " برابر واحد موهومی";
      if (d === 0) return "ریشه — " + format(center);
      const q = -(b + (b < 0 ? -1 : 1) * Math.sqrt(d)) / 2;
      return report({ "ریشهٔ اول": q / a, "ریشهٔ دوم": c / q });
    }),
  tool("combinations", "ترکیب بدون تکرار", "تعداد انتخاب‌های بدون ترتیب از حداکثر ۱۰۰۰ عضو",
    [n, k], { n: 10, k: 3 }, ({ n, k }) => arrangements(n, k, false)),
  tool("permutations", "جایگشت بدون تکرار", "تعداد انتخاب‌های مرتب از حداکثر ۱۰۰۰ عضو",
    [n, k], { n: 10, k: 3 }, ({ n, k }) => arrangements(n, k, true)),
  tool("circle-metrics", "مساحت و محیط دایره", "محاسبهٔ قطر، محیط و مساحت از شعاع",
    [radius], { radius: 5 }, ({ radius: r }) => report({ "قطر": 2 * r, "محیط": 2 * Math.PI * r, "مساحت": Math.PI * r * r })),
  tool("triangle-metrics", "مساحت مثلث از سه ضلع", "محاسبهٔ محیط و مساحت مثلث با فرمول هرون",
    ["a", "b", "c"].map(name => ({ ...side, name, label: "طول ضلع " + name })), { a: 3, b: 4, c: 5 },
    ({ a, b, c }) => {
      const [x, y, z] = [a, b, c].sort((a, b) => b - a);
      check(z > x - y, "این سه ضلع مثلث تشکیل نمی‌دهند");
      const area = Math.sqrt((x + (y + z)) * (z - (x - y)) * (z + (x - y)) * (x + (y - z))) / 4;
      return report({ "محیط": x + y + z, "مساحت": area });
    }),
  tool("box-volume", "حجم و سطح مکعب‌مستطیل", "محاسبهٔ حجم، مساحت سطح و قطر فضایی",
    [length, width, height], { length: 3, width: 4, height: 12 },
    ({ length: a, width: b, height: c }) => report({ "حجم": a * b * c, "مساحت سطح": 2 * (a * b + b * c + a * c),
      "قطر فضایی": Math.hypot(a, b, c) })),
  tool("cylinder-volume", "حجم و سطح استوانه", "محاسبهٔ حجم و مساحت جانبی و کل استوانهٔ بسته",
    [radius, height], { radius: 2, height: 5 }, ({ radius: r, height: h }) =>
      report({ "حجم": Math.PI * r * r * h, "مساحت جانبی": 2 * Math.PI * r * h,
        "مساحت کل": 2 * Math.PI * r * (r + h) })),
];
