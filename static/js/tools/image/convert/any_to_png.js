// path: static/js/tools/image/convert/any_to_png.js
import { makeImageTool } from "../_helpers.js";

export default makeImageTool({
  id: "image_tools.convert.any_to_png",
  slug: "any-to-png",
  title: "هر فرمت به PNG",
  description: "تبدیل هر تصویر قابل خواندن به PNG با حذف متادیتا",
  category: "image_tools/convert",
  tags: ["png", "تبدیل", "هر فرمت"],
  targetMime: "image/png",
  targetExt: "png",
  producesChain: ["image/png", "file"],
});