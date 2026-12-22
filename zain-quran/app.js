const API="https://api.alquran.cloud/v1";
const $=s=>document.querySelector(s),view=$("#view"),audio=$("#audio");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

const allowedThemes=["midnight","emerald","amethyst","sand"];
function applyTheme(name){
 const theme=allowedThemes.includes(name)?name:"midnight";
 document.documentElement.dataset.theme=theme;
 try{localStorage.setItem("zain-quran-theme",theme)}catch{}
 document.querySelectorAll("[data-theme-choice]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.themeChoice===theme)));
 const meta=document.querySelector('meta[name="theme-color"]');
 if(meta)meta.content=theme==="sand"?"#f4efe5":theme==="emerald"?"#0b211e":theme==="amethyst"?"#1b172b":"#091d33";
}
function initThemes(){
 let saved="midnight";try{saved=localStorage.getItem("zain-quran-theme")||"midnight"}catch{}
 applyTheme(saved);
 const panel=$("#themePanel"),toggle=$("#themeToggle");
 toggle?.addEventListener("click",()=>{panel.hidden=!panel.hidden;toggle.setAttribute("aria-expanded",String(!panel.hidden))});
 $("#themeClose")?.addEventListener("click",()=>{panel.hidden=true;toggle.setAttribute("aria-expanded","false")});
 panel?.addEventListener("click",e=>{const choice=e.target.closest("[data-theme-choice]");if(!choice)return;applyTheme(choice.dataset.themeChoice);toast(choice.dataset.themeChoice[0].toUpperCase()+choice.dataset.themeChoice.slice(1)+" theme applied");});
}

const defaults={tab:"home",surah:1,ayah:1,lastSurah:1,lastAyah:1,bookmarks:[],read:[],translation:"en.sahih"};
let state={...defaults};
try{state={...defaults,...JSON.parse(localStorage.getItem("zain-quran-v1")||"{}")}}catch{}
let surahs=[],currentAyahs=[];
const stories=window.ZAIN_PROPHET_STORIES||[];
function save(){localStorage.setItem("zain-quran-v1",JSON.stringify(state))}
function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("show");clearTimeout(e.timer);e.timer=setTimeout(()=>e.classList.remove("show"),2800)}
async function api(path){const r=await fetch(API+path);if(!r.ok)throw Error("Content could not be loaded. Check your connection and try again.");const j=await r.json();if(j.code!==200)throw Error(j.status||"Request failed");return j.data}
function header(k,t,p){return '<header class="page-head"><span class="eyebrow">'+k+'</span><h1>'+t+'</h1><p>'+p+'</p></header>'}
function nav(t){state.tab=t;save();render();window.scrollTo({top:0,behavior:"smooth"})}
function home(){const last=surahs.find(s=>s.number===state.lastSurah);return '<section class="hero"><div><span class="eyebrow">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</span><h1>A little time with the Quran.<br><em>A lifetime of light.</em></h1><p>Read, listen, reflect and explore the stories and guidance of Islam.</p><button class="primary" data-tab="quran">Continue reading →</button></div><div class="hero-art" aria-label="Zain Quran Arabic logo"><span lang="ar">القرآن</span><small lang="ar">الكريم</small></div></section><section class="last-read"><div><span class="eyebrow">LAST READ</span><h2>'+esc(last?.englishName||"Al-Fatihah")+'</h2><p>Surah '+state.lastSurah+' · Ayah '+state.lastAyah+'</p></div><button class="round" data-action="resume">→</button></section><div class="section-heading"><div><span class="eyebrow">EXPLORE</span><h2>Continue your journey</h2></div></div><div class="tiles"><button class="tile" data-tab="quran"><span>📖</span><b>Read Quran</b><small>114 Surahs with translation</small></button><button class="tile" data-tab="topics"><span>🌙</span><b>Stories of the Prophets</b><small>Read all 25 Prophet profiles</small></button><button class="tile" data-tab="library"><span>🔖</span><b>My bookmarks</b><small>Return to saved verses</small></button><button class="tile" data-tab="stats"><span>✦</span><b>Reading progress</b><small>Your personal reading journey</small></button></div><section class="quote-card"><span>۞</span><p>And We have certainly made the Quran easy for remembrance, so is there any who will remember?</p><small>Surah Al-Qamar 54:17</small></section>'}
function quranList(filter=""){return surahs.filter(s=>(s.englishName+" "+s.name+" "+s.englishNameTranslation).toLowerCase().includes(filter.toLowerCase())).map(s=>'<button class="surah-row" data-surah="'+s.number+'"><span class="surah-no">'+s.number+'</span><span class="surah-info"><b>'+esc(s.englishName)+'</b><small>'+esc(s.englishNameTranslation)+' · '+s.numberOfAyahs+' Ayahs</small></span><span class="surah-ar" lang="ar">'+esc(s.name)+'</span></button>').join("")}
function quran(){return header("THE HOLY QURAN","Read the Quran","Explore all 114 Surahs with Arabic text and English meaning.")+'<input id="surahSearch" class="search" placeholder="Search Surah name…"><div id="surahList" class="surah-list">'+quranList()+'</div>'}
function reader(){const s=surahs.find(x=>x.number===state.surah);return '<button class="back-link" data-tab="quran">← All Surahs</button>'+header("QURAN READER",esc(s?.englishName||"Surah"),"Surah "+state.surah+" · "+(s?.numberOfAyahs||"")+" Ayahs")+'<div class="reader-tools"><button class="soft-button" data-action="translation">English meaning '+(state.showTranslation===false?"off":"on")+'</button><button class="soft-button" data-action="bookmark-current">☆ Save ayah</button></div><div class="ayah-list">'+currentAyahs.map(a=>'<article class="ayah-card" id="ayah-'+a.numberInSurah+'"><div class="ayah-head"><span>AYAH '+a.numberInSurah+'</span><button data-bookmark="'+a.numberInSurah+'">'+(state.bookmarks.includes(state.surah+":"+a.numberInSurah)?"★":"☆")+'</button></div><p class="arabic" dir="rtl" lang="ar">'+esc(a.text)+'</p>'+(state.showTranslation===false?"":'<p class="translation">'+esc(a.translation||"")+'</p>')+'<div class="ayah-actions"><button data-play="'+a.number+'">▶ Listen</button><button data-mark="'+a.numberInSurah+'">✓ Mark read</button></div></article>').join("")+'</div>'}
function topics(){return header("EXPLORE BY TOPIC","Islamic topics","Read, learn and reflect through carefully organised topics.")+'<button class="topic-feature" data-topic="prophets"><span>۞</span><div><b>Stories of the Prophets</b><small>All 25 Prophets named in the Quran, with reading pages and Quran references</small></div><span>→</span></button><div class="topic-grid">'+[["Aqidah","Foundations of belief","✧"],["Knowledge","Seeking beneficial knowledge","▦"],["Ibadah","Worship and devotion","☾"],["Akhirah","The Hereafter","◇"],["Etiquette & Manners","Character and conduct","❀"],["History & Biographies","People and lessons from the past","⌛"],["Muamalat","Dealings and responsibilities","⚖"],["Family & Social Rights","Rights, care and relationships","⌂"]].map(x=>'<button class="topic-card" data-topic="'+esc(x[0])+'"><span>'+x[2]+'</span><b>'+x[0]+'</b><small>'+x[1]+'</small></button>').join("")+'</div>'}
function storyList(){return '<button class="back-link" data-tab="topics">← Topics</button>'+header("PROPHET STORIES","Stories of the Prophets","Read the Quranic accounts of the Prophets in a calm, chapter-style reading view.")+'<div class="story-note">These readings prioritise what is established in the Quran. Where the Quran gives limited detail, the article says so rather than filling gaps with uncertain reports.</div><div class="story-list">'+stories.map((s,i)=>'<button class="story-row" data-story="'+i+'"><span class="story-number">'+String(i+1).padStart(2,"0")+'</span><span><b>'+esc(s[0])+'</b><small>'+esc(s[1])+'</small></span><span>→</span></button>').join("")+'</div>'}
function storyReferenceButtons(s){const names={"Al-Baqarah":2,"Al-Araf":7,"Ta-Ha":20,"Maryam":19,"Al-Anbiya":21,"Nuh":71,"Al-Muminun":23,"Hud":11,"Al-Ahqaf":46,"Ash-Shams":91,"Al-Anam":6,"As-Saffat":37,"Al-Ankabut":29,"Sad":38,"Yusuf":12,"Ash-Shuara":26,"Saba":34,"Yunus":10,"Al-Imran":3,"An-Nisa":4,"Al-Maidah":5,"Al-Ahzab":33,"Al-Fath":48,"Ad-Duha":93,"Al-Inshirah":94};return s[3].split("·").map(part=>{const m=part.trim().match(/^(.*?)\s+(\d+)(?::(\d+)(?:[–-](\d+))?)?$/);if(!m)return "";const label=part.trim(),surah=+m[2],ayah=+(m[3]||1),end=m[4]?+m[4]:ayah;return '<button class="reference-link" data-ref-surah="'+surah+'" data-ref-ayah="'+ayah+'"><span>'+esc(label)+'</span><small>Read '+(m[3]?(end===ayah?"ayah "+ayah:"ayahs "+ayah+"–"+end):"Surah")+' →</small></button>'}).join("")}
function storyPage(i){const s=stories[i];if(!s)return storyList();const chapters=Array.isArray(s[5])?'<div class="story-chapters">'+s[5].map((chapter,index)=>'<section class="story-chapter"><div class="chapter-topline"><span class="chapter-number">CHAPTER '+String(index+1).padStart(2,"0")+'</span><button class="chapter-audio" data-speak="'+index+'" aria-label="Listen to chapter '+(index+1)+'"><span class="audio-icon">▶</span><span>Listen</span><small>Charon voice</small></button></div><h2>'+esc(chapter[0])+'</h2>'+chapter[1].split("\\n\\n").map(p=>'<p>'+esc(p)+'</p>').join("")+'</section>').join("")+'</div>':'<div class="story-body">'+s[2].split(". ").map(p=>'<p>'+esc(p.trim().replace(/[.]?$/,"."))+'</p>').join("")+'</div>';const sources=Array.isArray(s[6])?'<section class="source-box"><span class="eyebrow">SOURCES AND FURTHER READING</span><p class="reference-intro">This account is a paraphrased reading, not a quotation. Start with the Quran. Classical commentary is used to explain the verses. Hadith references are identified separately.</p><div class="source-list">'+s[6].map(x=>'<a href="'+esc(x[2])+'" target="_blank" rel="noopener noreferrer"><span><b>'+esc(x[0])+'</b><small>'+esc(x[1])+'</small></span><span>↗</span></a>').join("")+'</div></section>':'';return '<button class="back-link" data-topic="prophets">← All Prophet stories</button><article class="story-article"><span class="eyebrow">PROPHET STORY · '+String(i+1).padStart(2,"0")+' OF 25</span><h1>'+esc(s[0])+'</h1><p class="story-subtitle">'+esc(s[1])+'</p>'+chapters+'<section class="reference-box"><span class="eyebrow">READ THE QURANIC PASSAGES</span><p class="reference-intro">Open each cited passage in the Quran reader. Read the verses in context.</p><div class="reference-links">'+storyReferenceButtons(s)+'</div></section>'+sources+'<section class="lesson-box"><span class="eyebrow">LESSONS TO REFLECT ON</span><p>'+esc(s[4])+'</p></section><div class="story-pager">'+(i>0?'<button class="soft-button" data-story="'+(i-1)+'">← Previous</button>':'<span></span>')+(i<stories.length-1?'<button class="primary" data-story="'+(i+1)+'">Next story →</button>':'<button class="primary" data-tab="topics">Finish reading</button>')+'</div></article>'}
function library(){const b=state.bookmarks;return header("YOUR PERSONAL LIBRARY","Saved verses","Your bookmarks are saved on this device.")+(b.length?'<div class="story-list">'+b.map(k=>{const p=k.split(":");const s=surahs.find(x=>x.number===+p[0]);return '<button class="story-row" data-open="'+k+'"><span class="story-number">۞</span><span><b>'+esc(s?.englishName||"Surah "+p[0])+'</b><small>Ayah '+p[1]+'</small></span><span>→</span></button>'}).join("")+'</div>':'<div class="empty"><span>🔖</span><h2>No saved verses yet</h2><p>Open the Quran and tap the star on any ayah to save it here.</p><button class="primary" data-tab="quran">Explore Quran</button></div>')}
function stats(){return header("YOUR JOURNEY","Reading progress","A simple view of the verses you have marked as read.")+'<section class="stat-card"><b>'+state.read.length+'</b><span>Verses marked as read</span></section><section class="stat-card"><b>'+state.bookmarks.length+'</b><span>Saved verses</span></section><p class="helper">Progress is stored locally in this browser. It is not synced between devices.</p><button class="soft-button" data-action="reset">Reset reading progress</button>'}
function render(){document.querySelectorAll(".nav button").forEach(b=>b.classList.toggle("active",b.dataset.tab===state.tab));const pages={home,quran,topics,library,stats};view.innerHTML=pages[state.tab]?.()||home()}
async function openSurah(n,targetAyah=1){state.surah=n;state.ayah=targetAyah;state.lastSurah=n;state.lastAyah=targetAyah;save();view.innerHTML='<div class="loading">Loading Surah…</div>';try{const [ar,en]=await Promise.all([api("/surah/"+n+"/quran-uthmani"),api("/surah/"+n+"/"+state.translation)]);currentAyahs=ar.ayahs.map((a,i)=>({...a,translation:en.ayahs[i]?.text||""}));state.tab="reader";save();render();if(targetAyah>1)setTimeout(()=>$("#ayah-"+targetAyah)?.scrollIntoView({behavior:"smooth",block:"start"}),120)}catch(e){toast(e.message);state.tab="quran";render()}}
async function resume(){await openSurah(state.lastSurah||1);if(state.lastAyah>1)setTimeout(()=>$("#ayah-"+state.lastAyah)?.scrollIntoView(),150)}

