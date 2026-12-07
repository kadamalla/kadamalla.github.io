/* 8/13  js/admin-delivery.js
   Admin: delivery areas, delivery fee, delivery time and time slots.
   Demo site: saved in this browser. Real shop (LIVE): saved on the shop server.
   All js files share the same names, so keep the order in index.html. */

// admin: delivery areas and time slots
let dvA=clone(areas),dvS=clone(slots),dvDirty=false,dvPick=null;
const dvSt=(m,c)=>{const e=$("dvMsg");e.textContent=m;e.className="msg"+(c?" "+c:"")};
const dvRow=(x,i,k)=>`<div class="dvrow${k==="s"?" slot":""}${x.on?"":" off"}" data-t="${k}" data-i="${i}">
  <label class="f${k==="a"?" dvn":""}">${k==="a"?"Area name":"Slot name"}<input data-k="name" value="${esc(x.name)}" maxlength="40" placeholder="${k==="a"?"e.g. Kandy town":"e.g. Night"}"><span class="err">Enter a name</span></label>
  ${k==="a"?`<label class="f">Delivery fee (Rs)<input data-k="fee" type="number" inputmode="numeric" min="0" max="100000" step="1" value="${esc(x.fee)}"><span class="err">0 to 100,000</span></label>
  <label class="f">Delivery time<select data-k="days">${[1,2,3].map(d=>`<option value="${d}"${+x.days===d?" selected":""}>${leadTxt(d)}</option>`).join("")}</select></label>
  <label class="f">Deliver up to (km from town)<input data-k="km" type="number" inputmode="decimal" min="0.3" max="20" step="0.1" value="${esc(x.km??"")}"><span class="err">0.3 to 20 km</span></label>
  <div class="f dvpin${dvPick===i?" on":""}"><span>Place on map</span><button type="button" class="ghost" data-k="pick" data-dvpick aria-pressed="${dvPick===i}">${dvPick===i?"Now tap the map…":hasSpot(x)?"Move on map":"Set on map"}</button><small>${hasSpot(x)?"✓ Set":"Not set yet"}</small><span class="err">Set it on the map</span></div>`
  :`<label class="f">Time<input data-k="time" value="${esc(x.time)}" maxlength="30" placeholder="e.g. 8 – 10 pm"><span class="err">Enter the time</span></label>
  <label class="f">Max orders<input data-k="max" type="number" inputmode="numeric" min="0" max="999" step="1" value="${+x.max||""}" placeholder="No limit"><span class="err">0 to 999 (empty = no limit)</span></label>`}
  <div class="dve"><label class="stk"><input type="checkbox" role="switch" data-k="on"${x.on?" checked":""} aria-label="${k==="a"?"We deliver to this area":"Customers can choose this time"}"><span>${x.on?"On":"Off"}</span></label>${x.nw?`<button type="button" class="rm" data-dvrm>Remove</button>`:""}</div>
</div>`;
const drawDV=()=>{
  $("dvA").innerHTML=dvA.map((x,i)=>dvRow(x,i,"a")).join("");
  $("dvS").innerHTML=dvS.map((x,i)=>dvRow(x,i,"s")).join("");
  $("dvACount").textContent=dvA.filter(x=>x.on).length+" on";
  $("dvSCount").textContent=dvS.filter(x=>x.on).length+" on";
  $("dvSAdd").disabled=dvS.length>=6;
  drawDvMap(false);
};
// the map: every area as a light blue patch (areas that are Off are paler). "Set on map" on an area, then tap the map to put its centre there.
let dvLayer=null;
const dvMap=lazyMap($("dvMap"),m=>{
  dvLayer=L.layerGroup().addTo(m);
  m.on("click",e=>{
    if(dvPick===null||!dvA[dvPick]){$("dvMapT").textContent="First tap Set on map (or Move on map) on an area below, then tap here.";return}
    const x=dvA[dvPick];x.lat=+e.latlng.lat.toFixed(6);x.lng=+e.latlng.lng.toFixed(6);if(!(+x.km>0))x.km=3;
    const i=dvPick;dvPick=null;dvChanged();drawDV();
    $("dvMapT").textContent=(x.name||"The new area")+" is set. Change how far (km) if needed.";
    $("vAdmD").querySelector(`.dvrow[data-t="a"][data-i="${i}"] [data-k="km"]`)?.focus({preventScroll:true});
  });
  drawDvMap(true);
},()=>drawDvMap(true));
const drawDvMap=fit=>{
  const m=dvMap();if(!m)return;
  dvLayer.clearLayers();
  const ok=dvA.filter(x=>hasSpot(x)&&+x.km>0);
  dvA.forEach((x,i)=>{if(!hasSpot(x)||!(+x.km>0))return;
    label(circ({...x,km:+x.km},dvPick===i?{pane:"overlayPane",fillColor:"#c0392b",fillOpacity:.25}:x.on?{}:{pane:"zoneOff",fillColor:"#7a8a99"}),x.name||"New area").addTo(dvLayer)});
  if(fit)fitTo(m,ok.map(x=>({...x,km:+x.km})));
  m.getContainer().classList.toggle("picking",dvPick!==null);tidy(m);
};
const dvArr=r=>r.dataset.t==="a"?dvA:dvS;
const dvChanged=()=>{dvDirty=true;dvSt("You have changes that are not saved yet.","warn2")};
$("vAdmD").addEventListener("input",e=>{const k=e.target.dataset.k,r=e.target.closest(".dvrow");if(!k||!r||e.target.type==="checkbox"||e.target.tagName==="SELECT")return;
  dvArr(r)[+r.dataset.i][k]=e.target.value;e.target.closest(".f").classList.remove("bad");dvChanged();if(k==="km"||k==="name")drawDvMap(false)});
