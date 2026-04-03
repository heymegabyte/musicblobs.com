"use strict";

declare let $: any;
declare let window: any;
declare let document: any;
declare let console: any;
declare let exports: any;
declare let Buffer: any;

import * as _ from "lodash";
import * as nodeID3 from "node-id3";
import * as firebase from "firebase-admin";
import * as functions from "firebase-functions";
import * as request from "bhttp";
import * as fs from "fs";
import * as cheerio from "cheerio";
import * as sanitize from "sanitize-filename";
import * as pathExtension from "path";
import * as sharp from "sharp";
import * as puppeteer from "puppeteer";
import * as BluebirdPromise from "bluebird";
import * as firebaseEncode from "firebase-encode";
import * as express from "express";
import * as parseUrl from "parseurl";
import * as handlebars from "express-handlebars";
import * as cors from "cors";
import * as algoliasearch from "algoliasearch";
import * as regularRequest from "request";
import { BackgroundPattern, HashLogo, TextLogo, PlayLogo } from "./svg";
import { CHANNELS } from "./channels";
const pdk = require("node-pinterest");
const BitlyClient = require("bitly");
const Mailchimp = require("mailchimp-api-v3");
const Twitter = require("twitter");
const tumblr = require("tumblr");
const NounProject = require("the-noun-project");
const mp3Duration = require('mp3-duration');
const acrcloud = require('acrcloud');
const MP3Cutter = require('mp3-cutter');
const LastFMAPI = require('lastfm-api-fixed');
const Spotify = require('spotify-web-api-node');
const mandrill = require('mandrill-api/mandrill');
const crypto = require('crypto');
const tempDir = `/tmp/`;
const musicDir = `/tmp/`;
const app = firebase.initializeApp();
const db = firebase.firestore();
db.settings({ timestampsInSnapshots: true });
const storage = app.storage();
const fcm = firebase.messaging();
const delays = {
  click: parseInt(functions.config().delays.click),
  default: parseInt(functions.config().delays.default),
  track: parseInt(functions.config().delays.track)
};
const musicCollection = "music";
const channelCollection = "channel";
const puppeteerConfig = {
  browserWSEndpoint: functions.config().browserless.endpoint,
  headless: true
};
const clickConfig = {
  delay: delays.click
};
const pageLoadConfig = {
  waitUntil: functions.config().pageload.waituntil,
  timeout: parseInt(functions.config().pageload.timeout)
};
//const logins = JSON.parse(decodeURI(functions.config().hypem.logins));
const blobber = {
  soundcloud: {
    normalizer: parseFloat(functions.config().soundcloud.normalizer),
    power: parseFloat(functions.config().soundcloud.power)
  },
  hypem: {
    normalizer: parseFloat(functions.config().hypem.normalizer),
    power: parseFloat(functions.config().hypem.power)
  }
};

const algolia = {
  id: functions.config().algolia.app_id,
  apiKey: functions.config().algolia.api_key,
  searchKey: functions.config().algolia.search_key,
  index: functions.config().algolia.index
};

const acrConfig = {
  accessPoint: functions.config().acrcloud.access_point,
  key: functions.config().acrcloud.key,
  secret: functions.config().acrcloud.secret
};

const lfmConfig = {
  key: functions.config().lastfm.key,
  secret: functions.config().lastfm.secret
}

const spotifyConfig = {
  id: functions.config().spotify.id,
  secret: functions.config().spotify.secret
}

const api = express();
const publicAPI = express();
const image = express();
const template = express();
const rss = express();
const channelRSS = express();
const favoriteRSS = express();
const historyRSS = express();
const dashboardRSS = express();
const uploadsRSS = express();
const userUploadsRSS = express();
const meta = express();
const suggestions = express();
const sitemap = express();
let hashLogo, textLogo, playLogo, backgroundPattern, charts, cacheBucket, currentPage, currentPageId;

const whitelist = [
  "https://musicblobs.com",
  "http://localhost:8100",
  "http://localhost:8080",
  "https://music.megabyte.space"
];
const corsOptions = {
  origin: function (origin, callback) {
    if (origin === undefined || whitelist.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.warn('Not allowed by CORS', origin);
      callback(new Error("Not allowed by CORS"));
    }
  }
};

function postToTumblr(title, url, imageUrl, description) {
  return new Promise(resolve => {
    db.collection("application").doc("tumblr").get().then((doc) => {
      const data = doc.data();
      if (data.activated) {
        const oauth = {
          consumer_key: data.consumer_key,
          consumer_secret: data.consumer_secret,
          token: data.token,
          token_secret: data.token_secret
        };
        const blog = new tumblr.Blog("musicblobs.tumblr.com", oauth);
        const options = {
          title: title,
          url: url,
          publisher: "MusicBlobs",
          photos: [
            {
              caption: title,
              original_size: {
                width: 500,
                height: 500,
                url: imageUrl
              }
            }
          ],
          description: description
        };
        blog.link(options, (error, response) => {
          if (error) {
            console.error("Error posting to Tumblr", error);
            resolve();
          } else {
            resolve();
          }
        });
      }
    });
  });
}

function queueSongOfDayCandidate(id, bitlyLink, musicblobScore, hoursOnChart) {
  return new Promise(resolve => {
    db.collection("robot").doc("facebook").collection("page-posts").doc(id).set({
      message: "Top Ranking New Song (of the Day) " + bitlyLink,
      processed: false,
      processedTwo: false,
      processedThree: false,
      processedFour: false,
      shortlink: bitlyLink,
      musicblob: musicblobScore,
      hours: hoursOnChart
    }).then(() => {
      resolve();
    });
  });
}

function postToPinterest(category, note, link, imageLink) {
  return new Promise(resolve => {
    const pinterest = pdk.init(functions.config().pinterest.access_token);
    let boardId;
    for (const channel of CHANNELS.LIST) {
      if (channel.chart === category) {
        boardId = channel.pinterest;
      }
    }
    pinterest
      .api("pins", {
        method: "POST",
        body: {
          board: boardId,
          note: note,
          link: link,
          image_url: imageLink
        }
      })
      .then(() => {
        resolve();
      })
      .catch(error => {
        console.error(
          "Error posting " + link + " to the " + category + " category board.",
          error
        );
        resolve();
      });
  });
}

function postToTwitter(status) {
  return new Promise(resolve => {
    const client = new Twitter({
      consumer_key: functions.config().twitter.consumer_api_key,
      consumer_secret: functions.config().twitter.consumer_api_secret,
      access_token_key: functions.config().twitter.access_token,
      access_token_secret: functions.config().twitter.access_token_secret
    });
    client.post(
      "statuses/update",
      { status: status },
      (error, tweet, response) => {
        if (error) {
          console.error(
            'Error posting tweet for status "' + status + '".',
            error
          );
          resolve();
        } else {
          resolve();
        }
      }
    );
  });
}

function postToUserTwitter(status, accessTokenKey, accessTokenSecret) {
  return new Promise(resolve => {
    const client = new Twitter({
      consumer_key: functions.config().twitter.consumer_api_key,
      consumer_secret: functions.config().twitter.consumer_api_secret,
      access_token_key: accessTokenKey,
      access_token_secret: accessTokenSecret
    });
    client.post('statuses/update',
      { status: status },
      (error, tweet, response) => {
        if (error) {
          console.error('Error posting to users Twitter:' + status, error);
          resolve();
        }
      });
  });
}

/*async function postToFacebook(text, link) {
  const browser = await puppeteer.connect(puppeteerConfig);
      //const browser = await puppeteer.launch({headless: false});
      console.log("Connected to browserless instance for Facebook autoposting.");
      const page = await browser.newPage();
      await page.goto("https://facebook.com", pageLoadConfig);
      await sleep(delays.default);
      await loginToFacebook(page);
      await sleep(delays.default);
      await sleep(delays.default);
      await browser.close();
}

async function loginToFacebook(page) {
  try {
    const loggedIn = await page.evaluate(() => {
      return Promise.resolve($("body.UIPage_LoggedOut").length !== 1);
    });
    if (!loggedIn) {
      await sleep(delays.default);
      const login = {
        username: 'kibln8@pegasus.rutgers.edu',
        password: 'L3tm31n8388?bZbZ'
      };
      await page.evaluate(i => {
        $("#email").val(i.username);
        $("#pass").val(i.password);
      }, login);
      await sleep(delays.default);
      await page.click("#loginbutton > input", clickConfig);
      await sleep(delays.default);
    }
  } catch (e) {
    console.error("loginToFacebook() failed: ", e);
  }
}*/

sitemap.engine("handlebars", handlebars({ defaultLayout: "sitemap" }));
sitemap.set("view engine", "handlebars");
sitemap.get("/sitemap.xml", async (req, res) => {
  const entries = [];
  for (const channel of CHANNELS.LIST) {
    if (channel.slug !== "home" && channel.slug !== "rss") {
      entries.push({
        url:
          "https://musicblobs.com/charts/" +
          channel.service.toLowerCase() +
          "/" +
          channel.slug,
        changefreq: "weekly",
        priority: 0.8
      });
    }
  }
  entries.push({
    url: "https://musicblobs.com/uploads",
    changefreq: "weekly",
    priority: 0.8
  });
  for (const channel of CHANNELS.LIST) {
    if (channel.slug !== "home" && channel.slug !== "rss") {
      entries.push({
        url: "https://musicblobs.com/rss/" + channel.slug + ".xml",
        changefreq: "weekly",
        priority: 0.7
      });
    }
  }
  entries.push({
    url: "https://musicblobs.com/rss/uploads.xml",
    changefreq: "weekly",
    priority: 0.7
  })
  await db
    .collection("music")
    .where("available", "==", true)
    .get()
    .then((musicForXML: any) => {
      for (const rawDoc of musicForXML.docs) {
        const doc = rawDoc.data();
        let url = doc.title;
        if (doc.artist) {
          url = url + "-" + doc.artist;
        }
        url = "https://musicblobs.com/visualizer/" + encodeURIComponent(url);
        entries.push({
          url: url,
          lastmod: doc.lastSeen.toDate().toISOString(),
          changefreq: "never",
          priority: 0.1
        });
      }
    });
  const renderConfig: any = {};
  renderConfig.entries = entries;
  res.set("Content-Type", "application/xml");
  res.render("sitemap", renderConfig);
});

exports.SiteMap = functions.https.onRequest(sitemap);

suggestions.get("/opensearch*", async (req, res) => {
  // ["sea",["sears","search engines","search engine","search","sears.com","seattle times"],["7,390,000 results","17,900,000 results","25,700,000 results","1,220,000,000 results","1 result","17,600,000 results"],["http://example.com?q=sears","http://example.com?q=search+engines","http://example.com?q=search+engine","http://example.com?q=search","http://example.com?q=sears.com","http://example.com?q=seattle+times"]]
  const pathname = parseUrl(req).pathname;
  console.warn("/opensearch* request pathname", pathname);
  if (
    pathname.substring(0, "/opensearch/suggestions".length) !==
    "/opensearch/suggestions"
  ) {
    res
      .status(404)
      .json(
        "Invalid URL. OpenSearch suggestion URLs should start with /opensearch/suggestions"
      );
  } else {
    const query = decodeURIComponent(req.query.search);
    const searchResults = await getSearchResults(query);
    if (searchResults) {
      const recommendations = [];
      const descriptions = [];
      const urls = [];
      for (const result of searchResults) {
        recommendations.push(result.recommendation);
        descriptions.push(result.genre);
        urls.push(result.url);
      }
      res.status(200).json([query, recommendations, descriptions, urls]);
    } else {
      res.status(200).json([]);
    }
  }
});

exports.OpenSearch = functions.https.onRequest(suggestions);

function getSearchResults(query): any {
  return new Promise(resolve => {
    const algoliaClient = algoliasearch(algolia.id, algolia.apiKey);
    const algoliaIndex = algoliaClient.initIndex(
      functions.config().algolia.index
    );
    algoliaIndex.search(
      {
        query: query,
        hitsPerPage: 8
      },
      (err, content) => {
        if (err) {
          console.error("getSearchResults() error:", err);
          resolve(false);
        }
        const results = [];
        for (const hit of content.hits) {
          let recommendation = hit.title;
          if (hit.artist !== "") {
            recommendation = recommendation + " by " + hit.artist;
          }
          let urlTag = hit.title;
          if (hit.artist !== "") {
            urlTag = urlTag + "-" + hit.artist;
          }
          urlTag = encodeURIComponent(urlTag);
          results.push({
            recommendation: recommendation,
            genre: hit.chart + " music from " + hit.service,
            url: "https://musicblobs.com/visualizer/" + urlTag
          });
        }
        resolve(results);
      }
    );
  });
}

meta.use(cors(corsOptions));

meta.get("/meta*", async (req, res) => {
  const path = parseUrl(req).pathname.substring(5);
  let pathname = path;
  while (pathname.indexOf("qmark") !== -1) {
    const index = pathname.indexOf("qmark");
    pathname =
      pathname.substring(index) + "%3F" + pathname.substring(index + 5);
  }
  pathname = pathname.replace(/%252E/g, ".");
  pathname = pathname.replace(/%2523/g, "#");
  let songData;
  if (pathname.substring(0, 12) === "/visualizer/") {
    songData = await getSongMetaData(pathname);
    if (!songData) {
      res.send(404);
      console.log("404", parseUrl(req).pathname);
      return;
    }
  }
  const promises = [];
  promises.push(getMetaData(pathname, songData));
  if (
    pathname.substring(0, 8) === "/search/" ||
    pathname.substring(0, 9) === "/history/" ||
    pathname.substring(0, 11) === "/favorites/" ||
    pathname.substring(0, 10) === "/settings/" ||
    pathname.substring(0, 6) === "/home/"
  ) {
    promises.push(getLinkData(pathname));
  }
  const promiseData = await Promise.all(promises);
  res.status(200).json(promiseData);
});

exports.MetaEngine = functions.https.onRequest(meta);

rss.engine("handlebars", handlebars({ defaultLayout: "rss" }));
rss.set("view engine", "handlebars");
rss.get("/rss.xml", async (req, res) => {
  const promiseData = await Promise.all([
    getPlaylistMeta("/rss"),
    getMetaData("/home")
  ]);
  const playlistMeta: any = promiseData[0];
  const pageData: any = promiseData[1];
  const renderConfig: any = {};
  renderConfig.ttl = 600;
  renderConfig.date = pubDate(new Date());
  renderConfig.songs = [];
  renderConfig.canonical = "https://musicblobs.com/home";
  renderConfig.rssLink = "https://feed.musicblobs.com/rss.xml";
  renderConfig.channelTitle = pageData.title;
  renderConfig.description = pageData.description;
  renderConfig.category = "All the Latest Music on Music Blobs";
  for (const track of playlistMeta) {
    let title = track.title;
    const artist = track.artist;
    if (artist !== "") {
      title = title + " by " + artist;
    }
    const url =
      "https://musicblobs.com/visualizer/" + encodeURIComponent(track.id);
    const firstSeen = pubDate(track.firstSeen.toDate());
    const author =
      track.artist !== ""
        ? track.artist
        : "Unknown artist who published on " + track.service;
    let source;
    if (track.postURL && track.postURL.length > 0) {
      source = track.postURL[0];
    } else {
      source = track.service;
    }
    const description = addMetaDescriptionForRSS({}, track).description;
    const channels = extractCharts(track.on);
    const art = track.artcors.replace(
      "storage.googleapis.com/music-blobs-original-images",
      "rss.musicblobs.com"
    );
    const encodedUrl = encodeURIComponent(
      "https://musicblobs.com/visualizer/" + track.id
    );
    let tags = "musicblobs,amazing,visualizer,popularmusic";
    for (const tag of channels) {
      tags = tags + "," + tag.replace(" ", "-");
    }
    tags = encodeURIComponent(tags);
    const encodedTitle = encodeURIComponent(title);
    const shareDescription = "Check out this amazing visualizer for " + title;
    const srccors = track.srccors;
    const srclength = track.srclength;
    let shorturl = track.shorturl;
    shorturl = encodeURIComponent(shorturl);
    renderConfig.songs.push({
      title: title,
      url: url,
      firstSeen: firstSeen,
      author: author,
      source: source,
      description: description,
      channels: channels,
      art: art,
      encodedUrl: encodedUrl,
      tags: tags,
      shareDescription: shareDescription,
      encodedTitle: encodedTitle,
      srccors: srccors,
      srclength: srclength,
      encodedShortUrl: shorturl
    });
  }
  res.set("Content-Type", "application/rss+xml");
  res.render("rss", renderConfig);
});

exports.RSSHomeFeed = functions.https.onRequest(rss);

userUploadsRSS.engine("handlebars", handlebars({ defaultLayout: "rss" }));
userUploadsRSS.set("view engine", "handlebars");
userUploadsRSS.get("/rss/uploads/:channel", async (req, res) => {
  const pathname = parseUrl(req).pathname;
  const username = pathname
    .replace(".xml", "")
    .substring(pathname.lastIndexOf("/") + 1);
  let newPath;
  if (username.length < 21) {
    await db
      .collection("users")
      .where("displayName", "==", username)
      .get()
      .then(userDocs => {
        if (userDocs.docs.length > 0) {
          if (userDocs.docs.length > 1) {
            console.warn(
              "Multiple displayNames match for username " + username
            );
          }
          const doc = userDocs.docs[0];
          newPath = doc.id;
        } else {
          newPath = pathname;
          console.error("No UID found for username " + username);
        }
      });
  } else {
    newPath = pathname;
  }
  const promiseData = await Promise.all([
    getSpecialPlaylistMetaForUserUploads(newPath.replace(".xml", "")),
    getMetaData(newPath.replace(".xml", ""))
  ]);
  const playlistMeta: any = promiseData[0];
  const pageData: any = promiseData[1];
  const renderConfig: any = {};
  renderConfig.ttl = 1440;
  renderConfig.date = pubDate(new Date());
  renderConfig.songs = [];
  renderConfig.canonical = "https://musicblobs.com/uploads/" + username;
  renderConfig.rssLink =
    "https://feed.musicblobs.com/rss/uploads/" + username + ".xml";
  renderConfig.channelTitle = pageData.title;
  renderConfig.description = pageData.description;
  renderConfig.category = username + "'s Uploads";
  for (const track of playlistMeta) {
    let title = track.title;
    const artist = track.artist;
    if (artist !== "") {
      title = title + " by " + artist;
    }
    const url =
      "https://musicblobs.com/visualizer/" + encodeURIComponent(track.id);
    const firstSeen = pubDate(track.firstSeen.toDate());
    const author =
      track.artist !== ""
        ? track.artist
        : "Unknown artist who published on " + track.service;
    let source;
    if (track.postURL && track.postURL.length > 0) {
      source = track.postURL[0];
    } else {
      source = track.service;
    }
    const description = addMetaDescriptionForRSS({}, track).description;
    const channels = extractCharts(track.on);
    const encodedUrl = encodeURIComponent(
      "https://musicblobs.com/visualizer/" + track.id
    );
    let tags = "musicblobs,amazing,visualizer,popularmusic";
    for (const tag of channels) {
      tags = tags + "," + tag.replace(" ", "-");
    }
    tags = encodeURIComponent(tags);
    const shareDescription = "Check out this amazing visualizer for " + title;
    const art = "https://rss.musicblobs.com/" + encodeURIComponent(track.id) + ".jpg";
    const srccors = track.srccors;
    const srclength = track.srclength;
    const encodedTitle = encodeURIComponent(title);
    let shorturl = track.shorturl;
    shorturl = encodeURIComponent(shorturl);
    renderConfig.songs.push({
      title: title,
      url: url,
      firstSeen: firstSeen,
      author: author,
      source: source,
      description: description,
      channels: channels,
      art: art,
      encodedUrl: encodedUrl,
      tags: tags,
      shareDescription: shareDescription,
      encodedTitle: encodedTitle,
      srccors: srccors,
      srclength: srclength,
      encodedShortUrl: shorturl
    });
  }
  res.set("Content-Type", "application/rss+xml");
  res.render("rss", renderConfig);
});

exports.RSSUserUploadsFeed = functions.https.onRequest(userUploadsRSS);

historyRSS.engine("handlebars", handlebars({ defaultLayout: "rss" }));
historyRSS.set("view engine", "handlebars");
historyRSS.get("/rss/history/:channel", async (req, res) => {
  const pathname = parseUrl(req).pathname;
  const username = pathname
    .replace(".xml", "")
    .substring(pathname.lastIndexOf("/") + 1);
  let newPath;
  if (username.length < 21) {
    await db
      .collection("users")
      .where("displayName", "==", username)
      .get()
      .then(userDocs => {
        if (userDocs.docs.length > 0) {
          if (userDocs.docs.length > 1) {
            console.warn(
              "Multiple displayNames match for username " + username
            );
          }
          const doc = userDocs.docs[0];
          newPath = doc.id;
        } else {
          newPath = pathname;
          console.error("No UID found for username " + username);
        }
      });
  } else {
    newPath = pathname;
  }
  const promiseData = await Promise.all([
    getSpecialPlaylistMeta(newPath.replace(".xml", "")),
    getMetaData(newPath.replace(".xml", ""))
  ]);
  const playlistMeta: any = promiseData[0];
  const pageData: any = promiseData[1];
  const renderConfig: any = {};
  renderConfig.ttl = 1440;
  renderConfig.date = pubDate(new Date());
  renderConfig.songs = [];
  renderConfig.canonical = "https://musicblobs.com/history/" + username;
  renderConfig.rssLink =
    "https://feed.musicblobs.com/rss/history/" + username + ".xml";
  renderConfig.channelTitle = pageData.title;
  renderConfig.description = pageData.description;
  renderConfig.category = username + "'s Play History";
  for (const track of playlistMeta) {
    let title = track.title;
    const artist = track.artist;
    if (artist !== "") {
      title = title + " by " + artist;
    }
    const url =
      "https://musicblobs.com/visualizer/" + encodeURIComponent(track.id);
    const firstSeen = pubDate(track.firstSeen.toDate());
    const author =
      track.artist !== ""
        ? track.artist
        : "Unknown artist who published on " + track.service;
    let source;
    if (track.postURL && track.postURL.length > 0) {
      source = track.postURL[0];
    } else {
      source = track.service;
    }
    const description = addMetaDescriptionForRSS({}, track).description;
    const channels = extractCharts(track.on);
    const encodedUrl = encodeURIComponent(
      "https://musicblobs.com/visualizer/" + track.id
    );
    let tags = "musicblobs,amazing,visualizer,popularmusic";
    for (const tag of channels) {
      tags = tags + "," + tag.replace(" ", "-");
    }
    tags = encodeURIComponent(tags);
    const shareDescription = "Check out this amazing visualizer for " + title;
    const art = track.artcors.replace(
      "storage.googleapis.com/music-blobs-original-images",
      "rss.musicblobs.com"
    );
    const srccors = track.srccors;
    const srclength = track.srclength;
    const encodedTitle = encodeURIComponent(title);
    let shorturl = track.shorturl;
    shorturl = encodeURIComponent(shorturl);
    renderConfig.songs.push({
      title: title,
      url: url,
      firstSeen: firstSeen,
      author: author,
      source: source,
      description: description,
      channels: channels,
      art: art,
      encodedUrl: encodedUrl,
      tags: tags,
      shareDescription: shareDescription,
      encodedTitle: encodedTitle,
      srccors: srccors,
      srclength: srclength,
      encodedShortUrl: shorturl
    });
  }
  res.set("Content-Type", "application/rss+xml");
  res.render("rss", renderConfig);
});

exports.RSSHistoryFeed = functions.https.onRequest(historyRSS);

favoriteRSS.engine("handlebars", handlebars({ defaultLayout: "rss" }));
favoriteRSS.set("view engine", "handlebars");
favoriteRSS.get("/rss/favorites/:channel", async (req, res) => {
  const pathname = parseUrl(req).pathname;
  const username = pathname
    .replace(".xml", "")
    .substring(pathname.lastIndexOf("/") + 1);
  let newPath;
  if (username.length < 21) {
    await db
      .collection("users")
      .where("displayName", "==", username)
      .get()
      .then(userDocs => {
        if (userDocs.docs.length > 0) {
          if (userDocs.docs.length > 1) {
            console.warn(
              "Multiple displayNames match for username " + username
            );
          }
          const doc = userDocs.docs[0];
          newPath = doc.id;
        } else {
          newPath = pathname;
          console.error("No UID found for username " + username);
        }
      });
  } else {
    newPath = pathname;
  }
  const promiseData = await Promise.all([
    getSpecialPlaylistMeta(newPath.replace(".xml", ""), false),
    getMetaData(newPath.replace(".xml", ""))
  ]);
  const playlistMeta: any = promiseData[0];
  const pageData: any = promiseData[1];
  const renderConfig: any = {};
  renderConfig.ttl = 1440;
  renderConfig.date = pubDate(new Date());
  renderConfig.songs = [];
  renderConfig.canonical = "https://musicblobs.com/favorites/" + username;
  renderConfig.rssLink =
    "https://feed.musicblobs.com/rss/favorites/" + username + ".xml";
  renderConfig.channelTitle = pageData.title;
  renderConfig.description = pageData.description;
  renderConfig.category = username + "'s Favorites";
  for (const track of playlistMeta) {
    let title = track.title;
    const artist = track.artist;
    if (artist !== "") {
      title = title + " by " + artist;
    }
    const url =
      "https://musicblobs.com/visualizer/" + encodeURIComponent(track.id);
    const firstSeen = pubDate(track.firstSeen.toDate());
    const author =
      track.artist !== ""
        ? track.artist
        : "Unknown artist who published on " + track.service;
    let source;
    if (track.postURL && track.postURL.length > 0) {
      source = track.postURL[0];
    } else {
      source = track.service;
    }
    const description = addMetaDescriptionForRSS({}, track).description;
    const channels = extractCharts(track.on);
    const encodedUrl = encodeURIComponent(
      "https://musicblobs.com/visualizer/" + track.id
    );
    let tags = "musicblobs,amazing,visualizer,popularmusic";
    for (const tag of channels) {
      tags = tags + "," + tag.replace(" ", "-");
    }
    tags = encodeURIComponent(tags);
    const shareDescription = "Check out this amazing visualizer for " + title;
    const art = track.artcors.replace(
      "storage.googleapis.com/music-blobs-original-images",
      "rss.musicblobs.com"
    );
    const srccors = track.srccors;
    const srclength = track.srclength;
    const encodedTitle = encodeURIComponent(title);
    let shorturl = track.shorturl;
    shorturl = encodeURIComponent(shorturl);
    renderConfig.songs.push({
      title: title,
      url: url,
      firstSeen: firstSeen,
      author: author,
      source: source,
      description: description,
      channels: channels,
      art: art,
      encodedUrl: encodedUrl,
      tags: tags,
      shareDescription: shareDescription,
      encodedTitle: encodedTitle,
      srccors: srccors,
      srclength: srclength,
      encodedShortUrl: shorturl
    });
  }
  res.set("Content-Type", "application/rss+xml");
  res.render("rss", renderConfig);
});

