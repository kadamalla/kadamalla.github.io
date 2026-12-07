/* 10/13  js/driver-panel.js
   Driver panel (#driver): new order alert, customer details, map, start trip,
   save the exact house location at the gate, delivered.
   Demo site: choose your name, orders are saved in this browser.
   Real shop: the driver logs in with Google (only the emails the admin added),
   orders come from the server (/api/driver/..., see server/src/drivers.js), and
   "Turn on order alerts" makes the phone show new orders even when this page is
   closed (Web Push, see sw.js).
   All js files share the same names, so keep the order in index.html. */

let dMe=load("drvMe",null);   // which driver is using this phone (demo login)
let dPend=null;               // location found by "Use my location now", not saved yet
let dWarn=null;               // order number warned about "no house location"
let dLast=-1,dHtml="";
const isCOD=o=>o.pay==="Cash on delivery";

// ---------- the real shop ----------
let dSrv;                     // undefined = not checked yet, null = not logged in, else the driver
let dO=null,dErr="",dKey="",dChk=null,dBusy=null,dGOn=false;
let dPush="",dQuiet=false;    // alerts on this phone: "" not checked, on, off, denied, ios, none
const dWho=()=>LIVE?dSrv:drvBy(dMe);
const dAll=()=>LIVE?dO||[]:orders;
const dNo=()=>location.hash.slice(8);
const onDrv=()=>!$("vDrv").hidden;
const dPut=o=>{if(!dO||!o)return;const i=dO.findIndex(x=>x.no===o.no);if(i>=0)dO[i]=o;else dO.unshift(o)};
// draw again, but not while the driver is typing in the house location form
const dRedraw=()=>{if(onDrv()&&!document.activeElement?.closest?.("#dSave"))drawDrv(dNo())};
// a driver call answered "not logged in" (or the admin removed this driver)
const dGone=j=>{if(j.http===401&&j.driver){dSrv=null;dO=null;dHtml="";toast("Please log in again.");if(onDrv())drawDrv(dNo());return true}return false};
const dCheck=()=>dChk||(dChk=(async()=>{
  const j=await sapi("/driver/me");dChk=null;
  if(j.ok){dSrv=j.driver||null;dKey=j.key||"";dErr="";if(dSrv)store("drvApp",1)}
  else dErr=j.err;
  if(onDrv()){dHtml="";drawDrv(dNo())}
})());
const dLoad=()=>dBusy||(dBusy=(async()=>{
  const j=await sapi("/driver/orders");dBusy=null;
  if(j.ok){dO=Array.isArray(j.orders)?j.orders:[];if(j.places&&typeof j.places==="object")Object.assign(places,j.places);dErr="";dRedraw()}
  else if(!dGone(j)&&!dO){dErr=j.err;dRedraw()}
})());
// new orders: check every 20 seconds while the panel is open
setInterval(()=>{if(LIVE&&dSrv&&onDrv()&&!document.hidden)dLoad()},20000);
document.addEventListener("visibilitychange",()=>{if(LIVE&&dSrv&&onDrv()&&!document.hidden)dLoad()});

const dLogin=B=>{
  const h=`<div class="box dlog"><h2>Driver login</h2><p class="hint">Log in with the Google account that the shop added for you.</p><div class="admg" id="dG"></div><p class="msg" id="dLMsg" role="status"></p></div>`;
  if(dHtml!==h){B.innerHTML=h;dHtml=h;dGOn=false}
  if(dGOn&&Auth.hookOf()==="drv")return;dGOn=true;
  Auth.adminButton($("dG"),async cred=>{
    const m=$("dLMsg");if(!m)return;
    if(!cred){m.textContent="Google sign-in did not work. Please try again.";m.className="msg bad";return}
    m.textContent="Checking…";m.className="msg";
    const j=await sapi("/driver/login",{credential:cred});
    if(j.ok){dSrv=j.driver;dKey=j.key||"";dO=null;dPush="";store("drvApp",1);toast("Logged in as "+j.driver.name);dHtml="";drawDrv(dNo());scrollTo(0,0)}
    else{m.textContent=j.err;m.className="msg bad"}
  },"drv").then(ok=>{if(!ok){dGOn=false;const m=$("dLMsg");if(m){m.textContent="Google sign-in is not ready. Please check your internet and reload the page.";m.className="msg bad"}}});
};

