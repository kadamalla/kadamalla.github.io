/* 13/13  js/app.js
   Page switching (#home, #pack, #admin/orders ...), menu, and start-up.
   This file must be loaded last.
   All js files share the same names, so keep the order in index.html. */

let kFrom=false; // true: the kind page was opened from its tile, so "← Back" is the browser's Back
const view=()=>{
  const h=location.hash.slice(1)||"home";
  const T=totals();if(h==="checkout"&&(T.t<minO()||T.o)){location.replace("#pack");return}
  if(h==="done"&&!lastOrder){location.replace("#home");return}
  if(h==="admin"){location.replace("#admin/orders");return}
  // login needed for checkout, my orders and my profile (browsing and the pack are open)
  if((h==="checkout"||h==="orders"||h==="account"||h.startsWith("sco/"))&&!Auth.isIn()){lgNext=h;location.replace("#login");return}
  const isSS=h.startsWith("s/"),isSCo=h.startsWith("sco/");
  if(h==="login"&&Auth.isIn()){location.replace("#"+(lgNext||"account"));return}
  const isL=h==="login";$("vLog").hidden=!isL;if(isL)drawLogin();
  let isP=h==="products"||h==="offers"||h.startsWith("kind/"), isK=h==="pack", isC=h==="checkout", isD=h==="done", isA=h==="account", isM=h==="admin/packs", isMP=h==="admin/products", isAB=h==="admin/brands", isO=h==="orders", isAO=h==="admin/orders", isAD=h==="admin/delivery", isADr=h==="admin/drivers", isDr=h==="driver"||h.startsWith("driver/"), isAH=h==="admin/home", isAR=h==="admin/report", isAS=h==="admin/sellers", isEP=h==="admin/prices", isNM=h==="admin/names", isSel=h==="seller"||h.startsWith("seller/"), adm=isM||isMP||isAB||isAO||isAD||isADr||isAH||isAR||isAS||isEP||isNM;
  // the real shop: admin pages only after the admin login
  const gate=adm&&(LIVE?!admWho:livePending());
  if(gate)isM=isMP=isAB=isAO=isAD=isADr=isAH=isAR=isAS=isEP=isNM=false;
  $("vAdmL").hidden=!gate;if(gate)drawAdmL();$("aTop").classList.toggle("gate",gate);$("admOut").hidden=!(LIVE&&admWho);
  document.body.classList.toggle("is-admin",adm);$("aTop").hidden=!adm;$("aSide").hidden=!adm||gate;aOpen=false;sideSet();$("admNote").hidden=!adm;$("vAdmP").hidden=!isMP;if(isMP){pDel=null;if(LIVE&&!selA)selAErr="";drawAP()}$("vAdmB").hidden=!isAB;if(isAB){bsDel=null;bsKOpen=false;drawBS()}
  $("vAdmO").hidden=!isAO;if(isAO){aoCx=null;drawAO();if(LIVE&&admO)loadAdmO();if(LIVE&&admWho)loadAdmD()}$("vAdmD").hidden=!isAD;if(isAD){if(!dvDirty){dvA=clone(areas);dvS=clone(slots);$("dvMsg").textContent=""}drawDV()}
  $("vAdmDr").hidden=!isADr;if(isADr){if(LIVE&&drvLoaded){loadAdmD();if(!admO)loadAdmO()}drawADr()}$("vAdmH").hidden=!isAH;if(isAH)drawAH();$("vAdmS").hidden=!isAS;if(isAS){if(LIVE&&!selA)selAErr="";drawAS()}
  $("vAdmR").hidden=!isAR;if(isAR)drawAR();$("vAdmE").hidden=!isEP;ptView(isEP);$("vAdmN").hidden=!isNM;ntView(isNM)
  document.body.classList.toggle("is-driver",isDr);$("dTop").hidden=!isDr;$("vDrv").hidden=!isDr;if(isDr){dHtml="";drawDrv(h.slice(7))}
  document.body.classList.toggle("is-seller",isSel);$("sTop").hidden=!isSel;$("vSel").hidden=!isSel;if(isSel){selHtml="";drawSel()}
  $("vOrd").hidden=!isO;if(isO){drawOrd();if(LIVE&&mineO)loadMine()}aoBadge();
  document.querySelectorAll("[data-av]").forEach(a=>a.toggleAttribute("aria-current",adm&&h==="admin/"+a.dataset.av));
  if(dlg.open)dlg.close();
  if(locDlg.open)locDlg.close();if(!isC)locNo=false;
  if(h==="offers"){st.offers=true;st.sec="";st.cat="all"}
  if(h.startsWith("kind/")){st.q="";$("q").value=""}
  $("vHome").hidden=isP||isK||isC||isD||isA||isO||adm||isDr||isSel||isL||isSS||isSCo||h==="cakes";if(!$("vHome").hidden){if(LIVE&&Auth.isIn()&&(wBal==null||Date.now()-wAt>6e4))loadWal();drawHWal()}$("vAdm").hidden=!isM;if(isM){if(!dirty){draft=clone(packs);mDel=null;$("mMsg").textContent=""}drawAdm()}$("vAcc").hidden=!isA;if(isA){closeForm();drawAcc()}$("vProducts").hidden=!isP;$("vPack").hidden=!isK;$("vCo").hidden=!isC;$("vDone").hidden=!isD;
  document.body.classList.toggle("on-pack",isK);document.body.classList.toggle("on-co",isC||isD||isA||isO||isL||isSCo);drawFest();
  if(isC){if(!$("cName").value)$("cName").value=prof.name;$("cPhone").value=prof.phone;drawSaved();if(LIVE&&Auth.isIn())loadWal();drawCo()}
  document.querySelectorAll("[data-v]").forEach(a=>a.toggleAttribute("aria-current",a.dataset.v===(isO?"orders":isA||isL?"account":isK||isC||isD||isSCo?"pack":h==="offers"?"offers":isP?"products":"home")));
  $("offerBtn").setAttribute("aria-pressed",st.offers);
  drawChips();drawGrid();if(isK)drawPack();
  scView(h);
};

