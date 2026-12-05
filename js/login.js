/* js/login.js
   The login page (#login), the "Log in / Log out" buttons and what changes
   on the page after login. The login rules themselves are in js/auth.js.
   All js files share the same names, so keep the order in index.html. */

let lgNext="account";     // page to open after login (checkout, orders, account)
let lgStep=1,lgNewKey=null,lgTick=null,lgWorking=false;
const LG_LEAD={
  checkout:"Log in to place your order. Your pack is kept.",
  orders:"Log in to see your orders.",
  account:"Log in to see your profile and addresses."
};
const lgBoxes=()=>[...$("lgOtp").querySelectorAll("input")];

const lgShow=n=>{
  lgStep=n;["lgS1","lgS2","lgS3"].forEach((id,i)=>$(id).hidden=i+1!==n);
  clearInterval(lgTick);if(n===2){lgTimer();lgTick=setInterval(lgTimer,1000)}
};
const lgTimer=()=>{
  if(location.hash!=="#login"){clearInterval(lgTick);return}
  const s=Auth.left(),b=$("lgRe");
  b.disabled=s>0||lgWorking;b.textContent=s>0?`Resend code in ${s}s`:"Resend code";$("lgSw").disabled=s>0||lgWorking;
};
const lgErr1=t=>{const f=$("lgPhone").closest(".f");f.classList.toggle("bad",!!t);if(t)$("lgE1").textContent=t;$("lgPhone").setAttribute("aria-invalid",!!t)};
const lgErr2=t=>{$("lgE2").textContent=t||"";$("lgOtp").classList.toggle("bad",!!t)};
const lgClear=()=>{lgBoxes().forEach(i=>i.value="");lgErr2("")};
// while we wait for the server: lock the buttons so nobody taps twice
const lgBusy=on=>{
  lgWorking=on;
  document.querySelectorAll("#lgS1 button,#lgS2 button,#lgS3 button").forEach(b=>{
    if(on){b.dataset.was=b.disabled?"1":"";b.disabled=true}else if(b.id!=="lgRe"&&b.id!=="lgSw")b.disabled=b.dataset.was==="1";
  });
  document.querySelector(".lgcard")?.setAttribute("aria-busy",on);
  if(!on&&lgStep===2)lgTimer();
};
// SMS and Facebook show only when they work (the demo has both)
const lgModes=()=>{
  const sms=Auth.canSms(),srv=Auth.isServer(),can=Auth.canFacebook();
  $("lgSms").hidden=!sms;$("lgSw").hidden=!sms;
  if(srv&&can)Auth.fbPrep();   // load Facebook's script before the tap
  const fb=Auth.fromFacebook(),n=Auth.facebookName().split(" ")[0];
  $("lgFbNote").hidden=!fb;$("lgFbWrap").hidden=fb||!can;
  if(fb)$("lgFbT").textContent=(srv?(n?`Hi ${n}, your Facebook is connected.`:"Your Facebook is connected.")
    :"Facebook is connected (demo).")+" Facebook does not share your phone number, so please add your WhatsApp number once.";
};

// called by view() in app.js when #login opens
const drawLogin=()=>{
  $("lgLead").textContent=(LG_LEAD[lgNext]||"Log in to order and follow your orders.")+" We send a 6-digit code to your WhatsApp.";
  lgModes();
  const nk=Auth.needName();   // code was right, but the name was not saved yet
  if(nk&&!lgNewKey){lgNewKey=nk;$("lgNum").textContent=Auth.fmt(nk);$("lgName").value=""}
  if(lgStep===3&&lgNewKey||nk){lgShow(3);return}
  if(lgStep===2&&Auth.pending()){lgShow(2);return}
  lgErr1("");lgShow(1);
};

// step 1: number -> send code
const lgSend=async via=>{
  if(lgWorking)return;
  const onCode=lgStep===2&&Auth.pending();
  const p=onCode?Auth.pending().phone:$("lgPhone").value;
  lgBusy(true);const r=await Auth.send(p,via);lgBusy(false);
  if(!r.ok){
    if(onCode){lgErr2(r.err);return}
    lgErr1(r.err);$("lgPhone").focus();return}
  lgErr1("");lgClear();
  $("lgSent").innerHTML=`We sent a 6-digit code to <b>${esc(r.phone)}</b> by ${r.via==="sms"?"SMS":"WhatsApp"}. It works for 5 minutes.`;
  $("lgDC").textContent=r.demoCode||"";$("lgDemo").hidden=!r.demoCode;
  $("lgSw").textContent=r.via==="sms"?"Send on WhatsApp instead":"Send by SMS instead";
  lgShow(2);lgBoxes()[0].focus();
};
$("lgF1").addEventListener("submit",e=>{e.preventDefault();lgSend("wa")});
$("lgSms").addEventListener("click",()=>lgSend("sms"));
$("lgPhone").addEventListener("input",()=>{if($("lgPhone").closest(".f.bad"))lgErr1("")});
$("lgFb").addEventListener("click",async()=>{
  if(lgWorking)return;
  const wait=Auth.facebook();   // first, straight from the tap (opens the Facebook window)
  lgBusy(true);const r=await wait;lgBusy(false);
  if(!r.ok){if(!r.cancel)lgErr1(r.err);return}
  if(r.in){lgDone("Welcome back, "+r.name.split(" ")[0]+"!");return}
  if(r.needName){lgNewKey=r.key;$("lgNum").textContent=r.phone;$("lgName").value="";lgShow(3);$("lgName").focus();return}
  lgErr1("");lgModes();$("lgPhone").focus();   // first time: add the WhatsApp number
});

