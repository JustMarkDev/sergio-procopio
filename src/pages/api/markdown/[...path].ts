import type { APIRoute } from "astro";
import { getCollection, getEntry, type CollectionEntry } from "astro:content";
import {
  biographyMarkdown,
  calendarMarkdown,
  contactMarkdown,
  courseMarkdown,
  galleryMarkdown,
  homepageMarkdown,
  notFoundMarkdown,
  privacyMarkdown,
  showMarkdown,
  showsMarkdown,
  type AgentEvent,
} from "../../../lib/agent-content";
import { markdownResponse } from "../../../lib/content-negotiation";
import { COURSE_PATH } from "../../../consts";
import { splitEventsByDate } from "../../../lib/calendar-dates";
import { getCalendarEvents } from "../../../lib/events";

const normalizePath = (path: string | undefined) => (path ?? "").replace(/^\/+|\/+$/g, "");

const toAgentShow = (show: CollectionEntry<"spettacoli">) => ({
  ...show.data,
  id: show.id,
  body: show.body,
});

const publicShows = async () =>
  (await getCollection("spettacoli")).filter((show) => !show.data.draft).map(toAgentShow);

const publicEvents = async (): Promise<AgentEvent[]> =>
  (await getCalendarEvents()).map(({ kind, data }) => ({
    kind,
    title: data.name,
    date: data.date,
    time: data.time,
    venue: data.venue,
    city: data.city,
    address: data.address,
    googleMapsUrl: data.googleMapsUrl,
  }));

export const GET: APIRoute = async ({ params, url }) => {
  const path = normalizePath(params.path);

  if (path === "" || path === "home") {
    return markdownResponse(homepageMarkdown(await publicShows()));
  }

  if (path === "biografia" || path === "about") {
    const biography = await getEntry("pages", "biografia");
    if (biography) {
      return markdownResponse(
        biographyMarkdown(
          {
            ...biography.data,
            body: biography.body,
          },
          path === "about" ? "About Sergio Procopio" : undefined,
        ),
      );
    }
  }

  if (path === "spettacoli") {
    return markdownResponse(showsMarkdown(await publicShows()));
  }

  if (path.startsWith("spettacoli/")) {
    const slug = path.slice("spettacoli/".length);
    const show = await getEntry("spettacoli", slug);

    if (show && !show.data.draft) {
      return markdownResponse(showMarkdown(toAgentShow(show)));
    }
  }

  if (path === COURSE_PATH.slice(1)) {
    const corso = (await getCollection("corso"))[0];

    if (corso) {
      return markdownResponse(
        courseMarkdown({
          ...corso.data,
          body: corso.body,
        }),
      );
    }
  }

  if (path === "galleria") {
    const shows = (await getCollection("spettacoli"))
      .filter((show) => !show.data.draft)
      .map((show) => ({
        id: show.id,
        title: show.data.title,
        galleryImageCount: show.data.galleryImages.length,
      }));

    return markdownResponse(galleryMarkdown(shows));
  }

  if (path === "calendario") {
    const events = await publicEvents();
    const { upcomingEvents } = splitEventsByDate(
      events.map((event) => ({ event, data: { date: event.date } })),
    );
    return markdownResponse(calendarMarkdown(upcomingEvents.map(({ event }) => event)));
  }

  if (path === "contatti") {
    return markdownResponse(contactMarkdown("it"));
  }

  if (path === "contact") {
    return markdownResponse(contactMarkdown("en"));
  }

  if (path === "privacy") {
    return markdownResponse(privacyMarkdown());
  }

  return markdownResponse(notFoundMarkdown(url.pathname.replace(/^\/api\/markdown/, "")), {
    status: 404,
  });
};
