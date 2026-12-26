/* js/admin-bulk.js
   Admin → Products & prices → "Add from a list". Paste rows from Excel or Google Sheets
   (Name, Size, Buying price, Shop price, Loose or Packet, and an optional 6th column: Kind or a few
   words about the item, read first for the kind). The brand, kind, category and
   flavour are read from the name, and our price is the auto price. The list is checked first,
   then all are added at once. A kind or category the shop does not have is made new (a row with
   nothing to go by goes in "Other items"), and the admin can change any row before adding.
   A kind the admin chose is kept on the server ("bulkLearn"), so the same words are read next time.
   The list can also come from a CSV file or a PDF made from Excel or Word (read with pdf.js in
   js/vendor/pdfjs, loaded only when a PDF is picked). In a PDF, the columns are matched to the
   heading row by position, a "Category" box or heading sets the 6th column, and a brand heading
   is put before each name under it.
   Uses names from data.js, live.js and admin-products.js, so keep it after them in index.html. */

const BA_MAX=500;
// other words for a kind (Sinhala words in English letters, other spellings). Used only when the shop has that kind.
const BA_SYN={parippu:"Dhal","masoor dhal":"Dhal","mysoor dhal":"Dhal","mysore dhal":"Dhal",dal:"Dhal",lentil:"Dhal",
  mung:"Green gram","mung bean":"Green gram",moong:"Green gram","mun eta":"Green gram",
  kadala:"Chickpeas","chick pea":"Chickpeas",chana:"Chickpeas",soya:"Soya meat","soy meat":"Soya meat","soya chunk":"Soya meat",
  "thuna paha":"Curry powder","tuna paha":"Curry powder","miris kudu":"Chilli powder","chili powder":"Chilli powder","chilly powder":"Chilli powder",
  "miris kali":"Chilli pieces","chili piece":"Chilli pieces","chilli flake":"Chilli pieces","chili flake":"Chilli pieces",
  kaha:"Turmeric","kaha kudu":"Turmeric",gammiris:"Pepper","black pepper":"Pepper",kurundu:"Cinnamon",
  karapincha:"Curry leaves","curry leaf":"Curry leaves",ulundu:"Urad dhal","urad dal":"Urad dhal",
  "pol thel":"Coconut oil","pol tel":"Coconut oil","kiri piti":"Milk powder",sugar:"White sugar",seeni:"White sugar","sudu seeni":"White sugar",
  "rathu seeni":"Red sugar",rava:"Semolina",rawa:"Semolina",suji:"Semolina",lunu:"Salt",vinakiri:"Vinegar",msg:"Ajinomoto",
  papadum:"Papadam",pappadam:"Papadam","washing powder":"Detergent","tooth paste":"Toothpaste","dish wash":"Dishwash",
  "hal piti":"Rice Flour",kurakkan:"Kurakkan Flour","kiri samba":"Keeri samba",basmathi:"Basmati",marie:"Marie biscuits",
  "cream cracker":"Cream crackers","tea leaf":"Tea","tea dust":"Tea",noodle:"Noodles","white rice":"White raw rice","red rice":"Red raw rice"};
// brands that are common in Sri Lanka (the shop's own brands are added to these)
const BA_BR=["Wijaya","Anchor","Araliya","Maliban","Munchee","Prima","Raigam","Harischandra","Pelwatte","Elephant House","MD","Kist",
  "Nestle","Sunlight","Signal","Lifebuoy","Keells","Motha","CBL","Ritzbury","Uswatte","Tiara","Astra","Highland","Ambewela","Kotmale",
  "Baba","Lanka Soy","Diamond","Nipuna","Nivu Rathne","Gajamuthu","Dilmah","Lipton","Larich","Lakspray","Cargills","Revello","Delmege",
  "Vim","Clogard","Pears","Baby Cheramy","Milo","Horlicks","Nespray","Marina","Fortune","Sunquick","Coca Cola","Pepsi","Kandos",
  "Edinborough","Lion","Maggi","Knorr","Ma's","Rani","Velvet","Rinso","Surf Excel","Viva","Kothmale","Bairaha","Crysbro","Smak","Daintee","Wonder",
  "Diva","Lux","Rexona","Dettol","Dove","Palmolive","Khomba","Swadeshi","Siddhalepa","Link","Kumarika","Sunsilk","Clinic Plus",
  "Velvet","Baby Cheramy","Rani","Lifebuoy","Sathmi","Nature's Secrets","Janet","Fems","Harpic","Domex","Pril"];
// a heading or a name start that says "many brands" is not a brand
const BA_GEN=/^(?:(?:multiple|multi|assorted|various|mixed|other|all|many|different|misc\.?|miscellaneous)\s*(?:brands?|items?|products?)?|brands?)$/i;
const BA_GEN0=/^(?:multiple|multi|assorted|various|mixed|other|many|different)\s+brands?\b\s*[:\-–]?\s*/i;
// words that are a scent or flavour, not a kind ("Diva Rose" = brand Diva, flavour Rose)
const BA_FLV=new Set(["rose","jasmine","lavender","lemon","lime","sandalwood","sandal","neem","aloe","vera","herbal","honey","vanilla",
  "strawberry","mint","lotu","saffron","turmeric","cucumber","menthol","charcoal","peach","berry","cherry","pineapple","grape","original","classic"]);
// a scent: after a brand it is the flavour, even when the shop has a kind with that name ("Diva Rose" is not the kind Rose)
const BA_SCENT=new Set(["rose","jasmine","lavender","sandalwood","sandal","neem","aloe","vera","herbal","lotu","saffron","cucumber","menthol","charcoal"]);
// a brand made of these words is read only at the start of a name ("Red sugar" is a kind, not the brand Red)
const BA_STOP=new Set(["red","white","green","brown","black","gold","golden","daily","fresh","special","super"]);
const baRank={syn:1,kind:2,learn:3};
let baRows=[],baLearn={},baLP=null,baBusy=false;

// one word for matching: small letters and numbers only, and "beans" = "bean"
const baNorm=w=>{w=w.toLowerCase().replace(/[^a-z0-9]/g,"");return w.length>3&&w.endsWith("s")&&!w.endsWith("ss")?w.slice(0,-1):w};
const baToks=s=>String(s).split(/[\s\/,+&()\-]+/).map(w=>[w,baNorm(w)]).filter(x=>x[1]);
// "Household Items", "Grocery products": the shop's category "Household" when no category has the whole name
const BA_CATW=new Set(["and","item","product","good","essential","need","supply","stuff","thing"]);
const baCatLoose=W=>{const T=W.filter(w=>!BA_CATW.has(w)).join(" ");
  return T?catList().find(c=>baToks(c.n).map(x=>x[1]).filter(w=>!BA_CATW.has(w)).join(" ")===T):null};
