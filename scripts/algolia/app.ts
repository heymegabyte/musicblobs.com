"use strict";

import * as _ from "lodash";
import * as firebase from "firebase-admin";
import * as algoliasearch from "algoliasearch";

const serviceAccount = require('./servicekey.json');

firebase.initializeApp({
    credential: firebase.credential.cert(serviceAccount),
    databaseURL: 'https://music-blobs.firebaseio.com',
    databaseAuthVariableOverride: {
        uid: "service-worker"
    }
});

const db = firebase.firestore();
const algoliaClient = algoliasearch('4GP5AB474Q', '121247f337f3a84ab027ab2d2b67505e');

async function run() {
    let music = await db.collection("music").where('available', '==', true).get();
    music = _.map(music.docs, (doc) => {
        let data = doc.data();
        data.objectID = doc.id;
        return data;
    });
    const index = algoliaClient.initIndex('musicblobs');
    index.saveObjects(music);
}

run();

//const index = algoliaClient.initIndex('musicblobs');
//await index.saveObject(soundtrack);