import {
  isShort,
  parseFeed,
  parsePlaylistItems,
  parseVideoTitle,
} from "./videos.server";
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

describe("parsePlaylistItems", () => {
  const item = {
    snippet: { title: "Yoga mini routine" },
    contentDetails: {
      videoId: "abc",
      videoPublishedAt: "2026-01-01T00:00:00Z",
    },
    status: { privacyStatus: "public" },
  };

  it("ignores items without an id, a title or a valid date", () => {
    expect(parsePlaylistItems([item])).toHaveLength(1);
    expect(
      parsePlaylistItems([
        {},
        { ...item, snippet: {} },
        { ...item, contentDetails: { videoId: "abc" } },
        {
          ...item,
          contentDetails: { videoId: "abc", videoPublishedAt: "bientôt" },
        },
      ]),
    ).toEqual([]);
  });

  it("leaves unlisted videos out", () => {
    expect(
      parsePlaylistItems([{ ...item, status: { privacyStatus: "unlisted" } }]),
    ).toEqual([]);
  });
});

describe("isShort", () => {
  it.each([
    ["vertical", { embedWidth: "640", embedHeight: "1138" }, true],
    ["square", { embedWidth: "640", embedHeight: "640" }, true],
    ["horizontal", { embedWidth: "640", embedHeight: "360" }, false],
    ["unknown", {}, false],
  ])("handles a video with a %s format", (_format, player, expected) => {
    expect(isShort({ id: "abc", player })).toBe(expected);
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
