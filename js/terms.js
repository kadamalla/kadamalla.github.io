// Terms page (terms.html): one language at a time, and the amounts the shop uses now.
(()=>{
  const all=s=>document.querySelectorAll(s);
  // ---------- language: starts with the one chosen in the shop. Without this file both show, one under the other ----------
  const show=l=>{
    for(const id of["en","si"])document.getElementById(id).hidden=id!==l;
    all("[data-l]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.l===l)));
    document.documentElement.lang=l;
  };
  let l="en";try{if(localStorage.getItem("lang")==="si")l="si"}catch(e){}
  show(l);
  document.getElementById("langs").hidden=false;
  all("[data-l]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.l)));

  // ---------- amounts, towns and the WhatsApp button, from the shop ----------
  const rs=n=>"Rs\u00a0"+Number(n).toLocaleString("en-US");
  const put=(k,v)=>all(`[data-v=${k}]`).forEach(e=>{e.textContent=v});
  const on=(k,yes)=>all(`[data-if=${k}]`).forEach(e=>{e.hidden=!yes});
  fetch("/api/shop").then(r=>r.ok?r.json():null).then(d=>{
    if(!d||!d.ok||!d.site)return;
    const min=+d.site.minOrder||0,free=+d.site.freeOver||0,ar=(d.areas||[]).filter(a=>a.on);
    on("min",min>0);if(min>0)put("min",rs(min));
    on("free",free>0);if(free>0)put("free",rs(free));
    if(ar.length){
      const f=ar.map(a=>+a.fee||0),a=Math.min(...f),b=Math.max(...f);
      put("areas",ar.map(x=>x.name).join(", "));
      put("fee",a===b?rs(a):rs(a)+" – "+rs(b));
    }
    // the same number rule as waNum in js/data.js
    let w=String(d.site.wa||"").replace(/\D/g,"");
    if(w.startsWith("94"))w=w.slice(2);else if(w.startsWith("0"))w=w.slice(1);
    if(/^7\d{8}$/.test(w))all("[data-wa]").forEach(e=>{e.href="https://wa.me/94"+w;e.hidden=false});
  }).catch(()=>{});
})();