const baCap=w=>w&&w===w.toLowerCase()?w[0].toUpperCase()+w.slice(1):w;
const baUp=s=>(s=String(s).replace(/\s+/g," ").trim())&&s[0].toUpperCase()+s.slice(1);
// a size in a name or a cell: 1kg, 500 g, 1 L, 10 pcs
const BA_SZ=/(?<![\d.])(\d+(?:\.\d+)?)\s*(kilograms?|kilos?|kgs?|grams?|gms?|gr|g|mls?|ltrs?|litres?|liters?|l|pieces?|pcs?|packs?)(?![a-z])/gi;
const baSize=(n,u)=>{u=u.toLowerCase();return n+(/^k/.test(u)?"kg":/^m/.test(u)?"ml":/^l/.test(u)?"L":/^pa/.test(u)?" pack":/^p/.test(u)?" pcs":"g")};
const baSz=s=>String(s).toLowerCase().replace(/\s+/g,"");
// "Rs 1,250.00" -> 1250 (null = empty, NaN = not a number)
const baNum=s=>{s=String(s??"").replace(/rs\.?|lkr|\/=|\/-|\s|,/gi,"");if(!s)return null;const v=Number(s);return Number.isFinite(v)?Math.round(v):NaN};

// ---------- reading the pasted text ----------
const baCells=line=>{
  if(line.includes("\t"))return line.split("\t");
  if(line.includes(";"))return line.split(";");
  const out=[];let cur="",q=false;
  for(let i=0;i<line.length;i++){const ch=line[i];
    if(q){if(ch==='"'){if(line[i+1]==='"'){cur+='"';i++}else q=false}else cur+=ch}
    else if(ch==='"')q=true;else if(ch===","){out.push(cur);cur=""}else cur+=ch}
  out.push(cur);return out};
// the columns of a heading row, if the first row is one
const BA_HEAD=[["cost",/buy|cost|purchas|wholesale/],["size",/size|weight|qty|quantity|volume/],
  ["about",/kind|about|categor|descr|detail|note|group/],["name",/name|item|product/],
  ["tag",/loose|packet|pack|tag|type/],["old",/shop|mrp|market|retail|sell|price|other/]];
const baHead=cells=>{
  if(cells.some(c=>baNum(c)!==null&&!Number.isNaN(baNum(c))))return null;
  const m={};cells.forEach((c,i)=>{c=c.toLowerCase();const h=BA_HEAD.find(([k,re])=>m[k]===undefined&&re.test(c));if(h)m[h[0]]=i});
  return Object.keys(m).length>=2?m:null};
const baParse=txt=>{
  const lines=String(txt).split(/\r?\n/).map(l=>baCells(l).map(c=>c.trim().replace(/^"([\s\S]*)"$/,"$1").trim()));
  let col={name:0,size:1,cost:2,old:3,tag:4,about:5},rows=[];
  lines.forEach((cells,li)=>{
    if(!cells.some(Boolean))return;
    if(!rows.length&&!baParse.head){const h=baHead(cells);if(h){const used=new Set(Object.values(h));
      for(const k in col)if(h[k]===undefined){const d=col[k];h[k]=used.has(d)?-1:d}col=h;baParse.head=true;return}}
    const g=k=>col[k]>=0?cells[col[k]]||"":"";
    const r={line:li+1,raw:{name:g("name"),size:g("size"),tag:g("tag"),about:g("about")},cost:baNum(g("cost")),old:baNum(g("old")),bad:""};
    const t=r.raw.tag.toLowerCase();r.loose=/^l/.test(t)?1:0;r.pkt=!r.loose&&/^p/.test(t)?1:0;
    if(!r.raw.name)r.bad="No name";
    else if(r.cost===null)r.bad="No buying price";
    else if(Number.isNaN(r.cost)||r.cost<0||r.cost>1e6)r.bad="The buying price is not a number";
    else if(r.old===null)r.bad="No shop price";
    else if(Number.isNaN(r.old)||r.old<1||r.old>1e6)r.bad="The shop price is not a number";
    rows.push(r)});
  baParse.head=false;return rows};

// ---------- filling in the rest from the name ----------
// phrase -> kind: the shop's kinds, the other words above, and what the admin chose before
const baDict=()=>{
  // a section is chosen at the top: guess only from its categories
  const D=new Map(),cl=apSec?catList().filter(c=>secOf(c.k)===apSec):catList(),kc={};
  const add=(ph,cat,kind,src)=>{const t=baToks(ph).map(x=>x[1]);if(!t.length)return;const k=t.join(" "),o=D.get(k);
    if(!o||baRank[src]>baRank[o.src])D.set(k,{cat,kind,src,n:t.length})};
  for(const c of cl)for(const t of c.t){kc[t.toLowerCase()]=kc[t.toLowerCase()]||[c.k,t];add(t,c.k,t,"kind")}
  for(const s in BA_SYN){const x=kc[BA_SYN[s].toLowerCase()];if(x)add(s,x[0],x[1],"syn")}
  for(const w in baLearn){const v=baLearn[w],c=Array.isArray(v)&&cl.find(y=>y.k===v[0]);if(c&&(!v[1]||c.t.includes(v[1])))add(w,c.k,v[1]||"","learn")}
  return D};
let baPdfB=[];
const baBrands=()=>{const m=new Map(),add=b=>{const t=baToks(b).map(x=>x[1]);if(t.length)m.set(t.join(" "),{b,t})};
  BA_BR.forEach(add);P.forEach(p=>p.brand&&add(p.brand));
  // brand headings from the last PDF, even ones the shop does not know yet
  baPdfB.forEach(b=>{if(BA_GEN.test(b.trim()))return;const t=baToks(b).map(x=>x[1]);if(t.length&&!m.has(t.join(" ")))m.set(t.join(" "),{b,t,pdf:true})});
  return[...m.values()]};
// the longest kind phrase in some words: {i,j,d}
const baLong=(T,D)=>{let k=null;const n=T.length;
  for(let i=0;i<n;i++)for(let j=n;j>i;j--){const d=D.get(T.slice(i,j).join(" "));
    if(d&&(!k||d.n>k.d.n||d.n===k.d.n&&baRank[d.src]>baRank[k.d.src]))k={i,j,d}}
  return k};
