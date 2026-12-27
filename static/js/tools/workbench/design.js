import { check, choice, field, format, group, integer, num } from "./shared.js";

const tool = group("design/css", "رنگ و طراحی");
const color = (name, label) => ({ ...field(name, label), color: true });
const first = color("first", "رنگ اول");
const second = color("second", "رنگ دوم");
const pair = { first: "#2146a0", second: "#ffffff" };
const size = (name, label) => num(name, label, 1, 100000);
const width = { ...size("width", "عرض"), unit: "px", placeholder: "۱۹۲۰" };
const height = { ...size("height", "ارتفاع"), unit: "px", placeholder: "۱۰۸۰" };
const px = num("px", "اندازه (px)", 0, 100000);
const base = num("base", "اندازهٔ پایه (px)", 0.01, 1000);
const amount = num("amount", "درصد", 0, 100);

function rgb(value) {
  let hex = value.trim().replace(/^#/, "");
  check(/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex), "رنگ را به صورت HEX سه یا شش رقمی وارد کنید");
  if (hex.length === 3) hex = [...hex].map(c => c + c).join("");
  return hex.match(/../g).map(part => parseInt(part, 16));
}

function hex(rgb) {
  return "#" + rgb.map(c => Math.round(c).toString(16).padStart(2, "0")).join("");
}

function mix(a, b, ratio) {
  return hex(a.map((value, i) => value + (b[i] - value) * ratio));
}

function luminance(value) {
  const [r, g, b] = rgb(value).map(c => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}

export default [
  tool("color-contrast", "کنتراست رنگ متن", "مقایسهٔ نسبت کنتراست دو رنگ با آستانه‌های WCAG برای متن عادی و بزرگ",
    [color("first", "متن"), color("second", "پس‌زمینه")], pair, ({ first, second }) => {
      const a = luminance(first);
      const b = luminance(second);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      const level = (aa, aaa) => ratio >= aaa ? "سطح سه" : ratio >= aa ? "سطح دو" : "کمتر از سطح دو";
      return "نسبت — " + format(ratio, 4) + " به ۱\nمتن عادی — " + level(4.5, 7) + "\nمتن بزرگ — " + level(3, 4.5);
    }, ["WCAG", "contrast"]),
  tool("color-mix", "ترکیب دو رنگ", "ترکیب دو رنگ در فضای sRGB با سهم دلخواه رنگ دوم",
    [first, second, { ...amount, label: "سهم رنگ دوم (٪)" }], { ...pair, amount: 40 },
    ({ first, second, amount }) => mix(rgb(first), rgb(second), amount / 100)),
  tool("color-shades", "طیف روشن و تیرهٔ رنگ", "ساخت طیف رنگ از سیاه تا سفید با رنگ اصلی در مرکز",
    [color("value", "رنگ اصلی"), num("steps", "تعداد گام در هر سمت", 1, 20)],
    { value: "#584abc", steps: 4 }, ({ value, steps }) => {
      const base = rgb(value);
      const palette = [];
      for (let i = -integer(steps); i <= steps; i++) {
        const target = i < 0 ? [0, 0, 0] : [255, 255, 255];
        palette.push(mix(base, target, Math.abs(i) / steps));
      }
      return palette.join("\n");
    }),
  tool("css-gradient", "ساخت گرادیان CSS", "تولید پس‌زمینهٔ خطی با دو رنگ و زاویهٔ دلخواه",
    [first, second, num("angle", "زاویه (درجه)", 0, 360)], { ...pair, angle: 135 },
    ({ first, second, angle }) => "background: linear-gradient(" + angle + "deg, " + hex(rgb(first)) + ", " + hex(rgb(second)) + ");"),
  tool("css-shadow", "ساخت سایهٔ CSS", "تولید box-shadow با جابه‌جایی، محوشدگی، گستردگی و شفافیت",
    [num("x", "افقی (px)", -1000, 1000), num("y", "عمودی (px)", -1000, 1000),
      num("blur", "محوشدگی (px)", 0, 1000), num("spread", "گستردگی (px)", -1000, 1000),
      color("value", "رنگ سایه"), { ...amount, label: "درصد پوشانندگی" }],
    { x: 0, y: 4, blur: 20, spread: 0, value: "#000", amount: 20 },
    ({ x, y, blur, spread, value, amount }) => {
      const lengths = [x, y, blur, spread].map(v => v + "px").join(" ");
      return "box-shadow: " + lengths + " rgba(" + rgb(value).join(", ") + ", " + amount / 100 + ");";
    }),
  tool("px-rem", "تبدیل px و rem", "تبدیل دوطرفه با اندازهٔ فونت ریشه",
    [num("value", "اندازه", 0, 100000), base, choice("mode", "جهت تبدیل", { rem: "px به rem", px: "rem به px" })],
    { value: 24, base: 16, mode: "rem" }, ({ value, base, mode }) =>
      Number((mode === "rem" ? value / base : value * base).toPrecision(12)) + (mode === "rem" ? " برابر اندازهٔ فونت ریشه" : " پیکسل")),
  tool("px-viewport", "تبدیل پیکسل به vw و vh", "محاسبهٔ اندازهٔ نسبی بر اساس عرض و ارتفاع پنجره",
    [px, width, height], { px: 120, width: 1200, height: 800 }, ({ px, width, height }) =>
      Number((100 * px / width).toPrecision(10)) + " درصد از عرض پنجره\n" + Number((100 * px / height).toPrecision(10)) + " درصد از ارتفاع پنجره"),
  tool("aspect-ratio", "نسبت تصویر", "ساده‌سازی نسبت عرض به ارتفاع و محاسبهٔ نسبت اعشاری",
    [{ ...width, swapWith: "height" }, height], { width: 1920, height: 1080 }, ({ width, height }) => {
      const divisor = gcd(integer(width), integer(height));
      return width / divisor + ":" + height / divisor + "\nنسبت اعشاری — " + format(width / height);
    }),
  tool("scaled-dimensions", "تغییر ابعاد با حفظ نسبت", "محاسبهٔ ضلع دیگر از ابعاد اولیه و اندازهٔ جدید یک ضلع",
    [width, height, choice("axis", "ضلع جدید", { width: "عرض", height: "ارتفاع" }), size("target", "اندازهٔ جدید (پیکسل)")],
    { width: 1920, height: 1080, axis: "width", target: 800 }, ({ width, height, axis, target }) => {
      const factor = integer(target) / integer(axis === "width" ? width : height);
      const w = Math.round(integer(width) * factor);
      const h = Math.round(integer(height) * factor);
      check(w && h, "اندازهٔ ضلع دیگر کمتر از یک پیکسل می‌شود");
      return w + " × " + h + " پیکسل";
    }),
  tool("print-dimensions", "ابعاد چاپ تصویر", "محاسبهٔ اندازهٔ چاپ به سانتی‌متر و اینچ با تراکم پیکسلی دلخواه",
    [width, height, num("ppi", "پیکسل در اینچ (PPI)", 1, 10000)],
    { width: 3000, height: 2400, ppi: 300 }, ({ width, height, ppi }) => {
      const w = integer(width) / ppi;
      const h = integer(height) / ppi;
      return format(w * 2.54, 4) + " × " + format(h * 2.54, 4) + " سانتی‌متر\n" +
        format(w, 4) + " × " + format(h, 4) + " اینچ";
    }),
];
