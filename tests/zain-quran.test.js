import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const [html,app,sw,manifest,headers]=await Promise.all([
 readFile(new URL("../zain-quran/index.html",import.meta.url),"utf8"),
 readFile(new URL("../zain-quran/app.js",import.meta.url),"utf8"),
 readFile(new URL("../zain-quran/sw.js",import.meta.url),"utf8"),
 readFile(new URL("../zain-quran/manifest.webmanifest",import.meta.url),"utf8"),
 readFile(new URL("../_headers",import.meta.url),"utf8")
]);
test("Zainab Quran is an installable standalone PWA",()=>{
 assert.match(html,/Zainab's Quran Journey/);assert.match(manifest,/"start_url":"\.\//);assert.match(manifest,/"scope":"\.\//);assert.match(manifest,/"display":"standalone"/);assert.match(sw,/addEventListener\("install"/);
});
test("The learning scope is limited to Juz Amma",()=>{
 assert.match(app,/\/juz\/30\/quran-uthmani/);assert.match(app,/\/juz\/30\/en\.sahih/);assert.match(app,/number>=78/);assert.match(app,/number<=114/);assert.match(app,/Mishary Alafasy/);
});
test("Verse-level learning and recitation recording are available",()=>{
 assert.match(app,/data-action="play"/);assert.match(app,/getUserMedia/);assert.match(app,/MediaRecorder/);assert.match(app,/zainab-quran-recordings/);assert.match(app,/data-action="assessment"/);
});
test("Progress, goals, achievements and local privacy controls are present",()=>{
 assert.match(app,/state\.done/);assert.match(app,/state\.goal/);assert.match(app,/function achievements/);assert.match(app,/clear-recordings/);assert.match(app,/not uploaded to NISCO/);
});
test("CSP permits the Quran providers and local voice recordings",()=>{
 assert.match(headers,/https:\/\/api\.alquran\.cloud/);assert.match(headers,/https:\/\/\*\.mp3quran\.net/);assert.match(headers,/microphone=\(self\)/);assert.match(headers,/media-src 'self' blob:/);
});