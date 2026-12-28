// Home sellers for customers: the home section, each seller's page, the seller cart,
// the seller checkout (each seller is its own order), My orders and the admin's seller orders.
// The server checks everything again (server/src/sellers.js).

// ---------- data ----------
const SO_MAXQ=20,SO_ITEMS=20,SO_DAYS=14,SO_PAY="Cash on delivery";
const SO_ST=["Placed","Getting it ready","On the way","Delivered","Cancelled"];
let SELL=null,sellBusy=null,sellOld=false;             // {live, sellers:[{..., items}], min}
let scart=ldj("scart",{});if(!scart||typeof scart!=="object"||Array.isArray(scart))scart={};
const scSave=()=>{try{localStorage.setItem("scart",JSON.stringify(scart))}catch(e){}};
// a day in Sri Lanka, "add" days from now: "2026-12-18"
const scDay=(ms,add)=>new Date(ms+5.5*3600000+add*86400000).toISOString().slice(0,10);
// the month of a time in Sri Lanka, as the server counts it: "2026-12"
const selMonth=ms=>scDay(ms,0).slice(0,7);
const scSeller=id=>SELL?.sellers.find(s=>s.id===+id);
const scItem=id=>{for(const s of SELL?.sellers||[]){const it=s.items.find(i=>i.id===+id);if(it)return{it,s}}return null};
const scMin=()=>SELL?SELL.min:5000;
const scModeT=it=>it.mode==="pre"?(it.lead?"Pre-order · order "+it.lead+(it.lead===1?" day":" days")+" before":"Pre-order"):"Ready now";
const scPic=(src,alt)=>src?`<img src="${esc(src)}" alt="${esc(alt||"")}" loading="lazy">`:`<span class="scnop" aria-hidden="true">🎂</span>`;

// demo: the list from the demo sellers (js/sellers.js)
const scDemoList=()=>({ok:true,min:selD.min,sellers:selD.sellers.filter(s=>!s.hidden).map(s=>({id:s.id,name:s.name,about:s.about,area:s.area,logo:s.logo,cover:s.cover,
  items:selD.items.filter(i=>i.seller===s.id&&!i.hidden).map(i=>({id:i.id,seller:i.seller,name:i.name,size:i.size,about:i.about,price:selPrice(i.price,s),mode:i.mode,stock:!!i.stock,lead:i.lead,pic:i.pic}))})).filter(s=>s.items.length)});

