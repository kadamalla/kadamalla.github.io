/* 7/13  js/orders.js
   Customer "My orders" page and the admin Orders page (status steps, packing list).
   Demo site: orders are saved in this browser. Real shop (LIVE): they come from
   the shop server (mineO / admO in live.js).
   All js files share the same names, so keep the order in index.html. */

// the money part of an order (items total is after the offers; "You saved" is only to show)
const sumRows=o=>(o.disc>0?`<div class="save"><span>You saved (offers)</span><span>${rs(o.disc)}</span></div>`:"")+
  `<div><span>Delivery fee</span><span>${o.fee?rs(o.fee):"Free"}</span></div>`+
  (o.wuse>0?`<div><span>Paid from wallet${o.status===4?" (given back)":""}</span><span>− ${rsC(o.wuse)}</span></div>`:"")+
  `<div class="tot"><span>Total</span><span>${rs(o.total)}</span></div>`+
  (o.wal>0&&o.status!==4?`<div class="save"><span>${o.status===3?"Added to your wallet":"To your wallet after delivery"}</span><span>${rsC(o.wal)}</span></div>`:"");
// the shop changed the items of this order
const edNote=o=>Array.isArray(o.ed)&&o.ed.length&&o.was!=null?`<p class="oedit">The shop changed your items on ${fmtT(o.ed[o.ed.length-1])}. New total ${rs(o.total)} (was ${rs(o.was)}).</p>`:"";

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
    ${edNote(o)}<details><summary>Items (${o.items.length} products)</summary><div class="mini its">${o.items.map(([,nm,sz,q,pr,od])=>`<div><span>${q} × ${esc(nm)} <small>${esc(sz)}</small></span><span>${od>pr?`<s>${rs(q*od)}</s> `:""}${rs(q*pr)}</span></div>`).join("")}${sumRows(o)}</div></details>
    <div class="btns"><button type="button" class="ghost" data-again="${o.no}">Order again</button>${o.status===0?`<button type="button" class="ghost aocx${ocx===o.no?" sure":""}" data-ocx="${o.no}"${ocBusy?" disabled":""}>${ocx===o.no?"Tap again to cancel":"Cancel order"}</button>`:""}</div>
    ${o.status===4&&o.cby==="customer"?`<p class="odel">You cancelled this order.</p>`:""}
  </article>`}).join("")||`<div class="empty"><b>No orders yet</b>When you place an order, you can follow it here.<br><a href="#products" class="cta" style="margin-top:12px">Start shopping</a></div>`;
};
$("oList").addEventListener("click",e=>{
  if(e.target.closest("[data-oretry]")){drawOrd();return}
  const cx=e.target.closest("[data-ocx]");if(cx){custCx(cx.dataset.ocx);return}
  const b=e.target.closest("[data-again]");if(!b)return;const o=(LIVE?mineO||[]:orders).find(x=>x.no===b.dataset.again);if(!o)return;
  let a=0,sk=0;o.items.forEach(([id,,,q])=>{if(!byId(id)||isOut(id)){sk++;return}cart[id]=Math.min(maxQ(id),(cart[id]||0)+q);a++});
  if(!a){toast("Sorry, these items are not available now.");return}
  drawCart();toast("Added "+a+" products to your pack"+(sk?" ("+sk+" not available)":""));location.hash="pack"});

// the customer cancels: only while the order is still "Placed" (tap twice). Stock goes back.
let ocx=null,ocBusy=false;
const custCx=async no=>{
  if(ocBusy)return;
  if(ocx!==no){ocx=no;drawOrd();document.querySelector(`[data-ocx="${no}"]`)?.focus();return}
  ocx=null;
  if(!LIVE){const o=orders.find(x=>x.no===no);if(!o||o.status!==0){drawOrd();return}
    histTo(o,4);o.cby="customer";(o.stk||[]).forEach(([id,q])=>{if(stkOf(id)!==null)pstk[id]=stkOf(id)+q});o.stk=[];svj("pstk",pstk);saveO();drawOrd();drawGrid();drawHP();
    toast("Order "+no+" was cancelled.");return}
  ocBusy=true;drawOrd();
  const j=await sapi("/order/cancel",{no});ocBusy=false;
  if(j.ok){const i=mineO?mineO.findIndex(x=>x.no===no):-1;if(i>=0)mineO[i]=j.order;drawOrd();toast("Order "+no+" was cancelled.");liveLoad();return}
  if(j.restart){await Auth.out();toast("Please log in again.");location.hash="login";return}
  toast(j.err||"Could not cancel. Please try again.");mineO=null;drawOrd();
};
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
      ${o.wuse>0?`<div><span>Paid from wallet</span><b>− ${rsC(o.wuse)}${o.status===4?" (given back)":""}</b></div>`:""}
      <div><span>Total</span><b>${rs(o.total)}${o.was!=null&&o.was!==o.total?` <small>(was ${rs(o.was)})</small>`:""}</b></div>
      ${o.status===4&&o.cby==="customer"?`<div><span>Cancelled</span><b>By the customer</b></div>`:""}
      ${o.disc>0?`<div><span>Offers saved</span><b>${rs(o.disc)}</b></div>`:""}
      ${o.wal>0?`<div><span>Wallet money</span><b>${rsC(o.wal)} ${o.status===3?"(given)":o.status===4?"(not given)":"(after delivery)"}</b></div>`:""}
      ${pkTxt(o)?`<div><span>Ready packs</span><b>${pkTxt(o)}</b></div>`:""}
    </div>
    ${aoDrv(o)}
    ${aoEd&&aoEd.no===o.no&&o.status<3?edHTML(o):`<details><summary>Items: ${o.items.length} products · ${n} items</summary><div class="mini its">${o.items.map(([,nm,sz,q])=>`<div><span>${esc(nm)} <small>${esc(sz)}</small></span><b>× ${q}</b></div>`).join("")}</div></details>
    ${aoBtns(o)}`}
  </article>`}).join("")||`<p class="hint">No orders here.</p>`;
};
// the buttons of one order (WhatsApp and Call only on the real shop: they open WhatsApp or the phone, nothing is sent by itself)
const aoBtns=o=>{const s=o.status,dis=aoBusy===o.no?" disabled":"",wa=LIVE&&waLink(o),tel=LIVE&&telLink(o);
  return`<div class="btns">${s<3?`<button type="button" class="order" data-next${dis}>Move to: ${ST[s+1]}</button>`:""}${s===4?`<button type="button" class="order" data-undo${dis}>Undo cancel</button>`:""}${wa?`<a class="ghost aowa" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>`:""}${tel?`<a class="ghost" href="${tel}">Call</a>`:""}${s<3?`<button type="button" class="ghost" data-edit${dis}>Edit items</button>`:""}<button type="button" class="ghost" data-print>Print bill</button>${s>0&&s<4?`<button type="button" class="ghost" data-back${dis}>Move back</button>`:""}${s<3?`<button type="button" class="ghost aocx${aoCx===o.no?" sure":""}" data-cx${dis}>${aoCx===o.no?"Tap again to cancel":"Cancel order"}</button>`:""}</div>`};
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
    const fwd=to<4&&to>o.status&&o.status<4;let mv=false;
    if(to===4&&o.status!==4){(o.stk||[]).forEach(([id,q])=>{if(stkOf(id)!==null)pstk[id]=stkOf(id)+q});mv=!!(o.stk||[]).length;o.stk=[]}
    else if(o.status===4&&to<4){
      const sh=o.items.find(([id,,,q])=>stkOf(id)!==null&&q>stkOf(id));
      if(sh){toast("Not enough stock of "+sh[1]+" ("+stkOf(sh[0])+" left). Add stock first, or change the items.");return}
      o.stk=o.items.filter(([id])=>stkOf(id)!==null).map(([id,,,q])=>{pstk[id]=stkOf(id)-q;return[id,q]});mv=!!o.stk.length}
    if(mv){svj("pstk",pstk);drawGrid();drawHP()}
    histTo(o,to);saveO();aoRedraw();
    toast(fwd?"WhatsApp sent to "+o.phone+": "+ST[to]+" (demo)":aoMsg(o,to));return;
  }
  aoBusy=o.no;aoRedraw();
  const j=await sapi("/admin/order/status",{no:o.no,from:o.status,status:to});aoBusy=null;
  if(j.ok){const i=admO?admO.findIndex(x=>x.no===o.no):-1;if(i>=0)admO[i]=j.order;aoRedraw();toast(aoMsg(j.order,to)+(to<4?". Tap WhatsApp to tell the customer.":""));return}
  if(admFail(j))return;
  toast(j.err);aoRedraw();if(j.reload)loadAdmO();
};
// the bill and packing list (printed; it goes with the order)
const plHTML=o=>{const sub=o.sub??o.total-(o.fee||0),n=o.items.reduce((s,x)=>s+x[3],0),cod=o.pay==="Cash on delivery",r=(a,b,c="")=>`<tr${c}><td colspan="5" class="n">${a}</td><td class="n">${b}</td></tr>`;
  return`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Bill ${o.no}</title><style>body{font:14px/1.5 system-ui,sans-serif;margin:24px;color:#000}h1{font-size:20px;margin:0 0 2px}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #888;padding:6px 8px;text-align:left}.c{width:36px}.q{width:50px;text-align:center}.n{text-align:right;white-space:nowrap}s{color:#666}tfoot td{border:0;padding:3px 8px}tfoot .t td{font-size:16px;font-weight:700;border-top:2px solid #000;padding-top:6px}.g{display:grid;grid-template-columns:110px 1fr;gap:2px 10px;margin-top:12px}.g span{color:#555}</style></head><body>
  <h1>Kadamalla · Bill &amp; packing list</h1><div>Order <b>${o.no}</b> · ${fmtT(o.date)}</div>
  <div class="g"><span>Customer</span><div><b>${esc(o.name)}</b> · ${esc(o.phone)}</div><span>Address</span><div>${esc(o.addr)}, ${esc(o.area)}</div>${o.note?`<span>Note</span><div>${esc(o.note)}</div>`:""}<span>Delivery</span><div>${fmtDay(o.day)}, ${esc(o.slot)}</div><span>Payment</span><div>${cod?`Cash on delivery: collect <b>${rs(o.total)}</b>`:esc(o.pay)+": paid online"}</div>${drvPL(o)}</div>
  <table><thead><tr><th class="c">✓</th><th>Product</th><th>Size</th><th class="q">Qty</th><th class="n">Price</th><th class="n">Amount</th></tr></thead><tbody>${o.items.map(([,nm,sz,q,pr,od])=>`<tr><td class="c"></td><td>${esc(nm)}</td><td>${esc(sz)}</td><td class="q"><b>${q}</b></td><td class="n">${od>pr?`<s>${rs(od)}</s> `:""}${rs(pr)}</td><td class="n">${rs(q*pr)}</td></tr>`).join("")}</tbody>
  <tfoot>${r(`Items total (${o.items.length} products · ${n} items)`,rs(sub))}${o.disc>0?r("You saved with offers (already taken off)",rs(o.disc)):""}${r("Delivery fee",o.fee?rs(o.fee):"Free")}${o.wuse>0?r("Paid from customer's wallet","− "+rsC(o.wuse)):""}${r(cod?"Total (cash to collect)":"Total",rs(o.total),' class="t"')}</tfoot></table>
  ${o.was!=null&&o.was!==o.total?`<p>The shop changed the items. The total was ${rs(o.was)} when the customer ordered.</p>`:""}<p style="margin-top:28px">Packed by: ____________________ &nbsp; Checked by: ____________________</p></body></html>`};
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
  if(b.hasAttribute("data-edit")&&s<3){aoCx=null;aoEd={no:o.no,its:o.items.map(x=>[x[0],x[3]])};edDraw(`[data-no="${o.no}"] .aoed h3`);return}
  if(aoEd&&aoEd.no===o.no){
    const its=aoEd.its,i=its.findIndex(x=>String(x[0])===b.dataset.ei);
    if(b.hasAttribute("data-eq")&&i>=0){its[i][1]=Math.max(1,Math.min(MAXQ,its[i][1]+(+b.dataset.eq)));edDraw(edSel(o,b));return}
    if(b.hasAttribute("data-erm")&&i>=0){if(its.length<2){toast("Keep at least one item. To stop the order, tap Cancel order.");return}its.splice(i,1);edDraw(`[data-no="${o.no}"] .aoed h3`);return}
    if(b.hasAttribute("data-ecan")){aoEd=null;edDraw(`[data-no="${o.no}"] [data-edit]`);return}
    if(b.hasAttribute("data-esave")){aoEdSave(o);return}
  }
  if(b.hasAttribute("data-next")&&s<3)aoSet(o,s+1);
  else if(b.hasAttribute("data-back")&&s>0&&s<4)aoSet(o,s-1);
  else if(b.hasAttribute("data-undo")&&s===4)aoSet(o,Math.max(0,...o.hist.filter(([x])=>x<4).map(([x])=>x)));
  else if(b.hasAttribute("data-cx")&&s<3){if(aoCx===o.no)aoSet(o,4);else{aoCx=o.no;aoRedraw()}}
});
// a tap anywhere else cancels the "Tap again to cancel"
document.addEventListener("click",e=>{if(aoCx&&!e.target.closest("[data-cx]")){aoCx=null;if(!$("vAdmO").hidden)aoRedraw()}},true);

