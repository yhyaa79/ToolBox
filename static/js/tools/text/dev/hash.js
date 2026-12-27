// path: static/js/tools/text/dev/hash.js
import { md5 } from "../_helpers.js";

async function sha(algo, text) {
  const buf = new TextEncoder().encode(text);
  const hashBuf = await crypto.subtle.digest(algo, buf);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function calc(inputs) {
  const text = String(inputs.text ?? "");
  if (!text) throw new Error("متن را وارد کنید");
  const algo = inputs.algorithm || "sha256";
  let hash;
  if (algo === "md5") hash = md5(text);
  else if (algo === "sha1") hash = await sha("SHA-1", text);
  else if (algo === "sha256") hash = await sha("SHA-256", text);
  else throw new Error("الگوریتم نامعتبر");
  return { hash };
}

export default {
  id: "text_tools.dev.hash",
  slug: "hash-generator",
  title: "هش (MD5, SHA-1, SHA-256)",
  description: "محاسبه هش متن با الگوریتم‌های رایج — کاملاً محلی",
  category: "text_tools/dev",
  tags: ["hash", "md5", "sha"],
  inputs: [
    { name: "text", type: "textarea", label: "متن", required: true },
    {
      name: "algorithm", type: "select", label: "الگوریتم", required: true,
      options: [
        { value: "md5", label: "MD5" },
        { value: "sha1", label: "SHA-1" },
        { value: "sha256", label: "SHA-256" },
      ],
    },
  ],
  outputs: [{ name: "hash", type: "text", label: "چکیدهٔ شانزده‌شانزدهی" }],
  acceptsChain: ["text"], producesChain: ["text"],
  compute: calc,
  examples: [
    { inputs: { text: "hello", algorithm: "md5" },
      expect: { hash: "5d41402abc4b2a76b9719d911017c592" } },
    { inputs: { text: "hello", algorithm: "sha256" },
      expect: { hash: "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824" } },
  ],
};