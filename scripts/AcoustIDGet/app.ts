
import * as request from "request";
import * as firebase from "firebase-admin";
const serviceAccount = require("./serviceAccountKey.json");
const app = firebase.initializeApp({
  credential: firebase.credential.cert(serviceAccount),
  databaseURL: "https://music-blobs.firebaseio.com"
});
const db = firebase.firestore();

async function saveAcoustIDMetadata(docid, fileid) {
  await new Promise(resolveAcoustID => {
    request({
      url: 'https://acoustid.megabyte.space',
      method: 'POST',
      json: { fileid: fileid }
    }, function (error, response, body) {
      if (error) {
        console.log('Error acquiring data', error);
        resolveAcoustID();
      } else {
        console.log(response.statusCode);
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

saveAcoustIDMetadata('SAD AND BORED (feat%2E DUCKWRTH)-bülow', 'SAD%20AND%20BORED%20(feat%252E%20DUCKWRTH)-b%C3%BClow');
