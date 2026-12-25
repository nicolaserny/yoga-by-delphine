import { getValueFromEnv } from "~/utils/env";

// Every channel has an "uploads" playlist: its channel id (UC…) with a UU
// prefix.
export const UPLOADS_PLAYLIST_ID = "UUpigWxuLqYqz0fGZnLJXilg";
export const SHORT_PRACTICES_PLAYLIST_ID = "PLrA1rpsBgiV5jBr5Pu7jk46eAwePas0fm";
const API_BASE_URL = "https://youtube.googleapis.com/youtube/v3";
const API_TIMEOUT_MS = 5000;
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

export type VideoLists = {
  latest: Array<YoutubeVideo>;
  short: Array<YoutubeVideo>;
  /** False when something could not be loaded. */
  complete: boolean;
};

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
    const published = new Date(publishedAt);
    if (Number.isNaN(published.getTime())) {
      return [];
    }
    return [
      {
        id,
        ...parseVideoTitle(rawTitle),
        publishedAt: published.toISOString(),
        publishedLabel: dateFormatter.format(published),
        thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      },
    ];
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
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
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

type Playlist = { videos: Array<YoutubeVideo>; complete: boolean };

async function removeShorts(videos: Array<YoutubeVideo>): Promise<Playlist> {
  try {
    const formats = await fetchFromYoutube<VideoFormat>("videos", {
      part: "player",
      id: videos.map((video) => video.id).join(","),
      // Without a maximum size, the API leaves out the player dimensions.
      maxWidth: "640",
    });
    const shortIds = new Set(formats.filter(isShort).map(({ id }) => id));
    return {
      videos: videos.filter((video) => !shortIds.has(video.id)),
      complete: true,
    };
  } catch (error) {
    // Showing a Short for a minute is better than showing no video.
    console.error("YouTube video formats failed", error);
    return { videos, complete: false };
  }
}

async function fetchPlaylist(playlistId: string): Promise<Playlist> {
  try {
    const items = await fetchFromYoutube<PlaylistItem>("playlistItems", {
      part: "snippet,contentDetails,status",
      playlistId,
      maxResults: String(PAGE_SIZE),
    });
    const { videos, complete } = await removeShorts(parsePlaylistItems(items));
    // An empty playlist is never expected here: treat it as a failure so it is
    // not cached for long.
    if (videos.length === 0) {
      throw new Error("The playlist has no videos");
    }
    return {
      // Playlists follow their own order, not always the publication date.
      videos: videos.sort(byNewest).slice(0, MAX_VIDEOS),
      complete,
    };
  } catch (error) {
    console.error(`YouTube playlist ${playlistId} failed`, error);
    return { videos: [], complete: false };
  }
}

export async function getVideosFromYoutube(): Promise<VideoLists> {
  const [latest, short] = await Promise.all([
    fetchPlaylist(UPLOADS_PLAYLIST_ID),
    fetchPlaylist(SHORT_PRACTICES_PLAYLIST_ID),
  ]);
  return {
    latest: latest.videos,
    short: short.videos,
    complete: latest.complete && short.complete,
  };
}