const baRead=(r,D,B)=>{
  let nm=r.raw.name.replace(BA_GEN0,"");
  if(!r.loose&&!r.pkt){if(/\bloose\b/i.test(nm))r.loose=1;else if(/\bpacket\b/i.test(nm))r.pkt=1}
  nm=nm.replace(/\b(loose|packet)\b/gi," ");
  const szs=[...nm.matchAll(BA_SZ)];nm=nm.replace(BA_SZ," ").replace(/\s+/g," ").trim();
  let sz=r.raw.size.trim();const m=sz.match(new RegExp("^"+BA_SZ.source+"$","i"));
  if(m)sz=baSize(m[1],m[2]);else if(!sz&&szs.length)sz=baSize(szs[0][1],szs[0][2]);
  r.size=sz;r.typed=nm;
  const W=baToks(nm),T=W.map(x=>x[1]),n=T.length,at=(t,i)=>t.every((x,k)=>T[i+k]===x);
  // the longest kind phrase in the name
  let k=baLong(T,D);
  const inK=i=>k&&i>=k.i&&i<k.j;
  // the brand: at the start, then a long one anywhere else
  let b=null;
  for(const x of B)if(x.t.length<=n&&at(x.t,0)&&(!b||x.t.length>b.t.length))b={...x,i:0};
  if(b&&k&&k.d.src!=="learn"&&k.i<b.t.length)b=null;
  if(!b)for(const x of B){if(x.t.join("").length<4||BA_STOP.has(x.t.join(" ")))continue;
    for(let i=0;i+x.t.length<=n;i++)if(at(x.t,i)&&!x.t.some((_,q)=>inK(i+q))&&(!b||x.t.length>b.t.length))b={...x,i}}
  let brand=b?b.b:"",bi=b?b.i:-1,bj=b?b.i+b.t.length:-1;r.newB=!!(b&&b.pdf);
  if(b&&k&&k.i>=bj&&T.slice(k.i,k.j).every(t=>BA_SCENT.has(t)))k=null;
  // no shop brand, but words before the kind: they are the brand (names are brand + kind + flavour)
  if(!b&&k&&k.d.src!=="learn"&&k.i>0&&!T.slice(0,k.i).every(t=>BA_STOP.has(t))){let e=k.i;for(let q=1;q<k.i;q++)if(BA_STOP.has(T[q])||BA_FLV.has(T[q])){e=q;break}
    brand=W.slice(0,e).map(x=>baCap(x[0])).join(" ");bi=0;bj=e;r.newB=true}
  const inB=i=>i>=bi&&i<bj,rest=W.map((x,i)=>i).filter(i=>!inB(i));
  r.brand=brand.slice(0,40);r.words=(rest.length?rest:W.map((x,i)=>i)).map(i=>T[i]).join(" ");r.nameSet=false;r.picked=false;r.newK=false;r.catN="";
  r.kw=(rest.length?rest:W.map((x,i)=>i)).map(i=>W[i][0]).join(" ");
  const typedN=bi===0?[brand,...rest.map(i=>W[i][0])].join(" "):nm;
  if(k&&k.d.src!=="learn"){
    const c=catList().find(y=>y.k===k.d.cat),cw=new Set(c?baToks(c.n).map(x=>x[1]):[]);
    r.how="kind";r.cat=k.d.cat;r.type=k.d.kind;
    r.flav=rest.filter(i=>!inK(i)&&!cw.has(T[i])).map(i=>baCap(W[i][0])).join(" ").slice(0,30);
    // the name keeps the typed words in their order ("Samba rice"), brand first, and a Sinhala word becomes the kind ("Parippu" -> "Dhal")
    const kw=k.d.src==="syn"?k.d.kind:W.slice(k.i,k.j).map(x=>x[0]).join(" ");
    r.name=baUp([brand,...rest.filter(i=>!inK(i)||i===k.i).map(i=>i===k.i?kw:W[i][0])].join(" "))}
  else if(k){r.how="learn";r.cat=k.d.cat;r.type=k.d.kind;r.flav="";r.name=baUp(typedN)}
  else{r.how="none";r.cat="";r.type="";r.flav="";r.name=baUp(typedN)}
  // the 6th column (Kind or a few words about the item) comes first when it says something
  r.ask=false;r.aboutK="";
  const ab=r.raw.about.replace(/\s+/g," ").trim();if(!ab)return;
  // "Category: Frozen foods" (a PDF heading the shop does not know): a kind the name has wins, else a new kind there
  const cm=ab.match(/^categor(?:y|ies)\s*[:\-–]\s*(.+)$/i);
  if(cm){if(k)return;const cn=baUp(cm[1].toLowerCase()).slice(0,30),ct=baToks(cn).map(x=>x[1]).join(" "),
    c=catList().find(y=>baToks(y.n).map(x=>x[1]).join(" ")===ct)||baCatLoose(ct.split(" "));
    r.how="cat";r.ask=true;if(c)r.cat=c.k;else{r.cat="";r.catN=cn}r.type="";r.flav="";return}
  const A=baToks(ab).map(x=>x[1]),ak=baLong(A,D),aj=A.join(" ");
  const ac=catList().find(c=>baToks(c.n).map(x=>x[1]).join(" ")===aj||c.k.toLowerCase()===ab.toLowerCase());
  // the name without the brand is empty ("Sunlight"): brand + kind ("Sunlight Soap")
  const nm2=()=>brand&&!rest.length?baName(r):baUp(typedN);
  if(ak){if(k&&ak.d.cat===k.d.cat&&ak.d.kind===k.d.kind)return;
    // with a brand, the other words of the name that are not the kind are the flavour ("Wijaya Roasted" -> Roasted)
    const kt=new Set(baToks(ak.d.kind).map(x=>x[1]));
    r.how="about";r.cat=ak.d.cat;r.type=ak.d.kind;
    r.flav=brand?rest.filter(i=>!kt.has(T[i])).map(i=>baCap(W[i][0])).join(" ").slice(0,30):"";
    // a brand name without the kind in it gets the kind: "Wijaya Roasted" -> "Wijaya Curry powder Roasted"
    r.name=brand&&!rest.some(i=>kt.has(T[i]))?baUp(baName(r)):nm2()}
  else if(ac){if(k)return;
    r.how="cat";r.cat=ac.k;r.type="";r.flav="";r.ask=true}
  else if(A.length<=2&&!/^\d/.test(ab)){
    // a kind the shop does not have yet: a new kind, in the name's category if it has one
    r.how="about";r.newK=true;r.type=r.aboutK=baUp(ab).slice(0,30);r.cat=k?k.d.cat:"";r.flav="";r.name=nm2()}
};
const baName=r=>[r.brand,r.type,r.flav].filter(Boolean).join(" ");
const baReN=r=>(r.how==="kind"||r.how==="flav")&&!r.nameSet;
// a kind chosen on one "brand + flavour" row goes to the others that still wait for one
const baFlav=i=>{const r=baRows[i];if(r.how!=="flav")return 0;r.own=true;let n=0;
  baRows.forEach(x=>{if(x===r||x.how!=="flav"||x.own||x.fc!==r.fc||!baCanEd(x))return;
    for(const k of ["cat","catN","type","newK","picked"])x[k]=r[k];if(baReN(x))x.name=baUp(baName(x));n++});
  return n};
