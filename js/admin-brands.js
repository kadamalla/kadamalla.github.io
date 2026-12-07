/* 6/13  js/admin-brands.js
   Admin: Brands & sizes. Pick a category (Rice), then a kind (Keeri samba).
   Add the brands of that kind (Araliya, Nipuna…), and give each brand its sizes and prices.
   One product in the shop = one size of one brand. Customers see the same steps:
   category → kind → brand → size. Each size can have its own photo, or a brand can have one photo for all its sizes.
   Cost and stock count stay in "Products & prices". */
let bsC="",bsK=null,bsDel=null,bsBusy=false,bsGs=[],bsKOpen=false;
const BS_SH={hal:"sack",biscuits:"box",drinks:"bottle",choc:"box",sauce:"bottle",home:"box"};
const bsKinds=c=>CATS[c]?CATS[c][2]:[];
const bsKindOf=p=>bsKinds(p.cat).includes(p.type)?p.type:"";
const bsLoose=c=>P.some(p=>p.cat===c&&!bsKindOf(p));        // products with no kind in this category
const bsCanDel=p=>LIVE||p.id>=1000;                            // demo: only what you added
const bsKey=p=>(p.brand||p.name).toLowerCase();
// the brands of one kind: [{key,brand,name,sizes:[product…]}], sizes from cheap to dear
const bsGroups=(c,k)=>{const m=new Map();
  P.filter(p=>p.cat===c&&bsKindOf(p)===k).forEach(p=>{const y=bsKey(p);if(!m.has(y))m.set(y,[]);m.get(y).push(p)});
  return[...m.entries()].map(([key,L])=>{L.sort((a,b)=>a.price-b.price||a.id-b.id);return{key,brand:L[0].brand||"",name:L[0].name,sizes:L}})
    .sort((a,b)=>(a.brand||a.name).localeCompare(b.brand||b.name))};
