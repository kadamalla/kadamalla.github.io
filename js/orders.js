/* 6/12  js/orders.js
   Customer "My orders" page and the admin Orders page (status steps, packing list).
   Demo site: orders are saved in this browser. Real shop (LIVE): they come from
   the shop server (mineO / admO in live.js).
   All js files share the same names, so keep the order in index.html. */

// customer: my orders
const drawOrd=()=>{
  if(LIVE&&!mineO){$("oCount").textContent="";$("oList").innerHTML=`<p class="hint">Loading your orders…</p>`;loadMine();return}
  const me=Auth.me()?.key,my=LIVE?mineO:me?orders.filter(o=>Auth.key(o.phone)===me):[];
  $("oCount").textContent=my.length?my.length+(my.length===1?" order":" orders"):"";
  $("oList").innerHTML=my.map(o=>{const w=WA(o),n=o.items.reduce((s,x)=>s+x[3],0);return`<article class="box ocard">
    <div class="ohead"><div><b>Order ${o.no}</b><small>${fmtT(o.date)} · ${n} items · ${rs(o.total)}</small></div><span class="ost s${o.status}">${ST[o.status]}</span></div>
    ${steps(o)}
    <p class="odel"><b>Delivery:</b> ${fmtDay(o.day)}, ${esc(o.slot)} · ${esc(o.area)}</p>
    ${drvCust(o)+(LIVE?"":`<details class="wa"${o.status<3?" open":""}><summary>WhatsApp messages (${o.hist.length})</summary><div class="wam">${o.hist.map(([x,ts])=>`<div class="wab">${esc(w[x])}<small>${fmtS(ts)}</small></div>`).join("")}</div></details>`)}
    ${pkTxt(o)?`<p class="odel"><b>Ready packs:</b> ${pkTxt(o)}</p>`:""}
    <details><summary>Items (${o.items.length} products)</summary><div class="mini its">${o.items.map(([,nm,sz,q,pr])=>`<div><span>${q} × ${esc(nm)} <small>${esc(sz)}</small></span><span>${rs(q*pr)}</span></div>`).join("")}<div><span>Delivery fee</span><span>${o.fee?rs(o.fee):"Free"}</span></div></div></details>
    <div class="btns"><button type="button" class="ghost" data-again="${o.no}">Order again</button></div>
  </article>`}).join("")||`<div class="empty"><b>No orders yet</b>When you place an order, you can follow it here.<br><a href="#products" class="cta" style="margin-top:12px">Start shopping</a></div>`;
};
$("oList").addEventListener("click",e=>{
  if(e.target.closest("[data-oretry]")){drawOrd();return}
  const b=e.target.closest("[data-again]");if(!b)return;const o=(LIVE?mineO||[]:orders).find(x=>x.no===b.dataset.again);if(!o)return;
  let a=0,sk=0;o.items.forEach(([id,,,q])=>{if(!byId(id)||isOut(id)){sk++;return}cart[id]=Math.min(MAXQ,(cart[id]||0)+q);a++});
  if(!a){toast("Sorry, these items are not available now.");return}
  drawCart();toast("Added "+a+" products to your pack"+(sk?" ("+sk+" not available)":""));location.hash="pack"});

