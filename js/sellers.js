/* js/sellers.js  (after driver-panel.js)
   Outside sellers (home bakers and others).
   - Admin Sellers page (#admin/sellers): add sellers (Google email), commission
     (% or a fixed amount), the "we deliver over Rs ..." amount, and change, hide
     or remove any seller item.
   - Seller panel (#seller, #seller/page): the seller adds their own items and
     sets up their own page (logo, cover photo, about).
   The customer price = the seller's price + the shop's commission. The seller
   only sees their own price.
   Demo site: saved in this browser. Real shop: /api/admin/seller... and
   /api/seller/... (see server/src/sellers.js).
   All js files share the same names, so keep the order in index.html. */

const selPrice=(price,s)=>price+(s.ctype==="fix"?s.cval:Math.round(price*s.cval/100));
const selCom=s=>s.ctype==="fix"?rs(s.cval)+" per item":s.cval+"%";
const selMode=it=>it.mode==="pre"?"Pre-order"+(it.lead?" · "+it.lead+(it.lead===1?" day":" days")+" before":" · same day"):"Ready now";

// ---------- checks (the server checks the same) ----------
const selItemErr=b=>{
  if(b.name.length<2)return{err:"Enter the item name.",field:"name"};
  if(b.name.length>60)return{err:"The name is too long (60 letters at most).",field:"name"};
  if(b.size.length>24)return{err:"The size is too long.",field:"size"};
  if(b.about.length>300)return{err:"The details are too long (300 letters at most).",field:"about"};
  if(!Number.isInteger(b.price)||b.price<1||b.price>500000)return{err:"Enter the price in rupees, like 1500.",field:"price"};
  if(b.mode!=="ready"&&b.mode!=="pre")return{err:"Choose Ready or Pre-order.",field:"mode"};
  if(!Number.isInteger(b.lead)||b.lead<0||b.lead>14)return{err:"Days before must be 0 to 14.",field:"lead"};
  return null;
};
const selSellerErr=b=>{
  if(b.name.length<2)return{err:"Enter the seller's name or shop name.",field:"name"};
  if(b.name.length>60)return{err:"The name is too long (60 letters at most).",field:"name"};
  if(digits(b.phone).length<9)return{err:"Enter a phone number like 077 123 4567.",field:"phone"};
  if(!EMAIL_RE.test(b.email))return{err:"Enter the seller's Google email (Gmail), like name@gmail.com.",field:"email"};
  const max=b.ctype==="fix"?100000:100;
  if(!Number.isInteger(b.cval)||b.cval<0||b.cval>max)return{err:b.ctype==="fix"?"Enter the commission in rupees, like 100.":"Enter the commission as a % from 0 to 100.",field:"cval"};
  return null;
};

// ---------- demo data (this browser only) ----------
const SEL_DEF={min:5000,
  sellers:[{id:1,name:"Nimal's Cakes",phone:"077 123 4567",email:"nimalcakes@gmail.com",ctype:"pct",cval:10,about:"Home made cakes. Birthday cakes made to order.",area:"Kadawatha",logo:"",cover:"",hidden:false}],
  items:[{id:2,seller:1,name:"Chocolate cake",size:"1kg",about:"Soft chocolate cake with chocolate icing. Tell us the name to write on it.",price:3500,mode:"pre",stock:true,lead:1,pic:"",hidden:false,changed:0},
         {id:1,seller:1,name:"Butter cake",size:"500g",about:"",price:1200,mode:"ready",stock:true,lead:0,pic:"",hidden:false,changed:0}]};
let selD=ldj("sellersDemo",null);if(!selD||!Array.isArray(selD.sellers)||!Array.isArray(selD.items))selD=clone(SEL_DEF);
let selMe=load("selMe",null);       // demo: which seller is using this phone
const selDSave=()=>{try{localStorage.setItem("sellersDemo",JSON.stringify(selD));return true}catch(e){return false}};

