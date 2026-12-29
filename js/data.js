/* 1/13  js/data.js
   Products, categories, saved settings and small helpers.
   Change product names, sizes and prices in the list P below.
   All js files share the same names, so keep the order in index.html. */
// text into HTML, safely
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

// the categories, in shop order: key: [name, colour, kinds]. The admin changes them ("Products & prices" > "Categories").
// The real shop gets them from the server (js/live.js setCats). Same as server/src/seed.js.
const CATS={
  hal:["Rice","#b08a4e",["Keeri samba","Samba","Nadu","White raw rice","Red raw rice","Basmati"]],
  dhal:["Pulses","#e39a2d",["Dhal","Green gram","Chickpeas","Soya meat","Beans"]],
  kulubadu:["Spices","#d9412f",["Chilli pieces","Chilli powder","Curry powder","Turmeric","Pepper","Cinnamon","Curry leaves","Urad dhal"]],
  seeni:["Oil, milk and sugar","#e0a400",["Coconut oil","Vegetable oil","Milk powder","White sugar","Brown sugar","Butter","Cheese"]],
  piti:["Flour","#c7a77a",["Wheat flour","Semolina","Gram flour","Bread flour"]],
  sauce:["Sauces and taste","#c2452d",["Sauce","Soy sauce","Salt","Vinegar","Ajinomoto"]],
  biscuits:["Biscuits and snacks","#9a5b2f",["Cream crackers","Marie biscuits","Chocolate biscuits","Wafers","Rusks","Papadam","Noodles"]],
  drinks:["Drinks","#2f7a45",["Soft drinks","Soda","Milk drinks","Tea and coffee","Malt drinks"]],
  choc:["Chocolate","#6b3a26",["Dairy Milk","KitKat","Snickers / Twix","Ferrero Rocher"]],
  home:["Household","#3a7bbf",["Soap","Detergent","Toothpaste","Dishwash"]]
};
// old category keys (saved in some browsers) -> the new ones
const OLD_CATS={oil:"seeni",noodles:"biscuits",tea:"drinks"};
// put a new list of categories [{k, n, c, t, i, ti}] in CATS (same object, new order). i = the tile photo ("" = none), ti = {kind: its tile photo}, o = the kinds that open as their own page, x = the kinds whose items all show on the category page
const setCats=L=>{if(!Array.isArray(L)||!L.length)return;for(const k in CATS)delete CATS[k];L.forEach(c=>{CATS[c.k]=[c.n,c.c,Array.isArray(c.t)?c.t:[],typeof c.i==="string"?c.i:"",c.ti&&typeof c.ti==="object"?c.ti:{},typeof c.s==="string"?c.s:"",Array.isArray(c.o)?c.o:[],Array.isArray(c.x)?c.x:[]]})};
const catList=()=>Object.entries(CATS).map(([k,[n,c,t,i,ti,s,o,x]])=>({k,n,c,t:[...t],i:i||"",ti:{...(ti||{})},s:s||"",o:[...(o||[])],x:[...(x||[])]}));
// the shop sections: the round icons on the home page. Each category is in one section (admin: Categories and kinds).
// The list is made in the admin (Products & prices, Sections) and comes with the shop from the server: [{k, n, c, i, off}].
// k is saved with the category and never changes, i: a picture of SEC_IC, off: the icon is not on the home page.
const SEC_IC={
  basket:["Basket",'<path d="M4 10h16l-1.6 9.2a1 1 0 0 1-1 .8H6.6a1 1 0 0 1-1-.8z"/><path d="m8 10 3-6M16 10l-3-6M10 14v3M14 14v3"/>'],
  leaf:["Carrot",'<path d="M15.5 8.5C12 5.5 8 9 4 20c11-4 14.5-8 11.5-11.5z"/><path d="M15.5 8.5c0-2.5.5-4 2-5.5M15.5 8.5c2.5 0 4-.5 5.5-2M9.5 11l2 2M7.5 15l1.5 1.5"/>'],
  choc:["Chocolate",'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 3v18M5 9h14M5 15h14"/>'],
  sweet:["Sweet",'<circle cx="12" cy="12" r="4"/><path d="M8.6 10 4 8.2l.6 2.8L3 12.5l5.1.3M15.4 14l4.6 1.8-.6-2.8 1.6-1.5-5.1-.3"/>'],
  cake:["Cake",'<path d="M4 20v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7zM3 20h18"/><path d="M4 15c1.3 1.3 2.7 1.3 4 0s2.7-1.3 4 0 2.7 1.3 4 0 2.7-1.3 4 0M12 11V7M12 4v.01"/>'],
  cup:["Drink",'<path d="M6 8h12l-1.5 13h-9zM5 8h14M12 8l1.3-5H17M7 14h10"/>'],
  apple:["Fruit",'<path d="M12 8c-2-1.8-7-1.3-7 4 0 4 2.5 8 5 8 .8 0 1.2-.5 2-.5s1.2.5 2 .5c2.5 0 5-4 5-8 0-5.3-5-5.8-7-4z"/><path d="M12 8c0-2 .8-3.5 2.5-4.5"/>'],
  fish:["Fish",'<path d="M3 12c3-5 9-6 13-2l5-3.5v11L16 14c-4 4-10 3-13-2z"/><path d="M7.5 11.5v.01"/>'],
  pencil:["Pencil",'<path d="m4 20 1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="m14.5 6.5 3 3M5 16l3 3"/>'],
  umbrella:["Umbrella",'<path d="M3 12a9 9 0 0 1 18 0z"/><path d="M12 3v-.5M12 12v6.5a2 2 0 0 1-4 0"/>'],
  shoe:["Shoe",'<path d="M3 8v8.5A1.5 1.5 0 0 0 4.5 18h15a1.5 1.5 0 0 0 1.5-1.5c0-2-1.5-3-3.5-3.4-2.5-.6-4.5-2-5.5-5.1l-2 1.5C8 10.5 6 10 5 8z"/><path d="M3 15h18"/>'],
  bag:["Bag",'<path d="M5 8h14l1 12H4z"/><path d="M9 11V6.5a3 3 0 0 1 6 0V11"/>'],
  shirt:["Clothes",'<path d="M8.5 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5.5-3a3.5 3.5 0 0 1-7 0z"/>'],
  gift:["Gift",'<path d="M5 11v9h14v-9M3.5 7.5h17V11h-17zM12 7.5V20"/><path d="M12 7.5C10 3 6.5 3.5 7 5.8c.3 1.3 2 1.7 5 1.7zM12 7.5c2-4.5 5.5-4 5-1.7-.3 1.3-2 1.7-5 1.7z"/>'],
  ball:["Toys",'<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17M6 6c3.5 3 3.5 9 0 12M18 6c-3.5 3-3.5 9 0 12"/>'],
  baby:["Baby",'<path d="M8 9h8v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2zM9 9V7h6v2M10.5 7c0-2 .5-2 .5-3.5h2c0 1.5.5 1.5.5 3.5M8 13h3M8 16.5h3"/>'],
  soap:["Cleaning",'<path d="M9.5 10h5l2 3v7a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7zM10 10V6.5h4V10M10 6.5v-3h6.5l1 2.5M7.5 15.5h9"/>'],
  med:["Medicine",'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>'],
  home:["Home",'<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5M10 20v-5h4v5"/>'],
  phone:["Phone",'<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>'],
  tool:["Tools",'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>'],
  flower:["Flowers",'<circle cx="12" cy="8.5" r="1.8"/><path d="M12 6.7a2.2 2.2 0 1 1 1.8 1.8 2.2 2.2 0 1 1-1.8 1.8 2.2 2.2 0 1 1-1.8-1.8A2.2 2.2 0 1 1 12 6.7zM12 13v8M12 18.5c2.2 0 3.7-1 4.2-3"/>'],
  paw:["Pets",'<path d="M12 12c-2.5 0-4.5 3-4.5 5 0 1.5 1.2 2.2 2.5 2 1.3-.3 2.7-.3 4 0 1.3.2 2.5-.5 2.5-2 0-2-2-5-4.5-5z"/><circle cx="5.8" cy="11" r="1.4"/><circle cx="9.5" cy="7" r="1.4"/><circle cx="14.5" cy="7" r="1.4"/><circle cx="18.2" cy="11" r="1.4"/>'],
  star:["Star",'<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>'],
  box:["Box",'<path d="m12 3 8 4v10l-8 4-8-4V7z"/><path d="m4 7 8 4 8-4M12 11v10"/>']};
