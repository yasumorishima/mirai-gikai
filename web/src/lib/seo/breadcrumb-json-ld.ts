type Item = { label: string; href?: string };

/**
 * パンくずを検索エンジンに伝える形（schema.org の BreadcrumbList）にする。
 * 最後の項目は今のページなので、アドレスを付けない。
 *
 * script の中にそのまま書けるよう、「<」は文字の番号で書く（題に </script> があっても閉じない）。
 */
export function breadcrumbJsonLd(
  items: readonly Item[],
  baseUrl: string
): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(({ label, href }, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: label,
      ...(href && i < items.length - 1
        ? { item: new URL(href, baseUrl).href }
        : {}),
    })),
  }).replace(/</g, "\\u003c");
}