// the same answers as the server, from the demo data
const selDemo=(p,b)=>{
  const D=selD,ok=o=>({ok:true,...o}),no=(err,field,http=400)=>({ok:false,err,field,http});
  const full=()=>{if(selDSave())return null;return no("This browser is full. Please use smaller photos or remove some.")};
  const n=id=>D.items.filter(i=>i.seller===id).length;
  const adm=s=>({...s,items:n(s.id)});
  const out=s=>{const{email,ctype,cval,...o}=s;return o};
  const item=(sellerId,admin)=>{
    const e=selItemErr(b);if(e)return no(e.err,e.field);
    const it={name:b.name,size:b.size,about:b.about,price:b.price,mode:b.mode,lead:b.mode==="pre"?b.lead:0,stock:b.stock!==false,pic:typeof b.pic==="string"?b.pic:"",changed:Date.now()};
    let r;
    if(b.id){r=D.items.find(i=>i.id===b.id&&(admin||i.seller===sellerId));if(!r)return no("This item was not found. It may have been deleted.","",404);Object.assign(r,it)}
    else{if(admin){const s=D.sellers.find(x=>x.id===b.seller);if(!s)return no("This seller was not found.","",404);sellerId=s.id}if(n(sellerId)>=100)return no("You can have up to 100 items.");
      r={id:Math.max(0,...D.items.map(i=>i.id))+1,seller:sellerId,hidden:false,...it};D.items.unshift(r)}
    return full()||ok({item:clone(r)});
  };
  const del=(sellerId,admin)=>{const r=D.items.find(i=>i.id===b.id&&(admin||i.seller===sellerId));if(!r)return no("This item was not found. It may have been deleted.","",404);
    D.items=D.items.filter(i=>i!==r);selDSave();return ok({})};
  const hide=L=>{const r=L.find(x=>x.id===b.id);if(!r)return no("This was not found.","",404);r.hidden=!!b.hidden;selDSave();return ok({hidden:r.hidden})};
  // admin
  if(p==="/admin/sellers")return ok({sellers:D.sellers.map(adm),items:clone(D.items),min:D.min});
  if(p==="/admin/seller"){const e=selSellerErr(b);if(e)return no(e.err,e.field);
    if(D.sellers.some(s=>s.email===b.email&&s.id!==b.id))return no("This email is already a seller.","email",409);
    const v={name:b.name,phone:b.phone,email:b.email,ctype:b.ctype,cval:b.cval};let s;
    if(b.id){s=D.sellers.find(x=>x.id===b.id);if(!s)return no("This seller was not found.","",404);Object.assign(s,v)}
    else{if(D.sellers.length>=50)return no("You can have up to 50 sellers.");s={id:Math.max(0,...D.sellers.map(x=>x.id))+1,...v,about:"",area:"",logo:"",cover:"",hidden:false};D.sellers.push(s)}
    selDSave();return ok({seller:adm(s)})}
  if(p==="/admin/seller/delete"){D.sellers=D.sellers.filter(s=>s.id!==b.id);D.items=D.items.filter(i=>i.seller!==b.id);if(selMe===b.id){selMe=null;store("selMe",null)}selDSave();return ok({})}
  if(p==="/admin/seller/hide")return hide(D.sellers);
  if(p==="/admin/seller/min"){if(!Number.isInteger(b.min)||b.min<0||b.min>1000000)return no("Enter the amount in rupees, like 5000.","min");D.min=b.min;selDSave();return ok({min:D.min})}
  if(p==="/admin/seller/item")return item(null,true);
  if(p==="/admin/seller/item/hide")return hide(D.items);
  if(p==="/admin/seller/item/delete")return del(null,true);
  // seller
  const me=D.sellers.find(s=>s.id===selMe);
  if(p==="/seller/me")return ok({seller:me?out(me):null});
  if(!me)return{ok:false,err:"Please log in again.",http:401,seller:true};
  if(p==="/seller/items")return ok({items:clone(D.items.filter(i=>i.seller===me.id))});
  if(p==="/seller/item")return item(me.id,false);
  if(p==="/seller/item/delete")return del(me.id,false);
  if(p==="/seller/page"){if(b.about.length>500)return no("The about text is too long (500 letters at most).","about");if(b.area.length>60)return no("The area is too long.","area");
    Object.assign(me,{about:b.about,area:b.area,logo:b.logo||"",cover:b.cover||""});return full()||ok({seller:out(me)})}
  return no("Not found.","",404);
};
const selApi=async(p,b)=>LIVE?sapi(p,b):selDemo(p,b===undefined?{}:clone(b));

// ---------- photos ----------
// any photo -> a JPEG cut to W x H from the middle (items and logo: square, cover: wide)
const selCrop=(f,W,H)=>new Promise(ok=>{
  if(!f.type.startsWith("image/")){toast("Please choose a photo (image file).");ok(null);return}
  if(f.size>15e6){toast("This photo is too big. Please choose one under 15 MB.");ok(null);return}
  const url=URL.createObjectURL(f),img=new Image();
  img.onload=()=>{const c=document.createElement("canvas"),x=c.getContext("2d"),iw=img.naturalWidth,ih=img.naturalHeight,s=Math.min(iw/W,ih/H),w=W*s,h=H*s;
    c.width=W;c.height=H;x.fillStyle="#fff";x.fillRect(0,0,W,H);x.drawImage(img,(iw-w)/2,(ih-h)/2,w,h,0,0,W,H);URL.revokeObjectURL(url);ok(c.toDataURL("image/jpeg",.82))};
  img.onerror=()=>{URL.revokeObjectURL(url);toast("We couldn't open this photo. Please try another one.");ok(null)};
  img.src=url});
// a photo button: shows the photo, or a "+ Photo" label. data-sp = which photo.
const selPicBtn=(k,v,label,wide)=>`<span class="slph${wide?" wide":""}${v?" has":""}"><label class="slpick">${v?`<img src="${esc(v)}" alt="">`:`<span>${label}</span>`}<input type="file" accept="image/*" data-sp="${k}" hidden></label>${v?`<button type="button" class="slpx" data-spx="${k}" aria-label="Remove photo">×</button>`:""}</span>`;

// ---------- the item form (seller panel and admin page) ----------
// s: the seller (admin only, to show the customer price)
const selItemForm=(it,s)=>{
  it=it||{name:"",size:"",about:"",price:"",mode:"ready",stock:true,lead:1,pic:""};
  return`<form class="slform" novalidate data-form="${it.id||"new"}">
    <div class="slrow">${selPicBtn("pic",it.pic,"+ Photo")}
      <div class="slcol"><label class="f">Item name<input name="name" maxlength="60" value="${esc(it.name)}" placeholder="e.g. Chocolate cake" autocomplete="off"></label>
      <label class="f">Size<input name="size" maxlength="24" value="${esc(it.size)}" placeholder="e.g. 1kg, 12 pieces" autocomplete="off"></label></div></div>
    <label class="f">Details<textarea name="about" maxlength="300" rows="2" placeholder="What is it, what is inside">${esc(it.about)}</textarea></label>
    <label class="f">${s?"Seller price (Rs)":"Your price (Rs)"}<input name="price" inputmode="numeric" value="${it.price||""}" placeholder="e.g. 1500" autocomplete="off"></label>
    ${s?`<p class="hint slsite" data-site></p>`:""}
    <fieldset class="slmode"><legend>How customers buy it</legend>
      <label class="opt"><input type="radio" name="mode" value="ready"${it.mode!=="pre"?" checked":""}><span><b>Ready</b><small>Made already. Customers buy it now.</small></span></label>
      <label class="opt"><input type="radio" name="mode" value="pre"${it.mode==="pre"?" checked":""}><span><b>Pre-order</b><small>Customers choose a day. You make it for that day.</small></span></label>
    </fieldset>
    <label class="f" data-lead${it.mode!=="pre"?" hidden":""}>Order how many days before?<select name="lead">${[0,1,2,3,4,5,6,7,10,14].map(d=>`<option value="${d}"${d===(it.mode==="pre"?it.lead:1)?" selected":""}>${d?d+(d===1?" day":" days")+" before":"Same day"}</option>`).join("")}</select></label>
    <label class="stk"><input type="checkbox" role="switch" name="stock"${it.stock!==false?" checked":""}><span>Available now</span></label>
    <p class="msg" role="status"></p>
    <div class="slbtns"><button class="order" type="submit">${it.id?"Save":"Add item"}</button><button class="ghost" type="button" data-cancel>Cancel</button></div>
  </form>`;
};
const selFormRead=F=>({
  name:F.elements.name.value.trim().replace(/\s+/g," "),size:F.elements.size.value.trim().replace(/\s+/g," "),about:F.elements.about.value.trim(),
  price:+digits(F.elements.price.value)||0,mode:F.querySelector("[name=mode]:checked")?.value||"",lead:+F.elements.lead.value,stock:F.elements.stock.checked
});
const selBad=(F,j)=>{const m=F.querySelector(".msg");m.textContent=j.err;m.className="msg bad";
  const f=j.field&&F.querySelector(`[name="${j.field}"]`);if(f)f.focus()};
