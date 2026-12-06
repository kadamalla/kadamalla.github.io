/* 8/12  js/drivers.js
   Drivers list, saved house locations, the driver part of each admin order card,
   and the admin Drivers page.
   Demo site: saved in this browser. Real shop: saved on the shop server
   (/api/admin/drivers ..., see server/src/drivers.js).
   All js files share the same names, so keep the order in index.html. */

// drivers
const DEF_DRIVERS=[{id:1,name:"Sunil Silva",phone:"076 555 1234",vehicle:"CAB-4521"},{id:2,name:"Ruwan Jayasinghe",phone:"078 222 9988",vehicle:"BBK-7710"}];
let drivers=ldj("drivers",null);if(!Array.isArray(drivers))drivers=clone(DEF_DRIVERS);
const saveDr=()=>svj("drivers",drivers);
const drvBy=id=>drivers.find(d=>d.id===id);
// the order keeps the driver's name, phone and vehicle (still shown after the driver is removed)
const drvOf=o=>drvBy(o.drv)||(o.drv&&o.drvName?{id:o.drv,name:o.drvName,phone:o.drvPhone||"",vehicle:o.drvVeh||""}:null);
const drvJobs=id=>aoAll().filter(o=>o.drv===id&&o.sent&&o.status<3);
const EMAIL_RE=/^[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,24}$/;

// saved house locations: one for each phone number + address + area
// (on the real site this is a table in the shop database)
const digits=s=>String(s||"").replace(/\D/g,"");
const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
const pKey=o=>digits(o.phone)+"|"+norm(o.addr)+"|"+norm(o.area);
let places=ldj("places",null);
const savePl=()=>svj("places",places);
const placeOf=o=>places[pKey(o)]||null;

// first visit: give the sample orders a driver and one saved house
if(!places||typeof places!=="object"||Array.isArray(places)){
  places={};
  const old=orders.find(o=>o.no==="SN071862"),now=orders.find(o=>o.no==="SN098417");
  if(old){places[pKey(old)]={lat:6.86492,lng:79.89968,acc:8,notes:"Blue gate, opposite the temple",alt:"",ts:old.hist[old.hist.length-1][1],no:old.no,by:"Sunil Silva"};old.drv=1;old.sent=old.date;old.seen=true;old.cash=false}
  if(now&&!now.drv){now.drv=1;now.sent=now.date;now.seen=true}
  savePl();saveO();
}

