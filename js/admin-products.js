/* 5/13  js/admin-products.js
   Admin: edit ready packs, product photos, prices, favorites,
   in stock / out of stock, add and delete products.
   Demo site: saved in this browser. Real shop (LIVE): saved on the shop server.
   All js files share the same names, so keep the order in index.html. */

// admin page: edit ready packs
let draft=clone(packs),mDel=null,dirty=false;
const mSt=(m,cls)=>{const e=$("mMsg");e.textContent=m;e.className="msg"+(cls?" "+cls:"")};
const drawAdm=()=>{
  $("mList").innerHTML=draft.map((pk,i)=>{const its=pIts(pk),t=pTot(pk);
    return`<div class="box mp" data-i="${i}">
      <div class="ahead"><h2>Pack ${i+1}</h2><span class="cnt">${rs(t)}</span></div>
      <div class="mph"><div class="mthumb${pk.img?" has":""}">${pk.img?`<img src="${pk.img}" alt="Photo of pack ${i+1}">`:"No photo"}</div>
        <div class="mphb"><b>Pack photo</b><small>${pk.img?"Customers see this photo on the home page.":"Without a photo, customers see 3 of the products."}</small>
        <div class="apbtn"><label class="ghost upl"><input type="file" accept="image/*" class="sr" data-mpimg aria-label="${pk.img?"Change":"Add"} photo for pack ${i+1}">${pk.img?"Change photo":"Add photo"}</label>${pk.img?`<button type="button" class="rm" data-mpimgrm aria-label="Remove photo from pack ${i+1}">Remove</button>`:""}</div></div></div>
      <div class="fgrid two">
        <label class="f">Pack name<input data-f="name" value="${esc(pk.name)}" maxlength="40" placeholder="e.g. Monthly family pack"><span class="err">Enter a pack name</span></label>
        <label class="f">Short description (optional)<input data-f="desc" value="${esc(pk.desc||"")}" maxlength="80" placeholder="e.g. Basic items for a family of 4"></label>
      </div>
      <div class="mitems">${its.length?its.map(({p,q})=>`<div class="mrow"><div><b>${p.name}</b><small>${p.size} · ${rs(p.price)} each</small></div>
        <div class="qty"><button type="button" data-mq="-1" data-id="${p.id}" aria-label="One less ${p.name}">−</button><input type="number" inputmode="numeric" min="1" max="${MAXQ}" value="${q}" data-mqi="${p.id}" aria-label="${p.name} quantity"><button type="button" data-mq="1" data-id="${p.id}" aria-label="One more ${p.name}">+</button></div>
        <span class="line">${rs(p.price*q)}</span><button type="button" class="rm" data-mrm="${p.id}">Remove</button></div>`).join("")
        :`<p class="hint" style="margin:0">No products yet. Add at least one below.</p>`}</div>
      <div class="madd"><select data-msel aria-label="Choose a product to add to pack ${i+1}"><option value="">Choose a product…</option>${P.filter(p=>!pk.items.some(([id])=>id==p.id)).map(p=>`<option value="${p.id}">${p.name} (${p.size}) – ${rs(p.price)}</option>`).join("")}</select><button type="button" class="ghost" data-madd>Add</button></div>
      ${its.length?`<p class="msg ${t>=minO()?"ok":"warn2"}" style="margin:10px 0 0">${t>=minO()?`${pN(pk)} items · ${rs(t)}. Customers can order this pack as it is.`:`Total is under ${rs(minO())}. Customers will need to add ${rs(minO()-t)} more before they can order.`}</p>`:""}
      <div class="acts"><button type="button" class="del" data-mdel>${mDel===i?"Tap again to delete":"Delete this pack"}</button></div>
    </div>`}).join("")||`<p class="hint" style="margin:0">No ready packs. The home page will not show this section.</p>`;
  const full=draft.length>=MAXP;$("mAdd").disabled=full;$("mAdd").textContent=full?"You have "+MAXP+" packs (the limit)":"+ Add new pack";
};
const changed=()=>{dirty=true;mSt("You have changes that are not saved yet.","warn2")};
const keep=sel=>{drawAdm();if(sel)document.querySelector(sel)?.focus()};
$("mList").addEventListener("click",e=>{
  const box=e.target.closest(".mp"),b=e.target.closest("button");if(!box||!b)return;
  const i=+box.dataset.i,pk=draft[i],at=`.mp[data-i="${i}"] `;
  if(b.dataset.mq){const it=pk.items.find(([id])=>id==b.dataset.id);it[1]=Math.max(1,Math.min(MAXQ,it[1]+ +b.dataset.mq));mDel=null;changed();keep(at+`[data-mq="${b.dataset.mq}"][data-id="${b.dataset.id}"]`)}
  else if(b.dataset.mrm){pk.items=pk.items.filter(([id])=>id!=b.dataset.mrm);mDel=null;changed();keep(at+"[data-msel]")}
  else if(b.hasAttribute("data-madd")){const s=box.querySelector("[data-msel]");if(!s.value){s.focus();return}pk.items.push([+s.value,1]);mDel=null;changed();keep(at+"[data-msel]")}
  else if(b.hasAttribute("data-mpimgrm")){delete pk.img;mDel=null;changed();keep(at+"[data-mpimg]");toast("Photo removed. Press Save changes to keep this.")}
  else if(b.hasAttribute("data-mdel")){if(mDel!==i){mDel=i;keep(at+"[data-mdel]");return}draft.splice(i,1);mDel=null;changed();keep($("mAdd").disabled?"#mSave":"#mAdd")}
});
$("mList").addEventListener("input",e=>{const box=e.target.closest(".mp"),k=e.target.dataset.f;if(!box||!k)return;draft[+box.dataset.i][k]=e.target.value;if(k==="name")e.target.closest(".f").classList.remove("bad");changed()});
$("mList").addEventListener("change",e=>{const box=e.target.closest(".mp"),id=e.target.dataset.mqi;if(!box||!id)return;const it=draft[+box.dataset.i].items.find(([x])=>x==id);it[1]=Math.max(1,Math.min(MAXQ,parseInt(e.target.value)||1));changed();keep(null)});
// pack photo: crop to 16:10, keep in the draft until "Save changes"
$("mList").addEventListener("change",e=>{
  const inp=e.target.closest("[data-mpimg]");if(!inp)return;
  const i=+inp.closest(".mp").dataset.i,f=inp.files[0];inp.value="";if(!f)return;
  if(!f.type.startsWith("image/")){toast("Please choose a photo (image file).");return}
  if(f.size>15e6){toast("This photo is too big. Please choose one under 15 MB.");return}
  const url=URL.createObjectURL(f),img=new Image();
  img.onload=()=>{
    const W=640,H=400,c=document.createElement("canvas"),x=c.getContext("2d"),iw=img.naturalWidth,ih=img.naturalHeight;
    const sw=Math.min(iw,ih*W/H),sh=sw*H/W;c.width=W;c.height=H;
    x.fillStyle="#fff";x.fillRect(0,0,W,H);x.drawImage(img,(iw-sw)/2,(ih-sh)/2,sw,sh,0,0,W,H);URL.revokeObjectURL(url);
    if(!draft[i])return;draft[i].img=c.toDataURL("image/jpeg",.8);mDel=null;changed();
    keep(`.mp[data-i="${i}"] [data-mpimg]`);toast("Photo added. Press Save changes to show it in the shop.");
  };
  img.onerror=()=>{URL.revokeObjectURL(url);toast("We couldn't open this photo. Please try another one.")};
  img.src=url;
});
$("mAdd").addEventListener("click",()=>{if(draft.length>=MAXP)return;draft.push({id:Date.now(),name:"",desc:"",items:[]});mDel=null;changed();keep(`.mp[data-i="${draft.length-1}"] [data-f="name"]`)});
let mBusy=false;
$("mSave").addEventListener("click",async()=>{
  if(mBusy)return;
  draft.forEach(pk=>{pk.name=pk.name.trim();pk.desc=(pk.desc||"").trim()});mDel=null;drawAdm();
  let bad=null;
  draft.forEach((pk,i)=>{const box=$("mList").querySelector(`.mp[data-i="${i}"]`),nm=box.querySelector('[data-f="name"]'),ok=!!pk.name;
    nm.closest(".f").classList.toggle("bad",!ok);nm.setAttribute("aria-invalid",!ok);
    if(!bad)bad=!ok?nm:!pk.items.length?box.querySelector("[data-msel]"):null});
  if(bad){mSt("Please check the packs: each pack needs a name and at least one product.","bad");bad.focus();return}
  if(LIVE){
    mBusy=true;$("mSave").disabled=true;mSt("Saving…");
    const j=await sapi("/admin/packs",{packs:draft});mBusy=false;$("mSave").disabled=false;
    if(j.ok){packs=j.packs;draft=clone(packs);dirty=false;mDel=null;drawAdm();drawHP();mSt("Saved ✓ The home page now shows these packs.","ok");return}
    if(admFail(j))return;
    mSt(j.err,"bad");
    if(j.pack!==undefined){const box=$("mList").querySelector(`.mp[data-i="${j.pack}"]`);(box?.querySelector(j.field==="name"?'[data-f="name"]':"[data-msel]"))?.focus()}
    if(j.reload)liveLoad();
    return;
  }
  try{localStorage.setItem("packs",JSON.stringify(draft))}catch(e){if(/quota/i.test(e.name+" "+e.message)){mSt("Not enough space to save. Remove a pack photo or use a smaller photo, then try again.","bad");return}}
  packs=clone(draft);drawHP();dirty=false;mSt("Saved ✓ The home page now shows these packs.","ok");
});
$("mUndo").addEventListener("click",()=>{draft=clone(packs);mDel=null;dirty=false;drawAdm();mSt("Changes removed. Showing the saved packs.")});

