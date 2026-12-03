// Long-form marketing content, kept per language (features, how it works, FAQ).
export type IconKey = "package" | "history" | "users" | "send" | "log" | "shield" | "languages" | "moon" | "phone";

export type Content = {
  features: {
    title: string; sub: string;
    grid: { icon: IconKey; t: string; d: string }[];
    showcase: { tag: string; t: string; d: string; points: string[] }[];
    facts: { v: string; l: string }[];
    gridTitle: string;
  };
  how: {
    title: string; sub: string;
    steps: { t: string; d: string; tip: string }[];
    tipLabel: string;
    dayTitle: string; daySub: string;
    day: { time: string; t: string; d: string }[];
  };
  faq: {
    title: string; sub: string;
    groups: { id: string; name: string; items: { q: string; a: string }[] }[];
    stillT: string; stillD: string; stillCta: string;
  };
};

const en: Content = {
  features: {
    title: "Built for the way shops really work",
    sub: "From the morning rate change to the last customer message, every step is made simple, fast and private.",
    gridTitle: "Everything in one place",
    grid: [
      { icon: "package", t: "Products and prices", d: "Add what you sell once. Edit all of today's prices together in a single table." },
      { icon: "history", t: "Price history", d: "Every price change is recorded, so you can always see what you charged and when." },
      { icon: "users", t: "Customer list", d: "Keep customer names and WhatsApp numbers organised, with quick search." },
      { icon: "send", t: "WhatsApp send box", d: "Pick customers and products, preview the exact message, then send with one tap each." },
      { icon: "log", t: "Message history", d: "See every price list you have sent and how many customers received it." },
      { icon: "shield", t: "Private by design", d: "Each store lives in its own isolated space. No store can ever see another's data." },
      { icon: "languages", t: "Hindi and English", d: "Switch the whole app between हिन्दी and English whenever you like." },
      { icon: "moon", t: "Light and dark mode", d: "A comfortable screen in daylight or at night, remembered for next time." },
      { icon: "phone", t: "Works on your phone", d: "Update prices from the shop counter or on the go, no installation needed." },
    ],
    showcase: [
      {
        tag: "Prices", t: "Update every rate in one table",
        d: "No more editing items one by one. Open Today's prices, change what moved, and save once.",
        points: ["Unchanged products stay as they are", "Clear flags show which prices were not updated today", "Every change is saved in your price history"],
      },
      {
        tag: "Sending", t: "Send to customers in a few taps",
        d: "Choose who should get today's rates, check the message, and go through your customers one by one.",
        points: ["Exact preview before anything is sent", "Your own WhatsApp, so your number stays safe", "Progress bar shows who is left"],
      },
      {
        tag: "Security", t: "Your business data stays yours",
        d: "Every store is separated inside the database itself, protected by strong passwords and secure sessions.",
        points: ["Data isolated per store at database level", "Passwords stored only as strong hashes", "No ads, no third-party trackers"],
      },
    ],
    facts: [
      { v: "₹500", l: "starting price per store / month" },
      { v: "2", l: "languages: English and हिन्दी" },
      { v: "1 tap", l: "to message each customer" },
      { v: "0", l: "ad or tracking scripts" },
    ],
  },
  how: {
    title: "From first message to first price list",
    sub: "Getting started is simple. Here is exactly what happens, step by step.",
    tipLabel: "Tip",
    steps: [
      { t: "Contact us", d: "Fill in the short form on the Contact page and choose “Request an account”. Tell us your store name and how many stores you run.", tip: "Mention all your stores now to get the best multi-store price." },
      { t: "We set up your account", d: "The owner reviews your request and creates your account. You receive your login email and a temporary password.", tip: "You will be asked to choose your own password the first time you log in." },
      { t: "Add products and customers", d: "Enter the items you sell and the WhatsApp numbers of your customers. Already have a list? Import it from a CSV file.", tip: "A CSV with two columns, name and phone, is all you need." },
      { t: "Update today's prices", d: "Open Today's prices and change the rates that moved. Everything is saved together, with history.", tip: "Products without a price are skipped automatically." },
      { t: "Send on WhatsApp", d: "Select customers, preview the message and start sending. WhatsApp opens with the message ready for each one.", tip: "You only tap Send, so your number is never at risk." },
    ],
    dayTitle: "A typical morning",
    daySub: "Most shops finish their daily price update in just a few minutes.",
    day: [
      { time: "Step 1", t: "Check the rates", d: "Note the new market rates for the day." },
      { time: "Step 2", t: "Update in one table", d: "Change the prices that moved and save once." },
      { time: "Step 3", t: "Send to customers", d: "Tap through your customer list and you are done." },
    ],
  },
  faq: {
    title: "Frequently asked questions",
    sub: "Quick answers to the things shop owners ask us most.",
    stillT: "Still have questions?", stillD: "We are happy to help. Send us a message and we will get back to you.", stillCta: "Contact us",
    groups: [
      {
        id: "start", name: "Getting started",
        items: [
          { q: "How do I get an account?", a: "Go to the Contact page and choose “Request an account”. The owner reviews your request and sends you your login details." },
          { q: "How long does setup take?", a: "Once your account is created you can log in straight away. Adding your products and customers usually takes only a few minutes." },
          { q: "Do my customers need to install anything?", a: "No. They simply receive a normal WhatsApp message from your number." },
          { q: "Can I use it on my phone?", a: "Yes. The site is designed for phones as well as computers, so you can update and send prices from anywhere." },
        ],
      },
      {
        id: "pricing", name: "Pricing and billing",
        items: [
          { q: "How much does it cost?", a: "₹500 per store per month for a single store." },
          { q: "Do you offer discounts for multiple stores?", a: "Yes. 2 to 4 stores get 10% off every store (₹450 each), 5 to 9 stores get 15% off (₹425 each), and 10 or more stores get 20% off (₹400 each)." },
          { q: "Is there a setup fee?", a: "No. There is no setup fee and no hidden charge." },
          { q: "How do I pay?", a: "Billing is arranged directly with the owner when your account is created. We will share the details with you." },
        ],
      },
      {
        id: "use", name: "Using the app",
        items: [
          { q: "How are messages sent?", a: "The app opens WhatsApp with the message already written for each customer, and you tap Send. We never log in to your WhatsApp." },
          { q: "Can I send to all my customers at once?", a: "You can select all customers and go through them in a queue. WhatsApp needs one tap per chat, which also keeps your number safe from bans." },
          { q: "Can I import my existing customer list?", a: "Yes. Upload a CSV file with two columns, name and phone, and everything is added in one go. Duplicates are skipped." },
          { q: "What if I forget to update a price?", a: "Your dashboard shows how many prices were not updated today, and products without a price are left out of the message." },
        ],
      },
      {
        id: "security", name: "Security and privacy",
        items: [
          { q: "Is my data private?", a: "Yes. Each store has its own isolated space, enforced by the database itself, so one store can never read another's data." },
          { q: "Can the owner see my customers and prices?", a: "No. The owner can only see your account details and simple counts, not your products, prices or customer list." },
          { q: "I forgot my password. What now?", a: "Ask the owner to reset it. You will receive a temporary password and be asked to choose a new one." },
          { q: "Can I delete my data?", a: "Yes. Contact us and we will export or permanently delete your account and data." },
        ],
      },
    ],
  },
};

