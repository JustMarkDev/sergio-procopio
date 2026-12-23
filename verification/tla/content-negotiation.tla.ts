import {
  documentCacheControl,
  isDocumentPath,
  markdownEndpointPath,
  preferredMediaType,
} from "../../src/lib/content-negotiation.ts";

type AcceptHeader =
  | null
  | ""
  | "   "
  | ","
  | "text/html"
  | "text/markdown"
  | "TEXT/MARKDOWN"
  | "text/html;q=0.5, text/markdown;q=0.9"
  | "text/markdown, text/html"
  | "text/html, text/markdown"
  | "text/html;q=0.5, text/markdown;q=0.5"
  | "text/html;q=0, */*;q=1"
  | "text/html;q=0.5, */*;q=0.9"
  | "text/*;q=0.8, text/html;q=0.5"
  | "text/markdown, */*;q=0.1"
  | "text/*;q=0, */*;q=1"
  | "application/json"
  | "text/html;q=0, text/markdown;q=0"
  | "text/markdown;Q=0, text/html;q=0"
  | "text/markdown;q=invalid";

type NegotiatedType = "text/html" | "text/markdown" | null;

type DocumentPath =
  | "/"
  | "/about"
  | "/calendario"
  | "/spettacoli"
  | "/spettacoli/"
  | "/contact"
  | "/privacy/"
  | "/spettacoli/comico"
  | "/index.html"
  | "/landing.HTML"
  | "/foo.txt.html"
  | "/api/markdown/home"
  | "/api/contact"
  | "/_image"
  | "/llms.txt"
  | "/robots.txt"
  | "/assets/photo.jpg"
  | "/foo.html.txt";

type CachedPath = "/" | "/calendario" | "/spettacoli" | "/spettacoli/" | "/spettacoli/comico";

type CacheReason = "agent" | "accept-header" | null;

let accept: AcceptHeader = null;
let mediaType: NegotiatedType = "text/html";
let path: DocumentPath = "/";
let documentPath = true;
let endpoint = "/api/markdown/home";
let cacheServe = false;
let cacheReason: CacheReason = null;
let cacheControl = "public, max-age=0, s-maxage=300, stale-while-revalidate=86400";

export const negotiate = (header: AcceptHeader) => {
  accept = header;
  mediaType = preferredMediaType(header);
  path = "/";
  documentPath = true;
  endpoint = "/api/markdown/home";
  cacheServe = false;
  cacheReason = null;
  cacheControl = "public, max-age=0, s-maxage=300, stale-while-revalidate=86400";
};

export const classify = (value: DocumentPath) => {
  accept = null;
  mediaType = "text/html";
  path = value;
  documentPath = isDocumentPath(value);
  endpoint = markdownEndpointPath(value);
  cacheServe = false;
  cacheReason = null;
  cacheControl = "public, max-age=0, s-maxage=300, stale-while-revalidate=86400";
};

export const decideCache = (serve: boolean, reason: CacheReason, value: CachedPath) => {
  accept = null;
  mediaType = "text/html";
  path = value;
  documentPath = isDocumentPath(value);
  endpoint = markdownEndpointPath(value);
  cacheServe = serve;
  cacheReason = reason;
  cacheControl = documentCacheControl({ serve, reason }, value);
};

export const emptyAcceptDefaultsToHtml = () =>
  !(accept === "" || accept === "   " || accept === ",") || mediaType === "text/html";

export const explicitMediaRangesResolve = () =>
  (accept !== null || mediaType === "text/html") &&
  (accept !== "text/html" || mediaType === "text/html") &&
  (accept !== "text/markdown" || mediaType === "text/markdown") &&
  (accept !== "TEXT/MARKDOWN" || mediaType === "text/markdown");

export const qualityAndSpecificityDecide = () =>
  (accept !== "text/html;q=0.5, text/markdown;q=0.9" || mediaType === "text/markdown") &&
  (accept !== "text/markdown, text/html" || mediaType === "text/markdown") &&
  (accept !== "text/html, text/markdown" || mediaType === "text/html") &&
  (accept !== "text/html;q=0.5, text/markdown;q=0.5" || mediaType === "text/html") &&
  (accept !== "text/html;q=0, */*;q=1" || mediaType === "text/markdown") &&
  (accept !== "text/html;q=0.5, */*;q=0.9" || mediaType === "text/markdown") &&
  (accept !== "text/*;q=0.8, text/html;q=0.5" || mediaType === "text/markdown") &&
  (accept !== "text/markdown, */*;q=0.1" || mediaType === "text/markdown");

export const rejectedRangesReturnNull = () =>
  (accept !== "text/*;q=0, */*;q=1" || mediaType === null) &&
  (accept !== "application/json" || mediaType === null) &&
  (accept !== "text/html;q=0, text/markdown;q=0" || mediaType === null) &&
  (accept !== "text/markdown;Q=0, text/html;q=0" || mediaType === null) &&
  (accept !== "text/markdown;q=invalid" || mediaType === null);

export const documentPathsAreNegotiated = () =>
  !(
    path === "/" ||
    path === "/about" ||
    path === "/calendario" ||
    path === "/spettacoli" ||
    path === "/spettacoli/" ||
    path === "/contact" ||
    path === "/privacy/" ||
    path === "/spettacoli/comico" ||
    path === "/index.html" ||
    path === "/landing.HTML" ||
    path === "/foo.txt.html"
  ) || documentPath;

export const nonDocumentPathsAreSkipped = () =>
  !(
    path === "/api/markdown/home" ||
    path === "/api/contact" ||
    path === "/_image" ||
    path === "/llms.txt" ||
    path === "/robots.txt" ||
    path === "/assets/photo.jpg" ||
    path === "/foo.html.txt"
  ) || !documentPath;

export const markdownEndpointsAreCanonical = () =>
  endpoint.startsWith("/api/markdown/") &&
  endpoint !== "/api/markdown/" &&
  !endpoint.includes("//") &&
  (path !== "/" || endpoint === "/api/markdown/home") &&
  (path !== "/about" || endpoint === "/api/markdown/about") &&
  (path !== "/privacy/" || endpoint === "/api/markdown/privacy") &&
  (path !== "/spettacoli/comico" || endpoint === "/api/markdown/spettacoli/comico") &&
  (path !== "/index.html" || endpoint === "/api/markdown/index.html");

export const agentOnlyMarkdownIsPrivate = () =>
  !(cacheServe && cacheReason === "agent") || cacheControl === "private, no-store";

export const otherDecisionsAreSharedlyCacheable = () =>
  (cacheServe && cacheReason === "agent") ||
  cacheControl === "public, max-age=0, s-maxage=300, stale-while-revalidate=86400" ||
  cacheControl === "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800";

export const datedPagesKeepShortLifetime = () =>
  !(path === "/" || path === "/calendario" || path === "/spettacoli/comico") ||
  cacheControl === "private, no-store" ||
  cacheControl === "public, max-age=0, s-maxage=300, stale-while-revalidate=86400";
