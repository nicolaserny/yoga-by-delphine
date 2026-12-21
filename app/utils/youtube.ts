export const YOUTUBE_CHANNEL_URL =
  "https://www.youtube.com/@delphineleblancyoga";

export const YOUTUBE_EMBED_HOST = "https://www.youtube-nocookie.com";

export const getWatchUrl = (videoId: string): string =>
  `https://www.youtube.com/watch?v=${videoId}`;

export const getEmbedUrl = (videoId: string): string =>
  `${YOUTUBE_EMBED_HOST}/embed/${videoId}?autoplay=1&rel=0`;

// The few parts of YouTube's IFrame Player API that the site uses.
// https://developers.google.com/youtube/iframe_api_reference
export interface YoutubePlayer {
  destroy: () => void;
  playVideo: () => void;
  getIframe: () => HTMLIFrameElement;
}

export interface YoutubePlayerOptions {
  host?: string;
  videoId: string;
  width?: string;
  height?: string;
  playerVars?: Record<string, string | number>;
  events?: {
    onReady?: (event: { target: YoutubePlayer }) => void;
  };
}

export interface YoutubeIframeApi {
  Player: new (
    element: HTMLElement,
    options: YoutubePlayerOptions,
  ) => YoutubePlayer;
}

declare global {
  interface Window {
    YT?: YoutubeIframeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const IFRAME_API_URL = "https://www.youtube.com/iframe_api";
export const IFRAME_API_TIMEOUT_MS = 8000;

let iframeApi: Promise<YoutubeIframeApi> | null = null;

/**
 * Loads YouTube's player script once per visit. It needs no API key. The
 * promise rejects when the script is blocked or too slow, so the caller can
 * fall back to a plain embed; the next call then tries again.
 */
export function loadYoutubeIframeApi(): Promise<YoutubeIframeApi> {
  const loaded = window.YT;
  if (loaded?.Player) return Promise.resolve(loaded);

  iframeApi ??= new Promise<YoutubeIframeApi>((resolve, reject) => {
    const script = document.createElement("script");
    const previousReady = window.onYouTubeIframeAPIReady;
    const fail = () => {
      clearTimeout(timer);
      window.onYouTubeIframeAPIReady = previousReady;
      script.remove();
      iframeApi = null;
      reject(new Error("The YouTube player API could not be loaded"));
    };
    const timer = setTimeout(fail, IFRAME_API_TIMEOUT_MS);

    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      clearTimeout(timer);
      const api = window.YT;
      if (!api?.Player) return fail();
      // Later calls read window.YT directly.
      iframeApi = null;
      resolve(api);
    };

    script.src = IFRAME_API_URL;
    script.async = true;
    script.onerror = fail;
    document.head.append(script);
  });
  return iframeApi;
}
