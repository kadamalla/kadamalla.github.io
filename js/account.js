/* 3/13  js/account.js
   Customer profile, profile photo and saved addresses (max 3).
   All js files share the same names, so keep the order in index.html. */

// profile and addresses (max 3)
const MAXA=3;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
// the logged-in customer (see js/auth.js). Nobody logged in = empty profile.
let prof={name:"",phone:""},addrs=[];
let editId=null,delId=null,coSel=null;
const aKey=()=>"addrs:"+(Auth.me()?.key||"");   // each customer has their own addresses
const loadUser=()=>{
  const m=Auth.me();
  prof=m?{name:m.name,phone:m.phone,...(m.pic?{pic:m.pic}:{})}:{name:"",phone:""};
  addrs=m?load(aKey(),null):[];
  if(m&&!Array.isArray(addrs)){
    addrs=[];
    if(m.key==="0771234567"){   // the sample customer: keep the address list from the older demo
      const old=load("addrs",null);
      addrs=Array.isArray(old)?old:[{id:1,lbl:"Home",addr:"No. 24, Temple Road, Marandagahamula",area:0,pin:{lat:7.230412,lng:79.990215},note:"Blue gate",def:true}];
      try{localStorage.removeItem("addrs")}catch(e){}
    }
    store(aKey(),addrs);
  }
  addrs.forEach(x=>{x.lbl={Gedara:"Home",Wena:"Other"}[x.lbl]||x.lbl});
  editId=null;delId=null;coSel=null;
  const cn=document.getElementById("cName");if(cn)cn.value="";
};
const saveProf=()=>Auth.save({name:prof.name,pic:prof.pic||""});
loadUser();
const areaName=i=>areas[i]?areas[i].name:"";
const initials=n=>n.trim().split(/\s+/).map(w=>w[0]||"").slice(0,2).join("").toUpperCase()||"?";
const mark=(id,good)=>{const el=$(id);el.closest(".f").classList.toggle("bad",!good);el.setAttribute("aria-invalid",!good);return good};
const defAddr=()=>addrs.find(a=>a.def)||addrs[0];

const drawProf=()=>{
  document.body.classList.toggle("is-out",!Auth.isIn());
  document.querySelectorAll(".avatar").forEach(a=>{a.style.backgroundImage=prof.pic?`url("${prof.pic}")`:"";a.textContent=prof.pic?"":initials(prof.name)});
  $("pPicRm").hidden=!prof.pic;$("pPicT").textContent=prof.pic?"Change photo":"Add photo";
  $("pName").textContent=prof.name;$("pPhone").textContent=prof.phone;
};
const drawAddrs=()=>{
  $("aCount").textContent=addrs.length+" / "+MAXA;
  $("aList").innerHTML=addrs.length?addrs.map(a=>`<div class="addr${a.def?" def":""}">
    <div class="t">${esc(a.lbl)}${a.def?"<em>Default</em>":""}</div>
    <p>${esc(a.addr)}</p><small>${esc(areaName(a.area))}${a.note?" · "+esc(a.note):""}</small>
    <div class="acts"><button type="button" data-aedit="${a.id}">Edit</button>${a.def?"":`<button type="button" data-adef="${a.id}">Make default</button>`}<button type="button" class="del" data-adel="${a.id}">${delId===a.id?"Tap again to remove":"Remove"}</button></div>
  </div>`).join(""):`<p class="hint" style="margin:0">No saved addresses yet. Use the button below to add one.</p>`;
  const full=addrs.length>=MAXA;
  $("aAdd").disabled=full;$("aAdd").hidden=editId!==null;$("aMax").hidden=!full||editId!==null;
};
const saveA=()=>{store(aKey(),addrs);delId=null;drawAddrs()};
const focusAfter=()=>{($("aAdd").disabled?$("aList").querySelector("button"):$("aAdd"))?.focus()};
const openForm=id=>{
  if(!id&&addrs.length>=MAXA)return;
  editId=id;const a=addrs.find(x=>x.id===id)||{lbl:addrs.some(x=>x.lbl==="Home")?"Office":"Home",addr:"",area:"",note:"",def:!addrs.length};
  $("aFormT").textContent=id?"Edit address":"New address";
  document.querySelector(`[name=albl][value="${a.lbl}"]`).checked=true;
  $("aAddr").value=a.addr;$("aArea").value=a.area===""?"":String(a.area);$("aNote").value=a.note||"";$("aDef").checked=!!a.def;
  ["aAddr","aArea"].forEach(i=>mark(i,true));
  $("aForm").hidden=false;delId=null;drawAddrs();$("aAddr").focus();
};
const closeForm=()=>{editId=null;$("aForm").hidden=true;drawAddrs()};

