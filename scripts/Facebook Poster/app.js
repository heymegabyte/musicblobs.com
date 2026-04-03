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
var robot = require("robotjs");
var firebase = require("firebase-admin");
var child_process_1 = require("child_process");
var serviceAccount = require("./serviceAccountKey.json");
var app = firebase.initializeApp({
    credential: firebase.credential.cert(serviceAccount),
    databaseURL: "https://music-blobs.firebaseio.com"
});
var db = firebase.firestore();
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
    return new Promise(function (resolve) { return setTimeout(resolve, ms); });
}
function takeScreenShotAndExit() {
    return __awaiter(this, void 0, void 0, function () {
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    robot.keyTap('printscreen');
                    return [4 /*yield*/, sleep(5000)];
                case 1:
                    _a.sent();
                    child_process_1.exec('taskkill /F /IM chrome.exe /T');
                    return [4 /*yield*/, sleep(5000)];
                case 2:
                    _a.sent();
                    return [2 /*return*/];
            }
        });
    });
}
function postToFacebook(data) {
    return __awaiter(this, void 0, void 0, function () {
        var currentPixel, message, loggedInPixel, addSendMessageButtonPixel;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    currentPixel = '';
                    message = data.message;
                    robot.setMouseDelay(2);
                    return [4 /*yield*/, sleep(500)];
                case 1:
                    _a.sent();
                    child_process_1.exec('"C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe" --kiosk https://facebook.com');
                    return [4 /*yield*/, sleep(8000)];
                case 2:
                    _a.sent();
                    loggedInPixel = robot.getPixelColor(2099, 21);
                    if (!(loggedInPixel !== '1b2a48')) return [3 /*break*/, 16];
                    currentPixel = robot.getPixelColor(1873, 43);
                    if (!(currentPixel === '0082c6')) return [3 /*break*/, 3];
                    robot.moveMouseSmooth(1873, 43);
                    return [3 /*break*/, 5];
                case 3:
                    console.log('Login input', currentPixel);
                    return [4 /*yield*/, takeScreenShotAndExit()];
                case 4:
                    _a.sent();
                    _a.label = 5;
                case 5:
                    robot.mouseClick();
                    return [4 /*yield*/, sleep(333)];
                case 6:
                    _a.sent();
                    robot.mouseClick();
                    return [4 /*yield*/, sleep(333)];
                case 7:
                    _a.sent();
                    robot.mouseClick();
                    return [4 /*yield*/, sleep(333)];
                case 8:
                    _a.sent();
                    robot.mouseClick();
                    robot.typeStringDelayed("kibln8@pegasus.rutgers.edu", 190);
                    return [4 /*yield*/, sleep(240)];
                case 9:
                    _a.sent();
                    currentPixel = robot.getPixelColor(2011, 43);
                    if (!(currentPixel === 'ffffff')) return [3 /*break*/, 10];
                    robot.moveMouseSmooth(2011, 43);
                    return [3 /*break*/, 12];
                case 10:
                    console.log('Password input', currentPixel);
                    return [4 /*yield*/, takeScreenShotAndExit()];
                case 11:
                    _a.sent();
                    _a.label = 12;
                case 12:
                    robot.mouseClick();
                    return [4 /*yield*/, sleep(333)];
                case 13:
                    _a.sent();
                    robot.mouseClick();
                    return [4 /*yield*/, sleep(200)];
                case 14:
                    _a.sent();
                    robot.typeStringDelayed("L3tm31n8388?bZbZ", 210);
                    return [4 /*yield*/, sleep(500)];
                case 15:
                    _a.sent();
                    robot.keyTap("enter");
                    _a.label = 16;
                case 16: return [4 /*yield*/, sleep(14000)];
                case 17:
                    _a.sent();
                    currentPixel = robot.getPixelColor(2097, 24);
                    if (!(currentPixel === '4267b2')) return [3 /*break*/, 18];
                    robot.moveMouseSmooth(2097, 24);
                    return [3 /*break*/, 20];
                case 18:
                    console.log('Dropdown', currentPixel);
                    return [4 /*yield*/, takeScreenShotAndExit()];
                case 19:
                    _a.sent();
                    _a.label = 20;
                case 20: return [4 /*yield*/, sleep(350)];
                case 21:
                    _a.sent();
                    robot.mouseClick();
                    return [4 /*yield*/, sleep(5000)];
                case 22:
                    _a.sent();
                    // Click page icon
                    currentPixel = robot.getPixelColor(2015, 85);
                    if (!(currentPixel === '86898d')) return [3 /*break*/, 23];
                    robot.moveMouseSmooth(2015, 85);
                    return [3 /*break*/, 25];
                case 23:
                    console.log('Page icon', currentPixel);
                    return [4 /*yield*/, takeScreenShotAndExit()];
                case 24:
                    _a.sent();
                    _a.label = 25;
                case 25: return [4 /*yield*/, sleep(333)];
                case 26:
                    _a.sent();
                    robot.mouseClick();
                    return [4 /*yield*/, sleep(15000)];
                case 27:
                    _a.sent();
                    currentPixel = robot.getPixelColor(1439, 180);
                    if (!(currentPixel === '4267b2')) return [3 /*break*/, 30];
                    robot.moveMouseSmooth(2098, 117);
                    console.log('Build your business message', robot.getPixelColor(2098, 117));
                    return [4 /*yield*/, sleep(500)];
                case 28:
                    _a.sent();
                    robot.mouseClick();
                    return [4 /*yield*/, sleep(5000)];
                case 29:
                    _a.sent();
                    _a.label = 30;
                case 30:
                    currentPixel = robot.getPixelColor(1500, 527);
                    if (!(currentPixel === 'ffffff')) return [3 /*break*/, 31];
                    robot.moveMouseSmooth(1500, 527);
                    return [3 /*break*/, 33];
                case 31:
                    console.log('Message box', currentPixel);
                    return [4 /*yield*/, takeScreenShotAndExit()];
                case 32:
                    _a.sent();
                    _a.label = 33;
                case 33: return [4 /*yield*/, sleep(500)];
                case 34:
                    _a.sent();
                    robot.mouseClick();
                    return [4 /*yield*/, sleep(8000)];
                case 35:
                    _a.sent();
                    robot.typeStringDelayed(message, 180);
                    return [4 /*yield*/, sleep(100)];
                case 36:
                    _a.sent();
                    robot.keyTap("enter");
                    return [4 /*yield*/, sleep(5000)];
                case 37:
                    _a.sent();
                    robot.keyTap("backspace");
                    return [4 /*yield*/, sleep(333)];
                case 38:
                    _a.sent();
                    currentPixel = robot.getPixelColor(1495, 1211);
                    if (!(currentPixel === '4267b2')) return [3 /*break*/, 39];
                    robot.moveMouseSmooth(1495, 1211);
                    return [3 /*break*/, 41];
                case 39:
                    console.log('Submit', currentPixel);
                    return [4 /*yield*/, takeScreenShotAndExit()];
                case 40:
                    _a.sent();
                    _a.label = 41;
                case 41: return [4 /*yield*/, sleep(333)];
                case 42:
                    _a.sent();
                    robot.mouseClick();
                    return [4 /*yield*/, sleep(8000)];
                case 43:
                    _a.sent();
                    addSendMessageButtonPixel = robot.getPixelColor(1823, 693);
                    console.log('add send message button', addSendMessageButtonPixel);
                    if (!(addSendMessageButtonPixel === '4267b2')) return [3 /*break*/, 46];
                    robot.moveMouseSmooth(1772, 692);
                    return [4 /*yield*/, sleep(300)];
                case 44:
                    _a.sent();
                    robot.mouseClick();
                    return [4 /*yield*/, sleep(10000)];
                case 45:
                    _a.sent();
                    _a.label = 46;
                case 46:
                    currentPixel = robot.getPixelColor(2097, 24);
                    if (!(currentPixel === '4267b2')) return [3 /*break*/, 47];
                    robot.moveMouseSmooth(2097, 24);
                    return [3 /*break*/, 49];
                case 47:
                    console.log('Dropdown second time', currentPixel);
                    return [4 /*yield*/, takeScreenShotAndExit()];
                case 48:
                    _a.sent();
                    _a.label = 49;
                case 49: return [4 /*yield*/, sleep(500)];
                case 50:
                    _a.sent();
                    robot.mouseClick();
                    return [4 /*yield*/, sleep(3000)];
                case 51:
                    _a.sent();
                    currentPixel = robot.getPixelColor(2097, 24);
                    if (!(currentPixel === '4267b2')) return [3 /*break*/, 52];
                    robot.moveMouseSmooth(1995, 629);
                    return [3 /*break*/, 54];
                case 52:
                    console.log('Logout', currentPixel);
                    return [4 /*yield*/, takeScreenShotAndExit()];
                case 53:
                    _a.sent();
                    _a.label = 54;
                case 54: return [4 /*yield*/, sleep(Math.floor(Math.random() * 30000) + 1000)];
                case 55:
                    _a.sent();
                    robot.mouseClick();
                    return [4 /*yield*/, sleep(4000)];
                case 56:
                    _a.sent();
                    child_process_1.exec('taskkill /F /IM chrome.exe /T');
                    return [2 /*return*/];
            }
        });
    });
}
db.collection("robot").doc("facebook").collection("page-posts").where("processed", "==", false).get().then(function (collection) {
    if (collection.docs.length > 0) {
        var docIds = [];
        var docDatas = [];
        var docScores = [];
        for (var _i = 0, _a = collection.docs; _i < _a.length; _i++) {
            var doc = _a[_i];
            docIds.push(doc.id);
            var docData = doc.data();
            docDatas.push(docData);
            var score = docData.musicblob / docData.hours;
            docScores.push(score);
        }
        var songOfDayIndex = indexOfMax(docScores);
        postToFacebook(docDatas[songOfDayIndex]);
        for (var _b = 0, docIds_1 = docIds; _b < docIds_1.length; _b++) {
            var docId = docIds_1[_b];
            db.collection("robot").doc("facebook").collection("page-posts").doc(docId).update({
                processedTime: new Date().getTime(),
                processed: true,
                songOfDay: docIds[songOfDayIndex] === docId
            });
        }
    }
    else {
        child_process_1.exec('taskkill /F /IM chrome.exe /T');
        console.log('No documents ready to be processed');
    }
});
robot.setMouseDelay(2);
child_process_1.exec('taskkill /F /IM chrome.exe /T');
