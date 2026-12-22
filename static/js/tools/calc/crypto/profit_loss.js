// path: static/js/tools/calc/crypto/profit_loss.js
// Profit/loss calculator. All math local.

const NOTE = "فقط جنبه راهنما دارد.";

function calc(inputs) {
  const buy = Number(inputs.buy_price);
  const sell = Number(inputs.sell_price);
  const amt = Number(inputs.amount);
  const buyFee = Number(inputs.buy_fee_percent) || 0;
  const sellFee = Number(inputs.sell_fee_percent) || 0;
  if (!Number.isFinite(buy) || !Number.isFinite(sell) || !Number.isFinite(amt)) {
    throw new Error("مقادیر باید عدد باشند");
  }
  if (buy <= 0 || sell <= 0 || amt <= 0) throw new Error("قیمت و مقدار باید مثبت باشند");
  if (buyFee < 0 || sellFee < 0) throw new Error("کارمزد نمی‌تواند منفی باشد");

  const buyTotal = buy * amt * (1 + buyFee / 100);
  const sellTotal = sell * amt * (1 - sellFee / 100);
  const net_profit = sellTotal - buyTotal;
  const profit_percent = (net_profit / buyTotal) * 100;
  const total_fees = buy * amt * (buyFee / 100) + sell * amt * (sellFee / 100);
  const gross_profit = (sell - buy) * amt;
  return { gross_profit, total_fees, net_profit, profit_percent, note: NOTE };
}

export default {
  id: "calculator.crypto.profit_loss",
  slug: "profit-loss-calculator",
  title: "سود و ضرر معامله",
  description: "محاسبه سود/ضرر با قیمت خرید و فروش و کارمزد. فقط جنبه راهنما دارد.",
  category: "calculator/crypto",
  tags: ["سود", "ضرر", "معامله", "کریپتو"],
  inputs: [
    { name: "buy_price", type: "number", label: "قیمت خرید", required: true },
    { name: "sell_price", type: "number", label: "قیمت فروش", required: true },
    { name: "amount", type: "number", label: "مقدار", required: true },
    { name: "buy_fee_percent", type: "number", label: "کارمزد خرید", unit: "٪", required: false },
    { name: "sell_fee_percent", type: "number", label: "کارمزد فروش", unit: "٪", required: false },
  ],
  outputs: [
    { name: "net_profit", type: "number", label: "سود خالص" },
    { name: "profit_percent", type: "number", label: "بازده", unit: "٪" },
    { name: "gross_profit", type: "number", label: "سود ناخالص" },
    { name: "total_fees", type: "number", label: "مجموع کارمزد" },
    { name: "note", type: "text", label: "یادداشت" },
  ],
  acceptsChain: ["number"],
  producesChain: ["number"],
  compute: calc,
  examples: [
    { inputs: { buy_price: 100, sell_price: 150, amount: 10,
                buy_fee_percent: 0.1, sell_fee_percent: 0.1 },
      expect: calc({ buy_price: 100, sell_price: 150, amount: 10,
                     buy_fee_percent: 0.1, sell_fee_percent: 0.1 }) },
    { inputs: { buy_price: 200, sell_price: 180, amount: 5,
                buy_fee_percent: 0, sell_fee_percent: 0 },
      expect: calc({ buy_price: 200, sell_price: 180, amount: 5,
                     buy_fee_percent: 0, sell_fee_percent: 0 }) },
  ],
};