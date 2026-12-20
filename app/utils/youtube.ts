export const YOUTUBE_CHANNEL_URL =
  "https://www.youtube.com/@delphineleblancyoga";

export const getWatchUrl = (videoId: string): string =>
  `https://www.youtube.com/watch?v=${videoId}`;

export const getEmbedUrl = (videoId: string): string =>
  `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`;
