/* 4/13  js/home.js
   Ready packs, saved orders, WhatsApp message texts, home page packs,
   toast messages and the product / pack popup.
   All js files share the same names, so keep the order in index.html. */

// ready packs (admin can edit, max 3)
const MAXP=6;
const byId=id=>P.find(x=>x.id==id);
const clone=o=>JSON.parse(JSON.stringify(o));
const DEF_PACKS=[
  {id:1,name:"Monthly family pack",desc:"Rice, dhal, sugar, oil and spices for a family of 4.",items:[[10,2],[6,2],[13,2],[18,1],[1,1],[2,1],[16,1]]},
  {id:2,name:"Rice and curry pack",desc:"All you need to cook rice and curry every day.",items:[[11,2],[13,2],[14,1],[18,1],[2,2],[3,1],[1,1]]},
  {id:3,name:"Tea time pack",desc:"Tea, sugar and biscuits for home or office.",items:[[16,2],[17,1],[6,2],[7,1],[20,3],[21,3],[8,1]]}
];
let packs=load("packs",null);if(!Array.isArray(packs))packs=clone(DEF_PACKS);
const pIts=pk=>pk.items.map(([id,q])=>({p:byId(id),q})).filter(x=>x.p);
const pTot=pk=>pIts(pk).reduce((s,{p,q})=>s+p.price*q,0);
const pN=pk=>pIts(pk).reduce((s,{q})=>s+q,0);
// the ready packs in the cart as [[name, how many]] (saved with the order)
const pkNames=()=>{const m=new Map();cartPk.forEach(k=>m.set(k.name,(m.get(k.name)||0)+1));return[...m]};
const pkTxt=o=>Array.isArray(o.packs)&&o.packs.length?o.packs.map(([n,c])=>esc(n)+(c>1?" × "+c:"")).join(", "):"";

// orders (saved in this browser for the demo; on the real site they go to the shop server)
const ST=["Placed","Packing","On the way","Delivered","Cancelled"];   // 4 = cancelled by the shop
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const fmtDay=v=>new Date(v+"T12:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"});
const fmtT=ts=>new Date(ts).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit",hour12:true});
const fmtS=ts=>{const d=new Date(ts);return d.toDateString()===new Date().toDateString()?d.toLocaleTimeString("en-GB",{hour:"numeric",minute:"2-digit",hour12:true}):d.toLocaleDateString("en-GB",{day:"numeric",month:"short"})};
let orders=ldj("orders",null);
if(!Array.isArray(orders)){
  const now=Date.now(),H=36e5;
  const mk=(no,name,phone,addr,ai,ago,its,st,si,pay)=>{
    const items=its.map(([id,q])=>{const p=byId(id);return[p.id,p.name,p.size,q,p.price]}),sub=items.reduce((s,x)=>s+x[3]*x[4],0),a=areas[ai]||areas[0],t0=now-ago*H;
    return{no,date:t0,name,phone,items,sub,fee:a.fee,total:sub+a.fee,area:a.name,addr,note:"",day:ymd(new Date(t0+20*H)),slot:slots[si].name+" "+slots[si].time,pay,status:st,hist:[...Array(st+1)].map((_,i)=>[i,t0+i*4*H])};
  };
  orders=[
    mk("SN104233","Kamala Perera","071 234 5678","45/2, Galle Road",1,1,[[10,1],[13,2],[6,2],[18,1],[2,1],[16,1],[8,1],[20,1]],0,0,"Cash on delivery"),
    mk("SN098417","Nimal Kumara","077 123 4567","No. 24, Temple Road",2,20,[[11,2],[13,2],[14,1],[18,1],[2,2],[3,1],[1,1]],2,1,"Cash on delivery"),
    mk("SN071862","Nimal Kumara","077 123 4567","No. 24, Temple Road",2,192,[[16,2],[17,1],[6,2],[7,1],[20,3],[21,3],[8,1]],3,0,"Card (PayHere)")
  ];
}
const saveO=()=>{orders=orders.slice(0,50);svj("orders",orders)};
// WhatsApp message for each step (demo: shown on the page, not really sent)
const WA=o=>{const fn=(o.name||"").split(" ")[0];return[
  `Hi ${fn}, thank you for your order ${o.no}! Total ${rs(o.total)}. We will deliver on ${fmtDay(o.day)}, ${o.slot}.`,
  `Your order ${o.no} is being packed now.`,
  `Your order ${o.no} is on the way to you${(d=>d&&o.sent?" with "+d.name+" ("+d.phone+")":"")(typeof drvBy==="function"&&drvBy(o.drv))}.${o.pay==="Cash on delivery"?" Please keep "+rs(o.total)+" ready.":""}`,
  `Your order ${o.no} was delivered. Thank you for shopping with Kadamalla!`,
  `Sorry, your order ${o.no} was cancelled. Please contact us if you have any questions.`]};
