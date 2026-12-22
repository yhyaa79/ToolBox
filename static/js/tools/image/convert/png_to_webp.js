// path: static/js/tools/image/convert/png_to_webp.js
import { makeImageTool } from "../_helpers.js";

export default makeImageTool({
  id: "image_tools.convert.png_to_webp",
  slug: "png-to-webp",
  title: "PNG به WebP",
  description: "تبدیل PNG به WebP با حذف متادیتا",
  category: "image_tools/convert",
  tags: ["png", "webp", "تبدیل"],
  targetMime: "image/webp",
  targetExt: "webp",
  producesChain: ["image/webp", "file"],
});