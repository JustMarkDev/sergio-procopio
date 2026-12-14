import { expect } from "vite-plus/test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/vitest";
import { preferredMediaType } from "./content-negotiation";

const QUALITIES = ["0", "0.5", "1", "0.999", "2"] as const;
const MEDIA_TYPES = ["text/html", "text/markdown", "text/*", "*/*", "application/json"] as const;
const PRODUCED = ["text/html", "text/markdown"] as const;

const acceptEntry = gen.record({
  type: gen.constantFrom(...MEDIA_TYPES),
  q: gen.constantFrom(...QUALITIES),
  shout: gen.bool(),
  spaced: gen.bool(),
});

const acceptHeader = gen.array(acceptEntry, { maxLength: 4 }).map((entries) =>
  entries
    .map((entry) => {
      const type = entry.shout ? entry.type.toUpperCase() : entry.type;
      return entry.spaced ? ` ${type} ; q=${entry.q} ` : `${type};q=${entry.q}`;
    })
    .join(","),
);

propTest(
  "accept negotiation follows explicit quality and client order",
  { maxRuns: 200 },
  property(
    gen.tuple(gen.constantFrom("0", "0.5", "1"), gen.constantFrom("0", "0.5", "1"), gen.bool()),
    ([qHtml, qMd, markdownFirst], cx) => {
      const html = `text/html;q=${qHtml}`;
      const markdown = `text/markdown;q=${qMd}`;
      const header = markdownFirst ? `${markdown},${html}` : `${html},${markdown}`;
      const htmlQ = Number(qHtml);
      const markdownQ = Number(qMd);

      cx.collect(`html=${qHtml} markdown=${qMd}`);

      const expected =
        markdownQ > htmlQ
          ? "text/markdown"
          : htmlQ > markdownQ
            ? "text/html"
            : markdownQ === 0
              ? null
              : markdownFirst
                ? "text/markdown"
                : "text/html";

      expect(preferredMediaType(header)).toBe(expected);
    },
  ),
);

propTest(
  "an explicit rejection is never served through a wildcard",
  { maxRuns: 200 },
  property(gen.constantFrom(...PRODUCED), (rejected, cx) => {
    cx.collect(rejected);
    expect(preferredMediaType(`${rejected};q=0, */*;q=1`)).not.toBe(rejected);
    expect(preferredMediaType(`*/*;q=1, ${rejected};q=0`)).not.toBe(rejected);
  }),
);

propTest(
  "repeating the Accept header does not change the choice",
  { maxRuns: 200 },
  property(acceptHeader, (header) => {
    expect(preferredMediaType(`${header}, ${header}`)).toBe(preferredMediaType(header));
  }),
);
