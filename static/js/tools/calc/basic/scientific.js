// path: static/js/tools/calc/basic/scientific.js
// Scientific calculator with safe parser (no eval).

function tokenize(s) {
  const tokens = [];
  let i = 0;
  const isDigit = (c) => /[0-9]/.test(c);
  const isAlpha = (c) => /[a-zA-Z_]/.test(c);
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (isDigit(c) || c === ".") {
      let j = i;
      while (j < s.length && (isDigit(s[j]) || s[j] === ".")) j++;
      if (j < s.length && (s[j] === "e" || s[j] === "E")) {
        let k = j + 1;
        if (k < s.length && (s[k] === "+" || s[k] === "-")) k++;
        if (k < s.length && isDigit(s[k])) {
          j = k;
          while (j < s.length && isDigit(s[j])) j++;
        }
      }
      tokens.push({ t: "num", v: parseFloat(s.slice(i, j)) });
      i = j;
      continue;
    }
    if (isAlpha(c)) {
      let j = i;
      while (j < s.length && (isAlpha(s[j]) || isDigit(s[j]))) j++;
      tokens.push({ t: "id", v: s.slice(i, j) });
      i = j;
      continue;
    }
    if ("+-*/^()".includes(c)) {
      tokens.push({ t: "op", v: c });
      i++;
      continue;
    }
    throw new Error(`کاراکتر نامعتبر: ${c}`);
  }
  return tokens;
}

function callFn(name, x) {
  const map = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan,
    asin: Math.asin, acos: Math.acos, atan: Math.atan,
    sqrt: Math.sqrt, abs: Math.abs,
    log: Math.log10, log10: Math.log10, ln: Math.log,
    exp: Math.exp,
  };
  if (!(name in map)) throw new Error(`تابع ناشناخته: ${name}`);
  const r = map[name](x);
  if (!Number.isFinite(r)) throw new Error(`نتیجه نامعتبر در ${name}`);
  return r;
}

function parse(tokens) {
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];
  const expr = () => {
    let left = term();
    while (peek()?.v === "+" || peek()?.v === "-") {
      const op = next().v;
      const right = term();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  };
  const term = () => {
    let left = unary();
    while (peek()?.v === "*" || peek()?.v === "/") {
      const op = next().v;
      const right = unary();
      if (op === "/" && right === 0) throw new Error("تقسیم بر صفر");
      left = op === "*" ? left * right : left / right;
    }
    return left;
  };
  const unary = () => {
    if (peek()?.v === "-") { next(); return -unary(); }
    if (peek()?.v === "+") { next(); return unary(); }
    return power();
  };
  const power = () => {
    const base = primary();
    if (peek()?.v === "^") { next(); return Math.pow(base, unary()); }
    return base;
  };
  const primary = () => {
    const t = next();
    if (!t) throw new Error("ورودی ناقص");
    if (t.t === "num") return t.v;
    if (t.t === "id") {
      if (peek()?.v === "(") {
        next();
        const a = expr();
        if (peek()?.v !== ")") throw new Error("پرانتز بسته نشد");
        next();
        return callFn(t.v.toLowerCase(), a);
      }
      const fn = t.v.toLowerCase();
      if (fn === "pi") return Math.PI;
      if (fn === "e") return Math.E;
      throw new Error(`ثابت ناشناخته: ${t.v}`);
    }
    if (t.v === "(") {
      const v = expr();
      if (peek()?.v !== ")") throw new Error("پرانتز بسته نشد");
      next();
      return v;
    }
    throw new Error(`ورودی نامعتبر: ${t.v}`);
  };
  const r = expr();
  if (pos < tokens.length) throw new Error("ورودی اضافی");
  return r;
}

function calc(inputs) {
  const expression = String(inputs.expression || "").trim()
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 1632))
    .replaceAll("٫", ".").replaceAll("×", "*").replaceAll("÷", "/").replaceAll("−", "-");
  if (!expression) throw new Error("عبارت را وارد کنید");
  const result = parse(tokenize(expression));
  if (!Number.isFinite(result)) throw new Error("نتیجه نامعتبر");
  return { result };
}

export default {
  id: "calculator.basic.scientific",
  slug: "scientific-calculator",
  title: "ماشین‌حساب علمی",
  description: "جمع، ضرب، توان (^)، ریشه (sqrt)، مثلثات (sin/cos/tan)، لگاریتم (log/ln)، ثابت‌ها (pi/e)",
  category: "calculator/basic",
  tags: ["ماشین‌حساب", "علمی", "ریاضی", "مثلثات"],
  inputs: [
    { name: "expression", type: "textarea", label: "عبارت ریاضی", required: true },
  ],
  outputs: [
    { name: "result", type: "number", label: "نتیجه" },
  ],
  acceptsChain: ["text", "number"],
  producesChain: ["number"],
  compute: calc,
  examples: [
    { inputs: { expression: "2+3*4" }, expect: calc({ expression: "2+3*4" }) },
    { inputs: { expression: "sqrt(16)" }, expect: calc({ expression: "sqrt(16)" }) },
    { inputs: { expression: "2^10" }, expect: calc({ expression: "2^10" }) },
  ],
};