// ---------- order alerts on this phone (Web Push) ----------
const pushOk=()=>"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
const isIOS=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
const ub64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
const b64=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const subKey=s=>{try{return b64(s.options.applicationServerKey)}catch(e){return""}};
const dPushCheck=async()=>{
  let st="off";
  if(!pushOk())st=isIOS()?"ios":"none";
  else if(Notification.permission==="denied")st="denied";
  else try{
    const r=await navigator.serviceWorker.getRegistration(),s=r&&await r.pushManager.getSubscription();
    if(s&&Notification.permission==="granted"&&(!dKey||subKey(s)===dKey)){
      st="on";
      // tell the server again (once per visit) that this phone gets alerts
      if(!dQuiet){dQuiet=true;sapi("/driver/push",{sub:s.toJSON(),quiet:true}).then(j=>{if(!j.ok&&!dGone(j)&&j.http){dPush="off";dHtml="";dRedraw()}})}
    }
  }catch(e){}
  if(st!==dPush){dPush=st;dHtml="";dRedraw()}
};
const dAlerts=()=>{
  if(!dPush){dPushCheck();return""}
  if(dPush==="on")return`<p class="dal ok">🔔 Order alerts are on for this phone.</p>`;
  const t={
    off:`<b>Turn on order alerts</b><p class="hint">Get a sound and a message on this phone when the shop sends you an order, even when this page is closed.</p><button type="button" class="order" data-push>🔔 Turn on order alerts</button>`,
    ios:`<b>Order alerts on iPhone</b><p class="hint">Tap the Share button <b>⎋</b>, then <b>Add to Home Screen</b>. Open Kadamalla from your home screen, log in, and turn on alerts here.</p>`,
    denied:`<b>Order alerts are blocked</b><p class="hint">Allow notifications for this site in your phone settings, then open this page again.</p>`,
    none:`<b>This browser cannot show order alerts</b><p class="hint">Use Chrome on Android. Until then, keep this page open to hear new orders.</p>`
  }[dPush];
  return`<div class="box dal">${t}<p class="msg" id="dAlMsg" role="status"></p></div>`;
};
const dPushOn=async b=>{
  const say=(t,ok)=>{const m=$("dAlMsg");if(m){m.textContent=t;m.classList.toggle("ok",!!ok)}};
  b.disabled=true;say("Tap Allow on the next message.");
  let p;try{p=await Notification.requestPermission()}catch(e){p=Notification.permission}
  if(p!=="granted"){b.disabled=false;if(p==="denied"){dPush="denied";dHtml="";drawDrv(dNo())}else say("Please tap Allow to get order alerts.");return}
  say("Turning on alerts…");
  try{
    if(!dKey){const j=await sapi("/driver/me");if(j.ok)dKey=j.key||""}
    if(!dKey)throw new Error("no key");
    await navigator.serviceWorker.register("sw.js");
    const reg=await navigator.serviceWorker.ready;
    let s=await reg.pushManager.getSubscription();
    if(s&&subKey(s)!==dKey){await s.unsubscribe();s=null}
    if(!s)s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:ub64(dKey)});
    const j=await sapi("/driver/push",{sub:s.toJSON()});
    if(j.ok){dPush="on";dQuiet=true;dHtml="";drawDrv(dNo());toast(j.sent?"Alerts are on. You will get a test alert now.":"Alerts are on.");return}
    if(dGone(j))return;
    say(j.err);
  }catch(e){console.error(e);say("Could not turn on alerts on this phone. Please try again, or use Chrome.")}
  b.disabled=false;
};
// messages from sw.js: a new order came, or the driver tapped an alert
navigator.serviceWorker?.addEventListener("message",e=>{const d=e.data||{};
  if(d.kd==="order"&&LIVE&&dSrv)dLoad();
  if(d.kd==="open")location.hash="driver"+(/^KD\d{6}$/.test(d.no||"")?"/"+d.no:"");
});

// short sound + vibrate for a new order
const beep=()=>{try{navigator.vibrate?.([200,100,200])}catch(e){}
  try{const A=new(window.AudioContext||window.webkitAudioContext)(),g=A.createGain();g.gain.value=.15;g.connect(A.destination);
    [0,.3].forEach(t=>{const s=A.createOscillator();s.frequency.value=880;s.connect(g);s.start(A.currentTime+t);s.stop(A.currentTime+t+.18)});setTimeout(()=>A.close(),1200)}catch(e){}};

