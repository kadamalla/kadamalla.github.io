/* 11/11  js/app.js
   Page switching (#home, #pack, #admin/orders ...), menu, and start-up.
   This file must be loaded last.
   All js files share the same names, so keep the order in index.html. */

const view=()=>{
  const h=location.hash.slice(1)||"home";
  const T=totals();if(h==="checkout"&&(T.t<MIN||T.o)){location.replace("#pack");return}
  if(h==="done"&&!lastOrder){location.replace("#home");return}
  if(h==="admin"){location.replace("#admin/orders");return}
  // login needed for checkout, my orders and my profile (browsing and the pack are open)
  if((h==="checkout"||h==="orders"||h==="account")&&!Auth.isIn()){lgNext=h;location.replace("#login");return}
  if(h==="login"&&Auth.isIn()){location.replace("#"+(lgNext||"account"));return}
  const isL=h==="login";$("vLog").hidden=!isL;if(isL)drawLogin();
  const isP=h==="products"||h==="offers", isK=h==="pack", isC=h==="checkout", isD=h==="done", isA=h==="account", isM=h==="admin/packs", isMP=h==="admin/products", isO=h==="orders", isAO=h==="admin/orders", isAD=h==="admin/delivery", isADr=h==="admin/drivers", isDr=h==="driver"||h.startsWith("driver/"), isAH=h==="admin/home", adm=isM||isMP||isAO||isAD||isADr||isAH;
  document.body.classList.toggle("is-admin",adm);$("aTop").hidden=!adm;$("admNote").hidden=!adm;$("vAdmP").hidden=!isMP;if(isMP){pDel=null;drawAP()}
  $("vAdmO").hidden=!isAO;if(isAO)drawAO();$("vAdmD").hidden=!isAD;if(isAD){if(!dvDirty){dvA=clone(areas);dvS=clone(slots);$("dvMsg").textContent=""}drawDV()}
  $("vAdmDr").hidden=!isADr;if(isADr)drawADr();$("vAdmH").hidden=!isAH;if(isAH)drawAH();
  document.body.classList.toggle("is-driver",isDr);$("dTop").hidden=!isDr;$("vDrv").hidden=!isDr;if(isDr){dHtml="";drawDrv(h.slice(7))}
  $("vOrd").hidden=!isO;if(isO)drawOrd();aoBadge();
  document.querySelectorAll("[data-av]").forEach(a=>a.toggleAttribute("aria-current",adm&&h==="admin/"+a.dataset.av));
  if(dlg.open)dlg.close();
  if(h==="offers"){st.offers=true;st.cat="all"}
  $("vHome").hidden=isP||isK||isC||isD||isA||isO||adm||isDr||isL;$("vAdm").hidden=!isM;if(isM){if(!dirty){draft=clone(packs);mDel=null;$("mMsg").textContent=""}drawAdm()}$("vAcc").hidden=!isA;if(isA){closeForm();drawAcc()}$("vProducts").hidden=!isP;$("vPack").hidden=!isK;$("vCo").hidden=!isC;$("vDone").hidden=!isD;
  document.body.classList.toggle("on-pack",isK);document.body.classList.toggle("on-co",isC||isD||isA||isO||isL);
  if(isC){if(!$("cName").value)$("cName").value=prof.name;$("cPhone").value=prof.phone;drawSaved();drawCo()}
  document.querySelectorAll("[data-v]").forEach(a=>a.toggleAttribute("aria-current",a.dataset.v===(isO?"orders":isA||isL?"account":isK||isC||isD?"pack":h==="offers"?"offers":isP?"products":"home")));
  $("offerBtn").setAttribute("aria-pressed",st.offers);
  drawChips();drawGrid();if(isK)drawPack();
};

