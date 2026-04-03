import * as firebase from "firebase-admin";
import * as fs from "fs";
import * as MP3Cutter from "mp3-cutter";
import * as acrcloud from "acrcloud";

const serviceAccount = require("./serviceAccountKey.json");
const app = firebase.initializeApp({
  credential: firebase.credential.cert(serviceAccount),
  databaseURL: "https://music-blobs.firebaseio.com"
});
const db = firebase.firestore();
const storage = app.storage();
const acrConfig = {
  accessPoint: "identify-us-west-2.acrcloud.com",
  key: "6e394d31e6700d779de2ad83283b4b89",
  secret: "NobxMxdKicaSQXcq7UQRnMwObNnYUe1RFgfcnt0U"
};

db.collection("music")
  .get()
  .then(async musicCollection => {
    console.log(musicCollection.docs.length);
    for (const doc of musicCollection.docs) {
      const data = doc.data();
      if (data.srccors) {
        await sleep(5000);
        const fileName = new Date().getTime();
        storage
          .bucket("audio.musicblobs.com")
          .file(decodeURIComponent(data.fileid) + ".mp3")
          .download({
            destination: './tmp/' + fileName + ".mp3"
          })
          .then(async () => {
            await sleep(500);
            const acrmetadata = await getACRCloudData('./tmp/' + fileName + ".mp3");
            if (acrmetadata) {
              db.collection("music")
                .doc(doc.id)
                .collection("metadata").doc("acr").set(acrmetadata);
            }
          }).catch(e => {
            console.log('CATCH E');
            console.log(e);
            console.log(data.fileid);
          });
      }
    }
  });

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
    const targetFile = './tmp/acr-' + new Date().getTime() + '.mp3';
    console.log(file);
    MP3Cutter.cut({
      src: file,
      target: targetFile,
      start: 10,
      end: 30
    });
    await sleep(500);
    console.log('Reading file', targetFile);
    const sample = fs.readFileSync(targetFile);
    await sleep(500);
    console.log('Running ACR');
    acr.identify(sample).then(response => {
      console.log('ACR Cloud response', response);
      if (response.status.code === 0) {
        resolve(response.metadata);
      } else {
        console.log('No legit response from ACRCloud', response);
        resolve("");
      }
    });
  });
}