const selSiteLine=(F,s)=>{const p=F.querySelector("[data-site]");if(!p)return;const v=+digits(F.elements.price.value)||0;
  p.textContent=v?"Customers pay "+rs(selPrice(v,s))+" ("+selCom(s)+" for the shop)":""};
// photo picks, mode and price changes inside any seller form (the photo is kept on the form)
const selFormWire=(root,sOf)=>{
  root.addEventListener("change",async e=>{
    const F=e.target.closest("form.slform,form.slpage");if(!F)return;
    if(e.target.name==="mode"){const l=F.querySelector("[data-lead]");if(l)l.hidden=e.target.value!=="pre"}
    const k=e.target.dataset.sp;if(!k||!e.target.files[0])return;
    const wide=k==="cover",d=await selCrop(e.target.files[0],wide?960:480,wide?400:480);e.target.value="";if(!d)return;
    F._p=F._p||{};F._p[k]=d;selPicShow(F,k,d);
  });
  root.addEventListener("click",e=>{const b=e.target.closest("[data-spx]");if(!b)return;const F=b.closest("form");F._p=F._p||{};F._p[b.dataset.spx]="";selPicShow(F,b.dataset.spx,"")});
  root.addEventListener("input",e=>{if(e.target.name==="price"){const F=e.target.closest("form.slform"),s=sOf&&sOf(F);if(F&&s)selSiteLine(F,s)}});
};
const selPicShow=(F,k,v)=>{const w=F.querySelector(`[data-sp="${k}"]`).closest(".slph"),lab={pic:"+ Photo",logo:"+ Logo",cover:"+ Cover photo"}[k];
  w.outerHTML=selPicBtn(k,v,lab,k==="cover")};
const selPicOf=(F,k,old)=>F._p&&k in F._p?F._p[k]:old||"";

// one item card (seller panel and admin page). s: the seller (admin only)
const selItemCard=(it,s)=>`<div class="slit${it.hidden?" off":""}" data-iid="${it.id}">
  <span class="slimg">${it.pic?`<img src="${esc(it.pic)}" alt="" loading="lazy">`:`<span>No photo</span>`}</span>
  <div class="slinfo"><b>${esc(it.name)}${it.size?` <small>${esc(it.size)}</small>`:""}</b>
    <span>${s?"Seller "+rs(it.price)+" · Customers pay <b>"+rs(selPrice(it.price,s))+"</b>":"Your price <b>"+rs(it.price)+"</b>"}</span>
    <span class="slmeta"><em class="sltag ${it.mode}">${selMode(it)}</em>${it.stock?"":`<em class="sltag no">Not available</em>`}${it.hidden?`<em class="sltag no">${s?"Hidden":"Hidden by the shop"}</em>`:""}</span></div>
  <div class="slact"><button type="button" class="ghost" data-iedit>Edit</button>${s?`<button type="button" class="ghost" data-ihide>${it.hidden?"Show":"Hide"}</button>`:""}${s||!it.hidden?`<button type="button" class="ghost" data-idel>${s?"Remove":"Delete"}</button>`:""}</div>
</div>`;