const bsS=(n,w)=>n+" "+w+(n===1?"":"s");
const bsFocus=sel=>{const e=$("vAdmB").querySelector(sel);if(e)e.focus();return e};
const bsFlash=b=>{if(!b)return;b.classList.add("saved");setTimeout(()=>b.classList.remove("saved"),1500)};
const bsShop=()=>{drawGrid();drawHP();drawCart();drawChips()};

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
  const mv=bsK===""&&kinds.length;
  const row=(g,p)=>{const off=pout.includes(p.id),nm=esc((g.brand||g.name)+" "+p.size),im=pimg[p.id];return`<div class="bsrow${isOut(p.id)?" out":""}">
      <label class="bspic${im?" has":""}" style="${tint(CATS[bsC][1])}"><input type="file" accept="image/*" class="sr" data-szph="${p.id}" aria-label="${im?"Change":"Add"} the photo of ${nm}">${im?`<img src="${im}" alt="">`:`<span aria-hidden="true">+ Photo</span>`}</label>
      <b>${esc(p.size)}</b>
      <span class="prf">Rs<input type="number" inputmode="numeric" min="1" max="1000000" step="1" value="${p.price}" data-bp="${p.id}" aria-label="Price of ${nm} (Rs)"></span>
      <label class="stk"><input type="checkbox" role="switch" data-bo="${p.id}"${off?"":" checked"} aria-label="In stock: ${nm}"><span>${stkLab(p.id)}</span></label>
      <span class="bsra">${im?`<button type="button" class="rm" data-szphrm="${p.id}" aria-label="Remove the photo of ${nm}">Remove photo</button>`:""}${bsCanDel(p)?`<button type="button" class="rm del" data-bsd="${p.id}" aria-label="Delete ${nm}">${bsDel===p.id?"Tap again to delete":"Delete"}</button>`:""}</span></div>`};
  $("bsList").innerHTML=bsGs.map((g,i)=>{const auto=g.brand&&g.name.toLowerCase()===(g.brand+" "+bsK).toLowerCase(),all=g.sizes.every(bsCanDel),dk="b:"+g.key;return`<div class="bscard">
    <div class="bshead"><div class="pic" style="${tint(CATS[bsC][1])}">${ppic(g.sizes[0])}</div>
      <div class="bsbn"><label class="f">${bsK?"Brand":"Brand (optional)"}<input data-bn="${i}" value="${esc(g.brand)}" maxlength="30" autocomplete="off" list="bsBrL" placeholder="${bsK?"Brand name":"None"}"></label>
      ${auto?"":`<small>Name: ${esc(g.name)}</small>`}</div>
      <span class="bsn">${bsS(g.sizes.length,"size")}</span></div>
    ${(()=>{const has=g.sizes.some(p=>pimg[p.id]),nm=esc(g.brand||g.name);return`<div class="bsph"><label class="ghost upl"><input type="file" accept="image/*" class="sr" data-bph="${i}" aria-label="One photo for all sizes of ${nm}">One photo for all sizes</label>${has?`<button type="button" class="rm" data-bphrm="${i}">${bsDel==="ph:"+g.key?"Tap again to remove all photos":"Remove all photos"}</button>`:""}<small>${has?"Customers see the photo of the size they pick. A size with no photo shows another size's photo.":"No photos yet. Customers see a drawing. Add one photo for all sizes here, or tap + Photo next to a size."}</small></div>`})()}
    <div class="bssz">${g.sizes.map(p=>row(g,p)).join("")}</div>
    <form class="bsadd" data-bsa="${i}" novalidate><input name="size" maxlength="20" autocomplete="off" placeholder="New size, e.g. 10 kg" aria-label="New size of ${esc(g.brand||g.name)}"><span class="prf">Rs<input name="price" type="number" inputmode="numeric" min="1" max="1000000" step="1" placeholder="Price" aria-label="Price of the new size (Rs)"></span><button class="ghost" type="submit">+ Add size</button></form>
    ${mv||all?`<div class="bsfoot">${mv?`<label class="prw"><small>Move to kind</small><select data-bmv="${i}" aria-label="Move ${esc(g.brand||g.name)} to a kind"><option value="">Pick a kind…</option>${kinds.map(k=>`<option>${esc(k)}</option>`).join("")}</select></label>`:""}${all?`<button type="button" class="rm del" data-bdb="${i}">${bsDel===dk?"Tap again to delete all "+bsS(g.sizes.length,"size"):"Delete "+(bsK?"brand":"product")}</button>`:""}</div>`:""}
  </div>`}).join("")||`<p class="hint">${!kinds.length&&bsK===""&&!loose?esc(cn)+' has no kinds yet. Tap "+ Add kind" to add one (for example Keeri samba), or add a product without a kind below.':bsK?"No brands in "+esc(bsK)+" yet. Add the first one below.":"Nothing here."}</p>`;
  // the form at the bottom
  $("bsNewH").textContent=bsK?"Add a brand to "+bsK:"Add a product to "+cn;
  $("bsNmW").hidden=!!bsK;$("bsBrT").textContent=bsK?"Brand":"Brand (optional)";
  $("bsBrL").innerHTML=[...new Set(P.filter(p=>p.cat===bsC&&p.brand).map(p=>p.brand))].sort().map(b=>`<option value="${esc(b)}">`).join("");
};

// ---------- save helpers (real shop: the server; demo: this browser) ----------
// add one size. o = {name,size,cat,type,brand,price}. Returns the product, or null.
const bsNew=async o=>{
  if(P.some(p=>p.name.toLowerCase()===o.name.toLowerCase()&&p.size.toLowerCase()===o.size.toLowerCase())){toast(o.name+" · "+o.size+" is already in the list.");return null}
  if(LIVE){const j=await apSave({...o,old:0,desc:""});return j.ok?j.p:null}
  const id=Math.max(999,...P.map(p=>p.id))+1,p={id,...o,old:0,old0:0,shape:BS_SH[o.cat]||"bag",pop:5,desc:""};
  P.push(p);pnew.push(p);svj("pnew",pnew);return p};
