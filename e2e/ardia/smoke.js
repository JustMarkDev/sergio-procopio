// Ardia browser smoke test for the Sergio Procopio site.
//
// Run it through e2e/run.sh, which starts the dev server when needed and opens
// a dedicated test tab:
//
//   ardia browse script e2e/ardia/smoke.js --timeout 120s
//
// The script runs inside Ardia's sandbox and drives the tab opened by run.sh.
// It checks the home page, client-side navigation and the contact form UI. The
// form is deliberately never submitted, so no email is sent.

const say = (message) => {
  if (typeof log === "function") log(message);
  else console.log(message);
};

let checks = 0;

function fail(message) {
  throw new Error(message);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    fail(
      `${message}\n  expected: ${JSON.stringify(expected)}\n  actual:   ${JSON.stringify(actual)}`,
    );
  }
}

function pass(message) {
  checks += 1;
  say(`✓ ${message}`);
}

const startUrl = await page.evaluate(() => location.href);
const baseUrl = new URL(startUrl).origin;
assert(
  baseUrl.startsWith("http://") || baseUrl.startsWith("https://"),
  `Unexpected start URL: ${startUrl}`,
);

// --- Home -----------------------------------------------------------------

await page.goto(`${baseUrl}/`);
await page.wait({
  fn: "Boolean(document.querySelector('main h1'))",
  timeout: 15000,
});

const home = await page.evaluate(() => {
  const clean = (value) => (value || "").replace(/\s+/g, " ").trim();
  const header = document.querySelector("header");
  const nav = header ? header.querySelector('nav[aria-label="Navigazione principale"]') : null;
  return {
    path: location.pathname,
    lang: document.documentElement.lang,
    title: document.title,
    h1: clean(document.querySelector("main h1")?.innerText),
    h1Count: document.querySelectorAll("main h1").length,
    brand: clean(header?.querySelector('a[href="/"]')?.textContent),
    nav: nav
      ? [...nav.querySelectorAll("a[data-nav-link]")].map((link) => ({
          href: link.getAttribute("href"),
          label: clean(link.textContent),
          current: link.getAttribute("aria-current"),
        }))
      : [],
    contactCta: clean(header?.querySelector('a[href="/contatti"]')?.textContent),
    hasMain: Boolean(document.querySelector("main")),
    hasFooter: Boolean(document.querySelector("footer")),
    hasHeroImage: Boolean(document.querySelector("main img")),
  };
});

assertEqual(home.path, "/", "home: URL path");
pass("home: renders at /");

assertEqual(home.lang, "it", "home: document language");
pass("home: document language is it");

assert(
  home.title.includes("Sergio Procopio"),
  `home: title mentions Sergio Procopio (got ${JSON.stringify(home.title)})`,
);
pass("home: title mentions Sergio Procopio");

assertEqual(home.h1Count, 1, "home: exactly one main heading");
assertEqual(home.h1.toLowerCase(), "sergio procopio", "home: hero heading");
pass("home: hero heading says Sergio Procopio");

assertEqual(home.brand, "Sergio Procopio", "home: header brand link");
assert(home.hasMain, "home: main landmark is missing");
assert(home.hasFooter, "home: footer is missing");
assert(home.hasHeroImage, "home: hero image is missing");
pass("home: brand, main landmark, hero image and footer are present");

const expectedNav = [
  ["Biografia", "/biografia"],
  ["Spettacoli", "/spettacoli"],
  ["Corso", "/corso-di-teatro"],
  ["Calendario", "/calendario"],
  ["Galleria", "/galleria"],
];
assertEqual(home.nav.length, expectedNav.length, "home: main navigation link count");
for (const [index, [label, href]] of expectedNav.entries()) {
  assertEqual(home.nav[index].label, label, `home: navigation link ${index + 1} label`);
  assertEqual(home.nav[index].href, href, `home: navigation link ${index + 1} href`);
  assertEqual(
    home.nav[index].current,
    null,
    `home: navigation link ${index + 1} is not marked current on the home page`,
  );
}
pass("home: five main navigation links point at the expected routes");

assertEqual(home.contactCta, "Richiedi una data", "home: header contact CTA copy");
pass("home: header CTA invites visitors to request a date");

// --- Navigation -----------------------------------------------------------

const navClick = await page.evaluate(() => {
  const link = document.querySelector(
    'header nav[aria-label="Navigazione principale"] a[data-nav-link="/spettacoli"]',
  );
  if (!link) return { clicked: false };
  link.click();
  return { clicked: true };
});
assert(navClick.clicked, "navigation: the Spettacoli link is missing");
await page.waitForURL(`${baseUrl}/spettacoli`);
pass("navigation: Spettacoli link changes the URL to /spettacoli");

await page.waitForSelector('a[data-nav-link="/spettacoli"][aria-current="page"]');
pass("navigation: the active page is marked with aria-current");

