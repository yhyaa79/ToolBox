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
