/* 1/12  js/data.js
   Products, categories, saved settings and small helpers.
   Change product names, sizes and prices in the list P below.
   All js files share the same names, so keep the order in index.html. */

const CATS={kulubadu:["Spices","#d9412f"],seeni:["Sugar","#e0a400"],noodles:["Noodles","#ef7d1a"],hal:["Rice","#b08a4e"],dhal:["Dhal","#e39a2d"],tea:["Tea","#2f7a45"],oil:["Oil","#c9a21a"],biscuits:["Biscuits","#9a5b2f"]};
// [id, name, size, category, price, oldPrice, shape, popularity]
const P=[
  [1,"Chilli powder","100 g","kulubadu",220,0,"bag",9],[2,"Curry powder (roasted)","100 g","kulubadu",260,290,"bag",8],[3,"Turmeric powder","50 g","kulubadu",150,0,"bag",6],[4,"Black pepper","50 g","kulubadu",300,0,"jar",5],[5,"Cinnamon sticks","50 g","kulubadu",280,0,"jar",4],
  [6,"White sugar","1 kg","seeni",280,0,"bag",10],[7,"Brown sugar","1 kg","seeni",340,370,"bag",5],
  [8,"Instant noodles, 5 pack","5 × 74 g","noodles",650,720,"box",9],[9,"Rice noodles","400 g","noodles",360,0,"bag",4],
  [10,"Samba rice","5 kg","hal",1290,0,"sack",10],[11,"Nadu rice","5 kg","hal",1150,1240,"sack",8],[12,"Red raw rice","1 kg","hal",240,0,"bag",6],
  [13,"Red dhal","1 kg","dhal",380,0,"bag",9],[14,"Chickpeas","500 g","dhal",320,0,"bag",5],[15,"Green gram","500 g","dhal",350,0,"bag",4],
  [16,"Ceylon tea leaves","200 g","tea",520,0,"box",8],[17,"Tea bags","50 bags","tea",480,540,"box",6],
  [18,"Coconut oil","1 L","oil",750,0,"bottle",9],[19,"Vegetable oil","1 L","oil",690,0,"bottle",6],
  [20,"Cream crackers","490 g","biscuits",480,0,"box",8],[21,"Marie biscuits","300 g","biscuits",320,350,"box",7]
].map(([id,name,size,cat,price,old,shape,pop])=>({id,name,size,cat,price,old,shape,pop}));
const DESC={1:"Hot and red, made from dried chillies. Good for curries and sambol.",2:"Dark roasted curry powder for meat and fish curries.",3:"Bright yellow powder. Adds colour and taste to curries.",4:"Whole black pepper. Grind it fresh for a strong taste.",5:"Real Ceylon cinnamon. Use it in curries, rice and tea.",6:"Clean white sugar for tea, cakes and sweets.",7:"Soft brown sugar with a light caramel taste.",8:"Five packs of quick noodles. Ready in 3 minutes.",9:"Thin rice noodles. Boil for a few minutes, then fry with vegetables.",10:"Small grain samba rice. Great for everyday rice and curry.",11:"Soft white nadu rice for daily meals.",12:"Healthy red rice with more fibre.",13:"Red dhal (masoor). Cooks fast and soft. A daily favourite.",14:"Dry chickpeas. Soak overnight, then boil.",15:"Green gram (mung beans). Boil for a healthy breakfast or snack.",16:"Strong black tea from the Sri Lankan hills.",17:"50 tea bags. A cup of tea in one minute.",18:"Pure coconut oil for cooking and frying.",19:"Light oil for frying and cooking.",20:"Crispy crackers. Good with tea, butter or jam.",21:"Light, sweet biscuits for tea time."};

