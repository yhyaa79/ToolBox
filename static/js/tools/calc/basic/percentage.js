// path: static/js/tools/calc/basic/percentage.js
// Percentage calculator. All math local.

function calc(inputs) {
  const mode = inputs.mode;
  const x = Number(inputs.x);
  const y = Number(inputs.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new Error("مقادیر باید عدد باشند");
  }
  let result, explanation;
  switch (mode) {
    case "percent_of":
      result = (x / 100) * y;
      explanation = `${x}% از ${y} = ${result}`;
      break;
    case "is_what_percent":
      if (y === 0) throw new Error("مقسوم‌علیه نمی‌تواند صفر باشد");
      result = (x / y) * 100;
      explanation = `${x} برابر ${result}% از ${y} است`;
      break;
    case "increase":
      result = x * (1 + y / 100);
      explanation = `${x} با ${y}% افزایش = ${result}`;
      break;
    case "decrease":
      result = x * (1 - y / 100);
      explanation = `${x} با ${y}% کاهش = ${result}`;
      break;
    default:
      throw new Error("حالت نامعتبر");
  }
  if (!Number.isFinite(result)) throw new Error("نتیجه نامعتبر");
  return { result, explanation };
}

export default {
  id: "calculator.basic.percentage",
  slug: "percentage-calculator",
  title: "ماشین‌حساب درصد",
  description: "درصد یک عدد را حساب کنید یا مقدار آن را به درصد تغییر دهید.",
  category: "calculator/basic",
  tags: ["درصد", "درصدگیری", "افزایش", "کاهش"],
  inputs: [
    {
      name: "mode", type: "select", fullRow: true, label: "نوع محاسبه", required: true,
      options: [
        { value: "percent_of", label: "درصدی از یک عدد" },
        { value: "is_what_percent", label: "یک عدد چند درصد از کل است؟" },
        { value: "increase", label: "افزایش درصدی" },
        { value: "decrease", label: "کاهش درصدی" },
      ],
    },
    { name: "x", type: "number", label: "درصد", required: true,
      labelsByMode: { percent_of: "درصد", is_what_percent: "بخش", increase: "عدد اولیه", decrease: "عدد اولیه" } },
    { name: "y", type: "number", label: "عدد", required: true,
      labelsByMode: { percent_of: "عدد", is_what_percent: "کل", increase: "درصد افزایش", decrease: "درصد کاهش" } },
  ],
  outputs: [
    { name: "result", type: "number", label: "نتیجه" },
    { name: "explanation", type: "text", label: "توضیح" },
  ],
  acceptsChain: ["number"],
  producesChain: ["number", "text"],
  compute: calc,
  examples: [
    { inputs: { mode: "percent_of", x: 20, y: 500 },
      expect: calc({ mode: "percent_of", x: 20, y: 500 }) },
    { inputs: { mode: "is_what_percent", x: 25, y: 200 },
      expect: calc({ mode: "is_what_percent", x: 25, y: 200 }) },
    { inputs: { mode: "increase", x: 100, y: 10 },
      expect: calc({ mode: "increase", x: 100, y: 10 }) },
  ],
};
