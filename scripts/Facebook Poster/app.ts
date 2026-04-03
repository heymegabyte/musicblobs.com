import * as robot from "robotjs";
import * as firebase from "firebase-admin";
import { exec } from "child_process";

const serviceAccount = require("./serviceAccountKey.json");
const app = firebase.initializeApp({
  credential: firebase.credential.cert(serviceAccount),
  databaseURL: "https://music-blobs.firebaseio.com"
});
const db = firebase.firestore();
db.settings({ timestampsInSnapshots: true });

function indexOfMax(arr) {
  var max = arr[0];
  var maxIndex = 0;
  for (var i = 1; i < arr.length; i++) {
    if (arr[i] > max) {
      maxIndex = i;
      max = arr[i];
    }
  }
  return maxIndex;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function takeScreenShotAndExit() {
  robot.keyTap('printscreen');
  await sleep(5000);
  exec('taskkill /F /IM chrome.exe /T');
  await sleep(5000);
}

async function postToFacebook(data) {
  let currentPixel = '';
  const message = data.message;
  robot.setMouseDelay(2);
  await sleep(500);
  exec('"C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe" --kiosk https://facebook.com');
  await sleep(8000);
  const loggedInPixel = robot.getPixelColor(2099, 21);
  if (loggedInPixel !== '1b2a48') {
    currentPixel = robot.getPixelColor(1873, 43);
    if (currentPixel === '0082c6') {
      robot.moveMouseSmooth(1873, 43);
    } else {
      console.log('Login input', currentPixel);
      await takeScreenShotAndExit();
    }
    robot.mouseClick();
    await sleep(333);
    robot.mouseClick();
    await sleep(333);
    robot.mouseClick();
    await sleep(333);
    robot.mouseClick();
    robot.typeStringDelayed("kibln8@pegasus.rutgers.edu", 190);
    await sleep(240);
    currentPixel = robot.getPixelColor(2011, 43);
    if (currentPixel === 'ffffff') {
      robot.moveMouseSmooth(2011, 43);
    } else {
      console.log('Password input', currentPixel);
      await takeScreenShotAndExit();
    }
    robot.mouseClick();
    await sleep(333);
    robot.mouseClick();
    await sleep(200);
    robot.typeStringDelayed("L3tm31n8388?bZbZ", 210);
    await sleep(500);
    robot.keyTap("enter");
  }
  await sleep(14000);
  currentPixel = robot.getPixelColor(2097, 24);
  if (currentPixel === '4267b2') {
    robot.moveMouseSmooth(2097, 24);
  } else {
    console.log('Dropdown', currentPixel);
    await takeScreenShotAndExit();
  }
  await sleep(350);
  robot.mouseClick();
  await sleep(5000);
  // Click page icon
  currentPixel = robot.getPixelColor(2015, 85);
  if (currentPixel === '86898d') {
    robot.moveMouseSmooth(2015, 85);
  } else {
    console.log('Page icon', currentPixel);
    await takeScreenShotAndExit();
  }
  await sleep(333);
  robot.mouseClick();
  await sleep(15000);
  currentPixel = robot.getPixelColor(1439, 180);
  if(currentPixel === '4267b2') {
    robot.moveMouseSmooth(2098, 117);
    console.log('Build your business message', robot.getPixelColor(2098, 117));
    await sleep(500);
    robot.mouseClick();
    await sleep(5000);
  }
  currentPixel = robot.getPixelColor(1500, 527);
  if (currentPixel === 'ffffff') {
    robot.moveMouseSmooth(1500, 527);
  } else {
    console.log('Message box', currentPixel);
    await takeScreenShotAndExit();
  }
  await sleep(500);
  robot.mouseClick();
  await sleep(8000);
  robot.typeStringDelayed(message, 180);
  await sleep(100);
  robot.keyTap("enter");
  await sleep(5000);
  robot.keyTap("backspace");
  await sleep(333);
  currentPixel = robot.getPixelColor(1495, 1211);
  if (currentPixel === '4267b2') {
    robot.moveMouseSmooth(1495, 1211);
  } else {
    console.log('Submit', currentPixel);
    await takeScreenShotAndExit();
  }
  await sleep(333);
  robot.mouseClick();
  await sleep(8000);
  const addSendMessageButtonPixel = robot.getPixelColor(1823, 693);
  console.log('add send message button', addSendMessageButtonPixel);
  if (addSendMessageButtonPixel === '4267b2') {
    robot.moveMouseSmooth(1772, 692);
    await sleep(300);
    robot.mouseClick();
    await sleep(10000);
  }
  currentPixel = robot.getPixelColor(2097, 24);
  if (currentPixel === '4267b2') {
    robot.moveMouseSmooth(2097, 24);
  } else {
    console.log('Dropdown second time', currentPixel);
    await takeScreenShotAndExit();
  }
  await sleep(500);
  robot.mouseClick();
  await sleep(3000);
  currentPixel = robot.getPixelColor(2097, 24);
  if (currentPixel === '4267b2') {
    robot.moveMouseSmooth(1995, 629);
  } else {
    console.log('Logout', currentPixel);
    await takeScreenShotAndExit();
  }
  await sleep(Math.floor(Math.random() * 30000) + 1000);
  robot.mouseClick();
  await sleep(4000);
  exec('taskkill /F /IM chrome.exe /T');
}

db.collection("robot").doc("facebook").collection("page-posts").where("processed", "==", false).get().then(collection => {
  if (collection.docs.length > 0) {
    let docIds = [];
    let docDatas = [];
    let docScores = [];
    for (const doc of collection.docs) {
      docIds.push(doc.id);
      const docData = doc.data();
      docDatas.push(docData);
      const score = docData.musicblob / docData.hours;
      docScores.push(score);
    }
    const songOfDayIndex = indexOfMax(docScores);
    postToFacebook(docDatas[songOfDayIndex]);
    for (const docId of docIds) {
      db.collection("robot").doc("facebook").collection("page-posts").doc(docId).update({
        processedTime: new Date().getTime(),
        processed: true,
        songOfDay: docIds[songOfDayIndex] === docId
      });
    }
  } else {
    exec('taskkill /F /IM chrome.exe /T');
    console.log('No documents ready to be processed');
  }
});

robot.setMouseDelay(2);
exec('taskkill /F /IM chrome.exe /T');
