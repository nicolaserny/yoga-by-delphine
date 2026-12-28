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
  const id = /^(\d+)\.ics$/.exec(params.fileName ?? "")?.[1];
  if (!id) {
    throw new Response("Not found", { status: 404 });
  }
  const courses = await getCoursesFromApi(getBuyerIP(context));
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
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
};
