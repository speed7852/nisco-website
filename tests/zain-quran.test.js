import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const [html,app,sw,manifest,headers,css]=await Promise.all([
 readFile(new URL("../zain-quran/index.html",import.meta.url),"utf8"),
 readFile(new URL("../zain-quran/app.js",import.meta.url),"utf8"),
 readFile(new URL("../zain-quran/sw.js",import.meta.url),"utf8"),
 readFile(new URL("../zain-quran/manifest.webmanifest",import.meta.url),"utf8"),
 readFile(new URL("../_headers",import.meta.url), "utf8"),
 readFile(new URL("../zain-quran/styles.css",import.meta.url),"utf8")
]);
test("Zainab Quran is an installable PWA with learning-first navigation",()=>{
 assert.match(html,/Zainab's Quran Journey/);
 for(const tab of ["home","learn","memorise","studio","progress","parent"])assert.match(html,new RegExp('data-tab="'+tab+'"'));
 assert.match(manifest,/"display":"standalone"/);assert.match(sw,/zainab-quran-v8/);
});
test("Scope is strictly Juz Amma and the requested reciter",()=>{
 assert.match(app,/\/juz\/30\/quran-uthmani/);assert.match(app,/\/juz\/30\/en\.sahih/);
 assert.match(app,/s\.number>=78&&s\.number<=114/);assert.match(app,/verses\.quran\.com\/Alafasy\/mp3/);
});
test("Learning experience has listen, repeat, hide-to-recall and verse navigation",()=>{
 for(const token of ['data-action="play"','data-action="repeat"','data-action="hide"','data-action="previous"','data-action="next"','data-action="practised"'])assert.ok(app.includes(token),token);
});
test("Voice recording is stored locally and no automated Tajweed grade is claimed",()=>{
 assert.match(app,/getUserMedia/);assert.match(app,/MediaRecorder/);assert.match(app,/indexedDB\.open/);assert.match(app,/not uploaded to NISCO/);assert.match(app,/does not automatically grade Tajweed/);
});
test("Memorisation status, goals, achievements and parent review exist",()=>{
 assert.match(app,/state\.progress/);assert.match(app,/state\.goal/);assert.match(app,/count\("memorised"\)/);assert.match(app,/function progress/);assert.match(app,/Confirm memorisation/);
});
test("Security policy permits Quran text, Mishary audio and local microphone use",()=>{
 assert.match(headers,/https:\/\/api\.alquran\.cloud/);assert.match(headers,/https:\/\/verses\.quran\.com/);assert.match(headers,/microphone=\(self\)/);assert.match(headers,/media-src 'self' blob:/);
});
test("Airy blue dashboard and unified play/pause controls are available",()=>{
 assert.match(app,/function syncAudioButtons/);
 assert.match(app,/function toggleAudio/);
 assert.match(app,/data-action="surprise"/);
 assert.match(app,/data-action="daily-review"/);
 assert.match(css,/Airy blue theme/);
});

test("Quranly-inspired continuous Mushaf reader is available",()=>{
 assert.match(app,/function reader\(\)/);
 assert.match(app,/data-action="open-reader"/);
 assert.match(app,/data-reader-ayah=/);
 assert.match(app,/data-action="reader-next"/);
 assert.match(css,/Quranly-inspired focused Mushaf reading view/);
 assert.match(css,/\.mushaf-verses/);
});
