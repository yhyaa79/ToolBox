import { check, choice, format, group, integer, num } from "./shared.js";

const tool = group("calculator/business", "حساب و تاریخ");
const money = (name, label) => num(name, label + " (تومان)", 0);
const percent = (name, label, max = 100) => num(name, label + " (٪)", 0, max);
const price = money("price", "قیمت");
const cost = money("cost", "هزینهٔ هر واحد");
const sales = money("sales", "قیمت فروش");
const months = num("months", "تعداد ماه", 1, 600);
const annual = percent("rate", "نرخ سالانه");
const amount = value => format(value, 2) + " تومان";
const rate = value => format(value, 4) + "٪";
const report = entries => Object.entries(entries).map(([label, value]) => label + " — " + value).join("\n");

export default [
  tool("discount-stack", "تخفیف پیاپی", "محاسبهٔ قیمت نهایی و درصد مؤثر دو تخفیف متوالی",
    [price, percent("first", "تخفیف اول"), percent("second", "تخفیف دوم")],
    { price: 500000, first: 20, second: 10 }, ({ price, first, second }) => {
      const factor = (1 - first / 100) * (1 - second / 100);
      return report({ "قیمت نهایی": amount(price * factor), "مبلغ تخفیف": amount(price * (1 - factor)),
        "تخفیف مؤثر": rate(100 * (1 - factor)) });
    }),
  tool("vat-calculator", "مالیات بر ارزش افزوده", "افزودن یا استخراج مالیات با نرخ دلخواه",
    [price, percent("tax", "نرخ مالیات"), choice("mode", "نوع قیمت", { net: "قبل از مالیات", gross: "با مالیات" })],
    { price: 110000, tax: 10, mode: "gross" }, ({ price, tax, mode }) => {
      const net = mode === "net" ? price : price / (1 + tax / 100);
      return report({ "قیمت پایه": amount(net), "مالیات": amount(net * tax / 100),
        "قیمت با مالیات": amount(net * (1 + tax / 100)) });
    }),
  tool("profit-margin", "حاشیه سود و درصد افزایش قیمت", "محاسبهٔ سود نسبت به فروش و هزینهٔ هر واحد",
    [sales, cost], { sales: 150000, cost: 100000 }, ({ sales, cost }) => {
      check(sales > 0 && cost > 0, "قیمت فروش و هزینه باید مثبت باشند");
      const profit = sales - cost;
      return report({ "سود هر واحد": amount(profit), "حاشیه سود": rate(100 * profit / sales),
        "درصد افزایش نسبت به هزینه": rate(100 * profit / cost) });
    }),
  tool("target-margin", "قیمت‌گذاری با حاشیه سود", "محاسبهٔ قیمت فروش برای رسیدن به حاشیه سود هدف",
    [cost, percent("margin", "حاشیه سود هدف", 99.99)], { cost: 80000, margin: 20 },
    ({ cost, margin }) => {
      check(cost > 0, "هزینه باید مثبت باشد");
      const price = cost / (1 - margin / 100);
      return report({ "قیمت فروش": amount(price), "سود هر واحد": amount(price - cost) });
    }),
  tool("break-even", "نقطهٔ سر به سر", "تعداد فروش لازم برای پوشش هزینه‌های ثابت و متغیر",
    [money("fixed", "هزینهٔ ثابت"), cost, sales], { fixed: 1000000, cost: 25000, sales: 45000 },
    ({ fixed, cost, sales }) => {
      check(sales > cost, "قیمت فروش باید بیشتر از هزینهٔ هر واحد باشد");
      const units = Math.ceil(fixed / (sales - cost));
      check(Number.isSafeInteger(units), "تعداد واحدها بیش از حد بزرگ است");
      return report({ "حداقل تعداد فروش": format(units), "درآمد فروش": amount(units * sales) });
    }),
  tool("bill-split", "تقسیم صورت‌حساب", "تقسیم مبلغ و انعام بین افراد با توزیع باقی‌ماندهٔ تومان",
    [money("total", "مبلغ صورت‌حساب"), percent("tip", "انعام"), num("people", "تعداد افراد", 1, 1000000)],
    { total: 250000, tip: 10, people: 3 }, ({ total, tip, people }) => {
      const sum = Math.round(integer(total) * (1 + tip / 100));
      const share = Math.floor(sum / integer(people));
      const extra = sum % people;
      return report({ "مجموع": amount(sum), "سهم هر نفر": amount(share),
        ...(extra ? { ["سهم " + format(extra) + " نفر با یک تومان اضافه"]: amount(share + 1) } : {}) });
    }),
  tool("unit-price", "مقایسهٔ قیمت بسته‌ها", "مقایسهٔ قیمت هر واحد در دو بسته با واحد اندازه‌گیری یکسان",
    [money("a", "قیمت بستهٔ اول"), num("x", "مقدار بستهٔ اول", 0.000001),
      money("b", "قیمت بستهٔ دوم"), num("y", "مقدار بستهٔ دوم", 0.000001)],
    { a: 90000, x: 3, b: 140000, y: 5 }, ({ a, b, x, y }) => {
      const first = a / x;
      const second = b / y;
      const cheaper = Math.abs(first - second) < 1e-8 ? "برابر" : first < second ? "اول" : "دوم";
      return report({ "هر واحد از بستهٔ اول": amount(first), "هر واحد از بستهٔ دوم": amount(second),
        "بستهٔ ارزان‌تر": cheaper });
    }),
  tool("savings-goal", "برنامهٔ پس‌انداز ماهانه", "واریز لازم در پایان هر ماه با سود ماهانه و نرخ اسمی سالانه",
    [money("goal", "هدف"), money("initial", "موجودی اولیه"), annual, months],
    { goal: 12000000, initial: 0, rate: 0, months: 12 }, ({ goal, initial, rate, months }) => {
      const n = integer(months);
      const r = rate / 1200;
      const growth = Math.expm1(n * Math.log1p(r));
      const deposit = Math.max(0, (goal - initial * (1 + growth)) / (r ? growth / r : n));
      return report({ "واریز ماهانه": amount(Math.ceil(deposit)), "کل واریزها": amount(Math.ceil(deposit) * n) });
    }),
  tool("effective-rate", "نرخ مؤثر سالانه", "تبدیل نرخ اسمی سالانه به نرخ مؤثر با تعداد دوره‌های ترکیب سود",
    [annual, num("periods", "تعداد دوره در سال", 1, 365)], { rate: 12, periods: 12 },
    ({ rate: nominal, periods }) => rate(100 * Math.expm1(integer(periods) * Math.log1p(nominal / (100 * periods))))),
  tool("cagr", "نرخ رشد مرکب سالانه", "محاسبهٔ میانگین رشد سالانه از مقدار آغاز و پایان",
    [money("initial", "مقدار آغاز"), money("final", "مقدار پایان"), num("years", "مدت به سال", 0.01, 100)],
    { initial: 100000, final: 121000, years: 2 }, ({ initial, final, years }) => {
      check(initial > 0, "مقدار آغاز باید مثبت باشد");
      return rate(100 * Math.expm1(Math.log(final / initial) / years));
    }),
];
