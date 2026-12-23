import { meta } from "./yoga-balles";

type MetaArgs = Parameters<typeof meta>[0];

describe("yoga-balles meta", () => {
  it("describes the yoga-balles classes for search engines", () => {
    const tags = meta({ location: { pathname: "/yoga-balles" } } as MetaArgs);

    expect(tags).toContainEqual({
      title: "Yoga-balles : automassage méthode Roll Model - Yoga by Delphine",
    });
    expect(tags).toContainEqual({
      property: "og:url",
      content: "https://www.yogabydelphine.com/yoga-balles",
    });
    expect(tags).toContainEqual({
      "script:ld+json": expect.objectContaining({
        "@context": "https://schema.org",
        "@type": "Service",
        name: "Yoga-balles",
        url: "https://www.yogabydelphine.com/yoga-balles",
        provider: { "@id": "https://www.yogabydelphine.com/#business" },
      }),
    });
  });
});
