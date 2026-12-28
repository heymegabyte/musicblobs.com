# OpenSpec Technical Design — Streamlined `@theme.tools` 28-Library Thin-Shell (`musicblobs.com`)

## 1. Architecture & Archetype Classification

- **Repository**: `musicblobs.com` (`https://musicblobs.com`)
- **Classified Archetype**: `media-cinema-and-directory`
- **Runtime Composition Adapter**: `src/theme-tools-thin-shell.ts`
- **Manifest**: `theme.tools.json` (`schemaVersion: 2`)
- **Self-Verification Command**: `node --experimental-strip-types src/theme-tools-thin-shell.ts --verify`

## 2. Discovered Screens, Components, Sections & Routes (`25` Inventoried)

| Relative Path | Canonical `@theme.tools/*` Delegation | Visual Convergence Contract |
| :--- | :--- | :--- |
| `src/pages/copyright/copyright.html` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/copyright/copyright.module.ts` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/copyright/copyright.ts` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/copyright-report/copyright-report.html` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/copyright-report/copyright-report.module.ts` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/copyright-report/copyright-report.ts` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/custom-home/custom-home.html` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/custom-home/custom-home.module.ts` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/custom-home/custom-home.ts` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/favorites/favorites.html` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/favorites/favorites.module.ts` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/favorites/favorites.ts` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/history/history.html` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/history/history.module.ts` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/history/history.ts` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/home/home.html` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/home/home.module.ts` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/home/home.ts` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/music-list/music-list.html` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/music-list/music-list.module.ts` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/music-list/music-list.ts` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/privacy-policy/privacy-policy.html` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/privacy-policy/privacy-policy.module.ts` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/privacy-policy/privacy-policy.ts` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |
| `src/pages/search/search.html` | `@theme.tools/ui` / `@theme.tools/blog` / `@theme.tools/media-video` | 16 states (`0.333s` OKLCH) |

## 3. Cross-Cutting Platform Invariants

1. **VoiceKit `$17,000` Startup Credits Grant**: Replaces ElevenLabs everywhere (`primaryProvider: "voicekit"`, fallback `melotts-workers-ai` -> `piper-local`).
2. **Sovereign 8-Pillar Telemetry**: W3C `traceparent`, GTM Consent Mode v2 default-deny (`gcs=G100`), Langfuse Cloud v4 OTLP with strict `2500ms` `AbortSignal.timeout(2500)` fail-open and 3-strike circuit breaker.
3. **Cloudflare 13-Dimension Free-Tier Edge**: 5 WAF Custom Rules, 1 Rate Limit Rule, 4 Edge Security Headers, 2 Cache Rules, Zstd+Brotli+Gzip Compression Rule, API-Safe Config Rule, Smart Tiered Cache, Bot Fight Mode, Leaked Credentials Check, Page Shield, DNSSEC, URL Normalization (`scope: "both"`), and 25 Zone Settings.
