/* server/src/seed.js
   The first products and settings. The server copies them into the database
   once (the first time it runs); after that the admin changes them in the shop
   admin pages. Same as the samples in js/data.js, js/home.js and js/shop.js. */

// the first categories: k = key (never changes), n = name, c = colour, t = the kinds of product in it.
// The admin changes them on the "Categories" admin tab (saved in kv "cats").
export const CATS = [
  { k: "hal", n: "Rice", c: "#b08a4e", t: ["Keeri samba", "Samba", "Nadu", "White raw rice", "Red raw rice", "Basmati"] },
  { k: "dhal", n: "Pulses", c: "#e39a2d", t: ["Dhal", "Green gram", "Chickpeas", "Soya meat", "Beans"] },
  { k: "kulubadu", n: "Spices", c: "#d9412f", t: ["Chilli pieces", "Chilli powder", "Curry powder", "Turmeric", "Pepper", "Cinnamon", "Curry leaves", "Urad dhal"] },
  { k: "seeni", n: "Oil, milk and sugar", c: "#e0a400", t: ["Coconut oil", "Vegetable oil", "Milk powder", "White sugar", "Brown sugar", "Butter", "Cheese"] },
  { k: "piti", n: "Flour", c: "#c7a77a", t: ["Wheat flour", "Semolina", "Gram flour", "Bread flour"] },
  { k: "sauce", n: "Sauces and taste", c: "#c2452d", t: ["Sauce", "Soy sauce", "Salt", "Vinegar", "Ajinomoto"] },
  { k: "biscuits", n: "Biscuits and snacks", c: "#9a5b2f", t: ["Cream crackers", "Marie biscuits", "Chocolate biscuits", "Wafers", "Rusks", "Papadam", "Noodles"] },
  { k: "drinks", n: "Drinks", c: "#2f7a45", t: ["Soft drinks", "Soda", "Milk drinks", "Tea and coffee", "Malt drinks"] },
  { k: "choc", n: "Chocolate", c: "#6b3a26", t: ["Dairy Milk", "KitKat", "Snickers / Twix", "Ferrero Rocher"] },
  { k: "home", n: "Household", c: "#3a7bbf", t: ["Soap", "Detergent", "Toothpaste", "Dishwash"] }
];
// old category keys -> new ones (databases from before the categories above)
export const OLD_CATS = { oil: "seeni", noodles: "biscuits", tea: "drinks" };
// the kind of each sample product (by name), for databases from before kinds
export const TYPE_OF = {
  "chilli powder": "Chilli powder", "curry powder (roasted)": "Curry powder", "turmeric powder": "Turmeric",
  "black pepper": "Pepper", "cinnamon sticks": "Cinnamon", "white sugar": "White sugar", "brown sugar": "Brown sugar",
  "instant noodles, 5 pack": "Noodles", "rice noodles": "Noodles", "samba rice": "Samba", "nadu rice": "Nadu",
  "red raw rice": "Red raw rice", "red dhal": "Dhal", "chickpeas": "Chickpeas", "green gram": "Green gram",
  "ceylon tea leaves": "Tea and coffee", "tea bags": "Tea and coffee", "coconut oil": "Coconut oil",
  "vegetable oil": "Vegetable oil", "cream crackers": "Cream crackers", "marie biscuits": "Marie biscuits"
};
export const SHAPES = ["bag", "box", "jar", "sack", "bottle"];