// ================= admin Sellers page =================
let selA=null,selABusy=null,selAErr="",selAEd=null,selIEd=null,selAOpen=null;   // selAOpen: seller id whose items are shown
const selAS=id=>selA&&selA.sellers.find(s=>s.id===id);
const loadAS=()=>selABusy||(selABusy=(async()=>{
  const j=await selApi("/admin/sellers");selABusy=null;
  if(j.ok){selA={sellers:j.sellers||[],items:j.items||[],min:j.min??5000};selAErr=""}
  else if(admFail(j))return;else selAErr=j.err;
  if(!$("vAdmS").hidden)drawAS();
  if(!$("vAdmP").hidden){drawAps();if(!$("apCakes").hidden)drawCk(true)}
})());
const selAFail=j=>{if(!admFail(j))toast(j.err)};
const drawAS=()=>{
  $("slLink").textContent=location.origin+location.pathname+"#seller";
  if(!selA){$("slCount").textContent="";$("slList").innerHTML=`<p class="hint">${selAErr?esc(selAErr):"Loading sellers…"}</p>`;$("slItems").innerHTML="";if(!selAErr)loadAS();return}
  const S=selA.sellers,I=selA.items;
  $("slCount").textContent=S.length+(S.length===1?" seller":" sellers");
  if(document.activeElement!==$("slMin"))$("slMin").value=selA.min;
  $("slList").innerHTML=S.map(s=>{const n=I.filter(i=>i.seller===s.id).length;return`<div class="drrow slsel${s.hidden?" off":""}" data-sid="${s.id}">
    <div><b>${esc(s.name)}${s.hidden?` <em class="sltag no">Hidden</em>`:""}</b><small>${esc(s.phone)} · ${esc(s.email)}</small><small>Commission: <b>${selCom(s)}</b></small></div>
    <button type="button" class="cnt" data-sopen aria-expanded="${selAOpen===s.id}">${n} ${n===1?"item":"items"}</button>
    <div class="slact"><button type="button" class="ghost" data-sedit>Edit</button><button type="button" class="ghost" data-shide>${s.hidden?"Show":"Hide"}</button><button type="button" class="ghost" data-sdel>Remove</button></div>
  </div>`}).join("")||`<p class="hint">No sellers yet. Add one below.</p>`;
  // the add / change form
  const e=selAS(selAEd);
  $("slFormH").textContent=e?"Change "+e.name:"Add a seller";$("slSave").textContent=e?"Save":"Add seller";$("slCancel").hidden=!e;
  // items of the open seller
  const o=selAS(selAOpen);
  if(!o){selAOpen=null;$("slItems").innerHTML=`<p class="hint">${S.length?"Tap a seller's item count to see their items.":"Seller items show here."}</p>`;return}
  const L=I.filter(i=>i.seller===o.id);
  $("slItems").innerHTML=`<h3 class="slh">${esc(o.name)}</h3>`+(L.map(it=>selIEd===it.id?`<div class="slit edit" data-iid="${it.id}">${selItemForm(it,o)}</div>`:selItemCard(it,o)).join("")||`<p class="hint">No items yet.</p>`);
  const F=$("slItems").querySelector("form.slform");if(F)selSiteLine(F,o);
};
const slFormFill=s=>{$("slName").value=s?s.name:"";$("slPhone").value=s?s.phone:"";$("slEmail").value=s?s.email:"";$("slCType").value=s?s.ctype:"pct";$("slCVal").value=s?s.cval:"";$("slMsg").textContent="";$("slMsg").className="msg"};
let slBusy=false;
$("slForm").addEventListener("submit",async e=>{
  e.preventDefault();if(slBusy||!selA)return;
  const b={name:$("slName").value.trim().replace(/\s+/g," "),phone:$("slPhone").value.trim(),email:$("slEmail").value.trim().toLowerCase(),ctype:$("slCType").value==="fix"?"fix":"pct",cval:$("slCVal").value.trim()===""?NaN:+$("slCVal").value.trim()};
  if(selAEd)b.id=selAEd;
  const m=$("slMsg"),F={name:"slName",phone:"slPhone",email:"slEmail",cval:"slCVal"},bad=j=>{m.textContent=j.err;m.className="msg bad";if(F[j.field])$(F[j.field]).focus()};
  const x=selSellerErr(b);if(x)return bad(x);
  slBusy=true;m.textContent="Saving…";m.className="msg";
  const j=await selApi("/admin/seller",b);slBusy=false;
  if(!j.ok){if(!admFail(j))bad(j);return}
  const i=selA.sellers.findIndex(s=>s.id===j.seller.id);if(i>=0)selA.sellers[i]=j.seller;else selA.sellers.push(j.seller);
  selAEd=null;slFormFill(null);m.textContent=(i>=0?"Saved.":j.seller.name+" added."+(LIVE?" They can now log in to the seller panel with "+j.seller.email+".":""));m.className="msg ok";drawAS();
});
$("slCType").addEventListener("change",()=>{$("slCVal").placeholder=$("slCType").value==="fix"?"e.g. 100":"e.g. 10"});
$("slCancel").addEventListener("click",()=>{selAEd=null;slFormFill(null);drawAS()});
$("slMinF").addEventListener("submit",async e=>{
  e.preventDefault();const m=$("slMinMsg"),v=$("slMin").value.trim(),min=/^\d{1,7}$/.test(digits(v))&&digits(v)===v.replace(/[,\s]/g,"")?+digits(v):NaN;
  if(!Number.isInteger(min)||min>1000000){m.textContent="Enter the amount in rupees, like 5000.";m.className="msg bad";$("slMin").focus();return}
  m.textContent="Saving…";m.className="msg";
  const j=await selApi("/admin/seller/min",{min});
  if(!j.ok){if(!admFail(j)){m.textContent=j.err;m.className="msg bad"}return}
  selA.min=j.min;$("slMin").value=j.min;m.textContent="Saved. Seller orders over "+rs(j.min)+": we deliver.";m.className="msg ok";
});
$("slList").addEventListener("click",async e=>{
  const r=e.target.closest("[data-sid]");if(!r||!selA)return;const s=selAS(+r.dataset.sid);if(!s)return;
  if(e.target.closest("[data-sopen]")){selAOpen=selAOpen===s.id?null:s.id;selIEd=null;drawAS();if(selAOpen)$("slItems").scrollIntoView({behavior:"smooth",block:"start"});return}
  if(e.target.closest("[data-sedit]")){selAEd=s.id;slFormFill(s);drawAS();$("slForm").scrollIntoView({behavior:"smooth",block:"center"});$("slName").focus({preventScroll:true});return}
  const b=e.target.closest("[data-shide],[data-sdel]");if(!b||b.disabled)return;
  if(b.matches("[data-shide]")){b.disabled=true;const j=await selApi("/admin/seller/hide",{id:s.id,hidden:!s.hidden});b.disabled=false;
    if(!j.ok)return selAFail(j);s.hidden=j.hidden;toast(s.name+(s.hidden?" is hidden from customers":" is shown to customers"));drawAS();return}
  if(!confirm("Remove "+s.name+"? Their items and photos will be deleted, and they can't open the seller panel any more."))return;
  b.disabled=true;const j=await selApi("/admin/seller/delete",{id:s.id});b.disabled=false;
  if(!j.ok)return selAFail(j);
  selA.sellers=selA.sellers.filter(x=>x.id!==s.id);selA.items=selA.items.filter(i=>i.seller!==s.id);if(selAEd===s.id){selAEd=null;slFormFill(null)}drawAS();toast(s.name+" removed");
});
// the admin's Hide / Show and Remove buttons on an item card. re: draws the list again
const selIAct=async(b,it,re)=>{
  if(b.matches("[data-ihide]")){b.disabled=true;const j=await selApi("/admin/seller/item/hide",{id:it.id,hidden:!it.hidden});b.disabled=false;
    if(!j.ok)return selAFail(j);it.hidden=j.hidden;toast(it.name+(it.hidden?" is hidden from customers":" is shown to customers"));re();return}
  if(!confirm("Remove "+it.name+"? This can't be undone."))return;
  b.disabled=true;const j=await selApi("/admin/seller/item/delete",{id:it.id});b.disabled=false;
  if(!j.ok)return selAFail(j);selA.items=selA.items.filter(i=>i!==it);re();toast(it.name+" removed");
};
$("slItems").addEventListener("click",async e=>{
  if(e.target.closest("[data-cancel]")){selIEd=null;drawAS();return}
  const r=e.target.closest("[data-iid]");if(!r||!selA)return;const it=selA.items.find(i=>i.id===+r.dataset.iid);if(!it)return;
  if(e.target.closest("[data-iedit]")){selIEd=it.id;drawAS();const F=$("slItems").querySelector("form.slform");if(F)F.elements.name.focus();return}
  const b=e.target.closest("[data-ihide],[data-idel]");if(b&&!b.disabled)selIAct(b,it,drawAS);
});
$("slItems").addEventListener("submit",async e=>{
  const F=e.target.closest("form.slform");if(!F)return;e.preventDefault();if(F._busy)return;
  const it=selA&&selA.items.find(i=>i.id===selIEd);if(!it)return;
  const b={...selFormRead(F),id:it.id,pic:selPicOf(F,"pic",it.pic)},x=selItemErr(b);if(x)return selBad(F,x);
  F._busy=true;const m=F.querySelector(".msg");m.textContent="Saving…";m.className="msg";
  const j=await selApi("/admin/seller/item",b);F._busy=false;
  if(!j.ok){if(!admFail(j))selBad(F,j);return}
  Object.assign(it,j.item);selIEd=null;drawAS();toast(it.name+" saved");
});
selFormWire($("slItems"),()=>selAS(selAOpen));

