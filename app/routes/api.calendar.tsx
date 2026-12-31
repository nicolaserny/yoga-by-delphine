import type { LoaderFunctionArgs } from "react-router";
import { getCoursesFromApi } from "~/models/courses.server";
import { buildIcs, getCalendarEvent } from "~/utils/calendar";
import { getBuyerIP } from "~/utils/netlify-context";

/**
 * Serves one class as an .ics file. A real URL rather than a file built in the
 * browser, so that iPhones open their "add event" screen.
 */
export const loader = async ({
  context,
  params,
}: LoaderFunctionArgs): Promise<Response> => {
  const id = /^(\d{1,20})\.ics$/.exec(params.fileName ?? "")?.[1];
  if (!id) {
    throw new Response("Not found", { status: 404 });
  }
  const courses = await getCoursesFromApi(getBuyerIP(context));
  // The model returns an empty list when Shopify fails.
  if (courses.length === 0) {
    throw new Response("Service unavailable", { status: 503 });
  }
  const event = courses
    .map(getCalendarEvent)
    .find((calendarEvent) => calendarEvent?.id === id);
  if (!event) {
    throw new Response("Not found", { status: 404 });
  }
  return new Response(buildIcs(event), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="yoga-${id}.ics"`,
      // Same file for everyone: a short CDN cache spares Shopify calls. Errors
      // are not cached.
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Netlify-CDN-Cache-Control": "public, s-maxage=300",
      "Netlify-Vary": "query=_routes",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
};
