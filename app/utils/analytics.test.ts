import { getPlausibleScript } from "./analytics";

function runScriptOn(hostname: string) {
  const fakeWindow: {
    location: { hostname: string };
    plausible?: ((evt: string) => void) & { q?: IArguments[] };
  } = { location: { hostname } };
  const fakeDocument = document.implementation.createHTMLDocument();
  new Function("window", "document", getPlausibleScript())(
    fakeWindow,
    fakeDocument,
  );
  return {
    plausible: fakeWindow.plausible,
    script: fakeDocument.head.querySelector("script"),
  };
}

describe("getPlausibleScript", () => {
  it("loads Plausible and queues events on the production host", () => {
    const { plausible, script } = runScriptOn("www.yogabydelphine.com");

    expect(script?.getAttribute("src")).toBe(
      "https://plausible.io/js/plausible.js",
    );
    expect(script?.getAttribute("data-domain")).toBe("yogabydelphine.com");
    plausible?.("Buy");
    expect(Array.from(plausible?.q?.[0] ?? [])).toEqual(["Buy"]);
  });

  it.each([
    "localhost",
    "127.0.0.1",
    "deploy-preview-42--yoga-by-delphine.netlify.app",
    "my-branch--yoga-by-delphine.netlify.app",
    "yoga-by-delphine.netlify.app",
  ])("does not track on %s", (hostname) => {
    const { plausible, script } = runScriptOn(hostname);

    expect(script).toBeNull();
    expect(plausible).toBeUndefined();
  });
});
