/* ===== festival look =====
   site.fest is "" (off), "xmas" (red night, Santa, falling snow, a flying sleigh) or "ny" (fireworks over a night city, slow gold sparkles).
   The admin picks it on the Home page tab. Only the shop pages wear it: never the admin, driver or seller panels. */
const FEST={
  xmas:{name:"Christmas",hi:"Merry Christmas!",art:"festX"},
  ny:{name:"New Year",hi:"Happy New Year!",art:"festN"}
};
const festNow=()=>{
  const c=document.body.classList;
  return FEST[site.fest]&&!c.contains("is-admin")&&!c.contains("is-driver")&&!c.contains("is-seller")?site.fest:"";
};
// from July on "Happy New Year" means the coming year
const festYear=()=>{const d=new Date();return d.getFullYear()+(d.getMonth()>5?1:0)};

const festAnim=(()=>{
  const calm=matchMedia("(prefers-reduced-motion:reduce)"),TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a);
  const dpr=()=>Math.min(window.devicePixelRatio||1,1.5);
  let kind="",quiet=false,raf=0,last=0;

  /* --- what falls over the page --- */
  let sky=null,sx=null,sw=0,sh=0,bits=[],spr=null;
  const sprite=(s,draw)=>{const c=document.createElement("canvas");c.width=c.height=s;const x=c.getContext("2d");x.translate(s/2,s/2);draw(x,s/2);return c};
  const sprites=()=>spr||(spr={
    // white with a soft blue edge, so the snow also shows on the light page
    flake:sprite(48,(x,r)=>{const g=x.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,"#fff");g.addColorStop(.52,"#fff");g.addColorStop(.72,"rgba(150,188,222,.85)");g.addColorStop(1,"rgba(150,188,222,0)");x.fillStyle=g;x.fillRect(-r,-r,r*2,r*2)}),
    // a small gold glint and a soft dot of gold dust, dark enough for the light page and bright enough for the dark one
    glint:sprite(64,(x,r)=>{const g=x.createRadialGradient(0,0,0,0,0,r*.5);g.addColorStop(0,"rgba(255,206,92,.7)");g.addColorStop(1,"rgba(255,190,70,0)");x.fillStyle=g;x.fillRect(-r,-r,r*2,r*2);x.fillStyle="#e2a42c";x.beginPath();x.moveTo(0,-r);for(let i=1;i<=4;i++){const a=i*TAU/4-TAU/4;x.quadraticCurveTo(Math.cos(a-TAU/8)*r*.12,Math.sin(a-TAU/8)*r*.12,Math.cos(a)*r,Math.sin(a)*r)}x.fill()}),
    dust:sprite(24,(x,r)=>{const g=x.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,"#e6ab34");g.addColorStop(.35,"rgba(230,171,52,.8)");g.addColorStop(1,"rgba(230,171,52,0)");x.fillStyle=g;x.fillRect(-r,-r,r*2,r*2)}),
    crystal:sprite(64,(x,r)=>{
      const arms=()=>{for(let i=0;i<6;i++){x.save();x.rotate(i*TAU/6);x.beginPath();x.moveTo(0,0);x.lineTo(0,-r+6);for(const d of [.45,.7]){const y=-(r-6)*d;x.moveTo(-6,y-6);x.lineTo(0,y);x.lineTo(6,y-6)}x.stroke();x.restore()}};
      x.lineCap=x.lineJoin="round";x.strokeStyle="rgba(120,168,210,.95)";x.lineWidth=6;arms();x.strokeStyle="#fff";x.lineWidth=2.6;arms()})
  });
  const make=(b,first)=>{
    b.x=rnd(-10,sw+10);b.y=first?rnd(-sh*.15,sh):rnd(-60,-12);b.ph=rnd(0,TAU);b.a=rnd(0,TAU);
    if(kind==="xmas"){
      b.cry=Math.random()<.16;b.r=b.cry?rnd(6,10):rnd(2.4,6);
      b.v=b.cry?rnd(24,38):16+b.r*8+rnd(0,12);b.sw=rnd(8,22);b.f=rnd(.4,1);b.va=rnd(-.6,.6);b.o=b.cry?.95:rnd(.75,1);
    }else{
      // mostly near the two sides, so the products stay clear
      const e=Math.pow(Math.random(),1.7)*sw*.5;b.x=Math.random()<.5?e:sw-e;
      b.star=Math.random()<.45;b.r=b.star?rnd(5,9):rnd(1.6,3);b.v=rnd(6,15);b.sw=rnd(4,12);b.f=rnd(.5,1);b.va=0;b.o=b.star?.9:.75;
    }
    return b;
  };
  const sizeSky=()=>{
    const w=sky.clientWidth,h=sky.clientHeight,k=dpr();if(!w||!h||(w===sw&&h===sh))return;
    const grow=!sw;sw=w;sh=h;sky.width=w*k;sky.height=h*k;sx.setTransform(k,0,0,k,0,0);
    const n=kind==="xmas"?(w<700?28:58):(w<700?12:24);
    if(grow||bits.length!==n)bits=Array.from({length:n},()=>make({},true));
    else bits.forEach(b=>{if(b.x>w)b.x=rnd(0,w)});
  };
  const drawSky=dt=>{
    sx.clearRect(0,0,sw,sh);const S=sprites(),hr=$("festFw").getBoundingClientRect();
    for(const b of bits){
      b.y+=b.v*dt;b.ph+=b.f*dt;b.a+=b.va*dt;if(b.y>sh+14)make(b);
      const x=b.x+Math.sin(b.ph)*b.sw;
      if(kind==="ny"){ // it shows, fades and shows again on its way down
        let q=Math.sin(b.ph*1.7);if(q<=0)continue;
        if(x>hr.left-9&&x<hr.right+9)q*=Math.min(1,Math.max(0,hr.top-b.y,b.y-hr.bottom)/18); // never over the big box and its text
        const r=b.r*(b.star?.5+.5*q:1);sx.globalAlpha=b.o*q;sx.drawImage(b.star?S.glint:S.dust,x-r,b.y-r,r*2,r*2);continue;
      }
      sx.globalAlpha=b.o;
      if(!b.cry)sx.drawImage(S.flake,x-b.r,b.y-b.r,b.r*2,b.r*2);
      else{
        sx.save();sx.translate(x,b.y);sx.rotate(b.a);
        sx.drawImage(S.crystal,-b.r,-b.r,b.r*2,b.r*2);
        sx.restore();
      }
    }
    sx.globalAlpha=1;
  };
  const skyOn=()=>{
    if(!sky){sky=document.createElement("canvas");sky.id="festSky";sky.setAttribute("aria-hidden","true");document.body.append(sky);sx=sky.getContext("2d")}
    sky.hidden=false;sizeSky();
  };
  const skyOff=()=>{if(sky){sky.hidden=true;sw=sh=0;bits=[]}};

  /* --- Christmas: now and then Santa's sleigh crosses the top of the page ---
     The browser moves it (a transform animation). Each frame only the gold sparkles behind it are drawn, on the snow canvas. */
  let fly=null,run=null,rest=3,dust=[],glint=0,star=null,clear=0;
  const land=()=>{if(run){run.a.cancel();run=null}dust=[];if(fly){fly.classList.remove("go","still");fly.removeAttribute("style")}};
  const takeOff=()=>{
    if(!fly.animate){rest=1e9;return}
    const vw=document.documentElement.clientWidth,W=Math.round(Math.min(360,Math.max(190,vw*.3))),H=W*128/452;
    const top=Math.max(0,document.querySelector("header.top").getBoundingClientRect().bottom),box=fw.parentNode.getBoundingClientRect(),h=$("heroH").getBoundingClientRect();
    // over the big box it stays above the heading, dips once past it, then gets smaller (far away) so it clears Santa's hat
    const home=box.height>0&&box.bottom>top+40,low=home&&h.top-top>H*.8,y0=low?Math.max(top+2,Math.min(top+7,h.top-H-2)):top+10,x1=low?h.right:0,g=$("festX").getBoundingClientRect(),k=low&&g.height?Math.min(1,Math.max(.6,(g.top+g.height*.04-top-3)/H)):1,ease=u=>(u=Math.min(1,u))*u*(3-2*u);
    const hi=$("festHi").getBoundingClientRect();clear=low?[x1,hi.top-4]:0;
    // it comes in small enough (far away) to clear the greeting under it, and is full size once past it
    const s0=low&&hi.height?Math.min(1,Math.max(.6,(hi.top-top-7)/H)):1,ys=hi.top-5-H*(1+s0)/2;
    const at=p=>{const x=-W-20+(vw+W+40)*p,u=Math.max(0,(x-x1+W*.2)/(vw-x1+W*.2));if(s0<1&&!u){const q=ease(Math.max(0,x-hi.right+W*.1)/(x1-W*.2-hi.right+W*.1));return[x,ys+(y0-ys)*q,s0+(1-s0)*q]}return[x,y0+(vw<700?3:20)*Math.sin(Math.min(.5,u)*TAU)**2+(top+1-H*(1-k)/2-y0)*ease(u/.4)-12*u**4,1-(1-k)*ease(u*3)]};
    const ms=5200+vw*3.4,tl=vw<700?5:2,fr=[]; // tl: a small tilt only, so the back never swings up behind the menu bar
    for(let i=0;i<=24;i++){const [x,y,z]=at(i/24),[c,d]=at(i/24+.01);fr.push({transform:`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${Math.max(-tl,Math.min(tl,Math.atan2(d-y,c-x)*50)).toFixed(2)}deg) scale(${z.toFixed(3)})`})}
    document.body.append(fly);fly.style.width=W+"px";fly.style.zIndex=home?0:15;fly.classList.add("go");
    run={a:fly.animate(fr,{duration:ms,fill:"both"}),at,ms,W,H,vw:innerWidth};
  };
  const drawFly=dt=>{
    if(!run){if((rest-=dt)<0)takeOff()}
    else{
      const p=(run.a.currentTime||0)/run.ms;
      if(p>=1){const d=dust;land();dust=d;rest=rnd(38,55)}
      else for(glint+=dt*(run.W<240?16:26);glint>1;glint--){const [x,y,z]=run.at(p);dust.push({x:x+(.5+z*rnd(-.54,-.34))*run.W,y:y+(.5+z*rnd(-.15,.3))*run.H,v:rnd(5,16),t:0,life:rnd(.9,1.9),r:rnd(2.5,6.5)*(run.W<240?.8:1)})}
    }
    if(!dust.length)return;
    star=star||sprite(40,(x,r)=>{const g=x.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,"rgba(255,214,102,.75)");g.addColorStop(.6,"rgba(255,180,60,.12)");g.addColorStop(1,"rgba(255,180,60,0)");x.fillStyle=g;x.fillRect(-r,-r,r*2,r*2);
      x.fillStyle="#ffc83d";x.strokeStyle="#fff6d6";x.lineWidth=1.5;x.beginPath();for(let i=0;i<8;i++){const q=i%2?r*.2:r*.86,a=i*TAU/8;x.lineTo(Math.cos(a)*q,Math.sin(a)*q)}x.closePath();x.fill();x.stroke()});
    dust=dust.filter(d=>(d.t+=dt)<d.life);
    for(const d of dust){const q=d.t/d.life,r=d.r*(1.5-q)*(.75+.25*Math.sin(d.t*14+d.r*9));d.y+=d.v*dt;if(clear&&d.x<clear[0]&&d.y>clear[1])continue;sx.globalAlpha=Math.min(1,(1-q)*1.8);sx.drawImage(star,d.x-r,d.y-r,r*2,r*2)}
    sx.globalAlpha=1;
  };

  /* --- New Year: the city and the fireworks over it --- */
  // lit windows: [x, top y, columns, rows, column step, row step, slant per row, share lit]
  const WIN=[[474,-56,5,9,5,6,0,.5],[560,-148,3,24,4.5,6,-.05,.62],[604,-88,5,14,5,6,0,.55],[650,-70,4,11,5.5,6,0,.5],[546,-122,2,19,5,6,-1.42,.6],
    [1052,-74,4,12,5,6,0,.5],[1089,-150,4,25,5,5.7,0,.62],[1127,-150,4,25,5,5.7,0,.62],[1163,-82,2,13,4.5,6,0,.5],[1171,-100,3,16,5,6,0,.55],[416,-20,3,3,5,5,0,.4],[458,-28,3,4,5.5,6,0,.4]];
  // the low roofs in front
  const WINF=[[488,-15,4,3,5.5,4.5,0,.7],[515,-25,3,5,4.7,4.5,0,.7],[676,-19,5,4,5.3,4.5,0,.7],[707,-28,3,6,5.3,4.5,0,.7],[732,-15,4,3,5.5,4.5,0,.7],[810,-23,4,5,5,4.5,0,.7],[836,-13,9,2,5,4.5,0,.6],[884,-17,4,3,4.7,4.5,0,.7],[905,-29,3,6,4.7,4.5,0,.7],[924,-21,4,4,4.7,4.5,0,.7],[970,-25,5,5,4.9,4.5,0,.7],[1003,-17,5,3,5,4.5,0,.7],[1100,-19,5,4,4.7,4.5,0,.7],[1128,-11,4,2,5,4.5,0,.7],[1172,-17,5,3,5,4.5,0,.7]];
  const windows=()=>{
    if($("fnW1").getAttribute("d"))return;
    let s=7;const r=()=>(s=s*16807%2147483647)/2147483647,d=["","","",""];
    const fill=(L,front)=>{for(const [x,y,c,n,dx,dy,sl,p] of L)for(let j=0;j<n;j++)for(let i=0;i<c;i++){const q=r();if(r()<p)d[front?3:q<.55?0:q<.82?1:2]+=`M${(x+i*dx+j*sl).toFixed(1)} ${(y+j*dy).toFixed(1)}h${front?2.6:2.4}v${front?2.2:3}h-${front?2.6:2.4}z`}};
    fill(WIN);fill(WINF,1);d.forEach((v,i)=>$("fnW"+(i+1)).setAttribute("d",v));
  };
  // [bright, main, second, second bright]
  const FWC=[["#ffedb8","#ffb938","#ff8a3c"],["#ffd0e4","#ff4d94","#ffc65a"],["#d6fff6","#2fdccb","#7fa8ff"],["#e9d8ff","#a56bff","#ff7ac6"],["#dbe6ff","#5f8bff","#ffd977"]];
  let fw=null,fx=null,veil=null,vw=0,fW=0,fH=0,hz=0,cx=0,sp=0,R=0,ex=0,shells=[],stars=[],next=0,turn=0,seen=true,io=null;
  const halo={};
  const glow=c=>halo[c]||(halo[c]=sprite(64,(x,r)=>{const g=x.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,c);g.addColorStop(.3,c+"88");g.addColorStop(1,c+"00");x.fillStyle=g;x.fillRect(-r,-r,r*2,r*2)}));
  // where the shells open, around the tower: [side -1..1, height 0..1, size, kind, colour]. kind 0 round, 1 gold willow, 2 round with a heart of another colour
  const SHOW=[[-.62,.36,1.1,1,0],[.6,.3,1.05,0,1],[-.95,.24,.75,2,2],[.84,.4,.85,0,3],[-.3,.2,.8,0,4],[.42,.22,1.1,1,0],[-.75,.3,1.05,0,3],[.8,.24,.85,2,1],[-.45,.38,.95,0,1],[.7,.34,1,0,2]];
  const shell=(k,age)=>{
    const [sx,sy,sz,kind,col]=SHOW[k%SHOW.length],wide=fW>599,n=Math.round((kind===1?64:84)*(wide?1:.7)),rays=[],X=Math.max(cx+sx*sp,ex+R*sz*.72); // clear of the words on the left
    for(let i=0;i<n;i++){
      const y=1-2*(i+.5)/n,q=Math.sqrt(1-y*y),a=i*2.39996+rnd(-.14,.14);const in2=kind===2&&i%3===0,g=in2||(kind!==2&&i%4===0)?1:0,v=rnd(.9,1.04)*(in2?.46:1);
      rays.push([Math.cos(a)*q*v,y*v,g,rnd(0,9)]);
    }
    return {x:X+rnd(-.05,.05)*sp,y:hz*sy+rnd(-.03,.03)*hz,r:R*sz,w:kind===1,c:FWC[col],rays,t:age,life:kind===1?3.4:2.3,x0:X-sx*sp*.25};
  };
  const RISE=.8;
  const drawShell=b=>{
    const t=b.t,[hi,c1,c2]=b.c;
    if(t<0){ // the rocket goes up
      const pos=u=>{const e=1-(1-u)*(1-u);return [b.x0+(b.x-b.x0)*e,hz-14+(b.y-hz+14)*e]},u=1+t/RISE;
      fx.strokeStyle="#ffd98a";for(let j=0;j<5;j++){const p=pos(Math.max(0,u-.05*(5-j))),q=pos(Math.max(0,u-.05*(4-j)));fx.globalAlpha=(j+1)/5*.9;fx.lineWidth=.8+j*.3;fx.beginPath();fx.moveTo(p[0],p[1]);fx.lineTo(q[0],q[1]);fx.stroke()}
      const h=pos(u);fx.globalAlpha=1;fx.drawImage(glow("#ffe9b0"),h[0]-7,h[1]-7,14,14);return;
    }
    const k=b.w?1.35:2.4,g=b.w?30:26,v=b.r*k,z0=b.life*.52,fd=t<z0?1:Math.pow(1-(t-z0)/(b.life-z0),1.3),J=fW>599?9:7,sf=fd*Math.min(1,.02+t*t*14);
    // light in the sky, then the first flash
    let q=b.r*1.8;fx.globalAlpha=.36*fd;fx.drawImage(glow(c1),b.x-q,b.y-q,q*2,q*2);
    if(t<.35){q=b.r*(.35+t*2);fx.globalAlpha=.8*(1-t/.35);fx.drawImage(glow(c1),b.x-q,b.y-q,q*2,q*2)}
    // every trail keeps a good part of the way it flew, so the ball stays whole while it falls
    const e1=(1-Math.exp(-k*t))/k,tail=b.w?.12+.3*t/b.life:.1+.62*Math.min(1,t/1.5),E=[];
    const s0=-Math.log(1-k*e1*tail)/k; // more points where the trail bends over
    for(let j=0;j<=J;j++){const s=s0+(t-s0)*Math.pow(j/J,1.4),e=(1-Math.exp(-k*s))/k;E.push([e*v,g*(s-e)/k*(b.w?2.3:2)])}
    const line=(gr,j0,j1,col,w,a)=>{fx.strokeStyle=col;fx.lineWidth=w;fx.globalAlpha=a;fx.beginPath();
      for(const p of b.rays){if(gr<2&&p[2]!==gr)continue;fx.moveTo(b.x+p[0]*E[j0][0],b.y+p[1]*E[j0][0]+E[j0][1]);for(let j=j0+1;j<=j1;j++)fx.lineTo(b.x+p[0]*E[j][0],b.y+p[1]*E[j][0]+E[j][1])}fx.stroke()};
    for(let j=0;j<J;j+=2)for(const gr of [0,1])line(gr,j,Math.min(J,j+2),gr?c2:c1,.9+j*.18,Math.pow((j+1.5)/J,b.w?1.1:1.5)*sf);
    line(2,J-4,J,hi,.8,sf*.35);line(2,J-2,J,hi,1.5,sf*(b.w?.6:.8));
    // glowing heads, blinking out at the end
    const s=glow(hi);for(const p of b.rays){const f=t>b.life*.5?.5+.5*Math.sin(t*22+p[3]*7):1,z=4.2*(b.w?.8:1)*Math.min(1,.4+t*3);if(f<.15)continue;fx.globalAlpha=sf*f;fx.drawImage(s,b.x+p[0]*E[J][0]-z,b.y+p[1]*E[J][0]+E[J][1]-z,z*2,z*2)}
    if(b.w&&t>.5)for(const p of b.rays){const u=(p[3]*3.7+t*1.3)%1,j=Math.min(J-1,u*J|0);if((p[3]*31+t*9|0)%3)continue;fx.globalAlpha=fd*.9;fx.fillStyle="#fff3cc";fx.fillRect(b.x+p[0]*E[j][0]-.8,b.y+p[1]*E[j][0]+E[j][1]-.8,1.6,1.6)}
  };
  const sizeFw=()=>{
    const w=fw.clientWidth,h=fw.clientHeight,k=dpr();if(!w||!h||(w===fW&&h===fH))return;
    fW=w;fH=h;fw.width=w*k;fw.height=h*k;fx.setTransform(k,0,0,k,0,0);fx.lineJoin="round";
    const cs=getComputedStyle(fw.parentNode),px=n=>parseFloat(cs.getPropertyValue(n));
    hz=h-px("--wt");cx=w-px("--ex");sp=w-cx-(w>599?20:14);R=Math.min(hz*.44,sp*.72);
    // ex is where the words end: no star stands behind them and the fireworks fade out before them (on the smallest phones the words take the whole width and a dark veil does it)
    const tx=fw.parentNode.querySelector(".htxt");ex=tx.offsetLeft+tx.offsetWidth;if(ex>w*.85)ex=0;
    stars=Array.from({length:w>599?90:50},()=>[rnd(w*.02,w),rnd(4,hz*.75),rnd(.5,1.3),rnd(0,TAU)]).filter(s=>s[0]>ex||s[1]<tx.offsetTop-6);
    vw=Math.max(56,Math.min(168,(w-ex)*.3));veil=fx.createLinearGradient(ex-12,0,ex+vw,0);veil.addColorStop(0,"#000");veil.addColorStop(1,"#0000");
  };
  const paintFw=t=>{
    fx.globalCompositeOperation="source-over";fx.globalAlpha=1;fx.clearRect(0,0,fW,fH);
    fx.globalCompositeOperation="lighter";
    fx.save();fx.beginPath();fx.rect(0,0,fW,hz);fx.clip();shells.forEach(drawShell);fx.restore();
    if(ex){fx.globalCompositeOperation="destination-out";fx.globalAlpha=1;fx.fillStyle=veil;fx.fillRect(0,0,ex+vw,hz);fx.globalCompositeOperation="lighter"}
    fx.fillStyle="#fff";for(const s of stars){fx.globalAlpha=(1-s[1]/hz)*(.55+.4*Math.sin(t*1.6+s[3]));fx.fillRect(s[0],s[1],s[2],s[2])}
    // the same light lies on the water
    fx.save();fx.beginPath();fx.rect(0,hz,fW,fH-hz);fx.clip();
    for(const b of shells)if(b.t>0){const fd=Math.max(0,1-b.t/b.life),w=b.r*.95,h=(fH-hz)*1.25;fx.globalAlpha=.75*fd;fx.drawImage(glow(b.c[1]),b.x-w,hz-h,w*2,h*2);fx.globalAlpha=.6*fd;fx.drawImage(glow(b.c[0]),b.x-w*.22,hz-h,w*.44,h*2)}
    fx.restore();
  };
  // a slow phone or PC paints the fireworks every second time, so the page itself stays smooth
  let clock=0,lag=0,odd=false,held=0;
  const drawFw=dt=>{
    sizeFw();if(!fW)return;if(lag>40&&(odd=!odd)){held=dt;return}dt+=held;held=0;clock+=dt;
    next-=dt;if(next<=0){shells.push(shell(turn++,-RISE));next=fW>599?rnd(.48,.75):rnd(1.15,1.5)}
    shells=shells.filter(b=>(b.t+=dt)<b.life);paintFw(clock);
  };
  // the first picture is never empty, and people who asked their phone for less movement keep it as a still
  const openFw=still=>{sizeFw();if(!fW)return;shells=[shell(0,still?1.7:1.3),shell(1,.8),shell(2,still?.8:.3)];if(still)shells.push(shell(3,.7));turn=still?0:3;next=.05;paintFw(0)};

  const tick=t=>{
    raf=requestAnimationFrame(tick);if(t-last<30||kind==="ny"&&document.hidden)return;
    if(kind==="ny"&&seen&&lag<41)lag=Math.max(0,lag+(t-last>42?1:-1));
    const dt=Math.min(.06,(t-last)/1000);last=t;
    if(sky&&!sky.hidden){drawSky(dt);if(kind==="xmas")drawFly(dt)}
    if(kind==="ny"&&seen)drawFw(dt);
  };
  const set=(k,q)=>{
    const changed=k!==kind;if(!changed&&q===quiet&&(raf||!k||q||calm.matches)){if(k==="ny"&&!q&&calm.matches&&fw.clientWidth!==fW)openFw(true);return}
    kind=k;quiet=q;cancelAnimationFrame(raf);raf=0;fly=$("festFly");land();
    if(changed){skyOff();shells=[];fW=0}
    fw=$("festFw");fx=fx||fw.getContext("2d");go();
    if(k==="ny")windows();
    if(!k||q){skyOff();return}
    if(calm.matches){skyOff();if(k==="ny")openFw(true);else{fw.parentNode.append(fly);fly.classList.add("still")}return}
    skyOn();if(k==="ny"&&!shells.length)openFw();
    if(!io&&"IntersectionObserver" in window){io=new IntersectionObserver(es=>{seen=es[es.length-1].isIntersecting;go()});io.observe(fw)}
    last=performance.now();raf=requestAnimationFrame(tick);go();
  };
  // the water and the glints on the year (CSS) move only while the fireworks do
  const go=()=>$("festN").classList.toggle("go",kind==="ny"&&!quiet&&!calm.matches&&seen&&!document.hidden);
  document.addEventListener("visibilitychange",go);
  addEventListener("resize",()=>{if(run&&innerWidth!==run.vw){land();rest=2}if(sky&&!sky.hidden)sizeSky();if(kind==="ny"&&!quiet&&calm.matches)openFw(true)});
  // a hidden tab ends the flight; the next one waits a little
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&fly&&!calm.matches){if(run)rest=9;land()}});
  calm.addEventListener("change",()=>{const k=kind,q=quiet;kind="?";set(k,q)});
  return set;
})();

const drawFest=()=>{
  const f=festNow(),b=document.body;
  if(f)b.dataset.fest=f;else delete b.dataset.fest;
  $("festHi").hidden=!f;if(f&&$("festHi").dataset.f!==f){$("festHi").dataset.f=f;$("festHi").textContent=FEST[f].hi}
  $("festYr").textContent=festYear();
  // the shop's own photo stays when there is one; only the drawing changes. The New Year city is the back of the whole box, so it stays behind the photo
  const its=drawHeroIt(f),art=its||site.heroImg&&f!=="ny"?"":f?FEST[f].art:"heroSvg";
  for(const id of ["heroSvg","festX","festN"])$(id).style.display=id===art?"":"none";
  // nothing falls while people pack, pay or log in
  festAnim(f,b.classList.contains("on-pack")||b.classList.contains("on-co"));
};
