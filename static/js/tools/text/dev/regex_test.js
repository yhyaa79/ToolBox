// path: static/js/tools/text/dev/regex_test.js
import { runInWorker } from "../_worker.js";

const WORKER_BODY = `
self.onmessage = function(e) {
  var pattern = e.data.pattern;
  var flags = e.data.flags;
  var text = e.data.text;
  try {
    var eff = flags.indexOf("g") >= 0 ? flags : flags + "g";
    var re = new RegExp(pattern, eff);
    var matches = [];
    var m;
    var safety = 0;
    while ((m = re.exec(text)) !== null) {
      matches.push(m[0]);
      if (m[0] === "") re.lastIndex++;
      if (++safety > 100000) break;
    }
    self.postMessage({ result: matches });
  } catch (err) {
    self.postMessage({ error: err.message || "خطای regex" });
  }
};
`;

async function calc(inputs) {
  const pattern = String(inputs.pattern ?? "");
  const flags = String(inputs.flags ?? "");
  const text = String(inputs.text ?? "");
  if (!pattern) throw new Error("الگوی regex را وارد کنید");
  if (!/^[gimsuy]*$/.test(flags)) throw new Error("پرچم‌های نامعتبر (فقط g,i,m,s,u,y)");
  let matches;
  try {
    matches = await runInWorker(WORKER_BODY, { pattern, flags, text }, 3000);
  } catch (e) {
    throw new Error("اجرای regex ناموفق: " + (e.message || e));
  }
  return {
    match_count: matches.length,
    matches: matches.slice(0, 50).join(", ") + (matches.length > 50 ? " …" : ""),
  };
}

export default {
  id: "text_tools.dev.regex_test",
  slug: "regex-test",
  title: "تست Regex",
  description: "تست عبارت منظم با پرچم‌ها و هایلایت — با محافظت از بک‌ترکینگ",
  category: "text_tools/dev",
  tags: ["regex", "تست", "الگو"],
  inputs: [
    { name: "pattern", type: "text", label: "الگو (بدون /.../)", required: true },
    { name: "flags", type: "text", label: "پرچم‌ها (g,i,m,s,u,y)", required: false },
    { name: "text", type: "textarea", label: "متن", required: true },
  ],
  outputs: [
    { name: "match_count", type: "number", label: "تعداد تطابق" },
    { name: "matches", type: "text", label: "تطابق‌ها" },
  ],
  acceptsChain: ["text"], producesChain: ["text", "number"],
  compute: calc,
  examples: [
    { inputs: { pattern: "\\d+", flags: "", text: "abc123def456" },
      expect: { match_count: 2, matches: "123, 456" } },
    { inputs: { pattern: "[a-z]+", flags: "i", text: "Hello World" },
      expect: { match_count: 2, matches: "Hello, World" } },
  ],
};