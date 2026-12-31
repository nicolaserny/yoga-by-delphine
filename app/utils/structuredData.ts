import type { YogaProduct } from "~/models/courses.server";
import { siteUrl } from "~/utils/seo";

// Schema.org structured data (JSON-LD) for the business and the classes
// (event rich results). Delphine's Person data lives on /about (ProfilePage).

const businessName = "Yoga by Delphine";
export const teacherName = "Delphine Leblanc";
export const businessId = `${siteUrl}/#business`;
// Same @id as the Person described on /about (ProfilePage).
const teacherId = `${siteUrl}/about#delphine`;
export const scheduleUrl = `${siteUrl}/schedule`;
const logoUrl = `${siteUrl}/ogimage.png`;

export const socialProfiles = [
  "https://www.instagram.com/delphineleblancyoga/",
  "https://www.youtube.com/@delphineleblancyoga",
  "https://www.facebook.com/delphineleblancyoga",
];

export const studioAddress = {
  "@type": "PostalAddress",
  streetAddress: "64 promenade du Verger",
  addressLocality: "Issy-les-Moulineaux",
  postalCode: "92130",
  addressRegion: "Île-de-France",
  addressCountry: "FR",
};

type JsonLd = Record<string, unknown>;

export function getBusinessStructuredData(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": businessId,
    name: businessName,
    description:
      "Cours de yoga en ligne sur Zoom et en studio à Issy-les-Moulineaux : hatha, vinyasa, yoga doux, yoga-balles et yoga pour runner.",
    url: siteUrl,
    image: logoUrl,
    logo: logoUrl,
    address: studioAddress,
    areaServed: [
      { "@type": "City", name: "Issy-les-Moulineaux" },
      { "@type": "City", name: "Boulogne-Billancourt" },
      { "@type": "City", name: "Paris" },
    ],
    founder: { "@id": teacherId },
    sameAs: socialProfiles,
    priceRange: "€€",
  };
}

const courseDatePattern = /^(\d{2})\/(\d{2})\/(\d{4}) à (\d{2}):(\d{2})$/;

/** "+01:00" in winter, "+02:00" in summer: the Paris offset at that instant. */
function getParisOffset(utcGuess: Date): string {
  const zoneName = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Paris",
    timeZoneName: "longOffset",
  })
    .formatToParts(utcGuess)
    .find((part) => part.type === "timeZoneName")?.value;
  const offset = zoneName?.replace("GMT", "");
  return offset ? offset : "+00:00";
}

function toOffsetMinutes(offset: string): number {
  const [, sign, hours, minutes] = /^([+-])(\d{2}):(\d{2})$/.exec(offset) ?? [];
  if (!sign) return 0;
  const total = Number(hours) * 60 + Number(minutes);
  return sign === "-" ? -total : total;
}

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * Course dates come from Shopify as Paris wall-clock time ("dd/MM/yyyy à HH:mm").
 * Returns the ISO 8601 date with its Paris offset and the matching instant.
 */
export function parseParisCourseDate(
  datetime: string,
): { iso: string; instant: Date } | null {
  const match = courseDatePattern.exec(datetime.trim());
  if (!match) return null;
  const [, day, month, year, hours, minutes] = match.map(Number);
  const wallClockAsUtc = Date.UTC(year, month - 1, day, hours, minutes);
  const check = new Date(wallClockAsUtc);
  if (check.getUTCDate() !== day || check.getUTCMonth() !== month - 1) {
    return null;
  }
  const offset = getParisOffset(check);
  const instant = new Date(wallClockAsUtc - toOffsetMinutes(offset) * 60_000);
  const iso = `${year}-${pad(month)}-${pad(day)}T${pad(hours)}:${pad(minutes)}:00${offset}`;
  return { iso, instant };
}

const maxDurationMinutes = 24 * 60;

