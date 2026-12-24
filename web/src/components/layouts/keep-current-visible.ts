/** 横の欄（SideRail）の中を送って、いま見ている物（aria-current）を欄の中で見えるようにする */
export function keepCurrentVisible(inside: Element | null) {
  const rail = inside?.closest("[data-side-rail]");
  const current = rail?.querySelector("[aria-current]");
  if (!rail || !current) return;
  const box = rail.getBoundingClientRect();
  const item = current.getBoundingClientRect();
  if (item.top < box.top) rail.scrollTop -= box.top - item.top + 8;
  if (item.bottom > box.bottom) rail.scrollTop += item.bottom - box.bottom + 8;
}