document.addEventListener("click",e=>{
  if(e.target.closest('[data-v="products"]')){st.sec="";st.cat="all";st.type="";if(location.hash==="#products"){drawChips();drawGrid();scrollTo(0,0)}}
  // a section tile on the home page (Vegetables, Cakes…): all its products
  const sx=e.target.closest("[data-sec]");if(sx){st.sec=sx.dataset.sec;st.cat="all";st.type="";st.offers=false;st.q="";$("q").value="";return}
  const a=e.target.closest("main [data-add],main [data-pk],main [data-pkadd]");
  if(a){if(a.dataset.add)openP(+a.dataset.add);else if(a.dataset.pk)openPk(+a.dataset.pk);else addPk(+a.dataset.pkadd);return}
  const rp=e.target.closest("[data-rmpk]");if(rp){rmPk(+rp.dataset.rmpk);return}
  const g=e.target.closest("[data-go]");if(g){$(g.dataset.go)?.scrollIntoView({behavior:"smooth",block:"start"});return}
  // a size button on a product card: the card shows that size
  const z=e.target.closest("[data-sz]");if(z){const p=byId(+z.dataset.sz);if(p){gsel[gkey(p)]=gsel[fkey(p)]=p.id;drawGrid();$("grid").querySelector(`[data-sz="${p.id}"]`)?.focus()}return}
  // a kind tile (e.g. Rice > Samba): a popup with its brands, then the sizes. A kind with "Own page" on: its page.
  const kd=e.target.closest("main [data-kind]");if(kd){const t=kd.dataset.kind;if(kOwn(st.cat,t)){kFrom=location.hash==="#products";location.hash=kHash(st.cat,t)}else openK(st.cat,t);return}
  if(e.target.closest("#kBack")){if(kFrom)history.back();else location.replace("#products");return}
  const t=e.target.closest("[data-inc],[data-dec],[data-rm],[data-cat]");if(!t)return;
  if(t.dataset.inc||t.dataset.dec){
    // keep the keyboard focus on the same product after the card is drawn again
    const id=t.dataset.inc||t.dataset.dec,was=cart[id]||0,box=t.closest("[id]")?.id;
    setQ(id,was+(t.dataset.inc?1:-1));
    if(!was&&cart[id])toast("Added 1 × "+fullN(byId(id)));
    const sel=t.dataset.inc&&cart[id]?`[data-inc="${id}"]`:cart[id]?`[data-dec="${id}"]`:`[data-inc="${id}"]`;
    (box&&document.querySelector(`#${box} ${sel}`)||document.querySelector(`#${box} [data-inc="${id}"]`)||document.querySelector(`main [data-inc="${id}"]`))?.focus();
    return}
  else if(t.dataset.rm)setQ(t.dataset.rm,0);
  else{st.cat=t.dataset.cat;st.type="";if(t.classList.contains("chip")){if(kRead(location.hash))location.hash="products";else{drawChips();drawGrid()}}else st.sec=""}
});
document.addEventListener("change",e=>{const i=e.target.closest("[data-qty]");if(i)setQ(i.dataset.qty,+i.value)});
$("orderBtn").addEventListener("click",()=>{const T=totals();if(T.t>=minO()&&!T.o)location.hash="checkout"});
$("pbBtn").addEventListener("click",()=>$("orderBtn").click());
$("coForm").addEventListener("change",e=>{
  if(e.target.name==="sa"){const was=coSel;coSel=e.target.value==="new"?"new":+e.target.value;if(coSel==="new"&&was!=="new"){$("cAddr").value="";$("cArea").value="";$("cNote").value="";setPin(null,true)}locNo=false;applySel();if(coSel==="new")$("cAddr").focus()}
  if(e.target.closest(".f.bad")&&!validate())$("coMsg").textContent="";drawCo()});
