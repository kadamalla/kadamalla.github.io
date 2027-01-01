/* js/lang.js
   English / සිංහල for the customer pages (English is the main language).
   The other js files write English as before. When Sinhala is on, this file
   watches the page and swaps each English text for its Sinhala text from the
   list below (SI). Admin and driver pages are not changed. Product, kind,
   category and brand names show the Sinhala name typed in the admin
   ("Sinhala names" page, saved on the server); with none they stay as they are.
   - The choice is kept on this phone/PC ("lang"), and on the account
     (Auth.setLang -> POST /api/lang) when the customer is logged in.
   - A new login with no language yet shows the "Choose your language" popup.
   To change a Sinhala word: find the English text in SI and change the right side.
   {0} {1} are numbers or money (Rs 1,250), put back as they are. */

const Lang=(()=>{
  const SI={
    // Simple everyday Sinhala, "ඔබ". Few English words: only names like WhatsApp, Facebook, Google, SMS, PayHere.
    // Words used everywhere: pack = බඩු මල්ල, order = ඇණවුම, wallet = මුදල් පසුම්බිය, delivery = ගෙනැවිත් දීම,
    // tap = ඔබන්න, save = සුරකින්න, log in = ඇතුළු වන්න, log out = ඉවත් වන්න, code = කේතය, profile = මගේ විස්තර.
    // ----- header, menu, bottom tabs -----
    "Open menu":"මෙනුව අරින්න","Close menu":"මෙනුව වහන්න","Close":"වහන්න","See full photo":"මුළු ඡායාරූපය බලන්න","Menu":"මෙනුව",
    "Search for dhal, sugar, noodles…":"පරිප්පු, සීනි, නූඩ්ල්ස් සොයන්න…","Search products":"බඩු සොයන්න",
    "Dark mode":"අඳුරු තිරය","My pack":"මගේ බඩු මල්ල","My profile":"මගේ විස්තර","Log in":"ඇතුළු වන්න","Log out":"ඉවත් වන්න",
    "Home":"ගෙදර","All products":"සියලු බඩු","Products":"බඩු","Offers":"දීමනා","My orders":"මගේ ඇණවුම්","Help":"උදව්",
    "My profile & addresses":"මගේ විස්තර සහ ලිපින","We deliver around Marandagahamula":"මරඳගහමුල අවට ප්‍රදේශවලට අපි බඩු ගෙනැවිත් දෙනවා",
    "Chat with us on WhatsApp":"WhatsApp එකෙන් අපිත් එක්ක කතා කරන්න","Orders":"ඇණවුම්","Pack":"බඩු මල්ල","Account":"මගේ විස්තර","Bottom":"පහළ","Main":"ප්‍රධාන","Home page":"මුල් පිටුව",

    // ----- home -----
    "Merry Christmas!":"සුබ නත්තලක් වේවා!","Happy New Year!":"සුබ නව වසරක් වේවා!",
    "Groceries delivered to your door.":"ඔබේ ගෙදරටම බඩු ගෙනැවිත් දෙනවා.",
    "Spices, rice, sugar, noodles and more. You order, we deliver.":"කුළුබඩු, හාල්, සීනි, නූඩ්ල්ස් සහ තවත් බොහෝ දේ. ඔබ ඇණවුම් කරන්න, අපි ගෙදරටම ගෙනැවිත් දෙන්නම්.",
    "Shop now":"දැන්ම බඩු ගන්න","See offers":"දීමනා බලන්න","Shop":"බඩු ගන්න","See all":"සියල්ල බලන්න","See":"බලන්න",
    "Shop sections":"බඩු කොටස්",
    "Nothing here yet":"තාම බඩු නැහැ","New items are coming soon.":"අලුත් බඩු ඉක්මනින් එනවා.","Back to home":"මුල් පිටුවට",
    "Made at home by bakers near you. Each baker's cakes are a separate order.":"ඔබ ළඟ අය ගෙදර හදන කේක්. එක් එක් කෙනාගේ කේක් වෙනම ඇණවුමක්.","Home-made cakes are coming soon":"ගෙදර හදන කේක් ඉක්මනින් එනවා","Bakers near you will sell their cakes here.":"ඔබ ළඟ කේක් හදන අයගේ කේක් මෙතනින් ගන්න පුළුවන් වෙනවා.","The cakes did not load":"කේක් පෙන්වන්න බැරි වුණා","Please check your internet and try again.":"Internet එක බලලා නැවත උත්සාහ කරන්න.","Loading…":"පොඩ්ඩක් ඉන්න…","Not available now":"දැන් නැහැ","Not available":"දැන් නැහැ","Ready now":"දැන් ලෑස්තියි",
    "Shop by category":"වර්ග අනුව බඩු","Popular products":"වැඩිපුර ගන්නා බඩු","Popular":"ජනප්‍රියයි",
    "Ready packs":"සූදානම් බඩු මලු","Ready pack":"සූදානම් බඩු මල්ල","See items":"බඩු බලන්න",
    "Add a full pack in one tap, or tap See items to change the amounts first.":"එක පාරක් ඔබලා මුළු මල්ලම දමන්න. ප්‍රමාණ වෙනස් කරන්න ඕන නම් \"බඩු බලන්න\" ඔබන්න.",
    "Free delivery":"නොමිලේ ගෙනැවිත් දීම","On orders over {0}":"{0}ට වැඩි ඇණවුම්වලට","Save up to {0}% this week":"මේ සතියේ {0}% දක්වා අඩුවෙන්",
    "Min. order {0}":"අවම ඇණවුම {0}","No minimum order":"අවම ඇණවුම් සීමාවක් නැහැ",
    "Where we deliver":"අපි බඩු ගෙනැවිත් දෙන ප්‍රදේශ","We deliver to homes in and near these towns. You see the delivery fee at checkout.":"මේ නගරවල සහ ඒ අවට ගෙවල්වලට අපි බඩු ගෙනැවිත් දෙනවා. ගෙනැවිත් දීමේ ගාස්තුව ඇණවුම් කරන විට පෙන්වනවා.",
    "Welcome to Kadamalla!":"කඩමල්ලට ආයුබෝවන්!",
    "Track my order":"මගේ ඇණවුම කොහෙද?","See where your order is. We also send each update to your WhatsApp.":"ඔබේ ඇණවුම දැන් කොහෙද කියලා බලන්න. හැම වෙනසක්ම ඔබේ WhatsApp එකටත් එවනවා.",
    "Order status":"ඇණවුම දැන් කොහෙද",
    // statuses
    "Placed":"ඇණවුම ලැබුණා","Packing":"බඩු අසුරමින්","On the way":"ගෙන එමින්","Delivered":"භාර දුන්නා","Cancelled":"අවලංගුයි",

    // ----- product cards, product popup, ready pack popup -----
    "Add":"දමන්න","Added":"දැම්මා","New":"අලුත්","Loose":"ලූස්","Packet":"පැකට්","No brand":"බ්‍රෑන්ඩ් නැති","Best seller":"වැඩියෙන්ම විකිණෙන","Out of stock":"තොග නැත",
    "{0}% OFF":"{0}% අඩුවෙන්","{0} in pack":"මල්ලේ {0}","Choose size":"ප්‍රමාණය තෝරන්න","Brand":"වෙළඳ නාමය","Size":"ප්‍රමාණය","Flavour":"රසය","Regular":"සාමාන්‍ය","Choose brand":"වෙළඳ නාමය තෝරන්න",
    "{0} brand · from {1}":"වෙළඳ නාම {0} · {1} සිට","{0} brands · from {1}":"වෙළඳ නාම {0} · {1} සිට","from {0}":"{0} සිට",
    "One more":"තව එකක්","One less":"එකක් අඩුවෙන්","Add one":"එකක් දමන්න","Remove one":"එකක් අඩු කරන්න",
    "How many to add?":"කීයක් දමන්නද?","Add to pack · {0}":"බඩු මල්ලට දමන්න · {0}","Add to pack":"බඩු මල්ලට දමන්න",
    "You already have {0} in your pack.":"ඔබේ බඩු මල්ලේ දැනටමත් {0}ක් තියෙනවා.",
    "Pack total after this":"මේකත් එක්ක මල්ලේ මුළු මුදල","You are adding":"ඔබ දමන්නේ","Your pack total after this":"මේකත් එක්ක ඔබේ මල්ලේ මුළු මුදල",
    "After this, add {0} more to place your order.":"ඇණවුම් කරන්න මේකට පස්සේ තවත් {0}ක බඩු දමන්න.",
    "Your pack will be ready to order.":"ඔබේ බඩු මල්ල ඇණවුම් කරන්න සූදානම් වෙයි.",
    "Sorry, this item is out of stock right now.":"සමාවෙන්න, මේ බඩුව දැනට තොග නැත.","Sorry, this item is out of stock.":"සමාවෙන්න, මේ බඩුව තොග නැත.",
    "Sorry, only {0} left of this item.":"සමාවෙන්න, මේ බඩුවෙන් ඉතුරු {0}ක් පමණයි.",
    "In this pack":"මේ මල්ලේ ඇති බඩු","Items in this pack":"මේ මල්ලේ ඇති බඩු","This pack":"මේ මල්ල",
    "{0} products · {1} items · {2}":"වර්ග {0} · බඩු {1} · {2}","{0} products · {1} items":"වර්ග {0} · බඩු {1}",
    "+ Add pack":"+ මල්ල දමන්න","+{0} to wallet":"පසුම්බියට +{0}","Shop price":"කඩේ මිල","Kadamalla home":"කඩමල්ල මුල් පිටුව",
    "Add pack · {0}":"මල්ල දමන්න · {0}","Add at least one item":"අඩුම තරමින් එක බඩුවක් දමන්න","Not added":"දැම්මේ නැහැ",
    "Reset amounts":"ප්‍රමාණ මුලට","{0} out of stock (not added)":"{0}ක් තොග නැත (දැම්මේ නැහැ)",
    "Sorry, the items in this pack are out of stock.":"සමාවෙන්න, මේ මල්ලේ බඩු තොග නැත.",
    "This is a ready pack: use + to add more of any item. You can't take items out of the pack.":"මෙය සූදානම් බඩු මල්ලක්. ඕනෑම බඩුවක් වැඩිපුර ගන්න + ඔබන්න. මල්ලෙන් බඩු අඩු කරන්න බැහැ.",
    "You can add up to 10 ready packs in one order.":"එක ඇණවුමකට සූදානම් බඩු මලු 10ක් දක්වා දමන්න පුළුවන්.",
    "You can add up to {0} ready packs in one order.":"එක ඇණවුමකට සූදානම් බඩු මලු {0}ක් දක්වා දමන්න පුළුවන්.",
    "Monthly family pack":"පවුලට මාසෙටම බඩු මල්ල","Rice and curry pack":"බත් කරි බඩු මල්ල","Tea time pack":"තේ වෙලාවේ බඩු මල්ල",
    "Rice, dhal, sugar, oil and spices for a family of 4.":"හතර දෙනෙකුගේ පවුලකට හාල්, පරිප්පු, සීනි, තෙල් සහ කුළුබඩු.",
    "All you need to cook rice and curry every day.":"හැමදාම බත් කරි උයන්න ඕන හැම දෙයක්ම.",
    "Tea, sugar and biscuits for home or office.":"ගෙදරට හෝ කාර්යාලයට තේ, සීනි සහ බිස්කට්.",

    // ----- products page -----
    "All":"සියල්ල","Sort":"පිළිවෙළ","Name A–Z":"නම A–Z","Price: low to high":"මිල: අඩු මිල මුලින්","Price: high to low":"මිල: වැඩි මිල මුලින්",
    "Offers only":"දීමනා පමණක්","No items found":"බඩු හමු වුණේ නැහැ","Try another word, or tap \"All\".":"වෙනත් වචනයක් දමා බලන්න, නැත්නම් \"සියල්ල\" ඔබන්න.",
    "Category":"වර්ගය","{0} items":"බඩු {0}","{0} item":"බඩු {0}","1 item":"බඩු 1",

    // ----- pack page -----
    "Your pack":"ඔබේ බඩු මල්ල","Pack summary":"මල්ලේ විස්තරය","Pack total":"මල්ලේ මුළු මුදල","Checkout":"ඇණවුම් කරන්න","Go to checkout":"ඇණවුම් කරන්න",
    "Keep shopping":"තවත් බඩු ගන්න","View pack":"මල්ල බලන්න","Subtotal":"බඩුවල මුදල","Discount":"වට්ටම","Total items":"මුළු බඩු ගණන","Different items":"බඩු වර්ග",
    "Delivery fee and payment are on the next step.":"ගෙනැවිත් දීමේ ගාස්තුව සහ ගෙවීම ඊළඟ පියවරේ.",
    "Rs 5,000 or more":"රු. 5,000ක් හෝ ඊට වැඩි","{0} or more":"{0}ක් හෝ ඊට වැඩි",
    "You can't order single items. Choose the items and amounts you want, and build a pack of":"බඩු එකින් එක ඇණවුම් කරන්න බැහැ. ඔබට ඕන බඩු සහ ප්‍රමාණ තෝරලා, මේ මුදලට බඩු මල්ලක් හදන්න:",
    "Progress to {0} minimum":"අවම {0} දක්වා","Progress to {0}":"{0} දක්වා",
    "Add {0} more (min {1})":"තවත් {0}ක් දමන්න (අවම {1})","Pack ready · {0} items":"මල්ල සූදානම් · බඩු {0}","Pack ready · {0} item":"මල්ල සූදානම් · බඩු {0}",
    "{0} products · {1}":"වර්ග {0} · {1}","{0} product · {1}":"වර්ග {0} · {1}","Remove pack":"මල්ල ඉවත් කරන්න","Removed":"ඉවත් කළා",
    "Only {0} left. Please change it to {1} or less.":"ඉතුරු {0}ක් පමණයි. කරුණාකර {1}ක් හෝ ඊට අඩුවෙන් දමන්න.",
    "{0} in your ready pack · you can add more, not less":"සූදානම් මල්ලේ {0} · වැඩි කරන්න පුළුවන්, අඩු කරන්න බැහැ",
    "This item is in your ready pack. You can add more, but not less.":"මේ බඩුව ඔබේ සූදානම් මල්ලේ තියෙනවා. වැඩි කරන්න පුළුවන්, අඩු කරන්න බැහැ.",
    "1 item needs a change (marked in red) before you can order.":"ඇණවුම් කරන්න කලින් රතු පාටින් පෙන්වන බඩුව වෙනස් කරන්න.",
    "{0} items need a change (marked in red) before you can order.":"ඇණවුම් කරන්න කලින් රතු පාටින් පෙන්වන බඩු {0} වෙනස් කරන්න.",
    "Add {0} more to place your order.":"ඇණවුම් කරන්න තවත් {0}ක බඩු දමන්න.","Change the items in red":"රතු පාටින් ඇති බඩු වෙනස් කරන්න","Add {0} more":"තවත් {0}ක් දමන්න",
    "Your pack is ready to order!":"ඔබේ බඩු මල්ල ඇණවුම් කරන්න සූදානම්!","Add items to your pack.":"බඩු මල්ලට බඩු දමන්න.",
    "Quick add:":"ඉක්මනින් දමන්න:","Your pack is empty":"ඔබේ බඩු මල්ල හිස්","Browse products":"බඩු බලන්න",
    "Ready packs in your order":"ඔබේ ඇණවුමේ සූදානම් බඩු මලු",
    "You can add more items, but you can't take items out of a ready pack. Changed your mind? Remove the whole pack.":"සූදානම් මල්ලකට තවත් බඩු දමන්න පුළුවන්, නමුත් අඩු කරන්න බැහැ. එපා නම් මුළු මල්ලම ඉවත් කරන්න.",
    "quantity":"ප්‍රමාණය","is out of stock":"තොග නැත","← Back to pack":"← බඩු මල්ලට ආපසු",

    // ----- checkout -----
    "Delivery address":"බඩු ගෙනෙන ලිපිනය","Name":"නම","Your name":"ඔබේ නම","Enter your name":"ඔබේ නම ලියන්න","Enter your name.":"ඔබේ නම ලියන්න.",
    "WhatsApp number":"WhatsApp අංකය","Phone number":"දුරකථන අංකය","Your number":"ඔබේ අංකය",
    "Your WhatsApp login number. Order updates go here.":"ඔබ ඇතුළු වන WhatsApp අංකය. ඇණවුම ගැන පණිවිඩ එන්නේ මෙයටයි.",
    "Your account's phone number. We call this number about your order.":"ඔබේ දුරකථන අංකය. ඇණවුම ගැන අපි කතා කරන්නේ මේ අංකයටයි.",
    "Area":"ප්‍රදේශය","Choose…":"තෝරන්න…","Choose your area":"ඔබේ ප්‍රදේශය තෝරන්න",
    "Address":"ලිපිනය","Enter your address":"ඔබේ ලිපිනය ලියන්න","House number, street, nearby landmark":"ගෙදර අංකය, පාර, ළඟ ඇති හඳුනාගන්න පුළුවන් තැනක්",
    "Address label":"ලිපිනයට නමක්","Label":"නම","Office":"කාර්යාලය","Other":"වෙනත්",
    "Save this address to my profile":"මේ ලිපිනය මගේ විස්තරවල සුරකින්න","Make this my default address":"මෙය මගේ ප්‍රධාන ලිපිනය කරන්න",
    "Your profile already has 3 addresses, so this one won't be saved.":"ඔබ දැනටමත් ලිපින 3ක් සුරකලා තියෙනවා. ඒ නිසා මෙය සුරකින්නේ නැහැ.",
    "Choose a saved address":"සුරකින ලද ලිපිනයක් තෝරන්න","+ Add new address":"+ අලුත් ලිපිනයක් දමන්න","Deliver somewhere else":"වෙනත් තැනකට ගෙනැවිත් දෙන්න",
    "We don't deliver to this area now":"දැනට මේ ප්‍රදේශයට බඩු ගෙනැවිත් දෙන්නේ නැහැ",
    "Your location (optional)":"ඔබ ඉන්න තැන (අවශ්‍ය නම් පමණක්)","It helps the driver find your house. Use it only when you are at home.":"රියදුරුට ඔබේ ගෙදර ලේසියෙන් හොයාගන්න පුළුවන්. ගෙදර ඉන්න විට පමණක් මෙය ඔබන්න.",
    "Add my location":"මම ඉන්න තැන දමන්න","Update my location":"මම ඉන්න තැන නැවත දමන්න","Remove location":"තැන ඉවත් කරන්න","Finding you…":"ඔබ ඉන්න තැන සොයමින්…",
    "Add your home location":"ඔබේ ගෙදර තියෙන තැන දමන්න","Skip":"නැතුව යවන්න",
    "The driver can find your house easily. Tap the button only if you are at home now.":"රියදුරුට ඔබේ ගෙදර ලේසියෙන් හොයාගන්න පුළුවන්. දැන් ගෙදර ඉන්නවා නම් පමණක් බොත්තම ඔබන්න.",
    "This place is far from our delivery areas.":"මේ තැන අපි බඩු ගෙනැවිත් දෙන ප්‍රදේශවලින් ගොඩක් ඈතයි.",
    "If you are not at home now, tap Skip.":"දැන් ගෙදර නැත්නම්, \"නැතුව යවන්න\" ඔබන්න.",
    "✓ Location saved. We deliver here.":"✓ තැන සුරැකුවා. අපි මෙතනට ගෙනැවිත් දෙනවා.",
    "This browser can't share your location. That's OK, you can still order.":"මේ දුරකථනයෙන් ඔබ ඉන්න තැන ගන්න බැහැ. කමක් නැහැ, ඔබට ඇණවුම් කරන්න පුළුවන්.",
    "Location is blocked for this site.":"මේ වෙබ් අඩවියට ඔබ ඉන්න තැන බලන්න අවසර නැහැ.","We couldn't find your location.":"ඔබ ඉන්න තැන හොයාගන්න බැරි වුණා.",
    "That's OK, you can still order.":"කමක් නැහැ, ඔබට ඇණවුම් කරන්න පුළුවන්.",
    "If you are not at home now, tap Remove location.":"දැන් ගෙදර නැත්නම්, \"තැන ඉවත් කරන්න\" ඔබන්න.",
    "Delivery day and time":"බඩු ගෙනෙන දවස සහ වෙලාව","Day":"දවස","Time":"වෙලාව","Tomorrow":"හෙට","tomorrow":"හෙට","Next day":"ඊළඟ දවසේ","In {0} days":"දවස් {0}කින්","Full":"ඉඩ නැහැ",
    "Morning":"උදේ","Afternoon":"දවල්","Evening":"හවස",
    "Choose your area first. Then you can see the delivery days.":"මුලින්ම ඔබේ ප්‍රදේශය තෝරන්න. එවිට බඩු ගෙනෙන දවස් පෙන්වයි.",
    "All delivery times on this day are full. Please choose another day.":"මේ දවසේ සියලු වෙලාවල් පිරිලා. කරුණාකර වෙනත් දවසක් තෝරන්න.",
    "Note (optional)":"සටහනක් (අවශ්‍ය නම් පමණක්)","e.g. Leave it at the gate":"උදා: ගේට්ටුව ළඟ තියන්න",
    "Payment":"ගෙවීම","Cash on delivery":"බඩු ලැබුණු විට මුදල් ගෙවන්න","Pay when your order arrives":"ඇණවුම ගෙදරට ආවම ගෙවන්න",
    "Card (PayHere)":"කාඩ්පතෙන් (PayHere)","Pay safely on the PayHere page":"PayHere පිටුවෙන් ආරක්ෂිතව ගෙවන්න",
    "Use my wallet":"මගේ මුදල් පසුම්බියෙන් ගෙවන්න","Use my wallet (you have {0})":"මගේ මුදල් පසුම්බියෙන් ගෙවන්න (ඔබට {0}ක් තියෙනවා)",
    "Order summary":"ඇණවුමේ විස්තරය","Delivery":"ගෙනැවිත් දීම","Delivery fee":"ගෙනැවිත් දීමේ ගාස්තුව","Free":"නොමිලේ","Total":"මුළු මුදල",
    "Paid from wallet":"පසුම්බියෙන් ගෙව්වා","Place order":"ඇණවුම යවන්න","Pay with PayHere":"PayHere මගින් ගෙවන්න",
    "You get free delivery on this order.":"මේ ඇණවුම නොමිලේ ගෙනැවිත් දෙනවා.","Add {0} more for free delivery.":"නොමිලේ ගෙනැවිත් දීමට තවත් {0}ක බඩු දමන්න.",
    "You get {0} back to your wallet when this order is delivered.":"මේ ඇණවුම ලැබුණාම ඔබේ මුදල් පසුම්බියට {0}ක් ආපසු ලැබෙනවා.",
    "Please fix the fields marked in red.":"රතු පාටින් පෙන්වන තැන් නිවැරදි කරන්න.","Please choose a delivery time.":"බඩු ගෙනෙන වෙලාවක් තෝරන්න.",
    "Sending your order…":"ඔබේ ඇණවුම යවමින්…",

    // ----- order done -----
    "Order received!":"ඔබේ ඇණවුම ලැබුණා!","We got your order. You can follow it in My orders.":"ඔබේ ඇණවුම අපිට ලැබුණා. \"මගේ ඇණවුම්\" තුළ එය බලාගන්න පුළුවන්.",
    "Order number":"ඇණවුම් අංකය","Items":"බඩු","Your benefit from this order":"මේ ඇණවුමෙන් ඔබට ලැබෙන වාසිය",
    "You saved on prices":"මිලෙන් ඉතුරු වුණා","Back to your wallet after delivery":"බඩු ලැබුණාම පසුම්බියට ආපසු","Total benefit":"මුළු වාසිය",

    // ----- my orders -----
    "Loading your orders…":"ඔබේ ඇණවුම් ගෙනෙමින්…","{0} order":"ඇණවුම් {0}","{0} orders":"ඇණවුම් {0}","Order {0}":"ඇණවුම {0}",
    "{0} · {1} items · {2}":"{0} · බඩු {1} · {2}","{0} · {1} item · {2}":"{0} · බඩු {1} · {2}",
    "Delivery:":"ගෙනැවිත් දීම:","Ready packs:":"සූදානම් බඩු මලු:","Items ({0} products)":"බඩු (වර්ග {0})","Items ({0} product)":"බඩු (වර්ග {0})",
    "WhatsApp messages ({0})":"WhatsApp පණිවිඩ ({0})",
    "You saved (offers)":"ඉතුරු වුණා (දීමනා)","Paid from wallet (given back)":"පසුම්බියෙන් ගෙව්වා (ආපසු දුන්නා)",
    "Added to your wallet":"පසුම්බියට දැම්මා","To your wallet after delivery":"බඩු ලැබුණාම පසුම්බියට",
    "Order again":"නැවත ඇණවුම් කරන්න","Cancel order":"ඇණවුම අවලංගු කරන්න","Tap again to cancel":"අවලංගු කරන්න නැවත ඔබන්න",
    "You cancelled this order.":"ඔබ මේ ඇණවුම අවලංගු කළා.","No orders yet":"තවම ඇණවුම් නැහැ","When you place an order, you can follow it here.":"ඇණවුමක් කළාම, එය මෙතනින් බලාගන්න පුළුවන්.",
    "Start shopping":"බඩු ගන්න පටන් ගන්න","Try again":"නැවත උත්සාහ කරන්න",
    "Sorry, these items are not available now.":"සමාවෙන්න, මේ බඩු දැනට නැහැ.",
    "Added {0} products to your pack":"බඩු වර්ග {0}ක් ඔබේ මල්ලට දැම්මා","Added {0} products to your pack ({1} not available)":"බඩු වර්ග {0}ක් ඔබේ මල්ලට දැම්මා ({1}ක් දැනට නැහැ)",
    "Order {0} was cancelled.":"ඇණවුම {0} අවලංගු කළා.","Could not cancel. Please try again.":"අවලංගු කරන්න බැරි වුණා. නැවත උත්සාහ කරන්න.",
    "Your order {0} is being packed now.":"ඔබේ ඇණවුම {0} දැන් අසුරමින් ඉන්නවා.",
    "Your order {0} was delivered. Thank you for shopping with Kadamalla!":"ඔබේ ඇණවුම {0} භාර දුන්නා. කඩමල්ලෙන් බඩු ගත්තට ස්තූතියි!",
    "Your order {0} was cancelled. Please contact us if you have any questions.":"ඔබේ ඇණවුම {0} අවලංගු කළා. ප්‍රශ්නයක් ඇත්නම් අපිට කතා කරන්න.",

    // ----- wallet -----
    "My wallet":"මගේ මුදල් පසුම්බිය","Use it at checkout":"ඇණවුම් කරන විට ගෙවන්න පුළුවන්","Money back when an order is delivered":"ඇණවුම ලැබුණාම මුදල් ආපසු",
    "+ {0}":"+ {0}","+ {0} after delivery":"බඩු ලැබුණාම + {0}","Could not load your wallet.":"මුදල් පසුම්බිය පෙන්වන්න බැරි වුණා.",
    "No wallet money yet. You get money back when an order is delivered.":"තවම පසුම්බියේ මුදල් නැහැ. ඇණවුමක් ලැබුණාම මුදල් ආපසු ලැබෙනවා.",
    "You get money back to your wallet when an order is delivered. At checkout, tick \"Use my wallet\" to pay with it.":"ඇණවුමක් ලැබුණාම ඔබේ මුදල් පසුම්බියට මුදල් ආපසු ලැබෙනවා. ඒ මුදලින් ගෙවන්න, ඇණවුම් කරන විට \"මගේ මුදල් පසුම්බියෙන් ගෙවන්න\" තෝරන්න.",

    // ----- profile and addresses -----
    "Profile photo":"ඔබේ පින්තූරය","Change photo":"පින්තූරය මාරු කරන්න","Add photo":"පින්තූරයක් දමන්න","Remove photo":"පින්තූරය ඉවත් කරන්න",
    "Choose a profile photo":"ඔබේ පින්තූරයක් තෝරන්න","Save profile":"විස්තර සුරකින්න","Saved ✓":"සුරැකුවා ✓",
    "Delete my account":"මගේ ගිණුම මකන්න","You log in with this WhatsApp number.":"ඔබ ඇතුළු වන්නේ මේ WhatsApp අංකයෙන්.","This is your account's phone number.":"මෙය ඔබේ දුරකථන අංකය.",
    "Photo saved ✓":"පින්තූරය සුරැකුවා ✓","Photo removed.":"පින්තූරය ඉවත් කළා.","Please choose a photo (image file).":"කරුණාකර පින්තූරයක් තෝරන්න.",
    "This photo is too big. Please choose one under 15 MB.":"මේ පින්තූරය ලොකු වැඩියි. 15 MB ට අඩු එකක් තෝරන්න.","We couldn't open this photo. Please try another one.":"මේ පින්තූරය අරින්න බැරි වුණා. වෙනත් එකක් තෝරන්න.",
    "My addresses":"මගේ ලිපින","You can save up to 3 addresses. At checkout, just pick one.":"ලිපින 3ක් දක්වා සුරකින්න පුළුවන්. ඇණවුම් කරන විට එකක් තෝරන්න විතරයි තියෙන්නේ.",
    "You already have 3 addresses (the limit). To add a new one, remove or edit an old one.":"ඔබට දැනටමත් ලිපින 3ක් තියෙනවා (උපරිමය). අලුත් එකක් දමන්න, පරණ එකක් ඉවත් කරන්න හෝ වෙනස් කරන්න.",
    "No saved addresses yet. Use the button below to add one.":"තවම ලිපින සුරකලා නැහැ. එකක් දමන්න පහළ බොත්තම ඔබන්න.",
    "Edit":"වෙනස් කරන්න","Make default":"ප්‍රධාන කරන්න","Default":"ප්‍රධාන","Remove":"ඉවත් කරන්න","Tap again to remove":"ඉවත් කරන්න නැවත ඔබන්න",
    "Edit address":"ලිපිනය වෙනස් කරන්න","New address":"අලුත් ලිපිනය","Save address":"ලිපිනය සුරකින්න","Cancel":"එපා","Continue":"ඊළඟට",
    "You are logged out.":"ඔබ ඉවත් වුණා.","Your account is deleted.":"ඔබේ ගිණුම මැකුවා.",
    "Delete your account? Your login, your Google or Facebook link and your saved addresses will be removed. This cannot be undone.":"ඔබේ ගිණුම මකන්නද? ඔබේ ගිණුම, Google හෝ Facebook සම්බන්ධය සහ සුරකින ලද ලිපින සියල්ල මැකෙනවා. ආපසු ගන්න බැහැ.",

    // ----- login -----
    "Log in or sign up":"ඇතුළු වන්න හෝ අලුතින් ගිණුමක් හදන්න","Log in to order and follow your orders.":"ඇණවුම් කරන්න සහ ඇණවුම් බලන්න ඇතුළු වන්න.",
    "Log in to place your order. Your pack is kept.":"ඇණවුම් කරන්න ඇතුළු වන්න. ඔබේ බඩු මල්ල එහෙමම තියෙනවා.",
    "Log in to see your orders.":"ඔබේ ඇණවුම් බලන්න ඇතුළු වන්න.","Log in to see your profile and addresses.":"ඔබේ විස්තර සහ ලිපින බලන්න ඇතුළු වන්න.",
    "We send a 6-digit code to your WhatsApp.":"අපි ඔබේ WhatsApp එකට ඉලක්කම් 6ක කේතයක් එවනවා.",
    "We will send a 6-digit code to your WhatsApp.":"අපි ඔබේ WhatsApp එකට ඉලක්කම් 6ක කේතයක් එවනවා.",
    "Continue with Facebook":"Facebook හරහා ඇතුළු වන්න","Continue with Google":"Google හරහා ඇතුළු වන්න",
    "Send code on WhatsApp":"WhatsApp එකට කේතය එවන්න","No WhatsApp? Get the code by SMS":"WhatsApp නැද්ද? SMS මගින් කේතය ගන්න",
    "Send by SMS instead":"SMS මගින් එවන්න","Send on WhatsApp instead":"WhatsApp එකට එවන්න",
    "Enter the code":"කේතය ලියන්න","We sent a 6-digit code to":"ඉලක්කම් 6ක කේතයක් එව්වා:","6-digit code":"ඉලක්කම් 6ක කේතය",
    "Didn't get the code?":"කේතය ආවේ නැද්ද?","Paste code":"කේතය අලවන්න","On WhatsApp":"WhatsApp එකට","By SMS":"SMS මගින්","It works for 5 minutes.":"විනාඩි 5ක් වැඩ කරනවා.",
    "No code to paste. Copy the 6-digit code first.":"අලවන්න කේතයක් නැහැ. මුලින්ම ඉලක්කම් 6ක කේතය පිටපත් කරන්න.","Could not read the copied code. Type it in the boxes.":"පිටපත් කළ කේතය කියවන්න බැරි වුණා. කොටු වල ලියන්න.",
    "Number {0} of {1}":"ඉලක්කම {0} ({1}න්)","Resend code":"කේතය නැවත එවන්න","Resend code in {0}s":"තත්පර {0}කින් කේතය නැවත එවන්න",
    "Demo only, no message is sent. Your code is":"මෙය පරීක්ෂණයක් පමණයි, පණිවිඩයක් යවන්නේ නැහැ. ඔබේ කේතය:",
    "Add your phone number":"ඔබේ දුරකථන අංකය දමන්න","Enter a valid number (07XXXXXXXX)":"නිවැරදි අංකයක් දමන්න (07XXXXXXXX)",
    "Enter a valid WhatsApp number, like 077 123 4567.":"නිවැරදි WhatsApp අංකයක් දමන්න, 077 123 4567 වගේ.","Enter a valid phone number, like 077 123 4567.":"නිවැරදි දුරකථන අංකයක් දමන්න, 077 123 4567 වගේ.",
    "Welcome":"ආයුබෝවන්","is checked. What is your name?":"හරි. ඔබේ නම මොකක්ද?",
    "We use your number only for your orders and order updates.":"ඔබේ අංකය අපි පාවිච්චි කරන්නේ ඔබේ ඇණවුම් සහ ඒ ගැන පණිවිඩ වලට පමණයි.","Privacy policy":"ඔබේ තොරතුරු ආරක්ෂාව","Terms":"නියම සහ කොන්දේසි","Privacy":"ඔබේ තොරතුරු ආරක්ෂාව",
    "Your Facebook is connected.":"ඔබේ Facebook එක සම්බන්ධ කළා.","Facebook is connected (demo).":"Facebook සම්බන්ධ කළා (පරීක්ෂණ).",
    "Facebook does not share your phone number, so please add your WhatsApp number once.":"Facebook එකෙන් දුරකථන අංකය ලැබෙන්නේ නැහැ. ඒ නිසා එක වරක් ඔබේ WhatsApp අංකය දමන්න.",
    "Your Google account is connected.":"ඔබේ Google ගිණුම සම්බන්ධ කළා.",
    "Facebook does not share your phone number, so please add it once. We use it for your orders.":"Facebook එකෙන් දුරකථන අංකය ලැබෙන්නේ නැහැ. ඒ නිසා එක වරක් එය දමන්න. එය පාවිච්චි කරන්නේ ඔබේ ඇණවුම් වලට පමණයි.",
    "Google does not share your phone number, so please add it once. We use it for your orders.":"Google එකෙන් දුරකථන අංකය ලැබෙන්නේ නැහැ. ඒ නිසා එක වරක් එය දමන්න. එය පාවිච්චි කරන්නේ ඔබේ ඇණවුම් වලට පමණයි.",
    "Google login could not load. Check your internet, then reload the page.":"Google ඇතුළු වීම පෙන්වන්න බැරි වුණා. අන්තර්ජාලය බලලා පිටුව නැවත අරින්න.",
    "Login is not open yet. Please try again later.":"ඇතුළු වීම තවම විවෘත නැහැ. ටික වේලාවකින් නැවත උත්සාහ කරන්න.",
    "Facebook is still loading. Please try again in a moment.":"Facebook තවම එමින් තියෙනවා. ටිකකින් නැවත උත්සාහ කරන්න.","Facebook login is not ready yet. Please use WhatsApp.":"Facebook හරහා ඇතුළු වීම තවම සූදානම් නැහැ. WhatsApp පාවිච්චි කරන්න.","Facebook login is not ready yet.":"Facebook හරහා ඇතුළු වීම තවම සූදානම් නැහැ.",
    "Please ask for a code first.":"මුලින්ම කේතයක් ඉල්ලන්න.","Please wait a few seconds before asking again.":"නැවත ඉල්ලන්න කලින් තත්පර කීපයක් ඉන්න.",
    "Too many codes for this number. Please try again in {0} min.":"මේ අංකයට කේත ගොඩක් ඉල්ලලා. විනාඩි {0}කින් නැවත උත්සාහ කරන්න.",
    "Enter all {0} numbers of the code.":"කේතයේ ඉලක්කම් {0}ම දමන්න.","This code has expired. Please ask for a new code.":"මේ කේතය කල් ඉකුත් වුණා. අලුත් කේතයක් ඉල්ලන්න.",
    "Too many wrong codes. Please ask for a new code.":"වැරදි කේත ගොඩක් දැම්මා. අලුත් කේතයක් ඉල්ලන්න.","Wrong code.":"කේතය වැරදියි.",
    "Something went wrong. Please start again.":"මොකක් හරි වැරදුණා. මුල ඉඳන් කරන්න.","Something went wrong. Please try again.":"මොකක් හරි වැරදුණා. නැවත උත්සාහ කරන්න.",
    "Please use a shorter name.":"කෙටි නමක් දමන්න.","Please tap Continue with Google again.":"\"Google හරහා ඇතුළු වන්න\" නැවත ඔබන්න.","Please tap Continue with Facebook again.":"\"Facebook හරහා ඇතුළු වන්න\" නැවත ඔබන්න.",
    "This number already has an account. Please use another number.":"මේ අංකයට දැනටමත් ගිණුමක් තියෙනවා. වෙනත් අංකයක් දමන්න.",
    "No connection. Please check your internet and try again.":"අන්තර්ජාලය නැහැ. අන්තර්ජාලය බලලා නැවත උත්සාහ කරන්න.","Please log in again.":"නැවත ඇතුළු වන්න.",
    "← Back":"← ආපසු","← Change number":"← අංකය මාරු කරන්න","or":"නැත්නම්","Fill it":"දමන්න","Back":"ආපසු","Change number":"අංකය මාරු කරන්න",

    // free WhatsApp login (the customer sends the code)
    "Log in with WhatsApp":"WhatsApp හරහා ඇතුළු වන්න","Open WhatsApp":"WhatsApp විවෘත කරන්න","Send us the code":"අපිට කේතය එවන්න",
    "Send it from your own WhatsApp. That is how we know your number.":"ඔබේම WhatsApp එකෙන් එවන්න. එතකොට අපිට ඔබේ අංකය දැනගන්න පුළුවන්.",
    "Tap Open WhatsApp.":"\"WhatsApp විවෘත කරන්න\" ඔබන්න.",
    "Press Send in WhatsApp. The message is already written.":"WhatsApp එකේ Send ඔබන්න. පණිවිඩය ලියලා තියෙන්නේ.",
    "Come back to this page. You will be logged in by itself.":"ආපහු මේ පිටුවට එන්න. ඉබේම ඇතුළු වෙනවා.",
    "Waiting for your message":"ඔබේ පණිවිඩය එනකන් බලාගෙන ඉන්නවා","WhatsApp is on another phone?":"WhatsApp තියෙන්නේ වෙන ෆෝන් එකකද?",
    "Send this code to this number with WhatsApp:":"මේ කේතය මේ අංකයට WhatsApp කරන්න:",
    "Send it only if you are logging in yourself. If someone else asked you to send it, do not send it.":"මේක එවන්න ඕන ඔබම ඇතුළු වෙනවා නම් විතරයි. වෙන කෙනෙක් එවන්න කිව්වා නම් එවන්න එපා.",
    "Is this your number? Check it with WhatsApp":"මේ ඔබේ අංකයද? WhatsApp එකෙන් තහවුරු කරන්න",
    "This code has expired. Please get a new code.":"මේ කේතය කල් ඉකුත් වුණා. අලුත් කේතයක් ගන්න.",
    "WhatsApp did not show us your phone number. Please log in with Google.":"WhatsApp එකෙන් ඔබේ අංකය අපිට පෙන්නුවේ නැහැ. Google හරහා ඇතුළු වන්න.",
    "Please use a Sri Lankan WhatsApp number, or log in with Google.":"ලංකාවේ WhatsApp අංකයක් පාවිච්චි කරන්න, නැත්නම් Google හරහා ඇතුළු වන්න.",
    "WhatsApp login is not ready yet.":"WhatsApp හරහා ඇතුළු වීම තවම සූදානම් නැහැ.",
    "Too many requests. Please wait a minute and try again.":"ඉල්ලීම් ගොඩක් එකපාර ආවා. විනාඩියකින් නැවත උත්සාහ කරන්න.",
    "Too many codes from this network. Please try again later.":"මේ අන්තර්ජාල සම්බන්ධයෙන් කේත ගොඩක් ඉල්ලලා. පස්සේ නැවත උත්සාහ කරන්න.",

    // ----- demo notice -----
    "This is a demo. No data is sent.":"මෙය පරීක්ෂණ අඩවියක්. කිසිම තොරතුරක් යවන්නේ නැහැ.","The products and prices on this page are samples.":"මේ පිටුවේ බඩු සහ මිල උදාහරණ පමණයි.",
  };
  // the same English with another Sinhala word in one place (first match wins)
  // the section names only on their tiles and page title: a category with the same name stays as it is
  const CTX=[[".tabs a,.nav a,.drawer nav a",{"Home":"මුල් පිටුව"}],
    ["#secs,#pTitle.sct,#ckBody .sct",{"Grocery":"ගෙදර බඩු","Vegetables":"එළවළු","Chocolate":"චොකලට්","Cakes":"කේක්","Books and pencils":"පොත් සහ පැන්සල්","Shoes and bags":"සපත්තු සහ බෑග්"}]];
  // Sinhala names that are there from the start (left: the name in the shop, small letters). They fill the
  // "Sinhala names" page in the admin. What is saved there comes first (own); an empty one means English.
  const NM=new Map(Object.entries({
    "dry fish":"වියළි මාළු","karawala":"කරවල",
    "halmassan oluwa sahitha":"හාල්මැස්සන් ඔලුව සහිත","halmassan oluwa rahitha":"හාල්මැස්සන් ඔලුව රහිත",
    "katta karawala":"කට්ටා කරවල","kelawalla karawala":"කෙලවල්ලා කරවල","bala karawala":"බල කරවල","keeramin karawala":"කීරමින් කරවල",
    "keelan karawala":"කීලන් කරවල","mora karawala":"මෝර කරවල","thalapath karawala":"තලපත් කරවල","paraw karawala":"පරව් කරවල",
    "salaya karawala":"සාලයා කරවල","kumbalawa karawala":"කුම්බලාවා කරවල","wanna karawala":"වන්නා කරවල","isso karawala":"ඉස්සෝ කරවල",
    "dello karawala":"දැල්ලෝ කරවල","umbalakada keli":"උම්බලකඩ කෑලි","umbalakada kudu":"උම්බලකඩ කුඩු",
  }));
  let own=new Map();
  const nm=s=>{const k=s.toLowerCase();return(own.has(k)?own.get(k):NM.get(k))||null},nmOr=s=>nm(s)??s;
  // English with names in it (area, customer, product): [pattern, Sinhala maker]. null: try the next one
  const PAT=[
    [/^Welcome(?: back)?, (.+)!$/,m=>`ආයුබෝවන් ${m[1]}!`],
    [/^Facebook is linked\. Welcome, (.+)!$/,m=>`Facebook සම්බන්ධ කළා. ආයුබෝවන් ${m[1]}!`],
    [/^Google is linked\. Welcome, (.+)!$/,m=>`Google සම්බන්ධ කළා. ආයුබෝවන් ${m[1]}!`],
    [/^Hi (.+), your Facebook is connected\.$/,m=>`ආයුබෝවන් ${m[1]}, ඔබේ Facebook එක සම්බන්ධ කළා.`],
    [/^Hi (.+), your Google account is connected\.$/,m=>`ආයුබෝවන් ${m[1]}, ඔබේ Google ගිණුම සම්බන්ධ කළා.`],
    [/^Home baker · (.+)$/,m=>`ගෙදර කේක් හදන කෙනෙක් · ${tr(m[1])||m[1]}`],
    [/^Hi (.+)$/,m=>`ආයුබෝවන් ${m[1]}`],
    [/^(.+) \+(\d+) more$/,m=>`${m[1]} +තව ${m[2]}`],
    [/^Size of (.+)$/,m=>`${nmOr(m[1])} ප්‍රමාණය`],
    [/^Add one (.+)$/,m=>`${nmOr(m[1])}: තව එකක්`],
    [/^Add (.+)$/,m=>`${nmOr(m[1])} දමන්න`],
    [/^One more (.+)$/,m=>`${nmOr(m[1])}: තව එකක්`],
    [/^One less (.+)$/,m=>`${nmOr(m[1])}: එකක් අඩුවෙන්`],
    [/^Remove one (.+)$/,m=>`${nmOr(m[1])}: එකක් අඩු කරන්න`],
    [/^(?:How many (.+)|(.+) quantity)$/,m=>`${nmOr(m[1]||m[2])}: කීයක්ද`],
    [/^(.+) is out of stock$/,m=>`${nmOr(m[1])}: තොග නැත`],
    [/^Sorry, only (\d+) left of (.+)\.$/,m=>`සමාවෙන්න, ${nmOr(m[2])} ඉතුරු ${m[1]}ක් පමණයි.`],
    [/^Added (\d+) × (.+?)( · Rs [\d,.]+)?$/,m=>`මල්ලට දැම්මා: ${m[1]} × ${nmOr(m[2])}${m[3]||""}`],
    // "2 × name" (checkout, My orders) and "2 × name, 1 × name" (ready pack): only when a name has Sinhala
    [/^\d+ × ./,m=>{let y=false;const o=m.input.split(/, (?=\d+ × )/).map(x=>x.replace(/^(\d+ × )(.+)$/,(a,q,n)=>{const t=nm(n);if(t==null)return a;y=true;return q+t}));return y?o.join(", "):null}],
    [/^Other (.+)$/,m=>{const t=nm(m[1]);return t&&`වෙනත් ${t}`}],
    [/^To (.+), we can deliver from (.+) \((.+)\)\.$/,m=>`${m[1]} ප්‍රදේශයට ${tr(m[2])||m[2]} (${dt(m[3])}) සිට බඩු ගෙනැවිත් දෙන්න පුළුවන්.`],
    [/^This location is far from our delivery areas \((.+)\)\.$/,m=>`මේ තැන අපි බඩු ගෙනැවිත් දෙන ප්‍රදේශවලින් (${m[1]}) ගොඩක් ඈතයි.`],
    [/^This place is not in (.+), the area you chose\.$/,m=>`මේ තැන ඔබ තෝරපු ${m[1]} ප්‍රදේශයේ නෙවෙයි.`],
    [/^Your location is far from (.+)\.$/,m=>`ඔබ ඉන්න තැන ${m[1]} ප්‍රදේශයෙන් ගොඩක් ඈතයි.`],
    [/^Choose (.+) as your area, or tap Remove location\.$/,m=>`ප්‍රදේශය ලෙස ${m[1]} තෝරන්න, නැත්නම් "තැන ඉවත් කරන්න" ඔබන්න.`],
    [/^We sent your order details to (.+) on WhatsApp \(demo\)\. You can follow your order in My orders\.$/,m=>`ඔබේ ඇණවුමේ විස්තර ${m[1]} අංකයට WhatsApp මගින් එව්වා (පරීක්ෂණ). "මගේ ඇණවුම්" තුළ ඇණවුම බලාගන්න පුළුවන්.`],
    [/^The shop changed your items on (.+)\. New total (Rs [\d,.]+) \(was (Rs [\d,.]+)\)\.$/,m=>`${dt(m[1])} දවසේ කඩේ ඔබේ බඩු වෙනස් කළා. අලුත් මුළු මුදල ${m[2]} (කලින් ${m[3]}).`],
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
    const na=nm(k);if(na!=null)return na;
    const toks=[],tpl=k.replace(TOK,x=>{toks.push(x);return"{"+(toks.length-1)+"}"});
    if(toks.length&&SI[tpl]!=null)return SI[tpl].replace(/\{(\d)\}/g,(_,i)=>dt(toks[i]));
    for(const[re,f]of PAT){const m=k.match(re),t=m&&f(m);if(t!=null)return t}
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
  const SKIP="#aTop,#aSide,#dTop,#sTop,[id^=vAdm],#vDrv,#vSel,#admNote,[translate=no],[data-notr],script,style,textarea,title";
  const ATTRS=["placeholder","aria-label","title","alt"];
  const KEY="lang";
  let cur="en";
  try{cur=localStorage.getItem(KEY)==="si"?"si":"en"}catch(e){}
  const orig=new WeakMap(),mine=new WeakMap();   // text node -> English / the Sinhala we wrote
  const aOrig=new WeakMap(),aMine=new WeakMap(); // element -> {attr: English} / {attr: Sinhala}
  const miss=new Set();                          // English with no Sinhala yet (Lang.miss() to see)
  const skip=el=>!el||!!el.closest(SKIP);
  // admin and driver pages are always English, popups and messages too (app.js sets these classes)
  const staff=()=>!!document.body&&(document.body.classList.contains("is-admin")||document.body.classList.contains("is-driver")||document.body.classList.contains("is-seller"));
  const on=()=>cur==="si"&&!staff();

  const doText=n=>{
    const v=n.nodeValue;
    if(mine.get(n)===v)return;                   // our own change
    mine.delete(n);orig.set(n,v);
    if(!on()||!/[A-Za-z]/.test(v)||skip(n.parentElement))return;
    ctxEl=n.parentElement;const t=tr(v);ctxEl=null;
    if(t==null){miss.add(norm(v));return}
    const o=v.match(/^\s*/)[0]+t+v.match(/\s*$/)[0];
    mine.set(n,o);n.nodeValue=o;
  };
  const doAttr=(el,a)=>{
    const v=el.getAttribute(a);if(v==null)return;
    const m=aMine.get(el)||{};if(m[a]===v)return;
    const o=aOrig.get(el)||{};o[a]=v;aOrig.set(el,o);delete m[a];aMine.set(el,m);
    if(!on()||!/[A-Za-z]/.test(v)||skip(el))return;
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
    document.querySelectorAll("[data-lang]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lang===cur)));
  };
  const set=(l,save)=>{
    l=l==="si"?"si":"en";
    try{localStorage.setItem(KEY,l)}catch(e){}
    if(save&&typeof Auth!=="undefined"&&Auth.isIn())Auth.setLang(l);
    if(l===cur){draw();return}
    cur=l;draw();apply();
  };
  // Sinhala on the page only when it is chosen and this is a customer page
  let was=false;
  const apply=()=>{
    const n=on();document.documentElement.lang=n?"si":"en";
    if(n===was)return;was=n;
    if(n)walk(document.body);else undo();
  };
  // the Sinhala names from the server (or this browser on the demo site): {"english name": "Sinhala name"}
  const names=o=>{
    const n=new Map(Object.entries(o&&typeof o==="object"?o:{}).filter(x=>typeof x[1]==="string"));
    if(n.size===own.size&&[...n].every(([k,v])=>own.get(k)===v))return;
    own=n;if(was){undo();walk(document.body)}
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
    draw();apply();
    obs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
    // going to / leaving an admin or driver page (body class from app.js)
    new MutationObserver(apply).observe(document.body,{attributes:true,attributeFilter:["class"]});
  };
  if(document.body)start();else document.addEventListener("DOMContentLoaded",start);

  return{
    get lang(){return cur},
    t:s=>on()?tr(s)??s:s,   // for confirm() and other text not on the page
    set,sync,ask,names,
    name:s=>nm(norm(s||""))||"",             // the Sinhala name now ("" = none): js/admin-names.js
    first:s=>NM.has(norm(s||"").toLowerCase()),   // has one from the start, so an empty box is saved as ""
    miss:()=>[...miss],
  };
})();
