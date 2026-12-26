// Calendar conversion uses the browser's built-in Persian calendar, no remote service.
const dayMs=86400000;
const formatter=new Intl.DateTimeFormat('en-US-u-ca-persian',{year:'numeric',month:'numeric',day:'numeric',timeZone:'UTC'});
function parts(date) { return Object.fromEntries(formatter.formatToParts(date).filter(p=>['year','month','day'].includes(p.type)).map(p=>[p.type,Number(p.value)])); }
export function convertDate({calendar,year,month,day}) {
  if(![year,month,day].every(Number.isInteger) || year<1 || year>3000 || month<1 || month>12 || day<1 || day>31) throw new Error('سال، ماه و روز را درست وارد کنید');
  let date;
  if(calendar==='gregory') {
    date=new Date(0); date.setUTCFullYear(year,month-1,day); date.setUTCHours(12,0,0,0);
    if(date.getUTCMonth()!==month-1 || date.getUTCDate()!==day) throw new Error('این روز در تقویم میلادی وجود ندارد');
  } else {
    let low=Math.floor(Date.UTC(year+620,0,1)/dayMs), high=Math.floor(Date.UTC(year+623,0,1)/dayMs);
    const wanted=year*10000+month*100+day;
    while(low<high) {const mid=Math.floor((low+high)/2); const p=parts(new Date(mid*dayMs)); const value=p.year*10000+p.month*100+p.day; if(value<wanted) low=mid+1; else high=mid;}
    date=new Date(low*dayMs); const p=parts(date);
    if(p.year!==year||p.month!==month||p.day!==day) throw new Error('این روز در تقویم شمسی وجود ندارد');
  }
  return {
    persian:new Intl.DateTimeFormat('fa-IR-u-ca-persian',{dateStyle:'full',timeZone:'UTC'}).format(date),
    gregorian:new Intl.DateTimeFormat('fa-IR-u-ca-gregory',{dateStyle:'full',timeZone:'UTC'}).format(date),
    numeric:`${date.getUTCFullYear()}/${String(date.getUTCMonth()+1).padStart(2,'0')}/${String(date.getUTCDate()).padStart(2,'0')}`,
  };
}
export default {
 id:'everyday.date',slug:'date-converter',title:'تبدیل تاریخ شمسی و میلادی',description:'تاریخ را وارد کنید؛ معادل شمسی و میلادی را بگیرید.',category:'calculator/date',tags:['تاریخ','تقویم','شمسی','میلادی','تبدیل'],
 inputs:[{name:'calendar',type:'select',label:'تاریخ شما به کدام تقویم است؟',required:true,options:[{value:'persian',label:'شمسی'},{value:'gregory',label:'میلادی'}]}, {name:'year',type:'number',label:'سال',required:true,placeholder:'مثلاً ۱۴۰۳',min:1,max:3000},{name:'month',type:'number',label:'ماه',required:true,placeholder:'از ۱ تا ۱۲',min:1,max:12},{name:'day',type:'number',label:'روز',required:true,placeholder:'از ۱ تا ۳۱',min:1,max:31}],
 outputs:[{name:'persian',type:'text',label:'تاریخ شمسی'},{name:'gregorian',type:'text',label:'تاریخ میلادی'},{name:'numeric',type:'text',label:'تاریخ میلادی عددی'}],compute:convertDate,
 examples:[{inputs:{calendar:'persian',year:1403,month:1,day:1}}],
};
