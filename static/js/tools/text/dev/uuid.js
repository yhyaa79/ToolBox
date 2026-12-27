// path: static/js/tools/text/dev/uuid.js
function calc(inputs) {
  const count = Number(inputs.count);
  if (!Number.isInteger(count) || count < 1 || count > 100) {
    throw new Error("تعداد باید بین ۱ تا ۱۰۰ باشد");
  }
  const make = () => {
    if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
    const b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
    return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
  };
  const list = [];
  for (let i = 0; i < count; i++) list.push(make());
  return { result: list.join("\n") };
}

export default {
  id: "text_tools.dev.uuid",
  slug: "uuid-generator",
  title: "تولید UUID v4",
  description: "تولید UUID نسخه ۴ با crypto.randomUUID",
  category: "text_tools/dev",
  tags: ["uuid", "guid", "شناسه"],
  inputs: [
    { name: "count", type: "number", label: "تعداد (۱ تا ۱۰۰)", required: true },
  ],
  outputs: [{ name: "result", type: "text", label: "شناسه‌های یکتا" }],
  acceptsChain: [], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { count: 1 }, expect: calc({ count: 1 }) },
    { inputs: { count: 3 }, expect: calc({ count: 3 }) },
  ],
};