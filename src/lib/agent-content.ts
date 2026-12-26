import { generateNotFoundMarkdown } from "@vercel/agent-readability";
import { COURSE_PATH, SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "../consts";
import { CONTACT_NAP, CONTACT_STEPS, CONTACT_TRUST_EN, CONTACT_TRUST_IT } from "./contact-trust";

type AgentShow = {
  id: string;
  title: string;
  description: string;
  category: string;
  durata?: string;
  regia?: string;
  eta?: string;
  produzione?: string;
  tecnico?: string;
  requisiti?: string;
  costo?: string;
  body?: string;
};

type AgentCourse = {
  title: string;
  description: string;
  docente?: string;
  destinatari?: string;
  eta?: string;
  durata?: string;
  sede?: string;
  costo?: string;
  body?: string;
};

type AgentBiography = {
  title: string;
  description: string;
  quote?: string;
  body?: string;
};

type AgentGalleryShow = {
  id: string;
  title: string;
  galleryImageCount: number;
};

export type AgentEvent = {
  kind: "spettacolo" | "corso";
  title: string;
  date: Date;
  time?: string;
  venue: string;
  city: string;
  address: string;
  googleMapsUrl: string;
};

const link = (path: string) => new URL(path, SITE_URL).toString();

const contentBody = (body?: string) => body?.trim() || "";

export const homepageMarkdown = (shows: readonly AgentShow[]) =>
  [
    `# ${SITE_TITLE.split(" |")[0]}`,
    `> ${SITE_DESCRIPTION}`,
    "",
    "Sergio Procopio è attore, mimo e regista teatrale. Dal 1975 porta in scena il comico senza parole con spettacoli educativi e poetici per scuole, parrocchie, associazioni, comuni, teatri e famiglie. La sua attività unisce clownerie, pantomima, musica, riflessione e coinvolgimento del pubblico.",
    "",
    "## Quando scegliere Sergio Procopio",
    "È una scelta adatta quando serve uno spettacolo teatrale senza dipendere dal linguaggio parlato, oppure un incontro che aiuti bambini, ragazzi e famiglie a riflettere su educazione, tecnologia, bullismo, memoria, ambiente, pace e responsabilità.",
    "",
    "## Spettacoli in evidenza",
    ...shows.map(
      (show) => `- [${show.title}](${link(`/spettacoli/${show.id}`)}): ${show.description}`,
    ),
    "",
    `## Contatti e prenotazioni

Per chiedere disponibilità, un preventivo o uno spettacolo per la propria realtà, scrivi a [info@sergioprocopio.it](mailto:info@sergioprocopio.it) oppure apri la [pagina contatti](${link("/contatti")}).

Telefono: [+39 3805252684](tel:+393805252684).`,
    "",
    "## Dove cercare",
    `- [Tutti gli spettacoli](${link("/spettacoli")})`,
    `- [Corso di teatro](${link(COURSE_PATH)})`,
    `- [Calendario degli eventi](${link("/calendario")})`,
    `- [Biografia](${link("/biografia")})`,
    `- [About Sergio Procopio](${link("/about")})`,
    `- [Contatti](${link("/contatti")})`,
    `- [Contact](${link("/contact")})`,
    `- [Privacy](${link("/privacy")})`,
    `- [Galleria](${link("/galleria")})`,
    `- [Guida per agenti (llms.txt)](${link("/llms.txt")})`,
    `- [Sitemap XML](${link("/sitemap.xml")})`,
    `- [Sitemap Markdown](${link("/sitemap.md")})`,
  ].join("\n");

export const biographyMarkdown = (biography: AgentBiography, heading = biography.title) =>
  [
    `# ${heading}`,
    `> ${biography.description}`,
    biography.quote ? `\n> “${biography.quote}”` : "",
    "",
    contentBody(biography.body),
    "",
    `Per spettacoli e incontri, visita la [pagina contatti](${link("/contatti")}).`,
  ].join("\n");

export const showsMarkdown = (shows: readonly AgentShow[]) =>
  [
    "# Spettacoli teatrali",
    "> Catalogo degli spettacoli di Sergio Procopio per scuole, parrocchie, associazioni, teatri e famiglie.",
    "",
    ...shows.map((show) =>
      [
        `## [${show.title}](${link(`/spettacoli/${show.id}`)})`,
        show.description,
        show.durata ? `Durata: ${show.durata}.` : "",
      ]
        .filter(Boolean)
        .join("\n\n"),
    ),
    "",
    `Per una prenotazione, vai ai [contatti](${link("/contatti")}).`,
  ].join("\n\n");

export const showMarkdown = (show: AgentShow) => {
  const metadata = [
    `- Categoria: ${show.category}`,
    show.durata ? `- Durata: ${show.durata}` : null,
    show.regia ? `- Regia: ${show.regia}` : null,
    show.eta ? `- Età consigliata: ${show.eta}` : null,
    show.produzione ? `- Produzione: ${show.produzione}` : null,
    show.tecnico ? `- Tecnico: ${show.tecnico}` : null,
    show.requisiti ? `- Requisiti: ${show.requisiti}` : null,
    show.costo ? `- Costo: ${show.costo}` : null,
  ].filter((line): line is string => line !== null);

  return [
    `# ${show.title}`,
    `> ${show.description}`,
    "",
    "## Scheda dello spettacolo",
    ...metadata,
    "",
    contentBody(show.body),
    "",
    `Per disponibilità e preventivi, apri i [contatti](${link("/contatti")}).`,
  ].join("\n");
};

export const courseMarkdown = (course: AgentCourse) => {
  const metadata = [
    course.docente ? `- Docente: ${course.docente}` : null,
    course.destinatari ? `- Per chi: ${course.destinatari}` : null,
    course.eta ? `- Età: ${course.eta}` : null,
    course.durata ? `- Durata: ${course.durata}` : null,
    course.sede ? `- Dove: ${course.sede}` : null,
    course.costo ? `- Costo: ${course.costo}` : null,
  ].filter((line): line is string => line !== null);

  return [
    `# ${course.title}`,
    `> ${course.description}`,
    "",
    "## Informazioni sul corso",
    ...metadata,
    "",
    contentBody(course.body),
    "",
    `Per organizzare il corso, apri i [contatti](${link("/contatti")}).`,
  ].join("\n");
};

export const galleryMarkdown = (shows: readonly AgentGalleryShow[]) =>
  [
    "# Galleria",
    "> Immagini dagli spettacoli teatrali di Sergio Procopio.",
    "",
    ...shows.map(
      (show) =>
        `- [${show.title}](${link(`/spettacoli/${show.id}`)}): ${show.galleryImageCount} immagini`,
    ),
    "",
    `Per conoscere gli spettacoli, consulta il [catalogo](${link("/spettacoli")}).`,
  ].join("\n");

export const calendarMarkdown = (events: readonly AgentEvent[]) => {
  const dateFormatter = new Intl.DateTimeFormat("it-IT", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return [
    "# Calendario ufficiale",
    "> Date pubbliche degli spettacoli e del corso di teatro in programma.",
    "",
    ...(events.length > 0
      ? events.map((event) => {
          const when = `${dateFormatter.format(event.date)}${event.time ? ` alle ${event.time}` : ""}`;
          const label = event.kind === "corso" ? "Corso" : "Spettacolo";
          return `- **${when}** — ${label}: ${event.title}, ${event.venue}, ${event.city}. ${event.address}. [Mappa](${event.googleMapsUrl})`;
        })
      : ["Non ci sono eventi pubblici in calendario."]),
    "",
    `Per organizzare uno spettacolo, usa i [contatti](${link("/contatti")}).`,
  ].join("\n");
};

export const contactMarkdown = (locale: "it" | "en" = "it") => {
  const isEnglish = locale === "en";
  const trust = isEnglish ? CONTACT_TRUST_EN : CONTACT_TRUST_IT;

  return [
    isEnglish ? "# Contact" : "# Contatti",
    isEnglish ? "> Official Contact page for Sergio Procopio." : "> Parliamo della prossima data.",
    "",
    trust,
    "",
    `Email: [${CONTACT_NAP.email}](mailto:${CONTACT_NAP.email}).`,
    `Telefono: [${CONTACT_NAP.telephoneDisplay}](tel:${CONTACT_NAP.telephone}).`,
    "",
    `Compila il [modulo Contatti](${link("/contatti")}) oppure la pagina inglese [Contact](${link("/contact")}).`,
    "",
    isEnglish ? "## How we organise" : "## Come ci organizziamo",
    ...CONTACT_STEPS[locale].map(
      (step, index) => `${index + 1}. ${step.title}: ${step.description}`,
    ),
  ].join("\n");
};

export const privacyMarkdown = () =>
  [
    "# Informativa sulla Privacy",
    "> Informativa sul trattamento dei dati personali del sito sergioprocopio.it.",
    "",
    "Il titolare del trattamento è Sergio Procopio. Per domande sulla privacy o per esercitare i propri diritti (accesso, rettifica, cancellazione, limitazione, opposizione, portabilità), scrivere a [info@sergioprocopio.it](mailto:info@sergioprocopio.it).",
    "",
    "## Dati trattati",
    "- Modulo di contatto: nome, email, oggetto (facoltativo) e messaggio, usati solo per rispondere alla richiesta.",
    "- Telefono ed email, se si contatta direttamente il titolare.",
    "- Dati tecnici di navigazione, registrati dall'hosting per sicurezza, e statistiche aggregate (Vercel Web Analytics e Speed Insights).",
    "",
    "## Basi giuridiche",
    "Misure precontrattuali richieste dall'interessato per le richieste di contatto (art. 6.1.b GDPR). Legittimo interesse per sicurezza del sito e statistiche aggregate (art. 6.1.f GDPR).",
    "",
    "## Cookie, destinatari e conservazione",
    "Il sito non imposta cookie di profilazione né pubblicitari. I dati non sono venduti né usati per marketing e sono trattati dai fornitori Vercel (hosting e statistiche), Nightmail su Amazon Web Services (invio email del modulo) e dal servizio di posta del titolare, anche fuori dallo Spazio Economico Europeo con le garanzie previste dal GDPR. I messaggi sono conservati per il tempo necessario a gestire la richiesta e, se nasce un rapporto, per i termini di legge.",
    "",
    "Si può presentare reclamo al Garante per la protezione dei dati personali. Il testo completo è nella pagina privacy.",
    "",
    `Leggi la [pagina privacy](${link("/privacy")}).`,
  ].join("\n");

export const notFoundMarkdown = (pathname: string) => {
  const standard = generateNotFoundMarkdown(pathname, {
    baseUrl: SITE_URL,
    sitemapUrl: "/sitemap.md",
    indexUrl: "/llms.txt",
    exampleUrl: "/spettacoli",
  });

  return [
    standard.trimEnd(),
    "",
    "## Where to look next on this site",
    `- [Sitemap XML](${link("/sitemap.xml")})`,
    `- [Home](${link("/")})`,
    `- [About Sergio Procopio](${link("/about")})`,
    `- [Contact](${link("/contact")})`,
    `- [Contatti](${link("/contatti")})`,
    `- [Privacy](${link("/privacy")})`,
    `- [Catalogo spettacoli](${link("/spettacoli")})`,
    `- [Corso di teatro](${link(COURSE_PATH)})`,
    `- [Calendario](${link("/calendario")})`,
  ].join("\n");
};
