import { shouldServeMarkdown } from "@vercel/agent-readability";
import { defineMiddleware } from "astro:middleware";
import {
  addVary,
  documentCacheControl,
  isDocumentPath,
  markdownEndpointPath,
  notAcceptableResponse,
  preferredMediaType,
} from "./lib/content-negotiation";

export const onRequest = defineMiddleware(async (context, next) => {
  const { request } = context;
  const pathname = new URL(request.url).pathname;

  if (!isDocumentPath(pathname)) return next();

  if (preferredMediaType(request.headers.get("accept")) === null) return notAcceptableResponse();

  const decision = shouldServeMarkdown(request);
  const response = decision.serve
    ? await context.rewrite(new URL(markdownEndpointPath(pathname), request.url))
    : await next();

  const headers = new Headers(response.headers);
  addVary(headers, "Accept", "Accept-Encoding");
  if (request.method === "GET" && response.status === 200 && !headers.has("Cache-Control")) {
    headers.set("Cache-Control", documentCacheControl(decision, pathname));
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
});
