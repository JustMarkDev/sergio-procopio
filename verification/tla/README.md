# Formal verification

These models use [tla-ts](https://tla-ts.com) to check the real functions in `src/`. The pinned version is patched in `patches/`.

```shell
bun run formal
```

- `content-negotiation.tla.ts`: the right format is chosen for each `Accept` header, only documents are negotiated, and cache rules match the response.
- `contact-security.tla.ts`: email headers can't be injected, HTML is escaped, and only a filled honeypot flags a submission.

Each model covers a small, fixed set of inputs. Code that uses `Headers`, `Response`, `Intl` or the rate limiter's in-memory `Map` can't be modeled here.
