import { meta } from "./about";

type MetaArgs = Parameters<typeof meta>[0];

describe("about meta", () => {
  it("describes Delphine's profile for search engines", () => {
    const tags = meta({ location: { pathname: "/about" } } as MetaArgs);

    expect(tags).toContainEqual({
      property: "og:url",
      content: "https://www.yogabydelphine.com/about",
    });
    expect(tags).toContainEqual({
      "script:ld+json": expect.objectContaining({
        "@context": "https://schema.org",
        "@type": "ProfilePage",
        url: "https://www.yogabydelphine.com/about",
        mainEntity: expect.objectContaining({
          "@type": "Person",
          "@id": "https://www.yogabydelphine.com/about#delphine",
          name: "Delphine Leblanc",
          jobTitle: "Professeur de yoga",
          worksFor: { "@id": "https://www.yogabydelphine.com/#business" },
        }),
      }),
    });
  });
});
