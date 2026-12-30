/* js/map.js
   Delivery areas: each area is a town's centre (lat, lng) and how far around it we deliver (km).
   Customers don't see a map: they choose their area, and can share their location (optional, helps the driver).
   Only the admin sees the map (js/admin-delivery.js, drawn with Leaflet and OpenStreetMap):
   the areas show as one light blue patch, with no lines around them.
   All js files share the same names, so keep the order in index.html. */

const HAS_MAP=!!window.L;
const kmBetween=(a,b)=>{
  const r=Math.PI/180,dLat=(b.lat-a.lat)*r,dLng=(b.lng-a.lng)*r;
  const h=Math.sin(dLat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dLng/2)**2;
  return 12742*Math.asin(Math.min(1,Math.sqrt(h)));
};
const hasSpot=a=>!!a&&Number.isFinite(a.lat)&&Number.isFinite(a.lng)&&Number.isFinite(+a.km);
const inArea=(p,a)=>!!(a&&a.on&&hasSpot(a)&&kmBetween(p,a)<=+a.km);
// the area (index) a point is in; the nearest town wins where areas overlap; -1 = we don't deliver there
const areaAt=p=>{let best=-1,bd=1e9;areas.forEach((a,i)=>{if(!inArea(p,a))return;const d=kmBetween(p,a);if(d<bd){bd=d;best=i}});return best};
const onAreas=()=>areas.filter(a=>a.on&&hasSpot(a));

// one map, made the first time its box shows on the screen (the map needs its size).
// show(m) runs each time the box shows again after being hidden, or gets much wider or narrower.
const lazyMap=(el,make,show)=>{
  if(!HAS_MAP||!el)return()=>null;
  let m=null,gone=false,w=0;
  new ResizeObserver(()=>{
    const nw=el.offsetWidth;
    if(!nw){gone=true;return}
    const big=Math.abs(nw-w)>w*.25;w=nw;
    if(m){m.invalidateSize();if((gone||big)&&show)show(m);gone=false;return}
    m=L.map(el,{scrollWheelZoom:false,zoomSnap:.5});
    // the areas are drawn solid inside see-through layers, so where they overlap they look like one patch
    [["zone",.32],["zoneOff",.14]].forEach(([n,o])=>{const p=m.createPane(n);p.style.opacity=o;p.style.zIndex=399});
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(m);
    m.on("zoomend",()=>tidy(m));
    make(m);tidy(m);
  }).observe(el);
  return()=>m;
};
// town names: when two would cover each other, hide the later one (zoom in to see it)
const tidy=m=>requestAnimationFrame(()=>{
  const seen=[];
  m.getPane("tooltipPane").querySelectorAll(".mlbl").forEach(t=>{
    t.style.visibility="";const r=t.getBoundingClientRect();
    if(seen.some(o=>r.left<o.right+2&&r.right>o.left-2&&r.top<o.bottom+2&&r.bottom>o.top-2))t.style.visibility="hidden";
    else seen.push(r);
  });
});
const BLUE="#38a3f1";
const circ=(a,o)=>L.circle([a.lat,a.lng],{radius:a.km*1000,pane:"zone",stroke:false,fillColor:BLUE,fillOpacity:1,interactive:false,...o});
const label=(c,t)=>c.bindTooltip(esc(t),{permanent:true,direction:"center",className:"mlbl"});
// zoom the map so all these circles show
const fitTo=(m,list,max)=>{
  if(!list.length)return;
  const b=L.latLngBounds([]);list.forEach(a=>b.extend(L.latLng(a.lat,a.lng).toBounds(a.km*2000)));
  m.fitBounds(b,{padding:[12,12],maxZoom:max||15});
};

// ---------- home page: where we deliver (town names only) ----------
const drawHomeMap=()=>{
  const on=areas.filter(a=>a.on);
  $("hmList").innerHTML=on.map(a=>`<li><b>${esc(a.name)}</b></li>`).join("");
  $("hmSec").hidden=!on.length;
};

