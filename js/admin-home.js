/* 11/13  js/admin-home.js
   Admin: home page (#admin/home). Big green box (hero)
   text and photo, the shop ad, the event posters, and the free delivery amount.
   Demo site: saved in this browser. Real shop (LIVE): saved on the shop server.
   All js files share the same names, so keep the order in index.html. */

let ahD=clone(site),ahDirty=false;
const ahMsg=(t,ok)=>{const m=$("ahMsg");m.textContent=t;m.classList.toggle("ok",!!ok)};
// k = "ad" (the ad under the big green box)
const PR={ad:{n:"ad",html:a=>adHtml(a),w:1600}};
const ahPr=k=>ahD[k]||(ahD[k]=clone(SITE_DEF[k]));
const drawAHPic=()=>{
  const th=$("ahThumb");th.classList.toggle("has",!!ahD.heroImg);
  th.innerHTML=ahD.heroImg?`<img src="${ahD.heroImg}" alt="Photo for the big green box">`:"No photo";
  $("ahPicT").textContent=ahD.heroImg?"Change photo":"Add photo";$("ahPicRm").hidden=!ahD.heroImg;drawAHHst();
};
// the 5 photos in the box: ahD.hst, 5 places {id, img} (see hstAll in js/home.js)
const ahHst=()=>{const L=Array.isArray(ahD.hst)?ahD.hst:[];
  return ahD.hst=Array.from({length:5},(_,i)=>L[i]&&L[i].id?{id:L[i].id,img:L[i].img||""}:{id:0,img:""})};
