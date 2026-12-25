import { getValueFromEnv } from "~/utils/env";

// Every channel has an "uploads" playlist: its channel id (UC…) with a UU
// prefix.
export const UPLOADS_PLAYLIST_ID = "UUpigWxuLqYqz0fGZnLJXilg";
export const SHORT_PRACTICES_PLAYLIST_ID = "PLrA1rpsBgiV5jBr5Pu7jk46eAwePas0fm";
const API_BASE_URL = "https://youtube.googleapis.com/youtube/v3";
const RSS_URL = "https://www.youtube.com/feeds/videos.xml";
// Up to three requests can follow each other: two to the API, one to RSS.
const TIMEOUT_MS = 3000;
// The most the API returns per page, for the same quota cost as one item. It
// leaves enough classes to show once Shorts are left out.
const PAGE_SIZE = 50;
const MAX_VIDEOS = 15;

export type YoutubeVideo = {
  id: string;
  title: string;
  subtitle: string;
  style: string;
  publishedAt: string;
  publishedLabel: string;
  thumbnailUrl: string;
};

/**
 * - `complete`: everything comes from the YouTube API.
 * - `fallback`: at least one list comes from the RSS feeds instead.
 * - `partial`: a list is missing, or may contain Shorts.
 */
export type VideoStatus = "complete" | "fallback" | "partial";

export type VideoLists = {
  latest: Array<YoutubeVideo>;
  short: Array<YoutubeVideo>;
  status: VideoStatus;
};

const XML_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function decodeXml(value: string): string {
  return value.replace(
    /&(#x[0-9a-f]+|#\d+|\w+);/gi,
    (match, entity: string) => {
      if (entity[0] === "#") {
        const code =
          entity[1].toLowerCase() === "x"
            ? parseInt(entity.slice(2), 16)
            : parseInt(entity.slice(1), 10);
        return Number.isNaN(code) || code > 0x10ffff
          ? match
          : String.fromCodePoint(code);
      }
      return XML_ENTITIES[entity] ?? match;
    },
  );
}

function readTag(xml: string, tag: string): string | undefined {
  const match = xml.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
  return match ? decodeXml(match[1]) : undefined;
}

const EMOJI = /\p{Extended_Pictographic}|\u200d|\ufe0f/gu;
// Class dates are written in titles as DDMMYYYY (sometimes with a typo).
const DATE_TOKEN = /\b\d{8}\b/g;
const HAS_DATE_TOKEN = /\b\d{8}\b/;

function clean(text: string): string {
  return text
    .replace(EMOJI, "")
    .replace(DATE_TOKEN, "")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s-]+|[\s-]+$/g, "");
}

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase("fr-FR") + text.slice(1);
}

/**
 * Titles usually follow "Style DDMMYYYY - thème en français - English theme".
 * Anything else is kept as a plain title.
 */
export function parseVideoTitle(rawTitle: string): {
  title: string;
  subtitle: string;
  style: string;
} {
  const parts = rawTitle
    .split(/\s*-\s+/)
    .map(clean)
    .filter(Boolean);
  const [first = "", ...rest] = parts;
  const looksLikeStyle =
    HAS_DATE_TOKEN.test(rawTitle) && first.split(" ").length <= 3;

  if (looksLikeStyle && rest.length > 0) {
    const [title, ...subtitle] = rest;
    return {
      style: capitalize(first),
      title: capitalize(title),
      subtitle: capitalize(subtitle.join(" - ")),
    };
  }
  return {
    style: "",
    title: capitalize(first || clean(rawTitle)),
    subtitle: capitalize(rest.join(" - ")),
  };
}

const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/Paris",
});

function toVideo(
  id: string,
  rawTitle: string,
  publishedAt: string,
): YoutubeVideo | null {
  const published = new Date(publishedAt);
  if (Number.isNaN(published.getTime())) return null;
  return {
    id,
    ...parseVideoTitle(rawTitle),
    publishedAt: published.toISOString(),
    publishedLabel: dateFormatter.format(published),
    thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  };
}

// The parts of the YouTube Data API responses that the site uses.
// https://developers.google.com/youtube/v3/docs/playlistItems
export type PlaylistItem = {
  snippet?: { title?: string };
  contentDetails?: { videoId?: string; videoPublishedAt?: string };
  status?: { privacyStatus?: string };
};

// https://developers.google.com/youtube/v3/docs/videos
export type VideoFormat = {
  id?: string;
  player?: { embedWidth?: string; embedHeight?: string };
};

type ListResponse<Item> = { items?: Array<Item> };

export function parsePlaylistItems(
  items: Array<PlaylistItem>,
): Array<YoutubeVideo> {
  return items.flatMap(({ snippet, contentDetails, status }) => {
    const id = contentDetails?.videoId;
    const rawTitle = snippet?.title;
    // Missing for deleted and private videos, which stay in playlists.
    const publishedAt = contentDetails?.videoPublishedAt;
    if (
      !id ||
      !rawTitle ||
      !publishedAt ||
      status?.privacyStatus !== "public"
    ) {
      return [];
    }
    return toVideo(id, rawTitle, publishedAt) ?? [];
  });
}

