// path: static/js/tools/image/convert/svg_to_png.js
import { makeImageTool } from "../_helpers.js";

export default makeImageTool({
  id: "image_tools.convert.svg_to_png",
  slug: "svg-to-png",
  title: "SVG به PNG",
  description: "تبدیل SVG به PNG (رندر در canvas)",
  category: "image_tools/convert",
  tags: ["svg", "png", "وکتور"],
  targetMime: "image/png",
  targetExt: "png",
  producesChain: ["image/png", "file"],
});