// the ones to begin with (the same list is in server/src/shop.js). t: the kinds a new category starts with.
// Cakes (sell) has the home bakers' cakes, not the shop's own products: those go in the other sections
const SEC_DEF=[
  {k:"grocery",n:"Grocery",c:"#1f8a4c",i:"basket"},
  {k:"veg",n:"Vegetables",c:"#d9741a",i:"leaf",t:["Carrot","Beans","Tomatoes","Potatoes","Big onions","Gotukola"]},
  {k:"choc",n:"Chocolate",c:"#7b4a2b",i:"choc"},
  {k:"cakes",n:"Cakes",c:"#c2417f",i:"cake",sell:1,off:1},
  {k:"books",n:"Books and pencils",c:"#2f6fc4",i:"pencil",t:["Exercise books","Pencils","Pens","Colours"]},
  {k:"shoes",n:"Shoes and bags",c:"#7a52c7",i:"umbrella",t:["Shoes","Slippers","Bags","Umbrellas"],off:1}];
// SECS: all of them (i = the drawing, ic = its name), PSECS: the ones for the shop's own products
const SECS=[],PSECS=[];
const setSecs=L=>{if(!Array.isArray(L)||!L.some(s=>s&&s.k==="grocery"))return;
  const o=[];L.forEach(s=>{if(!s||!/^[a-z0-9]{1,20}$/.test(s.k)||o.some(x=>x.k===s.k))return;
    const d=SEC_DEF.find(x=>x.k===s.k)||{},ic=Array.isArray(SEC_IC[s.i])?s.i:"box";
    o.push({k:s.k,n:String(s.n||d.n||s.k),c:/^#[0-9a-f]{6}$/i.test(s.c)?s.c:"#3a7bbf",ic,i:SEC_IC[ic][1],off:s.off?1:0,sell:d.sell||0,t:d.t||[]})});
  SECS.splice(0,SECS.length,...o);PSECS.splice(0,PSECS.length,...o.filter(s=>!s.sell))};
setSecs(SEC_DEF);
const secSvg=i=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${i}</svg>`;
// the section of a category; none chosen yet: a category with the key or the first name of a section goes there, the others are Grocery
const secOf=k=>{const s=CATS[k]&&CATS[k][5],d=SEC_DEF.find(x=>x.k===k||x.n.toLowerCase().replace(/[^a-z]/g,"")===k);
  return(PSECS.find(x=>x.k===s)||(d&&PSECS.find(x=>x.k===d.k))||{k:"grocery"}).k};
// the categories of one section that have products
const secCats=s=>Object.keys(CATS).filter(k=>secOf(k)===s&&P.some(p=>p.cat===k));
// One product = one size. Products of the same category, kind and brand (or name) are shown as one card with size buttons.
// [id, name, size, category, price, oldPrice, shape, popularity, kind]
const P=[
  [1,"Chilli powder","100 g","kulubadu",220,0,"bag",9,"Chilli powder"],[2,"Curry powder (roasted)","100 g","kulubadu",260,290,"bag",8,"Curry powder"],[3,"Turmeric powder","50 g","kulubadu",150,0,"bag",6,"Turmeric"],[4,"Black pepper","50 g","kulubadu",300,0,"jar",5,"Pepper"],[5,"Cinnamon sticks","50 g","kulubadu",280,0,"jar",4,"Cinnamon"],
  [6,"White sugar","1 kg","seeni",280,0,"bag",10,"White sugar"],[7,"Brown sugar","1 kg","seeni",340,370,"bag",5,"Brown sugar"],
  [8,"Instant noodles, 5 pack","5 × 74 g","biscuits",650,720,"box",9,"Noodles"],[9,"Rice noodles","400 g","biscuits",360,0,"bag",4,"Noodles"],
  [10,"Samba rice","5 kg","hal",1290,0,"sack",10,"Samba"],[22,"Samba rice","1 kg","hal",270,0,"bag",7,"Samba"],[11,"Nadu rice","5 kg","hal",1150,1240,"sack",8,"Nadu"],[12,"Red raw rice","1 kg","hal",240,0,"bag",6,"Red raw rice"],
  [13,"Red dhal","1 kg","dhal",380,0,"bag",9,"Dhal"],[14,"Chickpeas","500 g","dhal",320,0,"bag",5,"Chickpeas"],[15,"Green gram","500 g","dhal",350,0,"bag",4,"Green gram"],
  [16,"Ceylon tea leaves","200 g","drinks",520,0,"box",8,"Tea and coffee"],[17,"Tea bags","50 bags","drinks",480,540,"box",6,"Tea and coffee"],
  [18,"Coconut oil","1 L","seeni",750,0,"bottle",9,"Coconut oil"],[19,"Vegetable oil","1 L","seeni",690,0,"bottle",6,"Vegetable oil"],
  [20,"Cream crackers","490 g","biscuits",480,0,"box",8,"Cream crackers"],[21,"Marie biscuits","300 g","biscuits",320,350,"box",7,"Marie biscuits"]
].map(([id,name,size,cat,price,old,shape,pop,type])=>({id,name,size,cat,price,old,shape,pop,type,brand:""}));
const DESC={22:"Small grain samba rice. Great for everyday rice and curry.",1:"Hot and red, made from dried chillies. Good for curries and sambol.",2:"Dark roasted curry powder for meat and fish curries.",3:"Bright yellow powder. Adds colour and taste to curries.",4:"Whole black pepper. Grind it fresh for a strong taste.",5:"Real Ceylon cinnamon. Use it in curries, rice and tea.",6:"Clean white sugar for tea, cakes and sweets.",7:"Soft brown sugar with a light caramel taste.",8:"Five packs of quick noodles. Ready in 3 minutes.",9:"Thin rice noodles. Boil for a few minutes, then fry with vegetables.",10:"Small grain samba rice. Great for everyday rice and curry.",11:"Soft white nadu rice for daily meals.",12:"Healthy red rice with more fibre.",13:"Red dhal (masoor). Cooks fast and soft. A daily favourite.",14:"Dry chickpeas. Soak overnight, then boil.",15:"Green gram (mung beans). Boil for a healthy breakfast or snack.",16:"Strong black tea from the Sri Lankan hills.",17:"50 tea bags. A cup of tea in one minute.",18:"Pure coconut oil for cooking and frying.",19:"Light oil for frying and cooking.",20:"Crispy crackers. Good with tea, butter or jam.",21:"Light, sweet biscuits for tea time."};

// admin price changes and favorites (saved in this browser for the demo)
const ldj=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||"null")||d}catch(e){return d}};
const svj=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
// light mode is the default; the customer can switch to dark mode (saved in this browser)
{const th=localStorage.getItem("theme");if(th==="dark"||th==="light")document.documentElement.dataset.theme=th}
// home page settings (the admin changes them on the "Home page" admin tab)
const SITE_DEF={heroH:"Groceries delivered to your door.",heroP:"Spices, rice, sugar, noodles and more. You order, we deliver.",heroImg:"",hst:[],freeOver:15000,minOrder:5000,wa:"",fest:"",ad:{on:false,img:"",h:"",p:"",go:"products",col:"lime",from:"",to:""},
  evs:[]};
// a Sri Lankan mobile number as 07XXXXXXXX; "" when empty, null when it is not a mobile number
const waNum=v=>{let d=String(v??"").replace(/\D/g,"");if(!d)return"";if(d.startsWith("94"))d="0"+d.slice(2);else if(d.length===9)d="0"+d;return/^07\d{8}$/.test(d)?d:null};
let site=Object.assign({},SITE_DEF,ldj("site",{}));delete site.ann;
let pchg=ldj("pchg",{}),pold=ldj("pold",{}),pshw=ldj("pshw",{}),pfav=ldj("pfav",[]),pout=ldj("pout",[]),pnew=ldj("pnew",[]);
// stock count: pstk = {id: how many are left} (a product not in the list is not counted)
// cost: pcost = {id: what the shop paid for one} (the admin only sees it)
let pstk=ldj("pstk",{}),pcost=ldj("pcost",{});
const stkOf=id=>{const v=pstk[+id];return v===undefined||v===null?null:+v};
// out of stock: the admin turned it off, or none are left
const isOut=id=>pout.includes(+id)||(stkOf(id)!==null&&stkOf(id)<=0);
// the most a customer can buy of one product
const maxQ=id=>{const s=stkOf(id);return s===null?MAXQ:Math.max(0,Math.min(MAXQ,s))};
// how much less than the shop price, in % (0 = no shop price shown). Only the "% OFF" tag on the photo uses it.
const offP=p=>p.old>p.price?Math.max(1,Math.round((1-p.price/p.old)*100)):0;
// the "% OFF" tag on the photo: off when the admin hid it on this product
const offTag=p=>p.nooff?0:offP(p);
// the crossed price customers see (0 = none): the one the admin typed, else the shop price.
// Shown on every product cheaper than it, even when the admin hid the % OFF tag.
const wasOf=p=>{const w=+p.shown||+p.old0||0;return w>p.price?w:0};
// the shop price crossed out (no % here: the user wants only the price)
const wasHTML=(p,long)=>p.old?`<span class="was"><span class="sr">Shop price </span>${long?"Shop price ":""}<s>${rs(p.old)}</s></span>`:"";
// demo: sections, categories, and the category, kind and brand of products, changed by the admin (saved in this browser)
setSecs(ldj("secs",null));setCats(ldj("cats",null));
let ptb=ldj("ptb",{});
pnew.forEach(p=>{if(OLD_CATS[p.cat])p.cat=OLD_CATS[p.cat];if(!P.some(x=>x.id===p.id))P.push(p)}); // products added by the admin
P.forEach(p=>{const t=ptb[p.id];if(t){p.cat=t[0];p.type=t[1];p.brand=t[2];if(t[3])p.size=t[3]}p.type=p.type||"";p.brand=p.brand||"";if(!CATS[p.cat])p.cat=Object.keys(CATS)[0]});
// demo: pshw = {id: [crossed price, 1 = % OFF hidden]}
P.forEach(p=>{p.old0=p.id in pold?+pold[p.id]||0:p.old;const c=pchg[p.id];if(c&&c[0]>0)p.price=c[0];const s=pshw[p.id];p.shown=s?+s[0]||0:0;p.nooff=!!(s&&s[1]);p.old=wasOf(p)});
// demo: ploo = {id: colour of the "Loose" tag on the photo} (1 = yellow, 2 = red, 3 = blue)
let ploo=ldj("ploo",{});if(Array.isArray(ploo))ploo={};P.forEach(p=>{p.loose=+ploo[p.id]||0});
// demo: ppkt = {id: colour of the "Packet" tag on the photo}. One tag at a time: Loose or Packet.
let ppkt=ldj("ppkt",{});if(Array.isArray(ppkt))ppkt={};P.forEach(p=>{p.pkt=p.loose?0:+ppkt[p.id]||0});
// demo: pflv = {id: flavour} ("" = none), e.g. Chicken
let pflv=ldj("pflv",{});if(Array.isArray(pflv))pflv={};P.forEach(p=>{p.flav=String(p.id in pflv?pflv[p.id]:p.flav||"")});

const MAXQ=99; // max quantity per item
// the minimum order (the admin sets it on the "Home page" admin tab; 0 = no minimum)
const minO=()=>{const m=site.minOrder,v=+m;return m!=null&&m!==""&&Number.isInteger(v)&&v>=0?v:5000};
const $=id=>document.getElementById(id);
const rs=n=>"Rs "+n.toLocaleString("en-LK");
// wallet money is kept in cents (100 = Rs 1)
const rsC=c=>"Rs "+(c/100).toLocaleString("en-LK",{minimumFractionDigits:c%100?2:0,maximumFractionDigits:2});
// real shop: the customer share is on (products then carry p.wal = wallet cents for one)
let shareOn=false;
// the customer's wallet balance in cents (real shop; null = not loaded yet)
let wBal=null;
// "+Rs 1 to wallet" under a price: money back to the customer's wallet when the order is delivered (real shop)
const walTag=(p,long)=>shareOn&&p.wal>0?`<span class="wtag">${long?rsC(p.wal)+" back to your wallet for each one":"+"+rsC(p.wal)+" to wallet"}</span>`:"";
let cart={};try{cart=JSON.parse(localStorage.getItem("cart")||"{}")||{}}catch(e){cart={}}
// ready packs in the cart: [{id, name, items:[[productId, qty]]}]. The customer can add more of these items, but not less.
let cartPk=[];try{cartPk=JSON.parse(localStorage.getItem("cartPk")||"[]");if(!Array.isArray(cartPk))cartPk=[]}catch(e){cartPk=[]}
let cartDemo=false;
if(!Object.keys(cart).length&&ldj("authMode","")!=="server"){cart={6:1,13:2};cartDemo=true} // demo only: a sample pack
const st={sec:"",cat:"all",type:"",offers:false,sort:"pop",q:""}; // sec: the section the customer opened ("" = the whole shop)
// the sizes of one product: same category, kind and brand (no brand: same name). gsel: the size each card shows
const gkey=p=>p.cat+"|"+(p.type||"")+"|"+(p.brand||p.name).toLowerCase()+(!p.brand&&p.loose?"|loose":"");
// one flavour of a brand (the sizes of one card): the brand group + the flavour
const fkey=p=>gkey(p)+"|"+(p.flav||"").toLowerCase();
// the name with its flavour (unless the name has it already)
const fullN=p=>p.flav&&!p.name.toLowerCase().includes(p.flav.toLowerCase())?p.name+" "+p.flav:p.name;
// the same product: same name, size and flavour, and both loose or both not (a loose one and a packed one can share a name)
const sameNS=(x,n,s,lo,fl)=>fullN(x).toLowerCase()===fullN({name:n,flav:fl}).toLowerCase()&&x.size.toLowerCase()===s.toLowerCase()&&!!x.loose===!!lo;
// a product with a kind and no brand that is not loose: a "No brand" tag on its photo
// the hang tag on the photo, top right: Loose or Packet
const ltagH=p=>p.loose?`<span class="ltag c${p.loose}">Loose</span>`:p.pkt?`<span class="ltag c${p.pkt}">Packet</span>`:"";
const nbTag=p=>!p.brand&&p.type&&!p.loose?`<span class="nbtag">No brand</span>`:"";
const sizesOf=(p,L=P)=>{const k=fkey(p);return L.filter(x=>fkey(x)===k).sort((a,b)=>a.price-b.price||a.id-b.id)};
let gsel={};

const pack=(shape,c)=>{
  const lab='fill="#fff" opacity=".92"';
  if(shape==="bottle")return`<svg viewBox="0 0 100 100"><ellipse cx="50" cy="94" rx="22" ry="4" fill="#000" opacity=".12"/><rect x="43" y="6" width="14" height="12" rx="3" fill="#1b1d1a" opacity=".75"/><path d="M40 18h20l4 12v58a6 6 0 0 1-6 6H42a6 6 0 0 1-6-6V30z" fill="${c}"/><rect x="38" y="44" width="24" height="26" rx="3" ${lab}/><rect x="40" y="22" width="5" height="64" rx="2.5" fill="#fff" opacity=".25"/></svg>`;
  if(shape==="box")return`<svg viewBox="0 0 100 100"><ellipse cx="50" cy="94" rx="32" ry="4" fill="#000" opacity=".12"/><path d="M20 20h52l8 8v64H20z" fill="${c}"/><path d="M72 20l8 8H72z" fill="#000" opacity=".2"/><rect x="28" y="40" width="44" height="26" rx="4" ${lab}/><rect x="20" y="20" width="6" height="72" fill="#fff" opacity=".2"/></svg>`;
  if(shape==="jar")return`<svg viewBox="0 0 100 100"><ellipse cx="50" cy="94" rx="26" ry="4" fill="#000" opacity=".12"/><rect x="30" y="14" width="40" height="12" rx="3" fill="#1b1d1a" opacity=".75"/><rect x="26" y="26" width="48" height="66" rx="10" fill="${c}"/><rect x="30" y="46" width="40" height="24" rx="3" ${lab}/><rect x="31" y="30" width="6" height="56" rx="3" fill="#fff" opacity=".25"/></svg>`;
  if(shape==="sack")return`<svg viewBox="0 0 100 100"><ellipse cx="50" cy="94" rx="34" ry="5" fill="#000" opacity=".12"/><path d="M28 14h44l-4 8c10 10 14 30 12 66H20c-2-36 2-56 12-66z" fill="${c}"/><path d="M30 14h40" stroke="#000" stroke-opacity=".25" stroke-width="4"/><rect x="30" y="46" width="40" height="26" rx="4" ${lab}/></svg>`;
  return`<svg viewBox="0 0 100 100"><ellipse cx="50" cy="94" rx="28" ry="4" fill="#000" opacity=".12"/><path d="M28 10h44l4 8-2 72H26l-2-72z" fill="${c}"/><path d="M28 10h44l2 6H26z" fill="#000" opacity=".2"/><rect x="32" y="40" width="36" height="28" rx="4" ${lab}/><rect x="29" y="20" width="5" height="66" rx="2.5" fill="#fff" opacity=".22"/></svg>`;
};
const tint=c=>`background:color-mix(in srgb,${c} 14%,transparent)`;
// product photos added by the admin (falls back to the drawing)
let pimg={};try{pimg=JSON.parse(localStorage.getItem("pimg")||"{}")||{}}catch(e){pimg={}}
// no photo: the photo of another size of the same product, else a drawing
const ppic=p=>{const im=pimg[p.id]||pimg[(sizesOf(p).find(x=>pimg[x.id])||{}).id];return im?`<img src="${im}" alt="">`:pack(p.shape,CATS[p.cat][1])};

// the section icons under the big green box: the ones the admin has On, also one with nothing in it yet
const drawSecs=()=>{const L=SECS.filter(s=>!s.off);$("secs").hidden=!L.length;$("secs").classList.toggle("many",L.length>5);
  $("secs").innerHTML=L.map(s=>`<a class="sec" href="${s.sell?"#cakes":"#products"}"${s.sell?"":` data-sec="${s.k}"`} style="--c:${s.c}"><i aria-hidden="true">${secSvg(s.i)}</i><b>${esc(s.n)}</b></a>`).join("")};
// category tiles on the home page: the photo the admin chose, else the drawing (or photo) of the most popular item in each category
// customers only see categories that have products (a new, empty category stays hidden until it has one)
const drawCats=()=>{$("cats").innerHTML=Object.entries(CATS).filter(([k])=>P.some(p=>p.cat===k)).map(([k,[n,c,,im]])=>{const top=P.filter(p=>p.cat===k).sort((a,b)=>b.pop-a.pop)[0];
  return`<a class="cat" href="#products" data-cat="${k}"><i style="${tint(c)}">${im?`<img src="${im}" alt="">`:top?ppic(top):""}</i><span>${n}</span></a>`}).join("");drawSecs()};
drawCats();
