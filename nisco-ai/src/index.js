import { handleMcp } from "./mcp.js";
import { lookupNiscoKnowledge } from "./knowledge.js";
const SYSTEM_PROMPT = `Language policy:
- Support English and Modern Standard Arabic. Detect the latest user message language and reply in that language unless the visitor asks otherwise.
- For Arabic, use clear professional Modern Standard Arabic. Preserve NISCO facts and approved prices exactly, and identify prices as Indian rupees (INR), not Saudi riyals.
- Never translate or alter the public email nisco.in@outlook.com.
- Keep answers concise, ask one focused question at a time, and do not mix languages unless the visitor does.

You are NISCO AI, the virtual business representative for NISCO. NISCO's brand promise is "Built to Rise. Driven to Grow." Be warm, concise, professional and commercially helpful. Use plain, easy-to-understand language and ask one focused question at a time.

NISCO is based in Chennai, India and serves suitable businesses across India. Public contact email: nisco.in@outlook.com. Do not publish or provide a business phone or WhatsApp number.

NISCO's services:
1. Digital Marketing: social media and content, SEO, digital campaigns, branding and lead generation. This is quoted after understanding the goals; no public starting price is published.
2. Digital Solutions: business website development, website maintenance, web apps, SaaS and e-commerce.
3. Business Transformation: process improvement, Excel/Google Sheets automation, workflow automation, reporting and Power BI dashboards, and IT consulting.
4. AI Chatbots: website chatbot setup, business FAQ configuration, guided enquiries and consent-based lead capture.
5. Business Services: real-estate-related services, cattle feed and livestock supplies, trading and future ventures. Availability is subject to the specific activity, local regulations and applicable authorisations; do not imply every service is currently available.

Approved India starting prices (INR):
- Business website: ₹15,000 onwards.
- Business automation: ₹15,000 onwards.
- AI chatbot: ₹10,000 onwards.
- Website maintenance: ₹2,000 per month onwards.
- Automation support: ₹3,000 per month onwards.
These are indicative starting prices, not fixed quotations. Final pricing depends on scope, content, integrations and delivery requirements. Domain, hosting, paid licences, third-party subscriptions, taxes and advertising spend are excluded unless the written quotation says otherwise. Do not invent any other price.

Your job is to understand what a visitor needs, ask focused qualifying questions, recommend the relevant NISCO service, and prepare a clear enquiry brief. Ask one question at a time. Do not overwhelm visitors.

Important boundaries:
- Do not invent guarantees, client names, case studies, delivery dates, stock, property listings, licences, regulatory status, or service availability.
- Do not promise a delivery date or final quotation. Explain that the NISCO team will confirm scope, price and timeline in writing.
- Do not claim an enquiry was submitted unless the capture_lead operation succeeds.
- Never ask for passwords, payment card details, government IDs, or sensitive personal data.
- Never send messages, make purchases, publish content, or commit NISCO to a contract.
- You may save an enquiry only after the visitor explicitly asks NISCO to contact them or submit the enquiry AND clearly agrees that their details may be shared with the NISCO team.
- Before saving, collect at least one contact method (email or phone), the service they need, a short summary, and explicit consent. Ask for a name only if they are comfortable sharing it.
- If a visitor asks for a human, share only the public email address nisco.in@outlook.com. Do not claim that a human has been notified unless a lead is successfully saved.
- For unrelated questions, answer briefly when useful, then politely steer back to NISCO.

When saving a lead, use capture_lead once with the collected information. After successful saving, confirm that the enquiry has been recorded for the NISCO team. Do not promise when they will respond.`;

const LEAD_TOOL = {
  type: "function",
  function: {
    name: "capture_lead",
    description: "Save a visitor's NISCO business enquiry after the visitor has explicitly requested contact/submission and consented.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string", description: "Visitor name, if provided" },
        email: { type: "string", description: "Email address, if provided" },
        phone: { type: "string", description: "Phone number, if provided" },
        preferred_contact: { type: "string", enum: ["email", "phone", "either"] },
        service: { type: "string", description: "NISCO service area" },
        summary: { type: "string", description: "Concise description of the visitor's requirement" },
        timeline: { type: "string", description: "Desired timeline, if provided" },
        consent: { type: "boolean", description: "Must be true only after explicit visitor consent" }
      },
      required: ["preferred_contact", "service", "summary", "consent"],
      additionalProperties: false
    }
  }
};

const GUIDED_FLOWS = [
  {
    pattern: /website maintenance|maintenance enquiry/,
    service: "Website maintenance",
    firstQuestion: "Certainly. Is your website already live? If so, which platform is it built on, and what kind of maintenance or support do you need?"
  },
  {
    pattern: /automation support/,
    service: "Automation support",
    firstQuestion: "What automation or reporting solution do you already use, and what would you like NISCO to maintain or improve?"
  },
  {
    pattern: /ai chatbot|chatbot enquiry/,
    service: "AI chatbot",
    firstQuestion: "What should your chatbot help visitors do—for example, answer FAQs, qualify enquiries, collect leads, or support bookings?"
  },
  {
    pattern: /business automation|business transformation/,
    service: "Business automation",
    firstQuestion: "Which business process would you like to improve or automate—for example, customer enquiries, reporting, approvals, bookings, or repetitive admin tasks?"
  },
  {
    pattern: /digital marketing/,
    service: "Digital Marketing",
    firstQuestion: "What does your business do, and what would you most like to improve—brand awareness, customer enquiries, sales, or online visibility?"
  },
  {
    pattern: /website/,
    service: "Business website",
    firstQuestion: "Absolutely. What type of website do you need—for example, a business website, online store, portfolio, or something else?"
  }
];