// a cancelled order shows the steps it reached before it was cancelled (no current step)
const steps=o=>{const c=o.status===4?-1:o.status,top=o.status===4?Math.max(-1,...o.hist.filter(([s])=>s<4).map(([s])=>s)):o.status;
  return`<ol class="steps" aria-label="Order status">${ST.slice(0,4).map((x,i)=>{const h=o.hist.find(([s])=>s===i);return`<li class="${i<=top?"dn":""}${i===c?" cur":""}"${i===c?' aria-current="step"':""}><i aria-hidden="true"></i><span>${x}</span><small>${h?fmtS(h[1]):""}</small></li>`}).join("")}</ol>`};
const solid=c=>`background:color-mix(in srgb,${c} 16%,var(--bg))`;
const drawHP=()=>{
  $("hpSec").hidden=!packs.length;
  $("hp").innerHTML=packs.map((pk,i)=>{
    const its=pIts(pk),names=its.slice(0,3).map(x=>x.p.name).join(", ")+(its.length>3?` +${its.length-3} more`:"");
    return`<article class="hpk">${pk.img?`<div class="hpic ph"><img src="${pk.img}" alt=""></div>`:`<div class="hpic">${its.slice(0,3).map(({p})=>`<i style="${solid(CATS[p.cat][1])}">${ppic(p)}</i>`).join("")}</div>`}
      <h3>${esc(pk.name)}</h3>${pk.desc?`<p>${esc(pk.desc)}</p>`:""}<small>${its.length} products · ${pN(pk)} items<br>${esc(names)}</small>${its.some(x=>isOut(x.p.id))?`<span class="oosT">${its.filter(x=>isOut(x.p.id)).length} out of stock (not added)</span>`:""}
      <div class="hpb"><b>${rs(pTot(pk))}</b><button type="button" class="lnk" data-pk="${i}">See items</button></div>
      <button type="button" class="add" data-pkadd="${i}">+ Add pack</button></article>`}).join("");
};

// toast
let tT;const toast=m=>{const t=$("toast");t.textContent=m;t.classList.add("on");clearTimeout(tT);tT=setTimeout(()=>t.classList.remove("on"),2600)};

