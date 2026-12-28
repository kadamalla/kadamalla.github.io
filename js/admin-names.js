/* Admin: the "Sinhala names" page. One table like Edit prices: the English name and, beside it, a box for its
   Sinhala name. Rows: the sections the admin named, each category with its kinds and its items (all sizes of one item = one row), brands last.
   A Sinhala name belongs to the English name, so the shop shows it wherever that name is (js/lang.js). An empty
   box = the English name shows. Saved on the server (/api/admin/si); on the demo site in this browser. */
const NTKEY="ntDraft",NTB="~b",NTS="~s";
const ntD=new Map();   // typed, not saved yet: small-letter name -> {n: English name, v: Sinhala name}
let ntOn=false,ntBusy=false,ntAskU=false,ntBM=null,ntKey=null,ntRows=[],ntBox=new Map();
const ntK=n=>n.toLowerCase();
const ntClean=v=>v.replace(/[<>"&`]/g," ").replace(/\s+/g," ").trim();
const ntVal=n=>{const e=ntD.get(ntK(n));return e?e.v:Lang.name(n)};
const ntN=()=>ntD.size;

// save {English name: typed text}. "" = saved, else what went wrong. An empty box takes the name off;
// a name that has a Sinhala one from the start is kept as "" (= always English).
const ntSend=async o=>{
  const set={};for(const n in o)set[n]=o[n]||(Lang.first(n)?"":null);
  if(LIVE){const j=await sapi("/admin/si",{set});if(!j.ok)return admFail(j)?"Please log in again.":j.err||"Could not save.";Lang.names(j.si);return ""}
  const si=ldj("si",{});for(const n in set)if(set[n]===null)delete si[ntK(n)];else si[ntK(n)]=set[n];
  svj("si",si);Lang.names(si);return "";
};
Lang.names(ldj("si",{}));   // demo; the real shop's names come with its products (js/live.js)

// ---------- typed names stay in this tab until they are saved ----------
const ntStore=()=>{try{if(ntD.size)sessionStorage.setItem(NTKEY,JSON.stringify([...ntD.values()].map(e=>[e.n,e.v])));else sessionStorage.removeItem(NTKEY)}catch(e){}};
try{(JSON.parse(sessionStorage.getItem(NTKEY)||"[]")||[]).forEach(([n,v])=>{if(typeof n==="string"&&typeof v==="string")ntD.set(ntK(n),{n,v})})}catch(e){}
addEventListener("beforeunload",e=>{if(ntN()){e.preventDefault();e.returnValue=""}});
// what is the same as the saved name is not a change any more
const ntTidy=()=>{let c=false;ntD.forEach((e,k)=>{if(e.v===Lang.name(e.n)){ntD.delete(k);c=true}});if(c)ntStore()};

// ---------- the table ----------
const ntList=()=>{
  const l=[],by={};ptList().forEach(r=>(by[r.cat]=by[r.cat]||[]).push(fullN(byId(r.id))));
  const put=(g,seen,n,tag)=>{if(!n||seen.has(ntK(n)))return;seen.add(ntK(n));l.push({g,n,tag})};
  // the first names (Grocery, Vegetables...) have their Sinhala in js/lang.js
  const ss=new Set();SECS.forEach(x=>{if(!SEC_DEF.some(d=>d.n===x.n))put(NTS,ss,x.n,"Section")});
  catList().forEach(c=>{const s=new Set();put(c.k,s,c.n,"Category");c.t.forEach(t=>put(c.k,s,t,"Kind"));(by[c.k]||[]).forEach(n=>put(c.k,s,n,""))});
  const s=new Set();[...new Set(P.map(p=>p.brand||""))].sort((a,b)=>a.localeCompare(b)).forEach(b=>put(NTB,s,b,"Brand"));
  return l;
};
const ntGN=g=>g===NTB?"Brands":g===NTS?"Sections":CATS[g]?CATS[g][0]:"";
const ntBuild=rows=>{
  const a=document.activeElement,at=a&&ntRows[a.dataset.nt],was=$("ntCat").value,gs=[...new Set(rows.map(r=>r.g))],h=[];let g=null;
  rows.forEach((r,i)=>{
    if(r.g!==g){g=r.g;h.push(`<div class="ptg" role="row"><b role="cell">${esc(ntGN(g))}</b><span role="cell"></span></div>`)}
    h.push(`<div class="ptr" role="row"><div class="ptn"><div class="ptno" role="cell">${i+1}</div><div class="ptnm" role="cell"><span>${esc(r.n)}${r.tag?` <small class="nttag">${r.tag}</small>`:""}</span></div></div><div class="ptc" role="cell"><input class="pti" data-nt="${i}" type="text" lang="si" maxlength="80" autocomplete="off" spellcheck="false" enterkeyhint="next" placeholder="Empty = English name" aria-label="Sinhala name of ${esc(r.n)}"></div></div>`);
  });
  $("ntBody").innerHTML=h.join("");ntRows=rows;ntBox=new Map();
  $("ntBody").querySelectorAll(".pti").forEach(b=>{const r=rows[+b.dataset.nt],k=ntK(r.n);r.box=b;r.el=b.closest(".ptr");if(!ntBox.has(k))ntBox.set(k,[]);ntBox.get(k).push(b)});
  $("ntCat").innerHTML='<option value="">All categories</option>'+gs.map(x=>`<option value="${esc(x)}">${esc(ntGN(x))}</option>`).join("");
  $("ntCat").value=gs.includes(was)?was:"";
  const to=at&&rows.find(r=>r.g===at.g&&r.n===at.n);if(to)to.box.focus({preventScroll:true});
};
const ntPaint=k=>{const l=ntBox.get(k);if(!l)return;l.forEach(b=>{const v=ntVal(ntRows[+b.dataset.nt].n);if(b!==document.activeElement&&b.value!==v)b.value=v;b.parentNode.classList.toggle("chg",ntD.has(k))})};
const ntShow=()=>{
  const q=ptTxt($("ntQ").value).split(" ").filter(Boolean),c=$("ntCat").value;let n=0,head=null,m=0;
  const end=()=>{if(head){head.hidden=!m;head.lastChild.textContent=m===1?"1 name":m+" names"}};
  let g=null;
  ntRows.forEach(r=>{
    if(r.g!==g){end();g=r.g;m=0;head=r.el.previousElementSibling}
    const t=q.length?" "+ptTxt(r.n+" , "+ntVal(r.n))+" ":"",ok=(!c||r.g===c)&&q.every(w=>t.includes(" "+w));
    r.el.hidden=!ok;if(ok){n++;m++}
  });
  end();$("ntNone").hidden=!!n||!ntRows.length;$("ntT").hidden=!n;
};

// ---------- the count and the save bar ----------
const ntBar=()=>{
  const n=ntN(),it=n+(n===1?" name":" names");
  $("ntNav").textContent=n?` (${n})`:"";if(!ntOn)return;
  let d=0;ntBox.forEach((b,k)=>{if(ntVal(ntRows[+b[0].dataset.nt].n))d++});
  $("ntCount").textContent=ntBox.size?`${d} of ${ntBox.size} have a Sinhala name`:"";
  if(!n)ntAskU=false;
  $("ntBar").hidden=!n&&!ntBM;$("ntAsk").hidden=!ntAskU;$("ntBarIn").hidden=ntAskU;
  $("ntAskT").textContent=`Undo all ${n} changes?`;
  $("ntNot").textContent=n?it+" · not saved yet":"";
  $("ntMsg").textContent=ntBM?ntBM.t:"";$("ntMsg").classList.toggle("bad",!!(ntBM&&ntBM.bad));
  $("ntUndo").hidden=$("ntSave").hidden=!n;$("ntUndo").disabled=$("ntSave").disabled=ntBusy;
  $("ntSave").textContent=ntBusy?"Saving…":"Save changes";
};
const ntSave=async()=>{
  if(ntBusy||!ntN())return;
  ntBusy=true;ntBM=null;ntBar();
  const l=[...ntD.values()];let err="",n=0;
  for(let i=0;i<l.length&&!err;i+=300){const g=l.slice(i,i+300);err=await ntSend(Object.fromEntries(g.map(e=>[e.n,e.v])));if(!err)n+=g.length}
  ntBusy=false;ntTidy();
  ntBM=err?{t:err,bad:true}:null;
  if(n)toast(n===1?"1 Sinhala name saved":n+" Sinhala names saved");
  ntBox.forEach((b,k)=>ntPaint(k));ntBar();
};
$("ntSave").addEventListener("click",ntSave);
$("ntUndo").addEventListener("click",()=>{ntAskU=true;ntBar();$("ntAskN").focus()});
$("ntAskN").addEventListener("click",()=>{ntAskU=false;ntBar();$("ntUndo").focus()});
$("ntAskY").addEventListener("click",()=>{ntD.clear();ntStore();ntAskU=false;ntBM=null;ntBox.forEach((b,k)=>ntPaint(k));ntShow();ntBar()});

// ---------- typing ----------
$("ntBody").addEventListener("input",e=>{
  const r=ntRows[+e.target.dataset.nt];if(!r)return;
  const k=ntK(r.n),v=ntClean(e.target.value);
  if(v===Lang.name(r.n))ntD.delete(k);else ntD.set(k,{n:r.n,v});
  ntBM=null;ntStore();ntPaint(k);ntBar();
});
$("ntBody").addEventListener("focusout",e=>{const r=ntRows[+e.target.dataset.nt];if(r)e.target.value=ntVal(r.n)});
const ntGo=(i,d)=>{for(i+=d;ntRows[i];i+=d)if(!ntRows[i].el.hidden){const b=ntRows[i].box;b.focus({preventScroll:true});b.select();b.scrollIntoView({block:"nearest"});return true}return false};
$("ntBody").addEventListener("keydown",e=>{
  const i=e.target.dataset.nt;if(i===undefined||e.isComposing||e.keyCode===229)return;
  const d=e.key==="ArrowDown"||e.key==="Enter"&&!e.shiftKey?1:e.key==="ArrowUp"||e.key==="Enter"?-1:0;
  if(!d)return;
  e.preventDefault();if(!ntGo(+i,d)&&d>0&&e.key==="Enter"&&ntN())$("ntSave").focus();
});
document.addEventListener("keydown",e=>{if(ntOn&&(e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==="s"){e.preventDefault();if(!e.repeat)ntSave()}});
// a new search or category starts at the top of the table
const ntFind=()=>{ntShow();const d=$("ntT").getBoundingClientRect().top-$("ntTop").getBoundingClientRect().bottom;if(d<0)scrollBy({top:d,behavior:"instant"})};
$("ntQ").addEventListener("input",ntFind);
$("ntQ").addEventListener("keydown",e=>{if((e.key==="Enter"||e.key==="ArrowDown")&&!e.isComposing){e.preventDefault();ntGo(-1,1)}});
$("ntCat").addEventListener("change",ntFind);

// ---------- open / close the page (view() in js/app.js, also after each fresh load of the shop) ----------
const ntView=on=>{
  if(on)document.body.classList.add("on-prices");   // phone: the search stays on top, not the menu bar
  if(ntOn&&!on){ntAskU=false;ntBM=null}
  ntOn=on;
  if(!livePending()&&!(LIVE&&!admWho))ntTidy();
  if(on){
    const rows=ntList(),key=rows.map(r=>r.g+"|"+ntGN(r.g)+"|"+r.n+"|"+r.tag).join("\n");
    if(key!==ntKey){ntBuild(rows);ntKey=key}
    ntBox.forEach((b,k)=>ntPaint(k));ntShow();
  }
  ntBar();
};
// logged out: nothing typed stays in this tab
const ntBye=()=>{ntD.clear();ntStore();ntBM=null;ntAskU=false;$("ntQ").value="";$("ntCat").value="";ntBar()};