$("aAdd").addEventListener("click",()=>openForm(0));
$("aCancel").addEventListener("click",()=>{closeForm();focusAfter()});
$("aList").addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.aedit)openForm(+b.dataset.aedit);
  else if(b.dataset.adef){addrs.forEach(a=>a.def=a.id===+b.dataset.adef);saveA()}
  else if(b.dataset.adel){
    const id=+b.dataset.adel;
    if(delId!==id){delId=id;drawAddrs();$("aList").querySelector(`[data-adel="${id}"]`).focus();return}
    addrs=addrs.filter(a=>a.id!==id);if(addrs.length&&!addrs.some(a=>a.def))addrs[0].def=true;
    if(editId===id){editId=null;$("aForm").hidden=true}
    saveA();focusAfter();
  }
});
$("aForm").addEventListener("submit",e=>{
  e.preventDefault();
  const ok1=mark("aAddr",$("aAddr").value.trim().length>5),ok2=mark("aArea",$("aArea").value!=="");
  if(!ok1||!ok2){$(ok1?"aArea":"aAddr").focus();return}
  if(!editId&&addrs.length>=MAXA)return;
  const d={lbl:document.querySelector("[name=albl]:checked").value,addr:$("aAddr").value.trim(),area:+$("aArea").value,note:$("aNote").value.trim()};
  let cur=editId;
  if(editId)Object.assign(addrs.find(x=>x.id===editId),d);else{cur=d.id=Date.now();addrs.push(d)}
  const me=addrs.find(a=>a.id===cur);
  if($("aDef").checked||addrs.length===1)addrs.forEach(a=>a.def=a.id===cur);
  else if(me.def){me.def=false;addrs.find(a=>a.id!==cur).def=true}
  else if(!addrs.some(a=>a.def))addrs[0].def=true;
  closeForm();saveA();focusAfter();
});
$("pForm").addEventListener("submit",e=>{
  e.preventDefault();
  const n=$("pfName").value.trim();
  if(!mark("pfName",n.length>1)){$("pMsg").textContent="";$("pfName").focus();return}
  prof.name=n;saveProf();drawProf();$("pMsg").textContent="Saved ✓";
});
$("pForm").addEventListener("input",e=>{if(e.target.type!=="file")$("pMsg").textContent=""});
const picMsg=(t,ok)=>{const m=$("pPicMsg");m.textContent=t;m.classList.toggle("ok",!!ok);m.style.color=ok?"":"var(--red)"};
const onPic=e=>{
  const f=e.target.files[0];e.target.value="";if(!f)return;
  if(!f.type.startsWith("image/")){picMsg("Please choose a photo (image file).");return}
  if(f.size>15e6){picMsg("This photo is too big. Please choose one under 15 MB.");return}
  const url=URL.createObjectURL(f),img=new Image();
  img.onload=()=>{
    const S=256,c=document.createElement("canvas"),m=Math.min(img.naturalWidth,img.naturalHeight);c.width=c.height=S;
    c.getContext("2d").drawImage(img,(img.naturalWidth-m)/2,(img.naturalHeight-m)/2,m,m,0,0,S,S);URL.revokeObjectURL(url);
    prof.pic=c.toDataURL("image/jpeg",.85);saveProf();drawProf();picMsg("Photo saved ✓",true);
  };
  img.onerror=()=>{URL.revokeObjectURL(url);picMsg("We couldn't open this photo. Please try another one.")};
  img.src=url;
};
$("pPic").addEventListener("change",onPic);$("pPic2").addEventListener("change",onPic);
$("pPicRm").addEventListener("click",()=>{delete prof.pic;saveProf();drawProf();picMsg("Photo removed.",true);$("pPicT").parentElement.querySelector("input").focus()});
const drawAcc=()=>{$("pfName").value=prof.name;$("pfPhone").value=prof.phone;mark("pfName",true);$("pMsg").textContent="";$("pPicMsg").textContent="";drawProf();drawAddrs();if(LIVE&&Auth.isIn())loadWal();drawWal()};

// saved addresses at checkout
const applySel=()=>{
  const a=addrs.find(x=>x.id===coSel);
  $("newAddr").hidden=!!a;
  if(a){$("cAddr").value=a.addr;$("cArea").value=String(a.area);$("cNote").value=a.note||"";["cAddr","cArea"].forEach(i=>mark(i,true));setPin(a.pin||null,true)}
  const full=addrs.length>=MAXA;$("saveWrap").hidden=full;$("saveFull").hidden=!full;
};
const drawSaved=()=>{
  const box=$("savedAddr");
  const okA=a=>!!(areas[a.area]&&areas[a.area].on);
  if(coSel!=="new"&&!addrs.some(a=>a.id===coSel&&okA(a))){const d=defAddr();coSel=d&&okA(d)?d.id:(addrs.find(okA)||{id:"new"}).id}
  box.hidden=!addrs.length;
  box.innerHTML=addrs.length?`<b>Choose a saved address</b>`+addrs.map(a=>`<label class="opt${okA(a)?"":" off"}"><input type="radio" name="sa" value="${a.id}"${coSel===a.id?" checked":""}${okA(a)?"":" disabled"}><span><b>${esc(a.lbl)}${a.def?" · Default":""}</b><small>${esc(a.addr)}, ${esc(areaName(a.area))}${okA(a)?"":" · We don't deliver to this area now"}</small></span></label>`).join("")
    +`<label class="opt"><input type="radio" name="sa" value="new"${coSel==="new"?" checked":""}><span><b>+ Add new address</b><small>Deliver somewhere else</small></span></label>`:"";
  applySel();
};
