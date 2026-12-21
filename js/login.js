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
  lgStep=n;["lgS1","lgS2","lgS3","lgS4"].forEach((id,i)=>$(id).hidden=i+1!==n);
  document.querySelector(".lgcard")?.classList.toggle("s2",n===2);
  clearInterval(lgTick);if(n===2){lgTimer();lgTick=setInterval(lgTimer,1000)}
};
const lgTimer=()=>{
  if(location.hash!=="#login"){clearInterval(lgTick);return}
  const s=Auth.left(),b=$("lgRe");
  b.disabled=s>0||lgWorking;$("lgReT").textContent=s>0?`Resend code in ${s}s`:"Resend code";$("lgSw").disabled=s>0||lgWorking;
  b.classList.toggle("wait",s>0);b.style.setProperty("--p",Math.min(1,s/30));
};
const lgErr1=t=>{const f=$("lgPhone").closest(".f");f.classList.toggle("bad",!!t);if(t)$("lgE1").textContent=t;$("lgPhone").setAttribute("aria-invalid",!!t)};
const lgErr0=t=>{$("lgE0").textContent=t||""};   // Google / Facebook problems
const lgErr4=(id,t)=>{
  ["lgGName","lgGPhone"].forEach(x=>{const on=x===id&&!!t;$(x).closest(".f").classList.toggle("bad",on);$(x).setAttribute("aria-invalid",on)});
  if(t)$(id==="lgGName"?"lgE4n":"lgE4p").textContent=t;
};
const lgErr2=t=>{
  const o=$("lgOtp");$("lgE2").textContent=t||"";o.classList.remove("bad");
  if(t){void o.offsetWidth;o.classList.add("bad")}   // shake again on every wrong code
};
// Log in stays faded until all 6 boxes have a number
const lgReady=()=>{$("lgGo").disabled=lgWorking||!lgBoxes().every(b=>b.value)};
const lgClear=()=>{lgBoxes().forEach(i=>i.value="");lgErr2("");$("lgOtp").classList.remove("good");lgReady()};
// while we wait for the server: lock the buttons so nobody taps twice
const lgBusy=on=>{
  lgWorking=on;
  document.querySelectorAll("#lgS1 button,#lgS2 button,#lgS3 button,#lgS4 button").forEach(b=>{
    if(on){b.dataset.was=b.disabled?"1":"";b.disabled=true}else if(b.id!=="lgRe"&&b.id!=="lgSw"&&b.id!=="lgGo")b.disabled=b.dataset.was==="1";
  });
  document.querySelector(".lgcard")?.setAttribute("aria-busy",on);
  if(!on&&lgStep===2)lgTimer();
  if(!on)lgReady();
};
// WhatsApp, SMS, Google and Facebook show only when they work (the demo has all)
const lgModes=()=>{
  const srv=Auth.isServer(),wa=Auth.canWa(),sms=wa&&Auth.canSms(),can=Auth.canFacebook(),g=Auth.canGoogle();
  $("lgSms").hidden=!sms;$("lgSw").hidden=!sms;
  if(srv&&can)Auth.fbPrep();   // load Facebook's script before the tap
  $("lgF1").hidden=!wa;$("lgNone").hidden=wa||can||g;
  $("lgAlt").hidden=!(can||g)||wa&&(Auth.fromFacebook()||Auth.fromGoogle());   // Facebook / Google waits for the WhatsApp code
  $("lgOr").hidden=!wa;$("lgFb").hidden=!can;
  $("lgGDemo").hidden=!g||srv;$("lgG").hidden=!g||!srv;
  if(srv&&g)Auth.googleButton($("lgG"),lgGoogle).then(on=>{
    if(!on&&lgStep===1&&!$("lgE0").textContent)lgErr0("Google login could not load. Check your internet, then reload the page.");
  });
};

// Facebook / Google is connected and the WhatsApp code will link it
const lgFbLead=()=>{$("lgLead").textContent=Auth.fromFacebook()?"Your Facebook is connected.":"Your Google account is connected."};

