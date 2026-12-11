/* 6/13  js/admin-brands.js
   Admin: Brands & sizes. Pick a category (Rice), then a kind (Keeri samba).
   Add the brands of that kind (Araliya, Nipuna…), and give each brand its sizes and prices.
   One product in the shop = one size of one brand. Customers see the same steps:
   category → kind → brand → size. Each size can have its own photo, or a brand can have one photo for all its sizes.
   Cost, shop price and our price can be typed on each size (only the admin sees the cost). Stock count stays in "Products & prices". */
let bsC="",bsK=null,bsDel=null,bsBusy=false,bsGs=[],bsKOpen=false,bsBrOpen=null;   // bsBrOpen: the no-brand card whose No brand switch was just turned off, to type a brand
const BS_SH={hal:"sack",biscuits:"box",drinks:"bottle",choc:"box",sauce:"bottle",home:"box"};
const bsKinds=c=>CATS[c]?CATS[c][2]:[];
const bsKindOf=p=>bsKinds(p.cat).includes(p.type)?p.type:"";
const bsLoose=c=>P.some(p=>p.cat===c&&!bsKindOf(p));        // products with no kind in this category
const bsCanDel=p=>LIVE||p.id>=1000;                            // demo: only what you added
const bsKey=p=>(p.brand||p.name).toLowerCase()+(!p.brand&&p.loose?"|loose":"")+"|"+(p.flav||"").toLowerCase();
// the brands of one kind: [{key,brand,name,sizes:[product…]}], sizes from cheap to dear
const bsGroups=(c,k)=>{const m=new Map();
  P.filter(p=>p.cat===c&&bsKindOf(p)===k).forEach(p=>{const y=bsKey(p);if(!m.has(y))m.set(y,[]);m.get(y).push(p)});
  return[...m.entries()].map(([key,L])=>{L.sort((a,b)=>a.price-b.price||a.id-b.id);return{key,brand:L[0].brand||"",name:L[0].name,flav:L[0].flav||"",sizes:L}})
    .sort((a,b)=>(a.brand||a.name).localeCompare(b.brand||b.name)||a.flav.localeCompare(b.flav))};
// the name follows the brand when it was made from it: "Araliya Keeri samba", or just "Keeri samba" with no brand
const bsAutoNm=(br,fl)=>[br,bsK,fl].filter(Boolean).join(" ");
const bsAutoN=g=>!!bsK&&g.name.toLowerCase()===bsAutoNm(g.brand,g.flav).toLowerCase();
// the tag of a brand card: [loose colour, packet colour] (one of them is 0). tagBtns and LCOL are in admin-products.js
const bsTag=g=>{const lo=(g.sizes.find(p=>p.loose)||{}).loose||0;return[lo,lo?0:(g.sizes.find(p=>p.pkt)||{}).pkt||0]};
let bsNL=0,bsNK="lo";                                           // the tag of the next new brand: colour (0 = none), lo = Loose / pk = Packet
const bsNewLo=()=>{$("bsNLo").innerHTML=`<label class="stk"><input type="checkbox" role="switch" id="bsLo"${bsNL?" checked":""}><span>Tag</span></label>${bsNL?tagBtns(bsNK==="lo"?bsNL:0,bsNK==="pk"?bsNL:0,"data-nlk","data-nlc"):""}`};
const bsNoB=on=>{const b=$("bsBr");$("bsNo").checked=on;b.disabled=on;if(on){b.value="";mark("bsBr",true)}b.placeholder=on?"No brand":"e.g. Araliya"};
const bsS=(n,w)=>n+" "+w+(n===1?"":"s");
const bsFocus=sel=>{const e=$("vAdmB").querySelector(sel);if(e)e.focus();return e};
const bsFlash=b=>{if(!b)return;b.classList.add("saved");setTimeout(()=>b.classList.remove("saved"),1500)};
const bsShop=()=>{drawGrid();drawHP();drawCart();drawChips()};
// the line under a size: profit, or the auto price (real shop, customer share on)
const bsInfo=p=>{const c=+pcost[p.id]||0,o=+p.old0||0,a=apAuto(p);
  if(c>p.price)return["You lose "+rs(c-p.price)+" on each one: the buying price is more than our price"," warn"];
  if(LIVE&&shr.on&&a){if(pman.has(p.id))return[`Special offer · no wallet <button type="button" class="lnk" data-bwauto="${p.id}">Use auto price (${rs(a)})</button>`,""];
    const w=apWal(p);return["Auto price ✓"+(w?" · customer gets "+rsC(w)+" to wallet":"")," ok"]}
  if(LIVE&&shr.on&&c&&o&&c>=o)return["No customer share: the buying price is not less than the shop price"," warn"];
  if(!p.nooff&&(+p.shown||o)&&(+p.shown||o)<=p.price)return["% OFF not shown: the "+(p.shown?"crossed":"shop")+" price must be more than our price"," warn"];
  if(c)return c<p.price?["Profit "+rs(p.price-c)+" each"," ok"]:["No profit: the buying price is the same as our price"," warn"];
  return["",""]};
// the prices of one size on the screen, after a save (our price can move with the cost and shop price)
const bsSync=id=>{const p=byId(id),q=s=>$("bsList").querySelector(`[data-${s}="${id}"]`),put=(i,v)=>{if(i&&document.activeElement!==i)i.value=v};if(!p)return;
  put(q("bp"),p.price);put(q("bop"),p.old0||"");put(q("bcs"),pcost[id]||"");put(q("bsp"),p.shown||"");const s=q("bsp");if(s)s.placeholder=p.old0||"None";
  const n=q("bnf");if(n){n.disabled=false;n.checked=!p.nooff;n.nextElementSibling.textContent=nfLab(p)}
  const w=q("bwl");if(w){const [t,c]=bsInfo(p);w.innerHTML=t;w.className="apoff bsinfo"+c}};
