import { buildSitemap, loader, sitemapPaths } from "./sitemap[.]xml";

describe("sitemap.xml", () => {
  it("serves XML with one <url> per public page", async () => {
    const response = loader();
    expect(response.headers.get("Content-Type")).toBe(
      "application/xml; charset=utf-8",
    );
    const xml = await response.text();
    expect(xml.match(/<url>/g)).toHaveLength(sitemapPaths.length);
  });

  it("writes absolute URLs without surrounding whitespace", () => {
    expect(buildSitemap(["/", "/about"])).toContain(
      "<loc>https://www.yogabydelphine.com/</loc>",
    );
    expect(buildSitemap(["/about"])).toContain(
      "<loc>https://www.yogabydelphine.com/about</loc>",
    );
  });

  it("leaves out the noindex pages", () => {
    const xml = buildSitemap(sitemapPaths);
    expect(xml).not.toContain("/sent");
    expect(xml).not.toContain("/error");
    expect(xml).not.toContain("/legal");
  });
});