export function parseFeed(xml: string): Array<YoutubeVideo> {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  return entries.flatMap((entry) => {
    const id = readTag(entry, "yt:videoId");
    const rawTitle = readTag(entry, "title");
    const publishedAt = readTag(entry, "published");
    const link = entry.match(/<link rel="alternate" href="([^"]+)"/)?.[1] ?? "";
    // Shorts are vertical clips: they do not fit the class player.
    if (!id || !rawTitle || !publishedAt || link.includes("/shorts/")) {
      return [];
    }
    return toVideo(id, rawTitle, publishedAt) ?? [];
  });
}

/**
 * The API does not say which videos are Shorts, but they are the vertical (or
 * square) ones, which do not fit the class player.
 */
export function isShort({ player }: VideoFormat): boolean {
  const width = Number(player?.embedWidth);
  const height = Number(player?.embedHeight);
  return width > 0 && height >= width;
}

async function fetchFromYoutube<Item>(
  resource: string,
  params: Record<string, string>,
): Promise<Array<Item>> {
  const apiKey = getValueFromEnv("YOUTUBE_API_KEY");
  if (!apiKey) {
    throw new Error("YOUTUBE_API_KEY is not set");
  }
  const response = await fetch(
    `${API_BASE_URL}/${resource}?${new URLSearchParams(params)}`,
    {
      // Sent as a header so that the key never appears in a logged URL.
      headers: { "X-Goog-Api-Key": apiKey },
      // A redirect would forward the key, even to another host.
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );
  if (!response.ok) {
    const details = (await response.text()).slice(0, 500);
    throw new Error(
      `YouTube ${resource} answered ${response.status}: ${details}`,
    );
  }
  const { items } = (await response.json()) as ListResponse<Item>;
  return items ?? [];
}

const byNewest = (a: YoutubeVideo, b: YoutubeVideo) =>
  b.publishedAt.localeCompare(a.publishedAt);

type Playlist = { videos: Array<YoutubeVideo>; status: VideoStatus };

// Playlists follow their own order, not always the publication date.
const newestFirst = (videos: Array<YoutubeVideo>) =>
  videos.sort(byNewest).slice(0, MAX_VIDEOS);

async function fetchShortIds(
  videos: Array<YoutubeVideo>,
): Promise<Set<string | undefined>> {
  const formats = await fetchFromYoutube<VideoFormat>("videos", {
    part: "player",
    id: videos.map((video) => video.id).join(","),
    // Without a maximum size, the API leaves out the player dimensions.
    maxWidth: "640",
  });
  // Without any dimensions, Shorts would silently pass for classes.
  if (!formats.some(({ player }) => player?.embedWidth)) {
    throw new Error("The API returned no video dimensions");
  }
  return new Set(formats.filter(isShort).map(({ id }) => id));
}

async function fetchPlaylistFromApi(playlistId: string): Promise<Playlist> {
  let videos: Array<YoutubeVideo> = [];
  try {
    videos = parsePlaylistItems(
      await fetchFromYoutube<PlaylistItem>("playlistItems", {
        part: "snippet,contentDetails,status",
        playlistId,
        maxResults: String(PAGE_SIZE),
      }),
    );
    if (videos.length > 0) {
      const shortIds = await fetchShortIds(videos);
      videos = videos.filter((video) => !shortIds.has(video.id));
    }
    // An empty playlist is never expected here: treat it as a failure so it is
    // not cached for long.
    if (videos.length === 0) {
      throw new Error("The playlist has no videos");
    }
    return { videos: newestFirst(videos), status: "complete" };
  } catch (error) {
    console.error(`YouTube API: playlist ${playlistId} failed`, error);
    // When only the Shorts check failed, the videos are still worth showing.
    return { videos: newestFirst(videos), status: "partial" };
  }
}

async function fetchPlaylistFromRss(
  playlistId: string,
): Promise<Playlist | null> {
  try {
    const response = await fetch(
      `${RSS_URL}?${new URLSearchParams({ playlist_id: playlistId })}`,
      { signal: AbortSignal.timeout(TIMEOUT_MS) },
    );
    if (!response.ok) {
      throw new Error(`The feed answered ${response.status}`);
    }
    const videos = parseFeed(await response.text());
    // Never expected either (consent page, truncated body…).
    if (videos.length === 0) {
      throw new Error("The feed has no videos");
    }
    return { videos: newestFirst(videos), status: "fallback" };
  } catch (error) {
    console.error(`YouTube RSS: playlist ${playlistId} failed`, error);
    return null;
  }
}

// The RSS feeds need no key and have no quota, but they fail now and then, and
// only hold the first 15 videos in playlist order (the oldest ones, for the
// short practices). They only replace the API when one of its calls fails.
async function fetchPlaylist(playlistId: string): Promise<Playlist> {
  const fromApi = await fetchPlaylistFromApi(playlistId);
  if (fromApi.status === "complete") return fromApi;
  return (await fetchPlaylistFromRss(playlistId)) ?? fromApi;
}

function worstStatus(statuses: Array<VideoStatus>): VideoStatus {
  if (statuses.includes("partial")) return "partial";
  return statuses.includes("fallback") ? "fallback" : "complete";
}

export async function getVideosFromYoutube(): Promise<VideoLists> {
  const [latest, short] = await Promise.all([
    fetchPlaylist(UPLOADS_PLAYLIST_ID),
    fetchPlaylist(SHORT_PRACTICES_PLAYLIST_ID),
  ]);
  return {
    latest: latest.videos,
    short: short.videos,
    status: worstStatus([latest.status, short.status]),
  };
}
