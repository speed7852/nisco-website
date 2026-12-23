const KEY="fir-motherhood-v1";
const byId=id=>document.getElementById(id);
const today=new Date();today.setHours(0,0,0,0);
let data={};try{data=JSON.parse(localStorage.getItem(KEY)||"{}")}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(data));return true}catch(err){console.warn("FIR local save unavailable",err);return false}};
const fmt=d=>new Date(d).toLocaleDateString("en",{day:"numeric",month:"short",year:"numeric"});
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const daysPregnant=()=>{if(!data.lmp)return 0;const [y,m,d]=data.lmp.split("-").map(Number);return Math.floor((today-new Date(y,m-1,d))/86400000)};
const pregnancyWeek=()=>Math.max(1,Math.floor(daysPregnant()/7)+1);
function update(){
 const setup=byId("setup"),dash=byId("dashboard");
 if(!data.lmp){setup.classList.remove("hidden");dash.classList.add("hidden");return}
 setup.classList.add("hidden");dash.classList.remove("hidden");
 const [y,m,d]=data.lmp.split("-").map(Number),start=new Date(y,m-1,d),days=daysPregnant(),due=new Date(start);due.setDate(due.getDate()+280);
 byId("week").textContent=days<0?"Journey not started":Math.floor(days/7)+" weeks "+days%7+" days";
 byId("due").textContent="Estimated due date · "+fmt(due);
 byId("days").textContent=Math.max(0,days)+" days into your journey";
 byId("progress").style.width=Math.max(0,Math.min(100,days/280*100))+"%";
 byId("quick-stats").innerHTML='<button data-page="growth"><b>Week '+pregnancyWeek()+'</b><small>Pregnancy stage</small></button><button data-page="records"><b>'+((data.visits||[]).filter(v=>v.date>=today.toISOString().slice(0,10)).length)+'</b><small>Upcoming visits</small></button><button data-page="health"><b>'+((data.health||[]).length)+'</b><small>Health entries</small></button>';
}
function startJourney(){
 const field=byId("lmp"),value=field.value,status=byId("app-status");
 status.classList.add("hidden");status.textContent="";
 if(!value){field.reportValidity();return}
 const parts=value.split("-").map(Number);
 if(parts.length!==3||parts.some(n=>!Number.isFinite(n))){status.textContent="Please select a valid date.";status.classList.remove("hidden");return}
 const picked=new Date(parts[0],parts[1]-1,parts[2]);picked.setHours(0,0,0,0);
 if(picked.getFullYear()!==parts[0]||picked.getMonth()!==parts[1]-1||picked.getDate()!==parts[2]){status.textContent="Please select a valid calendar date.";status.classList.remove("hidden");return}
 if(picked>today){status.textContent="The last period date cannot be in the future.";status.classList.remove("hidden");return}
 const elapsed=Math.floor((today-picked)/86400000);
 if(elapsed>300){status.textContent="Please check the date. It is more than 300 days ago.";status.classList.remove("hidden");return}
 data.lmp=value;
 try{localStorage.setItem(KEY,JSON.stringify(data))}catch(err){console.warn("FIR storage unavailable",err)}
 try{
  update();
  status.textContent="Your pregnancy dashboard is ready.";
  status.classList.remove("hidden");
  scrollTo({top:0,behavior:"smooth"});
 }catch(err){
  console.error("FIR dashboard error",err);
  status.textContent="The date was selected, but the dashboard could not load. Please refresh this page. If it continues, send us this message.";
  status.classList.remove("hidden");
 }
}
byId("begin-journey").addEventListener("click",startJourney);
byId("setup-form").addEventListener("submit",e=>{e.preventDefault();startJourney()});
if(data.lmp)byId("lmp").value=data.lmp;
update();
byId("settings").onclick=()=>{byId("lmp-edit").value=data.lmp||"";byId("settings-dialog").showModal()};
byId("save-lmp").onclick=()=>{if(byId("lmp-edit").value){data.lmp=byId("lmp-edit").value;byId("lmp").value=data.lmp;save();update();byId("settings-dialog").close()}};
byId("erase").onclick=()=>{if(confirm("Erase all FIR Motherhood entries from this device?")){localStorage.removeItem(KEY);data={};byId("settings-dialog").close();update()}};
const weekText=[
"Your pregnancy is dated from the first day of your last period. Conception usually happens later. Confirm dates with your clinician.",
"Early development begins after conception. You may not notice symptoms yet.",
"The early embryo is developing rapidly. Symptoms differ from person to person.",
"Early structures continue to form. Arrange antenatal care and ask which tests are recommended.",
"Early development continues. Take medicines and supplements only as advised by your clinician.",
"Early structures are developing. Contact your clinician about severe or worrying symptoms.",
"Your baby is growing quickly. Nausea and tiredness can vary widely.",
"Early development continues. Your clinician can explain the timing of scans and screening.",
"Your baby continues to develop. Keep attending recommended antenatal appointments.",
"Major early structures have formed and continue maturing. Individual development varies.",
"Your baby is becoming more active, although you may not feel movement yet.",
"Your first trimester is nearing completion. Discuss screening options with your care team.",
"Your second trimester is approaching. Ask about nutrition, activity and upcoming checks.",
"Growth continues and movement develops. Your own symptoms may change.",
"Your baby continues to grow. Follow your clinician's advice on medicines and activity.",
"Some people begin to feel more energetic. Keep hydration and balanced meals in mind.",
"Your baby's movements continue to develop. It may still be too early to feel them.",
"Your maternity team can discuss the timing of the anatomy scan.",
"Your baby's body continues developing. Ask your clinician about any new symptoms.",
"Some people begin to notice movement around this stage. Timing varies.",
"Your baby's movements may become more noticeable. Learn your maternity unit's advice about movement concerns.",
"Your baby's hearing and movement continue developing. Rest when needed.",
"Your baby continues to grow. Attend your scheduled anatomy and antenatal checks.",
"Your baby is developing steadily. Discuss any pain or symptoms that concern you.",
"Your baby's movements may become more familiar. Ask your clinician how to monitor changes.",
"Growth continues and your body adapts. Keep following your individual care plan.",
"Your baby continues to gain weight. Discuss sleep, posture and activity with your care team.",
"Your third trimester is approaching. Start discussing birth preferences and practical support.",
"Your baby's brain and body continue maturing. Seek advice if movements change.",
"Your baby continues to grow. Ask about vaccinations and tests recommended locally.",
"Your baby's movements should be familiar to you. Contact maternity care promptly if they reduce or change.",
"Your baby continues to mature. Discuss warning signs and when to contact your maternity unit.",
"Your baby is growing and practising movements. Keep your antenatal appointments.",
"Your maternity team can help you prepare for labour and discuss your birth preferences.",
"Your baby's brain and lungs continue maturing. Keep transport and support plans in mind.",
"Your baby continues to gain weight. Ask your clinician about any concerns with movements.",
"Your baby is approaching term. Review your birth plan and hospital arrangements.",
"Your baby continues preparing for birth. Know when and how to contact your maternity unit.",
"Your due date is getting closer. Labour timing varies and the due date is an estimate.",
"Your baby may arrive around this time, but many healthy pregnancies continue beyond the estimated due date."
];
const foodTips=["Choose a variety of vegetables and fruit, whole grains, protein foods and pasteurised dairy.","Wash produce well and keep raw and cooked foods separate.","Avoid raw or undercooked meat, fish and eggs. Follow local guidance on fish choices and mercury.","Choose pasteurised milk and cheese. Avoid unpasteurised dairy products.","Drink water regularly. Ask your clinician if you have been given fluid restrictions.","Limit caffeine according to your maternity clinician's advice and avoid alcohol during pregnancy."];
const urgent="Seek urgent medical assessment for heavy bleeding, severe or persistent abdominal pain, fainting, chest pain, difficulty breathing, severe headache or vision changes. Contact your maternity unit promptly if you are concerned about reduced baby movements later in pregnancy. This app cannot assess emergencies.";
function backButton(){return '<button class="back-button" data-back>← Back to selections</button>'}
function openSection(body){const box=byId("detail");byId("dashboard").classList.add("hidden");byId("welcome").classList.add("hidden");document.querySelector("nav").classList.add("nav-hidden");box.classList.remove("hidden");box.innerHTML=backButton()+body;box.querySelector("[data-back]").onclick=()=>{box.classList.add("hidden");byId("dashboard").classList.remove("hidden");byId("welcome").classList.remove("hidden");document.querySelector("nav").classList.remove("nav-hidden");scrollTo({top:0,behavior:"smooth"})};scrollTo({top:0,behavior:"smooth"});return box}
function section(name){
 if(name==="faith")return openSection('<span class="eyebrow">FAITH & REMEMBRANCE</span><h2>Du’as for your journey</h2><p class="muted">Take a quiet moment for prayer and reflection.</p><div class="feature-card"><span class="eyebrow">QUR’AN 37:100</span><div class="arabic" dir="rtl" lang="ar">رَبِّ هَبْ لِي مِنَ الصَّالِحِينَ</div><p>My Lord, grant me a righteous child.</p></div><div class="feature-card"><span class="eyebrow">QUR’AN 25:74</span><div class="arabic" dir="rtl" lang="ar">رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ</div><p>Our Lord, grant us from our spouses and offspring comfort to our eyes.</p></div><div class="feature-card"><b>Daily remembrance</b><p>Make du’a in your own words, read what is easy, and ask Allah for strength, wellbeing and a righteous family.</p></div>');
 if(name==="growth"){const w=pregnancyWeek(),idx=Math.min(39,Math.max(0,w-1));return openSection('<span class="eyebrow">YOUR BABY’S JOURNEY</span><h2>Week '+w+' of 40</h2><div class="growth-hero"><span class="eyebrow">ESTIMATED PREGNANCY STAGE</span><strong>'+Math.max(0,daysPregnant())+' days elapsed</strong><p>Estimated due date is calculated as 280 days from LMP. Ultrasound dating and your clinician’s assessment take priority.</p></div><div class="feature-card"><b>This week</b><p>'+weekText[idx]+'</p></div><div class="feature-card"><b>What to discuss at your next visit</b><p>Ask which checks are due at your stage, what symptoms to expect and when to contact your maternity unit.</p></div><div class="feature-card"><b>Important</b><p>Development varies. This app cannot measure growth, estimate fetal weight or assess fetal health.</p></div>')}
 if(name==="care")return openSection('<span class="eyebrow">GENTLE DAILY HABITS</span><h2>Care for yourself</h2><p class="muted">A simple checklist. Tick what feels manageable today.</p>'+checklist("care",["Drink water regularly","Eat varied, balanced meals","Take only clinician-recommended supplements","Make time for rest","Follow my maternity appointments","Ask for help when I need it"])+'<div class="feature-card"><b>Warning signs</b><p>'+urgent+'</p></div>');
 if(name==="health"){const box=openSection('<span class="eyebrow">YOUR WELLBEING LOG</span><h2>Health tracker</h2><p class="muted">Record values given or measured by your care team. Do not use app entries to diagnose or change treatment.</p><form id="health-form" class="feature-card"><label>Date</label><input name="date" type="date" value="'+today.toISOString().slice(0,10)+'" required><label>Weight (kg), optional</label><input name="weight" type="number" step="0.1" min="0" placeholder="e.g. 62.5"><label>Blood pressure, optional</label><input name="bp" placeholder="e.g. 110/70"><label>Symptoms or notes</label><textarea name="symptoms" placeholder="How are you feeling today?"></textarea><button class="primary">Save health entry</button></form><div id="health-list"></div><div class="feature-card"><b>Safety</b><p>'+urgent+'</p></div>');const list=box.querySelector("#health-list");const draw=()=>{list.innerHTML="";(data.health||[]).slice().reverse().forEach((v,i)=>{const el=document.createElement("div");el.className="feature-card";const title=document.createElement("b");title.textContent=fmt(v.date);const p=document.createElement("p");p.textContent=["Weight "+(v.weight||"not entered"),"BP "+(v.bp||"not entered"),v.symptoms].filter(Boolean).join(" · ");const del=document.createElement("button");del.className="small-action";del.textContent="Delete entry";del.onclick=()=>{data.health.splice(data.health.length-1-i,1);save();draw()};el.append(title,p,del);list.append(el)})};draw();box.querySelector("#health-form").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);data.health=data.health||[];data.health.push({date:f.get("date"),weight:f.get("weight"),bp:f.get("bp"),symptoms:f.get("symptoms")});save();e.target.reset();draw()};return box}
 if(name==="records"){const box=openSection('<span class="eyebrow">YOUR MATERNITY VISITS</span><h2>Appointments & medical notes</h2><p class="muted">Track visit dates and questions. Do not upload sensitive reports to this public static app.</p><form id="visit-form" class="feature-card"><label>Appointment date</label><input name="date" type="date" required><label>Clinic or clinician, optional</label><input name="clinic" placeholder="Clinic name"><label>Questions and notes</label><textarea name="note" placeholder="Questions to ask or instructions received"></textarea><button class="primary">Save appointment</button></form><div id="visit-list"></div>');const list=box.querySelector("#visit-list");const draw=()=>{list.innerHTML="";(data.visits||[]).slice().sort((a,b)=>a.date.localeCompare(b.date)).forEach((v,i)=>{const el=document.createElement("div");el.className="feature-card";const title=document.createElement("b");title.textContent=fmt(v.date);const p=document.createElement("p");p.textContent=[v.clinic,v.note].filter(Boolean).join(" · ")||"Appointment";const del=document.createElement("button");del.className="small-action";del.textContent="Remove";del.onclick=()=>{data.visits.splice(data.visits.indexOf(v),1);save();draw()};el.append(title,p,del);list.append(el)})};draw();box.querySelector("#visit-form").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);data.visits=data.visits||[];data.visits.push({date:f.get("date"),clinic:f.get("clinic"),note:f.get("note")});save();e.target.reset();draw()};return box}
 if(name==="medicines"){const box=openSection('<span class="eyebrow">MEDICINE ORGANISER</span><h2>My prescribed medicines</h2><p class="muted">Record only medicines and doses prescribed or approved by your clinician. This is a log, not a prescribing tool or reliable alarm service.</p><form id="med-form" class="feature-card"><label>Medicine name</label><input name="name" required placeholder="Name as written on prescription"><label>Clinician's instructions</label><input name="instructions" placeholder="Dose and timing exactly as prescribed"><label>Reminder time, optional</label><input name="time" type="time"><button class="primary">Add medicine</button></form><div id="med-list"></div>');const list=box.querySelector("#med-list");const draw=()=>{list.innerHTML="";(data.medicines||[]).forEach(m=>{const el=document.createElement("div");el.className="feature-card";const b=document.createElement("b");b.textContent=m.name;const p=document.createElement("p");p.textContent=[m.instructions,m.time].filter(Boolean).join(" · ");const del=document.createElement("button");del.className="small-action";del.textContent="Remove";del.onclick=()=>{data.medicines=data.medicines.filter(x=>x!==m);save();draw()};el.append(b,p,del);list.append(el)})};draw();box.querySelector("#med-form").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);data.medicines=data.medicines||[];data.medicines.push({name:f.get("name"),instructions:f.get("instructions"),time:f.get("time")});save();e.target.reset();draw()};return box}
 if(name==="nutrition")return openSection('<span class="eyebrow">NOURISHMENT</span><h2>Pregnancy nutrition guide</h2><p class="muted">General food-safety and balanced eating reminders. Your needs may differ if you have a medical condition or dietary restriction.</p>'+foodTips.map((x,i)=>'<div class="feature-card"><b>'+["Balanced variety","Wash and handle food safely","Cook foods thoroughly","Choose pasteurised foods","Hydration","Caffeine and alcohol"][i]+'</b><p>'+x+'</p></div>').join("")+'<div class="feature-card"><b>Personal nutrition plan</b><p>Ask your maternity clinician about iron, folic acid, vitamin D, calcium, iodine and any supplements appropriate for you. Do not start or stop supplements based on this guide.</p></div>');
 if(name==="journal"){const box=openSection('<span class="eyebrow">YOUR PRIVATE MOMENTS</span><h2>Pregnancy journal</h2><p class="muted">Your writing stays in this browser on this device.</p><div class="feature-card"><label for="note">Today’s note</label><textarea id="note" placeholder="Dear little one...">'+esc(data.note||"")+'</textarea><button class="primary" id="save-note">Save my memory</button><p id="saved" class="muted"></p></div>');box.querySelector("#save-note").onclick=()=>{data.note=box.querySelector("#note").value;save();box.querySelector("#saved").textContent="Saved on this device"};return box}
 if(name==="birth")return openSection('<span class="eyebrow">PREPARING TO MEET YOUR BABY</span><h2>Birth preparation</h2><p class="muted">Work through this checklist with your family and maternity team.</p>'+checklist("birth",["Discuss birth preferences with my maternity team","Choose a birth support person","Plan transport to the hospital","Prepare maternity records and identification","Pack comfortable clothes and toiletries","Prepare newborn clothes and essentials","Arrange support for the first days at home"])+'<div class="feature-card"><b>Your birth plan is a conversation</b><p>Discuss birth setting, pain relief, when to go to hospital and any individual needs with your maternity clinician.</p></div>');
 if(name==="postpartum")return openSection('<span class="eyebrow">THE FOURTH TRIMESTER</span><h2>After delivery</h2><p class="muted">Prepare support for recovery and newborn care. This is a planning space, not a medical record.</p>'+checklist("postpartum",["Arrange help with meals and household tasks","Keep maternity and emergency contacts accessible","Discuss feeding support before discharge","Prepare a safe sleep space for baby","Plan postpartum follow-up for mother","Ask about newborn checks and vaccinations"])+'<div class="feature-card"><b>Seek urgent help after birth</b><p>Heavy bleeding, chest pain, difficulty breathing, severe headache, fainting, fever or thoughts of harming yourself or your baby need urgent professional help.</p></div>');
}
function checklist(key,items){const selected=data[key]||[];const box='<div class="checklist">'+items.map((x,i)=>'<label class="check-row"><input type="checkbox" data-list="'+key+'" data-index="'+i+'" '+(selected.includes(i)?"checked":"")+'><span>'+x+'</span></label>').join("")+'</div>';return box}
document.addEventListener("change",e=>{const el=e.target;if(el.matches("[data-list]")){const key=el.dataset.list,i=Number(el.dataset.index),set=new Set(data[key]||[]);el.checked?set.add(i):set.delete(i);data[key]=[...set];save()}});
document.addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(!b)return;if(b.dataset.page==="home"){byId("detail").classList.add("hidden");byId("dashboard").classList.remove("hidden");byId("welcome").classList.remove("hidden");document.querySelector("nav").classList.remove("nav-hidden");scrollTo({top:0,behavior:"smooth"})}else section(b.dataset.page)});
if("serviceWorker"in navigator&&location.protocol!=="file:")addEventListener("load",()=>navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(r=>r.update()).catch(err=>console.warn("FIR service worker update unavailable",err)));
