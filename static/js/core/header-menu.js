// Reuse the desktop controls so theme, account and history keep their handlers.
(() => {
  const toggle = document.getElementById("header-menu-toggle");
  const menu = document.getElementById("header-menu");
  if (!toggle || !menu) return;
  const utilities = document.getElementById('header-utilities');
  const utilitySlot = document.getElementById('header-utility-slot');
  const menuSlot = document.getElementById('header-menu-actions');
  const compact = window.matchMedia('(max-width: 640px)');
  const isOpen = () => toggle.getAttribute("aria-expanded") === "true";
  const items = () => [...menu.querySelectorAll("a, button")]
    .filter((item) => item.getClientRects().length && !item.disabled);

  function setOpen(open, restoreFocus = false) {
    toggle.setAttribute("aria-expanded", String(open));
    menu.classList.toggle("is-open", open);
    if (restoreFocus) toggle.focus();
  }

  function placeUtilities() {
    if (!utilities || !utilitySlot || !menuSlot) return;
    const hadFocus = utilities.contains(document.activeElement) || menu.contains(document.activeElement);
    (compact.matches ? menuSlot : utilitySlot).append(utilities);
    setOpen(false, hadFocus);
  }
  placeUtilities();
  compact.addEventListener('change', placeUtilities);

  toggle.addEventListener("click", () => setOpen(!isOpen()));
  toggle.addEventListener("keydown", (event) => {
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    setOpen(true);
    const links = items();
    (event.key === "ArrowUp" ? links.at(-1) : links[0])?.focus();
  });
  menu.addEventListener("keydown", (event) => {
    if (!isOpen()) return;
    const links = items();
    const index = links.indexOf(document.activeElement);
    let target;
    if (event.key === "ArrowDown") target = links[(index + 1) % links.length];
    if (event.key === "ArrowUp") target = links[(index - 1 + links.length) % links.length];
    if (event.key === "Home") target = links[0];
    if (event.key === "End") target = links.at(-1);
    if (target) {
      event.preventDefault();
      target.focus();
    }
  });
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a, button")) setOpen(false, true);
  }, true);
  document.addEventListener("click", (event) => {
    if (!menu.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
  });
  document.addEventListener("focusin", (event) => {
    if (!menu.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) {
      event.preventDefault();
      setOpen(false, true);
    }
  });
})();