// ================= admin Products & prices > Cakes =================
// the same sellers' items, all bakers on one page. ckE: "new", the id of the cake being changed, or null; ckS: the seller of a new cake
let ckE=null,ckS=0;
const ckSel=()=>selAS(ckS)||selA.sellers[0];
const drawCk=keep=>{
  const B=$("apCakes");
  if(!selA){$("apCount").textContent="";B.innerHTML=selAErr?`<p class="hint">${esc(selAErr)}</p><button type="button" class="addbtn" data-ckre>Try again</button>`:`<p class="hint">Loading cakes…</p>`;return}
  const S=selA.sellers,I=selA.items;
  $("apCount").textContent=I.length+(I.length===1?" cake":" cakes");
  if(keep&&ckE!==null&&B.querySelector("form.slform"))return;   // a form being filled is not lost
  if(!S.length){ckE=null;B.innerHTML=`<p class="hint">Home-made cakes are sold by sellers. Add a seller first, then their cakes show here.</p><a class="lnk" href="#admin/sellers">+ Add a seller</a>`;return}
  if(ckE==="new")ckS=ckSel().id;
  B.innerHTML=(ckE==="new"?`<div class="slit edit" data-ckn>${S.length>1?`<label class="f">Seller<select data-cks>${S.map(s=>`<option value="${s.id}"${s.id===ckS?" selected":""}>${esc(s.name)}</option>`).join("")}</select></label>`:`<h3 class="slh">${esc(S[0].name)}</h3>`}${selItemForm(null,ckSel())}</div>`:`<button type="button" class="addbtn" data-cknew>+ Add a cake</button>`)
    +S.map(s=>`<div class="ckg"><h3 class="slh">${esc(s.name)}${s.hidden?` <em class="sltag no">Hidden</em>`:""}</h3>${I.filter(i=>i.seller===s.id).map(it=>ckE===it.id?`<div class="slit edit" data-iid="${it.id}">${selItemForm(it,s)}</div>`:selItemCard(it,s)).join("")||`<p class="hint">No cakes yet.</p>`}</div>`).join("")
    +`<a class="lnk" href="#admin/sellers">Add or change sellers</a>`;
  const F=B.querySelector("form.slform"),it=I.find(i=>i.id===ckE);if(F)selSiteLine(F,it?selAS(it.seller):ckSel());
};
const ckFocus=()=>{const F=$("apCakes").querySelector("form.slform");if(F)F.elements.name.focus()};
$("apCakes").addEventListener("click",e=>{
  if(e.target.closest("[data-ckre]")){selAErr="";drawCk();loadAS();return}
  if(e.target.closest("[data-cknew]")){ckE="new";drawCk();ckFocus();return}
  if(e.target.closest("[data-cancel]")){ckE=null;drawCk();return}
  const r=e.target.closest("[data-iid]"),it=r&&selA&&selA.items.find(i=>i.id===+r.dataset.iid);if(!it)return;
  if(e.target.closest("[data-iedit]")){ckE=it.id;drawCk();ckFocus();return}
  const b=e.target.closest("[data-ihide],[data-idel]");if(b&&!b.disabled)selIAct(b,it,()=>{drawAps();drawCk(true)});
});
$("apCakes").addEventListener("change",e=>{if(!e.target.matches("[data-cks]"))return;ckS=+e.target.value;const F=$("apCakes").querySelector("form.slform");if(F)selSiteLine(F,ckSel())});
$("apCakes").addEventListener("submit",async e=>{
  const F=e.target.closest("form.slform");if(!F)return;e.preventDefault();if(F._busy||!selA)return;
  const isNew=ckE==="new",it=isNew?null:selA.items.find(i=>i.id===ckE);if(!isNew&&!it)return;
  const b={...selFormRead(F),pic:selPicOf(F,"pic",it&&it.pic),...(it?{id:it.id}:{seller:ckSel().id})},x=selItemErr(b);if(x)return selBad(F,x);
  F._busy=true;const m=F.querySelector(".msg");m.textContent="Saving…";m.className="msg";
  const j=await selApi("/admin/seller/item",b);F._busy=false;
  if(!j.ok){if(!admFail(j))selBad(F,j);return}
  if(it)Object.assign(it,j.item);else selA.items.unshift(j.item);
  if(F.isConnected)ckE=null;drawAps();drawCk(true);toast(j.item.name+(it?" saved":" added"));
});
selFormWire($("apCakes"),()=>{if(!selA)return null;const it=selA.items.find(i=>i.id===ckE);return it?selAS(it.seller):ckSel()});

