// path: static/js/tools/calc/health/calorie.js
// Daily calorie calculator using Mifflin-St Jeor. All math local.

const NOTE = "فقط جنبه راهنما دارد؛ برای برنامه‌ریزی تغذیه با متخصص مشورت کنید.";

const ACTIVITY = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

function calc(inputs) {
  const g = inputs.gender;
  const age = Number(inputs.age);
  const w = Number(inputs.weight_kg);
  const h = Number(inputs.height_cm);
  const act = inputs.activity_level;
  if (!Number.isFinite(age) || !Number.isFinite(w) || !Number.isFinite(h)) {
    throw new Error("مقادیر باید عدد باشند");
  }
  if (age < 1 || age > 120) throw new Error("سن نامعتبر");
  if (w <= 0 || h <= 0) throw new Error("وزن و قد باید مثبت باشند");

  let bmr;
  if (g === "male") bmr = 10 * w + 6.25 * h - 5 * age + 5;
  else if (g === "female") bmr = 10 * w + 6.25 * h - 5 * age - 161;
  else throw new Error("جنسیت نامعتبر");

  const f = ACTIVITY[act];
  if (!f) throw new Error("سطح فعالیت نامعتبر");
  const tdee = bmr * f;
  return { bmr, tdee, note: NOTE };
}

export default {
  id: "calculator.health.calorie",
  slug: "calorie-calculator",
  title: "کالری روزانه",
  description: "کالری تقریبی روزانه (Mifflin-St Jeor). فقط جنبه راهنما دارد.",
  category: "calculator/health",
  tags: ["کالری", "BMR", "TDEE", "تغذیه"],
  inputs: [
    {
      name: "gender", type: "select", label: "جنسیت", required: true,
      options: [
        { value: "male", label: "مرد" },
        { value: "female", label: "زن" },
      ],
    },
    { name: "age", type: "number", label: "سن", unit: "سال", required: true },
    { name: "weight_kg", type: "number", label: "وزن", unit: "kg", required: true },
    { name: "height_cm", type: "number", label: "قد", unit: "cm", required: true },
    {
      name: "activity_level", type: "select", label: "سطح فعالیت", required: true,
      options: [
        { value: "sedentary", label: "بی‌تحرک (کم)" },
        { value: "light", label: "سبک (۱-۳ روز)" },
        { value: "moderate", label: "متوسط (۳-۵ روز)" },
        { value: "active", label: "فعال (۶-۷ روز)" },
        { value: "very_active", label: "خیلی فعال" },
      ],
    },
  ],
  outputs: [
    { name: "bmr", type: "number", label: "سوخت‌وساز پایه", unit: "kcal/روز" },
    { name: "tdee", type: "number", label: "مصرف انرژی روزانه", unit: "kcal/روز" },
    { name: "note", type: "text", label: "یادداشت" },
  ],
  acceptsChain: ["number"],
  producesChain: ["number"],
  compute: calc,
  examples: [
    { inputs: { gender: "male", age: 30, weight_kg: 70, height_cm: 175,
                activity_level: "sedentary" },
      expect: calc({ gender: "male", age: 30, weight_kg: 70, height_cm: 175,
                     activity_level: "sedentary" }) },
    { inputs: { gender: "female", age: 25, weight_kg: 60, height_cm: 165,
                activity_level: "moderate" },
      expect: calc({ gender: "female", age: 25, weight_kg: 60, height_cm: 165,
                     activity_level: "moderate" }) },
  ],
};