// path: static/js/tools/text/_worker.js
// Run a worker body with a timeout. Returns a Promise.
// Uses blob URL worker (CSP: worker-src 'self' blob:).

export function runInWorker(workerBody, arg, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const blob = new Blob([workerBody], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    let done = false;
    const cleanup = () => {
      if (done) return;
      done = true;
      worker.terminate();
      URL.revokeObjectURL(url);
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("زمان پردازش به پایان رسید (ممکن است regex باعث بک‌ترکینگ شده باشد)"));
    }, timeoutMs);
    worker.onmessage = (e) => {
      clearTimeout(timer);
      cleanup();
      if (e.data && e.data.error) reject(new Error(e.data.error));
      else resolve(e.data && e.data.result);
    };
    worker.onerror = (e) => {
      clearTimeout(timer);
      cleanup();
      reject(new Error(e.message || "خطای worker"));
    };
    worker.postMessage(arg);
  });
}