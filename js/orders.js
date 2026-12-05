/* 6/11  js/orders.js
   Customer "My orders" page and the admin Orders page (status steps, packing list).
   All js files share the same names, so keep the order in index.html. */

// customer: my orders
const drawOrd=()=>{
  const me=Auth.me()?.key,my=me?orders.filter(o=>Auth.key(o.phone)===me):[];
  $("oCount").textContent=my.length?my.length+(my.length===1?" order":" orders"):"";
  $("oList").innerHTML=my.map(o=>{const w=WA(o),n=o.items.reduce((s,x)=>s+x[3],0);return`<article class="box ocard">
    <div class="ohead"><div><b>Order ${o.no}</b><small>${fmtT(o.date)} · ${n} items · ${rs(o.total)}</small></div><span class="ost s${o.status}">${ST[o.status]}</span></div>
    ${steps(o)}
    <p class="odel"><b>Delivery:</b> ${fmtDay(o.day)}, ${esc(o.slot)} · ${esc(o.area)}</p>
    ${drvCust(o)}
    <details class="wa"${o.status<3?" open":""}><summary>WhatsApp messages (${o.hist.length})</summary><div class="wam">${o.hist.map(([x,ts])=>`<div class="wab">${esc(w[x])}<small>${fmtS(ts)}</small></div>`).join("")}</div></details>
    <details><summary>Items (${o.items.length} products)</summary><div class="mini its">${o.items.map(([,nm,sz,q,pr])=>`<div><span>${q} × ${esc(nm)} <small>${esc(sz)}</small></span><span>${rs(q*pr)}</span></div>`).join("")}<div><span>Delivery fee</span><span>${o.fee?rs(o.fee):"Free"}</span></div></div></details>
    <div class="btns"><button type="button" class="ghost" data-again="${o.no}">Order again</button></div>
  </article>`}).join("")||`<div class="empty"><b>No orders yet</b>When you place an order, you can follow it here.<br><a href="#products" class="cta" style="margin-top:12px">Start shopping</a></div>`;
};
$("oList").addEventListener("click",e=>{const b=e.target.closest("[data-again]");if(!b)return;const o=orders.find(x=>x.no===b.dataset.again);if(!o)return;
  let a=0,sk=0;o.items.forEach(([id,,,q])=>{if(!byId(id)||isOut(id)){sk++;return}cart[id]=Math.min(MAXQ,(cart[id]||0)+q);a++});
  if(!a){toast("Sorry, these items are not available now.");return}
  drawCart();toast("Added "+a+" products to your pack"+(sk?" ("+sk+" not available)":""));location.hash="pack"});