const loadSell=()=>{
  if(sellBusy)return sellBusy;
  const p=(async()=>{
    await null;
    const live=LIVE,j=live?await sapi("/sellers"):scDemoList();
    if(j.ok&&Array.isArray(j.sellers)){SELL={live,sellers:j.sellers,min:j.min,at:Date.now()};sellOld=false}
    else if(!SELL)SELL={live,sellers:[],min:5000,err:true};
    // items that are gone leave the cart
    let ch=false;for(const id of Object.keys(scart))if(!scItem(id)){delete scart[id];ch=true}
    if(ch)scSave();
    scDrawAll();
  })();
  sellBusy=p;p.finally(()=>{if(sellBusy===p)sellBusy=null});
  return p;
};
// asked again after an admin or seller page was open, or when the list is over a minute old; never in the middle of a checkout
const scNeed=()=>{if(livePending())return;
  if(!SELL||SELL.live!==LIVE||((sellOld||Date.now()-SELL.at>6e4)&&/^#?(home|cakes|s\/.*)?$/.test(location.hash)))loadSell()};

// ---------- the cart ----------
const scLines=sid=>Object.entries(scart).map(([id,v])=>({...scItem(id),q:v.q,msg:v.msg||""})).filter(x=>x.it&&(sid==null||x.s.id===+sid));
const scCount=()=>scLines().length;
const scSub=sid=>scLines(sid).reduce((t,x)=>t+x.q*x.it.price,0);
const scSetQ=(id,q)=>{
  const f=scItem(id);if(!f)return;
  q=Math.max(0,Math.min(SO_MAXQ,q|0));const was=scart[id]?.q||0;
  if(q>was&&!f.it.stock){toast("Sorry, this item is not available now.");scRedraw();return}
  if(q&&!was&&scLines(f.s.id).length>=SO_ITEMS){toast("You can order up to "+SO_ITEMS+" different items from one seller.");return}
  if(q)scart[id]={q,msg:scart[id]?.msg||""};else delete scart[id];
  scSave();scRedraw();
};
const scRedraw=()=>{drawCart();const h=location.hash.slice(1);if(h.startsWith("s/"))scPage(h.slice(2));if(h==="cakes")scCakes();if(h==="pack")drawSPack()};

// the green bar at the bottom also counts seller items (alone, or added to the shop pack)
const scBar=(n,t)=>{
  const k=scCount();if(!k)return;
  if(n){$("cbTotal").textContent=rs(t+scSub());$("cbItems").textContent+=" + "+k+" from bakers";return}
  $("cartbar").hidden=false;document.body.classList.add("has-cart");
  $("cbTotal").textContent=rs(scSub());$("cbItems").textContent=k+(k===1?" item":" items")+" from home bakers";$("cbMeter").style.width="0";
};

const scQty=(it,q)=>q?`<div class="qty"><button type="button" data-sdec="${it.id}" aria-label="Remove one ${esc(it.name)}">−</button><input type="number" inputmode="numeric" min="0" max="${SO_MAXQ}" value="${q}" data-sqty="${it.id}" aria-label="${esc(it.name)} quantity"><button type="button" data-sinc="${it.id}" aria-label="Add one ${esc(it.name)}"${q>=SO_MAXQ||!it.stock?" disabled":""}>+</button></div>`
  :`<button type="button" class="scadd" data-sinc="${it.id}"${it.stock?"":" disabled"}>${it.stock?"Add":"Not available"}</button>`;

// ---------- home: the big sellers section ----------
const scHome=()=>{
  const sec=$("slSec");if(!sec)return;
  const L=SELL?.sellers||[];sec.hidden=!L.length;if(!L.length)return;
  $("slCards").innerHTML=L.map(s=>{const n=s.items.length,pics=s.items.filter(i=>i.pic).slice(0,3);return`<a class="sccard" href="#s/${s.id}">
    <span class="sccov">${s.cover?`<img src="${esc(s.cover)}" alt="" loading="lazy">`:pics[0]?`<img src="${esc(pics[0].pic)}" alt="" loading="lazy">`:`<span class="scnop" aria-hidden="true">🎂</span>`}</span>
    <span class="scbody"><span class="sclogo">${s.logo?`<img src="${esc(s.logo)}" alt="" loading="lazy">`:`<b>${esc(s.name.slice(0,1))}</b>`}</span>
      <span class="scname"><b>${esc(s.name)}</b><small>${s.area?esc(s.area)+" · ":""}${n} ${n===1?"item":"items"}</small></span>
      <span class="scgo">See items <span aria-hidden="true">›</span></span></span>
    ${s.about?`<span class="scabout">${esc(s.about)}</span>`:""}
  </a>`}).join("");
};

// one item, big, with its Add button
const scCard=it=>{const q=scart[it.id]?.q||0;return`<article class="ssit${it.stock?"":" oos"}">
    <div class="sspic">${scPic(it.pic,it.name)}${it.stock?"":`<span class="ssout">Not available now</span>`}</div>
    <div class="ssinfo"><h3>${esc(it.name)}</h3>${it.size?`<span class="size">${esc(it.size)}</span>`:""}
      <em class="sltag ${it.mode==="pre"?"pre":""}">${scModeT(it)}</em>
      ${it.about?`<p>${esc(it.about)}</p>`:""}
      <div class="ssbuy"><b class="ssprice">${rs(it.price)}</b>${scQty(it,q)}</div></div>
  </article>`};

// ---------- the Cakes section: the cakes of all home bakers, baker by baker: #cakes ----------
const scCakes=()=>{
  const b=$("ckBody"),wait=!SELL||SELL.live!==LIVE,L=wait?[]:SELL.sellers.filter(s=>s.items.length),k=scCount();
  const msg=(t,d,btn)=>`<div class="empty"><b>${t}</b>${d}<br>${btn}</div>`,home=`<a href="#home" class="cta" style="margin-top:14px">Back to home</a>`;
  b.innerHTML=`<div class="phead"><h1 class="sct">${esc((SECS.find(s=>s.sell)||{n:"Cakes"}).n)}</h1></div>`+(wait?`<p class="hint">Loading…</p>`
    :L.length?`<p class="hint cknote">Made at home by bakers near you. Each baker's cakes are a separate order.</p>`+L.map(s=>`<section class="ckb">
    <div class="spkh"><span class="sclogo">${s.logo?`<img src="${esc(s.logo)}" alt="">`:`<b>${esc(s.name.slice(0,1))}</b>`}</span><div><h2><a href="#s/${s.id}">${esc(s.name)}</a></h2><small>Home baker${s.area?" · "+esc(s.area):""}</small></div></div>
    <div class="ssgrid">${s.items.map(scCard).join("")}</div></section>`).join("")+(k?`<a class="order ssgo" href="#pack">View pack · ${k} ${k===1?"item":"items"} · ${rs(scSub())}</a>`:"")
    :SELL.err?msg("The cakes did not load","Please check your internet and try again.",`<button type="button" class="cta" data-ckretry style="margin-top:14px">Try again</button>`)
    :msg("Home-made cakes are coming soon","Bakers near you will sell their cakes here.",home));
};
document.addEventListener("click",e=>{if(e.target.closest("[data-ckretry]")){SELL=null;scCakes();loadSell()}});

// ---------- a seller's page: #s/<id> ----------
const scPage=id=>{
  const b=$("ssBody");
  if(!SELL||SELL.live!==LIVE){b.innerHTML=`<p class="hint">Loading…</p>`;return}
  const s=scSeller(id);
  if(!s){b.innerHTML=`<div class="empty"><b>This seller is not selling now</b><a href="#home" class="cta" style="margin-top:12px">Back to home</a></div>`;return}
  const k=scLines(s.id).length,sub=scSub(s.id);
  b.innerHTML=`<div class="sshead"><div class="sscov">${s.cover?`<img src="${esc(s.cover)}" alt="">`:`<span class="scnop" aria-hidden="true">🎂</span>`}</div>
    <div class="ssid"><span class="sclogo big">${s.logo?`<img src="${esc(s.logo)}" alt="">`:`<b>${esc(s.name.slice(0,1))}</b>`}</span>
      <div><h1>${esc(s.name)}</h1><small>Home baker${s.area?" · "+esc(s.area):""}</small></div></div>
    ${s.about?`<p class="ssabout">${esc(s.about)}</p>`:""}
    <p class="rules">Items from ${esc(s.name)} are a <b>separate order</b>. Orders over <b>${rs(scMin())}</b>: we deliver. Under that, ${esc(s.name)} delivers.</p></div>
  <div class="ssgrid">${s.items.map(scCard).join("")}</div>
  ${k?`<a class="order ssgo" href="#pack">View pack · ${k} ${k===1?"item":"items"} · ${rs(sub)}</a>`:""}`;
};

// ---------- My pack: one group for each seller ----------
const drawSPack=()=>{
  const box=$("sPack");if(!box)return;
  const n=Object.keys(cart).length,L=scLines();
  $("vPack").querySelector(".packwrap").hidden=!n&&!!L.length;
  if(!L.length){box.innerHTML="";return}
  const ids=[...new Set(L.map(x=>x.s.id))],min=scMin();
  box.innerHTML=`<div class="shead"><h2>From home bakers</h2></div><p class="hint" style="margin-top:-6px">Each baker's items are a separate order, with their own checkout.</p>`+ids.map(sid=>{
    const s=scSeller(sid),ls=scLines(sid),sub=scSub(sid),bad=ls.filter(x=>!x.it.stock).length;
    return`<section class="box spk"><div class="spkh"><span class="sclogo">${s.logo?`<img src="${esc(s.logo)}" alt="">`:`<b>${esc(s.name.slice(0,1))}</b>`}</span><div><a href="#s/${s.id}"><b>${esc(s.name)}</b></a><small>Separate order</small></div></div>
      <div class="rows">${ls.map(({it,q})=>`<div class="row${it.stock?"":" oos"}"><div class="pic scrpic">${scPic(it.pic)}</div>
        <div><h3>${esc(it.name)}</h3><span class="size">${it.size?esc(it.size)+" · ":""}${rs(it.price)} each</span>${it.mode==="pre"?`<span class="lockT">${scModeT(it)}</span>`:""}${it.stock?"":`<span class="oosT">Not available now. Please remove it.</span>`}</div>
        <div class="rowb">${scQty(it,q)}<div style="text-align:right"><div class="line">${rs(it.price*q)}</div><button class="rm" type="button" data-srm="${it.id}">Remove</button></div></div></div>`).join("")}</div>
      <div class="spkf"><div class="r tot"><span>Subtotal</span><span>${rs(sub)}</span></div>
        <p class="spkdel">${sub>=min?`<b>We deliver this order</b> with our other deliveries.`:`<b>${esc(s.name)} delivers this order.</b> Over ${rs(min)}: we deliver (add ${rs(min-sub)} more).`}</p>
        ${bad?`<p class="msg bad" style="margin:0">Remove the items marked in red to order.</p>`:""}
        <a class="order${bad?" off":""}" href="#sco/${s.id}"${bad?` aria-disabled="true" tabindex="-1"`:""}>Order from ${esc(s.name)}</a></div></section>`}).join("");
};

// clicks and typing in seller carts (seller page and My pack)
document.addEventListener("click",e=>{
  const t=e.target.closest("[data-sinc],[data-sdec],[data-srm]");if(!t)return;
  if(t.dataset.srm){scSetQ(t.dataset.srm,0);return}
  const id=t.dataset.sinc||t.dataset.sdec,q=scart[id]?.q||0;
  scSetQ(id,t.dataset.sinc?q+1:q-1);
  // keep the keyboard on the same item
  requestAnimationFrame(()=>document.querySelector(`[data-sinc="${id}"]:not([disabled]),[data-sdec="${id}"]`)?.focus());
});
document.addEventListener("change",e=>{const i=e.target.closest("[data-sqty]");if(i)scSetQ(i.dataset.sqty,+i.value)});
document.addEventListener("click",e=>{const a=e.target.closest(".spk a.order.off");if(a){e.preventDefault();toast("Please remove the items marked in red first.")}});

// ---------- seller checkout: #sco/<id> ----------
let scDone=null,scBusy=false;
const scADays=ai=>Math.min(3,Math.max(1,Math.round(+areas[ai]?.days||1)));
const scDays=(sid,ai)=>{
  const ls=scLines(sid),sub=scSub(sid),lead=Math.max(0,...ls.filter(x=>x.it.mode==="pre").map(x=>x.it.lead||0));
  const first=Math.max(lead,sub>=scMin()?(ai==null||ai===""?1:scADays(+ai)):0),t=Date.now(),out=[];
  for(let i=first;i<=SO_DAYS;i++)out.push(scDay(t,i));
  return{first,days:out};
};
const scFee=(sub,ai)=>{const a=areas[ai];if(!a)return null;const f=+site.freeOver||0;return f>0&&sub>=f?0:a.fee};
const scCo=id=>{
  const b=$("scoBody");
  if(scDone&&scDone.seller===+id){const o=scDone;b.innerHTML=`<div class="box scdone"><h1>Order placed!</h1>
    <p>Order <b>${o.no}</b> from <b>${esc(o.sname)}</b> · ${rs(o.total)}</p>
    <p>Delivery day: <b>${fmtDay(o.day)}</b> · ${o.deliver==="shop"?"We deliver it.":esc(o.sname)+" delivers it."}</p>
    <div class="btns" style="justify-content:center;flex-wrap:wrap"><a class="cta" href="#orders">My orders</a><a class="ghost" href="#home">Keep shopping</a></div></div>`;return}
  if(!SELL||SELL.live!==LIVE){b.innerHTML=`<p class="hint">Loading…</p>`;return}
  const s=scSeller(id),ls=s?scLines(s.id):[];
  if(!s||!ls.length){b.innerHTML=`<div class="empty"><b>No items from this seller in your pack</b><a href="#pack" class="cta" style="margin-top:12px">Back to pack</a></div>`;return}
  const d=addrs.find(a=>a.def)||addrs[0],sub=scSub(s.id),{days}=scDays(s.id,d&&areas[d.area]?.on?d.area:null),on=areas.map((a,i)=>({a,i})).filter(x=>x.a.on);
  const pre=ls.filter(x=>x.it.mode==="pre");
  b.innerHTML=`<div class="phead"><h1>Order from ${esc(s.name)}</h1><a href="#pack" style="color:var(--green);font-weight:600;font-size:14px">← Back to pack</a></div>
  <form class="co" id="scoForm" novalidate>
    <div class="box"><h2><i>1</i>Delivery address</h2>
      <div class="fgrid two">
        <label class="f">Name<input id="scName" autocomplete="name" maxlength="60" value="${esc(prof.name||"")}"></label>
        <label class="f"><span>WhatsApp number</span><input value="${esc(prof.phone||"")}" readonly></label>
        <label class="f full">Address<textarea id="scAddr" autocomplete="street-address" maxlength="300" placeholder="House number, street, nearby landmark">${esc(d?.addr||"")}</textarea></label>
        <label class="f">Area<select id="scArea"><option value="">Choose…</option>${on.map(x=>`<option value="${x.i}"${d&&d.area===x.i?" selected":""}>${esc(x.a.name)}</option>`).join("")}</select></label>
        <label class="f">Note (optional)<input id="scNote" maxlength="300" placeholder="e.g. Call when you come" value="${esc(d?.note||"")}"></label>
      </div></div>
    <div class="box"><h2><i>2</i>Delivery day</h2>
      <label class="f">Day<select id="scDayS">${days.map(v=>`<option value="${v}">${fmtDay(v)}</option>`).join("")}</select></label>
      ${pre.length?`<p class="hint">Pre-order items are made for you, so the first day you can choose is ${fmtDay(days[0])}.</p>`:""}
      ${pre.map(({it})=>`<label class="f">Message on ${esc(it.name)} (optional)<input data-smsg="${it.id}" maxlength="80" placeholder="e.g. Happy Birthday Amma" value="${esc(scart[it.id]?.msg||"")}"></label>`).join("")}
    </div>
    <div class="box"><h2><i>3</i>Payment</h2>
      <div class="opts pay"><label class="opt"><input type="radio" name="spay" checked><span><b>Cash on delivery</b><small>Pay when your order arrives</small></span></label></div></div>
    <aside class="sum" aria-label="Order summary"><b>Order summary</b>
      <div class="mini">${ls.map(({it,q})=>`<div><span>${q} × ${esc(it.name)} <small>${esc(it.size||"")}</small></span><span>${rs(q*it.price)}</span></div>`).join("")}</div>
      <hr style="border:0;border-top:1px solid var(--line);margin:2px 0;width:100%">
      <div class="r"><span>Subtotal</span><span>${rs(sub)}</span></div>
      <div class="r"><span>Delivery fee</span><span id="scFee"></span></div>
      <div class="r tot"><span>Total</span><span id="scTot"></span></div>
      <p class="freen">${sub>=scMin()?"We deliver this order.":esc(s.name)+" delivers this order."}</p>
      <p class="msg" id="scMsg" role="status" style="margin:0"></p>
      <button class="order" type="submit" id="scPlace">Place order</button>
      <small class="demo-only" style="color:var(--mute)">This is a demo. No data is sent.</small></aside>
  </form>`;
  scCoTot(s.id);
};
const scCoTot=sid=>{const sub=scSub(sid),ai=$("scArea")?.value,f=ai===""||ai==null?null:scFee(sub,+ai);
  $("scFee").textContent=f==null?"Choose your area":f?rs(f):"Free";$("scTot").textContent=rs(sub+(f||0))};
$("vSCo").addEventListener("change",e=>{const id=+location.hash.slice(5);
  if(e.target.id==="scArea"){scCoTot(id);const D=$("scDayS"),v=D.value,{days}=scDays(id,e.target.value);
    D.innerHTML=days.map(x=>`<option value="${x}">${fmtDay(x)}</option>`).join("");if(days.includes(v))D.value=v}
  const m=e.target.closest("[data-smsg]");if(m&&scart[m.dataset.smsg]){scart[m.dataset.smsg].msg=m.value.trim().slice(0,80);scSave()}});
$("vSCo").addEventListener("submit",async e=>{
  e.preventDefault();if(scBusy)return;
  const sid=+location.hash.slice(5),s=scSeller(sid),M=$("scMsg");if(!s)return;
  document.querySelectorAll("[data-smsg]").forEach(m=>{if(scart[m.dataset.smsg])scart[m.dataset.smsg].msg=m.value.trim().slice(0,80)});scSave();
  const name=$("scName").value.trim(),addr=$("scAddr").value.trim(),ai=$("scArea").value;
  const bad=(t,f)=>{const m=$("scMsg")||M;m.className="msg bad";m.textContent=t;f&&$(f)?.focus()};
  if(name.length<2)return bad("Enter your name.","scName");
  if(addr.length<5)return bad("Enter your full address.","scAddr");
  if(ai==="")return bad("Choose your area.","scArea");
  const ls=scLines(sid),sub=scSub(sid),fee=scFee(sub,+ai);
  const body={seller:sid,items:ls.map(x=>[x.it.id,x.q,x.it.mode==="pre"?x.msg:""]),name,addr,note:$("scNote").value.trim(),area:areas[+ai].name,day:$("scDayS").value,pay:SO_PAY,total:sub+fee};
  scBusy=true;$("scPlace").disabled=true;M.className="msg";M.textContent="Placing your order…";
  const j=await scApi("/sorder",body);scBusy=false;$("scPlace")&&($("scPlace").disabled=false);
  if(j.ok){ls.forEach(x=>delete scart[x.it.id]);scSave();drawCart();scDone=j.order;soMine=null;scCo(sid);window.scrollTo(0,0);return}
  if(j.restart){await Auth.out();lgNext="sco/"+sid;toast("Please log in again.");location.hash="login";return}
  if(j.reload){await loadSell();const s2=scSeller(sid);if(!s2||!scLines(sid).length){toast(j.err);location.hash="pack";return}scCo(sid)}
  const f={name:"scName",addr:"scAddr",area:"scArea",day:"scDayS",note:"scNote"}[j.field];
  bad(j.err||"Something went wrong. Please try again.",f);
});

// ---------- My orders: seller orders ----------
let soMine=null,soBusy=null,soCx=null,soGen=0;
Auth.onChange(()=>{soGen++;soMine=null;soBusy=null;soCx=null});
const loadSOMine=()=>{if(soBusy)return soBusy;const g=soGen;soBusy=(async()=>{const j=await scApi("/sorders/mine");if(g!==soGen)return;soBusy=null;
  if(j.ok)soMine=j.orders;else if(j.restart){soMine=[]}else soMine={err:j.err};drawSOrd()})();return soBusy};
const soCard=(o,adm)=>`<article class="box ocard">
  <div class="ohead"><div><b>${esc(o.sname)} · ${o.no}</b><small>${fmtT(o.date)} · ${rs(o.total)}</small></div><span class="ost s${o.status}">${SO_ST[o.status]}</span></div>
  <p class="odel"><b>Delivery:</b> ${fmtDay(o.day)} · ${esc(o.area)} · ${o.deliver==="shop"?"we deliver":esc(o.sname)+" delivers"}</p>
  ${adm?`<p class="odel"><b>Customer:</b> ${esc(o.name)} · ${esc(o.phone)}<br>${esc(o.addr)}${o.note?`<br><i>${esc(o.note)}</i>`:""}</p>`:""}
  <details${adm?" open":""}><summary>Items (${o.items.length})</summary><div class="mini its">${o.items.map(([,nm,sz,q,pr,msg,,sp])=>`<div><span>${q} × ${esc(nm)} <small>${esc(sz||"")}</small>${msg?`<small class="somsg">“${esc(msg)}”</small>`:""}${adm&&sp!=null?`<small class="sosp">Seller ${rs(sp)} each</small>`:""}</span><span class="sopr">${rs(q*pr)}</span></div>`).join("")}
    <div><span>Delivery fee</span><span>${o.fee?rs(o.fee):"Free"}</span></div><div><b>Total</b><b>${rs(o.total)}</b></div>${adm?`<div><span>Our commission</span><span>${rs(o.com||0)}</span></div>`:""}</div></details>
  ${adm?`<label class="f soset">Status<select data-sost="${o.no}">${SO_ST.map((t,i)=>`<option value="${i}"${i===o.status?" selected":""}>${t}</option>`).join("")}</select></label>`
    :o.status===0?`<div class="btns"><button type="button" class="ghost aocx${soCx===o.no?" sure":""}" data-socx="${o.no}">${soCx===o.no?"Tap again to cancel":"Cancel order"}</button></div>`:""}
  ${o.status===4&&o.cby==="customer"?`<p class="odel">${adm?"The customer":"You"} cancelled this order.</p>`:""}
</article>`;
const drawSOrd=()=>{
  const b=$("soList");if(!b)return;
  if(!Auth.isIn()){b.innerHTML="";return}
  if(soMine==null){b.innerHTML="";loadSOMine();return}
  if(soMine.err){b.innerHTML=`<p class="msg bad">${esc(soMine.err)}</p>`;return}
  b.innerHTML=soMine.length?`<div class="shead"><h2>Home baker orders</h2></div><div class="olist">${soMine.map(o=>soCard(o)).join("")}</div>`:"";
};
$("soList").addEventListener("click",async e=>{
  const c=e.target.closest("[data-socx]");if(!c)return;
  if(soCx!==c.dataset.socx){soCx=c.dataset.socx;drawSOrd();return}
  soCx=null;c.disabled=true;const j=await scApi("/sorder/cancel",{no:c.dataset.socx});
  if(j.ok){const i=soMine.findIndex(o=>o.no===j.order.no);if(i>=0)soMine[i]=j.order;toast("Your order is cancelled.")}
  else{toast(j.err||"Something went wrong.");soMine=null}
  drawSOrd();
});

// ---------- admin: seller orders (on the Sellers page) ----------
let soAdm=null,soABusy=null;
const loadSOAdm=()=>{if(soABusy)return soABusy;soABusy=(async()=>{const j=await scApi("/admin/sorders");soABusy=null;soAdm=j.ok?j.orders:{err:j.err};drawSOAdm()})();return soABusy};
const drawSOAdm=()=>{
  const b=$("slOrders");if(!b)return;
  if(soAdm==null){b.innerHTML=`<p class="hint">Loading…</p>`;loadSOAdm();return}
  if(soAdm.err){b.innerHTML=`<p class="msg bad">${esc(soAdm.err)}</p>`;return}
  $("soCount").textContent=soAdm.length?soAdm.length+"":"";
  b.innerHTML=soAdm.length?soAdm.map(o=>soCard(o,true)).join(""):`<p class="hint">No seller orders yet.</p>`;
};
$("slOrders").addEventListener("change",async e=>{
  const s=e.target.closest("[data-sost]");if(!s)return;s.disabled=true;
  const j=await scApi("/admin/sorder/status",{no:s.dataset.sost,status:+s.value});
  if(j.ok){const i=soAdm.findIndex(o=>o.no===j.order.no);if(i>=0)soAdm[i]=j.order;toast("Saved")}else{toast(j.err||"Something went wrong.");soAdm=null}
  drawSOAdm();smRep=null;drawSMRep();
});

// ---------- admin: money report, one month (on the Sellers page) ----------
let smRep=null,smGen=0;
const drawSMRep=()=>{
  const b=$("smRep"),mi=$("smMonth");if(!b||!mi)return;
  const now=selMonth(Date.now());mi.max=now;if(!/^\d{4}-\d{2}$/.test(mi.value))mi.value=now;
  const m=mi.value;
  if(!smRep||smRep.month!==m){b.innerHTML=`<p class="hint">Loading…</p>`;const g=++smGen;
    scApi("/admin/seller/report?month="+m).then(j=>{if(g!==smGen)return;smRep=j.ok?j:{month:m,err:j.err||"Something went wrong."};drawSMRep()});return}
  if(smRep.err){b.innerHTML=`<p class="msg bad">${esc(smRep.err)}</p>`;return}
  const L=smRep.sellers;
  const dl=`<div class="arbar" style="margin-bottom:10px"><button type="button" class="ghost" data-smdl>Download (Excel)</button></div>`;
  if(!L.length){b.innerHTML=dl+`<p class="hint">No delivered seller orders in this month.</p>`;return}
  const sum=k=>L.reduce((a,x)=>a+x[k],0),row=(a,v,c="")=>`<div${c?` class="${c}"`:""}><span>${a}</span><b>${v}</b></div>`;
  b.innerHTML=dl+`<div class="mini smtot">${row("Our commission, all sellers",rs(sum("com")))}${row("We pay sellers",rs(sum("pay")))}${row("Sellers pay us",rs(sum("owe")))}</div>`+
  L.map(x=>{const net=x.pay-x.owe;return`<div class="smcard"><h3>${esc(x.name||"Seller")}</h3><div class="mini">
    ${row(`Shop delivered (${x.shopN})`,rs(x.shopSales))}${row("We pay the seller",rs(x.pay))}
    ${row(`Seller delivered (${x.selfN})`,rs(x.selfSales))}${row("Seller pays us",rs(x.owe))}
    ${row("Our commission",rs(x.com))}
    ${row(net>0?"To settle: we pay":net<0?"To settle: seller pays":"To settle",net?rs(Math.abs(net)):"Nothing","smnet")}</div></div>`}).join("");
};
$("smMonth").addEventListener("change",drawSMRep);
// "Download": the month on the screen as an Excel file (js/excel.js)
$("smRep").addEventListener("click",e=>{
  if(!e.target.closest("[data-smdl]")||!smRep||smRep.err)return;
  const L=smRep.sellers,B=xlBold,sum=k=>L.reduce((a,x)=>a+x[k],0);
  if(!L.length){toast("No delivered seller orders in this month, so there is nothing to download.");return}
  const net=x=>[Math.max(0,x.pay-x.owe),Math.max(0,x.owe-x.pay)];
  saveExcel("kadamalla-sellers-"+smRep.month+".xlsx","Money report",[
    B("Kadamalla Stores: sellers money report"),["Month",smRep.month],[],
    B("Seller","Shop delivered: orders","Shop delivered: Rs","We pay the seller: Rs","Seller delivered: orders","Seller delivered: Rs","Seller pays us: Rs","Our commission: Rs","To settle: we pay, Rs","To settle: seller pays, Rs"),
    ...L.map(x=>[x.name||"Seller",x.shopN,x.shopSales,x.pay,x.selfN,x.selfSales,x.owe,x.com,...net(x)]),
    B("Total",...["shopN","shopSales","pay","selfN","selfSales","owe","com"].map(sum),...[0,1].map(i=>L.reduce((a,x)=>a+net(x)[i],0)))
  ],[30,22,20,22,24,22,20,20,22,26]);
});

// ---------- the router calls this ----------
const scView=h=>{
  const isS=h.startsWith("s/"),isCo=h.startsWith("sco/");
  $("vSeller").hidden=!isS;$("vSCo").hidden=!isCo;$("vCakes").hidden=h!=="cakes";
  if(!isCo&&scDone)scDone=null;
  if(h.startsWith("admin")||h.startsWith("seller"))sellOld=true;
  scNeed();
  if(isS)scPage(h.slice(2));
  if(h==="cakes")scCakes();
  if(isCo)scCo(h.slice(4));
  if(h==="pack")drawSPack();
  if(h==="orders"){if(Array.isArray(soMine)){soCx=null;loadSOMine()}drawSOrd()}
  if(h==="admin/sellers"&&!$("vAdmS").hidden){soAdm=null;drawSOAdm();smRep=null;drawSMRep()}
  if(h==="home"||h==="")scHome();
};
const scDrawAll=()=>{scHome();drawCart();const h=location.hash.slice(1)||"home";
  if(h.startsWith("s/"))scPage(h.slice(2));if(h==="cakes")scCakes();if(h.startsWith("sco/"))scCo(h.slice(4));if(h==="pack")drawSPack()};

// ---------- demo (no server): the same rules as the server ----------
let soD=ldj("sordersDemo",[]);if(!Array.isArray(soD))soD=[];
const soDSave=()=>{try{localStorage.setItem("sordersDemo",JSON.stringify(soD))}catch(e){}};
const scDemo=(p,b)=>{
  const no=(err,field,http=400,x)=>({ok:false,err,field,http,...x}),me=Auth.me()?.key;
  const pub=({com,items,...o})=>({...o,items:items.map(i=>i.slice(0,7))});
  if(p==="/sellers")return scDemoList();
  if(p==="/admin/sorders")return{ok:true,orders:clone(soD)};
  if(p==="/admin/sorder/status"){const o=soD.find(x=>x.no===b.no);if(!o)return no("This order was not found.",null,404);
    if(o.status!==b.status){o.status=b.status;o.hist.push([b.status,Date.now()]);if(b.status===4)o.cby="shop";else delete o.cby;soDSave()}return{ok:true,order:clone(o)}}
  // seller panel orders and the admin money report (same rules as the server)
  const sDone=o=>{if(o.status!==3)return null;const h=(o.hist||[]).filter(x=>x[0]===3).pop();return h?h[1]:null};
  const sDue=o=>(o.items||[]).reduce((a,i)=>a+(+i[3]||0)*(+i[7]||0),0);
  const sSel=o=>{const v={no:o.no,date:o.date,day:o.day,area:o.area,deliver:o.deliver,status:o.status,cby:o.cby||"",done:sDone(o),
    items:(o.items||[]).map(i=>[i[1],i[2],i[3],i[7],i[5]||"",i[6]]),due:sDue(o)};
    if(o.deliver!=="shop")Object.assign(v,{name:o.name,phone:o.phone,addr:o.addr,pin:o.pin||null,note:o.note||"",fee:o.fee||0,total:o.total,com:o.com||0});return v};
  if(p.startsWith("/admin/seller/report")){const m=/^(\d{4})-(\d{2})$/.exec(new URLSearchParams(p.split("?")[1]||"").get("month")||"");
    if(!m||+m[2]<1||+m[2]>12)return no("Choose a month.");
    const SL=5.5*3600000,from=Date.UTC(+m[1],+m[2]-1,1)-SL,to=Date.UTC(+m[1],+m[2],1)-SL,per=new Map();
    for(const o of soD){const t=sDone(o);if(t==null||t<from||t>=to)continue;let x=per.get(o.seller);
      if(!x)per.set(o.seller,x={id:o.seller,name:(selD.sellers.find(z=>z.id===o.seller)||{}).name||o.sname||"",shopN:0,shopSales:0,pay:0,selfN:0,selfSales:0,owe:0,com:0});
      const com=+o.com||0;x.com+=com;
      if(o.deliver==="shop"){x.shopN++;x.shopSales+=+o.sub||0;x.pay+=sDue(o)}else{x.selfN++;x.selfSales+=+o.sub||0;x.owe+=com}}
    return{ok:true,month:m[0],sellers:[...per.values()].sort((a,b)=>a.name.localeCompare(b.name))}}
  if(p.startsWith("/seller/orders")||p==="/seller/order/status"){const sm=selD.sellers.find(x=>x.id===selMe);
    if(!sm)return no("Please log in again.",null,401,{seller:true});
    if(p.startsWith("/seller/orders")){const d=new Date(Date.now()+5.5*3600000),SL=5.5*3600000,q=/^(\d{4})-(\d{2})$/.exec(new URLSearchParams(p.split("?")[1]||"").get("month")||"");
      let y=d.getUTCFullYear(),mo=d.getUTCMonth()+1;if(q&&+q[2]>=1&&+q[2]<=12){y=+q[1];mo=+q[2]}
      const from=Date.UTC(y,mo-1,1)-SL,to=Date.UTC(y,mo,1)-SL,month={m:y+"-"+String(mo).padStart(2,"0"),shopN:0,pay:0,selfN:0,owe:0,sold:0};
      for(const o of soD){const t=o.seller===sm.id&&sDone(o);if(!t||t<from||t>=to)continue;month.sold+=sDue(o);if(o.deliver==="shop"){month.shopN++;month.pay+=sDue(o)}else{month.selfN++;month.owe+=+o.com||0}}
      return{ok:true,orders:soD.filter(o=>o.seller===sm.id).slice(0,100).map(sSel),month}}
    const o=soD.find(x=>x.no===b.no&&x.seller===sm.id);if(!o)return no("This order was not found.",null,404);
    const shop=o.deliver==="shop",st=b.status;
    if(!(shop?[1]:[1,2,3]).includes(st))return no("Choose a status.");
    if(o.status===st)return{ok:true,order:sSel(o)};
    if(o.status===3||o.status===4)return no(o.status===3?"This order is already delivered.":"This order was cancelled.",null,409,{reload:true});
    if(shop&&o.status>=2)return no("The shop has this order now.",null,409,{reload:true});
    if(st<o.status)return no("This order has moved on already.",null,409,{reload:true});
    o.hist.push([st,Date.now()]);o.status=st;soDSave();return{ok:true,order:sSel(o)}}
  if(!me)return no("Please log in again.",null,401,{restart:true});
  if(p==="/sorders/mine")return{ok:true,orders:soD.filter(o=>o.ph===me).map(pub)};
  if(p==="/sorder/cancel"){const o=soD.find(x=>x.no===b.no&&x.ph===me);if(!o)return no("This order was not found.",null,404);
    if(o.status!==0&&o.status!==4)return no("This order is already being made. Please call the shop to cancel it.",null,409,{reload:true});
    if(o.status===0){o.status=4;o.cby="customer";o.hist.push([4,Date.now()]);soDSave()}return{ok:true,order:pub(o)}}
  if(p==="/sorder"){
    const s=selD.sellers.find(x=>x.id===b.seller&&!x.hidden);if(!s)return no("This seller is not selling now. Please check your pack.",null,409,{reload:true});
    const items=[];let sub=0,com=0,lead=0;
    for(const[id,q,msg]of b.items){const r=selD.items.find(i=>i.id===id&&i.seller===s.id);
      if(!r||r.hidden)return no("An item in your pack is no longer sold. Please check your pack.",null,409,{reload:true});
      if(!r.stock)return no(`Sorry, ${r.name} is not available now. Please remove it from your pack.`,null,409,{reload:true});
      const pr=selPrice(r.price,s);items.push([r.id,r.name,r.size,q,pr,r.mode==="pre"?msg:"",r.mode,r.price]);sub+=q*pr;com+=q*(pr-r.price);if(r.mode==="pre")lead=Math.max(lead,r.lead)}
    const a=areas.find(x=>x.on&&x.name===b.area);if(!a)return no("Please choose your area again.","area");
    const deliver=sub>=selD.min?"shop":"seller",first=Math.max(lead,deliver==="shop"?scADays(areas.indexOf(a)):0),days=[];
    for(let i=first;i<=SO_DAYS;i++)days.push(scDay(Date.now(),i));
    if(!days.includes(b.day))return no("Please choose the day again.","day");
    const f=+site.freeOver||0,fee=f>0&&sub>=f?0:a.fee,total=sub+fee;
    if(b.total!==total)return no("Some prices changed. Please check the new total, then tap Place order again.","total",409,{reload:true});
    const o={no:"SL"+String(Math.floor(Math.random()*1e6)).padStart(6,"0"),date:Date.now(),name:b.name,phone:prof.phone,ph:me,seller:s.id,sname:s.name,items,sub,com,fee,total,area:a.name,addr:b.addr,pin:null,note:b.note,day:b.day,pay:SO_PAY,deliver,status:0,hist:[[0,Date.now()]]};
    soD.unshift(o);soD=soD.slice(0,300);soDSave();return{ok:true,order:pub(o)};
  }
  return no("Not found",null,404);
};
const scApi=async(p,b)=>LIVE?sapi(p,b):scDemo(p,b===undefined?{}:clone(b));