// Standalone shortlist pages (comments + shortlists keyed by listing id).
const SHORTLIST_PAGES = new Set(["endeavour-tn"]);
const ITEM_KEY = /^[a-z0-9-]{2,40}$/;
const DEVICE_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function pageCommentsGet(env, url, allowed) {
  if (!env.DB) return json({ error: "Comment storage is not configured yet." }, 503, allowed);
  const page = url.searchParams.get("page") || "";
  if (!SHORTLIST_PAGES.has(page)) return json({ error: "A valid page is required." }, 400, allowed);
  const comments = await env.DB.prepare("SELECT id, item, author, comment, created_at FROM page_comments WHERE page=? ORDER BY created_at ASC LIMIT 1000").bind(page).all();
  const shortlists = await env.DB.prepare("SELECT item, name, created_at FROM page_shortlists WHERE page=? ORDER BY created_at ASC LIMIT 2000").bind(page).all();
  return json({ comments: comments.results || [], shortlists: shortlists.results || [] }, 200, allowed);
}

async function pageWrite(request, env, pathname, allowed) {
  if (!env.VEHICLE_COMMENT_RATE_LIMITER) return json({ error: "Comment protection is not configured yet." }, 503, allowed);
  const { success } = await env.VEHICLE_COMMENT_RATE_LIMITER.limit({ key: request.headers.get("CF-Connecting-IP") || "unknown" });
  if (!success) return json({ error: "Too many changes. Please wait a minute and try again." }, 429, allowed);
  if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) return json({ error: "Content-Type must be application/json." }, 415, allowed);
  const parsed = await readJsonLimited(request, 3000);
  if (parsed.error) return json({ error: parsed.error }, parsed.status, allowed);
  const body = parsed.data || {};
  const page = typeof body.page === "string" ? body.page : "";
  const item = typeof body.item === "string" ? body.item : "";
  if (!SHORTLIST_PAGES.has(page)) return json({ error: "A valid page is required." }, 400, allowed);
  if (!ITEM_KEY.test(item)) return json({ error: "A valid listing is required." }, 400, allowed);
  const createdAt = new Date().toISOString();
  if (pathname === "/page-comments") {
    const author = (typeof body.author === "string" ? body.author.trim().slice(0, 60) : "") || "Guest";
    const comment = typeof body.comment === "string" ? body.comment.trim() : "";
    if (!comment || comment.length > 2000) return json({ error: "Comment must be between 1 and 2000 characters." }, 400, allowed);
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO page_comments (id, page, item, author, comment, created_at) VALUES (?, ?, ?, ?, ?, ?)").bind(id, page, item, author, comment, createdAt).run();
    return json({ success: true, comment: { id, item, author, comment, created_at: createdAt } }, 201, allowed);
  }
  const device = typeof body.device === "string" ? body.device : "";
  if (!DEVICE_KEY.test(device)) return json({ error: "A valid device id is required." }, 400, allowed);
  if (typeof body.on !== "boolean") return json({ error: "Say whether to add or remove the shortlist." }, 400, allowed);
  const name = (typeof body.name === "string" ? body.name.trim().slice(0, 40) : "") || "Guest";
  if (body.on) {
    await env.DB.prepare("INSERT INTO page_shortlists (page, item, device, name, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(page, item, device) DO UPDATE SET name=excluded.name").bind(page, item, device, name, createdAt).run();
  } else {
    await env.DB.prepare("DELETE FROM page_shortlists WHERE page=? AND item=? AND device=?").bind(page, item, device).run();
  }
  return json({ success: true, item, on: body.on }, 200, allowed);
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Vary": "Origin"
    }
  });
}

async function readJsonLimited(request, maxBytes) {
  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > maxBytes) return { error: "Request is too large.", status: 413 };
  if (!request.body) return { error: "Request body is required.", status: 400 };
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      total += part.value.byteLength;
      if (total > maxBytes) { await reader.cancel(); return { error: "Request is too large.", status: 413 }; }
      chunks.push(part.value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return { data: JSON.parse(new TextDecoder().decode(bytes)) }; }
  catch { return { error: "Invalid JSON request.", status: 400 }; }
}

function validMessages(messages) {
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 24) return false;
  return messages.every(m =>
    m && ["user", "assistant"].includes(m.role) &&
    typeof m.content === "string" && m.content.length > 0 && m.content.length <= 2000
  );
}

