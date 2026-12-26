export function check(valid, message = "مقدار ورودی را بررسی کنید") {
  if (!valid) throw new Error(message);
}

export const digits = value => String(value)
  .replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776))
  .replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632));

export const field = (name, label, type = "text") => ({ name, label, type, required: true });
export const area = (name, label) => field(name, label, "textarea");
export const num = (name, label, min = -1e12, max = 1e12) =>
  ({ ...field(name, label, "number"), min, max });
export const choice = (name, label, choices) => ({
  ...field(name, label, "select"),
  options: Object.entries(choices).map(([value, label]) => ({ value, label })),
});

export function group(category, categoryTitle) {
  return function tool(slug, title, description, inputs, example, calculate, tags = []) {
    const type = inputs[0].type === "number" ? "number" : "text";
    return {
      id: category.replace("/", ".") + "." + slug.replaceAll("-", "_"),
      slug, title, description, category, categoryTitle, tags, inputs,
      acceptsChain: [type],
      producesChain: ["text"],
      outputs: [{ name: "result", label: "نتیجه", type: "text" }],
      examples: [{ inputs: example, validate: out => Boolean(out.result) }],
      compute(values) {
        const data = {};
        for (const spec of inputs) {
          const value = values[spec.name] ?? spec.default;
          check(value != null && value !== "", spec.label + " را وارد کنید");
          if (spec.type === "number") {
            const raw = digits(value).trim().replace("٫", ".");
            const number = Number(raw);
            check(raw && Number.isFinite(number) && number >= spec.min && number <= spec.max,
              spec.label + " باید بین " + spec.min + " و " + spec.max + " باشد");
            data[spec.name] = number;
          } else {
            check(typeof value === "string" && value.length <= 500000, "حداکثر طول هر ورودی ۵۰۰ هزار نویسه است");
            if (spec.options) check(spec.options.some(o => o.value === value));
            data[spec.name] = value;
          }
        }
        const result = calculate(data);
        check(typeof result === "string" && result.length > 0, "نتیجه‌ای به دست نیامد");
        return { result };
      },
    };
  };
}

export function format(value, precision = 8) {
  check(Number.isFinite(value), "نتیجه خارج از محدودهٔ محاسبه است");
  return value.toLocaleString("fa-IR", { maximumFractionDigits: precision });
}

export function integer(value) {
  check(Number.isSafeInteger(value), "عدد صحیح وارد کنید");
  return value;
}
