import { meta } from "./videos";
import { videosFixture } from "~/../test/fixtures/videos";

type MetaArgs = Parameters<typeof meta>[0];

const getMeta = (loaderData: MetaArgs["loaderData"]) =>
  meta({
    location: { pathname: "/videos" },
    loaderData,
  } as MetaArgs);

describe("videos meta", () => {
  it("describes the featured video for search engines", () => {
    const tags = getMeta(videosFixture);

    expect(tags).toContainEqual({
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        name: "Entre force et détente",
        description:
          "Séance de hatha yoga avec Delphine Leblanc : replay d’un cours de yoga en ligne.",
        thumbnailUrl: ["https://i.ytimg.com/vi/XZJDsJWrWmI/hqdefault.jpg"],
        uploadDate: "2026-12-11T10:53:13.000Z",
        embedUrl: "https://www.youtube-nocookie.com/embed/XZJDsJWrWmI",
        url: "https://www.youtube.com/watch?v=XZJDsJWrWmI",
        inLanguage: "fr",
      },
    });
    expect(tags).toContainEqual({
      property: "og:url",
      content: "https://www.yogabydelphine.com/videos",
    });
  });

  it("adds no video data when YouTube returned nothing", () => {
    const tags = getMeta({ latest: [], short: [], status: "partial" });

    expect(tags?.some((tag) => "script:ld+json" in tag)).toBe(false);
  });
});
