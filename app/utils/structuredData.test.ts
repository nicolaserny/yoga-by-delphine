import {
  getBusinessStructuredData,
  getCourseEventsStructuredData,
  parseDurationMinutes,
  parseParisCourseDate,
  socialProfiles,
} from "./structuredData";
import type { YogaProduct } from "~/models/courses.server";

const course = (overrides: Partial<YogaProduct>): YogaProduct => ({
  id: "gid://shopify/Product/1",
  type: "REGULAR",
  title: "Yoga vinyasa",
  duration: "1 heure",
  description: "Tout niveau",
  datetime: "12/01/2027 à 19:00",
  price: 10,
  category: "online",
  shopifyId: "gid://shopify/ProductVariant/1",
  ...overrides,
});

const now = new Date("2027-01-01T12:00:00Z");

type EventLd = Record<string, unknown> & {
  location: Record<string, unknown>;
};

const getEvents = (courses: YogaProduct[]) =>
  (getCourseEventsStructuredData(courses, now)?.["@graph"] ?? []) as EventLd[];

describe("parseParisCourseDate", () => {
  it("uses the Paris winter offset", () => {
    expect(parseParisCourseDate("12/01/2027 à 19:00")).toEqual({
      iso: "2027-01-12T19:00:00+01:00",
      instant: new Date("2027-01-12T18:00:00Z"),
    });
  });

  it("uses the Paris summer offset", () => {
    expect(parseParisCourseDate("15/06/2027 à 09:30")?.iso).toBe(
      "2027-06-15T09:30:00+02:00",
    );
  });

  it("rejects malformed or impossible dates", () => {
    expect(parseParisCourseDate("03/2027")).toBeNull();
    expect(parseParisCourseDate("31/02/2027 à 10:00")).toBeNull();
  });
});

describe("parseDurationMinutes", () => {
  it.each([
    ["1 heure", 60],
    ["2 heures", 120],
    ["1h30", 90],
    ["60 min", 60],
    ["75 minutes", 75],
  ])("reads %s as %i minutes", (duration, minutes) => {
    expect(parseDurationMinutes(duration)).toBe(minutes);
  });

  it("returns undefined when the duration is missing or unknown", () => {
    expect(parseDurationMinutes(undefined)).toBeUndefined();
    expect(parseDurationMinutes("variable")).toBeUndefined();
    expect(parseDurationMinutes("99999999999999999 min")).toBeUndefined();
  });
});

describe("getCourseEventsStructuredData", () => {
  it("describes an online class with a virtual location and an offer", () => {
    const [event] = getEvents([course({})]);
    expect(event).toMatchObject({
      "@type": "Event",
      name: "Yoga vinyasa en ligne avec Delphine Leblanc",
      description:
        "Cours de yoga vinyasa en direct sur Zoom avec Delphine Leblanc. Tout niveau.",
      startDate: "2027-01-12T19:00:00+01:00",
      endDate: "2027-01-12T20:00:00+01:00",
      eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
      eventStatus: "https://schema.org/EventScheduled",
      location: {
        "@type": "VirtualLocation",
        url: "https://www.yogabydelphine.com/schedule#online",
      },
      offers: { "@type": "Offer", price: 10, priceCurrency: "EUR" },
    });
  });

  it("describes a studio class at the Issy-les-Moulineaux address, without an offer", () => {
    const [event] = getEvents([course({ category: "studio" })]);
    expect(event.eventAttendanceMode).toBe(
      "https://schema.org/OfflineEventAttendanceMode",
    );
    expect(event.location).toMatchObject({
      "@type": "Place",
      address: {
        streetAddress: "64 promenade du Verger",
        addressLocality: "Issy-les-Moulineaux",
        postalCode: "92130",
      },
    });
    expect(event).not.toHaveProperty("offers");
  });

  it("leaves out past classes, cards, subscriptions and other categories", () => {
    const events = getEvents([
      course({ datetime: "20/12/2026 à 19:00" }),
      course({ type: "CARD", datetime: "Carte 5 cours" }),
      course({ type: "SUBSCRIPTION", datetime: "02/2027" }),
      course({ category: "park" }),
      course({ category: "other_private" }),
    ]);
    expect(events).toEqual([]);
  });

  it("sorts upcoming classes by start date", () => {
    const events = getEvents([
      course({ title: "Hatha yoga", datetime: "20/01/2027 à 18:30" }),
      course({ title: "Yoga doux", datetime: "08/01/2027 à 09:30" }),
    ]);
    expect(events.map((event) => event.startDate)).toEqual([
      "2027-01-08T09:30:00+01:00",
      "2027-01-20T18:30:00+01:00",
    ]);
  });

  it("omits endDate when the duration is unknown", () => {
    const [event] = getEvents([course({ duration: undefined })]);
    expect(event).not.toHaveProperty("endDate");
  });

  it("returns null when there is no upcoming class", () => {
    expect(getCourseEventsStructuredData([], now)).toBeNull();
  });
});

describe("getBusinessStructuredData", () => {
  it("links the social profiles and has no opening hours", () => {
    const business = getBusinessStructuredData();
    expect(business).toMatchObject({
      "@type": "LocalBusiness",
      name: "Yoga by Delphine",
      sameAs: socialProfiles,
      address: { addressLocality: "Issy-les-Moulineaux" },
    });
    expect(business).not.toHaveProperty("openingHoursSpecification");
    expect(business).not.toHaveProperty("telephone");
    expect(business.founder).toEqual({
      "@id": "https://www.yogabydelphine.com/about#delphine",
    });
  });
});
