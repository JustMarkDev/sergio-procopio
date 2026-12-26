import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import { COURSE_DEFAULT_TITLE } from "./consts";
import { createGoogleMapsSearchUrl } from "./lib/google-maps";
import { normalizeEventAddress, normalizeEventLabel } from "./lib/text-normalization";

const parseEventDateTime = (value: string) => {
  const match = value.match(/^(\d{2})-(\d{2})-(\d{4})\s+([01]\d|2[0-3]):([0-5]\d)$/);

  if (!match) return null;

  const [, day, month, year, hour, minute] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));

  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) {
    return null;
  }

  return {
    date,
    time: `${hour}:${minute}`,
  };
};

const eventLabelSchema = z.string().transform(normalizeEventLabel);
const eventAddressSchema = z.string().transform(normalizeEventAddress);

const spettacoliCollection = defineCollection({
  loader: glob({
    pattern: "*.md",
    base: "./src/content/spettacoli",
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      category: z.string(),
      image: image().optional(),
      galleryImages: z.array(image()).optional().default([]),
      durata: z.string().optional(),
      regia: z.string().optional(),
      eta: z.string().optional(),
      produzione: z.string().optional().default("Teatro Procopio"),
      tecnico: z.string().optional(),
      requisiti: z.string().optional(),
      costo: z.string().optional().default("Su preventivo"),
      highlight: z.boolean().optional().default(false),
      draft: z.boolean().optional().default(false),
    }),
});

const eventFields = {
  date: z.string(),
  venue: eventLabelSchema,
  city: eventLabelSchema,
  address: eventAddressSchema,
  isPublic: z.boolean().optional().default(true),
  draft: z.boolean().optional().default(false),
};

type EventInput = {
  date: string;
  venue: string;
  city: string;
  address: string;
};

const withEventDateTime = <TEvent extends EventInput>(
  event: TEvent,
  ctx: z.RefinementCtx,
  name: string,
) => {
  const dateTime = parseEventDateTime(event.date);

  if (!dateTime) {
    ctx.addIssue({
      code: "custom",
      message: "Usa data e ora in formato 28-06-2026 20:30",
      path: ["date"],
    });

    return z.NEVER;
  }

  return {
    ...event,
    date: dateTime.date,
    time: dateTime.time,
    name,
    googleMapsUrl: createGoogleMapsSearchUrl(event.address, event.city),
  };
};

const eventiCollection = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/eventi" }),
  schema: z
    .object({
      spettacolo: z.string(),
      ...eventFields,
    })
    .transform((event, ctx) => withEventDateTime(event, ctx, event.spettacolo)),
});

const corsoCollection = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/corso" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      image: image().optional(),
      docente: z.string().optional().default("Sergio Procopio"),
      destinatari: z.string().optional(),
      eta: z.string().optional(),
      durata: z.string().optional(),
      sede: z.string().optional(),
      costo: z.string().optional(),
    }),
});

const dateCorsoCollection = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/date-corso" }),
  schema: z
    .object(eventFields)
    .transform((event, ctx) => withEventDateTime(event, ctx, COURSE_DEFAULT_TITLE)),
});

const pagesCollection = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/pages" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      quote: z.string().optional(),
      image: image().optional(),
      since: z.number().int().optional(),
      stats: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
    }),
});

export const collections = {
  spettacoli: spettacoliCollection,
  eventi: eventiCollection,
  corso: corsoCollection,
  dateCorso: dateCorsoCollection,
  pages: pagesCollection,
};