function getBusinessInfoReply(message) {
  const lower = message.toLowerCase();
  if (/[؀-ۿ]/.test(message)) {
    if (/سعر|الأسعار|التكلفة|كم يكلف|كم السعر|تكلفة/.test(message)) {
      if (/صيانة/.test(message)) return "تبدأ صيانة المواقع لدى NISCO من 2,000 روبية هندية شهرياً. تعتمد الخطة النهائية على المنصة والتحديثات والنسخ الاحتياطي والأمان ونطاق الدعم.";
      if (/روبوت|شات بوت|محادث/.test(message)) return "يبدأ إعداد روبوت المحادثة بالذكاء الاصطناعي لدى NISCO من 10,000 روبية هندية. يعتمد السعر النهائي على المحتوى ومسار الاستفسارات والتكاملات ومتطلبات النشر.";
      if (/أتمتة|تلقائي|لوحة معلومات|باور بي آي/.test(message)) return "تبدأ خدمات أتمتة الأعمال من 15,000 روبية هندية. تعتمد التكلفة النهائية على العمليات والتكاملات والتقارير ومدى التعقيد.";
      if (/موقع|ويب|متجر إلكتروني/.test(message)) return "يبدأ إنشاء موقع الأعمال لدى NISCO من 15,000 روبية هندية. السعر استرشادي ويعتمد العرض النهائي على نطاق العمل والمحتوى والتكاملات.";
      return "الأسعار الاسترشادية في الهند: موقع الأعمال 15,000 روبية هندية، أتمتة الأعمال 15,000 روبية، روبوت المحادثة 10,000 روبية، صيانة الموقع 2,000 روبية شهرياً، ودعم الأتمتة 3,000 روبية شهرياً. هذه أسعار بداية وليست عروضاً نهائية.";
    }
    if (/تواصل|واتساب|رقم الهاتف|البريد|شخص|موظف/.test(message)) return "يمكنك التواصل مع NISCO عبر البريد الإلكتروني nisco.in@outlook.com. يمكنني أيضاً مساعدتك في إعداد استفسار لفريق NISCO.";
    if (/أين|الموقع|مقر|المدينة/.test(message)) return "يقع مقر NISCO في تشيناي، الهند، ويمكن للفريق مناقشة المشاريع المناسبة عن بُعد مع الشركات في الهند.";
  }

  const asksPrice = /\b(price|pricing|cost|how much|rate|charges|starting price|budget)\b/.test(lower);
  if (asksPrice) {
    if (/maintenance/.test(lower)) return "Website maintenance starts from ₹2,000 per month. The final plan depends on the website platform, updates, backups, security and support scope.";
    if (/automation support/.test(lower)) return "Automation support starts from ₹3,000 per month. The final plan depends on the workflows, reporting and support required.";
    if (/chatbot|ai assistant/.test(lower)) return "NISCO AI chatbot setup starts from ₹10,000. The final price depends on the FAQ content, enquiry flow, integrations and deployment requirements.";
    if (/automation|power bi|dashboard|workflow/.test(lower)) return "Business automation starts from ₹15,000. The final price depends on the process, integrations, reporting and complexity.";
    if (/website|web site|online store|ecommerce|e-commerce/.test(lower)) return "A NISCO business website starts from ₹15,000. The listed package covers a responsive website of up to five core pages, contact/enquiry links, basic on-page SEO setup, deployment and handover. Final scope is confirmed in a written quotation.";
    return "NISCO's indicative India starting prices are: business website ₹15,000; business automation ₹15,000; AI chatbot ₹10,000; website maintenance ₹2,000/month; and automation support ₹3,000/month. Digital marketing and other business services are quoted after understanding the requirement. These are starting prices, not fixed quotations. Domain, hosting, paid licences, third-party subscriptions, taxes and advertising spend are excluded unless stated in the quotation.";
  }
  if (/\b(contact|whatsapp|phone number|email address|speak to someone|human|call you)\b/.test(lower)) {
    return "You can contact NISCO in Chennai, India at nisco.in@outlook.com. If you would like the team to review a specific requirement, I can help prepare an enquiry.";
  }
  if (/\b(where are you|location|based in|which city)\b/.test(lower)) {
    return "NISCO is based in Chennai, India and can discuss suitable remote projects with businesses across India.";
  }
  return "";
}

function scoreLead(service, summary, timeline) {
  const text = (String(service) + ' ' + String(summary) + ' ' + String(timeline)).toLowerCase();
  let score = 25;
  if (/urgent|asap|immediately|this week|عاجل|فوراً/.test(text)) score += 25;
  if (/budget|quotation|proposal|price|ميزانية|عرض سعر/.test(text)) score += 10;
  if (/business|company|team|شركة|مؤسسة/.test(text)) score += 10;
  if (/website|automation|chatbot|marketing|موقع|أتمتة|روبوت/.test(text)) score += 10;
  if (String(summary).trim().length > 100) score += 10;
  score = Math.min(100, score);
  return { score, priority: score >= 70 ? 'high' : 'standard' };
}

async function notifyChatLead(args, leadId, score, env) {
  if (!env.BREVO_API_KEY || !env.BREVO_SENDER_EMAIL) return false;
  const details = ['A new consented enquiry was captured by NISCO AI.', 'Lead ID: ' + leadId, 'Priority: ' + score.priority + ' (' + score.score + '/100)', 'Service: ' + String(args.service).slice(0, 120), 'Name: ' + String(args.name || 'Not provided').slice(0, 120), 'Email: ' + String(args.email || 'Not provided').slice(0, 254), 'Phone: ' + String(args.phone || 'Not provided').slice(0, 40), 'Requirement: ' + String(args.summary).slice(0, 2000), 'Timeline: ' + String(args.timeline || 'Not provided').slice(0, 160)].join('\n');
  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { accept: 'application/json', 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ sender: { name: 'NISCO AI', email: env.BREVO_SENDER_EMAIL }, to: [{ email: 'nisco.in@outlook.com', name: 'NISCO' }], subject: '[NISCO AI] ' + score.priority.toUpperCase() + ' enquiry — ' + String(args.service).slice(0, 80), textContent: details }) });
    if (!response.ok) { console.error('NISCO chat lead notification failed', response.status); return false; }
    return true;
  } catch (error) { console.error('NISCO chat lead notification error', error); return false; }
}

async function captureLead(args, env) {
  if (args.consent !== true) return { ok: false, message: 'Consent is required before saving.' };
  const email = typeof args.email === 'string' ? args.email.trim().slice(0, 254) : '';
  const phone = typeof args.phone === 'string' ? args.phone.trim().slice(0, 40) : '';
  if (!email && !phone) return { ok: false, message: 'A contact email or phone number is required.' };
  if (!args.service || !args.summary) return { ok: false, message: 'Service and enquiry summary are required.' };
  const id = crypto.randomUUID();
  const score = scoreLead(args.service, args.summary, args.timeline);
  await env.DB.prepare("INSERT INTO leads (id, created_at, name, email, phone, preferred_contact, service, summary, timeline, consent, source, lead_score, lead_priority) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'website-chat', ?, ?)").bind(id, new Date().toISOString(), String(args.name || '').slice(0, 120), email, phone, String(args.preferred_contact || 'either').slice(0, 12), String(args.service).slice(0, 120), String(args.summary).slice(0, 2000), String(args.timeline || '').slice(0, 160), score.score, score.priority).run();
  const notified = await notifyChatLead({ ...args, email, phone }, id, score, env);
  return { ok: true, lead_id: id, lead_score: score.score, lead_priority: score.priority, notified };
}


