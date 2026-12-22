// path: static/js/tools/unit/length/cm_to_m.js
// Tool contract: see shared spec section 6.
// All processing happens in the browser. No file bytes leave this module.

export default {
  id: "unit.length.cm_to_m",
  slug: "cm-to-m",
  title: "سانتی‌متر به متر",
  description: "تبدیل طول از سانتی‌متر به متر",
  category: "unit/length",
  tags: ["طول", "سانتی‌متر", "متر", "واحد"],
  inputs: [
    {
      name: "value",
      type: "number",
      label: "مقدار به سانتی‌متر",
      unit: "cm",
      required: true,
    },
  ],
  outputs: [
    {
      name: "result",
      type: "number",
      label: "نتیجه به متر",
      unit: "m",
    },
  ],
  acceptsChain: ["number"],
  producesChain: ["number"],
  compute(inputs, options) {
    const v = Number(inputs.value);
    if (!Number.isFinite(v)) {
      throw new Error("مقدار ورودی باید عدد باشد");
    }
    return { result: v / 100 };
  },
  examples: [
    { inputs: { value: 100 }, expect: { result: 1 } },
    { inputs: { value: 250 }, expect: { result: 2.5 } },
  ],
};