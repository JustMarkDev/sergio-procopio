import { experimental_AstroContainer as AstroContainer } from "astro/container";
import type { ContainerRenderOptions } from "astro/container";
import type { AstroComponentFactory } from "astro/runtime/server/index.js";
import { describe, expect, it } from "vite-plus/test";
import FeaturedShows from "./FeaturedShows.astro";
import GalleryView from "./GalleryView.astro";
import ShowGallery from "./ShowGallery.astro";

const image = {
  src: "/large.webp",
  gridSrc: "/grid.webp",
  thumbSrc: "/thumb.webp",
  originalSrc: "/original.webp",
  alt: "Show photograph",
  title: "Show",
  subtitle: "Scene",
  showId: "show",
  width: 1000,
  height: 1333,
};

const render = async (
  Component: AstroComponentFactory,
  props: NonNullable<ContainerRenderOptions["props"]>,
) => {
  const container = await AstroContainer.create();
  return container.renderToString(Component, { props });
};

describe("server-rendered image loading", () => {
  it("reserves the show image's aspect ratio before it loads", async () => {
    const html = await render(ShowGallery, {
      mainImageSrc: image.src,
      mainImageOriginalSrc: image.originalSrc,
      mainImageWidth: image.width,
      mainImageHeight: image.height,
      images: [image],
      alt: image.alt,
    });
    const img = html.match(/<img\b[^>]*>/)?.[0];
    expect(img).toContain('width="1000"');
    expect(img).toContain('height="1333"');
    expect(img).toContain('fetchpriority="high"');
  });

  it("opens galleries from real buttons and never traps a show without a gallery", async () => {
    const withGallery = await render(ShowGallery, {
      mainImageSrc: image.src,
      mainImageOriginalSrc: image.originalSrc,
      mainImageWidth: image.width,
      mainImageHeight: image.height,
      images: [image],
      alt: image.alt,
    });
    expect(withGallery).toContain("data-lightbox-open");
    expect(withGallery).toContain("Visualizza Galleria (1)");

    const noGallery = await render(ShowGallery, {
      mainImageSrc: image.src,
      mainImageOriginalSrc: image.originalSrc,
      mainImageWidth: image.width,
      mainImageHeight: image.height,
      images: [],
      alt: image.alt,
    });
    expect(noGallery).not.toContain("<button");
  });

  it("keeps below-fold featured images lazy and only resolves the first real source", async () => {
    const html = await render(FeaturedShows, {
      shows: [
        {
          id: "show",
          title: "Show",
          category: "Theatre",
          description: "Description",
          image: {
            src: "/card.webp",
            srcSet: "/small.webp 400w, /card.webp 800w",
            width: 800,
            height: 600,
          },
        },
        {
          id: "second",
          title: "Second",
          category: "Theatre",
          description: "Second description",
          image: {
            src: "/second.webp",
            srcSet: "/second-small.webp 400w, /second.webp 800w",
            width: 800,
            height: 600,
          },
        },
      ],
    });
    const images = html.match(/<img\b[^>]*>/g) ?? [];
    expect(images).toHaveLength(2);
    for (const img of images) expect(img).toContain('loading="lazy"');
    expect(images[0]).toContain('srcset="/small.webp 400w, /card.webp 800w"');
    expect(images[1]).toMatch(/\ssrc="data:image\/gif/);
    expect(images[1]).toContain('data-src="/second.webp"');
  });

  it("shows gallery photos without hydration and prioritizes only the first", async () => {
    const html = await render(GalleryView, {
      images: [image, { ...image, originalSrc: "/second.webp" }],
    });
    const images = html.match(/<img\b[^>]*>/g) ?? [];
    expect(images.length).toBeGreaterThanOrEqual(2);
    expect(images[0]).toContain('fetchpriority="high"');
    expect(images[0]).toContain('loading="eager"');
    expect(images[1]).toContain('loading="lazy"');
    expect(images[1]).not.toContain('fetchpriority="high"');
    expect(html).toContain("data-lightbox-open");
  });
});
