import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vite-plus/test";
import ContactForm from "./ContactForm.astro";
import ContactHeading from "./ContactHeading.astro";
import Header from "./Header.astro";
import Lightbox from "./Lightbox.astro";

const image = {
  src: "/large.webp",
  thumbSrc: "/thumb.webp",
  alt: "Show photograph",
  title: "Show",
  subtitle: "Scene",
  width: 1000,
  height: 1333,
};

describe("static interactive components", () => {
  it("marks the current page in both navigation lists", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Header, {
      request: new Request("https://sergioprocopio.it/spettacoli/il-bullo"),
    });
    const active = html.match(/aria-current="page"/g) ?? [];
    expect(active).toHaveLength(2);
    expect(html).toContain('data-nav-link="/spettacoli"');
    expect(html).toContain("data-astro-transition-persist");
  });

  it("keeps the contact form server-rendered with its limits and fallbacks", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ContactForm);
    expect(html).toContain("data-contact-form");
    expect(html).toContain('name="nome"');
    expect(html).toContain('name="email"');
    expect(html).toContain('name="messaggio"');
    expect(html).toContain("Messaggio inviato");
    expect(html).toContain("Invia un altro messaggio");
  });

  it("renders the rotating heading without hiding the full sentence", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ContactHeading);
    expect(html).toContain("scuola");
    expect(html).toContain("parrocchia");
    expect(html).toContain("associazione");
    expect(html).toContain("Porta l'emozione nella tua scuola, parrocchia o associazione.");
  });

  it("serializes lightbox metadata once and lets the client build thumbnails", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Lightbox, { props: { images: [image] } });
    expect(html).toContain("data-lightbox-images");
    expect(html).toContain("data-lightbox-close");
    expect(html).toContain("1 / 1");
    expect(html).not.toContain("data-lightbox-thumb=");
  });
});
