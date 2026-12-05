/* 10/12  js/admin-home.js
   Admin: home page (#admin/home). Big green box (hero)
   text and photo, and the free delivery amount.
   Demo site: saved in this browser. Real shop (LIVE): saved on the shop server.
   All js files share the same names, so keep the order in index.html. */

let ahD=clone(site),ahDirty=false;
const ahMsg=(t,ok)=>{const m=$("ahMsg");m.textContent=t;m.classList.toggle("ok",!!ok)};
const drawAHPic=()=>{
  const th=$("ahThumb");th.classList.toggle("has",!!ahD.heroImg);
  th.innerHTML=ahD.heroImg?`<img src="${ahD.heroImg}" alt="Photo for the big green box">`:"No photo";
  $("ahPicT").textContent=ahD.heroImg?"Change photo":"Add photo";$("ahPicRm").hidden=!ahD.heroImg;
};
const drawAH=()=>{
  if(!ahDirty){ahD=clone(site);ahMsg("")}
  $("ahH").value=ahD.heroH||"";$("ahP").value=ahD.heroP||"";$("ahFree").value=ahD.freeOver;
  document.querySelectorAll("#vAdmH .f.bad").forEach(f=>f.classList.remove("bad"));
  drawAHPic();
};
const ahEdit=()=>{ahDirty=true;if($("ahMsg").classList.contains("ok"))ahMsg("")};

$("vAdmH").addEventListener("input",e=>{
  const id=e.target.id;
  if(id==="ahH")ahD.heroH=e.target.value;
  else if(id==="ahP")ahD.heroP=e.target.value;
  else if(id==="ahFree")ahD.freeOver=e.target.value;
  else return;
  e.target.closest(".f")?.classList.remove("bad");ahEdit();
});

// photo: made smaller (max 1200 px wide) so it fits in the browser storage
$("ahPic").addEventListener("change",e=>{
  const f=e.target.files[0];e.target.value="";if(!f)return;
  if(!f.type.startsWith("image/")){toast("Please choose a photo (image file).");return}
  if(f.size>15e6){toast("This photo is too big. Please choose one under 15 MB.");return}
  const url=URL.createObjectURL(f),img=new Image();
  img.onload=()=>{
    const W=Math.min(1200,img.naturalWidth),H=Math.round(img.naturalHeight*W/img.naturalWidth),c=document.createElement("canvas"),x=c.getContext("2d");
    c.width=W;c.height=H;x.fillStyle="#fff";x.fillRect(0,0,W,H);x.drawImage(img,0,0,W,H);URL.revokeObjectURL(url);
    ahD.heroImg=c.toDataURL("image/jpeg",.82);drawAHPic();ahEdit();
    ahMsg("Photo added. Tap Save changes to show it on the shop.");
  };
  img.onerror=()=>{URL.revokeObjectURL(url);toast("We couldn't open this photo. Please try another one.")};
  img.src=url;
});
$("ahPicRm").addEventListener("click",()=>{ahD.heroImg="";drawAHPic();ahEdit();ahMsg("Photo removed. Tap Save changes to update the shop.");$("ahPic").focus()});

$("ahUndo").addEventListener("click",()=>{ahDirty=false;drawAH();ahMsg("Changes undone.")});

let ahBusy=false;
$("ahSave").addEventListener("click",async()=>{
  if(ahBusy)return;
  const h=$("ahH"),fr=$("ahFree"),fv=Number(fr.value);let bad=null;
  h.closest(".f").classList.toggle("bad",!h.value.trim());if(!h.value.trim())bad=h;
  const fOk=fr.value.trim()!==""&&Number.isInteger(fv)&&fv>=0&&fv<=1e6;
  fr.closest(".f").classList.toggle("bad",!fOk);if(!fOk&&!bad)bad=fr;
  if(bad){ahMsg("Please fix the fields marked in red.");bad.focus();return}
  const next={heroH:ahD.heroH.trim(),heroP:ahD.heroP.trim(),heroImg:ahD.heroImg||"",freeOver:fv};
  if(LIVE){
    ahBusy=true;$("ahSave").disabled=true;ahMsg("Saving…");
    const j=await sapi("/admin/site",{site:next});ahBusy=false;$("ahSave").disabled=false;
    if(j.ok){site=Object.assign({},SITE_DEF,j.site);ahD=clone(site);ahDirty=false;drawAH();drawSite();if(!$("vCo").hidden)drawCo();
      ahMsg("Saved. The shop home page is updated.",true);toast("Home page saved ✓");return}
    if(admFail(j))return;
    ahMsg(j.err);
    const el={heroH:h,freeOver:fr,heroP:$("ahP"),heroImg:$("ahPic")}[j.field];
    if(el){if(el!==$("ahPic"))el.closest(".f")?.classList.add("bad");el.focus()}
    return;
  }
  try{localStorage.setItem("site",JSON.stringify(next))}
  catch(err){ahMsg("Not enough space to save this photo. Try a smaller photo, or remove it.");return}
  site=next;ahD=clone(site);ahDirty=false;
  drawSite();if(!$("vCo").hidden)drawCo();
  ahMsg("Saved. The shop home page is updated.",true);toast("Home page saved ✓");
});
