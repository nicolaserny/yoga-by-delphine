import type { VideoLists } from "~/models/videos.server";

/** What the videos loader returns for the responses in `test/fixtures/youtube`. */
export const videosFixture: VideoLists = {
  latest: [
    {
      id: "XZJDsJWrWmI",
      style: "Hatha yoga",
      title: "Entre force et détente",
      subtitle: "Between strength and relaxation",
      publishedAt: "2026-12-11T10:53:13.000Z",
      publishedLabel: "11 déc. 2026",
      thumbnailUrl: "https://i.ytimg.com/vi/XZJDsJWrWmI/hqdefault.jpg",
    },
    {
      id: "QIb3xGZDH-Y",
      style: "Hatha yoga",
      title: "Douce force intérieure",
      subtitle: "",
      publishedAt: "2026-12-04T18:00:00.000Z",
      publishedLabel: "4 déc. 2026",
      thumbnailUrl: "https://i.ytimg.com/vi/QIb3xGZDH-Y/hqdefault.jpg",
    },
    {
      id: "jAUz6-UCYak",
      style: "Yoga vinyasa",
      title: "On s'envole & respire",
      subtitle: "We fly",
      publishedAt: "2026-12-01T23:30:00.000Z",
      // Published late on Dec 1st UTC: already Dec 2nd in Paris.
      publishedLabel: "2 déc. 2026",
      thumbnailUrl: "https://i.ytimg.com/vi/jAUz6-UCYak/hqdefault.jpg",
    },
  ],
  short: [
    {
      id: "FMd7gsiAzRM",
      style: "",
      title: "Yoga séance du matin",
      subtitle: "",
      publishedAt: "2025-01-17T08:00:00.000Z",
      publishedLabel: "17 janv. 2025",
      thumbnailUrl: "https://i.ytimg.com/vi/FMd7gsiAzRM/hqdefault.jpg",
    },
    {
      id: "Ha5i6OoZ-tc",
      style: "",
      title: "Yoga mini routine",
      subtitle: "",
      publishedAt: "2022-02-18T08:00:00.000Z",
      publishedLabel: "18 févr. 2022",
      thumbnailUrl: "https://i.ytimg.com/vi/Ha5i6OoZ-tc/hqdefault.jpg",
    },
  ],
  status: "complete",
};
