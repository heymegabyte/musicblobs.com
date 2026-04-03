"use strict";
exports.__esModule = true;
var cron = require("cron");
var child_process_1 = require("child_process");
var job = new cron.CronJob("0 10 * * *", function () {
    child_process_1.exec('node "C:\\Users\\blzal\\OneDrive\\Documents\\Websites\\Music-Blobs\\scripts\\Facebook Poster\\app.js"');
}, null, true);
