/* js/lang.js
   English / සිංහල for the customer pages (English is the main language).
   The other js files write English as before. When Sinhala is on, this file
   watches the page and swaps each English text for its Sinhala text from the
   list below (SI). Admin and driver pages, product names, category and brand
   names are not changed.
   - The choice is kept on this phone/PC ("lang"), and on the account
     (Auth.setLang -> POST /api/lang) when the customer is logged in.
   - A new login with no language yet shows the "Choose your language" popup.
   To change a Sinhala word: find the English text in SI and change the right side.
   {0} {1} are numbers or money (Rs 1,250), put back as they are. */

const Lang=(()=>{
  const SI={
    // ----- header, menu, bottom tabs -----
    "Open menu":"මෙනුව අරින්න","Close menu":"මෙනුව වහන්න","Close":"වහන්න","Menu":"මෙනුව",
    "Search for dhal, sugar, noodles…":"පරිප්පු, සීනි, නූඩ්ල්ස් හොයන්න…","Search products":"බඩු හොයන්න",
    "Dark mode":"අඳුරු පාට","My pack":"මගේ පැක් එක","My profile":"මගේ ප්‍රොෆයිල් එක","Log in":"ලොග් වෙන්න","Log out":"ලොග් අවුට්",
    "Home":"ගෙදර","All products":"ඔක්කොම බඩු","Products":"බඩු","Offers":"ඕෆර්ස්","My orders":"මගේ ඕඩර්","Help":"උදව්",
    "My profile & addresses":"ප්‍රොෆයිල් එක සහ ලිපින","We deliver around Marandagahamula":"අපි මරඳගහමුල අවට ගෙනත් දෙනවා",
    "Orders":"ඕඩර්","Pack":"පැක් එක","Account":"ගිණුම","Bottom":"පහළ","Main":"ප්‍රධාන","Home page":"මුල් පිටුව",

    // ----- home -----
    "Groceries delivered to your door.":"ගෙදරටම බඩු ගෙනත් දෙනවා.",
    "Spices, rice, sugar, noodles and more. You order, we deliver.":"කුළුබඩු, හාල්, සීනි, නූඩ්ල්ස් සහ තව ගොඩක්. ඔයා ඕඩර් කරන්න, අපි ගෙනත් දෙන්නම්.",
    "Shop now":"දැන්ම ගන්න","See offers":"ඕෆර්ස් බලන්න","Shop":"බඩු ගන්න","See all":"ඔක්කොම බලන්න","See":"බලන්න",
    "Shop by category":"වර්ග අනුව බලන්න","Popular products":"ජනප්‍රිය බඩු","Popular":"ජනප්‍රිය",
    "Ready packs":"රෙඩි පැක්","Ready pack":"රෙඩි පැක්","See items":"බඩු බලන්න",
    "Add a full pack in one tap, or tap See items to change the amounts first.":"එක ටැප් එකෙන් මුළු පැක් එකම දාන්න, නැත්නම් ප්‍රමාණ වෙනස් කරන්න \"බඩු බලන්න\" ටැප් කරන්න.",
    "Free delivery":"නොමිලේ ඩිලිවරි","On orders over {0}":"{0}ට වැඩි ඕඩර් වලට","Save up to {0}% this week":"මේ සතියේ {0}% දක්වා ඉතුරු කරන්න",
    "Min. order {0}":"අවම ඕඩර් එක {0}","No minimum order":"අවම ඕඩර් සීමාවක් නෑ",
    "Where we deliver":"අපි ගෙනත් දෙන තැන්","We deliver to homes in and near these towns. You see the delivery fee at checkout.":"මේ නගර වල සහ ඒ අවට ගෙවල් වලට අපි ගෙනත් දෙනවා. ඩිලිවරි ගාස්තුව ඕඩර් කරනකොට පෙනෙයි.",
    "Welcome to Kadamalla!":"කඩමල්ලට සාදරයෙන් පිළිගන්නවා!",
    "Track my order":"මගේ ඕඩර් එක බලන්න","See where your order is. We also send each update to your WhatsApp.":"ඔයාගේ ඕඩර් එක කොහෙද ඉන්නේ කියලා බලන්න. හැම අප්ඩේට් එකක්ම ඔයාගේ WhatsApp එකටත් එවනවා.",
    "Order status":"ඕඩර් එකේ තත්ත්වය",
    // statuses
    "Placed":"ඕඩර් කළා","Packing":"පැක් කරනවා","On the way":"එන ගමන්","Delivered":"ලැබුණා","Cancelled":"අවලංගුයි",

    // ----- product cards, product popup, ready pack popup -----
    "Add":"දාන්න","Added":"දැම්මා","New":"අලුත්","Best seller":"වැඩිපුරම විකිණෙන","Out of stock":"ස්ටොක් නෑ",
    "{0}% OFF":"{0}% අඩුයි","{0} in pack":"පැක් එකේ {0}","Choose size":"සයිස් එක තෝරන්න","Choose brand":"බ්‍රෑන්ඩ් එක තෝරන්න",
    "{0} brand · from {1}":"බ්‍රෑන්ඩ් {0} · {1} සිට","{0} brands · from {1}":"බ්‍රෑන්ඩ් {0} · {1} සිට","from {0}":"{0} සිට",
    "One more":"තව එකක්","One less":"එකක් අඩු කරන්න","Add one":"එකක් දාන්න","Remove one":"එකක් අයින් කරන්න",
    "How many to add?":"කීයක් දාන්නද?","Add to pack · {0}":"පැක් එකට දාන්න · {0}","Add to pack":"පැක් එකට දාන්න",
    "You already have {0} in your pack.":"ඔයාගේ පැක් එකේ දැනටමත් {0}ක් තියෙනවා.",
    "Pack total after this":"මේකත් එක්ක පැක් එකේ මුළු ගාණ","Your pack total after this":"මේකත් එක්ක ඔයාගේ පැක් එකේ මුළු ගාණ",
    "After this, add {0} more to place your order.":"මේකෙන් පස්සේ ඕඩර් කරන්න තව {0}ක බඩු දාන්න.",
    "Your pack will be ready to order.":"ඔයාගේ පැක් එක ඕඩර් කරන්න ලෑස්ති වෙයි.",
    "Sorry, this item is out of stock right now.":"සමාවෙන්න, මේ බඩුව දැන් ස්ටොක් නෑ.","Sorry, this item is out of stock.":"සමාවෙන්න, මේ බඩුව ස්ටොක් නෑ.",
    "Sorry, only {0} left of this item.":"සමාවෙන්න, මේ බඩුවෙන් ඉතුරු {0}යි.",
    "In this pack":"මේ පැක් එකේ","Items in this pack":"මේ පැක් එකේ බඩු","This pack":"මේ පැක් එක",
    "{0} products · {1} items · {2}":"බඩු වර්ග {0} · අයිතම {1} · {2}","{0} products · {1} items":"බඩු වර්ග {0} · අයිතම {1}",
    "+ Add pack":"+ පැක් එක දාන්න","+{0} to wallet":"වොලට් එකට +{0}","Shop price":"කඩේ මිල","Kadamalla home":"කඩමල්ල මුල් පිටුව",
    "Add pack · {0}":"පැක් එක දාන්න · {0}","Add at least one item":"අඩුම තරමේ එක බඩුවක්වත් දාන්න","Not added":"දැම්මේ නෑ",
    "Reset amounts":"ප්‍රමාණ මුල ඉඳන්","{0} out of stock (not added)":"{0}ක් ස්ටොක් නෑ (දැම්මේ නෑ)",
    "Sorry, the items in this pack are out of stock.":"සමාවෙන්න, මේ පැක් එකේ බඩු ස්ටොක් නෑ.",
    "This is a ready pack: use + to add more of any item. You can't take items out of the pack.":"මේක රෙඩි පැක් එකක්: ඕනම බඩුවක් තව දාන්න + ඔබන්න. පැක් එකෙන් බඩු අයින් කරන්න බෑ.",
    "You can add up to 10 ready packs in one order.":"එක ඕඩර් එකකට රෙඩි පැක් 10ක් දක්වා දාන්න පුළුවන්.",
    "You can add up to {0} ready packs in one order.":"එක ඕඩර් එකකට රෙඩි පැක් {0}ක් දක්වා දාන්න පුළුවන්.",
    "Monthly family pack":"මාසෙට පවුලේ පැක් එක","Rice and curry pack":"බත් කරි පැක් එක","Tea time pack":"තේ වෙලාවේ පැක් එක",
    "Rice, dhal, sugar, oil and spices for a family of 4.":"හතර දෙනෙක්ගේ පවුලකට හාල්, පරිප්පු, සීනි, තෙල් සහ කුළුබඩු.",
    "All you need to cook rice and curry every day.":"හැමදාම බත් කරි උයන්න ඕන ඔක්කොම.",
    "Tea, sugar and biscuits for home or office.":"ගෙදරට හරි ඔෆිස් එකට හරි තේ, සීනි සහ බිස්කට්.",

    // ----- products page -----
    "All":"ඔක්කොම","Sort":"පිළිවෙළ","Name A–Z":"නම A–Z","Price: low to high":"මිල: අඩු සිට වැඩි","Price: high to low":"මිල: වැඩි සිට අඩු",
    "Offers only":"ඕෆර්ස් විතරක්","No items found":"බඩු හම්බුණේ නෑ","Try another word, or tap \"All\".":"වෙන වචනයක් දාලා බලන්න, නැත්නම් \"ඔක්කොම\" ටැප් කරන්න.",
    "Category":"වර්ගය","{0} items":"අයිතම {0}","{0} item":"අයිතම {0}","1 item":"අයිතම 1",

    // ----- pack page -----
    "Your pack":"ඔයාගේ පැක් එක","Pack summary":"පැක් එකේ සාරාංශය","Pack total":"පැක් එකේ මුළු ගාණ","Checkout":"ඕඩර් කරන්න","Go to checkout":"ඕඩර් කරන්න යන්න",
    "Keep shopping":"තව බඩු ගන්න","View pack":"පැක් එක බලන්න","Subtotal":"එකතුව","Discount":"අඩු කළ ගාණ","Total items":"මුළු අයිතම","Different items":"බඩු වර්ග",
    "Delivery fee and payment are on the next step.":"ඩිලිවරි ගාස්තුවයි ගෙවීමයි ඊළඟ පියවරේ.",
    "Rs 5,000 or more":"රු. 5,000ක් හෝ ඊට වැඩි","{0} or more":"{0}ක් හෝ ඊට වැඩි",
    "You can't order single items. Choose the items and amounts you want, and build a pack of":"බඩු එකින් එක ඕඩර් කරන්න බෑ. ඔයාට ඕන බඩුයි ප්‍රමාණයි තෝරලා, හදන්න ඕන පැක් එකේ ගාණ:",
    "Progress to {0} minimum":"අවම {0} දක්වා ප්‍රගතිය","Progress to {0}":"{0} දක්වා ප්‍රගතිය",
    "Add {0} more (min {1})":"තව {0}ක් දාන්න (අවම {1})","Pack ready · {0} items":"පැක් එක ලෑස්තියි · අයිතම {0}","Pack ready · {0} item":"පැක් එක ලෑස්තියි · අයිතම {0}",
    "{0} products · {1}":"බඩු වර්ග {0} · {1}","{0} product · {1}":"බඩු වර්ග {0} · {1}","Remove pack":"පැක් එක අයින් කරන්න","Removed":"අයින් කළා",
    "Only {0} left. Please change it to {1} or less.":"ඉතුරු {0}යි. කරුණාකරලා {1}ක් හෝ ඊට අඩුවෙන් දාන්න.",
    "{0} in your ready pack · you can add more, not less":"රෙඩි පැක් එකේ {0} · තව දාන්න පුළුවන්, අඩු කරන්න බෑ",
    "This item is in your ready pack. You can add more, but not less.":"මේ බඩුව ඔයාගේ රෙඩි පැක් එකේ තියෙනවා. තව දාන්න පුළුවන්, අඩු කරන්න බෑ.",
    "1 item needs a change (marked in red) before you can order.":"ඕඩර් කරන්න කලින් එක බඩුවක් වෙනස් කරන්න ඕන (රතු පාටින් තියෙන්නේ).",
    "{0} items need a change (marked in red) before you can order.":"ඕඩර් කරන්න කලින් බඩු {0}ක් වෙනස් කරන්න ඕන (රතු පාටින් තියෙන්නේ).",
    "Add {0} more to place your order.":"ඕඩර් කරන්න තව {0}ක බඩු දාන්න.","Change the items in red":"රතු පාටින් තියෙන ඒවා වෙනස් කරන්න","Add {0} more":"තව {0}ක් දාන්න",
    "Your pack is ready to order!":"ඔයාගේ පැක් එක ඕඩර් කරන්න ලෑස්තියි!","Add items to your pack.":"පැක් එකට බඩු දාන්න.",
    "Quick add:":"ඉක්මනින් දාන්න:","Your pack is empty":"ඔයාගේ පැක් එක හිස්","Browse products":"බඩු බලන්න",
    "Ready packs in your order":"ඔයාගේ ඕඩර් එකේ රෙඩි පැක්",
    "You can add more items, but you can't take items out of a ready pack. Changed your mind? Remove the whole pack.":"රෙඩි පැක් එකකට තව බඩු දාන්න පුළුවන්, ඒත් අයින් කරන්න බෑ. හිත වෙනස් වුණාද? මුළු පැක් එකම අයින් කරන්න.",
    "quantity":"ප්‍රමාණය","is out of stock":"ස්ටොක් නෑ","← Back to pack":"← පැක් එකට ආපහු",

    // ----- checkout -----
    "Delivery address":"ඩිලිවරි ලිපිනය","Name":"නම","Your name":"ඔයාගේ නම","Enter your name":"නම දාන්න","Enter your name.":"නම දාන්න.",
    "WhatsApp number":"WhatsApp අංකය","Phone number":"ෆෝන් අංකය","Your number":"ඔයාගේ අංකය",
    "Your WhatsApp login number. Order updates go here.":"ඔයා ලොග් වෙන WhatsApp අංකය. ඕඩර් අප්ඩේට් එන්නේ මෙතනට.",
    "Your account's phone number. We call this number about your order.":"ඔයාගේ ගිණුමේ ෆෝන් අංකය. ඕඩර් එක ගැන අපි කතා කරන්නේ මේ අංකයට.",
    "Area":"ප්‍රදේශය","Choose…":"තෝරන්න…","Choose your area":"ඔයාගේ ප්‍රදේශය තෝරන්න",
    "Address":"ලිපිනය","Enter your address":"ලිපිනය දාන්න","House number, street, nearby landmark":"ගෙදර අංකය, පාර, ළඟ තියෙන සලකුණක්",
    "Address label":"ලිපිනයේ නම","Label":"නම","Office":"ඔෆිස් එක","Other":"වෙන",
    "Save this address to my profile":"මේ ලිපිනය මගේ ප්‍රොෆයිල් එකේ සේව් කරන්න","Make this my default address":"මේක මගේ ප්‍රධාන ලිපිනය කරන්න",
    "Your profile already has 3 addresses, so this one won't be saved.":"ඔයාගේ ප්‍රොෆයිල් එකේ දැනටමත් ලිපින 3ක් තියෙනවා, ඒ නිසා මේක සේව් වෙන්නේ නෑ.",
    "Choose a saved address":"සේව් කරපු ලිපිනයක් තෝරන්න","+ Add new address":"+ අලුත් ලිපිනයක් දාන්න","Deliver somewhere else":"වෙන තැනකට ගෙනත් දෙන්න",
    "We don't deliver to this area now":"දැනට මේ ප්‍රදේශයට ගෙනත් දෙන්නේ නෑ",
    "Your location (optional)":"ඔයා ඉන්න තැන (ඕන නම්)","It helps the driver find your house. Use it only when you are at home.":"ඩ්‍රයිවර්ට ඔයාගේ ගෙදර හොයාගන්න ලේසියි. ගෙදර ඉන්නකොට විතරක් පාවිච්චි කරන්න.",
    "Use my location":"මම ඉන්න තැන දාන්න","Update my location":"මම ඉන්න තැන අප්ඩේට් කරන්න","Remove location":"තැන අයින් කරන්න","Finding you…":"ඔයාව හොයනවා…",
    "✓ Location saved. We deliver here.":"✓ තැන සේව් කළා. අපි මෙතනට ගෙනත් දෙනවා.",
    "This browser can't share your location. That's OK, you can still order.":"මේ බ්‍රවුසරයට ඔයා ඉන්න තැන දෙන්න බෑ. කමක් නෑ, ඔයාට ඕඩර් කරන්න පුළුවන්.",
    "Location is blocked for this site.":"මේ සයිට් එකට ලොකේෂන් බ්ලොක් කරලා.","We couldn't find your location.":"ඔයා ඉන්න තැන හොයාගන්න බැරි වුණා.",
    "That's OK, you can still order.":"කමක් නෑ, ඔයාට ඕඩර් කරන්න පුළුවන්.",
    "If you are not at home now, tap Remove location.":"දැන් ගෙදර නැත්නම්, \"තැන අයින් කරන්න\" ටැප් කරන්න.",
    "Delivery day and time":"ඩිලිවරි දවසයි වෙලාවයි","Day":"දවස","Time":"වෙලාව","Tomorrow":"හෙට","tomorrow":"හෙට","Next day":"ඊළඟ දවසේ","In {0} days":"දවස් {0}කින්","Full":"පිරිලා",
    "Morning":"උදේ","Afternoon":"දවල්","Evening":"හවස",
    "Choose your area first. Then you can see the delivery days.":"මුලින් ඔයාගේ ප්‍රදේශය තෝරන්න. එතකොට ඩිලිවරි දවස් පෙනෙයි.",
    "All delivery times on this day are full. Please choose another day.":"මේ දවසේ ඩිලිවරි වෙලාවල් ඔක්කොම පිරිලා. වෙන දවසක් තෝරන්න.",
    "Note (optional)":"සටහන (ඕන නම්)","e.g. Leave it at the gate":"උදා: ගේට්ටුව ළඟ තියන්න",
    "Payment":"ගෙවීම","Cash on delivery":"බඩු ලැබුණම සල්ලි","Pay when your order arrives":"ඕඩර් එක ලැබුණම ගෙවන්න",
    "Card (PayHere)":"කාඩ් (PayHere)","Pay safely on the PayHere page":"PayHere පිටුවෙන් ආරක්ෂිතව ගෙවන්න",
    "Use my wallet":"මගේ වොලට් එක පාවිච්චි කරන්න","Use my wallet (you have {0})":"මගේ වොලට් එක පාවිච්චි කරන්න (ඔයාට {0}ක් තියෙනවා)",
    "Order summary":"ඕඩර් සාරාංශය","Delivery":"ඩිලිවරි","Delivery fee":"ඩිලිවරි ගාස්තුව","Free":"නොමිලේ","Total":"මුළු ගාණ",
    "Paid from wallet":"වොලට් එකෙන් ගෙව්වා","Place order":"ඕඩර් කරන්න","Pay with PayHere":"PayHere එකෙන් ගෙවන්න",
    "You get free delivery on this order.":"මේ ඕඩර් එකට ඩිලිවරි නොමිලේ.","Add {0} more for free delivery.":"නොමිලේ ඩිලිවරි ගන්න තව {0}ක බඩු දාන්න.",
    "You get {0} back to your wallet when this order is delivered.":"මේ ඕඩර් එක ලැබුණම ඔයාගේ වොලට් එකට {0}ක් ආපහු එනවා.",
    "Please fix the fields marked in red.":"රතු පාටින් තියෙන තැන් හදන්න.","Please choose a delivery time.":"ඩිලිවරි වෙලාවක් තෝරන්න.",
    "Sending your order…":"ඕඩර් එක යවනවා…",

    // ----- order done -----
    "Order received!":"ඕඩර් එක ලැබුණා!","We got your order. You can follow it in My orders.":"ඔයාගේ ඕඩර් එක අපිට ලැබුණා. \"මගේ ඕඩර්\" එකෙන් ඒක බලාගන්න පුළුවන්.",
    "Order number":"ඕඩර් අංකය","Items":"බඩු","Your benefit from this order":"මේ ඕඩර් එකෙන් ඔයාට ලැබෙන වාසිය",
    "You saved on prices":"මිල වලින් ඉතුරු වුණා","Back to your wallet after delivery":"ඩිලිවරි වුණාම වොලට් එකට එනවා","Total benefit":"මුළු වාසිය",

    // ----- my orders -----
    "Loading your orders…":"ඔයාගේ ඕඩර් ගේනවා…","{0} order":"ඕඩර් {0}","{0} orders":"ඕඩර් {0}","Order {0}":"ඕඩර් {0}",
    "{0} · {1} items · {2}":"{0} · අයිතම {1} · {2}","{0} · {1} item · {2}":"{0} · අයිතම {1} · {2}",
    "Delivery:":"ඩිලිවරි:","Ready packs:":"රෙඩි පැක්:","Items ({0} products)":"බඩු (වර්ග {0})","Items ({0} product)":"බඩු (වර්ග {0})",
    "WhatsApp messages ({0})":"WhatsApp මැසේජ් ({0})",
    "You saved (offers)":"ඉතුරු වුණා (ඕෆර්ස්)","Paid from wallet (given back)":"වොලට් එකෙන් ගෙව්වා (ආපහු දුන්නා)",
    "Added to your wallet":"වොලට් එකට දැම්මා","To your wallet after delivery":"ඩිලිවරි වුණාම වොලට් එකට",
    "Order again":"ආයෙත් ඕඩර් කරන්න","Cancel order":"ඕඩර් එක අවලංගු කරන්න","Tap again to cancel":"අවලංගු කරන්න ආයෙත් ටැප් කරන්න",
    "You cancelled this order.":"ඔයා මේ ඕඩර් එක අවලංගු කළා.","No orders yet":"තාම ඕඩර් නෑ","When you place an order, you can follow it here.":"ඕඩර් එකක් කළාම, ඒක මෙතනින් බලාගන්න පුළුවන්.",
    "Start shopping":"බඩු ගන්න පටන් ගන්න","Try again":"ආයෙත් බලන්න",
    "Sorry, these items are not available now.":"සමාවෙන්න, මේ බඩු දැන් නෑ.",
    "Added {0} products to your pack":"බඩු වර්ග {0}ක් ඔයාගේ පැක් එකට දැම්මා","Added {0} products to your pack ({1} not available)":"බඩු වර්ග {0}ක් ඔයාගේ පැක් එකට දැම්මා ({1}ක් නෑ)",
    "Order {0} was cancelled.":"ඕඩර් {0} අවලංගු කළා.","Could not cancel. Please try again.":"අවලංගු කරන්න බැරි වුණා. ආයෙත් බලන්න.",
    "Your order {0} is being packed now.":"ඔයාගේ ඕඩර් {0} දැන් පැක් කරනවා.",
    "Your order {0} was delivered. Thank you for shopping with Kadamalla!":"ඔයාගේ ඕඩර් {0} ලැබුණා. කඩමල්ලෙන් බඩු ගත්තට ස්තූතියි!",
    "Your order {0} was cancelled. Please contact us if you have any questions.":"ඔයාගේ ඕඩර් {0} අවලංගු කළා. මොනවා හරි ප්‍රශ්නයක් තියෙනවා නම් අපිට කතා කරන්න.",

    // ----- wallet -----
    "My wallet":"මගේ වොලට් එක","Use it at checkout":"ඕඩර් කරනකොට පාවිච්චි කරන්න","Money back when an order is delivered":"ඕඩර් එක ලැබුණම සල්ලි ආපහු",
    "+ {0}":"+ {0}","+ {0} after delivery":"ඩිලිවරි වුණාම + {0}","Could not load your wallet.":"වොලට් එක ගේන්න බැරි වුණා.",
    "No wallet money yet. You get money back when an order is delivered.":"තාම වොලට් එකේ සල්ලි නෑ. ඕඩර් එකක් ලැබුණම සල්ලි ආපහු එනවා.",
    "You get money back to your wallet when an order is delivered. At checkout, tick \"Use my wallet\" to pay with it.":"ඕඩර් එකක් ලැබුණම ඔයාගේ වොලට් එකට සල්ලි ආපහු එනවා. ඒකෙන් ගෙවන්න, ඕඩර් කරනකොට \"මගේ වොලට් එක පාවිච්චි කරන්න\" ටික් කරන්න.",

    // ----- profile and addresses -----
    "Profile photo":"ප්‍රොෆයිල් පින්තූරය","Change photo":"පින්තූරය මාරු කරන්න","Add photo":"පින්තූරයක් දාන්න","Remove photo":"පින්තූරය අයින් කරන්න",
    "Choose a profile photo":"ප්‍රොෆයිල් පින්තූරයක් තෝරන්න","Save profile":"ප්‍රොෆයිල් එක සේව් කරන්න","Saved ✓":"සේව් කළා ✓",
    "Delete my account":"මගේ ගිණුම මකන්න","You log in with this WhatsApp number.":"ඔයා ලොග් වෙන්නේ මේ WhatsApp අංකයෙන්.","This is your account's phone number.":"මේ ඔයාගේ ගිණුමේ ෆෝන් අංකය.",
    "Photo saved ✓":"පින්තූරය සේව් කළා ✓","Photo removed.":"පින්තූරය අයින් කළා.","Please choose a photo (image file).":"පින්තූරයක් තෝරන්න.",
    "This photo is too big. Please choose one under 15 MB.":"මේ පින්තූරය ලොකු වැඩියි. 15 MB ට අඩු එකක් තෝරන්න.","We couldn't open this photo. Please try another one.":"මේ පින්තූරය අරින්න බැරි වුණා. වෙන එකක් තෝරන්න.",
    "My addresses":"මගේ ලිපින","You can save up to 3 addresses. At checkout, just pick one.":"ලිපින 3ක් දක්වා සේව් කරන්න පුළුවන්. ඕඩර් කරනකොට එකක් තෝරන්න විතරයි තියෙන්නේ.",
    "You already have 3 addresses (the limit). To add a new one, remove or edit an old one.":"දැනටමත් ලිපින 3ක් තියෙනවා (උපරිමය). අලුත් එකක් දාන්න, පරණ එකක් අයින් කරන්න හරි වෙනස් කරන්න හරි.",
    "No saved addresses yet. Use the button below to add one.":"තාම සේව් කරපු ලිපින නෑ. එකක් දාන්න පහළ බොත්තම ඔබන්න.",
    "Edit":"වෙනස් කරන්න","Make default":"ප්‍රධාන කරන්න","Default":"ප්‍රධාන","Remove":"අයින් කරන්න","Tap again to remove":"අයින් කරන්න ආයෙත් ටැප් කරන්න",
    "Edit address":"ලිපිනය වෙනස් කරන්න","New address":"අලුත් ලිපිනය","Save address":"ලිපිනය සේව් කරන්න","Cancel":"අවලංගු කරන්න","Continue":"ඉස්සරහට",
    "You are logged out.":"ඔයා ලොග් අවුට් වුණා.","Your account is deleted.":"ඔයාගේ ගිණුම මැකුවා.",
    "Delete your account? Your login, your Google or Facebook link and your saved addresses will be removed. This cannot be undone.":"ඔයාගේ ගිණුම මකන්නද? ඔයාගේ ලොගින් එක, Google හෝ Facebook සම්බන්ධය සහ සේව් කරපු ලිපින අයින් වෙනවා. මේක ආපහු හරවන්න බෑ.",

    // ----- login -----
    "Log in or sign up":"ලොග් වෙන්න හෝ ගිණුමක් හදන්න","Log in to order and follow your orders.":"ඕඩර් කරන්නයි ඕඩර් බලන්නයි ලොග් වෙන්න.",
    "Log in to place your order. Your pack is kept.":"ඕඩර් කරන්න ලොග් වෙන්න. ඔයාගේ පැක් එක එහෙමම තියෙනවා.",
    "Log in to see your orders.":"ඔයාගේ ඕඩර් බලන්න ලොග් වෙන්න.","Log in to see your profile and addresses.":"ප්‍රොෆයිල් එකයි ලිපිනයි බලන්න ලොග් වෙන්න.",
    "We send a 6-digit code to your WhatsApp.":"අපි ඔයාගේ WhatsApp එකට ඉලක්කම් 6ක කෝඩ් එකක් එවනවා.",
    "We will send a 6-digit code to your WhatsApp.":"අපි ඔයාගේ WhatsApp එකට ඉලක්කම් 6ක කෝඩ් එකක් එවනවා.",
    "Continue with Facebook":"Facebook එකෙන් ඉස්සරහට","Continue with Google":"Google එකෙන් ඉස්සරහට",
    "Send code on WhatsApp":"WhatsApp එකට කෝඩ් එක එවන්න","No WhatsApp? Get the code by SMS":"WhatsApp නැද්ද? SMS එකෙන් කෝඩ් එක ගන්න",
    "Send by SMS instead":"ඒ වෙනුවට SMS එකෙන් එවන්න","Send on WhatsApp instead":"ඒ වෙනුවට WhatsApp එකට එවන්න",
    "Enter the code":"කෝඩ් එක දාන්න","We sent a 6-digit code to":"ඉලක්කම් 6ක කෝඩ් එකක් එව්වා:","6-digit code":"ඉලක්කම් 6ක කෝඩ් එක",
    "Number {0} of {1}":"ඉලක්කම {0} ({1}න්)","Resend code":"කෝඩ් එක ආයෙත් එවන්න","Resend code in {0}s":"තත්පර {0}කින් කෝඩ් එක ආයෙත් එවන්න",
    "Demo only, no message is sent. Your code is":"ඩෙමෝ එකක් විතරයි, මැසේජ් එකක් යවන්නේ නෑ. ඔයාගේ කෝඩ් එක:",
    "Add your phone number":"ඔයාගේ ෆෝන් අංකය දාන්න","Enter a valid number (07XXXXXXXX)":"හරි අංකයක් දාන්න (07XXXXXXXX)",
    "Enter a valid WhatsApp number, like 077 123 4567.":"හරි WhatsApp අංකයක් දාන්න, 077 123 4567 වගේ.","Enter a valid phone number, like 077 123 4567.":"හරි ෆෝන් අංකයක් දාන්න, 077 123 4567 වගේ.",
    "Welcome":"සාදරයෙන් පිළිගන්නවා","is checked. What is your name?":"හරි. ඔයාගේ නම මොකක්ද?",
    "We use your number only for your orders and order updates.":"ඔයාගේ අංකය අපි පාවිච්චි කරන්නේ ඕඩර් සහ ඕඩර් අප්ඩේට් වලට විතරයි.","Privacy policy":"පෞද්ගලිකත්ව ප්‍රතිපත්තිය",
    "Your Facebook is connected.":"ඔයාගේ Facebook එක සම්බන්ධ කළා.","Facebook is connected (demo).":"Facebook සම්බන්ධ කළා (ඩෙමෝ).",
    "Facebook does not share your phone number, so please add your WhatsApp number once.":"Facebook එකෙන් ෆෝන් අංකය දෙන්නේ නෑ, ඒ නිසා එක පාරක් ඔයාගේ WhatsApp අංකය දාන්න.",
    "Your Google account is connected.":"ඔයාගේ Google ගිණුම සම්බන්ධ කළා.",
    "Google does not share your phone number, so please add it once. We use it for your orders.":"Google එකෙන් ෆෝන් අංකය දෙන්නේ නෑ, ඒ නිසා එක පාරක් ඒක දාන්න. ඒක පාවිච්චි කරන්නේ ඔයාගේ ඕඩර් වලට.",
    "Google login could not load. Check your internet, then reload the page.":"Google ලොගින් එක ආවේ නෑ. ඉන්ටර්නෙට් බලලා පිටුව රීලෝඩ් කරන්න.",
    "Login is not open yet. Please try again later.":"ලොගින් තාම ඇරලා නෑ. ටිකකින් ආයෙත් බලන්න.",
    "Facebook is still loading. Please try again in a moment.":"Facebook තාම ලෝඩ් වෙනවා. පොඩ්ඩකින් ආයෙත් බලන්න.","Facebook login is not ready yet. Please use WhatsApp.":"Facebook ලොගින් තාම ලෑස්ති නෑ. WhatsApp පාවිච්චි කරන්න.",
    "Please ask for a code first.":"මුලින් කෝඩ් එකක් ඉල්ලන්න.","Please wait a few seconds before asking again.":"ආයෙත් ඉල්ලන්න කලින් තත්පර කීපයක් ඉන්න.",
    "Too many codes for this number. Please try again in {0} min.":"මේ අංකයට කෝඩ් ගොඩක් ඉල්ලලා. විනාඩි {0}කින් ආයෙත් බලන්න.",
    "Enter all {0} numbers of the code.":"කෝඩ් එකේ ඉලක්කම් {0}ම දාන්න.","This code has expired. Please ask for a new code.":"මේ කෝඩ් එක පරණ වුණා. අලුත් කෝඩ් එකක් ඉල්ලන්න.",
    "Too many wrong codes. Please ask for a new code.":"වැරදි කෝඩ් ගොඩක් දැම්මා. අලුත් කෝඩ් එකක් ඉල්ලන්න.","Wrong code.":"කෝඩ් එක වැරදියි.",
    "Something went wrong. Please start again.":"මොකක් හරි වැරදුණා. මුල ඉඳන් කරන්න.","Something went wrong. Please try again.":"මොකක් හරි වැරදුණා. ආයෙත් බලන්න.",
    "Please use a shorter name.":"පොඩි නමක් දාන්න.","Please tap Continue with Google again.":"ආයෙත් \"Google එකෙන් ඉස්සරහට\" ටැප් කරන්න.",
    "This number already has an account. Please use another number.":"මේ අංකයට දැනටමත් ගිණුමක් තියෙනවා. වෙන අංකයක් දාන්න.",
    "No connection. Please check your internet and try again.":"ඉන්ටර්නෙට් නෑ. ඉන්ටර්නෙට් බලලා ආයෙත් බලන්න.","Please log in again.":"ආයෙත් ලොග් වෙන්න.",
    "← Back":"← ආපහු","← Change number":"← අංකය මාරු කරන්න","or":"නැත්නම්","Fill it":"දාන්න","Back":"ආපහු","Change number":"අංකය මාරු කරන්න",

    // ----- demo notice -----
    "This is a demo. No data is sent.":"මේක ඩෙමෝ එකක්. කිසිම දත්තයක් යවන්නේ නෑ.","The products and prices on this page are samples.":"මේ පිටුවේ බඩුයි මිලයි උදාහරණ විතරයි.",
  };
  // the same English with another Sinhala word in one place (first match wins)
  const CTX=[[".tabs a,.nav a,.drawer nav a",{"Home":"මුල් පිටුව"}]];
  // English with names in it (area, customer): [pattern, Sinhala maker]
  const PAT=[
    [/^Welcome(?: back)?, (.+)!$/,m=>`ආයුබෝවන් ${m[1]}!`],
    [/^Facebook is linked\. Welcome, (.+)!$/,m=>`Facebook සම්බන්ධ කළා. ආයුබෝවන් ${m[1]}!`],
    [/^Hi (.+), your Facebook is connected\.$/,m=>`ආයුබෝවන් ${m[1]}, ඔයාගේ Facebook එක සම්බන්ධ කළා.`],
    [/^Hi (.+), your Google account is connected\.$/,m=>`ආයුබෝවන් ${m[1]}, ඔයාගේ Google ගිණුම සම්බන්ධ කළා.`],
    [/^Hi (.+)$/,m=>`ආයුබෝවන් ${m[1]}`],
    [/^(.+) \+(\d+) more$/,m=>`${m[1]} +තව ${m[2]}`],
    [/^Size of (.+)$/,m=>`${m[1]} සයිස් එක`],
    [/^Add (.+)$/,m=>`${m[1]} දාන්න`],
    [/^To (.+), we can deliver from (.+) \((.+)\)\.$/,m=>`${m[1]} ප්‍රදේශයට ${tr(m[2])||m[2]} (${dt(m[3])}) ඉඳන් ගෙනත් දෙන්න පුළුවන්.`],
    [/^This location is far from our delivery areas \((.+)\)\.$/,m=>`මේ තැන අපි ගෙනත් දෙන ප්‍රදේශ (${m[1]}) වලින් ගොඩක් ඈතයි.`],
    [/^Your location is far from (.+)\.$/,m=>`ඔයා ඉන්න තැන ${m[1]} වලින් ගොඩක් ඈතයි.`],
    [/^Choose (.+) as your area, or tap Remove location\.$/,m=>`ප්‍රදේශය විදියට ${m[1]} තෝරන්න, නැත්නම් "තැන අයින් කරන්න" ටැප් කරන්න.`],
    [/^We sent your order details to (.+) on WhatsApp \(demo\)\. You can follow your order in My orders\.$/,m=>`ඔයාගේ ඕඩර් විස්තර ${m[1]} අංකයට WhatsApp කළා (ඩෙමෝ). "මගේ ඕඩර්" එකෙන් ඕඩර් එක බලාගන්න පුළුවන්.`],
    [/^The shop changed your items on (.+)\. New total (Rs [\d,.]+) \(was (Rs [\d,.]+)\)\.$/,m=>`${dt(m[1])} දවසේ කඩේ ඔයාගේ බඩු වෙනස් කළා. අලුත් මුළු ගාණ ${m[2]} (කලින් ${m[3]}).`],
  ];

  // dates and times from toLocaleString("en-GB"): Tue 9 Dec, 8 Dec, 10:30 am, 9 am – 12 noon
  const WD={Mon:"සඳු",Tue:"අඟ",Wed:"බදා",Thu:"බ්‍රහ",Fri:"සිකු",Sat:"සෙන",Sun:"ඉරි"};
  const MO={Jan:"ජන",Feb:"පෙබ",Mar:"මාර්",Apr:"අප්‍රේ",May:"මැයි",Jun:"ජූනි",Jul:"ජූලි",Aug:"අගෝ",Sep:"සැප්",Oct:"ඔක්",Nov:"නොවැ",Dec:"දෙසැ"};
  const dt=s=>String(s).replace(/(\d{1,2}(?::\d{2})?) ?(am|pm)\b/g,(_,t,a)=>(a==="am"?"පෙ.ව. ":"ප.ව. ")+t)
    .replace(/\b12 noon\b/g,"දවල් 12").replace(/\b(Morning|Afternoon|Evening)\b (?:පෙ\.ව\.|ප\.ව\.) /g,(_,w)=>SLOT[w]+" ").replace(/\b(Morning|Afternoon|Evening)\b/g,w=>SLOT[w]).replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/g,w=>WD[w]).replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g,w=>MO[w]);
  const SLOT={Morning:"උදේ",Afternoon:"දවල්",Evening:"හවස"};
  const DATE=/^(?:[\d:,–\-\s]|\b(?:Morning|Afternoon|Evening|Mon|Tue|Wed|Thu|Fri|Sat|Sun|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|am|pm|noon)\b)+$/;
  // parts swapped for {0} {1}: dates, money, order numbers, numbers
  const TOK=/(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) )?\d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?:,? \d{1,2}:\d{2} ?[ap]m)?|\d{1,2}:\d{2} ?[ap]m|Rs ?[\d,]+(?:\.\d+)?|(?:SN|KD)\d+|\d[\d,]*(?:\.\d+)?/g;

  const norm=s=>s.replace(/\s+/g," ").trim();
  let ctxEl=null;
  // English -> Sinhala, or null when there is no Sinhala for it
  const tr=s=>{
    const k=norm(String(s));
    if(!k||!/[A-Za-z]/.test(k))return null;
    if(ctxEl)for(const[sel,m]of CTX)if(m[k]!=null&&ctxEl.closest(sel))return m[k];
    if(SI[k]!=null)return SI[k];
    const toks=[],tpl=k.replace(TOK,x=>{toks.push(x);return"{"+(toks.length-1)+"}"});
    if(toks.length&&SI[tpl]!=null)return SI[tpl].replace(/\{(\d)\}/g,(_,i)=>dt(toks[i]));
    for(const[re,f]of PAT){const m=k.match(re);if(m)return f(m)}
    if(DATE.test(k))return dt(k);
    // "day, time · area": Sinhala for the parts we have, names stay as they are
    const ps=k.split(" · ");
    if(ps.length>1){const o=ps.map(x=>tr(x));if(o.some(x=>x!=null))return o.map((x,i)=>x??ps[i]).join(" · ")}
    // a few sentences put together: each one must have Sinhala
    const ss=k.split(/(?<=[.!?])\s+/);
    if(ss.length>1){const o=ss.map(x=>tr(x));if(o.every(x=>x!=null))return o.join(" ")}
    return null;
  };

  // ---------- the page ----------
  const SKIP="#aTop,#aSide,#dTop,[id^=vAdm],#vDrv,#admNote,[translate=no],[data-notr],script,style,textarea,title";
  const ATTRS=["placeholder","aria-label","title","alt"];
  const KEY="lang";
  let cur="en";
  try{cur=localStorage.getItem(KEY)==="si"?"si":"en"}catch(e){}
  const orig=new WeakMap(),mine=new WeakMap();   // text node -> English / the Sinhala we wrote
  const aOrig=new WeakMap(),aMine=new WeakMap(); // element -> {attr: English} / {attr: Sinhala}
  const miss=new Set();                          // English with no Sinhala yet (Lang.miss() to see)
  const skip=el=>!el||!!el.closest(SKIP);

  const doText=n=>{
    const v=n.nodeValue;
    if(mine.get(n)===v)return;                   // our own change
    mine.delete(n);orig.set(n,v);
    if(cur!=="si"||!/[A-Za-z]/.test(v)||skip(n.parentElement))return;
    ctxEl=n.parentElement;const t=tr(v);ctxEl=null;
    if(t==null){miss.add(norm(v));return}
    const o=v.match(/^\s*/)[0]+t+v.match(/\s*$/)[0];
    mine.set(n,o);n.nodeValue=o;
  };
  const doAttr=(el,a)=>{
    const v=el.getAttribute(a);if(v==null)return;
    const m=aMine.get(el)||{};if(m[a]===v)return;
    const o=aOrig.get(el)||{};o[a]=v;aOrig.set(el,o);delete m[a];aMine.set(el,m);
    if(cur!=="si"||!/[A-Za-z]/.test(v)||skip(el))return;
    const t=tr(v);if(t==null){miss.add(norm(v));return}
    m[a]=t;el.setAttribute(a,t);
  };
  const walk=root=>{
    if(root.nodeType===3){doText(root);return}
    if(root.nodeType!==1||skip(root))return;
    const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode:n=>n.nodeType===1&&n.matches(SKIP)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
    for(let n=root;n;n=w.nextNode()){
      if(n.nodeType===3)doText(n);
      else for(const a of ATTRS)if(n.hasAttribute(a))doAttr(n,a);
    }
  };
  // back to English: put the saved English back
  const undo=()=>{
    const w=document.createTreeWalker(document.body,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
    for(let n=w.currentNode;n;n=w.nextNode()){
      if(n.nodeType===3){if(mine.get(n)===n.nodeValue&&orig.has(n)){n.nodeValue=orig.get(n)}mine.delete(n)}
      else{const m=aMine.get(n),o=aOrig.get(n);if(m&&o)for(const a in m)if(n.getAttribute(a)===m[a])n.setAttribute(a,o[a]);aMine.delete(n)}
    }
  };
  const obs=new MutationObserver(rs=>{for(const r of rs){
    if(r.type==="characterData")doText(r.target);
    else if(r.type==="attributes")doAttr(r.target,r.attributeName);
    else r.addedNodes.forEach(walk);
  }});

  // ---------- the switches: header (PC), menu (phone), My profile, popup ----------
  const draw=()=>{
    document.documentElement.lang=cur==="si"?"si":"en";
    document.querySelectorAll("[data-lang]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lang===cur)));
  };
  const set=(l,save)=>{
    l=l==="si"?"si":"en";
    try{localStorage.setItem(KEY,l)}catch(e){}
    if(save&&typeof Auth!=="undefined"&&Auth.isIn())Auth.setLang(l);
    if(l===cur){draw();return}
    cur=l;draw();
    if(cur==="si")walk(document.body);else undo();
  };
  // after login / the server answered: use the account's language
  const sync=()=>{const m=typeof Auth!=="undefined"&&Auth.me();if(m&&m.lang&&m.lang!==cur)set(m.lang,false)};
  const ask=()=>{const d=document.getElementById("langDlg");if(d&&!d.open)d.showModal()};
  document.addEventListener("click",e=>{
    const b=e.target.closest("[data-lang]");if(!b)return;
    set(b.dataset.lang,true);
    const d=b.closest("#langDlg");if(d)d.close();
  });

  const start=()=>{
    draw();
    if(cur==="si")walk(document.body);
    obs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
  };
  if(document.body)start();else document.addEventListener("DOMContentLoaded",start);

  return{
    get lang(){return cur},
    t:s=>cur==="si"?tr(s)??s:s,   // for confirm() and other text not on the page
    set,sync,ask,
    miss:()=>[...miss],
  };
})();