function readDurationMinutes(duration: string): number | undefined {
  const hours = /(\d+)\s*h(?:eures?)?\s*(\d+)?/i.exec(duration);
  if (hours) return Number(hours[1]) * 60 + Number(hours[2] ?? 0);
  const minutes = /(\d+)\s*min/i.exec(duration);
  return minutes ? Number(minutes[1]) : undefined;
}

/**
 * "1 heure", "1h30", "60 min", "75 minutes" → minutes; undefined if unknown.
 * More than a day is a typo: a huge value would make an invalid end date.
 */
export function parseDurationMinutes(duration?: string): number | undefined {
  const minutes = duration ? readDurationMinutes(duration) : undefined;
  return minutes && minutes > maxDurationMinutes ? undefined : minutes;
}

function formatParisEnd(startIso: string, durationMinutes: number): string {
  // Shift the wall-clock time and keep the start's offset: classes never
  // straddle a daylight-saving change (they happen in the day or evening).
  const offset = startIso.slice(-6);
  const wallClock = new Date(`${startIso.slice(0, 19)}Z`);
  const end = new Date(wallClock.getTime() + durationMinutes * 60_000);
  return `${end.toISOString().slice(0, 19)}${offset}`;
}

function getCourseDescription(course: YogaProduct, isOnline: boolean): string {
  const where = isOnline
    ? "en direct sur Zoom"
    : "en studio à Issy-les-Moulineaux";
  const summary = `Cours de ${course.title.toLowerCase()} ${where} avec ${teacherName}.`;
  const details = course.description.trim().replace(/\.$/, "");
  return details ? `${summary} ${details}.` : summary;
}

function getCourseEvent(course: YogaProduct, start: { iso: string }): JsonLd {
  const isOnline = course.category === "online";
  const durationMinutes = parseDurationMinutes(course.duration);
  return {
    "@type": "Event",
    name: isOnline
      ? `${course.title} en ligne avec ${teacherName}`
      : `${course.title} à Issy-les-Moulineaux avec ${teacherName}`,
    description: getCourseDescription(course, isOnline),
    startDate: start.iso,
    ...(durationMinutes
      ? { endDate: formatParisEnd(start.iso, durationMinutes) }
      : {}),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: isOnline
      ? "https://schema.org/OnlineEventAttendanceMode"
      : "https://schema.org/OfflineEventAttendanceMode",
    location: isOnline
      ? { "@type": "VirtualLocation", url: `${scheduleUrl}#online` }
      : {
          "@type": "Place",
          name: "Asepgi92",
          address: studioAddress,
        },
    image: [logoUrl],
    inLanguage: "fr",
    organizer: { "@type": "Organization", name: businessName, url: siteUrl },
    performer: { "@type": "Person", name: teacherName },
    // Studio classes are booked through the Asepgi92 association, not on the
    // site, so only online classes carry an offer.
    ...(isOnline
      ? {
          offers: {
            "@type": "Offer",
            price: course.price,
            priceCurrency: "EUR",
            availability: "https://schema.org/InStock",
            url: `${scheduleUrl}#online`,
          },
        }
      : {}),
  };
}

/** One Event per upcoming dated class (online or studio), soonest first. */
export function getCourseEventsStructuredData(
  courses: ReadonlyArray<YogaProduct>,
  now: Date = new Date(),
): JsonLd | null {
  const events = courses
    .filter(
      (course) =>
        course.type === "REGULAR" &&
        (course.category === "online" || course.category === "studio") &&
        typeof course.datetime === "string",
    )
    .map((course) => ({
      course,
      start: parseParisCourseDate(course.datetime as string),
    }))
    .filter(
      (
        entry,
      ): entry is {
        course: YogaProduct;
        start: { iso: string; instant: Date };
      } => entry.start !== null && entry.start.instant > now,
    )
    .sort((a, b) => a.start.instant.getTime() - b.start.instant.getTime())
    .map(({ course, start }) => getCourseEvent(course, start));

  return events.length > 0
    ? { "@context": "https://schema.org", "@graph": events }
    : null;
}