$("coForm").addEventListener("submit",e=>{
  e.preventDefault();
  const bad=validate();
  if(bad){$("coMsg").textContent="Please fix the fields marked in red.";$("coMsg").classList.remove("ok");bad.focus();return}
  const{t,n,o:oo}=totals();if(oo){location.hash="pack";return}
  const sr=document.querySelector("[name=slot]:checked");if(!sr){$("coMsg").textContent="Please choose a delivery time.";$("coMsg").classList.remove("ok");$("slots").scrollIntoView({behavior:"smooth",block:"center"});return}
  if(askLoc())return;   // no location yet: ask once, then the popup sends the order (js/map.js)
  const d=fee();const day=DAYS.find(x=>x.v===document.querySelector("[name=day]:checked").value);const sl=slots[sr.value];const ar=areas[$("cArea").value];
  const card=document.querySelector("[name=pay]:checked").value==="card";
  const sel=addrs.find(a=>a.id===coSel);
  const pin=coPin?{...coPin}:null;   // the location is optional
  const saveAddr=()=>{
    if(sel&&pin&&(!sel.pin||sel.pin.lat!==pin.lat||sel.pin.lng!==pin.lng)){sel.pin=pin;store(aKey(),addrs)}   // keep the location with the saved address
    if(!sel&&$("cSave").checked&&addrs.length<MAXA){const id=Date.now();addrs.push({id,lbl:addrs.some(a=>a.lbl==="Home")?"Other":"Home",addr:$("cAddr").value.trim(),area:+$("cArea").value,pin,note:$("cNote").value.trim(),def:!addrs.length});store(aKey(),addrs);coSel=id}};
  if(LIVE){coSend(day,sl,ar,pin,n,saveAddr);return}
  saveAddr();
  const o={no:"SN"+String(Date.now()).slice(-6),date:Date.now(),name:$("cName").value.trim(),phone:$("cPhone").value.trim(),
    items:Object.entries(cart).map(([id,q])=>{const p=byId(id);return p?[p.id,fullN(p),p.size,q,p.price,p.old>p.price?p.old:0]:null}).filter(Boolean),
    sub:t,fee:d,total:t+d,areaFee:ar.fee,freeOver:+site.freeOver||0,area:ar.name,addr:$("cAddr").value.trim(),pin,note:$("cNote").value.trim(),day:day.v,slot:sl.name+" "+sl.time,
    pay:card?"Card (PayHere)":"Cash on delivery",packs:pkNames(),status:0,hist:[[0,Date.now()]]};
  o.disc=o.items.reduce((s,x)=>s+(x[5]?x[3]*(x[5]-x[4]):0),0);   // what the offers saved
  o.ic={};o.items.forEach(([id])=>{if(+pcost[id]>0)o.ic[id]=+pcost[id]});
  o.stk=o.items.filter(([id])=>stkOf(id)!==null).map(([id,,,q])=>{pstk[id]=Math.max(0,stkOf(id)-q);return[id,q]});
  if(o.stk.length){svj("pstk",pstk);drawGrid();drawHP()}
  orders.unshift(o);saveO();lastOrder=o;
  $("dLead").textContent="We sent your order details to "+o.phone+" on WhatsApp (demo). You can follow your order in My orders.";
  coDone(o,n);
});
// the order is placed: show the "thank you" page and empty the pack
const coDone=(o,n)=>{
  if(!addrs.some(x=>x.id===coSel))setPin(null);   // address not saved: the next order may go somewhere else, so ask for the location again
  $("dInfo").innerHTML=[["Order number",esc(o.no)],["Items",n+""],["Delivery",fmtDay(o.day)+", "+esc(o.slot)],["Address",esc(o.addr)+", "+esc(o.area)],["Payment",esc(o.pay)],...(o.wuse>0?[["Paid from wallet","− "+rsC(o.wuse)]]:[]),["Total",rs(o.total)]].map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join("");
  // what the customer got from this order: lower prices now, wallet money after delivery
  const sv=o.disc>0?o.disc*100:0,wl=o.wal>0?o.wal:0;$("dGain").hidden=!(sv||wl);
  $("dGain").innerHTML=`<b>Your benefit from this order</b>`+(sv?`<div class="save"><span>You saved on prices</span><span>${rsC(sv)}</span></div>`:"")+
    (wl?`<div class="save"><span>Back to your wallet after delivery</span><span>${rsC(wl)}</span></div>`:"")+
    (sv&&wl?`<div class="tot"><span>Total benefit</span><span>${rsC(sv+wl)}</span></div>`:"");
  $("coMsg").textContent="";cart={};cartPk=[];drawCart();location.hash="done";
};
// the real shop: the server checks the prices and saves the order
let coBusy=false;
const coSend=async(day,sl,ar,pin,n,saveAddr)=>{
  if(coBusy)return;coBusy=true;
  const bill=totals().t+(fee()||0),wuse=coWal(bill);   // wallet cents to use
  const b=$("placeBtn"),was=b.textContent,m=$("coMsg");b.disabled=true;b.textContent="Sending your order…";m.textContent="";m.classList.remove("ok");
  const j=await sapi("/order",{items:Object.entries(cart).map(([id,q])=>[+id,q]),name:$("cName").value.trim(),addr:$("cAddr").value.trim(),note:$("cNote").value.trim(),
    area:ar.name,...(pin?{lat:pin.lat,lng:pin.lng}:{}),day:day.v,slot:sl.name+" "+sl.time,pay:"Cash on delivery",packs:cartPk.map(k=>({id:k.id,items:k.items})),
    wuse,total:bill-wuse/100});   // the total the customer saw: the server says if a price or the wallet changed meanwhile
  coBusy=false;b.disabled=false;b.textContent=was;
  if(j.ok){
    saveAddr();lastOrder=j.order;if(mineO)mineO.unshift(j.order);
    if(wuse&&wBal!=null)wBal=Math.max(0,wBal-wuse);$("coW").checked=false;
    $("dLead").textContent="We got your order. You can follow it in My orders.";
    coDone(j.order,n);return;
  }
  if(j.restart){await Auth.out();lgNext="checkout";toast("Please log in again.");location.hash="login";return}
  m.textContent=j.err;
  if(j.field==="wallet")loadWal();
  const fe={name:"cName",addr:"cAddr",note:"cNote",area:"cArea",pin:"coLoc"}[j.field];
  if(fe){$(fe).closest(".f,.pinbox")?.classList.add("bad");$(fe).focus()}
  if(j.field==="pin"||j.field==="area")pinMsg(j.err,"bad");
  if(j.field==="slot")$("slots").scrollIntoView({behavior:"smooth",block:"center"});
  if(j.reload)liveLoad().then(()=>{drawCart();if($("vCo").hidden)return;const T=totals();if(T.t<minO()||T.o)location.hash="pack";else drawCo()});
};
$("offerBtn").addEventListener("click",()=>{st.offers=!st.offers;$("offerBtn").setAttribute("aria-pressed",st.offers);drawGrid()});
$("sort").addEventListener("change",e=>{st.sort=e.target.value;drawGrid()});
$("q").addEventListener("input",e=>{st.q=e.target.value.trim().toLowerCase();if(st.q&&location.hash!=="#products"){st.sec="";st.cat="all";location.hash="products"}else drawGrid()});

