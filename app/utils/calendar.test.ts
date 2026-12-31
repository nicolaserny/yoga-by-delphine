import {
  buildIcs,
  getCalendarEvent,
  getGoogleCalendarUrl,
  getUpcomingCalendarEvent,
  getOutlookCalendarUrl,
  type CalendarEvent,
} from "./calendar";
import type { YogaProduct } from "~/models/courses.server";

const course = (overrides: Partial<YogaProduct> = {}): YogaProduct => ({
  id: "gid://shopify/Product/1",
  type: "REGULAR",
  title: "Yoga vinyasa",
  duration: "1h30",
  description: "Tout niveau",
  datetime: "12/01/2027 à 19:00",
  price: 10,
  category: "online",
  shopifyId: "gid://shopify/ProductVariant/42",
  ...overrides,
});

const getEvent = (overrides?: Partial<YogaProduct>) =>
  getCalendarEvent(course(overrides)) as CalendarEvent;

const unfold = (ics: string) => ics.replace(/\r\n /g, "");

describe("getCalendarEvent", () => {
  it("reads the class time as Paris time, in winter and in summer", () => {
    expect(getEvent()).toMatchObject({
      id: "42",
      title: "Yoga vinyasa avec Delphine Leblanc",
      location: "Zoom",
      url: "https://www.yogabydelphine.com/schedule#online",
      start: new Date("2027-01-12T18:00:00Z"),
      end: new Date("2027-01-12T19:30:00Z"),
      durationMinutes: 90,
    });
    expect(getEvent({ datetime: "15/06/2027 à 09:30" }).start).toEqual(
      new Date("2027-06-15T07:30:00Z"),
    );
  });

  it.each([undefined, "variable", "0 min"])(
    "falls back to one hour when the duration is %s",
    (duration) => {
      const event = getEvent({ duration });
      expect(event.end).toEqual(new Date("2027-01-12T19:00:00Z"));
      expect(event.durationMinutes).toBeUndefined();
    },
  );

  it("gives the address and the membership notice for studio classes", () => {
    const event = getEvent({ category: "studio" });
    expect(event.location).toBe(
      "Asepgi92, 64 promenade du Verger, 92130 Issy-les-Moulineaux",
    );
    expect(event.notice).toMatch(/adhérents de l'association Asepgi92/);
    expect(event.description).not.toMatch(/Zoom|Annulation/);
  });

  it("supports classes in the park", () => {
    expect(getEvent({ category: "park" }).location).toMatch(
      /Parc André Citroën/,
    );
  });

  it("returns null for anything without a class time", () => {
    expect(getEvent({ type: "CARD", datetime: "Carte 5 cours" })).toBeNull();
    expect(getEvent({ type: "SUBSCRIPTION", datetime: "01/2027" })).toBeNull();
    expect(getEvent({ category: "other_private" })).toBeNull();
    expect(getEvent({ datetime: "bientôt" })).toBeNull();
    expect(getEvent({ datetime: new Date() })).toBeNull();
  });
});

describe("getUpcomingCalendarEvent", () => {
  it("keeps a class until it ends", () => {
    const at = (now: string) =>
      getUpcomingCalendarEvent(course(), new Date(now));
    expect(at("2027-01-12T19:29:00Z")).not.toBeNull();
    expect(at("2027-01-12T19:30:00Z")).toBeNull();
  });
});

describe("calendar links", () => {
  it("pre-fills a Google Calendar event", () => {
    const url = new URL(getGoogleCalendarUrl(getEvent()));
    expect(url.origin + url.pathname).toBe(
      "https://calendar.google.com/calendar/render",
    );
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      action: "TEMPLATE",
      text: "Yoga vinyasa avec Delphine Leblanc",
      dates: "20270112T180000Z/20270112T193000Z",
      location: "Zoom",
    });
  });

  it("pre-fills an Outlook event, without + signs for spaces", () => {
    const href = getOutlookCalendarUrl(getEvent());
    expect(href).not.toContain("+");
    expect(Object.fromEntries(new URL(href).searchParams)).toMatchObject({
      subject: "Yoga vinyasa avec Delphine Leblanc",
      startdt: "2027-01-12T18:00:00.000Z",
      enddt: "2027-01-12T19:30:00.000Z",
    });
  });

  it("keeps special characters of the title inside their parameter", () => {
    const title = "Yoga & balles #1?action=x";
    const url = new URL(getGoogleCalendarUrl(getEvent({ title })));
    expect(url.searchParams.get("text")).toBe(`${title} avec Delphine Leblanc`);
    expect(url.searchParams.getAll("action")).toEqual(["TEMPLATE"]);
    expect(url.hash).toBe("");
  });
});

describe("buildIcs", () => {
  const now = new Date("2027-01-01T12:00:00Z");

  it("describes the class in UTC with a stable UID", () => {
    const lines = unfold(buildIcs(getEvent(), now)).split("\r\n");
    expect(lines).toEqual(
      expect.arrayContaining([
        "BEGIN:VCALENDAR",
        "UID:42@yogabydelphine.com",
        "DTSTAMP:20270101T120000Z",
        "DTSTART:20270112T180000Z",
        "DTEND:20270112T193000Z",
        "SUMMARY:Yoga vinyasa avec Delphine Leblanc",
        "LOCATION:Zoom",
      ]),
    );
  });

  it("escapes text so that it cannot add lines or fields", () => {
    const ics = unfold(
      buildIcs(
        getEvent({ description: "Tapis, brique; \\ sangle\r\nATTENDEE:x" }),
        now,
      ),
    );
    expect(ics).toContain(
      String.raw`DESCRIPTION:Tapis\, brique\; \\ sangle\nATTENDEE:x\n`,
    );
    expect(ics).not.toMatch(/^ATTENDEE/m);
  });

  it("drops control characters and unusual line breaks", () => {
    const description = "a\u0000b\u2028c\u0085d";
    expect(unfold(buildIcs(getEvent({ description }), now))).toContain(
      String.raw`DESCRIPTION:ab\nc\nd\n`,
    );
  });

  it("folds lines at 75 bytes and ends them with CRLF", () => {
    const ics = buildIcs(getEvent({ description: "é".repeat(200) }), now);
    const encoder = new TextEncoder();
    for (const line of ics.split("\r\n")) {
      expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
    }
    expect(unfold(ics)).toContain("é".repeat(200));
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
});
