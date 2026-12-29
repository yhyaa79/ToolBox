// path: static/js/tools/calc/crypto/dca.js
// Dollar-cost averaging calculator. All math local.

const NOTE = "فقط جنبه راهنما دارد.";

function calc(inputs) {
  const raw = String(inputs.buys || "").trim()
    .replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632))
    .replaceAll("٫", ".").replaceAll("٬", "");
  if (!raw) throw new Error("خریدها را وارد کنید");
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) throw new Error("حداقل یک خرید لازم است");
  let totalCost = 0, totalUnits = 0;
  for (const line of lines) {
    const parts = line.split(/[,،\s]+/).map(Number);
    if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) {
      throw new Error(`خط نامعتبر: «${line}» — قالب: قیمت مقدار`);
    }
    const [price, amount] = parts;
    if (price <= 0) throw new Error("قیمت باید مثبت باشد");
    if (amount <= 0) throw new Error("مقدار باید مثبت باشد");
    totalCost += price * amount;
    totalUnits += amount;
  }
  if (!Number.isFinite(totalCost) || !Number.isFinite(totalUnits)) throw new Error("مقادیر خارج از محدودهٔ محاسبه هستند");
  if (totalUnits <= 0) throw new Error("مجموع واحد باید مثبت باشد");
  return {
    total_invested: totalCost,
    total_units: totalUnits,
    average_cost: totalCost / totalUnits,
    note: NOTE,
  };
}

export default {
  id: "calculator.crypto.dca",
  slug: "dca-calculator",
  title: "میانگین هزینه خرید (DCA)",
  description: "محاسبه میانگین قیمت خرید با افزودن قیمت و مقدار هر خرید. فقط جنبه راهنما دارد.",
  category: "calculator/crypto",
  tags: ["DCA", "میانگین", "خرید پله‌ای", "کریپتو"],
  inputs: [
    {
      name: "buys", type: "textarea",
      label: "خریدها", required: true,
    },
  ],
  outputs: [
    { name: "average_cost", type: "number", label: "میانگین قیمت خرید" },
    { name: "total_invested", type: "number", label: "مجموع سرمایه" },
    { name: "total_units", type: "number", label: "مجموع واحد" },
    { name: "note", type: "text", label: "یادداشت" },
  ],
  acceptsChain: [],
  producesChain: ["number"],
  compute: calc,
  examples: [
    { inputs: { buys: "100 10\n200 5" },
      expect: calc({ buys: "100 10\n200 5" }) },
    { inputs: { buys: "50, 20\n100, 10\n200, 5" },
      expect: calc({ buys: "50, 20\n100, 10\n200, 5" }) },
  ],
};