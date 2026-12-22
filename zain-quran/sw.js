const VERSION="zain-quran-v8";
const PREFIX="zainab-quran-v";
const APP_PATH="/zain-quran/";
const STATIC=["./","./index.html","./styles.css","./app.js","./stories.js","./manifest.webmanifest","./icon.svg"];
self.addEventListener("install",event=>event.waitUntil(caches.open(VERSION).then(cache=>cache.addAll(STATIC)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==VERSION).map(key=>caches.delete(key)));
 await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=="GET"||url.origin!==self.location.origin||!url.pathname.startsWith(APP_PATH))return;
 if(request.mode==="navigate"){
  event.respondWith((async()=>{
   try{const response=await fetch(request,{cache:"no-store"});if(response.ok){const cache=await caches.open(VERSION);await cache.put("./index.html",response.clone())}return response}
   catch{return (await caches.match("./index.html"))||Response.error()}
  })());
  return;
 }
 event.respondWith((async()=>{
  try{
   const response=await fetch(request,{cache:"no-cache"});
   if(response.ok){const cache=await caches.open(VERSION);await cache.put(request,response.clone())}
   return response;
  }catch{return (await caches.match(request))||Response.error()}
 })());
});