const drawAHHst=()=>{
  const L=ahHst(),n=ahD.heroImg?"These photos are hidden now, because the one big photo below is on.":ahD.fest?"These photos are hidden now, because a festival look is on.":"";
  $("ahHstN").textContent=n;$("ahHstN").hidden=!n;
  $("ahHst").innerHTML=hstAll(L).map((x,i)=>{
    const s=L[i],c=s.id&&P.find(p=>p.id===s.id),away=s.id&&(!x||x.p.id!==s.id);
    return `<div class="hsr" role="group" aria-label="Photo ${i+1}"><div class="hsth">${x?`<img src="${x.src}" alt="" style="--o:${x.o};--z:${x.z}">`:"No photo"}<i>${i+1}</i></div>
      <div class="hsb"><b>${x?esc(fullN(x.p)):"No photo"}</b><small>${x?rs(x.p.price)+" · "+esc(x.p.size):"Choose an item"}</small>${away?`<small class="hsw">${c?esc(fullN(c))+(isOut(c.id)?" is out of stock":" has no photo"):"The item you chose is gone"}, so this one shows for now.</small>`:""}
      <div class="hsbt"><button type="button" class="ghost" data-hsc="${i}" aria-label="Photo ${i+1}: choose item">Choose item</button><label class="ghost upl"><input type="file" accept="image/*" class="sr" data-hsp="${i}" aria-label="Photo ${i+1}: your photo"><span>Your photo</span></label>${s.id?`<button type="button" class="rm" data-hsx="${i}" aria-label="Photo ${i+1}: reset">Reset</button>`:""}</div></div></div>`}).join("");
};
const ahHstSay=(t,sel)=>{drawAHHst();ahEdit();ahMsg(t);$("ahHst").querySelector(sel)?.focus()};
// the list to choose an item from: only items with a photo
let hsAt=0;
const drawHsList=()=>{
  const w=$("hsQ").value.trim().toLowerCase().split(/\s+/).filter(Boolean),now=hstAll(ahHst()).map(x=>x&&x.p.id);
  const L=P.filter(p=>pimg[p.id]).filter(p=>{const t=(fullN(p)+" "+(p.brand||"")+" "+p.size).toLowerCase();return w.every(x=>t.includes(x))});
  $("hsList").innerHTML=L.map(p=>{const at=now.indexOf(p.id);
    return `<button type="button" data-hsi="${p.id}"${at===hsAt?' aria-current="true"':""}><img src="${pimg[p.id]}" alt="" loading="lazy"><b>${esc(fullN(p))}</b><small>${rs(p.price)} · ${esc(p.size)}${isOut(p.id)?' · <span class="hsw">Out of stock</span>':at>=0?" · Photo "+(at+1):""}</small></button>`}).join("")||'<p class="hint">No item with a photo has this name.</p>';
};
$("ahHst").addEventListener("click",e=>{
  const c=e.target.closest("[data-hsc]"),x=e.target.closest("[data-hsx]");
  if(x){const i=+x.dataset.hsx;ahHst()[i]={id:0,img:""};ahHstSay(`Photo ${i+1} is back to the usual one. Tap Save changes to update the shop.`,`[data-hsc="${i}"]`);return}
  if(!c)return;
  hsAt=+c.dataset.hsc;
  $("dlgB").innerHTML=`<h2 id="dlgT">Choose photo ${hsAt+1}</h2><div class="f"><input id="hsQ" type="search" placeholder="Search items" aria-label="Search items" autocomplete="off"></div><div class="hslist" id="hsList"></div>`;
  drawHsList();$("hsQ").addEventListener("input",drawHsList);
  $("hsList").addEventListener("click",e=>{const b=e.target.closest("[data-hsi]");if(!b)return;
    const id=+b.dataset.hsi,L=ahHst(),i=hsAt,now=hstAll(L),j=now.findIndex((x,k)=>k!==i&&(L[k].id===id||x&&x.p.id===id));
    // an item that is already in another place: the two places change over
    if(j>=0){const a=L[i].id?L[i]:{id:now[i]?.p.id||0,img:""};L[i]=L[j].id===id?L[j]:{id,img:""};L[j]=a}
    else L[i]={id,img:L[i].id===id?L[i].img:""};
    $("dlg").close();ahHstSay(j>=0?`Photos ${Math.min(i,j)+1} and ${Math.max(i,j)+1} changed places. Tap Save changes to show it on the shop.`:`Photo ${i+1} changed. Tap Save changes to show it on the shop.`,`[data-hsc="${i}"]`)});
  $("dlg").showModal();$("dlg").scrollTop=0;
});
// your own photo of the item in this place (the item keeps its photo in the rest of the shop)
$("ahHst").addEventListener("change",e=>{const f=e.target.closest("[data-hsp]");if(!f)return;const i=+f.dataset.hsp;
  ahShrink(f,900,u=>{const L=ahHst(),id=L[i].id||hstAll(L)[i]?.p.id;
    if(!id){toast("Please choose an item first.");return}
    L[i]={id,img:u};ahHstSay(`Your photo is in place ${i+1}. Tap Save changes to show it on the shop.`,`[data-hsp="${i}"]`)})});
// the ad: small photo, how it looks, and if it shows now
const dmy=s=>new Date(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10)).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
const drawPrPrev=k=>{
  const a=ahPr(k),th=$(k+"Thumb"),st=adState(a);
  th.classList.toggle("has",!!a.img);th.innerHTML=a.img?`<img src="${a.img}" alt="Photo for the ${PR[k].n}">`:"No photo";
  $(k+"PicT").textContent=a.img?"Change photo":"Add photo";$(k+"PicRm").hidden=!a.img;
  $(k+"Prev").innerHTML=a.img||a.h?PR[k].html(a):`<p>Add a photo or a title to see the ${PR[k].n} here.</p>`;
  const s=$(k+"St");s.classList.toggle("on",st==="on");
  s.textContent={on:"Showing",off:"Off",empty:"Off: add a photo or title",soon:"Starts "+(a.from&&dmy(a.from)),ended:"Ended "+(a.to&&dmy(a.to))}[st];
};

// the event posters (3 places) under Popular products. Each one: on/off, poster, a name (for screen readers),
// where a tap goes (a part of the shop or a web link), first and last day
const EVN=3,evNew=()=>({on:false,img:"",h:"",go:"",link:"",from:"",to:""});
const ahEvs=()=>{if(!Array.isArray(ahD.evs))ahD.evs=[];
  for(let i=0;i<EVN;i++)if(!ahD.evs[i]||typeof ahD.evs[i]!=="object")ahD.evs[i]=evNew();
  ahD.evs.length=EVN;return ahD.evs};
