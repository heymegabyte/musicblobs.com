importScripts(
  "https://storage.googleapis.com/workbox-cdn/releases/3.2.0/workbox-sw.js",
  "./assets/js/firebase-app.js",
  "./assets/js/firebase-messaging.js"
);

if (workbox && self.location.hostname !== "embed.musicblobs.com" && self.location.hostname !== "feed.musicblobs.com" && self.location.hostname !== "auth.musicblobs.com") {
  workbox.setConfig({
    debug: false
  });
  workbox.core.setCacheNameDetails({
    prefix: "music-blobs",
    suffix: "v26"
  });
  workbox.core.setLogLevel(workbox.core.LOG_LEVELS.debug);
  workbox.skipWaiting();
  workbox.clientsClaim();
  workbox.precaching.precacheAndRoute([]);
  /*workbox.precaching.precacheAndRoute([{
    "url": "/assets/fonts/ionicons.woff2?v=3.0.0-alpha.3"
  }]);*/
  workbox.routing.registerNavigationRoute("/single-page-app.html", {
    whitelist: [
      new RegExp(/^\/$/),
      new RegExp(/^\/home/),
      new RegExp(/^\/uploads/),
      new RegExp(/^\/visualizer/),
      new RegExp(/^\/chart/),
      new RegExp(/^\/history/),
      new RegExp(/^\/search/),
      new RegExp(/^\/settings/),
      new RegExp(/^\/privacy-policy/),
      new RegExp(/^\/copyright/),
      new RegExp(/^\/terms-of-service/),
      new RegExp(/^\/unsubscribe/)
    ],
    blacklist: [
      new RegExp(/.xml$/),
      new RegExp(/opensearch/),
      new RegExp(/embed\//)
    ]
  });
  workbox.routing.registerRoute(
    /\.(?:png|svg|jpg|webp|ico|woff|woff2|eot|ttf)$/,
    workbox.strategies.cacheFirst({
      cacheName: "misc-static-cache"
    })
  );
  workbox.routing.registerRoute(
    /\/assets\/.*/,
    workbox.strategies.cacheFirst({
      cacheName: "asset-cache"
    })
  );
  workbox.routing.registerRoute(
    'https://www.gstatic.com/cast/sdk/libs/sender/1.0/cast_framework.js',
    workbox.strategies.staleWhileRevalidate({
      cacheName: "google-cast"
    })
  );
  workbox.routing.registerRoute(
    'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1',
    workbox.strategies.staleWhileRevalidate({
      cacheName: "google-cast"
    })
  );
  workbox.routing.registerRoute(
    /https:\/\/.*.musicblobs.com\/.*.(jpg|webp|png)\?v=.*$/,
    workbox.strategies.cacheFirst({
      cacheName: "google-image-cache",
      plugins: [
        new workbox.expiration.Plugin({
          maxEntries: 500,
          maxAgeSeconds: 2592000
        }),
        new workbox.cacheableResponse.Plugin({
          statuses: [200]
        })
      ]
    })
  );
  workbox.routing.registerRoute(
    /https:\/\/.*.cloudfront.net\/png\/.*.(png)$/,
    workbox.strategies.cacheFirst({
      cacheName: "cloudfront-image-cache",
      plugins: [
        new workbox.expiration.Plugin({
          maxEntries: 50,
          maxAgeSeconds: 2592000
        }),
        new workbox.cacheableResponse.Plugin({
          statuses: [0, 200]
        })
      ]
    })
  );
  workbox.googleAnalytics.initialize();
}

var messaging;
if ((self.Notification || self.webkitNotifications) && self.location.hostname !== "embed.musicblobs.com" && self.location.hostname !== "feed.musicblobs.com" && self.location.hostname !== "auth.musicblobs.com") {
  firebase.initializeApp({
    messagingSenderId: "103214312989"
  });

  messaging = firebase.messaging();

  messaging.setBackgroundMessageHandler(function (payload) {
    if (payload.notification && payload.notification.type) {
      var title = payload.notification.title ? payload.notification.title : "Find the Best New Music | Music Blobs";
      var body = payload.notification.body ? payload.notification.body : "Check out the latest features of Music Blobs and discover awesome new music.";
      var image = payload.notification.image ? payload.notification.image : 'https://musicblobs.com/assets/icon/apple-touch-icon.png';
      var click_action = payload.notification.click_action ? payload.notification.click_action : "https://musicblobs.com/home";
      var notificationTitle = title;
      var notificationOptions = {
        body: body,
        icon: image,
        click_action: click_action
      };

      return self.registration.showNotification(notificationTitle,
        notificationOptions);
    } else {
      return null;
    }
  });
}
