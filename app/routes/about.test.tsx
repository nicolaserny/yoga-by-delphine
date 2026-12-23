import AboutRoute from "./about";
import { render, screen, within } from "~/../test/test-utils";
import { images } from "~/images";

describe("AboutRoute", () => {
  it("renders the page title", async () => {
    render(<AboutRoute />, { path: "/about" });
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /je suis delphine, professeur de yoga/i,
      }),
    ).toBeVisible();
  });

  it("links to the schedule", async () => {
    render(<AboutRoute />, { path: "/about" });
    expect(
      await screen.findByRole("link", { name: /voir le programme/i }),
    ).toHaveAttribute("href", "/schedule");
  });

  it("lists influences and trainings in labelled sections", async () => {
    render(<AboutRoute />, { path: "/about" });

    const influences = await screen.findByRole("region", {
      name: /mes influences actuelles/i,
    });
    expect(within(influences).getAllByRole("listitem")).toHaveLength(6);
    expect(
      within(influences).getByText(/hatha yoga, vinyasa yoga/i),
    ).toBeVisible();

    const formations = screen.getByRole("region", { name: /mes formations/i });
    expect(within(formations).getAllByRole("listitem")).toHaveLength(6);
    expect(
      within(formations).getByRole("link", { name: /lyt yoga/i }),
    ).toHaveAttribute("href", "https://lytyoga.com/teacher-training/");
  });

  it("describes every photo of Delphine once", async () => {
    render(<AboutRoute />, { path: "/about" });
    await screen.findByRole("heading", { level: 1 });

    const names = screen
      .getAllByRole("img")
      .map((img) => img.getAttribute("alt"));
    expect(names).toEqual([
      images["profile-4"].alt,
      images["profile-2"].alt,
      images["profile-3"].alt,
    ]);
    expect(screen.getByAltText(/posture de l'arbre/i)).toHaveAttribute(
      "fetchpriority",
      "high",
    );
    expect(screen.queryByAltText("Photo de Delphine")).not.toBeInTheDocument();
  });

  it("opens every external link safely", async () => {
    const { container } = render(<AboutRoute />, { path: "/about" });
    await screen.findByRole("heading", { level: 1 });

    const externalLinks =
      container.querySelectorAll<HTMLAnchorElement>('a[target="_blank"]');
    expect(externalLinks.length).toBeGreaterThan(0);
    for (const link of externalLinks) {
      expect(link.rel).toContain("noreferrer");
      expect(link.rel).toContain("noopener");
    }
  });
});