// the rows with no kind get a new one from their name (the words without the brand), in their category or in
// "Other items". Then new kinds in one category that end in the same word are one kind, and the other words are
// the flavour: "Maggi Chicken Noodles" and "Maggi Curry Noodles" -> Noodles, Chicken / Curry.
const BA_OTHER="Other items";
const baKw=s=>baUp(String(s).split(/\s+/).map(w=>/^[A-Z]{2,3}$/.test(w)?w:w.toLowerCase()).join(" ")).slice(0,30);
const baAuto=rows=>{
  // no category found: "Other items", or the first category of the section chosen at the top (a new one with its name when it has none)
  const on=apSec?secN(apSec):BA_OTHER,other=(apSec&&catList().find(c=>secOf(c.k)===apSec))||catList().find(c=>c.n.toLowerCase()===on.toLowerCase()),auto=[];
  const fl=rows.filter(r=>r.raw.name&&!r.bad&&r.brand&&!r.newK&&(r.how==="none"||r.how==="cat")&&baToks(r.kw).length===1);
  // a word is a flavour when it is a known scent, or one brand has it next to other such words (Diva Rose, Diva Jasmine)
  const bw=new Map();for(const r of fl){const b=r.brand.toLowerCase();if(!bw.has(b))bw.set(b,new Set());bw.get(b).add(baNorm(r.kw))}
  const fs=new Set(BA_FLV);for(const s of bw.values())if(s.size>1)s.forEach(w=>fs.add(w));
  for(const r of fl){if(!fs.has(baNorm(r.kw)))continue;
    if(!r.cat&&!r.catN){if(other)r.cat=other.k;else r.catN=on}
    r.how="flav";r.flav=baCap(r.kw).slice(0,30);r.type="";r.ask=true;r.aboutK="";r.fc=r.cat||"~"+r.catN;r.name=baUp(baName(r))}
  for(const r of rows){if(!r.raw.name||r.bad||r.how==="flav")continue;
    const none=r.how==="none"||r.ask||(r.newK&&!r.cat&&!r.catN);if(!none)continue;
    if(!r.cat&&!r.catN){if(other)r.cat=other.k;else r.catN=on}
    if(!(r.newK&&r.type)){r.type=baKw(r.kw||r.name)||"Other";r.flav="";auto.push(r)}
    r.newK=true;r.ask=false;r.aboutK=r.type;if(r.how==="none")r.how="auto"}
  // one kind for names that end in the same word
  const G=new Map();
  for(const r of auto){const W=r.type.split(" "),g=(r.cat||"~"+r.catN)+"|"+baNorm(W[W.length-1]);
    if(!G.has(g))G.set(g,[]);G.get(g).push(r)}
  for(const L of G.values()){if(L.length<2||new Set(L.map(r=>r.type.toLowerCase())).size<2)continue;
    const W0=L[0].type.split(" "),kd=baUp(W0[W0.length-1]);
    for(const r of L){const W=r.type.split(" ");r.flav=W.slice(0,-1).map(baCap).join(" ").slice(0,30);r.type=r.aboutK=kd}}};
const baOurs=(c,o)=>shr.on&&c>0&&o>c?Math.max(1,o-Math.round((o-c)*shr.off/100)):o;   // like the server
// new, update (already in the shop), same (no change), maybe (choose a kind) or err
const baEval=r=>{
  r.err="";r.id=null;r.cur=null;
  const e=t=>{r.st="err";r.err=t};
  if(r.bad)return e(r.bad);
  if(!r.name||r.name.length<2)return e("No name");
  if(r.name.length>60)return e("The name is too long (60 letters at most)");
  if(!r.size)return e("No size");
  if(r.size.length>30)return e("The size is too long");
  const sz=baSz(r.size),fn=fullN(r).toLowerCase(),tn=(r.typed||"").toLowerCase();
  const p=P.find(x=>baSz(x.size)===sz&&!!x.loose===!!r.loose&&[fn,tn].includes(fullN(x).toLowerCase()));
  if(p){r.id=p.id;r.cur=p;r.st=(+pcost[p.id]||0)===r.cost&&(+p.old0||0)===r.old?"same":"upd";
    // like the server: the auto price when the share is on and the price is not typed by hand, else the price stays
    r.ours=shr.on&&!pman.has(p.id)&&r.cost>0&&r.old>r.cost?baOurs(r.cost,r.old):p.price;return}
  r.ours=baOurs(r.cost,r.old);r.st=(r.cat||r.catN)&&!(r.newK&&!r.type)&&!(r.ask&&!r.picked)?"new":"maybe"};
const baEvalAll=()=>{
  baRows.forEach(baEval);
  const seen=new Map();
  for(const r of baRows){if(r.st==="err")continue;
    const k=r.id?"#"+r.id:fullN(r).toLowerCase()+"|"+baSz(r.size)+"|"+(r.loose?1:0),o=seen.get(k);
    if(o){r.st="err";r.err="The same as row "+o.line}else seen.set(k,r)}};

// ---------- drawing the list ----------
const baPr=r=>{if(!r.cur)return`Buy ${rs(r.cost)} · Shop ${rs(r.old)} · Ours ${rs(r.ours)}`;
  const f=(a,b)=>a===b?rs(b):rs(a)+" → "+rs(b);
  return`Buy ${f(+pcost[r.id]||0,r.cost)} · Shop ${f(+r.cur.old0||0,r.old)} · Ours ${rs(r.ours)}`};
const baTop=r=>{
  const c=r.cat&&catList().find(x=>x.k===r.cat);
  let h=`<span class="badot" aria-hidden="true"></span><div class="bamain"><p class="bahd"><b>${esc(r.name||r.raw.name||"No name")}</b> <span class="bachip">${esc(r.size||"No size")}</span>${r.loose?'<span class="bachip t">Loose</span>':r.pkt?'<span class="bachip t">Packet</span>':""}</p>`;
  if(r.st==="err")h+=`<p class="bamt bad">Row ${r.line}: ${esc(r.err)}. Not added.</p>`;
  else h+=baMeta(r)+`<p class="bamt">${baPr(r)}</p>`;
  return h+"</div>"};
const baMeta=(r,h="")=>{const c=r.cat&&catList().find(x=>x.k===r.cat);
    if(r.st==="maybe")h+=`<p class="bamt warn">${r.ask&&(c||r.catN)?`Choose a kind in ${esc(r.catN||c.n)}.`:"Please choose a kind."}</p>`;
    else if(r.cur)h+=`<p class="bamt">${r.st==="same"?"Already in the shop, no change":"Already in the shop · new prices"}</p>`;
    else h+=`<p class="bamt">${esc(r.catN||(c?c.n:""))}${r.catN?'<span class="bachip nw">New category</span>':""} › ${esc(r.type||"No kind")}${r.newK&&r.type?'<span class="bachip nw">New kind</span>':""} ·${r.brand?esc(r.brand)+(r.newB?" (new brand)":""):"No brand"}${r.flav?" · "+esc(r.flav):""}</p>`;
    return h};