exports.RSSFavoritesFeed = functions.https.onRequest(favoriteRSS);

dashboardRSS.engine("handlebars", handlebars({ defaultLayout: "rss" }));
dashboardRSS.set("view engine", "handlebars");
dashboardRSS.get("/rss/home/:channel", async (req, res) => {
  const pathname = parseUrl(req).pathname;
  const username = pathname
    .replace(".xml", "")
    .substring(pathname.lastIndexOf("/") + 1);
  let newPath;
  if (username.length < 21) {
    await db
      .collection("users")
      .where("displayName", "==", username)
      .get()
      .then(userDocs => {
        if (userDocs.docs.length > 0) {
          if (userDocs.docs.length > 1) {
            console.warn(
              "Multiple displayNames match for username " + username
            );
          }
          const doc = userDocs.docs[0];
          newPath = doc.id;
        } else {
          newPath = pathname;
          console.error("No UID found for username " + username);
        }
      });
  } else {
    newPath = pathname;
  }
  const promiseData = await Promise.all([
    getSpecialPlaylistMetaForDashboard(newPath.replace(".xml", "")),
    getMetaData(newPath.replace(".xml", ""))
  ]);
  const playlistMeta: any = promiseData[0];
  const pageData: any = promiseData[1];
  const renderConfig: any = {};
  renderConfig.ttl = 1440;
  renderConfig.date = pubDate(new Date());
  renderConfig.songs = [];
  renderConfig.canonical = "https://musicblobs.com/home/" + username;
  renderConfig.rssLink =
    "https://feed.musicblobs.com/rss/home/" + username + ".xml";
  renderConfig.channelTitle = pageData.title;
  renderConfig.description = pageData.description;
  renderConfig.category = username + "'s Dashboard";
  for (const track of playlistMeta) {
    let title = track.title;
    const artist = track.artist;
    if (artist !== "") {
      title = title + " by " + artist;
    }
    const url =
      "https://musicblobs.com/visualizer/" + encodeURIComponent(track.id);
    const firstSeen = pubDate(track.firstSeen.toDate());
    const author =
      track.artist !== ""
        ? track.artist
        : "Unknown artist who published on " + track.service;
    let source;
    if (track.postURL && track.postURL.length > 0) {
      source = track.postURL[0];
    } else {
      source = track.service;
    }
    const description = addMetaDescriptionForRSS({}, track).description;
    const channels = extractCharts(track.on);
    const encodedUrl = encodeURIComponent(
      "https://musicblobs.com/visualizer/" + track.id
    );
    let tags = "musicblobs,amazing,visualizer,popularmusic";
    for (const tag of channels) {
      tags = tags + "," + tag.replace(" ", "-");
    }
    tags = encodeURIComponent(tags);
    const shareDescription = "Check out this amazing visualizer for " + title;
    const art = "https://rss.musicblobs.com/" + encodeURIComponent(track.id) + ".jpg";
    const srccors = track.srccors;
    const srclength = track.srclength;
    const encodedTitle = encodeURIComponent(title);
    let shorturl = track.shorturl;
    shorturl = encodeURIComponent(shorturl);
    renderConfig.songs.push({
      title: title,
      url: url,
      firstSeen: firstSeen,
      author: author,
      source: source,
      description: description,
      channels: channels,
      art: art,
      encodedUrl: encodedUrl,
      tags: tags,
      shareDescription: shareDescription,
      encodedTitle: encodedTitle,
      srccors: srccors,
      srclength: srclength,
      encodedShortUrl: shorturl
    });
  }
  res.set("Content-Type", "application/rss+xml");
  res.render("rss", renderConfig);
});

exports.RSSDashboardFeed = functions.https.onRequest(dashboardRSS);

channelRSS.engine("handlebars", handlebars({ defaultLayout: "rss" }));
channelRSS.set("view engine", "handlebars");
channelRSS.get("/rss/:channel", async (req, res) => {
  const pathname = parseUrl(req).pathname;
  const promiseData = await Promise.all([
    getPlaylistMeta(pathname.replace(".xml", "")),
    getMetaData(pathname.replace(".xml", ""))
  ]);
  const playlistMeta: any = promiseData[0];
  const pageData: any = promiseData[1];
  const renderConfig: any = {};
  renderConfig.ttl = 1440;
  renderConfig.date = pubDate(new Date());
  renderConfig.songs = [];
  const service =
    pathname.replace(".xml", "") === "/rss/popular" ? "hypem" : "soundcloud";
  renderConfig.canonical =
    "https://musicblobs.com/chart/" +
    service +
    "/" +
    pathname.substring(pathname.lastIndexOf("/") + 1).replace(".xml", "");
  renderConfig.rssLink = "https://feed.musicblobs.com" + pathname;
  renderConfig.channelTitle = pageData.title;
  renderConfig.description = pageData.description;
  const genre = pathname
    .substr(pathname.lastIndexOf("/") + 1)
    .replace(".xml", "");
  for (const channel of CHANNELS.LIST) {
    if (channel.slug === genre) {
      renderConfig.category = channel.genre;
    }
  }
  for (const track of playlistMeta) {
    let title = track.title;
    const artist = track.artist;
    if (artist !== "") {
      title = title + " by " + artist;
    }
    const url =
      "https://musicblobs.com/visualizer/" + encodeURIComponent(track.id);
    const firstSeen = pubDate(track.firstSeen.toDate());
    const author =
      track.artist !== ""
        ? track.artist
        : "Unknown artist who published on " + track.service;
    let source;
    if (track.postURL && track.postURL.length > 0) {
      source = track.postURL[0];
    } else {
      source = track.service;
    }
    const description = addMetaDescriptionForRSS({}, track).description;
    const channels = extractCharts(track.on);
    const encodedUrl = encodeURIComponent(
      "https://musicblobs.com/visualizer/" + track.id
    );
    let tags = "musicblobs,amazing,visualizer,popularmusic";
    for (const tag of channels) {
      tags = tags + "," + tag.replace(" ", "-");
    }
    tags = encodeURIComponent(tags);
    const shareDescription = "Check out this amazing visualizer for " + title;
    const art = track.artcors.replace(
      "storage.googleapis.com/music-blobs-original-images",
      "rss.musicblobs.com"
    );
    const srccors = track.srccors;
    const srclength = track.srclength;
    const encodedTitle = encodeURIComponent(title);
    let shorturl = track.shorturl;
    shorturl = encodeURIComponent(shorturl);
    renderConfig.songs.push({
      title: title,
      url: url,
      firstSeen: firstSeen,
      author: author,
      source: source,
      description: description,
      channels: channels,
      art: art,
      encodedUrl: encodedUrl,
      tags: tags,
      shareDescription: shareDescription,
      encodedTitle: encodedTitle,
      srccors: srccors,
      srclength: srclength,
      encodedShortUrl: shorturl
    });
  }
  res.set("Content-Type", "application/rss+xml");
  res.render("rss", renderConfig);
});

exports.RSSChannelFeed = functions.https.onRequest(channelRSS);

uploadsRSS.engine("handlebars", handlebars({ defaultLayout: "rss" }));
uploadsRSS.set("view engine", "handlebars");
uploadsRSS.get("/rss/uploads.xml", async (req, res) => {
  const pathname = parseUrl(req).pathname;
  const promiseData = await Promise.all([
    getPlaylistMetaForUploads(pathname.replace(".xml", "")),
    getMetaData(pathname.replace(".xml", ""))
  ]);
  const playlistMeta: any = promiseData[0];
  const pageData: any = promiseData[1];
  const renderConfig: any = {};
  renderConfig.ttl = 1440;
  renderConfig.date = pubDate(new Date());
  renderConfig.songs = [];
  renderConfig.canonical = "https://musicblobs.com/uploads";
  renderConfig.rssLink = "https://feed.musicblobs.com" + pathname;
  renderConfig.channelTitle = pageData.title;
  renderConfig.description = pageData.description;
  renderConfig.category = "User Uploads";
  for (const track of playlistMeta) {
    let title = track.title;
    const artist = track.artist;
    if (artist !== "") {
      title = title + " by " + artist;
    }
    const url =
      "https://musicblobs.com/visualizer/" + encodeURIComponent(track.id);
    const firstSeen = pubDate(track.firstSeen.toDate());
    const author =
      track.artist !== ""
        ? track.artist
        : "Unknown artist who published on " + track.service;
    let source;
    if (track.postURL && track.postURL.length > 0) {
      source = track.postURL[0];
    } else {
      source = track.service;
    }
    const description = addMetaDescriptionForRSS({}, track).description;
    const channels = extractCharts(track.on);
    const encodedUrl = encodeURIComponent(
      "https://musicblobs.com/visualizer/" + track.id
    );
    let tags = "musicblobs,amazing,visualizer,popularmusic";
    for (const tag of channels) {
      tags = tags + "," + tag.replace(" ", "-");
    }
    tags = encodeURIComponent(tags);
    const shareDescription = "Check out this amazing visualizer for " + title;
    const art = "https://rss.musicblobs.com/" + encodeURIComponent(track.id) + ".jpg";
    const srccors = track.srccors;
    const srclength = track.srclength;
    const encodedTitle = encodeURIComponent(title);
    let shorturl = track.shorturl;
    shorturl = encodeURIComponent(shorturl);
    renderConfig.songs.push({
      title: title,
      url: url,
      firstSeen: firstSeen,
      author: author,
      source: source,
      description: description,
      channels: channels,
      art: art,
      encodedUrl: encodedUrl,
      tags: tags,
      shareDescription: shareDescription,
      encodedTitle: encodedTitle,
      srccors: srccors,
      srclength: srclength,
      encodedShortUrl: shorturl
    });
  }
  res.set("Content-Type", "application/rss+xml");
  res.render("rss", renderConfig);
});

exports.RSSUploadsFeed = functions.https.onRequest(uploadsRSS);

function pubDate(date) {
  const pieces = date.toString().split(" "),
    offsetTime = pieces[5].match(/[-+]\d{4}/),
    offset = offsetTime ? offsetTime : pieces[5],
    parts = [
      pieces[0] + ",",
      pieces[2],
      pieces[1],
      pieces[3],
      pieces[4],
      offset
    ];

  return parts.join(" ");
}

template.engine("handlebars", handlebars({ defaultLayout: "main" }));
template.set("view engine", "handlebars");
template.get("*", async (req, res) => {
  const path = parseUrl(req).pathname;
  let pathname = path;
  while (pathname.indexOf("qmark") !== -1) {
    const index = pathname.indexOf("qmark");
    pathname =
      pathname.substring(index) + "%3F" + pathname.substring(index + 5);
  }
  pathname = pathname.replace(/%252E/g, ".");
  pathname = pathname.replace(/%2523/g, "#");
  let type;
  if (pathname.substring(0, 12) === "/visualizer/") {
    type = "song";
  } else if (pathname.substring(0, 9) === "/history/") {
    type = "history";
  } else if (pathname.substring(0, 11) === "/favorites/") {
    type = "favorites";
  } else if (pathname.substring(0, 7) === "/chart/") {
    type = "chart";
  } else if (pathname.substring(0, 6) === "/home/") {
    type = "dashboard";
  } else if (pathname.substring(0, 5) === "/home") {
    type = "home";
  } else if (pathname.substring(0, 9) === "/uploads/") {
    type = "user-uploads";
  } else if (pathname.substring(0, 8) === "/uploads") {
    type = "uploads";
  } else {
    type = "page";
  }
  const renderConfig: any = {};
  const promises = [];
  let songData;
  if (pathname.substring(0, 12) === "/visualizer/") {
    songData = await getSongMetaData(pathname);
    if (!songData) {
      res.send(404);
      console.log("404", path);
      return;
    }
    renderConfig.songData = songData;
    promises.push(getMetaData(pathname, songData));
  } else if (pathname.substring(0, 7) === "/chart/" || pathname === "/home") {
    promises.push(getMetaData(pathname));
    promises.push(getPlaylistMeta(pathname));
  } else {
    promises.push(getMetaData(pathname));
  }
  if (
    pathname.substring(0, 11) === "/favorites/" ||
    pathname.substring(0, 8) === "/search/" ||
    pathname.substring(0, 9) === "/history/" ||
    pathname.substring(0, 9) === "/settings" ||
    pathname.substring(0, 6) === "/home/" ||
    pathname.substring(0, 9) === "/uploads/"
  ) {
    promises.push(getLinkData(pathname));
  }
  const promiseData = await Promise.all(promises);
  renderConfig.meta = promiseData[0];
  const pageData: any = promiseData[0];
  let playlistData, linkData;
  if (type === "chart") {
    renderConfig.rssLink = "https://feed.musicblobs.com/rss/" +
      pathname.substring(pathname.lastIndexOf("/")) +
      ".xml";
  } else if (type === "favorites") {
    renderConfig.rssLink = "https://feed.musicblobs.com/rss/favorites/" + pathname.substring(pathname.lastIndexOf("/")) + ".xml";
  } else if (type === "history") {
    renderConfig.rssLink = "https://feed.musicblobs.com/rss/history/" + pathname.substring(pathname.lastIndexOf("/")) + ".xml";
  } else if (type === "dashboard") {
    renderConfig.rssLink = "https://feed.musicblobs.com/rss/home/" + pathname.substring(pathname.lastIndexOf("/")) + ".xml";
  } else if (type === "uploads") {
    renderConfig.rssLink = "https://feed.musicblobs.com/rss/uploads.xml";
  } else if (type === "user-uploads") {
    renderConfig.rssLink = "https://feed.musicblobs.com/rss/uploads/" + pathname.substring(pathname.lastIndexOf("/")) + ".xml";
  } else {
    renderConfig.rssLink = "https://musicblobs.com/rss.xml";
  }
  if (pathname.substring(0, 7) === "/chart/" || pathname === "/home") {
    playlistData = promiseData[1];
    renderConfig.musicPlaylist = playlistData;
    renderConfig.playlistLength = playlistData.length;
    for (const channel of CHANNELS.LIST) {
      if (channel.slug === pathname.substring(pathname.lastIndexOf("/") + 1)) {
        renderConfig.playlistTitle = channel.chart + " on Music Blobs";
      }
    }
    if (pathname === "/home") {
      renderConfig.playlistTitle = "The Latest Music from Music Blobs";
    }
  } else if (
    pathname.substring(0, 8) === "/search/" ||
    pathname.substring(0, 9) === "/history/" ||
    pathname.substring(0, 9) === "/settings" ||
    pathname.substring(0, 11) === "/favorites/" ||
    pathname.substring(0, 6) === "/home/" ||
    pathname.substring(0, 9) === "/uploads/"
  ) {
    linkData = promiseData[1];
  }
  renderConfig.title = pageData.title;
  renderConfig.description = pageData.description;
  renderConfig.keywords = pageData.keywords;
  renderConfig.canonical = pageData.canonical;
  renderConfig.appLocation = pageData.canonical.replace("https://musicblobs.com/", "");
  renderConfig.twitterDescription = pageData.twitterDescription;
  renderConfig.twitterTitle = pageData.twitterTitle;
  renderConfig.twitterUrl = pageData.twitterUrl;
  renderConfig.twitterImageAlt = pageData.twitterImageAlt;
  renderConfig.twitterImage = pageData.twitterImage;
  renderConfig.googlePlusImage = pageData.googlePlusImage;
  renderConfig.openGraphImage = pageData.openGraphImage;
  renderConfig.googlePlusTitle = pageData.googlePlusTitle;
  renderConfig.googlePlusDescription = pageData.googlePlusDescription;
  renderConfig.openGraphTitle = pageData.openGraphTitle;
  renderConfig.openGraphUrl = pageData.openGraphUrl;
  renderConfig.openGraphDescription = pageData.openGraphDescription;
  renderConfig.openGraphImageAlt = pageData.openGraphImageAlt;
  renderConfig.prefix =
    "og: http://ogp.me/ns# fb: http://ogp.me/ns/fb# music: http://ogp.me/ns/music#";
  if (
    pathname === "/privacy-policy" ||
    pathname === "/terms-of-service" ||
    pathname === "/settings" ||
    pathname === "/copyright"
  ) {
    renderConfig.openGraphType = "website";
  } else if (pathname.substring(0, 12) === "/visualizer/") {
    renderConfig.openGraphType = "music.song";
  } else {
    renderConfig.openGraphType = "music.playlist";
  }
  if (
    pathname.substring(0, 11) !== "/favorites/" &&
    pathname.substring(0, 8) !== "/search/" &&
    pathname.substring(0, 9) !== "/history/" &&
    pathname.substring(0, 10) !== "/settings/" &&
    pathname.substring(0, 6) !== "/home/"
  ) {
    if (pageData.shorturl) {
      renderConfig.shorturl = pageData.shorturl;
    }
  } else {
    if (linkData.shorturl) {
      renderConfig.shorturl = linkData.shorturl;
    }
  }
  res.render("default", renderConfig);
});

function getTheDate(date) {
  if (date instanceof Date) {
    return date;
  } else {
    return date.toDate();
  }
}

function addMetaDescription(renderConfig, songData) {
  if (songData) {
    renderConfig.description = "Music news alert! " + songData.title;
    if (songData.artist !== "") {
      renderConfig.description =
        renderConfig.description + " by " + songData.artist;
    }
    renderConfig.description = renderConfig.description;
    const isRelativelyNew =
      new Date().getTime() - getTheDate(songData.lastSeen).getTime() >
        24 * 60 * 60 * 1000 * 14
        ? false
        : true;
    let service;
    if (songData.service === "SoundCloud") {
      service = "SoundCloud";
      charts = extractCharts(songData.on);
      const hypeIndex = charts.indexOf("Popular");
      if (hypeIndex !== -1) {
        charts.splice(hypeIndex, 1);
      }
    } else {
      service = "HypeM";
      charts = ["Popular"];
    }
    if (isRelativelyNew) {
      if (service === "SoundCloud") {
        renderConfig.description =
          renderConfig.description +
          " is currently trending on " +
          service +
          "'s ";
        if (charts.length === 1) {
          renderConfig.description =
            renderConfig.description + charts[0] + " Top 50 chart. ";
        } else {
          for (const chart of charts) {
            if (chart === charts[charts.length - 1]) {
              renderConfig.description =
                renderConfig.description + "and " + chart;
            } else {
              renderConfig.description =
                renderConfig.description + chart + ", ";
            }
          }
          renderConfig.description =
            renderConfig.description + " Top 50 charts. ";
        }
      } else {
        renderConfig.description =
          renderConfig.description +
          " is currently trending on Hype Machine's Most Popular Songs chart. ";
      }
    } else {
      if (service === "SoundCloud") {
        renderConfig.description =
          renderConfig.description +
          " had quite the glorious run on " +
          service +
          "'s ";
        if (charts.length === 1) {
          renderConfig.description =
            renderConfig.description + charts[0] + " Top 50 chart. ";
        } else {
          for (const chart of charts) {
            if (chart === charts[charts.length - 1]) {
              renderConfig.description =
                renderConfig.description + "and " + chart;
            } else {
              renderConfig.description =
                renderConfig.description + chart + ", ";
            }
          }
          renderConfig.description =
            renderConfig.description + " Top 50 charts. ";
        }
      } else {
        renderConfig.description =
          renderConfig.description +
          " had quite the glorious run on Hype Machine's Most Popular Songs chart. ";
      }
    }
    const chartType = charts.length > 1 ? "charts" : "chart";
    const cumulativeOrNot = charts.length > 1 ? "cumulative " : "";
    renderConfig.description =
      renderConfig.description +
      "The song has been on the " +
      chartType +
      " for a " +
      cumulativeOrNot +
      "whopping total of " +
      songData.hours +
      " hours. ";
    renderConfig.description = renderConfig.description + "If you're into ";
    if (charts.length === 1) {
      renderConfig.description =
        renderConfig.description +
        charts[0].toLowerCase() +
        " music, you need to check this song out now! ";
    } else {
      for (const chart of charts) {
        if (chart === charts[charts.length - 1]) {
          renderConfig.description =
            renderConfig.description + "or " + chart.toLowerCase();
        } else {
          renderConfig.description =
            renderConfig.description + chart.toLowerCase() + ", ";
        }
      }
      renderConfig.description =
        renderConfig.description + " music, you should check this song out. ";
    }
    renderConfig.description =
      renderConfig.description +
      "Want to find music tailored to your taste? Take our app for a spin!";
  }
  return renderConfig;
}

function addMetaDescriptionForRSS(renderConfig, songData) {
  if (songData) {
    renderConfig.description = "Music news alert! <strong>" + songData.title;
    if (songData.artist !== "") {
      renderConfig.description =
        renderConfig.description + " by " + songData.artist;
    }
    renderConfig.description = renderConfig.description + "</strong>";
    const isRelativelyNew =
      new Date().getTime() - getTheDate(songData.lastSeen).getTime() >
        24 * 60 * 60 * 1000 * 14
        ? false
        : true;
    let service;
    if (songData.service === "SoundCloud") {
      service = "SoundCloud";
      charts = extractCharts(songData.on);
      const hypeIndex = charts.indexOf("Popular");
      if (hypeIndex !== -1) {
        charts.splice(hypeIndex, 1);
      }
    } else {
      service = "HypeM";
      charts = ["Popular"];
    }
    if (isRelativelyNew) {
      if (service === "SoundCloud") {
        renderConfig.description =
          renderConfig.description +
          " is currently trending on " +
          service +
          "'s ";
        if (charts.length === 1) {
          renderConfig.description =
            renderConfig.description + charts[0] + " Top 50 chart. ";
        } else {
          for (const chart of charts) {
            if (chart === charts[charts.length - 1]) {
              renderConfig.description =
                renderConfig.description + "and " + chart;
            } else {
              renderConfig.description =
                renderConfig.description + chart + ", ";
            }
          }
          renderConfig.description =
            renderConfig.description + " Top 50 charts. ";
        }
      } else {
        renderConfig.description =
          renderConfig.description +
          " is currently trending on Hype Machine's Most Popular Songs chart. ";
      }
    } else {
      if (service === "SoundCloud") {
        renderConfig.description =
          renderConfig.description +
          " had quite the glorious run on " +
          service +
          "'s ";
        if (charts.length === 1) {
          renderConfig.description =
            renderConfig.description + charts[0] + " Top 50 chart. ";
        } else {
          for (const chart of charts) {
            if (chart === charts[charts.length - 1]) {
              renderConfig.description =
                renderConfig.description + "and " + chart;
            } else {
              renderConfig.description =
                renderConfig.description + chart + ", ";
            }
          }
          renderConfig.description =
            renderConfig.description + " Top 50 charts. ";
        }
      } else {
        renderConfig.description =
          renderConfig.description +
          " had quite the glorious run on Hype Machine's Most Popular Songs chart. ";
      }
    }
    const chartType = charts.length > 1 ? "charts" : "chart";
    const cumulativeOrNot = charts.length > 1 ? "cumulative " : "";
    renderConfig.description =
      renderConfig.description +
      "The song has been on the " +
      chartType +
      " for a " +
      cumulativeOrNot +
      "whopping total of <strong>" +
      songData.hours +
      " hours</strong>. ";
    renderConfig.description =
      renderConfig.description + "If you're into <strong>";
    if (charts.length === 1) {
      renderConfig.description =
        renderConfig.description +
        charts[0].toLowerCase() +
        "</strong> music, you need to check this song out now! ";
    } else {
      for (const chart of charts) {
        if (chart === charts[charts.length - 1]) {
          renderConfig.description =
            renderConfig.description + "or " + chart.toLowerCase();
        } else {
          renderConfig.description =
            renderConfig.description + chart.toLowerCase() + ", ";
        }
      }
      renderConfig.description =
        renderConfig.description +
        "</strong> music, you should check this song out. ";
    }
    renderConfig.description =
      renderConfig.description +
      "Want to find music tailored to your taste? Take our app for a spin!";
  }
  return renderConfig;
}

async function getLinkData(pathname) {
  return new Promise(resolve => {
    db.collection("meta")
      .doc(firebaseEncode.encode(pathname))
      .get()
      .then(metaData => {
        if (metaData.exists) {
          resolve(metaData.data());
        } else {
          const bitly = new BitlyClient(functions.config().bitly.access_token);
          bitly
            .shorten("https://musicblobs.com" + pathname)
            .then(result => {
              const urlMeta: any = {};
              urlMeta.canonical = "https://musicblobs.com" + pathname;
              urlMeta.shorturl = result.data.url;
              resolve(urlMeta);
              db.collection("links")
                .doc(firebaseEncode.encode(pathname))
                .set(urlMeta);
            })
            .catch(error => {
              console.error("getLinkData() error", error);
            });
        }
      });
  });
}

function extractCharts(on) {
  const genres = [];
  Object.keys(on).forEach(key => {
    genres.push(key.replace("SoundCloud - ", "").replace("HypeM - ", "").replace("Uploads - ", ""));
  });
  const uniqueGenres = [...new Set(genres)];
  return uniqueGenres;
}