const dr=$("dr"),mb=$("menuBtn");
const setOpen=o=>{dr.classList.toggle("open",o);mb.setAttribute("aria-expanded",o)};
mb.addEventListener("click",()=>setOpen(true));
$("closeBtn").addEventListener("click",()=>setOpen(false));
$("scrim").addEventListener("click",()=>setOpen(false));
dr.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>setOpen(false)));
document.addEventListener("keydown",e=>{if(e.key==="Escape")setOpen(false)});
// admin menu on the left. Big screen: open, and ☰ hides or shows it (this browser remembers). Phone: ☰ slides it in over the page.
const aSide=$("aSide"),aMenu=$("aMenu"),aWide=matchMedia("(min-width:900px)");
let aOff=false,aOpen=false;try{aOff=localStorage.getItem("kd_aside")==="0"}catch(e){}
const sideSet=()=>{const on=!aSide.hidden&&(aWide.matches?!aOff:aOpen);
  document.body.classList.toggle("side-on",on);aMenu.setAttribute("aria-expanded",on);$("aScrim").hidden=!on||aWide.matches};
const sideClose=back=>{if(aWide.matches||!aOpen)return;aOpen=false;sideSet();if(back)aMenu.focus()};
aMenu.addEventListener("click",()=>{
  if(aWide.matches){aOff=!aOff;try{localStorage.setItem("kd_aside",aOff?"0":"1")}catch(e){}sideSet();return}
  aOpen=!aOpen;sideSet();if(aOpen)(aSide.querySelector("a[aria-current]")||aSide.querySelector("a")).focus()});