// map links (Google Maps opens the app on phones). No saved house spot yet: use the location the customer shared at checkout (if any), else the address.
const mapGo=(o,p)=>(p=p||o.pin,"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(p?p.lat+","+p.lng:o.addr+", "+o.area+", Sri Lanka"));
const mapSee=p=>"https://www.google.com/maps/search/?api=1&query="+p.lat+","+p.lng;
const mapEmbed=(o,p)=>(p=p||o.pin,"https://maps.google.com/maps?output=embed&z="+(p?18:16)+"&q="+encodeURIComponent(p?p.lat+","+p.lng:o.addr+", "+o.area+", Sri Lanka"));
const telOf=s=>"tel:"+digits(s);
const waOf=s=>{const d=digits(s);return"https://wa.me/"+(d.startsWith("0")?"94"+d.slice(1):d)};

// admin order card: house location + choose driver
const aoDrv=o=>{
  const p=placeOf(o),d=drvOf(o);
  return`<div class="aodrv">
    <div class="house${p?" ok":o.pin?" pin":""}">${p
      ?`<b>✓ Exact house location saved</b>${p.notes?`<span>${esc(p.notes)}</span>`:""}${p.alt?`<span>Other phone: ${esc(p.alt)}</span>`:""}<a href="${mapSee(p)}" target="_blank" rel="noopener">See on map ↗</a>`
      :o.pin?`<b>📍 Customer shared their location</b><span>Shared when ordering. The driver's map goes there. The driver can save the exact house at the door.</span><a href="${mapSee(o.pin)}" target="_blank" rel="noopener">See on map ↗</a>`
      :`<b>No saved house location yet</b><span>The driver can save it at the door.</span>`}</div>
    ${o.status<3?`<div class="drvpick"><label class="f">Driver<select data-drvsel aria-label="Driver for ${o.no}"><option value="">${LIVE&&!drvLoaded?"Loading drivers…":drivers.length?"Choose a driver":"No drivers yet. Add them on the Drivers page."}</option>${drivers.map(x=>`<option value="${x.id}"${x.id===o.drv?" selected":""}>${esc(x.name)} (${drvJobs(x.id).length} now)</option>`).join("")}</select></label><button type="button" class="ghost" data-send>${d&&o.sent?"Send again":"Send to driver"}</button></div>`:""}
    ${d&&o.sent?`<p class="drvst">${o.status===3?"Delivered by":"Sent to"} <b>${esc(d.name)}</b> · ${esc(d.vehicle)}${o.status<3?` · ${o.seen?`<span class="seen">✓ Driver has seen it${typeof o.seen==="number"?" "+fmtT(o.seen):""}</span>`:"Not seen yet"}`:""}</p>`:""}
  </div>`;
};
$("aoList").addEventListener("click",e=>{
  const b=e.target.closest("[data-send]"),c=e.target.closest("[data-no]");if(!b||!c)return;
  const o=aoAll().find(x=>x.no===c.dataset.no);if(!o||b.disabled)return;
  const d=drvBy(+c.querySelector("[data-drvsel]").value);
  if(!d){toast("Please choose a driver first.");c.querySelector("[data-drvsel]").focus();return}
  if(LIVE){aoSend(o,d,b);return}
  o.drv=d.id;o.sent=Date.now();o.seen=false;saveO();drawAO();
  toast("Order "+o.no+" sent to "+d.name+". It is now in the driver panel.");
  $("aoList").querySelector(`[data-no="${o.no}"] [data-send]`)?.focus();
});

// the real shop: the server saves it and sends an alert to the driver's phone
const aoSend=async(o,d,b)=>{
  b.disabled=true;b.textContent="Sending…";
  const j=await sapi("/admin/order/send",{no:o.no,driver:d.id});
  if(j.ok){
    const i=admO?admO.findIndex(x=>x.no===o.no):-1;if(i>=0)admO[i]=j.order;aoRedraw();
    const a=j.alerts||{};
    toast("Order "+o.no+" sent to "+d.name+". "+(a.sent?"The driver's phone got an alert.":a.phones?"The alert did not reach the phone, so please call the driver.":"The driver has not turned on alerts, so please call the driver."));
    return;
  }
  b.disabled=false;b.textContent="Send to driver";
  if(admFail(j))return;
  toast(j.err);if(j.reload){loadAdmO();loadAdmD()}
};

// packing list: driver and house
const drvPL=o=>{const p=placeOf(o),d=drvOf(o);return(d?`<span>Driver</span><div>${esc(d.name)} · ${esc(d.vehicle)}</div>`:"")+
  `<span>House</span><div>${p?`Saved location${p.notes?": "+esc(p.notes):""}<br><small>${mapSee(p)}</small>`:"No saved location yet"}</div>`};

// customer "My orders": who is bringing it
const drvCust=o=>{const d=drvOf(o);if(!d||!o.sent||o.status!==2)return"";
  return`<p class="odrv"><b>Your driver:</b> ${esc(d.name)} · ${esc(d.vehicle)} <a href="${telOf(d.phone)}">Call ${esc(d.phone)}</a></p>`};

// admin: Drivers page
const drawADr=()=>{
  $("drLink").textContent=location.origin+location.pathname+"#driver";
  if(LIVE&&!drvLoaded){$("drCount").textContent="";$("drList").innerHTML=`<p class="hint">Loading drivers…</p>`;$("plCount").textContent="";$("plList").innerHTML="";loadAdmD();return}
  $("drCount").textContent=drivers.length+(drivers.length===1?" driver":" drivers");
  $("drList").innerHTML=drivers.map(d=>{const n=drvJobs(d.id).length;return`<div class="drrow" data-id="${d.id}">
    <div><b>${esc(d.name)}</b><small>${esc(d.phone)} · ${esc(d.vehicle)}</small>${d.email?`<small>${esc(d.email)}</small>`:""}${LIVE?`<small class="${d.alerts?"alok":""}">${d.alerts?"🔔 Alerts on ("+d.alerts+(d.alerts===1?" phone)":" phones)"):"Alerts not turned on yet"}</small>`:""}</div>
    <span class="cnt">${n} ${n===1?"order":"orders"} now</span>
    <button type="button" class="ghost" data-drdel${n?` disabled title="This driver has orders to deliver"`:""}>Remove</button>
  </div>`}).join("")||`<p class="hint">No drivers yet. Add one below.</p>`;
  const L=Object.entries(places).sort((a,b)=>b[1].ts-a[1].ts);
  $("plCount").textContent=L.length+(L.length===1?" house":" houses");
  $("plList").innerHTML=L.map(([k,p])=>{const o=aoAll().find(x=>pKey(x)===k);return`<div class="drrow" data-plk="${esc(k)}">
    <div><b>${o?esc(o.name)+" · "+esc(o.phone):"Customer "+esc(k.split("|")[0])}</b><small>${o?esc(o.addr)+", "+esc(o.area):""}</small>${p.notes?`<small>${esc(p.notes)}</small>`:""}<small>Saved ${fmtT(p.ts)}${p.by?" by "+esc(p.by):""} · ${p.acc?"± "+p.acc+" m":"from a map link"}</small></div>
    <a class="ghost" href="${mapSee(p)}" target="_blank" rel="noopener">Map ↗</a>
    <button type="button" class="ghost" data-pldel>Remove</button>
  </div>`}).join("")||`<p class="hint">No saved houses yet. Drivers save them at the door.</p>`;
};
let drBusy=false;
$("drForm").addEventListener("submit",async e=>{
  e.preventDefault();if(drBusy)return;
  const name=$("drName").value.trim(),phone=$("drPhone").value.trim(),veh=$("drVeh").value.trim().toUpperCase(),email=$("drEmail").value.trim().toLowerCase();
  const m=$("drMsg"),bad=(t,f)=>{m.textContent=t;m.classList.remove("ok");if(f)$(f).focus()};
  if(name.length<2)return bad("Enter the driver's name.","drName");
  if(digits(phone).length<9)return bad("Enter a phone number like 077 123 4567.","drPhone");
  if(veh.length<2)return bad("Enter the vehicle number.","drVeh");
  if(!EMAIL_RE.test(email))return bad("Enter the driver's Google email (Gmail), like name@gmail.com.","drEmail");
  if(drivers.some(d=>d.email===email))return bad("This email is already a driver.","drEmail");
  const done=n=>{$("drForm").reset();m.textContent=n+" added."+(LIVE?" They can now log in to the driver panel with "+email+".":"");m.classList.add("ok");drawADr()};
  if(!LIVE){drivers.push({id:Math.max(0,...drivers.map(d=>d.id))+1,name,phone,vehicle:veh,email});saveDr();done(name);return}
  drBusy=true;m.textContent="Saving…";m.classList.remove("ok");
  const j=await sapi("/admin/driver",{name,phone,vehicle:veh,email});drBusy=false;
  if(j.ok){drivers.push(j.driver);drivers.sort((a,b)=>a.name.localeCompare(b.name));done(j.driver.name);return}
  if(admFail(j))return;
  bad(j.err,{name:"drName",phone:"drPhone",vehicle:"drVeh",email:"drEmail"}[j.field]);
});
$("drList").addEventListener("click",async e=>{const b=e.target.closest("[data-drdel]");if(!b||b.disabled)return;
  const id=+b.closest("[data-id]").dataset.id,d=drvBy(id);if(!d||!confirm("Remove "+d.name+"? They will not be able to open the driver panel any more."))return;
  if(LIVE){b.disabled=true;const j=await sapi("/admin/driver/delete",{id});b.disabled=false;
    if(!j.ok){if(!admFail(j))toast(j.err);return}}
  drivers=drivers.filter(x=>x.id!==id);if(!LIVE)saveDr();drawADr();toast(d.name+" removed")});
$("plList").addEventListener("click",async e=>{const b=e.target.closest("[data-pldel]");if(!b)return;
  if(!confirm("Remove this saved house location? The driver can save it again next time."))return;
  const k=b.closest("[data-plk]").dataset.plk;
  if(LIVE){const j=await sapi("/admin/place/delete",{k});if(!j.ok){if(!admFail(j))toast(j.err);return}}
  delete places[k];if(!LIVE)savePl();drawADr();toast("House location removed")});

// the real shop: drivers and saved houses from the server
let drvLoaded=false,drvBusy=null;
const loadAdmD=()=>drvBusy||(drvBusy=(async()=>{
  const j=await sapi("/admin/drivers");drvBusy=null;
  if(j.ok){
    drivers=Array.isArray(j.drivers)?j.drivers:[];places=j.places&&typeof j.places==="object"?j.places:{};drvLoaded=true;
    if(!$("vAdmDr").hidden)drawADr();
    if(!$("vAdmO").hidden&&!document.activeElement?.matches?.("#aoList select")&&!aoTyping())aoRedraw();
  }
  else if(!admFail(j)&&!$("vAdmDr").hidden)$("drList").innerHTML=`<p class="hint">${esc(j.err)}</p>`;
})());
