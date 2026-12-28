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
<!-- EMDASH:POLICY:BEGIN id="operational-prompt-hydration" version="1.6.0" digest="sha256:0eb902481d733e86770ae77d95ffde6ac71f594cbde7feea8bb48a6e306b77f5" source-revision="0eb902481d733e86770ae77d95ffde6ac71f594c" -->
Split material engineering requests into research-backed briefs guided by repository context and applicable skills. Have a frontier architect compile independently verifiable OpenSpec changes. Give each change one owner through verification. Dispatch ready changes concurrently within approved capacity, using OpenCode with DeepSeek through LiteLLM where suitable and recording provider exceptions. During intake and implementation, inspect current context for reusable code and evidence-backed improvements, and record them in OpenSpec. Put any code an instantaneous SaaS generator could reuse in theme.tools by default, keeping product repositories thin around domain-specific composition. Extract verified host configuration, provisioning, and security posture improvements to install.doctor. Put transferable agent procedures and prompt policy in heymegabyte/agent-skills. Route other domain-specific improvements to the repository that owns the capability, and migrate affected consumers under existing authorization. Verify integrated results, update documentation and consumers, and deliver authorized changes. Refresh evidence until no justified in-scope work remains and preserve resumable state. Use exact source and tests for implementation facts and OpenSpec for requirements. Use direct reads for literals, scoped Codebase Memory plus current source for relationships, local Context Mode for substantial evidence, and screenshots for visual review. Use qualified RTK filtering for eligible human-readable shell output. Keep structured, byte-sensitive, and decision-critical evidence raw. Follow emitted `rtk recall <hash>` before rerunning, and use `rtk bypass` for deliberate raw execution.

The policy is projected only through supported user-controlled repository, global, plugin, harness, coordinator, and worker surfaces. It never claims to replace provider-controlled system or developer instructions. Explicit user corrections, platform constraints, authorization boundaries, and higher-priority instructions remain controlling.
<!-- EMDASH:POLICY:END -->
