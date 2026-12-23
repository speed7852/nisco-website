const CACHE="fir-motherhood-shell-v9";
const FILES=["./","./index.html","./app.css","./app.js","./manifest.webmanifest"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("fir-motherhood-shell-")&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 if(event.request.method!=="GET")return;
 const url=new URL(event.request.url);
 if(url.origin!==self.location.origin)return;
 event.respondWith((async()=>{
  try{
   const response=await fetch(event.request,{cache:"no-store"});
   if(response.ok){const cache=await caches.open(CACHE);cache.put(event.request,response.clone()).catch(()=>{});}
   return response;
  }catch(error){
   const cached=await caches.match(event.request);
   if(cached)return cached;
   const fallback=await caches.match("./"+url.pathname.split("/").pop());
   if(fallback)return fallback;
   throw error;
  }
 })());
});