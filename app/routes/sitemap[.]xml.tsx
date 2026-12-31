import { siteUrl } from "~/utils/seo";

// Public pages to index. /sent, /error, /legal/* and the 404 page are noindex and
// deliberately left out. No <lastmod>: Google only trusts it when it reflects
// a real content change, which a build date would not.
export const sitemapPaths = [
  "/",
  "/schedule",
  "/videos",
  "/gift-cards",
  "/about",
  "/yoga-balles",
  "/contact",
] as const;

export function buildSitemap(paths: ReadonlyArray<string>): string {
  const urls = paths
    .map((path) => `  <url>\n    <loc>${siteUrl}${path}</loc>\n  </url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export const loader = (): Response =>
  new Response(buildSitemap(sitemapPaths), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