// the auto price for a new size (real shop, customer share on)
const bsAuto=(c,o)=>LIVE&&shr.on&&Number.isInteger(c)&&Number.isInteger(o)&&c>0&&o>c&&o<=1e6?Math.max(1,o-Math.round((o-c)*shr.off/100)):0;
const bsPh=(ci,oi,pi,d)=>{const a=bsAuto(Number(ci.value),Number(oi.value));pi.placeholder=a?"Auto: "+a:LIVE&&shr.on?"Auto":d};
const bsPhAll=()=>{$("bsList").querySelectorAll("[data-bsa]").forEach(f=>bsPh(f.cost,f.old,f.price,"Price"));bsPh($("bsCs"),$("bsOp"),$("bsPr"),"e.g. 1290")};
// real shop: the costs come from the server
const bsCostFill=()=>{$("bsList").querySelectorAll("[data-bcs]").forEach(i=>bsSync(+i.dataset.bcs));bsPhAll()};

const drawBS=()=>{
  const ks=Object.keys(CATS);if(!CATS[bsC])bsC=ks[0];
  const kinds=bsKinds(bsC),loose=bsLoose(bsC),cn=CATS[bsC][0];
  if(bsK===null||(bsK!==""&&!kinds.includes(bsK))||(bsK===""&&!loose&&kinds.length))bsK=kinds[0]??"";
  const nB=k=>bsGroups(bsC,k).length;
  $("bsCats").innerHTML=ks.map(k=>`<button type="button" class="chip" data-bsc="${k}" aria-pressed="${k===bsC}">${esc(CATS[k][0])}</button>`).join("");
  $("bsKinds").innerHTML=kinds.map(k=>`<button type="button" class="chip" data-bsk="${esc(k)}" aria-pressed="${k===bsK}">${esc(k)}<small>${nB(k)}</small></button>`).join("")
    +(loose||!kinds.length?`<button type="button" class="chip" data-bsk="" aria-pressed="${bsK===""}">Without a kind<small>${nB("")}</small></button>`:"")
    +`<button type="button" class="chip bsplus" id="bsKAdd" aria-expanded="${bsKOpen}">+ Add kind</button>`;
  $("bsKF").hidden=!bsKOpen;$("bsKL").textContent="New kind of "+cn;
  bsGs=bsGroups(bsC,bsK);
  const nS=bsGs.reduce((a,g)=>a+g.sizes.length,0);
  $("bsCount").textContent=bsS(bsGs.length,bsK?"brand":"product")+" · "+bsS(nS,"size");
  $("bsH").textContent=bsK?"3. Brands of "+bsK:"3. "+cn+" without a kind";
  const mv=kinds.some(k=>k!==bsK);
  const row=(g,p)=>{const off=pout.includes(p.id),nm=esc((g.brand||g.name)+" "+p.size),im=pimg[p.id],[wt,wc]=bsInfo(p),
      fld=(l,a,v,ph)=>`<label class="prw"><small>${l}</small><span class="prf">Rs<input type="number" inputmode="numeric" min="${a==="bp"?1:0}" max="1000000" step="1" value="${v}" placeholder="${ph}" data-${a}="${p.id}" aria-label="${l} of ${nm} (Rs)"></span></label>`;return`<div class="bsrow${isOut(p.id)?" out":""}">
      <label class="bspic${im?" has":""}" style="${tint(CATS[bsC][1])}"><input type="file" accept="image/*" class="sr" data-szph="${p.id}" aria-label="${im?"Change":"Add"} the photo of ${nm}">${im?`<img src="${im}" alt="">`:`<span aria-hidden="true">+ Photo</span>`}</label>
      <input class="bsz" data-bz="${p.id}" value="${esc(p.size)}" maxlength="20" autocomplete="off" placeholder="Size" aria-label="Size of ${esc(g.brand||g.name)}" title="Type a new size to change it">
      <label class="stk"><input type="checkbox" role="switch" data-bo="${p.id}"${off?"":" checked"} aria-label="In stock: ${nm}"><span>${stkLab(p.id)}</span></label>
      <span class="bsra">${im?`<button type="button" class="rm" data-szphrm="${p.id}" aria-label="Remove the photo of ${nm}">Remove photo</button>`:""}${bsCanDel(p)?`<button type="button" class="rm del" data-bsd="${p.id}" aria-label="Delete ${nm}">${bsDel===p.id?"Tap again to delete":"Delete"}</button>`:""}</span>
      <div class="bsprs">${fld("Buying price","bcs",pcost[p.id]||"","None")}${fld("Shop price","bop",p.old0||"","None")}${fld("Our price","bp",p.price,"")}${fld("Crossed price","bsp",p.shown||"",p.old0||"None")}</div>
      <span class="apoff bsinfo${wc}" data-bwl="${p.id}">${wt}</span><label class="stk bsnf"><input type="checkbox" role="switch" data-bnf="${p.id}"${p.nooff?"":" checked"} aria-label="Show % OFF and the crossed price to customers: ${nm}"><span>${nfLab(p)}</span></label></div>`};
  const nf=(n,l,ph,m)=>`<label class="prw"><small>${l}</small><span class="prf">Rs<input name="${n}" type="number" inputmode="numeric" min="${m}" max="1000000" step="1" placeholder="${ph}" aria-label="${l} of the new size (Rs)"></span></label>`;
  $("bsList").innerHTML=bsGs.map((g,i)=>{const auto=bsAutoN(g),all=g.sizes.every(bsCanDel),dk="b:"+g.key,noB=!!bsK&&!g.brand&&bsBrOpen!==g.key;return`<div class="bscard">
    <div class="bshead"><div class="pic" style="${tint(CATS[bsC][1])}">${ppic(g.sizes[0])}</div>
      <div class="bsbn"><label class="f">${bsK?"Brand":"Brand (optional)"}<input data-bn="${i}" value="${esc(g.brand)}" maxlength="30" autocomplete="off" list="bsBrL" placeholder="${noB?"No brand":bsK?"e.g. Araliya":"None"}"${noB?" disabled":""}></label>
      <label class="f bsfl">Flavour<input data-bf="${i}" value="${esc(g.flav)}" maxlength="30" autocomplete="off" list="bsFlL" placeholder="None"></label>
      ${auto?"":`<small>Name: ${esc(g.name)}</small>`}</div>
      <span class="bsn">${bsS(g.sizes.length,"size")}</span></div>
    ${(()=>{const[lo,pk]=bsTag(g),nm=esc(g.brand||g.name);return`<div class="bslo">${bsK?`<label class="stk"><input type="checkbox" role="switch" data-bnb="${i}"${noB?" checked":""} aria-label="No brand: ${nm}"><span>No brand</span></label>`:""}<span><label class="stk"><input type="checkbox" role="switch" data-blo="${i}"${lo||pk?" checked":""} aria-label="Tag on the photo of all sizes of ${nm}"><span>Tag</span></label>${lo||pk?tagBtns(lo,pk,`data-blk="${i}"`,`data-blc="${i}"`):""}</span></div>`})()}
    ${(()=>{const has=g.sizes.some(p=>pimg[p.id]),nm=esc(g.brand||g.name);return`<div class="bsph"><label class="ghost upl"><input type="file" accept="image/*" class="sr" data-bph="${i}" aria-label="One photo for all sizes of ${nm}">One photo for all sizes</label>${has?`<button type="button" class="rm" data-bphrm="${i}">${bsDel==="ph:"+g.key?"Tap again to remove all photos":"Remove all photos"}</button>`:""}<small>${has?"Customers see the photo of the size they pick. A size with no photo shows another size's photo.":"No photos yet. Customers see a drawing. Add one photo for all sizes here, or tap + Photo next to a size."}</small></div>`})()}
    <div class="bssz">${g.sizes.map(p=>row(g,p)).join("")}</div>
    <form class="bsadd" data-bsa="${i}" novalidate><input name="size" maxlength="20" autocomplete="off" placeholder="New size, e.g. 10 kg" aria-label="New size of ${esc(g.brand||g.name)}"><div class="bsprs">${nf("cost","Buying price","None",0)}${nf("old","Shop price","None",0)}${nf("price","Our price",LIVE&&shr.on?"Auto":"Price",1)}</div><button class="ghost" type="submit">+ Add size</button></form>
    ${mv||all?`<div class="bsfoot">${mv?`<label class="prw"><small>Move to kind</small><select data-bmv="${i}" aria-label="Move ${esc(g.brand||g.name)} to a kind"><option value="">Pick a kind…</option>${kinds.filter(k=>k!==bsK).map(k=>`<option>${esc(k)}</option>`).join("")}</select></label>`:""}${all?`<button type="button" class="rm del" data-bdb="${i}">${bsDel===dk?"Tap again to delete all "+bsS(g.sizes.length,"size"):"Delete "+(bsK?"brand":"product")}</button>`:""}</div>`:""}
  </div>`}).join("")||`<p class="hint">${!kinds.length&&bsK===""&&!loose?esc(cn)+' has no kinds yet. Tap "+ Add kind" to add one (for example Keeri samba), or add a product without a kind below.':bsK?"No brands in "+esc(bsK)+" yet. Add the first one below.":"Nothing here."}</p>`;
  // the form at the bottom
  $("bsNewH").textContent=bsK?"Add a brand to "+bsK:"Add a product to "+cn;
  $("bsNmW").hidden=!!bsK;$("bsBrT").textContent=bsK?"Brand":"Brand (optional)";
  $("bsNoW").hidden=!bsK;if(!bsK&&$("bsNo").checked)bsNoB(false);bsNewLo();
  $("bsBrL").innerHTML=[...new Set(P.filter(p=>p.cat===bsC&&p.brand).map(p=>p.brand))].sort().map(b=>`<option value="${esc(b)}">`).join("");
  $("bsFlL").innerHTML=[...new Set(P.filter(p=>p.cat===bsC&&p.flav).map(p=>p.flav))].sort().map(b=>`<option value="${esc(b)}">`).join("");
  bsPhAll();
  if(LIVE)loadCosts().then(ok=>{if(ok&&!$("vAdmB").hidden)bsCostFill()});
};