const evStT=a=>({on:"Showing",off:"Off",empty:"Off: add a poster",soon:"Starts "+(a.from&&dmy(a.from)),ended:"Ended "+(a.to&&dmy(a.to))}[evState(a)]);
const evGoOpts=()=>[["","Nothing (only show the poster)"],["products","All products"],["offers","Offers"],
  ...Object.entries(CATS).map(([c,[n]])=>["cat:"+c,"Category: "+n]),["link","A link (website, Facebook page, WhatsApp…)"]]
  .map(([v,n])=>`<option value="${v}">${esc(n)}</option>`).join("");
$("evSlots").innerHTML=Array.from({length:EVN},(_,i)=>`<div class="evslot">
  <div class="ahead"><h3>Poster ${i+1}</h3><span class="adst" id="ev${i}St" role="status"></span></div>
  <label class="chk full"><input type="checkbox" id="ev${i}On">Show this poster on the shop</label>
  <div class="mph f"><div class="mthumb" id="ev${i}Thumb">No photo</div>
    <div class="mphb"><b>Poster photo</b><small>A tall poster works best. It can have words on it, for example a poster you made in Canva.</small>
    <div class="apbtn"><label class="ghost upl"><input type="file" accept="image/*" class="sr" id="ev${i}Pic" aria-label="Add a photo for poster ${i+1}"><span id="ev${i}PicT">Add photo</span></label><button type="button" class="rm" id="ev${i}PicRm" hidden>Remove</button></div>
    <span class="err">Add a poster photo, or turn it off</span></div></div>
  <div class="fgrid">
    <label class="f">When people tap it, open<select id="ev${i}Go"></select></label>
    <label class="f" id="ev${i}LinkF" hidden>Link<input id="ev${i}Link" type="url" inputmode="url" maxlength="500" placeholder="https://www.facebook.com/…" autocomplete="off"><small>Opens in a new tab.</small><span class="err">Enter a full link, for example https://www.facebook.com/yourpage</span></label>
    <label class="f">Name (optional)<input id="ev${i}H" maxlength="60" placeholder="e.g. Christmas sale"><small>Not shown on the poster. It is read out to people who use a screen reader.</small></label>
    <div class="ad2">
      <label class="f">First day (optional)<input id="ev${i}From" type="date"></label>
      <label class="f">Last day (optional)<input id="ev${i}To" type="date"><span class="err">Must be on or after the first day</span></label>
    </div>
  </div></div>`).join("")+`<small class="hint" style="display:block;margin-top:10px">Leave the days empty to show a poster until you turn it off. After the last day it hides by itself.</small>`;
const drawEvPrev=()=>{const L=ahEvs(),n=L.filter(a=>evState(a)==="on").length;
  $("evPrev").innerHTML=L.some(a=>a.img)?`<div class="evrow in">${L.map((a,i)=>a.img?`<div class="evpv">${evItem(a,i,evState(a)==="on"?"":" off")}<small>${i+1}. ${evStT(a)}</small></div>`:"").join("")}</div>`
    :"<p>Add a poster photo to see the posters here.</p>";
  const s=$("evSt");s.classList.toggle("on",n>0);s.textContent=n?n+" showing":"Off";
};
const drawEv=i=>{const a=ahEvs()[i],th=$(`ev${i}Thumb`),s=$(`ev${i}St`);
  th.classList.toggle("has",!!a.img);th.innerHTML=a.img?`<img src="${esc(a.img)}" alt="Poster ${i+1}">`:"No photo";
  $(`ev${i}PicT`).textContent=a.img?"Change photo":"Add photo";$(`ev${i}PicRm`).hidden=!a.img;
  $(`ev${i}LinkF`).hidden=a.go!=="link";
  s.classList.toggle("on",evState(a)==="on");s.textContent=evStT(a);
};
const drawEvs=()=>{for(let i=0;i<EVN;i++)drawEv(i);drawEvPrev()};

