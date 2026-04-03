"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : new P(function (resolve) { resolve(result.value); }).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (_) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
exports.__esModule = true;
var puppeteer = require("puppeteer");
var _ = require("lodash");
var nodeID3 = require("node-id3");
var firebase = require("firebase-admin");
var request = require("bhttp");
var fs = require("fs");
var sanitize = require("sanitize-filename");
var regularRequest = require("request");
var BluebirdPromise = require("bluebird");
var firebaseEncode = require("firebase-encode");
var algoliasearch = require("algoliasearch");
var BitlyClient = require("bitly");
var serviceAccount = require("./serviceAccountKey.json");
var app = firebase.initializeApp({
    credential: firebase.credential.cert(serviceAccount),
    databaseURL: "https://music-blobs.firebaseio.com"
});
var MP3Cutter = require('mp3-cutter');
var acrcloud = require('acrcloud');
var db = firebase.firestore();
var storage = app.storage();
var tempDir = "/tmp/";
var musicDir = "/tmp/";
var musicCollection = "music";
var channelCollection = "channel";
var blobber = {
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
var pageLoadConfig = {
    waitUntil: "networkidle2",
    timeout: parseInt("120000")
};
var algolia = {
    id: "4GP5AB474Q",
    apiKey: "121247f337f3a84ab027ab2d2b67505e",
    searchKey: "1af6699bf32ece674f397faefd1ace85",
    index: "musicblobs"
};
var puppeteerConfig = {
    browserWSEndpoint: "wss://browserless.megabyte.space:443",
    headless: false
};
var delays = {
    click: 500,
    "default": 4000,
    track: 1400
};
var acrConfig = {
    accessPoint: "identify-us-west-2.acrcloud.com",
    key: "6e394d31e6700d779de2ad83283b4b89",
    secret: "NobxMxdKicaSQXcq7UQRnMwObNnYUe1RFgfcnt0U"
};
var clickConfig = {
    delay: delays.click
};
function getAbsolutePath(path) {
    return "" + musicDir + path;
}
function sleep(ms) {
    return new Promise(function (resolve) { return setTimeout(resolve, ms); });
}
function getACRCloudData(file) {
    var _this = this;
    return new Promise(function (resolve) { return __awaiter(_this, void 0, void 0, function () {
        var acr, targetFile, sample;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    acr = new acrcloud({
                        host: acrConfig.accessPoint,
                        access_key: acrConfig.key,
                        access_secret: acrConfig.secret
                    });
                    targetFile = '/tmp/acr-' + new Date().getTime() + '.mp3';
                    MP3Cutter.cut({
                        src: file,
                        target: targetFile,
                        start: 10,
                        end: 30
                    });
                    return [4 /*yield*/, sleep(delays["default"])];
                case 1:
                    _a.sent();
                    sample = fs.readFileSync(targetFile);
                    return [4 /*yield*/, sleep(delays["default"])];
                case 2:
                    _a.sent();
                    acr.identify(sample).then(function (response) {
                        if (response.status.code === 0) {
                            resolve(response.metadata);
                        }
                        else {
                            resolve("");
                        }
                    });
                    return [2 /*return*/];
            }
        });
    }); });
}
function queueSongOfDayCandidate(id, bitlyLink, musicblobScore, hoursOnChart) {
    return new Promise(function (resolve) {
        db.collection("robot").doc("facebook").collection("page-posts").doc(id).set({
            message: "Top Ranking New Song (of the Day) " + bitlyLink,
            processed: false,
            processedTwo: false,
            processedThree: false,
            processedFour: false,
            shortlink: bitlyLink,
            musicblob: musicblobScore,
            hours: hoursOnChart
        }).then(function () {
            resolve();
        });
    });
}
function getDownloadLinks(rank, page) {
    return __awaiter(this, void 0, void 0, function () {
        var hasPlayButton, mp3, art, e_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 14, , 15]);
                    return [4 /*yield*/, openHypeMHome(page)];
                case 1:
                    _a.sent();
                    return [4 /*yield*/, page.evaluate(function () {
                            $(document).ajaxComplete(function (e, xhr, settings) {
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
                        })];
                case 2:
                    _a.sent();
                    console.log('Rank', rank);
                    return [4 /*yield*/, page.evaluate(function (i) {
                            return $("#track-list > div:nth-of-type(" + i + ") a.play").length === 1;
                        }, rank)];
                case 3:
                    hasPlayButton = _a.sent();
                    return [4 /*yield*/, sleep(delays.track)];
                case 4:
                    _a.sent();
                    if (!hasPlayButton) return [3 /*break*/, 12];
                    console.log("Track has play button.");
                    return [4 /*yield*/, page.click("#track-list > div:nth-of-type(" + rank + ") a.play", clickConfig)];
                case 5:
                    _a.sent();
                    return [4 /*yield*/, sleep(delays["default"])];
                case 6:
                    _a.sent();
                    return [4 /*yield*/, page.evaluate(function () {
                            return window.downloadLink;
                        })];
                case 7:
                    mp3 = _a.sent();
                    console.log('Extracted download link');
                    return [4 /*yield*/, page.click("#track-list > div:nth-of-type(" + rank + ") .track .base-title", clickConfig)];
                case 8:
                    _a.sent();
                    return [4 /*yield*/, sleep(delays["default"])];
                case 9:
                    _a.sent();
                    return [4 /*yield*/, page.evaluate(function () {
                            return $(".section-player .thumb").css("background-image");
                        })];
                case 10:
                    art = _a.sent();
                    art = art.slice(0, -2);
                    art = art.slice(5, art.length);
                    return [4 /*yield*/, sleep(delays["default"])];
                case 11:
                    _a.sent();
                    return [2 /*return*/, {
                            mp3: mp3,
                            art: art
                        }];
                case 12:
                    console.log("Failed to get downloadLinks for song with rank of " + rank + ".");
                    return [2 /*return*/, {
                            mp3: "NO_PLAY_BUTTON",
                            art: "NO_PLAY_BUTTON"
                        }];
                case 13: return [3 /*break*/, 15];
                case 14:
                    e_1 = _a.sent();
                    console.error("getDownloadLinks() failed: ", e_1);
                    return [2 /*return*/, {
                            mp3: "UNAVAILABLE",
                            art: "UNAVAILABLE"
                        }];
                case 15: return [2 /*return*/];
            }
        });
    });
}
function generateShortLink(url) {
    return new Promise(function (resolve) {
        var bitly = new BitlyClient("d840f79505aba173038e3a91f70e3a15dbc6b7a4");
        bitly
            .shorten(url)
            .then(function (result) {
            resolve(result.data.url);
        })["catch"](function (error) {
            console.error("Error generating short link:", error);
            resolve(false);
        });
    });
}
function saveAcoustIDMetadata(docid, fileid) {
    return __awaiter(this, void 0, void 0, function () {
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, new Promise(function (resolveAcoustID) {
                        regularRequest({
                            url: 'https://acoustid.megabyte.space',
                            method: 'POST',
                            json: { fileid: fileid }
                        }, function (error, response, body) {
                            if (error) {
                                console.log('Error acquiring data', error);
                                resolveAcoustID();
                            }
                            else {
                                if (response.statusCode === 200) {
                                    console.log('acoustid.megabyte.space body', body);
                                    db.collection("music").doc(docid).collection("metadata").doc("acoustid").set(body)["catch"](function (e) {
                                        console.error('Error updating AcoustID metadata doc', e);
                                    });
                                    resolveAcoustID();
                                }
                                else {
                                    resolveAcoustID();
                                }
                            }
                        });
                    })];
                case 1:
                    _a.sent();
                    return [2 /*return*/];
            }
        });
    });
}
var Track = /** @class */ (function () {
    function Track(track, channel) {
        this.track = track;
        this.channel = channel;
        this.album = "";
        this.artist = "";
        this.chart = "";
        this.genre = "";
        this.postUrl = "";
        this.sanitizedTitle = "";
        this.service = "";
        this.title = "";
        this.service = this.channel.service;
        this.chart = this.channel.chart;
        this.multiplier = this.channel.multiplier;
        this.rank = this.track.rank;
        this.title = this.track.title;
        this.threshold = this.channel.threshold;
        if (this.channel.service === "SoundCloud") {
            this.duration = parseInt((this.track.full_duration / 1000).toString(), 10);
            if (this.track.publisher_metadata &&
                !_.isEmpty(this.track.publisher_metadata.artist)) {
                this.artist = this.track.publisher_metadata.artist;
            }
            var metadata = this.track.publisher_metadata || {};
            this.album =
                metadata.album_title === undefined ? "" : metadata.album_title;
            this.genre = this.track.genre || this.channel.channelGenre;
            this.postUrl = track.permalink_url;
            this.musicblob = parseInt((Math.pow((51 - this.rank), blobber.soundcloud.power) *
                blobber.soundcloud.normalizer *
                this.multiplier).toString(), 10);
        }
        else if (this.channel.service === "HypeM") {
            this.duration = this.track.time;
            this.artist = this.track.artist;
            this.postUrl = track.posturl;
            this.genre = this.channel.channelGenre;
            this.musicblob = parseInt((Math.pow((21 - this.rank), blobber.hypem.power) *
                blobber.hypem.normalizer *
                this.multiplier).toString(), 10);
        }
        this.sanitizedTitle =
            this.artist === ""
                ? firebaseEncode.encode("" + this.title)
                : firebaseEncode.encode(this.title + "-" + this.artist);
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
    Track.prototype.addMetaTags = function () {
        return __awaiter(this, void 0, void 0, function () {
            var response_1, e_2;
            var _this = this;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 4, , 5]);
                        return [4 /*yield*/, request.get(this.getArtworkUrl(), {
                                stream: true
                            })];
                    case 1:
                        response_1 = _a.sent();
                        return [4 /*yield*/, new Promise(function (resolve) {
                                return response_1
                                    .pipe(fs.createWriteStream(_this.file.jpg))
                                    .on("finish", resolve);
                            })];
                    case 2:
                        _a.sent();
                        return [4 /*yield*/, sleep(delays["default"])];
                    case 3:
                        _a.sent();
                        nodeID3.write({
                            album: this.album,
                            artist: this.artist,
                            genre: this.genre,
                            image: this.file.jpg,
                            title: this.title
                        }, this.file.mp3);
                        return [2 /*return*/, nodeID3.read(this.file.mp3)];
                    case 4:
                        e_2 = _a.sent();
                        console.error("addMetaTags() failed for track ID " + this.sanitizedTitle + ": ", e_2, "Track info: " + this.track);
                        return [3 /*break*/, 5];
                    case 5: return [2 /*return*/];
                }
            });
        });
    };
    Track.prototype.downloadMusic = function (trackUrl) {
        return request.get(trackUrl, { stream: true });
    };
    Track.prototype.getArtworkUrl = function () {
        if (this.channel.service === "SoundCloud") {
            var artworkUrl = this.track.artwork_url || this.track.user.avatar_url;
            return artworkUrl.replace("-large.", "-t500x500.");
        }
        else if (this.channel.service === "HypeM") {
            return this.track.art_url;
        }
    };
    Track.prototype.uploadFile = function (filePath) {
        return __awaiter(this, void 0, void 0, function () {
            var results, e_3, results, e_4;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, storage
                                .bucket("audio.musicblobs.com")
                                .file(filePath)
                                .getMetadata()];
                    case 1:
                        results = _a.sent();
                        console.log("uploadFile() return value: ", results[0]);
                        return [2 /*return*/, results[0]];
                    case 2:
                        e_3 = _a.sent();
                        console.log("Failed to getMetadata(): ", e_3);
                        return [3 /*break*/, 3];
                    case 3:
                        _a.trys.push([3, 7, , 8]);
                        return [4 /*yield*/, storage
                                .bucket("audio.musicblobs.com")
                                .upload(getAbsolutePath(filePath), {
                                resumable: false,
                                gzip: false,
                                public: false,
                                metadata: {
                                    cacheControl: "public, max-age=31536000",
                                    contentType: "audio/mpeg"
                                }
                            })];
                    case 4:
                        _a.sent();
                        return [4 /*yield*/, sleep(delays["default"])];
                    case 5:
                        _a.sent();
                        return [4 /*yield*/, storage
                                .bucket("audio.musicblobs.com")
                                .file(filePath)
                                .getMetadata()];
                    case 6:
                        results = _a.sent();
                        console.log("uploadFile() return value: ", results[0]);
                        return [2 /*return*/, results[0]];
                    case 7:
                        e_4 = _a.sent();
                        console.error("Failed to upload " + filePath + ": ", e_4);
                        return [2 /*return*/, false];
                    case 8: return [2 /*return*/];
                }
            });
        });
    };
    Track.prototype.uploadImageFile = function (filePath) {
        return __awaiter(this, void 0, void 0, function () {
            var results, e_5, results, e_6;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, storage
                                .bucket("music-blobs-original-images")
                                .file(filePath)
                                .getMetadata()];
                    case 1:
                        results = _a.sent();
                        console.log("uploadImageFile() return value: ", results[0]);
                        return [2 /*return*/, results[0]];
                    case 2:
                        e_5 = _a.sent();
                        console.log("Failed to getMetadata(): ", e_5);
                        return [3 /*break*/, 3];
                    case 3:
                        _a.trys.push([3, 7, , 8]);
                        return [4 /*yield*/, storage
                                .bucket("music-blobs-original-images")
                                .upload(getAbsolutePath(filePath), {
                                gzip: true,
                                resumable: false,
                                public: false,
                                metadata: {
                                    cacheControl: "public, max-age=31536000"
                                }
                            })];
                    case 4:
                        _a.sent();
                        return [4 /*yield*/, sleep(delays["default"])];
                    case 5:
                        _a.sent();
                        return [4 /*yield*/, storage
                                .bucket("music-blobs-original-images")
                                .file(filePath)
                                .getMetadata()];
                    case 6:
                        results = _a.sent();
                        console.log("uploadImageFile() return value: ", results[0]);
                        return [2 /*return*/, results[0]];
                    case 7:
                        e_6 = _a.sent();
                        console.error("Failed to upload " + filePath + ": ", e_6);
                        return [2 /*return*/, false];
                    case 8: return [2 /*return*/];
                }
            });
        });
    };
    Track.prototype.updateBlob = function (musicDoc) {
        return __awaiter(this, void 0, void 0, function () {
            var soundtrack, musicData, set, postURLs, e_7;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 6, , 7]);
                        soundtrack = {};
                        if (!musicDoc.exists) return [3 /*break*/, 2];
                        musicData = musicDoc.data();
                        set = new Set(musicData.postURL);
                        set.add(this.postUrl);
                        postURLs = Array.from(set);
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
                        return [4 /*yield*/, Promise.all([
                                db
                                    .collection(musicCollection)
                                    .doc(this.sanitizedTitle)
                                    .update(soundtrack),
                                db
                                    .collection(musicCollection)
                                    .doc(this.sanitizedTitle)
                                    .collection("rankHistory")
                                    .doc("" + +new Date())
                                    .set({
                                    rank: this.rank,
                                    chart: this.chart
                                })
                            ])];
                    case 1:
                        _a.sent();
                        return [3 /*break*/, 5];
                    case 2:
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
                        return [4 /*yield*/, db
                                .collection(musicCollection)
                                .doc(this.sanitizedTitle)
                                .set(soundtrack)];
                    case 3:
                        _a.sent();
                        return [4 /*yield*/, db
                                .collection(musicCollection)
                                .doc(this.sanitizedTitle)
                                .collection("rankHistory")
                                .doc("" + +new Date())
                                .set({
                                rank: this.rank,
                                chart: this.chart
                            })];
                    case 4:
                        _a.sent();
                        _a.label = 5;
                    case 5: 
                    //soundtrack.objectID = this.sanitizedTitle;
                    //const index = algoliaClient.initIndex(functions.config().algolia.index);
                    //await index.partialUpdateObject(soundtrack);
                    return [2 /*return*/, soundtrack];
                    case 6:
                        e_7 = _a.sent();
                        console.error("updateBlob() failed with track ID " + this.sanitizedTitle + ": ", e_7);
                        console.error("Track info: ", JSON.stringify(this.track));
                        return [3 /*break*/, 7];
                    case 7: return [2 /*return*/];
                }
            });
        });
    };
    Track.prototype.uploadTrack = function (musicData) {
        return __awaiter(this, void 0, void 0, function () {
            var response_2, downloadLink, downloadLinkAPI, downloadLinks, shortLinkUrl, promises, set, artCors, srcCors, fileid, nativeLink, soundtrack, databasePromises, algoliaClient, index, e_8;
            var _this = this;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 18, , 19]);
                        downloadLink = void 0;
                        return [4 /*yield*/, sleep(delays["default"])];
                    case 1:
                        _a.sent();
                        if (!(this.channel.service === "SoundCloud")) return [3 /*break*/, 5];
                        downloadLinkAPI = "https://api.soundcloud.com/i1/tracks/" + this.track.id + "/streams?client_id=" + Track.clientId;
                        console.log("Response from API that gives the download link:", downloadLinkAPI);
                        return [4 /*yield*/, request.get(downloadLinkAPI)];
                    case 2:
                        response_2 = _a.sent();
                        downloadLink = response_2.body.http_mp3_128_url;
                        console.log("Extracted download link:", downloadLink);
                        if (response_2.body.error) {
                            console.log("Response body errors:", response_2.body.errors);
                            console.log(response_2.body.errors[0].error_message);
                        }
                        if (!(response_2.body.errors &&
                            response_2.body.errors[0].error_message === "401 - Unauthorized")) return [3 /*break*/, 4];
                        return [4 /*yield*/, db
                                .collection(musicCollection)
                                .doc(this.sanitizedTitle)["delete"]()
                                .then(function () {
                                console.warn("Deleted track with ID of " +
                                    this.sanitizedTitle +
                                    " because it's download link returned an unauthoized status code.");
                            })["catch"](function (error) {
                                console.error(this.sanitizedTitle +
                                    " returned an authorized status code when trying to download it and deleteing the record from Firestore failed.");
                            })];
                    case 3:
                        _a.sent();
                        return [2 /*return*/];
                    case 4:
                        console.log("Download link: ", downloadLink);
                        return [3 /*break*/, 7];
                    case 5:
                        if (!(this.channel.service === "HypeM")) return [3 /*break*/, 7];
                        return [4 /*yield*/, getDownloadLinks(this.track.rank, Track.page)];
                    case 6:
                        downloadLinks = _a.sent();
                        downloadLink = downloadLinks.mp3;
                        this.track.art_url = downloadLinks.art;
                        console.log("Track art url: ", this.track.art_url);
                        console.log("Download link: ", downloadLink);
                        _a.label = 7;
                    case 7: return [4 /*yield*/, sleep(delays["default"])];
                    case 8:
                        _a.sent();
                        console.log("Downloading music for track ID " + this.sanitizedTitle + ".");
                        return [4 /*yield*/, this.downloadMusic(downloadLink)];
                    case 9:
                        response_2 = _a.sent();
                        return [4 /*yield*/, new Promise(function (resolve) {
                                return response_2
                                    .pipe(fs.createWriteStream(_this.file.mp3))
                                    .on("finish", resolve);
                            })];
                    case 10:
                        _a.sent();
                        console.log("Adding meta tags.");
                        return [4 /*yield*/, sleep(delays["default"])];
                    case 11:
                        _a.sent();
                        return [4 /*yield*/, this.addMetaTags()];
                    case 12:
                        _a.sent();
                        console.log("Uploading files.");
                        shortLinkUrl = this.sanitizedTitle;
                        shortLinkUrl = encodeURIComponent(shortLinkUrl);
                        shortLinkUrl = "https://musicblobs.com/visualizer/" + shortLinkUrl;
                        promises = [
                            this.uploadImageFile(this.filename.jpg),
                            this.uploadFile(this.filename.mp3),
                            generateShortLink(shortLinkUrl),
                            getACRCloudData(this.file.mp3)
                        ];
                        return [4 /*yield*/, Promise.all(promises)];
                    case 13:
                        response_2 = _a.sent();
                        console.log('uploadTrack() promises complete');
                        return [4 /*yield*/, sleep(delays["default"])];
                    case 14:
                        _a.sent();
                        fs.unlinkSync(this.file.jpg);
                        fs.unlinkSync(this.file.mp3);
                        console.log('uploadTrack() unlinking complete');
                        console.log("uploadImageFile() response for " + this.filename.jpg + ": ", response_2[0]);
                        console.log("uploadFile() response for " + this.filename.mp3 + ": ", response_2[1]);
                        set = new Set(musicData.postURL);
                        set.add(this.postUrl);
                        artCors = response_2[0].selfLink.replace("https://www.googleapis.com/storage/v1/b/music-blobs-original-images/o", "https://storage.googleapis.com/music-blobs-original-images");
                        srcCors = response_2[1].selfLink.replace("https://www.googleapis.com/storage/v1/b/audio.musicblobs.com/o", "https://storage.googleapis.com/audio.musicblobs.com");
                        fileid = response_2[1].selfLink.replace("https://www.googleapis.com/storage/v1/b/audio.musicblobs.com/o/", "");
                        fileid = fileid.substring(0, fileid.lastIndexOf('.'));
                        nativeLink = response_2[4] ? response_2[4] : false;
                        return [4 /*yield*/, saveAcoustIDMetadata(this.sanitizedTitle, fileid)];
                    case 15:
                        _a.sent();
                        soundtrack = {
                            art: response_2[0].mediaLink,
                            artcors: artCors,
                            available: true,
                            favorites: 0,
                            fileid: fileid,
                            lastEdited: new Date(),
                            lastEditedArt: new Date(),
                            lastSeen: new Date(),
                            hours: musicData.hours + 1,
                            src: response_2[1].mediaLink,
                            srccors: srcCors,
                            srclength: response_2[1].size,
                            plays: 0,
                            postURL: Array.from(set),
                            musicblob: this.musicblob,
                            shorturl: response_2[2],
                            nativeLink: nativeLink
                        };
                        soundtrack.on = musicData.on;
                        soundtrack.on[this.service + " - " + this.chart] = true;
                        console.log("Soundtrack variable: ", JSON.stringify(soundtrack));
                        if (this.track.rank === 1) {
                            soundtrack.hoursNumberOne = musicData.hoursNumberOne + 1;
                        }
                        databasePromises = [db
                                .collection(musicCollection)
                                .doc(this.sanitizedTitle)
                                .update(soundtrack),
                            db
                                .collection(musicCollection)
                                .doc(this.sanitizedTitle)
                                .collection("rankHistory")
                                .doc("" + +new Date())
                                .set({
                                rank: this.rank,
                                chart: this.chart
                            })];
                        if (response_2[3]) {
                            databasePromises.push(db.collection(musicCollection).doc(this.sanitizedTitle).collection("metadata").doc("acr").set(response_2[3]).then(function () {
                                function processACRList(items) {
                                    var arr = [];
                                    for (var _i = 0, items_1 = items; _i < items_1.length; _i++) {
                                        var item = items_1[_i];
                                        arr.push(item.name);
                                    }
                                    return arr;
                                }
                                var updates = {};
                                updates.acrProcessed = new Date().getTime();
                                if (response_2[3] && response_2[3].music && response_2[3].music[0]) {
                                    var acrTrack = response_2[3].music[0];
                                    if (acrTrack && acrTrack.score === 100) {
                                        if (acrTrack.acrid)
                                            updates.acrid = acrTrack.acrid;
                                        if (acrTrack.album && acrTrack.album.name)
                                            updates.album = acrTrack.album.name;
                                        if (acrTrack.artists && acrTrack.artists.length > 0)
                                            updates.artists = processACRList(acrTrack.artists);
                                        if (acrTrack.external_ids && acrTrack.external_ids.isrc)
                                            updates.isrc = acrTrack.external_ids.isrc;
                                        if (acrTrack.external_ids && acrTrack.external_ids.upc)
                                            updates.upc = acrTrack.external_ids.upc;
                                        if (acrTrack.external_metadata && acrTrack.external_metadata.youtube)
                                            updates.youtube = acrTrack.external_metadata.youtube.vid;
                                        if (acrTrack.external_metadata && acrTrack.external_metadata.deezer && acrTrack.external_metadata.deezer.track && acrTrack.external_metadata.deezer.track.id)
                                            updates.deezer = acrTrack.external_metadata.deezer.track.id;
                                        if (acrTrack.external_metadata && acrTrack.external_metadata.itunes && acrTrack.external_metadata.itunes.track && acrTrack.external_metadata.itunes.track.id)
                                            updates.itunes = acrTrack.external_metadata.itunes.track.id;
                                        if (acrTrack.external_metadata && acrTrack.external_metadata.itunes && acrTrack.external_metadata.itunes.album && acrTrack.external_metadata.itunes.album.id)
                                            updates.itunesAlbum = acrTrack.external_metadata.itunes.album.id;
                                        if (acrTrack.external_metadata && acrTrack.external_metadata.spotify && acrTrack.external_metadata.spotify.track && acrTrack.external_metadata.spotify.track.id)
                                            updates.spotify = acrTrack.external_metadata.spotify.track.id;
                                        if (acrTrack.genres && acrTrack.genres.length > 0)
                                            updates.miscGenres = processACRList(acrTrack.genres);
                                        if (acrTrack.label)
                                            updates.label = acrTrack.label;
                                        if (acrTrack.release_date)
                                            updates.releaseDate = acrTrack.release_date;
                                        if (acrTrack.title)
                                            updates.acrTitle = acrTrack.title;
                                    }
                                }
                                db.collection("music").doc(_this.sanitizedTitle).update(updates).then(function () {
                                    console.log('Added ACR data to track ID ' + _this.sanitizedTitle);
                                });
                            }));
                        }
                        if (response_2[2]) {
                            databasePromises.push(queueSongOfDayCandidate(this.sanitizedTitle, response_2[2], this.musicblob, musicData.hours + 1));
                        }
                        return [4 /*yield*/, Promise.all(databasePromises)];
                    case 16:
                        _a.sent();
                        soundtrack.objectID = this.sanitizedTitle;
                        soundtrack.artist = this.artist;
                        soundtrack.chart = this.chart;
                        soundtrack.duration = this.duration;
                        soundtrack.genre = this.genre;
                        soundtrack.service = this.service;
                        soundtrack.title = this.title;
                        soundtrack.firstSeen = musicData.firstSeen;
                        soundtrack.lastSeen = new Date();
                        algoliaClient = algoliasearch(algolia.id, algolia.apiKey);
                        index = algoliaClient.initIndex("musicblobs");
                        return [4 /*yield*/, index.saveObject(soundtrack)];
                    case 17:
                        _a.sent();
                        return [2 /*return*/, soundtrack];
                    case 18:
                        e_8 = _a.sent();
                        console.error("uploadTrack() failed for track ID " + this.sanitizedTitle + ": ", e_8, " Track info: " + JSON.stringify(this.track));
                        return [3 /*break*/, 19];
                    case 19: return [2 /*return*/];
                }
            });
        });
    };
    return Track;
}());
function openHypeMHome(page) {
    return __awaiter(this, void 0, void 0, function () {
        var i, numberOfTracks, e_9;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 7, , 8]);
                    i = 0;
                    _a.label = 1;
                case 1:
                    if (!(i < parseInt("3"))) return [3 /*break*/, 5];
                    return [4 /*yield*/, page.goto("https://hypem.com/popular", pageLoadConfig)];
                case 2:
                    _a.sent();
                    return [4 /*yield*/, page.evaluate(function () {
                            return $("#track-list > .section-track").length;
                        })];
                case 3:
                    numberOfTracks = _a.sent();
                    if (numberOfTracks === 20)
                        return [3 /*break*/, 5];
                    _a.label = 4;
                case 4:
                    i++;
                    return [3 /*break*/, 1];
                case 5: return [4 /*yield*/, page.evaluate(function () {
                        $("#track-list > .ad-wrapper").remove();
                    })];
                case 6:
                    _a.sent();
                    return [3 /*break*/, 8];
                case 7:
                    e_9 = _a.sent();
                    console.error("openHypeMHome() failed: ", e_9);
                    return [3 /*break*/, 8];
                case 8: return [2 /*return*/];
            }
        });
    });
}
function getApiURLs(service) {
    return __awaiter(this, void 0, void 0, function () {
        var channels, channelsData, apiUrls, e_10;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    return [4 /*yield*/, db.collection("channel").get()];
                case 1:
                    channels = _a.sent();
                    channels = _.map(channels.docs, function (doc) {
                        return doc.data();
                    });
                    channelsData = _.filter(channels, function (channel) {
                        return channel.service === service;
                    });
                    apiUrls = channelsData.map(function (channel) {
                        var uri;
                        if (service === "SoundCloud") {
                            uri = "https://api-v2.soundcloud.com/charts?kind=top&limit=50&client_id=" + Track.clientId;
                            if (!_.isEmpty(channel.region) && channel.region !== "all-countries") {
                                uri = uri + "&region=soundcloud:region:" + channel.region;
                            }
                            if (!_.isEmpty(channel.slug)) {
                                uri = uri + "&genre=soundcloud:genres:" + channel.slug;
                            }
                        }
                        else if (service === "HypeM") {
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
                    return [2 /*return*/, apiUrls];
                case 2:
                    e_10 = _a.sent();
                    console.error("getApiURLs() failed: ", e_10);
                    return [2 /*return*/, false];
                case 3: return [2 /*return*/];
            }
        });
    });
}
function loginToHypeM(page) {
    return __awaiter(this, void 0, void 0, function () {
        var loggedIn, e_11;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 9, , 10]);
                    return [4 /*yield*/, page.evaluate(function () {
                            return Promise.resolve($(".logged-out.log-in").length !== 1);
                        })];
                case 1:
                    loggedIn = _a.sent();
                    if (!!loggedIn) return [3 /*break*/, 8];
                    return [4 /*yield*/, page.click(".logged-out.log-in")];
                case 2:
                    _a.sent();
                    return [4 /*yield*/, sleep(delays["default"])];
                case 3:
                    _a.sent();
                    return [4 /*yield*/, page.evaluate(function (i) {
                            $("#user_screen_name").val('weirdpolice');
                            $("#user_password").val('eTzDh7i2sshSqUOKvVM1iXG0fZ');
                        }, 'hey')];
                case 4:
                    _a.sent();
                    return [4 /*yield*/, sleep(delays["default"])];
                case 5:
                    _a.sent();
                    return [4 /*yield*/, page.click("#submitlogin", clickConfig)];
                case 6:
                    _a.sent();
                    return [4 /*yield*/, sleep(delays["default"])];
                case 7:
                    _a.sent();
                    _a.label = 8;
                case 8: return [3 /*break*/, 10];
                case 9:
                    e_11 = _a.sent();
                    console.error("loginToHypeM failed: ", e_11);
                    return [3 /*break*/, 10];
                case 10: return [2 /*return*/];
            }
        });
    });
}
function mergeHypeMAPIData(tracks, page) {
    return __awaiter(this, void 0, void 0, function () {
        var response, text, json, musicMeta_1, item, e_12;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 6, , 7]);
                    return [4 /*yield*/, page.goto("https://hypem.com/playlist/popular/json/json/1/data.js", pageLoadConfig)];
                case 1:
                    response = _a.sent();
                    return [4 /*yield*/, sleep(delays["default"])];
                case 2:
                    _a.sent();
                    if (!(response.status() === 200)) return [3 /*break*/, 4];
                    return [4 /*yield*/, response.text()];
                case 3:
                    text = _a.sent();
                    json = JSON.parse(text);
                    musicMeta_1 = [];
                    for (item in json) {
                        musicMeta_1.push(json[item]);
                    }
                    return [2 /*return*/, _.map(tracks, function (item) {
                            return _.assign(item, _.find(musicMeta_1, { mediaid: item.id }));
                        })];
                case 4:
                    console.error("HypeM API did not return a status code of 200.");
                    return [2 /*return*/, false];
                case 5: return [3 /*break*/, 7];
                case 6:
                    e_12 = _a.sent();
                    console.error("mergeHypeMAPIData() failed: ", e_12);
                    return [2 /*return*/, false];
                case 7: return [2 /*return*/];
            }
        });
    });
}
function processHypeMURLs(urlsData, tracks) {
    return __awaiter(this, void 0, void 0, function () {
        var promises, responses, e_13;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    promises = BluebirdPromise.resolve(urlsData).mapSeries(function (url) {
                        return _.map(tracks, function (track) {
                            var trackData = track;
                            trackData.rank = track.rank;
                            return new Track(trackData, url);
                        });
                    }, { concurrency: 1 });
                    return [4 /*yield*/, BluebirdPromise.all(promises)];
                case 1:
                    responses = _a.sent();
                    return [2 /*return*/, responses];
                case 2:
                    e_13 = _a.sent();
                    console.error("processHypeMURLs() failed: ", e_13);
                    return [3 /*break*/, 3];
                case 3: return [2 /*return*/];
            }
        });
    });
}
function updateOrUploadTracks(tracks, service) {
    return __awaiter(this, void 0, void 0, function () {
        var _this = this;
        return __generator(this, function (_a) {
            console.log(tracks);
            try {
                return [2 /*return*/, BluebirdPromise.resolve(tracks).mapSeries(function (track) { return __awaiter(_this, void 0, void 0, function () {
                        var trackId;
                        return __generator(this, function (_a) {
                            trackId = "" + track.sanitizedTitle;
                            console.log(trackId);
                            try {
                                return [2 /*return*/, db
                                        .collection(musicCollection)
                                        .doc(trackId)
                                        .get()
                                        .then(function (musicDoc) {
                                        if (musicDoc.exists) {
                                            var musicData = musicDoc.data();
                                            track.musicblob = track.musicblob + musicData.musicblob;
                                            if (track.musicblob > track.threshold &&
                                                !musicData.hasOwnProperty("src")) {
                                                return track.uploadTrack(musicData);
                                            }
                                        }
                                        return track.updateBlob(musicDoc);
                                    })];
                            }
                            catch (e) {
                                console.error("updateOrUploadTracks() mapSeries function failed for " +
                                    trackId +
                                    ": ", e, " Track info: " + JSON.stringify(track));
                            }
                            return [2 /*return*/];
                        });
                    }); }, { concurrency: 1 })];
            }
            catch (e) {
                console.error("updateOrUploadTracks() failed: ", e);
            }
            return [2 /*return*/];
        });
    });
}
function mainScript() {
    return __awaiter(this, void 0, void 0, function () {
        var apiUrls, browser, page, tracks, e_14;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 15, , 16]);
                    return [4 /*yield*/, getApiURLs("HypeM")];
                case 1:
                    apiUrls = _a.sent();
                    console.log('got api urls');
                    return [4 /*yield*/, puppeteer.launch({ headless: false })];
                case 2:
                    browser = _a.sent();
                    console.log("Connected to browserless instance.");
                    return [4 /*yield*/, browser.newPage()];
                case 3:
                    page = _a.sent();
                    console.log('made new page');
                    Track.page = page;
                    console.log('set to track');
                    return [4 /*yield*/, page.goto("https://hypem.com/popular", pageLoadConfig)];
                case 4:
                    _a.sent();
                    console.log('went to popular page');
                    return [4 /*yield*/, sleep(delays["default"])];
                case 5:
                    _a.sent();
                    console.log('slept');
                    return [4 /*yield*/, loginToHypeM(page)];
                case 6:
                    _a.sent();
                    console.log('logged in');
                    return [4 /*yield*/, page.click("#track-list > div a.play", clickConfig)];
                case 7:
                    _a.sent();
                    console.log('clicked');
                    return [4 /*yield*/, sleep(delays["default"])];
                case 8:
                    _a.sent();
                    console.log('evaluating');
                    return [4 /*yield*/, page.evaluate(function () {
                            var playlist = window.playList["tracks"];
                            for (var i = 0; i < playlist.length; i++) {
                                playlist[i].rank = i + 1;
                            }
                            return playlist;
                        })];
                case 9:
                    tracks = _a.sent();
                    console.log("Scraping data from HypeM API.");
                    return [4 /*yield*/, mergeHypeMAPIData(tracks, page)];
                case 10:
                    tracks = _a.sent();
                    console.log('merged');
                    return [4 /*yield*/, processHypeMURLs(apiUrls, tracks)];
                case 11:
                    tracks = _a.sent();
                    console.log("updateOrUploadTracks() called.");
                    return [4 /*yield*/, updateOrUploadTracks(_.flatten(tracks), "HypeM")];
                case 12:
                    _a.sent();
                    console.log('updated');
                    return [4 /*yield*/, sleep(delays["default"])];
                case 13:
                    _a.sent();
                    return [4 /*yield*/, browser.close()];
                case 14:
                    _a.sent();
                    return [3 /*break*/, 16];
                case 15:
                    e_14 = _a.sent();
                    console.log('Error with main script', e_14);
                    return [3 /*break*/, 16];
                case 16: return [2 /*return*/];
            }
        });
    });
}
mainScript();