// ---------- save helpers (real shop: the server; demo: this browser) ----------
// add one size. o = {name,size,cat,type,brand}, x = the prices from bsNums. Returns the product, or null.
const bsNew=async(o,x)=>{
  if(P.some(p=>sameNS(p,o.name,o.size,o.loose,o.flav))){toast(fullN(o)+" · "+o.size+" is already in the list.");return null}
  if(LIVE){const b={...o,old:x.o,cost:x.c,desc:""};if(x.typed)b.price=x.v;if(x.spec)b.auto=false;   // no price = the server works out the auto price
    const j=await apSave(b);if(!j.ok)return null;if(j.cost)pcost[j.p.id]=+j.cost;return j.p}
  const id=Math.max(999,...P.map(p=>p.id))+1,p={id,...o,price:x.v,old:x.o>x.v?x.o:0,old0:x.o,shape:BS_SH[o.cat]||"bag",pop:5,desc:""};
  P.push(p);pnew.push(p);svj("pnew",pnew);
  if(x.o){pold[id]=x.o;svj("pold",pold)}if(x.c){pcost[id]=x.c;svj("pcost",pcost)}if(p.loose){ploo[id]=p.loose;svj("ploo",ploo)}else if(p.pkt){ppkt[id]=p.pkt;svj("ppkt",ppkt)}if(p.flav){pflv[id]=p.flav;svj("pflv",pflv)}return p};
// change some fields of one product (brand, name, type)
const bsSet=async(p,b)=>{
  if(LIVE){const j=await apSave({id:p.id,...b});return j.ok}
  if(b.name&&p.id<1000)delete b.name;                          // demo: built-in names stay
  Object.assign(p,b);ptb[p.id]=[p.cat,p.type,p.brand,p.size];svj("ptb",ptb);svj("pnew",pnew);if("flav" in b){pflv[p.id]=p.flav;svj("pflv",pflv)}return true};
