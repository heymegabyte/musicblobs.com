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
var _this = this;
exports.__esModule = true;
var firebase = require("firebase-admin");
var serviceAccount = require("./serviceAccountKey.json");
var app = firebase.initializeApp({
    credential: firebase.credential.cert(serviceAccount),
    databaseURL: "https://music-blobs.firebaseio.com"
});
var db = firebase.firestore();
function sleep(ms) {
    return new Promise(function (resolve) { return setTimeout(resolve, ms); });
}
function updateMeta(doc) {
    var data = doc.data();
    if (data.artcors) {
        updateFromACR(doc.id);
    }
}
function updateFromACR(id) {
    var updates = {};
    db.collection("music").doc(id).collection("metadata").doc("acr").get().then(function (acrDoc) {
        updates.acrProcessed = new Date().getTime();
        if (acrDoc.exists) {
            var acrData = acrDoc.data();
            if (acrData && acrData.music && acrData.music[0] && acrData.music[0].score === 100) {
                var acrTrack = acrData.music[0];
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
        db.collection("music").doc(id).update(updates).then(function () {
            console.log('Added ACR data to track ID ' + id);
        });
    });
}
function processACRList(items) {
    var arr = [];
    for (var _i = 0, items_1 = items; _i < items_1.length; _i++) {
        var item = items_1[_i];
        arr.push(item.name);
    }
    return arr;
}
db.collection("music")
    .get()
    .then(function (musicCollection) { return __awaiter(_this, void 0, void 0, function () {
    var _i, _a, doc;
    return __generator(this, function (_b) {
        for (_i = 0, _a = musicCollection.docs; _i < _a.length; _i++) {
            doc = _a[_i];
            updateMeta(doc);
        }
        return [2 /*return*/];
    });
}); });
