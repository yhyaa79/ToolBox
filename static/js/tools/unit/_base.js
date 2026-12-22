// path: static/js/tools/unit/_base.js
// Shared tool builder for unit_converter pairs.
// All conversion math happens here, in the browser. No server calls.

import { CATEGORIES } from "./_factors.js";

/**
 * Format a number for display. At most 6 significant digits, trailing zeros
 * stripped, Persian digits via Intl.NumberFormat('fa-IR').
 */
export function formatNumber(v) {
  if (!Number.isFinite(v)) return String(v);
  if (v === 0) return "۰";
  const abs = Math.abs(v);
  const sig = 6;
  const magnitude = Math.floor(Math.log10(abs));
  const decimals = Math.max(0, sig - magnitude - 1);
  const rounded = Number(v.toFixed(decimals));
  try {
    return new Intl.NumberFormat("fa-IR", {
      maximumFractionDigits: 10,
      useGrouping: false,
    }).format(rounded);
  } catch {
    return String(rounded);
  }
}

/**
 * Core conversion: from -> base -> to.
 * Used by both makePair and the all_in_category utility.
 */
export function convert(category, from, to, value) {
  const cat = CATEGORIES[category];
  if (!cat) throw new Error(`دسته نامعتبر: ${category}`);
  const fromUnit = cat.units[from];
  const toUnit = cat.units[to];
  if (!fromUnit) throw new Error(`واحد مبدأ نامعتبر: ${from}`);
  if (!toUnit) throw new Error(`واحد مقصد نامعتبر: ${to}`);
  let base;
  if (cat.linear) {
    base = value * fromUnit.factor;
    return base / toUnit.factor;
  }
  base = fromUnit.toBase(value);
  return toUnit.fromBase(base);
}

/**
 * Build a Tool Contract-compliant object for a single unit pair.
 */
export function makePair({ from, to, category }) {
  const cat = CATEGORIES[category];
  if (!cat) throw new Error(`دسته نامعتبر: ${category}`);
  const fromUnit = cat.units[from];
  const toUnit = cat.units[to];
  if (!fromUnit) throw new Error(`واحد مبدأ نامعتبر: ${from}`);
  if (!toUnit) throw new Error(`واحد مقصد نامعتبر: ${to}`);

  const convertFn = (v) => convert(category, from, to, v);

  // Examples: for temperature use meaningful points (0C=32F, etc);
  // for other categories use generic small values.
  let examples;
  if (category === "temperature") {
    const pairKey = `${from}_to_${to}`;
    const TABLE = {
      c_to_f: [
        { inputs: { value: 0 }, expect: { result: 32 } },
        { inputs: { value: 100 }, expect: { result: 212 } },
      ],
      f_to_c: [
        { inputs: { value: 32 }, expect: { result: 0 } },
        { inputs: { value: 212 }, expect: { result: 100 } },
      ],
      c_to_k: [
        { inputs: { value: 0 }, expect: { result: 273.15 } },
        { inputs: { value: 100 }, expect: { result: 373.15 } },
      ],
      k_to_c: [
        { inputs: { value: 273.15 }, expect: { result: 0 } },
        { inputs: { value: 373.15 }, expect: { result: 100 } },
      ],
      f_to_k: [
        { inputs: { value: 32 }, expect: { result: 273.15 } },
        { inputs: { value: 212 }, expect: { result: 373.15 } },
      ],
      k_to_f: [
        { inputs: { value: 273.15 }, expect: { result: 32 } },
        { inputs: { value: 373.15 }, expect: { result: 212 } },
      ],
    };
    examples = TABLE[pairKey];
  }
  if (!examples) {
    examples = [
      { inputs: { value: 1 }, expect: { result: convertFn(1) } },
      { inputs: { value: 10 }, expect: { result: convertFn(10) } },
    ];
  }

  const slugCat = category.replace(/_/g, "-");
  const slugFrom = from.replace(/_/g, "-");
  const slugTo = to.replace(/_/g, "-");
  const slug = `${slugCat}-${slugFrom}-to-${slugTo}`;

  return {
    id: `unit_converter.${category}.${from}_to_${to}`,
    slug,
    title: `${fromUnit.label} به ${toUnit.label}`,
    description: `تبدیل ${fromUnit.label} (${fromUnit.symbol}) به ${toUnit.label} (${toUnit.symbol})`,
    category: `unit_converter/${category}`,
    tags: [cat.label, fromUnit.label, toUnit.label, "تبدیل واحد", fromUnit.symbol, toUnit.symbol],
    inputs: [
      {
        name: "value",
        type: "number",
        label: `${fromUnit.label} (${fromUnit.symbol})`,
        required: true,
      },
    ],
    outputs: [
      {
        name: "result",
        type: "number",
        label: `نتیجه (${toUnit.symbol})`,
      },
    ],
    acceptsChain: ["number"],
    producesChain: ["number"],
    compute(inputs, options) {
      const v = Number(inputs.value);
      if (!Number.isFinite(v)) {
        throw new Error("مقدار ورودی باید عدد باشد");
      }
      return { result: convertFn(v) };
    },
    examples,
  };
}