const bsGone=async id=>{
  if(LIVE){const j=await sapi("/admin/product/delete",{id});if(!j.ok){if(!admFail(j))toast(j.err);return false}liveGone(id);return true}
  demoGone(id);return true};
const bsRun=async f=>{if(bsBusy)return;bsBusy=true;$("vAdmB").classList.add("busy");try{await f()}finally{bsBusy=false;$("vAdmB").classList.remove("busy")}};
// cost, shop price and our price of a new size (empty cost or shop price = none).
// Our price can stay empty when it is worked out (real shop, customer share on); a price typed by hand is then a special offer.
const bsNums=(cr,orw,pr)=>{const n=r=>r.trim()===""?0:Number(r),c=n(cr),o=n(orw),ok=v=>Number.isInteger(v)&&v>=0&&v<=1e6;
  if(!ok(c))return{bad:"cost",m:"Please type the buying price: a whole number up to 1,000,000, or leave it empty."};
  if(!ok(o))return{bad:"old",m:"Please type the shop price: a whole number up to 1,000,000, or leave it empty."};
  const a=bsAuto(c,o),typed=pr.trim()!=="",v=typed?Number(pr):a;
  if(!typed&&!a)return{bad:"price",m:!(LIVE&&shr.on)?"Please type our price.":c&&o&&c>=o?"The buying price must be less than the shop price. Or type our price.":"Please type our price, or the buying price and the shop price."};
  if(!(Number.isInteger(v)&&v>=1&&v<=1e6))return{bad:"price",m:"Please type our price: a whole number from 1 to 1,000,000."};
  if(o&&o<=v&&typed)return{bad:"old",m:"The shop price must be more than our price ("+rs(v)+")."};
  return{c,o,v,typed,spec:typed&&a>0&&v!==a}};

// ---------- pick a category, a kind ----------
$("bsCats").addEventListener("click",e=>{const b=e.target.closest("[data-bsc]");if(!b)return;bsC=b.dataset.bsc;bsK=null;bsDel=null;bsKOpen=false;drawBS();bsFocus(`[data-bsc="${bsC}"]`)});
$("bsKinds").addEventListener("click",e=>{
  if(e.target.closest("#bsKAdd")){bsKOpen=!bsKOpen;drawBS();if(bsKOpen){$("bsKN").value="";$("bsKN").focus()}else bsFocus("#bsKAdd");return}
  const b=e.target.closest("[data-bsk]");if(!b)return;bsK=b.dataset.bsk;bsDel=null;drawBS();
  bsFocus(`[data-bsk="${CSS.escape(bsK)}"]`)});
$("bsKX").addEventListener("click",()=>{bsKOpen=false;drawBS();bsFocus("#bsKAdd")});
$("bsKF").addEventListener("submit",e=>{e.preventDefault();bsRun(async()=>{
  const v=npClean($("bsKN").value),kinds=bsKinds(bsC);
  if(v.length<2){toast("Please type the name of the kind, for example Keeri samba.");$("bsKN").focus();return}
  const same=kinds.find(k=>k.toLowerCase()===v.toLowerCase());
  if(same){bsK=same;bsKOpen=false;drawBS();toast(same+" is already a kind of "+CATS[bsC][0]+".");bsFocus("#bsBr");return}
  if(kinds.length>=40){toast("A category can have up to 40 kinds.");return}
  const L=catList();L.find(c=>c.k===bsC).t.push(v);
  if(LIVE){const j=await sapi("/admin/cats",{cats:L,ren:[]});
    if(!j.ok){if(!admFail(j)){toast(j.err);if(j.reload)liveLoad()}return}
    setCats(j.cats);if(Array.isArray(j.products))j.products.forEach(liveProd)}
  else{setCats(L);svj("cats",catList())}
  bsK=bsKinds(bsC).find(k=>k.toLowerCase()===v.toLowerCase())||v;bsKOpen=false;catsDrawn();drawBS();
  toast("New kind: "+bsK+" ✓ Now add its brands.");bsFocus("#bsBr")})});

// ---------- the brand cards ----------
$("bsList").addEventListener("change",e=>{
  const ph=e.target.closest("[data-bph]");if(ph){bsPhoto(ph);return}
  const sp=e.target.closest("[data-szph]");if(sp){bsSzPhoto(sp);return}
  const pr=e.target.closest("[data-bp]");if(pr){bsPrice(pr);return}
  const mo=e.target.closest("[data-bcs],[data-bop]");if(mo){bsMoney(mo);return}
  const bs=e.target.closest("[data-bsp]");if(bs){const id=+bs.dataset.bsp;saveSP(bs,id,()=>bsSync(id));return}
  const nf=e.target.closest("[data-bnf]");if(nf){const id=+nf.dataset.bnf;nf.disabled=LIVE;saveShow(id,{nooff:!nf.checked},null,()=>bsSync(id));return}
  const sk=e.target.closest("[data-bo]");if(sk){bsStock(sk);return}
  const bn=e.target.closest("[data-bn]");if(bn){bsRename(bn);return}
  const bf=e.target.closest("[data-bf]");if(bf){bsFlSet(+bf.dataset.bf,npClean(bf.value),bf);return}
  const bz=e.target.closest("[data-bz]");if(bz){bsSize(bz);return}
  const lo=e.target.closest("[data-blo]");if(lo){const i=+lo.dataset.blo,g=bsGs[i];if(!g)return;const on=lo.checked?1:0;bsLoSet(i,g.brand?0:on,g.brand?on:0,k=>`[data-blo="${k}"]`);return}
  const nb=e.target.closest("[data-bnb]");if(nb){const i=+nb.dataset.bnb,g=bsGs[i];if(!g)return;
    if(nb.checked){bsBrOpen=null;if(g.brand||g.name.toLowerCase()!==bsAutoNm("",g.flav).toLowerCase())bsBrSet(i,"",null);else{drawBS();bsFocus(`[data-bnb="${i}"]`)}}
    else{bsBrOpen=g.key;drawBS();bsFocus(`[data-bn="${i}"]`)}                     // the brand box opens; typing a brand saves it
    return}
  const mv=e.target.closest("[data-bmv]");if(mv&&mv.value)bsMove(mv)});
