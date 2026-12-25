import VideosRoute from "./videos";
import { videosFixture } from "~/../test/fixtures/videos";
import {
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from "~/../test/test-utils";
import type { YoutubeIframeApi, YoutubePlayerOptions } from "~/utils/youtube";

const renderVideos = (fixture = videosFixture) =>
  render(<VideosRoute />, { path: "/videos", loader: () => fixture });

describe("VideosRoute", () => {
  it("shows the latest video in the player with its details", async () => {
    renderVideos();

    expect(
      await screen.findByRole("heading", { name: /cours de yoga en vidéo/i }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { level: 2, name: "Entre force et détente" }),
    ).toBeVisible();
    expect(screen.getByText("Between strength and relaxation")).toBeVisible();
    expect(
      screen.getByRole("link", { name: /ouvrir sur youtube/i }),
    ).toHaveAttribute("href", "https://www.youtube.com/watch?v=XZJDsJWrWmI");
  });

  describe("player", () => {
    const playVideo = vi.fn();
    const Player = vi.fn(function (
      this: unknown,
      element: HTMLElement,
      options: YoutubePlayerOptions,
    ) {
      // Like YouTube's script: replace the element with an iframe, then
      // report that the player is ready.
      const iframe = document.createElement("iframe");
      iframe.src = `${options.host}/embed/${options.videoId}`;
      element.replaceWith(iframe);
      const player = { playVideo, destroy: vi.fn(), getIframe: () => iframe };
      queueMicrotask(() => options.events?.onReady?.({ target: player }));
      return player;
    });

    afterEach(() => {
      delete window.YT;
      Player.mockClear();
      playVideo.mockClear();
      document.head
        .querySelectorAll('script[src="https://www.youtube.com/iframe_api"]')
        .forEach((script) => script.remove());
    });

    it("loads the YouTube player only when the visitor presses play, and starts it", async () => {
      window.YT = { Player } as unknown as YoutubeIframeApi;
      const user = userEvent.setup();
      const { container } = renderVideos();

      const play = await screen.findByRole("button", {
        name: "Lire la vidéo : Entre force et détente",
      });
      expect(container.querySelector("iframe")).toBeNull();

      await user.click(play);

      const iframe = await screen.findByTitle("Entre force et détente");
      expect(iframe).toHaveAttribute(
        "src",
        "https://www.youtube-nocookie.com/embed/XZJDsJWrWmI",
      );
      expect(Player).toHaveBeenCalledWith(
        expect.any(HTMLElement),
        expect.objectContaining({
          videoId: "XZJDsJWrWmI",
          playerVars: { autoplay: 1, rel: 0 },
        }),
      );
      await waitFor(() => expect(playVideo).toHaveBeenCalledOnce());
      expect(iframe).toHaveFocus();
    });

    it("falls back to a plain YouTube embed when the player script cannot load", async () => {
      const user = userEvent.setup();
      renderVideos();

      await user.click(
        await screen.findByRole("button", {
          name: "Lire la vidéo : Entre force et détente",
        }),
      );
      expect(screen.getByText("Chargement de la vidéo")).toHaveAttribute(
        "role",
        "status",
      );
      document.head
        .querySelector('script[src="https://www.youtube.com/iframe_api"]')
        ?.dispatchEvent(new Event("error"));

      expect(
        await screen.findByTitle("Entre force et détente"),
      ).toHaveAttribute(
        "src",
        "https://www.youtube-nocookie.com/embed/XZJDsJWrWmI?autoplay=1&rel=0",
      );
    });
  });

  it("switches the player to the video picked in the playlist", async () => {
    const user = userEvent.setup();
    renderVideos();

    const playlist = await screen.findByRole("region", {
      name: "Toutes les vidéos",
    });
    await user.click(
      within(playlist).getByRole("button", { name: /on s'envole & respire/i }),
    );

    expect(
      screen.getByRole("heading", { level: 2, name: "On s'envole & respire" }),
    ).toBeVisible();
    expect(
      within(playlist).getByRole("button", { name: /on s'envole & respire/i }),
    ).toHaveAttribute("aria-current", "true");
  });

  it("lists short practices in their own tab", async () => {
    const user = userEvent.setup();
    renderVideos();

    const shortTab = await screen.findByRole("tab", {
      name: "Séances courtes",
    });
    await user.click(shortTab);

    expect(shortTab).toHaveAttribute("aria-selected", "true");
    const panel = screen.getByRole("tabpanel");
    expect(
      within(panel).getByRole("button", { name: /yoga séance du matin/i }),
    ).toBeVisible();
    expect(
      within(panel).queryByRole("button", { name: /entre force et détente/i }),
    ).toBeNull();
  });

  it("moves between tabs with the arrow keys", async () => {
    const user = userEvent.setup();
    renderVideos();

    const latestTab = await screen.findByRole("tab", {
      name: "Dernières séances",
    });
    latestTab.focus();
    await user.keyboard("{ArrowRight}");

    const shortTab = screen.getByRole("tab", { name: "Séances courtes" });
    expect(shortTab).toHaveFocus();
    expect(shortTab).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{Home}");
    expect(latestTab).toHaveFocus();
    expect(latestTab).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{End}");
    expect(shortTab).toHaveFocus();
  });

  it("invites visitors to book a live class", async () => {
    renderVideos();

    expect(
      await screen.findByRole("heading", {
        name: "Envie de pratiquer avec moi en direct ?",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Réserver un cours" }),
    ).toHaveAttribute("href", "/schedule");
    expect(
      screen.getByRole("link", { name: "S'abonner sur YouTube" }),
    ).toHaveAttribute("href", "https://www.youtube.com/@delphineleblancyoga");
  });

  it("points to the YouTube channel when no video could be loaded", async () => {
    renderVideos({ latest: [], short: [], status: "partial" });

    expect(
      await screen.findByText(/les vidéos sont momentanément indisponibles/i),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Voir la chaîne YouTube" }),
    ).toHaveAttribute("href", "https://www.youtube.com/@delphineleblancyoga");
  });
});
