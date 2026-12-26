import {test} from 'node:test';
import assert from 'node:assert/strict';
import units from '../static/js/tools/everyday/units.js';
import {convertDate} from '../static/js/tools/everyday/date.js';

test('weight, length and nonlinear temperature conversion', () => {
 assert.equal(units.compute({value:2.5,from:'weight:kg',to:'weight:g'}).result,'۲٫۵ کیلوگرم = ۲۵۰۰ گرم');
 assert.match(units.compute({value:100,from:'length:cm',to:'length:m'}).result,/۱ متر$/);
 assert.match(units.compute({value:0,from:'temperature:c',to:'temperature:f'}).result,/۳۲ فارنهایت$/);
 assert.throws(()=>units.compute({value:1,from:'weight:kg',to:'length:m'}),/هم‌نوع/);
});
test('Nowruz conversion and Gregorian leap day', () => {
 assert.equal(convertDate({calendar:'persian',year:1403,month:1,day:1}).numeric,'2024/03/20');
 assert.equal(convertDate({calendar:'gregory',year:2024,month:2,day:29}).numeric,'2024/02/29');
 assert.throws(()=>convertDate({calendar:'gregory',year:2023,month:2,day:29}),/وجود ندارد/);
 assert.throws(()=>convertDate({calendar:'persian',year:1402,month:12,day:30}),/وجود ندارد/);
 assert.throws(()=>convertDate({calendar:'persian',year:1403,month:7,day:31}),/وجود ندارد/);
});
test('Gregorian to Persian conversion round trips across years', () => {
 const fmt=new Intl.DateTimeFormat('en-US-u-ca-persian',{year:'numeric',month:'numeric',day:'numeric',timeZone:'UTC'});
 for(let year=1900;year<=2100;year+=5) for(let month=1;month<=12;month++) {
  const date=new Date(Date.UTC(year,month-1,15));
  const p=Object.fromEntries(fmt.formatToParts(date).filter(x=>['year','month','day'].includes(x.type)).map(x=>[x.type,Number(x.value)]));
  assert.equal(convertDate({calendar:'persian',...p}).numeric,`${year}/${String(month).padStart(2,'0')}/15`);
 }
});
