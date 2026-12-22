// path: static/js/tools/image/convert/any_to_jpg.js
import { makeImageTool } from "../_helpers.js";

export default makeImageTool({
  id: "image_tools.convert.any_to_jpg",
  slug: "any-to-jpg",
  title: "هر فرمت به JPG",
  description: "تبدیل هر تصویر قابل خواندن به JPG با حذف متادیتا",
  category: "image_tools/convert",
  tags: ["jpg", "تبدیل", "هر فرمت"],
  targetMime: "image/jpeg",
  targetExt: "jpg",
  producesChain: ["image/jpeg", "file"],
});