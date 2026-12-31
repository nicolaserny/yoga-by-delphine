import type { YogaProduct } from "~/models/courses.server";
import {
  parseDurationMinutes,
  parseParisCourseDate,
  scheduleUrl,
  studioAddress,
  teacherName,
} from "~/utils/structuredData";

export type CalendarEvent = {
  /** Numeric part of the Shopify variant id, used in the .ics URL and UID. */
  id: string;
  title: string;
  description: string;
  location: string;
  url: string;
  start: Date;
  end: Date;
  /** Undefined when Shopify gives no usable duration: `end` is then a guess. */
  durationMinutes?: number;
  /** Shown in the menu: what the visitor still has to do to attend. */
  notice: string;
};

export type ScheduledCourse = YogaProduct & {
  calendarEvent?: CalendarEvent | null;
};

const defaultDurationMinutes = 60;

const bookingNotice =
  "Pensez à réserver\u00a0: l'ajout à l'agenda ne réserve pas votre place.";
const cancellationNotice =
  "Annulation gratuite jusqu'à 24h avant le début du cours.";

function getVenue(course: YogaProduct) {
  switch (course.category) {
    case "online":
      return {
        location: "Zoom",
        url: `${scheduleUrl}#online`,
        notice: bookingNotice,
        details: ["Lien Zoom envoyé par email après réservation."],
      };
    case "studio":
      return {
        location: `Asepgi92, ${studioAddress.streetAddress}, ${studioAddress.postalCode} ${studioAddress.addressLocality}`,
        url: `${scheduleUrl}#studio`,
        notice: "Cours réservé aux adhérents de l'association Asepgi92.",
        details: [],
      };
    case "park":
      return {
        location: "Parc André Citroën, 75015 Paris",
        url: `${scheduleUrl}#other`,
        notice: bookingNotice,
        details: [],
      };
    default:
      return null;
  }
}

/**
 * Expects a course as returned by the Shopify model, with its raw Paris
 * date text. Returns null for anything without a class time (cards,
 * subscriptions, private lessons).
 */
export function getCalendarEvent(course: YogaProduct): CalendarEvent | null {
  if (course.type !== "REGULAR" || typeof course.datetime !== "string") {
    return null;
  }
  const venue = getVenue(course);
  const start = parseParisCourseDate(course.datetime)?.instant;
  const id = /\/(\d+)$/.exec(course.shopifyId)?.[1];
  if (!venue || !start || !id) return null;

  // `||`: a duration of 0 is as unusable as a missing one.
  const durationMinutes = parseDurationMinutes(course.duration) || undefined;
  const { details, ...venueFields } = venue;
  return {
    ...venueFields,
    id,
    title: `${course.title} avec ${teacherName}`,
    description: [
      course.description,
      ...details,
      venue.notice,
      ...(course.category === "studio" ? [] : [cancellationNotice]),
      venue.url,
    ]
      .filter(Boolean)
      .join("\n"),
    start,
    end: new Date(
      start.getTime() + (durationMinutes ?? defaultDurationMinutes) * 60_000,
    ),
    durationMinutes,
  };
}

/** Same, but null once the class is over: the schedule can still list it. */
export function getUpcomingCalendarEvent(
  course: YogaProduct,
  now: Date = new Date(),
): CalendarEvent | null {
  const event = getCalendarEvent(course);
  return event && event.end > now ? event : null;
}

/** "2027-01-12T18:00:00.000Z" → "20270112T180000Z" */
function formatUtc(date: Date): string {
  return date.toISOString().replace(/[-:]|\.\d{3}/g, "");
}

// Not URLSearchParams: it writes spaces as "+", which Outlook shows as is.
function buildUrl(base: string, params: Record<string, string>): string {
  const query = Object.entries(params)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join("&");
  return `${base}?${query}`;
}

export function getGoogleCalendarUrl(event: CalendarEvent): string {
  return buildUrl("https://calendar.google.com/calendar/render", {
    action: "TEMPLATE",
    text: event.title,
    dates: `${formatUtc(event.start)}/${formatUtc(event.end)}`,
    ctz: "Europe/Paris",
    details: event.description,
    location: event.location,
  });
}

export function getOutlookCalendarUrl(event: CalendarEvent): string {
  return buildUrl("https://outlook.live.com/calendar/0/deeplink/compose", {
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: event.title,
    startdt: event.start.toISOString(),
    enddt: event.end.toISOString(),
    body: event.description,
    location: event.location,
  });
}

export function getIcsPath(event: CalendarEvent): string {
  return `/api/calendar/${event.id}.ics`;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/[\\;,]/g, (char) => `\\${char}`)
    .replace(/\r\n|[\r\n\u0085\u2028\u2029]/g, "\\n")
    .replace(/\p{Cc}/gu, "");
}

/** RFC 5545: lines are at most 75 bytes; the next ones start with a space. */
function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  const lines: string[] = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const charSize = encoder.encode(char).length;
    if (size + charSize > 75) {
      lines.push(current);
      current = " ";
      size = 1;
    }
    current += char;
    size += charSize;
  }
  lines.push(current);
  return lines.join("\r\n");
}

export function buildIcs(event: CalendarEvent, now: Date = new Date()): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Yoga by Delphine//Programme//FR",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    // Stable, so adding the same class twice updates it instead.
    `UID:${event.id}@yogabydelphine.com`,
    `DTSTAMP:${formatUtc(now)}`,
    `DTSTART:${formatUtc(event.start)}`,
    `DTEND:${formatUtc(event.end)}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(event.description)}`,
    `LOCATION:${escapeIcsText(event.location)}`,
    `URL:${event.url}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(foldIcsLine)
    .join("\r\n");
}
