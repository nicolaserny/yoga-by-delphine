import clsx from "clsx";
import { useEffect, useId, useRef, useState } from "react";
import {
  type HeadersFunction,
  type MetaFunction,
  Link,
  data,
  useLoaderData,
} from "react-router";
import { PageTitle } from "~/components";
import Button from "~/components/button";
import {
  type VideoStatus,
  type YoutubeVideo,
  getVideosFromYoutube,
} from "~/models/videos.server";
import { getSeo, getUrl } from "~/utils/seo";
import {
  YOUTUBE_CHANNEL_URL,
  YOUTUBE_EMBED_HOST,
  type YoutubePlayer,
  getEmbedUrl,
  getWatchUrl,
  loadYoutubeIframeApi,
} from "~/utils/youtube";

// The page only shows public YouTube data, identical for every visitor, so the
// CDN can keep it. Browsers always revalidate; Netlify's CDN serves a cached
// copy for a day, then a stale one for up to another day while it refetches in
// the background: a new video can take that long to appear. A deploy purges
// it. A page built from the RSS feeds because the API failed is cached for an
// hour, and a partial page for a minute only, so that errors do not stick.
export const CDN_CACHE_CONTROL =
  "public, s-maxage=86400, stale-while-revalidate=86400";
export const CDN_CACHE_CONTROL_ON_FALLBACK = "public, s-maxage=3600";
export const CDN_CACHE_CONTROL_ON_ERROR = "public, s-maxage=60";
const BROWSER_CACHE_CONTROL = "public, max-age=0, must-revalidate";
const CDN_HEADER = "Netlify-CDN-Cache-Control";
const cdnCacheControlByStatus: Record<VideoStatus, string> = {
  complete: CDN_CACHE_CONTROL,
  fallback: CDN_CACHE_CONTROL_ON_FALLBACK,
  partial: CDN_CACHE_CONTROL_ON_ERROR,
};

export const loader = async () => {
  const videos = await getVideosFromYoutube();
  return data(videos, {
    headers: { [CDN_HEADER]: cdnCacheControlByStatus[videos.status] },
  });
};

export const headers: HeadersFunction = ({ loaderHeaders }) => ({
  // One cache entry whatever the query string (?fbclid=…), as each miss costs
  // YouTube quota. React Router uses `_routes` to ask for part of the data.
  "Netlify-Vary": "query=_routes",
  "Cache-Control": BROWSER_CACHE_CONTROL,
  [CDN_HEADER]: loaderHeaders.get(CDN_HEADER) ?? CDN_CACHE_CONTROL_ON_ERROR,
});

// Describes the featured video (the newest one, which the server renders in
// the player) so search engines can show it in video results.
const getVideoStructuredData = (video: YoutubeVideo) => ({
  "@context": "https://schema.org",
  "@type": "VideoObject",
  name: video.title,
  description: `Séance de ${(video.style || "yoga").toLowerCase()} avec Delphine Leblanc : replay d’un cours de yoga en ligne.`,
  thumbnailUrl: [video.thumbnailUrl],
  uploadDate: video.publishedAt,
  embedUrl: `${YOUTUBE_EMBED_HOST}/embed/${video.id}`,
  url: getWatchUrl(video.id),
  inLanguage: "fr",
});

export const meta: MetaFunction<typeof loader> = ({ location, loaderData }) => {
  const featured = loaderData?.latest[0] ?? loaderData?.short[0];
  return [
    ...getSeo({
      title: "Cours de yoga en vidéo",
      description:
        "Pratiquez le yoga chez vous avec les replays gratuits des cours de Delphine Leblanc : hatha, vinyasa et séances courtes, pour tous les niveaux.",
      url: getUrl(location),
    }),
    ...(featured
      ? [{ "script:ld+json": getVideoStructuredData(featured) }]
      : []),
  ];
};

type TabId = "latest" | "short";

const tabs: Array<{ id: TabId; label: string }> = [
  { id: "latest", label: "Dernières séances" },
  { id: "short", label: "Séances courtes" },
];

const iconProps = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

const iconButtonClass =
  "flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-800 transition-colors hover:bg-gray-100 focus-visible:ring-3 focus-visible:ring-purple-300 focus-visible:outline-hidden";

