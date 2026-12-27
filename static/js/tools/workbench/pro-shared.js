// Shared contracts for the professional catalog: local computation, bounded inputs.
import {group, check, digits, integer} from './shared.js';
export {area, field, num, choice, check, digits, integer} from './shared.js';
export const text = {name:'text',label:'متن یا دادهٔ ورودی',type:'textarea',required:true};
export const lines = s => s.replace(/\r\n?/g,'\n').split('\n');
export const nonempty = s => lines(s).map(x=>x.trim()).filter(Boolean);
export const numbers = s => {
 const a=digits(s).trim().split(/[\s,،;؛]+/);check(a.length<=10000,'حداکثر ۱۰ هزار عدد');
 return a.map(x=>{check(/^[+-]?(?:\d+(?:[.٫]\d*)?|[.٫]\d+)(?:e[+-]?\d+)?$/i.test(x),'عدد نامعتبر');const n=Number(x.replace('٫','.'));check(Number.isFinite(n)&&Math.abs(n)<=1e12,'عدد خارج از محدوده');return n;});
};
export const parse = s => {try{return JSON.parse(s);}catch{throw Error('JSON معتبر وارد کنید');}};
export const array = s => {const a=parse(s);check(Array.isArray(a)&&a.length<=10000,'آرایه با حداکثر ۱۰ هزار عضو');return a;};
export const objects = s => {const a=array(s);check(a.every(x=>x&&typeof x==='object'&&!Array.isArray(x)),'آرایهٔ اشیا لازم است');return a;};
export const mean = a => a.reduce((s,x)=>s+x,0)/a.length;
export const sum = a => a.reduce((s,x)=>s+x,0);
export const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const rgb = s => {check(/^#[a-f\d]{6}$/i.test(s),'رنگ باید #RRGGBB باشد');return [1,3,5].map(i=>parseInt(s.slice(i,i+2),16));};
export const hex = a => '#'+a.map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join('');
export const round = (x,p=6) => {check(Number.isFinite(x),'نتیجه خارج از محدوده است');return Number(x.toFixed(p));};
export function date(s){
 check(/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number(s.slice(0,4))>=1,'تاریخ میلادی به صورت YYYY-MM-DD و سال ۱ تا ۹۹۹۹');
 const d=new Date(s+'T00:00:00Z');check(Number.isFinite(+d)&&d.toISOString().slice(0,10)===s,'تاریخ نامعتبر');return d;
}
export function instant(s){
 const m=/^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d):([0-5]\d)(?:\.(\d{1,3}))?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.exec(s);
 check(m,'زمان ISO مانند 2024-01-01T12:00:00Z با منطقهٔ زمانی وارد کنید');
 date(m[1]);const d=new Date(s);check(Number.isFinite(+d),'زمان خارج از محدوده است');return d;
}
export const iso = d => {check(Number.isFinite(+d)&&d.getUTCFullYear()>=1&&d.getUTCFullYear()<=9999,'تاریخ خارج از محدوده');return d.toISOString().slice(0,10);};
export const day = 86400000;
export function catalog(category,title){
 const tools=[],make=group(category,title);
 const add=(slug,name,description,inputs,example,calculate,expected)=>{
  const t=make(slug,name,description,inputs,example,v=>{
   const x=calculate(v);
   const visit=(x,d=0)=>{check(d<=100,'خروجی بیش از حد عمیق است');if(typeof x==='number')check(Number.isFinite(x),'نتیجه خارج از محدوده است');if(x&&typeof x==='object')Object.values(x).forEach(y=>visit(y,d+1));};visit(x);
   const result=typeof x==='string'?x:JSON.stringify(x,null,2);check(result.length<=2000000,'خروجی بیش از دو میلیون نویسه است');return result||'خروجی خالی است';
  });
  t.examples[0].expected=expected;
  t.examples[0].validate=out=>out.result===(typeof expected==='string'?expected:JSON.stringify(expected,null,2));
  tools.push(t);return t;
 };
 return {tools,add};
}
// Delimited text parser: quoted cells, escaped quotes, CRLF, embedded newlines.
export function table(s,delimiter=','){
 check(s.length<=200000,'جدول حداکثر ۲۰۰ هزار نویسه');
 const rows=[];let row=[],cell='',quoted=false,closed=false;
 const put=()=>{row.push(cell);cell='';closed=false;};
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(quoted){if(c==='"'){if(s[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=c;continue;}
  if(c===delimiter){put();continue;}
  if(c==='\r'||c==='\n'){if(c==='\r'&&s[i+1]==='\n')i++;put();rows.push(row);row=[];continue;}
  if(c==='"'){check(cell===''&&!closed,'نقل‌قول نامعتبر');quoted=true;continue;}
  check(!closed,'نویسهٔ اضافی پس از نقل‌قول');cell+=c;
 }
 check(!quoted,'نقل‌قول بسته نشده است');
 if(cell!==''||row.length||closed||rows.length===0){put();rows.push(row);}
 check(rows.length<=10001&&rows.every(r=>r.length===rows[0].length),'جدول مستطیلی با حداکثر ۱۰ هزار ردیف داده لازم است');return rows;
}
export const csv = rows => rows.map(r=>r.map(x=>{const s=String(x??'');return /[",\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;}).join(',')).join('\n');
export function column(rows,name){const i=rows[0].indexOf(name);check(i>=0,'ستون پیدا نشد: '+name);return i;}
export function records(s){const r=table(s);check(new Set(r[0]).size===r[0].length&&r[0].every(Boolean),'سرستون‌ها باید غیرخالی و یکتا باشند');return r;}
export function ipv4(s){check(/^\d{1,3}(\.\d{1,3}){3}$/.test(s),'IPv4 معتبر وارد کنید');const a=s.split('.').map(Number);check(a.every(x=>x<=255),'IPv4 نامعتبر');return a.reduce((s,x)=>s*256+x,0);}
export const ipstr = n => [24,16,8,0].map(b=>Math.floor(n/2**b)%256).join('.');