// admin price changes and favorites (saved in this browser for the demo)
const ldj=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||"null")||d}catch(e){return d}};
const svj=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
// light mode is the default; the customer can switch to dark mode (saved in this browser)
{const th=localStorage.getItem("theme");if(th==="dark"||th==="light")document.documentElement.dataset.theme=th}
// home page settings (the admin changes them on the "Home page" admin tab)
const SITE_DEF={heroH:"Groceries delivered to your door.",heroP:"Spices, rice, sugar, noodles and more. You order, we deliver.",heroImg:"",freeOver:15000,minOrder:5000,ad:{on:false,img:"",h:"",p:"",go:"products",col:"lime",from:"",to:""},
  evs:[]};
let site=Object.assign({},SITE_DEF,ldj("site",{}));delete site.ann;
let pchg=ldj("pchg",{}),pold=ldj("pold",{}),pfav=ldj("pfav",[]),pout=ldj("pout",[]),pnew=ldj("pnew",[]);
// stock count: pstk = {id: how many are left} (a product not in the list is not counted)
// cost: pcost = {id: what the shop paid for one} (the admin only sees it)
let pstk=ldj("pstk",{}),pcost=ldj("pcost",{});
const stkOf=id=>{const v=pstk[+id];return v===undefined||v===null?null:+v};
// out of stock: the admin turned it off, or none are left
const isOut=id=>pout.includes(+id)||(stkOf(id)!==null&&stkOf(id)<=0);
// the most a customer can buy of one product
const maxQ=id=>{const s=stkOf(id);return s===null?MAXQ:Math.max(0,Math.min(MAXQ,s))};
// how much less than the shop price, in % (0 = no shop price shown)
const offP=p=>p.old>p.price?Math.max(1,Math.round((1-p.price/p.old)*100)):0;
// the shop price crossed out, and how much less we are
const wasHTML=(p,long)=>p.old?`<span class="was"><span class="sr">Shop price </span>${long?"Shop price ":""}<s>${rs(p.old)}</s> <b>${long?"You save "+offP(p)+"%":"-"+offP(p)+"%"}</b></span>`:"";
pnew.forEach(p=>{if(!P.some(x=>x.id===p.id))P.push(p)}); // products added by the admin
P.forEach(p=>{p.old0=p.id in pold?+pold[p.id]||0:p.old;const c=pchg[p.id];if(c&&c[0]>0)p.price=c[0];p.old=p.old0>p.price?p.old0:0});

const MAXQ=99; // max quantity per item
// the minimum order (the admin sets it on the "Home page" admin tab; 0 = no minimum)
const minO=()=>{const m=site.minOrder,v=+m;return m!=null&&m!==""&&Number.isInteger(v)&&v>=0?v:5000};
const $=id=>document.getElementById(id);
const rs=n=>"Rs "+n.toLocaleString("en-LK");
let cart={};try{cart=JSON.parse(localStorage.getItem("cart")||"{}")||{}}catch(e){cart={}}
// ready packs in the cart: [{id, name, items:[[productId, qty]]}]. The customer can add more of these items, but not less.
let cartPk=[];try{cartPk=JSON.parse(localStorage.getItem("cartPk")||"[]");if(!Array.isArray(cartPk))cartPk=[]}catch(e){cartPk=[]}
let cartDemo=false;
if(!Object.keys(cart).length&&ldj("authMode","")!=="server"){cart={6:1,13:2};cartDemo=true} // demo only: a sample pack
const st={cat:"all",offers:false,sort:"pop",q:""};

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
const ppic=p=>pimg[p.id]?`<img src="${pimg[p.id]}" alt="">`:pack(p.shape,CATS[p.cat][1]);

// category tiles on the home page: the drawing (or photo) of the most popular item in each category
const drawCats=()=>{$("cats").innerHTML=Object.entries(CATS).map(([k,[n,c]])=>{const top=P.filter(p=>p.cat===k).sort((a,b)=>b.pop-a.pop)[0];
  return`<a class="cat" href="#products" data-cat="${k}"><i style="${tint(c)}">${top?ppic(top):""}</i><span>${n}</span></a>`}).join("")};
drawCats();