// admin: orders
let aoF="todo",aoCx=null,aoBusy=null;   // aoCx: the order waiting for a 2nd tap on Cancel; aoBusy: the order being saved
const aoAll=()=>LIVE?admO||[]:orders;
const aoBadge=()=>{$("aoN").textContent=aoAll().filter(o=>o.status===0).length||""};
const aoIn=(o,k)=>k==="all"||(k==="todo"?o.status<3:o.status===+k);
const drawAO=()=>{
  const F=[["todo","To do"],["0","Placed"],["1","Packing"],["2","On the way"],["3","Delivered"],["4","Cancelled"],["all","All"]];
  if(LIVE&&!admO){$("aoF").innerHTML="";$("aoCount").textContent="";$("aoList").innerHTML=`<p class="hint">Loading orders…</p>`;loadAdmO();return}
  const all=aoAll();
  $("aoF").innerHTML=F.map(([k,n])=>`<button type="button" class="chip" data-aof="${k}" aria-pressed="${aoF===k}">${n} (${all.filter(o=>aoIn(o,k)).length})</button>`).join("");
  const nw=all.filter(o=>o.status===0).length;$("aoCount").textContent=nw?nw+" new":"";aoBadge();
  $("aoList").innerHTML=all.filter(o=>aoIn(o,aoF)).map(o=>{const n=o.items.reduce((s,x)=>s+x[3],0);return`<article class="box aocard" data-no="${o.no}">
    <div class="ohead"><div><b>${o.no}</b><small>${fmtT(o.date)}</small></div><span class="ost s${o.status}">${ST[o.status]}</span></div>
    ${steps(o)}
    <div class="mini aoinfo">
      <div><span>Customer</span><b>${esc(o.name)}<br>${esc(o.phone)}</b></div>
      <div><span>Address</span><b>${esc(o.addr)}, ${esc(o.area)}</b></div>
      ${o.note?`<div><span>Note</span><b>${esc(o.note)}</b></div>`:""}
      <div><span>Delivery</span><b>${fmtDay(o.day)}<br>${esc(o.slot)}</b></div>
      <div><span>Payment</span><b>${esc(o.pay)}</b></div>
      <div><span>Total</span><b>${rs(o.total)}</b></div>
      ${pkTxt(o)?`<div><span>Ready packs</span><b>${pkTxt(o)}</b></div>`:""}
    </div>
    ${aoDrv(o)}
    <details><summary>Items: ${o.items.length} products · ${n} items</summary><div class="mini its">${o.items.map(([,nm,sz,q])=>`<div><span>${esc(nm)} <small>${esc(sz)}</small></span><b>× ${q}</b></div>`).join("")}</div></details>
    ${aoBtns(o)}
  </article>`}).join("")||`<p class="hint">No orders here.</p>`;
};
// the buttons of one order (WhatsApp and Call only on the real shop: they open WhatsApp or the phone, nothing is sent by itself)
const aoBtns=o=>{const s=o.status,dis=aoBusy===o.no?" disabled":"",wa=LIVE&&waLink(o),tel=LIVE&&telLink(o);
  return`<div class="btns">${s<3?`<button type="button" class="order" data-next${dis}>Move to: ${ST[s+1]}</button>`:""}${s===4?`<button type="button" class="order" data-undo${dis}>Undo cancel</button>`:""}${wa?`<a class="ghost aowa" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>`:""}${tel?`<a class="ghost" href="${tel}">Call</a>`:""}<button type="button" class="ghost" data-print>Print packing list</button>${s>0&&s<4?`<button type="button" class="ghost" data-back${dis}>Move back</button>`:""}${s<3?`<button type="button" class="ghost aocx${aoCx===o.no?" sure":""}" data-cx${dis}>${aoCx===o.no?"Tap again to cancel":"Cancel order"}</button>`:""}</div>`};