$("bsList").addEventListener("keydown",e=>{
  const inp=e.target.closest("[data-bcs],[data-bop],[data-bp],[data-bsp],[data-bn],[data-bz],[data-bf]");if(!inp||e.key!=="Enter")return;e.preventDefault();
  if(inp.dataset.bn!==undefined||inp.dataset.bz!==undefined||inp.dataset.bf!==undefined){inp.blur();return}            // the change event saves
  const all=[...$("bsList").querySelectorAll("[data-bcs],[data-bop],[data-bp],[data-bsp]")],nx=all[all.indexOf(inp)+1];
  if(nx){nx.focus();nx.select()}else inp.blur()});
$("bsList").addEventListener("focusin",e=>{const inp=e.target.closest("[data-bcs],[data-bop],[data-bp],[data-bsp]");if(inp)setTimeout(()=>inp.select(),0)});
// + Add size: the auto price shows in "Our price" as you type the cost and shop price
$("bsList").addEventListener("input",e=>{const f=e.target.closest("[data-bsa]");if(f&&(e.target.name==="cost"||e.target.name==="old"))bsPh(f.cost,f.old,f.price,"Price")});

const bsPrice=inp=>{
  const id=+inp.dataset.bp,p=byId(id);if(!p)return;const raw=inp.value.trim(),v=Number(raw),box=inp.closest(".prf");
  if(raw===""||v===p.price){inp.value=p.price;return}
  if(!Number.isInteger(v)||v<1||v>1e6){inp.value=p.price;toast("Please type a whole number from 1 to 1,000,000.");return}
  const was=p.price,nm=(p.brand||p.name)+" "+p.size,done=()=>{
    const now=$("bsList").querySelector(`[data-bp="${id}"]`),q=byId(id);bsFlash(now?.closest(".prf"));bsSync(id);bsShop();
    toast(nm+": "+rs(was)+" → "+rs(q.price)+(LIVE&&shr.on&&apAuto(q)?(pman.has(id)?" · special offer, no wallet":" · auto price"):"")+" ✓")};
  if(LIVE){box.classList.add("busy");
    apSave({id,price:v}).then(j=>{box.classList.remove("busy");const now=$("bsList").querySelector(`[data-bp="${id}"]`);
      if(now&&document.activeElement!==now)now.value=byId(id)?.price??"";if(j.ok)done()});return}
  p.price=v;p.old=wasOf(p);pchg[id]=[v,Date.now()];svj("pchg",pchg);done()};

// cost (only the admin sees it) and shop price (the price in other shops). Empty = none.
// Real shop with the customer share on: our price follows them (the auto price), unless it is a special offer.
const bsMoney=inp=>{
  const cs=inp.dataset.bcs!==undefined,id=+(cs?inp.dataset.bcs:inp.dataset.bop),p=byId(id);if(!p)return;
  const raw=inp.value.trim(),v=raw===""?0:Number(raw),box=inp.closest(".prf"),cur=cs?(+pcost[id]||0):(+p.old0||0),back=()=>{inp.value=cur||""};
  if(v===cur){back();return}
  if(!Number.isInteger(v)||v<0||v>1e6){back();toast("Please type a whole number up to 1,000,000, or leave it empty.");return}
  const sh=LIVE&&shr.on&&!pman.has(id),c=+pcost[id]||0;
  if(!cs&&v&&v<=p.price&&!(sh&&(c>0?v>c:true))){back();toast("The shop price must be more than our price ("+rs(p.price)+").");return}
  const nm=(p.brand||p.name)+" "+p.size,pw=p.price,
    msg=()=>{const q=byId(id),a=apAuto(q);return nm+": "+(cs?(v?"buying price "+rs(v):"buying price removed"):(v?"shop price "+rs(v):"shop price removed"))
      +(q.price!==pw?" · our price is now "+rs(q.price):LIVE&&!shr.on&&a&&v?" · Customer share is Off, so our price stays":"")+(v?" ✓":"")};
  if(LIVE){box.classList.add("busy");
    apSave(cs?{id,cost:v}:{id,old:v}).then(j=>{box.classList.remove("busy");if(j.ok&&cs)pcost[id]=+j.cost||0;
      const now=$("bsList").querySelector(cs?`[data-bcs="${id}"]`:`[data-bop="${id}"]`);
      if(now&&document.activeElement!==now)now.value=(cs?pcost[id]:byId(id)?.old0)||"";
      if(!j.ok)return;bsFlash(now?.closest(".prf"));bsSync(id);bsShop();toast(msg())});
    return}
  if(cs){if(v)pcost[id]=v;else delete pcost[id];svj("pcost",pcost)}
  else{p.old0=v;p.old=wasOf(p);if(v)pold[id]=v;else delete pold[id];svj("pold",pold)}
  bsFlash(box);bsSync(id);bsShop();toast(msg())};

const bsStock=sk=>bsRun(async()=>{
  const id=+sk.dataset.bo,p=byId(id),inS=sk.checked,nm=(p.brand||p.name)+" "+p.size;
  if(LIVE){sk.disabled=true;const j=await apSave({id,out:!inS});if(!j.ok){drawBS();return}}
  else{pout=inS?pout.filter(x=>x!==id):[...pout,id];svj("pout",pout)}
  drawBS();bsShop();bsFocus(`[data-bo="${id}"]`);
  toast(!inS?nm+" is now out of stock":isOut(id)?nm+": none left. Add stock in Products & prices.":nm+" is in stock again ✓")});

