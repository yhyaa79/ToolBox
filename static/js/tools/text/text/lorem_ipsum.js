// path: static/js/tools/text/text/lorem_ipsum.js
const FA_WORDS = ["لورم", "ایپسوم", "متن", "نمونه", "ساختگی", "برای", "آزمایش", "طراحی", "گرافیک", "چاپ", "صنعت", "چاپخانه", "استفاده", "می‌شود"];
const EN_WORDS = ["lorem", "ipsum", "dolor", "sit", "amet", "consectetur", "adipiscing", "elit", "sed", "do", "eiusmod", "tempor"];

function calc(inputs) {
  const n = Number(inputs.paragraphs);
  if (!Number.isInteger(n) || n < 1 || n > 50) throw new Error("تعداد پاراگراف باید بین ۱ تا ۵۰ باشد");
  const lang = inputs.lang || "fa";
  const words = lang === "fa" ? FA_WORDS : EN_WORDS;
  const out = [];
  for (let p = 0; p < n; p++) {
    const sentences = [];
    const sentenceCount = 3 + (p % 3);
    for (let s = 0; s < sentenceCount; s++) {
      const len = 6 + ((s + p) % 6);
      const ws = [];
      for (let i = 0; i < len; i++) {
        ws.push(words[Math.floor(Math.random() * words.length)]);
      }
      let sentence = ws.join(" ");
      sentence = sentence[0].toUpperCase() + sentence.slice(1) + ".";
      sentences.push(sentence);
    }
    out.push(sentences.join(" "));
  }
  return { result: out.join("\n\n") };
}

export default {
  id: "text_tools.text.lorem_ipsum",
  slug: "lorem-ipsum",
  title: "متن نمونه Lorem",
  description: "تولید متن نمونه فارسی یا لاتین",
  category: "text_tools/text",
  tags: ["lorem", "نمونه", "متن"],
  inputs: [
    { name: "paragraphs", type: "number", label: "تعداد پاراگراف (۱ تا ۵۰)", required: true },
    {
      name: "lang", type: "select", label: "زبان", required: true,
      options: [
        { value: "fa", label: "فارسی" },
        { value: "en", label: "English" },
      ],
    },
  ],
  outputs: [{ name: "result", type: "text", label: "متن" }],
  acceptsChain: ["number"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { paragraphs: 1, lang: "en" }, expect: calc({ paragraphs: 1, lang: "en" }) },
    { inputs: { paragraphs: 2, lang: "fa" }, expect: calc({ paragraphs: 2, lang: "fa" }) },
  ],
};