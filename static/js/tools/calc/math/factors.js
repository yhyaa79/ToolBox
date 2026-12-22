// path: static/js/tools/calc/math/factors.js
// Factor listing. All math local.

function calc(inputs) {
  const n = Number(inputs.n);
  if (!Number.isInteger(n) || n < 1) throw new Error("عدد باید صحیح مثبت باشد");
  if (n > 1e9) throw new Error("عدد خیلی بزرگ است (حداکثر ۱ میلیارد)");
  const facs = [];
  let sum = 0;
  for (let i = 1; i <= Math.sqrt(n); i++) {
    if (n % i === 0) {
      facs.push(i);
      sum += i;
      if (i !== n / i) {
        facs.push(n / i);
        sum += n / i;
      }
    }
  }
  facs.sort((a, b) => a - b);
  const is_prime = facs.length === 2 ? "بله" : "خیر";
  return {
    factors: facs.join("، "),
    sum,
    count: facs.length,
    is_prime,
  };
}

export default {
  id: "calculator.math.factors",
  slug: "factors-calculator",
  title: "عوامل عدد",
  description: "فهرست عوامل، مجموع عوامل و تشخیص عدد اول",
  category: "calculator/math",
  tags: ["عوامل", "تجزیه", "عدد اول"],
  inputs: [
    { name: "n", type: "number", label: "عدد صحیح مثبت", required: true },
  ],
  outputs: [
    { name: "factors", type: "text", label: "عوامل" },
    { name: "count", type: "number", label: "تعداد عوامل" },
    { name: "sum", type: "number", label: "مجموع عوامل" },
    { name: "is_prime", type: "text", label: "عدد اول؟" },
  ],
  acceptsChain: ["number"],
  producesChain: ["number", "text"],
  compute: calc,
  examples: [
    { inputs: { n: 12 }, expect: calc({ n: 12 }) },
    { inputs: { n: 7 }, expect: calc({ n: 7 }) },
    { inputs: { n: 100 }, expect: calc({ n: 100 }) },
  ],
};