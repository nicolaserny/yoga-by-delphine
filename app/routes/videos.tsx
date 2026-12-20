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
  type YoutubeVideo,
  getVideosFromYoutube,
} from "~/models/videos.server";
import { getSeo, getUrl } from "~/utils/seo";
import { YOUTUBE_CHANNEL_URL, getEmbedUrl, getWatchUrl } from "~/utils/youtube";

// The page only shows public YouTube data, identical for every visitor, so the
// CDN can keep it. Browsers always revalidate; Netlify's CDN serves a cached
// copy for an hour, then a stale one for up to a day while it refetches in the
// background. A deploy purges it. When a feed fails, the (partial) page is
// only cached for a minute so the error does not stick.
export const CDN_CACHE_CONTROL =
  "public, s-maxage=3600, stale-while-revalidate=86400";
export const CDN_CACHE_CONTROL_ON_ERROR = "public, s-maxage=60";
const BROWSER_CACHE_CONTROL = "public, max-age=0, must-revalidate";
const CDN_HEADER = "Netlify-CDN-Cache-Control";

export const loader = async () => {
  const videos = await getVideosFromYoutube();
  return data(videos, {
    headers: {
      [CDN_HEADER]: videos.complete
        ? CDN_CACHE_CONTROL
        : CDN_CACHE_CONTROL_ON_ERROR,
    },
  });
};

export const headers: HeadersFunction = ({ loaderHeaders }) => ({
  "Cache-Control": BROWSER_CACHE_CONTROL,
  [CDN_HEADER]: loaderHeaders.get(CDN_HEADER) ?? CDN_CACHE_CONTROL_ON_ERROR,
});

export const meta: MetaFunction = ({ location }) => [
  ...getSeo({
    title: "Cours de yoga en vidéo",
    description:
      "Pratiquez le yoga chez vous avec les vidéos gratuites de Delphine Leblanc : mini routine, hatha yoga, vinyasa et yoga-balles, pour tous les niveaux.",
    url: getUrl(location),
  }),
];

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
  return (
    <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-gray-900 shadow-xl">
      {playing ? (
        <iframe
          key={video.id}
          title={video.title}
          src={getEmbedUrl(video.id)}
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      ) : (
        <button
          ref={playButtonRef}
          type="button"
          onClick={onPlay}
          className="group absolute inset-0 focus-visible:outline-hidden"
          aria-label={`Lire la vidéo : ${video.title}`}
        >
          <img
            src={video.thumbnailUrl}
            alt=""
            width={480}
            height={360}
            className="absolute inset-0 h-full w-full object-cover"
          />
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
    // On small screens the player sits above the list: bring it back in view.
    requestAnimationFrame(() => {
      const button = playButtonRef.current;
      if (!button) return;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      button.scrollIntoView({
        block: "nearest",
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
        <div className="mt-6 flex flex-col gap-8 lg:mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
          {/* On desktop the playlist is exactly as tall as the player column
              and scrolls inside (h-0 + min-h-full in a grid row), so a long
              list leaves no empty space under the video. */}
          <section
            aria-label="Vidéo en cours"
            className="flex min-w-0 flex-col gap-5"
          >
            <Player
              video={current}
              playing={playing}
              onPlay={() => setPlaying(true)}
              playButtonRef={playButtonRef}
            />
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1.5">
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
            </div>
          </section>

          <aside
            aria-label="Liste de lecture"
            className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white shadow-sm lg:h-0 lg:min-h-[max(100%,32rem)]"
          >
            <div
              role="tablist"
              aria-label="Listes de vidéos"
              className="flex gap-1 border-b border-gray-100 p-2"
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
                      "min-h-11 flex-1 rounded-lg px-2 text-sm font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-purple-300 focus-visible:outline-hidden",
                      selected
                        ? "bg-purple-100 text-purple-900"
                        : "text-gray-700 hover:bg-gray-100",
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div
              // Remount per tab so the scrollable list starts at the top.
              key={tab}
              role="tabpanel"
              id={`${baseId}-panel`}
              aria-labelledby={`${baseId}-tab-${tab}`}
              className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain"
            >
              {visible.length > 0 ? (
                <>
                  <ol className="flex flex-col gap-0.5 p-2">
                    {visible.map((video) => {
                      const isCurrent = video.id === current.id;
                      return (
                        <li key={video.id}>
                          <button
                            type="button"
                            onClick={() => select(video)}
                            aria-current={isCurrent ? "true" : undefined}
                            className={clsx(
                              "grid w-full grid-cols-[120px_minmax(0,1fr)] items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-gray-100 focus-visible:ring-3 focus-visible:ring-purple-300 focus-visible:outline-hidden",
                              isCurrent && "bg-gray-100",
                            )}
                          >
                            <span className="relative block aspect-[16/9] overflow-hidden rounded-md bg-gray-200">
                              <img
                                src={video.thumbnailUrl}
                                alt=""
                                width={480}
                                height={360}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                              {isCurrent ? (
                                <span className="absolute inset-0 flex items-center justify-center bg-purple-700/80 text-[11px] font-bold tracking-wider text-white uppercase">
                                  En lecture
                                </span>
                              ) : null}
                            </span>
                            <span className="flex min-w-0 flex-col gap-1">
                              <span className="text-base leading-snug font-semibold text-gray-900">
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
                  {/* Hints that the list scrolls on desktop. */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none sticky bottom-0 -mt-10 hidden h-10 bg-linear-to-t from-white to-transparent lg:block"
                  />
                </>
              ) : (
                <p className="p-5 text-sm leading-relaxed text-gray-800">
                  Cette liste est momentanément indisponible. Retrouvez toutes
                  les séances sur ma chaîne YouTube.
                </p>
              )}
            </div>

            <div className="flex flex-col items-start gap-3 border-t border-gray-100 px-5 pt-4 pb-5">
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
          </aside>
        </div>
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