// popup: product details / ready pack items
const dlg=$("dlg");let dq={id:0,q:1};
const updDq=(sv=true)=>{
  const p=byId(dq.id),mx=Math.max(1,maxQ(p.id)-(cart[p.id]||0));
  dq.q=Math.max(1,Math.min(mx,(dq.q|0)||1));if(sv)$("dqI").value=dq.q;
  const add=dq.q*p.price,after=totals().t+add,left=Math.max(0,minO()-after);
  $("dqA").textContent=dq.q+" × "+rs(p.price)+" = "+rs(add);
  $("dqT").textContent=rs(after);
  const m=$("dqM");m.classList.toggle("ok",!left);
  m.textContent=left?"After this, add "+rs(left)+" more to place your order.":"Your pack will be ready to order.";
  const out=isOut(p.id);$("dqGo").textContent=out?"Out of stock":"Add to pack · "+rs(add);$("dqGo").disabled=out;
  if(out){m.classList.remove("ok");m.textContent="Sorry, this item is out of stock right now."}
};
// kind popup (Rice > Keeri samba): one card. Brand buttons on top, then flavour (when a brand has 2 or more), then size, then how many.
// Starts on the first brand that is in stock. k: opened from a kind ({c,t})
let dk=null;
const brLab=p=>p.brand||(p.type&&p.name.toLowerCase()===p.type.toLowerCase()?(p.loose?"Loose":"No brand"):p.name);   // no brand: named after its kind
const openK=(c,t)=>{const B=brandsOf(c,t);if(B.length)openP((B.find(g=>!isOut(g.d.id))||B[0]).d.id,{c,t})};
const openP=(id,k)=>{
  const p=byId(id);if(!p)return;const c=CATS[p.cat][1],have=cart[p.id]||0;dq={id:p.id,q:1};dk=k||null;
  const G=sizesOf(p),B=dk?brandsOf(dk.c,dk.t):[],bk=gkey(p),fk=(p.flav||"").toLowerCase(),sameF=x=>(x.flav||"").toLowerCase()===fk;
  // the flavours of this brand (Chicken, Devilled chicken…): no flavour = "Regular". Out of stock ones last.
  const F=new Map();((B.find(g=>g.k===bk)||{}).L||P.filter(x=>gkey(x)===bk)).forEach(x=>{const f=(x.flav||"").toLowerCase();F.has(f)?F.get(f).push(x):F.set(f,[x])});
  const FL=[...F].map(([f,L])=>({f,L,o:L.every(x=>isOut(x.id))?1:0})).sort((a,b)=>a.o-b.o||(a.f?1:0)-(b.f?1:0)||a.f.localeCompare(b.f));
  // a flavour button opens the same size in that flavour when it has it, else the size chosen before, else one in stock
  const flTo=L=>L.find(x=>x.size===p.size&&!isOut(x.id))||L.find(x=>x.id===gsel[fkey(x)]&&!isOut(x.id))||L.find(x=>!isOut(x.id))||L[0];
  // a brand button opens the same size (and flavour) of that brand when it has it, else its own best size
  const brTo=g=>g.L.find(x=>x.size===p.size&&sameF(x)&&!isOut(x.id))||g.L.find(x=>x.size===p.size&&!isOut(x.id))||g.L.find(x=>x.id===gsel[g.k]&&!isOut(x.id))||g.d;
  const zm=ppic(p).startsWith("<img");
  $("dlgB").innerHTML=`<div class="dh"><div class="pic${zm?" zm":""}" style="${tint(c)}"${zm?` role="button" tabindex="0" data-zoom aria-label="See full photo"`:""}>${ppic(p)}${ltagH(p)}${nbTag(p)}${zm?`<span class="zmi" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg></span>`:""}</div>
    <div><span class="dcat">${p.type?esc(p.type):CATS[p.cat][0]}</span><h2 id="dlgT">${esc(fullN(p))}</h2>
    <span class="price">${wasHTML(p,1)}${rs(p.price)}<small> each</small></span>${walTag(p,1)}</div></div>
    ${B.length?`<div class="dopt" role="group" aria-label="Brand"><p class="opth">Brand <b>${esc(brLab(p))}</b></p><div class="ochips">${B.map(g=>`<button type="button" class="och${g.L.every(x=>isOut(x.id))?" oos":""}" data-dbr="${brTo(g).id}" aria-pressed="${g.k===bk}">${esc(brLab(g.d))}</button>`).join("")}</div></div>`:""}
    ${FL.length>1?`<div class="dopt" role="group" aria-label="Flavour"><p class="opth">Flavour <b>${p.flav?esc(p.flav):"Regular"}</b></p><div class="ochips">${FL.map(({f,L,o})=>`<button type="button" class="och${o?" oos":""}" data-dfl="${flTo(L).id}" aria-pressed="${f===fk}">${L[0].flav?esc(L[0].flav):"Regular"}</button>`).join("")}</div></div>`:""}
    ${p.size||G.length>1?`<div class="dopt" role="group" aria-label="Size"><p class="opth">Size <b class="dsz">${esc(p.size)}</b></p><div class="ochips">${G.map(x=>`<button type="button" class="och${isOut(x.id)?" oos":""}" data-dsz="${x.id}" aria-pressed="${x.id===p.id}">${esc(x.size)}${G.length>1?`<small>${rs(x.price)}</small>`:""}</button>`).join("")}</div></div>`:""}
    <p class="ddesc">${DESC[p.id]||esc(p.desc||"")}</p>
    ${have?`<p class="dhave">You already have <b>${have}</b> in your pack.</p>`:""}
    <div class="dq"><span id="dqL">How many to add?</span><div class="qty"><button type="button" data-dq="-1" aria-label="One less">−</button><input type="number" id="dqI" inputmode="numeric" min="1" max="${Math.max(1,maxQ(p.id)-have)}" value="1" aria-labelledby="dqL"><button type="button" data-dq="1" aria-label="One more">+</button></div></div>
    <div class="dsum"><div><span>You are adding</span><b id="dqA"></b></div><div><span>Pack total after this</span><b id="dqT"></b></div></div>
    <p class="msg" id="dqM" style="margin:0"></p>
    <button class="order" type="button" id="dqGo"></button>`;
  updDq();if(!dlg.open)dlg.showModal();(isOut(p.id)?dlg.querySelector("[data-close]"):$("dqGo")).focus();
};
// add a ready pack: its items are locked in the cart (the customer can add more, but not less).
// qm: the amounts from the popup (never less than the pack's own amounts)
const addPk=(i,qm)=>{
  const pk=packs[i];if(!pk)return;
  const all=pIts(pk),its=all.filter(({p})=>!isOut(p.id)).map(({p,q})=>({p,q,x:Math.max(q,qm?(qm[p.id]|0):q)})),sk=all.length-its.length;
  if(!its.length){toast("Sorry, the items in this pack are out of stock.");return}
  if(cartPk.length>=10){toast("You can add up to 10 ready packs in one order.");return}
  const big=its.find(({p,x})=>(cart[p.id]||0)+x>maxQ(p.id));if(big){const m=maxQ(big.p.id);toast(m<MAXQ?"Sorry, only "+m+" left of "+big.p.name+".":"Sorry, that would be more than "+MAXQ+" × "+big.p.name+".");return}
  its.forEach(({p,x})=>{cart[p.id]=(cart[p.id]||0)+x});
  cartPk.push({id:pk.id,name:pk.name,items:its.map(({p,q})=>[p.id,q])});
  redraw();toast("Added "+pk.name+" · "+rs(its.reduce((s,{p,x})=>s+p.price*x,0))+(sk?" ("+sk+" out of stock, not added)":""));
};
// pack popup: what is inside, and change the amounts before adding (the saved pack does not change)
let pkq=null;
const openPk=i=>{
  const pk=packs[i];if(!pk)return;const its=pIts(pk);dq={id:0,q:1};
  pkq={i,q:{},d:{}};its.forEach(({p,q})=>{pkq.d[p.id]=pkq.q[p.id]=isOut(p.id)?0:q});
  $("dlgB").innerHTML=`${pk.img?`<img class="dpk" src="${pk.img}" alt="">`:""}<div class="dtop"><span class="dcat">Ready pack</span><h2 id="dlgT">${esc(pk.name)}</h2></div>
    ${pk.desc?`<p class="ddesc">${esc(pk.desc)}</p>`:""}
    <div class="pksum" id="pkSum" aria-live="polite"></div>
    <div class="pkhd"><h3>Items in this pack</h3><button type="button" class="lnk" id="pkReset" hidden>Reset amounts</button></div>
    <p class="pkhint">This is a ready pack: use + to add more of any item. You can't take items out of the pack.</p>
    <ul class="pklist">${its.map(({p,q})=>{const out=isOut(p.id),n=esc(p.name);return`<li class="pkr${out?" out":""}" data-pkr="${p.id}">
      <i class="pkpic" style="${tint(CATS[p.cat][1])}">${ppic(p)}</i>
      <div class="pkn"><b>${n}</b><small>${esc(p.size)} · ${rs(p.price)} each</small>${out?'<small class="oos">Out of stock · not added</small>':`<small class="pkl" data-pkl="${p.id}"></small>`}</div>
      ${out?"":`<div class="qty sm"><button type="button" data-pq="-1" data-id="${p.id}" aria-label="One less ${n}">−</button><input type="number" inputmode="numeric" min="${q}" max="${maxQ(p.id)}" value="${q}" data-pqi="${p.id}" aria-label="How many ${n}"><button type="button" data-pq="1" data-id="${p.id}" aria-label="One more ${n}">+</button></div>`}</li>`}).join("")}</ul>
    <div class="pkft"><div class="dsum"><div><span>This pack</span><b id="pkT"></b></div><div><span>Your pack total after this</span><b id="pkA"></b></div></div>
    <button class="order" type="button" id="pkGo"></button></div>`;
  updPk();dlg.showModal();$("pkGo").focus();
};
const updPk=()=>{
  const pk=pkq&&packs[pkq.i];if(!pk)return;const all=pIts(pk);let n=0,c=0,t=0;const nm=[];
  all.forEach(({p})=>{if(isOut(p.id))return;const q=pkq.q[p.id]||0;
    dlg.querySelector(`[data-pkr="${p.id}"]`)?.classList.toggle("zero",!q);
    const m=dlg.querySelector(`[data-pq="-1"][data-id="${p.id}"]`);if(m)m.disabled=q<=(pkq.d[p.id]||0);
    const l=dlg.querySelector(`[data-pkl="${p.id}"]`);if(l)l.textContent=q?q+" × "+rs(p.price)+" = "+rs(q*p.price):"Not added";
    if(q){n+=q;c++;t+=q*p.price;nm.push(q+" × "+p.name)}});
  const out=all.filter(x=>isOut(x.p.id)).length;
  $("pkSum").innerHTML=`<b>In this pack</b><span class="pkc">${c} products · ${n} items · ${rs(t)}</span><span class="pknm">${nm.length?esc(nm.join(", ")):"No items. Use + to add some."}</span>${out?`<span class="oos">${out} out of stock (not added)</span>`:""}`;
  $("pkT").textContent=rs(t);$("pkA").textContent=rs(totals().t+t);
  const g=$("pkGo");g.disabled=!t;g.textContent=t?"Add pack · "+rs(t):"Add at least one item";
  $("pkReset").hidden=Object.keys(pkq.d).every(k=>pkq.d[k]===(pkq.q[k]||0));
};
const setPq=(id,v)=>{pkq.q[id]=Math.max(pkq.d[id]||0,Math.min(maxQ(id),v|0));const x=dlg.querySelector(`[data-pqi="${id}"]`);if(x&&document.activeElement!==x)x.value=pkq.q[id];updPk()};
// full photo: tap the popup photo to open, tap anywhere (or Esc / back) to go back to the popup
const zoomOpen=()=>{const im=dlg.querySelector("[data-zoom] img");if(!im)return;const z=$("dZoom");z.querySelector("img").src=im.src;z.hidden=false;z.querySelector("button").focus()};
const zoomShut=()=>{const z=$("dZoom");if(z.hidden)return false;z.hidden=true;dlg.querySelector("[data-zoom]")?.focus();return true};
dlg.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.closest("[data-zoom]")){e.preventDefault();zoomOpen()}});
dlg.addEventListener("cancel",e=>{if(zoomShut())e.preventDefault()});
dlg.addEventListener("click",e=>{
  if(e.target.closest("#dZoom")){zoomShut();return}
  if(e.target.closest("[data-zoom]")){zoomOpen();return}
  if(e.target===dlg||e.target.closest("[data-close]")){dlg.close();return}
  // another size of this product: show that size in the popup
  const zs=e.target.closest("[data-dsz]");if(zs){const id=+zs.dataset.dsz;if(dk){const p=byId(id);if(p)gsel[gkey(p)]=gsel[fkey(p)]=id}openP(id,dk);dlg.querySelector(`[data-dsz="${id}"]`)?.focus();return}
  // another flavour of this brand
  const fl=e.target.closest("[data-dfl]");if(fl){const id=+fl.dataset.dfl;if(dk){const p=byId(id);if(p)gsel[gkey(p)]=id}openP(id,dk);dlg.querySelector("[data-dfl][aria-pressed=true]")?.focus();return}
  // kind popup: another brand
  const br=e.target.closest("[data-dbr]");if(br){openP(+br.dataset.dbr,dk);dlg.querySelector("[data-dbr][aria-pressed=true]")?.focus();return}
  const b=e.target.closest("[data-dq]");if(b){dq.q+=+b.dataset.dq;updDq();return}
  if(e.target.closest("#dqGo")){if(isOut(dq.id))return;
    const p=byId(dq.id),q=dq.q;if((cart[p.id]||0)+q>maxQ(p.id)){toast("Sorry, only "+maxQ(p.id)+" left of "+p.name+".");return}setQ(p.id,(cart[p.id]||0)+q);dlg.close();
    toast("Added "+q+" × "+fullN(p)+" · "+rs(q*p.price));
    (document.querySelector(`main [data-inc="${p.id}"]`)||dk&&document.querySelector(`main [data-kind="${CSS.escape(dk.t)}"]`))?.focus();return}
  const pq=e.target.closest("[data-pq]");if(pq&&pkq){setPq(+pq.dataset.id,(pkq.q[pq.dataset.id]||0)+ +pq.dataset.pq);return}
  if(e.target.closest("#pkReset")&&pkq){Object.assign(pkq.q,pkq.d);dlg.querySelectorAll("[data-pqi]").forEach(x=>x.value=pkq.q[x.dataset.pqi]);updPk();return}
  if(e.target.closest("#pkGo")&&pkq){const i=pkq.i,q={...pkq.q};dlg.close();addPk(i,q)}
});
dlg.addEventListener("input",e=>{if(e.target.id==="dqI"){const v=parseInt(e.target.value);if(v>0){dq.q=v;updDq(false)}}
  const pi=e.target.dataset.pqi;if(pi&&pkq){const v=parseInt(e.target.value);if(v>=(pkq.d[pi]||0))setPq(+pi,v)}});