function VideoMeta({ video }: { video: YoutubeVideo }) {
  return (
    <>
      {video.style ? `${video.style} · ` : ""}
      <time dateTime={video.publishedAt}>{video.publishedLabel}</time>
    </>
  );
}

function Player({
  video,
  playing,
  onPlay,
  playButtonRef,
}: {
  video: YoutubeVideo;
  playing: boolean;
  onPlay: () => void;
  playButtonRef: React.Ref<HTMLButtonElement>;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  // Set when YouTube's player script cannot load: a plain embed still plays,
  // though some browsers then ask for a second click.
  const [plainEmbed, setPlainEmbed] = useState(false);

  // Browsers ignore `autoplay=1` in an embed created after a click on the
  // page, and show YouTube's own play button. Starting the video through
  // YouTube's player API does not need that second click.
  useEffect(() => {
    const host = hostRef.current;
    if (!playing || plainEmbed || !host) return;
    let cancelled = false;
    let player: YoutubePlayer | undefined;
    // The play button is gone: keep keyboard focus on the player meanwhile.
    frameRef.current?.focus({ preventScroll: true });

    loadYoutubeIframeApi().then(
      (api) => {
        if (cancelled) return;
        const target = document.createElement("div");
        host.append(target);
        player = new api.Player(target, {
          host: YOUTUBE_EMBED_HOST,
          videoId: video.id,
          width: "100%",
          height: "100%",
          playerVars: { autoplay: 1, rel: 0 },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              event.target.playVideo();
              setReady(true);
              // Keyboard users land in the player, where YouTube's own
              // shortcuts (space, arrows) work.
              event.target.getIframe().focus();
            },
          },
        });
        host.querySelector("iframe")?.setAttribute("title", video.title);
      },
      () => {
        if (!cancelled) setPlainEmbed(true);
      },
    );

    return () => {
      cancelled = true;
      player?.destroy();
      host.replaceChildren();
    };
  }, [playing, plainEmbed, video.id, video.title]);

  const thumbnail = (
    <img
      src={video.thumbnailUrl}
      alt=""
      width={480}
      height={360}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );

  if (playing && plainEmbed) {
    return (
      <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-gray-900 shadow-xl">
        <iframe
          title={video.title}
          src={getEmbedUrl(video.id)}
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      </div>
    );
  }

  return (
    <div
      ref={frameRef}
      tabIndex={playing ? -1 : undefined}
      className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-gray-900 shadow-xl outline-hidden"
    >
      {playing ? (
        <>
          {ready ? null : (
            <>
              {thumbnail}
              <span className="bg-purple-1000/40 absolute inset-0 flex items-center justify-center">
                <span className="h-12 w-12 rounded-full border-4 border-white/40 border-t-white motion-safe:animate-spin" />
              </span>
              <span role="status" className="sr-only">
                Chargement de la vidéo
              </span>
            </>
          )}
          {/* YouTube's script puts its iframe in here. */}
          <div
            ref={hostRef}
            className="absolute inset-0 *:absolute *:inset-0 *:h-full *:w-full *:border-0"
          />
        </>
      ) : (
        <button
          ref={playButtonRef}
          type="button"
          onClick={onPlay}
          // Start fetching YouTube's script as soon as the pointer is on the
          // button, so the video starts sooner after the click.
          onPointerEnter={() => {
            loadYoutubeIframeApi().catch(() => {});
          }}
          className="group absolute inset-0 focus-visible:outline-hidden"
          aria-label={`Lire la vidéo : ${video.title}`}
        >
          {thumbnail}
          <span className="bg-purple-1000/20 absolute inset-0" />
          <span className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-lg transition-transform duration-150 group-hover:scale-105 group-focus-visible:ring-4 group-focus-visible:ring-purple-300 md:h-22 md:w-22">
            <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5.5v13l11-6.5z" className="fill-purple-600" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}

function ShareButton({ video }: { video: YoutubeVideo }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  const share = async () => {
    const url = getWatchUrl(video.id);
    try {
      if (navigator.share) {
        await navigator.share({ title: video.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // The visitor closed the share sheet, or the clipboard is unavailable.
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={share}
        className={iconButtonClass}
        aria-label="Partager la vidéo"
      >
        <svg {...iconProps}>
          <path d="M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7M16 6l-4-4-4 4M12 2v14" />
        </svg>
      </button>
      <span role="status" className="sr-only">
        {copied ? "Lien copié" : ""}
      </span>
    </>
  );
}

function VideosRoute() {
  const lists = useLoaderData<typeof loader>();
  const [tab, setTab] = useState<TabId>(
    lists.latest.length > 0 || lists.short.length === 0 ? "latest" : "short",
  );
  const [currentId, setCurrentId] = useState(
    lists.latest[0]?.id ?? lists.short[0]?.id,
  );
  const [playing, setPlaying] = useState(false);
  const playButtonRef = useRef<HTMLButtonElement>(null);
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});
  const baseId = useId();

  // Fall back to the newest video when the selection is gone, e.g. after a
  // revalidation that brought new data (or the first data after an error).
  const current =
    [...lists.latest, ...lists.short].find((video) => video.id === currentId) ??
    lists.latest[0] ??
    lists.short[0];
  const visible = lists[tab];

  const select = (video: YoutubeVideo) => {
    setCurrentId(video.id);
    setPlaying(false);
    // The player sits above the videos: bring it back in view.
    requestAnimationFrame(() => {
      const button = playButtonRef.current;
      if (!button) return;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      button.scrollIntoView({
        block: "start",
        behavior: reduceMotion ? "auto" : "smooth",
      });
      button.focus({ preventScroll: true });
    });
  };

  const onTabKeyDown = (event: React.KeyboardEvent, index: number) => {
    const targets: Record<string, number> = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    const target = targets[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = tabs[target].id;
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <main className="width-constraints">
      <PageTitle>Cours de yoga en vidéo</PageTitle>

      {current ? (
        <>
          <div className="mt-6 flex flex-col gap-6 lg:mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="min-w-0 lg:self-start">
              <Player
                // A new video starts from a fresh player state.
                key={current.id}
                video={current}
                playing={playing}
                onPlay={() => setPlaying(true)}
                playButtonRef={playButtonRef}
              />
            </div>

            <section
              aria-label="Vidéo en cours"
              className="flex min-w-0 flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm lg:p-6"
            >
              <div className="flex flex-col gap-1.5">
                <p className="text-sm font-bold tracking-wider text-purple-700 uppercase">
                  <VideoMeta video={current} />
                </p>
                <h2 className="text-xl leading-tight font-semibold text-gray-900 lg:text-2xl">
                  {current.title}
                </h2>
                {current.subtitle ? (
                  <p className="text-base text-gray-700 italic" lang="en">
                    {current.subtitle}
                  </p>
                ) : null}
              </div>
              <div className="flex gap-2">
                <ShareButton key={current.id} video={current} />
                <a
                  href={getWatchUrl(current.id)}
                  target="_blank"
                  rel="noreferrer noopener"
                  className={iconButtonClass}
                  aria-label="Ouvrir sur YouTube (nouvel onglet)"
                >
                  <svg {...iconProps}>
                    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" />
                  </svg>
                </a>
              </div>
              <div className="mt-auto flex flex-col items-start gap-3 border-t border-gray-100 pt-4">
                <p className="text-sm leading-relaxed text-gray-800">
                  Deux nouvelles séances environ chaque semaine.
                </p>
                <Button
                  variant="solid"
                  colorScheme="purple"
                  size="small"
                  as="a"
                  target="_blank"
                  rel="noreferrer noopener"
                  href={YOUTUBE_CHANNEL_URL}
                >
                  S'abonner sur YouTube
                </Button>
              </div>
            </section>
          </div>

          <section
            aria-labelledby={`${baseId}-all`}
            className="mt-10 flex flex-col gap-5 lg:mt-12"
          >
            <h2 id={`${baseId}-all`} className="sr-only">
              Toutes les vidéos
            </h2>
            <div
              role="tablist"
              aria-label="Listes de vidéos"
              className="flex flex-wrap gap-2"
            >
              {tabs.map((item, index) => {
                const selected = item.id === tab;
                return (
                  <button
                    key={item.id}
                    ref={(element) => {
                      tabRefs.current[item.id] = element;
                    }}
                    type="button"
                    role="tab"
                    id={`${baseId}-tab-${item.id}`}
                    aria-selected={selected}
                    aria-controls={`${baseId}-panel`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setTab(item.id)}
                    onKeyDown={(event) => onTabKeyDown(event, index)}
                    className={clsx(
                      "min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-purple-300 focus-visible:outline-hidden md:px-5 md:text-base",
                      selected
                        ? "border-purple-600 bg-purple-600 text-white"
                        : "border-gray-200 bg-white text-gray-800 hover:bg-gray-100",
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div
              role="tabpanel"
              id={`${baseId}-panel`}
              aria-labelledby={`${baseId}-tab-${tab}`}
            >
              {visible.length > 0 ? (
                // A compact list on phones, a grid of cards from tablets up.
                <ol className="flex flex-col gap-2 sm:grid sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] sm:gap-x-6 sm:gap-y-8">
                  {visible.map((video) => {
                    const isCurrent = video.id === current.id;
                    return (
                      <li key={video.id}>
                        <button
                          type="button"
                          onClick={() => select(video)}
                          aria-current={isCurrent ? "true" : undefined}
                          className="group grid w-full grid-cols-[120px_minmax(0,1fr)] items-center gap-3 rounded-xl p-1 text-left focus-visible:ring-3 focus-visible:ring-purple-300 focus-visible:outline-hidden sm:flex sm:flex-col sm:items-stretch sm:p-0"
                        >
                          <span
                            className={clsx(
                              "relative block aspect-[16/9] overflow-hidden rounded-md bg-gray-200 sm:rounded-xl",
                              isCurrent &&
                                "ring-offset-light ring-3 ring-purple-600 ring-offset-2",
                            )}
                          >
                            <img
                              src={video.thumbnailUrl}
                              alt=""
                              width={480}
                              height={360}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                            />
                            {isCurrent ? (
                              <span className="absolute inset-0 flex items-center justify-center bg-purple-700/80 text-[11px] font-bold tracking-wider text-white uppercase sm:text-xs">
                                En lecture
                              </span>
                            ) : null}
                          </span>
                          <span className="flex min-w-0 flex-col gap-1">
                            <span className="text-base leading-snug font-semibold text-gray-900 group-hover:text-purple-700">
                              {video.title}
                            </span>
                            <span className="text-sm text-gray-700">
                              <VideoMeta video={video} />
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="rounded-2xl bg-white p-5 text-sm leading-relaxed text-gray-800 shadow-sm">
                  Cette liste est momentanément indisponible. Retrouvez toutes
                  les séances sur ma chaîne YouTube.
                </p>
              )}
            </div>
          </section>
        </>
      ) : (
        <div className="mt-8 flex flex-col items-start gap-4 rounded-2xl bg-white p-8 shadow-sm">
          <p className="text-base leading-relaxed text-gray-800">
            Les vidéos sont momentanément indisponibles. Retrouvez toutes mes
            séances sur ma chaîne YouTube.
          </p>
          <Button
            variant="solid"
            colorScheme="purple"
            as="a"
            target="_blank"
            rel="noreferrer noopener"
            href={YOUTUBE_CHANNEL_URL}
          >
            Voir la chaîne YouTube
          </Button>
        </div>
      )}

      <section className="mt-14 mb-16 flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-purple-100 px-5 py-6 md:px-10 md:py-8 lg:mb-24">
        <div className="flex flex-[1_1_360px] flex-col gap-1.5">
          <h2 className="text-lg font-semibold text-gray-900 lg:text-xl">
            Envie de pratiquer avec moi en direct ?
          </h2>
          <p className="max-w-[60ch] text-base leading-relaxed text-gray-800">
            Ces vidéos sont une sélection de replays de mes cours en ligne. En
            direct, je vous guide, j’adapte les postures et je réponds à vos
            questions.
          </p>
        </div>
        <Button variant="solid" colorScheme="purple" as={Link} to="/schedule">
          Réserver un cours
        </Button>
      </section>
    </main>
  );
}

export default VideosRoute;
