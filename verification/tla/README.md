# Formal verification with TLA-ts

`tla-ts` transpiles the TypeScript models in this folder to TLA+ and exhaustively model-checks them within finite input bounds.

```shell
bun run formal
```

The command runs `tla "verification/tla/*.tla.ts" -noTE` using `tla@0.0.22`, patched by `patches/tla@0.0.22.patch` through Bun's `patchedDependencies`. Each model imports the real functions from `src/`; no logic is copied into the models.

## Models

### `content-negotiation.tla.ts`

Imports `preferredMediaType`, `isDocumentPath`, `markdownEndpointPath` and `documentCacheControl` from `src/lib/content-negotiation.ts`.

- Inputs are finite literal unions: 20 `Accept` header values (absent, empty, whitespace, comma-only, explicit HTML/Markdown, quality ties, wildcards, `q=0`, invalid `q`), 18 document/asset paths, and every `{ serve, reason }` cache decision on 5 representative pages with and without event dates.
- Actions take a full snapshot and reset the other slices, since the functions are pure and independent. This keeps the search focused on input coverage instead of the Cartesian product of unrelated results.
- Invariants: `emptyAcceptDefaultsToHtml`, `explicitMediaRangesResolve`, `qualityAndSpecificityDecide`, `rejectedRangesReturnNull`, `documentPathsAreNegotiated`, `nonDocumentPathsAreSkipped`, `markdownEndpointsAreCanonical`, `agentOnlyMarkdownIsPrivate`, `otherDecisionsAreSharedlyCacheable`, `datedPagesKeepShortLifetime`.
- Passing run: 21,557 states generated, 317 distinct states, depth 3.

### `contact-security.tla.ts`

Imports `sanitizeEmailHeader`, `escapeHtml` and `isHoneypotSubmission` from `src/actions/contact-security.ts`.

- Inputs are finite literal unions: 11 header strings (empty, whitespace, plain, extra spaces, CRLF header injection, tab, NUL, DEL, mixed controls), 8 HTML strings (tags, quotes, ampersand, entities), and 5 honeypot values (absent-like empty/whitespace/tab-only and filled).
- Actions take full snapshots as in the negotiation model.
- Invariants: `sanitizedHeadersMatchSpec`, `sanitizedHeadersAreSingleLine`, `sanitizedHeadersAreNormalized`, `sanitizedHeadersNeverGrow`, `escapedMarkupMatchesSpec`, `escapedMarkupHasNoRawTagsOrQuotes`, `escapedMarkupNeverShrinks`, `honeypotFlagsOnlyFilledFields`.
- Passing run: 2,881 states generated, 120 distinct states, depth 3.

TLA-ts also fingerprints the modeled JavaScript heap, so the distinct-state counts include heap variants and are higher than the number of logical input snapshots. The models use small literal domains so the full search stays fast enough for CI.

## Bug found and fixed

`preferredMediaType` returned `null` for `""`, whitespace-only and comma-only `Accept` headers, because `parseAccept("")` produced one entry with an empty media type. `src/middleware.ts` turns `null` into a `406 Not Acceptable`, although an empty `Accept` list means no preference (and defaults to HTML). The fix filters empty media ranges out of `parseAccept`, so the existing `entries.length === 0` branch returns `"text/html"`. Regression tests were added in `src/lib/content-negotiation.test.ts`.

## Out of scope

- `addVary`, `markdownResponse` and `notAcceptableResponse` use host `Headers`/`Response` objects; TLA-ts rejects them (`tla-ts can't run the host's Headers`). They remain covered by unit tests.
- `documentMarkdownDecision` / `shouldServeDocumentMarkdown` delegate to `@vercel/agent-readability`; they remain covered by unit tests.
- `isRateLimited` keeps its timestamps in a module-level `Map`. TLA-ts tracks that Map and its growing arrays as heap state, which makes the state space infeasible for this model; it remains covered by unit tests.
- `calendar-dates.ts` relies on `Intl`/`Date` timezone behavior and is not part of these models.
- Unicode whitespace/C1 control inputs for `sanitizeEmailHeader` are exercised by ad-hoc checks but excluded from the formal header domain because they slow heap fingerprinting; the formal domain still covers C0 controls, DEL and line breaks.
