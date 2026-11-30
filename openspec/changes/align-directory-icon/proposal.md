# Align the Music Blobs icon

Owner, Codex current session.

Match the directory mark on browser, touch, and PWA install icons in both the active web source and web build templates.

Publish the six browser and install files through exact Cloudflare asset routes.
The build copies the current Ionic source files without requiring Firebase or
Cordova build dependencies. The Firebase app continues to serve the homepage
and manifest. To publish the asset release, run `node brand-icons/build.mjs`
from the repository root, then run `wrangler deploy --config brand-icons/wrangler.jsonc`.
Verify the six paths against the canonical files in `src/assets/icon`.