// step 2: the code boxes (type, paste or let the phone fill it)
const lgFillFrom=(i,txt)=>{
  const d=txt.replace(/\D/g,"").split(""),bx=lgBoxes();
  d.forEach((c,j)=>{if(bx[i+j])bx[i+j].value=c});
  const nx=Math.min(i+d.length,bx.length-1);bx[nx].focus();
  if(bx.every(b=>b.value))$("lgF2").requestSubmit();
};
$("lgOtp").addEventListener("input",e=>{
  const bx=lgBoxes(),i=bx.indexOf(e.target);if(i<0)return;
  lgErr2("");const v=e.target.value.replace(/\D/g,"");
  if(v.length>1){e.target.value="";lgFillFrom(i,v);return}
  e.target.value=v;
  if(v&&i<bx.length-1)bx[i+1].focus();
  if(bx.every(b=>b.value))$("lgF2").requestSubmit();
});
$("lgOtp").addEventListener("keydown",e=>{
  const bx=lgBoxes(),i=bx.indexOf(e.target);if(i<0)return;
  if(e.key==="Backspace"&&!e.target.value&&i>0){bx[i-1].value="";bx[i-1].focus();e.preventDefault()}
  else if(e.key==="ArrowLeft"&&i>0){bx[i-1].focus();e.preventDefault()}
  else if(e.key==="ArrowRight"&&i<bx.length-1){bx[i+1].focus();e.preventDefault()}
});
$("lgOtp").addEventListener("paste",e=>{
  const bx=lgBoxes(),i=bx.indexOf(e.target);if(i<0)return;
  e.preventDefault();lgErr2("");lgFillFrom(i,(e.clipboardData||window.clipboardData).getData("text"));
});
$("lgOtp").addEventListener("focusin",e=>e.target.select?.());
$("lgFill").addEventListener("click",()=>{lgClear();lgFillFrom(0,$("lgDC").textContent)});

$("lgF2").addEventListener("submit",async e=>{
  e.preventDefault();
  if(lgWorking)return;
  lgBusy(true);const r=await Auth.check(lgBoxes().map(b=>b.value).join(""));lgBusy(false);
  if(!r.ok){
    if(r.restart){lgShow(1);lgErr1(r.err);return}
    lgErr2(r.err);lgBoxes().forEach(b=>b.value="");
    if(r.expired)$("lgDemo").hidden=true;else lgBoxes()[0].focus();
    return}
  if(r.isNew){lgNewKey=r.key;$("lgNum").textContent=r.phone;$("lgName").value="";lgShow(3);$("lgName").focus();return}
  lgDone((r.linked?"Facebook is linked. ":"")+"Welcome"+(r.linked?", ":" back, ")+r.name.split(" ")[0]+"!");
});
$("lgRe").addEventListener("click",()=>lgSend(Auth.pending()?.via||"wa"));
$("lgSw").addEventListener("click",()=>lgSend(Auth.pending()?.via==="sms"?"wa":"sms"));
$("lgBack").addEventListener("click",()=>{Auth.reset();lgClear();lgShow(1);$("lgPhone").focus()});

// step 3: new customer -> name
$("lgF3").addEventListener("submit",async e=>{
  e.preventDefault();
  if(lgWorking)return;
  const f=$("lgName").closest(".f");
  lgBusy(true);const r=await Auth.finish(lgNewKey,$("lgName").value);lgBusy(false);
  if(!r.ok){if(r.restart){lgNewKey=null;lgShow(1);lgErr1(r.err);return}
    f.classList.add("bad");$("lgE3").textContent=r.err;$("lgName").focus();return}
  f.classList.remove("bad");
  lgDone("Welcome, "+r.name.split(" ")[0]+"!");
});
$("lgName").addEventListener("input",()=>$("lgName").closest(".f").classList.remove("bad"));

// after login / logout: load this customer's profile and addresses again
const lgApply=()=>{
  loadUser();drawProf();
  const io=Auth.isIn(),d=$("drLog");
  d.textContent=io?"Log out":"Log in";d.classList.toggle("del",io);
};
const lgDone=msg=>{
  lgNewKey=null;lgStep=1;$("lgPhone").value="";lgClear();lgApply();
  toast(msg);const go=lgNext||"account";lgNext="account";location.replace("#"+go);
};
const lgOut=()=>{
  Auth.out();lgNewKey=null;lgStep=1;lgApply();toast("You are logged out.");
  const h=location.hash.slice(1);
  if(h==="checkout"||h==="orders"||h==="account")location.hash="home";else view();
};
$("pOut").addEventListener("click",lgOut);
// "Delete my account": the login, the Facebook link and this phone's saved addresses
$("pDel").addEventListener("click",async()=>{
  if(!Auth.isIn())return;
  if(!confirm("Delete your account? Your login, your Facebook link and your saved addresses will be removed. This cannot be undone."))return;
  const b=$("pDel");b.disabled=true;const r=await Auth.remove();b.disabled=false;
  if(!r.ok){toast(r.err);return}
  try{localStorage.removeItem("addrs:"+r.key)}catch(e){}
  lgNewKey=null;lgStep=1;lgApply();toast("Your account is deleted.");location.hash="home";
});
$("drLog").addEventListener("click",e=>{if(Auth.isIn()){e.preventDefault();lgOut()}else lgNext="home"});

// the server answered who is logged in (or the mode changed): draw again
Auth.onChange(()=>{lgApply();if(location.hash==="#login")lgModes();view()});
