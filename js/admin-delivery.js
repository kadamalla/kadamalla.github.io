/* 7/12  js/admin-delivery.js
   Admin: delivery areas, delivery fee, delivery time and time slots.
   Demo site: saved in this browser. Real shop (LIVE): saved on the shop server.
   All js files share the same names, so keep the order in index.html. */

// admin: delivery areas and time slots
let dvA=clone(areas),dvS=clone(slots),dvDirty=false;
const dvSt=(m,c)=>{const e=$("dvMsg");e.textContent=m;e.className="msg"+(c?" "+c:"")};
const dvRow=(x,i,k)=>`<div class="dvrow${k==="s"?" slot":""}${x.on?"":" off"}" data-t="${k}" data-i="${i}">
  <label class="f${k==="a"?" dvn":""}">${k==="a"?"Area name":"Slot name"}<input data-k="name" value="${esc(x.name)}" maxlength="40" placeholder="${k==="a"?"e.g. Kandy town":"e.g. Night"}"><span class="err">Enter a name</span></label>
  ${k==="a"?`<label class="f">Delivery fee (Rs)<input data-k="fee" type="number" inputmode="numeric" min="0" max="100000" step="1" value="${esc(x.fee)}"><span class="err">0 to 100,000</span></label>
  <label class="f">Delivery time<select data-k="days">${[1,2,3].map(d=>`<option value="${d}"${+x.days===d?" selected":""}>${leadTxt(d)}</option>`).join("")}</select></label>`
  :`<label class="f">Time<input data-k="time" value="${esc(x.time)}" maxlength="30" placeholder="e.g. 8 – 10 pm"><span class="err">Enter the time</span></label>`}
  <div class="dve"><label class="stk"><input type="checkbox" role="switch" data-k="on"${x.on?" checked":""} aria-label="${k==="a"?"We deliver to this area":"Customers can choose this time"}"><span>${x.on?"On":"Off"}</span></label>${x.nw?`<button type="button" class="rm" data-dvrm>Remove</button>`:""}</div>
</div>`;
const drawDV=()=>{
  $("dvA").innerHTML=dvA.map((x,i)=>dvRow(x,i,"a")).join("");
  $("dvS").innerHTML=dvS.map((x,i)=>dvRow(x,i,"s")).join("");
  $("dvACount").textContent=dvA.filter(x=>x.on).length+" on";
  $("dvSCount").textContent=dvS.filter(x=>x.on).length+" on";
  $("dvSAdd").disabled=dvS.length>=6;
};
const dvArr=r=>r.dataset.t==="a"?dvA:dvS;
const dvChanged=()=>{dvDirty=true;dvSt("You have changes that are not saved yet.","warn2")};
$("vAdmD").addEventListener("input",e=>{const k=e.target.dataset.k,r=e.target.closest(".dvrow");if(!k||!r||e.target.type==="checkbox"||e.target.tagName==="SELECT")return;
  dvArr(r)[+r.dataset.i][k]=e.target.value;e.target.closest(".f").classList.remove("bad");dvChanged()});
$("vAdmD").addEventListener("change",e=>{const k=e.target.dataset.k,r=e.target.closest(".dvrow");if(!r||(k!=="on"&&k!=="days"))return;const x=dvArr(r)[+r.dataset.i];
  if(k==="days"){x.days=+e.target.value;dvChanged();return}
  x.on=e.target.checked;dvChanged();drawDV();$("vAdmD").querySelector(`.dvrow[data-t="${r.dataset.t}"][data-i="${r.dataset.i}"] [data-k="on"]`).focus()});
$("vAdmD").addEventListener("click",e=>{const b=e.target.closest("[data-dvrm]");if(!b)return;const r=b.closest(".dvrow"),t=r.dataset.t;dvArr(r).splice(+r.dataset.i,1);dvChanged();drawDV();$(t==="a"?"dvAAdd":"dvSAdd").focus()});
$("dvAAdd").addEventListener("click",()=>{dvA.push({name:"",fee:300,days:1,on:true,nw:true});dvChanged();drawDV();$("dvA").lastElementChild.querySelector('[data-k="name"]').focus()});
$("dvSAdd").addEventListener("click",()=>{if(dvS.length>=6)return;dvS.push({name:"",time:"",on:true,nw:true});dvChanged();drawDV();$("dvS").lastElementChild.querySelector('[data-k="name"]').focus()});
$("dvUndo").addEventListener("click",()=>{dvA=clone(areas);dvS=clone(slots);dvDirty=false;drawDV();dvSt("Changes removed. Showing the saved areas and times.")});
let dvBusy=false;
$("dvSave").addEventListener("click",async()=>{
  if(dvBusy)return;
  let bad=null;
  const chk=(t,i,k,ok)=>{const el=$("vAdmD").querySelector(`.dvrow[data-t="${t}"][data-i="${i}"] [data-k="${k}"]`);el.closest(".f").classList.toggle("bad",!ok);el.setAttribute("aria-invalid",!ok);if(!ok&&!bad)bad=el};
  dvA.forEach((x,i)=>{x.name=String(x.name).trim();const f=Number(x.fee);chk("a",i,"name",!!x.name);chk("a",i,"fee",String(x.fee).trim()!==""&&Number.isInteger(f)&&f>=0&&f<=1e5)});
  dvS.forEach((x,i)=>{x.name=String(x.name).trim();x.time=String(x.time).trim();chk("s",i,"name",!!x.name);chk("s",i,"time",!!x.time)});
  if(bad){dvSt("Please fix the boxes marked in red.","bad");bad.focus();return}
  if(!dvA.some(x=>x.on)||!dvS.some(x=>x.on)){dvSt("Keep at least one area and one time slot On, so customers can order.","bad");return}
  dvA.forEach(x=>{x.fee=+x.fee;delete x.nw});dvS.forEach(x=>{delete x.nw});
  if(LIVE){
    dvBusy=true;$("dvSave").disabled=true;dvSt("Saving…");
    const j=await sapi("/admin/delivery",{areas:dvA,slots:dvS});dvBusy=false;$("dvSave").disabled=false;
    if(j.ok){areas=j.areas;slots=j.slots;dvA=clone(areas);dvS=clone(slots);fillAreas();dvDirty=false;drawDV();if(!$("vCo").hidden)drawCo();
      dvSt("Saved ✓ Checkout now uses these areas, fees and times.","ok");return}
    if(admFail(j))return;
    dvSt(j.err,"bad");
    const t=j.area!==undefined?"a":j.slot!==undefined?"s":null;
    if(t)chk(t,t==="a"?j.area:j.slot,"name",false),bad?.focus();
    return;
  }
  areas=clone(dvA);slots=clone(dvS);svj("areas",areas);svj("slots",slots);fillAreas();dvDirty=false;drawDV();
  dvSt("Saved ✓ Checkout now uses these areas, fees and times.","ok");
});