// a size typed again (the box on each size)
const bsSize=inp=>bsRun(async()=>{
  const p=byId(+inp.dataset.bz);if(!p)return;const v=npClean(inp.value);
  if(v===p.size||!sizeOk(p,v)){inp.value=p.size;return}
  if(!(await bsSet(p,{size:v}))){inp.value=p.size;return}
  bsDel=null;drawBS();bsShop();toast((p.brand||p.name)+": size "+p.size+" ✓");
  $("bsList").querySelector(`[data-bz="${p.id}"]`)?.focus()});
const bsRename=inp=>bsBrSet(+inp.dataset.bn,npClean(inp.value),inp);
// a card's brand. inp: the brand box (null when the No brand switch turned it off)
const bsBrSet=(gi,v,inp)=>bsRun(async()=>{
  const g=bsGs[gi];if(!g)return;const back=()=>{if(inp)inp.value=g.brand;else{drawBS();bsFocus(`[data-bnb="${gi}"]`)}};
  const fix=!inp&&!v&&g.name.toLowerCase()!==bsAutoNm("",g.flav).toLowerCase();             // the No brand switch: the name becomes the kind too
  if(v===g.brand&&!fix){back();return}
  // the name follows the brand when it was made from it ("Araliya Keeri samba"; no brand: "Keeri samba")
  const auto=bsAutoN(g)||fix,nn=auto?bsAutoNm(v,g.flav):g.name;
  if(auto&&g.sizes.some(p=>P.some(x=>!g.sizes.includes(x)&&sameNS(x,nn,p.size,p.loose,p.flav)))){back();toast(nn+" is already in the list with the same size.");return}
  let n=0;for(const p of g.sizes){if(!(await bsSet(p,auto?{brand:v,name:nn}:{brand:v})))break;n++}
  bsDel=null;bsBrOpen=null;drawBS();bsShop();
  const id0=g.sizes[0].id,i=bsGs.findIndex(x=>x.sizes.some(s=>s.id===id0));if(i>=0)bsFocus(inp?`[data-bn="${i}"]`:`[data-bnb="${i}"]`);
  if(n===g.sizes.length)toast(v?(g.brand||"No brand")+" → "+v+" ✓":nn+": no brand ✓")});
// a card's flavour (v = "" for none). The name follows it when it was made from the brand and kind, or ends with the old flavour.
const bsFlSet=(gi,v,inp)=>bsRun(async()=>{
  const g=bsGs[gi];if(!g)return;if(v===g.flav){inp.value=g.flav;return}
  const nn=bsAutoN(g)?bsAutoNm(g.brand,v):flName(g.sizes[0],v);
  if(g.sizes.some(p=>P.some(x=>!g.sizes.includes(x)&&sameNS(x,nn,p.size,p.loose,v)))){inp.value=g.flav;toast(fullN({name:nn,flav:v})+" is already in the list with the same size.");return}
  let n=0;for(const p of g.sizes){if(!(await bsSet(p,nn!==p.name?{flav:v,name:nn}:{flav:v})))break;n++}
  bsDel=null;drawBS();bsShop();
  const id0=g.sizes[0].id,i=bsGs.findIndex(x=>x.sizes.some(s=>s.id===id0));if(i>=0)bsFocus(`[data-bf="${i}"]`);
  if(n===g.sizes.length)toast((g.brand||g.name)+": flavour "+(v||"none")+" ✓")});

const bsMove=sel=>bsRun(async()=>{
  const g=bsGs[+sel.dataset.bmv],t=sel.value;if(!g||!bsKinds(bsC).includes(t)||t===bsK)return;
  // the name follows the kind when it was made from the brand and kind ("Ratthi Coconut oil" -> "Ratthi Milk powder")
  const nn=kindName(g.sizes[0],t);
  if(nn!==g.name&&g.sizes.some(p=>P.some(x=>!g.sizes.includes(x)&&sameNS(x,nn,p.size,p.loose,p.flav)))){sel.value="";toast(fullN({name:nn,flav:g.flav})+" is already in the list with the same size.");return}
  let n=0;for(const p of g.sizes){if(!(await bsSet(p,nn!==p.name?{type:t,name:nn}:{type:t})))break;n++}
  drawBS();bsShop();drawCats();if(n===g.sizes.length)toast((g.brand||g.name)+" moved to "+t+" ✓");bsFocus(bsGs.length?"[data-bn]":`[data-bsk="${CSS.escape(t)}"]`)});

$("bsList").addEventListener("click",e=>{
  const w=e.target.closest("[data-bwauto]");          // a special offer goes back to the auto price
  if(w){if(w.disabled)return;const id=+w.dataset.bwauto;w.disabled=true;
    apSave({id,auto:true}).then(j=>{if(!j.ok){w.disabled=false;return}bsSync(id);bsShop();
      toast((j.p.brand||j.p.name)+" "+j.p.size+": auto price "+rs(j.p.price)+" ✓");$("bsList").querySelector(`[data-bp="${id}"]`)?.focus()});return}
  const d=e.target.closest("[data-bsd]");
  if(d){const id=+d.dataset.bsd;if(bsDel!==id){bsDel=id;drawBS();bsFocus(`[data-bsd="${id}"]`);return}
    bsRun(async()=>{const p=byId(id);if(!p)return;const i=bsGs.findIndex(g=>g.sizes.includes(p)),nm=(p.brand||p.name)+" "+p.size;
      if(!(await bsGone(id))){drawBS();return}
      bsDel=null;drawBS();bsShop();toast(nm+" deleted");
      (bsFocus(`[data-bsa="${i}"] [name="size"]`)||bsFocus("#bsBr"));if(LIVE)liveLoad()});return}
  const b=e.target.closest("[data-bdb]");if(!b)return;const g=bsGs[+b.dataset.bdb];if(!g)return;
  if(bsDel!=="b:"+g.key){bsDel="b:"+g.key;drawBS();bsFocus(`[data-bdb="${b.dataset.bdb}"]`);return}
  bsRun(async()=>{let n=0;for(const p of g.sizes){if(!(await bsGone(p.id)))break;n++}
    bsDel=null;drawBS();bsShop();drawCats();toast((g.brand||g.name)+": "+bsS(n,"size")+" deleted");bsFocus("#bsBr");if(LIVE)liveLoad()})});