let chapterAudioUrl=null,activeSpeakButton=null;
async function speakChapter(button){
 const story=stories[state.story||0],item=story?.[5]?.[Number(button.dataset.speak)];
 if(!item)return;
 if(activeSpeakButton===button&&audio&&!audio.paused){audio.pause();button.querySelector(".audio-icon").textContent="▶";button.querySelectorAll("span")[1].textContent="Listen";activeSpeakButton=null;return;}
 audio.pause();if(chapterAudioUrl){URL.revokeObjectURL(chapterAudioUrl);chapterAudioUrl=null;}
 if(activeSpeakButton){activeSpeakButton.querySelector(".audio-icon").textContent="▶";activeSpeakButton.querySelectorAll("span")[1].textContent="Listen";}
 button.disabled=true;button.querySelectorAll("span")[1].textContent="Preparing…";
 try{
  const response=await fetch("/api/tts",{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({text:item[0]+". "+item[1],voice:"Charon"})});
  const responseText=await response.text();
  let data={};
  if(responseText.trim()){try{data=JSON.parse(responseText);}catch{throw new Error("Voice service returned an invalid response (HTTP "+response.status+"). Check the Cloudflare Pages deployment and Functions logs.");}}
  if(!response.ok)throw new Error(data.error||"Voice service request failed (HTTP "+response.status+").");
  if(!responseText.trim())throw new Error("Voice service returned an empty response (HTTP "+response.status+"). Check that the /api/tts Pages Function is deployed.");
  if(!data.audio)throw new Error("No audio was returned.");
  const src=data.audio;
  if(src.startsWith("data:")||src.startsWith("http"))audio.src=src;
  else{const raw=atob(src);const bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);chapterAudioUrl=URL.createObjectURL(new Blob([bytes],{type:"audio/wav"}));audio.src=chapterAudioUrl;}
  await audio.play();activeSpeakButton=button;button.querySelector(".audio-icon").textContent="Ⅱ";button.querySelectorAll("span")[1].textContent="Playing";
 }catch(error){toast(error.message||"Unable to play this chapter.");button.querySelectorAll("span")[1].textContent="Listen";}
 finally{button.disabled=false;}
}
audio.addEventListener("ended",()=>{if(activeSpeakButton){activeSpeakButton.querySelector(".audio-icon").textContent="▶";activeSpeakButton.querySelectorAll("span")[1].textContent="Listen";activeSpeakButton=null;}});