// ================= seller panel (#seller) =================
let selSrv;                         // real shop: undefined = not checked yet, null = not logged in, else the seller
let selChk=null,selErr="",selGOn=false,selHtml="",selIt=null,selItBusy=null,selPE=null,selOrd=null,selOrdBusy=null,selOk=null;   // selOk: order waiting for a second tap
let selOrdGen=0,selSum=null,selMon="";   // selPE: item being added ("new") or changed (id)
const selWho=()=>LIVE?selSrv:selD.sellers.find(s=>s.id===selMe)||null;
const onSel=()=>!$("vSel").hidden;
const selSub=()=>({"#seller/page":"page","#seller/orders":"orders"})[location.hash]||"items";
const selShow=()=>{if(onSel()){selHtml="";drawSel()}};
// a seller call answered "not logged in" (or the admin removed this seller)
const selGone=j=>{if(j.http===401&&j.seller){selSrv=null;selIt=null;selOrd=null;selOk=null;selOrdGen++;selOrdBusy=null;selPE=null;if(!LIVE){selMe=null;store("selMe",null)}toast("Please log in again.");selShow();return true}return false};
const selCheck=()=>selChk||(selChk=(async()=>{
  const j=await sapi("/seller/me");selChk=null;
  if(j.ok){selSrv=j.seller||null;selErr=""}else selErr=j.err;
  selShow();
})());
const selLoad=()=>selItBusy||(selItBusy=(async()=>{
  const j=await selApi("/seller/items");selItBusy=null;
  if(j.ok){selIt=j.items||[];selErr=""}else if(selGone(j))return;else selErr=j.err;
  selShow();
})());

const selLogin=B=>{
  if(!LIVE){
    const h=`<div class="box dlog"><h2>Seller login</h2><p class="hint">Demo: choose which seller you are.</p><div class="sllog">${selD.sellers.map(s=>`<button type="button" class="ghost" data-me="${s.id}">${esc(s.name)}</button>`).join("")||`<p class="hint">No sellers yet. Add one on the admin Sellers page.</p>`}</div></div>`;
    B.innerHTML=h;selHtml=h;return}
  const h=`<div class="box dlog"><h2>Seller login</h2><p class="hint">Log in with the Google account that the shop added for you.</p><div class="admg" id="sG"></div><p class="msg" id="sLMsg" role="status"></p></div>`;
  if(selHtml!==h){B.innerHTML=h;selHtml=h;selGOn=false}
  if(selGOn&&Auth.hookOf()==="sel")return;selGOn=true;
  Auth.adminButton($("sG"),async cred=>{
    const m=$("sLMsg");if(!m)return;
    if(!cred){m.textContent="Google sign-in did not work. Please try again.";m.className="msg bad";return}
    m.textContent="Checking…";m.className="msg";
    const j=await sapi("/seller/login",{credential:cred});
    if(j.ok){selSrv=j.seller;selIt=null;selOrd=null;selMon="";selOk=null;selOrdGen++;selOrdBusy=null;toast("Logged in as "+j.seller.name);selShow();scrollTo(0,0)}
    else{m.textContent=j.err;m.className="msg bad"}
  },"sel").then(ok=>{if(!ok){selGOn=false;const m=$("sLMsg");if(m){m.textContent="Google sign-in is not ready. Please check your internet and reload the page.";m.className="msg bad"}}});
};

// ---------- seller: my orders ----------
// a load that was started before a log in/out is thrown away
const selOrdLoad=()=>{if(selOrdBusy)return selOrdBusy;const g=selOrdGen;const p=selOrdBusy=(async()=>{const j=await scApi("/seller/orders"+(selMon?"?month="+selMon:""));if(selOrdBusy===p)selOrdBusy=null;if(g!==selOrdGen)return;
  if(j.ok){selOrd=j.orders||[];selSum=j.month||null}else if(selGone(j))return;else selOrd={err:j.err};
  // redraw only the Orders tab; other tabs may have a form being filled in, so only the red count changes there
  if(onSel()&&selSub()==="orders")selShow();else selBadge()})();return p};
const selBadge=()=>{const a=document.querySelector('.sltabs a[href="#seller/orders"]');if(a)a.innerHTML="Orders"+(selNew()?` <span class="new">${selNew()}</span>`:"")};
const selNew=()=>Array.isArray(selOrd)?selOrd.filter(o=>o.status===0).length:0;
// the next step the seller can tap: [status, button text]
const selNext=o=>o.status>=3?null:o.deliver==="shop"?(o.status===0?[1,"Start making it"]:null)
  :[[1,"Start making it"],[2,"On the way"],[3,"Delivered"]][o.status];
