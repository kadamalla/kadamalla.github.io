/* 10/12  js/admin-home.js
   Admin: home page (#admin/home). Big green box (hero)
   text and photo, the shop ad, and the free delivery amount.
   Demo site: saved in this browser. Real shop (LIVE): saved on the shop server.
   All js files share the same names, so keep the order in index.html. */

let ahD=clone(site),ahDirty=false;
const ahMsg=(t,ok)=>{const m=$("ahMsg");m.textContent=t;m.classList.toggle("ok",!!ok)};
const ahAd=()=>ahD.ad||(ahD.ad=clone(SITE_DEF.ad));
const drawAHPic=()=>{
  const th=$("ahThumb");th.classList.toggle("has",!!ahD.heroImg);
  th.innerHTML=ahD.heroImg?`<img src="${ahD.heroImg}" alt="Photo for the big green box">`:"No photo";
  $("ahPicT").textContent=ahD.heroImg?"Change photo":"Add photo";$("ahPicRm").hidden=!ahD.heroImg;
};
// the ad: small photo, how it looks, and if it shows now
const dmy=s=>new Date(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10)).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
const drawAdPrev=()=>{
  const a=ahAd(),th=$("adThumb"),st=adState(a);
  th.classList.toggle("has",!!a.img);th.innerHTML=a.img?`<img src="${a.img}" alt="Photo for the ad">`:"No photo";
  $("adPicT").textContent=a.img?"Change photo":"Add photo";$("adPicRm").hidden=!a.img;
  $("adPrev").innerHTML=a.img||a.h?adHtml(a):"<p>Add a photo or a title to see the ad here.</p>";
  const s=$("adSt");s.classList.toggle("on",st==="on");
  s.textContent={on:"Showing",off:"Off",empty:"Off: add a photo or title",soon:"Starts "+(a.from&&dmy(a.from)),ended:"Ended "+(a.to&&dmy(a.to))}[st];
};
const drawAH=()=>{
  if(!ahDirty){ahD=clone(site);ahMsg("")}
  const a=ahAd();
  $("ahH").value=ahD.heroH||"";$("ahP").value=ahD.heroP||"";$("ahFree").value=ahD.freeOver;
  $("adGo").innerHTML=[["","Nothing (only show the ad)"],["products","All products"],["offers","Offers"],...Object.entries(CATS).map(([k,[n]])=>["cat:"+k,"Category: "+n])]
    .map(([v,n])=>`<option value="${v}">${n}</option>`).join("");
  $("adCol").innerHTML=Object.entries(AD_COL).map(([v,n])=>`<option value="${v}">${n}</option>`).join("");
  $("adOn").checked=!!a.on;$("adH").value=a.h||"";$("adP").value=a.p||"";$("adGo").value=adGo(a.go)?a.go:"";$("adCol").value=AD_COL[a.col]?a.col:"lime";
  $("adFrom").value=a.from||"";$("adTo").value=a.to||"";
  document.querySelectorAll("#vAdmH .f.bad").forEach(f=>f.classList.remove("bad"));
  drawAHPic();drawAdPrev();
};
const ahEdit=()=>{ahDirty=true;if($("ahMsg").classList.contains("ok"))ahMsg("")};

const AD_IN={adOn:"on",adH:"h",adP:"p",adGo:"go",adCol:"col",adFrom:"from",adTo:"to"};
$("vAdmH").addEventListener("input",e=>{
  const id=e.target.id;
  if(id==="ahH")ahD.heroH=e.target.value;
  else if(id==="ahP")ahD.heroP=e.target.value;
  else if(id==="ahFree")ahD.freeOver=e.target.value;
  else if(AD_IN[id]){ahAd()[AD_IN[id]]=id==="adOn"?e.target.checked:e.target.value;
    if(id==="adFrom"||id==="adTo")$("adTo").closest(".f").classList.remove("bad");
    if(id==="adOn")$("adH").closest(".f").classList.remove("bad");drawAdPrev()}
  else return;
  e.target.closest(".f")?.classList.remove("bad");ahEdit();
});

// photo: made smaller (max 1200 px wide, ad 1600 px) so it fits in the browser storage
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
$("adPic").addEventListener("change",e=>ahShrink(e.target,1600,u=>{
  ahAd().img=u;$("adH").closest(".f").classList.remove("bad");drawAdPrev();ahEdit();ahMsg("Ad photo added. Tap Save changes to show it on the shop.")}));
$("adPicRm").addEventListener("click",()=>{ahAd().img="";drawAdPrev();ahEdit();ahMsg("Ad photo removed. Tap Save changes to update the shop.");$("adPic").focus()});

$("ahUndo").addEventListener("click",()=>{ahDirty=false;drawAH();ahMsg("Changes undone.")});

let ahBusy=false;
$("ahSave").addEventListener("click",async()=>{
  if(ahBusy)return;
  const h=$("ahH"),fr=$("ahFree"),fv=Number(fr.value),a=ahAd();let bad=null;
  const mark=(el,ok)=>{el.closest(".f").classList.toggle("bad",!ok);if(!ok&&!bad)bad=el};
  mark(h,!!h.value.trim());
  mark(fr,fr.value.trim()!==""&&Number.isInteger(fv)&&fv>=0&&fv<=1e6);
  mark($("adH"),!a.on||!!a.img||!!a.h.trim());
  mark($("adTo"),!a.from||!a.to||a.to>=a.from);
  if(bad){ahMsg("Please fix the fields marked in red.");bad.focus();return}
  const ad={on:!!a.on,img:a.img||"",h:a.h.trim(),p:(a.p||"").trim(),go:adGo(a.go)?a.go:"",col:AD_COL[a.col]?a.col:"lime",from:a.from||"",to:a.to||""};
  const next={heroH:ahD.heroH.trim(),heroP:ahD.heroP.trim(),heroImg:ahD.heroImg||"",freeOver:fv,ad};
  if(LIVE){
    ahBusy=true;$("ahSave").disabled=true;ahMsg("Saving…");
    const j=await sapi("/admin/site",{site:next});ahBusy=false;$("ahSave").disabled=false;
    if(j.ok){site=Object.assign({},SITE_DEF,j.site);ahD=clone(site);ahDirty=false;drawAH();drawSite();if(!$("vCo").hidden)drawCo();
      ahMsg("Saved. The shop home page is updated.",true);toast("Home page saved ✓");return}
    if(admFail(j))return;
    ahMsg(j.err);
    const el={heroH:h,freeOver:fr,heroP:$("ahP"),heroImg:$("ahPic"),adH:$("adH"),adP:$("adP"),adTo:$("adTo"),adImg:$("adPic")}[j.field];
    if(el){if(el.type!=="file")el.closest(".f")?.classList.add("bad");el.focus()}
    return;
  }
  try{localStorage.setItem("site",JSON.stringify(next))}
  catch(err){ahMsg("Not enough space to save the photos. Try smaller photos, or remove one.");return}
  site=next;ahD=clone(site);ahDirty=false;
  drawSite();if(!$("vCo").hidden)drawCo();
  ahMsg("Saved. The shop home page is updated.",true);toast("Home page saved ✓");
});