document.addEventListener("click",e=>{
  if(e.target.closest('[data-v="products"]'))st.cat="all";
  const a=e.target.closest("main [data-add],main [data-pk],main [data-pkadd]");
  if(a){if(a.dataset.add)openP(+a.dataset.add);else if(a.dataset.pk)openPk(+a.dataset.pk);else addPk(+a.dataset.pkadd);return}
  const g=e.target.closest("[data-go]");if(g){$(g.dataset.go)?.scrollIntoView({behavior:"smooth",block:"start"});return}
  const t=e.target.closest("[data-inc],[data-dec],[data-rm],[data-cat]");if(!t)return;
  if(t.dataset.inc||t.dataset.dec){
    // keep the keyboard focus on the same product after the card is drawn again
    const id=t.dataset.inc||t.dataset.dec,was=cart[id]||0,box=t.closest("[id]")?.id;
    setQ(id,was+(t.dataset.inc?1:-1));
    if(!was&&cart[id])toast("Added 1 × "+byId(id).name);
    const sel=t.dataset.inc&&cart[id]?`[data-inc="${id}"]`:cart[id]?`[data-dec="${id}"]`:`[data-inc="${id}"]`;
    (box&&document.querySelector(`#${box} ${sel}`)||document.querySelector(`#${box} [data-inc="${id}"]`)||document.querySelector(`main [data-inc="${id}"]`))?.focus();
    return}
  else if(t.dataset.rm)setQ(t.dataset.rm,0);
  else{st.cat=t.dataset.cat;if(t.classList.contains("chip")){drawChips();drawGrid()}}
});
document.addEventListener("change",e=>{const i=e.target.closest("[data-qty]");if(i)setQ(i.dataset.qty,+i.value)});
$("orderBtn").addEventListener("click",()=>{const T=totals();if(T.t>=MIN&&!T.o)location.hash="checkout"});
$("pbBtn").addEventListener("click",()=>$("orderBtn").click());
$("coForm").addEventListener("change",e=>{
  if(e.target.name==="sa"){const was=coSel;coSel=e.target.value==="new"?"new":+e.target.value;if(coSel==="new"&&was!=="new"){$("cAddr").value="";$("cArea").value="";$("cNote").value=""}applySel();if(coSel==="new")$("cAddr").focus()}
  if(e.target.closest(".f.bad")&&!validate())$("coMsg").textContent="";drawCo()});
$("coForm").addEventListener("submit",e=>{
  e.preventDefault();
  const bad=validate();
  if(bad){$("coMsg").textContent="Please fix the fields marked in red.";$("coMsg").classList.remove("ok");bad.focus();return}
  const{t,n,o:oo}=totals();if(oo){location.hash="pack";return}
  const d=fee();const day=DAYS.find(x=>x.v===document.querySelector("[name=day]:checked").value);const sl=slots[document.querySelector("[name=slot]:checked").value];const ar=areas[$("cArea").value];
  const card=document.querySelector("[name=pay]:checked").value==="card";
  const sel=addrs.find(a=>a.id===coSel);
  if(!sel&&$("cSave").checked&&addrs.length<MAXA){const id=Date.now();addrs.push({id,lbl:addrs.some(a=>a.lbl==="Home")?"Other":"Home",addr:$("cAddr").value.trim(),area:+$("cArea").value,note:$("cNote").value.trim(),def:!addrs.length});store(aKey(),addrs);coSel=id}
  const o={no:"SN"+String(Date.now()).slice(-6),date:Date.now(),name:$("cName").value.trim(),phone:$("cPhone").value.trim(),
    items:Object.entries(cart).map(([id,q])=>{const p=byId(id);return p?[p.id,p.name,p.size,q,p.price]:null}).filter(Boolean),
    sub:t,fee:d,total:t+d,area:ar.name,addr:$("cAddr").value.trim(),note:$("cNote").value.trim(),day:day.v,slot:sl.name+" "+sl.time,
    pay:card?"Card (PayHere)":"Cash on delivery",status:0,hist:[[0,Date.now()]]};
  orders.unshift(o);saveO();lastOrder=o;
  $("dLead").textContent="We sent your order details to "+o.phone+" on WhatsApp (demo). You can follow your order in My orders.";
  $("dInfo").innerHTML=[["Order number",o.no],["Items",n+""],["Delivery",fmtDay(o.day)+", "+esc(o.slot)],["Address",esc(o.addr)+", "+esc(o.area)],["Payment",o.pay],["Total",rs(o.total)]].map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join("");
  $("coMsg").textContent="";cart={};drawCart();location.hash="done";
});
$("offerBtn").addEventListener("click",()=>{st.offers=!st.offers;$("offerBtn").setAttribute("aria-pressed",st.offers);drawGrid()});
$("sort").addEventListener("change",e=>{st.sort=e.target.value;drawGrid()});
$("q").addEventListener("input",e=>{st.q=e.target.value.trim().toLowerCase();if(st.q&&location.hash!=="#products"){st.cat="all";location.hash="products"}else drawGrid()});

const dr=$("dr"),mb=$("menuBtn");
const setOpen=o=>{dr.classList.toggle("open",o);mb.setAttribute("aria-expanded",o)};
mb.addEventListener("click",()=>setOpen(true));
$("closeBtn").addEventListener("click",()=>setOpen(false));
$("scrim").addEventListener("click",()=>setOpen(false));
dr.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>setOpen(false)));
document.addEventListener("keydown",e=>{if(e.key==="Escape")setOpen(false)});
window.addEventListener("hashchange",()=>{if(location.hash!=="#offers")st.offers=false;view();scrollTo(0,0)});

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

lgApply();drawHP();drawSite();drawTh();view();drawCart();