function getMetaData(pathname, songData: any = false) {
  let data: any = {};
  return new Promise(resolve => {
    db.collection("meta")
      .doc(firebaseEncode.encode(pathname))
      .get()
      .then(async metaData => {
        if (metaData.exists) {
          data = metaData.data();
        } else {
          db.collection("meta")
            .doc(firebaseEncode.encode(pathname))
            .set({
              canonical: "https://musicblobs.com" + pathname.replace(/\./g, "%2E").replace(/#/g, "%23")
            });
        }
        if (!data.title) {
          data.title = "Find the Best New Music | Music Blobs";
          if (songData) {
            data.title = "Listen to " + songData.title;
            if (songData.artist !== "") {
              data.title =
                data.title + " by " + songData.artist + " | Music Blobs";
            } else {
              data.title = data.title + " | Music Blobs";
            }
          }
        }
        if (!data.description) {
          data.description =
            "Want to find the best new music before it's on the radio? Music Blobs is a new music finding service that's currently in beta but open to the public. Listen to the next Cardi B single before the rest of your friends!";
          data = addMetaDescription(data, songData);
        }
        if (!data.keywords) {
          data.keywords =
            "free music popular tracks visualizer playlists audio new webapp download android ios app beta alt-rock alternative hypem soundcloud classical country dance edm house disco drums bass dubstep electronic folk hiphop rap house indie jazz metal piano pop rnb reggae reggaeton rock techno trance";
          if (songData) {
            data.keywords =
              "music track popular visualizer playlist audio webapp beta android ios app free";
            for (const chart of charts) {
              data.keywords = data.keywords + " " + chart.toLowerCase();
            }
            data.keywords =
              data.keywords + " " + songData.service.toLowerCase();
            if (songData.genre) {
              data.keywords =
                data.keywords + " " + songData.genre.toLowerCase();
            }
          }
        }
        if (!data.canonical) {
          data.canonical = "https://musicblobs.com" + pathname.replace(/\./g, "%2E").replace(/#/g, "%23");
        }
        if (!data.openGraphTitle) {
          data.openGraphTitle = data.title;
        }
        if (!data.openGraphDescription) {
          data.openGraphDescription = data.description;
        }
        if (!data.openGraphImageAlt) {
          data.openGraphImageAlt = data.title;
          if (songData) {
            data.openGraphImageAlt = "Album art for " + songData.title;
            if (songData.artist !== "") {
              data.openGraphImageAlt =
                data.openGraphImageAlt + " by " + songData.artist;
            }
          }
        }
        if (!data.openGraphUrl) {
          data.openGraphUrl = data.canonical;
        }
        if (!data.twitterTitle) {
          data.twitterTitle = data.title;
        }
        if (!data.twitterDescription) {
          data.twitterDescription = data.description;
        }
        if (!data.twitterImageAlt) {
          data.twitterImageAlt = data.title;
          if (songData) {
            data.twitterImageAlt = "Album art for " + songData.title;
            if (songData.artist !== "") {
              data.twitterImageAlt =
                data.twitterImageAlt + " by " + songData.artist;
            }
          }
        }
        if (!data.twitterUrl) {
          data.twitterUrl = data.canonical;
        }
        if (!data.googlePlusTitle) {
          data.googlePlusTitle = data.title;
        }
        if (!data.googlePlusDescription) {
          data.googlePlusDescription = data.description;
        }
        if (!data.twitterImage) {
          if (pathname.substring(0, 12) === "/visualizer/") {
            if (songData && songData.artcors) {
              data.twitterImage = songData.artcors.replace(
                "storage.googleapis.com/music-blobs-original-images",
                "twitter.musicblobs.com"
              );
            } else {
              data.twitterImage =
                "https://musicblobs.com/assets/images/default-twitter.jpg";
            }
          } else {
            data.twitterImage =
              "https://musicblobs.com/assets/images/default-twitter.jpg";
          }
        }
        if (!data.googlePlusImage) {
          if (pathname.substring(0, 12) === "/visualizer/") {
            if (songData && songData.artcors) {
              data.googlePlusImage = songData.artcors.replace(
                "storage.googleapis.com/music-blobs-original-images",
                "schema.musicblobs.com"
              );
            } else {
              data.googlePlusImage =
                "https://musicblobs.com/assets/images/default-schema.jpg";
            }
          } else {
            data.googlePlusImage =
              "https://musicblobs.com/assets/images/default-schema.jpg";
          }
        }
        if (!data.openGraphImage) {
          if (pathname.substring(0, 12) === "/visualizer/") {
            if (songData && songData.artcors) {
              data.openGraphImage = songData.artcors.replace(
                "storage.googleapis.com/music-blobs-original-images",
                "og.musicblobs.com"
              );
            } else {
              data.openGraphImage =
                "https://musicblobs.com/assets/images/default-opengraph.jpg";
            }
          } else {
            data.openGraphImage =
              "https://musicblobs.com/assets/images/default-opengraph.jpg";
          }
        }
        if (!data.shorturl) {
          if (songData && songData.shorturl) {
            data.shorturl = songData.shorturl;
          } else {
            data.shorturl = await generateShortLink(data.canonical);
          }
        }
        resolve(data);
      });
  });
}

function getPlaylistMeta(pathname, orderBy = "oldest", startAfter = false) {
  return new Promise(resolve => {
    const channels = CHANNELS.LIST;
    const pathnameChannel = pathname.substring(pathname.lastIndexOf("/") + 1);
    for (const channel of channels) {
      if (channel.slug === pathnameChannel || pathnameChannel === "home") {
        let collection = db.collection(musicCollection);
        collection = generateQuery(
          collection,
          pathnameChannel === "home" ? "All" : channel.service,
          pathnameChannel === "home" ? "All" : channel.chart,
          orderBy,
          false,
          startAfter
        );
        collection.get().then(dataCollection => {
          const extractedData = [];
          for (const [index, doc] of dataCollection.docs.entries()) {
            const documentData = doc.data();
            documentData.index = index + 1;
            documentData.song =
              "https://musicblobs.com/visualizer/" + encodeURIComponent(doc.id);
            documentData.id = doc.id;
            documentData.artist =
              documentData.artist === ""
                ? "Unknown artist from " + documentData.service
                : documentData.artist;
            const playlists = [];
            for (const on of Object.keys(documentData.on)) {
              const onChart = on.substring(on.indexOf(" - ") + 3);
              if (onChart === 'All Uploads' && documentData.on[on]) {
                playlists.push("https://musicblobs.com/uploads");
              }
              for (const channelItem of CHANNELS.LIST) {
                if (onChart === channelItem.chart && documentData.on[on]) {
                  playlists.push(
                    "https://musicblobs.com/chart/" +
                    channelItem.service.toLowerCase() +
                    "/" +
                    channelItem.slug
                  );
                }
              }
            }
            documentData.hasComma = true;
            documentData.playlists = JSON.stringify(playlists);
            documentData.postUrls = JSON.stringify(documentData.postURL);
            extractedData.push(documentData);
          }
          if (extractedData.length > 0) {
            extractedData[extractedData.length - 1].hasComma = false;
          }
          resolve(extractedData);
        });
      }
    }
  });
}

function getPlaylistMetaForUploads(pathname, orderBy = "oldest", startAfter = false) {
  return new Promise(resolve => {
    let collection = db.collection(musicCollection);
    collection = generateQuery(
      collection,
      "Music Blobs",
      "All Uploads",
      orderBy,
      false,
      startAfter
    );
    collection.get().then(dataCollection => {
      const extractedData = [];
      for (const [index, doc] of dataCollection.docs.entries()) {
        const documentData = doc.data();
        documentData.index = index + 1;
        documentData.song =
          "https://musicblobs.com/visualizer/" + encodeURIComponent(doc.id);
        documentData.id = doc.id;
        documentData.artist =
          documentData.artist === ""
            ? "Unknown artist from " + documentData.service
            : documentData.artist;
        const playlists = [];
        for (const on of Object.keys(documentData.on)) {
          const onChart = on.substring(on.indexOf(" - ") + 3);
          if (onChart === 'All Uploads' && documentData.on[on]) {
            playlists.push("https://musicblobs.com/uploads");
          }
          for (const channelItem of CHANNELS.LIST) {
            if (onChart === channelItem.chart && documentData.on[on]) {
              playlists.push(
                "https://musicblobs.com/chart/" +
                channelItem.service.toLowerCase() +
                "/" +
                channelItem.slug
              );
            }
          }
        }
        documentData.hasComma = true;
        documentData.playlists = JSON.stringify(playlists);
        documentData.postUrls = JSON.stringify(documentData.postURL);
        extractedData.push(documentData);
      }
      if (extractedData.length > 0) {
        extractedData[extractedData.length - 1].hasComma = false;
      }
      resolve(extractedData);
    });
  });
}

function getSpecialPlaylistMeta(pathname, isHistoryList = true) {
  return new Promise(async resolve => {
    const user = pathname
      .substring(pathname.lastIndexOf("/") + 1)
      .replace(".xml", "");
    let collection;
    if (isHistoryList) {
      collection = db
        .collection("users")
        .doc(user)
        .collection("userHistory")
        .where("action", "==", "Finished track")
        .orderBy("ts", "desc")
        .limit(14);
    } else {
      collection = db
        .collection("users")
        .doc(user)
        .collection("favorites")
        .where("favorite", "==", true)
        .orderBy("timeFavorited", "desc")
        .limit(14);
    }
    const promises = [];
    let trackCollection;
    collection.get().then(async dataCollection => {
      for (const doc of dataCollection.docs) {
        const promise = new Promise(resolveSong => {
          const docId =
            isHistoryList === true ? doc.data().track : doc.data().id;
          db.collection(musicCollection)
            .doc(docId)
            .get()
            .then(metaData => {
              if (metaData.exists) {
                const trackInfo = metaData.data();
                trackInfo.id = metaData.id;
                resolveSong(trackInfo);
              } else {
                console.warn("No song data for " + (isHistoryList === true ? doc.data().track : doc.data().id));
              }
            });
        });
        promises.push(promise);
      }
      trackCollection = await Promise.all(promises);
      const extractedData = [];
      for (const [index, doc] of trackCollection.entries()) {
        const documentData: any = doc;
        documentData.index = index + 1;
        documentData.song =
          "https://musicblobs.com/visualizer/" + encodeURIComponent(doc.id);
        documentData.artist =
          documentData.artist === ""
            ? "Unknown artist from " + documentData.service
            : documentData.artist;
        const playlists = [];
        for (const on of Object.keys(documentData.on)) {
          const onChart = on.substring(on.indexOf(" - ") + 3);
          if (onChart === 'All Uploads' && documentData.on[on]) {
            playlists.push("https://musicblobs.com/uploads");
          }
          for (const channelItem of CHANNELS.LIST) {
            if (onChart === channelItem.chart && documentData.on[on]) {
              playlists.push(
                "https://musicblobs.com/chart/" +
                channelItem.service.toLowerCase() +
                "/" +
                channelItem.slug
              );
            }
          }
        }
        documentData.hasComma = true;
        documentData.playlists = JSON.stringify(playlists);
        documentData.postUrls = JSON.stringify(documentData.postURL);
        extractedData.push(documentData);
      }
      if (extractedData.length > 0) {
        extractedData[extractedData.length - 1].hasComma = false;
      }
      resolve(extractedData);
    });
  });
}

function getSpecialPlaylistMetaForUserUploads(pathname) {
  return new Promise(async resolve => {
    const user = pathname
      .substring(pathname.lastIndexOf("/") + 1)
      .replace(".xml", "");
    let collection;
    collection = db
      .collection("users")
      .doc(user)
      .collection("uploads")
      .where("isAvailable", "==", true)
      .orderBy("timeUploaded", "desc")
      .limit(14);
    const promises = [];
    let trackCollection;
    collection.get().then(async dataCollection => {
      for (const doc of dataCollection.docs) {
        const promise = new Promise(resolveSong => {
          const docId = doc.data().id;
          db.collection(musicCollection)
            .doc(docId)
            .get()
            .then(metaData => {
              if (metaData.exists) {
                const trackInfo = metaData.data();
                trackInfo.id = metaData.id;
                resolveSong(trackInfo);
              } else {
                console.warn("No song data for " + doc.data().id);
              }
            });
        });
        promises.push(promise);
      }
      trackCollection = await Promise.all(promises);
      const extractedData = [];
      for (const [index, doc] of trackCollection.entries()) {
        const documentData: any = doc;
        documentData.index = index + 1;
        documentData.song =
          "https://musicblobs.com/visualizer/" + encodeURIComponent(doc.id);
        documentData.artist =
          documentData.artist === ""
            ? "Unknown artist from " + documentData.service
            : documentData.artist;
        const playlists = [];
        for (const on of Object.keys(documentData.on)) {
          const onChart = on.substring(on.indexOf(" - ") + 3);
          if (onChart === 'All Uploads' && documentData.on[on]) {
            playlists.push("https://musicblobs.com/uploads");
          }
          for (const channelItem of CHANNELS.LIST) {
            if (onChart === channelItem.chart && documentData.on[on]) {
              playlists.push(
                "https://musicblobs.com/chart/" +
                channelItem.service.toLowerCase() +
                "/" +
                channelItem.slug
              );
            }
          }
        }
        documentData.hasComma = true;
        documentData.playlists = JSON.stringify(playlists);
        documentData.postUrls = JSON.stringify(documentData.postURL);
        extractedData.push(documentData);
      }
      if (extractedData.length > 0) {
        extractedData[extractedData.length - 1].hasComma = false;
      }
      resolve(extractedData);
    });
  });
}

function getSpecialPlaylistMetaForDashboard(pathname) {
  return new Promise(async resolve => {
    const extractedData = [];
    const user = pathname
      .substring(pathname.lastIndexOf("/") + 1)
      .replace(".xml", "");
    db
      .collection("users")
      .doc(user)
      .get()
      .then(async userDoc => {
        if (userDoc.exists) {
          const preferences = userDoc.data().preferences;
          for (const preference of Object.keys(preferences)) {
            if (preferences[preference]) {
              let service, chart;
              for (const channel of CHANNELS.LIST) {
                if (preference === channel.slug) {
                  service = channel.service;
                  chart = channel.chart;
                }
              }
              let preferenceCollection = db.collection(musicCollection);
              preferenceCollection = generateQuery(
                preferenceCollection,
                service,
                chart,
                "oldest",
                false,
                false,
                5
              );
              await new Promise(resolvePreferenceCollection => {
                preferenceCollection.get().then(dataCollection => {
                  for (const [index, doc] of dataCollection.docs.entries()) {
                    const documentData = doc.data();
                    documentData.index = index;
                    documentData.song =
                      "https://musicblobs.com/visualizer/" + encodeURIComponent(doc.id);
                    documentData.id = doc.id;
                    documentData.artist =
                      documentData.artist === ""
                        ? "Unknown artist from " + documentData.service
                        : documentData.artist;
                    const playlists = [];
                    for (const on of Object.keys(documentData.on)) {
                      const onChart = on.substring(on.indexOf(" - ") + 3);
                      if (onChart === 'All Uploads' && documentData.on[on]) {
                        playlists.push("https://musicblobs.com/uploads");
                      }
                      for (const channelItem of CHANNELS.LIST) {
                        if (onChart === channelItem.chart && documentData.on[on]) {
                          playlists.push(
                            "https://musicblobs.com/chart/" +
                            channelItem.service.toLowerCase() +
                            "/" +
                            channelItem.slug
                          );
                        }
                      }
                    }
                    documentData.hasComma = true;
                    documentData.playlists = JSON.stringify(playlists);
                    documentData.postUrls = JSON.stringify(documentData.postURL);
                    extractedData.push(documentData);
                  }
                  resolvePreferenceCollection();
                });
              });
            }
          }
          if (extractedData.length > 0) {
            extractedData[extractedData.length - 1].hasComma = false;
          }
          resolve(extractedData);
        } else {
          console.error('User doc does not exist for user ' + user);
        }
      });
  });
}

function getSongMetaData(pathname) {
  let song = pathname.substring(pathname.lastIndexOf("/") + 1);
  song = song.replace(/%252E/g, ".");
  song = song.replace(/%2523/g, "#");
  song = song.replace(/%252F/g, "/");
  song = song.replace(/%255B/g, "[");
  song = song.replace(/%255D/g, "]");
  song = decodeURIComponent(song);
  const decodedSong = song;
  song = firebaseEncode.encode(song);
  return new Promise(resolve => {
    db.collection("music")
      .doc(song)
      .get()
      .then(metaData => {
        if (metaData.exists) {
          resolve(metaData.data());
        } else {
          resolve(false);
        }
      });
  });
}

function generateQuery(ref, service, chart, orderBy, chartIsGenre, startAfter, queryLimit = 14) {
  let query = ref;
  if (chartIsGenre) {
    query = query.where("genre", "==", chart);
  } else if (service === "All" && chart === "All") {
    // Do nothing
  } else if (service === "HypeM" && chart === "Popular") {
    query = query.where("on." + service + " - " + chart, "==", true);
  } else if (service === "SoundCloud" && chart === "All Music") {
    query = query.where("on." + service + " - " + chart, "==", true);
  } else if (service === "Music Blobs" && chart === "All Uploads") {
    query = query.where("on.Uploads - All Uploads", "==", true);
  } else {
    query = query.where("service", "==", service).where("chart", "==", chart);
  }

  query = query.where("available", "==", true);
  if (orderBy === "highestscore") {
    query = query.orderBy("musicblob", "desc");
  } else if (orderBy === "lowestscore") {
    query = query.orderBy("musicblob");
  } else if (orderBy === "mosthours") {
    query = query.orderBy("hoursNumberOne", "desc");
  } else if (orderBy === "leasthours") {
    query = query.orderBy("hoursNumberOne");
  } else if (orderBy === "mostplays") {
    query = query.orderBy("plays", "desc");
  } else if (orderBy === "leastplays") {
    query = query.orderBy("plays");
  } else if (orderBy === "mostfavorites") {
    query = query.orderBy("favorites", "desc");
  } else if (orderBy === "leastfavorites") {
    query = query.orderBy("favorites");
  } else if (orderBy === "songnameaz") {
    query = query.orderBy("title");
  } else if (orderBy === "songnameza") {
    query = query.orderBy("title", "desc");
  } else if (orderBy === "artistnameaz") {
    query = query.orderBy("artist");
  } else if (orderBy === "artistnameza") {
    query = query.orderBy("artist", "desc");
  } else if (orderBy === "newest") {
    query = query.orderBy("firstSeen");
  } else if (orderBy === "oldest") {
    query = query.orderBy("firstSeen", "desc");
  }
  query = query.limit(queryLimit);
  if (startAfter !== false) {
    query = query.startAfter(startAfter);
  }
  return query;
}

exports.TemplateEngine = functions.https.onRequest(template);

// /image/home.png?network=twitter&type=song

const imageMaxAge = 60 * 60 * 24;
image.get("/image/:filename", async (req, res) => {
  if (req.query.network === "twitter") {
    cacheBucket = "twitter.musicblobs.com";
  } else if (req.query.network === "schema") {
    cacheBucket = "schema.musicblobs.com";
  } else if (req.query.network === "rss") {
    cacheBucket = "rss.musicblobs.com";
  } else {
    cacheBucket = "og.musicblobs.com";
  }
  const options = {
    destination:
      "/tmp/share-" + sanitize(encodeURIComponent(req.params.filename)),
    validation: false
  };
  const cachedFile = await storage
    .bucket(cacheBucket)
    .file("share-" + sanitize(encodeURIComponent(req.params.filename)))
    .download(options)
    .then(() => {
      res.header("Content-Type", "image/jpeg");
      res.header("Cache-Control", "public, max-age=" + imageMaxAge);
      res.sendFile(
        "/tmp/share-" + sanitize(encodeURIComponent(req.params.filename))
      );
      return true;
    })
    .catch(err => {
      console.warn(
        "Error retrieving social image from cache for " + req.params.filename,
        err
      );
      return false;
    });
  if (cachedFile) return;
  const pattern = BackgroundPattern.replace(
    "#203045",
    req.query && req.query.type && req.query.type === "song"
      ? "#62d6b8"
      : "#203045"
  );
  const fileName = sanitize(encodeURIComponent(req.params.filename));
  let id = decodeURIComponent(req.params.filename.slice(0, -4));
  id = firebaseEncode.encode(id);
  const imageType = req.query.type ? req.query.type : "page";
  const sizes = generateShareImageParams(req.query.network, imageType);
  backgroundPattern = new Buffer(pattern);
  hashLogo = new Buffer(HashLogo.replace("140pt", sizes.logoSize + "pt"));
  textLogo = new Buffer(
    TextLogo.replace("140pt", sizes.logoSize + "pt").replace(
      "420pt",
      sizes.logoSize * 3 + "pt"
    )
  );
  if (req.query.type === "song") {
    playLogo = new Buffer(
      PlayLogo.replace("256pt", sizes.playLogo.size + "pt")
    );
  }
  if (req.query.type === "song") {
    return serveSongImage(res, sizes, imageType, fileName, id);
  } else {
    return serveImage(res, sizes, imageType, fileName, id);
  }
});

function generateShareImageParams(network, type) {
  let logoSize, logoPadding, width, height, playLogoSize;
  if (network === "twitter") {
    logoSize = 124;
    logoPadding = 18;
    width = 1024;
    height = 512;
    playLogoSize = 250;
  } else if (network === "schema") {
    logoSize = 90;
    logoPadding = 15;
    width = 502;
    height = 250;
    playLogoSize = 150;
    //
  } else if (network === "rss") {
    logoSize = 124;
    logoPadding = 18;
    width = 524;
    height = 524;
    playLogoSize = 240;
  } else {
    // opengraph
    logoSize = 140;
    logoPadding = 20;
    width = 1200;
    height = 630;
    playLogoSize = 290;
  }
  const sizes: any = {
    width: width,
    height: height,
    logoSize: logoSize,
    textLogo: {
      left: Math.floor(
        (width - (logoSize + logoPadding + logoSize * 3)) / 2 + logoSize
      ),
      top: Math.floor((height - logoSize) / 2)
    },
    hashLogo: {
      left: Math.floor((width - (logoSize + logoPadding + logoSize * 3)) / 2),
      top: Math.floor((height - logoSize) / 2)
    }
  };
  if (network === "twitter") {
    sizes.hashLogo.top = sizes.hashLogo.top - 8;
  } else if (network === "schema") {
    sizes.hashLogo.top = sizes.hashLogo.top - 24;
  } else if (network === "rss") {
    sizes.hashLogo.top = sizes.hashLogo.top - 11;
  }
  if (type === "song") {
    if (network === "twitter") {
      const size = 500;
      sizes.playLogo = {
        size: playLogoSize,
        top: (sizes.height - playLogoSize) / 2,
        left: (sizes.width - playLogoSize) / 2
      };
      sizes.song = {
        width: size,
        height: size,
        left: (sizes.width - size) / 2,
        top: (sizes.height - size) / 2
      };
    } else if (network === "schema") {
      const size = 250;
      sizes.playLogo = {
        size: playLogoSize,
        top: (sizes.height - playLogoSize) / 2,
        left: (sizes.width - playLogoSize) / 2
      };
      sizes.song = {
        width: size,
        height: size,
        left: (sizes.width - size) / 2,
        top: (sizes.height - size) / 2
      };
    } else if (network === "rss") {
      const size = 488;
      sizes.playLogo = {
        size: playLogoSize,
        top: (sizes.height - playLogoSize) / 2,
        left: (sizes.width - playLogoSize) / 2
      };
      sizes.song = {
        width: size,
        height: size,
        left: (sizes.width - size) / 2,
        top: (sizes.height - size) / 2
      };
    } else {
      const size = 618;
      sizes.playLogo = {
        size: playLogoSize,
        top: (sizes.height - playLogoSize) / 2,
        left: (sizes.width - playLogoSize) / 2
      };
      sizes.song = {
        width: size,
        height: size,
        left: (sizes.width - size) / 2,
        top: (sizes.height - size) / 2
      };
    }
  }
  return sizes;
}

async function serveImage(res, sizes, type, fileName, id) {
  const baseBackground = await generateBackground(sizes);
  serveDefaultImage(res, baseBackground, sizes, fileName, id);
}

async function generateBackground(sizes) {
  return new Promise(resolve => {
    sharp(null, {
      create: {
        width: sizes.width,
        height: sizes.height,
        channels: 4,
        background: "black"
      }
    })
      .overlayWith(backgroundPattern, {
        tile: true
      })
      .jpeg()
      .toBuffer()
      .then(baseBackground => {
        resolve(baseBackground);
      });
  });
}

async function getSongImage(id, fileName) {
  return new Promise(resolve => {
    db.collection(musicCollection)
      .doc(firebaseEncode.encode(id))
      .get()
      .then(async musicDoc => {
        if (musicDoc.exists) {
          const musicData = musicDoc.data();
          const response = await request.get(musicData.art, { stream: true });
          await new Promise(resolvee => {
            return response
              .pipe(fs.createWriteStream(getAbsolutePath("art-" + fileName)))
              .on("finish", resolvee);
          });
          resolve(getAbsolutePath("art-" + fileName));
        } else {
          resolve(false);
        }
      });
  });
}

async function serveSongImage(res, sizes, type, fileName, id) {
  const promises = [generateBackground(sizes), getSongImage(id, fileName)];
  const promiseData: any = await Promise.all(promises);
  setTimeout(() => {
    if (promiseData[1]) {
      sharp(promiseData[1])
        .resize(sizes.song.width, sizes.song.height)
        .jpeg()
        .toBuffer()
        .then(albumArt => {
          setTimeout(() => {
            sharp(promiseData[0])
              .overlayWith(albumArt, {
                left: sizes.song.left,
                top: sizes.song.top
              })
              .jpeg()
              .toBuffer()
              .then(backgroundWithArt => {
                sharp(null, {
                  create: {
                    width: sizes.song.width,
                    height: sizes.song.height,
                    channels: 4,
                    background: "rgba(0,0,0,0.35)"
                  }
                })
                  .png()
                  .toBuffer()
                  .then(transparentBackground => {
                    sharp(backgroundWithArt)
                      .overlayWith(transparentBackground, {
                        left: sizes.song.left,
                        top: sizes.song.top
                      })
                      .jpeg()
                      .toBuffer()
                      .then(withArtAndTranparentLayer => {
                        sharp(playLogo)
                          .resize(sizes.playLogo.size, sizes.playLogo.size)
                          .png()
                          .toBuffer()
                          .then(resizedPlayLogo => {
                            sharp(withArtAndTranparentLayer)
                              .overlayWith(resizedPlayLogo, {
                                top: sizes.playLogo.top,
                                left: sizes.playLogo.left
                              })
                              .jpeg()
                              .toFile(
                                getAbsolutePath("share-" + fileName),
                                (err, info) => {
                                  if (err) {
                                    console.error(
                                      "There was an error generating a social share image for " +
                                      fileName,
                                      err
                                    );
                                  }
                                  setTimeout(() => {
                                    res.header("Content-Type", "image/jpeg");
                                    res.header(
                                      "Cache-Control",
                                      "public, max-age=" + imageMaxAge
                                    );
                                    storage
                                      .bucket(cacheBucket)
                                      .upload(
                                        getAbsolutePath("share-" + fileName),
                                        {
                                          gzip: true,
                                          resumable: false,
                                          public: false,
                                          metadata: {
                                            cacheControl:
                                              "public, max-age=31536000",
                                            contentType: "image/jpeg"
                                          }
                                        }
                                      )
                                      .catch(error => {
                                        console.warn(
                                          "Error generating social share image: share-" +
                                          fileName,
                                          error
                                        );
                                      });
                                    res.sendFile(
                                      getAbsolutePath("share-" + fileName)
                                    );
                                  }, 0);
                                }
                              );
                          });
                      });
                  });
              });
          }, 0);
        });
    } else {
      serveDefaultImage(res, promiseData[0], sizes, fileName, id);
    }
  }, 0);
}

function serveDefaultImage(res, baseBackground, sizes, fileName, id) {
  setTimeout(() => {
    sharp(baseBackground)
      .overlayWith(hashLogo, {
        left: sizes.hashLogo.left,
        top: sizes.hashLogo.top
      })
      .jpeg()
      .toBuffer()
      .then(baseBackgroundWithHash => {
        setTimeout(() => {
          sharp(baseBackgroundWithHash)
            .overlayWith(textLogo, {
              left: sizes.textLogo.left,
              top: sizes.textLogo.top
            })
            .png()
            .toFile(tempDir + "share-" + fileName, (err, info) => {
              setTimeout(() => {
                res.header("Content-Type", "image/jpeg");
                res.header("Cache-Control", "public, max-age=" + imageMaxAge);
                res.sendFile(tempDir + "share-" + fileName);
                setTimeout(() => {
                  storage
                    .bucket(cacheBucket)
                    .upload(getAbsolutePath("share-" + fileName), {
                      gzip: true,
                      resumable: false,
                      public: false,
                      metadata: {
                        cacheControl: "public, max-age=31536000",
                        contentType: "image/jpeg"
                      }
                    })
                    .catch(error => {
                      console.warn(
                        "Error generating social share image: share-" +
                        fileName,
                        error
                      );
                    });
                  res.header("Content-Type", "image/jpeg");
                  res.header("Cache-Control", "public, max-age=" + imageMaxAge);
                  res.sendFile(getAbsolutePath("share-" + fileName));
                }, 0);
              }, 0);
            });
        }, 0);
      });
  }, 0);
}

exports.SocialImageGenerator = functions.https.onRequest(image);

function getAbsolutePath(path) {
  return `${musicDir}${path}`;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function scrapeClientId() {
  try {
    const response = await request.get(
      "https://soundcloud.com/charts/top?genre=jazzblues&country=all-countries"
    );
    const body = cheerio.load(response.body.toString());
    const scripts: any = _.filter(body("script").get(), i => {
      if (
        i.type === "script" &&
        !_.isEmpty(i.attribs) &&
        _.includes(i.attribs.src, "assets/app-")
      ) {
        return i;
      }
    });
    const script = await request.get(scripts[0].attribs.src);
    return script.body.toString().match(/client_id\:"(\w+)"/)[1];
  } catch (e) {
    console.error("scrapeClientId() failed: ", e);
    return false;
  }
}

async function scrapeSoundCloudNativeLink(url) {
  try {
    const response = await request.get(url);
    const body = cheerio.load(response.body.toString());
    const result = body('meta[property="al:ios:url"]').attr('content');
    return result;
  } catch (e) {
    console.error('Scraping from URL failed for ' + url, e);
  }
}

class Track {
  static clientId;
  static page;
  album: string = "";
  artist: string = "";
  chart: string = "";
  duration: number;
  file: any;
  filename: any;
  genre: string = "";
  multiplier: number;
  public musicblob: number;
  postUrl: string = "";
  rank: number;
  sanitizedTitle: string = "";
  service: string = "";
  title: string = "";
  threshold: number;

  constructor(public track: any, public channel: any) {
    this.service = this.channel.service;
    this.chart = this.channel.chart;
    this.multiplier = this.channel.multiplier;
    this.rank = this.track.rank;
    this.title = this.track.title;
    this.threshold = this.channel.threshold;
    if (this.channel.service === "SoundCloud") {
      this.duration = parseInt(
        (this.track.full_duration / 1000).toString(),
        10
      );
      if (
        this.track.publisher_metadata &&
        !_.isEmpty(this.track.publisher_metadata.artist)
      ) {
        this.artist = this.track.publisher_metadata.artist;
      }
      const metadata = this.track.publisher_metadata || {};
      this.album =
        metadata.album_title === undefined ? "" : metadata.album_title;
      this.genre = this.track.genre || this.channel.channelGenre;
      this.postUrl = track.permalink_url;
      this.musicblob = parseInt(
        (
          (51 - this.rank) ** blobber.soundcloud.power *
          blobber.soundcloud.normalizer *
          this.multiplier
        ).toString(),
        10
      );
    } else if (this.channel.service === "HypeM") {
      this.duration = this.track.time;
      this.artist = this.track.artist;
      this.postUrl = track.posturl;
      this.genre = this.channel.channelGenre;
      this.musicblob = parseInt(
        (
          (21 - this.rank) ** blobber.hypem.power *
          blobber.hypem.normalizer *
          this.multiplier
        ).toString(),
        10
      );
    }
    this.sanitizedTitle =
      this.artist === ""
        ? firebaseEncode.encode(`${this.title}`)
        : firebaseEncode.encode(`${this.title}-${this.artist}`);
    this.filename = {
      mp3: sanitize(this.sanitizedTitle) + ".mp3",
      jpg: sanitize(this.sanitizedTitle) + ".jpg"
    };
    this.file = {
      mp3: getAbsolutePath(this.filename.mp3),
      jpg: getAbsolutePath(this.filename.jpg)
    };
  }

  async addMetaTags() {
    try {
      const response = await request.get(this.getArtworkUrl(), {
        stream: true
      });
      await new Promise(resolve => {
        return response
          .pipe(fs.createWriteStream(this.file.jpg))
          .on("finish", resolve);
      });
      await sleep(delays.default);
      nodeID3.write(
        {
          album: this.album,
          artist: this.artist,
          genre: this.genre,
          image: this.file.jpg,
          title: this.title
        },
        this.file.mp3
      );
      return nodeID3.read(this.file.mp3);
    } catch (e) {
      console.error(
        "addMetaTags() failed for track ID " + this.sanitizedTitle + ": ",
        e,
        "Track info: " + this.track
      );
    }
  }

  downloadMusic(trackUrl) {
    return request.get(trackUrl, { stream: true });
  }

  getArtworkUrl() {
    if (this.channel.service === "SoundCloud") {
      const artworkUrl = this.track.artwork_url || this.track.user.avatar_url;
      return artworkUrl.replace("-large.", "-t500x500.");
    } else if (this.channel.service === "HypeM") {
      return this.track.art_url;
    }
  }

  async uploadFile(filePath) {
    try {
      const results = await storage
        .bucket("audio.musicblobs.com")
        .file(filePath)
        .getMetadata();
      return results[0];
    } catch (e) {
      console.log("File does not exist - uploading new song.");
    }
    try {
      await storage
        .bucket("audio.musicblobs.com")
        .upload(getAbsolutePath(filePath), {
          resumable: false,
          gzip: false,
          public: false,
          metadata: {
            cacheControl: "public, max-age=31536000",
            contentType: "audio/mpeg"
          }
        });
      await sleep(delays.default);
      const results = await storage
        .bucket("audio.musicblobs.com")
        .file(filePath)
        .getMetadata();
      return results[0];
    } catch (e) {
      console.error("Failed to upload " + filePath + ": ", e);
      return false;
    }
  }

  async uploadImageFile(filePath) {
    try {
      const results = await storage
        .bucket("music-blobs-original-images")
        .file(filePath)
        .getMetadata();
      return results[0];
    } catch (e) {
      console.log("Metadata does not exist for image, will download now... ", e);
    }
    try {
      await storage
        .bucket("music-blobs-original-images")
        .upload(getAbsolutePath(filePath), {
          gzip: true,
          resumable: false,
          public: false,
          metadata: {
            cacheControl: "public, max-age=31536000"
          }
        });
      await sleep(delays.default);
      const results = await storage
        .bucket("music-blobs-original-images")
        .file(filePath)
        .getMetadata();
      return results[0];
    } catch (e) {
      console.error("Failed to upload " + filePath + ": ", e);
      return false;
    }
  }

  async updateBlob(musicDoc) {
    try {
      let soundtrack = <any>{};
      if (musicDoc.exists) {
        const musicData = musicDoc.data();
        const set = new Set(musicData.postURL);
        set.add(this.postUrl);
        const postURLs = Array.from(set);
        soundtrack = {
          lastSeen: new Date(),
          musicblob: this.musicblob,
          hours: musicData.hours + 1,
          postURL: postURLs
        };
        if (this.postUrl.substring(0, 'https://soundcloud.com'.length) === 'https://soundcloud.com') {
          soundtrack.soundcloud = this.postUrl;
        }
        soundtrack.on = musicDoc.data().on;
        if (typeof soundtrack.on === "undefined") {
          soundtrack.on = {};
        }
        soundtrack.on[this.service + " - " + this.chart] = true;
        if (this.track.rank === 1) {
          soundtrack.hoursNumberOne = musicData.hoursNumberOne + 1;
        }
        await Promise.all([
          db
            .collection(musicCollection)
            .doc(this.sanitizedTitle)
            .update(soundtrack),
          db
            .collection(musicCollection)
            .doc(this.sanitizedTitle)
            .collection("rankHistory")
            .doc(`${+new Date()}`)
            .set({
              rank: this.rank,
              chart: this.chart
            })
        ]);
      } else {
        soundtrack = {
          artist: this.artist,
          chart: this.chart,
          duration: this.duration,
          genre: this.genre,
          hours: 1,
          hoursNumberOne: this.track.rank === 1 ? 1 : 0,
          musicblob: this.musicblob,
          postURL: [this.postUrl],
          service: this.service,
          title: this.title,
          firstSeen: new Date(),
          lastSeen: new Date()
        };
        soundtrack.on = {};
        soundtrack.on[this.service + " - " + this.chart] = true;
        await db
          .collection(musicCollection)
          .doc(this.sanitizedTitle)
          .set(soundtrack);
        await db
          .collection(musicCollection)
          .doc(this.sanitizedTitle)
          .collection("rankHistory")
          .doc(`${+new Date()}`)
          .set({
            rank: this.rank,
            chart: this.chart
          });
      }
      //soundtrack.objectID = this.sanitizedTitle;
      //const index = algoliaClient.initIndex(functions.config().algolia.index);
      //await index.partialUpdateObject(soundtrack);
      return soundtrack;
    } catch (e) {
      console.error(
        "updateBlob() failed with track ID " + this.sanitizedTitle + ": ",
        e
      );
      console.error("Track info: ", JSON.stringify(this.track));
    }
  }

  async uploadTrack(musicData) {
    try {
      let response;
      let downloadLink;
      await sleep(delays.default);
      if (this.channel.service === "SoundCloud") {
        const downloadLinkAPI = `https://api.soundcloud.com/i1/tracks/${
          this.track.id
          }/streams?client_id=${Track.clientId}`;
        response = await request.get(downloadLinkAPI);
        downloadLink = response.body.http_mp3_128_url;
        if (response.body.error) {
          console.error("downloadLinkAPI", downloadLinkAPI);
          console.error("Extracted download link:", downloadLink);
          console.error("Response body errors:", response.body.errors);
          console.error(response.body.errors[0].error_message);
        }
        if (
          response.body.errors &&
          response.body.errors[0].error_message === "401 - Unauthorized"
        ) {
          await db
            .collection(musicCollection)
            .doc(this.sanitizedTitle)
            .delete()
            .then(function () {
              console.warn(
                "Deleted track with ID of " +
                this.sanitizedTitle +
                " because it's download link returned an unauthoized status code."
              );
            })
            .catch(function (error) {
              console.error(
                this.sanitizedTitle +
                " returned an authorized status code when trying to download it and deleteing the record from Firestore failed."
              );
            });
          return;
        }
      } else if (this.channel.service === "HypeM") {
        const downloadLinks = await getDownloadLinks(
          this.track.rank,
          Track.page
        );
        downloadLink = downloadLinks.mp3;
        this.track.art_url = downloadLinks.art;
        console.log("Track art url: ", this.track.art_url);
        console.log("Download link: ", downloadLink);
      }
      await sleep(delays.default);
      response = await this.downloadMusic(downloadLink);
      await new Promise(resolve => {
        return response
          .pipe(fs.createWriteStream(this.file.mp3))
          .on("finish", resolve);
      });
      await sleep(delays.default);
      await this.addMetaTags();
      let shortLinkUrl = this.sanitizedTitle;
      shortLinkUrl = encodeURIComponent(shortLinkUrl);
      shortLinkUrl = "https://musicblobs.com/visualizer/" + shortLinkUrl;
      const promises = [
        this.uploadImageFile(this.filename.jpg),
        this.uploadFile(this.filename.mp3),
        generateShortLink(shortLinkUrl),
        getACRCloudData(this.file.mp3)
      ];
      if (this.channel.service === "SoundCloud") {
        promises.push(scrapeSoundCloudNativeLink(this.postUrl));
      }
      response = await Promise.all(promises);
      await sleep(delays.default);
      fs.unlinkSync(this.file.jpg);
      fs.unlinkSync(this.file.mp3);
      const set = new Set(musicData.postURL);
      set.add(this.postUrl);
      const artCors = response[0].selfLink.replace(
        "https://www.googleapis.com/storage/v1/b/music-blobs-original-images/o",
        "https://storage.googleapis.com/music-blobs-original-images"
      );
      const srcCors = response[1].selfLink.replace(
        "https://www.googleapis.com/storage/v1/b/audio.musicblobs.com/o",
        "https://storage.googleapis.com/audio.musicblobs.com"
      );
      let fileid = response[1].selfLink.replace("https://www.googleapis.com/storage/v1/b/audio.musicblobs.com/o/", "");
      fileid = fileid.substring(0, fileid.lastIndexOf('.'));
      const nativeLink = response[4] ? response[4] : false;
      await saveAcoustIDMetadata(this.sanitizedTitle, fileid);
      const soundtrack = <any>{
        art: response[0].mediaLink,
        artcors: artCors,
        available: true,
        favorites: 0,
        fileid: fileid,
        lastEdited: new Date(),
        lastEditedArt: new Date(),
        lastSeen: new Date(),
        hours: musicData.hours + 1,
        src: response[1].mediaLink,
        srccors: srcCors,
        srclength: response[1].size,
        plays: 0,
        postURL: Array.from(set),
        musicblob: this.musicblob,
        shorturl: response[2],
        nativeLink: nativeLink
      };
      soundtrack.on = musicData.on;
      soundtrack.on[this.service + " - " + this.chart] = true;
      if (this.track.rank === 1) {
        soundtrack.hoursNumberOne = musicData.hoursNumberOne + 1;
      }
      const databasePromises: any = [db
        .collection(musicCollection)
        .doc(this.sanitizedTitle)
        .update(soundtrack),
      db
        .collection(musicCollection)
        .doc(this.sanitizedTitle)
        .collection("rankHistory")
        .doc(`${+new Date()}`)
        .set({
          rank: this.rank,
          chart: this.chart
        })];
      if (response[3]) {
        databasePromises.push(db.collection(musicCollection).doc(this.sanitizedTitle).collection("metadata").doc("acr").set(response[3]).then(() => {
          function processACRList(items) {
            const arr = [];
            for (const item of items) {
              arr.push(item.name);
            }
            return arr;
          }
          const updates: any = {};
          updates.acrProcessed = new Date().getTime();
          if (response[3] && response[3].music && response[3].music[0]) {
            const acrTrack: any = response[3].music[0];
            if (acrTrack && acrTrack.score === 100) {
              if (acrTrack.acrid) updates.acrid = acrTrack.acrid;
              if (acrTrack.album && acrTrack.album.name) updates.album = acrTrack.album.name;
              if (acrTrack.artists && acrTrack.artists.length > 0) updates.artists = processACRList(acrTrack.artists);
              if (acrTrack.external_ids && acrTrack.external_ids.isrc) updates.isrc = acrTrack.external_ids.isrc;
              if (acrTrack.external_ids && acrTrack.external_ids.upc) updates.upc = acrTrack.external_ids.upc;
              if (acrTrack.external_metadata && acrTrack.external_metadata.youtube) updates.youtube = acrTrack.external_metadata.youtube.vid;
              if (acrTrack.external_metadata && acrTrack.external_metadata.deezer && acrTrack.external_metadata.deezer.track && acrTrack.external_metadata.deezer.track.id) updates.deezer = acrTrack.external_metadata.deezer.track.id;
              if (acrTrack.external_metadata && acrTrack.external_metadata.itunes && acrTrack.external_metadata.itunes.track && acrTrack.external_metadata.itunes.track.id) updates.itunes = acrTrack.external_metadata.itunes.track.id;
              if (acrTrack.external_metadata && acrTrack.external_metadata.itunes && acrTrack.external_metadata.itunes.album && acrTrack.external_metadata.itunes.album.id) updates.itunesAlbum = acrTrack.external_metadata.itunes.album.id;
              if (acrTrack.external_metadata && acrTrack.external_metadata.spotify && acrTrack.external_metadata.spotify.track && acrTrack.external_metadata.spotify.track.id) updates.spotify = acrTrack.external_metadata.spotify.track.id;
              if (acrTrack.genres && acrTrack.genres.length > 0) updates.miscGenres = processACRList(acrTrack.genres);
              if (acrTrack.label) updates.label = acrTrack.label;
              if (acrTrack.release_date) updates.releaseDate = acrTrack.release_date;
              if (acrTrack.title) updates.acrTitle = acrTrack.title;
            }
          }
          db.collection("music").doc(this.sanitizedTitle).update(updates).catch((e) => {
            console.error('Error saving music updates to database', e);
          });
        }));
      }
      if (response[2]) {
        databasePromises.push(queueSongOfDayCandidate(this.sanitizedTitle, response[2], this.musicblob, musicData.hours + 1));
      }
      await Promise.all(databasePromises);
      soundtrack.objectID = this.sanitizedTitle;
      soundtrack.artist = this.artist;
      soundtrack.chart = this.chart;
      soundtrack.duration = this.duration;
      soundtrack.genre = this.genre;
      soundtrack.service = this.service;
      soundtrack.title = this.title;
      soundtrack.firstSeen = musicData.firstSeen;
      soundtrack.lastSeen = new Date();
      const algoliaClient = algoliasearch(algolia.id, algolia.apiKey);
      const index = algoliaClient.initIndex(functions.config().algolia.index);
      await index.saveObject(soundtrack);
      let pinterestNote = "Listen to " + this.title;
      if (this.artist !== "") {
        pinterestNote = pinterestNote + " by " + this.artist;
      }
      pinterestNote = pinterestNote + " on Music Blobs";
      try {
        await postToPinterest(this.chart, pinterestNote, shortLinkUrl, artCors);
      } catch (e) {
        console.error('Failed to post to Pinterest', e);
      }
      const twitterNote =
        pinterestNote +
        " " +
        response[2] +
        " #" +
        this.genre.toLowerCase().replace(" ", "-");
      /*try {
        await postToTwitter(twitterNote);
      } catch (e) {
        console.error('Failed to post to Twitter', e);
      }*/
      const description = addMetaDescription({}, soundtrack).description;
      /*try {
        await postToTumblr(pinterestNote, response[2], artCors, description);
      } catch (e) {
        console.error('Failed to post to Tumblr', e);
      }*/
      return soundtrack;
    } catch (e) {
      console.error(
        "uploadTrack() failed for track ID " + this.sanitizedTitle + ": ",
        e,
        " Track info: " + JSON.stringify(this.track)
      );
    }
  }
}

function getACRCloudData(file) {
  return new Promise(async resolve => {
    const acr = new acrcloud({
      host: acrConfig.accessPoint,
      access_key: acrConfig.key,
      access_secret: acrConfig.secret
    });
    const targetFile = '/tmp/acr-' + new Date().getTime() + '.mp3';
    MP3Cutter.cut({
      src: file,
      target: targetFile,
      start: 10,
      end: 30
    });
    await sleep(delays.default);
    const sample = fs.readFileSync(targetFile);
    await sleep(delays.default);
    acr.identify(sample).then(response => {
      if (response.status.code === 0) {
        resolve(response.metadata);
      } else {
        resolve("");
      }
    });
  });
}

async function getApiURLs(service) {
  try {
    let channels: any = await db.collection("channel").get();
    channels = _.map(channels.docs, (doc: any) => {
      return doc.data();
    });
    const channelsData = _.filter(channels, channel => {
      return channel.service === service;
    });
    const apiUrls = channelsData.map(channel => {
      let uri;
      if (service === "SoundCloud") {
        uri = `https://api-v2.soundcloud.com/charts?kind=top&limit=50&client_id=${
          Track.clientId
          }`;
        if (!_.isEmpty(channel.region) && channel.region !== "all-countries") {
          uri = `${uri}&region=soundcloud:region:${channel.region}`;
        }
        if (!_.isEmpty(channel.slug)) {
          uri = `${uri}&genre=soundcloud:genres:${channel.slug}`;
        }
      } else if (service === "HypeM") {
        uri = channel.link;
      }
      return {
        uri: uri,
        slug: channel.slug,
        chart: channel.title,
        service: channel.service,
        channelGenre: channel.genre,
        multiplier: channel.multiplier,
        threshold: channel.threshold || 10000000
      };
    });
    return apiUrls;
  } catch (e) {
    console.error("getApiURLs() failed: ", e);
    return false;
  }
}

// Process urls gets the data from soundcloud API and uploads the track if all good.
async function processSoundCloudURLs(urlsData) {
  try {
    const promises = BluebirdPromise.resolve(urlsData).mapSeries(
      (url, index) => {
        return request.get(url.uri).then(response => {
          return _.map(response.body.collection, (track: any, id) => {
            const trackData = track.track;
            trackData.rank = id + 1;
            return new Track(trackData, url);
          });
        });
      },
      { concurrency: 1 }
    );

    const responses = await BluebirdPromise.all(promises);

    return responses;
  } catch (e) {
    console.error("processSoundCloudUrls() failed: ", e);
  }
}

async function processHypeMURLs(urlsData, tracks) {
  try {
    const promises = BluebirdPromise.resolve(urlsData).mapSeries(
      url => {
        return _.map(tracks, (track: any) => {
          const trackData = track;
          trackData.rank = track.rank;
          return new Track(trackData, url);
        });
      },
      { concurrency: 1 }
    );
    const responses = await BluebirdPromise.all(promises);
    return responses;
  } catch (e) {
    console.error("processHypeMURLs() failed: ", e);
  }
}

// Upload track if threshhold
async function updateOrUploadTracks(tracks, service) {
  try {
    return BluebirdPromise.resolve(tracks).mapSeries(
      async (track: Track) => {
        const trackId = `${track.sanitizedTitle}`;
        try {
          return db
            .collection(musicCollection)
            .doc(trackId)
            .get()
            .then(musicDoc => {
              if (musicDoc.exists) {
                const musicData = musicDoc.data();
                track.musicblob = track.musicblob + musicData.musicblob;
                if (
                  track.musicblob > track.threshold &&
                  !musicData.hasOwnProperty("src")
                ) {
                  return track.uploadTrack(musicData);
                }
              }
              return track.updateBlob(musicDoc);
            });
        } catch (e) {
          console.error(
            "updateOrUploadTracks() mapSeries function failed for " +
            trackId +
            ": ",
            e,
            " Track info: " + JSON.stringify(track)
          );
        }
      },
      { concurrency: 1 }
    );
  } catch (e) {
    console.error("updateOrUploadTracks() failed: ", e);
  }
}

async function openHypeMHome(page) {
  try {
    // If page is ad screen, try reloading up to three times
    for (let i = 0; i < parseInt(functions.config().hypem.retries); i++) {
      await page.goto(currentPage, pageLoadConfig);
      const numberOfTracks = await page.evaluate(() => {
        return $("#track-list > .section-track").length;
      });
      if ((currentPageId === 1 && numberOfTracks === 20) || (currentPageId === 2 && numberOfTracks === 20) || (currentPageId === 3 && numberOfTracks === 10)) break;
    }
    await page.evaluate(() => {
      $("#track-list > .ad-wrapper").remove();
    });
  } catch (e) {
    console.error("openHypeMHome() failed: ", e);
  }
}

async function getDownloadLinks(rank, page) {
  try {
    await openHypeMHome(page);
    await page.evaluate(() => {
      $(document).ajaxComplete((e, xhr, settings) => {
        $(e.currentTarget).unbind("ajaxComplete");
        $.ajax({
          url: settings.url,
          type: "GET",
          dataType: "json",
          success: function (response) {
            window.downloadLink = response.url;
          }
        });
      });
    });
    const hasPlayButton = await page.evaluate(i => {
      return $("#track-list > div:nth-of-type(" + i + ") a.play").length === 1;
    }, rank);
    await sleep(delays.track);
    if (hasPlayButton) {
      await page.click(
        "#track-list > div:nth-of-type(" + rank + ") a.play",
        clickConfig
      );
      await sleep(delays.default);
      const mp3 = await page.evaluate(() => {
        return window.downloadLink;
      });
      await page.click(
        "#track-list > div:nth-of-type(" + rank + ") .track .base-title",
        clickConfig
      );
      await sleep(delays.default);
      let art = await page.evaluate(() => {
        return $(".section-player .thumb").css("background-image");
      });
      art = art.slice(0, -2);
      art = art.slice(5, art.length);
      await sleep(delays.default);
      return {
        mp3: mp3,
        art: art
      };
    } else {
      console.error(
        "Failed to get downloadLinks for song with rank of " + rank + ".", page
      );
      return {
        mp3: "NO_PLAY_BUTTON",
        art: "NO_PLAY_BUTTON"
      };
    }
  } catch (e) {
    console.error("getDownloadLinks() failed: ", e);
    return {
      mp3: "UNAVAILABLE",
      art: "UNAVAILABLE"
    };
  }
}

async function loginToHypeM(page, login) {
  try {
    const loggedIn = await page.evaluate(() => {
      return Promise.resolve($(".logged-out.log-in").length !== 1);
    });
    if (!loggedIn) {
      await page.click(".logged-out.log-in");
      await sleep(delays.default);
      //const login = logins[Math.floor(Math.random() * logins.length)];
      await page.evaluate(i => {
        $("#user_screen_name").val(i.user);
        $("#user_password").val(i.password);
      }, login);
      await sleep(delays.default);
      await page.click("#submitlogin", clickConfig);
      await sleep(delays.default);
    }
  } catch (e) {
    console.error("loginToHypeM failed: ", e);
  }
}

async function mergeHypeMAPIData(tracks, page) {
  try {
    const response = await page.goto(
      "https://hypem.com/playlist/popular/json/json/" + currentPageId + "/data.js",
      pageLoadConfig
    );
    await sleep(delays.default);
    if (response.status() === 200) {
      const text = await response.text();
      const json = JSON.parse(text);
      const musicMeta = [];
      for (const item in json) {
        musicMeta.push(json[item]);
      }
      return _.map(tracks, (item: any) => {
        return _.assign(item, _.find(musicMeta, { mediaid: item.id }));
      });
    } else {
      console.error("HypeM API did not return a status code of 200.");
      return false;
    }
  } catch (e) {
    console.error("mergeHypeMAPIData() failed: ", e);
    return false;
  }
}

function generateShortLink(url) {
  return new Promise(resolve => {
    const bitly = new BitlyClient(functions.config().bitly.access_token);
    bitly
      .shorten(url)
      .then(result => {
        resolve(result.data.url);
      })
      .catch(error => {
        console.error("Error generating short link:", error);
        resolve(false);
      });
  });
}

// Scrape all the top music charts on SoundCloud

exports.ScrapeSoundCloud = functions.pubsub
  .topic(functions.config().soundcloud.topic)
  .onPublish(async () => {
    try {
      Track.clientId = await scrapeClientId();
      const apiUrls = await getApiURLs("SoundCloud");
      const tracks = await processSoundCloudURLs(apiUrls);
      await updateOrUploadTracks(_.flatten(tracks), "SoundCloud");
      await sleep(delays.default);
    } catch (e) {
      console.error("exports.scrapeSoundCloud failed: ", e);
    }
    // Calling this line below may block some async db operations -- returning Promise.alls for the db operations might work
    //app.database().goOffline();
  });
// 8fb0xDgUufSbk14cm thedragonslayer
// cZKNbvM0HFaqu8J0a bzizzle

exports.ScrapeHypeM = functions.pubsub
  .topic(functions.config().hypem.topic)
  .onPublish(() => {
    return db.collection("application").doc("hypem").get().then(async appData => {
      const tick = appData.data().tickcounter;
      db.collection("application").doc("hypem").update({
        tickcounter: tick + 1
      }).catch(e => {
        console.error('Error updating tickcounter', e);
      });
      try {
        let apiUrls, browser, page, tracks;
        try {
          apiUrls = await getApiURLs("HypeM");
          browser = await puppeteer.connect(puppeteerConfig);
        } catch (e) {
          console.error('Error getting HypeM urls and connecting to puppeteer instance', e);
          return null;
        }
        //const browser = await puppeteer.launch({headless: false});
        try {
          page = await browser.newPage();
        } catch (e) {
          console.error('Error creating new puppeteer page', e);
          return null;
        }
        Track.page = page;
        const pages = ['https://hypem.com/popular', 'https://hypem.com/popular/2', 'https://hypem.com/popular/3'];
        const logins = [{ user: 'thedragonslayer', password: '8fb0xDgUufSbk14cm' }, { user: 'bzizzle', password: 'cZKNbvM0HFaqu8J0a' }, { user: 'weirdpolice', password: 'eTzDh7i2sshSqUOKvVM1iXG0fZ' }]
        currentPage = pages[tick % 3];
        currentPageId = tick % 3 + 1;
        const currentLogin = logins[Math.floor(Math.random() * 3)];
        try {
          await page.goto(currentPage, pageLoadConfig);
        } catch (e) {
          console.error('Error going to popular page', e);
          return null;
        }
        await sleep(delays.default);
        try {
          await loginToHypeM(page, currentLogin);
          await page.click("#track-list > div a.play", clickConfig);
          await sleep(delays.default);
        } catch (e) {
          console.error('Error logging into HypeM', e);
          return null;
        }
        try {
          tracks = await page.evaluate(() => {
            const playlist = window.playList["tracks"];
            for (let i = 0; i < playlist.length; i++) {
              playlist[i].rank = i + 1;
            }
            return playlist;
          });
        } catch (e) {
          console.error('Error evaluating playlist ranks', e);
          return null;
        }
        try {
          for (let i = 0; i < tracks.length; i++) {
            tracks[i].rank = tracks[i].rank + (20 * (tick % 3));
          }
        } catch (e) {
          console.error('Error setting track ranks', e);
          return null;
        }
        try {
          tracks = await mergeHypeMAPIData(tracks, page);
          tracks = await processHypeMURLs(apiUrls, tracks);
        } catch (e) {
          console.error('Error processing HypeM data', e);
          return null;
        }
        try {
          await updateOrUploadTracks(_.flatten(tracks), "HypeM");
          await sleep(delays.default);
        } catch (e) {
          console.error('Error updating/uploading HypeM data', e);
        }
        try {
          await browser.close();
        } catch (e) {
          console.error('Error terminating puppeteer instance', e);
        }
      } catch (e) {
        console.error('General error with HypeM scraper', e);
      }
    }).catch(e => {
      console.error('Error acquiring tickcounter data', e);
    });
  });

// When an image is uploaded in the Storage bucket We generate a thumbnail automatically using Sharp.

exports.ThumbnailMobile = functions.storage
  .bucket("music-blobs-original-images")
  .object()
  .onFinalize(async event => {
    await sleep(3000);
    return generateThumb(event, "mobile");
  });
exports.ThumbnailDefault = functions.storage
  .bucket("music-blobs-original-images")
  .object()
  .onFinalize(event => {
    return generateThumb(event, "default");
  });
exports.ThumbnailVisualizer = functions.storage
  .bucket("music-blobs-original-images")
  .object()
  .onFinalize(event => {
    return generateThumb(event, "viz");
  });
exports.ThumbnailTV = functions.storage
  .bucket("music-blobs-original-images")
  .object()
  .onFinalize(event => {
    return generateThumb(event, "tv");
  });
exports.ThumbnailMobileWebP = functions.storage
  .bucket("music-blobs-original-images")
  .object()
  .onFinalize(event => {
    return generateThumb(event, "mobile-webp");
  });
exports.ThumbnailDefaultWebP = functions.storage
  .bucket("music-blobs-original-images")
  .object()
  .onFinalize(event => {
    return generateThumb(event, "default-webp");
  });
exports.ThumbnailVisualizerWebP = functions.storage
  .bucket("music-blobs-original-images")
  .object()
  .onFinalize(event => {
    return generateThumb(event, "viz-webp");
  });
exports.ThumbnailTVWebP = functions.storage
  .bucket("music-blobs-original-images")
  .object()
  .onFinalize(event => {
    return generateThumb(event, "tv-webp");
  });
exports.ThumbnailTwitter = functions.storage
  .bucket("music-blobs-original-images")
  .object()
  .onFinalize(event => {
    return generateSocialShareImage(event, "twitter");
  });
exports.ThumbnailOpenGraph = functions.storage
  .bucket("music-blobs-original-images")
  .object()
  .onFinalize(event => {
    return generateSocialShareImage(event, "opengraph");
  });
exports.ThumbnailSchema = functions.storage
  .bucket("music-blobs-original-images")
  .object()
  .onFinalize(event => {
    return generateSocialShareImage(event, "schema");
  });
exports.ThumbnailRSS = functions.storage
  .bucket("music-blobs-original-images")
  .object()
  .onFinalize(event => {
    return generateSocialShareImage(event, "rss");
  });

function checkForOwnership(fileName, uid) {
  return new Promise(async resolve => {
    const ownershipPromises = [];
    const userProfile = new Promise(resolveUserProfile => {
      db.collection("permissions").doc(uid).get().then((userData) => {
        if (userData.exists) {
          const doc = userData.data();
          if (doc.isAdmin) {
            resolveUserProfile(true);
          } else {
            resolveUserProfile(false);
          }
        } else {
          resolveUserProfile(false);
        }
      })
    });
    ownershipPromises.push(userProfile);
    const ownsDocument = new Promise(resolveOwnsDocument => {
      db.collection("permissions").doc(uid).collection("documentsOwned").doc(firebaseEncode.encode(fileName)).get().then((docOwnedData) => {
        if (docOwnedData.exists) {
          const doc = docOwnedData.data();
          if (doc.owned) {
            resolveOwnsDocument(true);
          } else {
            resolveOwnsDocument(false);
          }
        } else {
          resolveOwnsDocument(false);
        }
      })
    });
    ownershipPromises.push(ownsDocument);
    const promises = await Promise.all(ownershipPromises)
    if (promises[0] || promises[1]) {
      resolve(true);
    } else {
      resolve(false);
    }
  });
}
exports.ThumbnailAndSrcUploadTransporter = functions.storage.object().onFinalize(async (event, context) => {
  const filePath = event.name;
  const fileBucket = event.bucket;
  const thumbFileName = pathExtension.basename(filePath);
  const downloadOptions = {
    validation: false,
    destination: "/tmp/" + thumbFileName
  };
  const entries = filePath.split('/');
  const userOwnsResource = await checkForOwnership(thumbFileName, entries[1]);
  if (entries[0] === 'users' && entries[2] === 'songuploads' && userOwnsResource) {
    return storage
      .bucket(fileBucket)
      .file(filePath)
      .download(downloadOptions)
      .then(() => {
        db.collection("music").where("fileid", "==", thumbFileName).get().then(musicDocs => {
          if (musicDocs.docs.length === 1) {
            const musicDoc = musicDocs.docs[0].data();
            storage.bucket("music-blobs-original-images").file(musicDoc.fileid).download({
              validation: false,
              destination: "/tmp/" + musicDoc.fileid + ".jpg"
            }).then(async () => {
              nodeID3.write(
                {
                  album: musicDoc.album,
                  artist: musicDoc.artist,
                  genre: musicDoc.genre,
                  image: "/tmp/" + musicDoc.fileid + ".jpg",
                  title: musicDoc.title
                },
                "/tmp/" + thumbFileName
              );
              const acrmetadata: any = await getACRCloudData("/tmp/" + thumbFileName);
              await sleep(delays.default);
              return storage
                .bucket("audio.musicblobs.com")
                .upload("/tmp/" + thumbFileName, {
                  gzip: false,
                  resumable: false,
                  public: false,
                  metadata: {
                    cacheControl: "public, max-age=31536000",
                    contentType: "audio/mpeg"
                  }
                })
                .then((uploadedDoc) => {
                  if (acrmetadata) {
                    return db.collection(musicCollection).doc(musicDocs.docs[0].id).collection("metadata").doc("acr").set(acrmetadata).then(() => {
                      function processACRList(items) {
                        const arr = [];
                        for (const item of items) {
                          arr.push(item.name);
                        }
                        return arr;
                      }
                      const updates: any = {};
                      updates.acrProcessed = new Date().getTime();
                      if (acrmetadata && acrmetadata.music && acrmetadata[0]) {
                        const acrTrack: any = acrmetadata.music[0];
                        if (acrTrack && acrTrack.score === 100) {
                          if (acrTrack.acrid) updates.acrid = acrTrack.acrid;
                          if (acrTrack.album && acrTrack.album.name) updates.album = acrTrack.album.name;
                          if (acrTrack.artists && acrTrack.artists.length > 0) updates.artists = processACRList(acrTrack.artists);
                          if (acrTrack.external_ids && acrTrack.external_ids.isrc) updates.isrc = acrTrack.external_ids.isrc;
                          if (acrTrack.external_ids && acrTrack.external_ids.upc) updates.upc = acrTrack.external_ids.upc;
                          if (acrTrack.external_metadata && acrTrack.external_metadata.youtube) updates.youtube = acrTrack.external_metadata.youtube.vid;
                          if (acrTrack.external_metadata && acrTrack.external_metadata.deezer && acrTrack.external_metadata.deezer.track && acrTrack.external_metadata.deezer.track.id) updates.deezer = acrTrack.external_metadata.deezer.track.id;
                          if (acrTrack.external_metadata && acrTrack.external_metadata.itunes && acrTrack.external_metadata.itunes.track && acrTrack.external_metadata.itunes.track.id) updates.itunes = acrTrack.external_metadata.itunes.track.id;
                          if (acrTrack.external_metadata && acrTrack.external_metadata.itunes && acrTrack.external_metadata.itunes.album && acrTrack.external_metadata.itunes.album.id) updates.itunesAlbum = acrTrack.external_metadata.itunes.album.id;
                          if (acrTrack.external_metadata && acrTrack.external_metadata.spotify && acrTrack.external_metadata.spotify.track && acrTrack.external_metadata.spotify.track.id) updates.spotify = acrTrack.external_metadata.spotify.track.id;
                          if (acrTrack.genres && acrTrack.genres.length > 0) updates.miscGenres = processACRList(acrTrack.genres);
                          if (acrTrack.label) updates.label = acrTrack.label;
                          if (acrTrack.release_date) updates.releaseDate = acrTrack.release_date;
                          if (acrTrack.title) updates.acrTitle = acrTrack.title;
                        }
                      }
                      return db.collection("music").doc(musicDocs.docs[0].id).update(updates).catch((e) => {
                        console.error('Failed to add ACR data to track ID ' + musicDocs.docs[0].id, e);
                        return;
                      });
                    });
                  } else {
                    return null;
                  }
                })
                .catch(error => {
                  console.error(
                    "Error uploading user mp3 to audio.musicblobs.com " + thumbFileName,
                    error
                  );
                  return;
                });
            });
          }
        }).catch(e => {
          console.error('Failed to query fileids', e);
          return;
        });
      }).catch(e => {
        console.error('Original audio file does not exist yet.', e);
        return;
      });
  } else if (entries[0] === 'users' && entries[2] === 'albumart' && userOwnsResource) {
    return storage
      .bucket(fileBucket)
      .file(filePath)
      .download(downloadOptions)
      .then(() => {
        return storage
          .bucket("music-blobs-original-images")
          .upload("/tmp/" + thumbFileName, {
            gzip: true,
            resumable: false,
            public: false,
            metadata: {
              cacheControl: "public, max-age=31536000",
              contentType: "image/jpeg"
            }
          })
          .catch(error => {
            console.error(
              "Error uploading user album art to original images bucket " + thumbFileName,
              error
            );
            return;
          });
      }).catch(e => {
        console.error('Original image does not exist yet.', e);
      });
  } else {
    return;
  }
});
exports.ThumbnailAvatar = functions.storage.object().onFinalize((event, context) => {
  const filePath = event.name;
  const entries = filePath.split('/');
  if (entries[0] === 'users' && entries[0] === 'avatars') {
    return generateThumb(event, "avatar");
  } else {
    return null;
  }
});
exports.ThumbnailAvatarWebP = functions.storage.object().onFinalize((event, context) => {
  const filePath = event.name;
  const entries = filePath.split('/');
  if (entries[0] === 'users' && entries[0] === 'avatars') {
    return generateThumb(event, "avatar-webp");
  } else {
    return null;
  }
});

function generateSocialShareImage(event, type) {
  return new Promise(resolve => {
    setTimeout(() => {
      const object = event;
      const fileBucket = object.bucket;
      const filePath = object.name;
      const contentType = object.contentType;
      const resourceState = object.resourceState;
      if (!contentType.startsWith("image/")) {
        return null;
      }
      // Exit if this is a move or deletion event.
      if (resourceState === "not_exists") {
        return null;
      }
      try {
        let bucketName;
        if (type === "twitter") {
          bucketName = "twitter.musicblobs.com";
        } else if (type === "opengraph") {
          bucketName = "og.musicblobs.com";
        } else if (type === "schema") {
          bucketName = "schema.musicblobs.com";
        } else if (type === "rss") {
          bucketName = "rss.musicblobs.com";
        } else {
          console.warn(
            "Incorrect format passed for social thumb generator. Should never happen."
          );
          return null;
        }

        const thumbFileName = pathExtension.basename(filePath);
        const downloadOptions = {
          validation: false,
          destination: "/tmp/" + sanitize(thumbFileName)
        };
        storage
          .bucket(fileBucket)
          .file(filePath)
          .download(downloadOptions)
          .then(async () => {
            const pattern = BackgroundPattern.replace("#203045", "#62d6b8");
            const fileName = sanitize(thumbFileName);
            const sizes = generateShareImageParams(type, "song");
            backgroundPattern = new Buffer(pattern);
            playLogo = new Buffer(
              PlayLogo.replace("256pt", sizes.playLogo.size + "pt")
            );
            await serveSongImageForThumb(
              sizes,
              fileName,
              bucketName,
              thumbFileName
            );
            resolve();
          });
      } catch (e) {
        console.error(
          "Failed to create thumbnail for " +
          filePath +
          " in the bucket " +
          type +
          ".",
          e
        );
        resolve(null);
      }
    }, 5000);
  });
}

function serveSongImageForThumb(
  sizes,
  fileName,
  bucketName,
  thumbFileName
) {
  return new Promise(async resolve => {
    const promises = [generateBackground(sizes)];
    const promiseData: any = await Promise.all(promises);
    setTimeout(() => {
      sharp("/tmp/" + fileName)
        .resize(sizes.song.width, sizes.song.height)
        .jpeg()
        .toBuffer()
        .then(albumArt => {
          setTimeout(() => {
            sharp(promiseData[0])
              .overlayWith(albumArt, {
                left: sizes.song.left,
                top: sizes.song.top
              })
              .jpeg()
              .toBuffer()
              .then(backgroundWithArt => {
                sharp(null, {
                  create: {
                    width: sizes.song.width,
                    height: sizes.song.height,
                    channels: 4,
                    background: "rgba(0,0,0,0.35)"
                  }
                })
                  .png()
                  .toBuffer()
                  .then(transparentBackground => {
                    sharp(backgroundWithArt)
                      .overlayWith(transparentBackground, {
                        left: sizes.song.left,
                        top: sizes.song.top
                      })
                      .jpeg()
                      .toBuffer()
                      .then(withArtAndTranparentLayer => {
                        sharp(playLogo)
                          .resize(sizes.playLogo.size, sizes.playLogo.size)
                          .png()
                          .toBuffer()
                          .then(resizedPlayLogo => {
                            sharp(withArtAndTranparentLayer)
                              .overlayWith(resizedPlayLogo, {
                                top: sizes.playLogo.top,
                                left: sizes.playLogo.left
                              })
                              .jpeg()
                              .toFile(getAbsolutePath(thumbFileName), err => {
                                if (err) {
                                  console.error(
                                    "There was an error generating a social share image for " +
                                    fileName,
                                    err
                                  );
                                  resolve();
                                }
                                setTimeout(() => {
                                  storage
                                    .bucket(bucketName)
                                    .upload(getAbsolutePath(thumbFileName), {
                                      gzip: true,
                                      resumable: false,
                                      public: false,
                                      metadata: {
                                        cacheControl: "public, max-age=31536000",
                                        contentType: "image/jpeg"
                                      }
                                    })
                                    .then(() => {
                                      resolve();
                                    })
                                    .catch(error => {
                                      console.error(
                                        "Error uploading thumbnail " + fileName,
                                        error
                                      );
                                      resolve();
                                    });
                                }, 0);
                              });
                          });
                      });
                  });
              });
          }, 0);
        });
    }, 0);
  });
}

function generateThumb(event, type) {
  return new Promise(resolve => {
    setTimeout(() => {
      const object = event; // The Storage object.
      const fileBucket = object.bucket; // The Storage bucket that contains the file.
      const filePath = object.name; // File path in the bucket.
      const contentType = object.contentType; // File content type.
      const resourceState = object.resourceState; // The resourceState is 'exists' or 'not_exists' (for file/folder deletions).
      //const metageneration = object.metageneration; // Number of times metadata has been generated. New objects have a value of 1.

      // Exit if this is triggered on a file that is not an image.
      if (!contentType.startsWith("image/")) {
        return null;
      }
      // Exit if this is a move or deletion event.
      if (resourceState === "not_exists") {
        return null;
      }
      try {
        // Download file from bucket.
        let bucketName, thumbMaxHeight, thumbMaxWidth;
        if (type === "mobile") {
          bucketName = "mobile-thumb.musicblobs.com";
          thumbMaxHeight = 80;
          thumbMaxWidth = 80;
        } else if (type === "default") {
          bucketName = "thumb.musicblobs.com";
          thumbMaxHeight = 100;
          thumbMaxWidth = 100;
        } else if (type === "viz") {
          bucketName = "art.musicblobs.com";
          thumbMaxHeight = 312;
          thumbMaxWidth = 312;
        } else if (type === "tv") {
          bucketName = "hd-art.musicblobs.com";
          thumbMaxHeight = 500;
          thumbMaxWidth = 500;
        } else if (type === "mobile-webp") {
          bucketName = "mobile-thumb-webp.musicblobs.com";
          thumbMaxHeight = 80;
          thumbMaxWidth = 80;
        } else if (type === "default-webp") {
          bucketName = "thumb-webp.musicblobs.com";
          thumbMaxHeight = 100;
          thumbMaxWidth = 100;
        } else if (type === "viz-webp") {
          bucketName = "art-webp.musicblobs.com";
          thumbMaxHeight = 312;
          thumbMaxWidth = 312;
        } else if (type === "tv-webp") {
          bucketName = "hd-art-webp.musicblobs.com";
          thumbMaxHeight = 500;
          thumbMaxWidth = 500;
        } else if (type === "avatar") {
          bucketName = "avatar.musicblobs.com";
          thumbMaxHeight = 200;
          thumbMaxWidth = 200;
        } else if (type === "avatar-webp") {
          bucketName = "avatar-webp.musicblobs.com";
          thumbMaxHeight = 200;
          thumbMaxWidth = 200;
        } else {
          console.warn("Incorrect format passed. Should never happen.");
          return null;
        }

        const thumbFileName = pathExtension.basename(filePath);
        const downloadOptions = {
          validation: false,
          destination: "/tmp/" + sanitize(type + thumbFileName)
        };
        storage
          .bucket(fileBucket)
          .file(filePath)
          .download(downloadOptions)
          .then(() => {
            const imageMaker = sharp("/tmp/" + sanitize(type + thumbFileName))
              .resize(thumbMaxWidth, thumbMaxHeight)
              .max();
            if (type.substr(type.length - 4) === "webp") {
              imageMaker.webp();
            } else if (type.substr(type.length - 3) === "jpg") {
              imageMaker.jpeg();
            } else {
              imageMaker.png();
            }
            let toFile = "/tmp/" + sanitize(thumbFileName);
            let contentTypee;
            if (type.substr(type.length - 4) === "webp") {
              toFile = toFile.replace(".jpg", ".webp");
              toFile = toFile.replace(".jpeg", ".webp");
              toFile = toFile.replace(".png", ".webp");
              toFile = toFile.replace(".gif", ".webp");
              contentTypee = "image/webp";
            } else {
              toFile = toFile.replace(".jpeg", ".jpg");
              toFile = toFile.replace(".png", ".jpg");
              toFile = toFile.replace(".gif", ".jpg");
              contentTypee = "image/jpeg";
            }
            if (type === 'avatar') {
              toFile = toFile.replace(".jpg", ".png");
              contentTypee = "image/png";
            }
            imageMaker.toFile(toFile, (err, info) => {
              if (err) {
                console.error("Error making thumbnail:", err);
              } else {
                storage
                  .bucket(bucketName)
                  .upload(toFile, {
                    gzip: true,
                    resumable: false,
                    public: false,
                    metadata: {
                      cacheControl: "public, max-age=31536000",
                      contentType: contentTypee
                    }
                  })
                  .then(() => {
                    resolve(true);
                  })
                  .catch(error => {
                    console.error("Error uploading thumbnail: ", error);
                    resolve(null);
                  });
              }
            });
          });
      } catch (e) {
        console.error(
          "Failed to create thumbnail for " +
          filePath +
          " in the bucket " +
          type +
          ".",
          e
        );
        resolve(null);
      }
    }, 5000);
  });
}

const authenticate = (req, res, next) => {
  if (
    !req.headers.authorization ||
    !req.headers.authorization.startsWith("Bearer ")
  ) {
    res.status(403).send("Unauthorized");
    return;
  }
  const idToken = req.headers.authorization.split("Bearer ")[1];
  firebase
    .auth()
    .verifyIdToken(idToken)
    .then(decodedIdToken => {
      req.user = decodedIdToken;
      return next();
    })
    .catch(() => {
      res.status(403).send("Unauthorized");
    });
};

api.use(cors(corsOptions));
api.use(authenticate);

api.post("/api/mailchimp/subscribe", async (req: any, res) => {
  const userData = req.body.userData;
  if (userData.email) {
    const mailchimp = new Mailchimp(functions.config().mailchimp.api_key);
    const postBody: any = {
      status: "subscribed"
    };
    if (userData.name) {
      if (!postBody.merge_fields) {
        postBody.merge_fields = {};
      }
      postBody.merge_fields["FULLNAME"] = userData.name;
    }
    if (userData.birthday) {
      if (!postBody.merge_fields) {
        postBody.merge_fields = {};
      }
      postBody.merge_fields["BIRTHDAY"] = userData.birthday;
    }
    return mailchimp
      .patch({
        path: "/lists/" + functions.config().mailchimp.list_id + "/members/" + getMailChimpHash(userData.email),
        body: postBody
      })
      .then(function (result) {
        db.collection("users").doc(req.user.uid).update({
          lastOptIn: userData.email
        });
        res.status(200).json({ message: "Successfully added to mailing list" });
      })
      .catch(function (err) {
        if (err.title === 'Member Exists') {
          res.status(200).json({ message: "User is already on list." });
        } else {
          console.error(
            userData.email +
            " failed to be added to the MailChimp list with an error:",
            err
          );
          res.status(500).json({ message: "Failed to be added to MailChimp list." });
        }
      });
  } else {
    console.error('mailchimp/subscribe did include email address');
    res.status(500).json({ message: "Did not include email address" })
  }
});

api.post("/api/catalog/add", async (req: any, res) => {
  const ownsDocument = await checkForOwnership(req.body.id, req.user.uid);
  if (ownsDocument) {
    const algoliaClient = algoliasearch(algolia.id, algolia.apiKey);
    const algoliaIndex = algoliaClient.initIndex(
      functions.config().algolia.index
    );
    db.collection("music").doc(req.body.id).get().then((data) => {
      if (data.exists) {
        const doc = data.data();
        doc.objectID = req.body.id;
        algoliaIndex.saveObject(doc, function (err, content) {
          if (err) {
            console.error('Error saving object back to catalog', doc);
            res.status(500).json({
              code: 'failed-to-add-to-algolia',
              reason: err
            });
          } else {
            res.status(200).json({
              added: true
            });
          }
        });
      } else {
        console.error('Failed to find doc to add to Algolia with ID ' + req.body.id);
        res.status(500).json({
          code: 'failed-to-find-matching-catalog-item',
          reason: 'Doc does not exist in music catalog.'
        })
      }
    });
  } else {
    res.status(500).json({
      code: 'invalid-permissions',
      reason: 'User does not have appropriate permissions'
    });
  }
});

api.post("/api/catalog/remove", async (req: any, res) => {
  const ownsDocument = await checkForOwnership(req.body.id, req.user.uid);
  if (ownsDocument) {
    const algoliaClient = algoliasearch(algolia.id, algolia.apiKey);
    const algoliaIndex = algoliaClient.initIndex(
      functions.config().algolia.index
    );
    algoliaIndex.deleteObject(req.body.id, function (err, content) {
      if (err) {
        console.error('Failed to delete object from algolia ', req.body.id);
        res.status(500).json({
          code: 'failed-to-delete-from-algolia',
          reason: err
        });
      } else {
        res.status(200).json({
          removed: true
        });
      }
    });
  } else {
    res.status(500).json({
      code: 'invalid-permissions',
      reason: 'User does not have appropriate permissions'
    });
  }
});

api.post("/api/auth/url/spotify", (req: any, res) => {
  const scopes = ['playlist-read-collaborative', 'playlist-modify-public', 'user-read-currently-playing', 'user-modify-playback-state', 'user-read-playback-state', 'user-read-email', 'user-read-birthdate', 'user-library-read', 'user-library-modify', 'streaming', 'user-top-read', 'user-read-recently-played', 'app-remote-control'];
  const redirectUri = req.body.url;
  const state = Math.random().toString(36).substring(7);
  const uid = req.user.uid;

  // Setting credentials can be done in the wrapper's constructor, or using the API object's setters.
  const spotifyAPI = new Spotify({
    redirectUri: redirectUri,
    clientId: spotifyConfig.id,
    clientSecret: spotifyConfig.secret
  });
  db.collection("users").doc(uid).get().then(userProfileDoc => {
    if (!userProfileDoc.exists) {
      db.collection("users").doc(uid).set({
        accountCreatedWithSpotifyLogin: true
      });
    }
  });
  return db.collection("users").doc(uid).collection("oauth").doc("spotify").get().then(userDoc => {
    if (userDoc.exists) {
      return db.collection("users").doc(uid).collection("oauth").doc("spotify").update({
        spotifyState: state
      }).then(() => {
        // Create the authorization URL
        const authorizeURL = spotifyAPI.createAuthorizeURL(scopes, uid + '|||' + state);

        // https://accounts.spotify.com:443/authorize?client_id=5fe01282e44241328a84e7c5cc169165&response_type=code&redirect_uri=https://example.com/callback&scope=user-read-private%20user-read-email&state=some-state-of-my-choice
        res
          .status(200)
          .json({ message: authorizeURL });
      });
    } else {
      return db.collection("users").doc(uid).collection("oauth").doc("spotify").set({
        spotifyState: state
      }).then(() => {
        // Create the authorization URL
        const authorizeURL = spotifyAPI.createAuthorizeURL(scopes, uid + '|||' + state);

        // https://accounts.spotify.com:443/authorize?client_id=5fe01282e44241328a84e7c5cc169165&response_type=code&redirect_uri=https://example.com/callback&scope=user-read-private%20user-read-email&state=some-state-of-my-choice
        res
          .status(200)
          .json({ message: authorizeURL });
      });
    }
  });
});

publicAPI.use(cors(corsOptions));

publicAPI.get("/api/auth/spotify", (req, res) => {
  //https://example.com/callback?code=NApCCg..BkWtQ&state=profile%2Factivity
  if (req.query.error) {
    res.status(500).json({ error: req.query.error });
    return;
  }
  const spotifyAPI = new Spotify({
    clientId: spotifyConfig.id,
    clientSecret: spotifyConfig.secret,
    redirectUri: "https://auth.musicblobs.com/api/auth/spotify"
  });
  const accessCode = req.query.code;
  const uid = req.query.state.split('|||')[0];
  const state = req.query.state.split('|||')[1];
  const promises = [];
  spotifyAPI.authorizationCodeGrant(accessCode).then(data => {
    spotifyAPI.setAccessToken(data.body['access_token']);
    return db.collection("users").doc(uid).collection("oauth").doc("spotify").get().then(oauthDoc => {
      if (oauthDoc.exists) {
        const oauthData = oauthDoc.data();
        if (state === oauthData.spotifyState) {
          spotifyAPI.getMe()
            .then(async (profileData) => {
              let tokenUid = uid;
              await db.collection("users").where("spotifyId", "==", profileData.body.id).get()
                .then((usersMatching: any) => {
                  if (usersMatching.docs.length === 1) {
                    tokenUid = usersMatching.docs[0].id;
                  } else {
                    const ids = [];
                    for (const doc of usersMatching.docs) {
                      ids.push(doc.id);
                    }
                    console.error('Multiple users with same Spotify ID', ids);
                  }
                });
              return firebase.auth().createCustomToken(tokenUid, { spotify: true }).then(async tokenData => {
                if (tokenUid !== uid) {
                  promises.push(db.collection("users").doc(uid).update({
                    accountBelongsToAnother: new Date().getTime(),
                    otherAccountToken: tokenData
                  }));
                }
                promises.push(db.collection("users").doc(tokenUid).collection("oauth").doc("spotify").update({
                  spotifyFirebaseToken: tokenData,
                  spotifyAccessToken: data.body['access_token'],
                  spotifyAccessTokenExpiration: data.body['expires_in'],
                  spotifyRefreshToken: data.body['refresh_token']
                }));
                promises.push(db.collection("users").doc(tokenUid).update({
                  spotifyMe: JSON.stringify(profileData.body),
                  spotifyConnected: true,
                  spotifyMeTime: new Date()
                }));
                const authUser = await firebase.auth().getUser(uid);
                if (authUser.providerData.length > 0 && tokenUid !== authUser.uid) {
                  promises.push(db.collection("users").doc(authUser.uid).collection("oauth").doc("spotify").update({
                    spotifyFirebaseToken: tokenData,
                    spotifyAccessToken: data.body['access_token'],
                    spotifyAccessTokenExpiration: data.body['expires_in'],
                    spotifyRefreshToken: data.body['refresh_token']
                  }));
                  promises.push(db.collection("users").doc(authUser.uid).update({
                    spotifyMe: JSON.stringify(profileData.body),
                    spotifyConnected: true,
                    spotifyMeTime: new Date(),
                    secondarySpotifyAccount: true
                  }));
                }
                return Promise.all(promises).then(() => {
                  res.set('Content-Type', 'text/html');
                  res.send(new Buffer('<script>window.close();</script>'));
                });
              }).catch(e => {
                console.error("Error creating custom token for Spotify login.", e);
                res.set('Content-Type', 'text/html');
                res.send(new Buffer(createErrorMessageForPopup('An error occurred when we tried to acquire authentication details for your Spotify account. Please try again.', JSON.stringify(e))));
              });
            }, err => {
              console.error('Error getting user Spotify profile for ' + uid, err);
              res.set('Content-Type', 'text/html');
              res.send(new Buffer(createErrorMessageForPopup('An error occurred when we tried to acquire your Spotify profile. Please try again.', JSON.stringify(err))));
            });
        } else {
          res.set('Content-Type', 'text/html');
          res.send(new Buffer(createErrorMessageForPopup('An error occurred while verifying the legitimacy of your transaction. Please close all instances of Music Blobs and reload the app.', 'SECURITY ERROR: Mismatching state')));
        }
      } else {
        res.set('Content-Type', 'text/html');
        res.send(new Buffer(createErrorMessageForPopup('There is no state attached to the user with UID ' + uid + '. Please close all instances of Music Blobs and reload the app.', 'SECURITY ERROR: No state')));

      }
    });
  }, e => {
    res.set('Content-Type', 'text/html');
    res.send(new Buffer(createErrorMessageForPopup('There was an issue acquiring an access token which is required to use the Spotify API.', JSON.stringify(e))));
    console.error('Error retrieving access token for Spotify for UID ' + uid, e);
  });
});

function createErrorMessageForPopup(errorMessage, error) {
  return `<style>
  @font-face {
    font-family: "Montserrat";
    font-style: normal;
    font-weight: 400;
    src: url("/assets/fonts/montserrat-v10-latin-regular.eot");
    src: local("Montserrat Regular"), local("Montserrat-Regular"), url("/assets/fonts/montserrat-v10-latin-regular.eot?#iefix") format("embedded-opentype"),
    url("/assets/fonts/montserrat-v10-latin-regular.woff2") format("woff2"),
    url("/assets/fonts/montserrat-v10-latin-regular.woff") format("woff"),
    url("/assets/fonts/montserrat-v10-latin-regular.ttf") format("truetype"),
    url("/assets/fonts/montserrat-v10-latin-regular.svg#Montserrat") format("svg");
  }

  @font-face {
    font-family: "Montserrat";
    font-style: normal;
    font-weight: 700;
    src: url("/assets/fonts/montserrat-v10-latin-700.eot");
    src: local("Montserrat Bold"), local("Montserrat-Bold"), url("/assets/fonts/montserrat-v10-latin-700.eot?#iefix") format("embedded-opentype"),
    url("/assets/fonts/montserrat-v10-latin-700.woff2") format("woff2"),
    url("/assets/fonts/montserrat-v10-latin-700.woff") format("woff"),
    url("/assets/fonts/montserrat-v10-latin-700.ttf") format("truetype"),
    url("/assets/fonts/montserrat-v10-latin-700.svg#Montserrat") format("svg");
  }
  body {background-color: #203045;overflow-x: hidden;}
  #message-container {background-color: #203045;height:100vh;width: 100vw;position: absolute;top: 0;left: 0;}
  #message-title {font-family: 'Montserrat', sans-serif; margin-top: 1.4rem; color: white;font-size: 1.9rem; font-weight: bold; text-align: center;}
  #message-text {margin-top: 1.4rem; font-family: 'Montserrat', sans-serif;color: white; font-size: 1.24rem;padding-left: 24px;padding-right: 24px;}
  #message-error-detail {word-break: break-all;font-family: 'Montserrat', sans-serif;color: red;background-color: white;margin-left: 24px;margin-right: 24px;margin-top: 24px;padding: 24px;border-radius: 5px; font-size: 1.1rem; font-weight: bold; padding-left: 24px; padding-right: 24px;}
  </style>
  <div id="message-container">
    <div id="message-title">An Error Occurred</div>
    <div id="message-text">` + errorMessage + `</div>
    <div id="message-error-detail">` + error + `</div>
  </div>`;
}

publicAPI.get("/api/auth/lastfm", (req, res) => {
  try {
    const uid = req.query.uid;
    const token = req.query.token;
    const lfm = new LastFMAPI({
      'api_key': lfmConfig.key,
      'secret': lfmConfig.secret
    });
    lfm.authenticate(token, (err, session) => {
      if (err) {
        res.set('Content-Type', 'text/html');
        res.send(new Buffer(createErrorMessageForPopup('There was an error authenticating with the returned authentication token.', JSON.stringify(err))));
        return null;
      } else {
        return db.collection("users").doc(uid).update({
          lastFMConnected: true,
          lastFMUsername: session.username,
          lastFMSessionKey: session.key
        }).then(() => {
          res.set('Content-Type', 'text/html');
          res.send(new Buffer('<script>window.close();</script>'));
        }).catch(e => {
          console.error('Error saving LastFM session credentials to the database', e);
          res.set('Content-Type', 'text/html');
          res.send(new Buffer(createErrorMessageForPopup('There was an error saving your LastFM session credentials to our database.', JSON.stringify(e))));
        });
      }
    });
  } catch (e) {
    console.error('Error with /api/auth/lastfm', e);
    res.set('Content-Type', 'text/html');
    res.send(new Buffer(createErrorMessageForPopup('There was an error with our LastFM authentication endpoint. Please try again later.', JSON.stringify(e))));
  }
});

function getMailChimpHash(email) {
  return crypto.createHash('md5').update(email.toLowerCase()).digest("hex");
}

publicAPI.post("/api/mailchimp/unsubscribe", async (req: any, res) => {
  if (req.body && req.body.fromFrontEnd && req.body.userData && req.body.uid && req.body.userData.email) {
    const postBody: any = {
      status: "unsubscribed"
    };
    const mailchimp = new Mailchimp(functions.config().mailchimp.api_key);
    return mailchimp
      .patch({
        path: "/lists/" + functions.config().mailchimp.list_id + "/members/" + getMailChimpHash(req.body.userData.email),
        body: postBody
      })
      .then(function (result) {
        if (req.body.uid) {
          db.collection("users").doc(req.body.uid).update({
            emailOptOut: true
          });
        }
        res.status(200).json({ message: "Successfully removed from mailing list" });
      })
      .catch(function (err) {
        if (err.title === 'Member Exists') {
          console.error(req.body.userData.email + ' is already a member of the MailChimp list. This shouldnt be here.');
          res.status(200).json({ message: "User is already on list." });
        } else {
          console.error(
            req.body.userData.email +
            " failed to be removed from the MailChimp list with an error:",
            err
          );
          res.status(500).json({ message: "Failed to be removed from the MailChimp list." });
        }
      });
  } else {
    console.error('MailChimp unsubscribe failure data', req.body);
  }
});

publicAPI.get("/api/mailchimp/unsubscribe", async (req: any, res) => {
  res.status(200).json({ message: "Everything is working here!" });
});

publicAPI.post("/api/copyright/report", async (req: any, res) => {
  try {
    const client = new mandrill.Mandrill(functions.config().mandrill.api_key);
    const templateName = "copyright-notice-confirmation";
    const templateContent = [];
    const async = false;
    const ip_pool = "Main Pool";
    const send_at = null;
    let relationship;
    if (req.body.relationship === 'owner') {
      relationship = 'I own or exclusively control rights that are being infringed';
    } else if (req.body.relationship === 'authorized') {
      relationship = 'I am authorized to act on behalf of the entity that owns or exclusively controls rights that are being infringed.'
    } else if (req.body.relationship === 'indirect') {
      relationship = 'I wish to report infringement but am not directly involved.';
    }
    const message = {
      "important": true,
      "headers": {
        "Reply-To": "help@musicblobs.com"
      },
      "to": [{
        "email": req.body.email,
        "name": req.body.fullname,
        "type": "to"
      }],
      "subject": "Copyright Infringement Complaint Confirmation",
      "from_email": "help@musicblobs.com",
      "bcc_address": "blzalewski@gmail.com",
      "from_name": "Music Blobs",
      "inline_css": false,
      "merge_language": "handlebars",
      "merge": true,
      "global_merge_vars": [{
        "name": "urls",
        "content": req.body.urls
      },
      {
        "name": "details",
        "content": req.body.details
      },
      {
        "name": "first",
        "content": req.body.first
      },
      {
        "name": "last",
        "content": req.body.last
      },
      {
        "name": "holder",
        "content": req.body.holder
      },
      {
        "name": "address",
        "content": req.body.address
      },
      {
        "name": "city",
        "content": req.body.city
      },
      {
        "name": "zip",
        "content": req.body.zip
      },
      {
        "name": "country",
        "content": req.body.country
      },
      {
        "name": "email",
        "content": req.body.email
      },
      {
        "name": "phone",
        "content": req.body.phone
      },
      {
        "name": "fullname",
        "content": req.body.fullname
      },
      {
        "name": "relationship",
        "content": relationship
      }
      ],
      "tags": [
        "copyright-infringement",
        "copyright",
        "important"
      ]
    }
    const docId = new Date().getTime().toString();
    db.collection("copyright").doc(docId).set(
      req.body
    ).then(() => {
      client.messages.sendTemplate({ "template_name": templateName, "template_content": templateContent, "message": message, "async": async, "ip_pool": ip_pool, "send_at": send_at }, (result) => {
        db.collection("copyright").doc(docId).update({
          sentemail: true
        }).then(() => {
          res.status(200).json({ message: "Successfully sent e-mail" });
        }).catch(e => {
          console.error('Error updating copyright docId ' + docId + ' with sentemail true', e);
        });
      }, (error) => {
        console.error('Copyright message error: ' + error.name + ' - ' + error.message);
        res.status(500).json({ message: 'Copyright message error: ' + error.name + ' - ' + error.message });
      });
    }).catch(e => {
      console.error('Error setting copyright with docId', e);
    });
  } catch (e) {
    console.error('/api/copyright/report failed', e);
  }
});

api.post("/api/lastfm/nowplaying", (req, res) => {
  const lfm = new LastFMAPI({
    'api_key': lfmConfig.key,
    'secret': lfmConfig.secret
  });
  const sessionCreds = {
    'username': req.body.lastFMUsername,
    'key': req.body.lastFMSessionKey
  };
  const update: any = {
    artist: req.body.artist,
    title: req.body.title
  }
  if (req.body.mbid) {
    update.mbid = req.body.mbid;
  }
  if (req.body.album) {
    update.album = req.body.album
  }
  if (req.body.duration) {
    update.duration = Math.floor(req.body.duration);
  }
  lfm.setSessionCredentials(sessionCreds.username, sessionCreds.key);
  lfm.track.updateNowPlaying(update.artist, update.title, update.mbid, update.album, update.duration, function (err, nowPlaying) {
    if (err) {
      console.error('Error updating LastFM now playing', err);
      res.status(500).json({ message: "Failed to update nowPlaying on LastFM." });
    } else {
      res.status(200).json({ message: "Successfully updated nowPlaying status on LastFM." });
    }
  });
});

function addScrobble(username, key, mbid, ts, artist, title, duration, album) {
  const lfm = new LastFMAPI({
    'api_key': lfmConfig.key,
    'secret': lfmConfig.secret
  });
  const sessionCreds = {
    'username': username,
    'key': key
  };
  lfm.setSessionCredentials(sessionCreds.username, sessionCreds.key);
  lfm.track.scrobble({
    mbid: mbid,
    artist: artist,
    title: title,
    timestamp: ts,
    duration: duration,
    album: album
  }, function (err, scrobbles) {
    if (err) {
      console.error('Error scrobbling', err);
    }
  });
}

api.post("/api/play/add", async (req: any, res) => {
  try {
    const chart = req.body.chart;
    const id = req.body.id;
    const lastFMSessionKey = req.body.lastFMSessionKey;
    const lastFMUsername = req.body.lastFMUsername;
    const mbid = req.body.mbid;
    const duration = Math.floor(req.body.duration);
    let artist = req.body.artist;
    if (!artist) {
      artist = "Unknown Artist";
    }
    const title = req.body.title;
    const album = req.body.album;
    const ts = Math.floor(new Date().getTime() / 1000) - Math.floor(req.body.duration / 2) - 5;
    let service = req.body.service;
    if (service === "Music Blobs") {
      service = "Uploads";
    }
    await db
      .collection(musicCollection)
      .doc(id)
      .get()
      .then(async musicDoc => {
        if (musicDoc.exists) {
          if (lastFMSessionKey && lastFMUsername && artist && title && ts) {
            try {
              addScrobble(lastFMUsername, lastFMSessionKey, mbid, ts, artist, title, duration, album);
            } catch (e) {
              console.error('Error adding scrobble', e);
            }
          }
          const musicData = musicDoc.data();
          const plays =
            typeof musicData.plays !== "number" ? 1 : musicData.plays + 1;
          await db
            .collection(musicCollection)
            .doc(id)
            .update({
              plays: plays
            });
          await db
            .collection(channelCollection)
            .doc(service + " - " + chart)
            .get()
            .then(async channelDoc => {
              if (channelDoc.exists) {
                const channelData = channelDoc.data();
                const channelPlays =
                  typeof channelData.plays !== "number"
                    ? 1
                    : channelData.plays + 1;
                await db
                  .collection(channelCollection)
                  .doc(service + " - " + chart)
                  .update({
                    plays: channelPlays
                  });
                if (musicData.on && musicData.on["HypeM - Popular"] === true) {
                  await db
                    .collection(channelCollection)
                    .doc("HypeM - Popular")
                    .get()
                    .then(async channelDocHypeM => {
                      if (channelDocHypeM.exists) {
                        const channelDataHypeM = channelDocHypeM.data();
                        const channelPlaysHypeM =
                          typeof channelDataHypeM.plays !== "number"
                            ? 1
                            : channelDataHypeM.plays + 1;
                        await db
                          .collection(channelCollection)
                          .doc("HypeM - Popular")
                          .update({
                            plays: channelPlaysHypeM
                          });
                      } else {
                        console.error(
                          "/api/play/add - channelDoc does not exist: HypeM - Popular"
                        );
                      }
                    });
                }
                if (
                  musicData.on &&
                  musicData.on["SoundCloud - All Music"] === true
                ) {
                  await db
                    .collection(channelCollection)
                    .doc("SoundCloud - All Music")
                    .get()
                    .then(async channelDocSoundCloud => {
                      if (channelDocSoundCloud.exists) {
                        const channelDataSoundCloud = channelDocSoundCloud.data();
                        const channelPlaysSoundCloud =
                          typeof channelDataSoundCloud.plays !== "number"
                            ? 1
                            : channelDataSoundCloud.plays + 1;
                        await db
                          .collection(channelCollection)
                          .doc("SoundCloud - All Music")
                          .update({
                            plays: channelPlaysSoundCloud
                          });
                      } else {
                        console.error(
                          "/api/play/add - channelDoc does not exist: HypeM - Popular"
                        );
                      }
                    });
                }
                if (
                  musicData.on &&
                  musicData.on["Uploads - All Uploads"] === true
                ) {
                  await db
                    .collection(channelCollection)
                    .doc("Uploads - All Uploads")
                    .get()
                    .then(async channelDocSoundCloud => {
                      if (channelDocSoundCloud.exists) {
                        const channelDataSoundCloud = channelDocSoundCloud.data();
                        const channelPlaysSoundCloud =
                          typeof channelDataSoundCloud.plays !== "number"
                            ? 1
                            : channelDataSoundCloud.plays + 1;
                        await db
                          .collection(channelCollection)
                          .doc("Uploads - All Uploads")
                          .update({
                            plays: channelPlaysSoundCloud
                          });
                      } else {
                        console.error(
                          "/api/play/add - channelDoc does not exist: Uploads - All Uploads"
                        );
                      }
                    });
                }
              } else {
                console.error(
                  "/api/play/add - channelDoc does not exist: ",
                  service + " - " + chart
                );
              }
            });
          res
            .status(201)
            .json({ message: "Successfully added to the play count." });
        } else {
          console.error("/api/play/add - Track ID doesn't exist: ", id);
          res.status(500).json({ message: "That track ID doesn't exist" });
        }
      });
  } catch (e) {
    console.error(
      "Failed to add to the play count: ",
      e
    );
    res.status(500).json({ message: "Failed to add to the play count." });
  }
});

function addLastFMFavorite(username, key, artist, title) {
  const lfm = new LastFMAPI({
    'api_key': lfmConfig.key,
    'secret': lfmConfig.secret
  });
  const sessionCreds = {
    'username': username,
    'key': key
  };
  lfm.setSessionCredentials(sessionCreds.username, sessionCreds.key);
  lfm.track.love(artist, title, function (err) {
    if (err) {
      console.error('Error adding LastFM favorite', err);
    }
  });
}

api.post("/api/favorite/add", async (req: any, res) => {
  try {
    const chart = req.body.chart;
    const id = req.body.id;
    const lastFMTitle = req.body.title;
    const lastFMSessionKey = req.body.lastFMSessionKey;
    const lastFMUsername = req.body.lastFMUsername;
    let lastFMArtist = req.body.artist;
    if (!lastFMArtist) {
      lastFMArtist = "Unknown Arist";
    }
    let service = req.body.service;
    if (service === "Music Blobs") {
      service = "Uploads";
    }
    await db
      .collection(musicCollection)
      .doc(id)
      .get()
      .then(async musicDoc => {
        if (musicDoc.exists) {
          try {
            if (lastFMSessionKey && lastFMUsername && lastFMArtist && lastFMTitle) {
              addLastFMFavorite(lastFMUsername, lastFMSessionKey, lastFMArtist, lastFMTitle);
            }
          } catch (e) {
            console.error('Error adding LastFM favorite track', e);
          }
          const musicData = musicDoc.data();
          let title;
          if (musicData.artist) {
            title = musicData.title + ' by ' + musicData.artist;
          } else {
            title = musicData.title;
          }
          if (req.user && req.user.firebase && req.user.firebase.identities && req.user.firebase.identities['twitter.com']) {
            db.collection("users").doc(req.user.uid).collection("tweets").doc(id).get().then(tweetDoc => {
              if (!tweetDoc.exists) {
                db.collection("users").doc(req.user.uid).collection("tweets").doc(id).set({
                  tweeted: true,
                  time: new Date()
                });
                db.collection("users").doc(req.user.uid).collection("oauth").doc("twitter").get().then(oauthDoc => {
                  if (oauthDoc.exists) {
                    const oauthData = oauthDoc.data();
                    postToUserTwitter("I'm really enjoying " + title + ' ' + musicData.shorturl + ' #' + musicData.genre.toLowerCase() + ' #musicblobs', oauthData.accessToken, oauthData.secret);
                  }
                });
              }
            });
          }
          const favorites =
            typeof musicData.favorites !== "number"
              ? 1
              : musicData.favorites + 1;
          await db
            .collection(musicCollection)
            .doc(id)
            .update({
              favorites: favorites
            });
          await db
            .collection(channelCollection)
            .doc(service + " - " + chart)
            .get()
            .then(async channelDoc => {
              if (channelDoc.exists) {
                const channelData = channelDoc.data();
                const channelFavorites =
                  typeof channelData.favorites !== "number"
                    ? 1
                    : channelData.favorites + 1;
                await db
                  .collection(channelCollection)
                  .doc(service + " - " + chart)
                  .update({
                    favorites: channelFavorites
                  });
                if (musicData.on && musicData.on["HypeM - Popular"] === true) {
                  await db
                    .collection(channelCollection)
                    .doc("HypeM - Popular")
                    .get()
                    .then(async channelDocHypeM => {
                      if (channelDocHypeM.exists) {
                        const channelDataHypeM = channelDocHypeM.data();
                        const channelFavoritesHypeM =
                          typeof channelDataHypeM.favorites !== "number"
                            ? 1
                            : channelDataHypeM.favorites + 1;
                        await db
                          .collection(channelCollection)
                          .doc("HypeM - Popular")
                          .update({
                            favorites: channelFavoritesHypeM
                          });
                      } else {
                        console.error(
                          "/api/favorite/add - channelDoc does not exist: HypeM - Popular"
                        );
                      }
                    });
                }
                if (
                  musicData.on &&
                  musicData.on["SoundCloud - All Music"] === true
                ) {
                  await db
                    .collection(channelCollection)
                    .doc("SoundCloud - All Music")
                    .get()
                    .then(async channelDocSoundCloud => {
                      if (channelDocSoundCloud.exists) {
                        const channelDataSoundCloud = channelDocSoundCloud.data();
                        const channelFavoritesSoundCloud =
                          typeof channelDataSoundCloud.favorites !== "number"
                            ? 1
                            : channelDataSoundCloud.favorites + 1;
                        await db
                          .collection(channelCollection)
                          .doc("SoundCloud - All Music")
                          .update({
                            favorites: channelFavoritesSoundCloud
                          });
                      } else {
                        console.error(
                          "/api/favorite/add - channelDoc does not exist: SoundCloud - All Music"
                        );
                      }
                    });
                }
                if (musicData.on && musicData.on["Uploads - All Uploads"] === true) {
                  await db
                    .collection(channelCollection)
                    .doc("Uploads - All Uploads")
                    .get()
                    .then(async channelDocHypeM => {
                      if (channelDocHypeM.exists) {
                        const channelDataHypeM = channelDocHypeM.data();
                        const channelFavoritesHypeM =
                          typeof channelDataHypeM.favorites !== "number"
                            ? 1
                            : channelDataHypeM.favorites + 1;
                        await db
                          .collection(channelCollection)
                          .doc("Uploads - All Uploads")
                          .update({
                            favorites: channelFavoritesHypeM
                          });
                      } else {
                        console.error(
                          "/api/favorite/add - channelDoc does not exist: Uploads - All Uploads"
                        );
                      }
                    });
                }
              } else {
                console.error(
                  "/api/favorite/add - channelDoc does not exist: ",
                  service + " - " + chart
                );
              }
            });
          res
            .status(201)
            .json({ message: "Successfully added to the favorite count." });
        } else {
          console.error("/api/favorite/add - Track ID doesn't exist: ", id);
          res.status(500).json({ message: "That track ID doesn't exist" });
        }
      });
  } catch (e) {
    console.error(
      "Failed to add to the favorite count: ",
      e
    );
    res
      .status(500)
      .json({ message: "Failed to add to the favorite count." });
  }
});

function removeLastFMFavorite(username, key, artist, title) {
  const lfm = new LastFMAPI({
    'api_key': lfmConfig.key,
    'secret': lfmConfig.secret
  });
  const sessionCreds = {
    'username': username,
    'key': key
  };
  lfm.setSessionCredentials(sessionCreds.username, sessionCreds.key);
  lfm.track.unlove(artist, title, function (err) {
    if (err) {
      console.error('Error unloving LastFM track', err);
    }
  });
}

api.post("/api/favorite/remove", async (req, res) => {
  try {
    const chart = req.body.chart;
    const id = req.body.id;
    let service = req.body.service;
    const lastFMTitle = req.body.title;
    const lastFMArtist = req.body.artist;
    const lastFMSessionKey = req.body.lastFMSessionKey;
    const lastFMUsername = req.body.lastFMUsername;
    if (service === "Music Blobs") {
      service = "Uploads";
    }
    await db
      .collection(musicCollection)
      .doc(id)
      .get()
      .then(async musicDoc => {
        if (musicDoc.exists) {
          try {
            if (lastFMSessionKey && lastFMUsername && lastFMArtist && lastFMTitle) {
              removeLastFMFavorite(lastFMUsername, lastFMSessionKey, lastFMArtist, lastFMTitle);
            }
          } catch (e) {
            console.error('Error adding LastFM favorite track', e);
          }
          const musicData = musicDoc.data();
          let favorites =
            typeof musicData.favorites !== "number"
              ? 0
              : musicData.favorites - 1;
          if (favorites < 0) {
            favorites = 0;
          }
          await db
            .collection(musicCollection)
            .doc(id)
            .update({
              favorites: favorites
            });
          await db
            .collection(channelCollection)
            .doc(service + " - " + chart)
            .get()
            .then(async channelDoc => {
              if (channelDoc.exists) {
                const channelData = channelDoc.data();
                const channelFavorites =
                  typeof channelData.favorites !== "number"
                    ? 0
                    : channelData.favorites - 1;
                await db
                  .collection(channelCollection)
                  .doc(service + " - " + chart)
                  .update({
                    favorites: channelFavorites
                  });
                if (musicData.on && musicData.on["HypeM - Popular"] === true) {
                  await db
                    .collection(channelCollection)
                    .doc("HypeM - Popular")
                    .get()
                    .then(async channelDocHypeM => {
                      if (channelDocHypeM.exists) {
                        const channelDataHypeM = channelDocHypeM.data();
                        const channelFavoritesHypeM =
                          typeof channelDataHypeM.favorites !== "number"
                            ? 0
                            : channelDataHypeM.favorites - 1;
                        await db
                          .collection(channelCollection)
                          .doc("HypeM - Popular")
                          .update({
                            favorites: channelFavoritesHypeM
                          });
                      } else {
                        console.error(
                          "/api/favorite/remove - channelDoc does not exist: HypeM - Popular"
                        );
                      }
                    });
                }
                if (
                  musicData.on &&
                  musicData.on["SoundCloud - All Music"] === true
                ) {
                  await db
                    .collection(channelCollection)
                    .doc("SoundCloud - All Music")
                    .get()
                    .then(async channelDocSoundCloud => {
                      if (channelDocSoundCloud.exists) {
                        const channelDataSoundCloud = channelDocSoundCloud.data();
                        const channelFavoritesSoundCloud =
                          typeof channelDataSoundCloud.favorites !== "number"
                            ? 0
                            : channelDataSoundCloud.favorites - 1;
                        await db
                          .collection(channelCollection)
                          .doc("SoundCloud - All Music")
                          .update({
                            favorites: channelFavoritesSoundCloud
                          });
                      } else {
                        console.error(
                          "/api/favorite/remove - channelDoc does not exist: SoundCloud - All Music"
                        );
                      }
                    });
                }
                if (musicData.on && musicData.on["Uploads - All Uploads"] === true) {
                  await db
                    .collection(channelCollection)
                    .doc("Uploads - All Uploads")
                    .get()
                    .then(async channelDocHypeM => {
                      if (channelDocHypeM.exists) {
                        const channelDataHypeM = channelDocHypeM.data();
                        const channelFavoritesHypeM =
                          typeof channelDataHypeM.favorites !== "number"
                            ? 0
                            : channelDataHypeM.favorites - 1;
                        await db
                          .collection(channelCollection)
                          .doc("Uploads - All Uploads")
                          .update({
                            favorites: channelFavoritesHypeM
                          });
                      } else {
                        console.error(
                          "/api/favorite/remove - channelDoc does not exist: Uploads - All Uploads"
                        );
                      }
                    });
                }
              } else {
                console.error(
                  "/api/favorite/remove - channelDoc does not exist: ",
                  service + " - " + chart
                );
              }
            });
        } else {
          console.error("/api/favorite/remove - Track ID doesn't exist: ", id);
          res.status(500).json({ message: "That track ID doesn't exist" });
        }
      });
    res.status(201).json({
      message: "Successfully subtracted from the favorite count."
    });
  } catch (e) {
    console.error(
      "Failed to subtract from the favorite count: ",
      e
    );
    res
      .status(500)
      .json({ message: "Failed to subtract from the favorite count." });
  }
});

api.get("/download/:track", async (req, res) => {
  if (fs.existsSync(musicDir + req.params.track)) {
    sendFile(req, res);
  } else {
    await downloadTrack(req.params.track);
    setTimeout(() => {
      sendFile(req, res);
    }, 50);
  }
});

api.get("/api/avatars/:query", async (req, res) => {
  const pathname = parseUrl(req).pathname;
  const query = decodeURIComponent(pathname.substring("/api/avatars/".length));
  const nounProject = new NounProject({
    key: functions.config().noun_project.key,
    secret: functions.config().noun_project.secret
  });
  nounProject.getIconsByTerm(query, (err, data) => {
    if (!err) {
      res.status(200).json(data.icons);
    } else {
      console.error("Noun project error", err);
      res.status(500);
    }
  });
});

api.post("/api/delete", async (req: any, res) => {
  const ownsDocument = await checkForOwnership(req.body.id, req.user.uid);
  if (ownsDocument) {
    db.collection("music").doc(req.body.id).update({
      available: false
    }).then(() => {
      const algoliaClient = algoliasearch(algolia.id, algolia.apiKey);
      const algoliaIndex = algoliaClient.initIndex(
        functions.config().algolia.index
      );
      algoliaIndex.deleteObject(req.body.id, function (err, content) {
        if (err) {
          console.error('Failed to delete object from algolia ', req.body.id);
          res.status(500).json({
            code: 'failed-to-delete-from-algolia',
            reason: err
          });
        } else {
          db.collection("music").doc(req.body.id).get().then(musicDoc => {
            if (musicDoc.exists) {
              const data = musicDoc.data();
              storage.bucket("audio.musicblobs.com").file(decodeURIComponent(data.fileid) + ".mp3").copy(storage.bucket("music-blobs-private-audio")).then(() => {
                storage.bucket("audio.musicblobs.com").file(decodeURIComponent(data.fileid) + ".mp3").delete().then(() => {
                  db.collection("music").doc(req.body.id).update({
                    deleted: true
                  }).then(() => {
                    res.status(200).json({
                      deleted: true
                    });
                  }).catch(e => {
                    console.error('Failed to update deleted field in music catalog for ' + req.body.id, e);
                    res.status(500).json({
                      code: 'error-updating-catalog',
                      reason: 'Error updating deleted field'
                    });
                  });
                }).catch(e => {
                  res.status(500).json({
                    code: 'failed-to-delete',
                    reason: 'Failed to delete'
                  });
                });
              }).catch(e => {
                console.error('Error deleteing mp3 in audio.musicblobs.com bucket for track ID ' + req.body.id, e);
                res.status(500).json({
                  code: 'error-deleteing-from-bucket',
                  reason: 'Error deleteing from bucket'
                });
              })
            } else {
              console.error('No music doc exists for song delete for track ID ' + req.body.id);
              res.status(500).json({
                code: 'doc-does-not-exist',
                reason: 'No music doc exists for song'
              });
            }
          }).catch(e => {
            console.error('Error getting music doc for song delete for track ID ' + req.body.id, e);
            res.status(500).json({
              code: 'error-obtaining-doc',
              reason: 'Error getting music doc'
            });
          });
        }
      });
    }).catch(e => {
      console.error('Error updating music catalog for song delete for track ID ' + req.body.id, e);
      res.status(500).json({
        code: 'error-updating-catalog',
        reason: 'Error updating music catalog availability'
      });
    });
  } else {
    res.status(500).json({
      code: 'invalid-permissions',
      reason: 'User does not have appropriate permissions'
    });
  }
});

api.post("/api/uploadtrack", async (req: any, res) => {
  const on = {};
  let mainGenre, mainChart;
  for (const genre of req.body.genres) {
    for (const channel of CHANNELS.LIST) {
      if (genre === channel.slug) {
        on['Uploads - ' + channel.chart] = true;
        mainGenre = channel.genre;
        mainChart = channel.chart;
      }
    }
  }
  on['Uploads - All Uploads'] = true;
  db.collection(musicCollection).doc(req.body.id).get().then(async musicDoc => {
    if (musicDoc.exists) {
      res.status(500).json({
        code: 'music-doc-exists',
        reason: 'The supplied file ID already exists in the database.'
      });
    } else {
      let shortLinkUrl = encodeURIComponent(req.body.id);
      shortLinkUrl = "https://musicblobs.com/visualizer/" + shortLinkUrl;
      const shortlink = await generateShortLink(shortLinkUrl);
      const fileid = decodeURIComponent(req.body.src.substring(req.body.src.indexOf('users%2F' + req.user.uid + '%2Foriginalsonguploads%2F') + ('users%2F' + req.user.uid + '%2Foriginalsonguploads%2F').length, req.body.src.lastIndexOf('.mp3?')));
      storage.bucket("music-blobs-original-images").file(fileid + ".jpg").getMetadata().then((data) => {
        console.error('File exists, aborting', data);
        res.status(500).json({
          code: 'file-with-fileid-exists',
          reason: 'That file has already been uploaded. Please make sure to use another file ID other than ' + fileid
        });
      }).catch(e => {
        storage
          .bucket("music-blobs.appspot.com")
          .file("users/" + req.user.uid + "/originalsonguploads/" + fileid + ".mp3")
          .getMetadata()
          .then((results: any) => {
            const size: any = results[0].size;
            storage
              .bucket("music-blobs.appspot.com")
              .file("users/" + req.user.uid + "/originalsonguploads/" + fileid + ".mp3")
              .download({
                destination: musicDir + fileid + ".mp3"
              })
              .then(() => {
                mp3Duration(musicDir + fileid + ".mp3", async (err, duration) => {
                  if (err) {
                    console.error('Error getting MP3 duration.', err.message);
                  }
                  try {
                    const response = await request.get(req.body.art, {
                      stream: true
                    });
                    await new Promise(resolve => {
                      return response
                        .pipe(fs.createWriteStream(musicDir + fileid + ".jpg"))
                        .on("finish", resolve);
                    });
                    await sleep(delays.default);
                    nodeID3.write(
                      {
                        album: "Music Blobs User Uploads",
                        artist: req.body.artist,
                        genre: mainGenre,
                        image: musicDir + fileid + ".jpg",
                        title: req.body.title
                      },
                      musicDir + fileid + ".mp3"
                    );
                  } catch (e) {
                    console.error(
                      "addMetaTags() failed for track ID " + fileid + ": ",
                      e
                    );
                  }
                  const acrmetadata: any = await getACRCloudData(musicDir + fileid + ".mp3");
                  await sleep(delays.default);
                  storage.bucket("music-blobs-original-images").upload(musicDir + fileid + ".jpg", {
                    gzip: true,
                    resumable: false,
                    public: false,
                    metadata: {
                      cacheControl:
                        "public, max-age=31536000",
                      contentType: "image/jpeg"
                    }
                  }).catch(error => {
                    console.error('Error uploading .jpg to music-blobs-original-images', error);
                  });
                  storage
                    .bucket("audio.musicblobs.com")
                    .upload(musicDir + fileid + ".mp3", {
                      resumable: false,
                      gzip: false,
                      public: false,
                      metadata: {
                        cacheControl: "public, max-age=31536000",
                        contentType: "audio/mpeg"
                      }
                    })
                    .then(() => {
                      const uploadTrackInfo: any = {
                        art: req.body.art,
                        artcors: req.body.art,
                        artist: req.body.artist,
                        available: true,
                        chart: mainChart,
                        duration: duration,
                        favorites: 0,
                        fileid: encodeURIComponent(fileid),
                        firstSeen: new Date(),
                        genre: mainGenre,
                        hours: 0,
                        hoursNumberOne: 0,
                        lastSeen: new Date(),
                        lastEdited: new Date(),
                        lastEditedArt: new Date(),
                        musicblob: 10000,
                        on: on,
                        plays: 0,
                        postURL: ["https://musicblobs.com/uploads"],
                        service: "Music Blobs",
                        shorturl: shortlink,
                        src: "https://musicblobs.com/download/" + fileid,
                        srccors: req.body.src,
                        srclength: size,
                        title: req.body.title,
                        isUpload: true,
                        uploadDate: new Date(),
                        uploaderUID: req.body.uid
                      }
                      db.collection(musicCollection).doc(req.body.id).set(uploadTrackInfo).then(async () => {
                        await saveAcoustIDMetadata(req.body.id, encodeURIComponent(fileid));
                        if (acrmetadata) {
                          db.collection(musicCollection).doc(req.body.id).collection("metadata").doc("acr").set(acrmetadata).then(() => {
                            function processACRList(items) {
                              const arr = [];
                              for (const item of items) {
                                arr.push(item.name);
                              }
                              return arr;
                            }
                            const updates: any = {};
                            updates.acrProcessed = new Date().getTime();
                            if (acrmetadata && acrmetadata.music && acrmetadata[0]) {
                              const acrTrack: any = acrmetadata.music[0];
                              if (acrTrack && acrTrack.score === 100) {
                                if (acrTrack.acrid) updates.acrid = acrTrack.acrid;
                                if (acrTrack.album && acrTrack.album.name) updates.album = acrTrack.album.name;
                                if (acrTrack.artists && acrTrack.artists.length > 0) updates.artists = processACRList(acrTrack.artists);
                                if (acrTrack.external_ids && acrTrack.external_ids.isrc) updates.isrc = acrTrack.external_ids.isrc;
                                if (acrTrack.external_ids && acrTrack.external_ids.upc) updates.upc = acrTrack.external_ids.upc;
                                if (acrTrack.external_metadata && acrTrack.external_metadata.youtube) updates.youtube = acrTrack.external_metadata.youtube.vid;
                                if (acrTrack.external_metadata && acrTrack.external_metadata.deezer && acrTrack.external_metadata.deezer.track && acrTrack.external_metadata.deezer.track.id) updates.deezer = acrTrack.external_metadata.deezer.track.id;
                                if (acrTrack.external_metadata && acrTrack.external_metadata.itunes && acrTrack.external_metadata.itunes.track && acrTrack.external_metadata.itunes.track.id) updates.itunes = acrTrack.external_metadata.itunes.track.id;
                                if (acrTrack.external_metadata && acrTrack.external_metadata.itunes && acrTrack.external_metadata.itunes.album && acrTrack.external_metadata.itunes.album.id) updates.itunesAlbum = acrTrack.external_metadata.itunes.album.id;
                                if (acrTrack.external_metadata && acrTrack.external_metadata.spotify && acrTrack.external_metadata.spotify.track && acrTrack.external_metadata.spotify.track.id) updates.spotify = acrTrack.external_metadata.spotify.track.id;
                                if (acrTrack.genres && acrTrack.genres.length > 0) updates.miscGenres = processACRList(acrTrack.genres);
                                if (acrTrack.label) updates.label = acrTrack.label;
                                if (acrTrack.release_date) updates.releaseDate = acrTrack.release_date;
                                if (acrTrack.title) updates.acrTitle = acrTrack.title;
                              }
                            }
                            db.collection("music").doc(req.body.id).update(updates).catch((error) => {
                              console.error('Error adding acr updates to ' + req.body.id, error);
                            });
                          });
                        }
                        db.collection("permissions").doc(req.body.uid).collection("documentsOwned").doc(req.body.id).set({
                          owned: true,
                          lastModified: new Date()
                        }).then(async () => {
                          const algoliaClient = algoliasearch(algolia.id, algolia.apiKey);
                          const index = algoliaClient.initIndex(functions.config().algolia.index);
                          uploadTrackInfo.objectID = req.body.id;
                          await index.saveObject(uploadTrackInfo);
                          res.status(200).json({
                            added: true
                          });
                        });
                      });
                    })
                    .catch(erro => {
                      console.error('Error uploading upload to audio.musicblobs.com bucket', erro);
                    });
                });
              })
              .catch(err => {
                res.status(500).json({
                  code: 'failed-to-download',
                  reason: 'Failed to get the MP3 for metadata association.'
                });
                console.error('Error downloading song:', err);
              });
          })
          .catch(err => {
            res.status(500).json({
              code: 'failed-to-get-metadata',
              reason: 'Failed to get the metadata associated with the fileid.'
            });
          });
      });
    }
  });

});

api.post("/api/submit/link", async (req: any, res) => {
  try {
    if (req.body.justlink) {
      db.collection("submits").doc(req.body.id).set({
        id: req.body.id,
        link: req.body.link,
        uid: req.user.uid,
        genres: req.body.genres,
        ts: new Date().getTime()
      }).then(() => {
        res.status(200).json({ message: "Successfully added link" });
      }).catch(e => {
        console.error('Failed to add justlink', e);
        res.status(500).json({ message: "Failed to add link" });
      });
    } else {
      db.collection("submits").doc(req.body.id).set({
        id: req.body.id,
        title: req.body.title,
        artist: req.body.artist,
        art: req.body.art,
        link: req.body.link,
        genres: req.body.genres,
        uid: req.user.uid,
        ts: new Date().getTime()
      }).then(() => {
        res.status(200).json({ message: "Successfully added link" });
      }).catch(e => {
        console.error('Failed to add link', e);
        res.status(500).json({ message: "Failed to add link" });
      });
    }
  } catch (e) {
    console.error('Error with /api/submit/link', e);
  }
});

api.post("/api/validation", async (req, res) => {
  let validationType;
  let value;
  try {
    if (req.body.email) {
      validationType = "email";
      value = req.body.email;
    } else if (req.body.phone) {
      validationType = "phone";
      value = req.body.phone;
    } else if (req.body.username) {
      validationType = "displayName";
      value = req.body.username;
    } else if (req.body.musicid) {
      validationType = "musicid";
      value = req.body.musicid;
    }
  } catch (e) {
    console.error("Error parsing validation fields", e);
  }
  try {
    if (!validationType) {
      res
        .status(500)
        .json({ message: "You must post a field name to validate against." });
    }
  } catch (e) {
    console.error(
      "Error returning error message for no validation fields passed",
      e
    );
  }
  try {
    if (validationType === "displayName") {
      await db
        .collection("users")
        .where(validationType, "==", value)
        .get()
        .then((usersMatching: any) => {
          if (usersMatching.docs.length > 0) {
            res.status(200).json({
              taken: true
            });
          } else {
            res.status(200).json({
              taken: false
            });
          }
        });
    } else if (validationType === "phone") {
      firebase
        .auth()
        .getUserByPhoneNumber(value)
        .then(record => {
          res.status(200).json({
            taken: true
          });
        })
        .catch(error => {
          if (error.code === "auth/user-not-found") {
            res.status(200).json({
              taken: false
            });
          } else {
            console.log("Error looking up phone number", error);
            res.status(500).json({
              taken: true,
              code: error.code,
              error: error
            });
          }
        });
    } else if (validationType === "email") {
      firebase
        .auth()
        .getUserByEmail(value)
        .then(record => {
          res.status(200).json({
            taken: true
          });
        })
        .catch(error => {
          if (error.code === "auth/user-not-found") {
            res.status(200).json({
              taken: false
            });
          } else {
            console.error("Error looking up e-mail", error);
            res.status(500).json({
              taken: true,
              code: error.code,
              error: error
            });
          }
        });
    } else if (validationType === "musicid") {
      db
        .collection(musicCollection)
        .doc(value)
        .get()
        .then(musicDoc => {
          if (musicDoc.exists) {
            res.status(200).json({
              taken: true
            });
          } else {
            res.status(200).json({
              taken: false
            });
          }
        })
        .catch(error => {
          console.error(error);
        })
    }
  } catch (e) {
    console.error("Error grabbing information from database", e);
  }
});

function sendFile(req, res) {
  res.setHeader(
    "Content-disposition",
    "attachment; filename=" + decodeURIComponent(req.params.track)
  );
  res.sendFile(musicDir + req.params.track);
}

async function downloadTrack(file) {
  let response;
  response = await request.get(
    "https://audio.musicblobs.com/" + file + ".mp3",
    { stream: true }
  );
  await new Promise(resolve => {
    return response
      .pipe(fs.createWriteStream(musicDir + file))
      .on("finish", resolve);
  });
}

exports.AuthenticatedAPI = functions.https.onRequest(api);

exports.URLShortenerForPages = functions.firestore
  .document("meta/{url}")
  .onCreate((snap: any) => {
    const urlMeta = snap.data();
    const bitly = new BitlyClient(functions.config().bitly.access_token);
    return bitly
      .shorten(urlMeta.canonical)
      .then(result => {
        urlMeta.shorturl = result.data.url;
        return snap.ref.set(urlMeta);
      })
      .catch(error => {
        console.error(error);
      });
  });

exports.URLShortenerForDynamic = functions.firestore
  .document("links/{url}")
  .onCreate((snap: any) => {
    const urlMeta = snap.data();
    const bitly = new BitlyClient(functions.config().bitly.access_token);
    return bitly
      .shorten(urlMeta.canonical)
      .then(result => {
        urlMeta.shorturl = result.data.url;
        return snap.ref.set(urlMeta);
      })
      .catch(error => {
        console.error(error);
      });
  });

exports.MailChimpSubscribeOnCreate = functions.firestore
  .document("users/{uid}")
  .onCreate((snap: any, context) => {
    const userData = snap.data();
    if (!userData.accountAge) {
      db.collection("users").doc(context.params.uid).update({
        accountAge: new Date()
      }).catch(e => {
        console.error('Error adding accountAge to ' + context.params.uid, e);
      });
    }
    if (!userData.favoriteIndex) {
      db.collection("users").doc(context.params.uid).update({
        favoriteIndex: 1
      }).catch(e => {
        console.error('Error adding favoriteIndex to ' + context.params.uid, e);
      });
    }
    if (userData.email) {
      const mailchimp = new Mailchimp(functions.config().mailchimp.api_key);
      const postBody: any = {
        email_address: userData.email,
        status: "subscribed",
        merge_fields: {
          UID: context.params.uid
        }
      };
      if (userData.name) {
        postBody.merge_fields["FULLNAME"] = userData.name;
      }
      if (userData.birthday) {
        postBody.merge_fields["BIRTHDAY"] = userData.birthday;
      }
      return mailchimp
        .post({
          path: "/lists/" + functions.config().mailchimp.list_id + "/members",
          body: postBody
        })
        .then(function (result) {
          db.collection("users").doc(context.params.uid).update({
            lastOptIn: userData.email
          });
        })
        .catch(function (err) {
          if (err.title !== 'Member Exists') {
            console.error(
              userData.email +
              " failed to be added to the MailChimp list with an error:",
              err
            );
          }
        });
    } else {
      return false;
    }
  });
const SubscriptionMap = {}
SubscriptionMap['general'] = '7b2eab86b3';
SubscriptionMap['song-of-the-week'] = '53e6224622';
SubscriptionMap['ios'] = '1c879200d5';
SubscriptionMap['android'] = '2bb5b09172';
SubscriptionMap['web'] = '3ebd066f62';
SubscriptionMap['dashboard-user'] = 'b5b1cdf269';
SubscriptionMap['settings'] = '87a145cf0d';
SubscriptionMap['spotify'] = '26ba8072f9';
SubscriptionMap['lastfm'] = '42c3c3e975';
SubscriptionMap['visualizer'] = '6f5504ae60';
SubscriptionMap['email-login'] = '1356737ae1';
SubscriptionMap['phone-login'] = 'f682687ab6';
SubscriptionMap['facebook'] = '97e1557421';
SubscriptionMap['google'] = '373d2e21d3';
SubscriptionMap['twitter'] = '0c1de98d5d';
SubscriptionMap['caster'] = 'c62e9811c7';
SubscriptionMap['link-submitter'] = '0a6fb657b0';
SubscriptionMap['uploader'] = 'c04feb3d4d';
SubscriptionMap['google-assistant'] = '192251470e';
SubscriptionMap['favoriter'] = '9dab6fb8ad';
SubscriptionMap['sharer'] = '355637363c';
SubscriptionMap['sharer-facebook'] = '72c96959e1';
SubscriptionMap['sharer-twitter'] = '08ed545e79';
SubscriptionMap['sharer-tumblr'] = '6820ec4a72';
SubscriptionMap['sharer-pinterest'] = '2ba366d05e';
SubscriptionMap['sharer-reddit'] = 'e52678c912';
SubscriptionMap['sharer-google'] = 'cfad797943';
SubscriptionMap['popular'] = '2659264d29';
SubscriptionMap['all-music'] = '12d592222b';
SubscriptionMap['alternative-rock'] = 'f20726260e';
SubscriptionMap['ambient'] = '498cbec85c';
SubscriptionMap['classical'] = 'c8a0be8a50';
SubscriptionMap['country'] = 'd4d461a653';
SubscriptionMap['dance-edm'] = '6babd8be27';
SubscriptionMap['dancehall'] = 'b989d5c238';
SubscriptionMap['deep-house'] = '374fb9a6ba';
SubscriptionMap['disco'] = '45ad57cddd';
SubscriptionMap['drum-bass'] = 'dc5e494bd6';
SubscriptionMap['dubstep'] = '5c4c35c1bb';
SubscriptionMap['electronic'] = '6c62b3ffad';
SubscriptionMap['folk-singer-songwriter'] = '7b46e44d1a';
SubscriptionMap['hip-hop-rap'] = '37ec38fc47';
SubscriptionMap['house'] = '3492e792af';
SubscriptionMap['indie'] = 'db224ade7f';
SubscriptionMap['jazz-blues'] = '4f68927bd9';
SubscriptionMap['latin'] = '22dc473a91';
SubscriptionMap['metal'] = 'bd83f99cb6';
SubscriptionMap['piano'] = 'd8325b5ef7';
SubscriptionMap['pop'] = 'd4ab199294';
SubscriptionMap['rb-soul'] = '6e65d89f39';
SubscriptionMap['reggae'] = '5a788d621e';
SubscriptionMap['reggaeton'] = '49475ff877';
SubscriptionMap['rock'] = '042be8eea1';
SubscriptionMap['soundtrack'] = '426b255a4f';
SubscriptionMap['techno'] = '7ac8bff66a';
SubscriptionMap['trance'] = '4e0693cd82';
SubscriptionMap['trap'] = '02a4d31706';
SubscriptionMap['triphop'] = '08ca89298a';
SubscriptionMap['world'] = 'abf2009ae0';

exports.MailChimpInterestsManager = functions.firestore.document("users/{uid}/pushsubs/{topic}").onWrite((snap: any, context) => {
  return db.collection("users").doc(context.params.uid).get().then(userDoc => {
    if (userDoc.exists) {
      const userData = userDoc.data();
      if (userData.email) {
        const interests = {};
        //const added = [];
        return db.collection("users").doc(context.params.uid).collection("pushsubs").get().then(subCollection => {
          for (const doc of subCollection.docs) {
            const subData = doc.data();
            const topic = doc.id.replace('web-', '');
            const obj = {};
            obj[SubscriptionMap[topic]] = subData.active;
            //if (added.indexOf(SubscriptionMap[topic]) === -1) {
            //added.push(SubscriptionMap[topic]);
            interests[SubscriptionMap[topic]] = obj[SubscriptionMap[topic]];
            //}
          }
          const mailchimp = new Mailchimp(functions.config().mailchimp.api_key);
          const path = "/lists/" + functions.config().mailchimp.list_id + "/members/" + getMailChimpHash(userData.email)
          return mailchimp.put({
            path: path,
            body: {
              interests: interests
            }
          }).then(result => {
            return null;
          }).catch(e => {
            console.error('Failed to patch interests', e);
            return null;
          });
        }).catch(e => {
          console.error('Error getting pushsubs collection', e);
          return null;
        });
      } else {
        return null;
      }
    } else {
      return null;
    }
  }).catch(e => {
    console.error('Error getting user doc', e);
    return null;
  });
});

exports.UserProfileUpdateHandler = functions.firestore
  .document("users/{uid}")
  .onUpdate((snap: any, context) => {
    const userData = snap.after.data();
    if (userData.email && !userData.emailOptOut && userData.lastOptIn !== userData.email) {
      const mailchimp = new Mailchimp(functions.config().mailchimp.api_key);
      const postBody: any = {
        email_address: userData.email,
        status: "subscribed",
        merge_fields: {
          UID: context.params.uid
        }
      };
      if (userData.name) {
        postBody.merge_fields["FULLNAME"] = userData.name;
      }
      if (userData.birthday) {
        postBody.merge_fields["BIRTHDAY"] = userData.birthday;
      }

      if (!userData.emailOptOut) {
        return mailchimp
          .post({
            path: "/lists/" + functions.config().mailchimp.list_id + "/members",
            body: postBody
          })
          .then(function (result) {
            db.collection("users").doc(context.params.uid).update({
              lastOptIn: userData.email
            });
          })
          .catch(function (err) {
            if (err.title !== 'Member Exists') {
              console.error(
                userData.email +
                " failed to be added to the MailChimp list with an error:",
                err
              );
            }
          });
      } else {
        return;
      }
    } else {
      return false;
    }
  });

publicAPI.get("/api/artist/:artist", async (req, res) => {
  //const pathname = parseUrl(req).pathname;
  //const artist = decodeURIComponent(pathname.substring("/api/artist/".length));
  return;
});

publicAPI.get("/api/search/:query", async (req, res) => {
  const pathname = parseUrl(req).pathname;
  const query = decodeURIComponent(pathname.substring("/api/search/".length));
  const algoliaClient = algoliasearch(algolia.id, algolia.apiKey);
  const algoliaIndex = algoliaClient.initIndex(
    functions.config().algolia.index
  );
  const results: any = {
    query: query,
    tracks: []
  };
  algoliaIndex.search(
    {
      query: query,
      hitsPerPage: 50
    },
    (err, content) => {
      if (err) {
        console.error("getSearchResults() error:", err);
        res.send(500);
        return;
      }
      for (const hit of content.hits) {
        const url =
          "https://musicblobs.com/visualizer/" +
          encodeURIComponent(hit.objectID);
        results.tracks.push({
          art: hit.artcors,
          artist: hit.artist,
          title: hit.title,
          src: hit.srccors,
          fileid: hit.fileid,
          url: url,
          shorturl: hit.shorturl,
          genre: hit.genre,
          date: hit.firstSeen.toDate(),
          id: hit.objectID
        });
      }
      res.status(200).json(results);
    }
  );
});

publicAPI.get("/api/genre/:genre", async (req, res) => {
  //const pathname = parseUrl(req).pathname;
  //const genre = decodeURIComponent(pathname.substring("/api/genre/".length));
  return;
});

publicAPI.get("/api/favorites/:user", async (req, res) => {
  const pathname = parseUrl(req).pathname;
  const user = decodeURIComponent(pathname.substring("/api/favorites/".length));
  let uid;
  if (user.length < 21) {
    await db
      .collection("users")
      .where("displayName", "==", user)
      .get()
      .then(userDocs => {
        if (userDocs.docs.length > 0) {
          uid = userDocs.docs[0].id;
        } else {
          res.send(404);
          console.log("404: No UID found for username " + user);
          return;
        }
      });
  } else {
    uid = user;
  }
  //let results = {};
  db.collection("users")
    .doc(uid)
    .collection("favorites")
    .where("favorite", "==", true)
    .orderBy("timeFavorited", "desc")
    .limit(50)
    .get()
    .then(favorites => {
      if (favorites.docs.length > 0) {
        //
      } else {
        //results.
      }
    });
});

publicAPI.post("/api/firebase/topic/subscribe", (req, res) => {
  const token = req.body.token;
  const topic = req.body.topic;
  fcm.subscribeToTopic(token, topic).then((response) => {
    res.status(200).json({ message: "Successfully subscribed to topic." });
  }).catch((error) => {
    console.error('Error subscribing to topic:', error);
    res.status(500).json({
      code: 'failed-to-subscribe-to-topic'
    });
  });
});

publicAPI.post("/api/firebase/topic/unsubscribe", (req, res) => {
  const token = req.body.token;
  const topic = req.body.topic;
  fcm.unsubscribeFromTopic(token, topic).then((response) => {
    res.status(200).json({ message: "Successfully unsubscribed from topic." });
  }).catch((error) => {
    console.error('Error unsubscribing from topic:', error);
    res.status(500).json({
      code: 'failed-to-unsubscribe-from-topic'
    });
  });
});

exports.PublicAPI = functions.https.onRequest(publicAPI);

exports.MusicDataHistory = functions.firestore
  .document('music/{track}')
  .onUpdate((change, context) => {
    const o2 = change.after.data();
    const o1 = change.before.data();
    const doc = new Date().getTime().toString();
    const changes = Object.keys(o2).reduce((diff, key) => {
      if (o1[key] === o2[key]) return diff
      return {
        ...diff,
        [key]: o2[key]
      }
    }, {});
    return db.collection(musicCollection).doc(context.params.track).collection("docHistory").doc(doc).set(changes);
  });

exports.UpdateUserUploadCount = functions.firestore
  .document('users/{uid}/uploads/{track}')
  .onCreate((change, context) => {
    return db.collection("users").doc(context.params.uid).get()
      .then(metaData => {
        if (metaData.exists) {
          db.collection("users").doc(context.params.uid).collection("uploads").where("deleted", "==", false)
            .get()
            .then((collection: any) => {
              db.collection("users").doc(context.params.uid).update({
                songsUploaded: collection.docs.length
              });
            });
        } else {
          console.error('No data exists for users/' + context.params.uid + '. This should not happen.');
        }
      });
  });

exports.AcoustIDRunner = functions.pubsub
  .topic(functions.config().acoustid.topic)
  .onPublish(() => {
    const timeLimit = new Date().getTime() - 2592000000;
    return db.collection("music").orderBy("acoustIdParseTime").where("acoustIdParseTime", "<", timeLimit).limit(10).get().then((acoustUpdateDocs) => {
      if (acoustUpdateDocs.docs.length > 0) {
        for (const updateDoc of acoustUpdateDocs.docs) {
          const data = updateDoc.data();
          if (data.fileid) {
            db.collection("music").doc(updateDoc.id).collection("metadata").doc("acoustid").get().then((acoustDoc) => {
              if (acoustDoc.exists) {
                acoustDoc.ref.delete().then(() => {
                  saveAcoustIDMetadata(updateDoc.id, data.fileid).catch(e => {
                    console.error('Error saving acoustID data for ' + updateDoc.id, e);
                  });
                });
              } else {
                saveAcoustIDMetadata(updateDoc.id, data.fileid).catch(e => {
                  console.error('Error saving acoustID data for ' + updateDoc.id, e);
                });
              }
            }).catch(e => {
              console.error('Error getting acoustid data for ' + updateDoc.id, e);
            });
          } else {
            console.error('Query is matching items without fileid');
          }
        }
      }
    }).catch(e => {
      console.error('Error querying with acoustIdParseTime', e);
    });
  });
function isAlreadyInOriginal(original, mbid, id, type, url) {
  const sample = '/' + type + "-" + mbid + "-" + id + url.substring(url.lastIndexOf('.'));
  if (!original || !original[type] || original[type].indexOf(sample) === -1) {
    return false;
  } else {
    return true;
  }
}
exports.AcoustIDMonitor = functions.firestore
  .document('music/{track}/metadata/acoustid')
  .onWrite(async (change, context) => {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
    const data = change.after.exists ? change.after.data() : null;
    if (!data || data.results.length === 0) {
      return db.collection("music").doc(context.params.track).update({
        acoustIdParseTime: new Date().getTime()
      }).catch(e => {
        console.error('Error updating acoustIdParseTime for case of no data.', e);
      });
    }
    const id = context.params.track;
    const updates: any = {};
    const artPromises = [];
    const downloadLinks = [];
    const musixmatchArtistData: any = {};
    let musixmatchLyricsData;
    let musixmatchTrackData;
    const musicDocData: any = await db.collection("music").doc(context.params.track).get().then((musicDoc) => {
      if (musicDoc.exists) {
        return musicDoc.data();
      } else {
        return null;
      }
    }).catch(e => {
      console.error('Error getting music doc', e);
    });
    if (data.results && data.results.length > 0) {
      const result = data.results[0];
      if (result.id) updates.mbId = result.id;
      if (result.score && result.score > 0.8) updates.mbScore = result.score;
      if (result.recordings && result.recordings.length > 0) {
        const recording = result.recordings[0];
        const musicmatch = require('musicmatch')({ apikey: functions.config().musixmatch.api_key });
        if (recording.artists && recording.artists.length > 0) {
          for (const artist of recording.artists) {
            musicmatch.artist({ artist_mbid: artist.id })
              .then((artistData) => {
                if (artistData.message.header.status_code === 200) {
                  musixmatchArtistData[artist.id] = artistData.message.body.artist;
                }
              }).catch(function (err) {
                console.error('Error getting artist data', err);
              });
          }
          const fanartModule = new (require('fanart.tv'))(functions.config().fanart.key);
          updates.mbArtists = recording.artists;
          console.log(recording.artists);
          for (const artist of recording.artists) {
            console.log('Artist ID', artist);
            const promise = new Promise(resolveArtist => {
              fanartModule.music.artist(artist.id).then(fanArt => {
                if (fanArt.musicbanner && fanArt.musicbanner.length > 0) {
                  for (const banner of fanArt.musicbanner) {
                    if (banner.url) {
                      if (!isAlreadyInOriginal(musicDocData.fanart, artist.id, banner.id, 'banner', banner.url)) {
                        downloadLinks.push({
                          type: 'banner',
                          url: banner.url,
                          mbid: artist.id,
                          id: banner.id
                        });
                      }
                    }
                  }
                }
                if (fanArt.hdmusiclogo && fanArt.hdmusiclogo.length > 0) {
                  for (const logo of fanArt.hdmusiclogo) {
                    if (logo.url) {
                      if (!isAlreadyInOriginal(musicDocData.fanart, artist.id, logo.id, 'hdmusiclogo', logo.url)) {
                        downloadLinks.push({
                          type: 'hdmusiclogo',
                          url: logo.url,
                          mbid: artist.id,
                          id: logo.id
                        });
                      }
                    }
                  }
                }
                if (fanArt.musiclogo && fanArt.musiclogo.length > 0) {
                  for (const logo of fanArt.musiclogo) {
                    if (logo.url) {
                      if (!isAlreadyInOriginal(musicDocData.fanart, artist.id, logo.id, 'musiclogo', logo.url)) {
                        downloadLinks.push({
                          type: 'musiclogo',
                          url: logo.url,
                          mbid: artist.id,
                          id: logo.id
                        });
                      }
                    }
                  }
                }
                if (fanArt.artistthumb && fanArt.artistthumb.length > 0) {
                  for (const thumb of fanArt.artistthumb) {
                    if (thumb.url) {
                      if (!isAlreadyInOriginal(musicDocData.fanart, artist.id, thumb.id, 'artistthumb', thumb.url)) {
                        downloadLinks.push({
                          type: 'artistthumb',
                          url: thumb.url,
                          mbid: artist.id,
                          id: thumb.id
                        });
                      }
                    }
                  }
                }
                if (fanArt.artistbackground && fanArt.artistbackground.length > 0) {
                  for (const artistBackground of fanArt.artistbackground) {
                    if (artistBackground.url) {
                      if (!isAlreadyInOriginal(musicDocData.fanart, artist.id, artistBackground.id, 'artistbackground', artistBackground.url)) {
                        downloadLinks.push({
                          type: 'artistbackground',
                          url: artistBackground.url,
                          mbid: artist.id,
                          id: artistBackground.id
                        });
                      }
                    }
                  }
                }
                resolveArtist();
              }).catch(e => {
                if (e.statusCode !== 404) {
                  console.error('Error with fanArtModule', e);
                }
                resolveArtist();
              });
            });
            artPromises.push(promise);
          }
        }
        if (recording.title) updates.mbTitle = recording.title;
        if (recording.id) {
          updates.mbRecordingId = recording.id;
          musicmatch.trackLyrics({ track_mbid: recording.id })
            .then(function (lyricsData) {
              if (lyricsData.message.header.status_code === 200) {
                musixmatchLyricsData = lyricsData.message.body.lyrics;
              }
            }).catch(function (err) {
              console.error('Error acquiring lyrics data', err);
            });
          musicmatch.track({ track_mbid: recording.id })
            .then(function (trackData) {
              if (trackData.message.header.status_code === 200) {
                musixmatchTrackData = trackData.message.body.track;
              }
            }).catch(function (err) {
              console.error('Error acquiring track data', err);
            });
        }
        if (recording.releasegroups && recording.releasegroups.length > 0) {
          const releasegroup = recording.releasegroups[0];
          if (releasegroup.secondarytypes) updates.mbReleaseGroupSecondaryTypes = releasegroup.secondarytypes;
          if (releasegroup.type) updates.mbReleaseGroupType = releasegroup.title;
          if (releasegroup.id) updates.mbReleaseGroupID = releasegroup.id;
          if (releasegroup.artists) updates.mbReleaseGroupArtists = releasegroup.artists;
          if (releasegroup.title) updates.mbReleaseGroupTitle = releasegroup.title;
          if (releasegroup.releases && releasegroup.releases.length > 0) {
            const release = releasegroup.releases[0];
            if (release.date) updates.mbReleaseDate = release.date;
            if (release.country) updates.mbReleaseCountry = release.country;
            if (release.id) updates.mbReleaseId = release.id;
          }
        }
      }
    }
    await Promise.all(artPromises).catch(e => {
      console.error('Error with artPromises', e);
    });
    const downloadPromises = [];
    const files = [];
    for (const link of downloadLinks) {
      const download = await request.get(link.url, { stream: true });
      const downloadPromise = new Promise(resolvee => {
        const file = getAbsolutePath(link.type + "-" + link.mbid + "-" + link.id + link.url.substring(link.url.lastIndexOf('.')));
        return download
          .pipe(fs.createWriteStream(file))
          .on("finish", () => {
            files.push({ location: file, type: link.type });
            resolvee();
          })
      });
      downloadPromises.push(downloadPromise);
    }
    await Promise.all(downloadPromises).catch(e => {
      console.error('Error with downloadPromises', e);
    });
    await sleep(delays.default);
    const uploadPromises = [];
    let fanart: any = {};
    if (musicDocData.fanart) {
      fanart = musicDocData.fanart;
    }
    for (const file of files) {
      const uploadPromise = new Promise(resolveee => {
        storage.bucket("fanart.musicblobs.com").upload(file.location, {
          gzip: true,
          resumable: false,
          public: false,
          metadata: {
            cacheControl:
              "public, max-age=31536000",
            contentType: "image/jpeg"
          }
        }).then(() => {
          if (!fanart[file.type]) {
            fanart[file.type] = [];
          }
          fanart[file.type].push(file.location.substring(file.location.lastIndexOf('/')));
          resolveee();
        }).catch(e => {
          console.error('Error uploading to the fanart bucket', e);
          resolveee();
        });
      });
      uploadPromises.push(uploadPromise);
    }
    await Promise.all(uploadPromises).catch(e => {
      console.error('Error with uploadPromises', e);
    });
    if (Object.keys(fanart).length > 0) {
      updates.fanart = fanart;
    }
    const finalPromises = [];
    updates.acoustIdParseTime = new Date().getTime();
    finalPromises.push(db.collection("music").doc(id).update(updates).catch(e => {
      console.error('Error applying AcoustID updates', e);
    }));
    if (Object.keys(musixmatchArtistData).length > 0) {
      finalPromises.push(db.collection("music").doc(id).collection("metadata").doc("musixmatchArtists").set(musixmatchArtistData).catch(e => {
        console.error('Error adding musixmatchArtist data');
      }));
    }
    if (musixmatchTrackData) {
      finalPromises.push(db.collection("music").doc(id).collection("metadata").doc("musixmatchTrack").set(musixmatchTrackData).catch(e => {
        console.error('Error adding musixmatchTrackData', e);
      }));
    }
    if (musixmatchLyricsData) {
      finalPromises.push(db.collection("music").doc(id).collection("metadata").doc("musixmatchLyrics").set(musixmatchLyricsData).catch(e => {
        console.error('Error adding musixmatchLyricsData', e);
      }));
    }
    return Promise.all(finalPromises).catch(e => {
      console.error('finalPromises Promise.all failed.', e);
    });
  });
exports.MusixMatchArtistMonitor = functions.firestore
  .document('music/{track}/metadata/musixmatchArtists')
  .onWrite(async (change, context) => {
    const data = change.after.exists ? change.after.data() : null;
    if (!data) {
      return;
    }
    const updates: any = {};
    updates.artistMeta = {};
    for (const key of Object.keys(data)) {
      const artistData = data[key];
      updates.artistMeta[key] = {};
      if (artistData.artist_country) updates.artistMeta[key].artistCountry = artistData.artist_country;
      if (artistData.artist_name_translation_list && artistData.artist_name_translation_list.length > 0) {
        const artistTranslations = [];
        for (const translation of artistData.artist_name_translation_list) {
          if (translation.artist_name_translation && translation.artist_name_translation.language && translation.artist_name_translation.translation) {
            artistTranslations.push({
              language: translation.artist_name_translation.language,
              translation: translation.artist_name_translation.translation
            });
          }
        }
        if (artistTranslations.length > 0) {
          updates.artistMeta[key].translations = artistTranslations;
        }
      }
      if (artistData.artist_twitter_url) updates.artistMeta[key].twitter = artistData.artist_twitter_url;
      if (artistData.artist_share_url) updates.artistMeta[key].musixmatch = artistData.artist_share_url;
      const primaryGenres = [];
      if (artistData.primary_genres && artistData.primary_genres.music_genre_list && artistData.primary_genres.music_genre_list.length > 0) {
        for (const genre of artistData.primary_genres.music_genre_list) {
          primaryGenres.push(genre.music_genre.music_genre_name);
        }
        if (primaryGenres.length > 0) {
          updates.artistMeta[key].primaryGenres = primaryGenres;
        }
      }
      const secondaryGenres = [];
      if (artistData.secondary_genres && artistData.secondary_genres.music_genre_list && artistData.secondary_genres.music_genre_list.length > 0) {
        for (const genre of artistData.secondary_genres.music_genre_list) {
          secondaryGenres.push(genre.music_genre.music_genre_name);
        }
        if (secondaryGenres.length > 0) {
          updates.artistMeta[key].secondaryGenres = secondaryGenres;
        }
      }
      if (artistData.artist_rating) updates.artistMeta[key].rating = artistData.artist_rating;
    }
    if (Object.keys(updates).length) {
      db.collection("music").doc(context.params.track).update(updates).catch(e => {
        console.error('Error adding musixmatch artist data', e);
      });
    }
  });

exports.MusixMatchTrackDataMonitor = functions.firestore
  .document('music/{track}/metadata/musixmatchTrack')
  .onWrite(async (change, context) => {
    const data = change.after.exists ? change.after.data() : null;
    if (!data) {
      return;
    }
    const updates: any = {};
    if (data.explicit) updates.explicit = data.explicit;
    if (data.album_name) updates.primaryAlbum = data.album_name;
    if (data.first_release_date) updates.primaryRelease = data.first_release_date;
    if (data.artist_name) updates.primaryArtist = data.artist_name;
    if (data.instrumental || data.instrumental === 0) updates.instrumental = data.instrumental;
    if (data.track_share_url) updates.lyricsUrl = data.track_share_url;
    if (data.track_rating) updates.mmTrackRating = data.track_rating;
    if (data.track_name) updates.primaryTitle = data.track_name;
    if (data.track_soundcloud_id) updates.mmSoundCloud = data.track_soundcloud_id;
    if (data.track_spotify_id) updates.mmSpotify = data.track_spotify_id;
    if (data.track_xboxmusic_id) updates.mmXbox = data.track_xboxmusic_id;
    if (data.num_favorites) updates.mmFavorites = data.num_favorites;
    const primaryGenres = [];
    if (data.primary_genres && data.primary_genres.music_genre_list && data.primary_genres.music_genre_list.length > 0) {
      for (const genre of data.primary_genres.music_genre_list) {
        primaryGenres.push(genre.music_genre.music_genre_name);
      }
      if (primaryGenres.length > 0) {
        updates.primaryGenres = primaryGenres;
      }
    }
    const secondaryGenres = [];
    if (data.secondary_genres && data.secondary_genres.music_genre_list && data.secondary_genres.music_genre_list.length > 0) {
      for (const genre of data.secondary_genres.music_genre_list) {
        secondaryGenres.push(genre.music_genre.music_genre_name);
      }
      if (secondaryGenres.length > 0) {
        updates.secondaryGenres = secondaryGenres;
      }
    }
    if (Object.keys(updates).length) {
      db.collection("music").doc(context.params.track).update(updates).catch(e => {
        console.error('Error processing musixmatch track data', e);
      });
    }
  });

exports.MusixMatchLyricsMonitor = functions.firestore
  .document('music/{track}/metadata/musixmatchTrack')
  .onWrite(async (change, context) => {
    const data = change.after.exists ? change.after.data() : null;
    if (!data) {
      return;
    }
    const updates: any = {};
    if (data.backlink_url) updates.lyricsUrl = data.backlink_url;
    if (data.lyrics_body) updates.lyrics = data.lyrics_body.replace('******* This Lyrics is NOT for Commercial use *******', '');
    if (data.lyircs_language_description) updates.lyricsLanguage = data.lyrics_language_description;
    if (Object.keys(updates).length > 0) {
      db.collection("music").doc(context.params.track).update(updates).catch(e => {
        console.error('Lyrics monitor error', e);
      });
    }
  });

async function saveAcoustIDMetadata(docid, fileid) {
  await new Promise(resolveAcoustID => {
    regularRequest({
      url: 'https://acoustid.megabyte.space',
      method: 'POST',
      json: { fileid: fileid }
    }, function (error, response, body) {
      if (error) {
        console.error('Error acquiring data for File ID ' + fileid, error);
        resolveAcoustID();
      } else {
        if (response.statusCode === 200) {
          db.collection("music").doc(docid).collection("metadata").doc("acoustid").set(body).then(() => {
            resolveAcoustID();
          }).catch(e => {
            console.error('Error updating AcoustID metadata doc', e);
          });

        } else {
          resolveAcoustID();
        }
      }
    });
  });
}
