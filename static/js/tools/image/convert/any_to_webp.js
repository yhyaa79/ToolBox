// path: static/js/tools/image/convert/any_to_webp.js
import { makeImageTool } from "../_helpers.js";

export default makeImageTool({
  id: "image_tools.convert.any_to_webp",
  slug: "any-to-webp",
  title: "هر فرمت به WebP",
  description: "تبدیل هر تصویر قابل خواندن به WebP با حذف متادیتا",
  category: "image_tools/convert",
  tags: ["webp", "تبدیل", "هر فرمت"],
  targetMime: "image/webp",
  targetExt: "webp",
  producesChain: ["image/webp", "file"],
});