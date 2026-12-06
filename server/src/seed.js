/* server/src/seed.js
   The first products and settings. The server copies them into the database
   once (the first time it runs); after that the admin changes them in the shop
   admin pages. Same as the samples in js/data.js, js/home.js and js/shop.js. */

// category keys (CATS in js/data.js)
export const CATS = ["kulubadu","seeni","noodles","hal","dhal","tea","oil","biscuits"];
export const SHAPES = ["bag", "box", "jar", "sack", "bottle"];

// [id, name, size, category, price, oldPrice, shape, popularity, description]
export const PRODUCTS = [
  [1,"Chilli powder","100 g","kulubadu",220,0,"bag",9,"Hot and red, made from dried chillies. Good for curries and sambol."],
  [2,"Curry powder (roasted)","100 g","kulubadu",260,290,"bag",8,"Dark roasted curry powder for meat and fish curries."],
  [3,"Turmeric powder","50 g","kulubadu",150,0,"bag",6,"Bright yellow powder. Adds colour and taste to curries."],
  [4,"Black pepper","50 g","kulubadu",300,0,"jar",5,"Whole black pepper. Grind it fresh for a strong taste."],
  [5,"Cinnamon sticks","50 g","kulubadu",280,0,"jar",4,"Real Ceylon cinnamon. Use it in curries, rice and tea."],
  [6,"White sugar","1 kg","seeni",280,0,"bag",10,"Clean white sugar for tea, cakes and sweets."],
  [7,"Brown sugar","1 kg","seeni",340,370,"bag",5,"Soft brown sugar with a light caramel taste."],
  [8,"Instant noodles, 5 pack","5 × 74 g","noodles",650,720,"box",9,"Five packs of quick noodles. Ready in 3 minutes."],
  [9,"Rice noodles","400 g","noodles",360,0,"bag",4,"Thin rice noodles. Boil for a few minutes, then fry with vegetables."],
  [10,"Samba rice","5 kg","hal",1290,0,"sack",10,"Small grain samba rice. Great for everyday rice and curry."],
  [11,"Nadu rice","5 kg","hal",1150,1240,"sack",8,"Soft white nadu rice for daily meals."],
  [12,"Red raw rice","1 kg","hal",240,0,"bag",6,"Healthy red rice with more fibre."],
  [13,"Red dhal","1 kg","dhal",380,0,"bag",9,"Red dhal (masoor). Cooks fast and soft. A daily favourite."],
  [14,"Chickpeas","500 g","dhal",320,0,"bag",5,"Dry chickpeas. Soak overnight, then boil."],
  [15,"Green gram","500 g","dhal",350,0,"bag",4,"Green gram (mung beans). Boil for a healthy breakfast or snack."],
  [16,"Ceylon tea leaves","200 g","tea",520,0,"box",8,"Strong black tea from the Sri Lankan hills."],
  [17,"Tea bags","50 bags","tea",480,540,"box",6,"50 tea bags. A cup of tea in one minute."],
  [18,"Coconut oil","1 L","oil",750,0,"bottle",9,"Pure coconut oil for cooking and frying."],
  [19,"Vegetable oil","1 L","oil",690,0,"bottle",6,"Light oil for frying and cooking."],
  [20,"Cream crackers","490 g","biscuits",480,0,"box",8,"Crispy crackers. Good with tea, butter or jam."],
  [21,"Marie biscuits","300 g","biscuits",320,350,"box",7,"Light, sweet biscuits for tea time."]
];

export const PACKS = [{"id":1,"name":"Monthly family pack","desc":"Rice, dhal, sugar, oil and spices for a family of 4.","items":[[10,2],[6,2],[13,2],[18,1],[1,1],[2,1],[16,1]],"img":""},{"id":2,"name":"Rice and curry pack","desc":"All you need to cook rice and curry every day.","items":[[11,2],[13,2],[14,1],[18,1],[2,2],[3,1],[1,1]],"img":""},{"id":3,"name":"Tea time pack","desc":"Tea, sugar and biscuits for home or office.","items":[[16,2],[17,1],[6,2],[7,1],[20,3],[21,3],[8,1]],"img":""}];

export const SITE = {"heroH":"Groceries delivered to your door.","heroP":"Spices, rice, sugar, noodles and more. You order, we deliver.","heroImg":"","freeOver":15000,"ad":{"on":false,"img":"","h":"","p":"","go":"products","col":"lime","from":"","to":""},"ev":{"on":false,"img":"","h":"","p":"","go":"products","col":"yel","from":"","to":""}};

// delivery areas: a town's centre (lat/lng) and how far around it we deliver (km), around Marandagahamula
export const AREAS = [{"name":"Marandagahamula","fee":150,"days":1,"on":true,"lat":7.229001,"lng":79.988591,"km":3},{"name":"Palliyapitiya","fee":150,"days":1,"on":true,"lat":7.247749,"lng":79.983988,"km":3},{"name":"Dunagaha","fee":150,"days":1,"on":true,"lat":7.231281,"lng":79.973632,"km":3},{"name":"Hunumulla","fee":150,"days":1,"on":true,"lat":7.244822,"lng":79.998166,"km":3},{"name":"Divulapitiya","fee":150,"days":1,"on":true,"lat":7.224779,"lng":80.019931,"km":3}];

export const SLOTS = [{"name":"Morning","time":"9 am – 12 noon","on":true},{"name":"Afternoon","time":"12 – 4 pm","on":true},{"name":"Evening","time":"4 – 8 pm","on":true}];