const selOrdCard=o=>{const shop=o.deliver==="shop",nx=selNext(o);
  return`<article class="box ocard">
  <div class="ohead"><div><b>${o.no}</b><small>${fmtT(o.date)}</small></div><span class="ost s${o.status}">${SO_ST[o.status]}</span></div>
  <p class="odel">${shop?`<b>The shop delivers it</b> on ${fmtDay(o.day)} · ${esc(o.area)}<br>Bring it to the shop before that day.`:`<b>You deliver it</b> on ${fmtDay(o.day)} · ${esc(o.area)}`}</p>
  ${shop?"":`<p class="odel"><b>Customer:</b> ${esc(o.name)} · <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a><br>${esc(o.addr)}${o.note?`<br><i>${esc(o.note)}</i>`:""}<br><a href="${mapGo(o)}" target="_blank" rel="noopener">Open in maps</a></p>`}
  <div class="mini its">${o.items.map(([nm,sz,q,sp,msg])=>`<div><span>${q} × ${esc(nm)} <small>${esc(sz||"")}</small>${msg?`<small class="somsg">“${esc(msg)}”</small>`:""}</span><span>${rs(q*sp)}</span></div>`).join("")}
    ${shop?`<div><b>The shop pays you</b><b>${rs(o.due)}</b></div>`
      :`<div><span>Collect from the customer</span><span>${rs(o.total)}</span></div><div><b>You pay the shop</b><b>${rs(o.com)}</b></div>`}</div>
  ${nx&&o.status!==4?`<div class="btns"><button type="button" class="order${selOk===o.no?" sure":""}" data-selst="${o.no}" data-st="${nx[0]}">${selOk===o.no?"Tap again: "+nx[1]:nx[1]}</button></div>`
    :shop&&o.status===1?`<p class="hint">When it is ready, bring it to the shop.</p>`:""}
  ${o.status===4?`<p class="odel">This order was cancelled.</p>`:""}
</article>`};
const selOrdHtml=()=>{
  if(!selOrd)return`<div class="box"><p class="hint">Loading your orders…</p></div>`;
  if(selOrd.err)return`<div class="box"><p class="msg bad">${esc(selOrd.err)}</p><div class="btns"><button type="button" class="ghost" data-oreload>Try again</button></div></div>`;
  const ms=selSum||{shopN:0,pay:0,selfN:0,owe:0,sold:0};
  // the last 12 months (Sri Lanka time), newest first
  const d=new Date(Date.now()+5.5*3600000),mons=[];
  for(let i=0;i<12;i++){const x=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-i,1));mons.push([x.toISOString().slice(0,7),i?x.toLocaleString("en",{month:"long",year:"numeric",timeZone:"UTC"}):"This month"])}
  const cur=ms.m||mons[0][0];
  const open=selOrd.filter(o=>o.status<3),done=selOrd.filter(o=>o.status>=3);
  return`<div class="box slsum"><div class="ahead"><h2>My money</h2><select data-selmon aria-label="Month">${mons.map(([v,t])=>`<option value="${v}"${v===cur?" selected":""}>${t}</option>`).join("")}</select></div><div class="mini its">
    <div><span>Shop delivered (${ms.shopN})</span><span>The shop pays you ${rs(ms.pay)}</span></div>
    <div><span>You delivered (${ms.selfN})</span><span>You pay the shop ${rs(ms.owe)}</span></div>
    <div><b>Your money (${ms.shopN+ms.selfN} orders)</b><b>${rs(ms.sold||0)}</b></div></div><p class="hint">Delivered orders only, at your prices.</p></div>
  <div class="box"><div class="ahead"><h2>Orders to do</h2><button type="button" class="ghost" data-oreload>Refresh</button></div>
    <div class="olist">${open.map(selOrdCard).join("")||`<p class="hint">No new orders now.</p>`}</div></div>
  ${done.length?`<details class="box"><summary>Done and cancelled (${done.length})</summary><div class="olist">${done.map(selOrdCard).join("")}</div></details>`:""}`;
};
const selSetSt=async b=>{
  const no=b.dataset.selst,st=+b.dataset.st;
  if(st===3&&selOk!==no){selOk=no;selShow();return}
  selOk=null;b.disabled=true;const j=await scApi("/seller/order/status",{no,status:st});
  if(!j.ok){if(selGone(j))return;toast(j.err||"Something went wrong.");if(j.reload)selOrd=null;selShow();return}
  if(Array.isArray(selOrd)){const i=selOrd.findIndex(o=>o.no===j.order.no);if(i>=0)selOrd[i]=j.order}
  toast("Saved");selShow();if(st===3&&Array.isArray(selOrd))selOrdLoad();   // fresh month totals
};

