/* 10/12  js/admin-home.js
   Admin: home page (#admin/home). Big green box (hero)
   text and photo, the shop ad, the event post, and the free delivery amount.
   Demo site: saved in this browser. Real shop (LIVE): saved on the shop server.
   All js files share the same names, so keep the order in index.html. */

let ahD=clone(site),ahDirty=false;
const ahMsg=(t,ok)=>{const m=$("ahMsg");m.textContent=t;m.classList.toggle("ok",!!ok)};
// k = "ad" (the ad under the big green box) or "ev" (the event post under Popular products)
const PR={ad:{n:"ad",html:a=>adHtml(a),w:1600},ev:{n:"event post",html:a=>evHtml(a).replace('class="ev ','class="ev in '),w:1080}};
const ahPr=k=>ahD[k]||(ahD[k]=clone(SITE_DEF[k]));
const drawAHPic=()=>{
  const th=$("ahThumb");th.classList.toggle("has",!!ahD.heroImg);
  th.innerHTML=ahD.heroImg?`<img src="${ahD.heroImg}" alt="Photo for the big green box">`:"No photo";
  $("ahPicT").textContent=ahD.heroImg?"Change photo":"Add photo";$("ahPicRm").hidden=!ahD.heroImg;
};
// the ad or event post: small photo, how it looks, and if it shows now
const dmy=s=>new Date(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10)).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
const drawPrPrev=k=>{
  const a=ahPr(k),th=$(k+"Thumb"),st=adState(a);
  th.classList.toggle("has",!!a.img);th.innerHTML=a.img?`<img src="${a.img}" alt="Photo for the ${PR[k].n}">`:"No photo";
  $(k+"PicT").textContent=a.img?"Change photo":"Add photo";$(k+"PicRm").hidden=!a.img;
  $(k+"Prev").innerHTML=a.img||a.h?PR[k].html(a):`<p>Add a photo or a title to see the ${PR[k].n} here.</p>`;
  const s=$(k+"St");s.classList.toggle("on",st==="on");
  s.textContent={on:"Showing",off:"Off",empty:"Off: add a photo or title",soon:"Starts "+(a.from&&dmy(a.from)),ended:"Ended "+(a.to&&dmy(a.to))}[st];
};
const drawAH=()=>{
  if(!ahDirty){ahD=clone(site);ahMsg("")}
  $("ahH").value=ahD.heroH||"";$("ahP").value=ahD.heroP||"";$("ahFree").value=ahD.freeOver;
  for(const k in PR){const a=ahPr(k);
    $(k+"Go").innerHTML=[["","Nothing (only show the "+PR[k].n+")"],["products","All products"],["offers","Offers"],...Object.entries(CATS).map(([c,[n]])=>["cat:"+c,"Category: "+n])]
      .map(([v,n])=>`<option value="${v}">${n}</option>`).join("");
    $(k+"Col").innerHTML=Object.entries(AD_COL).map(([v,n])=>`<option value="${v}">${n}</option>`).join("");
    $(k+"On").checked=!!a.on;$(k+"H").value=a.h||"";$(k+"P").value=a.p||"";$(k+"Go").value=adGo(a.go)?a.go:"";$(k+"Col").value=AD_COL[a.col]?a.col:SITE_DEF[k].col;
    $(k+"From").value=a.from||"";$(k+"To").value=a.to||"";drawPrPrev(k)}
  document.querySelectorAll("#vAdmH .f.bad").forEach(f=>f.classList.remove("bad"));
  drawAHPic();
};
const ahEdit=()=>{ahDirty=true;if($("ahMsg").classList.contains("ok"))ahMsg("")};

const PR_IN={On:"on",H:"h",P:"p",Go:"go",Col:"col",From:"from",To:"to"};
$("vAdmH").addEventListener("input",e=>{
  const id=e.target.id,m=/^(ad|ev)(On|H|P|Go|Col|From|To)$/.exec(id);
  if(id==="ahH")ahD.heroH=e.target.value;
  else if(id==="ahP")ahD.heroP=e.target.value;
  else if(id==="ahFree")ahD.freeOver=e.target.value;
  else if(m){const k=m[1];ahPr(k)[PR_IN[m[2]]]=m[2]==="On"?e.target.checked:e.target.value;
    if(m[2]==="From"||m[2]==="To")$(k+"To").closest(".f").classList.remove("bad");
    if(m[2]==="On")$(k+"H").closest(".f").classList.remove("bad");drawPrPrev(k)}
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

$("ahUndo").addEventListener("click",()=>{ahDirty=false;drawAH();ahMsg("Changes undone.")});

let ahBusy=false;
$("ahSave").addEventListener("click",async()=>{
  if(ahBusy)return;
  const h=$("ahH"),fr=$("ahFree"),fv=Number(fr.value);let bad=null;
  const mark=(el,ok)=>{el.closest(".f").classList.toggle("bad",!ok);if(!ok&&!bad)bad=el};
  mark(h,!!h.value.trim());
  mark(fr,fr.value.trim()!==""&&Number.isInteger(fv)&&fv>=0&&fv<=1e6);
  const pr={};
  for(const k in PR){const a=ahPr(k);
    mark($(k+"H"),!a.on||!!a.img||!!(a.h||"").trim());
    mark($(k+"To"),!a.from||!a.to||a.to>=a.from);
    pr[k]={on:!!a.on,img:a.img||"",h:(a.h||"").trim(),p:(a.p||"").trim(),go:adGo(a.go)?a.go:"",col:AD_COL[a.col]?a.col:SITE_DEF[k].col,from:a.from||"",to:a.to||""}}
  if(bad){ahMsg("Please fix the fields marked in red.");bad.focus();return}
  const next={heroH:ahD.heroH.trim(),heroP:ahD.heroP.trim(),heroImg:ahD.heroImg||"",freeOver:fv,ad:pr.ad,ev:pr.ev};
  if(LIVE){
    ahBusy=true;$("ahSave").disabled=true;ahMsg("Saving…");
    const j=await sapi("/admin/site",{site:next});ahBusy=false;$("ahSave").disabled=false;
    if(j.ok){site=Object.assign({},SITE_DEF,j.site);ahD=clone(site);ahDirty=false;drawAH();drawSite();if(!$("vCo").hidden)drawCo();
      ahMsg("Saved. The shop home page is updated.",true);toast("Home page saved ✓");return}
    if(admFail(j))return;
    ahMsg(j.err);
    const el={heroH:h,freeOver:fr,heroP:$("ahP"),heroImg:$("ahPic"),adH:$("adH"),adP:$("adP"),adTo:$("adTo"),adImg:$("adPic"),evH:$("evH"),evP:$("evP"),evTo:$("evTo"),evImg:$("evPic")}[j.field];
    if(el){if(el.type!=="file")el.closest(".f")?.classList.add("bad");el.focus()}
    return;
  }
  try{localStorage.setItem("site",JSON.stringify(next))}
  catch(err){ahMsg("Not enough space to save the photos. Try smaller photos, or remove one.");return}
  site=next;ahD=clone(site);ahDirty=false;
  drawSite();if(!$("vCo").hidden)drawCo();
  ahMsg("Saved. The shop home page is updated.",true);toast("Home page saved ✓");
});
