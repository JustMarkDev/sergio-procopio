export interface LightboxImage {
  src: string; // 1200px optimized WebP
  thumbSrc: string; // 120px optimized WebP
  alt: string;
  title: string;
  subtitle: string;
  width: number;
  height: number;
}

export interface GalleryImage extends LightboxImage {
  showId: string;
  gridSrc: string;
  originalSrc: string;
}

const CLOSE_MS = 250;

type LightboxScope = HTMLElement & { dataset: { lightboxBound?: string } };

let swapCleanupBound = false;

function bindSwapCleanup() {
  if (swapCleanupBound) return;
  swapCleanupBound = true;
  document.addEventListener("astro:before-swap", () => {
    for (const dialog of document.querySelectorAll<HTMLDialogElement>(
      "dialog[data-lightbox][open]",
    )) {
      dialog.close();
    }
  });
}

export function initLightboxes() {
  bindSwapCleanup();
  for (const scope of document.querySelectorAll<LightboxScope>("[data-lightbox-scope]")) {
    initLightbox(scope);
  }
}

function initLightbox(scope: LightboxScope) {
  if (scope.dataset.lightboxBound) return;

  const dialog = scope.querySelector<HTMLDialogElement>("dialog[data-lightbox]");
  if (!dialog) return;

  const data = scope.querySelector<HTMLScriptElement>("script[data-lightbox-images]");
  let images: LightboxImage[] = [];
  try {
    images = data?.textContent ? (JSON.parse(data.textContent) as LightboxImage[]) : [];
  } catch {
    return;
  }
  if (images.length === 0) return;

  const title = dialog.querySelector<HTMLElement>("[data-lightbox-title]");
  const subtitle = dialog.querySelector<HTMLElement>("[data-lightbox-subtitle]");
  const counter = dialog.querySelector<HTMLElement>("[data-lightbox-counter]");
  const status = dialog.querySelector<HTMLElement>("[data-lightbox-status]");
  const image = dialog.querySelector<HTMLImageElement>("[data-lightbox-image]");
  const skeleton = dialog.querySelector<HTMLImageElement>("[data-lightbox-skeleton]");
  const imageWrap = dialog.querySelector<HTMLElement>("[data-lightbox-image-wrap]");
  const strip = dialog.querySelector<HTMLElement>("[data-lightbox-thumbs]");
  const stage = dialog.querySelector<HTMLElement>("[data-lightbox-stage]");
  const closeButton = dialog.querySelector<HTMLButtonElement>("[data-lightbox-close]");
  const previousButton = dialog.querySelector<HTMLButtonElement>("[data-lightbox-prev]");
  const nextButton = dialog.querySelector<HTMLButtonElement>("[data-lightbox-next]");

  if (!title || !subtitle || !counter || !image || !skeleton || !imageWrap || !closeButton) {
    return;
  }

  scope.dataset.lightboxBound = "true";

  let thumbs: HTMLButtonElement[] = [];
  let current = 0;
  let opener: HTMLElement | null = null;
  let previousOverflow = "";
  let closing = false;
  let closedNotified = false;
  let closeTimer: number | undefined;
  let openFrame: number | undefined;
  let shownIndex = -1;

  if (images.length < 2) dialog.dataset.single = "true";

  const notifyClosed = () => {
    if (closedNotified) return;
    closedNotified = true;
    window.dispatchEvent(new CustomEvent("gallery-lightbox-change", { detail: { isOpen: false } }));
  };

  const placeholderFor = (width: number, height: number) =>
    `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.max(1, width)}" height="${Math.max(1, height)}"/>`,
    )}`;

  const ensureThumbs = () => {
    if (thumbs.length > 0 || !strip) return;
    for (const [index, item] of images.entries()) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.lightboxThumb = "";
      button.dataset.active = "false";
      button.setAttribute("aria-label", `Immagine ${index + 1} di ${images.length}`);
      button.className =
        "relative size-11 shrink-0 overflow-hidden border border-border opacity-45 transition-all duration-300 hover:opacity-85 md:size-14 data-[active=true]:border-primary-soft data-[active=true]:opacity-100 data-[active=true]:ring-2 data-[active=true]:ring-primary-soft/40";
      const thumbImage = document.createElement("img");
      thumbImage.src = item.thumbSrc;
      thumbImage.alt = "";
      thumbImage.loading = "lazy";
      thumbImage.decoding = "async";
      thumbImage.className = "h-full w-full select-none object-cover";
      button.append(thumbImage);
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        show(index);
      });
      strip.append(button);
      thumbs.push(button);
    }
  };

  const preload = (index: number) => {
    const item = images[(index + images.length) % images.length];
    if (!item) return;
    const preloadImage = new Image();
    preloadImage.src = item.src;
  };

  const scrollThumbIntoView = (thumb: HTMLButtonElement) => {
    if (!strip) return;
    const stripRect = strip.getBoundingClientRect();
    const thumbRect = thumb.getBoundingClientRect();
    strip.scrollLeft += thumbRect.left - stripRect.left - (stripRect.width - thumbRect.width) / 2;
  };

  const show = (index: number) => {
    current = (index + images.length) % images.length;
    const item = images[current];
    if (!item) return;

    const thumb = thumbs[current];
    if (current === shownIndex) {
      if (thumb) requestAnimationFrame(() => scrollThumbIntoView(thumb));
      return;
    }
    shownIndex = current;

    title.textContent = item.title;
    subtitle.textContent = item.subtitle;
    counter.textContent = `${current + 1} / ${images.length}`;
    if (status)
      status.textContent = `Immagine ${current + 1} di ${images.length}. ${item.title}. ${item.subtitle}`;

    for (const [i, thumb] of thumbs.entries()) {
      thumb.dataset.active = String(i === current);
      if (i === current) thumb.setAttribute("aria-current", "true");
      else thumb.removeAttribute("aria-current");
    }

    imageWrap.dataset.loaded = "false";
    image.alt = item.alt;
    skeleton.src = placeholderFor(item.width, item.height);
    image.src = item.src;
    if (image.complete && image.naturalWidth > 0) imageWrap.dataset.loaded = "true";

    preload(current + 1);
    preload(current - 1);
    if (thumb) requestAnimationFrame(() => scrollThumbIntoView(thumb));
  };

  image.addEventListener("load", () => {
    imageWrap.dataset.loaded = "true";
  });

  const open = (index: number, trigger: HTMLElement) => {
    if (dialog.open) return;
    window.clearTimeout(closeTimer);
    closeTimer = undefined;
    ensureThumbs();
    closing = false;
    closedNotified = false;
    opener = trigger;
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    show(index);
    closeButton.focus();
    openFrame = requestAnimationFrame(() => dialog.classList.add("is-open"));
    window.dispatchEvent(new CustomEvent("gallery-lightbox-change", { detail: { isOpen: true } }));
  };

  const close = () => {
    if (!dialog.open || closing) return;
    closing = true;
    if (openFrame !== undefined) cancelAnimationFrame(openFrame);
    openFrame = undefined;
    dialog.classList.remove("is-open");
    notifyClosed();
    closeTimer = window.setTimeout(() => {
      if (dialog.open) dialog.close();
    }, CLOSE_MS);
  };

  scope.addEventListener("click", (event) => {
    const target = event.target as Element | null;
    const trigger = target?.closest<HTMLElement>("[data-lightbox-open]");
    if (!trigger) return;
    event.preventDefault();
    open(Number(trigger.dataset.lightboxOpen ?? "0"), trigger);
  });

  closeButton.addEventListener("click", close);
  previousButton?.addEventListener("click", () => show(current - 1));
  nextButton?.addEventListener("click", () => show(current + 1));

  const closeOnBackdrop = (event: MouseEvent) => {
    if (event.target === stage || event.target === imageWrap) close();
  };
  stage?.addEventListener("click", closeOnBackdrop);
  imageWrap.addEventListener("click", closeOnBackdrop);

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      show(current + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      show(current - 1);
    }
  });

  // Native dialog focus trapping handles Tab; this only restores the page afterwards.
  dialog.addEventListener("close", () => {
    closing = false;
    if (openFrame !== undefined) cancelAnimationFrame(openFrame);
    openFrame = undefined;
    dialog.classList.remove("is-open");
    document.body.style.overflow = previousOverflow;
    if (opener?.isConnected) opener.focus();
    opener = null;
    notifyClosed();
  });
}