// [id, name, size, category, price, oldPrice, shape, popularity, description] (the kind comes from TYPE_OF)
export const PRODUCTS = [
  [1,"Chilli powder","100 g","kulubadu",220,0,"bag",9,"Hot and red, made from dried chillies. Good for curries and sambol."],
  [2,"Curry powder (roasted)","100 g","kulubadu",260,290,"bag",8,"Dark roasted curry powder for meat and fish curries."],
  [3,"Turmeric powder","50 g","kulubadu",150,0,"bag",6,"Bright yellow powder. Adds colour and taste to curries."],
  [4,"Black pepper","50 g","kulubadu",300,0,"jar",5,"Whole black pepper. Grind it fresh for a strong taste."],
  [5,"Cinnamon sticks","50 g","kulubadu",280,0,"jar",4,"Real Ceylon cinnamon. Use it in curries, rice and tea."],
  [6,"White sugar","1 kg","seeni",280,0,"bag",10,"Clean white sugar for tea, cakes and sweets."],
  [7,"Brown sugar","1 kg","seeni",340,370,"bag",5,"Soft brown sugar with a light caramel taste."],
  [8,"Instant noodles, 5 pack","5 × 74 g","biscuits",650,720,"box",9,"Five packs of quick noodles. Ready in 3 minutes."],
  [9,"Rice noodles","400 g","biscuits",360,0,"bag",4,"Thin rice noodles. Boil for a few minutes, then fry with vegetables."],
  [10,"Samba rice","5 kg","hal",1290,0,"sack",10,"Small grain samba rice. Great for everyday rice and curry."],
  [22,"Samba rice","1 kg","hal",270,0,"bag",7,"Small grain samba rice. Great for everyday rice and curry."],
  [11,"Nadu rice","5 kg","hal",1150,1240,"sack",8,"Soft white nadu rice for daily meals."],
  [12,"Red raw rice","1 kg","hal",240,0,"bag",6,"Healthy red rice with more fibre."],
  [13,"Red dhal","1 kg","dhal",380,0,"bag",9,"Red dhal (masoor). Cooks fast and soft. A daily favourite."],
  [14,"Chickpeas","500 g","dhal",320,0,"bag",5,"Dry chickpeas. Soak overnight, then boil."],
  [15,"Green gram","500 g","dhal",350,0,"bag",4,"Green gram (mung beans). Boil for a healthy breakfast or snack."],
  [16,"Ceylon tea leaves","200 g","drinks",520,0,"box",8,"Strong black tea from the Sri Lankan hills."],
  [17,"Tea bags","50 bags","drinks",480,540,"box",6,"50 tea bags. A cup of tea in one minute."],
  [18,"Coconut oil","1 L","seeni",750,0,"bottle",9,"Pure coconut oil for cooking and frying."],
  [19,"Vegetable oil","1 L","seeni",690,0,"bottle",6,"Light oil for frying and cooking."],
  [20,"Cream crackers","490 g","biscuits",480,0,"box",8,"Crispy crackers. Good with tea, butter or jam."],
  [21,"Marie biscuits","300 g","biscuits",320,350,"box",7,"Light, sweet biscuits for tea time."]
];

export const PACKS = [{"id":1,"name":"Monthly family pack","desc":"Rice, dhal, sugar, oil and spices for a family of 4.","items":[[10,2],[6,2],[13,2],[18,1],[1,1],[2,1],[16,1]],"img":""},{"id":2,"name":"Rice and curry pack","desc":"All you need to cook rice and curry every day.","items":[[11,2],[13,2],[14,1],[18,1],[2,2],[3,1],[1,1]],"img":""},{"id":3,"name":"Tea time pack","desc":"Tea, sugar and biscuits for home or office.","items":[[16,2],[17,1],[6,2],[7,1],[20,3],[21,3],[8,1]],"img":""}];

export const SITE = {"heroH":"Groceries delivered to your door.","heroP":"Spices, rice, sugar, noodles and more. You order, we deliver.","heroImg":"","hst":[],"freeOver":15000,"minOrder":5000,"wa":"","fest":"","ad":{"on":false,"img":"","h":"","p":"","go":"products","col":"lime","from":"","to":""},"evs":[]};

// delivery areas: a town's centre (lat/lng) and how far around it we deliver (km), around Marandagahamula
export const AREAS = [{"name":"Marandagahamula","fee":150,"days":1,"on":true,"lat":7.229001,"lng":79.988591,"km":3},{"name":"Palliyapitiya","fee":150,"days":1,"on":true,"lat":7.247749,"lng":79.983988,"km":3},{"name":"Dunagaha","fee":150,"days":1,"on":true,"lat":7.231281,"lng":79.973632,"km":3},{"name":"Hunumulla","fee":150,"days":1,"on":true,"lat":7.244822,"lng":79.998166,"km":3},{"name":"Divulapitiya","fee":150,"days":1,"on":true,"lat":7.224779,"lng":80.019931,"km":3}];

export const SLOTS = [{"name":"Morning","time":"9 am – 12 noon","on":true},{"name":"Afternoon","time":"12 – 4 pm","on":true},{"name":"Evening","time":"4 – 8 pm","on":true}];
