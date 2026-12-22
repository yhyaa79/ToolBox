// path: static/js/tools/image/convert/jpg_to_webp.js
import { makeImageTool } from "../_helpers.js";

export default makeImageTool({
  id: "image_tools.convert.jpg_to_webp",
  slug: "jpg-to-webp",
  title: "JPG به WebP",
  description: "تبدیل JPG به WebP با حذف متادیتا",
  category: "image_tools/convert",
  tags: ["jpg", "webp", "تبدیل"],
  targetMime: "image/webp",
  targetExt: "webp",
  producesChain: ["image/webp", "file"],
});