/* js/map.js
   Delivery areas on a map (OpenStreetMap, drawn with Leaflet).
   Each area: a town's centre (lat, lng) and how far around it we deliver (km).
   The areas show as one light blue patch, with no lines around them.
   Home page: where we deliver. Checkout: the customer marks the house.
   Admin (js/admin-delivery.js): set each area's centre and size.
   If the map can't load, "Use my location" at checkout still works.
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

// ---------- home page: where we deliver ----------
let hmLayer=null;
const hmMap=lazyMap($("hmMap"),m=>{hmLayer=L.layerGroup().addTo(m);drawHomeMap()},m=>fitTo(m,onAreas()));
const drawHomeMap=()=>{
  const on=onAreas();
  $("hmList").innerHTML=on.map(a=>`<li><b>${esc(a.name)}</b><span>${a.fee?rs(a.fee)+" delivery":"Free delivery"}</span></li>`).join("");
  $("hmSec").hidden=!on.length;
  const m=hmMap();if(!m)return;
  hmLayer.clearLayers();on.forEach(a=>label(circ(a),a.name).addTo(hmLayer));
  fitTo(m,on);tidy(m);
};

// ---------- checkout: mark the house ----------
let coPin=null,coMk=null,coLayer=null;
const coMap=lazyMap($("coMap"),m=>{
  coLayer=L.layerGroup().addTo(m);
  m.on("click",e=>setPin(e.latlng));
  drawCoMap(true);
},()=>drawCoMap(true));
const pinMsg=(t,c)=>{const e=$("coPinMsg");e.textContent=t;e.className="pinmsg"+(c?" "+c:"")};
// is the pin OK for the chosen area?  "" = yes, otherwise the problem in words
const pinProblem=()=>{
  if(!coPin)return"Mark your house on the map.";
  const i=areaAt(coPin),c=areas[$("cArea").value];
  if(i<0)return"Sorry, we don't deliver here yet. We deliver only near "+onAreas().map(a=>a.name).join(", ")+".";
  if(c&&!inArea(coPin,c))return"Your pin is far from "+c.name+". Choose "+areas[i].name+" as your area, or move the pin.";
  return"";
};
const drawPin=()=>{
  const p=pinProblem();
  const box=$("coPinBox");box.classList.toggle("bad",!!p&&(!!coPin||box.classList.contains("bad")));  // red after a wrong pin, or after Place order
  if(!coPin){pinMsg(HAS_MAP?"Tap the map where your house is, or use your location.":"Tap Use my location to mark your house.");return}
  pinMsg(p||"✓ We deliver here ("+(areas[$("cArea").value]||areas[areaAt(coPin)]).name+" area).",p?"bad":"ok");
};
const drawCoMap=fit=>{
  const m=coMap();if(!m)return;
  coLayer.clearLayers();onAreas().forEach(a=>label(circ(a),a.name).addTo(coLayer));
  if(coPin){
    if(!coMk){coMk=L.marker(coPin,{draggable:true,keyboard:false,title:"Your house"}).addTo(m);coMk.on("dragend",()=>setPin(coMk.getLatLng()))}
    else coMk.setLatLng(coPin);
    if(fit)m.setView(coPin,Math.max(m.getZoom()||0,16));
  }else{
    if(coMk){coMk.remove();coMk=null}
    if(fit){const a=areas[$("cArea").value];a&&hasSpot(a)?fitTo(m,[a],16):fitTo(m,onAreas())}
  }
  tidy(m);
};
// set or clear the pin (from a tap, a drag, the phone's location or a saved address)
const setPin=(p,fit)=>{
  coPin=p?{lat:+(+p.lat).toFixed(6),lng:+(+p.lng).toFixed(6)}:null;
  const i=coPin?areaAt(coPin):-1;
  if(i>=0&&$("cArea").value!==String(i)){$("cArea").value=String(i);$("cArea").closest(".f").classList.remove("bad")}
  if(coPin)$("coPinBox").classList.remove("bad");
  drawCoMap(fit);drawPin();
  if(!$("vCo").hidden)drawCo();
};
$("coLoc").addEventListener("click",()=>{
  const b=$("coLoc");
  if(!navigator.geolocation){pinMsg("This browser can't share your location. Tap the map instead.","bad");return}
  b.disabled=true;b.textContent="Finding you…";
  navigator.geolocation.getCurrentPosition(pos=>{
    b.disabled=false;b.textContent="Use my location";
    setPin({lat:pos.coords.latitude,lng:pos.coords.longitude},true);
    if(pos.coords.accuracy>100&&areaAt(coPin)>=0)pinMsg($("coPinMsg").textContent+" Your location is not very exact, so move the pin to your house if needed.","ok");
  },err=>{
    b.disabled=false;b.textContent="Use my location";
    pinMsg(err.code===1?"Location is blocked. Allow it for this site, or tap the map instead.":"We couldn't find your location. Tap the map instead.","bad");
  },{enableHighAccuracy:true,timeout:15000,maximumAge:60000});
});
// a new area was chosen in the list: show it on the map if there is no pin yet
$("cArea").addEventListener("change",()=>{if(!coPin)drawCoMap(true);drawPin()});

// after the areas change (admin save, server load)
const drawAreaMaps=()=>{drawHomeMap();drawCoMap(false);drawPin()};
drawHomeMap();drawPin();