$("vAdmD").addEventListener("change",e=>{const k=e.target.dataset.k,r=e.target.closest(".dvrow");if(!r||(k!=="on"&&k!=="days"))return;const x=dvArr(r)[+r.dataset.i];
  if(k==="days"){x.days=+e.target.value;dvChanged();return}
  x.on=e.target.checked;dvChanged();drawDV();$("vAdmD").querySelector(`.dvrow[data-t="${r.dataset.t}"][data-i="${r.dataset.i}"] [data-k="on"]`).focus()});
$("vAdmD").addEventListener("click",e=>{
  const pk=e.target.closest("[data-dvpick]");
  if(pk){const i=+pk.closest(".dvrow").dataset.i;dvPick=dvPick===i?null:i;drawDV();
    $("dvMapT").textContent=dvPick===null?"":"Now tap the map where the centre of "+(dvA[i].name||"the new area")+" is.";
    if(dvPick!==null)$("dvMap").scrollIntoView({behavior:"smooth",block:"center"});return}
  const b=e.target.closest("[data-dvrm]");if(!b)return;dvPick=null;const r=b.closest(".dvrow"),t=r.dataset.t;dvArr(r).splice(+r.dataset.i,1);dvChanged();drawDV();$(t==="a"?"dvAAdd":"dvSAdd").focus()});
$("dvAAdd").addEventListener("click",()=>{if(dvA.length>=30)return;dvA.push({name:"",fee:150,days:1,on:true,km:3,nw:true});dvPick=dvA.length-1;$("dvMapT").textContent="Enter the name, then tap the map where the centre of the new area is.";dvChanged();drawDV();$("dvA").lastElementChild.querySelector('[data-k="name"]').focus()});
$("dvSAdd").addEventListener("click",()=>{if(dvS.length>=6)return;dvS.push({name:"",time:"",max:0,on:true,nw:true});dvChanged();drawDV();$("dvS").lastElementChild.querySelector('[data-k="name"]').focus()});
$("dvUndo").addEventListener("click",()=>{dvA=clone(areas);dvS=clone(slots);dvDirty=false;dvPick=null;$("dvMapT").textContent="";drawDV();drawDvMap(true);dvSt("Changes removed. Showing the saved areas and times.")});
let dvBusy=false;
$("dvSave").addEventListener("click",async()=>{
  if(dvBusy)return;
  let bad=null;
  const chk=(t,i,k,ok)=>{const el=$("vAdmD").querySelector(`.dvrow[data-t="${t}"][data-i="${i}"] [data-k="${k}"]`);el.closest(".f").classList.toggle("bad",!ok);el.setAttribute("aria-invalid",!ok);if(!ok&&!bad)bad=el};
  dvA.forEach((x,i)=>{x.name=String(x.name).trim();const f=Number(x.fee);chk("a",i,"name",!!x.name);chk("a",i,"fee",String(x.fee).trim()!==""&&Number.isInteger(f)&&f>=0&&f<=1e5);
    const km=Number(x.km);chk("a",i,"km",String(x.km??"").trim()!==""&&km>=.3&&km<=20);chk("a",i,"pick",hasSpot(x))});
  dvS.forEach((x,i)=>{x.name=String(x.name).trim();x.time=String(x.time).trim();chk("s",i,"name",!!x.name);chk("s",i,"time",!!x.time);
    const m=String(x.max??"").trim(),mn=Number(m);chk("s",i,"max",m===""||(Number.isInteger(mn)&&mn>=0&&mn<=999))});
  if(bad){dvSt("Please fix the boxes marked in red.","bad");bad.focus();return}
  if(!dvA.some(x=>x.on)||!dvS.some(x=>x.on)){dvSt("Keep at least one area and one time slot On, so customers can order.","bad");return}
  dvA.forEach(x=>{x.fee=+x.fee;x.km=Math.round(+x.km*10)/10;delete x.nw});dvPick=null;dvS.forEach(x=>{x.max=+x.max||0;delete x.nw});
  if(LIVE){
    dvBusy=true;$("dvSave").disabled=true;dvSt("Saving…");
    const j=await sapi("/admin/delivery",{areas:dvA,slots:dvS});dvBusy=false;$("dvSave").disabled=false;
    if(j.ok){areas=j.areas;slots=j.slots;dvA=clone(areas);dvS=clone(slots);fillAreas();drawAreaMaps();dvDirty=false;drawDV();if(!$("vCo").hidden)drawCo();
      dvSt("Saved ✓ Checkout now uses these areas, fees and times.","ok");return}
    if(admFail(j))return;
    dvSt(j.err,"bad");
    const t=j.area!==undefined?"a":j.slot!==undefined?"s":null;
    if(t)chk(t,t==="a"?j.area:j.slot,"name",false),bad?.focus();
    return;
  }
  areas=clone(dvA);slots=clone(dvS);svj("areas",areas);svj("slots",slots);fillAreas();drawAreaMaps();dvDirty=false;drawDV();
  dvSt("Saved ✓ Checkout now uses these areas, fees and times.","ok");
});
