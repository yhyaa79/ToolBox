// path: static/js/tools/text/format/sql_format.js
function calc(inputs) {
  const text = String(inputs.text ?? "").trim();
  if (!text) throw new Error("SQL ورودی را وارد کنید");
  const kw = /\b(SELECT|FROM|WHERE|INNER|LEFT|RIGHT|OUTER|JOIN|ON|GROUP BY|ORDER BY|HAVING|LIMIT|UNION|INSERT|UPDATE|DELETE|SET|VALUES)\b/gi;
  const result = text
    .replace(/\s+/g, " ")
    .replace(kw, (m) => "\n" + m.toUpperCase())
    .replace(/\n\s+/g, "\n")
    .trim();
  return { result };
}

export default {
  id: "text_tools.format.sql_format",
  slug: "sql-format",
  title: "فرمت SQL",
  description: "قالب‌بندی ساده SQL با خطوط جدید",
  category: "text_tools/format",
  tags: ["sql", "فرمت", "query"],
  inputs: [{ name: "text", type: "textarea", label: "SQL ورودی", required: true }],
  outputs: [{ name: "result", type: "text", label: "پرس‌وجوی قالب‌بندی‌شده" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { text: "SELECT a, b FROM t WHERE x=1" },
      expect: calc({ text: "SELECT a, b FROM t WHERE x=1" }) },
  ],
};