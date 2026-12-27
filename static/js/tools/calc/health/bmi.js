// path: static/js/tools/calc/health/bmi.js
// BMI calculator. Metric and imperial. All math local.

const NOTE = "فقط جنبه راهنما دارد؛ برای ارزیابی دقیق با پزشک مشورت کنید.";

function calc(inputs) {
  const w = Number(inputs.weight);
  const h = Number(inputs.height);
  const sys = inputs.unit_system;
  if (!Number.isFinite(w) || !Number.isFinite(h)) {
    throw new Error("مقادیر باید عدد باشند");
  }
  if (w <= 0 || h <= 0) throw new Error("وزن و قد باید مثبت باشند");

  let kg, m;
  if (sys === "metric") {
    kg = w;
    m = h / 100;
  } else if (sys === "imperial") {
    kg = w * 0.45359237;
    m = h * 0.0254;
  } else {
    throw new Error("واحد نامعتبر");
  }
  const bmi = kg / (m * m);
  let category;
  if (bmi < 18.5) category = "کم‌وزن";
  else if (bmi < 25) category = "طبیعی";
  else if (bmi < 30) category = "اضافه‌وزن";
  else category = "چاق";
  return { bmi, category, note: NOTE };
}

export default {
  id: "calculator.health.bmi",
  slug: "bmi-calculator",
  title: "شاخص توده بدنی (BMI)",
  description: "محاسبه BMI با واحد متریک یا امپریال. فقط جنبه راهنما دارد.",
  category: "calculator/health",
  tags: ["BMI", "سلامت", "وزن", "قد"],
  inputs: [
    {
      name: "unit_system", type: "select", label: "سیستم واحد", required: true,
      options: [
        { value: "metric", label: "متریک (kg, cm)" },
        { value: "imperial", label: "امپریال (lb, in)" },
      ],
    },
    { name: "weight", type: "number", label: "وزن", required: true },
    { name: "height", type: "number", label: "قد", required: true },
  ],
  outputs: [
    { name: "bmi", type: "number", label: "شاخص تودهٔ بدنی" },
    { name: "category", type: "text", label: "دسته" },
    { name: "note", type: "text", label: "یادداشت" },
  ],
  acceptsChain: ["number"],
  producesChain: ["number"],
  compute: calc,
  examples: [
    { inputs: { unit_system: "metric", weight: 70, height: 175 },
      expect: calc({ unit_system: "metric", weight: 70, height: 175 }) },
    { inputs: { unit_system: "imperial", weight: 150, height: 70 },
      expect: calc({ unit_system: "imperial", weight: 150, height: 70 }) },
  ],
};