// admin: orders
let aoF="todo";
const aoBadge=()=>{$("aoN").textContent=orders.filter(o=>o.status===0).length||""};
const aoIn=(o,k)=>k==="all"||(k==="todo"?o.status<3:o.status===+k);
const drawAO=()=>{
  const F=[["todo","To do"],["0","Placed"],["1","Packing"],["2","On the way"],["3","Delivered"],["all","All"]];
  $("aoF").innerHTML=F.map(([k,n])=>`<button type="button" class="chip" data-aof="${k}" aria-pressed="${aoF===k}">${n} (${orders.filter(o=>aoIn(o,k)).length})</button>`).join("");
  const nw=orders.filter(o=>o.status===0).length;$("aoCount").textContent=nw?nw+" new":"";aoBadge();
  $("aoList").innerHTML=orders.filter(o=>aoIn(o,aoF)).map(o=>{const n=o.items.reduce((s,x)=>s+x[3],0);return`<article class="box aocard" data-no="${o.no}">
    <div class="ohead"><div><b>${o.no}</b><small>${fmtT(o.date)}</small></div><span class="ost s${o.status}">${ST[o.status]}</span></div>
    ${steps(o)}
    <div class="mini aoinfo">
      <div><span>Customer</span><b>${esc(o.name)}<br>${esc(o.phone)}</b></div>
      <div><span>Address</span><b>${esc(o.addr)}, ${esc(o.area)}</b></div>
      ${o.note?`<div><span>Note</span><b>${esc(o.note)}</b></div>`:""}
      <div><span>Delivery</span><b>${fmtDay(o.day)}<br>${esc(o.slot)}</b></div>
      <div><span>Payment</span><b>${o.pay}</b></div>
      <div><span>Total</span><b>${rs(o.total)}</b></div>
    </div>
    ${aoDrv(o)}
    <details><summary>Items: ${o.items.length} products · ${n} items</summary><div class="mini its">${o.items.map(([,nm,sz,q])=>`<div><span>${esc(nm)} <small>${esc(sz)}</small></span><b>× ${q}</b></div>`).join("")}</div></details>
    <div class="btns">${o.status<3?`<button type="button" class="order" data-next>Move to: ${ST[o.status+1]}</button>`:""}<button type="button" class="ghost" data-print>Print packing list</button>${o.status>0?`<button type="button" class="ghost" data-back>Move back</button>`:""}</div>
  </article>`}).join("")||`<p class="hint">No orders here.</p>`;
};
const plHTML=o=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Packing list ${o.no}</title><style>body{font:14px/1.5 system-ui,sans-serif;margin:24px;color:#000}h1{font-size:20px;margin:0 0 2px}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #888;padding:6px 8px;text-align:left}.c{width:36px}.q{width:60px;text-align:center}.g{display:grid;grid-template-columns:110px 1fr;gap:2px 10px;margin-top:12px}.g span{color:#555}</style></head><body>
  <h1>Kadamalla · Packing list</h1><div>Order <b>${o.no}</b> · ${fmtT(o.date)}</div>
  <div class="g"><span>Customer</span><div><b>${esc(o.name)}</b> · ${esc(o.phone)}</div><span>Address</span><div>${esc(o.addr)}, ${esc(o.area)}</div>${o.note?`<span>Note</span><div>${esc(o.note)}</div>`:""}<span>Delivery</span><div>${fmtDay(o.day)}, ${esc(o.slot)}</div><span>Payment</span><div>${o.pay==="Cash on delivery"?`Cash on delivery: collect <b>${rs(o.total)}</b>`:o.pay+": paid online"}</div>${drvPL(o)}</div>
  <table><thead><tr><th class="c">✓</th><th>Product</th><th>Size</th><th class="q">Qty</th></tr></thead><tbody>${o.items.map(([,nm,sz,q])=>`<tr><td class="c"></td><td>${esc(nm)}</td><td>${esc(sz)}</td><td class="q"><b>${q}</b></td></tr>`).join("")}</tbody></table>
  <p>${o.items.length} products · ${o.items.reduce((s,x)=>s+x[3],0)} items · Total ${rs(o.total)}</p><p style="margin-top:28px">Packed by: ____________________ &nbsp; Checked by: ____________________</p></body></html>`;
const printPL=o=>{
  const fr=document.createElement("iframe");fr.setAttribute("aria-hidden","true");fr.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0";document.body.appendChild(fr);
  const d=fr.contentDocument;d.open();d.write(plHTML(o));d.close();
  setTimeout(()=>{try{fr.contentWindow.focus();fr.contentWindow.print()}catch(e){toast("Printing is not available here.")}setTimeout(()=>fr.remove(),60000)},150);
};
$("aoF").addEventListener("click",e=>{const b=e.target.closest("[data-aof]");if(!b)return;aoF=b.dataset.aof;drawAO();$("aoF").querySelector(`[data-aof="${aoF}"]`).focus()});
$("aoList").addEventListener("click",e=>{
  const b=e.target.closest("button"),c=e.target.closest("[data-no]");if(!b||!c)return;const o=orders.find(x=>x.no===c.dataset.no);if(!o)return;
  if(b.hasAttribute("data-print")){printPL(o);return}
  if(b.hasAttribute("data-next")&&o.status<3){o.status++;o.hist.push([o.status,Date.now()]);saveO();drawAO();toast("WhatsApp sent to "+o.phone+": "+ST[o.status]+" (demo)")}
  else if(b.hasAttribute("data-back")&&o.status>0){o.status--;o.hist=o.hist.filter(([x])=>x<=o.status);saveO();drawAO();toast(o.no+" moved back to "+ST[o.status])}
  else return;
  const card=$("aoList").querySelector(`[data-no="${o.no}"]`);(card?.querySelector("[data-next]")||card?.querySelector("[data-print]")||$("aoF").querySelector('[aria-pressed="true"]')).focus();
});
