"use strict";


declare let $: any;
declare let window: any;
declare let document: any;
declare let console: any;
declare let exports: any;
declare let Buffer: any;

import * as puppeteer from "puppeteer";
import * as _ from "lodash";
import * as nodeID3 from "node-id3";
import * as firebase from "firebase-admin";
import * as request from "bhttp";
import * as fs from "fs";
import * as cheerio from "cheerio";
import * as sanitize from "sanitize-filename";
import * as pathExtension from "path";
import * as sharp from "sharp";
import * as regularRequest from "request";
import * as BluebirdPromise from "bluebird";
import * as firebaseEncode from "firebase-encode";
import * as algoliasearch from "algoliasearch";
const BitlyClient = require("bitly");
const serviceAccount = require("./serviceAccountKey.json");
const app = firebase.initializeApp({
  credential: firebase.credential.cert(serviceAccount),
  databaseURL: "https://music-blobs.firebaseio.com"
});
const MP3Cutter = require('mp3-cutter');
const acrcloud = require('acrcloud');
const db = firebase.firestore();
const storage = app.storage();
const tempDir = `/tmp/`;
const musicDir = `/tmp/`;
const musicCollection = "music";
const channelCollection = "channel";
const blobber = {
  soundcloud: {
    normalizer: 0.07272,
    power: 1.67
  },
  hypem: {
    normalizer: 0.3359,
    power: 1.67
  }
};
//const logins = JSON.parse("%5B%7B%22username%22:%22weirdpolice%22,%22password%22:%22L3tm31n8%22%7D%5D");
const pageLoadConfig = {
  waitUntil: "networkidle2",
  timeout: parseInt("120000")
};
const algolia = {
  id: "4GP5AB474Q",
  apiKey: "121247f337f3a84ab027ab2d2b67505e",
  searchKey: "1af6699bf32ece674f397faefd1ace85",
  index: "musicblobs"
};
const puppeteerConfig = {
  browserWSEndpoint: "wss://browserless.megabyte.space:443",
  headless: false
};
const delays = {
  click: 500,
  default: 4000,
  track: 1400
};
const acrConfig = {
  accessPoint: "identify-us-west-2.acrcloud.com",
  key: "6e394d31e6700d779de2ad83283b4b89",
  secret: "NobxMxdKicaSQXcq7UQRnMwObNnYUe1RFgfcnt0U"
};
const clickConfig = {
  delay: delays.click
};
function getAbsolutePath(path) {
  return `${musicDir}${path}`;
}
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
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
    console.log('Rank', rank);
    const hasPlayButton = await page.evaluate(i => {
      return $("#track-list > div:nth-of-type(" + i + ") a.play").length === 1;
    }, rank);
    await sleep(delays.track);
    if (hasPlayButton) {
      console.log("Track has play button.");
      await page.click(
        "#track-list > div:nth-of-type(" + rank + ") a.play",
        clickConfig
      );
      await sleep(delays.default);
      const mp3 = await page.evaluate(() => {
        return window.downloadLink;
      });
      console.log('Extracted download link');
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
      console.log(
        "Failed to get downloadLinks for song with rank of " + rank + "."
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

function generateShortLink(url) {
  return new Promise(resolve => {
    const bitly = new BitlyClient("d840f79505aba173038e3a91f70e3a15dbc6b7a4");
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
async function saveAcoustIDMetadata(docid, fileid) {
  await new Promise(resolveAcoustID => {
    regularRequest({
      url: 'https://acoustid.megabyte.space',
      method: 'POST',
      json: { fileid: fileid }
    }, function (error, response, body) {
      if (error) {
        console.log('Error acquiring data', error);
        resolveAcoustID();
      } else {
        if (response.statusCode === 200) {
          console.log('acoustid.megabyte.space body', body);
          db.collection("music").doc(docid).collection("metadata").doc("acoustid").set(body).catch(e => {
            console.error('Error updating AcoustID metadata doc', e);
          });
          resolveAcoustID();
        } else {
          resolveAcoustID();
        }
      }
    });
  });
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
    console.log('Sanitized title set', this.sanitizedTitle);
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
      console.log("uploadFile() return value: ", results[0]);
      return results[0];
    } catch (e) {
      console.log("Failed to getMetadata(): ", e);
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
      console.log("uploadFile() return value: ", results[0]);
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
      console.log("uploadImageFile() return value: ", results[0]);
      return results[0];
    } catch (e) {
      console.log("Failed to getMetadata(): ", e);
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
      console.log("uploadImageFile() return value: ", results[0]);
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
        console.log(
          "Response from API that gives the download link:",
          downloadLinkAPI
        );
        response = await request.get(downloadLinkAPI);
        downloadLink = response.body.http_mp3_128_url;
        console.log("Extracted download link:", downloadLink);
        if (response.body.error) {
          console.log("Response body errors:", response.body.errors);
          console.log(response.body.errors[0].error_message);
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
        console.log("Download link: ", downloadLink);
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
      console.log(
        "Downloading music for track ID " + this.sanitizedTitle + "."
      );
      response = await this.downloadMusic(downloadLink);
      await new Promise(resolve => {
        return response
          .pipe(fs.createWriteStream(this.file.mp3))
          .on("finish", resolve);
      });
      console.log("Adding meta tags.");
      await sleep(delays.default);
      await this.addMetaTags();
      console.log("Uploading files.");
      let shortLinkUrl = this.sanitizedTitle;
      shortLinkUrl = encodeURIComponent(shortLinkUrl);
      shortLinkUrl = "https://musicblobs.com/visualizer/" + shortLinkUrl;
      const promises = [
        this.uploadImageFile(this.filename.jpg),
        this.uploadFile(this.filename.mp3),
        generateShortLink(shortLinkUrl),
        getACRCloudData(this.file.mp3)
      ];
      response = await Promise.all(promises);
      console.log('uploadTrack() promises complete');
      await sleep(delays.default);
      fs.unlinkSync(this.file.jpg);
      fs.unlinkSync(this.file.mp3);
      console.log('uploadTrack() unlinking complete');
      console.log(
        "uploadImageFile() response for " + this.filename.jpg + ": ",
        response[0]
      );
      console.log(
        "uploadFile() response for " + this.filename.mp3 + ": ",
        response[1]
      );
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
      console.log("Soundtrack variable: ", JSON.stringify(soundtrack));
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
          db.collection("music").doc(this.sanitizedTitle).update(updates).then(() => {
            console.log('Added ACR data to track ID ' + this.sanitizedTitle);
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
      const index = algoliaClient.initIndex("musicblobs");
      await index.saveObject(soundtrack);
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

async function openHypeMHome(page) {
  try {
    // If page is ad screen, try reloading up to three times
    for (let i = 0; i < parseInt("3"); i++) {
      await page.goto("https://hypem.com/popular", pageLoadConfig);
      const numberOfTracks = await page.evaluate(() => {
        return $("#track-list > .section-track").length;
      });
      if (numberOfTracks === 20) break;
    }
    await page.evaluate(() => {
      $("#track-list > .ad-wrapper").remove();
    });
  } catch (e) {
    console.error("openHypeMHome() failed: ", e);
  }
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
async function loginToHypeM(page) {
  try {
    const loggedIn = await page.evaluate(() => {
      return Promise.resolve($(".logged-out.log-in").length !== 1);
    });
    if (!loggedIn) {
      await page.click(".logged-out.log-in");
      await sleep(delays.default);
      await page.evaluate(i => {
        $("#user_screen_name").val('weirdpolice');
        $("#user_password").val('eTzDh7i2sshSqUOKvVM1iXG0fZ');
      }, 'hey');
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
      "https://hypem.com/playlist/popular/json/json/1/data.js",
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
async function updateOrUploadTracks(tracks, service) {
  console.log(tracks);
  try {
    return BluebirdPromise.resolve(tracks).mapSeries(
      async (track: Track) => {
        const trackId = `${track.sanitizedTitle}`;
        console.log(trackId);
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
async function mainScript() {
  try {
    const apiUrls = await getApiURLs("HypeM");
    console.log('got api urls');
    //const browser = await puppeteer.connect(puppeteerConfig);
    const browser = await puppeteer.launch({headless: false});
    console.log("Connected to browserless instance.");
    const page = await browser.newPage();
    console.log('made new page');
    Track.page = page;
    console.log('set to track');
    await page.goto("https://hypem.com/popular", pageLoadConfig);
    console.log('went to popular page');
    await sleep(delays.default);
    console.log('slept');
    await loginToHypeM(page);
    console.log('logged in');
    await page.click("#track-list > div a.play", clickConfig);
    console.log('clicked');
    await sleep(delays.default);
    console.log('evaluating');
    let tracks = await page.evaluate(() => {
      const playlist = window.playList["tracks"];
      for (let i = 0; i < playlist.length; i++) {
        playlist[i].rank = i + 1;
      }
      return playlist;
    });
    console.log("Scraping data from HypeM API.");
    tracks = await mergeHypeMAPIData(tracks, page);
    console.log('merged');
    tracks = await processHypeMURLs(apiUrls, tracks);
    console.log("updateOrUploadTracks() called.");
    await updateOrUploadTracks(_.flatten(tracks), "HypeM");
    console.log('updated');
    await sleep(delays.default);
    await browser.close();
  } catch (e) {
    console.log('Error with main script', e);
  }
}

mainScript();