// called by view() in app.js when #login opens
const drawLogin=()=>{
  lgModes();
  $("lgLead").textContent=(LG_LEAD[lgNext]||"Log in to order and follow your orders.")
    +(Auth.canWa()?" We send a 6-digit code to your WhatsApp.":"");
  if(Auth.canWa()&&(Auth.fromFacebook()||Auth.fromGoogle()))lgFbLead();
  const nk=Auth.needName();   // code was right, but the name was not saved yet
  if(nk&&!lgNewKey){lgNewKey=nk;$("lgNum").textContent=Auth.fmt(nk);$("lgName").value=""}
  if(lgStep===3&&lgNewKey||nk){lgShow(3);return}
  if(lgStep===2&&Auth.pending()){lgShow(2);return}
  if(lgStep===4&&(Auth.fromGoogle()||Auth.fromFacebook())){lgShow(4);return}
  lgErr1("");lgErr0("");lgShow(1);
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
  $("lgTo").textContent=r.phone;
  $("lgViaT").textContent=r.via==="sms"?"By SMS":"On WhatsApp";$("lgVia").classList.toggle("sms",r.via==="sms");
  $("lgPaste").hidden=!navigator.clipboard?.readText;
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
  if(!r.ok){if(!r.cancel)lgErr0(r.err);return}
  if(r.in){lgDone("Welcome back, "+r.name.split(" ")[0]+"!");return}
  if(r.needName){lgNewKey=r.key;$("lgNum").textContent=r.phone;$("lgName").value="";lgShow(3);$("lgName").focus();return}
  lgErr0("");
  if(Auth.canWa()){Auth.cancelGoogle();lgModes();lgFbLead();$("lgPhone").focus();return}   // WhatsApp on: the number is checked with a code
  lgAskPhone(r,"fb");   // first time: add the phone number once
});

// "Continue with Google": Google's button (server) or the demo button
const lgGoogle=r=>{
  if(r.busy){lgBusy(true);return}
  lgBusy(false);
  if(!r.ok){if(!r.cancel)lgErr0(r.err);return}
  lgErr0("");
  if(r.in){lgDone("Welcome back, "+r.name.split(" ")[0]+"!");return}
  if(r.needName){lgNewKey=r.key;$("lgNum").textContent=r.phone;$("lgName").value="";lgShow(3);$("lgName").focus();return}
  if(Auth.canWa()){Auth.cancelFacebook();lgShow(1);lgModes();lgFbLead();$("lgPhone").focus();return}   // WhatsApp on: the number is checked with a code
  lgAskPhone(r,"g");   // first time: add the phone number (and check the name) once
};
// step 4: Google or Facebook does not give the phone number, so ask for it once
const lgAskPhone=(r,kind)=>{
  const fb=kind==="fb",first=String(r.name||"").split(" ")[0];
  if(fb)Auth.cancelGoogle();else Auth.cancelFacebook();   // only one of them waits for the number
  $("lgS4G").toggleAttribute("hidden",fb);$("lgS4F").toggleAttribute("hidden",!fb);   // svg has no .hidden
  $("lgGHi").textContent=fb?(first?`Hi ${first}, your Facebook is connected.`:"Your Facebook is connected.")
    :(first?`Hi ${first}, your Google account is connected.`:"Your Google account is connected.");
  $("lgGHint").textContent=(fb?"Facebook":"Google")+" does not share your phone number, so please add it once. We use it for your orders.";
  $("lgGName").value=r.name||"";$("lgGPhone").value="";lgErr4("","");
  lgShow(4);($("lgGName").value?$("lgGPhone"):$("lgGName")).focus();
};
$("lgGDemo").addEventListener("click",()=>{if(!lgWorking)lgGoogle(Auth.googleDemo())});
$("lgF4").addEventListener("submit",async e=>{
  e.preventDefault();
  if(lgWorking)return;
  const add=Auth.fromFacebook()?Auth.facebookPhone:Auth.googlePhone;
  lgBusy(true);const r=await add($("lgGPhone").value,$("lgGName").value);lgBusy(false);
  if(!r.ok){
    if(r.restart){lgShow(1);lgErr0(r.err);return}
    const id=r.field==="name"?"lgGName":"lgGPhone";lgErr4(id,r.err);$(id).focus();return}
  lgErr4("","");
  lgDone("Welcome, "+r.name.split(" ")[0]+"!");
});
["lgGName","lgGPhone"].forEach(id=>$(id).addEventListener("input",()=>{if($(id).closest(".f.bad"))lgErr4(id,"")}));
$("lgGBack").addEventListener("click",()=>{Auth.cancelGoogle();Auth.cancelFacebook();lgErr0("");lgShow(1)});

