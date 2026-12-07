/* 2/12  js/shop.js
   Product list, cart, "My pack" and checkout (delivery areas, days, time slots).
   All js files share the same names, so keep the order in index.html. */

const drawChips=()=>{
  if(st.cat!=="all"&&!CATS[st.cat])st.cat="all";
  const all=[["all","All"],...Object.entries(CATS).filter(([k])=>k===st.cat||P.some(p=>p.cat===k)).map(([k,[n]])=>[k,n])];
  $("chips").innerHTML=all.map(([k,n])=>`<button class="chip" data-cat="${k}" aria-pressed="${st.cat===k}">${n}</button>`).join("");
  // the kinds of the chosen category that have products (e.g. Rice: Keeri samba, Samba, Nadu…)
  const T=st.cat==="all"?[]:CATS[st.cat][2].filter(t=>P.some(p=>p.cat===st.cat&&p.type===t));
  if(!T.includes(st.type))st.type="";
  $("tchips").hidden=!T.length;
  $("tchips").innerHTML=T.length?[["","All "+CATS[st.cat][0].toLowerCase()],...T.map(t=>[t,t])].map(([t,n])=>`<button class="chip sm" data-type="${esc(t)}" aria-pressed="${st.type===t}">${esc(n)}</button>`).join(""):"";
};

// how many of this product the ready packs in the cart hold: the customer can't go below this
const lockQ=id=>isOut(id)?0:cartPk.reduce((s,k)=>s+k.items.reduce((a,[pid,q])=>a+(pid==id?q:0),0),0);
const ctrl=p=>{
  const q=cart[p.id]||0;
  if(isOut(p.id))return`<button class="plus" disabled aria-label="${p.name} is out of stock"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>`;
  return q?`<div class="step"><button data-dec="${p.id}" aria-label="One less ${p.name}"${q<=lockQ(p.id)?" disabled":""}>−</button><span aria-live="polite">${q}</span><button data-inc="${p.id}" aria-label="One more ${p.name}"${q>=maxQ(p.id)?" disabled":""}>+</button></div>`
          :`<button class="plus" data-inc="${p.id}" aria-label="Add ${p.name}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>`;
};

// one product card (used on the products page and in "Popular products" on the home page)
// G: all sizes of this product (only on the products page): a button for each size
const szBtns=(p,G)=>`<div class="sizes" role="group" aria-label="Size of ${p.name}">${G.map(x=>`<button type="button" class="sz${isOut(x.id)?" oos":""}" data-sz="${x.id}" aria-pressed="${x.id===p.id}">${x.size}${cart[x.id]?`<b> ×${cart[x.id]}</b>`:""}</button>`).join("")}</div>`;
const cardHTML=(p,G)=>{
  const c=CATS[p.cat][1],off=offP(p),out=isOut(p.id);
  const tag=out?`<span class="tag oos">Out of stock</span>`:off?`<span class="tag off">${off}% OFF</span>`:pnew.some(x=>x.id===p.id)?`<span class="tag new">New</span>`:p.pop>=10?`<span class="tag best">Best seller</span>`:"";
  return`<article class="card${out?" oos":""}"><div class="pic" data-add="${p.id}" style="${tint(c)}">${ppic(p)}</div>${tag}<h3><button class="pname" data-add="${p.id}">${p.name}</button></h3>${G&&G.length>1?szBtns(p,G):`<span class="size">${p.size}</span>`}${!out&&stkOf(p.id)!==null&&stkOf(p.id)<=10?`<span class="few">Only ${stkOf(p.id)} left</span>`:""}<div class="cfoot"><span class="price">${wasHTML(p)}${rs(p.price)}</span>${ctrl(p)}</div></article>`;
};
const drawPop=()=>{$("popGrid").innerHTML=P.filter(p=>!isOut(p.id)).sort((a,b)=>b.pop-a.pop).slice(0,10).map(cardHTML).join("")};

