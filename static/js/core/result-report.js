const resultLabels = {
  subtotal: 'جمع اقلام', discount: 'تخفیف', tax: 'مالیات', total: 'مجموع', value: 'مقدار',
  gross: 'مجموع ناخالص', weighted: 'مقدار وزنی', units: 'تعداد واحد', revenue: 'درآمد',
  customers: 'مشتریان', mrr: 'درآمد ماهانه', arr: 'درآمد سالانه', name: 'نام', sku: 'کد کالا',
  category: 'دسته', cumulativePercent: 'درصد تجمعی', percent: 'درصد', amount: 'مبلغ',
  days: 'روز', hours: 'ساعت', minutes: 'دقیقه', seconds: 'ثانیه', remaining: 'باقی‌مانده',
  used: 'مصرف‌شده', overbooked: 'بیش از ظرفیت', start: 'شروع', end: 'پایان', from: 'از', to: 'تا',
  duration: 'مدت', tasks: 'فعالیت‌ها', id: 'شناسه', finish: 'پایان', float: 'شناوری', critical: 'بحرانی',
  do: 'انجام', schedule: 'زمان‌بندی', delegate: 'واگذاری', eliminate: 'حذف', score: 'امتیاز', date: 'تاریخ',
  mean: 'میانگین', median: 'میانه', variance: 'واریانس', std: 'انحراف معیار', standardDeviation: 'انحراف معیار',
  population: 'جامعه', sample: 'نمونه', lower: 'حد پایین', upper: 'حد بالا', outliers: 'داده‌های پرت',
  count: 'تعداد', q1: 'چارک اول', q3: 'چارک سوم', iqr: 'دامنهٔ بین چارکی', slope: 'شیب',
  intercept: 'عرض از مبدأ', rSquared: 'ضریب تعیین', residuals: 'باقیمانده‌ها', rho: 'همبستگی',
  gini: 'ضریب جینی', share: 'سهم', determinant: 'دترمینان', integral: 'انتگرال', midpoint: 'نقطهٔ میانی',
  similarity: 'شباهت', euclidean: 'فاصلهٔ اقلیدسی', manhattan: 'فاصلهٔ منهتن', chebyshev: 'فاصلهٔ چبیشف',
  ohms: 'مقاومت (اهم)', watts: 'توان (وات)', wattHours: 'انرژی (وات‌ساعت)', outputV: 'ولتاژ خروجی',
  currentA: 'جریان (آمپر)', quantity: 'کمیت', unit: 'واحد', expected: 'مقدار مورد انتظار',
  businessDays: 'روزهای کاری', weekYear: 'سال هفته‌ای', week: 'هفته', ordinal: 'شمارهٔ روز',
  quarter: 'سه‌ماهه', leap: 'کبیسه', isoWeekday: 'شمارهٔ روز هفته', overlap: 'هم‌پوشانی',
  grossMinutes: 'دقیقهٔ ناخالص', netMinutes: 'دقیقهٔ خالص', netHours: 'ساعت خالص',
  milliseconds: 'میلی‌ثانیه', utilizationPercent: 'درصد استفاده', unused: 'استفاده‌نشده',
  good: 'محصول سالم', yieldPercent: 'درصد بازده', defectPercent: 'درصد معیوب', oeePercent: 'درصد اثربخشی',
  minutesPerUnit: 'دقیقه به‌ازای واحد', secondsPerUnit: 'ثانیه به‌ازای واحد', safetyStock: 'ذخیرهٔ اطمینان',
};

// Human-readable reports for calculation tools; copy/download still use the original output.
export function structuredResult(value, tool) {
  if (!/^(business\/operations|engineering\/lab|analysis\/advanced|planning\/calendar)$/.test(tool.category)) return null;
  let parsed;
  try { parsed = typeof value === 'string' ? JSON.parse(value) : value; } catch { return null; }
  if (!parsed || typeof parsed !== 'object') return null;
  const label = key => resultLabels[key] || key.replace(/([a-z])([A-Z])/g, '$1 $2');
  const render = (data, depth = 0) => {
    if (data === null || typeof data !== 'object') {
      const span = document.createElement('span');
      span.textContent = data === null ? '—' : typeof data === 'boolean' ? (data ? 'بله' : 'خیر') :
        typeof data === 'number' ? data.toLocaleString('fa-IR', {maximumFractionDigits: 10}) : String(data);
      span.dir = 'auto'; return span;
    }
    if (depth > 4) {
      const pre = document.createElement('pre'); pre.textContent = JSON.stringify(data, null, 2); pre.dir = 'ltr'; return pre;
    }
    const wrapper = document.createElement('div'); wrapper.className = 'structured-report';
    const entries = Array.isArray(data) ? data : Object.entries(data);
    if (!entries.length) { wrapper.textContent = 'موردی وجود ندارد'; return wrapper; }
    if (Array.isArray(data)) {
      const table = document.createElement('table');
      const records = data.every(x => x && typeof x === 'object' && !Array.isArray(x));
      const matrix = data.every(Array.isArray);
      const keys = records ? [...new Set(data.flatMap(Object.keys))] : matrix ? data[0].map((_, i) => i) : ['value'];
      const head = table.createTHead().insertRow();
      for (const key of keys) { const th = document.createElement('th'); th.scope = 'col'; th.textContent = matrix ? `ستون ${key + 1}` : label(key); head.appendChild(th); }
      const body = table.createTBody();
      for (const item of data.slice(0, 200)) {
        const row = body.insertRow();
        for (const key of keys) row.insertCell().appendChild(render(records || matrix ? item[key] ?? null : item, depth + 1));
      }
      wrapper.appendChild(table);
    } else {
      const list = document.createElement('dl'); list.className = 'result-metrics';
      for (const [key, item] of entries.slice(0, 200)) {
        const group = document.createElement('div');
        const term = document.createElement('dt'); term.textContent = label(key);
        const detail = document.createElement('dd'); detail.appendChild(render(item, depth + 1));
        if (item && typeof item === 'object') group.className = 'nested-metric';
        group.append(term, detail); list.appendChild(group);
      }
      wrapper.appendChild(list);
    }
    if (entries.length > 200) { const note = document.createElement('p'); note.textContent = '۲۰۰ مورد اول نمایش داده شده؛ خروجی کامل با کپی یا دانلود در دسترس است.'; wrapper.appendChild(note); }
    return wrapper;
  };
  return render(parsed);
}