// ---------- the brand photo: one photo for all sizes of a brand ----------
// it is kept on the first size; other sizes of the brand lose their own photo, so all sizes show the same one
const bsCrop=f=>new Promise(ok=>{
  if(!f.type.startsWith("image/")){toast("Please choose a photo (image file).");ok(null);return}
  if(f.size>15e6){toast("This photo is too big. Please choose one under 15 MB.");ok(null);return}
  const url=URL.createObjectURL(f),img=new Image();
  img.onload=()=>{const S=480,c=document.createElement("canvas"),m=Math.min(img.naturalWidth,img.naturalHeight),x=c.getContext("2d");c.width=c.height=S;
    x.fillStyle="#fff";x.fillRect(0,0,S,S);x.drawImage(img,(img.naturalWidth-m)/2,(img.naturalHeight-m)/2,m,m,0,0,S,S);URL.revokeObjectURL(url);ok(c.toDataURL("image/jpeg",.82))};
  img.onerror=()=>{URL.revokeObjectURL(url);toast("We couldn't open this photo. Please try another one.");ok(null)};
  img.src=url});
const bsPicSet=async(g,d)=>{                                     // d = photo, or "" to remove it
  const [p0,...rest]=g.sizes,others=rest.filter(p=>pimg[p.id]);
  if(LIVE){if(d||pimg[p0.id]){if(!(await apSave({id:p0.id,img:d})).ok)return false}
    for(const p of others)if(!(await apSave({id:p.id,img:""})).ok)return false;return true}
  const keep={...pimg};if(d)pimg[p0.id]=d;else delete pimg[p0.id];others.forEach(p=>delete pimg[p.id]);
  if(!savePimg()){pimg=keep;toast("Not enough space to save this photo. Remove some photos and try again.");return false}
  return true};
const bsPicDone=(key,m)=>{drawBS();bsShop();drawCats();toast(m);const i=bsGs.findIndex(x=>x.key===key);if(i>=0)bsFocus(`[data-bph="${i}"]`)};
const bsPhoto=inp=>{const g=bsGs[+inp.dataset.bph],f=inp.files[0];inp.value="";if(!g||!f)return;
  bsCrop(f).then(d=>{if(d)bsRun(async()=>{if(LIVE)toast("Saving the photo…");
    if(await bsPicSet(g,d))bsPicDone(g.key,"Photo saved for all sizes of "+(g.brand||g.name)+" ✓");else drawBS()})})};
$("bsList").addEventListener("click",e=>{const b=e.target.closest("[data-bphrm]");if(!b)return;const g=bsGs[+b.dataset.bphrm];if(!g)return;
  if(bsDel!=="ph:"+g.key){bsDel="ph:"+g.key;drawBS();bsFocus(`[data-bphrm="${b.dataset.bphrm}"]`);return}
  bsRun(async()=>{bsDel=null;if(await bsPicSet(g,""))bsPicDone(g.key,"Photos removed from "+(g.brand||g.name));else drawBS()})});
// a photo for one size
const bsOnePic=async(id,d)=>{
  if(LIVE)return(await apSave({id,img:d})).ok;
  const old=pimg[id];if(d)pimg[id]=d;else delete pimg[id];
  if(!savePimg()){if(old)pimg[id]=old;else delete pimg[id];toast("Not enough space to save this photo. Remove some photos and try again.");return false}
  return true};
const bsOneDone=(id,m)=>{drawBS();bsShop();drawCats();toast(m);bsFocus(`[data-szph="${id}"]`)};
const bsSzPhoto=inp=>{const id=+inp.dataset.szph,p=byId(id),f=inp.files[0];inp.value="";if(!p||!f)return;
  bsCrop(f).then(d=>{if(d)bsRun(async()=>{if(LIVE)toast("Saving the photo…");
    if(await bsOnePic(id,d))bsOneDone(id,"Photo saved for "+(p.brand||p.name)+" "+p.size+" ✓");else drawBS()})})};
$("bsList").addEventListener("click",e=>{const b=e.target.closest("[data-szphrm]");if(!b)return;const id=+b.dataset.szphrm,p=byId(id);if(!p)return;
  bsRun(async()=>{if(await bsOnePic(id,""))bsOneDone(id,"Photo removed from "+(p.brand||p.name)+" "+p.size);else drawBS()})});

// + Add size on a brand card
$("bsList").addEventListener("submit",e=>{const f=e.target.closest("[data-bsa]");if(!f)return;e.preventDefault();
  bsRun(async()=>{const i=+f.dataset.bsa,g=bsGs[i];if(!g)return;
    const sz=npClean(f.size.value);if(!sz){toast("Please type the size, for example 5 kg.");f.size.focus();return}
    const x=bsNums(f.cost.value,f.old.value,f.price.value);if(x.bad){toast(x.m);f[x.bad].focus();return}
    const p0=g.sizes[0],p=await bsNew({name:g.name,size:sz,cat:bsC,type:bsKindOf(p0),brand:g.brand,flav:g.flav,loose:bsTag(g)[0],pkt:bsTag(g)[1]},x);
    if(!p){f.size.focus();return}
    drawBS();bsShop();toast((g.brand||g.name)+" · "+p.size+" · "+rs(p.price)+(x.spec?" · special offer":"")+" added ✓");
    const j=bsGs.findIndex(x=>x.key===g.key);bsFocus(`[data-bsa="${j}"] [name="size"]`)})});