view.addEventListener("click", async e => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.speak !== undefined) { speakChapter(b); return; }
  if (b.dataset.tab) { nav(b.dataset.tab); return; }
  if (b.dataset.topic) {
    if (b.dataset.topic === "prophets") nav("story-list");
    else toast("More reading articles for this topic will be added in the next content release.");
    return;
  }
  if (b.dataset.story !== undefined) {
    state.story = Number(b.dataset.story);
    state.tab = "story-page";
    save(); render(); window.scrollTo(0, 0); return;
  }
  if (b.dataset.surah) { openSurah(Number(b.dataset.surah)); return; }
  if (b.dataset.refSurah) {
    openSurah(Number(b.dataset.refSurah), Number(b.dataset.refAyah)); return;
  }
  if (b.dataset.open) {
    const parts = b.dataset.open.split(":");
    openSurah(Number(parts[0])).then(() => {
      setTimeout(() => document.getElementById("ayah-" + parts[1])?.scrollIntoView(), 150);
    });
    return;
  }
  if (b.dataset.bookmark) {
    const key = state.surah + ":" + b.dataset.bookmark;
    state.bookmarks = state.bookmarks.includes(key)
      ? state.bookmarks.filter(x => x !== key)
      : [...state.bookmarks, key];
    save(); render(); return;
  }
  if (b.dataset.mark) {
    const key = state.surah + ":" + b.dataset.mark;
    if (!state.read.includes(key)) state.read.push(key);
    state.lastAyah = Number(b.dataset.mark);
    save(); b.textContent = "✓ Read"; toast("Reading progress saved"); return;
  }
  if (b.dataset.play) {
    const number = Number(b.dataset.play);
    audio.src = "https://cdn.islamic.network/quran/audio/128/ar.alafasy/" + number + ".mp3";
    audio.play().catch(() => toast("Audio could not be played. Please try again."));
    return;
  }
  switch (b.dataset.action) {
    case "resume": resume(); break;
    case "translation":
      state.showTranslation = state.showTranslation === false;
      save(); render(); break;
    case "bookmark-current": {
      const key = state.surah + ":" + state.lastAyah;
      if (!state.bookmarks.includes(key)) state.bookmarks.push(key);
      save(); toast("Verse saved to your library"); break;
    }
    case "reset":
      if (confirm("Clear all reading progress and bookmarks on this device?")) {
        state.read = []; state.bookmarks = []; save(); render();
      }
      break;
  }
});
view.addEventListener("input",e=>{if(e.target.id==="surahSearch")$("#surahList").innerHTML=quranList(e.target.value)});
document.querySelectorAll(".nav button").forEach(b=>b.addEventListener("click",()=>nav(b.dataset.tab)));
function renderPage(){if(state.tab==="story-list"){view.innerHTML=storyList();document.querySelectorAll(".nav button").forEach(b=>b.classList.toggle("active",b.dataset.tab==="topics"));return}if(state.tab==="story-page"){view.innerHTML=storyPage(state.story||0);document.querySelectorAll(".nav button").forEach(b=>b.classList.toggle("active",b.dataset.tab==="topics"));return}const pages={home,quran,topics,library,stats,reader};document.querySelectorAll(".nav button").forEach(b=>b.classList.toggle("active",b.dataset.tab===state.tab||(["story-list","story-page"].includes(state.tab)&&b.dataset.tab==="topics")));view.innerHTML=pages[state.tab]?.()||home()}
render=renderPage;
initThemes();
let promptEvent=null;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();promptEvent=e;$("#installBtn").classList.remove("hidden")});$("#installBtn").addEventListener("click",async()=>{if(promptEvent){promptEvent.prompt();await promptEvent.userChoice;promptEvent=null}});
if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(r=>r.update()).catch(()=>{});
async function load(){try{surahs=await api("/surah");if(state.tab==="reader"){await openSurah(state.surah);return}render()}catch(e){view.innerHTML='<section class="empty"><h2>Connect to the internet</h2><p>Quran text is loaded from a Quran data service. Please reconnect and try again.</p><button class="primary" onclick="location.reload()">Try again</button></section>'}}
load();