/* js/auth.js  (login logic only, no page drawing)
   Customer login with a 6-digit code sent to the WhatsApp number.
   Load this file before account.js. Other files use it through "Auth".

   Two modes, chosen by itself when the page opens:
   - SERVER: the site runs on the Cloudflare Worker (folder server/, see SETUP.md).
     The server makes the code, sends it on WhatsApp, checks it and gives a
     login cookie (HttpOnly, the browser JS never sees it).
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
  let srvSms=false;
  const subs=[];
  const changed=()=>subs.forEach(f=>{try{f()}catch(e){console.error(e)}});
  const setMe=u=>{srvMe=u&&key(u.key)?{key:key(u.key),name:u.name||"",phone:fmt(u.key)}:null;srvMe?wr("authMe",srvMe):rm("authMe")};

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
    const before=JSON.stringify([mode,srvMe]);
    if(j&&j.ok){mode="server";srvSms=!!j.sms;setMe(j.user)}
    else if(res&&res.status===404){mode="demo";srvMe=null;rm("authMe")}   // no server here
    // no answer at all (offline): keep the last mode
    wr("authMode",mode);
    if(JSON.stringify([mode,srvMe])!==before)changed();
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
  let fbOn=false;  // came from "Continue with Facebook" (demo only)

  const srv=()=>mode==="server";
  const pic=k=>rd("pic:"+k,"");

  return{
    CODE_LEN,key,fmt,intl,ready,
    isServer:srv,
    canSms:()=>!srv()||srvSms,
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
        const r=await api(API+"/login/check",{phone:wait.key,code});
        if(!r.ok){if(r.restart)wait=null;return r}
        const k=wait.key;wait=null;setMe(r.user);
        return r.isNew?{ok:true,isNew:true,key:k,phone:fmt(k)}:{ok:true,isNew:false,name:srvMe.name};
      }

      if(Date.now()>wait.exp)return{ok:false,err:"This code has expired. Please ask for a new code.",expired:true};
      if(wait.wrong>=MAX_WRONG)return{ok:false,err:"Too many wrong codes. Please ask for a new code.",expired:true};
      if(code!==wait.code){
        wait.wrong++;const left=MAX_WRONG-wait.wrong;
        return left>0?{ok:false,err:`Wrong code. ${left} ${left===1?"try":"tries"} left.`}
          :{ok:false,err:"Too many wrong codes. Please ask for a new code.",expired:true};
      }
      const k=wait.key,isNew=!users[k];
      wait=null;fbOn=false;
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

    // Facebook (demo only). Facebook does not give us the phone number,
    // so we still check it with a code.
    facebook(){fbOn=true;return{ok:true}},
    fromFacebook:()=>!srv()&&fbOn,

    // change number / start again
    reset(){wait=null},
    cancelFacebook(){fbOn=false},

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

    // log out (server: clears the cookie)
    out(){
      wait=null;fbOn=false;
      if(srv()){setMe(null);return api(API+"/logout",{})}
      ses=null;rm("auth");return Promise.resolve({ok:true});
    }
  };
})();
