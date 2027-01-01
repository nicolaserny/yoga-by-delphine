import AddToCalendar from "./addToCalendar";
import { render, screen, userEvent, waitFor } from "~/../test/test-utils";
import type { YogaProduct } from "~/models/courses.server";
import { type CalendarEvent, getCalendarEvent } from "~/utils/calendar";

const course: YogaProduct = {
  id: "gid://shopify/Product/1",
  type: "REGULAR",
  title: "Yoga vinyasa",
  duration: "1 heure",
  description: "Tout niveau",
  datetime: "12/01/2027 à 19:00",
  price: 10,
  category: "online",
  shopifyId: "gid://shopify/ProductVariant/42",
};

async function openMenu(overrides: Partial<YogaProduct> = {}) {
  const user = userEvent.setup();
  render(
    <AddToCalendar
      courseTitle={course.title}
      date={new Date(2027, 0, 12, 19, 0)}
      event={getCalendarEvent({ ...course, ...overrides }) as CalendarEvent}
    />,
  );
  const button = await screen.findByRole("button", {
    name: "Ajouter à l'agenda : Yoga vinyasa, mardi 12 janvier à 19h00",
  });
  expect(button).toHaveAttribute("aria-expanded", "false");
  await user.click(button);
  expect(
    await screen.findByRole("dialog", { name: "Ajouter à l'agenda" }),
  ).toHaveAccessibleDescription(/ne réserve pas votre place/);
  return { user, button };
}

describe("AddToCalendar", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("offers Google, Outlook and an .ics file", async () => {
    const { button } = await openMenu();
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("link", { name: "Google Agenda (nouvel onglet)" }),
    ).toHaveAttribute(
      "href",
      expect.stringContaining("dates=20270112T180000Z%2F20270112T190000Z"),
    );
    expect(
      screen.getByRole("link", { name: "Outlook.com (nouvel onglet)" }),
    ).toHaveAttribute(
      "href",
      expect.stringMatching(/^https:\/\/outlook\.live\.com\//),
    );
    expect(
      screen.getByRole("link", { name: /apple et autres agendas/i }),
    ).toHaveAttribute("href", "/api/calendar/42.ics");
    expect(screen.getByText(/19h00 – 20h00/)).toBeInTheDocument();
    expect(screen.getByText(/ne réserve pas votre place/i)).toBeInTheDocument();
  });

  it("does not show an end time when the duration is unknown", async () => {
    await openMenu({ duration: undefined });
    expect(screen.getByText(/12 janvier, 19h00$/)).toBeInTheDocument();
  });

  it("closes after a calendar is chosen", async () => {
    const { user, button } = await openMenu();
    const link = screen.getByRole("link", { name: /google agenda/i });
    link.addEventListener("click", (event) => event.preventDefault());
    await user.click(link);
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("closes with Escape and gives the focus back to the button", async () => {
    const { user, button } = await openMenu();
    await user.keyboard("{Escape}");
    expect(button).toHaveAttribute("aria-expanded", "false");
    // The focus comes back once the closing transition is over.
    await waitFor(() => expect(button).toHaveFocus());
  });

  it.each([
    ["under the button", 900, 100, { top: "152px", right: "100px" }],
    [
      "above it at the bottom of the screen",
      900,
      800,
      { top: "auto", right: "100px" },
    ],
    [
      "beside it on a phone in landscape",
      340,
      150,
      { top: "32px", right: "152px" },
    ],
  ])("opens the menu %s", async (_, height, buttonTop, expected) => {
    vi.stubGlobal("innerHeight", height);
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
      844,
    );
    vi.spyOn(
      HTMLButtonElement.prototype,
      "getBoundingClientRect",
    ).mockReturnValue(new DOMRect(700, buttonTop, 44, 44));
    await openMenu();
    const panel = screen.getByRole("list").parentElement as HTMLElement;
    expect({
      top: panel.style.getPropertyValue("--menu-top"),
      right: panel.style.getPropertyValue("--menu-right"),
    }).toEqual(expected);
  });
});
