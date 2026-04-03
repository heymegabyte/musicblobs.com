import * as cron from "cron";
import { exec } from "child_process";

const job = new cron.CronJob("0 10 * * *", () => {
  exec('node "C:\\Users\\blzal\\OneDrive\\Documents\\Websites\\Music-Blobs\\scripts\\Facebook Poster\\app.js"');
}, null, true);