// admin: product photos
const savePimg=()=>{try{localStorage.setItem("pimg",JSON.stringify(pimg));return true}catch(e){return !/quota/i.test(e.name+" "+e.message)}};
let apF="all";
// the section chosen at the top ("" = all). The list, the add form, "Add from a list" and the category editor all work inside it.
let apSec="";
const secN=k=>(SECS.find(s=>s.k===k)||{n:""}).n,inSec=p=>!apSec||secOf(p.cat)===apSec;
const drawAps=()=>{const n={};P.forEach(p=>{const s=secOf(p.cat);n[s]=(n[s]||0)+1});
  // Cakes are the sellers' home-made cakes (js/sellers.js), so their number comes with the sellers
  SECS.forEach(s=>{if(s.sell)n[s.k]=selA?selA.items.length:"…"});if(apSec&&!SECS.some(s=>s.k===apSec))apSec="";if(!selA&&!selAErr&&!$("vAdmP").hidden)loadAS();
  $("apSecs").innerHTML=[{k:"",n:"All",c:"#5b6660",i:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>'},...SECS].map(s=>`<button type="button"${s.off?` class="off"`:""} data-aps="${s.k}" aria-pressed="${s.k===apSec}" style="--c:${s.c}"><i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${s.i}</svg></i><b>${esc(s.n)}</b><small>${s.k?n[s.k]||0:P.length}${s.off?" · Off":""}</small></button>`).join("")};
const setSec=k=>{apSec=k;ckE=null;apF="all";psel.clear();bDel=false;pDel=null;npCats();drawAP();if(ceD)ceDraw()};
$("apSecs").addEventListener("click",e=>{const b=e.target.closest("[data-aps]");if(!b||b.dataset.aps===apSec)return;
  $("apQ").value="";setSec(b.dataset.aps);$("apSecs").querySelector(`[data-aps="${apSec}"]`).focus()});
// admin: the sections themselves (the round icons on the home page): name, picture, colour, order, On/Off, add, remove.
// seD: [{k ("" = new), n, c, i (a key of SEC_IC), off}], seIc: the row with its pictures open
const MAX_SEC=12;
let seD=null,seIc=-1,seBusy=false;
const seMsg=(m,bad)=>{$("seMsg").textContent=m;$("seMsg").className="msg"+(bad?" bad":"")};
const seAt=(i,q)=>$("seList").querySelector(`[data-si="${i}"] ${q}`)?.focus();
const seDraw=()=>{
  const n={};P.forEach(p=>{const s=secOf(p.cat);n[s]=(n[s]||0)+1});
  $("seList").innerHTML=seD.map((s,i)=>{const nm=esc(s.n||"new section"),cake=s.k==="cakes",c=n[s.k]||0,open=seIc===i;return`<div class="cerow serow${s.off?" off":""}" data-si="${i}">
    <div class="cetop"><button type="button" class="seic" data-sic aria-expanded="${open}" aria-label="Picture and colour of ${nm}" style="--c:${s.c}">${secSvg(SEC_IC[s.i][1])}</button><input class="cen" data-sn maxlength="24" value="${esc(s.n)}" placeholder="Section name" aria-label="Section name" autocomplete="off"><button type="button" class="seon" data-son aria-pressed="${!s.off}" aria-label="Show ${nm} on the home page">${s.off?"Off":"On"}</button></div>
    ${open?`<div class="seics" role="group" aria-label="Picture">${Object.entries(SEC_IC).map(([k,[l,p]])=>`<button type="button" data-spk="${k}" aria-pressed="${k===s.i}" aria-label="${l}" title="${l}" style="--c:${s.c}">${secSvg(p)}</button>`).join("")}</div><label class="secol">Colour <input type="color" data-sc value="${s.c}"></label>`:""}
    <div class="sebot"><small class="cecnt">${cake?"Home-made cakes from sellers":c?c+(c>1?" products":" product"):"No products yet"}</small>${s.k==="grocery"||cake||c?"":`<button type="button" class="rm del" data-srm aria-label="Remove ${nm}">Remove</button>`}<button type="button" class="cemv" data-sup aria-label="Move ${nm} up"${i?"":" disabled"}>↑</button><button type="button" class="cemv" data-sdn aria-label="Move ${nm} down"${i<seD.length-1?"":" disabled"}>↓</button></div>
  </div>`}).join("");
  $("seAdd").hidden=seD.length>=MAX_SEC};
const seClose=()=>{seD=null;seIc=-1;$("seBox").hidden=true;$("seOpen").hidden=false;$("seOpen").focus()};
$("seOpen").addEventListener("click",()=>{seD=SECS.map(s=>({k:s.k,n:s.n,c:s.c,i:s.ic,off:s.off}));seIc=-1;seMsg("");seDraw();$("seBox").hidden=false;$("seOpen").hidden=true;seAt(0,"[data-sn]")});
$("seCancel").addEventListener("click",()=>{if(!seBusy)seClose()});
$("seAdd").addEventListener("click",()=>{if(seBusy)return;seIc=seD.push({k:"",n:"",c:"#3a7bbf",i:"star",off:0})-1;seMsg("");seDraw();seAt(seIc,"[data-sn]")});
$("seList").addEventListener("input",e=>{const r=e.target.closest("[data-si]");if(!r||!seD)return;const s=seD[+r.dataset.si];
  if(e.target.matches("[data-sn]"))s.n=e.target.value;
  if(e.target.matches("[data-sc]")){s.c=e.target.value;r.querySelectorAll(".seic,.seics button").forEach(b=>b.style.setProperty("--c",s.c))}});
$("seList").addEventListener("click",e=>{const b=e.target.closest("button"),r=b&&b.closest("[data-si]");if(!r||!seD||seBusy)return;
  const i=+r.dataset.si,s=seD[i];seMsg("");
  if(b.matches("[data-sic]")){seIc=seIc===i?-1:i;seDraw();seAt(i,"[data-sic]")}
  else if(b.matches("[data-spk]")){s.i=b.dataset.spk;seDraw();seAt(i,`[data-spk="${s.i}"]`)}
  else if(b.matches("[data-son]")){s.off=s.off?0:1;seDraw();seAt(i,"[data-son]")}
  else if(b.matches("[data-srm]")){seD.splice(i,1);seIc=-1;seDraw();seAt(Math.min(i,seD.length-1),"[data-sn]")}
  else{const up=b.matches("[data-sup]"),j=i+(up?-1:1);if(!seD[j])return;[seD[i],seD[j]]=[seD[j],seD[i]];seIc=seIc===i?j:seIc===j?i:seIc;seDraw();
    seAt(j,up?(j?"[data-sup]":"[data-sdn]"):(j<seD.length-1?"[data-sdn]":"[data-sup]"))}});
// save the whole list. {} = saved, {err, sec} = not saved ("" = the message was already shown)
const secSave=async L=>{
  if(LIVE){
    const j=await sapi("/admin/secs",{secs:L.map(s=>({k:s.k||undefined,n:s.n,c:s.c,i:s.i,off:s.off}))});
    if(!j.ok){if(admFail(j))return{err:""};if(j.reload)liveLoad();return{err:j.err||"Could not save.",sec:j.sec}}
    setSecs(j.secs);setCats(j.cats);return{};
  }
  // demo: a key for a new section; the empty categories of a removed one go to Grocery
  const used=new Set([...SECS,...L].map(s=>s.k));
  L.forEach(s=>{if(s.k)return;const b=s.n.toLowerCase().replace(/[^a-z0-9]+/g,"").slice(0,16)||"sec";let k=b;for(let j=2;used.has(k);j++)k=b+j;used.add(k);s.k=k});
  const cats=catList().map(c=>L.some(s=>s.k===secOf(c.k))?c:{...c,s:"grocery"});
  setSecs(L);setCats(cats);svj("secs",L);svj("cats",catList());return{};
};
$("seSave").addEventListener("click",async()=>{
  if(!seD||seBusy)return;
  const L=seD.map(s=>({...s,n:npClean(s.n)})),bad=(i,m)=>{seMsg(m,true);seAt(i,"[data-sn]")};
  for(const [i,s] of L.entries()){
    if(s.n.length<2)return bad(i,"Each section needs a name (2 to 24 letters).");
    if(L.findIndex(x=>x.n.toLowerCase()===s.n.toLowerCase())<i)return bad(i,`Two sections are called "${s.n}".`)}
  seBusy=true;$("seSave").disabled=true;seMsg("Saving…");
  const r=await secSave(L);seBusy=false;$("seSave").disabled=false;
  if("err" in r){if(r.sec>=0)bad(r.sec,r.err);else seMsg(r.err,true);return}
  if(!SECS.some(s=>s.k===apSec))apSec="";
  if(ceD){ceD.forEach(c=>{if(!SECS.some(s=>s.k===c.s))c.s="grocery"});ceDraw()}
  seMsg("");catsDrawn();seClose();toast("Sections saved ✓");
  if(LIVE)liveLoad();
});
// pick many products (the box on each photo), then delete them together. The picks stay when the search or filter changes.
let psel=new Set(),bDel=false;
const canDel=p=>LIVE||p.id>=1000;
const selBar=()=>{
  for(const id of psel){const p=byId(id);if(!p||!canDel(p))psel.delete(id)}
  const n=psel.size,shown=[...$("apList").querySelectorAll("[data-psel]")],on=shown.filter(c=>c.checked).length,a=$("apAll");
  if(!n)bDel=false;
  $("apAllW").hidden=!shown.length;
  $("apAllT").textContent="Select all shown ("+shown.length+")";
  a.checked=!!shown.length&&on===shown.length;a.indeterminate=on>0&&on<shown.length;
  $("apSel").hidden=!n;$("apSel").classList.toggle("warn",bDel);
  $("apSelN").textContent=n+" selected";
  $("apSelD").textContent=bDel?"Tap again to delete "+(n===1?"1 product":n+" products"):"Delete "+n;
  $("apSelW").hidden=!bDel;
  $("apSelM").textContent="Move "+n;$("apSelM").disabled=!$("apSelC").value;
};
const isFav=id=>pfav.includes(id);
const chgTxt=id=>{const c=pchg[id];if(!c)return"";const d=new Date(c[1]),t=new Date();
  return"Price changed "+(d.toDateString()===t.toDateString()?"today":"on "+d.toLocaleDateString("en-GB",{day:"numeric",month:"short"}))};
// the line next to the two prices: how much less we are than the shop price
const offInfo=p=>{const w=+p.shown||+p.old0||0;if(!w)return["",""];const k=p.shown?"crossed":"shop";
  return w>p.price?[rs(w)+" crossed"+(p.nooff?" · % OFF tag hidden":" · "+offP(p)+"% OFF tag")+" ✓"," ok"]:["No crossed price: the "+k+" price must be more than our price"," warn"]};
// the crossed price (empty = the shop price) and the % OFF tag switch. sync: puts the saved values back on the screen.
const showMsg=p=>p.name+": "+(p.old?rs(p.old)+" crossed"+(p.nooff?" · % OFF tag hidden":" · "+offP(p)+"% OFF tag")+" ✓":(+p.shown||+p.old0)?"no crossed price (it must be more than our price)":"no crossed price");
const saveShow=(id,b,box,sync)=>{const p=byId(id);if(!p)return;
  const done=q=>{sync();if(!q)return;if(box){box.classList.add("saved");setTimeout(()=>box.classList.remove("saved"),1500)}drawGrid();drawHP();drawCart();toast(showMsg(q))};
  if(LIVE){box?.classList.add("busy");apSave({id,...b}).then(j=>{box?.classList.remove("busy");done(j.ok&&j.p)});return}
  Object.assign(p,b);p.old=wasOf(p);if(p.shown||p.nooff)pshw[id]=[p.shown||0,p.nooff?1:0];else delete pshw[id];svj("pshw",pshw);done(p)};
// a typed crossed price (data-sp on Products & prices, data-bsp on Brands & sizes)
const saveSP=(inp,id,sync)=>{const p=byId(id),raw=inp.value.trim(),v=raw===""?0:Number(raw);if(!p)return;
  if(v===(+p.shown||0)){inp.value=p.shown||"";return}
  if(!Number.isInteger(v)||v<0||v>1e6){inp.value=p.shown||"";toast("Please type a whole number up to 1,000,000, or leave it empty.");return}
  saveShow(id,{shown:v},inp.closest(".prf"),sync)};
// the tag on the product photo, one at a time: Loose (sold loose) or Packet. lo / pk = 0 none, 1 yellow, 2 red, 3 blue.
const LCOL=["","Yellow","Red","Blue"];
const tagTxt=(lo,pk)=>lo?": "+LCOL[lo]+" Loose tag on the photo ✓":pk?": "+LCOL[pk]+" Packet tag on the photo ✓":": no tag";
const tagDemo=(p,lo,pk)=>{p.loose=lo;p.pkt=lo?0:pk;if(lo)ploo[p.id]=lo;else delete ploo[p.id];if(p.pkt)ppkt[p.id]=p.pkt;else delete ppkt[p.id];svj("ploo",ploo);svj("ppkt",ppkt)};
const twinTxt=(p,lo)=>p.name+" · "+p.size+(lo?" is already in the list as loose.":" is already in the list as not loose.");
// the Loose | Packet buttons and the colour buttons. ka / ca = the data attributes of the two kinds of button
const tagBtns=(lo,pk,ka,ca)=>{const c=lo||pk;return`<span class="locol" role="group" aria-label="Tag">${[["lo","Loose",lo],["pk","Packet",pk]].map(([k,t,v])=>`<button type="button" class="lk" ${ka} data-k="${k}" aria-pressed="${!!v}">${t}</button>`).join("")}</span><span class="locol" role="group" aria-label="Tag colour">${[1,2,3].map(i=>`<button type="button" class="lc c${i}" ${ca} data-c="${i}" aria-pressed="${c===i}">${LCOL[i]}</button>`).join("")}</span>`};
// el = the switch or button tapped
const setTag=(id,lo,pk,el)=>{const p=byId(id);if(!p)return;pk=lo?0:pk;
  if(!!lo!==!!p.loose&&P.some(x=>x.id!==id&&sameNS(x,p.name,p.size,lo,p.flav))){drawAP();toast(twinTxt(p,lo));return}
  const fs=el.matches("[data-lo]")?`[data-lo="${id}"]`:el.matches("[data-lk]")?`[data-lk="${id}"][data-k="${el.dataset.k}"]`:`[data-lc="${id}"][data-c="${el.dataset.c}"]`;
  const done=q=>{drawAP();($("apList").querySelector(fs)||$("apQ")).focus();if(!q)return;drawGrid();drawHP();drawCart();toast(q.name+" "+q.size+tagTxt(q.loose,q.pkt))};
  if(LIVE){el.disabled=true;apSave({id,loose:lo,pkt:pk}).then(j=>done(j.ok&&j.p));return}
  tagDemo(p,lo,pk);done(p)};
// the No brand switch on each product (on = no brand; off = the brand box shows to type one)
let apBrOpen=null;
const nobUI=p=>`<label class="stk"><input type="checkbox" role="switch" data-nob="${p.id}"${!p.brand&&apBrOpen!==p.id?" checked":""} aria-label="No brand: ${p.name} ${p.size}"><span>No brand</span></label>`;
const looseUI=p=>`<label class="stk"><input type="checkbox" role="switch" data-lo="${p.id}"${p.loose||p.pkt?" checked":""} aria-label="Tag on the photo: ${p.name} ${p.size}"><span>Tag</span></label>${p.loose||p.pkt?tagBtns(p.loose,p.pkt,`data-lk="${p.id}"`,`data-lc="${p.id}"`):""}`;
const nfLab=p=>p.nooff?"% OFF tag hidden":"% OFF tag";
const offSpan=p=>{const [t,c]=offInfo(p);return`<span class="apoff${c}" data-off="${p.id}">${t}</span>`};
// profit on one, from the cost price (only the admin sees the cost)
const pfInfo=p=>{const c=+pcost[p.id]||0;if(!c)return["",""];const d=p.price-c;
  return d>0?["Profit "+rs(d)+" each ("+Math.round(d/p.price*100)+"%)"," ok"]:d<0?["You lose "+rs(-d)+" on each one: the buying price is more than our price"," warn"]:["No profit: the buying price is the same as our price"," warn"]};
const pfSpan=p=>{const [t,c]=pfInfo(p);return`<span class="apoff${c}" data-pf="${p.id}">${t}</span>`};
// real shop, customer share: part of the profit (shop price - cost) comes off our price (the auto price), and part goes to the wallet.
// A price typed by hand is a special offer (pman): it stays, and gives no wallet money.
let shr={on:false,off:4,wal:1},pman=new Set();
const apAuto=p=>{const c=+pcost[p.id]||0,o=+p.old0||0;return c>0&&o>c?Math.max(1,o-Math.round((o-c)*shr.off/100)):0};
const apWal=p=>Math.round(((+p.old0||0)-(+pcost[p.id]||0))*shr.wal);   // wallet cents for one
const wlInfo=p=>{if(!LIVE)return["",""];const a=apAuto(p),c=+pcost[p.id]||0;
  if(!shr.on)return a?['Customer share is Off, so our price is not worked out from the cost <button type="button" class="lnk" data-shon>Turn on</button>'," warn"]:["",""];
  if(!a)return c&&p.old0?["No customer share: the buying price is not less than the shop price"," warn"]:["Customer share: add the shop price and the buying price",""];
  if(pman.has(p.id))return[`Special offer price · no wallet <button type="button" class="lnk" data-wauto="${p.id}">Use auto price (${rs(a)})</button>`,""];
  const w=apWal(p);return[w?"Auto price · customer gets "+rsC(w)+" to wallet":"Auto price ✓"," ok"]};
const wlSpan=p=>{const [t,c]=wlInfo(p);return`<span class="apoff${c}" data-wl="${p.id}">${t}</span>`};
const setOff=id=>{const p=byId(id);if(!p)return;
  const sp=$("apList").querySelector(`[data-sp="${id}"]`);if(sp){sp.placeholder=p.old0||"None";if(document.activeElement!==sp)sp.value=p.shown||""}
  const nf=$("apList").querySelector(`[data-nf="${id}"]`);if(nf){nf.disabled=false;nf.checked=!p.nooff;nf.nextElementSibling.textContent=nfLab(p)}
  const e=$("apList").querySelector(`[data-off="${id}"]`);if(e){const [t,c]=offInfo(p);e.textContent=t;e.className="apoff"+c}
  const f=$("apList").querySelector(`[data-pf="${id}"]`);if(f){const [t,c]=pfInfo(p);f.textContent=t;f.className="apoff"+c}
  const w=$("apList").querySelector(`[data-wl="${id}"]`);if(w){const [t,c]=wlInfo(p);w.innerHTML=t;w.className="apoff"+c}};
// our price on the screen after a save that changed it (the auto price)
const prSync=id=>{const p=byId(id),i=$("apList").querySelector(`[data-pr="${id}"]`);if(!p)return;if(i&&document.activeElement!==i)i.value=p.price;
  const c=$("apList").querySelector(`[data-chg="${id}"]`);if(c)c.textContent=chgTxt(id);setOff(id)};
// the words next to the stock switch
const stkLab=id=>pout.includes(+id)?"Out of stock":stkOf(id)!==null&&stkOf(id)<=0?"None left · add stock":stkOf(id)!==null&&stkOf(id)<=5?"In stock · only "+stkOf(id)+" left":"In stock";
const setStk=id=>{const s=$("apList").querySelector(`[data-stk="${id}"]`);if(!s)return;s.checked=!pout.includes(+id);s.nextElementSibling.textContent=stkLab(id);s.closest(".aprow").classList.toggle("out",isOut(id))};
// real shop: the cost prices come from the server (only for the admin)
let pcostL=false,pcostP=null;
const loadCosts=()=>{if(!LIVE)return Promise.resolve(false);if(pcostL)return pcostP;pcostL=true;
  const me=pcostP=(async()=>{const j=await sapi("/admin/costs");if(pcostP!==me)return pcostP||false;   // logged out, or newer ones came meanwhile
  if(!j.ok){pcostL=false;return false}
  pcost={};for(const k in j.costs)pcost[+k]=+j.costs[k]||0;
  pman=new Set((j.manual||[]).map(Number));if(j.share){shr=j.share;shareOn=!!shr.on}shTxt();$("shOpen").hidden=false;npOffShow();
  $("apList").querySelectorAll("[data-cs]").forEach(i=>{if(document.activeElement!==i)i.value=pcost[+i.dataset.cs]||"";setOff(+i.dataset.cs)});return true})();return me};
// what the empty list says; a search that finds nothing in this section can look in all of them
const apNone=(q,n,all)=>apSec&&!n&&!q?`<p class="hint">Nothing in ${esc(secN(apSec))} yet. Tap + Add new product.</p>`
  :`<p class="hint">${apF==="fav"&&!q?"No favorites yet. Tap the ☆ star on a product to add it here.":"No products found."}</p>`+(apSec&&q&&all?`<button type="button" class="ghost" data-apall>Look in all sections (${all})</button>`:"");
$("apList").addEventListener("click",e=>{if(!e.target.closest("[data-apall]"))return;setSec("");$("apQ").focus()});
const drawAP=()=>{
  loadCosts();
  drawAps();
  const ck=!!(SECS.find(s=>s.k===apSec)||{}).sell;$("vAdmP").classList.toggle("ck",ck);$("apCakes").hidden=!ck;if(ck){selBar();drawCk(true);return}
  const S=P.filter(inSec),q=$("apQ").value.trim().toLowerCase(),nf=S.filter(p=>isFav(p.id)).length,np=S.filter(p=>!pimg[p.id]).length,low=p=>!isOut(p.id)&&stkOf(p.id)!==null&&stkOf(p.id)<=5;
  $("apF").innerHTML=[["all","All",S.length],["fav","★ Favorites",nf],["nophoto","No photo",np],["low","Low stock",S.filter(low).length],["out","Out of stock",S.filter(p=>isOut(p.id)).length]].map(([k,n,c])=>`<button type="button" class="chip" data-apf="${k}" aria-pressed="${apF===k}">${n} (${c})</button>`).join("");
  const co=Object.keys(CATS),ki=p=>CATS[p.cat][2].indexOf(p.type);
  const has=p=>!q||[p.name,p.brand,p.type,CATS[p.cat][0]].join(" ").toLowerCase().includes(q),so=secOpts(),mv=$("apSelC").value;
  $("apSelC").innerHTML='<option value="">Move to…</option>'+so;$("apSelC").value=mv;if($("apSelC").selectedIndex<0)$("apSelC").value="";
  const list=S.filter(p=>(apF!=="fav"||isFav(p.id))&&(apF!=="out"||isOut(p.id))&&(apF!=="low"||low(p))&&(apF!=="nophoto"||!pimg[p.id])&&has(p))
    .sort((a,b)=>isFav(b.id)-isFav(a.id)||co.indexOf(a.cat)-co.indexOf(b.cat)||ki(a)-ki(b)||(a.brand||a.name).localeCompare(b.brand||b.name)||a.name.localeCompare(b.name)||a.price-b.price);
  $("apBrandL").innerHTML=[...new Set(P.map(p=>p.brand).filter(Boolean))].sort().map(b=>`<option value="${esc(b)}">`).join("");
  $("apFlL").innerHTML=[...new Set(P.map(p=>p.flav).filter(Boolean))].sort().map(b=>`<option value="${esc(b)}">`).join("");
  $("apCount").textContent=list.length+(list.length===1?" product":" products");
  const row=(p,g)=>{const has=!!pimg[p.id],fv=isFav(p.id),out=isOut(p.id),sl=canDel(p)&&psel.has(p.id);return`<div class="aprow${g?" ing":""}${fv?" isfav":""}${out?" out":""}${sl?" sel":""}">
    ${canDel(p)?`<label class="psel" title="Select"><input type="checkbox" data-psel="${p.id}"${sl?" checked":""} aria-label="Select ${esc(p.name)} ${esc(p.size)}"></label>`:""}<div class="pic" style="${tint(CATS[p.cat][1])}">${ppic(p)}</div>
    <div>${g?`<b class="apsz">${esc(p.size)}</b><small>${esc(p.name)}`:`<b>${p.name}</b><small>${p.size} · ${CATS[p.cat][0]}${p.type?" · "+esc(p.type):""}${p.brand?" · "+esc(p.brand):""}`}${!LIVE&&p.id>=1000?" · Added by you":""}</small><span class="apst${has?" ok":""}">${has?"✓ Photo added":"No photo yet"}</span><span class="apst chg" data-chg="${p.id}">${chgTxt(p.id)}</span><label class="stk"><input type="checkbox" role="switch" data-stk="${p.id}"${pout.includes(p.id)?"":" checked"} aria-label="In stock: ${p.name}"><span>${stkLab(p.id)}</span></label>${nobUI(p)}${looseUI(p)}${LIVE||p.id>=1000?`<button type="button" class="rm del" data-pdel="${p.id}">${pDel===p.id?"Tap again to delete":"Delete product"}</button>`:""}</div>
    <button type="button" class="fav" data-fav="${p.id}" aria-pressed="${fv}" aria-label="Favorite: ${p.name}" title="${fv?"Remove from favorites":"Add to favorites"}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/></svg></button>
    <div class="prs"><label class="prw"><small>Buying price <i>(only you see it)</i></small><span class="prf">Rs<input type="number" inputmode="numeric" min="0" max="1000000" step="1" value="${pcost[p.id]||""}" placeholder="None" data-cs="${p.id}" aria-label="Buying price of ${p.name}: what you pay for one (Rs). Only you see it."></span></label><label class="prw"><small>Shop price</small><span class="prf">Rs<input type="number" inputmode="numeric" min="1" max="1000000" step="1" value="${p.old0||""}" placeholder="None" data-op="${p.id}" aria-label="Shop price of ${p.name} (Rs)"></span></label><label class="prw"><small>Our price</small><span class="prf">Rs<input type="number" inputmode="numeric" min="1" max="1000000" step="1" value="${p.price}" data-pr="${p.id}" aria-label="Our price of ${p.name} (Rs)"></span></label><label class="prw"><small>Crossed price</small><span class="prf">Rs<input type="number" inputmode="numeric" min="0" max="1000000" step="1" value="${p.shown||""}" placeholder="${p.old0||"None"}" data-sp="${p.id}" aria-label="Crossed price customers see for ${p.name} (Rs). Empty = the shop price."></span></label><label class="prw"><small>Stock left</small><span class="prf"><input type="number" inputmode="numeric" min="0" max="1000000" step="1" value="${stkOf(p.id)??""}" placeholder="Not counted" data-sq="${p.id}" aria-label="How many ${p.name} are left (empty = not counted)"></span></label><label class="stk"><input type="checkbox" role="switch" data-nf="${p.id}"${p.nooff?"":" checked"} aria-label="Show the % OFF tag on the photo: ${p.name}"><span>${nfLab(p)}</span></label>
      ${offSpan(p)}${pfSpan(p)}${wlSpan(p)}</div>
    <div class="pmeta"><label class="prw"><small>Size</small><input data-pz="${p.id}" value="${esc(p.size)}" maxlength="20" autocomplete="off" placeholder="e.g. 1 kg" aria-label="Size of ${p.name}"></label><label class="prw"><small>Category</small><select data-pc="${p.id}" aria-label="Category of ${p.name}">${so.replace(`value="${p.cat}"`,`value="${p.cat}" selected`)}</select></label><label class="prw"><small>Kind</small><select data-pt="${p.id}" aria-label="Kind of ${p.name}"><option value="">None</option>${CATS[p.cat][2].map(t=>`<option${t===p.type?" selected":""}>${esc(t)}</option>`).join("")}</select></label>${p.brand||apBrOpen===p.id?`<label class="prw"><small>Brand</small><input data-pb="${p.id}" value="${esc(p.brand)}" maxlength="30" list="apBrandL" autocomplete="off" placeholder="Type the brand" aria-label="Brand of ${p.name}"></label>`:""}${p.type||p.flav?`<label class="prw"><small>Flavour</small><input data-pfl="${p.id}" value="${esc(p.flav||"")}" maxlength="30" list="apFlL" autocomplete="off" placeholder="None" aria-label="Flavour of ${p.name}"></label>`:""}</div>
    <div class="apbtn"><button type="button" class="ghost" data-psz="${p.id}" aria-label="Add another size of ${p.name}">+ Add size</button><label class="ghost upl"><input type="file" accept="image/*" class="sr" data-up="${p.id}" aria-label="${has?"Change":"Upload"} photo for ${p.name}">${has?"Change photo":"Add photo"}</label>${has?`<button type="button" class="rm" data-uprm="${p.id}" aria-label="Remove photo from ${p.name}">Remove</button>`:""}</div>
  </div>`};
  // one card per item: the sizes of the same item (what the customer sees as one card) sit together
  const grp=new Map();for(const p of list){const k=fkey(p);if(!grp.has(k))grp.set(k,[]);grp.get(k).push(p)}
  $("apList").innerHTML=[...grp.values()].map(g=>{if(g.length<2)return row(g[0],0);g.sort((a,b)=>a.price-b.price);const p=g[0];
    return`<section class="apgrp" aria-label="${esc(fullN(p))}, ${g.length} sizes"><div class="apgh"><b>${esc(fullN(p))}</b><small>${esc(CATS[p.cat][0])}${p.type?" · "+esc(p.type):""}${p.brand?" · "+esc(p.brand):""} · <span class="apn">${g.length} sizes</span></small></div>${g.map(x=>row(x,1)).join("")}</section>`}).join("")||apNone(q,S.length,P.filter(has).length);
  selBar();
};
// real shop: save one product on the server. Shows the error itself; returns the answer (j.p = the product).
const apSave=async body=>{
  const j=await sapi("/admin/product",body);
  if(j.ok){j.p=liveProd(j.product);if(j.p&&typeof j.auto==="boolean"){if(j.auto)pman.delete(j.p.id);else pman.add(j.p.id)}}
  else if(!admFail(j)){toast(j.err);if(j.reload)liveLoad()}
  return j;
};
const afterPimg=(id,m,fb)=>{drawAP();drawHP();drawGrid();toast(m);($("apList").querySelector(`[data-up="${id}"]`)||$("apQ")).focus()};
$("apQ").addEventListener("input",drawAP);
$("apList").addEventListener("click",e=>{const b=e.target.closest("[data-lc],[data-lk]");if(!b||b.getAttribute("aria-pressed")==="true")return;
  const id=+("lc" in b.dataset?b.dataset.lc:b.dataset.lk),p=byId(id);if(!p)return;const c=p.loose||p.pkt||1;
  if("lc" in b.dataset){const v=+b.dataset.c;setTag(id,p.loose?v:0,p.loose?0:v,b)}else setTag(id,b.dataset.k==="lo"?c:0,b.dataset.k==="pk"?c:0,b)});
const apSP=inp=>{const id=+inp.dataset.sp;saveSP(inp,id,()=>setOff(id))};
// price save
const savePrice=inp=>{
  const id=+inp.dataset.pr,p=byId(id),raw=inp.value.trim(),v=Number(raw),box=inp.closest(".prf");
  if(raw===""||v===p.price){inp.value=p.price;return}
  if(!Number.isInteger(v)||v<1||v>1e6){inp.value=p.price;toast("Please type a whole number from 1 to 1,000,000.");return}
  const was=p.price;
  if(LIVE){
    box.classList.add("busy");
    apSave({id,price:v}).then(j=>{box.classList.remove("busy");
      const now=$("apList").querySelector(`[data-pr="${id}"]`);
      if(!j.ok){if(now&&document.activeElement!==now)now.value=byId(id)?.price??"";return}
      if(now&&document.activeElement!==now)now.value=j.p.price;
      now?.closest(".prf").classList.add("saved");setTimeout(()=>now?.closest(".prf")?.classList.remove("saved"),1500);
      const c=$("apList").querySelector(`[data-chg="${id}"]`);if(c)c.textContent=chgTxt(id);setOff(id);
      drawGrid();drawHP();drawCart();toast(j.p.name+": "+rs(was)+" → "+rs(j.p.price)+(shr.on&&apAuto(j.p)?(pman.has(id)?" · special offer, no wallet":" · auto price"):"")+" ✓");
    });
    return;
  }
  p.price=v;p.old=wasOf(p);pchg[id]=[v,Date.now()];svj("pchg",pchg);
  box.classList.add("saved");setTimeout(()=>box.classList.remove("saved"),1500);
  const c=$("apList").querySelector(`[data-chg="${id}"]`);if(c)c.textContent=chgTxt(id);setOff(id);
  drawGrid();drawHP();drawCart();
  toast(p.name+": "+rs(was)+" → "+rs(v)+" ✓");
};
// shop price save (the usual price in other shops; empty = none)
const oldMsg=p=>p.old0?p.name+": shop price "+rs(p.old0)+(p.old?" · "+offP(p)+"% less ✓":" ✓"):p.name+": shop price removed";
const saveOld=inp=>{
  const id=+inp.dataset.op,p=byId(id),raw=inp.value.trim(),v=raw===""?0:Number(raw),box=inp.closest(".prf");
  if(!p)return;const back=()=>{inp.value=p.old0||""};
  if(v===(p.old0||0)){back();return}
  if(!Number.isInteger(v)||v<0||v>1e6){back();toast("Please type a whole number up to 1,000,000, or leave it empty.");return}
  // with the customer share on, our price follows the shop price and cost (the cost may come next)
  const autoOk=LIVE&&shr.on&&!pman.has(id)&&+pcost[id]>0&&v>+pcost[id],noCost=LIVE&&shr.on&&!pman.has(id)&&!(+pcost[id]>0),pw=p.price;
  if(v&&v<=p.price&&!autoOk&&!noCost){back();toast("The shop price must be more than our price ("+rs(p.price)+").");return}
  const flash=b=>{if(!b)return;b.classList.add("saved");setTimeout(()=>b.classList.remove("saved"),1500)};
  if(LIVE){
    box.classList.add("busy");
    apSave({id,old:v}).then(j=>{box.classList.remove("busy");
      const now=$("apList").querySelector(`[data-op="${id}"]`);
      if(now&&document.activeElement!==now)now.value=byId(id)?.old0||"";
      if(!j.ok)return;
      flash(now?.closest(".prf"));prSync(id);drawGrid();drawHP();drawCart();toast(oldMsg(j.p)+(j.p.price!==pw?" · our price is now "+rs(j.p.price):noCost&&v?" · type the buying price to work out our price":""));
    });
    return;
  }
  p.old0=v;p.old=wasOf(p);if(v)pold[id]=v;else delete pold[id];svj("pold",pold);
  flash(box);setOff(id);drawGrid();drawHP();drawCart();toast(oldMsg(p));
};
// cost price (empty = none) and stock count (empty = not counted)
const saveCS=inp=>{
  const cs=inp.dataset.cs!==undefined,id=+(cs?inp.dataset.cs:inp.dataset.sq),p=byId(id),raw=inp.value.trim(),box=inp.closest(".prf");if(!p)return;
  const cur=cs?(+pcost[id]||0):stkOf(id),back=()=>{inp.value=cs?(pcost[id]||""):(stkOf(id)??"")};
  const v=raw===""?(cs?0:null):Number(raw);
  if(v===cur){back();return}
  if(v!==null&&(!Number.isInteger(v)||v<0||v>1e6)){back();toast("Please type a whole number from 0 to 1,000,000, or leave it empty.");return}
  const flash=b=>{if(!b)return;b.classList.add("saved");setTimeout(()=>b.classList.remove("saved"),1500)};
  const msg=()=>cs?(v?p.name+": buying price "+rs(v)+" ✓":p.name+": buying price removed"):v===null?p.name+": stock is not counted now":v?p.name+": "+v+" left ✓":p.name+": none left. Customers see Out of stock.";
  const after=(x="")=>{setOff(id);if(!cs){setStk(id);drawGrid();drawHP();drawCart()}toast(msg()+x)};
  if(LIVE){
    box.classList.add("busy");const pw=p.price;
    apSave(cs?{id,cost:v}:{id,stock:v}).then(j=>{box.classList.remove("busy");
      if(j.ok&&cs)pcost[id]=+j.cost||0;
      const now=$("apList").querySelector(cs?`[data-cs="${id}"]`:`[data-sq="${id}"]`);
      if(now&&document.activeElement!==now)now.value=cs?(pcost[id]||""):(stkOf(id)??"");
      if(!j.ok)return;flash(now?.closest(".prf"));
      const moved=j.p.price!==pw;if(moved){prSync(id);if(cs){drawGrid();drawHP();drawCart()}}
      after(moved?" · our price is now "+rs(j.p.price):"")});
    return;
  }
  if(cs){if(v)pcost[id]=v;else delete pcost[id];svj("pcost",pcost)}else{if(v===null)delete pstk[id];else pstk[id]=v;svj("pstk",pstk)}
  flash(box);after();
};
$("apList").addEventListener("keydown",e=>{
  const inp=e.target.closest("[data-pr],[data-op],[data-cs],[data-sq],[data-sp]");if(!inp||e.key!=="Enter")return;e.preventDefault();
  const k=["pr","op","cs","sq","sp"].map(x=>"[data-"+x+"]").find(s=>inp.matches(s));if(inp.dataset.pr)savePrice(inp);else if(inp.dataset.op)saveOld(inp);else if(inp.dataset.sp)apSP(inp);else saveCS(inp);
  const all=[...$("apList").querySelectorAll(k)],nx=all[all.indexOf(inp)+1];
  if(nx){nx.focus();nx.select()}else inp.blur();
});
$("apList").addEventListener("focusin",e=>{const inp=e.target.closest("[data-pr],[data-op],[data-cs],[data-sq],[data-sp]");if(inp)setTimeout(()=>inp.select(),0)});
$("apF").addEventListener("click",e=>{const b=e.target.closest("[data-apf]");if(!b)return;apF=b.dataset.apf;drawAP();$("apF").querySelector(`[data-apf="${apF}"]`).focus()});
$("apList").addEventListener("change",e=>{
  const sk=e.target.closest("[data-stk]");
  if(sk&&LIVE){const id=+sk.dataset.stk,inS=sk.checked;sk.disabled=true;
    apSave({id,out:!inS}).then(j=>{drawAP();if(j.ok){drawGrid();drawHP();drawCart();toast(!inS?j.p.name+" is now out of stock":isOut(id)?j.p.name+": none left. Type how many you have in Stock left.":j.p.name+" is in stock again ✓")}
      ($("apList").querySelector(`[data-stk="${id}"]`)||$("apF").querySelector('[aria-pressed="true"]')).focus()});return}
  if(sk){const id=+sk.dataset.stk,p=byId(id),inS=sk.checked;pout=inS?pout.filter(x=>x!==id):[...pout,id];svj("pout",pout);drawAP();drawGrid();drawHP();drawCart();
    toast(!inS?p.name+" is now out of stock":isOut(id)?p.name+": none left. Type how many you have in Stock left.":p.name+" is in stock again ✓");($("apList").querySelector(`[data-stk="${id}"]`)||$("apF").querySelector('[aria-pressed="true"]')).focus();return}
  const pr=e.target.closest("[data-pr]");if(pr){savePrice(pr);return}
  const op=e.target.closest("[data-op]");if(op){saveOld(op);return}
  const sp=e.target.closest("[data-sp]");if(sp){apSP(sp);return}
  const lo=e.target.closest("[data-lo]");if(lo){const id=+lo.dataset.lo,p=byId(id);if(!p)return;const on=lo.checked?1:0;setTag(id,p.brand?0:on,p.brand?on:0,lo);return}
  const nob=e.target.closest("[data-nob]");if(nob){const id=+nob.dataset.nob,p=byId(id);if(!p)return;
    if(nob.checked){if(p.brand||brName(p,"")!==p.name)setBrand(id,"",nob);else{apBrOpen=null;drawAP();$("apList").querySelector(`[data-nob="${id}"]`)?.focus()}}
    else{apBrOpen=id;drawAP();$("apList").querySelector(`[data-pb="${id}"]`)?.focus()}   // the brand box opens; typing a brand saves it
    return}
  const nf=e.target.closest("[data-nf]");if(nf){const id=+nf.dataset.nf;nf.disabled=LIVE;saveShow(id,{nooff:!nf.checked},null,()=>setOff(id));return}
  const cq=e.target.closest("[data-cs],[data-sq]");if(cq){saveCS(cq);return}
  const inp=e.target.closest("[data-up]");if(!inp)return;
  const id=+inp.dataset.up,p=byId(id),f=inp.files[0];inp.value="";if(!f)return;
  if(!f.type.startsWith("image/")){toast("Please choose a photo (image file).");return}
  if(f.size>15e6){toast("This photo is too big. Please choose one under 15 MB.");return}
  const url=URL.createObjectURL(f),img=new Image();
  img.onload=()=>{
    const S=480,c=document.createElement("canvas"),m=Math.min(img.naturalWidth,img.naturalHeight),x=c.getContext("2d");c.width=c.height=S;
    x.fillStyle="#fff";x.fillRect(0,0,S,S);x.drawImage(img,(img.naturalWidth-m)/2,(img.naturalHeight-m)/2,m,m,0,0,S,S);URL.revokeObjectURL(url);
    if(LIVE){toast("Saving the photo…");apSave({id,img:c.toDataURL("image/jpeg",.82)}).then(j=>{if(j.ok)afterPimg(id,"Photo saved for "+j.p.name+" ✓")});return}
    const old=pimg[id];pimg[id]=c.toDataURL("image/jpeg",.82);
    if(!savePimg()){if(old)pimg[id]=old;else delete pimg[id];toast("Not enough space to save this photo. Remove some photos and try again.");return}
    afterPimg(id,"Photo saved for "+p.name+" ✓");
  };
  img.onerror=()=>{URL.revokeObjectURL(url);toast("We couldn't open this photo. Please try another one.")};
  img.src=url;
});
$("apList").addEventListener("click",e=>{const fb=e.target.closest("[data-fav]");if(!fb)return;
  const id=+fb.dataset.fav,p=byId(id),on=!isFav(id);
  if(LIVE){if(fb.disabled)return;fb.disabled=true;apSave({id,fav:on}).then(j=>{drawAP();if(j.ok)toast(on?"★ "+p.name+" added to favorites":p.name+" removed from favorites");
    ($("apList").querySelector(`[data-fav="${id}"]`)||$("apF").querySelector('[aria-pressed="true"]')).focus()});return}
  pfav=on?[...pfav,id]:pfav.filter(x=>x!==id);svj("pfav",pfav);drawAP();
  toast(on?"★ "+p.name+" added to favorites":p.name+" removed from favorites");
  ($("apList").querySelector(`[data-fav="${id}"]`)||$("apF").querySelector('[aria-pressed="true"]')).focus()});
// a special offer goes back to the auto price
$("apList").addEventListener("click",e=>{const b=e.target.closest("[data-wauto]");if(!b||b.disabled)return;const id=+b.dataset.wauto;b.disabled=true;
  apSave({id,auto:true}).then(j=>{if(!j.ok){b.disabled=false;return}prSync(id);drawGrid();drawHP();drawCart();
    toast(j.p.name+": auto price "+rs(j.p.price)+" ✓");$("apList").querySelector(`[data-pr="${id}"]`)?.focus()})});
// real shop: the customer share settings (% of the profit; only the admin sees the %)
const shTxt=()=>{const b=$("shOpen");b.textContent="Customer share: "+(shr.on?"On":"Off");b.classList.toggle("shoff",!shr.on)};
const shPct=v=>{const n=Number(v);return String(v).trim()!==""&&Number.isFinite(n)&&n>=0&&n<=50?Math.round(n*100)/100:null};
const shEx=()=>{const o=shPct($("shOff").value),w=shPct($("shWal").value),e=$("shEx");
  if(o===null||w===null){e.textContent="Type a number from 0 to 50.";e.className="npoff warn";return}
  e.textContent="Example: shop price Rs 200, buying price Rs 100, so the profit is Rs 100. Customers pay "+rs(Math.max(1,200-Math.round(100*o/100)))+(w?" and get "+rsC(Math.round(100*w))+" in their wallet when the order is delivered.":".");e.className="npoff ok"};
const shFill=()=>{$("shOn").checked=shr.on;$("shOff").value=shr.off;$("shWal").value=shr.wal;mark("shOff",true);mark("shWal",true);$("shMsg").textContent="";shEx()};
["shOff","shWal"].forEach(i=>$(i).addEventListener("input",()=>{mark(i,true);shEx()}));
const shShow=()=>{shFill();$("shBox").hidden=false;$("shOpen").hidden=true;$("shBox").scrollIntoView({block:"nearest"});$("shOn").focus()};
$("shOpen").addEventListener("click",shShow);
$("apList").addEventListener("click",e=>{if(e.target.closest("[data-shon]"))shShow()});
$("shCancel").addEventListener("click",()=>{$("shBox").hidden=true;$("shOpen").hidden=false;$("shOpen").focus()});
let shBusy=false;
$("shSave").addEventListener("click",async()=>{if(shBusy)return;
  const o=shPct($("shOff").value),w=shPct($("shWal").value);
  if(!mark("shOff",o!==null)){$("shOff").focus();return}if(!mark("shWal",w!==null)){$("shWal").focus();return}
  shBusy=true;$("shSave").disabled=true;$("shMsg").textContent="";
  const j=await sapi("/admin/share",{on:$("shOn").checked,off:o,wal:w});shBusy=false;$("shSave").disabled=false;
  if(!j.ok){if(admFail(j))return;const f={off:"shOff",wal:"shWal"}[j.field];if(f){mark(f,false);$(f).focus()}$("shMsg").textContent=j.err;return}
  shr=j.share;shareOn=!!shr.on;(j.products||[]).forEach(liveProd);
  $("shBox").hidden=true;$("shOpen").hidden=false;shTxt();npOffShow();drawAP();drawGrid();drawHP();drawCart();
  toast("Customer share is "+(shr.on?"on":"off")+" ✓"+(j.n?" · "+j.n+(j.n===1?" price":" prices")+" changed":""));$("shOpen").focus()});
$("apList").addEventListener("click",e=>{const b=e.target.closest("[data-uprm]");if(!b)return;const id=+b.dataset.uprm;
  if(LIVE){if(b.disabled)return;b.disabled=true;apSave({id,img:""}).then(j=>{if(j.ok)afterPimg(id,"Photo removed from "+j.p.name);else drawAP()});return}
  delete pimg[id];savePimg();afterPimg(id,"Photo removed from "+byId(id).name)});

// admin: add a new product / delete a product added by the admin
let npImg=null,pDel=null,npAuto=true;
const npClean=v=>v.replace(/[<>"&`]/g,"").replace(/\s+/g," ").trim();
// "~veg" = a section that has no category yet: its first category is made when a product goes there (newCat)
const catOf=k=>{const s=k[0]==="~"&&SECS.find(x=>x.k===k.slice(1));return s?[s.n,s.c,s.t]:CATS[k]};
// the kinds of the chosen category, and the brands already used in it
const npKinds=keep=>{const k=$("npCat").value,c=catOf(k),v=keep??$("npType").value;
  $("npType").innerHTML='<option value="">None</option>'+(c?c[2].map(t=>`<option>${esc(t)}</option>`).join(""):"");
  $("npType").value=c&&c[2].includes(v)?v:"";$("npType").disabled=!c;
  $("npBrandL").innerHTML=[...new Set(P.filter(p=>p.brand&&(!c||p.cat===k)).map(p=>p.brand))].sort().map(b=>`<option value="${esc(b)}">`).join("")};
// the categories for a select, under their section (only = the categories of that one section)
const secOpts=(only="")=>{const A=Object.entries(CATS);
  return PSECS.filter(s=>!only||s.k===only).map(s=>{const o=A.filter(([k])=>secOf(k)===s.k).map(([k,[n]])=>`<option value="${k}">${esc(n)}</option>`).join("")||`<option value="~${s.k}">${esc(s.n)} (new)</option>`;
    return only?o:`<optgroup label="${esc(s.n)}">${o}</optgroup>`}).join("")};
// the category lists (after the categories change)
const npCats=()=>{const v=$("npCat").value;
  $("npCat").innerHTML='<option value="">Choose…</option>'+secOpts(apSec);
  const L=[...$("npCat").options].slice(1).map(o=>o.value);
  $("npCat").value=L.includes(v)?v:apSec&&L.length===1?L[0]:"";npKinds()};
npCats();
// the name is brand + kind (e.g. "Nipuna Keeri samba") until the admin types their own
const npName=()=>{if(npAuto)$("npName").value=[npClean($("npBrand").value),$("npType").value,npClean($("npFl").value)].filter(Boolean).join(" ")};
$("npCat").addEventListener("change",()=>{npKinds();npName()});
$("npType").addEventListener("change",npName);
$("npBrand").addEventListener("input",npName);
$("npFl").addEventListener("input",npName);
$("npName").addEventListener("input",()=>{npAuto=!$("npName").value.trim()});
const npThumb=()=>{$("npThumb").innerHTML=npImg?`<img src="${npImg}" alt="Photo of the new product">`:"No photo";$("npThumb").classList.toggle("has",!!npImg);$("npPicRm").hidden=!npImg;$("npPicT").textContent=npImg?"Change photo":"Add photo"};
const NP_OFF=$("npOff").textContent;
// real shop with the customer share on: a new product with a shop price and a cost gets the auto price
const npAutoP=()=>{const op=Number($("npOld").value),c=Number($("npCost").value);
  return LIVE&&shr.on&&$("npOld").value!==""&&$("npCost").value!==""&&Number.isInteger(op)&&Number.isInteger(c)&&c>0&&op>c&&op<=1e6?Math.max(1,op-Math.round((op-c)*shr.off/100)):0};
// Our price can stay empty then; a price typed by hand is a special offer (no wallet money).
const npOffShow=()=>{const raw=$("npPrice").value,pr=Number(raw),op=Number($("npOld").value),c=Number($("npCost").value),e=$("npOff"),a=npAutoP(),sh=LIVE&&shr.on,
    set=(t,k="")=>{e.textContent=t;e.className="npoff full"+k};
  $("npPrice").placeholder=a?"Auto: "+a:sh?"Auto":"e.g. 250";
  $("npPrS").textContent=sh?"Leave it empty: it is worked out from the buying price and shop price.":LIVE?"What customers pay. Customer share is Off, so type it.":"What customers pay.";
  if(a&&(raw===""||pr===a)){const w=Math.round((op-c)*shr.wal);
    set("Our price: "+rs(a)+(w?" · customer gets "+rsC(w)+" to wallet":"")+(op>a?" · "+offP({price:a,old:op})+"% less than other shops":"")+" ✓"," ok");return}
  if($("npOld").value===""||!(op>0)){set(sh?"Type the buying price and the shop price. Our price is worked out for you.":NP_OFF);return}
  if(sh&&raw===""&&$("npCost").value!==""&&c>=op){set("The buying price must be less than the shop price."," warn");return}
  if(!(pr>0)){set(sh?"Type the buying price too, or our price.":LIVE&&c>0&&op>c?"Enter our price too. Or turn on Customer share to have it worked out from the buying price.":"Enter our price too.");return}
  if(op<=pr){set("The shop price must be more than our price."," warn");return}
  set((a?"Special offer, no wallet money. ":"")+"Customers see "+rs(op)+" crossed out and "+offP({price:pr,old:op})+"% less ✓"+(a?" Leave our price empty for the auto price "+rs(a)+".":""),a?"":" ok")};
["npPrice","npOld","npCost"].forEach(i=>$(i).addEventListener("input",()=>{npOffShow();if($("npOld").closest(".f").classList.contains("bad"))mark("npOld",true);
  if($("npPrice").closest(".f").classList.contains("bad")&&$("npPrice").value===""&&npAutoP())mark("npPrice",true)}));
const npReset=()=>{$("npForm").reset();npImg=null;npAuto=true;$("npH").textContent="New product";npKinds();npThumb();npOffShow();["npName","npSize","npCat","npPrice","npOld","npCost","npQty"].forEach(i=>mark(i,true))};
$("npOpen").addEventListener("click",()=>{npReset();npCats();$("npForm").hidden=false;$("npOpen").hidden=true;$($("npCat").value?"npType":"npCat").focus()});
// "+ Add size" on a product: the form with the same category, kind, brand and name. Only the size and prices are new.
$("apList").addEventListener("click",e=>{const b=e.target.closest("[data-psz]");if(!b)return;const p=byId(+b.dataset.psz);if(!p)return;
  npReset();$("npCat").value=p.cat;npKinds(p.type);$("npBrand").value=p.brand||"";$("npFl").value=p.flav||"";$("npName").value=p.name;npAuto=false;
  $("npDesc").value=p.desc||DESC[p.id]||"";$("npH").textContent="New size of "+p.name;
  $("npForm").hidden=false;$("npOpen").hidden=true;$("npForm").scrollIntoView({block:"start"});$("npSize").focus()});
$("npCancel").addEventListener("click",()=>{$("npForm").hidden=true;$("npOpen").hidden=false;$("npOpen").focus()});
$("npPicRm").addEventListener("click",()=>{npImg=null;npThumb();$("npPic").focus()});
$("npPic").addEventListener("change",e=>{
  const f=e.target.files[0];e.target.value="";if(!f)return;
  if(!f.type.startsWith("image/")){toast("Please choose a photo (image file).");return}
  if(f.size>15e6){toast("This photo is too big. Please choose one under 15 MB.");return}
  const url=URL.createObjectURL(f),img=new Image();
  img.onload=()=>{const S=480,c=document.createElement("canvas"),m=Math.min(img.naturalWidth,img.naturalHeight),x=c.getContext("2d");c.width=c.height=S;
    x.fillStyle="#fff";x.fillRect(0,0,S,S);x.drawImage(img,(img.naturalWidth-m)/2,(img.naturalHeight-m)/2,m,m,0,0,S,S);URL.revokeObjectURL(url);npImg=c.toDataURL("image/jpeg",.82);npThumb()};
  img.onerror=()=>{URL.revokeObjectURL(url);toast("We couldn't open this photo. Please try another one.")};
  img.src=url;
});
let npBusy=false;
$("npForm").addEventListener("submit",async e=>{
  e.preventDefault();if(npBusy)return;let ct=$("npCat").value;
  const clean=v=>v.replace(/[<>"&]/g,"").replace(/\s+/g," ").trim();
  // no price typed + the auto price = the server works it out; a typed price that is not the auto price = a special offer
  const na=npAutoP(),typed=$("npPrice").value!=="",nm=clean($("npName").value),sz=clean($("npSize").value),pr=typed?Number($("npPrice").value):na,op=$("npOld").value===""?0:Number($("npOld").value);
  const prOk=(typed||na>0)&&Number.isInteger(pr)&&pr>=1&&pr<=1e6,spec=typed&&na>0&&pr!==na;
  const cs=$("npCost").value===""?0:Number($("npCost").value),sq=$("npQty").value===""?null:Number($("npQty").value),n6=v=>Number.isInteger(v)&&v>=0&&v<=1e6;
  const ids=["npCat","npName","npSize","npCost","npOld","npPrice","npQty"],ok=[mark("npCat",!!ct),mark("npName",nm.length>1),mark("npSize",!!sz),mark("npCost",n6(cs)),mark("npOld",op===0||(Number.isInteger(op)&&op<=1e6&&(!prOk||op>pr||(!typed&&na>0)))),mark("npPrice",prOk),mark("npQty",sq===null||n6(sq))];
  if(ok.includes(false)){$(ids[ok.indexOf(false)]).focus();return}
  const fl=npClean($("npFl").value);
  if(P.some(p=>sameNS(p,nm,sz,0,fl))){mark("npName",false);$("npName").focus();toast("This product is already in the list.");return}
  if(ct[0]==="~"){const ty=$("npType").value;npBusy=true;const k=await newCat(ct);npBusy=false;if(!k)return;catsDrawn();$("npCat").value=ct=k;npKinds(ty)}
  if(LIVE){
    const body={name:nm,size:sz,cat:ct,type:$("npType").value,brand:npClean($("npBrand").value),flav:fl,old:op,desc:clean($("npDesc").value),out:!$("npStock").checked,cost:cs,stock:sq};if(npImg)body.img=npImg;
    if(typed)body.price=pr;if(spec)body.auto=false;
    const sb=$("npForm").querySelector('[type="submit"]');npBusy=true;if(sb)sb.disabled=true;
    const j=await apSave(body);npBusy=false;if(sb)sb.disabled=false;
    if(!j.ok){const f={name:"npName",size:"npSize",cat:"npCat",type:"npType",brand:"npBrand",flav:"npFl",price:"npPrice",old:"npOld",desc:"npDesc",cost:"npCost",stock:"npQty"}[j.field];if(f){if(f!=="npDesc")mark(f,false);$(f).focus()}return}
    if(j.cost)pcost[j.p.id]=+j.cost;
    $("npForm").hidden=true;$("npOpen").hidden=false;apF="all";$("apQ").value="";drawAP();drawChips();drawGrid();drawHP();toast("New product added: "+j.p.name+" · "+j.p.size+" · "+rs(j.p.price)+(spec?" · special offer":"")+" ✓");
    $("apList").querySelector(`[data-pr="${j.p.id}"]`)?.focus();
    return;
  }
  const SH={hal:"sack",biscuits:"box",drinks:"bottle",choc:"box",sauce:"bottle",home:"box"};
  const id=Math.max(999,...P.map(p=>p.id))+1,p={id,name:nm,size:sz,cat:ct,type:$("npType").value,brand:npClean($("npBrand").value),flav:fl,price:pr,old:op>pr?op:0,old0:op,shape:SH[ct]||"bag",pop:5,desc:clean($("npDesc").value)};
  P.push(p);pnew.push(p);svj("pnew",pnew);if(op){pold[id]=op;svj("pold",pold)}if(fl){pflv[id]=fl;svj("pflv",pflv)}
  if(!$("npStock").checked){pout.push(id);svj("pout",pout)}
  if(cs){pcost[id]=cs;svj("pcost",pcost)}if(sq!==null){pstk[id]=sq;svj("pstk",pstk)}
  let m="New product added: "+fullN(p)+" · "+sz+" ✓";
  if(npImg){pimg[id]=npImg;if(!savePimg()){delete pimg[id];m+=" (photo not saved: not enough space)"}}
  $("npForm").hidden=true;$("npOpen").hidden=false;apF="all";$("apQ").value="";drawAP();drawChips();drawGrid();toast(m);
  $("apList").querySelector(`[data-pr="${id}"]`)?.focus();
});
// demo: take a product you added out of the shop (and out of everything saved with it)
const demoGone=id=>{const p=byId(id);if(p)P.splice(P.indexOf(p),1);pnew=pnew.filter(x=>x.id!==id);svj("pnew",pnew);pout=pout.filter(x=>x!==id);svj("pout",pout);
  pfav=pfav.filter(x=>x!==id);svj("pfav",pfav);delete pchg[id];svj("pchg",pchg);delete pold[id];svj("pold",pold);delete pshw[id];svj("pshw",pshw);delete pstk[id];svj("pstk",pstk);delete pcost[id];svj("pcost",pcost);if(pimg[id]){delete pimg[id];savePimg()}delete cart[id];
  delete ptb[id];svj("ptb",ptb);delete ploo[id];svj("ploo",ploo);delete ppkt[id];svj("ppkt",ppkt);delete pflv[id];svj("pflv",pflv)};
$("apList").addEventListener("click",async e=>{const b=e.target.closest("[data-pdel]");if(!b)return;const id=+b.dataset.pdel,p=byId(id);if(!p)return;
  if(pDel!==id){pDel=id;drawAP();$("apList").querySelector(`[data-pdel="${id}"]`).focus();return}
  if(LIVE){if(b.disabled)return;b.disabled=true;
    const j=await sapi("/admin/product/delete",{id});
    if(!j.ok){if(!admFail(j)){toast(j.err);drawAP()}return}
    pDel=null;liveGone(id);drawAP();drawGrid();drawHP();drawCart();toast(p.name+" deleted");$("npOpen").focus();liveLoad();return}
  pDel=null;demoGone(id);
  drawAP();drawGrid();drawHP();drawCart();toast(p.name+" deleted");$("npOpen").focus()});
// many at once: tick the boxes, then Delete N, then tap again to be sure
const selRow=(c,on)=>{c.checked=on;const id=+c.dataset.psel;if(on)psel.add(id);else psel.delete(id);c.closest(".aprow").classList.toggle("sel",on)};
$("apList").addEventListener("change",e=>{const c=e.target.closest("[data-psel]");if(!c)return;bDel=false;selRow(c,c.checked);selBar()});
$("apAll").addEventListener("change",e=>{bDel=false;$("apList").querySelectorAll("[data-psel]").forEach(c=>selRow(c,e.target.checked));selBar()});
$("apSelX").addEventListener("click",()=>{psel.clear();bDel=false;drawAP();$("apQ").focus()});
$("apSelD").addEventListener("click",async()=>{const b=$("apSelD"),ids=[...psel].filter(id=>{const p=byId(id);return p&&canDel(p)});if(!ids.length||b.disabled)return;
  if(!bDel){bDel=true;selBar();return}
  const m=(ids.length===1?byId(ids[0]).name:ids.length+" products")+" deleted";
  if(LIVE){b.disabled=true;b.textContent="Deleting…";
    const j=await sapi("/admin/product/delete",{ids});b.disabled=false;
    if(!j.ok){bDel=false;if(!admFail(j)){toast(j.err);selBar()}return}
    ids.forEach(id=>liveGone(id))}
  else ids.forEach(id=>demoGone(id));
  psel.clear();bDel=false;pDel=null;
  drawAP();drawGrid();drawHP();drawCart();toast(m);$("npOpen").focus();if(LIVE)liveLoad()});

// move the selected products to another category (also one in another section)
$("apSelC").addEventListener("change",()=>{bDel=false;selBar()});
$("apSelM").addEventListener("click",async()=>{let to=$("apSelC").value;if(!to||!psel.size||ptbBusy)return;
  const lock=on=>{ptbBusy=on;["apSelM","apSelC","apSelD","apSelX"].forEach(i=>$(i).disabled=on)};
  lock(true);to=await newCat(to);if(!to){lock(false);selBar();return}
  const L=[...psel].map(byId).filter(p=>p&&p.cat!==to),lost=L.filter(p=>p.type&&!CATS[to][2].includes(p.type)).length;
  if(LIVE&&L.length){const j=await sapi("/admin/product/move",{ids:L.map(p=>p.id),cat:to});
    if(!j.ok){lock(false);if(!admFail(j)){toast(j.err);if(j.reload)liveLoad()}selBar();return}
    j.products.forEach(liveProd)}
  else if(L.length){L.forEach(p=>{p.cat=to;if(!CATS[to][2].includes(p.type))p.type="";ptb[p.id]=[p.cat,p.type,p.brand,p.size]});svj("ptb",ptb);svj("pnew",pnew)}
  lock(false);psel.clear();bDel=false;$("apSelC").value="";catsDrawn();drawCart();
  toast(L.length?(L.length===1?"1 product":L.length+" products")+" moved to "+CATS[to][0]+" ✓"+(lost?" Please choose their kind again.":""):"They are already in "+CATS[to][0]+".");$("apQ").focus({preventScroll:true})});
// ---------- size, category, kind and brand of a product (the fields on each product) ----------
let ptbBusy=false;
// a size typed again: not empty and not the same as another size of this product. Says why in a toast.
const sizeOk=(p,v)=>{if(!v){toast("Please type a size, e.g. 1 kg.");return false}
  if(P.some(x=>x.id!==p.id&&sameNS(x,p.name,v,p.loose,p.flav))){toast(fullN(p)+" · "+v+" is already in the list.");return false}
  return true};
// the name follows the brand: no brand = the kind ("Green gram"), a brand typed on a no-brand kind name = brand + kind.
// A leading old brand or "No brand" is taken off. Other typed names stay.
const brName=(p,v)=>{const nm=p.name,t=p.type,f=p.flav||"",tf=[t,f].filter(Boolean).join(" ");let base=nm;
  for(const x of[p.brand,"No brand"])if(x&&nm.toLowerCase().startsWith(x.toLowerCase()+" ")){base=nm.slice(x.length+1);break}
  if(!v)return t&&f&&base.toLowerCase()===tf.toLowerCase()?tf:t||base;
  return t&&(base.toLowerCase()===t.toLowerCase()||base.toLowerCase()===tf.toLowerCase())?v+" "+base:nm};
// a new flavour: a name that ends with the old flavour gets the new one ("… Chicken" → "… Devilled chicken")
// the name when the kind changes to t: it follows the kind when it was made from the brand and kind ("Ratthi Coconut oil" -> "Ratthi Milk powder")
const kindName=(p,t)=>{if(!p.type||!t)return p.name;const a=[p.brand,p.type].filter(Boolean).join(" ").toLowerCase(),n=p.name.toLowerCase(),f=p.flav||"";
  if(n===a)return[p.brand,t].filter(Boolean).join(" ");if(f&&n===a+" "+f.toLowerCase())return[p.brand,t,f].filter(Boolean).join(" ");return p.name};
const flName=(p,v)=>{const f=p.flav||"",n=p.name;return f&&n.toLowerCase().endsWith(" "+f.toLowerCase())?n.slice(0,-f.length-1)+(v?" "+v:""):n};
// a product's brand (v = "" for no brand). el = the switch or the brand box.
const setBrand=async(id,v,el)=>{const p=byId(id);if(!p||ptbBusy)return;
  const nn=brName(p,v),fs=el.matches("[data-nob]")?`[data-nob="${id}"]`:`[data-pb="${id}"]`;
  const done=m=>{drawAP();($("apList").querySelector(fs)||$("apList").querySelector(`[data-nob="${id}"]`)||$("apQ")).focus();if(m)toast(m)};
  if(v===p.brand&&nn===p.name){if(!v)apBrOpen=null;done();return}
  if(nn!==p.name&&P.some(x=>x.id!==id&&sameNS(x,nn,p.size,p.loose,p.flav))){if(p.brand)el.value=p.brand;done(nn+" · "+p.size+" is already in the list.");return}
  const b={id,brand:v};if(nn!==p.name)b.name=nn;
  if(LIVE){ptbBusy=true;el.disabled=true;const j=await apSave(b);ptbBusy=false;if(!j.ok){drawAP();return}}
  else{if(b.name&&id<1000)delete b.name;Object.assign(p,b);ptb[id]=[p.cat,p.type,p.brand,p.size];svj("ptb",ptb);svj("pnew",pnew)}
  apBrOpen=null;const q=byId(id)||p;drawChips();drawGrid();drawCats();drawHP();drawCart();
  done(v?q.name+": brand "+v+" ✓":q.name+": no brand ✓")};
const saveMeta=async el=>{
  if("pb" in el.dataset){setBrand(+el.dataset.pb,npClean(el.value),el);return}
  const a=["pc","pt","pb","pz","pfl"].find(x=>x in el.dataset),id=+el.dataset[a],p=byId(id);if(!p||ptbBusy)return;
  const b={id};
  const at=[...$("apList").querySelectorAll(`[data-${a}]`)].indexOf(el),sc=secOf(p.cat);
  if(a==="pc"){let to=el.value;if(to===p.cat||!catOf(to))return;
    if(to[0]==="~"){ptbBusy=true;el.disabled=true;to=await newCat(to);ptbBusy=false;if(!to){drawAP();return}npCats()}
    b.cat=to;b.type=CATS[to][2].includes(p.type)?p.type:""}
  else if(a==="pt"){if(el.value===p.type)return;b.type=el.value;const nn=kindName(p,el.value);
    if(nn!==p.name&&P.some(x=>x.id!==id&&sameNS(x,nn,p.size,p.loose,p.flav))){el.value=p.type;toast(fullN({name:nn,flav:p.flav})+" · "+p.size+" is already in the list.");return}
    if(nn!==p.name&&(LIVE||id>=1000))b.name=nn}
  else if(a==="pz"){const v=npClean(el.value);if(v===p.size||!sizeOk(p,v)){el.value=p.size;return}b.size=v}
  else if(a==="pfl"){const v=npClean(el.value);if(v===(p.flav||"")){el.value=p.flav||"";return}const nn=flName(p,v);
    if(P.some(x=>x.id!==id&&sameNS(x,nn,p.size,p.loose,v))){el.value=p.flav||"";toast(fullN({name:nn,flav:v})+" · "+p.size+" is already in the list.");return}
    b.flav=v;if(nn!==p.name&&(LIVE||id>=1000))b.name=nn}
  else{const v=npClean(el.value);if(v===p.brand){el.value=p.brand;return}b.brand=v}
  if(LIVE){ptbBusy=true;el.disabled=true;const j=await apSave(b);ptbBusy=false;if(!j.ok){drawAP();return}}
  else{Object.assign(p,b);ptb[id]=[p.cat,p.type,p.brand,p.size];svj("ptb",ptb);svj("pnew",pnew);if("flav" in b){pflv[id]=p.flav;svj("pflv",pflv)}}
  drawAP();drawChips();drawGrid();drawCats();
  toast(a==="pz"?p.name+": size "+p.size+" ✓":a==="pc"?p.name+" moved to "+(secOf(p.cat)!==sc&&secN(secOf(p.cat))!==CATS[p.cat][0]?secN(secOf(p.cat))+" · ":"")+CATS[p.cat][0]+" ✓":a==="pt"?(byId(id)||p).name+": kind "+((byId(id)||p).type||"none")+" ✓":a==="pfl"?p.name+": flavour "+(p.flav||"none")+" ✓":p.name+": brand "+(p.brand||"none")+" ✓");
  // moved out of the chosen section: stay at the same place in the list
  const f=$("apList").querySelector(`[data-${a}="${id}"]`),L=$("apList").querySelectorAll(`[data-${a}]`);
  if(f)f.focus();else(L[Math.min(at,L.length-1)]||$("apQ")).focus({preventScroll:true});
};
$("apList").addEventListener("change",e=>{const el=e.target.closest("[data-pc],[data-pt],[data-pb],[data-pz],[data-pfl]");if(el)saveMeta(el)});
$("apList").addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches("[data-pb],[data-pz],[data-pfl]")){e.preventDefault();e.target.blur()}});

// ---------- categories and kinds (the admin changes the list) ----------
// ceD: [{k, n, c, t:[{n, was, i, m}], i, s}]; m = how the kind opens in the shop: "" the popup, "o" its own page, "x" all its items show on the category page; s = its section on the home page; was = the kind's saved name, so its products follow a new name; i = the tile photo ("" = none)
let ceD=null;
const ceMsg=(m,bad)=>{$("ceMsg").textContent=m;$("ceMsg").className="msg"+(bad?" bad":"")};
const ceCount=(k,t)=>P.filter(p=>p.cat===k&&(t===undefined||p.type===t)).length;
// the rows shown: the categories of the chosen section (the others stay in ceD and are saved as they are)
const ceVis=()=>ceD.map((c,i)=>i).filter(i=>!apSec||ceD[i].s===apSec);
// how a kind opens in the shop
const KM=[["","Popup"],["o","Own page"],["x","Items outside"]],kmOpt=v=>KM.map(([k,n])=>`<option value="${k}"${k===v?" selected":""}>${n}</option>`).join("");
const ceDraw=()=>{const V=ceVis();
  $("ceList").innerHTML=V.map((i,x)=>{const c=ceD[i],n=c.k?ceCount(c.k):0,nm=esc(c.n||"new category");return`<div class="cerow" data-ci="${i}">
    <div class="cetop"><input type="color" value="${c.c}" data-cc aria-label="Colour of ${nm}"><input class="cen" data-cn value="${esc(c.n)}" maxlength="30" placeholder="Category name, e.g. Rice" aria-label="Category name">
      <button type="button" class="cemv" data-cup${x?"":" disabled"} aria-label="Move ${nm} up">↑</button><button type="button" class="cemv" data-cdn${x<V.length-1?"":" disabled"} aria-label="Move ${nm} down">↓</button></div>
    <div class="cesec"><small class="cecnt">${n?n+(n>1?" products":" product"):"No products yet"}</small><label>Section <select data-csec aria-label="Section of ${nm}">${PSECS.map(s=>`<option value="${s.k}"${s.k===c.s?" selected":""}>${esc(s.n)}</option>`).join("")}</select></label></div>
    <div class="cepic"><label class="bspic${c.i?" has":""}" style="${tint(c.c)}"><input type="file" accept="image/*" class="sr" data-cph aria-label="${c.i?"Change":"Add"} the tile photo of ${nm}">${c.i?`<img src="${c.i}" alt="">`:"<span>+ Photo</span>"}</label>
      <div><small>${c.i?`Customers see this photo on the ${nm} tile.`:"No photo: the tile shows the most popular product's photo."}</small>${c.i?`<span class="cepb"><button type="button" class="lnk" data-cpc>Change</button><button type="button" class="lnk del" data-cprm>Remove photo</button></span>`:""}</div></div>
    <div class="cekinds">${c.t.map((t,j)=>{const m=t.was&&c.k?ceCount(c.k,t.was):0,kn=esc(t.n||"kind "+(j+1));return`<span class="cek"><span class="cekp"><label class="kpic${t.i?" has":""}" style="${tint(c.c)}" title="${t.i?"Change":"Add"} photo"><input type="file" accept="image/*" class="sr" data-kph="${j}" aria-label="${t.i?"Change":"Add"} the tile photo of ${kn}">${t.i?`<img src="${t.i}" alt="">`:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>`}</label>${t.i?`<button type="button" class="kpx" data-kprm="${j}" aria-label="Remove the photo of ${kn}" title="Remove photo">×</button>`:""}</span><input data-kn="${j}" value="${esc(t.n)}" maxlength="30" placeholder="Kind" aria-label="Kind ${j+1} of ${nm}${m?" (${m} products)":""}"><button type="button" data-krm="${j}" aria-label="Remove kind ${esc(t.n||j+1)}">×</button><select class="ceo${t.m?" on":""}" data-kmode="${j}" aria-label="How ${kn} opens">${kmOpt(t.m||"")}</select></span>`}).join("")}<button type="button" class="lnk" data-kadd>+ Add kind</button></div>
    ${c.t.length>1?`<label class="ceall">All kinds of ${nm} <select data-kall aria-label="How all kinds of ${nm} open">${c.t.every(t=>(t.m||"")===(c.t[0].m||""))?"":`<option value="-" selected>Mixed</option>`}${kmOpt(c.t.every(t=>(t.m||"")===(c.t[0].m||""))?c.t[0].m||"":"-")}</select></label>`:""}
    ${n?"":`<button type="button" class="rm del" data-crm>Remove this category</button>`}
  </div>`}).join("")||`<p class="hint">No category in ${esc(secN(apSec))} yet.</p>`;
  // a quick button for each section that has no category yet
  $("ceQ").innerHTML=PSECS.filter(s=>(!apSec||s.k===apSec)&&!ceD.some(c=>c.s===s.k)).map(s=>`<button type="button" class="ghost" data-csq="${s.k}">+ ${esc(s.n)}</button>`).join("");
};
$("ceQ").addEventListener("click",e=>{const b=e.target.closest("[data-csq]"),s=b&&SECS.find(x=>x.k===b.dataset.csq);if(!s||!ceD)return;
  let i=ceD.findIndex(c=>npClean(c.n).toLowerCase()===s.n.toLowerCase());
  if(i>=0)ceD[i].s=s.k;else i=ceD.push({k:"",n:s.n,c:s.c,t:s.t.map(n=>({n,was:"",i:""})),i:"",s:s.k})-1;
  ceDraw();ceMsg("");$("ceList").querySelector(`[data-ci="${i}"] [data-cn]`).focus();toast(s.n+" added. Press Save categories to keep it.")});
const ceOpen=()=>{ceD=catList().map(c=>({k:c.k,n:c.n,c:c.c,t:c.t.map(n=>({n,was:n,i:c.ti[n]||"",m:c.x.includes(n)?"x":c.o.includes(n)?"o":""})),i:c.i||"",s:secOf(c.k)}));ceMsg("");ceDraw();$("ceBox").hidden=false;$("ceOpen").hidden=true;($("ceList").querySelector("[data-cn]")||$("ceQ").querySelector("button"))?.focus()};
const ceClose=()=>{ceD=null;$("ceBox").hidden=true;$("ceOpen").hidden=false;$("ceOpen").focus()};
$("ceOpen").addEventListener("click",ceOpen);
$("ceCancel").addEventListener("click",ceClose);
$("ceAdd").addEventListener("click",()=>{ceD.push({k:"",n:"",c:apSec?SECS.find(s=>s.k===apSec).c:"#3a7bbf",t:[],i:"",s:apSec||"grocery"});ceDraw();ceMsg("");$("ceList").querySelector(".cerow:last-child [data-cn]").focus()});
$("ceList").addEventListener("input",e=>{const r=e.target.closest("[data-ci]");if(!r)return;const c=ceD[+r.dataset.ci],t=e.target;
  if(t.matches("[data-cn]"))c.n=t.value;else if(t.matches("[data-cc]")){c.c=t.value;const pb=r.querySelector(".cepic .bspic");if(pb)pb.style.cssText=tint(c.c)}else if(t.matches("[data-kn]"))c.t[+t.dataset.kn].n=t.value});
// the tile photo: chosen here, saved with "Save categories" (same square photo as a product)
$("ceList").addEventListener("change",async e=>{
  const cs=e.target.closest("[data-csec]");if(cs){const i=+cs.closest("[data-ci]").dataset.ci;ceD[i].s=cs.value;ceDraw();ceMsg("");
    const f=$("ceList").querySelector(`[data-ci="${i}"] [data-csec]`);if(f){f.focus();return}
    $("ceAdd").focus({preventScroll:true});toast((npClean(ceD[i].n)||"New category")+" goes to "+secN(cs.value)+". Press Save categories to keep it.");return}
  // how a kind (or every kind of the category) opens in the shop
  const km=e.target.closest("[data-kmode],[data-kall]");
  if(km){const i=+km.closest("[data-ci]").dataset.ci,c=ceD[i],all=km.matches("[data-kall]"),v=km.value,t=all?null:c.t[+km.dataset.kmode];if(v==="-"||(!all&&!t))return;
    (all?c.t:[t]).forEach(x=>{x.m=v});ceDraw();ceMsg("");$("ceList").querySelector(`[data-ci="${i}"] ${all?"[data-kall]":`[data-kmode="${km.dataset.kmode}"]`}`)?.focus();
    toast((all?"All kinds of "+(npClean(c.n)||"this category"):npClean(t.n)||"This kind")+": "+KM.find(x=>x[0]===v)[1]+". Press Save categories to keep this.");return}
  const kp=e.target.closest("[data-kph]");
  if(kp){const i=+kp.closest("[data-ci]").dataset.ci,j=+kp.dataset.kph,f=kp.files[0];kp.value="";if(!f||!ceD)return;
    const d=await bsCrop(f);if(!d||!ceD||!ceD[i]||!ceD[i].t[j])return;ceD[i].t[j].i=d;ceDraw();ceMsg("");$("ceList").querySelector(`[data-ci="${i}"] [data-kph="${j}"]`)?.focus();toast("Photo added. Press Save categories to keep it.");return}
  const inp=e.target.closest("[data-cph]");if(!inp)return;const r=inp.closest("[data-ci]"),i=+r.dataset.ci,f=inp.files[0];inp.value="";if(!f||!ceD)return;
  const d=await bsCrop(f);if(!d||!ceD||!ceD[i])return;ceD[i].i=d;ceDraw();ceMsg("");$("ceList").querySelector(`[data-ci="${i}"] [data-cph]`)?.focus();toast("Photo added. Press Save categories to keep it.")});
$("ceList").addEventListener("click",e=>{const r=e.target.closest("[data-ci]"),b=e.target.closest("button");if(!r||!b)return;const i=+r.dataset.ci,c=ceD[i];
  const at=sel=>$("ceList").querySelector(`[data-ci="${sel[0]}"] ${sel[1]}`)?.focus();
  if(b.matches("[data-cpc]")){r.querySelector("[data-cph]").click();return}
  if(b.matches("[data-cprm]")){c.i="";ceDraw();at([i,"[data-cph]"]);toast("Photo removed. Press Save categories to keep this.");return}
  if(b.matches("[data-kprm]")){const j=+b.dataset.kprm;if(c.t[j])c.t[j].i="";ceDraw();at([i,`[data-kph="${j}"]`]);toast("Photo removed. Press Save categories to keep this.");return}
  if(b.matches("[data-cup],[data-cdn]")){const up=b.matches("[data-cup]"),V=ceVis(),x=V.indexOf(i)+(up?-1:1),j=V[x];if(j===undefined)return;
    [ceD[i],ceD[j]]=[ceD[j],ceD[i]];ceDraw();at([j,up?(x?"[data-cup]":"[data-cdn]"):(x<V.length-1?"[data-cdn]":"[data-cup]")]);return}
  if(b.matches("[data-kadd]")){if(c.t.length>=40){toast("A category can have up to 40 kinds.");return}c.t.push({n:"",was:"",i:""});ceDraw();at([i,`[data-kn="${c.t.length-1}"]`]);return}
  if(b.matches("[data-krm]")){const j=+b.dataset.krm,t=c.t[j],m=t.was&&c.k?ceCount(c.k,t.was):0;
    if(m){toast(`${m} ${m>1?"products are":"product is"} "${t.was}". Change their kind first.`);return}
    c.t.splice(j,1);ceDraw();at([i,c.t.length?`[data-kn="${Math.min(j,c.t.length-1)}"]`:"[data-kadd]"]);return}
  if(b.matches("[data-crm]")){if(c.k&&ceCount(c.k))return;ceD.splice(i,1);ceDraw();($("ceList").querySelector(`[data-ci="${Math.min(i,ceD.length-1)}"] [data-cn]`)||$("ceAdd")).focus()}
});
// after the categories changed: draw everything that shows them
const catsDrawn=()=>{drawCats();drawChips();drawGrid();npCats();drawAP();drawHP()};
// save the whole list of categories. {} = saved, {err} = not saved ("" = the message was already shown)
const catSave=async(cats,ren)=>{
  if(LIVE){
    const j=await sapi("/admin/cats",{cats,ren});
    if(!j.ok){if(admFail(j))return{err:""};if(j.reload)liveLoad();return{err:j.err}}
    setCats(j.cats);if(Array.isArray(j.products))j.products.forEach(liveProd);return{};
  }
  // demo: a key for a new category, and the products follow renamed kinds
  const used=new Set(Object.keys(CATS));
  cats.forEach(c=>{if(c.k)return;const b=c.n.toLowerCase().replace(/[^a-z0-9]+/g,"").slice(0,16)||"cat";let k=b;for(let j=2;used.has(k);j++)k=b+j;used.add(k);c.k=k});
  ren.forEach(([k,a,b])=>P.forEach(p=>{if(p.cat===k&&p.type===a){p.type=b;ptb[p.id]=[p.cat,p.type,p.brand,p.size]}}));
  setCats(cats);svj("cats",catList());svj("ptb",ptb);svj("pnew",pnew);return{};
};
// a category to put products in: a real one stays; "~veg" makes the first category of that section. Gives its key, "" = not saved.
const newCat=async v=>{
  if(v[0]!=="~")return CATS[v]?v:"";
  const s=SECS.find(x=>x.k===v.slice(1)),first=()=>Object.keys(CATS).find(k=>secOf(k)===s.k)||"";
  if(!s)return"";if(first())return first();
  const cats=catList().map(c=>({...c,s:secOf(c.k)})),same=cats.find(c=>c.n.toLowerCase()===s.n.toLowerCase());
  if(same)same.s=s.k;else cats.push({n:s.n,c:s.c,t:[...s.t],i:"",ti:{},s:s.k});
  const r=await catSave(cats,[]);if("err" in r){if(r.err)toast(r.err);return""}
  const k=first();
  // the category editor is open: put it there too, so "Save categories" keeps it
  if(k&&ceD){const c=ceD.find(x=>x.k===k)||ceD.find(x=>!x.k&&npClean(x.n).toLowerCase()===s.n.toLowerCase()),T=CATS[k][2];
    if(c){c.k=k;c.s=s.k;c.t.forEach(t=>{if(!t.was&&T.includes(t.n))t.was=t.n})}
    else ceD.push({k,n:CATS[k][0],c:CATS[k][1],t:T.map(n=>({n,was:n,i:""})),i:"",s:s.k});
    ceDraw()}
  return k;
};
let ceBusy=false;
$("ceSave").addEventListener("click",async()=>{
  if(ceBusy)return;
  const bad=(m,i,sel)=>{if(apSec&&ceD[i].s!==apSec)setSec(ceD[i].s);ceMsg(m,true);$("ceList").querySelector(`[data-ci="${i}"] ${sel||"[data-cn]"}`)?.focus();return false};
  if(!ceD.length){ceMsg("Please keep at least one category.",true);return}
  const cats=[],ren=[];
  for(const [i,c] of ceD.entries()){
    const n=npClean(c.n);if(n.length<2)return bad("Each category needs a name.",i);
    if(cats.some(x=>x.n.toLowerCase()===n.toLowerCase()))return bad(`Two categories are called "${n}".`,i);
    const t=[],ti={},o=[],x7=[];
    for(const [j,x] of c.t.entries()){const v=npClean(x.n);
      if(!v){if(x.was&&c.k&&ceCount(c.k,x.was))return bad(`${n}: please give "${x.was}" a name.`,i,`[data-kn="${j}"]`);continue}
      if(t.some(y=>y.toLowerCase()===v.toLowerCase()))return bad(`${n}: there are two "${v}".`,i,`[data-kn="${j}"]`);
      t.push(v);if(x.i)ti[v]=x.i;if(x.m==="o")o.push(v);if(x.m==="x")x7.push(v);if(c.k&&x.was&&x.was!==v)ren.push([c.k,x.was,v])}
    cats.push({k:c.k||undefined,n,c:c.c,t,i:c.i||"",ti,s:c.s,o,x:x7});
  }
  ceBusy=true;$("ceSave").disabled=true;ceMsg("Saving…");
  const r=await catSave(cats,ren);ceBusy=false;$("ceSave").disabled=false;
  if("err" in r){if(r.err)ceMsg(r.err,true);return}
  ceD=null;$("ceBox").hidden=true;$("ceOpen").hidden=false;catsDrawn();ceMsg("");toast("Categories saved ✓");$("ceOpen").focus();
  if(LIVE)liveLoad();
});