const drawSel=()=>{
  const B=$("sBody");
  if(livePending()){B.innerHTML=`<div class="box"><p class="hint">Loading…</p></div>`;selHtml="";$("sWho").textContent="";$("sOut").hidden=true;return}
  if(LIVE&&selSrv===undefined){if(!selChk&&!livePending())selCheck();B.innerHTML=`<div class="box"><p class="hint">${selErr?esc(selErr):"Loading…"}</p></div>`;selHtml="";$("sWho").textContent="";$("sOut").hidden=true;return}
  const me=selWho();$("sWho").textContent=me?me.name:"";$("sOut").hidden=!me;
  if(!me){selLogin(B);return}
  if(!selOrd&&!selOrdBusy)selOrdLoad();
  if(!selIt){if(!selItBusy)selLoad();B.innerHTML=`<div class="box"><p class="hint">${selErr?esc(selErr):"Loading your items…"}</p></div>`;selHtml="";return}
  const sub=selSub(),tabs=`<nav class="sltabs" aria-label="Seller panel"><a href="#seller"${sub==="items"?' aria-current="page"':""}>My items <span>${selIt.length}</span></a><a href="#seller/orders"${sub==="orders"?' aria-current="page"':""}>Orders${selNew()?` <span class="new">${selNew()}</span>`:""}</a><a href="#seller/page"${sub==="page"?' aria-current="page"':""}>My page</a></nav>`;
  const warn=me.hidden?`<p class="slwarn">The shop has hidden your page for now. Customers can't see your items.</p>`:"";
  if(sub==="orders"){B.innerHTML=tabs+warn+selOrdHtml();selHtml="";return}
  if(sub==="page"){
    B.innerHTML=tabs+warn+`<form class="box slpage" novalidate><h2>My page</h2><p class="hint">Customers see this on your page in the shop.</p>
      <p class="sllab">Cover photo</p>${selPicBtn("cover",me.cover,"+ Cover photo",true)}
      <div class="slrow">${selPicBtn("logo",me.logo,"+ Logo")}<div class="slcol"><b class="slname">${esc(me.name)}</b><span class="hint">${esc(me.phone)}</span></div></div>
      <label class="f">Area<input name="area" maxlength="60" value="${esc(me.area)}" placeholder="e.g. Kadawatha" autocomplete="off"></label>
      <label class="f">About you<textarea name="about" maxlength="500" rows="4" placeholder="What you make, how long you have been making it">${esc(me.about)}</textarea></label>
      <p class="msg" role="status"></p><button class="order" type="submit">Save my page</button></form>`;
    selHtml="";return}
  const L=selIt;
  B.innerHTML=tabs+warn+`<div class="box"><div class="ahead"><h2>My items</h2>${selPE==="new"?"":`<button type="button" class="order sladd" data-new>+ Add item</button>`}</div>
    ${selPE==="new"?`<div class="slit edit">${selItemForm(null)}</div>`:""}
    <div class="dvlist">${L.map(it=>selPE===it.id?`<div class="slit edit" data-iid="${it.id}">${selItemForm(it)}</div>`:selItemCard(it)).join("")||(selPE==="new"?"":`<p class="hint">No items yet. Tap <b>+ Add item</b> to add your first one.</p>`)}</div></div>`;
  selHtml="";
};

// My money: pick another month
$("sBody").addEventListener("change",e=>{const s=e.target.closest("[data-selmon]");if(!s)return;selMon=s.value;selSum=null;selOrd=null;selOrdGen++;selOrdBusy=null;selShow()});
$("sBody").addEventListener("click",async e=>{
  const pick=e.target.closest("[data-me]");if(pick){selMe=+pick.dataset.me;store("selMe",selMe);selIt=null;selOrd=null;selMon="";selOk=null;selOrdGen++;selOrdBusy=null;selPE=null;selShow();return}
  if(e.target.closest("[data-new]")){selPE="new";selShow();$("sBody").querySelector("form.slform")?.elements.name.focus();return}
  if(e.target.closest("[data-cancel]")){selPE=null;selShow();return}
  const so=e.target.closest("[data-selst]");if(so){selSetSt(so);return}
  if(e.target.closest("[data-oreload]")){selOrd=null;selShow();return}
  const r=e.target.closest("[data-iid]");if(!r||!selIt)return;const it=selIt.find(i=>i.id===+r.dataset.iid);if(!it)return;
  if(e.target.closest("[data-iedit]")){selPE=it.id;selShow();$("sBody").querySelector("form.slform")?.elements.name.focus();return}
  const b=e.target.closest("[data-idel]");if(!b||b.disabled||!confirm("Delete "+it.name+"? This can't be undone."))return;
  b.disabled=true;const j=await selApi("/seller/item/delete",{id:it.id});b.disabled=false;
  if(!j.ok){if(!selGone(j))toast(j.err);return}
  selIt=selIt.filter(i=>i!==it);selShow();toast(it.name+" deleted");
});
$("sBody").addEventListener("submit",async e=>{
  const F=e.target.closest("form");if(!F)return;e.preventDefault();if(F._busy)return;
  const m=F.querySelector(".msg");
  if(F.matches(".slpage")){
    const me=selWho();if(!me)return;
    const b={about:F.elements.about.value.trim(),area:F.elements.area.value.trim().replace(/\s+/g," "),logo:selPicOf(F,"logo",me.logo),cover:selPicOf(F,"cover",me.cover)};
    if(b.about.length>500)return selBad(F,{err:"The about text is too long (500 letters at most).",field:"about"});
    F._busy=true;m.textContent="Saving…";m.className="msg";
    const j=await selApi("/seller/page",b);F._busy=false;
    if(!j.ok){if(!selGone(j))selBad(F,j);return}
    if(LIVE)selSrv=j.seller;toast("Your page is saved");selShow();return}
  const old=selPE==="new"?null:selIt.find(i=>i.id===selPE);if(selPE!=="new"&&!old)return;
  const b={...selFormRead(F),pic:selPicOf(F,"pic",old&&old.pic)};if(old)b.id=old.id;
  const x=selItemErr(b);if(x)return selBad(F,x);
  F._busy=true;m.textContent="Saving…";m.className="msg";
  const j=await selApi("/seller/item",b);F._busy=false;
  if(!j.ok){if(!selGone(j))selBad(F,j);return}
  if(old)Object.assign(old,j.item);else selIt.unshift(j.item);
  selPE=null;selShow();toast(j.item.name+(old?" saved":" added"));
});
selFormWire($("sBody"));
$("sOut").addEventListener("click",async()=>{
  if(LIVE){await sapi("/seller/logout",{});selSrv=null}else{selMe=null;store("selMe",null)}
  selIt=null;selOrd=null;selMon="";selOk=null;selOrdGen++;selOrdBusy=null;selPE=null;toast("Logged out");selShow();
});
