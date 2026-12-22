// path: static/js/tools/image/convert/jpg_to_png.js
import { makeImageTool } from "../_helpers.js";

export default makeImageTool({
  id: "image_tools.convert.jpg_to_png",
  slug: "jpg-to-png",
  title: "JPG به PNG",
  description: "تبدیل JPG به PNG با حذف متادیتا (EXIF/GPS)",
  category: "image_tools/convert",
  tags: ["jpg", "png", "تبدیل"],
  targetMime: "image/png",
  targetExt: "png",
  producesChain: ["image/png", "file"],
});