// ---------- admin: change an order's items (a product is out, or the customer called) ----------
// Items already in the order keep their price; new items get today's price.
// The delivery fee follows the same rule as when it was ordered (same as the shop server).
let aoEd=null;   // {no, its:[[id,qty]]} the order being changed
const aoTyping=()=>!!document.activeElement?.closest?.(".aoed");   // do not draw again while the admin types
const edCalc=(o,its)=>{
  const was=new Map(o.items.map(x=>[x[0],x]));let sub=0,disc=0;
  const items=its.map(([id,q])=>{let it=was.get(id);
    if(it)it=[it[0],it[1],it[2],q,it[4],it[5]||0,it[6]||0];
    else{const p=byId(id);if(!p)return null;it=[p.id,fullN(p),p.size,q,p.price,p.old>p.price?p.old:0,+p.wal||0]}
    sub+=q*it[4];if(it[5]>it[4])disc+=q*(it[5]-it[4]);return it}).filter(Boolean);
  const ok=n=>Number.isInteger(n)&&n>=0;
  const base=ok(o.areaFee)?o.areaFee:o.fee||(areas.find(a=>a.name===o.area)||{}).fee||0,free=ok(o.freeOver)?o.freeOver:+site.freeOver||0;
  const fee=free>0&&sub>=free?0:base;
  // wallet money used stays, but not more than the new bill (the server gives the rest back)
  const wuse=Math.min(+o.wuse||0,(sub+fee)*100);
  return{items,sub,disc,fee,wuse,total:sub+fee-wuse/100,base,free};
};
const edSum=(o,r)=>`<div><span>Items total</span><b>${rs(r.sub)}</b></div>${r.disc>0?`<div class="save"><span>Offers saved</span><span>${rs(r.disc)}</span></div>`:""}<div><span>Delivery fee</span><b>${r.fee?rs(r.fee):"Free"}</b></div>${r.wuse>0?`<div><span>Paid from wallet</span><b>− ${rsC(r.wuse)}</b></div>`:""}<div class="tot"><span>New total</span><span>${rs(r.total)}${r.total!==o.total?` <small>(was ${rs(o.total)})</small>`:""}</span></div>`;
const edHTML=o=>{
  const r=edCalc(o,aoEd.its),inO=new Set(aoEd.its.map(x=>x[0])),busy=aoBusy===o.no,dis=busy?" disabled":"";
  const add=P.filter(p=>!inO.has(p.id)&&!isOut(p.id)).sort((a,b)=>a.name.localeCompare(b.name));
  return`<div class="aoed"><h3 tabindex="-1">Edit items</h3><p class="hint">Items already in the order keep their price. New items get today's price.</p>
  ${r.items.map(([id,nm,sz,q,pr])=>`<div class="aoer"><span class="aoen"><b>${esc(nm)}</b> <small>${esc(sz)} · ${rs(pr)} each</small></span>
    <div class="qty"><button type="button" data-eq="-1" data-ei="${id}" aria-label="One less ${esc(nm)}"${q<=1||busy?" disabled":""}>−</button><input type="number" inputmode="numeric" min="1" max="${MAXQ}" value="${q}" data-eqi="${id}" aria-label="${esc(nm)} quantity"${dis}><button type="button" data-eq="1" data-ei="${id}" aria-label="One more ${esc(nm)}"${q>=MAXQ||busy?" disabled":""}>+</button></div>
    <b class="aoel" data-el="${id}">${rs(q*pr)}</b><button type="button" class="rm" data-erm data-ei="${id}"${dis}>Remove</button></div>`).join("")}
  ${add.length?`<label class="f aoeadd">Add a product<select data-esel${dis}><option value="">Choose a product…</option>${add.map(p=>`<option value="${p.id}">${esc(fullN(p))} ${esc(p.size)} · ${rs(p.price)}</option>`).join("")}</select></label>`:""}
  <div class="mini aoesum">${edSum(o,r)}</div>
  <div class="btns"><button type="button" class="order" data-esave${dis}>${busy?"Saving…":"Save items"}</button><button type="button" class="ghost" data-ecan${dis}>Cancel</button></div></div>`;
};
const edSel=(o,b)=>`[data-no="${o.no}"] [data-eq="${b.dataset.eq}"][data-ei="${b.dataset.ei}"]`;
const edDraw=sel=>{drawAO();const e=sel&&$("aoList").querySelector(sel);if(e&&!e.disabled)e.focus();else if(e)e.closest(".aoer")?.querySelector("[data-eqi]")?.focus()};
// typing a quantity: only the amounts change (drawing again would lose the next tap)
const edLive=c=>{
  const o=aoAll().find(x=>x.no===aoEd.no);if(!o)return;const r=edCalc(o,aoEd.its);
  r.items.forEach(it=>{const l=c.querySelector(`[data-el="${it[0]}"]`);if(l)l.textContent=rs(it[3]*it[4]);
    const m=c.querySelector(`[data-eq="-1"][data-ei="${it[0]}"]`);if(m)m.disabled=it[3]<=1;const p=c.querySelector(`[data-eq="1"][data-ei="${it[0]}"]`);if(p)p.disabled=it[3]>=MAXQ});
  const s=c.querySelector(".aoesum");if(s)s.innerHTML=edSum(o,r);
};
const edCard=e=>{const c=e.target.closest("[data-no]");return aoEd&&c&&c.dataset.no===aoEd.no?c:null};
$("aoList").addEventListener("input",e=>{
  const i=e.target.closest("[data-eqi]"),c=i&&edCard(e);if(!c)return;
  const it=aoEd.its.find(x=>String(x[0])===i.dataset.eqi),v=Math.round(+i.value);if(!it||!(v>=1))return;
  it[1]=Math.min(MAXQ,v);edLive(c);
});
$("aoList").addEventListener("change",e=>{
  const c=edCard(e);if(!c)return;
  const i=e.target.closest("[data-eqi]");
  if(i){const it=aoEd.its.find(x=>String(x[0])===i.dataset.eqi);if(it)i.value=it[1];edLive(c);return}
  const s=e.target.closest("[data-esel]");if(!s)return;
  const id=+s.value;if(!id)return;
  if(!aoEd.its.some(x=>x[0]===id))aoEd.its.push([id,1]);
  edDraw(`[data-no="${aoEd.no}"] [data-eqi="${id}"]`);
});
const aoEdSave=async o=>{
  const its=aoEd.its.map(x=>[...x]),r=edCalc(o,its);
  const same=r.items.length===o.items.length&&r.items.every((x,i)=>o.items[i][0]===x[0]&&o.items[i][3]===x[3]);
  if(same){aoEd=null;edDraw(`[data-no="${o.no}"] [data-edit]`);toast("No changes.");return}
  if(!LIVE){
    const tk=new Map((o.stk||[]).map(([id,q])=>[id,q])),oq=new Map(o.items.map(x=>[x[0],x[3]])),nq=new Map(r.items.map(x=>[x[0],x[3]])),mv=[],stk=[];
    for(const id of new Set([...nq.keys(),...tk.keys()])){
      const was=tk.get(id)||0,s=stkOf(id),now=s!==null?Math.max(0,was+(nq.get(id)||0)-(oq.get(id)||0)):0;
      if(s!==null&&now-was>s){toast("Only "+s+" more of "+(byId(id)?.name||"this item")+" in stock.");return}
      if(s!==null&&now!==was)mv.push([id,was-now]);if(now)stk.push([id,now])}
    mv.forEach(([id,d])=>{pstk[id]=stkOf(id)+d});o.stk=stk;if(mv.length){svj("pstk",pstk);drawGrid();drawHP()}
    const ic={};r.items.forEach(([id])=>{const c=+(o.ic&&o.ic[id])||+pcost[id]||0;if(c>0)ic[id]=c});o.ic=ic;
    if(o.was==null)o.was=o.total;o.ed=[...(Array.isArray(o.ed)?o.ed:[]),Date.now()].slice(-20);
    Object.assign(o,{items:r.items,sub:r.sub,disc:r.disc,fee:r.fee,total:r.total,areaFee:r.base,freeOver:r.free});
    saveO();aoEd=null;edDraw(`[data-no="${o.no}"] [data-edit]`);toast("Saved. New total "+rs(o.total)+" (demo)");return;
  }
  aoBusy=o.no;aoRedraw();
  const j=await sapi("/admin/order/items",{no:o.no,from:o.status,items:its});aoBusy=null;
  if(j.ok){const i=admO?admO.findIndex(x=>x.no===o.no):-1;if(i>=0)admO[i]=j.order;aoEd=null;edDraw(`[data-no="${o.no}"] [data-edit]`);
    toast("Saved. New total "+rs(j.order.total)+". Tap WhatsApp to tell the customer.");return}
  if(admFail(j))return;
  toast(j.err);if(j.reload){aoEd=null;loadAdmO()}aoRedraw();
};

