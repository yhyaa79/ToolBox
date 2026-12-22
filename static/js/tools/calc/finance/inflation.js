// path: static/js/tools/calc/finance/inflation.js
// Inflation calculator. All math local.

const NOTE = "فقط جنبه راهنما دارد؛ نرخ تورم واقعی را خودتان ارزیابی کنید.";

function calc(inputs) {
  const A = Number(inputs.amount);
  const rate = Number(inputs.annual_inflation_rate);
  const t = Number(inputs.years);
  if (!Number.isFinite(A) || !Number.isFinite(rate) || !Number.isFinite(t)) {
    throw new Error("مقادیر باید عدد باشند");
  }
  if (A < 0) throw new Error("مبلغ نمی‌تواند منفی باشد");
  if (rate < -100) throw new Error("نرخ تورم نامعتبر");
  if (t < 0) throw new Error("مدت نمی‌تواند منفی باشد");

  const r = rate / 100;
  const future_cost = A * Math.pow(1 + r, t);
  const purchasing_power = A / Math.pow(1 + r, t);
  return { future_cost, purchasing_power, note: NOTE };
}

export default {
  id: "calculator.finance.inflation",
  slug: "inflation-calculator",
  title: "ماشین‌حساب تورم",
  description: "ارزش پول در آینده با نرخ تورم. فقط جنبه راهنما دارد.",
  category: "calculator/finance",
  tags: ["تورم", "ارزش پول", "قدرت خرید"],
  inputs: [
    { name: "amount", type: "number", label: "مبلغ", required: true },
    { name: "annual_inflation_rate", type: "number", label: "نرخ تورم سالانه", unit: "٪", required: true },
    { name: "years", type: "number", label: "مدت", unit: "سال", required: true },
  ],
  outputs: [
    { name: "future_cost", type: "number", label: "هزینه معادل در آینده" },
    { name: "purchasing_power", type: "number", label: "قدرت خرید در آینده" },
    { name: "note", type: "text", label: "یادداشت" },
  ],
  acceptsChain: ["number"],
  producesChain: ["number"],
  compute: calc,
  examples: [
    { inputs: { amount: 1000000, annual_inflation_rate: 20, years: 5 },
      expect: calc({ amount: 1000000, annual_inflation_rate: 20, years: 5 }) },
    { inputs: { amount: 100, annual_inflation_rate: 10, years: 3 },
      expect: calc({ amount: 100, annual_inflation_rate: 10, years: 3 }) },
  ],
};