dlg.addEventListener("change",e=>{if(e.target.id==="dqI"){dq.q=parseInt(e.target.value)||1;updDq()}
  const pi=e.target.dataset.pqi;if(pi&&pkq){setPq(+pi,parseInt(e.target.value)||0);e.target.value=pkq.q[pi]}});
dlg.addEventListener("close",()=>{pkq=null;dk=null;$("dZoom").hidden=true});

// shop home page: big green box (hero) and offer banners (admin can edit them on #admin/home)
const ICO={box:'<path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/>',
  truck:'<path d="M3 6h11v10H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  tag:'<path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8.5" r="1.5"/>'};
const svgI=k=>`<i aria-hidden="true"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${ICO[k]}</svg></i>`;
// the shop ad under the big green box: the admin turns it on or off and can set its first and last day (#admin/home)
const AD_COL={lime:"Light green",yel:"Yellow",red:"Red",grn:"Dark green"};
// "on" = showing now; otherwise why not: off / empty / soon / ended
const adState=a=>{const t=ymd(new Date());
  return !a||!a.on?"off":!(a.img||a.h)?"empty":a.from&&t<a.from?"soon":a.to&&t>a.to?"ended":"on"};
const adGo=g=>g==="offers"?['href="#offers"',"See offers"]:g==="products"?['href="#products" data-cat="all"',"Shop now"]:
  /^cat:/.test(g||"")&&CATS[g.slice(4)]?[`href="#products" data-cat="${g.slice(4)}"`,"Shop "+CATS[g.slice(4)][0].toLowerCase()]:null;
const adHtml=a=>{const g=adGo(a.go),T=g?"a":"div",txt=a.h||a.p;
  return `<${T} class="ad c-${AD_COL[a.col]?a.col:"lime"}" ${g?g[0]:""}>`+
    (a.img?`<img src="${esc(a.img)}" alt="${txt?"":"Ad"}">`:"")+
    (txt||g?`<span class="adt"><span>${a.h?`<b>${esc(a.h)}</b>`:""}${a.p?`<span class="adp">${esc(a.p)}</span>`:""}</span>${g?`<span class="adgo">${g[1]} <span aria-hidden="true">→</span></span>`:""}</span>`:"")+
    `</${T}>`};
// the event posters under Popular products (up to 3, side by side on a computer, swipe on a phone).
// Only the poster, no box. They slide in one by one when they come into view, then gently sway.
// A tap opens a part of the shop, or a web link in a new tab.
const evState=a=>adState(a&&{...a,h:""});
const evGo=a=>a.go==="link"&&/^https?:\/\//i.test(a.link||"")?`href="${esc(a.link)}" target="_blank" rel="noopener noreferrer"`:adGo(a.go)?.[0]||"";
const evItem=(a,i,x="")=>{const g=evGo(a),T=g?"a":"div";
  return `<${T} class="evi${x}" style="--i:${i}" ${g}><span class="evcard"><img src="${esc(a.img)}" alt="${esc(a.h||"Event poster")}" draggable="false"></span></${T}>`};
const evsHtml=L=>{const s=(Array.isArray(L)?L:[]).filter(a=>evState(a)==="on");
  return s.length?`<div class="evrow">${s.map((a,i)=>evItem(a,i)).join("")}</div>`:""};
let evSeen=null;
const evWatch=el=>{
  if(!("IntersectionObserver" in window)){el.classList.add("in");return}
  evSeen?.disconnect();
  evSeen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");evSeen.disconnect()}}),{threshold:.25});
  evSeen.observe(el);
};
// the chat opens with a short hello in the language the customer picked
const shopWaLink=()=>{const wn=waNum(site.wa);if(wn)$("waChat").href="https://wa.me/94"+wn.slice(1)+"?text="+encodeURIComponent(Lang.lang==="si"?"ආයුබෝවන් කඩමල්ල! ":"Hi Kadamalla Stores! ")};
$("waChat").addEventListener("click",shopWaLink);
// loose items of the shop as slanted photo strips in the big box on Home (class its), each with its name and price; a tap opens the item.
// [id, the point of the photo to keep in view, zoom]: five show, the rest are spares. An item shows only while it is in the shop, in stock
// and has a photo. The admin's own photo or a festival look takes their place; too few items: the drawn basket.
const HST=[[1041,"35% 30%",1.1],[1025,"88% 66%",1.4],[1073,"40% 50%",1.1],[1011,"50% 38%",1.45],[1016,"50% 45%",1.35],[1015,"45% 45%",1.25],[1014,"50% 52%",1.5],[1017,"50% 40%",1.3],[1075,"50% 50%",1.35]];
// what shows in the 5 places. L: the admin's choice (site.hst), 5 places {id, img}: id 0 = automatic, img "" = the item's own photo.
// A chosen item that is out of stock or gone gives its place to an automatic one until it is back; the other places stay as they are
const hstAll=L=>{
  const R=Array(5).fill(null),used=new Set(),own=new Set((L||[]).map(s=>s&&s.id));
  const put=(i,id,img,free)=>{
    const p=P.find(p=>p.id===id),src=img||pimg[id],h=!img&&HST.find(h=>h[0]===id);
    if(!p||!src||isOut(id)||used.has(id)||free&&own.has(id))return false;
    used.add(id);R[i]={p,src,o:h?h[1]:"50% 50%",z:h?h[2]:1};return true};
  for(let i=0;i<5;i++){const s=L&&L[i];if(s&&s.id)put(i,s.id,s.img)}
  for(let i=0;i<5;i++)if(!R[i])put(i,HST[i][0],"",true);
  for(let i=0;i<5;i++)if(!R[i])HST.some(h=>put(i,h[0],"",true));
  return R;
};
const drawHeroIt=fest=>{
  const L=fest||site.heroImg?[]:hstAll(site.hst).filter(Boolean),on=L.length>2,el=$("heroIt");
  el.closest(".hero").classList.toggle("its",on);
  const h=on?L.map(({p,src,o,z})=>`<button type="button" data-add="${p.id}"><img src="${src}" alt="" style="--o:${o};--z:${z}"><span><b>${esc(fullN(p))}</b><i>${rs(p.price)}</i><small>${esc(p.size)}</small></span></button>`).join(""):"";
  if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}
  return on;
};
const drawSite=()=>{
  const ad=$("homeAd"),on=adState(site.ad)==="on";ad.hidden=!on;ad.innerHTML=on?adHtml(site.ad):"";
  // the event posters are only drawn again when they change, so they do not slide in again on every shop update
  const ev=$("homeEv"),eh=evsHtml(site.evs);ev.hidden=!eh;
  if(ev.dataset.h!==eh){ev.dataset.h=eh;ev.innerHTML=eh;if(eh)evWatch(ev.firstElementChild)}
  $("heroH").textContent=site.heroH||SITE_DEF.heroH;$("heroP").textContent=site.heroP||"";$("heroP").hidden=!site.heroP;
  // the round green WhatsApp chat button: only when the admin added a number
  const wn=waNum(site.wa),wc=$("waChat");wc.hidden=!wn;if(wn)shopWaLink();
  $("hMin").textContent=minO()?"Min. order "+rs(minO()):"No minimum order";
  const im=$("heroImg");im.hidden=!site.heroImg;if(site.heroImg)im.src=site.heroImg;else im.removeAttribute("src");
  drawFest();
  const maxOff=P.filter(p=>p.old&&!isOut(p.id)).reduce((m,p)=>Math.max(m,offTag(p)),0);
  const go=t=>`<span class="go">${t} <span aria-hidden="true">→</span></span>`;
  $("banners").innerHTML=[
    site.freeOver>0?`<a class="ban sand" href="#products" data-cat="all"><span><small>Free delivery</small><b>On orders over ${rs(site.freeOver)}</b>${go("Start shopping")}</span>${svgI("truck")}</a>`:"",
    maxOff>0?`<a class="ban" href="#offers"><span><small>Offers</small><b>Save up to ${maxOff}% this week</b>${go("See offers")}</span>${svgI("tag")}</a>`:""
  ].join("");
  $("banners").hidden=!$("banners").innerHTML;
};
