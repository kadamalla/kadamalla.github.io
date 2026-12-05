/* 8/11  js/drivers.js
   Drivers list, saved house locations, the driver part of each admin order card,
   and the admin Drivers page.
   All js files share the same names, so keep the order in index.html. */

// drivers
const DEF_DRIVERS=[{id:1,name:"Sunil Silva",phone:"076 555 1234",vehicle:"CAB-4521"},{id:2,name:"Ruwan Jayasinghe",phone:"078 222 9988",vehicle:"BBK-7710"}];
let drivers=ldj("drivers",null);if(!Array.isArray(drivers))drivers=clone(DEF_DRIVERS);
const saveDr=()=>svj("drivers",drivers);
const drvBy=id=>drivers.find(d=>d.id===id);
const drvJobs=id=>orders.filter(o=>o.drv===id&&o.sent&&o.status<3);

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

// map links (Google Maps opens the app on phones)
const mapGo=(o,p)=>"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(p?p.lat+","+p.lng:o.addr+", "+o.area+", Sri Lanka");
const mapSee=p=>"https://www.google.com/maps/search/?api=1&query="+p.lat+","+p.lng;
const mapEmbed=(o,p)=>"https://maps.google.com/maps?output=embed&z="+(p?18:16)+"&q="+encodeURIComponent(p?p.lat+","+p.lng:o.addr+", "+o.area+", Sri Lanka");
const telOf=s=>"tel:"+digits(s);
const waOf=s=>{const d=digits(s);return"https://wa.me/"+(d.startsWith("0")?"94"+d.slice(1):d)};

// admin order card: house location + choose driver
const aoDrv=o=>{
  const p=placeOf(o),d=drvBy(o.drv);
  return`<div class="aodrv">
    <div class="house${p?" ok":""}">${p
      ?`<b>✓ Exact house location saved</b>${p.notes?`<span>${esc(p.notes)}</span>`:""}${p.alt?`<span>Other phone: ${esc(p.alt)}</span>`:""}<a href="${mapSee(p)}" target="_blank" rel="noopener">See on map ↗</a>`
      :`<b>No saved house location yet</b><span>The driver can save it at the door.</span>`}</div>
    ${o.status<3?`<div class="drvpick"><label class="f">Driver<select data-drvsel aria-label="Driver for ${o.no}"><option value="">Choose a driver</option>${drivers.map(x=>`<option value="${x.id}"${x.id===o.drv?" selected":""}>${esc(x.name)} (${drvJobs(x.id).length} now)</option>`).join("")}</select></label><button type="button" class="ghost" data-send>${d&&o.sent?"Send again":"Send to driver"}</button></div>`:""}
    ${d&&o.sent?`<p class="drvst">${o.status===3?"Delivered by":"Sent to"} <b>${esc(d.name)}</b> · ${esc(d.vehicle)}${o.status<3?` · ${o.seen?"Driver has seen it":"Not seen yet"}`:""}</p>`:""}
  </div>`;
};
$("aoList").addEventListener("click",e=>{
  const b=e.target.closest("[data-send]"),c=e.target.closest("[data-no]");if(!b||!c)return;
  const o=orders.find(x=>x.no===c.dataset.no);if(!o)return;
  const d=drvBy(+c.querySelector("[data-drvsel]").value);
  if(!d){toast("Please choose a driver first.");c.querySelector("[data-drvsel]").focus();return}
  o.drv=d.id;o.sent=Date.now();o.seen=false;saveO();drawAO();
  toast("Order "+o.no+" sent to "+d.name+". It is now in the driver panel.");
  $("aoList").querySelector(`[data-no="${o.no}"] [data-send]`)?.focus();
});

// packing list: driver and house
const drvPL=o=>{const p=placeOf(o),d=drvBy(o.drv);return(d?`<span>Driver</span><div>${esc(d.name)} · ${esc(d.vehicle)}</div>`:"")+
  `<span>House</span><div>${p?`Saved location${p.notes?": "+esc(p.notes):""}<br><small>${mapSee(p)}</small>`:"No saved location yet"}</div>`};

// customer "My orders": who is bringing it
const drvCust=o=>{const d=drvBy(o.drv);if(!d||!o.sent||o.status!==2)return"";
  return`<p class="odrv"><b>Your driver:</b> ${esc(d.name)} · ${esc(d.vehicle)} <a href="${telOf(d.phone)}">Call ${esc(d.phone)}</a></p>`};

// admin: Drivers page
const drawADr=()=>{
  $("drCount").textContent=drivers.length+(drivers.length===1?" driver":" drivers");
  $("drList").innerHTML=drivers.map(d=>{const n=drvJobs(d.id).length;return`<div class="drrow" data-id="${d.id}">
    <div><b>${esc(d.name)}</b><small>${esc(d.phone)} · ${esc(d.vehicle)}</small></div>
    <span class="cnt">${n} ${n===1?"order":"orders"} now</span>
    <button type="button" class="ghost" data-drdel${n?` disabled title="This driver has orders to deliver"`:""}>Remove</button>
  </div>`}).join("")||`<p class="hint">No drivers yet. Add one below.</p>`;
  const L=Object.entries(places).sort((a,b)=>b[1].ts-a[1].ts);
  $("plCount").textContent=L.length+(L.length===1?" house":" houses");
  $("plList").innerHTML=L.map(([k,p])=>{const o=orders.find(x=>pKey(x)===k);return`<div class="drrow" data-plk="${esc(k)}">
    <div><b>${o?esc(o.name)+" · "+esc(o.phone):"Customer "+esc(k.split("|")[0])}</b><small>${o?esc(o.addr)+", "+esc(o.area):""}</small>${p.notes?`<small>${esc(p.notes)}</small>`:""}<small>Saved ${fmtT(p.ts)}${p.by?" by "+esc(p.by):""} · ${p.acc?"± "+p.acc+" m":"from a map link"}</small></div>
    <a class="ghost" href="${mapSee(p)}" target="_blank" rel="noopener">Map ↗</a>
    <button type="button" class="ghost" data-pldel>Remove</button>
  </div>`}).join("")||`<p class="hint">No saved houses yet. Drivers save them at the door.</p>`;
};
$("drForm").addEventListener("submit",e=>{
  e.preventDefault();
  const name=$("drName").value.trim(),phone=$("drPhone").value.trim(),veh=$("drVeh").value.trim().toUpperCase();
  if(!name||digits(phone).length<9||!veh){$("drMsg").textContent="Please fill the name, a phone number and the vehicle number.";$("drMsg").classList.remove("ok");return}
  drivers.push({id:Math.max(0,...drivers.map(d=>d.id))+1,name,phone,vehicle:veh});saveDr();
  $("drForm").reset();$("drMsg").textContent=name+" added.";$("drMsg").classList.add("ok");drawADr();
});
$("drList").addEventListener("click",e=>{const b=e.target.closest("[data-drdel]");if(!b||b.disabled)return;
  const id=+b.closest("[data-id]").dataset.id,d=drvBy(id);if(!d||!confirm("Remove "+d.name+"?"))return;
  drivers=drivers.filter(x=>x.id!==id);saveDr();drawADr();toast(d.name+" removed")});
$("plList").addEventListener("click",e=>{const b=e.target.closest("[data-pldel]");if(!b)return;
  if(!confirm("Remove this saved house location? The driver can save it again next time."))return;
  delete places[b.closest("[data-plk]").dataset.plk];savePl();drawADr();toast("House location removed")});
