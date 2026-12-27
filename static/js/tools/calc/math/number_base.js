// path: static/js/tools/calc/math/number_base.js
// Number base converter. All math local.

function calc(inputs) {
  const val = String(inputs.value || "").trim();
  const fromB = Number(inputs.from_base);
  const toB = Number(inputs.to_base);
  if (!val) throw new Error("مقدار را وارد کنید");
  if (![2, 8, 10, 16].includes(fromB) || ![2, 8, 10, 16].includes(toB)) {
    throw new Error("مبنا نامعتبر");
  }
  const n = parseInt(val, fromB);
  if (!Number.isFinite(n) || isNaN(n)) {
    throw new Error("مقدار با این مبنا سازگار نیست");
  }
  const result = n.toString(toB).toUpperCase();
  return { result, decimal: n };
}

export default {
  id: "calculator.math.number_base",
  slug: "number-base-converter",
  title: "تبدیل مبنا (۲، ۸، ۱۰، ۱۶)",
  description: "تبدیل اعداد بین مبناهای باینری، اکتال، اعشاری و هگزادسیمال",
  category: "calculator/math",
  tags: ["مبنا", "باینری", "هگز", "اکتال"],
  inputs: [
    { name: "value", type: "text", fullRow: true, label: "مقدار", required: true },
    {
      name: "from_base", type: "select", label: "از مبنا", required: true, swapWith: "to_base",
      options: [
        { value: "2", label: "۲ (باینری)" },
        { value: "8", label: "۸ (اکتال)" },
        { value: "10", label: "۱۰ (اعشاری)" },
        { value: "16", label: "۱۶ (هگزادسیمال)" },
      ],
    },
    {
      name: "to_base", type: "select", label: "به مبنا", required: true,
      options: [
        { value: "2", label: "۲ (باینری)" },
        { value: "8", label: "۸ (اکتال)" },
        { value: "10", label: "۱۰ (اعشاری)" },
        { value: "16", label: "۱۶ (هگزادسیمال)" },
      ],
    },
  ],
  outputs: [
    { name: "result", type: "text", label: "نتیجه" },
    { name: "decimal", type: "number", label: "معادل اعشاری" },
  ],
  acceptsChain: ["text"],
  producesChain: ["text", "number"],
  compute: calc,
  examples: [
    { inputs: { value: "255", from_base: "10", to_base: "16" },
      expect: calc({ value: "255", from_base: "10", to_base: "16" }) },
    { inputs: { value: "1010", from_base: "2", to_base: "10" },
      expect: calc({ value: "1010", from_base: "2", to_base: "10" }) },
    { inputs: { value: "FF", from_base: "16", to_base: "2" },
      expect: calc({ value: "FF", from_base: "16", to_base: "2" }) },
  ],
};
