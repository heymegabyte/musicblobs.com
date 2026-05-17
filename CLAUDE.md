# musicblobs.com

## Purpose

Angular + Ionic music application (streaming/media UX) requiring polished player and mobile-friendly behavior.

## Scope

This skill contains **site-specific/domain-specific logic only**.

It is automatically composed with the shared base layer:
- `.agentskills/base-layer/SKILL.md` (folder)
- base skill slug: `cloudflare-angular-saas`

Do **not** duplicate generic process rules here (TDD loop, Playwright discipline, Semgrep, deploy verification, docs gates). Those belong to the base layer.

## Auto-Inclusion (Repository Detection)

Claude Code / Emdash should auto-select this overlay when repository evidence points to **musicblobs.com**:
- git remote / repo name / workspace name
- package or app names
- Cloudflare routes / deployment URLs / domains
- README / docs / branding references

If multiple overlays appear possible, choose the closest one, state the assumption, and continue.

## Site-Specific Focus Areas

- Playback UX, queue/state management, and media controls
- Angular + Ionic mobile/responsive flows and offline-friendly behaviors (if applicable)
- Media metadata browsing/search and performance on content-heavy screens
- Visual and interaction verification for player states and navigation
