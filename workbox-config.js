module.exports = {
  "globDirectory": "www/",
  "globPatterns": [
    'single-page-app.html',
    "assets/fonts/montserrat-v10-latin-700.woff2",
    "assets/fonts/montserrat-v10-latin-regular.woff2",
    "assets/icon/hypem.png",
    "assets/icon/favicon-32x32.png",
    "assets/icon/soundcloud.png",
    "assets/icon/itunes.svg",
    "assets/icon/lastfm.svg",
    "assets/icon/spotify.svg",
    "assets/images/headphone-girl.png",
    "assets/images/placeholder.png",
    "assets/images/placeholder-100.png",
    "assets/js/dependencies-refresh.min.js",
    "assets/js/croppie.min.js",
    "build/**/*.js",
    "build/**/*.css",
    "browserconfig.xml"
  ],
  "dontCacheBustUrlsMatching": new RegExp('.+\.[a-f0-9]{10}\..+|.*(png|svg|woff2|ico|jpg)$'),
  "maximumFileSizeToCacheInBytes": 5000000,
  "swSrc": "src/service-worker.js",
  "swDest": "www/service-worker.js"
};