$("aClose").addEventListener("click",()=>sideClose(true));
$("aScrim").addEventListener("click",()=>sideClose(false));
aSide.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>sideClose(false)));
document.addEventListener("keydown",e=>{if(e.key==="Escape")sideClose(true)});
aWide.addEventListener("change",()=>{aOpen=false;sideSet()});
// the wallet on the home page opens My wallet on the account page
let toWal=false;
$("hWal").addEventListener("click",()=>{toWal=true});
window.addEventListener("hashchange",e=>{if(location.hash!=="#offers")st.offers=false;view();
  if(toWal&&location.hash==="#account"&&!$("wBox").hidden)$("wBox").scrollIntoView({block:"start"});else scrollTo(0,0);toWal=false;
  // back from the page of a kind: show its tile again, not the top of the list
  const k=location.hash==="#products"&&!st.q?kRead(new URL(e.oldURL).hash):null,b=k&&k.c===st.cat&&$("grid").querySelector(`[data-kind="${CSS.escape(k.t)}"]`);
  if(b){b.scrollIntoView({block:"center"});b.focus({preventScroll:true})}});

// light / dark mode (saved in this browser)
const thBtns=[$("themeBtn"),$("themeBtn2")];
const isDark=()=>document.documentElement.dataset.theme?document.documentElement.dataset.theme==="dark":matchMedia("(prefers-color-scheme: dark)").matches;
const drawTh=()=>thBtns.forEach(b=>b.setAttribute("aria-pressed",isDark()));
thBtns.forEach(b=>b.addEventListener("click",()=>{const th=isDark()?"light":"dark";document.documentElement.dataset.theme=th;try{localStorage.setItem("theme",th)}catch(e){}drawTh()}));

// phone: the top bar hides when you scroll down and comes back when you scroll up
const hdr=document.querySelector("header.top");let lastY=scrollY;
const setHH=()=>document.documentElement.style.setProperty("--hh",hdr.offsetHeight+"px");
new ResizeObserver(setHH).observe(hdr);
addEventListener("scroll",()=>{
  const y=scrollY;if(Math.abs(y-lastY)<8)return;
  document.body.classList.toggle("sdown",y>lastY&&y>140&&!hdr.contains(document.activeElement));lastY=y;
},{passive:true});
hdr.addEventListener("focusin",()=>document.body.classList.remove("sdown"));

// the driver app on the phone's home screen opens the driver panel
if((matchMedia("(display-mode: standalone)").matches||navigator.standalone)&&load("drvApp",0)&&/^#?(home)?$/.test(location.hash))location.replace("#driver");
liveStart();lgApply();drawHP();drawSite();drawTh();view();drawCart();
