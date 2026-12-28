/* js/admin-prices.js
   Admin > Edit prices: every product in one table, like a sheet.
   Prices are typed first and saved together. Nothing is saved before "Save changes".
   All js files share the same names, so keep the order in index.html. */

const PTF=["cost","old","price"],PTL={cost:"Buying price",old:"Shop price",price:"Our price"},PTS={cost:"Buying",old:"Shop",price:"Ours"},PTKEY="ptDraft";
const ptD=new Map();    // typed and not saved: id -> {t: texts by box, a: "use the auto price", b: the saved values, mv: boxes that were saved on another device meanwhile}
const ptCh=new Set();   // the items a save would change
const ptR=new Map();    // the parts of each row on the page
let ptP=new Map(),ptRows=[],ptIx=new Map(),ptKey="";     // products by id, the list in order, place in the list
let ptOn=false,ptOk=false,ptErr=false,ptTok=0;           // page open, the newest prices are in, they could not be loaded
let ptWho=null,ptBusy=null,ptOnly=null,ptAny="",ptAnyAt=0,ptAskU=false,ptBM=null;
let ptAt=null,ptLast=0,ptTabF="",ptPick=null,ptWhole=false,ptDown=null,ptBld=false,ptQWas="";

// ---------- numbers ----------
const ptF=n=>n?n.toLocaleString("en-LK"):"";
// what was typed -> whole rupees, 0 when empty, NaN when it is not a price
const ptRead=s=>{
  s=String(s).trim();if(!s)return 0;
  const m=/^(?:rs\.?)?\s*(\d+|\d{1,3}(?:[,\s]\d{3})+)(?:\.00)?\s*(?:\/\s?[=-])?$/i.exec(s);
  return m?+m[1].replace(/[,\s]/g,""):NaN;
};
const ptBad=(f,t)=>{const v=ptRead(t);return isNaN(v)||(f==="price"&&!v&&t.trim())?"Whole rupees only, for example 1,250.":v>1e6?"The most is 1,000,000.":""};
const ptShr=()=>LIVE?shr:{on:false,off:0};
const ptNow=p=>({cost:+pcost[p.id]||0,old:+p.old0||0,price:+p.price||0,auto:!LIVE||!pman.has(p.id)});
// our price worked out by the shop, 0 when that is not possible
const ptAuto=(q,sh)=>sh.on&&q.cost>0&&q.old>q.cost?Math.max(1,q.old-Math.round((q.old-q.cost)*sh.off/100)):0;
// what one item will be after the save: now = saved, s = what is sent. The server uses the same rule (server/src/shop.js).
const ptWork=(now,s,sh)=>{
  const q={cost:now.cost,old:now.old,price:now.price,auto:now.auto};
  if(s.cost!==undefined)q.cost=s.cost;if(s.old!==undefined)q.old=s.old;
  const a=ptAuto(q,sh);
  if(s.auto){if(!a)return null;q.auto=true;q.price=a}
  else if(s.price!==undefined){q.price=s.price;if(a)q.auto=s.price===a}
  else if(a&&q.auto)q.price=a;
  return q;
};
// what is sent for one item: only the boxes that were changed
const ptSent=e=>{
  const s={};
  for(const f of["cost","old"])if(f in e.t&&!ptBad(f,e.t[f]))s[f]=ptRead(e.t[f]);
  const t=e.t.price,none=t!==undefined&&!t.trim();
  if(t!==undefined&&!none){if(!ptBad("price",t))s.price=ptRead(t)}
  else if((e.a||none)&&ptAuto({...e.b,...s},ptShr()))s.auto=true;
  return s;
};
const ptFin=(id,e)=>e?ptWork(e.b,ptSent(e),ptShr()):ptNow(ptP.get(id));
const ptWrong=e=>PTF.find(f=>f in e.t&&ptBad(f,e.t[f]));
const ptN=()=>ptOk?ptCh.size:ptD.size;

// ---------- the message of one item (the most serious one) ----------
// k: err = stops the save, chk = needs a second press, note = only informs
const ptMsgOf=id=>{
  const e=ptD.get(id),p=ptP.get(id);if(!e||!p)return null;
  const w=ptWrong(e);if(w)return{k:"err",f:w,t:ptBad(w,e.t[w])};
  const q=ptFin(id,e),b=e.b,sh=ptShr(),c=(f,t)=>({k:"chk",f,t}),s=n=>ptF(n)||"empty";
  if(!ptCh.has(id))return null;
  if(e.mv.length)return c(e.mv[0],"Now "+s(b[e.mv[0]])+" on another device.");
  if(q.cost&&q.old&&q.cost>q.old)return c("old","Buying is more than Shop price. Change the Shop price.");
  if(q.cost>q.price)return c("price","You lose "+rs(q.cost-q.price)+" on each one.");
  for(const f of PTF){const d=Math.abs(q[f]-b[f]);if(b[f]&&d>=20&&d>b[f]*.4)return c(f,"Was "+s(b[f])+", now "+s(q[f])+". Correct?")}
  if((q.cost!==b.cost&&!b.cost||q.old!==b.old&&!b.old)&&q.cost&&q.old>3*q.cost)return c("old","Buying "+s(q.cost)+", Shop price "+s(q.old)+". Correct?");
  if(q.old&&q.old<=q.price&&!(p.shown>q.price)&&(!q.auto||!ptAuto(q,sh)))return c("old","No crossed price will show.");
  if(q.old!==b.old&&p.shown>0)return{k:"note",f:"old",t:"Customers still see the crossed price you typed."};
  return null;
};
// "Use auto price" on a special offer when its buying or shop price was changed
const ptUse=id=>{
  const e=ptD.get(id);if(!e||!LIVE||ptWrong(e))return 0;
  const q=ptFin(id,e);return q.auto||(q.cost===e.b.cost&&q.old===e.b.old)?0:ptAuto(q,ptShr());
};