// read a Google Maps link or "6.8649, 79.8997"
const parseLL=s=>{
  s=String(s||"").trim();if(!s)return null;
  if(/goo\.gl|maps\.app/i.test(s))return{err:"Short links cannot be read. Open the link, then copy the two numbers (like 6.8649, 79.8997) and paste them here."};
  const m=s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)||s.match(/[?&](?:q|ll|query|destination|center)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i)||s.match(/^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/);
  if(!m)return{err:"Could not read this. Paste a Google Maps link, or two numbers like 6.8649, 79.8997."};
  const lat=+m[1],lng=+m[2];
  if(lat<5.8||lat>10||lng<79.4||lng>82)return{err:"This place is not in Sri Lanka. Please check the link or numbers."};
  return{lat,lng};
};
const gpsTxt=p=>`Got it: ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)} (± ${p.acc} m)`+(p.acc>50?". Not very exact. Stand outside at the gate and try again.":". Now tap Save house location.");

const dCard=o=>{const p=placeOf(o);return`<a class="box dcard" href="#driver/${o.no}">
  <div class="ohead"><div><b>${o.no}${o.seen?"":` <em class="dtag">New</em>`}</b><small>${fmtDay(o.day)}, ${esc(o.slot)}</small></div><span class="ost s${o.status}">${ST[o.status]}</span></div>
  <p class="daddr"><b>${esc(o.name)}</b><br>${esc(o.addr)}, ${esc(o.area)}</p>
  <div class="dchips"><span class="${p?"ok":o.pin?"pin":""}">${p?"✓ House saved":o.pin?"📍 Customer shared location":"No saved location"}</span><span>${isCOD(o)&&o.status<3?"Collect "+rs(o.total):isCOD(o)?"Cash "+rs(o.total):"Paid online"}</span></div>
</a>`};