const drawGrid=()=>{
  const list=P.filter(p=>(st.cat==="all"||p.cat===st.cat)&&(!st.type||p.type===st.type)&&(!st.offers||p.old)&&(!st.q||[p.name,p.brand,p.type,CATS[p.cat][0]].join(" ").toLowerCase().includes(st.q)));
  const s={pop:(a,b)=>b.pop-a.pop,low:(a,b)=>a.price-b.price,high:(a,b)=>b.price-a.price,name:(a,b)=>a.name.localeCompare(b.name)}[st.sort];
  // one card for each brand: the size the customer chose, else the most popular one in stock
  const G=new Map();list.forEach(p=>{const k=gkey(p);G.has(k)?G.get(k).push(p):G.set(k,[p])});
  const cards=[...G].map(([k,L])=>{L.sort((a,b)=>a.price-b.price||a.id-b.id);
    const d=[...L].sort((a,b)=>isOut(a.id)-isOut(b.id)||b.pop-a.pop)[0];return{p:L.find(x=>x.id===gsel[k])||d,d,L}});
  // the order uses the usual size, so a card stays in its place when the customer taps another size
  cards.sort((a,b)=>isOut(a.d.id)-isOut(b.d.id)||s(a.d,b.d));
  $("pTitle").textContent=st.offers&&st.cat==="all"?"Offers":st.cat==="all"?"Products":st.type||CATS[st.cat][0];
  $("pCount").textContent=cards.length+(cards.length===1?" item":" items");
  $("grid").innerHTML=cards.length?cards.map(({p,L})=>cardHTML(p,L)).join(""):`<p class="empty"><b>No items found</b>Try another word, or tap "All".</p>`;
  drawPop();
};

const totals=()=>{
  let n=0,t=0,k=0,o=0;for(const[id,q]of Object.entries(cart)){const p=P.find(x=>x.id==id);if(p){n+=q;t+=q*p.price;k++;if(isOut(p.id)||q>maxQ(p.id))o++}}
  const m=minO();return{n,t,k,o,left:Math.max(0,m-t),pct:m?Math.min(100,t/m*100):n?100:0};
};
const drawCart=()=>{
  const{n,t,k,left,pct}=totals();
  document.querySelectorAll("[data-count]").forEach(b=>b.textContent=k||"");
  $("cartbar").hidden=!n;document.body.classList.toggle("has-cart",!!n);
  $("cbTotal").textContent=rs(t);
  $("cbItems").textContent=left?"Add "+rs(left)+" more (min "+rs(minO())+")":"Pack ready · "+n+" items";
  $("cbMeter").style.width=pct+"%";
  try{localStorage.setItem("cart",JSON.stringify(cart));localStorage.setItem("cartPk",JSON.stringify(cartPk))}catch(e){}
};
// the ready packs in the cart, on the My pack page
const pkBox=()=>cartPk.length?`<div class="pkin"><b>Ready packs in your order</b><p>You can add more items, but you can't take items out of a ready pack. Changed your mind? Remove the whole pack.</p>${cartPk.map((k,i)=>{const its=k.items.filter(([id])=>byId(id)&&!isOut(id)),t=its.reduce((s,[id,q])=>s+byId(id).price*q,0);
  return`<div class="pkinr"><span><b>${esc(k.name)}</b><small>${its.length} products · ${rs(t)}</small></span><button class="rm" data-rmpk="${i}">Remove pack</button></div>`}).join("")}</div>`:"";
const rmPk=i=>{const k=cartPk[i];if(!k)return;cartPk.splice(i,1);
  k.items.forEach(([id,q])=>{const v=(cart[id]||0)-q;if(v>0)cart[id]=v;else delete cart[id]});
  redraw();toast("Removed "+k.name)};

