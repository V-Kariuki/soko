/* Soko DEMO backend: a tiny in-browser stand-in for Supabase so the site works with no server.
   Sample data + anything you post is stored in this browser only. Add ?reset to the URL to start fresh. */
(function(){
"use strict";
const LS="soko-demo-db",LI="soko-demo-imgs",LU="soko-demo-session";
const ls={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
if(/[?&]reset\b/.test(location.search)){[LS,LI,LU].forEach(k=>localStorage.removeItem(k));history.replaceState(null,"",location.pathname+location.hash)}
const uuid=()=>(crypto.randomUUID?crypto.randomUUID():"id-"+Date.now()+Math.random().toString(16).slice(2));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const PAL={"Farm produce":["#2f7d32","#a5d86b","🌽"],"Livestock":["#8a5a2b","#e7c08a","🐄"],"Electronics":["#243b6b","#6fa8ff","📱"],"Vehicles":["#7a1f2b","#f08a5d","🏍️"],"Property":["#2d6a6a","#9ad5c8","🏠"],"Fashion":["#8b2d6b","#f4a6d0","👗"],"Home & garden":["#4d7a2a","#d5e39a","🪴"],"Services":["#5a4a2a","#f0c14b","🛠️"]};
function svgFor(path){const [,cat,n]=String(path).split(":");const p=PAL[cat]||PAL.Services,k=Number(n)||0;
 const svg=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 600'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${p[0]}'/><stop offset='1' stop-color='${p[1]}'/></linearGradient></defs><rect width='800' height='600' fill='url(#g)'/><circle cx='${120+(k*97)%560}' cy='${90+(k*53)%320}' r='190' fill='white' fill-opacity='.13'/><circle cx='${700-(k*71)%420}' cy='${520-(k*37)%200}' r='130' fill='white' fill-opacity='.10'/><text x='400' y='370' font-size='230' text-anchor='middle'>${p[2]}</text></svg>`;
 return "data:image/svg+xml;utf8,"+encodeURIComponent(svg)}
const DEMO_KEY="254712345678@phone.soko.tharakanithi.go.ke";
function seed(){
 const t=m=>new Date(Date.now()-m*60000).toISOString();
 const P=[["Wanjiku Mwangi","Chuka",1,"Fresh produce straight from my farm in Chuka. Delivery within town.","254712345678"],
  ["Mwenda Kinoti","Chogoria",1,"Dairy goats, chicken and beehives. Visit us in Chogoria.","254700000002"],
  ["Grace Kawira","Mitheru",0,"Fashion and kitenge, made to order.","254700000003"],
  ["Peter Murithi","Chuka",1,"Electronics, phones and solar. Repairs available.","254700000004"],
  ["Mary Karimi","Marimanti",0,"Honey, nuts and farm goods from Marimanti.","254700000005"],
  ["James Njeru","Magumoni",0,"Transport, hire and property listings.","254700000006"],
  ["Faith Gakii","Mariani",1,"Home and garden supplies, trees and seedlings.","254700000007"],
  ["Samuel Mutwiri","Igambang'ombe",0,"Bicycles, motorbikes and spare parts.","254700000008"]];
 const profiles=P.map((p,i)=>({id:"p"+(i+1),name:p[0],ward:p[1],verified:!!p[2],bio:p[3],phone:p[4],created_at:t(9000-i*100)}));
 const L=[["Ripe bananas, large bunch","Farm produce",450,1,"Sweet ripe bananas harvested this week. Delivery within Chuka."],
 ["Hass avocados, 50 pieces","Farm produce",1500,1,"Export-grade Hass avocados, ready for market."],
 ["Fresh tomatoes, 1 crate","Farm produce",2200,5,"Firm red tomatoes, picked this morning."],
 ["Sukuma wiki, 10 bundles","Farm produce",300,1,"Fresh kale bundles, washed and tied."],
 ["Irish potatoes, 50kg bag","Farm produce",2800,5,"Good quality Shangi potatoes, 50kg bag."],
 ["Tharaka honey, 1 litre","Farm produce",800,5,"Pure natural honey from local beehives."],
 ["Macadamia nuts, 5kg","Farm produce",1750,5,"Dried macadamia, in shell. Ideal for resale."],
 ["Passion fruits, 1 crate","Farm produce",1800,1,"Sweet purple passion fruits, one full crate."],
 ["Dairy goat, 2 years","Livestock",12000,2,"Healthy Toggenburg cross, vaccinated, good milk yield."],
 ["Improved Kienyeji chicks","Livestock",150,2,"One-month-old chicks, price per chick."],
 ["Friesian heifer, in calf","Livestock",85000,2,"Seven months in calf, good lineage, dewormed."],
 ["Rabbits, breeding pair","Livestock",2500,2,"New Zealand White pair, 4 months old."],
 ["Langstroth beehive","Livestock",5500,2,"Complete hive with frames, ready to colonise."],
 ["Smartphone, 64GB, like new","Electronics",9500,4,"Used 6 months, with charger and case."],
 ["32-inch digital TV","Electronics",11500,4,"Full HD, one year warranty remaining."],
 ["Solar panel 100W with controller","Electronics",7800,4,"Complete kit with 10A controller and cables."],
 ["HP laptop, 8GB RAM","Electronics",24500,4,"Core i5, 256GB SSD, battery lasts 4 hours."],
 ["Honda 125 boda boda","Vehicles",95000,8,"2021 model, all papers in order, well maintained."],
 ["Adult bicycle, steel frame","Vehicles",6500,8,"Strong frame, new tyres, ready to ride."],
 ["Quarter-acre plot, Chuka","Property",450000,6,"Near the main road, title deed ready, water nearby."],
 ["2-bedroom house to let, Chogoria","Property",7000,6,"Per month. Own compound, water and electricity."],
 ["Kitenge dresses, assorted","Fashion",1200,3,"Made to measure, choose from many patterns."],
 ["Leather shoes, size 42","Fashion",2300,3,"Handmade leather shoes, hardly worn."],
 ["5,000L water tank","Home & garden",21000,7,"Plastic tank, delivered and installed locally."],
 ["Wooden dining set, 6 seats","Home & garden",18500,7,"Solid mahogany table with six chairs."],
 ["Grevillea tree seedlings","Home & garden",20,7,"Price per seedling, minimum 50."],
 ["Phone repair, screens and batteries","Services",500,4,"From KSh 500. Same-day service in Chuka town."],
 ["Pickup truck hire","Services",3500,6,"Per trip within the county, driver included."]];
 const listings=L.map((l,i)=>({id:"l"+(i+1),seller_id:"p"+l[3],title:l[0],category:l[1],price:l[2],ward:profiles[l[3]-1].ward,description:l[4],images:["seed:"+l[1]+":"+i],status:"active",created_at:t(20+i*47)}));
 return {profiles,listings,users:[{id:"p1",key:DEMO_KEY,password:"demo1234"}]};
}
let db=ls.get(LS)||seed(),imgs=ls.get(LI)||{},uid=ls.get(LU)||null;
const save=()=>ls.set(LS,db), listeners=[];
const sessionObj=()=>uid?{user:{id:uid}}:null;
const emit=ev=>listeners.forEach(f=>f(ev,sessionObj()));
function Q(table){
 const st={table,op:"select",filters:[],ors:null,orders:[],range:null,limit:null,single:null,payload:null,sel:"*",returning:false};
 const api={
  select(s){if(st.op==="select")st.sel=s||"*";else{st.returning=true;st.sel=s||"*"}return api},
  insert(p){st.op="insert";st.payload=p;return api},update(p){st.op="update";st.payload=p;return api},delete(){st.op="delete";return api},
  eq(c,v){st.filters.push([c,v]);return api},or(s){st.ors=s;return api},
  order(c,o){st.orders.push([c,o&&o.ascending===false?-1:1]);return api},
  range(a,b){st.range=[a,b];return api},limit(n){st.limit=n;return api},
  maybeSingle(){st.single="maybe";return api},single(){st.single="one";return api},
  then(res,rej){return run(st).then(res,rej)}};
 return api}
async function run(st){
 await wait(140);
 const err=m=>({data:null,error:{message:m}}),t=st.table,rows=db[t];
 if(!rows)return err("unknown table");
 const vis=r=>t!=="listings"||r.status==="active"||(r.seller_id===uid&&r.status!=="removed");
 const match=r=>st.filters.every(([c,v])=>r[c]===v);
 const shape=r=>{const o={...r};if(t==="listings"&&/seller:/.test(st.sel||"")){const p=db.profiles.find(x=>x.id===r.seller_id);o.seller=p?{id:p.id,name:p.name,ward:p.ward,phone:p.phone,verified:p.verified}:null}return o};
 const out=l=>st.single==="maybe"?{data:l[0]||null,error:null}:st.single==="one"?(l[0]?{data:l[0],error:null}:err("not found")):{data:l,error:null};
 if(st.op==="select"){
  let r=rows.filter(x=>vis(x)&&match(x));
  if(st.ors){const m=/ilike\.%(.*?)%/.exec(st.ors),q=m?m[1].toLowerCase():"";if(q)r=r.filter(x=>((x.title||"")+" "+(x.description||"")).toLowerCase().includes(q))}
  r.sort((a,b)=>{for(const [c,d] of st.orders){let x=a[c],y=b[c];if(c==="created_at"){x=Date.parse(x);y=Date.parse(y)}if(x===y)continue;return (x>y?1:-1)*d}return 0});
  if(st.range)r=r.slice(st.range[0],st.range[1]+1);if(st.limit)r=r.slice(0,st.limit);
  return out(r.map(shape))}
 if(!uid)return err("not signed in");
 if(st.op==="insert"){
  if(t!=="listings")return err("not allowed");const made=[];
  for(const p of [].concat(st.payload)){if(p.seller_id!==uid||!p.title||p.title.length<3)return err("not allowed");
   const row={id:uuid(),seller_id:uid,title:p.title,category:p.category,price:p.price,ward:p.ward,description:p.description||null,images:(p.images||[]).slice(0,4),status:"active",created_at:new Date().toISOString()};
   rows.unshift(row);made.push(row)}
  save();return st.returning?out(made.map(shape)):{data:null,error:null}}
 const own=r=>t==="profiles"?r.id===uid:r.seller_id===uid;
 if(st.op==="update"){
  rows.filter(r=>match(r)&&own(r)&&vis(r)).forEach(r=>{const p={...st.payload};if(t==="profiles"){delete p.verified;delete p.phone}
   if(t==="listings"&&p.status&&!["active","sold"].includes(p.status))delete p.status;Object.assign(r,p)});
  save();return {data:null,error:null}}
 if(st.op==="delete"){
  if(t==="listings")db.listings=rows.filter(r=>!(match(r)&&own(r)));save();return {data:null,error:null}}
 return err("unsupported")}
const client={
 from:Q,
 storage:{from:()=>({
  async upload(path,blob){await wait(250);const d=await new Promise(res=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=()=>res("");f.readAsDataURL(blob)});
   if(!d)return {data:null,error:{message:"read"}};imgs[path]=d;ls.set(LI,imgs);return {data:{path},error:null}},
  getPublicUrl(path){path=String(path);return {data:{publicUrl:path.startsWith("seed:")?svgFor(path):(imgs[path]||svgFor("seed:Services:0"))}}},
  async remove(paths){(paths||[]).forEach(p=>delete imgs[p]);ls.set(LI,imgs);return {data:[],error:null}}})},
 auth:{
  async getSession(){return {data:{session:sessionObj()}}},
  onAuthStateChange(cb){listeners.push(cb);return {data:{subscription:{unsubscribe(){}}}}},
  async signUp({email,phone,password,options}){await wait(300);const key=(email||phone||"").toLowerCase();
   if(db.users.some(u=>u.key===key))return {data:{session:null,user:null},error:{message:"User already registered"}};
   const m=(options&&options.data)||{},id=uuid();
   db.users.push({id,key,password});
   db.profiles.unshift({id,name:String(m.name||"Soko seller").slice(0,60),phone:String(m.phone||"").replace(/\D/g,""),ward:m.ward||null,bio:"Local seller on Soko.",verified:false,created_at:new Date().toISOString()});
   save();uid=id;ls.set(LU,uid);emit("SIGNED_IN");return {data:{session:sessionObj(),user:{id}},error:null}},
  async signInWithPassword({email,phone,password}){await wait(300);const key=(email||phone||"").toLowerCase();
   const u=db.users.find(x=>x.key===key&&x.password===password);
   if(!u)return {data:{session:null},error:{message:"Invalid login credentials"}};
   uid=u.id;ls.set(LU,uid);emit("SIGNED_IN");return {data:{session:sessionObj()},error:null}},
  async signOut(){uid=null;localStorage.removeItem(LU);emit("SIGNED_OUT");return {error:null}},
  async verifyOtp(){return {error:{message:"OTP is not used in the demo"}}}}
};
window.supabase={createClient:()=>client};
/* demo ribbon */
const r=document.createElement("div");r.setAttribute("role","note");
r.style.cssText="background:#1f2a2a;color:#fff;font:500 12.5px/1.4 system-ui,sans-serif;padding:7px 14px;text-align:center";
r.innerHTML="<b style='color:#ffb866'>DEMO</b> · sample data, saved on this device only · try <b>0712 345 678</b> / <b>demo1234</b> or create an account · <a href='?reset' style='color:#ffb866;text-decoration:underline'>Reset demo</a>";
document.body.insertBefore(r,document.body.firstChild);
})();