const drawDrv=no=>{
  const B=$("dBody"),wait=t=>{dHtml="";B.innerHTML=`<p class="hint">${t}</p>`};
  $("dOut").textContent=LIVE?"Log out":"Change driver";
  if(livePending()){$("dOut").hidden=true;wait("Loading…");return}
  if(LIVE&&dSrv===undefined){
    $("dWho").textContent="";$("dOut").hidden=true;
    if(dErr){dHtml="";B.innerHTML=`<p class="hint">${esc(dErr)}</p><button type="button" class="ghost" data-dretry>Try again</button>`}else wait("Loading…");
    if(!dErr)dCheck();return;
  }
  const me=dWho();
  $("dWho").textContent=me?me.name+" · "+me.vehicle:"";$("dOut").hidden=!me;
  if(!me&&LIVE){dLast=-1;dLogin(B);return}
  if(LIVE&&!dO){
    if(dErr){dHtml="";B.innerHTML=`<p class="hint">${esc(dErr)}</p><button type="button" class="ghost" data-dretry>Try again</button>`}else{wait("Loading your orders…");dLoad()}
    return;
  }
  if(!me){dLast=-1;dHtml="";B.innerHTML=`<div class="box"><h2>Who are you?</h2><p class="hint">Demo: choose your name. On the real site, each driver logs in with Google.</p>
    <div class="dpick">${drivers.map(d=>`<button type="button" class="ghost" data-me="${d.id}"><b>${esc(d.name)}</b><small>${esc(d.vehicle)} · ${drvJobs(d.id).length} to deliver</small></button>`).join("")||`<p class="hint">No drivers yet. The shop admin adds drivers.</p>`}</div></div>`;return}
  const mine=dAll().filter(o=>o.drv===me.id&&o.sent),todo=mine.filter(o=>o.status<3).sort((a,b)=>b.sent-a.sent);
  const o=no?dAll().find(x=>x.no===no):null;
  if(o&&o.drv===me.id&&o.sent&&!o.seen){
    if(!LIVE){o.seen=true;saveO()}
    else{o.seen=Date.now();sapi("/driver/seen",{no:o.no}).then(j=>{if(j.ok)dPut(j.order);else dGone(j)})}
  }
  const unseen=todo.filter(x=>!x.seen);
  if(dLast>=0&&unseen.length>dLast)beep();dLast=unseen.length;
  const alert=unseen.length?`<div class="dnew" role="alert"><span aria-hidden="true">🔔</span><div><b>New order${unseen.length>1?"s":""} for you</b><small>${unseen.map(x=>x.no+" · "+esc(x.area)).join("<br>")}</small></div><a href="#driver/${unseen[0].no}">Open</a></div>`:"";
  let h;
  if(!no){
    const today=new Date().toDateString(),done=mine.filter(x=>x.status===3&&new Date(x.hist[x.hist.length-1][1]).toDateString()===today);
    h=`${alert}${LIVE?dAlerts():""}<div class="phead"><h1>My deliveries</h1><span>${todo.length} to deliver</span></div>
      ${todo.map(dCard).join("")||`<div class="empty"><b>No orders now</b>When the shop sends you an order, it shows here with a sound.</div>`}
      ${done.length?`<h2 class="dsub">Delivered today (${done.length})</h2>${done.map(dCard).join("")}`:""}`;
  }else if(!o||o.drv!==me.id||!o.sent){
    h=`<a class="dback" href="#driver">← My deliveries</a><div class="empty"><b>This order is not for you</b>It may have been sent to another driver.</div>`;
  }else{
    const p=placeOf(o),cod=isCOD(o),pend=dPend&&dPend.no===o.no?dPend:null;
    h=`<a class="dback" href="#driver">← My deliveries</a>${alert}
    <div class="box"><div class="ohead"><div><b>Order ${o.no}</b><small>${fmtDay(o.day)}, ${esc(o.slot)}</small></div><span class="ost s${o.status}">${ST[o.status]}</span></div>${steps(o)}</div>
    <div class="box"><h2>Where to go</h2>
      <div class="house${p?" ok":o.pin?" pin":""}">${p?`<b>✓ Exact house location saved</b><span>Saved ${fmtT(p.ts)}${p.by?" by "+esc(p.by):""}</span>${p.notes?`<span><b>How to find it:</b> ${esc(p.notes)}</span>`:""}`
        :o.pin?`<b>📍 The customer shared their location</b><span>They shared it when ordering, so the map goes there. It may be a little off. At the gate, check it is the right house, then save the house location below.</span>`
        :`<b>No saved location for this house yet</b><span>Use the address and call the customer. At the gate, save the location below.</span>`}</div>
      <div class="dmap"><iframe title="Map of the delivery place" loading="lazy" referrerpolicy="no-referrer" src="${mapEmbed(o,p)}"></iframe></div>
      <div class="dbtns"><a class="order" href="${mapGo(o,p)}" target="_blank" rel="noopener">Drive with Google Maps ↗</a><a class="ghost" href="${telOf(o.phone)}">Call customer</a></div>
    </div>
    <div class="box"><h2>Customer</h2><div class="mini aoinfo">
      <div><span>Name</span><b>${esc(o.name)}</b></div>
      <div><span>Phone</span><b><a href="${telOf(o.phone)}">${esc(o.phone)}</a> · <a href="${waOf(o.phone)}" target="_blank" rel="noopener">WhatsApp</a></b></div>
      ${p&&p.alt?`<div><span>Other phone</span><b><a href="${telOf(p.alt)}">${esc(p.alt)}</a></b></div>`:""}
      <div><span>Address</span><b>${esc(o.addr)}, ${esc(o.area)}</b></div>
      ${o.note?`<div><span>Note</span><b>${esc(o.note)}</b></div>`:""}
      <div><span>Payment</span><b>${cod?`Cash: collect <span class="dcash">${rs(o.total)}</span>`:"Paid online. Nothing to collect."}</b></div>
    </div>
    <details><summary>Items: ${o.items.length} products · ${o.items.reduce((s,x)=>s+x[3],0)} items</summary><div class="mini its">${o.items.map(([,nm,sz,q])=>`<div><span>${esc(nm)} <small>${esc(sz)}</small></span><b>× ${q}</b></div>`).join("")}</div></details></div>
    ${o.status<2?`<div class="box"><h2>Ready to go?</h2><p class="hint">When you leave the shop with this order, tap Start trip. ${LIVE?"The customer sees \"On the way\" in My orders.":"The customer gets a WhatsApp message."}</p><button type="button" class="order" data-trip>Start trip</button></div>`:""}
    ${o.status===2?`<div class="box" id="dSave"><h2>${p?"Update house location":"Save house location"}</h2>
      <p class="hint">At the customer's gate, tap the button below. Next time this customer orders to this address, we will know the exact house.</p>
      <button type="button" class="order" data-gps>📍 Use my location now</button>
      <p class="gps${pend&&pend.acc>50?" warn":""}" id="dGps" role="status">${pend?gpsTxt(pend):""}</p>
      <label class="f">Or paste a Google Maps link or numbers<input id="dLink" placeholder="e.g. 6.8649, 79.8997" autocomplete="off"></label>
      <label class="f">How to find the house <small>(optional)</small><textarea id="dNotes" placeholder="e.g. Blue gate, next to the shop">${esc(p?.notes||"")}</textarea></label>
      <label class="f">Other phone number <small>(optional)</small><input id="dAlt" inputmode="tel" value="${esc(p?.alt||"")}" placeholder="e.g. a family member"></label>
      <p class="msg" id="dPMsg" role="status"></p>
      <button type="button" class="ghost" data-psave>Save house location</button></div>
    <div class="box"><h2>Finish</h2>
      ${cod?`<label class="dcod"><input type="checkbox" id="dCash"${o.cash?" checked":""}> I collected ${rs(o.total)} in cash</label>`:""}
      <p class="msg" id="dMsg" role="status"></p>
      <button type="button" class="order" data-done>Delivered</button></div>`:""}
    ${o.status===3?`<div class="box"><h2>✓ Delivered</h2><p class="hint" style="margin:0">${fmtT(o.hist[o.hist.length-1][1])}${cod?" · Cash "+rs(o.total):""}</p></div>`:""}`;
  }
  if(h!==dHtml){
    // keep what the driver typed in the house location form
    const keep=["dLink","dNotes","dAlt"].map(id=>$(id)&&[id,$(id).value]).filter(Boolean),kc=$("dCash")?.checked,was=B.dataset.no;
    B.innerHTML=h;dHtml=h;B.dataset.no=no||"";
    if(was===(no||"")){keep.forEach(([id,v])=>{if($(id))$(id).value=v});if(kc!==undefined&&$("dCash"))$("dCash").checked=kc}
  }
};

