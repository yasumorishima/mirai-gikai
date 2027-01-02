/** 押すと、いまのページがこのタブから消えるリンクか（消えるなら、行き先を返す） */
export function leavingUrl(event: MouseEvent): string | null {
  if (event.button !== 0) return null;
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
    return null;
  }
  const target = event.target;
  const link = target instanceof Element ? target.closest("a[href]") : null;
  if (!(link instanceof HTMLAnchorElement)) return null;
  if (link.hasAttribute("download")) return null;
  if (link.target && link.target !== "_self") return null;
  if (!/^https?:$/.test(link.protocol)) return null;
  // 同じページの中へ移るだけ（#…）なら、電波は要らない
  const here = window.location;
  const samePage =
    link.origin === here.origin &&
    link.pathname === here.pathname &&
    link.search === here.search;
  return samePage && link.hash ? null : link.href;
}