await page.waitForSelector("main h1");
const shows = await page.evaluate(() => {
  const clean = (value) => (value || "").replace(/\s+/g, " ").trim();
  return {
    path: location.pathname,
    title: document.title,
    heading: clean(document.querySelector("main h1")?.textContent),
    activeLinks: [...document.querySelectorAll('a[data-nav-link="/spettacoli"]')].filter(
      (link) => link.getAttribute("aria-current") === "page",
    ).length,
  };
});

assertEqual(shows.path, "/spettacoli", "navigation: landed path");
assertEqual(shows.heading, "L'arte della pantomima", "navigation: shows page heading");
assert(
  shows.title.includes("Tutti gli Spettacoli"),
  `navigation: shows page title (got ${JSON.stringify(shows.title)})`,
);
assert(shows.activeLinks > 0, "navigation: Spettacoli is not marked current after navigating");
pass("navigation: shows page renders with its heading and current nav item");

// --- Contact form UI ------------------------------------------------------

await page.goto(`${baseUrl}/contatti`);
await page.waitForSelector("[data-contact-form] form");

const contact = await page.evaluate(() => {
  const clean = (value) => (value || "").replace(/\s+/g, " ").trim();
  const root = document.querySelector("[data-contact-form]");
  const form = root ? root.querySelector("form") : null;
  const field = (selector) => {
    const input = form ? form.querySelector(selector) : null;
    if (!input) return null;
    const label = form.querySelector(`label[for="${input.id}"]`);
    return {
      id: input.id,
      tag: input.tagName.toLowerCase(),
      type: input.getAttribute("type") || (input.tagName === "TEXTAREA" ? "textarea" : "text"),
      name: input.getAttribute("name"),
      required: Boolean(input.required),
      maxlength: input.getAttribute("maxlength"),
      autocomplete: input.getAttribute("autocomplete"),
      label: clean(label?.textContent),
      visible: input.getClientRects().length > 0,
    };
  };
  const success = root ? root.querySelector("[data-contact-success]") : null;
  const error = root ? root.querySelector("[data-contact-error]") : null;
  const honeypot = form ? form.querySelector("#website") : null;
  return {
    path: location.pathname,
    title: document.title,
    heading: clean(document.querySelector("main h1")?.innerText),
    headingSr: clean(document.querySelector("main h1 .sr-only")?.textContent),
    formCount: document.querySelectorAll("[data-contact-form] form").length,
    state: root?.getAttribute("data-state"),
    formTitle: clean(root?.querySelector("#contact-form-title")?.textContent),
    fields: {
      nome: field("#nome"),
      email: field("#email"),
      oggetto: field("#oggetto"),
      messaggio: field("#messaggio"),
    },
    submits: form
      ? [...form.querySelectorAll('button[type="submit"]')].map((button) => ({
          text: clean(button.textContent),
          type: button.getAttribute("type"),
          disabled: button.disabled === true,
        }))
      : [],
    validBefore: form ? form.checkValidity() : null,
    successDisplay: success ? getComputedStyle(success).display : null,
    errorHidden: error ? error.hidden : null,
    honeypot: honeypot
      ? {
          type: honeypot.getAttribute("type"),
          tabIndex: honeypot.tabIndex,
          autocomplete: honeypot.getAttribute("autocomplete"),
        }
      : null,
  };
});

assertEqual(contact.path, "/contatti", "contact: URL path");
assert(contact.title.includes("Contatti"), `contact: title (got ${JSON.stringify(contact.title)})`);
pass("contact: page renders at /contatti with its title");

assert(
  contact.heading.toLowerCase().includes("porta l'emozione"),
  `contact: heading (got ${JSON.stringify(contact.heading)})`,
);
assert(
  contact.headingSr.includes("scuola, parrocchia o associazione"),
  `contact: screen-reader heading (got ${JSON.stringify(contact.headingSr)})`,
);
pass("contact: heading describes the audience");

assertEqual(contact.formCount, 1, "contact: exactly one contact form");
assertEqual(contact.state, "form", "contact: initial form state");
assertEqual(contact.formTitle, "Scrivimi del tuo evento", "contact: form title");
pass("contact: form is present in its initial state");

const fields = contact.fields;
assert(
  fields.nome && fields.email && fields.oggetto && fields.messaggio,
  "contact: one or more fields are missing",
);
for (const [name, field] of Object.entries(fields)) {
  assert(field.visible, `contact: ${name} field is not visible`);
}
pass("contact: name, email, subject and message fields are visible");

