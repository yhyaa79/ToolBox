// path: static/js/tools/calc/finance/roi.js
// Return on investment calculator. All math local.

const NOTE = "فقط جنبه راهنما دارد؛ مالیات و هزینه‌های دیگر را لحاظ کنید.";

function calc(inputs) {
  const inv = Number(inputs.initial_investment);
  const fin = Number(inputs.final_value);
  const yearsRaw = inputs.years;
  if (!Number.isFinite(inv) || !Number.isFinite(fin)) {
    throw new Error("مقادیر باید عدد باشند");
  }
  if (inv <= 0) throw new Error("سرمایه اولیه باید مثبت باشد");
  if (fin < 0) throw new Error("ارزش نهایی نمی‌تواند منفی باشد");

  const profit = fin - inv;
  const roi_percent = (profit / inv) * 100;
  let annualized_roi_percent = 0;
  if (yearsRaw !== undefined && yearsRaw !== null && yearsRaw !== "") {
    const years = Number(yearsRaw);
    if (!Number.isFinite(years) || years <= 0) {
      throw new Error("مدت باید عدد مثبت باشد");
    }
    annualized_roi_percent = (Math.pow(fin / inv, 1 / years) - 1) * 100;
  }
  return { roi_percent, profit, annualized_roi_percent, note: NOTE };
}

export default {
  id: "calculator.finance.roi",
  slug: "roi-calculator",
  title: "بازده سرمایه‌گذاری (ROI)",
  description: "محاسبه درصد بازده سرمایه‌گذاری. فقط جنبه راهنما دارد.",
  category: "calculator/finance",
  tags: ["ROI", "بازده", "سرمایه‌گذاری"],
  inputs: [
    { name: "initial_investment", type: "number", label: "سرمایه اولیه", required: true },
    { name: "final_value", type: "number", label: "ارزش نهایی", required: true },
    { name: "years", type: "number", label: "مدت (اختیاری، برای بازده سالانه)", required: false },
  ],
  outputs: [
    { name: "roi_percent", type: "number", label: "بازده کل", unit: "٪" },
    { name: "profit", type: "number", label: "سود" },
    { name: "annualized_roi_percent", type: "number", label: "بازده سالانه", unit: "٪" },
    { name: "note", type: "text", label: "یادداشت" },
  ],
  acceptsChain: ["number"],
  producesChain: ["number"],
  compute: calc,
  examples: [
    { inputs: { initial_investment: 1000, final_value: 1500, years: 5 },
      expect: calc({ initial_investment: 1000, final_value: 1500, years: 5 }) },
    { inputs: { initial_investment: 1000, final_value: 1200, years: "" },
      expect: calc({ initial_investment: 1000, final_value: 1200, years: "" }) },
  ],
};