$("dOut").addEventListener("click",async()=>{
  if(LIVE){
    const b=$("dOut");b.disabled=true;let s=null;
    try{const r=await navigator.serviceWorker?.getRegistration();s=r&&await r.pushManager.getSubscription()}catch(e){}
    const j=await sapi("/driver/logout",{endpoint:s?s.endpoint:""});b.disabled=false;
    if(!j.ok&&!j.http){toast(j.err);return}
    try{if(s)await s.unsubscribe()}catch(e){}   // this phone stops getting alerts
    dSrv=null;dO=null;dPush="";dQuiet=false;dPend=null;store("drvApp",0);toast("Logged out of the driver panel");
    dHtml="";if(location.hash==="#driver")drawDrv("");else location.hash="driver";return;
  }
  dMe=null;store("drvMe",null);dPend=null;if(location.hash==="#driver")drawDrv("");else location.hash="driver"});
$("vDrv").addEventListener("change",e=>{if(e.target.id!=="dCash")return;const o=dAll().find(x=>x.no===dNo());if(o){o.cash=e.target.checked;if(!LIVE)saveO();dHtml=""}});
$("vDrv").addEventListener("click",async e=>{
  const b=e.target.closest("button");if(!b||b.disabled)return;
  if(b.dataset.me){dMe=+b.dataset.me;store("drvMe",dMe);drawDrv(dNo());scrollTo(0,0);return}
  if(b.hasAttribute("data-dretry")){dErr="";drawDrv(dNo());return}
  if(b.hasAttribute("data-push")){dPushOn(b);return}
  const me=dWho(),o=dAll().find(x=>x.no===dNo());if(!o||!me||o.drv!==me.id)return;
  const msg=(id,t,ok)=>{const m=$(id);if(!m)return;m.textContent=t;m.classList.toggle("ok",!!ok)};
  // the real shop: send to the server, then draw the order again
  const call=async(path,body,id)=>{
    b.disabled=true;const j=await sapi(path,body);b.disabled=false;
    if(j.ok)return j;
    if(dGone(j))return null;
    if(id&&$(id))msg(id,j.err);else toast(j.err);
    if(j.reload)dLoad();
    return null;
  };
  if(b.hasAttribute("data-trip")&&LIVE){
    const j=await call("/driver/trip",{no:o.no});if(!j)return;
    dPut(j.order);dHtml="";drawDrv(o.no);toast("Trip started.");$("dSave")?.scrollIntoView({behavior:"smooth",block:"start"});
  }
  else if(b.hasAttribute("data-trip")){
    for(let s=o.status+1;s<=2;s++)o.hist.push([s,Date.now()]);o.status=2;saveO();drawDrv(o.no);
    toast("Trip started. WhatsApp sent to "+o.phone+": On the way (demo)");$("dSave")?.scrollIntoView({behavior:"smooth",block:"start"});
  }
  else if(b.hasAttribute("data-gps")){
    if(!navigator.geolocation){msg("dGps","This phone cannot share its location. Paste a map link below.");return}
    msg("dGps","Finding your location… please wait.");$("dGps").classList.remove("warn");b.disabled=true;
    navigator.geolocation.getCurrentPosition(pos=>{
      dPend={no:o.no,lat:pos.coords.latitude,lng:pos.coords.longitude,acc:Math.round(pos.coords.accuracy)};b.disabled=false;
      const g=$("dGps");if(!g)return;g.textContent=gpsTxt(dPend);g.classList.toggle("warn",dPend.acc>50);
    },err=>{b.disabled=false;const g=$("dGps");if(!g)return;g.classList.add("warn");
      g.textContent=err.code===1?"Location is blocked. Allow location for this site in your phone settings, or paste a map link below.":"Could not find your location. Go outside and try again, or paste a map link below.";
    },{enableHighAccuracy:true,timeout:15000,maximumAge:0});
  }
  else if(b.hasAttribute("data-psave")){
    const old=placeOf(o),lk=$("dLink").value;let at=null;
    if(lk.trim()){const r=parseLL(lk);if(r.err){msg("dPMsg",r.err);$("dLink").focus();return}at={...r,acc:old&&old.lat===r.lat&&old.lng===r.lng?old.acc:0}}
    else if(dPend&&dPend.no===o.no)at=dPend;
    else if(old)at=old;
    if(!at){msg("dPMsg","First tap \"Use my location now\" at the gate, or paste a map link.");return}
    if(LIVE){
      const j=await call("/driver/place",{no:o.no,lat:at.lat,lng:at.lng,acc:at.acc||0,notes:$("dNotes").value.trim(),alt:$("dAlt").value.trim()},"dPMsg");if(!j)return;
      places[j.k]=j.place;
    }else{
      places[pKey(o)]={lat:at.lat,lng:at.lng,acc:at.acc||0,notes:$("dNotes").value.trim(),alt:$("dAlt").value.trim(),ts:Date.now(),no:o.no,by:me.name};savePl();
    }
    dPend=null;$("dLink").value="";dHtml="";drawDrv(o.no);toast("House location saved. Next time we will know this house.");
  }
  else if(b.hasAttribute("data-done")){
    if(isCOD(o)&&!$("dCash").checked){msg("dMsg","Please collect "+rs(o.total)+" and tick the box first.");$("dCash").focus();return}
    if(!placeOf(o)&&dWarn!==o.no){dWarn=o.no;msg("dMsg","You did not save the house location. Save it above, or tap Delivered again to finish without it.");return}
    if(LIVE){
      const j=await call("/driver/done",{no:o.no,cash:isCOD(o)},"dMsg");if(!j)return;
      dPut(j.order);dWarn=null;toast("Delivered. Thank you!");location.hash="driver";return;
    }
    o.status=3;o.hist.push([3,Date.now()]);if(isCOD(o))o.cash=true;saveO();dWarn=null;
    toast("Delivered. WhatsApp sent to "+o.phone+" (demo)");location.hash="driver";
  }
});

// keep the admin and driver tabs up to date (on the real site, the server sends updates)
window.addEventListener("storage",e=>{
  if(LIVE)return;
  if(e.key==="orders")orders=ldj("orders",[]);else if(e.key==="places")places=ldj("places",{});else if(e.key==="drivers")drivers=ldj("drivers",[]);else return;
  const h=location.hash.slice(1),a=document.activeElement;
  if(h==="driver"||h.startsWith("driver/")){if(!a?.closest?.("#dSave"))drawDrv(h.slice(7))}
  else if(h==="admin/orders"){if(!a?.matches?.("#aoList select"))drawAO()}
  else if(h==="admin/drivers")drawADr();
  else if(h==="orders")drawOrd();
  aoBadge();
});
