import type { PlaylistItem, VideoFormat } from "~/models/videos.server";

export const playlistItem = (
  videoId: string,
  title: string,
  videoPublishedAt: string,
): PlaylistItem => ({
  snippet: { title },
  contentDetails: { videoId, videoPublishedAt },
  status: { privacyStatus: "public" },
});

/** Channel uploads playlist, newest first, as YouTube returns it. */
export const uploadsResponse = {
  items: [
    playlistItem(
      "XZJDsJWrWmI",
      "Hatha yoga 11120206 - entre force  et détente - between strength and relaxation ",
      "2026-12-11T10:53:13Z",
    ),
    playlistItem(
      "QIb3xGZDH-Y",
      "Hatha yoga 🧘‍♀️ 04122026 - douce force intérieure ",
      "2026-12-04T18:00:00Z",
    ),
    playlistItem(
      "shortClip01",
      "Halloween yoga #shorts",
      "2026-12-02T09:00:00Z",
    ),
    playlistItem(
      "jAUz6-UCYak",
      "Yoga vinyasa 01122026 - on s'envole & respire - we fly",
      "2026-12-01T23:30:00Z",
    ),
  ],
};

/** Short practices playlist, in playlist order (not by date). */
export const shortPracticesResponse = {
  items: [
    playlistItem("Ha5i6OoZ-tc", "Yoga mini routine", "2022-02-18T08:00:00Z"),
    {
      snippet: { title: "Private video" },
      contentDetails: { videoId: "privateVid1" },
      status: { privacyStatus: "private" },
    },
    playlistItem("FMd7gsiAzRM", "Yoga séance du matin", "2025-01-17T08:00:00Z"),
  ],
};

/** Player dimensions: only the Short is vertical. */
export const videoFormatsResponse = (
  ids: Array<string>,
): { items: Array<VideoFormat> } => ({
  items: ids.map((id) => ({
    id,
    player: {
      embedWidth: "640",
      embedHeight: id === "shortClip01" ? "1138" : "360",
    },
  })),
});
