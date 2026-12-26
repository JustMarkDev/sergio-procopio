import { getImage } from "astro:assets";
import { getImageTitleFromPath } from "./show-assets";

export function showGalleryImages(show: {
  data: { title: string; galleryImages: ImageMetadata[] };
}) {
  return show.data.galleryImages.map((image, index) => ({
    src: image,
    alt: `${show.data.title} - immagine ${index + 1}`,
    title: show.data.title,
    subtitle: getImageTitleFromPath(image.src) || `immagine ${index + 1}`,
    width: image.width,
    height: image.height,
  }));
}

export async function optimizeGalleryImages<T extends { src: ImageMetadata }>(images: T[]) {
  const unique = [...new Map(images.map((image) => [image.src.src, image])).values()];

  return Promise.all(
    unique.map(async ({ src, ...rest }) => {
      const [large, grid, thumb] = await Promise.all([
        getImage({ src, width: 1200, format: "webp", quality: 80 }),
        getImage({ src, width: 600, format: "webp", quality: 75 }),
        getImage({ src, width: 120, height: 120, format: "webp", quality: 60 }),
      ]);

      return {
        ...rest,
        src: large.src,
        gridSrc: grid.src,
        thumbSrc: thumb.src,
        originalSrc: src.src,
      };
    }),
  );
}
