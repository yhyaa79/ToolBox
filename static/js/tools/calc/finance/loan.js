// path: static/js/tools/calc/finance/loan.js
// Loan monthly payment calculator. All math local.

const NOTE = "فقط جنبه راهنما دارد؛ شرایط واقعی بانک را بررسی کنید.";

function calc(inputs) {
  const P = Number(inputs.principal);
  const rate = Number(inputs.annual_rate);
  const n = Number(inputs.months);
  if (!Number.isFinite(P) || !Number.isFinite(rate) || !Number.isFinite(n)) {
    throw new Error("مقادیر باید عدد باشند");
  }
  if (P <= 0) throw new Error("اصل وام باید مثبت باشد");
  if (rate < 0) throw new Error("نرخ سود نمی‌تواند منفی باشد");
  if (n <= 0 || !Number.isInteger(n)) throw new Error("مدت باید عدد صحیح مثبت باشد");

  let monthly_payment;
  if (rate === 0) {
    monthly_payment = P / n;
  } else {
    const r = rate / 100 / 12;
    const factor = Math.pow(1 + r, n);
    monthly_payment = (P * r * factor) / (factor - 1);
  }
  const total_payment = monthly_payment * n;
  const total_interest = total_payment - P;
  return { monthly_payment, total_payment, total_interest, note: NOTE };
}

export default {
  id: "calculator.finance.loan",
  slug: "loan-calculator",
  title: "ماشین‌حساب قسط وام",
  description: "محاسبه قسط ماهانه، مجموع پرداخت و سود وام. فقط جنبه راهنما دارد.",
  category: "calculator/finance",
  tags: ["وام", "قسط", "سود", "بانک"],
  inputs: [
    { name: "principal", type: "number", label: "اصل وام", unit: "مبلغ", required: true },
    { name: "annual_rate", type: "number", label: "نرخ سود سالانه", unit: "٪", required: true },
    { name: "months", type: "number", label: "مدت", unit: "ماه", required: true },
  ],
  outputs: [
    { name: "monthly_payment", type: "number", label: "قسط ماهانه" },
    { name: "total_payment", type: "number", label: "مجموع پرداخت" },
    { name: "total_interest", type: "number", label: "مجموع سود" },
    { name: "note", type: "text", label: "یادداشت" },
  ],
  acceptsChain: ["number"],
  producesChain: ["number"],
  compute: calc,
  examples: [
    { inputs: { principal: 1000, annual_rate: 0, months: 10 },
      expect: calc({ principal: 1000, annual_rate: 0, months: 10 }) },
    { inputs: { principal: 1000, annual_rate: 12, months: 12 },
      expect: calc({ principal: 1000, annual_rate: 12, months: 12 }) },
    { inputs: { principal: 100000000, annual_rate: 18, months: 12 },
      expect: calc({ principal: 100000000, annual_rate: 18, months: 12 }) },
  ],
};