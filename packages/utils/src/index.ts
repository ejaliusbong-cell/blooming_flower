/**
 * Format a page title with the site brand name.
 */
export function formatSiteTitle(pageTitle: string, brand = "Flower"): string {
  return pageTitle ? `${pageTitle} | ${brand}` : brand;
}

export * from "./flowers";
