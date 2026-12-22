// path: static/js/tools/unit/length/m_to_cm.js
// Tool contract: see shared spec section 6.
// All processing happens in the browser. No file bytes leave this module.

export default {
  id: "unit.length.m_to_cm",
  slug: "m-to-cm",
  title: "متر به سانتی‌متر",
  description: "تبدیل طول از متر به سانتی‌متر",
  category: "unit/length",
  tags: ["طول", "متر", "سانتی‌متر", "واحد"],
  inputs: [
    {
      name: "value",
      type: "number",
      label: "مقدار به متر",
      unit: "m",
      required: true,
    },
  ],
  outputs: [
    {
      name: "result",
      type: "number",
      label: "نتیجه به سانتی‌متر",
      unit: "cm",
    },
  ],
  acceptsChain: ["number"],
  producesChain: ["number"],
  compute(inputs, options) {
    const v = Number(inputs.value);
    if (!Number.isFinite(v)) {
      throw new Error("مقدار ورودی باید عدد باشد");
    }
    return { result: v * 100 };
  },
  examples: [
    { inputs: { value: 1 }, expect: { result: 100 } },
    { inputs: { value: 2.5 }, expect: { result: 250 } },
  ],
};