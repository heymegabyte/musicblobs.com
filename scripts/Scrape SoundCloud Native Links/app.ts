import * as firebase from "firebase-admin";
import * as cheerio from "cheerio";
import * as request from "bhttp";

const serviceAccount = require("./serviceAccountKey.json");
const app = firebase.initializeApp({
  credential: firebase.credential.cert(serviceAccount),
  databaseURL: "https://music-blobs.firebaseio.com"
});
const db = firebase.firestore();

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

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/*db.collection("music")
  .get()
  .then(async musicCollection => {
    console.log(musicCollection.docs.length);
    for (const doc of musicCollection.docs) {
      const data = doc.data();
      if (data.artcors) {
        const postURLs = data.postURL;
        for (const url of postURLs) {
          if (url.substring(0, 'https://soundcloud.com' === 'https://soundcloud.com')) {
            console.log(url);
            //const nativeLink = await scrapeSoundCloudNativeLink(url);
            //await sleep(14000);
            const nativeLink = url;
            console.log(nativeLink);
            if (nativeLink) {
              db.collection("music").doc(doc.id).update({
                soundcloud: nativeLink
              })
            }
          }
        }
      }
    }
  });*/

  db.collection("music")
  .get()
  .then(async musicCollection => {
    console.log(musicCollection.docs.length);
    for (const doc of musicCollection.docs) {
      const data = doc.data();
      if (data.artcors) {
        db.collection("music").doc(doc.id).update({
          acoustIdParseTime: 0
        });
      }
    }
  });

