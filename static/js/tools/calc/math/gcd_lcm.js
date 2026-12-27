// path: static/js/tools/calc/math/gcd_lcm.js
// GCD and LCM calculator. All math local.

function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    [a, b] = [b, a % b];
  }
  return a;
}

function calc(inputs) {
  const a = Number(inputs.a);
  const b = Number(inputs.b);
  if (!Number.isInteger(a) || !Number.isInteger(b)) {
    throw new Error("اعداد باید صحیح باشند");
  }
  const g = gcd(a, b);
  const l = (a === 0 || b === 0) ? 0 : Math.abs(a * b) / g;
  return { gcd: g, lcm: l };
}

export default {
  id: "calculator.math.gcd_lcm",
  slug: "gcd-lcm-calculator",
  title: "بزرگ‌ترین مقسوم‌علیه و کوچک‌ترین مضرب",
  description: "محاسبه GCD و LCM دو عدد صحیح",
  category: "calculator/math",
  tags: ["GCD", "LCM", "مقسوم‌علیه", "مضرب"],
  inputs: [
    { name: "a", type: "number", label: "عدد اول", required: true },
    { name: "b", type: "number", label: "عدد دوم", required: true },
  ],
  outputs: [
    { name: "gcd", type: "number", label: "بزرگ‌ترین مقسوم‌علیه مشترک" },
    { name: "lcm", type: "number", label: "کوچک‌ترین مضرب مشترک" },
  ],
  acceptsChain: ["number"],
  producesChain: ["number"],
  compute: calc,
  examples: [
    { inputs: { a: 12, b: 18 }, expect: calc({ a: 12, b: 18 }) },
    { inputs: { a: 24, b: 36 }, expect: calc({ a: 24, b: 36 }) },
    { inputs: { a: 0, b: 5 }, expect: calc({ a: 0, b: 5 }) },
  ],
};