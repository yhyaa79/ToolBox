// path: static/js/tools/calc/crypto/mining_profit.js
// Mining profit estimate. All math local. No API calls.

const NOTE = "فقط جنبه راهنما دارد. بدون اتصال به سرویس بیرونی؛ سختی شبکه و قیمت لحظه‌ای را خودتان وارد کنید.";

function calc(inputs) {
  const hr = Number(inputs.hash_rate_ths);
  const nhr = Number(inputs.network_hashrate_ths);
  const reward = Number(inputs.block_reward);
  const bpd = Number(inputs.blocks_per_day);
  const price = Number(inputs.coin_price);
  const power = Number(inputs.power_watts);
  const elec = Number(inputs.electricity_cost_per_kwh);
  const fee = Number(inputs.pool_fee_percent) || 0;

  const vals = [hr, nhr, reward, bpd, price, power, elec];
  if (vals.some((v) => !Number.isFinite(v))) throw new Error("همه مقادیر باید عدد باشند");
  if (hr <= 0 || nhr <= 0) throw new Error("هش‌ریت باید مثبت باشد");
  if (reward < 0 || bpd < 0) throw new Error("پاداش و بلوک نامعتبر");
  if (fee < 0 || fee > 100) throw new Error("کارمزد استخر باید بین ۰ تا ۱۰۰ باشد");

  const daily_coins = (hr / nhr) * reward * bpd * (1 - fee / 100);
  const daily_revenue = daily_coins * price;
  const daily_cost = (power / 1000) * 24 * elec;
  const daily_profit = daily_revenue - daily_cost;
  const monthly_profit = daily_profit * 30;
  return { daily_coins, daily_revenue, daily_cost, daily_profit, monthly_profit, note: NOTE };
}

export default {
  id: "calculator.crypto.mining_profit",
  slug: "mining-profit-calculator",
  title: "سود تقریبی ماینینگ",
  description: "سود تقریبی ماینینگ بر اساس هش‌ریت، مصرف برق و پاداش. بدون API. فقط جنبه راهنما دارد.",
  category: "calculator/crypto",
  tags: ["ماینینگ", "هش‌ریت", "برق", "کریپتو"],
  inputs: [
    { name: "hash_rate_ths", type: "number", label: "هش‌ریت شما", unit: "TH/s", required: true },
    { name: "network_hashrate_ths", type: "number", label: "هش‌ریت شبکه", unit: "TH/s", required: true },
    { name: "block_reward", type: "number", label: "پاداش هر بلوک", required: true },
    { name: "blocks_per_day", type: "number", label: "بلوک در روز", required: true },
    { name: "coin_price", type: "number", label: "قیمت ارز", required: true },
    { name: "power_watts", type: "number", label: "مصرف برق", unit: "W", required: true },
    { name: "electricity_cost_per_kwh", type: "number", label: "قیمت هر کیلووات‌ساعت", required: true },
    { name: "pool_fee_percent", type: "number", label: "کارمزد استخر", unit: "٪", required: false },
  ],
  outputs: [
    { name: "daily_profit", type: "number", label: "سود روزانه" },
    { name: "monthly_profit", type: "number", label: "سود ماهانه" },
    { name: "daily_coins", type: "number", label: "ارز استخراجی روزانه" },
    { name: "daily_revenue", type: "number", label: "درآمد روزانه" },
    { name: "daily_cost", type: "number", label: "هزینه برق روزانه" },
    { name: "note", type: "text", label: "یادداشت" },
  ],
  acceptsChain: ["number"],
  producesChain: ["number"],
  compute: calc,
  examples: [
    { inputs: { hash_rate_ths: 100, network_hashrate_ths: 500000,
                block_reward: 6.25, blocks_per_day: 144, coin_price: 50000,
                power_watts: 3000, electricity_cost_per_kwh: 0.05,
                pool_fee_percent: 2 },
      expect: calc({ hash_rate_ths: 100, network_hashrate_ths: 500000,
                     block_reward: 6.25, blocks_per_day: 144, coin_price: 50000,
                     power_watts: 3000, electricity_cost_per_kwh: 0.05,
                     pool_fee_percent: 2 }) },
    { inputs: { hash_rate_ths: 50, network_hashrate_ths: 250000,
                block_reward: 3.125, blocks_per_day: 144, coin_price: 30000,
                power_watts: 1500, electricity_cost_per_kwh: 0.1,
                pool_fee_percent: 1 },
      expect: calc({ hash_rate_ths: 50, network_hashrate_ths: 250000,
                     block_reward: 3.125, blocks_per_day: 144, coin_price: 30000,
                     power_watts: 1500, electricity_cost_per_kwh: 0.1,
                     pool_fee_percent: 1 }) },
  ],
};