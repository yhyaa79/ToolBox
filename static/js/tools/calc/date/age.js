// path: static/js/tools/calc/date/age.js
// Exact age calculator. All math local.

function calc(inputs) {
  const b = inputs.birth_date;
  if (!b) throw new Error("تاریخ تولد را وارد کنید");
  const birth = new Date(b + "T00:00:00Z");
  if (isNaN(birth)) throw new Error("تاریخ نامعتبر");

  const nowStr = inputs.as_of_date || new Date().toISOString().slice(0, 10);
  const now = new Date(nowStr + "T00:00:00Z");
  if (isNaN(now)) throw new Error("تاریخ محاسبه نامعتبر");
  if (birth > now) throw new Error("تاریخ تولد نمی‌تواند در آینده باشد");

  let years = now.getUTCFullYear() - birth.getUTCFullYear();
  let months = now.getUTCMonth() - birth.getUTCMonth();
  let days = now.getUTCDate() - birth.getUTCDate();
  if (days < 0) {
    months--;
    const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0));
    days += prev.getUTCDate();
  }
  if (months < 0) {
    years--;
    months += 12;
  }
  const total_days = Math.floor((now - birth) / 86400000);
  return { years, months, days, total_days };
}

export default {
  id: "calculator.date.age",
  slug: "age-calculator",
  title: "محاسبه سن",
  description: "محاسبه سن دقیق از تاریخ تولد",
  category: "calculator/date",
  tags: ["سن", "تاریخ تولد", "سالگرد"],
  inputs: [
    { name: "birth_date", type: "date", label: "تاریخ تولد", required: true },
    { name: "as_of_date", advanced: true, type: "date", label: "محاسبه تا تاریخ (پیش‌فرض: امروز)", required: false },
  ],
  outputs: [
    { name: "years", type: "number", label: "سال" },
    { name: "months", type: "number", label: "ماه" },
    { name: "days", type: "number", label: "روز" },
    { name: "total_days", type: "number", label: "مجموع روزها" },
  ],
  acceptsChain: [],
  producesChain: ["number"],
  compute: calc,
  examples: [
    { inputs: { birth_date: "2000-01-01", as_of_date: "2025-01-01" },
      expect: calc({ birth_date: "2000-01-01", as_of_date: "2025-01-01" }) },
    { inputs: { birth_date: "1990-06-15", as_of_date: "2025-01-01" },
      expect: calc({ birth_date: "1990-06-15", as_of_date: "2025-01-01" }) },
  ],
};