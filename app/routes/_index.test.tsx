import Index from "./_index";
import { render, screen } from "~/../test/test-utils";

describe("Index", () => {
  it("renders the landing heading and primary call to action", async () => {
    render(<Index />, { path: "/" });
    expect(
      await screen.findByRole("heading", {
        name: /le yoga qui vous fait bouger, respirer et briller/i,
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: /réserver votre cours/i }),
    ).toBeVisible();
  });

  it("lazy-loads the below-the-fold illustrations with reserved dimensions", async () => {
    render(<Index />, { path: "/" });
    const hatha = await screen.findByRole("img", {
      name: "Illustration Hatha yoga",
    });
    expect(hatha).toHaveAttribute("loading", "lazy");
    expect(hatha).toHaveAttribute("width", "386");
    expect(hatha).toHaveAttribute("height", "349");
    expect(hatha.getAttribute("src")).toMatch(/hatha-yoga.*\.svg/);
  });
});
