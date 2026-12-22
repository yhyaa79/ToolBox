// path: static/js/tools/calc/finance/compound_interest.js
// Compound interest calculator. All math local.

const NOTE = "فقط جنبه راهنما دارد؛ شرایط واقعی بازار را بررسی کنید.";

function calc(inputs) {
  const P = Number(inputs.principal);
  const rate = Number(inputs.annual_rate);
  const t = Number(inputs.years);
  const freq = Number(inputs.compound_freq);
  if (!Number.isFinite(P) || !Number.isFinite(rate) ||
      !Number.isFinite(t) || !Number.isFinite(freq)) {
    throw new Error("مقادیر باید عدد باشند");
  }
  if (P <= 0) throw new Error("اصل سرمایه باید مثبت باشد");
  if (rate < 0) throw new Error("نرخ سود نمی‌تواند منفی باشد");
  if (t <= 0) throw new Error("مدت باید مثبت باشد");
  if (freq <= 0 || !Number.isInteger(freq)) throw new Error("تعداد دفعات محاسبه نامعتبر");

  const r = rate / 100;
  const A = P * Math.pow(1 + r / freq, freq * t);
  const total_interest = A - P;
  return { final_amount: A, total_interest, note: NOTE };
}

export default {
  id: "calculator.finance.compound_interest",
  slug: "compound-interest-calculator",
  title: "سود مرکب",
  description: "محاسبه ارزش نهایی سرمایه با سود مرکب. فقط جنبه راهنما دارد.",
  category: "calculator/finance",
  tags: ["سود مرکب", "سرمایه‌گذاری", "بهره"],
  inputs: [
    { name: "principal", type: "number", label: "اصل سرمایه", required: true },
    { name: "annual_rate", type: "number", label: "نرخ سود سالانه", unit: "٪", required: true },
    { name: "years", type: "number", label: "مدت", unit: "سال", required: true },
    {
      name: "compound_freq", type: "select", label: "دفعات محاسبه", required: true,
      options: [
        { value: "1", label: "سالانه" },
        { value: "2", label: "شش‌ماهه" },
        { value: "4", label: "فصلی" },
        { value: "12", label: "ماهانه" },
        { value: "365", label: "روزانه" },
      ],
    },
  ],
  outputs: [
    { name: "final_amount", type: "number", label: "ارزش نهایی" },
    { name: "total_interest", type: "number", label: "مجموع سود" },
    { name: "note", type: "text", label: "یادداشت" },
  ],
  acceptsChain: ["number"],
  producesChain: ["number"],
  compute: calc,
  examples: [
    { inputs: { principal: 1000, annual_rate: 12, years: 5, compound_freq: "12" },
      expect: calc({ principal: 1000, annual_rate: 12, years: 5, compound_freq: "12" }) },
    { inputs: { principal: 5000, annual_rate: 8, years: 10, compound_freq: "1" },
      expect: calc({ principal: 5000, annual_rate: 8, years: 10, compound_freq: "1" }) },
  ],
};