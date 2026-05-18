# musicblobs.com

A progressive, Ionic app for music lovers. Live at [musicblobs.com](https://musicblobs.com).

## Tech Stack

- **Ionic** (Ionic Angular 3 / `@ionic/app-scripts`)
- **Angular 5**
- **Cordova** (Android target)
- **Firebase** / Firestore (`@angular/fire`)
- **Workbox** for service worker / PWA caching

## Prerequisites

- Node.js and npm
- Ionic CLI (`npm install -g ionic`)
- For native builds: Cordova and the Android SDK

## Getting Started

Clone the repo and install dependencies:

```sh
git clone https://github.com/heymegabyte/musicblobs.com.git
cd musicblobs.com
npm install
npm run patch
```

`npm run patch` applies local module patches via `module-patch.js` and must be
run after every fresh `npm install`.

## Development (live reload)

```sh
ionic serve
```

## Production Builds

Web build (outputs to `www/`, including cache-busted assets, service worker,
and Handlebars templates copied into `functions/views/layouts/`):

```sh
npm run build-www
```

Cordova build (used for the Android app):

```sh
npm run build-cordova
```

## Other Scripts

- `npm run build` – Ionic app-scripts build
- `npm run clean` – clean build artifacts
- `npm run lint` – run TSLint

## Debugging Chromecast / Android Device

Connect to a device over the network with adb:

```sh
adb connect <ip-address>
```

## Project Layout

- `src/` – Ionic/Angular application source
- `src-native/`, `src-web/` – platform-specific overrides swapped in by the
  Gulp tasks during native vs. web builds
- `functions/` – Firebase Cloud Functions (SSR templates live in
  `functions/views/layouts/`)
- `resources/` – app icons and splash screens
- `scripts/`, `gulpfile.js`, `post-build.js`, `cache-busting.js` – build
  pipeline helpers
- `workbox-config.js` – service worker / PWA configuration

## License

Private project. All rights reserved.