const drawPack=()=>{
  const{n,t,k,left,pct,o}=totals();
  const items=Object.entries(cart).map(([id,q])=>({p:P.find(x=>x.id==id),q})).filter(x=>x.p);
  $("kCount").textContent=k?k+(k===1?" product":" products"):"";
  $("rows").innerHTML=items.length?pkBox()+items.map(({p,q})=>{const c=CATS[p.cat][1],L=lockQ(p.id),mx=maxQ(p.id),ov=!isOut(p.id)&&q>mx;return`<div class="row${isOut(p.id)||ov?" oos":""}">
      <div class="pic" style="${tint(c)}">${ppic(p)}</div>
      <div><h3>${p.name}</h3><span class="size">${p.size} · ${rs(p.price)} each</span>${isOut(p.id)?`<span class="oosT">Out of stock. Please remove it.</span>`:ov?`<span class="oosT">Only ${mx} left. Please change it to ${mx} or less.</span>`:L?`<span class="lockT">${L} in your ready pack · you can add more, not less</span>`:""}</div>
      <div class="rowb">
        <div class="qty"><button data-dec="${p.id}" aria-label="Remove one ${p.name}"${q<=L?" disabled":""}>−</button><input type="number" inputmode="numeric" min="${L}" max="${mx}" value="${q}" data-qty="${p.id}" aria-label="${p.name} quantity"><button data-inc="${p.id}" aria-label="Add one ${p.name}"${q>=mx?" disabled":""}>+</button></div>
        <div style="text-align:right"><div class="line">${rs(p.price*q)}</div>${L?"":`<button class="rm" data-rm="${p.id}">Remove</button>`}</div>
      </div></div>`}).join("")
    :`<p class="empty"><b>Your pack is empty</b><a href="#products" class="cta" style="margin-top:10px">Browse products</a></p>`;
  $("kKinds").textContent=k;$("kQty").textContent=n;$("kTotal").textContent=rs(t);
  $("kMeter").style.width=pct+"%";{const w=$("kMeterWrap"),m=minO();w.setAttribute("aria-label",m?"Progress to "+rs(m)+" minimum":"No minimum order");w.setAttribute("aria-valuemax",m||100);w.setAttribute("aria-valuenow",m?Math.min(t,m):Math.round(pct))}
  const m=$("kMsg");m.classList.toggle("ok",!left&&n>0&&!o);m.classList.toggle("bad",!!o);
  m.textContent=o?(o===1?"1 item needs":o+" items need")+" a change (marked in red) before you can order.":!n?"Add items to your pack.":left?"Add "+rs(left)+" more to place your order.":"Your pack is ready to order!";
  const sug=left&&n?P.filter(p=>!cart[p.id]&&!isOut(p.id)).sort((a,b)=>b.pop-a.pop).slice(0,4):[];
  $("kSug").innerHTML=sug.length?`<p style="margin:0 0 6px;font-size:13px;color:var(--mute)">Quick add:</p><div class="sug">${sug.map(p=>`<button data-add="${p.id}">${p.name}<b>+ ${rs(p.price)}</b></button>`).join("")}</div>`:"";
  $("orderBtn").disabled=!!left||!n||o>0;
  // phone: checkout bar fixed above the bottom tabs
  $("packBar").hidden=!n;$("pbTotal").textContent=rs(t);$("pbBtn").disabled=$("orderBtn").disabled;
  $("pbNote").textContent=o?"Change the items in red":left?"Add "+rs(left)+" more":"Pack total";
};
const redraw=()=>{drawCart();if(!$("vPack").hidden)drawPack();else drawGrid()};
const setQ=(id,q)=>{q=Math.max(0,Math.min(MAXQ,q|0));if(q>(cart[id]||0)&&isOut(id)){toast("Sorry, this item is out of stock.");redraw();return}
  const mx=maxQ(id);if(q>mx&&q>(cart[id]||0)){toast("Sorry, only "+mx+" left of "+(byId(id)?.name||"this item")+".");q=Math.max(mx,cart[id]||0)}
  const L=lockQ(id);if(q<L){toast("This item is in your ready pack. You can add more, but not less.");q=L}
  if(q)cart[id]=q;else delete cart[id];redraw()};

