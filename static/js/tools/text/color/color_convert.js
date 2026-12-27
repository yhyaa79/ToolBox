// path: static/js/tools/text/color/color_convert.js
function hexToRgb(hex) {
  let h = hex.replace("#", "").trim();
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error("HEX نامعتبر (مثال: #ff0000)");
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function calc(inputs) {
  const hex = String(inputs.hex ?? "").trim();
  if (!hex) throw new Error("کد HEX را وارد کنید");
  const { r, g, b } = hexToRgb(hex);
  const hsl = rgbToHsl(r, g, b);
  return {
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
    hex: "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join(""),
  };
}

export default {
  id: "text_tools.color.color_convert",
  slug: "color-convert",
  title: "تبدیل رنگ (HEX ↔ RGB ↔ HSL)",
  description: "تبدیل بین HEX، RGB و HSL",
  category: "text_tools/color",
  tags: ["رنگ", "hex", "rgb", "hsl"],
  inputs: [{ name: "hex", type: "text", label: "کد رنگ", color: true, required: true }],
  outputs: [
    { name: "hex", type: "text", label: "کد شانزده‌شانزدهی" },
    { name: "rgb", type: "text", label: "قرمز، سبز و آبی" },
    { name: "hsl", type: "text", label: "فام، اشباع و روشنایی" },
  ],
  acceptsChain: ["text"], producesChain: ["text", "number"],
  compute: calc,
  examples: [
    { inputs: { hex: "#ff0000" }, expect: calc({ hex: "#ff0000" }) },
    { inputs: { hex: "#0f8" }, expect: calc({ hex: "#0f8" }) },
  ],
};