// step 2: the code boxes (type, paste or let the phone fill it)
const lgFillFrom=(i,txt)=>{
  const d=txt.replace(/\D/g,"").split(""),bx=lgBoxes();
  d.forEach((c,j)=>{if(bx[i+j])bx[i+j].value=c});
  const nx=Math.min(i+d.length,bx.length-1);bx[nx].focus();
  lgReady();if(bx.every(b=>b.value))$("lgF2").requestSubmit();
};
$("lgOtp").addEventListener("input",e=>{
  const bx=lgBoxes(),i=bx.indexOf(e.target);if(i<0)return;
  lgErr2("");const v=e.target.value.replace(/\D/g,"");
  if(v.length>1){e.target.value="";lgFillFrom(i,v);return}
  e.target.value=v;
  if(v&&i<bx.length-1)bx[i+1].focus();
  lgReady();if(bx.every(b=>b.value))$("lgF2").requestSubmit();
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
$("lgPaste").addEventListener("click",async()=>{
  try{
    const d=(await navigator.clipboard.readText()).replace(/\D/g,"");
    if(d.length!==6){lgErr2("No code to paste. Copy the 6-digit code first.");return}
    lgClear();lgFillFrom(0,d);
  }catch{lgErr2("Could not read the copied code. Type it in the boxes.")}
});

$("lgF2").addEventListener("submit",async e=>{
  e.preventDefault();
  if(lgWorking)return;
  if(!lgBoxes().every(b=>b.value))return;
  const go=$("lgGo");go.classList.add("busy");if($("lgOtp").contains(document.activeElement))document.activeElement.blur();
  lgBusy(true);const r=await Auth.check(lgBoxes().map(b=>b.value).join(""));
  go.classList.remove("busy");
  if(r.ok){$("lgOtp").classList.add("good");await new Promise(k=>setTimeout(k,matchMedia("(prefers-reduced-motion:reduce)").matches?0:500))}
  lgBusy(false);
  if(!r.ok){
    if(r.restart){lgShow(1);lgErr1(r.err);return}
    lgErr2(r.err);lgBoxes().forEach(b=>b.value="");lgReady();
    if(r.expired)$("lgDemo").hidden=true;else lgBoxes()[0].focus();
    return}
  if(r.isNew){lgNewKey=r.key;$("lgNum").textContent=r.phone;$("lgName").value="";lgShow(3);$("lgName").focus();return}
  const who=r.linked==="fb"?"Facebook":r.linked==="g"?"Google":"";
  lgDone((who?who+" is linked. ":"")+"Welcome"+(who?", ":" back, ")+r.name.split(" ")[0]+"!");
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

// "WhatsApp number" only while WhatsApp codes work, else "Phone number"
const lgWords=()=>{
  const wa=Auth.canWa();
  document.querySelectorAll(".numL").forEach(s=>s.textContent=wa?"WhatsApp number":"Phone number");
  $("pfPhoneT").textContent=wa?"You log in with this WhatsApp number.":"This is your account's phone number.";
  $("cPhoneT").textContent=wa?"Your WhatsApp login number. Order updates go here.":"Your account's phone number. We call this number about your order.";
};
// after login / logout: load this customer's profile and addresses again
const lgApply=()=>{
  lgWords();loadUser();drawProf();Lang.sync();
  const io=Auth.isIn(),d=$("drLog");
  d.textContent=io?"Log out":"Log in";d.classList.toggle("del",io);
};
const lgDone=msg=>{
  lgNewKey=null;lgStep=1;$("lgPhone").value="";$("lgGPhone").value="";lgClear();lgErr0("");lgApply();
  toast(msg);const go=lgNext||"account";lgNext="account";location.replace("#"+go);
  const m=Auth.me();if(m&&!m.lang)Lang.ask();   // no language on the account yet: ask once
};
const lgOut=()=>{
  Auth.out();lgNewKey=null;lgStep=1;lgApply();toast("You are logged out.");
  const h=location.hash.slice(1);
  if(h==="checkout"||h==="orders"||h==="account")location.hash="home";else view();
};
$("pOut").addEventListener("click",lgOut);
// "Delete my account": the login, the Facebook / Google link and this phone's saved addresses
$("pDel").addEventListener("click",async()=>{
  if(!Auth.isIn())return;
  if(!confirm(Lang.t("Delete your account? Your login, your Google or Facebook link and your saved addresses will be removed. This cannot be undone.")))return;
  const b=$("pDel");b.disabled=true;const r=await Auth.remove();b.disabled=false;
  if(!r.ok){toast(r.err);return}
  try{localStorage.removeItem("addrs:"+r.key)}catch(e){}
  lgNewKey=null;lgStep=1;lgApply();toast("Your account is deleted.");location.hash="home";
});
$("drLog").addEventListener("click",e=>{if(Auth.isIn()){e.preventDefault();lgOut()}else lgNext="home"});

// the server answered who is logged in (or the mode changed): draw again
Auth.onChange(()=>{lgApply();if(location.hash==="#login")lgModes();if(typeof view==="function")view()});  // app.js may not be loaded yet; it calls view() itself at start-up
