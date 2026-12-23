import YogaBallesRoute from "./yoga-balles";
import { render, screen, within } from "~/../test/test-utils";

const renderPage = async () => {
  const result = render(<YogaBallesRoute />, { path: "/yoga-balles" });
  await screen.findByRole("heading", { name: /^yoga-balles$/i, level: 1 });
  return result;
};

describe("YogaBallesRoute", () => {
  it("renders the page title", async () => {
    await renderPage();
    expect(
      screen.getByRole("heading", { name: /^yoga-balles$/i, level: 1 }),
    ).toBeVisible();
  });

  it("links to the schedule and to the equipment section", async () => {
    await renderPage();
    expect(
      screen.getByRole("link", { name: /voir le programme/i }),
    ).toHaveAttribute("href", "/schedule");
    expect(screen.getByRole("link", { name: /le matériel/i })).toHaveAttribute(
      "href",
      "#materiel",
    );
    expect(
      screen.getByRole("region", { name: /matériel nécessaire/i }),
    ).toHaveAttribute("id", "materiel");
  });

  it("lists the six benefits", async () => {
    await renderPage();
    const benefits = screen.getByRole("region", {
      name: /les bienfaits du yoga-balles/i,
    });
    expect(within(benefits).getAllByRole("listitem")).toHaveLength(6);
    expect(
      within(benefits).getByText(/améliorer votre posture/i),
    ).toBeVisible();
  });

  it("lists the equipment with everyday fallbacks", async () => {
    await renderPage();
    const equipment = screen.getByRole("region", {
      name: /matériel nécessaire/i,
    });
    const items = within(equipment).getAllByRole("listitem");
    expect(items).toHaveLength(6);
    expect(
      within(equipment)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "Une paire de balles Yoga Tune Up régulières",
      "Une balle Alpha",
      "Un ballon Coregeous",
      "Un bloc",
      "Une sangle",
      "Une couverture",
    ]);
    expect(
      within(equipment).getByText(/à défaut : un livre épais/i),
    ).toBeVisible();
    // The icons are decorative.
    expect(within(equipment).queryAllByRole("img")).toHaveLength(0);
  });

  it("links to the shops, announcing the new tab", async () => {
    await renderPage();
    const shops = screen.getByRole("region", {
      name: /où acheter le matériel/i,
    });
    expect(
      within(shops).getByRole("link", {
        name: /nouveau yoga \(nouvel onglet\)/i,
      }),
    ).toHaveAttribute(
      "href",
      "https://nouveauyoga.com/products/troussededepartyogaballes",
    );
    expect(
      within(shops).getByRole("link", { name: /ballon coregeous/i }),
    ).toHaveAttribute("href", "https://www.amazon.fr/dp/B00NQIUI96");
    expect(within(shops).getAllByRole("link")).toHaveLength(6);
  });

  it("describes the illustration", async () => {
    await renderPage();
    expect(screen.getByRole("img")).toHaveAccessibleName(
      /deux balles de massage/i,
    );
  });

  it("opens every external link safely", async () => {
    const { container } = await renderPage();

    const externalLinks =
      container.querySelectorAll<HTMLAnchorElement>('a[target="_blank"]');
    // Jill Miller, two shops and four Amazon products.
    expect(externalLinks).toHaveLength(7);
    for (const link of externalLinks) {
      expect(link.rel).toContain("noreferrer");
      expect(link.rel).toContain("noopener");
    }
  });
});
