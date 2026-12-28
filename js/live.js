/* 12/13  js/live.js
   The real shop: products, packs, home page, delivery and orders come from
   the shop server (Cloudflare). On the demo site (no server) nothing here runs
   and the shop keeps the sample data saved in this browser.
   All js files share the same names, so keep the order in index.html. */

let LIVE=false;   // true when the data comes from the shop server
const SAPI=(window.KD_API||"/api").replace(/\/$/,"");
const SNET="No connection. Please check your internet and try again.";
const sapi=async(path,body)=>{
  let r;
  try{r=await fetch(SAPI+path,body===undefined?{credentials:"include",cache:"no-store"}
    :{method:"POST",credentials:"include",headers:{"content-type":"application/json"},body:JSON.stringify(body)})}
  catch(e){return{ok:false,net:true,http:0,err:SNET}}
  let j=null;try{j=await r.json()}catch(e){}
  if(!j||typeof j!=="object"||typeof j.ok!=="boolean")j={ok:false,err:"Something went wrong. Please try again."};
  j.http=r.status;return j;
};

// ---------- products and settings from the server ----------
// one product from the server -> the shop's product list (null if its category is unknown)
const liveProd=x=>{
  if(!x||!CATS[x.cat])return null;
  const id=+x.id,np={id,name:x.name,size:x.size,cat:x.cat,type:x.type||"",brand:x.brand||"",flav:x.flav||"",price:+x.price,old:+x.old||0,old0:+x.old0||0,shown:+x.shown||0,nooff:!!x.nooff,loose:+x.loose||0,pkt:x.loose?0:+x.pkt||0,shape:x.shape,pop:+x.pop||0,desc:x.desc||"",wal:+x.wal||0};
  let p=byId(id);if(p)Object.assign(p,np);else{p=np;P.push(p)}
  pout=pout.filter(i=>i!==id);if(x.off??x.out)pout.push(id);
  if(x.stock===null||x.stock===undefined)delete pstk[id];else pstk[id]=+x.stock;
  pfav=pfav.filter(i=>i!==id);if(x.fav)pfav.push(id);
  pnew=pnew.filter(q=>q.id!==id);if(x.isnew)pnew.push(p);
  if(x.img)pimg[id]=x.img;else delete pimg[id];
  if(x.changed)pchg[id]=[p.price,+x.changed];else delete pchg[id];
  return p;
};
// a product was deleted
const liveGone=id=>{
  id=+id;const i=P.findIndex(p=>p.id===id);if(i>=0)P.splice(i,1);
  pout=pout.filter(x=>x!==id);pfav=pfav.filter(x=>x!==id);pnew=pnew.filter(x=>x.id!==id);
  delete pimg[id];delete pchg[id];delete pstk[id];delete pcost[id];
  cartPk.forEach(k=>{k.items=k.items.filter(([x])=>x!==id)});cartPk=cartPk.filter(k=>k.items.length);
  if(cart[id]){delete cart[id];try{localStorage.setItem("cart",JSON.stringify(cart))}catch(e){}}
};
const liveApply=j=>{
  LIVE=true;
  setSecs(j.secs);setCats(j.cats);Lang.names(j.si);
  P.length=0;for(const k in DESC)delete DESC[k];   // the server's text goes in p.desc
  pout=[];pfav=[];pnew=[];pimg={};pchg={};pold={};pshw={};pstk={};
  (Array.isArray(j.products)?j.products:[]).forEach(liveProd);
  packs=Array.isArray(j.packs)?j.packs:[];
  site=Object.assign({},SITE_DEF,j.site||{});
  if(Array.isArray(j.areas)&&j.areas.length)areas=j.areas;
  if(Array.isArray(j.slots)&&j.slots.length)slots=j.slots;
  sfull=Array.isArray(j.full)?j.full:[];
  shareOn=!!(j.share&&j.share.on);
  if(cartDemo){cart={};cartDemo=false}   // no sample pack on the real shop
  for(const id in cart)if(!byId(id))delete cart[id];
  cartPk=cartPk.filter(k=>{const pk=packs.find(x=>x.id===k.id);return pk&&k.items.every(([id,q])=>pk.items.some(([a,b])=>a===id&&b===q))});
  if(!dirty)draft=clone(packs);
  if(!dvDirty){dvA=clone(areas);dvS=clone(slots)}
  if(!ahDirty)ahD=clone(site);
};
const liveDraw=()=>{drawCats();npCats();fillAreas();drawAreaMaps();drawHP();drawSite();view();drawCart()};
let liveBusy=null,liveTried=false,liveN=0;
// the first check is still running (admin pages wait for it)
const livePending=()=>!LIVE&&!liveTried&&/^https?:$/.test(location.protocol);
// fresh: ask again even when one is under way (its answer could be older, or never come) and use only the new answer
const liveLoad=fresh=>{if(liveBusy&&!fresh)return liveBusy;const n=++liveN;return liveBusy=(async()=>{
  const j=await sapi("/shop");if(n!==liveN)return liveBusy||LIVE;
  liveBusy=null;liveTried=true;
  if(j.ok){
    const first=!LIVE;liveApply(j);svj("liveShop",j);liveDraw();
    if(first){liveMode();admCheck()}
    return true;
  }
  // the server is gone (e.g. the demo site): back to the demo data
  if(j.http===404&&LIVE){try{localStorage.removeItem("liveShop")}catch(e){}location.reload()}
  if(!LIVE&&/^#(admin|driver|seller)/.test(location.hash))view();   // the demo admin pages waited for this
  if(!LIVE&&typeof scNeed==="function")scNeed();                      // so did the home bakers
  return false;
})()};

// things that look different on the real shop
const liveMode=()=>{
  document.body.classList.add("is-live");
  // demo texts and the card payment have class "demo-only" (hidden by css/style.css)
  const cd=document.querySelector('[name=pay][value="card"]');if(cd)cd.disabled=true;
  const cod=document.querySelector('[name=pay][value="cod"]');if(cod)cod.checked=true;
  // drivers and saved houses come from the server (js/drivers.js loadAdmD), not the demo data
  if(!drvLoaded){drivers=[];places={}}
};

// ---------- shop admin login ----------
let admWho,admChk=null;   // admWho: undefined = not checked yet, null = not logged in, else the email
const admCheck=()=>admChk||(admChk=(async()=>{
  const j=await sapi("/admin/me");admChk=null;
  if(j.ok){admWho=j.admin||null;if(admWho){loadAdmO();loadAdmD()}}
  else if(admWho===undefined)admWho=null;
  if(location.hash.startsWith("#admin"))view();
})());
// an admin call answered "not logged in": show the login again
const admFail=j=>{
  if(j.http===401&&j.admin){admWho=null;admO=null;toast("Please log in again.");view();return true}
  return false;
};
let admGOn=false;
const drawAdmL=()=>{
  const m=$("admLMsg");
  const wait=!LIVE||admWho===undefined;
  $("admLWait").hidden=!wait;$("admLBox").hidden=wait;
  if(!LIVE)return;   // liveLoad draws the page again when it is done
  if(admWho===undefined){admCheck();return}
  // the button is drawn once (unless another login took Google's answer meanwhile)
  if(admGOn&&Auth.hookOf()==="adm")return;admGOn=true;m.textContent="";
  Auth.adminButton($("admG"),async cred=>{
    if(!cred){m.textContent="Google sign-in did not work. Please try again.";return}
    m.textContent="Checking…";m.className="msg";
    const j=await sapi("/admin/login",{credential:cred});
    if(j.ok){admWho=j.admin;m.textContent="";loadAdmO();loadAdmD();toast("Logged in as shop admin");view();scrollTo(0,0)}
    else{m.textContent=j.err;m.className="msg bad"}
  }).then(ok=>{if(!ok){admGOn=false;m.textContent="Google sign-in is not ready. Please check your internet and reload the page.";m.className="msg bad"}});
};
const admBye=async()=>{
  const j=await sapi("/admin/logout",{});
  if(!j.ok&&!j.http){toast(j.err);return}
  admWho=null;admO=null;admGOn=false;drvLoaded=false;ptBye();ntBye();toast("Logged out of the shop admin");location.hash="home";
};
// prices that are not saved yet (Edit prices): ask first
$("admOut").addEventListener("click",()=>{if(!ptAskOut())admBye()});

// ---------- orders ----------
let mineO=null,mineBusy=null,admO=null,admBusy=null;
const loadMine=()=>mineBusy||(mineBusy=(async()=>{
  const j=await sapi("/orders/mine");mineBusy=null;
  if(j.ok){mineO=Array.isArray(j.orders)?j.orders:[];if(!$("vOrd").hidden)drawOrd()}
  else if(j.restart){mineO=null;await Auth.out();toast("Please log in again.");location.hash="login"}
  else if(!$("vOrd").hidden&&!mineO){$("oList").innerHTML=`<p class="hint">${esc(j.err)}</p><button type="button" class="ghost" data-oretry>Try again</button>`}
  else if(!$("vOrd").hidden)toast(j.err);
})());
Auth.onChange(()=>{mineO=null});
// the customer's wallet: balance (cents) and the last orders that added or used money
let wHist=[],wBusy=null,wErr="",wAt=0,wGen=0;
const loadWal=()=>wBusy||(wBusy=(async()=>{
  const g=wGen,j=await sapi("/wallet");if(g!==wGen)return;wBusy=null;
  if(j.ok){wBal=Math.max(0,Math.round(+j.bal||0));wHist=Array.isArray(j.hist)?j.hist:[];wErr="";wAt=Date.now()}
  else wErr=j.err||"Could not load your wallet.";
  if(!$("vCo").hidden)drawCo();if(!$("vAcc").hidden)drawWal();if(!$("vHome").hidden)drawHWal();
})());
// a new login: forget the old wallet (an answer still on its way is for the old login)
Auth.onChange(()=>{wGen++;wBusy=null;wBal=null;wHist=[];wErr="";wAt=0;drawHWal();
  if(LIVE&&Auth.isIn()&&(!$("vHome").hidden||!$("vAcc").hidden||!$("vCo").hidden))loadWal()});
// the wallet on the home page: the balance, and the money that comes after delivery
const drawHWal=()=>{
  const e=$("hWal"),on=LIVE&&Auth.isIn()&&wBal!=null&&(shareOn||wBal>0||wHist.length>0);e.hidden=!on;if(!on)return;
  const wait=wHist.reduce((s,h)=>s+(h.wal>0&&h.st!==3&&h.st!==4?h.wal:0),0),s=$("hWalS");
  $("hWalB").textContent=rsC(wBal);
  s.textContent=wait?"+ "+rsC(wait)+" after delivery":wBal>0?"Use it at checkout":"Money back when an order is delivered";s.className=wait?"wait":"";
};
const drawWal=()=>{
  const on=LIVE&&Auth.isIn()&&(shareOn||wBal>0||wHist.length>0);$("wBox").hidden=!on;if(!on)return;
  $("wBalT").textContent=wBal==null?"":rsC(wBal);
  if(wBal==null){$("wList").innerHTML=`<p class="hint">${wErr?esc(wErr):"Loading…"}</p>`;return}
  const rows=wHist.filter(h=>h.st!==4).map(h=>{const at=`<span>Order ${esc(h.no)} <small>${fmtT(h.at)}</small></span>`;
    return(h.wal>0?`<div class="${h.st===3?"wadd":"wwait"}">${at}<span>+ ${rsC(h.wal)}${h.st===3?"":" after delivery"}</span></div>`:"")+
      (h.use>0?`<div>${at}<span>− ${rsC(h.use)} used</span></div>`:"")}).join("");
  $("wList").innerHTML=rows||`<p class="hint">No wallet money yet. You get money back when an order is delivered.</p>`;
};
const loadAdmO=()=>admBusy||(admBusy=(async()=>{
  const j=await sapi("/admin/orders");admBusy=null;
  if(j.ok){
    const nw=Array.isArray(j.orders)?j.orders:[],same=admO&&JSON.stringify(nw)===JSON.stringify(admO);admO=nw;
    aoBadge();if(!same&&!$("vAdmO").hidden&&!aoTyping())aoRedraw();if(!same&&drvLoaded&&!$("vAdmDr").hidden)drawADr();if(!same&&!$("vAdmR").hidden)drawAR();
  }
  else if(!admFail(j)&&!admO){const t=`<p class="hint">${esc(j.err)}</p>`;
    if(!$("vAdmO").hidden)$("aoList").innerHTML=t+`<button type="button" class="ghost" data-aoretry>Try again</button>`;}
})());
// draw the orders again and keep the keyboard focus on the same button
const aoRedraw=()=>{
  const f=document.activeElement,c=f&&f.closest&&f.closest("#aoList [data-no]"),k=c&&[...f.attributes].find(a=>a.name.startsWith("data-"))?.name;
  drawAO();
  if(c&&k)$("aoList").querySelector(`[data-no="${c.dataset.no}"] [${k}]`)?.focus();
};
// new orders: check every minute while the admin is logged in and the page is open
// (every 20 seconds while an order sent to a driver is not seen yet, for "Driver has seen it")
let admTick=0;
setInterval(()=>{if(!LIVE||!admWho||document.hidden)return;admTick++;
  const wait=admO&&admO.some(o=>o.sent&&!o.seen&&o.status<3);if(wait||admTick%3===0)loadAdmO()},20000);
document.addEventListener("visibilitychange",()=>{if(LIVE&&admWho&&!document.hidden)loadAdmO()});

// WhatsApp and call buttons for the customer's number (opens WhatsApp, nothing is sent by itself)
const waLink=o=>{const k=Auth.key(o.phone);if(!k)return"";
  const h=o.hist||[],ed=Array.isArray(o.ed)&&o.ed.length?o.ed[o.ed.length-1]:0,chg=o.status<3&&ed>(h.length?h[h.length-1][1]:0);
  const t=chg?`Hi, we changed the items of your order ${o.no}: ${o.items.map(x=>x[3]+" × "+x[1]).join(", ")}. New total ${rs(o.total)}.`:WA(o)[o.status];
  return`https://wa.me/94${k.slice(1)}?text=${encodeURIComponent(t)}`};
const telLink=o=>{const k=Auth.key(o.phone);return k?"tel:+94"+k.slice(1):""};

// ---------- start (called by app.js, before the first page is drawn) ----------
// the last data from the server is shown at once, then checked again
const liveStart=()=>{
  if(!/^https?:$/.test(location.protocol)){liveTried=true;return}
  const c=ldj("authMode","")==="server"?ldj("liveShop",null):null;
  if(c&&c.ok&&Array.isArray(c.products)){liveApply(c);drawCats();fillAreas();liveMode()}
  liveLoad().then(()=>{if(LIVE&&admWho===undefined)admCheck()});
};
