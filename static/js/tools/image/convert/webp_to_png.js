// path: static/js/tools/image/convert/webp_to_png.js
import { makeImageTool } from "../_helpers.js";

export default makeImageTool({
  id: "image_tools.convert.webp_to_png",
  slug: "webp-to-png",
  title: "WebP به PNG",
  description: "تبدیل WebP به PNG با حذف متادیتا",
  category: "image_tools/convert",
  tags: ["webp", "png", "تبدیل"],
  targetMime: "image/png",
  targetExt: "png",
  producesChain: ["image/png", "file"],
});