// the status steps an order went through (same rules as the shop server)
const histTo=(o,to)=>{const ms=Date.now();
  if(to===4)o.hist.push([4,ms]);
  else if(o.status===4||to<o.status)o.hist=o.hist.filter(([x])=>x<=to);
  else for(let x=o.status+1;x<=to;x++)o.hist.push([x,ms]);
  o.status=to;
};
const aoMsg=(o,to)=>to===4?o.no+" was cancelled":o.no+" moved to: "+ST[to];
// change an order's status (real shop: on the server; demo: in this browser)
const aoSet=async(o,to)=>{
  aoCx=null;
  if(!LIVE){
    const fwd=to<4&&to>o.status&&o.status<4;histTo(o,to);saveO();aoRedraw();
    toast(fwd?"WhatsApp sent to "+o.phone+": "+ST[to]+" (demo)":aoMsg(o,to));return;
  }
  aoBusy=o.no;aoRedraw();
  const j=await sapi("/admin/order/status",{no:o.no,from:o.status,status:to});aoBusy=null;
  if(j.ok){const i=admO?admO.findIndex(x=>x.no===o.no):-1;if(i>=0)admO[i]=j.order;aoRedraw();toast(aoMsg(j.order,to)+(to<4?". Tap WhatsApp to tell the customer.":""));return}
  if(admFail(j))return;
  toast(j.err);aoRedraw();if(j.reload)loadAdmO();
};
const plHTML=o=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Packing list ${o.no}</title><style>body{font:14px/1.5 system-ui,sans-serif;margin:24px;color:#000}h1{font-size:20px;margin:0 0 2px}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #888;padding:6px 8px;text-align:left}.c{width:36px}.q{width:60px;text-align:center}.g{display:grid;grid-template-columns:110px 1fr;gap:2px 10px;margin-top:12px}.g span{color:#555}</style></head><body>
  <h1>Kadamalla · Packing list</h1><div>Order <b>${o.no}</b> · ${fmtT(o.date)}</div>
  <div class="g"><span>Customer</span><div><b>${esc(o.name)}</b> · ${esc(o.phone)}</div><span>Address</span><div>${esc(o.addr)}, ${esc(o.area)}</div>${o.note?`<span>Note</span><div>${esc(o.note)}</div>`:""}<span>Delivery</span><div>${fmtDay(o.day)}, ${esc(o.slot)}</div><span>Payment</span><div>${o.pay==="Cash on delivery"?`Cash on delivery: collect <b>${rs(o.total)}</b>`:esc(o.pay)+": paid online"}</div>${drvPL(o)}</div>
  <table><thead><tr><th class="c">✓</th><th>Product</th><th>Size</th><th class="q">Qty</th></tr></thead><tbody>${o.items.map(([,nm,sz,q])=>`<tr><td class="c"></td><td>${esc(nm)}</td><td>${esc(sz)}</td><td class="q"><b>${q}</b></td></tr>`).join("")}</tbody></table>
  <p>${o.items.length} products · ${o.items.reduce((s,x)=>s+x[3],0)} items · Total ${rs(o.total)}</p><p style="margin-top:28px">Packed by: ____________________ &nbsp; Checked by: ____________________</p></body></html>`;
const printPL=o=>{
  const fr=document.createElement("iframe");fr.setAttribute("aria-hidden","true");fr.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0";document.body.appendChild(fr);
  const d=fr.contentDocument;d.open();d.write(plHTML(o));d.close();
  setTimeout(()=>{try{fr.contentWindow.focus();fr.contentWindow.print()}catch(e){toast("Printing is not available here.")}setTimeout(()=>fr.remove(),60000)},150);
};
$("aoF").addEventListener("click",e=>{const b=e.target.closest("[data-aof]");if(!b)return;aoF=b.dataset.aof;drawAO();$("aoF").querySelector(`[data-aof="${aoF}"]`).focus()});
$("aoList").addEventListener("click",e=>{
  if(e.target.closest("[data-aoretry]")){drawAO();return}
  const b=e.target.closest("button"),c=e.target.closest("[data-no]");if(!b||!c||b.disabled)return;const o=aoAll().find(x=>x.no===c.dataset.no);if(!o)return;
  if(b.hasAttribute("data-print")){printPL(o);return}
  if(aoBusy)return;
  const s=o.status;
  if(b.hasAttribute("data-next")&&s<3)aoSet(o,s+1);
  else if(b.hasAttribute("data-back")&&s>0&&s<4)aoSet(o,s-1);
  else if(b.hasAttribute("data-undo")&&s===4)aoSet(o,Math.max(0,...o.hist.filter(([x])=>x<4).map(([x])=>x)));
  else if(b.hasAttribute("data-cx")&&s<3){if(aoCx===o.no)aoSet(o,4);else{aoCx=o.no;aoRedraw()}}
});
// a tap anywhere else cancels the "Tap again to cancel"
document.addEventListener("click",e=>{if(aoCx&&!e.target.closest("[data-cx]")){aoCx=null;if(!$("vAdmO").hidden)aoRedraw()}},true);
