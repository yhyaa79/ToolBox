import { readFileAsText, checkSize, sanitizeName, makeFile } from '../_helpers.js';
function nodeValue(node) {
  const result = Object.create(null);
  for (const attr of node.attributes) result[`@${attr.name}`] = attr.value;
  for (const child of node.children) {
    const value = nodeValue(child);
    if (Object.hasOwn(result, child.tagName)) {
      if (!Array.isArray(result[child.tagName])) result[child.tagName] = [result[child.tagName]];
      result[child.tagName].push(value);
    } else result[child.tagName] = value;
  }
  const text = [...node.childNodes].filter(n => n.nodeType === 3 || n.nodeType === 4).map(n => n.textContent).join('').trim();
  if (!Object.keys(result).length) return text;
  if (text) result['#text'] = text;
  return result;
}
export default {
  id:'file_converter.data.xml_to_json',slug:'xml-to-json',title:'XML به JSON',
  description:'فایل XML را انتخاب کنید و فایل JSON بگیرید.',category:'file_converter/data',
  inputs:[{name:'file',type:'file',label:'فایل XML',accept:'.xml,application/xml,text/xml',required:true}],
  outputs:[{name:'file',type:'file',label:'فایل JSON'},{name:'json',type:'text',label:'پیش‌نمایش متن JSON'}],
  acceptsChain:['application/xml','text/xml','text/plain','file'],producesChain:['application/json','json','file'],
  async compute({file}) {
    checkSize(file);
    const text=await readFileAsText(file);
    const xml=new DOMParser().parseFromString(text,'application/xml');
    if(xml.querySelector('parsererror') || !xml.documentElement) throw new Error('ساختار فایل XML درست نیست');
    const root=xml.documentElement;
    const json=JSON.stringify({[root.tagName]:nodeValue(root)},null,2);
    return {json,file:makeFile(new Blob([json],{type:'application/json'}),`${sanitizeName(file.name)}.json`,'application/json')};
  },examples:[],
};