// + Add brand (or a product, when there is no kind)
$("bsNew").addEventListener("submit",e=>{e.preventDefault();bsRun(async()=>{
  let br=npClean($("bsBr").value),nm=npClean($("bsNm").value);const fl=npClean($("bsFl").value),sz=npClean($("bsSz").value),x=bsNums($("bsCs").value,$("bsOp").value,$("bsPr").value),
    xf={cost:"bsCs",old:"bsOp",price:"bsPr"};
  ["bsCs","bsOp","bsPr"].forEach(i=>mark(i,true));if(x.bad){const e=$(xf[x.bad]);e.closest(".f").querySelector(".err").textContent=x.m;mark(xf[x.bad],false)}
  const nob=!!bsK&&$("bsNo").checked;if(nob)br="";
  const ok=[bsK?mark("bsBr",nob||br.length>0):(mark("bsNm",nm.length>1),mark("bsBr",true)),mark("bsSz",!!sz),!x.bad];
  if(!bsK&&nm.length<2){$("bsNm").focus();return}
  const f=["bsBr","bsSz",xf[x.bad]][ok.indexOf(false)];if(f){$(f).focus();return}
  if(bsK){const g=bsGs.find(x=>x.flav.toLowerCase()===fl.toLowerCase()&&(nob?!x.brand&&x.name.toLowerCase()===bsAutoNm("",fl).toLowerCase():x.brand.toLowerCase()===br.toLowerCase()));   // a brand that is here already gets one more size
    if(g){br=g.brand;nm=g.name}else nm=bsAutoNm(nob?"":br,fl)}
  const p=await bsNew({name:nm,size:sz,cat:bsC,type:bsK,brand:br,flav:fl,loose:bsNK==="lo"?bsNL:0,pkt:bsNK==="pk"?bsNL:0},x);
  if(!p){mark(bsK?"bsBr":"bsNm",false);$("bsSz").focus();return}
  $("bsNew").reset();bsNoB(false);bsNL=0;bsNK="lo";["bsNm","bsBr","bsSz","bsCs","bsOp","bsPr"].forEach(i=>mark(i,true));
  drawBS();bsShop();drawCats();toast((br||nm)+(nob?" (no brand)":"")+(fl&&br?" "+fl:"")+" · "+p.size+" · "+rs(p.price)+(x.spec?" · special offer":"")+(p.loose?" · Loose tag":p.pkt?" · Packet tag":"")+" added ✓ Add its other sizes on its card.");
  const i=bsGs.findIndex(x=>x.key===bsKey(p));const c=bsFocus(`[data-bsa="${i}"] [name="size"]`);c?.closest(".bscard").scrollIntoView({block:"center"})})});
// No brand: the brand box is turned off, and the Loose tag goes on (it can be turned off again)
$("bsNo").addEventListener("change",e=>{const on=e.target.checked;bsNoB(on);if(on&&!bsNL){bsNL=1;bsNK="lo";bsNewLo()}if(!on)$("bsBr").focus()});
// the Tag switch: Packet when a brand is typed, else Loose
$("bsNLo").addEventListener("change",e=>{if(e.target.id!=="bsLo")return;bsNL=e.target.checked?1:0;if(bsNL)bsNK=npClean($("bsBr").value)&&!(bsK&&$("bsNo").checked)?"pk":"lo";bsNewLo();$("bsLo").focus()});
$("bsNLo").addEventListener("click",e=>{const b=e.target.closest("[data-nlc],[data-nlk]");if(!b)return;
  if("nlc" in b.dataset){bsNL=+b.dataset.c;bsNewLo();$("bsNLo").querySelector(`[data-nlc][data-c="${bsNL}"]`).focus()}
  else{bsNK=b.dataset.k;bsNewLo();$("bsNLo").querySelector(`[data-nlk][data-k="${bsNK}"]`).focus()}});
// a brand card's tag: the same tag on all its sizes. lo / pk = 0 none, 1 yellow, 2 red, 3 blue (one of them 0)
const bsLoSet=(i,lo,pk,fs)=>bsRun(async()=>{const g=bsGs[i];if(!g)return;let n=0;pk=lo?0:pk;
  const tw=g.sizes.find(p=>!!p.loose!==!!lo&&P.some(x=>!g.sizes.includes(x)&&sameNS(x,p.name,p.size,lo,p.flav)));
  if(tw){drawBS();bsFocus(fs(i));toast(twinTxt(tw,lo));return}
  for(const p of g.sizes){if((p.loose||0)===lo&&(p.pkt||0)===pk){n++;continue}
    if(LIVE){const j=await apSave({id:p.id,loose:lo,pkt:pk});if(!j.ok)break}else tagDemo(p,lo,pk);n++}
  drawBS();bsShop();const id0=g.sizes[0].id,k=bsGs.findIndex(x=>x.sizes.some(s=>s.id===id0));bsFocus(fs(k));
  if(n===g.sizes.length)toast((g.brand||g.name)+tagTxt(lo,pk))});
$("bsList").addEventListener("click",e=>{const b=e.target.closest("[data-blc],[data-blk]");if(!b||b.getAttribute("aria-pressed")==="true")return;
  const c0="blc" in b.dataset,i=+(c0?b.dataset.blc:b.dataset.blk),g=bsGs[i];if(!g)return;const[lo,pk]=bsTag(g),c=lo||pk||1;
  if(c0){const v=+b.dataset.c;bsLoSet(i,lo?v:0,lo?0:v,k=>`[data-blc="${k}"][data-c="${v}"]`)}
  else{const t=b.dataset.k;bsLoSet(i,t==="lo"?c:0,t==="pk"?c:0,k=>`[data-blk="${k}"][data-k="${t}"]`)}});
["bsCs","bsOp","bsPr"].forEach(i=>$(i).addEventListener("input",()=>{mark(i,true);if(i!=="bsPr")bsPh($("bsCs"),$("bsOp"),$("bsPr"),"e.g. 1290")}));