// change some fields of one product (brand, name, type)
const bsSet=async(p,b)=>{
  if(LIVE){const j=await apSave({id:p.id,...b});return j.ok}
  if(b.name&&p.id<1000)delete b.name;                          // demo: built-in names stay
  Object.assign(p,b);ptb[p.id]=[p.cat,p.type,p.brand];svj("ptb",ptb);svj("pnew",pnew);return true};
const bsGone=async id=>{
  if(LIVE){const j=await sapi("/admin/product/delete",{id});if(!j.ok){if(!admFail(j))toast(j.err);return false}liveGone(id);return true}
  demoGone(id);return true};
const bsRun=async f=>{if(bsBusy)return;bsBusy=true;$("vAdmB").classList.add("busy");try{await f()}finally{bsBusy=false;$("vAdmB").classList.remove("busy")}};
const bsCheck=(sz,pr)=>{
  if(!sz){toast("Please type the size, for example 5 kg.");return 1}
  if(!(Number.isInteger(pr)&&pr>=1&&pr<=1e6)){toast("Please type the price: a whole number from 1 to 1,000,000.");return 2}
  return 0};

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
  const sk=e.target.closest("[data-bo]");if(sk){bsStock(sk);return}
  const bn=e.target.closest("[data-bn]");if(bn){bsRename(bn);return}
  const mv=e.target.closest("[data-bmv]");if(mv&&mv.value)bsMove(mv)});
$("bsList").addEventListener("keydown",e=>{
  const inp=e.target.closest("[data-bp],[data-bn]");if(!inp||e.key!=="Enter")return;e.preventDefault();
  if(inp.dataset.bn!==undefined){inp.blur();return}            // the change event saves
  const all=[...$("bsList").querySelectorAll("[data-bp]")],nx=all[all.indexOf(inp)+1];
  if(nx){nx.focus();nx.select()}else inp.blur()});
$("bsList").addEventListener("focusin",e=>{const inp=e.target.closest("[data-bp]");if(inp)setTimeout(()=>inp.select(),0)});

const bsPrice=inp=>{
  const id=+inp.dataset.bp,p=byId(id);if(!p)return;const raw=inp.value.trim(),v=Number(raw),box=inp.closest(".prf");
  if(raw===""||v===p.price){inp.value=p.price;return}
  if(!Number.isInteger(v)||v<1||v>1e6){inp.value=p.price;toast("Please type a whole number from 1 to 1,000,000.");return}
  const was=p.price,nm=(p.brand||p.name)+" "+p.size,done=()=>{
    const now=$("bsList").querySelector(`[data-bp="${id}"]`);bsFlash(now?.closest(".prf"));bsShop();toast(nm+": "+rs(was)+" → "+rs(byId(id).price)+" ✓")};
  if(LIVE){box.classList.add("busy");
    apSave({id,price:v}).then(j=>{box.classList.remove("busy");const now=$("bsList").querySelector(`[data-bp="${id}"]`);
      if(now&&document.activeElement!==now)now.value=byId(id)?.price??"";if(j.ok)done()});return}
  p.price=v;p.old=p.old0>v?p.old0:0;pchg[id]=[v,Date.now()];svj("pchg",pchg);done()};

const bsStock=sk=>bsRun(async()=>{
  const id=+sk.dataset.bo,p=byId(id),inS=sk.checked,nm=(p.brand||p.name)+" "+p.size;
  if(LIVE){sk.disabled=true;const j=await apSave({id,out:!inS});if(!j.ok){drawBS();return}}
  else{pout=inS?pout.filter(x=>x!==id):[...pout,id];svj("pout",pout)}
  drawBS();bsShop();bsFocus(`[data-bo="${id}"]`);
  toast(!inS?nm+" is now out of stock":isOut(id)?nm+": none left. Add stock in Products & prices.":nm+" is in stock again ✓")});

