import ScheduleRoute from "./schedule";
import { coursesFixture } from "~/../test/fixtures/courses";
import { render, screen, userEvent, within } from "~/../test/test-utils";

const bookableRegularCoursesCount = coursesFixture.filter(
  (course) => course.type === "REGULAR" && course.category !== "studio",
).length;

describe("ScheduleRoute", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders the page title", async () => {
    render(<ScheduleRoute />, {
      path: "/schedule",
      loader: () => coursesFixture,
    });
    expect(
      await screen.findByRole("heading", {
        name: /programme des cours de yoga/i,
      }),
    ).toBeVisible();
  });

  it("renders online and studio sections", async () => {
    render(<ScheduleRoute />, {
      path: "/schedule",
      loader: () => coursesFixture,
    });
    expect(
      await screen.findByRole("heading", { name: /en ligne/i }),
    ).toBeVisible();
    expect(screen.getByRole("heading", { name: /en studio/i })).toBeVisible();
    expect(screen.getByRole("heading", { name: /autres/i })).toBeVisible();
  });

  it("keeps the course counter out of the section headings", async () => {
    render(<ScheduleRoute />, {
      path: "/schedule",
      loader: () => coursesFixture,
    });
    // Search engines read the heading's text content, aria-hidden included.
    expect(
      (await screen.findByRole("heading", { name: /en ligne/i })).textContent,
    ).toBe("En ligne");
    expect(
      screen.getByRole("heading", { name: /en studio/i }).textContent,
    ).toBe("En studio");
  });

  it("shows courses in their respective sections", async () => {
    render(<ScheduleRoute />, {
      path: "/schedule",
      loader: () => coursesFixture,
    });
    expect(
      await screen.findByText(/Cours de hatha yoga pour tous niveaux/i),
    ).toBeVisible();
    expect(screen.getByText(/Vinyasa flow dynamique/i)).toBeVisible();
  });

  it("shows buy buttons with correct labels for bookable regular courses", async () => {
    render(<ScheduleRoute />, {
      path: "/schedule",
      loader: () => coursesFixture,
    });
    const buttons = await screen.findAllByRole("button", { name: /réserver/i });
    expect(buttons.length).toBe(bookableRegularCoursesCount);
  });

  it("shows the same no courses message in every empty section", async () => {
    render(<ScheduleRoute />, { path: "/schedule", loader: () => [] });
    await screen.findByRole("heading", {
      name: /programme des cours de yoga/i,
    });
    const messages = screen.getAllByText(/aucun cours pour le moment/i);
    expect(messages).toHaveLength(3);
  });

  it("shows studio courses without price nor buy button, with the association link", async () => {
    render(<ScheduleRoute />, {
      path: "/schedule",
      loader: () => coursesFixture,
    });
    const studio = within(
      (await screen.findByRole("heading", { name: /en studio/i })).closest(
        "section",
      ) as HTMLElement,
    );
    expect(studio.getByText(/Vinyasa flow dynamique/i)).toBeVisible();
    expect(
      studio.queryByRole("button", { name: /réserver|acheter/i }),
    ).toBeNull();
    expect(studio.queryByText("€", { exact: false })).toBeNull();
    expect(
      studio.getByRole("link", { name: /s'inscrire sur asepgi92\.fr/i }),
    ).toHaveAttribute("href", "https://asepgi92.fr/yoga/");
    expect(
      studio.getByRole("link", { name: /demander un cours d'essai/i }),
    ).toHaveAttribute("href", "/contact");
  });

  it("keeps the association registration visible when there are no studio courses", async () => {
    render(<ScheduleRoute />, {
      path: "/schedule",
      loader: () =>
        coursesFixture.filter((course) => course.category !== "studio"),
    });
    const studio = within(
      (await screen.findByRole("heading", { name: /en studio/i })).closest(
        "section",
      ) as HTMLElement,
    );
    expect(
      studio.getByText(
        /inscription à l'année auprès de l'association asepgi92/i,
      ),
    ).toBeVisible();
    expect(
      studio.getByRole("link", { name: /s'inscrire sur asepgi92\.fr/i }),
    ).toBeVisible();
    expect(studio.getByText(/aucun cours pour le moment/i)).toBeVisible();
  });

  it("does not offer to add past classes to a calendar", async () => {
    vi.setSystemTime(new Date("2025-03-16T12:00:00Z"));
    render(<ScheduleRoute />, {
      path: "/schedule",
      loader: () => coursesFixture,
    });
    const buttons = await screen.findAllByRole("button", {
      name: /ajouter à l'agenda/i,
    });
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveTextContent("Ajouter à l'agenda");
  });

  it("offers to add dated classes to a calendar, not subscriptions", async () => {
    vi.setSystemTime(new Date("2025-03-01T12:00:00Z"));
    render(<ScheduleRoute />, {
      path: "/schedule",
      loader: () => coursesFixture,
    });
    const buttons = await screen.findAllByRole("button", {
      name: /ajouter à l'agenda/i,
    });
    expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual([
      "Ajouter à l'agenda : Hatha Yoga, samedi 15 mars à 09h00",
      "Ajouter à l'agenda : Vinyasa, jeudi 20 mars à 18h30",
    ]);
  });

  it("groups courses by month with the subscription first", async () => {
    render(<ScheduleRoute />, {
      path: "/schedule",
      loader: () => coursesFixture,
    });
    const online = within(
      (await screen.findByRole("heading", { name: /en ligne/i })).closest(
        "section",
      ) as HTMLElement,
    );
    expect(online.getByRole("heading", { name: /mars 2025/i })).toBeVisible();
    const titles = online
      .getAllByRole("heading", { level: 4 })
      .map((heading) => heading.textContent);
    expect(titles[0]).toMatch(/abonnement mars/i);
    expect(titles[1]).toMatch(/hatha yoga/i);
  });

  it("filters sections with the category chips", async () => {
    const user = userEvent.setup();
    render(<ScheduleRoute />, {
      path: "/schedule",
      loader: () => coursesFixture,
    });
    const onlineChip = await screen.findByRole("button", { name: "En ligne" });
    await user.click(onlineChip);
    expect(onlineChip).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("heading", { name: /en ligne/i })).toBeVisible();
    expect(screen.queryByRole("heading", { name: /en studio/i })).toBeNull();
    expect(screen.queryByRole("heading", { name: /autres/i })).toBeNull();
  });
});