// ---------- checkout: the customer's location (optional) ----------
let coPin=null;
const pinMsg=(t,c)=>{const e=$("coPinMsg");e.textContent=t;e.className="pinmsg"+(c?" "+c:"")};
// is the location OK for the chosen area?  "" = yes (or no location shared), otherwise the problem in words
const pinProblem=()=>{
  if(!coPin)return"";
  const i=areaAt(coPin),c=areas[$("cArea").value];
  if(i<0)return"This location is far from our delivery areas ("+onAreas().map(a=>a.name).join(", ")+"). If you are not at home now, tap Remove location.";
  if(c&&!inArea(coPin,c))return"Your location is far from "+c.name+". Choose "+areas[i].name+" as your area, or tap Remove location.";
  return"";
};
const drawPin=()=>{
  const p=pinProblem();
  $("coPinBox").classList.toggle("bad",!!p);
  $("coLocRm").hidden=!coPin;$("coLoc").textContent=coPin?"Update my location":"Add my location";
  if(!coPin){pinMsg("");return}
  pinMsg(p||"✓ Location saved. We deliver here.",p?"bad":"ok");
};
// set or clear the location (from the phone or a saved address)
const setPin=p=>{
  coPin=p&&Number.isFinite(+p.lat)&&Number.isFinite(+p.lng)?{lat:+(+p.lat).toFixed(6),lng:+(+p.lng).toFixed(6)}:null;
  const i=coPin?areaAt(coPin):-1;
  if(i>=0&&!inArea(coPin,areas[$("cArea").value])){$("cArea").value=String(i);$("cArea").closest(".f").classList.remove("bad")}
  drawPin();
  if(!$("vCo").hidden)drawCo();
};
// ask the phone where it is: ok({lat,lng}) or fail(why, in words)
const findMe=(ok,fail)=>{
  if(!navigator.geolocation){fail("This browser can't share your location. That's OK, you can still order.");return}
  navigator.geolocation.getCurrentPosition(pos=>ok({lat:pos.coords.latitude,lng:pos.coords.longitude}),
    err=>fail((err.code===1?"Location is blocked for this site.":"We couldn't find your location.")+" That's OK, you can still order."),
    {enableHighAccuracy:true,timeout:15000,maximumAge:60000});
};
$("coLoc").addEventListener("click",()=>{
  const b=$("coLoc");
  b.disabled=true;b.textContent="Finding you…";
  findMe(p=>{b.disabled=false;setPin(p)},why=>{b.disabled=false;drawPin();pinMsg(why,"bad")});
});
$("coLocRm").addEventListener("click",()=>{locNo=true;setPin(null);$("coLoc").focus()});

// ---------- popup at "Place order" when there is no location yet ----------
let locNo=false;   // true: the customer said Skip (or removed the location), so don't ask again for this order
let locTry=0;      // goes up with every try: a late answer from an older try is ignored
const locDlg=$("locDlg");
const locDraw=(busy,why)=>{$("locAdd").disabled=busy;$("locAddT").textContent=busy?"Finding you…":"Add my location";$("locMsg").textContent=why||"";$("locMsg").className="pinmsg"+(why?" bad":"")};
// true: the popup is open now, so the order waits for its answer
const askLoc=()=>{
  if(coPin||locNo||!navigator.geolocation||!hasSpot(areas[$("cArea").value]))return false;
  locTry++;locDraw(false);locDlg.showModal();$("locAdd").focus();return true;
};
const locGo=()=>{locDlg.close();$("placeBtn").click()};   // go on with the order
$("locAdd").addEventListener("click",()=>{
  const t=++locTry,late=()=>t!==locTry||!locDlg.open;   // late: the popup was closed (Skip, X) before the phone answered
  const no=why=>{if(!late()){locDraw(false,why);$("locNo").focus()}};
  locDraw(true);
  findMe(p=>{
    if(late())return;
    // not near the address: most likely not at home now, so this spot would send the driver to the wrong place
    const a=areas[$("cArea").value];
    if(areaAt(p)<0){no("This place is far from our delivery areas. If you are not at home now, tap Skip.");return}
    if(!inArea(p,a)){no("This place is not in "+a.name+", the area you chose. If you are not at home now, tap Skip.");return}
    setPin(p);locGo();
  },no);
});
$("locNo").addEventListener("click",()=>{locNo=true;locGo()});
locDlg.addEventListener("click",e=>{if(e.target===locDlg||e.target.closest("[data-close]"))locDlg.close()});
$("cArea").addEventListener("change",drawPin);

// after the areas change (admin save, server load)
const drawAreaMaps=()=>{drawHomeMap();drawPin()};
drawHomeMap();drawPin();
