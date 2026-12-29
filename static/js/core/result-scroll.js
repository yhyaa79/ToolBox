// Keep as much of the input visible as possible while revealing the result.
export function resultScrollDelta(top, bottom, viewportHeight, gap = 20) {
  if (bottom <= viewportHeight) return 0;
  // A result taller than the viewport must remain readable from its beginning.
  return Math.max(0, Math.min(bottom - viewportHeight + gap, top - gap));
}

export async function revealResult(panel) {
  if (!panel) return;
  await Promise.allSettled([...panel.querySelectorAll("img")].map(img => img.decode()));
  await new Promise(resolve => requestAnimationFrame(resolve));
  if (!panel.isConnected || panel.hidden) return;
  const viewport = window.visualViewport;
  const offset = viewport?.offsetTop || 0;
  const rect = panel.getBoundingClientRect();
  const delta = resultScrollDelta(rect.top - offset, rect.bottom - offset,
    viewport?.height || window.innerHeight);
  if (delta > 0) window.scrollBy({ top: delta, behavior: "auto" });
}

// Need selection can shrink the page and leave the viewport near the footer.
// Align the last tool only when the results are not already fully visible.
export function needScrollTarget(scrollY, top, bottom, viewportHeight, headerInset = 0, maxScroll = Infinity, gap = 20) {
  if (top >= headerInset + gap && bottom <= viewportHeight - gap) return Math.max(0, Math.min(scrollY, maxScroll));
  return Math.max(0, Math.min(scrollY + bottom - viewportHeight + gap, maxScroll));
}

export async function revealNeedResults(list) {
  if (!list) return;
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  if (!list.isConnected || list.hidden) return;
  const last = list.querySelector('.tool-card-wrap:last-child');
  if (!last) return;
  const viewport = window.visualViewport;
  const offset = viewport?.offsetTop || 0;
  const height = viewport?.height || window.innerHeight;
  const heading = document.getElementById('listing-title');
  const header = document.querySelector('.site-header');
  const inset = Math.max(0, (header?.getBoundingClientRect().bottom || 0) - offset);
  const top = (heading || list).getBoundingClientRect().top - offset;
  const bottom = last.getBoundingClientRect().bottom - offset;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const target = needScrollTarget(window.scrollY, top, bottom, height, inset, maxScroll);
  if (Math.abs(target - window.scrollY) < 1) return;
  const root = document.documentElement, previous = root.style.scrollBehavior;
  root.style.scrollBehavior = 'auto';
  window.scrollTo({top: target, behavior: 'auto'});
  root.style.scrollBehavior = previous;
}