// the Festival theme card: which look is picked, and whether the shop is wearing it already
const drawAHFest=()=>{
  const f=ahD.fest||"",same=f===(site.fest||"");
  document.querySelectorAll("#fsBox input").forEach(r=>{r.checked=r.value===f});
  $("fsSt").textContent=!same?"Not saved yet":f?FEST[f].name+" is on":"Off";$("fsSt").classList.toggle("on",same&&!!f);
};
const drawAH=()=>{
  if(!ahDirty){ahD=clone(site);ahMsg("")}
  $("ahH").value=ahD.heroH||"";$("ahP").value=ahD.heroP||"";$("ahFree").value=ahD.freeOver;$("ahMin").value=ahD.minOrder??5000;$("ahWa").value=ahD.wa||"";drawAHFest();
  for(const k in PR){const a=ahPr(k);
    $(k+"Go").innerHTML=[["","Nothing (only show the "+PR[k].n+")"],["products","All products"],["offers","Offers"],...Object.entries(CATS).map(([c,[n]])=>["cat:"+c,"Category: "+n])]
      .map(([v,n])=>`<option value="${v}">${n}</option>`).join("");
    $(k+"Col").innerHTML=Object.entries(AD_COL).map(([v,n])=>`<option value="${v}">${n}</option>`).join("");
    $(k+"On").checked=!!a.on;$(k+"H").value=a.h||"";$(k+"P").value=a.p||"";$(k+"Go").value=adGo(a.go)?a.go:"";$(k+"Col").value=AD_COL[a.col]?a.col:SITE_DEF[k].col;
    $(k+"From").value=a.from||"";$(k+"To").value=a.to||"";drawPrPrev(k)}
  const go=evGoOpts();
  ahEvs().forEach((a,i)=>{const g=$(`ev${i}Go`);g.innerHTML=go;g.value=a.go==="link"||adGo(a.go)?a.go:"";
    $(`ev${i}On`).checked=!!a.on;$(`ev${i}H`).value=a.h||"";$(`ev${i}Link`).value=a.link||"";$(`ev${i}From`).value=a.from||"";$(`ev${i}To`).value=a.to||""});
  drawEvs();
  document.querySelectorAll("#vAdmH .f.bad").forEach(f=>f.classList.remove("bad"));
  drawAHPic();
};
const ahEdit=()=>{ahDirty=true;if($("ahMsg").classList.contains("ok"))ahMsg("")};

const PR_IN={On:"on",H:"h",P:"p",Go:"go",Col:"col",From:"from",To:"to"},EV_IN={On:"on",H:"h",Go:"go",Link:"link",From:"from",To:"to"};
$("vAdmH").addEventListener("input",e=>{
  const id=e.target.id,m=/^(ad)(On|H|P|Go|Col|From|To)$/.exec(id),v=/^ev(\d)(On|H|Go|Link|From|To)$/.exec(id);
  if(id==="ahH")ahD.heroH=e.target.value;
  else if(id==="ahP")ahD.heroP=e.target.value;
  else if(id==="ahFree")ahD.freeOver=e.target.value;
  else if(id==="ahMin")ahD.minOrder=e.target.value;
  else if(id==="ahWa")ahD.wa=e.target.value;
  else if(e.target.name==="ahFest"){ahD.fest=e.target.value;drawAHFest();drawAHHst()}
  else if(m){const k=m[1];ahPr(k)[PR_IN[m[2]]]=m[2]==="On"?e.target.checked:e.target.value;
    if(m[2]==="From"||m[2]==="To")$(k+"To").closest(".f").classList.remove("bad");
    if(m[2]==="On")$(k+"H").closest(".f").classList.remove("bad");drawPrPrev(k)}
  else if(v){const i=+v[1],f=v[2];ahEvs()[i][EV_IN[f]]=f==="On"?e.target.checked:e.target.value;
    if(f==="From"||f==="To")$(`ev${i}To`).closest(".f").classList.remove("bad");
    if(f==="On")$(`ev${i}Pic`).closest(".f").classList.remove("bad");
    if(f==="Go")$(`ev${i}Link`).closest(".f").classList.remove("bad");
    drawEv(i);if(f!=="H"&&f!=="Link")drawEvPrev()}
  else return;
  e.target.closest(".f")?.classList.remove("bad");ahEdit();
});

