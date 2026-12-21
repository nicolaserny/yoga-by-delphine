import {
  IFRAME_API_TIMEOUT_MS,
  type YoutubeIframeApi,
  loadYoutubeIframeApi,
} from "./youtube";

const fakeApi = { Player: vi.fn() } as unknown as YoutubeIframeApi;

const apiScripts = () =>
  document.head.querySelectorAll(
    'script[src="https://www.youtube.com/iframe_api"]',
  );

afterEach(() => {
  vi.useRealTimers();
  delete window.YT;
  delete window.onYouTubeIframeAPIReady;
  apiScripts().forEach((script) => script.remove());
});

describe("loadYoutubeIframeApi", () => {
  it("uses the player API when it is already on the page", async () => {
    window.YT = fakeApi;

    await expect(loadYoutubeIframeApi()).resolves.toBe(fakeApi);
    expect(apiScripts()).toHaveLength(0);
  });

  it("adds YouTube's script once and resolves when the API is ready", async () => {
    const first = loadYoutubeIframeApi();
    const second = loadYoutubeIframeApi();
    expect(apiScripts()).toHaveLength(1);

    window.YT = fakeApi;
    window.onYouTubeIframeAPIReady?.();

    await expect(first).resolves.toBe(fakeApi);
    await expect(second).resolves.toBe(fakeApi);
  });

  it("rejects when the script fails, and tries again on the next call", async () => {
    const attempt = loadYoutubeIframeApi();
    apiScripts()[0].dispatchEvent(new Event("error"));

    await expect(attempt).rejects.toThrow();
    expect(apiScripts()).toHaveLength(0);

    const retry = loadYoutubeIframeApi();
    expect(apiScripts()).toHaveLength(1);
    window.YT = fakeApi;
    window.onYouTubeIframeAPIReady?.();
    await expect(retry).resolves.toBe(fakeApi);
  });

  it("rejects when YouTube is too slow to answer", async () => {
    vi.useFakeTimers();
    const attempt = loadYoutubeIframeApi();

    vi.advanceTimersByTime(IFRAME_API_TIMEOUT_MS);

    await expect(attempt).rejects.toThrow();
  });
});