// ---------- admin: report (sales, profit, the cash each driver collected) ----------
// Real shop: the server works it out from every order (/api/admin/report). Demo: worked out here the same way.
let arP="today",arR=null,arK="",arSeq=0,arGot=null,arBusy=false,arLast=null,arRs=false;
const AR_P=[["today","Today"],["7","Last 7 days"],["month","This month"],["all","All"]];
const arFrom=k=>{if(k==="all")return 0;const d=new Date();d.setHours(0,0,0,0);if(k==="7")d.setDate(d.getDate()-6);else if(k==="month")d.setDate(1);return d.getTime()};
const doneAt=o=>{let t=0;for(const[x,ts]of o.hist||[])if(x===3)t=ts;return t||o.date};   // when it was delivered
const arTbl=(head,rows,foot)=>{const td=(c,i,t="td")=>`<${t}${i?' class="n"':""}>${c}</${t}>`;
  return`<table class="artb"><thead><tr>${head.map((c,i)=>td(c,i,"th")).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>td(c,i)).join("")}</tr>`).join("")}</tbody>${foot?`<tfoot><tr>${foot.map((c,i)=>td(c,i)).join("")}</tr></tfoot>`:""}</table>`};
const arDay=t=>{const d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
// demo: the same numbers the server gives
const arCalc=(all,from)=>{
  const reset=ldj("repfrom",[]).at(-1)||0;from=Math.max(from,reset);
  const inP=all.filter(o=>o.date>=from),ok=inP.filter(o=>o.status!==4),sum=(L,f)=>L.reduce((s,x)=>s+(+f(x)||0),0);
  const dl=ok.filter(o=>o.status===3),open=ok.filter(o=>o.status<3),pm=new Map(),dm=new Map(),pf={sales:0,cost:0,miss:0,lines:0};
  ok.forEach(o=>{
    o.items.forEach(([id,nm,sz,q,pr])=>{const c=pm.get(id)||{id,nm:nm+(sz?" · "+sz:""),q:0,t:0};c.q+=q;c.t+=q*pr;pm.set(id,c);
      const k=+(o.ic&&o.ic[id])||+pcost[id]||0;pf.lines++;if(k>0){pf.sales+=q*pr;pf.cost+=q*k}else pf.miss++});
    const d=arDay(o.date),c=dm.get(d)||{d,n:0,t:0};c.n++;c.t+=+o.total||0;dm.set(d,c)});
  const cod=all.filter(o=>o.status===3&&o.pay==="Cash on delivery"),cm=new Map(),hm=new Map();
  cod.filter(o=>doneAt(o)>=from).forEach(o=>{const k=o.drv||0,c=cm.get(k)||{drv:o.drv||null,name:drvOf(o)?.name||"",n:0,t:0};c.n++;c.t+=+o.total||0;cm.set(k,c)});
  cod.filter(o=>o.drv&&!o.cashIn).forEach(o=>{const c=hm.get(o.drv)||{drv:o.drv,name:drvOf(o)?.name||"",n:0,t:0,nos:[],old:doneAt(o)};c.n++;c.t+=+o.total||0;c.nos.push(o.no);c.old=Math.min(c.old,doneAt(o));hm.set(o.drv,c)});
  return{reset,n:ok.length,cx:inP.length-ok.length,sales:sum(ok,o=>o.total),items:sum(ok,o=>o.sub??o.total-(o.fee||0)),fees:sum(ok,o=>o.fee),disc:sum(ok,o=>o.disc),
    dl:{n:dl.length,t:sum(dl,o=>o.total)},open:{n:open.length,t:sum(open,o=>o.total)},
    top:[...pm.values()].sort((a,b)=>b.q-a.q||b.t-a.t).slice(0,10),profit:pf,
    days:[...dm.values()].sort((a,b)=>a.d<b.d?1:-1),cash:[...cm.values()].sort((a,b)=>b.t-a.t),held:[...hm.values()].sort((a,b)=>b.t-a.t)};
};
const drawAR=async()=>{
  $("arF").innerHTML=AR_P.map(([k,n])=>`<button type="button" class="chip" data-arp="${k}" aria-pressed="${arP===k}">${n}</button>`).join("");
  const from=arFrom(arP),k=arP+"|"+from;arRs=false;
  if(!LIVE){arR=arCalc(aoAll(),from);arK=k;arShow();return}
  if(arK!==k)arR=null;
  if(!arR){$("arCount").textContent="";$("arBody").innerHTML=`<p class="hint">Working out the report…</p>`}
  const my=++arSeq,j=await sapi("/admin/report?from="+from);
  if(my!==arSeq)return;   // a newer one was asked for
  if(j.ok&&j.r){arR=j.r;arK=k;if(!$("vAdmR").hidden)arShow();return}
  if(admFail(j))return;
  if(arR){toast(j.err||"Could not load the report.");return}
  $("arBody").innerHTML=`<p class="hint">${esc(j.err||"Could not load the report.")}</p><button type="button" class="ghost" data-arretry>Try again</button>`;
};
const arShow=()=>{
  const r=arR,inT=arP==="all"?"":" in this time",P=r.profit||{sales:0,cost:0,miss:0,lines:0},none=!P.lines||P.miss>=P.lines,pr=P.sales-P.cost;
  const tile=(n,v,s="",c="")=>`<div${c?` class="${c}"`:""}><span>${n}</span><b>${v}</b>${s?`<small>${s}</small>`:""}</div>`;
  const fd=d=>new Date(d+"T00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"}),dn=x=>esc(x.name||(x.drv?"Driver":"No driver"));
  const since=t=>{const d=Math.floor((Date.now()-t)/86400000);return d<1?"today":d===1?"1 day ago":d+" days ago"};
  const held=r.held||[],cash=r.cash||[],sum=(L,f)=>L.reduce((s,x)=>s+(+f(x)||0),0);
  $("arCount").textContent=r.n+(r.n===1?" order":" orders");
  $("arBody").innerHTML=`<div class="arbar"><button type="button" class="ghost" data-ardl>Download (Excel)</button><button type="button" class="ghost${arRs?" sure":""}" data-arreset${arBusy?" disabled":""}>${arRs?"Tap again: start from 0":"Reset"}</button></div>
  ${r.reset?`<p class="arok" role="status" style="margin:0">Counting from ${arTime(r.reset)}. Older orders are not deleted, they are just not counted here. <button type="button" class="linkb" data-arback${arBusy?" disabled":""}>Undo reset</button></p>`:""}
  <div class="arst">${tile("Orders",r.n,r.cx?r.cx+" cancelled (not counted)":"")}${tile("Sales",rs(r.sales),r.wal&&r.wal.used?"Items + delivery − paid from wallets":"Items + delivery")}${tile("Items",rs(r.items))}${tile("Delivery fees",rs(r.fees))}${tile("Offers saved",rs(r.disc),"What customers saved")}${tile("Delivered",r.dl.n,rs(r.dl.t))}${tile("Not delivered yet",r.open.n,rs(r.open.t))}${tile("Profit",none?"–":rs(pr),none?"Add buying prices in Products":P.sales>0?Math.round(pr*100/P.sales)+"% of "+rs(P.sales)+" items":"",none?"":pr<0?"loss":"gain")}${r.wal&&(r.wal.given||r.wal.used||r.wal.now)?tile("Given to wallets",rsC(r.wal.given),"Delivered orders. Not taken off the profit")+tile("Paid from wallets",rsC(r.wal.used))+tile("In wallets now",rsC(r.wal.now),"All customers, all time"):""}</div>
  ${P.miss&&!none?`<p class="hint">${P.miss} of ${P.lines} items sold have no buying price, so they are not in the profit. Add buying prices in Products.</p>`:""}
  <div class="box"><h2>Cash still with drivers</h2><p class="hint">Cash on delivery orders that were delivered, but the driver has not given you the cash yet. When you get it, tap “Got the cash”.</p>
  ${arLast?`<p class="arok" role="status">Got ${rs(arLast.t)} from ${esc(arLast.name||"the driver")}. <button type="button" class="linkb" data-arundo${arBusy?" disabled":""}>Undo</button></p>`:""}
  ${held.length?arTbl(["Driver","Orders","Cash",""],held.map(h=>[`${dn(h)}<small class="arsub">Oldest: ${since(h.old)}</small>`,h.n,`<b>${rs(h.t)}</b>`,`<button type="button" class="ghost argot${arGot===String(h.drv)?" sure":""}" data-argot="${h.drv}"${arBusy?" disabled":""}>${arGot===String(h.drv)?"Tap again: got "+rs(h.t):"Got the cash"}</button>`]),held.length>1?["Total",sum(held,x=>x.n),rs(sum(held,x=>x.t)),""]:null):`<p class="hint" style="margin:0">No cash is with drivers now.</p>`}</div>
  <div class="box"><h2>Cash from drivers</h2><p class="hint">Cash on delivery orders that were delivered${inT}.</p>${cash.length?arTbl(["Driver","Orders","Cash"],cash.map(c=>[dn(c),c.n,rs(c.t)]),["Total",sum(cash,x=>x.n),rs(sum(cash,x=>x.t))]):`<p class="hint" style="margin:0">No cash orders delivered${inT}.</p>`}</div>
  <div class="box"><h2>Top products</h2>${r.top.length?arTbl(["Product","Qty","Amount"],r.top.map(p=>[esc(p.nm),p.q,rs(p.t)])):`<p class="hint" style="margin:0">No orders${inT}.</p>`}</div>
  ${r.days.length>1?`<div class="box"><h2>By day</h2>${arTbl(["Day","Orders","Sales"],r.days.map(c=>[fd(c.d),c.n,rs(c.t)]))}</div>`:""}`;
};
const arTime=t=>new Date(t).toLocaleString("en-GB",{day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit",hour12:true});
// "Reset": the report counts from now on (tap twice). No order is deleted. Undo brings the numbers from before back.
const arReset=async undo=>{
  if(arBusy||!arR)return;
  const was=arR.reset||0;if(undo&&!was)return;
  if(!undo&&!arRs){arRs=true;arShow();$("arBody").querySelector("[data-arreset]").focus();return}
  arRs=false;
  const done=()=>{toast(undo?"Undone. The numbers from before are back.":"Done. The report now counts from 0.");drawAR()};
  if(!LIVE){const L=ldj("repfrom",[]);if(undo)L.pop();else L.push(Date.now());svj("repfrom",L);done();return}
  arBusy=true;arShow();
  const j=await sapi("/admin/report/reset",{was,undo:!!undo});arBusy=false;
  if(j.ok){done();return}
  if(admFail(j))return;
  toast(j.err||"Could not save. Please try again.");drawAR();
};
// "Download": the report on the screen as an Excel file (js/excel.js)
const arExcel=()=>{
  const r=arR;if(!r)return;
  const from=Math.max(+arK.split("|")[1]||0,r.reset||0),P=r.profit||{sales:0,cost:0,miss:0,lines:0},W=r.wal,none=!P.lines||P.miss>=P.lines,B=xlBold;
  const nm=x=>x.name||(x.drv?"Driver":"No driver"),sum=(L,k)=>L.reduce((s,x)=>s+(+x[k]||0),0);
  const list=(title,head,L,row,total)=>[[],B(title),...(L.length?[B(...head),...L.map(row),...(total?[B("Total",sum(L,"n"),sum(L,"t"))]:[])]:[["Nothing in this time"]])];
  saveExcel(`kadamalla-report-${{today:"today",7:"7-days",month:"month",all:"all"}[arP]}-${arDay(Date.now())}.xlsx`,"Report",[
    B("Kadamalla Stores: report"),
    ["Time",AR_P.find(x=>x[0]===arP)[1]],["From",from?arTime(from):"The first order"],["To",arTime(Date.now())],
    [],B("Summary","Count","Rs"),
    ["Orders",r.n],["Cancelled orders (not counted)",r.cx],
    ["Sales",null,r.sales],["Items",null,r.items],["Delivery fees",null,r.fees],["Offers saved by customers",null,r.disc],
    ["Delivered",r.dl.n,r.dl.t],["Not delivered yet",r.open.n,r.open.t],
    ...(none?[["Profit","No buying prices yet"]]:[["Items sold that have a buying price",null,P.sales],["Buying price of those items",null,P.cost],B("Profit",null,P.sales-P.cost)]),
    ...(P.miss&&!none?[["Items with no buying price (not in the profit)",P.miss]]:[]),
    ...(W&&(W.given||W.used||W.now)?[["Given to wallets",null,W.given/100],["Paid from wallets",null,W.used/100],["In wallets now (all customers, all time)",null,W.now/100]]:[]),
    ...list("Cash from drivers (delivered in this time)",["Driver","Orders","Rs"],r.cash||[],x=>[nm(x),x.n,x.t],true),
    ...list("Cash still with drivers now (all time)",["Driver","Orders","Rs"],r.held||[],x=>[nm(x),x.n,x.t],true),
    ...list("Top products",["Product","Qty","Rs"],r.top,x=>[x.nm,x.q,x.t]),
    ...list("By day"+(r.days.length>=400?" (newest 400 days)":""),["Day","Orders","Rs"],r.days,x=>[x.d,x.n,x.t],r.days.length<400)
  ],[46,20,16]);
};
// the driver gave the shop the cash (tap twice). Undo takes the mark off again.
const arCash=async(id,undo)=>{
  if(arBusy||!arR)return;
  let h;
  if(undo){if(!arLast)return;h=arLast}
  else{h=(arR.held||[]).find(x=>String(x.drv)===id);if(!h)return;
    if(arGot!==id){arGot=id;arShow();$("arBody").querySelector(`[data-argot="${id}"]`)?.focus();return}}
  arGot=null;
  const done=()=>{arLast=undo?null:{nos:h.nos,name:h.name,t:h.t};toast(undo?"Undone. The cash is with "+(h.name||"the driver")+" again.":"Got "+rs(h.t)+" from "+(h.name||"the driver")+".");drawAR()};
  if(!LIVE){const at=Date.now();orders.forEach(o=>{if(h.nos.includes(o.no)){if(undo)delete o.cashIn;else if(!o.cashIn)o.cashIn=at}});saveO();done();return}
  arBusy=true;arShow();
  const j=await sapi("/admin/cash",undo?{nos:h.nos,undo:true}:{nos:h.nos});arBusy=false;
  if(j.ok){done();return}
  if(admFail(j))return;
  toast(j.err||"Could not save. Please try again.");drawAR();
};
$("arF").addEventListener("click",e=>{const b=e.target.closest("[data-arp]");if(!b)return;arP=b.dataset.arp;arGot=null;drawAR();$("arF").querySelector(`[data-arp="${arP}"]`).focus()});
$("arBody").addEventListener("click",e=>{
  if(e.target.closest("[data-arretry]")){drawAR();return}
  if(e.target.closest("[data-ardl]")){arExcel();return}
  if(e.target.closest("[data-arreset]")){arReset();return}
  if(e.target.closest("[data-arback]")){arReset(true);return}
  const g=e.target.closest("[data-argot]");if(g){arCash(g.dataset.argot);return}
  if(e.target.closest("[data-arundo]"))arCash(null,true);
});
