/* js/auth.js  (login logic only, no page drawing)
   Customer login with a 6-digit code sent to the WhatsApp number.
   Load this file before account.js. Other files use it through "Auth".

   Two modes, chosen by itself when the page opens:
   - SERVER: the site runs on the Cloudflare Worker (folder server/, see SETUP.md).
     The server makes the code, sends it on WhatsApp, checks it and gives a
     login cookie (HttpOnly, the browser JS never sees it).
     "Continue with Facebook" works when the server sends its Facebook App ID:
     Facebook's own script opens the Facebook login, the server checks it.
     "Continue with Google" works when the server sends its Google client ID:
     Google's own button gives a sign-in token, the server checks it. Google
     does not give the phone number, so the customer types it once.
     WhatsApp codes show only when the server can send them (wa).
     "Log in with WhatsApp" (waFree) is the free way: the customer sends us a
     code with WhatsApp, and this page asks the server if it has arrived.
   - DEMO: no server (python http.server, the claude.ai preview). The code is
     made here in the browser and shown on the screen. Nothing is sent.

   send / check / finish return a Promise in both modes, so login.js uses "await". */

const Auth=(()=>{
  // limits (the server checks the same numbers in server/src/index.js)
  const CODE_LEN=6;
  const CODE_LIFE=5*60e3;        // a code works for 5 minutes
  const RESEND_WAIT=30;          // seconds before "Resend code" works again
  const MAX_WRONG=5;             // wrong codes before the code stops working
  const MAX_SENDS=5,SEND_WINDOW=15*60e3; // max 5 codes for one number in 15 minutes
  const SESSION_LIFE=30*864e5;   // stay logged in for 30 days

  const rd=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
  const wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const rm=k=>{try{localStorage.removeItem(k)}catch(e){}};

  // phone numbers: "077 123 4567", "0771234567", "+94 77 123 4567" -> key "0771234567"
  const key=v=>{
    let d=String(v||"").replace(/\D/g,"");
    if(d.startsWith("94")&&d.length===11)d="0"+d.slice(2);
    else if(d.length===9&&d[0]==="7")d="0"+d;
    return /^07\d{8}$/.test(d)?d:"";
  };
  const fmt=v=>{const k=key(v);return k?k.slice(0,3)+" "+k.slice(3,6)+" "+k.slice(6):String(v||"")};
  const intl=v=>{const k=key(v);return k?"+94"+k.slice(1):""};

  // ---------- which mode ----------
  // "authMode" remembers the last answer, so the page knows at once who is
  // logged in; the server then checks it.
  let mode=rd("authMode","demo")==="server"?"server":"demo";
  let srvMe=mode==="server"?rd("authMe",null):null;   // {key,name,phone} from the server
  let srvSms=false,srvFb="";   // srvFb: Facebook App ID from the server ("" = no Facebook)
  let srvWa=true,srvWaFree=false,srvGoogle=""; // srvWa: WhatsApp codes work; srvGoogle: Google client ID ("" = no Google)
  const subs=[];
  const changed=()=>subs.forEach(f=>{try{f()}catch(e){console.error(e)}});
  const setMe=u=>{srvMe=u&&key(u.key)?{key:key(u.key),name:u.name||"",phone:fmt(u.key),lang:u.lang||""}:null;srvMe?wr("authMe",srvMe):rm("authMe")};

  // where the login API is: WordPress sets window.KD_API, the Cloudflare server uses /api
  const API=(window.KD_API||"/api").replace(/\/$/,"");
  const NET_ERR="No connection. Please check your internet and try again.";
  const api=async(path,body)=>{
    try{
      const res=await fetch(path,body===undefined?{credentials:"same-origin",cache:"no-store"}
        :{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
      const j=await res.json().catch(()=>null);
      return j&&typeof j==="object"&&typeof j.ok==="boolean"?j:{ok:false,err:"Something went wrong. Please try again."};
    }catch(e){return{ok:false,err:NET_ERR,net:true}}
  };

  const ready=(async()=>{
    if(!/^https?:$/.test(location.protocol))return mode="demo";
    let res=null;
    try{res=await fetch(API+"/me",{credentials:"same-origin",cache:"no-store"})}catch(e){}
    const j=res&&(res.headers.get("content-type")||"").includes("json")?await res.json().catch(()=>null):null;
    const state=()=>JSON.stringify([mode,srvMe,srvSms,srvFb,srvWa,srvWaFree,srvGoogle]),before=state();   // the login options count too
    if(j&&j.ok){
      mode="server";srvSms=!!j.sms;srvFb=/^\d{5,20}$/.test(j.fb||"")?j.fb:"";
      srvWa=j.wa!==false;   // older servers do not say: they always had WhatsApp
      srvWaFree=j.waFree===true;
      srvGoogle=/^[\w.-]{10,120}\.apps\.googleusercontent\.com$/.test(j.google||"")?j.google:"";
      setMe(j.user);
    }
    else if(res&&res.status===404){mode="demo";srvMe=null;rm("authMe")}   // no server here
    // no answer at all (offline): keep the last mode
    wr("authMode",mode);
    if(state()!==before)changed();
    return mode;
  })();

  // ---------- demo data (demo mode only) ----------
  // a sample customer who already has orders, so the demo has something to show
  let users=rd("users",null);
  if(!users||typeof users!=="object"){
    users={"0771234567":{name:"Nimal Kumara",phone:"077 123 4567"}};
    const old=rd("prof",null);           // profile saved by the older demo
    if(old&&key(old.phone))users[key(old.phone)]={...old,phone:fmt(old.phone)};
    wr("users",users);rm("prof");
  }
  const saveUsers=()=>wr("users",users);
  let ses=rd("auth",null);
  if(!ses||!ses.key||!users[ses.key]||Date.now()>ses.exp){ses=null;rm("auth")}
  const sendLog=k=>(rd("authSends",{})[k]||[]).filter(t=>Date.now()-t<SEND_WINDOW);
  const makeCode=()=>{
    const a=new Uint32Array(1);crypto.getRandomValues(a);
    return String(a[0]%10**CODE_LEN).padStart(CODE_LEN,"0");
  };

  // the code we are waiting for (memory only, so a page reload asks again)
  let wait=null;   // {key, via, sent, isNew, code?, exp?, wrong?}
  let fbOn=false;  // came from "Continue with Facebook" and still needs the number
  let fbName="";   // the name Facebook gave (server mode)

  // Facebook's login script (server mode only). Loaded early, when the login
  // page opens, because FB.login must run straight from the tap or the
  // phone blocks the Facebook window.
  let fbLoad=null;
  const fbPrep=()=>{
    if(!srvFb||fbLoad)return fbLoad;
    fbLoad=new Promise(ok=>{
      window.fbAsyncInit=()=>{FB.init({appId:srvFb,version:"v23.0",cookie:false,xfbml:false});ok(true)};
      const s=document.createElement("script");
      s.src="https://connect.facebook.net/en_US/sdk.js";s.async=true;s.crossOrigin="anonymous";
      s.onerror=()=>{fbLoad=null;ok(false)};
      document.head.appendChild(s);
    });
    return fbLoad;
  };
  const fbReady=()=>!!(window.FB&&FB.login);

  // Google's sign-in script (server mode only). Google draws its own button;
  // when the customer picks an account, gGot gets the sign-in token.
  let gLoad=null,gCb=null;
  let gHook=null,gOwn="";   // admin or driver login: gets the Google token instead of gGot (gOwn: whose)
  let gOn=false,gName="";   // came from "Continue with Google" and still needs the number
  const gPrep=()=>{
    if(!srvGoogle)return Promise.resolve(false);
    if(gLoad)return gLoad;
    gLoad=new Promise(ok=>{
      let over=false;
      const start=()=>{
        if(over)return;over=true;clearTimeout(slow);
        try{google.accounts.id.initialize({client_id:srvGoogle,callback:res=>gHook?gHook(res):gGot(res),ux_mode:"popup",auto_select:false,cancel_on_tap_outside:true});ok(true)}
        catch(e){console.error(e);gLoad=null;ok(false)}
      };
      const stop=()=>{if(over)return;over=true;clearTimeout(slow);gLoad=null;ok(false)};
      // blocked or very slow (ad blocker, weak signal): say so instead of an empty space
      const slow=setTimeout(stop,15000);
      if(window.google?.accounts?.id)return start();   // came late after an earlier try
      const s=document.createElement("script");
      s.src="https://accounts.google.com/gsi/client";s.async=true;
      s.onload=start;s.onerror=stop;
      document.head.appendChild(s);
    });
    return gLoad;
  };
  // answers like facebook(): {ok,in,name} / {ok,link,name} / {ok,needName,...} / {ok:false,err}
  const gAnswer=r=>{
    if(!r.ok)return r;
    if(r.link){gOn=true;gName=String(r.name||"");return{ok:true,link:true,name:gName}}
    gOn=false;gName="";setMe(r.user);
    return r.isNew||!srvMe?{ok:true,needName:true,key:r.user.key,phone:fmt(r.user.key)}:{ok:true,in:true,name:srvMe.name};
  };
  const gGot=async res=>{
    const cb=gCb||(()=>{});
    cb({busy:true});
    const r=await api(API+"/login/google",{credential:String(res&&res.credential||"")});
    cb(gAnswer(r));
  };

  // shared step 2 of the first Google ("g") or Facebook ("fb") login
  const linkPhone=async(kind,phone,name)=>{
    await ready;
    const fb=kind==="fb",who=fb?"Facebook":"Google";
    name=String(name||"").trim().replace(/\s+/g," ");
    if(name.length<2)return{ok:false,err:"Enter your name.",field:"name"};
    if(name.length>60)return{ok:false,err:"Please use a shorter name.",field:"name"};
    const k=key(phone);
    if(!k)return{ok:false,err:"Enter a valid phone number, like 077 123 4567.",field:"phone"};
    const off=()=>{if(fb){fbOn=false;fbName=""}else{gOn=false;gName=""}};
    if(!(fb?fbOn:gOn))return{ok:false,err:`Please tap Continue with ${who} again.`,restart:true};
    if(srv()){
      const r=await api(API+(fb?"/login/facebook/phone":"/login/google/phone"),{phone:k,name});
      if(!r.ok){if(r.restart)off();return r}
      off();setMe(r.user);
      return{ok:true,name:srvMe?srvMe.name:name};
    }
    if(users[k])return{ok:false,err:"This number already has an account. Please use another number.",field:"phone"};
    users[k]={name,phone:fmt(k)};saveUsers();wr(fb?"fbDemo":"gDemo",k);
    ses={key:k,at:Date.now(),exp:Date.now()+SESSION_LIFE};wr("auth",ses);off();
    return{ok:true,name};
  };

  const srv=()=>mode==="server";
  // The free WhatsApp login code we wait for: {code,number,exp,via,open}. All tabs share it,
  // because they share the login cookie too. via: "fb" / "g" links that login. open: the wait screen is on.
  const wlSet=w=>w?wr("wl",w):rm("wl");
  // 10 minutes more than its life: the message may already be there (the server decides)
  const wlGet=()=>{const w=rd("wl",null);return w&&w.code&&w.exp+600000>Date.now()?w:null};
  const pic=k=>rd("pic:"+k,"");

  return{
    CODE_LEN,key,fmt,intl,ready,
    isServer:srv,
    canSms:()=>!srv()||srvSms,
    canWa:()=>!srv()||srvWa&&!srvWaFree,   // we send the code
    canWaFree:()=>srv()&&srvWaFree,        // the customer sends the code (free)
    canFacebook:()=>!srv()||!!srvFb,
    canGoogle:()=>!srv()||!!srvGoogle,
    fbPrep,
    onChange(fn){subs.push(fn)},

    // who is logged in, or null. In server mode a new customer without a name
    // is not "in" yet: they still have to give the name (see needName).
    me(){
      if(srv()){if(!srvMe||!srvMe.name)return null;const p=pic(srvMe.key);return{...srvMe,...(p?{pic:p}:{})}}
      return ses?{key:ses.key,...users[ses.key]}:null;
    },
    isIn(){return!!this.me()},
    needName:()=>srv()&&srvMe&&!srvMe.name?srvMe.key:null,

    // step 1: send a code. via = "wa" (WhatsApp) or "sms"
    async send(phone,via="wa"){
      await ready;
      const k=key(phone);
      if(!k)return{ok:false,err:"Enter a valid WhatsApp number, like 077 123 4567."};
      if(wait&&wait.key===k&&Date.now()-wait.sent<RESEND_WAIT*1e3)
        return{ok:false,err:"Please wait a few seconds before asking again.",wait:this.left()};

      if(srv()){
        const r=await api(API+"/login/send",{phone:k,via});
        if(!r.ok){
          if(r.wait)wait={key:k,via,sent:Date.now()-(RESEND_WAIT-r.wait)*1e3,isNew:wait?.isNew};
          return r;
        }
        wait={key:k,via:r.via,sent:Date.now(),isNew:r.isNew};
        return{ok:true,phone:fmt(k),via:r.via,isNew:r.isNew,demoCode:r.devCode||""};
      }

      const log=sendLog(k);
      if(log.length>=MAX_SENDS){
        const mins=Math.ceil((SEND_WINDOW-(Date.now()-log[0]))/60e3);
        return{ok:false,err:`Too many codes for this number. Please try again in ${mins} min.`};
      }
      const all=rd("authSends",{});all[k]=[...log,Date.now()];wr("authSends",all);
      const code=makeCode();
      wait={key:k,via,code,exp:Date.now()+CODE_LIFE,sent:Date.now(),wrong:0,isNew:!users[k]};
      return{ok:true,phone:fmt(k),via,isNew:wait.isNew,demoCode:code};
    },

    // seconds left before "Resend code" works
    left:()=>wait?Math.max(0,Math.ceil((wait.sent+RESEND_WAIT*1e3-Date.now())/1e3)):0,
    pending:()=>wait?{phone:fmt(wait.key),via:wait.via,isNew:wait.isNew}:null,

    // step 2: check the code
    async check(code){
      await ready;
      code=String(code||"").replace(/\D/g,"");
      if(!wait)return{ok:false,err:"Please ask for a code first.",restart:true};
      if(code.length!==CODE_LEN)return{ok:false,err:`Enter all ${CODE_LEN} numbers of the code.`};

      if(srv()){
        const r=await api(API+"/login/check",{phone:wait.key,code,...(fbOn?{fb:true}:gOn?{g:true}:{})});
        if(!r.ok){if(r.restart)wait=null;return r}
        const k=wait.key,via=fbOn?"fb":"g";wait=null;fbOn=false;fbName="";gOn=false;gName="";setMe(r.user);
        const linked=r.linked===true?via:r.linked==="fb"||r.linked==="g"?r.linked:"";   // "fb", "g" or ""
        return r.isNew?{ok:true,isNew:true,key:k,phone:fmt(k)}:{ok:true,isNew:false,name:srvMe.name,linked};
      }

      if(Date.now()>wait.exp)return{ok:false,err:"This code has expired. Please ask for a new code.",expired:true};
      if(wait.wrong>=MAX_WRONG)return{ok:false,err:"Too many wrong codes. Please ask for a new code.",expired:true};
      if(code!==wait.code){
        wait.wrong++;const left=MAX_WRONG-wait.wrong;
        return left>0?{ok:false,err:`Wrong code. ${left} ${left===1?"try":"tries"} left.`}
          :{ok:false,err:"Too many wrong codes. Please ask for a new code.",expired:true};
      }
      const k=wait.key,isNew=!users[k];
      if(fbOn)wr("fbDemo",k);   // like the server: the code links Facebook / Google to this number
      else if(gOn)wr("gDemo",k);
      wait=null;fbOn=false;gOn=false;gName="";
      if(isNew)return{ok:true,isNew:true,key:k,phone:fmt(k)};   // ask the name next (finish)
      ses={key:k,at:Date.now(),exp:Date.now()+SESSION_LIFE};wr("auth",ses);
      return{ok:true,isNew:false,name:users[k].name};
    },

    // step 3 (new customers only): save the name and log in
    async finish(k,name){
      await ready;
      name=String(name||"").trim().replace(/\s+/g," ");
      if(!key(k))return{ok:false,err:"Something went wrong. Please start again.",restart:true};
      if(name.length<2)return{ok:false,err:"Enter your name."};
      if(name.length>60)return{ok:false,err:"Please use a shorter name."};
      if(srv()){
        const r=await api(API+"/profile",{name});
        if(!r.ok){if(r.restart){setMe(null);changed()}return r}
        setMe(r.user);
        return{ok:true,name:r.user.name};
      }
      users[key(k)]={name,phone:fmt(k)};saveUsers();
      ses={key:key(k),at:Date.now(),exp:Date.now()+SESSION_LIFE};wr("auth",ses);
      return{ok:true,name};
    },

    // "Continue with Facebook". Facebook does not give us the phone number,
    // so the first time the customer types the number (and name) once, like Google.
    // Answers:
    //   {ok, in:true, name}   linked before, logged in now
    //   {ok, link:true, name} first time: add the phone number once (facebookPhone)
    //   {ok:false, err} / {ok:false, cancel:true} (closed the Facebook window)
    // Call it straight from the tap (no await before it), see fbPrep.
    facebook(){
      if(!srv()){
        const k=rd("fbDemo","");
        if(k&&users[k]){
          fbOn=false;fbName="";ses={key:k,at:Date.now(),exp:Date.now()+SESSION_LIFE};wr("auth",ses);
          return Promise.resolve({ok:true,in:true,name:users[k].name});
        }
        fbOn=true;fbName="";return Promise.resolve({ok:true,link:true,name:""});
      }
      if(!srvFb)return Promise.resolve({ok:false,err:"Facebook login is not ready yet."});
      if(!fbReady()){fbPrep();return Promise.resolve({ok:false,err:"Facebook is still loading. Please try again in a moment."})}
      return new Promise(done=>{
        FB.login(res=>{
          const t=res&&res.status==="connected"&&res.authResponse&&res.authResponse.accessToken;
          if(!t){done({ok:false,cancel:true});return}
          api(API+"/login/facebook",{token:t}).then(r=>{
            if(!r.ok){done(r);return}
            if(r.link){fbOn=true;fbName=String(r.name||"");done({ok:true,link:true,name:fbName});return}
            fbOn=false;fbName="";setMe(r.user);
            done(r.isNew||!srvMe?{ok:true,needName:true,key:r.user.key,phone:fmt(r.user.key)}:{ok:true,in:true,name:srvMe.name});
          });
        },{scope:"public_profile"});
      });
    },
    fromFacebook:()=>fbOn,
    facebookName:()=>fbName,

    // "Continue with Google" (server mode): draws Google's button in el.
    // cb gets {busy:true} while the server checks, then the answer (see gAnswer).
    async googleButton(el,cb){
      gCb=cb;gHook=null;gOwn="";
      if(!srv()||!srvGoogle||!(await gPrep()))return false;
      if(!el.firstChild){
        // another login step may be on screen now: then el has no width, so measure the card
        const card=el.clientWidth?null:el.closest(".lgcard"),cs=card&&card.clientWidth?getComputedStyle(card):null;
        const inner=cs?card.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight):el.clientWidth;
        const w=Math.max(200,Math.min(400,Math.round(inner||320)));
        google.accounts.id.renderButton(el,{type:"standard",theme:"outline",size:"large",text:"continue_with",shape:"rectangular",logo_alignment:"center",width:w});
      }
      return true;
    },
    // shop admin or driver login (server mode): Google's "Sign in" button in el.
    // cb gets Google's sign-in token; live.js sends it to /api/admin/login,
    // driver-panel.js to /api/driver/login. who: "adm" or "drv" (see hookOf).
    async adminButton(el,cb,who="adm"){
      gHook=res=>cb(String(res&&res.credential||""));gOwn=who;
      if(!srv()||!srvGoogle||!(await gPrep()))return false;
      el.innerHTML="";
      const w=Math.max(200,Math.min(400,Math.round(el.clientWidth||320)));
      google.accounts.id.renderButton(el,{type:"standard",theme:"outline",size:"large",text:"signin_with",shape:"rectangular",logo_alignment:"center",width:w});
      return true;
    },
    // whose Google button gets the token now ("" = the customer login)
    hookOf:()=>gOwn,
    // the demo's own "Continue with Google" button (no Google, nothing is sent)
    googleDemo(){
      const k=rd("gDemo","");
      if(k&&users[k]){
        gOn=false;ses={key:k,at:Date.now(),exp:Date.now()+SESSION_LIFE};wr("auth",ses);
        return{ok:true,in:true,name:users[k].name};
      }
      gOn=true;gName="";return{ok:true,link:true,name:""};
    },
    // first Google / Facebook login: the phone number (typed, not checked) and the name.
    // The number must not have an account yet. Answers {ok,name} or {ok:false,err,field?,restart?}
    googlePhone:(phone,name)=>linkPhone("g",phone,name),
    facebookPhone:(phone,name)=>linkPhone("fb",phone,name),
    fromGoogle:()=>gOn,
    cancelGoogle(){gOn=false;gName=""},

    // ----- free WhatsApp login (server mode) -----
    // get a code (or use the one we still have). Answers {ok,code,number} or {ok:false,err}
    async waStart(){
      const via=fbOn?"fb":gOn?"g":"",old=wlGet();
      if(old&&old.exp-Date.now()>180000){wlSet({...old,via,open:true});return{ok:true,code:old.code,number:old.number}}
      const r=await api(API+"/login/wa/start",{});
      if(!r.ok)return r;
      wlSet({code:String(r.code),number:String(r.number).replace(/\D/g,""),exp:Date.now()+r.life*1000,via,open:true});
      return{ok:true,code:r.code,number:r.number};
    },
    // the code we wait for now, or null
    waPending(){const w=wlGet();return srv()&&srvWaFree&&w&&w.open?{code:w.code,number:w.number}:null},
    // has the message arrived? {ok,wait:true}, the same answer as check(), or {ok:false,err,restart?}
    async waCheck(){
      const w=wlGet(),via=w?w.via:fbOn?"fb":gOn?"g":"";
      const r=await api(API+"/login/wa/check",via?{[via]:true}:{});
      if(!r.ok){if(r.restart)wlSet(null);return r}
      if(r.wait)return r;
      wlSet(null);wait=null;fbOn=false;fbName="";gOn=false;gName="";setMe(r.user);
      const k=r.user.key,linked=r.linked===true?via:r.linked==="fb"||r.linked==="g"?r.linked:"";
      return r.isNew?{ok:true,isNew:true,key:k,phone:fmt(k)}:{ok:true,isNew:false,name:srvMe.name,linked};
    },
    // left the wait screen (the code can still be used if they come back to it)
    waStop(){const w=wlGet();if(w)wlSet({...w,open:false})},

    // change number / start again
    reset(){wait=null},
    cancelFacebook(){fbOn=false;fbName=""},

    // save profile changes (name, photo) for the logged-in customer.
    // The photo stays on this phone/PC only (server photos come later).
    save(p){
      if(srv()){
        if(!srvMe)return false;
        if("pic" in p){p.pic?wr("pic:"+srvMe.key,p.pic):rm("pic:"+srvMe.key)}
        const n=String(p.name||"").trim();
        if(n&&n!==srvMe.name){
          srvMe.name=n;wr("authMe",srvMe);
          return api(API+"/profile",{name:n}).then(r=>{if(r.ok)setMe(r.user);return r.ok});
        }
        return true;
      }
      if(!ses)return false;
      const u=users[ses.key];
      if(p.name)u.name=String(p.name).trim();
      if("pic" in p){if(p.pic)u.pic=p.pic;else delete u.pic}
      u.phone=fmt(ses.key);   // the number never changes here: it is the login
      saveUsers();return true;
    },

    // save the site language ("en" / "si") on the account (see js/lang.js)
    setLang(l){
      if(srv()){
        if(!srvMe)return;
        srvMe.lang=l;wr("authMe",srvMe);
        api(API+"/lang",{lang:l}).then(r=>{if(r.ok)setMe(r.user)});
        return;
      }
      if(ses&&users[ses.key]){users[ses.key].lang=l;saveUsers()}
    },

    // log out (server: clears the cookie)
    out(){
      wait=null;fbOn=false;fbName="";gOn=false;gName="";wlSet(null);
      if(window.google&&google.accounts&&google.accounts.id)try{google.accounts.id.disableAutoSelect()}catch(e){}
      if(srv()){setMe(null);return api(API+"/logout",{})}
      ses=null;rm("auth");return Promise.resolve({ok:true});
    },

    // "Delete my account" (My profile): the server removes the customer,
    // the Facebook and Google links and every login. Orders and addresses on this
    // phone are removed by account.js.
    async remove(){
      await ready;
      if(srv()){
        if(!srvMe)return{ok:false,err:"Please log in again."};
        const k=srvMe.key,r=await api(API+"/account/delete",{});
        if(!r.ok)return r;
        rm("pic:"+k);wait=null;fbOn=false;fbName="";gOn=false;gName="";setMe(null);
        return{ok:true,key:k};
      }
      if(!ses)return{ok:false,err:"Please log in again."};
      const k=ses.key;delete users[k];saveUsers();ses=null;rm("auth");wait=null;fbOn=false;gOn=false;
      if(rd("gDemo","")===k)rm("gDemo");
      if(rd("fbDemo","")===k)rm("fbDemo");
      return{ok:true,key:k};
    }
  };
})();
