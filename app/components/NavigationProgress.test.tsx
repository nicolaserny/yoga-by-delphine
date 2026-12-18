import { act } from "@testing-library/react";
import { Form } from "react-router";
import NavigationProgress from "./NavigationProgress";
import { render, screen, userEvent } from "~/../test/test-utils";

function Page() {
  return (
    <>
      <NavigationProgress />
      <Form action="/api/checkout" method="POST">
        <button type="submit">Acheter</button>
      </Form>
    </>
  );
}

function firePageShow(persisted: boolean) {
  const event = new Event("pageshow");
  Object.defineProperty(event, "persisted", { value: persisted });
  act(() => {
    window.dispatchEvent(event);
  });
}

describe("NavigationProgress", () => {
  const extraRoutes = [
    { path: "/api/checkout", action: () => new Promise<never>(() => {}) },
  ];

  it("shows the progress bar while a submission is pending", async () => {
    const user = userEvent.setup();
    render(<Page />, { extraRoutes });
    expect(screen.queryByRole("progressbar")).toBeNull();
    await user.click(await screen.findByRole("button", { name: /acheter/i }));
    expect(await screen.findByRole("progressbar")).toBeVisible();
  });

  it("hides the stale progress bar when restored from the bfcache", async () => {
    const user = userEvent.setup();
    render(<Page />, { extraRoutes });
    await user.click(await screen.findByRole("button", { name: /acheter/i }));
    expect(await screen.findByRole("progressbar")).toBeVisible();

    firePageShow(true);

    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("ignores a regular pageshow that is not a bfcache restore", async () => {
    const user = userEvent.setup();
    render(<Page />, { extraRoutes });
    await user.click(await screen.findByRole("button", { name: /acheter/i }));
    expect(await screen.findByRole("progressbar")).toBeVisible();

    firePageShow(false);

    expect(screen.getByRole("progressbar")).toBeVisible();
  });
});
