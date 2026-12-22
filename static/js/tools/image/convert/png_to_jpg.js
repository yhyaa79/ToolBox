// path: static/js/tools/image/convert/png_to_jpg.js
import { makeImageTool } from "../_helpers.js";

export default makeImageTool({
  id: "image_tools.convert.png_to_jpg",
  slug: "png-to-jpg",
  title: "PNG به JPG",
  description: "تبدیل PNG به JPG با حذف متادیتا",
  category: "image_tools/convert",
  tags: ["png", "jpg", "تبدیل"],
  targetMime: "image/jpeg",
  targetExt: "jpg",
  producesChain: ["image/jpeg", "file"],
});