// photo: made smaller (max 1200 px wide, ad 1600 px, event poster 1080 px) so it fits in the browser storage
const ahShrink=(input,maxW,done)=>{
  const f=input.files[0];input.value="";if(!f)return;
  if(!f.type.startsWith("image/")){toast("Please choose a photo (image file).");return}
  if(f.size>15e6){toast("This photo is too big. Please choose one under 15 MB.");return}
  const url=URL.createObjectURL(f),img=new Image();
  img.onload=()=>{
    const W=Math.min(maxW,img.naturalWidth),H=Math.round(img.naturalHeight*W/img.naturalWidth),c=document.createElement("canvas"),x=c.getContext("2d");
    c.width=W;c.height=H;x.fillStyle="#fff";x.fillRect(0,0,W,H);x.drawImage(img,0,0,W,H);URL.revokeObjectURL(url);
    // the server takes photos up to about 1.1 MB, so lower the quality for big ones
    let q=.82,u=c.toDataURL("image/jpeg",q);while(u.length>14e5&&q>.4){q-=.12;u=c.toDataURL("image/jpeg",q)}
    done(u);
  };
  img.onerror=()=>{URL.revokeObjectURL(url);toast("We couldn't open this photo. Please try another one.")};
  img.src=url;
};
$("ahPic").addEventListener("change",e=>ahShrink(e.target,1200,u=>{
  ahD.heroImg=u;drawAHPic();ahEdit();ahMsg("Photo added. Tap Save changes to show it on the shop.")}));
$("ahPicRm").addEventListener("click",()=>{ahD.heroImg="";drawAHPic();ahEdit();ahMsg("Photo removed. Tap Save changes to update the shop.");$("ahPic").focus()});
for(const k in PR){const N=PR[k].n[0].toUpperCase()+PR[k].n.slice(1);
  $(k+"Pic").addEventListener("change",e=>ahShrink(e.target,PR[k].w,u=>{
    ahPr(k).img=u;$(k+"H").closest(".f").classList.remove("bad");drawPrPrev(k);ahEdit();ahMsg(N+" photo added. Tap Save changes to show it on the shop.")}));
  $(k+"PicRm").addEventListener("click",()=>{ahPr(k).img="";drawPrPrev(k);ahEdit();ahMsg(N+" photo removed. Tap Save changes to update the shop.");$(k+"Pic").focus()});
}
for(let i=0;i<EVN;i++){
  // a new poster in an empty place is turned on by itself
  $(`ev${i}Pic`).addEventListener("change",e=>ahShrink(e.target,1080,u=>{const a=ahEvs()[i];
    if(!a.img){a.on=true;$(`ev${i}On`).checked=true}
    a.img=u;$(`ev${i}Pic`).closest(".f").classList.remove("bad");drawEvs();ahEdit();ahMsg(`Poster ${i+1} added. Tap Save changes to show it on the shop.`)}));
  $(`ev${i}PicRm`).addEventListener("click",()=>{const a=ahEvs()[i];a.img="";a.on=false;$(`ev${i}On`).checked=false;
    drawEvs();ahEdit();ahMsg(`Poster ${i+1} removed. Tap Save changes to update the shop.`);$(`ev${i}Pic`).focus()});
}

$("ahUndo").addEventListener("click",()=>{ahDirty=false;drawAH();ahMsg("Changes undone.")});