// a category key, or "~" and the name of a new category from the list
const baCk=r=>r.catN?"~"+r.catN:r.cat;
const baOpts=r=>{const v=r.ask&&!r.picked?"":r.newK?baCk(r)+"|"+(r.type||"+"):baCk(r)?baCk(r)+"|"+r.type:"",o=(val,t)=>`<option value="${esc(val)}"${v===val?" selected":""}>${esc(t)}</option>`;
  // the new kinds of the list, under their category
  const nk=ck=>[...new Set(baRows.filter(x=>x.newK&&x.type&&baCk(x)===ck).map(x=>x.type))];
  const grp=(ck,n,t)=>{const T=t.map(x=>x.toLowerCase()),N=nk(ck).filter(x=>!T.includes(x.toLowerCase()));
    return`<optgroup label="${esc(n)}">${t.map(x=>o(ck+"|"+x,x)).join("")}${N.map(x=>o(ck+"|"+x,x+" (new)")).join("")}${o(ck+"|",n+", no kind")}${o(ck+"|+","New kind in "+n+"…")}</optgroup>`};
  const nc=[...new Set(baRows.map(x=>x.catN).filter(Boolean))];
  return`<option value="">Choose a kind…</option>`+catList().map(c=>grp(c.k,c.n,c.t)).join("")+nc.map(n=>grp("~"+n,n+" (new)",[])).join("")};
const baCanEd=r=>r.st!=="err"&&!r.cur;
const baEd=(r,i)=>{if(!baCanEd(r)||!(r.open||r.picked||r.st==="maybe"))return"";
  return`<div class="baed"><label class="f">Kind<select data-bk="${i}">${baOpts(r)}</select></label>`+
  (r.newK?`<label class="f">New kind name<input data-bn="${i}" value="${esc(r.type)}" maxlength="30" autocomplete="off" placeholder="e.g. Chilli flakes"></label>`:"")+
  (r.open?`<label class="f">Name<input data-bf="name" data-i="${i}" value="${esc(r.name)}" maxlength="60" autocomplete="off"></label>`+
  `<label class="f">Brand<input data-bf="brand" data-i="${i}" value="${esc(r.brand)}" maxlength="40" list="apBrandL" autocomplete="off" placeholder="No brand"></label>`+
  `<label class="f">Flavour<input data-bf="flav" data-i="${i}" value="${esc(r.flav)}" maxlength="30" autocomplete="off" placeholder="None"></label>`:"")+`</div>`};
const baLi=(r,i)=>`<li class="barow s-${r.st}" data-bi="${i}"><div class="batop">${baTop(r)}</div><div class="baact">`+
  (baCanEd(r)?`<button type="button" class="baib" data-be="${i}" aria-expanded="${!!r.open}" aria-label="Change ${esc(r.name)}">✎</button>`:"")+
  `<button type="button" class="baib" data-bx="${i}" aria-label="Take ${esc(r.name||"this row")} off the list">×</button></div>${baEd(r,i)}</li>`;
// the sizes of one item (same category, kind, brand or name, flavour) sit together in one card, like in the shop
const baGk=r=>r.st==="err"?null:[baCk(r),r.type,r.brand||r.name,r.flav,!r.brand&&r.loose?"l":""].map(x=>String(x||"").toLowerCase()).join("|");
const baGroups=()=>{const m=new Map(),o=[];baRows.forEach((r,i)=>{const k=baGk(r);if(k===null){o.push([i]);return}
  if(!m.has(k)){m.set(k,[]);o.push(m.get(k))}m.get(k).push(i)});return o};
const baLead=g=>g.find(i=>baCanEd(baRows[i]))??g[0];
// a change made on the group card goes to every size of the item
const baSync=(i,nm)=>{const r=baRows[i];if(r.g===undefined)return;
  baRows.forEach(x=>{if(x===r||x.g!==r.g||!baCanEd(x))return;
    for(const k of ["cat","catN","type","newK","picked","brand","newB","flav","nameSet"])x[k]=r[k];
    if(nm||r.nameSet)x.name=r.name;else if(baReN(x)&&x.type)x.name=baName(x)})};
const baSub=r=>`<span class="badot" aria-hidden="true"></span><div class="bamain"><p class="bahd"><span class="bachip szc">${esc(r.size||"No size")}</span>${r.loose?'<span class="bachip t">Loose</span>':r.pkt?'<span class="bachip t">Packet</span>':""} <span class="bast">${{new:"New",upd:"In the shop · new prices",same:"In the shop · no change",maybe:""}[r.st]||""}</span></p><p class="bamt">${baPr(r)}</p></div>`;
const baGh=g=>{const r=baRows[baLead(g)];
  return`<div class="bamain"><p class="bahd"><b>${esc(r.name||r.raw.name||"No name")}</b> <span class="bachip n">${g.length} sizes</span></p>${g.every(i=>baRows[i].cur)?'<p class="bamt">Already in the shop</p>':baMeta(r)}</div>`};
const baGli=g=>{const L=baLead(g),r=baRows[L];
  return`<li class="bagrp" data-bg="${L}"><div class="batop bagh">${baGh(g)}</div><div class="baact">`+
  (baCanEd(r)?`<button type="button" class="baib" data-be="${L}" aria-expanded="${!!r.open}" aria-label="Change all sizes of ${esc(r.name)}">✎</button>`:"")+
  `</div>${baEd(r,L)}<ul class="basub">${g.map(i=>`<li class="barow sub s-${baRows[i].st}" data-bi="${i}"><div class="batop">${baSub(baRows[i])}</div><div class="baact"><button type="button" class="baib" data-bx="${i}" aria-label="Take ${esc(baRows[i].size||"this size")} off the list">×</button></div></li>`).join("")}</ul></li>`};
let baG=[];
const baDraw=()=>{baG=baGroups();baRows.forEach(r=>{delete r.g});
  $("baList").innerHTML=baG.map((g,n)=>{if(g.length<2)return baLi(baRows[g[0]],g[0]);
    const L=baRows[baLead(g)];if(g.some(i=>baRows[i].open))L.open=true;g.forEach(i=>{baRows[i].g=n;if(baRows[i]!==L)baRows[i].open=false});return baGli(g)}).join("");baSumDraw()};
// draw again, keeping the box that was being typed in
const baRedraw=()=>{const a=document.activeElement,d=a&&$("baList").contains(a)?a.dataset:null;baDraw();if(!d)return;
  const q=d.bk!==undefined?`[data-bk="${d.bk}"]`:d.bn!==undefined?`[data-bn="${d.bn}"]`:d.bf?`[data-bf="${d.bf}"][data-i="${d.i}"]`:d.be!==undefined?`[data-be="${d.be}"]`:"";
  if(q)$("baList").querySelector(q)?.focus()};