const hi: Content = {
  features: {
    title: "दुकान के असली काम के हिसाब से बना",
    sub: "सुबह भाव बदलने से लेकर आख़िरी ग्राहक को संदेश भेजने तक, हर कदम आसान, तेज़ और सुरक्षित।",
    gridTitle: "सब कुछ एक ही जगह",
    grid: [
      { icon: "package", t: "माल और भाव", d: "जो बेचते हैं, एक बार जोड़ दें। आज के सारे भाव एक ही तालिका में एक साथ बदलें।" },
      { icon: "history", t: "भावों का रिकॉर्ड", d: "हर बदलाव दर्ज रहता है, ताकि आप हमेशा देख सकें कि कब क्या भाव लगाया था।" },
      { icon: "users", t: "ग्राहकों की सूची", d: "ग्राहकों के नाम और व्हाट्सऐप नंबर सलीके से रखें, और तुरंत खोजें।" },
      { icon: "send", t: "व्हाट्सऐप से भेजें", d: "ग्राहक और माल चुनें, संदेश ठीक वैसा ही देख लें जैसा जाएगा, और एक-एक टैप में भेजें।" },
      { icon: "log", t: "भेजे गए संदेशों का रिकॉर्ड", d: "देखें कि कौन-सी भाव-सूची कब भेजी और कितने ग्राहकों तक पहुँची।" },
      { icon: "shield", t: "शुरू से सुरक्षित", d: "हर दुकान की अपनी अलग जगह है। कोई दुकान दूसरी का डेटा कभी नहीं देख सकती।" },
      { icon: "languages", t: "हिन्दी और अंग्रेज़ी", d: "जब चाहें पूरे ऐप को हिन्दी या English में बदल लें।" },
      { icon: "moon", t: "लाइट और डार्क मोड", d: "दिन की रोशनी हो या रात, आँखों को आराम। आपकी पसंद अगली बार भी याद रहती है।" },
      { icon: "phone", t: "फ़ोन पर भी आसान", d: "दुकान के काउंटर से या कहीं से भी भाव बदलें, कुछ इंस्टॉल करने की ज़रूरत नहीं।" },
    ],
    showcase: [
      {
        tag: "भाव", t: "सारे भाव एक ही तालिका में बदलें",
        d: "अब एक-एक माल खोलकर बदलने की ज़रूरत नहीं। \"आज के भाव\" खोलें, जो बदला है वही बदलें, और एक बार सहेज दें।",
        points: ["जिनका भाव नहीं बदला वे जैसे हैं वैसे रहते हैं", "साफ़ निशान बताते हैं कि आज कौन-से भाव नहीं बदले", "हर बदलाव भावों के रिकॉर्ड में दर्ज होता है"],
      },
      {
        tag: "भेजना", t: "कुछ ही टैप में ग्राहकों तक पहुँचें",
        d: "तय करें कि आज के भाव किसे भेजने हैं, संदेश जाँचें, और ग्राहकों को एक-एक करके भेजते जाएँ।",
        points: ["भेजने से पहले संदेश का पूरा नज़ारा", "आपका अपना व्हाट्सऐप, इसलिए आपका नंबर सुरक्षित", "प्रगति पट्टी बताती है कि कितने बाकी हैं"],
      },
      {
        tag: "सुरक्षा", t: "आपके कारोबार का डेटा सिर्फ़ आपका",
        d: "हर दुकान डेटाबेस के अंदर ही अलग रखी जाती है, और मज़बूत पासवर्ड व सुरक्षित सेशन से बचाई जाती है।",
        points: ["हर दुकान का डेटा डेटाबेस के स्तर पर अलग", "पासवर्ड सिर्फ़ मज़बूत हैश के रूप में सहेजे जाते हैं", "कोई विज्ञापन नहीं, कोई बाहरी ट्रैकर नहीं"],
      },
    ],
    facts: [
      { v: "₹500", l: "प्रति दुकान / माह से शुरू" },
      { v: "2", l: "भाषाएँ: हिन्दी और English" },
      { v: "1 टैप", l: "हर ग्राहक को भेजने के लिए" },
      { v: "0", l: "विज्ञापन या ट्रैकिंग स्क्रिप्ट" },
    ],
  },
  how: {
    title: "पहले संदेश से पहली भाव-सूची तक",
    sub: "शुरू करना आसान है। जानिए, ठीक-ठीक क्या होता है, एक-एक कदम।",
    tipLabel: "सुझाव",
    steps: [
      { t: "हमसे संपर्क करें", d: "संपर्क पेज पर छोटा फ़ॉर्म भरें और \"खाता चाहिए\" चुनें। अपनी दुकान का नाम और दुकानों की संख्या बताएँ।", tip: "अपनी सभी दुकानें अभी बता दें, ताकि कई दुकानों वाली सबसे अच्छी कीमत मिले।" },
      { t: "हम आपका खाता बनाते हैं", d: "मालिक आपकी रिक्वेस्ट देखकर खाता बना देते हैं। आपको लॉग इन का ईमेल और एक अस्थायी पासवर्ड मिलता है।", tip: "पहली बार लॉग इन करते ही आपको अपना पासवर्ड खुद चुनना होगा।" },
      { t: "माल और ग्राहक जोड़ें", d: "जो चीज़ें बेचते हैं और ग्राहकों के व्हाट्सऐप नंबर डालें। सूची पहले से है? CSV फ़ाइल से सीधे जोड़ लें।", tip: "बस दो कॉलम की CSV चाहिए: name और phone।" },
      { t: "आज के भाव बदलें", d: "\"आज के भाव\" खोलें और जो भाव बदले हैं वही बदलें। सब कुछ रिकॉर्ड के साथ एक साथ सहेज जाता है।", tip: "जिस माल का भाव तय नहीं है, वह अपने-आप छूट जाता है।" },
      { t: "व्हाट्सऐप पर भेजें", d: "ग्राहक चुनें, संदेश देखें और भेजना शुरू करें। हर ग्राहक के लिए संदेश के साथ व्हाट्सऐप खुल जाता है।", tip: "आपको सिर्फ़ \"भेजें\" दबाना है, इसलिए आपका नंबर कभी जोखिम में नहीं पड़ता।" },
    ],
    dayTitle: "एक आम सुबह",
    daySub: "ज़्यादातर दुकानदार रोज़ का भाव-अपडेट बस कुछ ही मिनटों में निपटा लेते हैं।",
    day: [
      { time: "कदम 1", t: "भाव देखें", d: "आज के बाज़ार भाव नोट कर लें।" },
      { time: "कदम 2", t: "एक तालिका में बदलें", d: "जो भाव बदले उन्हें बदलें और एक बार सहेजें।" },
      { time: "कदम 3", t: "ग्राहकों को भेजें", d: "ग्राहक सूची में टैप करते जाएँ, काम पूरा।" },
    ],
  },
  faq: {
    title: "आम सवाल",
    sub: "दुकानदार हमसे जो सबसे ज़्यादा पूछते हैं, उनके सीधे जवाब।",
    stillT: "और कोई सवाल है?", stillD: "हम मदद के लिए तैयार हैं। हमें संदेश भेजिए, हम जल्द जवाब देंगे।", stillCta: "हमसे संपर्क करें",
    groups: [
      {
        id: "start", name: "शुरुआत",
        items: [
          { q: "खाता कैसे मिलेगा?", a: "संपर्क पेज पर जाकर \"खाता चाहिए\" चुनें। मालिक आपकी रिक्वेस्ट देखकर आपको लॉग इन की जानकारी भेज देंगे।" },
          { q: "सब कुछ चालू होने में कितना समय लगता है?", a: "खाता बनते ही आप लॉग इन कर सकते हैं। माल और ग्राहक जोड़ने में आमतौर पर बस कुछ मिनट लगते हैं।" },
          { q: "क्या मेरे ग्राहकों को कुछ इंस्टॉल करना पड़ेगा?", a: "बिल्कुल नहीं। उन्हें आपके नंबर से सामान्य व्हाट्सऐप संदेश मिलता है।" },
          { q: "क्या फ़ोन पर चला सकते हैं?", a: "जी हाँ। साइट फ़ोन और कंप्यूटर दोनों के लिए बनी है, इसलिए कहीं से भी भाव बदल और भेज सकते हैं।" },
        ],
      },
      {
        id: "pricing", name: "कीमत और भुगतान",
        items: [
          { q: "इसकी कीमत क्या है?", a: "एक दुकान के लिए ₹500 प्रति माह।" },
          { q: "क्या कई दुकानों पर छूट मिलती है?", a: "जी हाँ। 2 से 4 दुकानों पर हर दुकान पर 10% छूट (₹450 प्रति दुकान), 5 से 9 दुकानों पर 15% छूट (₹425), और 10 या ज़्यादा दुकानों पर 20% छूट (₹400)।" },
          { q: "क्या शुरुआती शुल्क है?", a: "नहीं। न कोई शुरुआती शुल्क है, न कोई छिपा खर्च।" },
          { q: "भुगतान कैसे करना है?", a: "खाता बनते समय भुगतान सीधे मालिक के साथ तय होता है। जानकारी हम आपको दे देंगे।" },
        ],
      },
      {
        id: "use", name: "ऐप का इस्तेमाल",
        items: [
          { q: "संदेश कैसे भेजे जाते हैं?", a: "ऐप हर ग्राहक के लिए लिखे-लिखाए संदेश के साथ व्हाट्सऐप खोल देता है, और आप \"भेजें\" दबाते हैं। हम आपके व्हाट्सऐप में कभी लॉग इन नहीं करते।" },
          { q: "क्या सारे ग्राहकों को एक साथ भेज सकते हैं?", a: "आप सारे ग्राहक चुनकर कतार में एक-एक करके भेज सकते हैं। व्हाट्सऐप में हर चैट के लिए एक टैप ज़रूरी है, और यही आपके नंबर को बैन से बचाता है।" },
          { q: "क्या पुरानी ग्राहक सूची जोड़ सकते हैं?", a: "जी हाँ। name और phone कॉलम वाली CSV फ़ाइल डालें, सब एक साथ जुड़ जाएगा। दोहराए गए नंबर छोड़ दिए जाते हैं।" },
          { q: "अगर कोई भाव बदलना भूल गया तो?", a: "डैशबोर्ड बताता है कि आज कितने भाव नहीं बदले गए, और बिना भाव वाला माल संदेश में नहीं जाता।" },
        ],
      },
      {
        id: "security", name: "सुरक्षा और गोपनीयता",
        items: [
          { q: "क्या मेरा डेटा सुरक्षित है?", a: "जी हाँ। हर दुकान की अपनी अलग जगह है, जिसे डेटाबेस खुद लागू करता है, इसलिए एक दुकान दूसरी का डेटा कभी नहीं पढ़ सकती।" },
          { q: "क्या मालिक मेरे ग्राहक और भाव देख सकते हैं?", a: "नहीं। मालिक सिर्फ़ आपके खाते की जानकारी और सादी गिनतियाँ देख सकते हैं, आपका माल, भाव या ग्राहक सूची नहीं।" },
          { q: "पासवर्ड भूल गया, अब क्या करूँ?", a: "मालिक से रीसेट करवाएँ। आपको एक अस्थायी पासवर्ड मिलेगा और नया पासवर्ड चुनना होगा।" },
          { q: "क्या मैं अपना डेटा हटवा सकता हूँ?", a: "जी हाँ। हमसे संपर्क करें, हम आपका खाता और डेटा निकालकर दे देंगे या हमेशा के लिए हटा देंगे।" },
        ],
      },
    ],
  },
};

export const content = { en, hi } as const;
