// path: static/js/tools/image/convert/webp_to_jpg.js
import { makeImageTool } from "../_helpers.js";

export default makeImageTool({
  id: "image_tools.convert.webp_to_jpg",
  slug: "webp-to-jpg",
  title: "WebP به JPG",
  description: "تبدیل WebP به JPG با حذف متادیتا",
  category: "image_tools/convert",
  tags: ["webp", "jpg", "تبدیل"],
  targetMime: "image/jpeg",
  targetExt: "jpg",
  producesChain: ["image/jpeg", "file"],
});