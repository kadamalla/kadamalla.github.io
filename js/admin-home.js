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
  $("ahPicT").textContent=ahD.heroImg?"Change photo":"Add photo";$("ahPicRm").hidden=!ahD.heroImg;
};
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
  else if(e.target.name==="ahFest"){ahD.fest=e.target.value;drawAHFest()}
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
  const next={heroH:ahD.heroH.trim(),heroP:ahD.heroP.trim(),heroImg:ahD.heroImg||"",freeOver:fv,minOrder:mv,wa:wv??"",fest:ahD.fest||"",ad:pr.ad,evs};
  if(LIVE){
    ahBusy=true;$("ahSave").disabled=true;ahMsg("Saving…");
    const j=await sapi("/admin/site",{site:next});ahBusy=false;$("ahSave").disabled=false;
    if(j.ok){site=Object.assign({},SITE_DEF,j.site);ahD=clone(site);ahDirty=false;drawAH();drawSite();redraw();if(!$("vCo").hidden)drawCo();
      ahMsg("Saved. The shop home page is updated.",true);toast("Home page saved ✓");return}
    if(admFail(j))return;
    ahMsg(j.err);
    const f=j.field||"",el={heroH:h,freeOver:fr,minOrder:mn,wa,heroP:$("ahP"),heroImg:$("ahPic"),adH:$("adH"),adP:$("adP"),adTo:$("adTo"),adImg:$("adPic")}[f]
      ||(/^ev[0-2](H|Link|To)$/.test(f)?$(f):/^ev[0-2]Img$/.test(f)?$(f.slice(0,3)+"Pic"):null);
    if(el){if(el.type==="file"){el.closest(".f")?.classList.add("bad");el.closest(".f")?.scrollIntoView({block:"center"})}else{el.closest(".f")?.classList.add("bad");el.focus()}}
    return;
  }
  try{localStorage.setItem("site",JSON.stringify(next))}
  catch(err){ahMsg("Not enough space to save the photos. Try smaller photos, or remove one.");return}
  site=next;ahD=clone(site);ahDirty=false;drawAHFest();
  drawSite();redraw();if(!$("vCo").hidden)drawCo();
  ahMsg("Saved. The shop home page is updated.",true);toast("Home page saved ✓");
});
