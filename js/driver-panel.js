/* 9/11  js/driver-panel.js
   Driver panel (#driver): new order alert, customer details, map, start trip,
   save the exact house location at the gate, delivered.
   All js files share the same names, so keep the order in index.html. */

let dMe=load("drvMe",null);   // which driver is using this phone (demo login)
let dPend=null;               // location found by "Use my location now", not saved yet
let dWarn=null;               // order number warned about "no house location"
let dLast=-1,dHtml="";
const isCOD=o=>o.pay==="Cash on delivery";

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
  <div class="dchips"><span class="${p?"ok":""}">${p?"✓ House saved":"No saved location"}</span><span>${isCOD(o)&&o.status<3?"Collect "+rs(o.total):isCOD(o)?"Cash "+rs(o.total):"Paid online"}</span></div>
</a>`};

const drawDrv=no=>{
  const me=drvBy(dMe),B=$("dBody");
  $("dWho").textContent=me?me.name+" · "+me.vehicle:"";$("dOut").hidden=!me;
  if(!me){dLast=-1;dHtml="";B.innerHTML=`<div class="box"><h2>Who are you?</h2><p class="hint">Demo: choose your name. On the real site, each driver logs in with a WhatsApp code.</p>
    <div class="dpick">${drivers.map(d=>`<button type="button" class="ghost" data-me="${d.id}"><b>${esc(d.name)}</b><small>${esc(d.vehicle)} · ${drvJobs(d.id).length} to deliver</small></button>`).join("")||`<p class="hint">No drivers yet. The shop admin adds drivers.</p>`}</div></div>`;return}
  const mine=orders.filter(o=>o.drv===me.id&&o.sent),todo=mine.filter(o=>o.status<3).sort((a,b)=>b.sent-a.sent);
  const o=no?orders.find(x=>x.no===no):null;
  if(o&&o.drv===me.id&&o.sent&&!o.seen){o.seen=true;saveO()}
  const unseen=todo.filter(x=>!x.seen);
  if(dLast>=0&&unseen.length>dLast)beep();dLast=unseen.length;
  const alert=unseen.length?`<div class="dnew" role="alert"><span aria-hidden="true">🔔</span><div><b>New order${unseen.length>1?"s":""} for you</b><small>${unseen.map(x=>x.no+" · "+esc(x.area)).join("<br>")}</small></div><a href="#driver/${unseen[0].no}">Open</a></div>`:"";
  let h;
  if(!no){
    const today=new Date().toDateString(),done=mine.filter(x=>x.status===3&&new Date(x.hist[x.hist.length-1][1]).toDateString()===today);
    h=`${alert}<div class="phead"><h1>My deliveries</h1><span>${todo.length} to deliver</span></div>
      ${todo.map(dCard).join("")||`<div class="empty"><b>No orders now</b>When the shop sends you an order, it shows here with a sound.</div>`}
      ${done.length?`<h2 class="dsub">Delivered today (${done.length})</h2>${done.map(dCard).join("")}`:""}`;
  }else if(!o||o.drv!==me.id||!o.sent){
    h=`<a class="dback" href="#driver">← My deliveries</a><div class="empty"><b>This order is not for you</b>It may have been sent to another driver.</div>`;
  }else{
    const p=placeOf(o),cod=isCOD(o),pend=dPend&&dPend.no===o.no?dPend:null;
    h=`<a class="dback" href="#driver">← My deliveries</a>${alert}
    <div class="box"><div class="ohead"><div><b>Order ${o.no}</b><small>${fmtDay(o.day)}, ${esc(o.slot)}</small></div><span class="ost s${o.status}">${ST[o.status]}</span></div>${steps(o)}</div>
    <div class="box"><h2>Where to go</h2>
      <div class="house${p?" ok":""}">${p?`<b>✓ Exact house location saved</b><span>Saved ${fmtT(p.ts)}${p.by?" by "+esc(p.by):""}</span>${p.notes?`<span><b>How to find it:</b> ${esc(p.notes)}</span>`:""}`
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
    ${o.status<2?`<div class="box"><h2>Ready to go?</h2><p class="hint">When you leave the shop with this order, tap Start trip. The customer gets a WhatsApp message.</p><button type="button" class="order" data-trip>Start trip</button></div>`:""}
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
  if(h!==dHtml){B.innerHTML=h;dHtml=h}
};

$("dOut").addEventListener("click",()=>{dMe=null;store("drvMe",null);dPend=null;if(location.hash==="#driver")drawDrv("");else location.hash="driver"});
$("vDrv").addEventListener("change",e=>{if(e.target.id!=="dCash")return;const o=orders.find(x=>x.no===location.hash.slice(8));if(o){o.cash=e.target.checked;saveO();dHtml=""}});
$("vDrv").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.me){dMe=+b.dataset.me;store("drvMe",dMe);drawDrv(location.hash.slice(8));scrollTo(0,0);return}
  const o=orders.find(x=>x.no===location.hash.slice(8));if(!o||o.drv!==dMe)return;
  const msg=(id,t,ok)=>{const m=$(id);m.textContent=t;m.classList.toggle("ok",!!ok)};
  if(b.hasAttribute("data-trip")){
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
    places[pKey(o)]={lat:at.lat,lng:at.lng,acc:at.acc||0,notes:$("dNotes").value.trim(),alt:$("dAlt").value.trim(),ts:Date.now(),no:o.no,by:drvBy(dMe).name};
    savePl();dPend=null;dHtml="";drawDrv(o.no);toast("House location saved. Next time we will know this house.");
  }
  else if(b.hasAttribute("data-done")){
    if(isCOD(o)&&!$("dCash").checked){msg("dMsg","Please collect "+rs(o.total)+" and tick the box first.");$("dCash").focus();return}
    if(!placeOf(o)&&dWarn!==o.no){dWarn=o.no;msg("dMsg","You did not save the house location. Save it above, or tap Delivered again to finish without it.");return}
    o.status=3;o.hist.push([3,Date.now()]);if(isCOD(o))o.cash=true;saveO();dWarn=null;
    toast("Delivered. WhatsApp sent to "+o.phone+" (demo)");location.hash="driver";
  }
});

// keep the admin and driver tabs up to date (on the real site, the server sends updates)
window.addEventListener("storage",e=>{
  if(e.key==="orders")orders=ldj("orders",[]);else if(e.key==="places")places=ldj("places",{});else if(e.key==="drivers")drivers=ldj("drivers",[]);else return;
  const h=location.hash.slice(1),a=document.activeElement;
  if(h==="driver"||h.startsWith("driver/")){if(!a?.closest?.("#dSave"))drawDrv(h.slice(7))}
  else if(h==="admin/orders"){if(!a?.matches?.("#aoList select"))drawAO()}
  else if(h==="admin/drivers")drawADr();
  else if(h==="orders")drawOrd();
  aoBadge();
});