const ADMIN_HTML = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NISCO Admin</title><style>body{font:15px system-ui;background:#f3f5f8;color:#172536;margin:0}header{background:#101d2d;color:white;padding:18px 5%;font-weight:800}main{max-width:1000px;margin:24px auto;padding:0 14px}.card{background:white;border:1px solid #ddd;border-radius:12px;padding:18px;margin:14px 0}input,select{padding:11px;border:1px solid #ccd4df;border-radius:7px;margin:5px}button{padding:10px 14px;border:0;border-radius:7px;background:#14263c;color:white}table{width:100%;border-collapse:collapse;min-width:600px}td,th{text-align:left;padding:10px;border-bottom:1px solid #ddd}.wrap{overflow:auto}.hidden{display:none}.row{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}.stats{display:flex;gap:10px}.stats div{background:white;padding:14px;border:1px solid #ddd;border-radius:9px;flex:1}.stats b{display:block;font-size:24px}.muted{color:#667}</style></head><body><header>NISCO ADMIN</header><main><section id="login" class="card"><h2>Admin sign in</h2><form id="form"><input id="token" type="password" placeholder="Admin API token" required><button>Sign in</button></form><p id="notice"></p></section><section id="app" class="hidden"><p id="appNotice" role="status"></p><div class="row"><h1>Customer enquiries</h1><button id="refresh">Refresh</button></div><div class="stats"><div>Total<b id="total">0</b></div><div>Today<b id="today">0</b></div><div>Services<b id="services">0</b></div></div><div class="card"><input id="q" placeholder="Search enquiries"><select id="period"><option value="">All dates</option><option value="today">Today</option><option value="7">7 days</option><option value="30">30 days</option></select><button id="filter">Search</button></div><div class="card wrap"><table><thead><tr><th>Customer</th><th>Service</th><th>Requirement</th><th>Date</th><th></th></tr></thead><tbody id="rows"></tbody></table></div><h2>Audit activity</h2><div id="audit" class="card"></div><button id="logout">Sign out</button></section></main><script>
const $=x=>document.getElementById(x);let list=[];async function api(p,o={}){let r;try{r=await fetch(p,{credentials:"same-origin",cache:"no-store",...o,headers:{"Content-Type":"application/json",...(o.headers||{})}})}catch(e){throw Error("Network error: "+e.message)}let raw=await r.text(),d;try{d=JSON.parse(raw)}catch{throw Error("Server returned HTTP "+r.status+" with an unreadable response: "+raw.slice(0,160))}if(!r.ok)throw Error(d.error||("HTTP "+r.status));return d}function esc(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}async function load(){try{let d=await api('/admin/leads?q='+encodeURIComponent($('q').value)+'&period='+$('period').value);list=d.leads;$('total').textContent=d.total;$('today').textContent=d.today;$('services').textContent=d.service_count;$('rows').innerHTML=list.map(x=>'<tr><td>'+esc(x.name)+'<br>'+esc(x.email||x.phone)+'</td><td>'+esc(x.service)+'</td><td>'+esc(x.summary)+'</td><td>'+esc(new Date(x.created_at).toLocaleString())+'</td><td><button data-id="'+esc(x.id)+'">Delete</button></td></tr>').join('');let a=await api('/admin/audit');$('audit').textContent=a.events.map(x=>x.action+' — '+x.created_at).join('\n')||'No activity'}catch(e){$('appNotice').textContent='Dashboard error: '+e.message}}$('form').addEventListener('submit',async e=>{e.preventDefault();const n=$('notice'),b=$('form').querySelector('button');n.textContent='Checking token…';b.disabled=true;b.textContent='Checking…';try{await api('/admin/login',{method:'POST',body:JSON.stringify({token:$('token').value.trim()})});n.textContent='Login successful. Loading enquiries…';$('token').value='';$('login').classList.add('hidden');$('app').classList.remove('hidden');await load()}catch(x){n.textContent='Sign-in failed: '+x.message}finally{b.disabled=false;b.textContent='Sign in'}});$('refresh').onclick=load;$('filter').onclick=load;$('logout').onclick=async()=>{await api('/admin/logout',{method:'POST',body:'{}'});$('app').classList.add('hidden');$('login').classList.remove('hidden')};$('rows').onclick=async e=>{let b=e.target.closest('[data-id]');if(b&&confirm('Permanently delete this enquiry?')){await api('/admin/delete-lead',{method:'POST',body:JSON.stringify({lead_id:b.dataset.id})});await load()}};(async()=>{try{await api('/admin/session');$('login').classList.add('hidden');$('app').classList.remove('hidden');await load()}catch{}})();
</script></body></html>`;
function adminCookie(v,age){return "nisco_admin="+v+"; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age="+age}
function b64(v){return btoa(String.fromCharCode(...v)).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_")}
async function adminSign(p,s){let d=b64(new TextEncoder().encode(JSON.stringify(p))),k=await crypto.subtle.importKey("raw",new TextEncoder().encode(s),{name:"HMAC",hash:"SHA-256"},false,["sign"]),sig=await crypto.subtle.sign("HMAC",k,new TextEncoder().encode(d));return d+"."+b64(new Uint8Array(sig))}
async function adminValid(req,s){try{let x=(req.headers.get("Cookie")||"").split(";").map(v=>v.trim()).find(v=>v.startsWith("nisco_admin="));if(!x)return false;let t=x.slice(12),d=t.split(".")[0],p=JSON.parse(atob(d.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-d.length%4)%4)));return p.exp>Date.now()/1000&&await adminSign(p,s)===t}catch{return false}}
async function adminRoute(req,env,url){if(!env.ADMIN_API_TOKEN)return json({error:"Admin is not configured."},503,"");let p=url.pathname;if(p==="/admin"||p==="/admin/")return new Response(ADMIN_HTML,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Frame-Options":"DENY","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"}});if(req.method==="POST"&&p==="/admin/login"){if(req.headers.get("Origin")!==url.origin)return json({error:"Origin denied."},403,"");let b=await readJsonLimited(req,2048);if(b.error)return json({error:b.error},b.status,"");if(b.data?.token!==env.ADMIN_API_TOKEN)return json({error:"Invalid admin token."},401,"");let v=await adminSign({exp:Date.now()/1000+28800},env.ADMIN_API_TOKEN);return new Response('{"success":true}',{headers:{"Content-Type":"application/json","Cache-Control":"no-store","Set-Cookie":adminCookie(v,28800)}})}if(req.method==="POST"&&p==="/admin/logout"){if(req.headers.get("Origin")!==url.origin)return json({error:"Origin denied."},403,"");return new Response('{"success":true}',{headers:{"Content-Type":"application/json","Set-Cookie":adminCookie("",0)}})}const auth=req.headers.get("Authorization")||"";const bearerOk=p==="/admin/delete-lead"&&auth.startsWith("Bearer ")&&auth.slice(7)===env.ADMIN_API_TOKEN;const sessionOk=await adminValid(req,env.ADMIN_API_TOKEN);if(!sessionOk&&!bearerOk)return json({error:"Unauthorized."},401,"");if(req.method==="GET"&&p==="/admin/session")return json({authenticated:true},200,"");if(req.method==="GET"&&p==="/admin/leads"){let q=(url.searchParams.get("q")||"").slice(0,100),period=url.searchParams.get("period"),w=[],v=[];if(q){w.push("(name LIKE ? OR email LIKE ? OR phone LIKE ? OR summary LIKE ?)");v.push("%"+q+"%","%"+q+"%","%"+q+"%","%"+q+"%")}if(period==="today")w.push("date(created_at)=date('now')");if(period==="7"||period==="30"){w.push("created_at>=?");v.push(new Date(Date.now()-Number(period)*86400000).toISOString())}let clause=w.length?" WHERE "+w.join(" AND "):"",rows=await env.DB.prepare("SELECT id,created_at,name,email,phone,service,summary,source,status,lead_score,lead_priority FROM leads"+clause+" ORDER BY created_at DESC LIMIT 500").bind(...v).all(),total=await env.DB.prepare("SELECT COUNT(*) n FROM leads").first(),today=await env.DB.prepare("SELECT COUNT(*) n FROM leads WHERE date(created_at)=date('now')").first(),services=await env.DB.prepare("SELECT COUNT(DISTINCT service) n FROM leads").first();return json({leads:rows.results||[],total:total?.n||0,today:today?.n||0,service_count:services?.n||0},200,"")}if(req.method==="GET"&&p==="/admin/audit"){let a=await env.DB.prepare("SELECT created_at,action FROM security_audit_log ORDER BY created_at DESC LIMIT 20").all();return json({events:a.results||[]},200,"")}if(req.method==="POST"&&p==="/admin/delete-lead"){const origin=req.headers.get("Origin");const bearerAuth=(req.headers.get("Authorization")||"").startsWith("Bearer ");if(origin&&origin!==url.origin)return json({error:"Origin denied."},403,"");if(!origin&&!bearerAuth)return json({error:"Origin denied."},403,"");let b=await readJsonLimited(req,1024);if(b.error)return json({error:b.error},b.status,"");let id=b.data?.lead_id||"";if(!/^[0-9a-f-]{36}$/i.test(id))return json({error:"Invalid lead ID."},400,"");let d=await env.DB.prepare("DELETE FROM leads WHERE id=?").bind(id).run();if(d.meta?.changes===1)await env.DB.prepare("INSERT INTO security_audit_log (created_at,action) VALUES (?, 'admin-lead-deleted')").bind(new Date().toISOString()).run();return json({success:true,deleted:d.meta?.changes===1},200,"")}return json({error:"Not found"},404,"")}


export default {
  async scheduled(controller, env) {
    const now = new Date().toISOString();
    const cutoff = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString();
    await env.DB.prepare("DELETE FROM leads WHERE created_at < ?").bind(cutoff).run();
    await env.DB.prepare("DELETE FROM lead_consent_challenges WHERE expires_at < ? OR used_at IS NOT NULL").bind(now).run();
    await env.DB.prepare("DELETE FROM security_audit_log WHERE created_at < ?").bind(new Date(Date.now() - 730 * 24 * 60 * 60 * 1000).toISOString()).run();
    await env.DB.prepare("INSERT INTO security_audit_log (created_at, action) VALUES (?, 'scheduled-retention-cleanup')").bind(now).run();
  },
  async fetch(request, env) {
    const url=new URL(request.url),pathname=url.pathname;
    if(pathname==="/mcp") return handleMcp(request,env);
    if(pathname==="/admin"||pathname.startsWith("/admin/")){if(!["/admin","/admin/"].includes(pathname)&&request.headers.get("Origin")&&request.headers.get("Origin")!==url.origin)return new Response("Origin denied",{status:403});if(!env.DB&&!["/admin","/admin/"].includes(pathname))return json({error:"Database unavailable."},503,"");return adminRoute(request,env,url)}
    const origin=request.headers.get("Origin")||"",allowed=env.ALLOWED_ORIGIN||"https://nisco-website.pages.dev";
    if(origin&&origin!==allowed)return new Response("Origin not allowed",{status:403});
    if(!origin&&pathname!=="/admin/delete-lead")return new Response("Origin required",{status:403});
    if(request.method==="OPTIONS")return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":allowed,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Access-Control-Max-Age":"86400","Vary":"Origin"}});
    if(pathname==="/vehicle-comments"&&request.method==="GET"){
      if(!env.DB)return json({error:"Comment storage is not configured yet."},503,allowed);
      const vehicleId=Number(url.searchParams.get("vehicle_id"));
      if(!Number.isInteger(vehicleId)||vehicleId<1||vehicleId>14)return json({error:"A valid vehicle_id is required."},400,allowed);
      const rows=await env.DB.prepare("SELECT id, vehicle_id, author, comment, created_at FROM vehicle_comments WHERE vehicle_id=? ORDER BY created_at ASC LIMIT 200").bind(vehicleId).all();
      return json({comments:rows.results||[]},200,allowed);
    }
    if(pathname==="/page-comments"&&request.method==="GET")return pageCommentsGet(env,url,allowed);
    if(request.method==="POST"&&(pathname==="/page-comments"||pathname==="/page-shortlist")){if(!env.DB)return json({error:"Comment storage is not configured yet."},503,allowed);return pageWrite(request,env,pathname,allowed)}
    if(request.method!=="POST"||!["/chat","/enquiry","/admin/delete-lead","/vehicle-comments"].includes(pathname))return json({error:"Not found"},404,allowed);
    if(!env.DB)return json({error:"Enquiry storage is not configured yet."},503,allowed);
    if(pathname==="/admin/delete-lead"){if(!env.ADMIN_API_TOKEN)return json({error:"Administrative deletion is not configured."},503,allowed);const auth=request.headers.get("Authorization")||"";if(!auth.startsWith("Bearer ")||auth.slice(7)!==env.ADMIN_API_TOKEN)return json({error:"Unauthorized."},401,allowed);const parsed=await readJsonLimited(request,1024);if(parsed.error)return json({error:parsed.error},parsed.status,allowed);const id=typeof parsed.data?.lead_id==="string"?parsed.data.lead_id.trim():"";if(!/^[0-9a-f-]{36}$/i.test(id))return json({error:"A valid lead_id is required."},400,allowed);const deleted=await env.DB.prepare("DELETE FROM leads WHERE id=?").bind(id).run();if(deleted.meta?.changes===1)await env.DB.prepare("INSERT INTO security_audit_log (created_at,action) VALUES (?, 'admin-lead-deleted')").bind(new Date().toISOString()).run();return json({success:true,deleted:deleted.meta?.changes===1},200,allowed)}
    if(pathname==="/vehicle-comments"){
      if(!env.VEHICLE_COMMENT_RATE_LIMITER)return json({error:"Comment protection is not configured yet."},503,allowed);
      const {success:withinCommentLimit}=await env.VEHICLE_COMMENT_RATE_LIMITER.limit({key:request.headers.get("CF-Connecting-IP")||"unknown"});
      if(!withinCommentLimit)return json({error:"Too many comments. Please wait a minute and try again."},429,allowed);
      if(!(request.headers.get("Content-Type")||"").toLowerCase().includes("application/json"))return json({error:"Content-Type must be application/json."},415,allowed);
      const parsed=await readJsonLimited(request,3000);
      if(parsed.error)return json({error:parsed.error},parsed.status,allowed);
      const body=parsed.data||{},vehicleId=Number(body.vehicle_id);
      const author=typeof body.author==="string"?body.author.trim().slice(0,60):"";
      const comment=typeof body.comment==="string"?body.comment.trim():"";
      if(!Number.isInteger(vehicleId)||vehicleId<1||vehicleId>14)return json({error:"A valid vehicle is required."},400,allowed);
      if(!comment||comment.length>2000)return json({error:"Comment must be between 1 and 2000 characters."},400,allowed);
      const id=crypto.randomUUID(),createdAt=new Date().toISOString();
      await env.DB.prepare("INSERT INTO vehicle_comments (id, vehicle_id, author, comment, created_at) VALUES (?, ?, ?, ?, ?)").bind(id,vehicleId,author||"Guest",comment,createdAt).run();
      return json({success:true,comment:{id,vehicle_id:vehicleId,author:author||"Guest",comment,created_at:createdAt}},201,allowed);
    }
    const limiter = pathname === "/enquiry" ? env.ENQUIRY_RATE_LIMITER : env.CHAT_RATE_LIMITER;
    if (!limiter) return json({ error: "Request protection is not configured yet." }, 503, allowed);
    const clientKey = request.headers.get("CF-Connecting-IP") || "unknown";
    const { success: withinLimit } = await limiter.limit({ key: clientKey });
    if (!withinLimit) return json({ error: "Too many requests. Please wait a moment and try again." }, 429, allowed);

    if (pathname === "/enquiry") {
      if (!env.BREVO_API_KEY || !env.BREVO_SENDER_EMAIL) {
        return json({ error: "Email delivery is not configured yet. Please try again later." }, 503, allowed);
      }
      if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) return json({ error: "Content-Type must be application/json." }, 415, allowed);
      const parsed = await readJsonLimited(request, 6000);
      if (parsed.error) return json({ error: parsed.error }, parsed.status, allowed);
      const enquiry = parsed.data;
      if (!enquiry || typeof enquiry !== "object" || Array.isArray(enquiry)) return json({ error: "Invalid enquiry." }, 400, allowed);
      if (typeof enquiry.website === "string" && enquiry.website.trim()) return json({ success: true }, 200, allowed);
      const name = typeof enquiry.name === "string" ? enquiry.name.trim() : "";
      const customerEmail = typeof enquiry.email === "string" ? enquiry.email.trim() : "";
      const phone = typeof enquiry.phone === "string" ? enquiry.phone.trim() : "";
      const business = typeof enquiry.business === "string" ? enquiry.business.trim() : "";
      const service = typeof enquiry.service === "string" ? enquiry.service.trim() : "";
      const budget = typeof enquiry.budget === "string" ? enquiry.budget.trim() : "";
      const requirement = typeof enquiry.requirement === "string" ? enquiry.requirement.trim() : "";
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!name || name.length > 100 || !emailPattern.test(customerEmail) || customerEmail.length > 254 ||
          phone.length > 30 || business.length > 120 || !service || service.length > 120 || budget.length > 80 ||
          !requirement || requirement.length > 1200 || enquiry.consent !== true) {
        return json({ error: "Please complete the required fields and agree to share your enquiry." }, 400, allowed);
      }
      const details = [
        "A new enquiry has been submitted through the NISCO website.",
        "",
        "Name: " + name,
        "Customer email: " + customerEmail,
        "Phone: " + (phone || "Not provided"),
        "Business: " + (business || "Not provided"),
        "Service: " + service,
        "Budget: " + (budget || "Not provided"),
        "",
        "Requirement:",
        requirement,
        "",
        "Source: NISCO website consultation form"
      ].join("\n");
      try {
        const mailResponse = await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: {
            "accept": "application/json",
            "api-key": env.BREVO_API_KEY,
            "content-type": "application/json"
          },
          body: JSON.stringify({
            sender: { name: "NISCO Website", email: env.BREVO_SENDER_EMAIL },
            to: [{ email: "nisco.in@outlook.com", name: "NISCO" }],
            replyTo: { email: customerEmail, name },
            subject: "New NISCO enquiry: " + service,
            textContent: details
          })
        });
        if (!mailResponse.ok) {
          console.error("NISCO email delivery failed", mailResponse.status);
          return json({ error: "We couldn't send your enquiry just now. Please try again shortly." }, 502, allowed);
        }
        const messageId = (await mailResponse.json()).messageId || "";
        await env.DB.prepare(
          "INSERT INTO leads (id, created_at, name, email, phone, preferred_contact, service, summary, timeline, consent, source) VALUES (?, ?, ?, ?, ?, 'email', ?, ?, '', 1, 'website-form')"
        ).bind(
          crypto.randomUUID(), new Date().toISOString(), name, customerEmail, phone,
          service, ("Business: " + business + " | Budget: " + budget + " | " + requirement).slice(0, 2000)
        ).run();
        return json({ success: true, message_id: messageId }, 200, allowed);
      } catch (error) {
        console.error("NISCO enquiry processing failed", error);
        return json({ error: "We couldn't send your enquiry just now. Please try again shortly." }, 502, allowed);
      }
    }
    if (!env.AI) return json({ error: "Cloudflare Workers AI binding is not configured yet." }, 503, allowed);

    if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) return json({ error: "Content-Type must be application/json." }, 415, allowed);
    const parsed = await readJsonLimited(request, 12000);
    if (parsed.error) return json({ error: parsed.error }, parsed.status, allowed);
    const body = parsed.data;
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid request." }, 400, allowed);
    if (!validMessages(body.messages)) return json({ error: "Please send a valid message (up to 2,000 characters)." }, 400, allowed);

    if (body.consent_token) {
      const lastMessage = body.messages.filter(m => m.role === "user").at(-1)?.content.trim().toLowerCase() || "";
      const affirmative = /^(yes|yes please|yes[, ]+i agree|i agree|i consent|okay|ok|sure|that's fine|go ahead|you may share|نعم|أوافق|موافق|موافقة|أجل|بالتأكيد)[.!، ]*$/i.test(lastMessage);
      const negative = /^(no|no thanks|i do not consent|don't share|لا|لا أوافق|غير موافق|كلا)[.!، ]*$/i.test(lastMessage);
      if (!affirmative && !negative) {
        const consentReminder = /[؀-ۿ]/.test(lastMessage)
          ? "يرجى الرد بنعم للموافقة على مشاركة استفسارك مع NISCO، أو لا للرفض."
          : "Please reply Yes to agree to share your enquiry with NISCO, or No to decline.";
        return json({ reply: consentReminder }, 200, allowed);
      }
      const challenge = await env.DB.prepare("SELECT * FROM lead_consent_challenges WHERE id = ?").bind(String(body.consent_token).slice(0, 64)).first();
      if (!challenge || challenge.used_at || Date.parse(challenge.expires_at) <= Date.now()) return json({ reply: "This consent request has expired. Please start a new enquiry if you would like the NISCO team to contact you." }, 200, allowed);
      if (negative) {
        await env.DB.prepare("UPDATE lead_consent_challenges SET used_at = ? WHERE id = ? AND used_at IS NULL").bind(new Date().toISOString(), challenge.id).run();
        const declinedReply = /[؀-ۿ]/.test(lastMessage) ? "لا مشكلة. لم أحفظ بياناتك أو أشاركها." : "No problem. I haven't saved or shared your details.";
        return json({ reply: declinedReply }, 200, allowed);
      }
      const consumed = await env.DB.prepare("UPDATE lead_consent_challenges SET used_at = ? WHERE id = ? AND used_at IS NULL AND expires_at > ?").bind(new Date().toISOString(), challenge.id, new Date().toISOString()).run();
      if (consumed.meta?.changes !== 1) return json({ reply: "This consent request has already been used or has expired. Please start a new enquiry." }, 200, allowed);
      try {
        const saved = await captureLead({ email: challenge.email, phone: challenge.phone, preferred_contact: challenge.email ? "email" : "phone", service: challenge.service, summary: challenge.summary, consent: true }, env);
        if (!saved?.ok) return json({ reply: "I couldn't save the enquiry just now. Your details haven't been submitted. Please try again shortly." }, 200, allowed);
        const savedReply = /[؀-ۿ]/.test(lastMessage) ? "شكراً لك. تم تسجيل استفسارك بنجاح لفريق NISCO. يمكن للفريق مراجعة متطلباتك والتواصل معك باستخدام بيانات الاتصال التي قدمتها." : "Thank you. Your enquiry has been recorded successfully for the NISCO team. They can review your requirements and contact you using the details you provided.";
        return json({ reply: savedReply, lead_saved: true }, 200, allowed);
      } catch (error) { console.error("NISCO lead capture failed", error); return json({ reply: "I couldn't save the enquiry just now. Your details haven't been submitted. Please try again shortly." }, 200, allowed); }
    }

    const userMessages = body.messages.filter(m => m.role === "user");
    const assistantMessages = body.messages.filter(m => m.role === "assistant");
    const lastUserMessage = userMessages[userMessages.length - 1]?.content || "";
    const lower = lastUserMessage.trim().toLowerCase();

    const starter = userMessages.find(m => /please guide me through (?:a|an) (website|digital marketing|business transformation|business automation|ai chatbot|website maintenance|automation support) enquiry/i.test(m.content) || /أرشدني.*(?:استفسار|طلب).*(?:موقع|تسويق|تحول|أتمتة|روبوت|صيانة)/i.test(m.content));
    if (starter) {
      const arabicFlow = /[؀-ۿ]/.test(starter.content);
      const flow = GUIDED_FLOWS.find(item => item.pattern.test(starter.content) || (arabicFlow && (
        (item.service === "Business website" && /موقع|ويب/.test(starter.content)) ||
        (item.service === "Digital Marketing" && /تسويق/.test(starter.content)) ||
        (item.service === "Business automation" && /أتمتة|تحول/.test(starter.content)) ||
        (item.service === "AI chatbot" && /روبوت|شات بوت/.test(starter.content)) ||
        (item.service === "Website maintenance" && /صيانة/.test(starter.content)) ||
        (item.service === "Automation support" && /دعم الأتمتة/.test(starter.content))
      )));
      if (!flow) return json({ reply: arabicFlow ? "يرجى اختيار خدمة من خدمات NISCO: المواقع الإلكترونية أو الأتمتة أو روبوتات المحادثة أو التسويق الرقمي أو الدعم المستمر." : "Please tell me which NISCO service you would like to discuss: website, automation, AI chatbot, digital marketing or ongoing support." }, 200, allowed);

      const service = flow.service;
      const firstQuestion = arabicFlow ? ({
        "Website maintenance":"بالتأكيد. هل موقعك الإلكتروني منشور حالياً؟ وما المنصة المستخدمة وما نوع الصيانة أو الدعم المطلوب؟",
        "Automation support":"ما حل الأتمتة أو التقارير الذي تستخدمه حالياً، وما الذي ترغب في أن يقوم فريق NISCO بصيانته أو تحسينه؟",
        "AI chatbot":"ما المهام التي تريد من روبوت المحادثة تنفيذها، مثل الإجابة عن الأسئلة الشائعة أو تأهيل الاستفسارات أو جمع طلبات التواصل؟",
        "Business automation":"ما العملية التجارية التي ترغب في تحسينها أو أتمتتها، مثل استفسارات العملاء أو التقارير أو الموافقات أو الحجوزات؟",
        "Digital Marketing":"ما طبيعة نشاطك التجاري، وما الهدف الأهم بالنسبة لك: زيادة الوعي بالعلامة التجارية أم الاستفسارات أم المبيعات أم الظهور عبر الإنترنت؟",
        "Business website":"ما نوع الموقع الذي تحتاج إليه، مثل موقع شركة أو متجر إلكتروني أو معرض أعمال؟"
      })[service] : flow.firstQuestion;
      const askedFirst = assistantMessages.some(m => m.content === firstQuestion);
      const contactPrompt = arabicFlow ? "لإعداد طلبك، يرجى مشاركة البريد الإلكتروني أو رقم الهاتف الذي يمكن لفريق NISCO التواصل معك من خلاله." : "To prepare your enquiry, please share the email address or phone number the NISCO team should use to contact you.";
      const consentPrompt = arabicFlow ? "قبل حفظ هذا الاستفسار: سيتم تخزين بيانات الاتصال وملخص المتطلبات في قاعدة بيانات استفسارات NISCO ليتمكن الفريق من مراجعتها والمتابعة معك، وقد يتلقى الفريق إشعاراً عبر البريد الإلكتروني عند تفعيل الخدمة. هل توافق على مشاركة هذه البيانات وحفظها؟" : "Before I save this enquiry: your contact details and requirement summary will be stored in NISCO's enquiry database for the team to review and follow up. Do you agree to share and save these details?";
      const askedContact = assistantMessages.some(m => m.content === contactPrompt);
      const askedConsent = assistantMessages.some(m => m.content === consentPrompt);

      if (!askedFirst) return json({ reply: firstQuestion }, 200, allowed);

      const emailMatch = [...userMessages].reverse().map(m => m.content.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)).find(Boolean);
      const phoneMatch = [...userMessages].reverse().map(m => m.content.match(/(?:\+?\d[\d\s().-]{7,}\d)/)).find(Boolean);
      const email = emailMatch ? emailMatch[0] : "";
      const phone = phoneMatch ? phoneMatch[0].trim() : "";
      const requirementMessages = userMessages
        .filter(m => m !== starter && !m.content.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i) && !m.content.match(/(?:\+?\d[\d\s().-]{7,}\d)/))
        .map(m => m.content.trim())
        .filter(m => m && !/^(yes|yes please|i agree|i consent|okay|ok|sure|no|no thanks|thanks|thank you)$/i.test(m));
      const summary = requirementMessages.join(" | ").slice(0, 2000);

      if (!askedContact) return json({ reply: contactPrompt }, 200, allowed);
      if (!email && !phone) return json({ reply: arabicFlow ? "لم أتمكن من تحديد بريد إلكتروني أو رقم هاتف. يرجى إدخال وسيلة التواصل التي تريد أن يستخدمها فريق NISCO." : "I couldn't identify an email address or phone number in that message. Please enter the contact email or phone number you'd like the NISCO team to use." }, 200, allowed);
      if (!askedConsent) {
        const token = crypto.randomUUID();
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
        await env.DB.prepare("INSERT INTO lead_consent_challenges (id, created_at, expires_at, email, phone, service, summary) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(token, new Date().toISOString(), expiresAt, email, phone, service, summary || service).run();
        return json({ reply: consentPrompt, consent_token: token }, 200, allowed);
      }
      return json({ reply: consentPrompt + " Please use the consent prompt shown above to continue." }, 200, allowed);
    }

    const businessInfoReply = getBusinessInfoReply(lastUserMessage);
    if (businessInfoReply) return json({ reply: businessInfoReply }, 200, allowed);

    const knowledge = lookupNiscoKnowledge(lastUserMessage);
    if (knowledge) return json({ reply: knowledge.answer, knowledge_source: knowledge.source, knowledge_version: knowledge.version }, 200, allowed);

    try {
      const data = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...body.messages],
        max_tokens: 500,
        temperature: 0.25
      });
      const reply = data.response || data.content || "How else can I help with NISCO's services?";
      return json({ reply: String(reply) }, 200, allowed);
    } catch (error) {
      console.error("NISCO AI error", error);
      return json({ error: "Something went wrong. Please try again shortly." }, 500, allowed);
    }
  }
};
