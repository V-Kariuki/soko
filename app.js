"use strict";
const CFG=window.SOKO_CONFIG||{};
const sb=(CFG.SUPABASE_URL&&CFG.SUPABASE_ANON_KEY&&window.supabase)?window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY):null;
const BUCKET="listing-images", MODE=CFG.AUTH_MODE==="phone-otp"?"phone-otp":"password";
const SEL="*, seller:profiles(id,name,ward,phone,verified)";
const CATS=[["Farm produce","🌽"],["Livestock","🐄"],["Electronics","📱"],["Vehicles","🏍️"],["Property","🏠"],["Fashion","👗"],["Home & garden","🪴"],["Services","🛠️"]];
const WARDS=["Chuka","Igambang'ombe","Chogoria","Magumoni","Mitheru","Muthambi","Mariani","Karingani","Mukothima","Nkondi","Chiakariga","Marimanti"];
const emoji=c=>(CATS.find(x=>x[0]===c)||[,"📦"])[1];
const $=s=>document.querySelector(s), app=$("#app");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const kes=n=>"KSh "+Number(n).toLocaleString("en-KE");
const ago=t=>{const m=Math.max(1,Math.round((Date.now()-Date.parse(t))/6e4));return m<60?m+" min ago":m<1440?Math.round(m/60)+" h ago":Math.round(m/1440)+" d ago"};
const digits=s=>String(s||"").replace(/\D/g,"");
const store={get(k,d){try{const v=localStorage.getItem("soko:"+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem("soko:"+k,JSON.stringify(v))}catch(e){}}};
let session=null, me=null, activeIO=null, pendingPhone="";
const state={q:"",cat:"All",ward:""};
function toast(m){const t=document.createElement("div");t.className="toast";t.setAttribute("role","status");t.textContent=m;document.body.append(t);setTimeout(()=>t.remove(),2600)}
const imgUrl=p=>sb.storage.from(BUCKET).getPublicUrl(p).data.publicUrl;
const noBackend=()=>`<div class="pagew narrow"><div class="panel"><h2>Almost there</h2><p>The marketplace isn’t connected to its database yet. Add your Supabase URL and anon key to <code>config.js</code> (steps are in README.md), then redeploy.</p></div></div>`;
const loadingHTML=`<div class="pagew"><div class="empty">Loading…</div></div>`;

/* ---------- phone + auth ---------- */
function toE164(v){let p=String(v||"").replace(/[\s()-]/g,"").replace(/^\+/,"");if(/^0[17]\d{8}$/.test(p))p="254"+p.slice(1);else if(/^[17]\d{8}$/.test(p))p="254"+p;return /^254[17]\d{8}$/.test(p)?"+"+p:null}
const alias=p=>digits(p)+"@phone.soko.tharakanithi.go.ke";
const signUp=(phone,password,name,ward)=>MODE==="phone-otp"?sb.auth.signUp({phone,password,options:{data:{name,ward,phone}}}):sb.auth.signUp({email:alias(phone),password,options:{data:{name,ward,phone}}});
const signIn=(phone,password)=>MODE==="phone-otp"?sb.auth.signInWithPassword({phone,password}):sb.auth.signInWithPassword({email:alias(phone),password});
const friendly=e=>/already|registered|exists/i.test(e.message)?"That number already has an account. Use Sign in instead.":/invalid login|credentials/i.test(e.message)?"Wrong phone number or password.":/rate|too many/i.test(e.message)?"Too many attempts. Wait a minute and try again.":e.message;
async function loadMe(){
 if(!sb)return; const {data}=await sb.auth.getSession(); session=data.session; me=null;
 if(session){const r=await sb.from("profiles").select("*").eq("id",session.user.id).maybeSingle();me=r.data||null}
 authUI()}
function authUI(){const c=$("#cta");if(me){c.textContent="Sell an item";c.href="#post";$("#acct").textContent="Account"}else{c.textContent="Get Started";c.href="#join";$("#acct").textContent="Join"}}
if(sb)sb.auth.onAuthStateChange(ev=>{setTimeout(async()=>{await loadMe();if(ev==="SIGNED_OUT")location.hash="home"},0)});

/* ---------- shared UI ---------- */
function card(l){const s=l.seller||{},im=(l.images||[])[0];
 return `<a class="card" href="#item/${esc(l.id)}"><div class="thumb">${im?`<img src="${esc(imgUrl(im))}" alt="${esc(l.title)}" loading="lazy">`:emoji(l.category)}</div><div class="b"><div class="price">${kes(l.price)}</div><div class="title">${esc(l.title)}</div><div class="meta">${esc(l.ward)} · ${ago(l.created_at)}</div>${s.verified?'<span class="badge">Verified</span>':''}${l.status==="sold"?'<span class="badge gray">Sold</span>':''}</div></a>`}
function chips(active){return `<div class="cats" role="group" aria-label="Categories">${[["All"],...CATS].map(c=>`<button class="chip" aria-pressed="${(active||"All")===c[0]}" data-cat="${esc(c[0])}">${c[1]?c[1]+" ":""}${esc(c[0])}</button>`).join("")}</div>`}
function bindChips(fn){document.querySelectorAll(".chip").forEach(b=>b.onclick=()=>fn(b.dataset.cat))}
const emptyHTML=`<div class="empty">No listings yet. <a href="#post" class="lnk">Post the first one</a></div>`;

/* infinite-scroll feed */
function feed(el,f){
 const PAGE=12;let page=0,done=false,busy=false;
 el.innerHTML='<div class="grid"></div><div class="sent" aria-live="polite"></div>';
 const g=el.firstChild,s=el.lastChild;
 async function more(){
  if(busy||done)return;busy=true;s.textContent="Loading…";
  let q=sb.from("listings").select(SEL);
  if(f.mine)q=q.eq("seller_id",session.user.id);else q=q.eq("status","active");
  if(f.seller)q=q.eq("seller_id",f.seller);
  if(f.cat&&f.cat!=="All")q=q.eq("category",f.cat);
  if(f.ward)q=q.eq("ward",f.ward);
  const t=(f.q||"").replace(/[,()%*\\:"]/g," ").trim();
  if(t)q=q.or(`title.ilike.%${t}%,description.ilike.%${t}%`);
  const {data,error}=await q.order("created_at",{ascending:false}).range(page*PAGE,page*PAGE+PAGE-1);
  busy=false;
  if(!el.isConnected)return;
  if(error){s.innerHTML='<button class="btn ghost" type="button">Couldn’t load. Tap to retry</button>';s.firstChild.onclick=more;return}
  if(page===0&&!data.length){el.innerHTML=f.q||f.cat&&f.cat!=="All"||f.ward?`<div class="empty">No matches. Try another word, category or ward.</div>`:emptyHTML;done=true;return}
  g.insertAdjacentHTML("beforeend",data.map(card).join(""));page++;
  if(data.length<PAGE){done=true;s.textContent="You’ve reached the end.";return}
  s.textContent="";io.unobserve(s);io.observe(s);
 }
 const io=new IntersectionObserver(es=>{if(es[0].isIntersecting)more()},{rootMargin:"700px"});
 activeIO=io;io.observe(s);
}
async function loadFresh(){
 const el=$("#fresh");if(!el)return;
 if(!sb){el.innerHTML='<div class="empty">Connect the database in <code>config.js</code> to show live listings.</div>';return}
 const {data,error}=await sb.from("listings").select(SEL).eq("status","active").order("created_at",{ascending:false}).limit(4);
 if(!$("#fresh"))return;
 el.innerHTML=error?'<div class="empty">Couldn’t load listings right now.</div>':data.length?`<div class="grid">${data.map(card).join("")}</div>`:emptyHTML;
}
function home(sec){
 const ic={pin:'<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',people:'<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.5-3.500 3-5.500 6.500-5.500s6 2 6.500 5.500"/><path d="M16 4.500a3.500 3.500 0 0 1 0 7M18 14.800c2 .6 3.300 2.300 3.500 5.200"/>',shield:'<path d="M12 3 5 6v5.500c0 4.500 3 8 7 9.500 4-1.500 7-5 7-9.500V6z"/><path d="m9 12 2 2 4-4"/>'};
 const svg=k=>`<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic[k]}</svg>`;
 app.innerHTML=`
 <section class="hero1"><div class="wrap center">
  <span class="pill"><i></i>Tharaka Nithi County</span>
  <h1>Buy. Sell.<br><em>Connect</em> locally.</h1>
  <p>Soko is the trusted digital marketplace bringing buyers and sellers across Tharaka Nithi together — anytime, anywhere.</p>
  <div class="cta"><a class="btn red lg" href="#browse">Start trading <span aria-hidden="true">→</span></a><button class="btn out lg" data-go="community">☎ Sign up with phone</button></div>
 </div></section>

 <section class="story"><div class="photo story-photo" role="img" aria-label="A market trader smiling at her phone beside her vegetable stall"><div class="wrap">
  <div class="eyebrow light">Real sellers, real Soko</div>
  <h2 class="big">Mama mboga,<br>now <span class="grad">online</span>.</h2>
  <p>From the market stall to the smartphone — local women across Tharaka Nithi are reaching new buyers every day with Soko.</p></div></div></section>

 <section class="wrap sec" id="why"><div class="eyebrow">Why Soko</div>
  <h2 class="big dark">Built for the way Tharaka Nithi already trades.</h2>
  <div class="why">
   <div class="wcard"><div class="ico">${svg('pin')}</div><h3>Find what’s near</h3><p>Discover products and services from sellers in your town.</p></div>
   <div class="wcard"><div class="ico">${svg('bolt')}</div><h3>Sell in minutes</h3><p>List items quickly, snap a photo, and reach buyers fast.</p></div>
   <div class="wcard"><div class="ico">${svg('people')}</div><h3>Talk direct</h3><p>Chat or call sellers without middlemen or extra fees.</p></div>
   <div class="wcard"><div class="ico">${svg('shield')}</div><h3>Verified trust</h3><p>Every user is verified by phone for safer trading.</p></div>
  </div></section>

 <section class="wrap sec" id="how"><div class="how">
  <div class="photo how-photo" role="img" aria-label="A young man smiling at a phone"><span class="tag">Works on any phone.</span></div>
  <div><div class="eyebrow">How it works</div><h2 class="big dark">Simple. Local. Yours.</h2>
   <p class="lead">Designed for ease of use. Soko works on your phone and installs like an app — no app store, no complicated steps. Just simple, local trading at your fingertips.</p>
   <ol class="steps">
    <li><b>01</b><div><h3>Register with your phone</h3><p>A number is all you need to join.</p></div></li>
    <li><b>02</b><div><h3>Post or browse listings</h3><p>Add a photo, price, and location.</p></div></li>
    <li><b>03</b><div><h3>Connect and trade</h3><p>Message the seller, agree, and meet up.</p></div></li>
   </ol></div></div></section>

 <section class="wrap sec"><div class="rowh"><h2 class="med">Fresh on Soko</h2><a class="lnk" href="#browse">See all listings</a></div>
  <div id="fresh" aria-live="polite"></div></section>

 <section class="wrap sec" id="community"><div class="join">
  <div><div class="eyebrow org">Get started today</div><h2 class="big light">Join your neighbors on Soko.</h2><p>Supporting local trade. Empowering communities. Register in under a minute.</p></div>
  <form id="jf" novalidate><div class="phone"><span>▯ +254</span><input id="jp" type="tel" inputmode="numeric" placeholder="7XX XXX XXX" aria-label="Phone number" autocomplete="tel-national" value="${esc(pendingPhone)}"><button class="btn org">Join Soko</button></div>
  <div class="err light" id="je" role="alert"></div><small>By joining, you agree to Soko’s community trading guidelines.</small></form>
 </div></section>
 <footer class="foot"><div class="wrap">© Tharaka Nithi County Government · Soko</div></footer>`;
 document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>goSec(b.dataset.go));
 $("#jf").onsubmit=e=>{e.preventDefault();pendingPhone=$("#jp").value;location.hash="join"};
 loadFresh();
 if(sec)setTimeout(()=>goSec(sec),30);
}
function goSec(id){const el=document.getElementById(id);if(el)el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}

/* ---------- pages ---------- */
function browse(){
 if(!sb){app.innerHTML=noBackend();return}
 app.innerHTML=`<div class="pagew"><form class="search" id="bs" role="search"><input type="search" id="bq" value="${esc(state.q)}" placeholder="Search listings" aria-label="Search listings"><button class="btn dark">Search</button></form>${chips(state.cat)}<label for="bw" style="margin-top:0">Ward</label><select class="f" id="bw"><option value="">All wards</option>${WARDS.map(w=>`<option ${state.ward===w?"selected":""}>${esc(w)}</option>`).join("")}</select><div id="res" style="margin-top:16px"></div></div>`;
 const run=()=>{activeIO&&activeIO.disconnect();feed($("#res"),{q:state.q,cat:state.cat,ward:state.ward})};
 $("#bs").onsubmit=e=>{e.preventDefault();state.q=$("#bq").value.trim();run()};
 $("#bw").onchange=e=>{state.ward=e.target.value;run()};
 bindChips(c=>{state.cat=c;browse()});run();
}
async function item(id){
 if(!sb){app.innerHTML=noBackend();return}
 const h=location.hash;app.innerHTML=loadingHTML;
 const {data:l}=await sb.from("listings").select(SEL).eq("id",id).maybeSingle();
 if(location.hash!==h)return;
 if(!l){app.innerHTML=`<div class="pagew empty">That listing is no longer available. <a class="lnk" href="#browse">Browse listings</a></div>`;return}
 const s=l.seller||{},imgs=(l.images||[]).map(imgUrl),mine=session&&session.user.id===l.seller_id,
  msg=encodeURIComponent(`Hello ${s.name}, I saw "${l.title}" on Soko. Is it still available?`),ph=digits(s.phone);
 app.innerHTML=`<div class="pagew detail"><a class="back" href="javascript:history.back()">‹ Back</a>
 <div class="thumb" id="main">${imgs[0]?`<img src="${esc(imgs[0])}" alt="${esc(l.title)}">`:emoji(l.category)}</div>
 ${imgs.length>1?`<div class="thumbs">${imgs.map((u,i)=>`<button type="button" data-i="${i}" aria-label="Photo ${i+1}"><img src="${esc(u)}" alt=""></button>`).join("")}</div>`:""}
 <div class="panel" style="margin-top:12px">${l.status==="sold"?'<span class="badge gray">Sold</span>':''}<div class="price" style="font-size:1.6rem">${kes(l.price)}</div><h1 style="font-size:1.25rem;margin:4px 0">${esc(l.title)}</h1><div class="meta">${esc(l.category)} · ${esc(l.ward)} · ${ago(l.created_at)}</div><p style="margin-top:12px;white-space:pre-wrap">${esc(l.description||"No description provided.")}</p></div>
 <a class="panel" href="#seller/${esc(l.seller_id)}" style="display:flex;gap:12px;align-items:center"><div class="avatar">${esc((s.name||"S")[0])}</div><div><b>${esc(s.name)}</b> ${s.verified?'<span class="badge">Verified</span>':''}<div class="meta">${esc(s.ward||"")} · View profile</div></div></a>
 ${ph?`<div class="row"><a class="btn wa" href="https://wa.me/${ph}?text=${msg}" rel="noopener" target="_blank">WhatsApp</a><a class="btn ghost" href="tel:+${ph}">Call seller</a></div>`:""}
 ${mine?`<div class="row" style="margin-top:12px"><button class="btn ghost" id="sold" type="button">${l.status==="sold"?"Mark as available":"Mark as sold"}</button><button class="btn ghost" id="del" type="button" style="color:var(--red)">Delete listing</button></div>`:""}</div>`;
 document.querySelectorAll(".thumbs button").forEach(b=>b.onclick=()=>{$("#main").innerHTML=`<img src="${esc(imgs[b.dataset.i])}" alt="${esc(l.title)}">`});
 if(mine){
  $("#sold").onclick=async()=>{const {error}=await sb.from("listings").update({status:l.status==="sold"?"active":"sold"}).eq("id",id);error?toast("Couldn’t update. Try again."):item(id)};
  const d=$("#del");d.onclick=async()=>{if(!d.dataset.sure){d.dataset.sure=1;d.textContent="Tap again to delete";return}
   const {error}=await sb.from("listings").delete().eq("id",id);if(error){toast("Couldn’t delete. Try again.");return}
   if(l.images&&l.images.length)await sb.storage.from(BUCKET).remove(l.images);toast("Listing deleted");location.hash="account"};
 }
}
async function sellersPage(){
 if(!sb){app.innerHTML=noBackend();return}
 const h=location.hash;app.innerHTML=loadingHTML;
 const {data}=await sb.from("profiles").select("id,name,ward,verified").order("verified",{ascending:false}).order("created_at",{ascending:false}).limit(60);
 if(location.hash!==h)return;
 app.innerHTML=`<div class="pagew"><h2>Local sellers</h2>${(data||[]).length?data.map(s=>`<a class="panel" href="#seller/${esc(s.id)}" style="display:flex;gap:12px;align-items:center"><div class="avatar">${esc((s.name||"S")[0])}</div><div><b>${esc(s.name)}</b> ${s.verified?'<span class="badge">Verified</span>':''}<div class="meta">${esc(s.ward||"Tharaka Nithi")}</div></div></a>`).join(""):'<div class="empty">No sellers yet. Be the first to join.</div>'}</div>`;
}
async function sellerPage(id){
 if(!sb){app.innerHTML=noBackend();return}
 const h=location.hash;app.innerHTML=loadingHTML;
 const {data:s}=await sb.from("profiles").select("*").eq("id",id).maybeSingle();
 if(location.hash!==h)return;
 if(!s){app.innerHTML=`<div class="pagew empty">Seller not found. <a class="lnk" href="#sellers">See all sellers</a></div>`;return}
 const ph=digits(s.phone);
 app.innerHTML=`<div class="pagew"><a class="back" href="javascript:history.back()">‹ Back</a><div class="panel"><div style="display:flex;gap:12px;align-items:center"><div class="avatar">${esc((s.name||"S")[0])}</div><div><h1 style="font-size:1.2rem">${esc(s.name)}</h1><div class="meta">${esc(s.ward||"Tharaka Nithi")}</div>${s.verified?'<span class="badge">Verified seller</span>':''}</div></div><p style="margin:12px 0">${esc(s.bio||"")}</p>${ph?`<div class="row"><a class="btn wa" href="https://wa.me/${ph}" target="_blank" rel="noopener">WhatsApp</a><a class="btn ghost" href="tel:+${ph}">Call</a></div>`:""}</div><h2>Listings</h2><div id="res"></div></div>`;
 feed($("#res"),{seller:id});
}
function joinPage(){
 if(!sb){app.innerHTML=noBackend();return}
 if(me){location.hash="account";return}
 let tab="up",otpFor="";
 const draw=()=>{
  if(otpFor){
   app.innerHTML=`<div class="pagew narrow"><div class="panel"><h2>Enter your code</h2><p class="meta">We sent a 6-digit code by SMS to ${esc(otpFor)}.</p><form id="of" novalidate><label for="oc">Code</label><input class="f" id="oc" inputmode="numeric" autocomplete="one-time-code" maxlength="8"><div class="err" id="oe" role="alert"></div><button class="btn red" style="width:100%;margin-top:16px">Verify and join</button></form></div></div>`;
   $("#of").onsubmit=async e=>{e.preventDefault();const {error}=await sb.auth.verifyOtp({phone:otpFor,token:$("#oc").value.trim(),type:"sms"});
    if(error){$("#oe").textContent="That code didn’t work. Check it and try again.";return}await loadMe();toast("Welcome to Soko");location.hash="post"};
   return}
  const up=tab==="up";
  app.innerHTML=`<div class="pagew narrow"><div class="panel"><div class="seg tabs" role="group" aria-label="Account"><button type="button" data-t="up" aria-pressed="${up}">Create account</button><button type="button" data-t="in" aria-pressed="${!up}">Sign in</button></div>
  <form id="af" novalidate>
  ${up?`<label for="an">Your name</label><input class="f" id="an" autocomplete="name" maxlength="60"><label for="aw">Ward</label><select class="f" id="aw">${WARDS.map(w=>`<option>${esc(w)}</option>`).join("")}</select>`:""}
  <label for="ap">Phone number</label><input class="f" id="ap" type="tel" inputmode="tel" placeholder="0712 345 678" autocomplete="tel" value="${esc(pendingPhone)}">
  <label for="apw">Password</label><input class="f" id="apw" type="password" autocomplete="${up?"new-password":"current-password"}" placeholder="At least 8 characters">
  <div class="err" id="fe" role="alert"></div>
  <button class="btn red" id="ab" style="width:100%;margin-top:16px">${up?"Create account":"Sign in"}</button>
  <p class="meta" style="margin-top:12px">By continuing you agree to Soko’s community trading guidelines. Your name, ward and phone number are shown to buyers on your listings.</p></form></div></div>`;
  document.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{pendingPhone=$("#ap").value;tab=b.dataset.t;draw()});
  $("#af").onsubmit=async e=>{e.preventDefault();const err=m=>{$("#fe").textContent=m};err("");
   const phone=toE164($("#ap").value),pw=$("#apw").value;
   if(!phone)return err("Enter a Kenyan number like 0712 345 678.");
   if(pw.length<8)return err("Use a password of at least 8 characters.");
   const name=up?$("#an").value.trim():"";if(up&&name.length<2)return err("Enter your name.");
   const btn=$("#ab");btn.disabled=true;btn.textContent="Please wait…";
   const r=up?await signUp(phone,pw,name,$("#aw").value):await signIn(phone,pw);
   btn.disabled=false;btn.textContent=up?"Create account":"Sign in";
   if(r.error)return err(friendly(r.error));
   if(!r.data.session){if(MODE==="phone-otp"){otpFor=phone;draw();return}return err("Account created, but sign-in is waiting on confirmation. In Supabase turn off “Confirm email”, then sign in.")}
   await loadMe();toast(up?"Welcome to Soko":"Signed in");location.hash=up?"post":"account"};
 };
 draw();
}
async function shrink(file){
 const url=URL.createObjectURL(file);
 try{const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=url});
  const k=Math.min(1,1200/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
  c.getContext("2d").drawImage(img,0,0,c.width,c.height);
  return await new Promise(ok=>c.toBlob(ok,"image/jpeg",.8))}finally{URL.revokeObjectURL(url)}
}
function postPage(){
 if(!sb){app.innerHTML=noBackend();return}
 if(!me){pendingPhone=pendingPhone||"";toast("Create an account or sign in to sell");location.hash="join";return}
 let files=[];
 app.innerHTML=`<div class="pagew narrow"><h2>Post an item</h2><form class="panel" id="pf" novalidate>
 <label for="t">What are you selling?</label><input class="f" id="t" maxlength="80" placeholder="e.g. Fresh tomatoes, 1 crate"><div class="err" id="e-t"></div>
 <label for="c">Category</label><select class="f" id="c">${CATS.map(c=>`<option>${esc(c[0])}</option>`).join("")}</select>
 <label for="p">Price (KSh)</label><input class="f" id="p" type="number" min="0" inputmode="numeric"><div class="err" id="e-p"></div>
 <label for="w">Ward</label><select class="f" id="w">${WARDS.map(w=>`<option ${me.ward===w?"selected":""}>${esc(w)}</option>`).join("")}</select>
 <label for="d">Description</label><textarea class="f" id="d" maxlength="600" placeholder="Condition, quantity, delivery…"></textarea>
 <label for="im">Photos (up to 4)</label><input class="f" id="im" type="file" accept="image/jpeg,image/png,image/webp" multiple><div class="previews" id="pv"></div><div class="err" id="e-i"></div>
 <button class="btn red" id="pb" style="width:100%;margin-top:18px">Publish listing</button></form></div>`;
 $("#im").onchange=e=>{files=[...e.target.files].slice(0,4);$("#e-i").textContent=e.target.files.length>4?"Only the first 4 photos are used.":"";
  $("#pv").innerHTML="";files.forEach(f=>{const u=URL.createObjectURL(f),i=new Image();i.src=u;i.alt="Selected photo";i.onload=()=>URL.revokeObjectURL(u);$("#pv").append(i)})};
 $("#pf").onsubmit=async e=>{
  e.preventDefault();const v=id=>$("#"+id).value.trim();let ok=true;
  const chk=(id,bad,m)=>{$("#e-"+id).textContent=bad?m:"";if(bad)ok=false};
  chk("t",v("t").length<3,"Enter a title of at least 3 characters.");
  chk("p",v("p")===""||Number(v("p"))<0||!Number.isFinite(Number(v("p"))),"Enter a price in KSh.");
  if(!ok)return;
  const btn=$("#pb");btn.disabled=true;const uploaded=[];
  try{
   for(let i=0;i<files.length;i++){btn.textContent=`Uploading photo ${i+1} of ${files.length}…`;
    const blob=await shrink(files[i]);if(!blob)throw new Error("photo");
    const path=`${session.user.id}/${Date.now()}-${i}.jpg`;
    const {error}=await sb.storage.from(BUCKET).upload(path,blob,{contentType:"image/jpeg"});if(error)throw error;uploaded.push(path)}
   btn.textContent="Publishing…";
   const {data,error}=await sb.from("listings").insert({seller_id:session.user.id,title:v("t"),category:v("c"),price:Math.round(Number(v("p"))),ward:v("w"),description:v("d")||null,images:uploaded}).select("id").single();
   if(error)throw error;
   toast("Listing published");location.hash="item/"+data.id;
  }catch(err){
   if(uploaded.length)await sb.storage.from(BUCKET).remove(uploaded);
   $("#e-i").textContent=err&&err.message==="photo"?"We couldn’t read one of the photos. Use a JPG or PNG.":"Couldn’t publish. Check your connection and try again.";
   btn.disabled=false;btn.textContent="Publish listing"}
 };
}
function accountPage(){
 if(!sb){app.innerHTML=noBackend();return}
 if(!me){location.hash="join";return}
 app.innerHTML=`<div class="pagew"><div class="panel"><div style="display:flex;gap:12px;align-items:center"><div class="avatar">${esc((me.name||"S")[0])}</div><div><h1 style="font-size:1.2rem">${esc(me.name)}</h1><div class="meta">+${esc(digits(me.phone))} ${me.verified?'<span class="badge">Verified</span>':''}</div></div></div>
 <form id="mf" novalidate><label for="mn">Name</label><input class="f" id="mn" maxlength="60" value="${esc(me.name)}"><label for="mw">Ward</label><select class="f" id="mw">${WARDS.map(w=>`<option ${me.ward===w?"selected":""}>${esc(w)}</option>`).join("")}</select><label for="mb">About you</label><textarea class="f" id="mb" maxlength="300">${esc(me.bio||"")}</textarea><div class="err" id="me" role="alert"></div>
 <div class="row" style="margin-top:14px"><button class="btn red">Save profile</button><button class="btn ghost" type="button" id="so">Sign out</button></div></form></div>
 <div class="rowh"><h2 class="med" style="margin:0">My listings</h2><a class="btn red" href="#post">Post an item</a></div><div id="res"></div></div>`;
 $("#mf").onsubmit=async e=>{e.preventDefault();const name=$("#mn").value.trim();if(name.length<2){$("#me").textContent="Enter your name.";return}
  const {error}=await sb.from("profiles").update({name,ward:$("#mw").value,bio:$("#mb").value.trim()}).eq("id",me.id);
  if(error){$("#me").textContent="Couldn’t save. Try again.";return}$("#me").textContent="";await loadMe();toast("Profile saved")};
 $("#so").onclick=()=>sb.auth.signOut();
 feed($("#res"),{mine:true});
}
function route(){
 activeIO&&activeIO.disconnect();activeIO=null;
 const [p,id]=(location.hash.slice(1)||"home").split("/");
 const R={home:()=>home(id),browse,post:postPage,sellers:sellersPage,join:joinPage,account:accountPage,item:()=>item(id),seller:()=>sellerPage(id)};
 (R[p]||(()=>home()))();
 const cur=p==="item"?"browse":p==="seller"?"sellers":p==="join"?"account":p;
 document.querySelectorAll("nav.bar a").forEach(a=>a.dataset.n===cur?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
 if(!(p==="home"&&id))scrollTo(0,0);
 document.title=({home:"Soko – Tharaka Nithi Digital Marketplace | Buy. Sell. Connect.",browse:"Browse – Soko",post:"Post an item – Soko",sellers:"Sellers – Soko",join:"Join Soko",account:"My account – Soko"}[p]||"Soko");
}
addEventListener("hashchange",route);
(async()=>{await loadMe();route()})();
/* scroll progress line + motion controls */
const bar=$("#prog");function prog(){const h=document.documentElement;bar.style.width=(h.scrollTop/Math.max(1,h.scrollHeight-h.clientHeight)*100)+"%"}
addEventListener("scroll",prog,{passive:true});
const mo=store.get("motion",{speed:"med",paused:false});
function applyMotion(){document.documentElement.dataset.speed=mo.speed;document.documentElement.dataset.paused=mo.paused;
 document.querySelectorAll("[data-sp]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.sp===mo.speed));
 $("#pz").setAttribute("aria-pressed",mo.paused);$("#pz").setAttribute("aria-label",mo.paused?"Play animations":"Pause animations");$("#pz").textContent=mo.paused?"▶":"❚❚";store.set("motion",mo)}
document.querySelectorAll("[data-sp]").forEach(b=>b.onclick=()=>{mo.speed=b.dataset.sp;applyMotion()});
$("#pz").onclick=()=>{mo.paused=!mo.paused;applyMotion()};applyMotion();