assertEqual(fields.nome.tag, "input", "contact: name field tag");
assertEqual(fields.nome.type, "text", "contact: name field type");
assertEqual(fields.nome.name, "nome", "contact: name field name");
assertEqual(fields.nome.label, "Nome", "contact: name field label");
assertEqual(fields.nome.required, true, "contact: name field required");
assertEqual(fields.nome.maxlength, "120", "contact: name field maxlength");
assertEqual(fields.nome.autocomplete, "name", "contact: name field autocomplete");
pass("contact: name field has the expected label, name, required flag and limit");

assertEqual(fields.email.tag, "input", "contact: email field tag");
assertEqual(fields.email.type, "email", "contact: email field type");
assertEqual(fields.email.name, "email", "contact: email field name");
assertEqual(fields.email.label, "Email", "contact: email field label");
assertEqual(fields.email.required, true, "contact: email field required");
assertEqual(fields.email.maxlength, "254", "contact: email field maxlength");
assertEqual(fields.email.autocomplete, "email", "contact: email field autocomplete");
pass("contact: email field is a required email input with its limit");

assertEqual(fields.oggetto.tag, "input", "contact: subject field tag");
assertEqual(fields.oggetto.type, "text", "contact: subject field type");
assertEqual(fields.oggetto.name, "oggetto", "contact: subject field name");
assert(
  fields.oggetto.label.startsWith("Oggetto"),
  `contact: subject field label (got ${JSON.stringify(fields.oggetto.label)})`,
);
assertEqual(fields.oggetto.required, false, "contact: subject field optional");
assertEqual(fields.oggetto.maxlength, "160", "contact: subject field maxlength");
pass("contact: subject field is optional and labelled");

assertEqual(fields.messaggio.tag, "textarea", "contact: message field tag");
assertEqual(fields.messaggio.type, "textarea", "contact: message field type");
assertEqual(fields.messaggio.name, "messaggio", "contact: message field name");
assertEqual(fields.messaggio.label, "Messaggio", "contact: message field label");
assertEqual(fields.messaggio.required, true, "contact: message field required");
assertEqual(fields.messaggio.maxlength, "4000", "contact: message field maxlength");
pass("contact: message field is a required textarea with its limit");

assertEqual(contact.submits.length, 1, "contact: exactly one submit button");
assertEqual(contact.submits[0].text, "Invia messaggio", "contact: submit button copy");
assertEqual(contact.submits[0].type, "submit", "contact: submit button type");
assertEqual(contact.submits[0].disabled, false, "contact: submit button enabled");
pass("contact: submit button is enabled and labelled");

assertEqual(
  contact.validBefore,
  false,
  "contact: empty required fields should make the form invalid",
);
assertEqual(contact.successDisplay, "none", "contact: success panel should be hidden initially");
assertEqual(contact.errorHidden, true, "contact: error panel should be hidden initially");
pass("contact: form starts invalid with success and error panels hidden");

assert(contact.honeypot, "contact: honeypot field is missing");
assertEqual(contact.honeypot.type, "text", "contact: honeypot field type");
assertEqual(contact.honeypot.tabIndex, -1, "contact: honeypot field is not tabbable");
assertEqual(contact.honeypot.autocomplete, "off", "contact: honeypot field autocomplete");
pass("contact: anti-spam honeypot is present and out of the tab order");

await page.fill("#nome", "Ardia Smoke Test");
await page.fill("#email", "smoke-test@example.com");
await page.fill("#oggetto", "Verifica interfaccia");
await page.fill("#messaggio", "Messaggio di prova per il test automatico della UI. Nessun invio.");

const filled = await page.evaluate(() => {
  const root = document.querySelector("[data-contact-form]");
  const form = root ? root.querySelector("form") : null;
  const value = (selector) => {
    const input = form ? form.querySelector(selector) : null;
    return input ? input.value : null;
  };
  const success = root ? root.querySelector("[data-contact-success]") : null;
  return {
    nome: value("#nome"),
    email: value("#email"),
    oggetto: value("#oggetto"),
    messaggio: value("#messaggio"),
    validAfter: form ? form.checkValidity() : false,
    state: root?.getAttribute("data-state"),
    successDisplay: success ? getComputedStyle(success).display : null,
  };
});

assertEqual(filled.nome, "Ardia Smoke Test", "contact: name field value");
assertEqual(filled.email, "smoke-test@example.com", "contact: email field value");
assertEqual(filled.oggetto, "Verifica interfaccia", "contact: subject field value");
assertEqual(
  filled.messaggio,
  "Messaggio di prova per il test automatico della UI. Nessun invio.",
  "contact: message field value",
);
assertEqual(filled.validAfter, true, "contact: a completely filled form should be valid");
assertEqual(filled.state, "form", "contact: filling fields must not leave the form state");
assertEqual(
  filled.successDisplay,
  "none",
  "contact: filling fields must not show the success panel",
);
pass("contact: fields accept input and the form becomes valid without submitting");

say("");
say(`All ${checks} Ardia E2E checks passed. The contact form was not submitted.`);
