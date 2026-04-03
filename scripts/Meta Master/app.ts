import * as firebase from "firebase-admin";

const serviceAccount = require("./serviceAccountKey.json");
const app = firebase.initializeApp({
  credential: firebase.credential.cert(serviceAccount),
  databaseURL: "https://music-blobs.firebaseio.com"
});
const db = firebase.firestore();

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function updateMeta(doc) {
  const data = doc.data();
  if (data.artcors) {
    updateFromACR(doc.id);
  }
}

function updateFromACR(id) {
  let updates: any = {};
  db.collection("music").doc(id).collection("metadata").doc("acr").get().then(acrDoc => {
    updates.acrProcessed = new Date().getTime();
    if (acrDoc.exists) {
      const acrData = acrDoc.data();
      if (acrData && acrData.music && acrData.music[0] && acrData.music[0].score === 100) {
        const acrTrack = acrData.music[0];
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
    db.collection("music").doc(id).update(updates).then(() => {
      console.log('Added ACR data to track ID ' + id);
    });
  });
}

function processACRList(items) {
  let arr = [];
  for (const item of items) {
    arr.push(item.name);
  }
  return arr;
}

db.collection("music")
  .get()
  .then(async musicCollection => {
    for (const doc of musicCollection.docs) {
      updateMeta(doc);
    }
  });