const baRow=i=>{const r=baRows[i];if(r.g!==undefined){baRedraw();return}
  const li=$("baList").querySelector(`[data-bi="${i}"]`);if(li)li.outerHTML=baLi(r,i)};
// after a change: every row again (a change can make two rows the same), without losing the box being typed in
const baRefresh=()=>{baEvalAll();if(JSON.stringify(baGroups())!==JSON.stringify(baG)){baRedraw();return}
  $("baList").querySelectorAll(".barow").forEach(li=>{const r=baRows[+li.dataset.bi];if(!r)return;const sub=li.classList.contains("sub");
    li.className="barow"+(sub?" sub":"")+" s-"+r.st;li.querySelector(".batop").innerHTML=sub?baSub(r):baTop(r)});
  $("baList").querySelectorAll(".bagrp").forEach(li=>{const g=baG.find(x=>x.includes(+li.dataset.bg));if(g)li.querySelector(".bagh").innerHTML=baGh(g)});baSumDraw()};
const BA_ST=[["new","new"],["upd","new prices"],["maybe","choose a kind"],["err","not added"],["same","no change"]];
const baSumDraw=()=>{
  const n=s=>baRows.filter(r=>r.st===s).length;
  $("baSum").innerHTML=BA_ST.filter(([s])=>n(s)).map(([s,t])=>`<span class="bas s-${s}"><span class="badot" aria-hidden="true"></span>${n(s)} ${t}</span>`).join("");
  const m=n("maybe"),g=n("new")+n("upd"),b=$("baGo");
  b.disabled=!!m||!g||baBusy;
  b.textContent=baBusy?"Adding…":m?`Choose a kind for ${m} row${m>1?"s":""}`:g?`Add ${g} item${g>1?"s":""}`:"Nothing to add"};

// ---------- open, check, add ----------
const baLoadLearn=()=>{if(!LIVE)return Promise.resolve();if(baLP)return baLP;
  return baLP=sapi("/admin/products/bulk",{get:true}).then(j=>{if(j.ok&&j.learn&&typeof j.learn==="object")baLearn=j.learn;else baLP=null})};
const baMode=out=>{$("baIn").hidden=out;$("baOut").hidden=!out;if(!out){$("baGo").disabled=false;$("baGo").textContent="Check the list"}};
const baMsg=t=>{$("baMsg").textContent=t||""};
const baCheck=async()=>{
  baMsg("");
  const rows=baParse($("baTxt").value);
  if(!rows.length){baMsg("Please paste the list first.");$("baTxt").focus();return}
  if(rows.length>BA_MAX){baMsg(`Up to ${BA_MAX} rows at a time. This list has ${rows.length}.`);return}
  $("baGo").disabled=true;await Promise.all([baLoadLearn(),loadCosts()]);
  const D=baDict(),B=baBrands();rows.forEach(r=>{if(r.raw.name)baRead(r,D,B);else{r.name="";r.size=r.raw.size}});baAuto(rows);
  baRows=rows;baEvalAll();baMode(true);baDraw();
  $("baBox").scrollIntoView({block:"start",behavior:"smooth"});$("baSum").focus()};
const baAdd=async()=>{
  baMsg("");
  if(baRows.some(r=>r.st==="maybe"))return;
  const go=baRows.filter(r=>r.st==="new"||r.st==="upd");if(!go.length)return;
  if(!LIVE){baMsg("This works on the real shop only.");return}
  const items=go.map(r=>r.cur?{id:r.id,cost:r.cost,old:r.old}
    :{name:r.name,size:r.size,cat:r.cat,catN:r.cat?"":r.catN,type:r.type,brand:r.brand,flav:r.flav,cost:r.cost,old:r.old,loose:r.loose,pkt:r.pkt});
  const learn=go.filter(r=>r.picked&&!r.cur&&r.cat&&r.how!=="flav"&&r.words.length>1).map(r=>[r.words,r.cat,r.type]);
  baBusy=true;baSumDraw();
  const j=await sapi("/admin/products/bulk",{items,learn,sec:apSec});
  baBusy=false;baSumDraw();
  if(!j.ok){
    const r=Number.isInteger(j.row)&&go[j.row],li=r&&$("baList").querySelector(`[data-bi="${baRows.indexOf(r)}"]`);
    // the server counts only the rows it was sent; say the line the admin pasted instead
    baMsg(r&&j.err?j.err.replace(/^Row \d+:/,`Row ${r.line}:`):j.err||"Something went wrong. Please try again.");
    $("baList").querySelectorAll(".hit").forEach(x=>x.classList.remove("hit"));
    if(li){li.classList.add("hit");li.scrollIntoView({block:"center"})}
    if(j.reload)liveLoad();return}
  if(j.cats)setCats(j.cats);
  (j.products||[]).forEach(liveProd);
  for(const k in j.costs||{})pcost[+k]=+j.costs[k]||0;
  for(const [w,c,t] of learn)baLearn[w]=[c,t];
  baClose();apF="all";$("apQ").value="";catsDrawn();
  toast((j.added?j.added+" added":"")+(j.added&&j.updated?", ":"")+(j.updated?j.updated+" updated":"")+" ✓")};
// ---------- a PDF list ----------
// A PDF made from Excel, Word or Google Sheets has its words in it: pdf.js (js/vendor/pdfjs, Mozilla,
// Apache-2.0) gives each word with its place on the page. Words on one height make a row, and a wide
// gap starts a new column. The rows go into the box as tab separated text and are checked as a paste.
// A photo or scanned PDF has no words, so it cannot be read here.
const BA_SRC=document.currentScript?.src||location.href;
let baPdfLib=null;
const baPdfLoad=()=>baPdfLib||(baPdfLib=import(new URL("vendor/pdfjs/pdf.min.mjs",BA_SRC).href).then(m=>{
  m.GlobalWorkerOptions.workerSrc=new URL("vendor/pdfjs/pdf.worker.min.mjs",BA_SRC).href;return m},e=>{baPdfLib=null;throw e}));
