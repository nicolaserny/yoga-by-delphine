import { parseFeed, parseVideoTitle } from "./videos.server";
import { channelFeedXml } from "~/../test/fixtures/youtube/feeds";

describe("parseVideoTitle", () => {
  it("splits 'Style DDMMYYYY - thème - theme' titles", () => {
    expect(
      parseVideoTitle(
        "Yoga doux 20112026 - délier et détendre le corps - relaxing yoga flow",
      ),
    ).toEqual({
      style: "Yoga doux",
      title: "Délier et détendre le corps",
      subtitle: "Relaxing yoga flow",
    });
  });

  it("keeps titles without a class date as plain titles", () => {
    expect(
      parseVideoTitle(
        "Yoga Vinyasa - salutations au soleil ☀️ - sun salutations",
      ),
    ).toEqual({
      style: "",
      title: "Yoga Vinyasa",
      subtitle: "Salutations au soleil - sun salutations",
    });
  });

  it("does not treat a long first part as a style", () => {
    expect(
      parseVideoTitle(
        "Yoga pour accueillir l’automne 16102026 - yoga for the fall season ",
      ),
    ).toEqual({
      style: "",
      title: "Yoga pour accueillir l’automne",
      subtitle: "Yoga for the fall season",
    });
  });

  it("cleans underscores and trailing date tokens", () => {
    expect(parseVideoTitle("Hathayoga_seancecourte")).toEqual({
      style: "",
      title: "Hathayoga seancecourte",
      subtitle: "",
    });
    expect(parseVideoTitle("Yoga-budokon1-19112021").title).toBe(
      "Yoga-budokon1",
    );
  });
});

describe("parseFeed", () => {
  it("leaves Shorts out", () => {
    const ids = parseFeed(channelFeedXml).map((video) => video.id);

    expect(ids).not.toContain("shortClip01");
    expect(ids).toHaveLength(3);
  });

  it("ignores entries without an id, a title or a valid date", () => {
    const xml = `<feed>
      <entry><title>Sans identifiant</title><published>2026-01-01T00:00:00Z</published></entry>
      <entry><yt:videoId>abc</yt:videoId><title>Date invalide</title><published>bientôt</published></entry>
    </feed>`;

    expect(parseFeed(xml)).toEqual([]);
  });
});
