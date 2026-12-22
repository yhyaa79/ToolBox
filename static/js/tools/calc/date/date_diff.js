// path: static/js/tools/calc/date/date_diff.js
// Difference between two dates, with Persian calendar display.
// All computation local; Intl.DateTimeFormat with persian calendar.

function calc(inputs) {
  const from = inputs.from_date;
  const to = inputs.to_date;
  if (!from || !to) throw new Error("هر دو تاریخ الزامی است");
  const d1 = new Date(from + "T00:00:00Z");
  const d2 = new Date(to + "T00:00:00Z");
  if (isNaN(d1) || isNaN(d2)) throw new Error("تاریخ نامعتبر");
  if (d2 < d1) throw new Error("تاریخ پایان باید بعد از تاریخ شروع باشد");

  const total_days = Math.floor((d2 - d1) / 86400000);
  const total_months = Math.floor(total_days / 30.4375);

  let years = d2.getUTCFullYear() - d1.getUTCFullYear();
  let months = d2.getUTCMonth() - d1.getUTCMonth();
  let days = d2.getUTCDate() - d1.getUTCDate();
  if (days < 0) {
    months--;
    const prev = new Date(Date.UTC(d2.getUTCFullYear(), d2.getUTCMonth(), 0));
    days += prev.getUTCDate();
  }
  if (months < 0) {
    years--;
    months += 12;
  }
  const human = `${years} سال، ${months} ماه، ${days} روز`;

  const fa = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "long" });
  const from_persian = fa.format(d1);
  const to_persian = fa.format(d2);

  return { total_days, total_months, human, from_persian, to_persian };
}

export default {
  id: "calculator.date.date_diff",
  slug: "date-diff-calculator",
  title: "فاصله بین دو تاریخ",
  description: "محاسبه فاصله بین دو تاریخ با نمایش شمسی و میلادی",
  category: "calculator/date",
  tags: ["تاریخ", "فاصله", "شمسی", "میلادی"],
  inputs: [
    { name: "from_date", type: "date", label: "از تاریخ", required: true },
    { name: "to_date", type: "date", label: "تا تاریخ", required: true },
  ],
  outputs: [
    { name: "total_days", type: "number", label: "مجموع روزها" },
    { name: "total_months", type: "number", label: "مجموع ماه‌ها" },
    { name: "human", type: "text", label: "فاصله" },
    { name: "from_persian", type: "text", label: "از (شمسی)" },
    { name: "to_persian", type: "text", label: "تا (شمسی)" },
  ],
  acceptsChain: [],
  producesChain: ["number"],
  compute: calc,
  examples: [
    { inputs: { from_date: "2024-01-01", to_date: "2024-01-11" },
      expect: calc({ from_date: "2024-01-01", to_date: "2024-01-11" }) },
    { inputs: { from_date: "2023-01-01", to_date: "2024-01-01" },
      expect: calc({ from_date: "2023-01-01", to_date: "2024-01-01" }) },
  ],
};