// one line typed as plain text: "Red dhal 1kg 290 340 Loose Dhal"
const BA_LINE=/^(.+?)\s+(\d+(?:\.\d+)?\s*(?:kg|g|gr|grams?|mg|ml|l|ltr|litres?|liters?|pcs?|pieces?|nos?|packs?|units?)\.?)\s+(?:rs\.?\s*)?(\d[\d,]*(?:\.\d+)?)(?:\/=|\/-)?\s+(?:rs\.?\s*)?(\d[\d,]*(?:\.\d+)?)(?:\/=|\/-)?(?:\s+(loose|packet|packed|pack))?(?:\s+(.+))?$/i;
// a heading over a part of the list: "CATEGORY 01" (the name may be on the next line), "Section: Rice"
const BA_SEC=/^(?:categor(?:y|ies)|section|group|dept\.?|department)\s*(?:no\.?\s*)?\d*\s*[:\-–.]?\s*(.*)$/i;
// words of a title, an address or a footer, not of a brand
const BA_TTL=/\b(price|prices|list|catalog|catalogue|page|tel|phone|mobile|hotline|date|address|invoice|quotation|total|thank)\b|@|www\.|https?:/i;
const BA_SZ1=new RegExp(BA_SZ.source,"i");
// a heading that is a category or a kind of the shop: its name for the 6th column ("BISCUITS" -> "Biscuits and snacks")
const baSect=(t,D)=>{
  const tk=s=>baToks(s).map(x=>x[1]),T=tk(t).filter(w=>w!=="and");if(!T.length)return"";
  const cl=catList(),ct=c=>tk(c.n).filter(w=>w!=="and");
  let c=cl.find(c=>ct(c).join(" ")===T.join(" ")||c.k.toLowerCase()===t.toLowerCase())||baCatLoose(T);if(c)return c.n;
  const d=D.get(tk(t).join(" "));if(d)return d.kind||(cl.find(y=>y.k===d.cat)||{}).n||"";
  c=cl.find(c=>T.every(w=>ct(c).includes(w)));return c?c.n:""};
const baBrandOf=(t,B)=>{const T=baToks(t).map(x=>x[1]).join(" "),b=T&&B.find(x=>x.t.join(" ")===T);return b?b.b:""};
// "MUNCHEE" -> "Munchee" ("MD" stays)
const baTitle=t=>t.replace(/[:\-–.]+$/,"").trim().split(/\s+/).map(w=>w.length>2&&w===w.toUpperCase()?w[0]+w.slice(1).toLowerCase():w).join(" ");
// one row in the order Name, Size, Buying price, Shop price, Loose/Packet, Kind
const baCanon=e=>{
  if(e.hdr&&e.cs.length>1){const o=["","","","","",""],ix={name:0,size:1,cost:2,old:3,tag:4,about:5};
    // each word goes under the heading it stands under (an empty cell has no words, so places count, not the order)
    e.cs.forEach((x,j)=>{let q=null,bo=0,bd=1e9;
      for(const h of e.hdr){const ov=Math.min(x.e,h.e)-Math.max(x.x,h.x);if(ov>bo){bo=ov;q=h}}
      if(!q)for(const h of e.hdr){const d=Math.abs(x.x+x.e-h.x-h.e);if(d<bd){bd=d;q=h}}
      const i=ix[q&&q.k];if(i!==undefined)o[i]=(o[i]+" "+e.c[j]).trim()});
    return o}
  let c=e.c;if(c.length>=5&&/^\d{1,4}\.?$/.test(c[0]))c=c.slice(1);   // a row number first
  if(c.length<5){const m=c.join(" ").match(BA_LINE);if(m)return m.slice(1).map(x=>x||"")}
  return c};
const baIsItem=r=>{const ok=v=>{v=baNum(v);return v!==null&&!Number.isNaN(v)};
  return /[a-z]/i.test(r[0]||"")&&(ok(r[2])||ok(r[3])||BA_SZ1.test(r[1]||""))};
const baPdfRows=async buf=>{
  const lib=await baPdfLoad();
  const task=lib.getDocument({data:buf,isEvalSupported:false}),items=[];let words=0;
  // what the headings above a row say: its brand and its category or kind
  const D=baDict(),B=baBrands(),titles=new Set();let hdr=null,brand="",sect="",wantCat=false,seen=false;
  try{const doc=await task.promise;
  for(let p=1;p<=doc.numPages;p++){let prev=null;
    const tc=await (await doc.getPage(p)).getTextContent();
    const its=tc.items.filter(it=>it.str&&it.str.trim()).map(it=>({s:it.str,x:it.transform[4],y:it.transform[5],w:it.width||0,
      h:Math.abs(it.transform[3])||it.height||10}));
    words+=its.length;
    // the words of one row stand on the same height (top of the page first)
    its.sort((a,b)=>b.y-a.y||a.x-b.x);const lines=[];
    for(const it of its){const L=lines.find(l=>Math.abs(l.y-it.y)<=Math.max(2,Math.min(l.h,it.h)*.45));
      if(L)L.it.push(it);else lines.push({y:it.y,h:it.h,it:[it]})}
    lines.sort((a,b)=>b.y-a.y);
    for(const L of lines){L.it.sort((a,b)=>a.x-b.x);const cells=[];let cur=null;
      for(const it of L.it){const gap=cur?it.x-cur.e:0;
        // a gap wider than about one letter is the next column
        if(cur&&gap<Math.max(1.5,it.h*.55)){cur.s+=(gap>it.h*.12&&!/\s$/.test(cur.s)&&!/^\s/.test(it.s)?" ":"")+it.s;cur.e=Math.max(cur.e,it.x+it.w)}
        else{cur={s:it.s,x:it.x,e:it.x+it.w};cells.push(cur)}}
      const cs=cells.map(x=>({...x,s:x.s.replace(/[\t\s]+/g," ").trim()})).filter(x=>x.s);if(!cs.length)continue;
      const c=cs.map(x=>x.s),txt=c.join(" "),nod=!/\d/.test(txt),h=baHead(c);
      // the heading row of a table: where each column is (a new table can have other places)
      if(h){hdr=cs.map((x,i)=>({x:x.x,e:x.e,k:Object.keys(h).find(k=>h[k]===i)||""}));seen=true;wantCat=false;prev=null;continue}
      // a long name in a narrow table cell goes on to a second line ("Elephant House" / "Cream soda"):
      // words with no number just under a row, in the same letter size, are added to the cell above them
      const under=nod&&prev&&!prev.split&&prev.y-L.y<=prev.h*2.6&&Math.abs(L.h-prev.h)<=prev.h*.2?cs.map(x=>prev.cs.findIndex(q=>x.x<q.e+2&&x.e>q.x-2)):[];
      if(under.length&&!under.includes(-1)){
        under.forEach((k,i)=>{prev.c[k]=(prev.c[k]+" "+cs[i].s).trim()});prev.y=L.y;continue}
      const e={c,cs,hdr:hdr&&cs.length>1?hdr:null,brand,sect};
      e.split=!e.hdr&&c.length<5&&BA_LINE.test(c.join(" "));
      if(baIsItem(baCanon(e))){items.push(e);seen=true;wantCat=false;prev={...e,y:L.y,h:L.h};prev.c=e.c=[...c];continue}
      prev=null;
      // not an item: a heading, a title or a page number
      const m=txt.match(BA_SEC);
      if(m){seen=true;brand="";const r=m[1].trim();if(r&&/[a-z]/i.test(r)){sect=baSect(r,D)||"Category: "+baTitle(r);wantCat=false}else{sect="";wantCat=true}continue}
      if(!nod||c.length>3)continue;
      // the line under "CATEGORY 01" is its name, unless it is a brand
      if(wantCat){wantCat=false;const s=baSect(txt,D);if(s||!baBrandOf(txt,B)){sect=s||"Category: "+baTitle(txt);continue}}
      const s=baSect(txt,D);if(s){sect=s;brand="";seen=true;continue}
      if(BA_GEN.test(txt.trim())){brand="";continue}
      const kb=baBrandOf(txt,B);if(kb){brand=kb;seen=true;continue}
      // the shop's name and other words at the top are a title, also when they come again on the next page
      const key=baToks(txt).map(x=>x[1]).join(" ");
      if(!seen){titles.add(key);continue}
      if(titles.has(key)||BA_TTL.test(txt)||baToks(txt).length>4)continue;
      brand=baTitle(txt)}}
  }finally{task.destroy()}
  // the brand goes before the name ("Munchee Super Cream Cracker") and the category or kind in the 6th column
  const rows=items.map(e=>{const r=[...baCanon(e)];while(r.length<6)r.push("");
    if(e.brand){const bt=" "+baToks(e.brand).map(x=>x[1]).join(" ")+" ";
      if(!(" "+baToks(r[0]).map(x=>x[1]).join(" ")+" ").includes(bt))r[0]=e.brand+" "+r[0]}
    if(e.sect&&!r[5].trim())r[5]=e.sect;
    return r});
  baPdfB=[...new Set(items.map(e=>e.brand).filter(Boolean))];
  return {rows,words}};
