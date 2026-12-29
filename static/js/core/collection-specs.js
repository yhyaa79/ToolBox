// Explicit schemas for repeatable fields. Serialized formats match the existing compute contracts.
export const collectionSpecs = {
  "descriptive-statistics": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "standard-deviation": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "weighted-mean": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
    "weights": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "وزن"}}, "label": "وزن‌ها"},
  },
  "compare-line-sets": {
    "text": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مقدار"}}, "label": "موارد"},
    "other": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مقدار"}}, "label": "موارد"},
  },
  "markdown-task-list": {
    "text": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مقدار"}}, "label": "موارد"},
  },
  "markdown-numbered-list": {
    "text": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مقدار"}}, "label": "موارد"},
  },
  "json-pick-keys": {
    "keys": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مقدار"}}, "label": "کلیدها / ستون‌ها"},
  },
  "json-omit-keys": {
    "keys": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مقدار"}}, "label": "کلیدها / ستون‌ها"},
  },
  "median-absolute-deviation": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "root-mean-square": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "geometric-mean": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "harmonic-mean": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "number-mode": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "percentile-value": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "cumulative-sum": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "successive-differences": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "moving-average": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "min-max-normalize": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "z-score-values": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "pearson-correlation": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
    "other": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار دوم"}}, "label": "دادهٔ دوم"},
  },
  "linear-regression": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
    "other": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار دوم"}}, "label": "دادهٔ دوم"},
  },
  "recipe-scale": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "duration-sum": {
    "text": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مدت (HH:MM:SS)"}}, "label": "موارد"},
  },
  "weighted-task-progress": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
    "weights": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "وزن"}}, "label": "وزن‌ها"},
  },
  "html-list-builder": {
    "text": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مقدار"}}, "label": "موارد"},
  },
  "csv-select-columns": {
    "keys": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مقدار"}}, "label": "کلیدها / ستون‌ها"},
  },
  "csv-drop-columns": {
    "keys": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مقدار"}}, "label": "کلیدها / ستون‌ها"},
  },
  "semver-sort": {
    "text": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مقدار"}}, "label": "موارد"},
  },
  "decimal-bytes-hex": {
    "text": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "number", "label": "مقدار"}}, "label": "ردیف‌ها"},
  },
  "url-batch-hosts": {
    "text": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مقدار"}}, "label": "موارد"},
  },
  "palette-luminance-sort": {
    "text": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مقدار"}}, "label": "موارد"},
  },
  "palette-css-variables": {
    "text": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مقدار"}}, "label": "موارد"},
    "prefix": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مقدار"}}, "label": "موارد"},
  },
  "resistors-series": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "resistors-parallel": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "invoice-line-total": {
    "text": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "object", "fields": {"name": {"type": "text", "label": "نام"}, "quantity": {"type": "number", "label": "تعداد"}, "price": {"type": "number", "label": "قیمت"}}}}, "label": "ردیف‌ها"},
  },
  "sales-funnel-report": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "subscription-mrr": {
    "text": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "object", "fields": {"customers": {"type": "number", "label": "تعداد مشترک"}, "monthlyPrice": {"type": "number", "label": "قیمت ماهانه"}}}}, "label": "ردیف‌ها"},
  },
  "weighted-sales-pipeline": {
    "text": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "object", "fields": {"amount": {"type": "number", "label": "مبلغ"}, "probability": {"type": "number", "label": "احتمال (درصد)"}}}}, "label": "ردیف‌ها"},
  },
  "inventory-abc": {
    "text": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "object", "fields": {"sku": {"type": "text", "label": "کد کالا"}, "annualUnits": {"type": "number", "label": "مصرف سالانه"}, "unitCost": {"type": "number", "label": "هزینهٔ واحد"}}}}, "label": "ردیف‌ها"},
  },
  "sort-date-list": {
    "text": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مقدار"}}, "label": "موارد"},
  },
  "date-gap-report": {
    "text": {"format": "lines", "schema": {"type": "array", "item": {"type": "text", "label": "مقدار"}}, "label": "موارد"},
  },
  "merge-date-intervals": {
    "text": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "object", "fields": {"start": {"type": "text", "label": "شروع"}, "end": {"type": "text", "label": "پایان"}}}}, "label": "ردیف‌ها"},
  },
  "critical-path-schedule": {
    "text": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "object", "fields": {"id": {"type": "text", "label": "شناسه"}, "duration": {"type": "number", "label": "مدت"}, "deps": {"type": "array", "label": "وابستگی‌ها", "item": {"type": "text", "label": "مقدار"}}}}}, "label": "ردیف‌ها"},
  },
  "eisenhower-sort": {
    "text": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "object", "fields": {"title": {"type": "text", "label": "عنوان"}, "urgent": {"type": "boolean", "label": "فوری"}, "important": {"type": "boolean", "label": "مهم"}}}}, "label": "ردیف‌ها"},
  },
  "weighted-option-score": {
    "text": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "object", "fields": {"name": {"type": "text", "label": "نام"}, "scores": {"type": "array", "label": "امتیاز معیارها", "item": {"type": "number", "label": "مقدار"}}}}}, "label": "ردیف‌ها"},
    "weights": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "وزن"}}, "label": "وزن‌ها"},
  },
  "weekly-time-budget": {
    "text": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "object", "fields": {"name": {"type": "text", "label": "نام"}, "hours": {"type": "number", "label": "ساعت"}}}}, "label": "ردیف‌ها"},
  },
  "project-milestone-dates": {
    "text": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "object", "fields": {"name": {"type": "text", "label": "نام"}, "percent": {"type": "number", "label": "درصد"}}}}, "label": "ردیف‌ها"},
  },
  "data-quartiles": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "tukey-outliers": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "numeric-histogram": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "sample-covariance": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
    "other": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار دوم"}}, "label": "دادهٔ دوم"},
  },
  "regression-diagnostics": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
    "other": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار دوم"}}, "label": "دادهٔ دوم"},
  },
  "weighted-median": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
    "other": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار دوم"}}, "label": "دادهٔ دوم"},
  },
  "weighted-population-variance": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
    "other": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار دوم"}}, "label": "دادهٔ دوم"},
  },
  "winsorize-data": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "average-rank-values": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "spearman-correlation": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
    "other": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار دوم"}}, "label": "دادهٔ دوم"},
  },
  "gini-coefficient": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "lorenz-curve-points": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "cumulative-share": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "series-percent-change": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "rebase-index-series": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "matrix-addition": {
    "text": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "array", "label": "مقادیر", "item": {"type": "number", "label": "مقدار"}}}, "label": "ردیف‌ها"},
    "other": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "array", "label": "مقادیر", "item": {"type": "number", "label": "مقدار"}}}, "label": "دادهٔ دوم"},
  },
  "matrix-multiplication": {
    "text": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "array", "label": "مقادیر", "item": {"type": "number", "label": "مقدار"}}}, "label": "ردیف‌ها"},
    "other": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "array", "label": "مقادیر", "item": {"type": "number", "label": "مقدار"}}}, "label": "دادهٔ دوم"},
  },
  "matrix-determinant": {
    "text": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "array", "label": "مقادیر", "item": {"type": "number", "label": "مقدار"}}}, "label": "ردیف‌ها"},
  },
  "matrix-inverse": {
    "text": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "array", "label": "مقادیر", "item": {"type": "number", "label": "مقدار"}}}, "label": "ردیف‌ها"},
  },
  "linear-system-solve": {
    "text": {"format": "json", "schema": {"type": "array", "label": "مقادیر", "item": {"type": "array", "label": "مقادیر", "item": {"type": "number", "label": "مقدار"}}}, "label": "ردیف‌ها"},
    "other": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار دوم"}}, "label": "دادهٔ دوم"},
  },
  "polynomial-evaluation": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
  },
  "trapezoid-integration": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
    "other": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار دوم"}}, "label": "دادهٔ دوم"},
  },
  "finite-difference-slopes": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
    "other": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار دوم"}}, "label": "دادهٔ دوم"},
  },
  "cosine-similarity": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
    "other": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار دوم"}}, "label": "دادهٔ دوم"},
  },
  "vector-distance-metrics": {
    "text": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار"}}, "label": "مقادیر"},
    "other": {"format": "numbers", "schema": {"type": "array", "item": {"type": "number", "label": "مقدار دوم"}}, "label": "دادهٔ دوم"},
  },
  "dca-calculator": {
    "buys": {"format": "pairs", "label": "خریدها", "schema": {"type": "array", "item": {"type": "object", "fields": {"price": {"type": "number", "label": "قیمت خرید"}, "amount": {"type": "number", "label": "مقدار خرید"}}}}},
  },
  "key-value-to-json": {
    "text": {"format": "keyValue", "separator": "=", "label": "ردیف‌ها", "schema": {"type": "array", "item": {"type": "object", "fields": {"key": {"type": "text", "label": "نام"}, "value": {"type": "text", "label": "مقدار"}}}}},
  },
  "glossary-normalize-sort": {
    "text": {"format": "keyValue", "separator": "=", "label": "ردیف‌ها", "schema": {"type": "array", "item": {"type": "object", "fields": {"key": {"type": "text", "label": "نام"}, "value": {"type": "text", "label": "تعریف"}}}}},
  },
  "http-header-parser": {
    "text": {"format": "keyValue", "separator": ":", "label": "ردیف‌ها", "schema": {"type": "array", "item": {"type": "object", "fields": {"key": {"type": "text", "label": "کلید"}, "value": {"type": "text", "label": "مقدار"}}}}},
  },
};