const bsRename=inp=>bsRun(async()=>{
  const g=bsGs[+inp.dataset.bn];if(!g)return;const v=npClean(inp.value);
  if(v===g.brand){inp.value=g.brand;return}
  if(!v&&bsK){inp.value=g.brand;toast("Please type a brand name.");return}
  // the name follows the brand when it was made from it ("Araliya Keeri samba")
  const auto=g.brand&&bsK&&v&&g.name.toLowerCase()===(g.brand+" "+bsK).toLowerCase(),nn=auto?v+" "+bsK:g.name;
  if(auto&&g.sizes.some(p=>P.some(x=>!g.sizes.includes(x)&&x.name.toLowerCase()===nn.toLowerCase()&&x.size.toLowerCase()===p.size.toLowerCase()))){inp.value=g.brand;toast(nn+" is already in the list with the same size.");return}
  let n=0;for(const p of g.sizes){if(!(await bsSet(p,auto?{brand:v,name:nn}:{brand:v})))break;n++}
  bsDel=null;drawBS();bsShop();
  const i=bsGs.findIndex(x=>x.key===(v||nn).toLowerCase());if(i>=0)bsFocus(`[data-bn="${i}"]`);
  if(n===g.sizes.length)toast(v?(g.brand||g.name)+" → "+v+" ✓":"Brand removed from "+g.name)});

const bsMove=sel=>bsRun(async()=>{
  const g=bsGs[+sel.dataset.bmv],t=sel.value;if(!g||!bsKinds(bsC).includes(t))return;
  for(const p of g.sizes)if(!(await bsSet(p,{type:t})))break;
  drawBS();bsShop();drawCats();toast((g.brand||g.name)+" moved to "+t+" ✓");bsFocus(bsGs.length?"[data-bn]":`[data-bsk="${CSS.escape(t)}"]`)});

$("bsList").addEventListener("click",e=>{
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
    const sz=npClean(f.size.value),pr=Number(f.price.value),bad=bsCheck(sz,f.price.value===""?NaN:pr);
    if(bad){(bad===1?f.size:f.price).focus();return}
    const p0=g.sizes[0],p=await bsNew({name:g.name,size:sz,cat:bsC,type:bsKindOf(p0),brand:g.brand,price:pr});
    if(!p){f.size.focus();return}
    drawBS();bsShop();toast((g.brand||g.name)+" · "+p.size+" added ✓");
    const j=bsGs.findIndex(x=>x.key===g.key);bsFocus(`[data-bsa="${j}"] [name="size"]`)})});

// + Add brand (or a product, when there is no kind)
$("bsNew").addEventListener("submit",e=>{e.preventDefault();bsRun(async()=>{
  let br=npClean($("bsBr").value),nm=npClean($("bsNm").value);const sz=npClean($("bsSz").value),raw=$("bsPr").value,pr=Number(raw);
  const ok=[bsK?mark("bsBr",br.length>0):(mark("bsNm",nm.length>1),mark("bsBr",true)),mark("bsSz",!!sz),mark("bsPr",raw!==""&&Number.isInteger(pr)&&pr>=1&&pr<=1e6)];
  if(!bsK&&nm.length<2){$("bsNm").focus();return}
  const f=["bsBr","bsSz","bsPr"][ok.indexOf(false)];if(f){$(f).focus();return}
  if(bsK){const g=bsGs.find(x=>x.brand.toLowerCase()===br.toLowerCase());   // a brand that is here already gets one more size
    if(g){br=g.brand;nm=g.name}else nm=br+" "+bsK}
  const p=await bsNew({name:nm,size:sz,cat:bsC,type:bsK,brand:br,price:pr});
  if(!p){mark(bsK?"bsBr":"bsNm",false);$("bsSz").focus();return}
  $("bsNew").reset();["bsNm","bsBr","bsSz","bsPr"].forEach(i=>mark(i,true));
  drawBS();bsShop();drawCats();toast((br||nm)+" · "+p.size+" added ✓ Add its other sizes on its card.");
  const i=bsGs.findIndex(x=>x.key===bsKey(p));const c=bsFocus(`[data-bsa="${i}"] [name="size"]`);c?.closest(".bscard").scrollIntoView({block:"center"})})});