const baPdf=async f=>{
  if(f.size>15e6){baMsg("This PDF is too big. Please use a smaller list.");return}
  const t=$("baFileT"),was=t.textContent;t.textContent="Reading the PDF…";baMsg("");
  try{const {rows,words}=await baPdfRows(await f.arrayBuffer());
    if(!words){baMsg("This PDF has no words in it. It looks like a photo or a scan. Please use a PDF made from Excel or Word, or paste the list.");return}
    if(!rows.length){baMsg("No items were found in this PDF. Each row needs a name, size, buying price and shop price.");return}
    $("baTxt").value=rows.map(c=>c.join("\t")).join("\n");baCheck()}
  catch(e){baMsg(/password/i.test(e&&e.name||"")?"This PDF has a password. Please open it, save it without the password and try again.":"This PDF could not be read. Please paste the list or use a CSV file.")}
  finally{t.textContent=was}};

const baClose=()=>{baPdfB=[];$("baBox").hidden=true;$("baOpen").hidden=false;baRows=[];$("baList").innerHTML="";$("baTxt").value="";baMsg("");baMode(false);$("baOpen").focus()};

$("baOpen").addEventListener("click",()=>{baRows=[];baMsg("");baMode(false);$("baBox").hidden=false;$("baOpen").hidden=true;$("baTxt").focus();baLoadLearn();loadCosts()});
$("baCancel").addEventListener("click",baClose);
$("baBack").addEventListener("click",()=>{baMsg("");baMode(false);$("baTxt").focus()});
$("baGo").addEventListener("click",()=>{if($("baOut").hidden)baCheck();else baAdd()});
// the first paste is checked at once
$("baTxt").addEventListener("paste",()=>{if(!$("baTxt").value.trim())setTimeout(baCheck,0)});
$("baFile").addEventListener("change",e=>{const f=e.target.files[0];e.target.value="";if(!f)return;
  if(/\.pdf$/i.test(f.name)||f.type==="application/pdf"){baPdf(f);return}
  if(f.size>2e6){baMsg("This file is too big. Please use a smaller list.");return}
  const rd=new FileReader();rd.onload=()=>{baPdfB=[];$("baTxt").value=String(rd.result||"");baCheck()};rd.readAsText(f)});
$("baList").addEventListener("click",e=>{
  const ed=e.target.closest("[data-be]"),x=e.target.closest("[data-bx]");
  if(ed){const i=+ed.dataset.be;baRows[i].open=!baRows[i].open;baRow(i);
    const s=$("baList").querySelector(`[data-be="${i}"]`);if(baRows[i].open)$("baList").querySelector(`[data-bk="${i}"]`)?.focus();else s?.focus();return}
  if(x){const i=+x.dataset.bx;baRows.splice(i,1);baEvalAll();baDraw();
    const b=$("baList").querySelectorAll("[data-bx]");(b[Math.min(i,b.length-1)]||$("baBack")).focus()}});
$("baList").addEventListener("change",e=>{
  const t=e.target;
  if(t.dataset.bk!==undefined){const i=+t.dataset.bk,r=baRows[i],v=t.value,p=v.indexOf("|"),c=v.slice(0,p),k=v.slice(p+1);
    const nc=c.startsWith("~");r.cat=nc?"":c;r.catN=nc?c.slice(1):"";
    if(!v){r.cat="";r.catN="";r.type="";r.newK=false}
    else if(k==="+"){r.newK=true;   // the new kind's name starts as the typed name without the brand ("Kurakkan")
      r.type=r.how==="flav"?"":r.aboutK||baUp(r.brand&&r.name.startsWith(r.brand+" ")?r.name.slice(r.brand.length):r.name).slice(0,30)}
    else{const cc=!nc&&catList().find(y=>y.k===c);r.type=k;r.newK=!!k&&!(cc&&cc.t.includes(k));if(baReN(r)&&k)r.name=baName(r)}
    r.picked=true;baSync(i);const fo=baFlav(i);baEvalAll();if(fo)baRedraw();else baRow(i);baRefresh();
    $("baList").querySelector(r.newK?`[data-bn="${i}"]`:`[data-bk="${i}"]`)?.focus();return}
  if(t.dataset.bn!==undefined){const i=+t.dataset.bn,r=baRows[i];r.type=t.value.replace(/\s+/g," ").trim().slice(0,30);
    if(baReN(r)&&r.type){r.name=baName(r);const n=$("baList").querySelector(`[data-bf="name"][data-i="${i}"]`);if(n)n.value=r.name}
    baSync(i);if(baFlav(i)){baEvalAll();baRedraw()}baRefresh();return}
  if(t.dataset.bf){const i=+t.dataset.i,r=baRows[i],f=t.dataset.bf,v=t.value.replace(/\s+/g," ").trim();
    if(f==="name"){r.name=v;r.nameSet=true}
    else{r[f]=v;if(f==="brand")r.newB=false;
      if(baReN(r)){r.name=baName(r);const n=$("baList").querySelector(`[data-bf="name"][data-i="${i}"]`);if(n)n.value=r.name}}
    baSync(i,f==="name");baRefresh()}});