// ---------- the list, in the same order as the printed one ----------
const ptGram=s=>{const m=/^\s*([\d.]+)\s*(kg|g|l|ml)?/.exec(String(s).toLowerCase());return m?(+m[1]||0)*(m[2]==="kg"||m[2]==="l"?1000:1):0};
// small letters, "50 g" = "50g", signs = a space
const ptTxt=s=>String(s).toLowerCase().replace(/['’]/g,"").replace(/[^\p{L}\p{M}\p{N}.%]+/gu," ").replace(/(\d)\s+(kg|g|ml|l)\b/g,"$1$2").trim();
const ptList=()=>{
  const co=Object.keys(CATS),same={},tw=p=>p.name.toLowerCase()+"|"+String(p.size).toLowerCase().replace(/\s/g,"");
  P.forEach(p=>same[tw(p)]=(same[tw(p)]||0)+1);
  const l=P.filter(p=>CATS[p.cat]).map(p=>{
    const name=fullN(p)+(same[tw(p)]>1?p.loose?" (Loose)":" (Packet)":""),k=CATS[p.cat][2].indexOf(p.type);
    return{id:p.id,cat:p.cat,name,size:String(p.size),off:false,o:[co.indexOf(p.cat),k<0?99:k,(p.brand||"").toLowerCase(),name.toLowerCase(),ptGram(p.size),p.id],
      hay:" no "+ptTxt([fullN(p),p.brand,p.type,p.size,CATS[p.cat][0],p.loose?"loose":"packet"].join(" , "))+" "};
  });
  l.sort((a,b)=>{for(let i=0;i<6;i++)if(a.o[i]!==b.o[i])return a.o[i]<b.o[i]?-1:1;return 0});
  return l;
};
const ptCell=(r,f)=>`<div class="ptc" role="cell"><span class="ptl" aria-hidden="true">${PTS[f]}</span><input class="pti" data-ptf="${f}" type="text" inputmode="numeric" autocomplete="off" enterkeyhint="next" maxlength="20" aria-label="${PTL[f]}, ${esc(r.name+" "+r.size)}" aria-describedby="ptk${r.id}"><span class="ptx">${f==="price"?'<small class="ptof" hidden>Offer</small>':""}<button class="ptw" type="button" tabindex="-1" hidden></button></span></div>`;
const ptRowH=(r,n)=>`<div class="ptr" role="row" data-ptid="${r.id}"><div class="ptn"><div class="ptno" role="cell">${n}</div><div class="ptnm" role="cell">${esc(r.name)}</div><div class="ptsz" role="cell">${esc(r.size)}</div></div>${PTF.map(f=>ptCell(r,f)).join("")}<div class="ptk" role="cell" id="ptk${r.id}"><span class="ptm"></span><button class="lnk pta" type="button" tabindex="-1" hidden></button></div></div>`;
// the rows are made once; after that only their numbers change
const ptBuild=(rows,key)=>{
  const at=ptAt&&{id:ptAt.id,f:ptAt.f},body=$("ptBody"),n={},was=$("ptCat").value;
  rows.forEach(r=>n[r.cat]=(n[r.cat]||0)+1);
  let c="";const h=[];
  rows.forEach((r,i)=>{if(r.cat!==c){c=r.cat;h.push(`<div class="ptg" role="row" data-ptg="${esc(c)}"><b role="cell">${esc(CATS[c][0])}</b><span role="cell"></span></div>`)}h.push(ptRowH(r,i+1))});
  ptBld=true;body.innerHTML=h.join("");ptBld=false;ptAt=null;
  ptRows=rows;ptKey=key;ptR.clear();ptIx=new Map(rows.map((r,i)=>[r.id,i]));
  body.querySelectorAll(".ptr").forEach(el=>{
    const o={el,k:el.lastChild,m:el.lastChild.firstChild,a:el.lastChild.lastChild};
    PTF.forEach((f,i)=>{const d=el.children[i+1];o[f]={c:d,i:d.children[1],w:d.children[2].lastChild,o:d.children[2].querySelector(".ptof")}});
    ptR.set(+el.dataset.ptid,o)});
  $("ptCat").innerHTML='<option value="">All categories</option>'+catList().filter(k=>n[k.k]).map(k=>`<option value="${esc(k.k)}">${esc(k.n)} (${n[k.k]})</option>`).join("");
  $("ptCat").value=n[was]?was:"";
  ptShow();
  if(at&&ptR.has(at.id)){ptAll();const i=ptR.get(at.id)[at.f].i;i.focus({preventScroll:true})}
};
const ptEmpty=()=>{ptBld=true;$("ptBody").innerHTML="";ptBld=false;ptR.clear();ptRows=[];ptIx.clear();ptKey="";ptAt=null;ptOnly=null};

// ---------- search and category: rows are only hidden ----------
const ptShow=()=>{
  const no=/^no\.?\s*(\d+)$/i.exec($("ptQ").value.trim()),ws=no?[]:ptTxt($("ptQ").value).split(" ").filter(Boolean),cat=$("ptCat").value,g={};let n=0;
  ptRows.forEach((r,i)=>{
    r.off=!!(cat&&r.cat!==cat)||!!(ptOnly&&!ptOnly.has(r.id))||!!(no&&+no[1]!==i+1)||!ws.every(w=>/^\d/.test(w)?r.hay.includes(" "+w)||w===String(i+1):r.hay.includes(w));
    const x=g[r.cat]||(g[r.cat]=[0,0]);x[1]++;if(!r.off){n++;x[0]++}
    const el=ptR.get(r.id).el;if(el.hidden!==r.off)el.hidden=r.off});
  $("ptBody").querySelectorAll(".ptg").forEach(el=>{const x=g[el.dataset.ptg];el.hidden=!x[0];el.lastChild.textContent=x[0]===x[1]?x[1]:x[0]+" of "+x[1]});
  const all=ptRows.length,it=all===1?" item":" items";
  $("ptCount").textContent=n===all?all+it:n+" of "+all+it;$("ptNone").hidden=n>0||!all;
};
// back to the row that was edited last
const ptHome=()=>{const r=ptR.get(ptLast);if(r&&!r.el.hidden)r.el.scrollIntoView({block:"center",behavior:"instant"})};
const ptUnder=()=>$("ptTop").getBoundingClientRect().bottom+$("ptHead").offsetHeight;
// scroll only as much as needed: a row must not be under the heading or the save bar
const ptSee=el=>{
  const r=el.getBoundingClientRect(),top=ptUnder()+4,vh=window.visualViewport?visualViewport.height:innerHeight,bar=$("ptBar");
  const bot=(bar.hidden?vh-76:Math.min(vh,bar.getBoundingClientRect().top))-6;
  const d=r.top<top?r.top-top:r.bottom>bot?Math.min(r.bottom-bot,r.top-top):0;
  if(d)scrollBy({top:d,behavior:"instant"});
};
// something above changes its height: the box in use stays where it is on the screen
const ptKeep=(fn,el)=>{
  const a=document.activeElement;el=el||(a&&$("vAdmE").contains(a)?a:ptDown);
  const y=el&&el.isConnected?el.getBoundingClientRect().top:null;fn();
  if(y!==null&&el.isConnected){const d=el.getBoundingClientRect().top-y;if(Math.abs(d)>=1)scrollBy({top:d,behavior:"instant"})}
};

// ---------- drawing one row ----------
const ptSet=(el,c,on)=>{if(el.classList.contains(c)!==!!on)el.classList.toggle(c,!!on)};
const ptPaint=(id,force)=>{
  const p=ptP.get(id),r=ptR.get(id),e=ptD.get(id);if(!p)return;
  const b=e?e.b:ptNow(p),q=ptFin(id,e),bad=e&&ptWrong(e);
  if(bad||PTF.some(f=>q[f]!==b[f])||q.auto!==b.auto)ptCh.add(id);else ptCh.delete(id);
  if(!r)return;
  for(const f of PTF){
    const c=r[f],ty=!!e&&f in e.t,x=ty&&ptBad(f,e.t[f]),v=ty?e.t[f]:ptF(q[f]),mv=x||q[f]!==b[f];
    if(c.i.value!==v&&(force||c.i!==document.activeElement))c.i.value=v;
    const of=f==="price"&&q.auto!==b.auto,w=mv?"was "+(ptF(b[f])||"empty"):of&&!b.auto?"was Offer":"";
    ptSet(c.c,"chg",mv||of);
    if(c.w.textContent!==w){c.w.textContent=w;c.w.hidden=!w;if(w)c.w.setAttribute("aria-label",`${PTL[f]} ${w}, put it back`)}
    if(!x&&c.c.classList.contains("bad")){c.c.classList.remove("bad");c.i.removeAttribute("aria-invalid")}
    if(c.o)c.o.hidden=q.auto||!ptShr().on;
  }
  // while typing a message never comes or goes away, its room stays
  if(r.k.classList.contains("on")){
    const m=ptMsgOf(id),a=ptUse(id);
    ptSet(r.m,"gone",!m||m.t!==r.m.textContent);ptSet(r.a,"gone",!a);if(a)r.a.textContent=`Use auto price (${rs(a)})`;
  }
};
const ptAll=()=>{ptCh.clear();ptRows.forEach(r=>ptPaint(r.id))};
// the message of a row. row = the person has left the row (before that only a wrong price is shown)
const ptTell=(id,row)=>{
  const r=ptR.get(id);if(!r)return;
  let m=ptMsgOf(id);const a=ptUse(id);
  if(m&&!row&&m.k!=="err"&&m.t!==r.m.textContent)m=null;
  r.m.textContent=m?m.t:"";r.m.className="ptm";
  r.a.hidden=!a;r.a.className="lnk pta";r.a.textContent=a?`Use auto price (${rs(a)})`:"";
  r.k.className="ptk"+(m||a?" on":"")+(m?" pt"+m.k:"");
};

// ---------- typing ----------
const ptE=id=>{let e=ptD.get(id);if(!e)ptD.set(id,e={t:{},a:false,b:ptNow(ptP.get(id)),mv:[],n:ptP.get(id).name});return e};
// a box with the saved value again is a normal box again
const ptTidy=id=>{
  const e=ptD.get(id);if(!e||ptBusy)return;   // while saving, the saved values are about to change
  const eq=f=>f in e.t&&!ptBad(f,e.t[f])&&ptRead(e.t[f])===e.b[f],del=f=>{delete e.t[f];e.mv=e.mv.filter(x=>x!==f)};
  for(const f of["cost","old"])if(eq(f))del(f);
  if(eq("price")&&!("cost" in e.t)&&!("old" in e.t))del("price");
  if(e.a&&e.b.auto){const s=ptSent(e),x=ptWork(e.b,s,ptShr());delete s.auto;if(x.price===ptWork(e.b,s,ptShr()).price)e.a=false}
  if(!Object.keys(e.t).length&&!(e.a&&ptAuto(e.b,ptShr()))){ptD.delete(id);ptCh.delete(id)}
};
const ptDid=(id,force)=>{ptTidy(id);ptAny="";ptAskU=false;ptBM=null;ptPaint(id,force);ptBar();ptStore()};
const ptType=(id,f,v)=>{const e=ptE(id);e.t[f]=v;if(f==="price")e.a=false;e.mv=e.mv.filter(x=>x!==f);ptDid(id)};
// Esc: what was typed in this box goes away
const ptDrop=(id,f)=>{
  const e=ptD.get(id);
  if(e){if(ptBusy)e.t[f]=ptF(e.b[f]);else delete e.t[f];if(f==="price")e.a=false;e.mv=e.mv.filter(x=>x!==f)}
  ptDid(id,true);
};
// the "was 1,200" button: the saved value is back in the box, also when our price moved by itself
const ptWas=(id,f)=>{
  ptDrop(id,f);
  const e=ptD.get(id);if(f==="price"&&e&&ptFin(id,e).price!==e.b.price){e.t.price=ptF(e.b.price);ptDid(id,true)}
};
// the person leaves a box: 1250 becomes 1,250 and a wrong price gets red
const ptLeft=(id,f)=>{
  const e=ptD.get(id),r=ptR.get(id);if(!r)return;
  if(e&&f in e.t){
    if(f==="price"&&!e.t.price.trim()){delete e.t.price;e.a=!!ptAuto({...e.b,...ptSent(e)},ptShr())}   // emptied: the worked-out price, or the saved one
    else if(!ptBad(f,e.t[f]))e.t[f]=ptF(ptRead(e.t[f]));
    ptTidy(id);
  }
  ptPaint(id,true);
  const x=ptD.get(id),bad=x&&f in x.t&&ptBad(f,x.t[f]);
  ptSet(r[f].c,"bad",bad);if(bad)r[f].i.setAttribute("aria-invalid","true");
};

// ---------- moving around ----------
// phone: the "Next" key goes through the boxes of one item
const ptPhone=()=>matchMedia("(pointer:coarse)").matches||$("ptFs").clientWidth<560;
const ptBeside=(id,d)=>{let n=ptIx.get(id)+d;while(ptRows[n]&&ptRows[n].off)n+=d;return ptRows[n]?ptRows[n].id:0};
const ptTo=(id,f)=>{const r=ptR.get(id);if(!r)return;r[f].i.focus({preventScroll:true});ptSee(r.el)};
const ptFirst=()=>{const r=ptRows.find(r=>!r.off);if(r&&ptOk)ptTo(r.id,"cost")};
const ptQ=()=>{$("ptQ").focus({preventScroll:true});$("ptQ").select()};
// go to an item, also when the search or the category hides it
const ptGo=(id,f,look)=>{
  const r=ptR.get(id);if(!r)return;
  if(r.el.hidden){$("ptQ").value=ptQWas="";$("ptCat").value="";if(ptOnly&&!ptOnly.has(id))ptOnly=null;ptShow();ptBar()}
  if(!look)r[f].i.focus({preventScroll:true});
  const y=r.el.getBoundingClientRect();if(y.top<ptUnder()||y.bottom>innerHeight-120)r.el.scrollIntoView({block:"center",behavior:"instant"});
};
const ptOf=el=>{const i=el.closest&&el.closest(".pti"),r=i&&i.closest(".ptr");return r?{id:+r.dataset.ptid,f:i.dataset.ptf,i}:null};
$("ptBody").addEventListener("focusin",e=>{
  const o=ptOf(e.target);if(!o||(ptAt&&ptAt.i===o.i))return;   // same box: the window came back, the typing goes on
  ptAt=o;ptLast=o.id;ptWhole=ptPick!==o.i;o.i.select();if(ptWhole)ptSee(ptR.get(o.id).el);
});
$("ptBody").addEventListener("focusout",e=>{
  if(ptBld||!ptAt||e.target!==ptAt.i||document.activeElement===ptAt.i)return;
  const{id,f}=ptAt,to=e.relatedTarget,el=ptR.get(id).el;ptAt=null;if(to&&to.closest("[data-ptlist]"))return;
  ptKeep(()=>{ptLeft(id,f);ptTell(id,!to||!el.contains(to))},to&&$("vAdmE").contains(to)?to:null);ptBar();
});
$("ptBody").addEventListener("input",e=>{const o=ptOf(e.target);if(o)ptType(o.id,o.f,o.i.value)});
// a click into a box selects the whole number, the next click sets the cursor. A box the keys went to counts as not clicked yet
$("vAdmE").addEventListener("pointerdown",e=>{
  ptDown=e.target;const o=ptOf(e.target);ptTabF="";
  ptPick=o&&(document.activeElement!==o.i||(ptWhole&&o.i.selectionStart===0&&o.i.selectionEnd===o.i.value.length))?o.i:null;ptWhole=false});
$("ptBody").addEventListener("click",e=>{
  const o=ptOf(e.target);if(o){if(ptPick===o.i){o.i.select();setTimeout(()=>{if(document.activeElement===o.i)o.i.select()},0)}ptPick=null;return}   // the browser drops the selection right after a click into it
  const r=e.target.closest(".ptr"),id=r&&+r.dataset.ptid;if(!id)return;
  const w=e.target.closest(".ptw"),a=e.target.closest(".pta");
  if(w)ptWas(id,w.closest(".ptc").querySelector(".pti").dataset.ptf);
  else if(a){const x=ptE(id);delete x.t.price;x.a=true;x.mv=x.mv.filter(f=>f!=="price");ptDid(id,true)}
  else if(e.target.closest("[data-ptlist]")){location.hash="admin/products";setTimeout(()=>{if($("baBox").hidden)$("baOpen").click();$("baBox").scrollIntoView({block:"center",behavior:"instant"});$("baTxt").focus()},60);return}
  else return;
  if(ptAt)ptAt.i.select();if(!ptAt||ptAt.id!==id)ptKeep(()=>ptTell(id,true));
});
// the small buttons do not take the cursor out of the box
$("ptBody").addEventListener("mousedown",e=>{if(e.target.closest(".ptw,.pta,[data-ptlist]"))e.preventDefault()});
// several cells at once would put later prices on the wrong items
$("ptBody").addEventListener("paste",e=>{
  const o=ptOf(e.target),t=(e.clipboardData?e.clipboardData.getData("text"):"").trim();
  if(!o||!/[\t\r\n]/.test(t))return;
  e.preventDefault();const r=ptR.get(o.id);
  r.m.innerHTML='To put in a whole list, use <button class="lnk" type="button" data-ptlist>Add from a list</button>';r.m.className="ptm";r.k.className="ptk on ptnote";
});
$("ptBody").addEventListener("keydown",e=>{
  const o=ptOf(e.target);if(!o||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.key,{id,f,i}=o,ix=PTF.indexOf(f);
  if(k==="Tab"){if(!e.shiftKey&&!ptTabF)ptTabF=f;return}
  if(k==="Escape"){e.preventDefault();ptDrop(id,f);i.select();return}
  if(k==="Enter"&&!e.shiftKey&&ptPhone()){
    e.preventDefault();
    const q=ptFin(id,ptD.get(id)),own=!ptShr().on||!q.auto;   // our price is typed here only when the shop does not work it out
    if(f==="cost")return ptTo(id,"old");if(f==="old"&&own)return ptTo(id,"price");
    const n=ptBeside(id,1);if(n)ptTo(n,"cost");else ptQ();return;
  }
  if(k==="Enter"||((k==="ArrowDown"||k==="ArrowUp")&&!e.shiftKey)){
    e.preventDefault();const up=k==="ArrowUp"||(k==="Enter"&&e.shiftKey),c=k==="Enter"&&!up&&ptTabF||f,n=ptBeside(id,up?-1:1);ptTabF="";
    if(n)ptTo(n,c);else if(k==="Enter"&&!up)ptQ();return;
  }
  if((k==="ArrowLeft"||k==="ArrowRight")&&!e.shiftKey&&i.selectionStart===0&&i.selectionEnd===i.value.length){
    const g=PTF[ix+(k==="ArrowLeft"?-1:1)];ptTabF="";if(g){e.preventDefault();ptTo(id,g)}
  }
});
document.addEventListener("keydown",e=>{if(ptOn&&(e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==="s"){e.preventDefault();if(!e.repeat)ptSave()}});

// after a new search the first rows found are on the screen
const ptFind=()=>{ptOnly=null;ptShow();ptBar();const d=$("ptFs").getBoundingClientRect().top-$("ptTop").getBoundingClientRect().bottom;if(d<0)scrollBy({top:d,behavior:"instant"})};
$("ptQ").addEventListener("input",()=>{const v=$("ptQ").value.trim(),had=ptQWas;ptQWas=v;ptFind();if(!v&&had)ptHome()});
$("ptQ").addEventListener("focus",()=>$("ptQ").select());
$("ptQ").addEventListener("click",()=>{if(ptPick===$("ptQ"))$("ptQ").select();ptPick=null});
$("ptQ").addEventListener("pointerdown",e=>{const q=$("ptQ"),p=document.activeElement!==q;setTimeout(()=>{ptPick=p?q:null},0)});
$("ptQ").addEventListener("keydown",e=>{if((e.key==="Enter"||e.key==="ArrowDown")&&!e.isComposing){e.preventDefault();ptFirst()}});
$("ptCat").addEventListener("change",()=>{ptFind();if(!$("ptCat").value&&!ptQWas)ptHome()});

// ---------- the save bar ----------
const ptSay=(t,bad)=>{ptBM=t?{t,bad}:null;ptBar()};
const ptBar=()=>{
  const n=ptN(),it=n+(n===1?" item":" items"),bar=$("ptBar"),was=bar.hidden,tx=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
  tx("ptNav",n?` (${n})`:"");
  if(!ptOn)return;
  if(!n){ptAskU=false;ptAny="";if(ptOnly){ptOnly=null;ptShow();ptHome()}}
  bar.hidden=!n&&!ptBM;
  $("ptAsk").hidden=!ptAskU;$("ptBarIn").hidden=ptAskU;
  if(ptAskU)tx("ptAskT",`Undo all ${n} changes?`);
  $("ptOnlyB").hidden=!n;tx("ptOnlyB",ptOnly?"Show all":it+" changed");
  $("ptNot").hidden=!n;tx("ptNot",ptOnly?`${it} changed · not saved yet`:"· not saved yet");
  ptSet($("ptOnlyB").parentNode,"only",ptOnly);
  $("ptUndo").hidden=$("ptSave").hidden=!n;$("ptMsgX").hidden=!!n;
  $("ptUndo").disabled=!!ptBusy||!ptOk;$("ptSave").disabled=!!ptBusy||!ptOk&&!ptErr;
  tx("ptSave",ptBusy?"Saving…":ptErr?"Try again":ptAny?"Save anyway":"Save changes");
  tx("ptMsg",ptBM?ptBM.t:"");$("ptMsg").className="msg"+(ptBM&&ptBM.bad?" bad":"");
  if(was&&!bar.hidden&&ptAt)ptSee(ptR.get(ptAt.id).el);   // the bar must not cover the row in use
};
$("ptOnlyB").addEventListener("click",()=>{
  if(ptOnly){ptOnly=null;ptAny="";if(ptBM&&!ptBM.bad)ptBM=null;ptShow();ptBar();ptHome();return}
  $("ptQ").value=ptQWas="";$("ptCat").value="";ptOnly=new Set(ptCh);ptShow();ptBar();
  const d=$("ptFs").getBoundingClientRect().top-$("ptTop").getBoundingClientRect().bottom;if(d<0)scrollBy({top:d,behavior:"instant"});
});
const ptUndoAll=()=>{
  if(ptBusy||(LIVE&&!ptOk))return;   // the saved prices are not known now
  const ids=[...ptD.keys()];ptD.clear();ptAny="";ptAskU=false;ptBM=null;
  ptKeep(()=>ids.forEach(id=>{ptPaint(id,true);ptTell(id,true)}));ptBar();ptStoreNow();toast(ids.length===1?"The change is undone":"All changes are undone");
};
$("ptUndo").addEventListener("click",()=>{if(ptBusy||(LIVE&&!ptOk))return;if(ptN()<2){ptUndoAll();return}ptAskU=true;ptAny="";ptBM=null;ptBar();$("ptAskN").focus()});
$("ptAskN").addEventListener("click",()=>{ptAskU=false;ptBar();$("ptUndo").focus()});
$("ptAskY").addEventListener("click",()=>ptUndoAll());
$("ptMsgX").addEventListener("click",()=>ptSay(""));
$("ptSave").addEventListener("click",()=>ptErr?ptFresh():ptSave());

// ---------- saving ----------
// no answer within 30 seconds counts as "not sure"
const ptCall=(path,body)=>Promise.race([sapi(path,body),new Promise(r=>setTimeout(()=>r({ok:false,slow:true,http:0,err:""}),3e4))]);
// sent, but it is not known if it was saved: {m:what was sent, say:tell it after the next load}
let ptUns=null;
const ptWasSaved=m=>[...m].every(([id,s])=>{const p=ptP.get(id);if(!p)return true;const n=ptNow(p);return PTF.every(f=>n[f]===s.q[f])});
const ptNew=n=>n+(n===1?" item saved":" items saved");
const ptSave=async()=>{
  if(!ptOn||!ptOk||ptBusy||(ptAny&&Date.now()<ptAnyAt))return;   // a double tap must not pass the check
  if(ptAt){ptLeft(ptAt.id,ptAt.f);ptAt.i.select()}
  ptAskU=false;
  const ids=ptRows.map(r=>r.id).filter(id=>ptCh.has(id)),ms=ids.map(id=>[id,ptMsgOf(id)]).filter(x=>x[1]);
  if(!ids.length){ptBar();return}
  const er=ms.filter(x=>x[1].k==="err"),ck=ms.filter(x=>x[1].k==="chk");
  if(er.length){
    ptAny="";er.forEach(([id,m])=>{ptTell(id,true);ptSet(ptR.get(id)[m.f].c,"bad",true)});
    ptSay(er.length===1?"Please correct 1 price":`Please correct ${er.length} prices`,true);ptGo(er[0][0],er[0][1].f);return;
  }
  const sig=ck.length?JSON.stringify(ck.map(([id,m])=>[id,m.t,ptFin(id,ptD.get(id))])):"";
  if(sig!==ptAny){
    ptAny=sig;ptAnyAt=Date.now()+1000;
    if(sig){
      $("ptQ").value=ptQWas="";$("ptCat").value="";ptOnly=new Set(ck.map(x=>x[0]));ptShow();ck.forEach(x=>ptTell(x[0],true));
      ptSay(ck.length===1?"Please check 1 item":`Please check ${ck.length} items`);ptGo(ck[0][0],ck[0][1].f,ptPhone());return;
    }
  }
  const sent=new Map(ids.map(id=>{const e=ptD.get(id);const r=ptRows[ptIx.get(id)];return[id,{t:{...e.t},a:e.a,q:ptFin(id,e),n:r?r.name+" "+r.size:"No "+id}]}));
  const items=ids.map(id=>{const e=ptD.get(id);return{id,...ptSent(e),was:e.b}});
  const who=ptWho;let free;ptBusy=new Promise(r=>free=r);ptBM=null;ptBar();
  // a box typed back to the old price while saving is looked at with the new saved price, not with the old one
  const off=()=>{if(ptBusy){ptBusy=null;free()}},tidy=()=>[...ptD.keys()].forEach(ptTidy);
  try{
    // the share goes along: the auto prices on the screen were worked out with it
    const j=LIVE?await ptCall("/admin/prices",{items,share:{on:!!shr.on,off:+shr.off||0}}):ptDemo(ids);
    off();
    if(ptWho!==who||(LIVE&&!admWho)){ptStoreNow();liveLoad(true);return}   // logged out meanwhile: nothing of it stays here
    if(j.ok){ptUns=null;ptDone(j,sent);tidy();ptStoreNow();return}
    if(j.http===401&&j.admin){tidy();ptStoreNow();admFail(j);return}
    let m=j.err||"Something went wrong. Please try again.";
    if(j.http<400||j.http>=500){   // no answer, or not a real one: look in the shop if it was saved
      ptUns={m:sent,say:true};ptAny="";ptStoreNow();
      if(ptOn){ptOnly=null;ptShow();ptSay("Not sure if it was saved. Looking…");ptFresh()}
      else toast("Not sure if the prices were saved. Please open Edit prices again.");
      return;
    }
    if(j.http===409&&j.conflict){
      if(!j.conflict.length)m="The customer share changed on another device. Nothing was saved yet. Look at the prices and press Save again.";
      ptAny="";if(ptOn){ptOnly=null;ptShow();ptFresh()}
    }else{tidy();if(j.http===400&&j.id&&ptOn&&ptR.has(+j.id))ptGo(+j.id,PTF.includes(j.field)?j.field:"cost")}
    if(ptOn)ptSay(m,true);else toast(m);
  }finally{off();ptBar()}
};
// the demo site keeps everything in this browser, like the other admin pages
const ptDemo=ids=>{
  ids.forEach(id=>{
    const p=ptP.get(id),e=ptD.get(id),q=ptFin(id,e);
    if(q.cost)pcost[id]=q.cost;else delete pcost[id];
    if(q.old!==e.b.old){p.old0=q.old;pold[id]=q.old}
    if(q.price!==p.price){p.price=q.price;pchg[id]=[q.price,Date.now()]}
    p.old=wasOf(p)});
  svj("pcost",pcost);svj("pold",pold);svj("pchg",pchg);return{ok:true};
};
const ptDone=(j,sent)=>{
  const gone=(j.gone||[]).map(Number),names=gone.map(id=>sent.has(id)?sent.get(id).n:"No "+id);
  let miss=false;
  (j.products||[]).forEach(x=>{if(!liveProd(x))miss=true});
  for(const k in j.costs||{})if(+j.costs[k]>0)pcost[+k]=+j.costs[k];else delete pcost[+k];
  for(const k in j.auto||{})if(j.auto[k])pman.delete(+k);else pman.add(+k);
  if(j.share){shr=j.share;shareOn=!!shr.on;shTxt()}
  gone.forEach(id=>{liveGone(id);pman.delete(id);ptD.delete(id);ptCh.delete(id)});
  ptP=new Map(P.map(p=>[p.id,p]));
  sent.forEach((s,id)=>{
    const e=ptD.get(id),p=ptP.get(id);if(!e||!p)return;
    // what was typed after the press stays in its box
    for(const f of PTF)if(f in e.t&&f in s.t&&ptRead(e.t[f])===ptRead(s.t[f]))delete e.t[f];
    if(s.a)e.a=false;
    e.b=ptNow(p);e.mv=[];ptTidy(id)});
  ptAny="";ptBM=null;ptStoreNow();bsShop();
  const n=sent.size-gone.length,ok=(n?ptNew(n)+". ":"")+(gone.length?"Not in the shop any more: "+names.join(", "):"");
  if(ptOn){
    const bar=$("ptBar").contains(document.activeElement),only=!!ptOnly;ptOnly=null;
    ptDraw();ptKeep(()=>sent.forEach((s,id)=>{if(!ptAt||ptAt.id!==id)ptTell(id,true)}));
    if(only){ptShow();ptHome()}
    if(bar&&!ptPhone()&&ptR.has(ptLast))ptR.get(ptLast).cost.i.focus({preventScroll:true});   // the keys go on where he was
    if(gone.length)ptBM={t:ok,bad:true};
    ptBar();
  }else{ptBar();ptOther([...sent.keys()])}
  if(!gone.length)toast(ptNew(n));else if(!ptOn)toast(ok);
  if(miss||liveBusy)liveLoad(true);   // an answer that is under way could bring the old prices back
};
// another admin page was opened while saving: its boxes get the new prices too
const ptOther=ids=>{
  const l=$("apList"),b=$("bsList");
  ids.forEach(id=>{
    const p=byId(id);if(!p)return;
    [["cs",+pcost[id]||""],["op",p.old0||""],["pr",p.price]].forEach(([k,v])=>{const i=l.querySelector(`[data-${k}="${id}"]`);if(i&&document.activeElement!==i)i.value=v});
    setOff(id)});
  if(b.firstChild&&!b.contains(document.activeElement))drawBS();
};

// ---------- the typed prices stay in this tab (never in localStorage) ----------
let ptST=0;
const ptStoreNow=()=>{
  clearTimeout(ptST);ptST=0;if(!ptWho)return;
  try{
    if(!ptD.size)sessionStorage.removeItem(PTKEY);
    else sessionStorage.setItem(PTKEY,JSON.stringify({m:LIVE?"live":"demo",w:ptWho,at:Date.now(),d:Object.fromEntries([...ptD].map(([id,e])=>[id,{t:e.t,a:e.a,b:e.b,mv:e.mv,n:e.n}]))}));
  }catch(e){}
};
const ptStore=()=>{clearTimeout(ptST);ptST=setTimeout(ptStoreNow,250)};
addEventListener("pagehide",()=>{if(ptST)ptStoreNow()});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&ptST)ptStoreNow()});
addEventListener("beforeunload",e=>{if(ptN()){if(ptST)ptStoreNow();e.preventDefault();e.returnValue=""}});
// read them back once it is known who is logged in; another person's prices are thrown away
const ptTake=()=>{
  const me=LIVE?admWho:livePending()?null:"demo";if(!me||ptWho===me)return;
  ptD.clear();ptCh.clear();ptWho=me;
  let j=null;try{j=JSON.parse(sessionStorage.getItem(PTKEY)||"null")}catch(e){}
  const num=v=>Number.isInteger(v)&&v>=0,age=j&&Date.now()-j.at;
  if(j&&j.m===(LIVE?"live":"demo")&&j.w===me&&age>-6e4&&age<864e5&&j.d&&typeof j.d==="object")for(const k in j.d){
    const x=j.d[k],id=+k,b=x&&x.b;
    if(!/^\d+$/.test(k)||!byId(id)||!x.t||!b||!num(b.cost)||!num(b.old)||!num(b.price)||typeof b.auto!=="boolean")continue;
    const e={t:{},a:x.a===true,b:{cost:b.cost,old:b.old,price:b.price,auto:b.auto},mv:Array.isArray(x.mv)?PTF.filter(f=>x.mv.includes(f)):[],n:String(x.n||"")};
    for(const f of PTF)if(typeof x.t[f]==="string"&&x.t[f].length<=20)e.t[f]=x.t[f];
    if(e.a||Object.keys(e.t).length)ptD.set(id,e);
  }
  if(!ptD.size)try{sessionStorage.removeItem(PTKEY)}catch(e){}
};

// ---------- opening the page: the newest prices first ----------
const ptCosts=async()=>{
  const w=admWho,j=await ptCall("/admin/costs");
  if(!admWho||admWho!==w)return false;
  if(!j.ok){admFail(j);return false}
  pcost={};for(const k in j.costs)pcost[+k]=+j.costs[k]||0;
  pman=new Set((j.manual||[]).map(Number));if(j.share){shr=j.share;shareOn=!!shr.on}
  pcostL=true;pcostP=Promise.resolve(true);shTxt();$("shOpen").hidden=false;npOffShow();return true;
};
// the saved values are new: typed ones stay, but a box that was saved elsewhere meanwhile must be looked at
const ptBase=()=>{
  const out=[],u=ptUns&&ptUns.m;
  ptD.forEach((e,id)=>{
    const p=ptP.get(id);if(!p){ptD.delete(id);ptCh.delete(id);out.push(e.n||"No "+id);return}
    const n=ptNow(p),own=u&&u.get(id);   // our own save that came late is not "another device"
    PTF.forEach(f=>{if(n[f]!==e.b[f]&&!(own&&own.q[f]===n[f])&&(f in e.t||(f==="price"&&e.a))&&!e.mv.includes(f))e.mv.push(f)});
    if(JSON.stringify(n)!==JSON.stringify(e.b))ptAny="";
    e.b=n;ptTidy(id)});
  return out;
};
const ptFresh=async()=>{
  const n=++ptTok;ptOk=false;ptErr=false;ptAny="";ptState();ptBar();
  if(ptBusy)await ptBusy;
  if(n!==ptTok||!ptOn)return;
  const r=await Promise.all([Promise.race([liveLoad(true),new Promise(k=>setTimeout(k,3e4,false))]),ptCosts()]);
  if(n!==ptTok||!ptOn)return;   // left the page or opened it again meanwhile
  if(!r[0]||!r[1]){
    ptErr=true;ptState();if(ptUns&&ptUns.say)ptSay("Not sure if it was saved. Your prices are still here. Press Try again.",true);else ptBar();return}
  ptOk=true;ptDraw();ptKeep(()=>ptD.forEach((e,id)=>ptTell(id,true)));
  const u=ptUns;if(!u)return;
  if(ptWasSaved(u.m)){ptUns=null;ptSay("");toast(ptNew(u.m.size))}
  else if(u.say){u.say=false;ptSay("Not saved. Your prices are still here. Press Save again.",true)}
};
$("ptTry").addEventListener("click",()=>ptFresh());
addEventListener("online",()=>{if(ptOn&&ptErr)ptFresh()});
const ptState=()=>{
  $("ptFs").disabled=!ptOk;$("ptTry").hidden=!ptErr;
  $("ptHelp").textContent=ptOk?"Type the new prices, then press Save changes.":ptErr?"Could not load the prices.":"Loading the newest prices…";
  $("ptShOff").hidden=!(LIVE&&ptOk&&!shr.on);
};
// new numbers go into the rows that are there; only a changed list is made again
const ptDraw=()=>{
  ptP=new Map(P.map(p=>[p.id,p]));
  let lost=[];if(ptOk)lost=ptBase();
  const rows=ptList(),key=rows.map(r=>r.id+"|"+r.name+"|"+r.size+"|"+r.hay).join("\n");
  if(key!==ptKey||!$("ptBody").firstChild)ptBuild(rows,key);
  ptAll();ptState();
  if(lost.length){ptStore();ptBM={t:"Not in the shop any more: "+lost.join(", "),bad:true}}
  ptBar();
};
// called by view() each time a page is shown or drawn again
const ptView=on=>{
  $("ptOut").hidden=true;document.body.classList.toggle("on-prices",on);
  if(LIVE&&!admWho)ptEmpty();   // login over: the typed prices are kept, the table is not
  ptTake();
  if(!on){if(ptOn){ptOn=ptOk=ptErr=false;ptTok++;ptOnly=null;ptAny="";ptAskU=false;ptBM=null;ptAt=null;if(ptST)ptStoreNow()}ptBar();return}
  const open=!ptOn;ptOn=true;
  if(open&&!LIVE)ptOk=true;
  ptDraw();
  if(open){ptShow();if(LIVE)ptFresh();else ptD.forEach((e,id)=>ptTell(id,true))}
};

// ---------- log out ----------
// asks first when there are prices or Sinhala names (js/admin-names.js) that are not saved (js/live.js)
const ptAskOut=()=>{
  const n=ptN(),m=ntN();if(!n&&!m||!$("ptOut").hidden)return !!(n||m);
  $("ptOutT").textContent=[n&&(n===1?"1 price":n+" prices"),m&&(m===1?"1 Sinhala name":m+" Sinhala names")].filter(Boolean).join(" and ")+(n+m===1?" is":" are")+" not saved. Log out anyway?";
  $("ptOut").hidden=false;$("ptOut").scrollIntoView({block:"nearest"});$("ptOutN").focus();return true;
};
$("ptOutN").addEventListener("click",()=>{$("ptOut").hidden=true;$("admOut").focus()});
$("ptOutY").addEventListener("click",()=>admBye());
// logged out: no buying price stays in the page or in this tab
const ptBye=()=>{
  ptD.clear();ptCh.clear();ptStoreNow();try{sessionStorage.removeItem(PTKEY)}catch(e){}
  ptWho=null;ptUns=null;ptOk=false;ptTok++;ptLast=0;pcost={};pman.clear();pcostL=false;pcostP=null;
  ptEmpty();$("apList").innerHTML="";$("bsList").innerHTML="";$("ptOut").hidden=true;$("ptQ").value=ptQWas="";ptBar();
};