let ahBusy=false;
$("ahSave").addEventListener("click",async()=>{
  if(ahBusy)return;
  const h=$("ahH"),fr=$("ahFree"),fv=Number(fr.value),mn=$("ahMin"),mv=Number(mn.value);let bad=null;
  const mark=(el,ok)=>{el.closest(".f").classList.toggle("bad",!ok);if(!ok&&!bad)bad=el};
  mark(h,!!h.value.trim());
  mark(fr,fr.value.trim()!==""&&Number.isInteger(fv)&&fv>=0&&fv<=1e6);
  mark(mn,mn.value.trim()!==""&&Number.isInteger(mv)&&mv>=0&&mv<=1e6);
  const wa=$("ahWa"),wv=waNum(wa.value);mark(wa,wv!==null);
  const pr={};
  for(const k in PR){const a=ahPr(k);
    mark($(k+"H"),!a.on||!!a.img||!!(a.h||"").trim());
    mark($(k+"To"),!a.from||!a.to||a.to>=a.from);
    pr[k]={on:!!a.on,img:a.img||"",h:(a.h||"").trim(),p:(a.p||"").trim(),go:adGo(a.go)?a.go:"",col:AD_COL[a.col]?a.col:SITE_DEF[k].col,from:a.from||"",to:a.to||""}}
  const evs=ahEvs().map((a,i)=>{
    const go=a.go==="link"||adGo(a.go)?a.go:"";let link=(a.link||"").trim();
    // "www.facebook.com/page" → "https://www.facebook.com/page"
    if(go==="link"&&link&&!/^[a-z][a-z0-9+.-]*:/i.test(link)){link="https://"+link.replace(/^\/+/,"");$(`ev${i}Link`).value=a.link=link}
    mark($(`ev${i}Pic`),!a.on||!!a.img);
    mark($(`ev${i}Link`),go!=="link"||link.length<=500&&/^https?:\/\/[^\s/?#]+\.[^\s/?#]+/i.test(link));
    mark($(`ev${i}To`),!a.from||!a.to||a.to>=a.from);
    return {on:!!a.on,img:a.img||"",h:(a.h||"").trim(),go,link:go==="link"?link:"",from:a.from||"",to:a.to||""}});
  if(bad){ahMsg("Please fix the fields marked in red.");bad.type==="file"?bad.closest(".f").scrollIntoView({block:"center"}):bad.focus();return}
  const next={heroH:ahD.heroH.trim(),heroP:ahD.heroP.trim(),heroImg:ahD.heroImg||"",hst:ahHst(),freeOver:fv,minOrder:mv,wa:wv??"",fest:ahD.fest||"",ad:pr.ad,evs};
  if(LIVE){
    ahBusy=true;$("ahSave").disabled=true;ahMsg("Saving…");
    const j=await sapi("/admin/site",{site:next});ahBusy=false;$("ahSave").disabled=false;
    if(j.ok){site=Object.assign({},SITE_DEF,j.site);ahD=clone(site);ahDirty=false;drawAH();drawSite();redraw();if(!$("vCo").hidden)drawCo();
      ahMsg("Saved. The shop home page is updated.",true);toast("Home page saved ✓");return}
    if(admFail(j))return;
    ahMsg(j.err);
    const f=j.field||"",el={heroH:h,freeOver:fr,minOrder:mn,wa,heroP:$("ahP"),heroImg:$("ahPic"),adH:$("adH"),adP:$("adP"),adTo:$("adTo"),adImg:$("adPic")}[f]
      ||(/^hst[0-4]$/.test(f)?$("ahHst").querySelector(`[data-hsp="${f[3]}"]`):null)
      ||(/^ev[0-2](H|Link|To)$/.test(f)?$(f):/^ev[0-2]Img$/.test(f)?$(f.slice(0,3)+"Pic"):null);
    if(el){if(el.type==="file"){el.closest(".f")?.classList.add("bad");el.closest(".f,.hsr")?.scrollIntoView({block:"center"})}else{el.closest(".f")?.classList.add("bad");el.focus()}}
    return;
  }
  try{localStorage.setItem("site",JSON.stringify(next))}
  catch(err){ahMsg("Not enough space to save the photos. Try smaller photos, or remove one.");return}
  site=next;ahD=clone(site);ahDirty=false;drawAHFest();
  drawSite();redraw();if(!$("vCo").hidden)drawCo();
  ahMsg("Saved. The shop home page is updated.",true);toast("Home page saved ✓");
});
