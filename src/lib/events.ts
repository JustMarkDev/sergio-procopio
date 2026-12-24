import { getCollection } from "astro:content";
import { COURSE_PATH } from "../consts";
import curtain from "../../photoshoot/MyPhoto_198.webp";
import curtainWide from "../../photoshoot/MyPhoto_199.webp";
import curtainPeek from "../../photoshoot/MyPhoto_200.webp";
import coat from "../../photoshoot/MyPhoto_177.webp";
import reach from "../../photoshoot/MyPhoto_186.webp";
import arms from "../../photoshoot/MyPhoto_195.webp";

const courseImages = [curtain, coat, curtainWide, reach, curtainPeek, arms];

export const normalizeTitle = (title: string) => title.trim().toLowerCase();

export async function getCalendarEvents() {
  const [eventi, dateCorso, shows, corso] = await Promise.all([
    getCollection("eventi"),
    getCollection("dateCorso"),
    getCollection("spettacoli"),
    getCollection("corso"),
  ]);
  const showPages = new Map(
    shows
      .filter((show) => !show.data.draft)
      .map((show) => [
        normalizeTitle(show.data.title),
        {
          href: `/spettacoli/${show.id}`,
          images: [show.data.image, ...show.data.galleryImages].filter(
            (image) => image !== undefined,
          ),
        },
      ]),
  );

  const showTitles = new Set(shows.map((show) => normalizeTitle(show.data.title)));
  for (const event of eventi) {
    if (!showTitles.has(normalizeTitle(event.data.name))) {
      console.warn(`Evento "${event.id}": nessuno spettacolo intitolato "${event.data.name}".`);
    }
  }

  const events = [
    ...eventi.map((event) => ({
      kind: "spettacolo" as const,
      href: showPages.get(normalizeTitle(event.data.name))?.href,
      image: undefined as ImageMetadata | undefined,
      data: event.data,
    })),
    ...dateCorso.map((event) => ({
      kind: "corso" as const,
      href: corso.length > 0 ? COURSE_PATH : undefined,
      image: undefined as ImageMetadata | undefined,
      data: event.data,
    })),
  ]
    .filter((event) => !event.data.draft && event.data.isPublic)
    .sort((a, b) => a.data.date.getTime() - b.data.date.getTime());

  const seen = new Map<string, number>();
  for (const event of events) {
    const key = event.kind === "corso" ? "" : normalizeTitle(event.data.name);
    const pool = event.kind === "corso" ? courseImages : showPages.get(key)?.images;
    const n = seen.get(key) ?? 0;
    seen.set(key, n + 1);
    if (pool?.length) event.image = pool[n % pool.length];
  }
  return events;
}
