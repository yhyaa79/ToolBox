import { CATEGORIES } from '../unit/_factors.js';
import { convert, formatNumber } from '../unit/_base.js';
const units = Object.entries(CATEGORIES).flatMap(([category, cat]) => Object.entries(cat.units).map(([key, unit]) => ({value:`${category}:${key}`,label:`${cat.label} · ${unit.label}`})));
export default {
  id:'everyday.units', slug:'unit-converter', title:'تبدیل وزن، طول و دما',
  description:'عدد را وارد کنید و واحد مبدأ و مقصد را انتخاب کنید.', category:'unit_converter',
  tags:['تبدیل','وزن','کیلو','گرم','پوند','طول','متر','سانتی متر','دما','سلسیوس','فارنهایت'],
  inputs:[
    {name:'value',type:'number',label:'چه مقداری؟',required:true,placeholder:'مثلاً ۲٫۵'},
    {name:'from',type:'select',label:'از واحد',required:true,options:units,default:'weight:kg'},
    {name:'to',type:'select',label:'به واحد',required:true,dependsOn:'from',options:units,default:'weight:g'},
  ],
  outputs:[{name:'result',type:'text',label:'نتیجهٔ تبدیل'}],
  compute({value,from,to}) {
    const [category,a]=from.split(':'); const [other,b]=to.split(':');
    if(category!==other) throw new Error('واحدها باید هم‌نوع باشند؛ مثلاً وزن به وزن یا طول به طول');
    const result=convert(category,a,b,value);
    if(!Number.isFinite(result)) throw new Error('عدد واردشده بیش از حد بزرگ است');
    return {result:`${formatNumber(value)} ${CATEGORIES[category].units[a].label} = ${formatNumber(result)} ${CATEGORIES[category].units[b].label}`};
  },
  examples:[{inputs:{value:2.5,from:'weight:kg',to:'weight:g'},expect:{result:'۲٫۵ کیلوگرم = ۲۵۰۰ گرم'}}],
};