// checkout: delivery areas, fees and time slots (the admin can change them)
// each area: a town's centre (lat, lng) and how far around it we deliver (km). See js/map.js.
// customers see the delivery fee only in the order summary at the end of checkout
const DEF_AREAS=[["Marandagahamula",7.229001,79.988591,3],["Palliyapitiya",7.247749,79.983988,3],["Dunagaha",7.231281,79.973632,3],["Hunumulla",7.244822,79.998166,3],["Divulapitiya",7.224779,80.019931,3]];
let areas=ldj("areas",null);
// older saved areas have no map spot: use the new map areas
if(!Array.isArray(areas)||!areas.length||!areas.every(a=>Number.isFinite(a.lat)&&Number.isFinite(a.km)))areas=DEF_AREAS.map(([name,lat,lng,km])=>({name,fee:150,days:1,on:true,lat,lng,km}));
let slots=ldj("slots",null);if(!Array.isArray(slots))slots=[["Morning","9 am – 12 noon"],["Afternoon","12 – 4 pm"],["Evening","4 – 8 pm"]].map(([name,time])=>({name,time,on:true}));
// time slots that have as many orders as the shop can take (slot.max, 0 = no limit). The real shop gets the list from the server.
let sfull=[];
const isFull=(d,s)=>{const t=s.name+" "+s.time;if(LIVE)return sfull.includes(d+"|"+t);const m=+s.max||0;return m>0&&orders.filter(o=>o.status!==4&&o.day===d&&o.slot===t).length>=m};
const leadTxt=d=>d===1?"Next day":"In "+d+" days";
const DAYS=[1,2,3].map(i=>{const d=new Date();d.setDate(d.getDate()+i);return{v:d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"),top:i===1?"Tomorrow":d.toLocaleDateString("en-GB",{weekday:"short"}),sub:d.toLocaleDateString("en-GB",{day:"numeric",month:"short"})}});
const fillAreas=()=>{
  const e=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const cv=$("cArea").value,av=$("aArea").value,sv=document.querySelector("[name=slot]:checked")?.value;
  $("cArea").innerHTML=`<option value="">Choose…</option>`+areas.map((a,i)=>a.on?`<option value="${i}">${e(a.name)}</option>`:"").join("");
  $("aArea").innerHTML=`<option value="">Choose…</option>`+areas.map((a,i)=>a.on?`<option value="${i}">${e(a.name)}</option>`:"").join("");
  $("cArea").value=cv;if($("cArea").selectedIndex<0)$("cArea").selectedIndex=0;
  $("aArea").value=av;if($("aArea").selectedIndex<0)$("aArea").selectedIndex=0;
  $("slots").innerHTML=slots.map((x,i)=>x.on?`<label class="opt"><input type="radio" name="slot" value="${i}"><span><b>${e(x.name)}</b><small>${e(x.time)}</small><i class="sfull">Full</i></span></label>`:"").join("");
  const r=$("slots").querySelector(`[value="${sv}"]`)||$("slots").querySelector("[name=slot]");if(r)r.checked=true;
};
$("days").innerHTML=DAYS.map((d,i)=>`<label class="opt"><input type="radio" name="day" value="${d.v}"${i?"":" checked"}><b>${d.top}</b><small>${d.sub}</small></label>`).join("");
fillAreas();
// delivery fee for the chosen area (free when the pack is over the free delivery amount)
const fee=()=>{const a=areas[$("cArea").value];if($("cArea").value===""||!a)return null;return site.freeOver>0&&totals().t>=site.freeOver?0:a.fee};
const drawCo=()=>{
  const{t}=totals();const items=Object.entries(cart).map(([id,q])=>({p:P.find(x=>x.id==id),q})).filter(x=>x.p);
  $("coItems").innerHTML=items.map(({p,q})=>`<div class="mi"><i style="${tint(CATS[p.cat][1])}">${ppic(p)}</i><span>${q} × ${p.name}</span><span>${rs(p.price*q)}</span></div>`).join("");
  // subtotal is at the normal price; the discount row shows what the offers save
  const sub=items.reduce((a,{p,q})=>a+(p.old||p.price)*q,0),disc=sub-t;
  const d=fee();$("coSub").textContent=rs(sub);$("coDiscR").hidden=!disc;$("coDisc").textContent="− "+rs(disc);
  $("coDel").textContent=d==null?"Choose your area":d?rs(d):"Free";$("coTot").textContent=rs(t+(d||0));
  $("coFree").textContent=site.freeOver>0?(t<site.freeOver?"Add "+rs(site.freeOver-t)+" more for free delivery.":"You get free delivery on this order."):"";
  // some areas need more days: turn off days that are too soon
  const ar=d==null?null:areas[$("cArea").value],lead=ar?ar.days:1,dz=[...document.querySelectorAll("[name=day]")];
  dz.forEach((r,i)=>{r.disabled=i+1<lead;r.closest(".opt").classList.toggle("off",r.disabled)});
  if(dz.find(r=>r.checked)?.disabled)dz.find(r=>!r.disabled).checked=true;
  const dv=dz.find(r=>r.checked)?.value,sz=[...document.querySelectorAll("[name=slot]")];
  sz.forEach(r=>{r.disabled=!!dv&&isFull(dv,slots[r.value]);r.closest(".opt").classList.toggle("off",r.disabled)});
  if(sz.find(r=>r.checked)?.disabled){sz.forEach(r=>r.checked=false);const r=sz.find(r=>!r.disabled);if(r)r.checked=true}
  $("slotInfo").textContent=sz.length&&sz.every(r=>r.disabled)?"All delivery times on this day are full. Please choose another day.":"";
  $("dayInfo").textContent=ar?"To "+ar.name+", we can deliver from "+(lead===1?"tomorrow":DAYS[lead-1].top)+" ("+DAYS[lead-1].sub+").":"Choose your area first. Then you can see the delivery days.";
  $("placeBtn").textContent=document.querySelector('[name=pay]:checked').value==="card"?"Pay with PayHere":"Place order";
};
const phoneOk=v=>/^(?:\+?94|0)?7\d{8}$/.test(v.replace(/[\s-]/g,""));
const checks=[["cName",v=>v.trim().length>1],["cPhone",phoneOk],["cAddr",v=>v.trim().length>5],["cArea",v=>v!==""]];
const validate=()=>{let first=null;for(const[id,ok]of checks){const el=$(id),good=ok(el.value);el.closest(".f").classList.toggle("bad",!good);el.setAttribute("aria-invalid",!good);if(!good&&!first)first=el}
  // the location is optional, but when shared it must be near the chosen area (js/map.js)
  const pin=!pinProblem();drawPin();if(!pin&&!first)first=$("coLocRm");
  return first};
let lastOrder=null;
