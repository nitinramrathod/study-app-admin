import fs from 'node:fs';
import { randomBytes, scryptSync } from 'node:crypto';
import mongoose from 'mongoose';

for (const f of ['.env', '.env.local']) {
  if (fs.existsSync(f)) {
    for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

const MATH_BASIC_LESSONS = [
  [1, 'math-basic-std1-counting-addition', 4, 'Fun with Counting & Simple Addition', 'गिनती और सरल जोड़ का मज़ा', 'Count objects and add single-digit numbers easily.', 'वस्तुओं को गिनना और एक अंक वाली संख्याओं को जोड़ना सीखें।', 'Count forward: 3 + 2 = 5', '3 + 4 = ?', ['6', '7', '8', '5'], 1],
  [2, 'math-basic-std2-place-value', 4, 'Tens, Ones & Place Value', 'दहाई, इकाई और स्थानीय मान', 'Understand how two-digit numbers are built from tens and ones.', 'जानें कि दो अंकों की संख्या दहाई और इकाई से कैसे बनती है।', '47 = 4 Tens + 7 Ones = 40 + 7', 'In 63, what is the place value of 6?', ['6', '60', '3', '30'], 1],
  [3, 'math-basic-std3-multiplication-basics', 4, 'Multiplication as Repeated Addition', 'बार-बार जोड़ के रूप में गुणा', 'See how adding equal groups is fast with multiplication tables.', 'समान समूहों को बार-बार जोड़ने के बजाय गुणा करना सीखें।', '4 × 3 = 4 + 4 + 4 = 12', 'What is 6 × 4?', ['20', '24', '10', '28'], 1],
  [4, 'math-basic-std4-division-sharing', 4, 'Division & Equal Sharing', 'भाग और बराबर बँटवारा', 'Learn how division splits items equally into groups.', 'सीखें कि भाग कैसे चीजों को बराबर समूहों में बाँटता है।', 'Dividend ÷ Divisor = Quotient', '24 ÷ 6 = ?', ['3', '4', '5', '6'], 1],
  [5, 'math-basic-std5-decimals-basics', 4, 'Understanding Decimals', 'दशमलव (Decimals) को समझें', 'Learn tenths and hundredths and how to add decimals.', 'दशांश और शतांश को समझें और दशमलव जोड़ना सीखें।', '0.5 = 5/10 = Half', '0.4 + 0.3 = ?', ['0.7', '0.1', '7.0', '0.07'], 0],
  [6, 'math-basic-std6-integers-numberline', 4, 'Integers & Number Line', 'पूर्णांक और संख्या रेखा', 'Explore positive and negative integers on a number line.', 'संख्या रेखा पर धनात्मक और ऋणात्मक पूर्णांकों को समझें।', '(-a) + (+a) = 0', 'What is -5 + 8?', ['-3', '3', '13', '-13'], 1],
  [7, 'math-basic-std7-percentages-everyday', 4, 'Percentages in Daily Life', 'दैनिक जीवन में प्रतिशत', 'Convert fractions to percentages and calculate discounts.', 'भिन्न को प्रतिशत में बदलना और छूट की गणना करना सीखें।', 'Percent = (Part / Whole) × 100', '25% of 200 = ?', ['25', '50', '75', '100'], 1],
  [8, 'math-basic-std8-linear-equations', 4, 'Solving Linear Equations', 'रेखीय समीकरण हल करना', 'Balance both sides of an equation to find x.', 'x का मान निकालने के लिए समीकरण के दोनों पक्षों को संतुलित करें।', 'ax + b = c → x = (c - b) / a', 'If 2x + 4 = 14, find x:', ['4', '5', '6', '7'], 1],
  [9, 'math-basic-std9-polynomials-basics', 4, 'Introduction to Polynomials', 'बहुपद (Polynomials) का परिचय', 'Identify terms, coefficients, and degree of polynomials.', 'बहुपद के पद, गुणांक और घात की पहचान करना सीखें।', 'Degree = Highest power of variable', 'What is the degree of 3x² + 5x + 1?', ['1', '2', '3', '0'], 1],
  [10, 'math-basic-std10-quadratic-basics', 4, 'Quadratic Equations Basics', 'द्विघात समीकरण की मूल बातें', 'Learn standard form ax² + bx + c = 0 and discriminant.', 'मानक रूप ax² + bx + c = 0 और विविक्तकर सीखें।', 'D = b² - 4ac', 'For x² - 5x + 6 = 0, roots are:', ['2, 3', '1, 6', '-2, -3', '3, 4'], 0],
];

const ENGLISH_BASIC_LESSONS = [
  [1, 'eng-basic-std1-vowels-consonants', 4, 'Vowels & Consonants (A, E, I, O, U)', 'स्वर और व्यंजन (Vowels & Consonants)', 'Learn the 5 special vowel letters and 21 consonants.', '5 विशेष स्वर अक्षर (A, E, I, O, U) और 21 व्यंजन सीखें।', 'Vowels: A, E, I, O, U', 'Which letter is a vowel?', ['B', 'E', 'K', 'T'], 1],
  [2, 'eng-basic-std2-naming-words-nouns', 4, 'Naming Words (Nouns)', 'संज्ञा (Naming Words / Nouns)', 'Identify names of people, places, animals, and things.', 'व्यक्तियों, स्थानों, जानवरों और वस्तुओं के नाम पहचानें।', 'Noun = Person, Place, Animal, or Thing', 'Which word is a noun?', ['Run', 'Happy', 'School', 'Quickly'], 2],
  [3, 'eng-basic-std3-pronouns-basics', 4, 'Pronouns (I, You, He, She, They)', 'सर्वनाम (Pronouns)', 'Replace repeating nouns smoothly using pronouns.', 'बार-बार संज्ञा लिखने के बजाय सर्वनाम का उपयोग करें।', 'Riya → She | Ram → He | Book → It', '___ is my best friend. (for a boy)', ['She', 'He', 'It', 'We'], 1],
  [4, 'eng-basic-std4-adjectives-describing', 4, 'Describing Words (Adjectives)', 'विशेषण (Adjectives)', 'Add color, size, and quality to nouns using adjectives.', 'संज्ञा की विशेषता बताने वाले शब्दों (विशेषण) का प्रयोग सीखें।', 'Adjective describes a Noun (e.g. red apple)', 'Choose the adjective: "The tall tree"', ['The', 'tall', 'tree', 'is'], 1],
  [5, 'eng-basic-std5-prepositions-place', 4, 'Prepositions (In, On, Under, At)', 'संबंधबोधक (Prepositions)', 'Show position and time accurately using prepositions.', 'स्थान और समय बताने के लिए Prepositions का सही उपयोग करें।', 'on the table | in the box | at 7 PM', 'The cat is sitting ___ the mat.', ['on', 'between', 'into', 'from'], 0],
  [6, 'eng-basic-std6-tenses-overview', 4, 'Past, Present & Future Tenses', 'भूत, वर्तमान और भविष्य काल', 'Express time clearly using V1, V2, and will + V1.', 'V1, V2 और will + V1 से समय के अनुसार वाक्य बनाएँ।', 'Present: play | Past: played | Future: will play', 'We ___ a movie yesterday.', ['watch', 'watched', 'will watch', 'watches'], 1],
  [7, 'eng-basic-std7-active-passive-basics', 4, 'Active & Passive Voice Basics', 'Active और Passive Voice की मूल बातें', 'Transform active sentences into passive voice using be + V3.', 'be + V3 का उपयोग करके Active से Passive वाक्य बनाएँ।', 'Passive = Object + is/was + V3 + by + Subject', 'A letter ___ written by Neha.', ['is', 'are', 'were', 'have'], 0],
  [8, 'eng-basic-std8-conjunctions-clauses', 4, 'Conjunctions & Joining Sentences', 'समुच्चयबोधक (Conjunctions)', 'Connect ideas smoothly with and, but, because, and although.', 'and, but, because और although से वाक्यों को जोड़ें।', 'Reason: because | Contrast: but / although', 'He stayed home ___ he was sick.', ['but', 'because', 'or', 'so'], 1],
  [9, 'eng-basic-std9-direct-indirect-speech', 4, 'Direct & Indirect Speech', 'प्रत्यक्ष और अप्रत्यक्ष कथन', 'Report someone else’s words accurately in indirect speech.', 'किसी की बात को Indirect Speech में सही ढंग से कहना सीखें।', 'He said, "I am happy." → He said that he was happy.', 'In indirect speech, "today" changes to:', ['yesterday', 'that day', 'tomorrow', 'now'], 1],
  [10, 'eng-basic-std10-essay-comprehension', 4, 'Formal Writing & Comprehension', 'औपचारिक लेखन और गद्यांश', 'Structure clear formal letters, paragraphs, and summaries.', 'औपचारिक पत्र, अनुच्छेद और सारांश लिखने की संरचना सीखें।', 'Topic Sentence → Supporting Details → Conclusion', 'A formal letter ends with:', ['Your buddy', 'Yours sincerely', 'See ya', 'Bye'], 1],
];

// 300+ unique vocabulary candidates (30+ per standard 1..10)
const VOCAB_SEEDS = [
  // Std 1 (30)
  [1, 'Ant', 'Noun', 'ant', 'चींटी'], [1, 'Bat', 'Noun', 'bat', 'बल्ला / चमगादड़'],
  [1, 'Bed', 'Noun', 'bed', 'बिस्तर'], [1, 'Box', 'Noun', 'boks', 'डिब्बा'],
  [1, 'Boy', 'Noun', 'boy', 'लड़का'], [1, 'Bus', 'Noun', 'buhs', 'बस'],
  [1, 'Cap', 'Noun', 'kap', 'टोपी'], [1, 'Car', 'Noun', 'kar', 'कार'],
  [1, 'Cow', 'Noun', 'kow', 'गाय'], [1, 'Cup', 'Noun', 'kuhp', 'कप'],
  [1, 'Day', 'Noun', 'day', 'दिन'], [1, 'Ear', 'Noun', 'eer', 'कान'],
  [1, 'Egg', 'Noun', 'eg', 'अंडा'], [1, 'Eye', 'Noun', 'eye', 'आँख'],
  [1, 'Fan', 'Noun', 'fan', 'पंखा'], [1, 'Fox', 'Noun', 'foks', 'लोमड़ी'],
  [1, 'Girl', 'Noun', 'gurl', 'लड़की'], [1, 'Hand', 'Noun', 'hand', 'हाथ'],
  [1, 'Hat', 'Noun', 'hat', 'हैट'], [1, 'Hen', 'Noun', 'hen', 'मुर्गी'],
  [1, 'Hot', 'Adjective', 'hot', 'गरम'], [1, 'Ice', 'Noun', 'eys', 'बर्फ'],
  [1, 'Jar', 'Noun', 'jar', 'जार'], [1, 'Key', 'Noun', 'kee', 'चाबी'],
  [1, 'Leg', 'Noun', 'leg', 'पैर'], [1, 'Lip', 'Noun', 'lip', 'होंठ'],
  [1, 'Map', 'Noun', 'map', 'नक्शा'], [1, 'Mat', 'Noun', 'mat', 'चटाई'],
  [1, 'Net', 'Noun', 'net', 'जाल'], [1, 'Pen', 'Noun', 'pen', 'कलम'],

  // Std 2 (30)
  [2, 'Bag', 'Noun', 'bag', 'बस्ता'], [2, 'Bell', 'Noun', 'bel', 'घंटी'],
  [2, 'Boat', 'Noun', 'boht', 'नाव'], [2, 'Cake', 'Noun', 'kayk', 'केक'],
  [2, 'Chair', 'Noun', 'chair', 'कुर्सी'], [2, 'Cloud', 'Noun', 'klowd', 'बादल'],
  [2, 'Coat', 'Noun', 'koht', 'कोट'], [2, 'Cold', 'Adjective', 'kohld', 'ठंडा'],
  [2, 'Door', 'Noun', 'dawr', 'दरवाज़ा'], [2, 'Draw', 'Verb', 'draw', 'चित्र बनाना'],
  [2, 'Duck', 'Noun', 'duhk', 'बत्तख'], [2, 'Frog', 'Noun', 'frog', 'मेंढक'],
  [2, 'Game', 'Noun', 'gaym', 'खेल'], [2, 'Goat', 'Noun', 'goht', 'बकरी'],
  [2, 'Gold', 'Noun', 'gohld', 'सोना'], [2, 'Grass', 'Noun', 'gras', 'घास'],
  [2, 'Hill', 'Noun', 'hil', 'पहाड़ी'], [2, 'Home', 'Noun', 'hohm', 'घर'],
  [2, 'Jump', 'Verb', 'juhmp', 'कूदना'], [2, 'King', 'Noun', 'king', 'राजा'],
  [2, 'Lamp', 'Noun', 'lamp', 'दीपक'], [2, 'Leaf', 'Noun', 'leef', 'पत्ता'],
  [2, 'Milk', 'Noun', 'milk', 'दूध'], [2, 'Nest', 'Noun', 'nest', 'घोंसला'],
  [2, 'Play', 'Verb', 'play', 'खेलना'], [2, 'Rain', 'Noun', 'rayn', 'बारिश'],
  [2, 'Read', 'Verb', 'reed', 'पढ़ना'], [2, 'Ring', 'Noun', 'ring', 'अँगूठी'],
  [2, 'Road', 'Noun', 'rohd', 'सड़क'], [2, 'Ship', 'Noun', 'ship', 'जहाज'],

  // Std 3 (30)
  [3, 'Actor', 'Noun', 'ak-ter', 'अभिनेता'], [3, 'Agree', 'Verb', 'uh-gree', 'सहमत होना'],
  [3, 'Angry', 'Adjective', 'ang-gree', 'नाराज़'], [3, 'Basket', 'Noun', 'bas-kit', 'टोकरी'],
  [3, 'Beach', 'Noun', 'beech', 'समुद्र तट'], [3, 'Begin', 'Verb', 'bih-gin', 'शुरू करना'],
  [3, 'Bench', 'Noun', 'bench', 'बेंच'], [3, 'Blanket', 'Noun', 'blang-kit', 'कंबल'],
  [3, 'Bottle', 'Noun', 'bot-l', 'बोतल'], [3, 'Branch', 'Noun', 'branch', 'डाली'],
  [3, 'Bread', 'Noun', 'bred', 'रोटी / ब्रेड'], [3, 'Bridge', 'Noun', 'brij', 'पुल'],
  [3, 'Brush', 'Noun', 'bruhsh', 'ब्रश'], [3, 'Butter', 'Noun', 'buht-er', 'मक्खन'],
  [3, 'Candle', 'Noun', 'kan-dl', 'मोमबत्ती'], [3, 'Carry', 'Verb', 'kar-ee', 'उठाना / ले जाना'],
  [3, 'Catch', 'Verb', 'kach', 'पकड़ना'], [3, 'Circle', 'Noun', 'sur-kuhl', 'वृत्त / गोला'],
  [3, 'Climb', 'Verb', 'klym', 'चढ़ना'], [3, 'Clock', 'Noun', 'klok', 'घड़ी'],
  [3, 'Cotton', 'Noun', 'kot-n', 'कपास'], [3, 'Count', 'Verb', 'kownt', 'गिनना'],
  [3, 'Crown', 'Noun', 'krown', 'मुकुट'], [3, 'Dance', 'Verb', 'dans', 'नाचना'],
  [3, 'Desert', 'Noun', 'dez-ert', 'रेगिस्तान'], [3, 'Doctor', 'Noun', 'dok-ter', 'चिकित्सक'],
  [3, 'Dream', 'Noun', 'dreem', 'सपना'], [3, 'Early', 'Adverb', 'ur-lee', 'जल्दी'],
  [3, 'Earth', 'Noun', 'urth', 'पृथ्वी'], [3, 'Enjoy', 'Verb', 'en-joy', 'आनंद लेना'],

  // Std 4 (30)
  [4, 'Advice', 'Noun', 'ad-vys', 'सलाह'], [4, 'Afraid', 'Adjective', 'uh-frayd', 'डरा हुआ'],
  [4, 'Airport', 'Noun', 'air-pawrt', 'हवाई अड्डा'], [4, 'Almost', 'Adverb', 'awl-mohst', 'लगभग'],
  [4, 'Animal', 'Noun', 'an-uh-muhl', 'जानवर'], [4, 'Answer', 'Noun', 'an-ser', 'उत्तर'],
  [4, 'Arrive', 'Verb', 'uh-ryv', 'पहुँचना'], [4, 'Artist', 'Noun', 'ar-tist', 'कलाकार'],
  [4, 'Autumn', 'Noun', 'aw-tuhm', 'पतझड़'], [4, 'Balloon', 'Noun', 'buh-loon', 'गुब्बारा'],
  [4, 'Banana', 'Noun', 'buh-na-nuh', 'केला'], [4, 'Beauty', 'Noun', 'byoo-tee', 'सुंदरता'],
  [4, 'Believe', 'Verb', 'bih-leev', 'विश्वास करना'], [4, 'Beside', 'Preposition', 'bih-syd', 'बगल में'],
  [4, 'Borrow', 'Verb', 'bor-oh', 'उधार लेना'], [4, 'Breeze', 'Noun', 'breez', 'ठंडी हवा'],
  [4, 'Brightly', 'Adverb', 'bryt-lee', 'चमक के साथ'], [4, 'Builder', 'Noun', 'bil-der', 'निर्माता'],
  [4, 'Button', 'Noun', 'buht-n', 'बटन'], [4, 'Camera', 'Noun', 'kam-er-uh', 'कैमरा'],
  [4, 'Careful', 'Adjective', 'kair-fuhl', 'सावधान'], [4, 'Carpet', 'Noun', 'kar-pit', 'कालीन'],
  [4, 'Castle', 'Noun', 'kas-uhl', 'महल / किला'], [4, 'Center', 'Noun', 'sen-ter', 'केंद्र'],
  [4, 'Change', 'Verb', 'chaynj', 'बदलना'], [4, 'Choose', 'Verb', 'chooz', 'चुनना'],
  [4, 'Circus', 'Noun', 'sur-kuhs', 'सर्कस'], [4, 'Corner', 'Noun', 'kawr-ner', 'कोना'],
  [4, 'Cousin', 'Noun', 'kuhz-uhn', 'चचेरा भाई/बहन'], [4, 'Danger', 'Noun', 'dayn-jer', 'खतरा'],

  // Std 5 (30)
  [5, 'Ability', 'Noun', 'uh-bil-i-tee', 'योग्यता'], [5, 'Absent', 'Adjective', 'ab-suhnt', 'अनुपस्थित'],
  [5, 'Accept', 'Verb', 'ak-sept', 'स्वीकार करना'], [5, 'Active', 'Adjective', 'ak-tiv', 'सक्रिय'],
  [5, 'Admire', 'Verb', 'ad-myr', 'प्रशंसा करना'], [5, 'Advance', 'Verb', 'ad-vans', 'आगे बढ़ना'],
  [5, 'Affect', 'Verb', 'uh-fekt', 'प्रभावित करना'], [5, 'Amaze', 'Verb', 'uh-mayz', 'चकित करना'],
  [5, 'Amount', 'Noun', 'uh-mownt', 'मात्रा / राशि'], [5, 'Annual', 'Adjective', 'an-yoo-uhl', 'वार्षिक'],
  [5, 'Appear', 'Verb', 'uh-peer', 'प्रकट होना'], [5, 'Arrange', 'Verb', 'uh-raynj', 'व्यवस्थित करना'],
  [5, 'Attach', 'Verb', 'uh-tach', 'जोड़ना'], [5, 'Attempt', 'Noun', 'uh-tempt', 'प्रयास'],
  [5, 'Attend', 'Verb', 'uh-tend', 'उपस्थित होना'], [5, 'Attract', 'Verb', 'uh-trakt', 'आकर्षित करना'],
  [5, 'Author', 'Noun', 'aw-ther', 'लेखक'], [5, 'Awake', 'Adjective', 'uh-wayk', 'जागा हुआ'],
  [5, 'Banner', 'Noun', 'ban-er', 'बैनर / ध्वज'], [5, 'Bargain', 'Noun', 'bar-gin', 'सौदा'],
  [5, 'Benefit', 'Noun', 'ben-uh-fit', 'लाभ'], [5, 'Beyond', 'Preposition', 'bih-yond', 'से परे'],
  [5, 'Blossom', 'Noun', 'blos-uhm', 'खिलना / कली'], [5, 'Border', 'Noun', 'bawr-der', 'सीमा'],
  [5, 'Bravery', 'Noun', 'bray-vuh-ree', 'बहादुरी'], [5, 'Brilliant', 'Adjective', 'bril-yuhnt', 'शानदार'],
  [5, 'Capture', 'Verb', 'kap-cher', 'पकड़ना'], [5, 'Century', 'Noun', 'sen-chuh-ree', 'शताब्दी'],
  [5, 'Chapter', 'Noun', 'chap-ter', 'अध्याय'], [5, 'Climate', 'Noun', 'kly-mit', 'जलवायु'],

  // Std 6 (30)
  [6, 'Abandon', 'Verb', 'uh-ban-duhn', 'त्याग देना'], [6, 'Abundant', 'Adjective', 'uh-buhn-duhnt', 'प्रचुर'],
  [6, 'Adequate', 'Adjective', 'ad-i-kwit', 'पर्याप्त'], [6, 'Adjacent', 'Adjective', 'uh-jay-suhnt', 'सटा हुआ'],
  [6, 'Adjust', 'Verb', 'uh-juhst', 'समायोजित करना'], [6, 'Advantage', 'Noun', 'ad-van-tij', 'फायदा'],
  [6, 'Alert', 'Adjective', 'uh-lurt', 'सतर्क'], [6, 'Allocate', 'Verb', 'al-uh-kayt', 'आवंटित करना'],
  [6, 'Alter', 'Verb', 'awl-ter', 'बदलना'], [6, 'Amateur', 'Noun', 'am-uh-cher', 'शौकिया'],
  [6, 'Ambition', 'Noun', 'am-bish-uhn', 'महत्वाकांक्षा'], [6, 'Ancestor', 'Noun', 'an-ses-ter', 'पूर्वज'],
  [6, 'Anxiety', 'Noun', 'ang-zy-i-tee', 'चिंता'], [6, 'Apparent', 'Adjective', 'uh-par-uhnt', 'स्पष्ट'],
  [6, 'Approach', 'Verb', 'uh-prohch', 'समीप आना'], [6, 'Approve', 'Verb', 'uh-proov', 'मंज़ूर करना'],
  [6, 'Arbitrary', 'Adjective', 'ar-bi-trer-ee', 'मनमाना'], [6, 'Archive', 'Noun', 'ar-kyv', 'अभिलेखागार'],
  [6, 'Assemble', 'Verb', 'uh-sem-buhl', 'इकट्ठा करना'], [6, 'Assert', 'Verb', 'uh-surt', 'दावा करना'],
  [6, 'Assume', 'Verb', 'uh-soom', 'मान लेना'], [6, 'Assure', 'Verb', 'uh-shoor', 'आश्वस्त करना'],
  [6, 'Astonish', 'Verb', 'uh-ston-ish', 'चौंका देना'], [6, 'Attain', 'Verb', 'uh-tayn', 'प्राप्त करना'],
  [6, 'Audience', 'Noun', 'aw-dee-uhns', 'श्रोतागण'], [6, 'Authentic', 'Adjective', 'aw-then-tik', 'प्रामाणिक'],
  [6, 'Average', 'Noun', 'av-er-ij', 'औसत'], [6, 'Avoid', 'Verb', 'uh-voyd', 'बचना'],
  [6, 'Aware', 'Adjective', 'uh-wair', 'जागरूक'], [6, 'Barrier', 'Noun', 'bar-ee-er', 'बाधा'],

  // Std 7 (30)
  [7, 'Abstract', 'Adjective', 'ab-strakt', 'अमूर्त'], [7, 'Accelerate', 'Verb', 'ak-sel-uh-rayt', 'तेज़ करना'],
  [7, 'Accommodate', 'Verb', 'uh-kom-uh-dayt', 'समायोजित करना'], [7, 'Accompany', 'Verb', 'uh-kuhm-puh-nee', 'साथ जाना'],
  [7, 'Accomplish', 'Verb', 'uh-kom-plish', 'पूरा करना'], [7, 'Accumulate', 'Verb', 'uh-kyoo-myuh-layt', 'संचित करना'],
  [7, 'Acknowledge', 'Verb', 'ak-nol-ij', 'स्वीकार करना'], [7, 'Acquire', 'Verb', 'uh-kwyr', 'अर्जित करना'],
  [7, 'Adapt', 'Verb', 'uh-dapt', 'अनुकूल बनाना'], [7, 'Adhere', 'Verb', 'ad-heer', 'पालन करना'],
  [7, 'Advocate', 'Verb', 'ad-vuh-kayt', 'समर्थन करना'], [7, 'Alleviate', 'Verb', 'uh-lee-vee-ayt', 'कम करना'],
  [7, 'Ambiguous', 'Adjective', 'am-big-yoo-uhs', 'अस्पष्ट'], [7, 'Amplify', 'Verb', 'am-pluh-fy', 'बढ़ाना'],
  [7, 'Analogy', 'Noun', 'uh-nal-uh-jee', 'समानता'], [7, 'Anticipate', 'Verb', 'an-tis-uh-payt', 'अपेक्षा करना'],
  [7, 'Apparatus', 'Noun', 'ap-uh-ray-tuhs', 'उपकरण'], [7, 'Appendix', 'Noun', 'uh-pen-diks', 'परिशिष्ट'],
  [7, 'Appraise', 'Verb', 'uh-prayz', 'मूल्यांकन करना'], [7, 'Arbitrate', 'Verb', 'ar-bi-trayt', 'मध्यस्थता करना'],
  [7, 'Arduous', 'Adjective', 'ar-joo-uhs', 'कठिन'], [7, 'Artisan', 'Noun', 'ar-ti-zuhn', 'कारीगर'],
  [7, 'Aspire', 'Verb', 'uh-spyr', 'आकांक्षा रखना'], [7, 'Assess', 'Verb', 'uh-ses', 'आकलन करना'],
  [7, 'Assign', 'Verb', 'uh-syn', 'सौंपना'], [7, 'Assist', 'Verb', 'uh-sist', 'सहायता करना'],
  [7, 'Associate', 'Verb', 'uh-soh-shee-ayt', 'जोड़ना'], [7, 'Atmosphere', 'Noun', 'at-muhs-feer', 'वायुमंडल'],
  [7, 'Attribute', 'Noun', 'at-ruh-byoot', 'गुण'], [7, 'Authority', 'Noun', 'uh-thawr-i-tee', 'अधिकार'],

  // Std 8 (30)
  [8, 'Benevolent', 'Adjective', 'buh-nev-uh-luhnt', 'परोपकारी'], [8, 'Bias', 'Noun', 'by-uhs', 'पक्षपात'],
  [8, 'Bolster', 'Verb', 'bohl-ster', 'मज़बूत करना'], [8, 'Brevity', 'Noun', 'brev-i-tee', 'संक्षिप्तता'],
  [8, 'Candid', 'Adjective', 'kan-did', 'स्पष्टवादी'], [8, 'Capacity', 'Noun', 'kuh-pas-i-tee', 'क्षमता'],
  [8, 'Catalyst', 'Noun', 'kat-l-ist', 'उत्प्रेरक'], [8, 'Chronicle', 'Noun', 'kron-i-kuhl', 'इतिहास / वृत्तांत'],
  [8, 'Clarify', 'Verb', 'klar-uh-fy', 'स्पष्ट करना'], [8, 'Coherent', 'Adjective', 'koh-heer-uhnt', 'सुसंगत'],
  [8, 'Coincide', 'Verb', 'koh-in-syd', 'मेल खाना'], [8, 'Commence', 'Verb', 'kuh-mens', 'प्रारंभ करना'],
  [8, 'Compel', 'Verb', 'kuhm-pel', 'मजबूर करना'], [8, 'Compile', 'Verb', 'kuhm-pyl', 'संकलन करना'],
  [8, 'Complement', 'Verb', 'kom-pluh-ment', 'पूरा करना'], [8, 'Complex', 'Adjective', 'kom-pleks', 'जटिल'],
  [8, 'Comply', 'Verb', 'kuhm-ply', 'पालन करना'], [8, 'Conceive', 'Verb', 'kuhn-seev', 'कल्पना करना'],
  [8, 'Conclude', 'Verb', 'kuhn-klood', 'निष्कर्ष निकालना'], [8, 'Concrete', 'Adjective', 'kon-kreet', 'ठोस'],
  [8, 'Confer', 'Verb', 'kuhn-fur', 'विचार-विमर्श करना'], [8, 'Confine', 'Verb', 'kuhn-fyn', 'सीमित करना'],
  [8, 'Confirm', 'Verb', 'kuhn-furm', 'पुष्टि करना'], [8, 'Conflict', 'Noun', 'kon-flikt', 'संघर्ष'],
  [8, 'Conform', 'Verb', 'kuhn-fawrm', 'अनुरूप होना'], [8, 'Confront', 'Verb', 'kuhn-fruhnt', 'सामना करना'],
  [8, 'Consensus', 'Noun', 'kuhn-sen-suhs', 'आम सहमति'], [8, 'Consequence', 'Noun', 'kon-si-kwuhns', 'परिणाम'],
  [8, 'Conserve', 'Verb', 'kuhn-surv', 'संरक्षण करना'], [8, 'Considerable', 'Adjective', 'kuhn-sid-er-uh-buhl', 'काफी'],

  // Std 9 (30)
  [9, 'Delineate', 'Verb', 'dih-lin-ee-ayt', 'रेखांकित करना'], [9, 'Denote', 'Verb', 'dih-noht', 'दर्शाना'],
  [9, 'Depict', 'Verb', 'dih-pikt', 'चित्रित करना'], [9, 'Derive', 'Verb', 'dih-ryv', 'प्राप्त करना'],
  [9, 'Deteriorate', 'Verb', 'dih-teer-ee-uh-rayt', 'बिगड़ना'], [9, 'Devise', 'Verb', 'dih-vyz', 'योजना बनाना'],
  [9, 'Diminish', 'Verb', 'dih-min-ish', 'कम होना'], [9, 'Discern', 'Verb', 'dih-surn', 'पहचानना'],
  [9, 'Discrepancy', 'Noun', 'dih-skrep-uhn-see', 'विसंगति'], [9, 'Disseminate', 'Verb', 'dih-sem-uh-nayt', 'प्रसारित करना'],
  [9, 'Distinct', 'Adjective', 'dih-stingkt', 'विशिष्ट'], [9, 'Diverge', 'Verb', 'dy-vurj', 'अलग होना'],
  [9, 'Dominant', 'Adjective', 'dom-uh-nuhnt', 'प्रमुख'], [9, 'Dynamic', 'Adjective', 'dy-nam-ik', 'गतिशील'],
  [9, 'Elaborate', 'Verb', 'ih-lab-uh-rayt', 'विस्तार से बताना'], [9, 'Elicit', 'Verb', 'ih-lis-it', 'निकालना'],
  [9, 'Emerge', 'Verb', 'ih-murj', 'उभरना'], [9, 'Emphasize', 'Verb', 'em-fuh-syz', 'ज़ोर देना'],
  [9, 'Empirical', 'Adjective', 'em-pir-i-kuhl', 'अनुभवजन्य'], [9, 'Enable', 'Verb', 'en-ay-buhl', 'सक्षम बनाना'],
  [9, 'Encounter', 'Verb', 'en-kown-ter', 'सामना करना'], [9, 'Endeavor', 'Noun', 'en-dev-er', 'प्रयास'],
  [9, 'Endorse', 'Verb', 'en-dawrs', 'समर्थन करना'], [9, 'Enhance', 'Verb', 'en-hans', 'बढ़ाना'],
  [9, 'Enormous', 'Adjective', 'ih-nawr-muhs', 'विशाल'], [9, 'Ensure', 'Verb', 'en-shoor', 'सुनिश्चित करना'],
  [9, 'Entity', 'Noun', 'en-ti-tee', 'इकाई'], [9, 'Equivalent', 'Adjective', 'ih-kwiv-uh-luhnt', 'समतुल्य'],
  [9, 'Eradicate', 'Verb', 'ih-rad-i-kayt', 'जड़ से मिटाना'], [9, 'Establish', 'Verb', 'ih-stab-lish', 'स्थापित करना'],

  // Std 10 (30)
  [10, 'Exemplify', 'Verb', 'ig-zem-pluh-fy', 'उदाहरण देना'], [10, 'Exhaustive', 'Adjective', 'ig-zaws-tiv', 'संपूर्ण'],
  [10, 'Expedite', 'Verb', 'ek-spi-dyt', 'शीघ्र करना'], [10, 'Explicit', 'Adjective', 'ik-splis-it', 'स्पष्ट'],
  [10, 'Facilitate', 'Verb', 'fuh-sil-i-tayt', 'सुगम बनाना'], [10, 'Feasible', 'Adjective', 'fee-zuh-buhl', 'संभव'],
  [10, 'Fluctuate', 'Verb', 'fluhk-choo-ayt', 'उतार-चढ़ाव होना'], [10, 'Formulate', 'Verb', 'fawr-myuh-layt', 'तैयार करना'],
  [10, 'Foster', 'Verb', 'fos-ter', 'बढ़ावा देना'], [10, 'Framework', 'Noun', 'fraym-wurk', 'ढांचा'],
  [10, 'Generate', 'Verb', 'jen-uh-rayt', 'उत्पन्न करना'], [10, 'Globalize', 'Verb', 'gloh-buh-lyz', 'वैश्वीकरण करना'],
  [10, 'Hierarchy', 'Noun', 'hy-uh-rar-kee', 'पदानुक्रम'], [10, 'Illuminate', 'Verb', 'ih-loo-muh-nayt', 'प्रकाशित करना'],
  [10, 'Imminent', 'Adjective', 'im-uh-nuhnt', 'आसन्न'], [10, 'Impartial', 'Adjective', 'im-par-shuhl', 'निष्पक्ष'],
  [10, 'Imperative', 'Adjective', 'im-per-uh-tiv', 'अनिवार्य'], [10, 'Incentive', 'Noun', 'in-sen-tiv', 'प्रोत्साहन'],
  [10, 'Incorporate', 'Verb', 'in-kawr-puh-rayt', 'शामिल करना'], [10, 'Indicate', 'Verb', 'in-di-kayt', 'संकेत करना'],
  [10, 'Inevitable', 'Adjective', 'in-ev-i-tuh-buhl', 'अपरिहार्य'], [10, 'Infer', 'Verb', 'in-fur', 'अनुमान लगाना'],
  [10, 'Inherent', 'Adjective', 'in-heer-uhnt', 'अंतर्निहित'], [10, 'Initiate', 'Verb', 'ih-nish-ee-ayt', 'शुरुआत करना'],
  [10, 'Integrate', 'Verb', 'in-ti-grayt', 'एकीकृत करना'], [10, 'Interpret', 'Verb', 'in-tur-prit', 'व्याख्या करना'],
  [10, 'Intrinsic', 'Adjective', 'in-trin-zik', 'आंतरिक'], [10, 'Justify', 'Verb', 'juhs-tuh-fy', 'उचित ठहराना'],
  [10, 'Paradigm', 'Noun', 'par-uh-dym', 'प्रतिमान'], [10, 'Resilience', 'Noun', 'ri-zil-yuhns', 'लचीलापन'],
];

function buildExamples(word, hindiMeaning) {
  return [
    { en: `Today we practiced the word "${word}" in class.`, hi: `आज हमने कक्षा में "${word}" (${hindiMeaning}) शब्द का अभ्यास किया।` },
    { en: `Try making a short sentence using "${word}".`, hi: `"${word}" (${hindiMeaning}) का उपयोग करके एक छोटा वाक्य बनाएँ।` },
    { en: `Remember the meaning of "${word}" is "${hindiMeaning}".`, hi: `याद रखें "${word}" का अर्थ "${hindiMeaning}" होता है।` },
    { en: `Reading daily helps us remember words like "${word}".`, hi: `रोज़ पढ़ने से "${word}" (${hindiMeaning}) जैसे शब्द याद रहते हैं।` },
    { en: `Speak "${word}" clearly to improve pronunciation.`, hi: `सही उच्चारण के लिए "${word}" (${hindiMeaning}) को स्पष्ट बोलें।` },
  ];
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;

  // 1. Add 10 new Math basic lessons (only if slug doesn't exist)
  const mathCol = db.collection('math_lessons');
  let mathAdded = 0;
  for (const [std, slug, ch, titleEn, titleHi, sumEn, sumHi, formula, qEn, opts, corr] of MATH_BASIC_LESSONS) {
    const exists = await mathCol.findOne({ slug });
    if (!exists) {
      await mathCol.insertOne({
        slug,
        standard: std,
        chapterNumber: ch,
        title: { en: titleEn, hi: titleHi },
        summary: { en: sumEn, hi: sumHi },
        sections: [
          {
            heading: { en: 'Core Concept', hi: 'मुख्य अवधारणा' },
            contentMarkdown: {
              en: `<p><b>${titleEn}</b></p><p>${sumEn}</p><ul><li>Read the rule carefully.</li><li>Practice with the solved example below.</li></ul>`,
              hi: `<p><b>${titleHi}</b></p><p>${sumHi}</p><ul><li>नियम को ध्यान से पढ़ें।</li><li>नीचे दिए गए उदाहरण से अभ्यास करें।</li></ul>`,
            },
            formulaBox: formula,
          },
        ],
        solvedExamples: [
          {
            question: { en: qEn, hi: qEn },
            steps: { en: [`Apply rule: ${formula}`, `Answer: ${opts[corr]}`], hi: [`नियम लागू करें: ${formula}`, `उत्तर: ${opts[corr]}`] },
            finalAnswer: opts[corr],
          },
        ],
        quickCheck: [{ question: { en: qEn, hi: qEn }, options: opts, correctIndex: corr }],
        studyPointsReward: 15,
        youtubeUrl: std <= 5 ? 'https://www.youtube.com/watch?v=NybHckSEQBI' : 'https://www.youtube.com/watch?v=vDqOoI-4Z6M',
        isPublished: true,
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      mathAdded += 1;
    }
  }

  // 2. Add 10 new English basic lessons (only if slug doesn't exist)
  const engCol = db.collection('english_lessons');
  let engAdded = 0;
  for (const [std, slug, ch, titleEn, titleHi, sumEn, sumHi, rule, qEn, opts, corr] of ENGLISH_BASIC_LESSONS) {
    const exists = await engCol.findOne({ slug });
    if (!exists) {
      await engCol.insertOne({
        slug,
        standard: std,
        chapterNumber: ch,
        title: { en: titleEn, hi: titleHi },
        summary: { en: sumEn, hi: sumHi },
        theoryPoints: [
          {
            heading: { en: 'Grammar Rule', hi: 'व्याकरण नियम' },
            explanation: {
              en: `<p><b>${titleEn}</b></p><p>${sumEn}</p>`,
              hi: `<p><b>${titleHi}</b></p><p>${sumHi}</p>`,
            },
            ruleHighlight: rule,
          },
        ],
        examples: [{ en: `${titleEn} makes sentences clear.`, hi: `${titleHi} वाक्यों को स्पष्ट बनाता है।`, breakdown: rule }],
        basicQuestions: [
          {
            question: { en: qEn, hi: qEn },
            options: opts,
            correctIndex: corr,
            explanation: { en: `Correct answer is "${opts[corr]}".`, hi: `सही उत्तर "${opts[corr]}" है।` },
          },
        ],
        studyPointsReward: 15,
        youtubeUrl: 'https://www.youtube.com/watch?v=EzndAIX9x30',
        isPublished: true,
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      engAdded += 1;
    }
  }

  // 3. Add 300 new English vocabulary words (only words not already in DB)
  const vocabCol = db.collection('english_vocabulary');
  const existingWords = new Set(
    (await vocabCol.find({}, { projection: { word: 1, slug: 1 } }).toArray()).map((w) =>
      String(w.word || '').trim().toLowerCase()
    )
  );
  let vocabAdded = 0;
  for (const [standard, word, partOfSpeech, pronunciation, hindiMeaning] of VOCAB_SEEDS) {
    const lower = word.toLowerCase();
    if (existingWords.has(lower)) continue;
    const slug = `vocab-basic-std${standard}-${lower.replace(/[^a-z0-9]+/g, '-')}`;
    const slugExists = await vocabCol.findOne({ slug });
    if (slugExists) continue;
    existingWords.add(lower);
    await vocabCol.insertOne({
      slug,
      standard,
      word,
      partOfSpeech,
      pronunciation,
      hindiMeaning,
      examples: buildExamples(word, hindiMeaning),
      isPublished: true,
      version: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vocabAdded += 1;
  }

  // 4. Add 3 Admin users with password admin@123 (only if username doesn't exist)
  const usersCol = db.collection('admin_users');
  const newUsers = [
    {
      username: 'content_lead',
      name: 'Content Lead Admin',
      email: 'content.lead@mathguru.local',
      role: 'CONTENT_ADMIN',
      permissions: ['overview', 'math_lessons', 'english_lessons', 'vocabulary', 'english_games', 'students'],
    },
    {
      username: 'lesson_editor',
      name: 'Lesson Editor',
      email: 'editor@mathguru.local',
      role: 'EDITOR',
      permissions: ['overview', 'math_lessons', 'english_lessons', 'vocabulary', 'english_games'],
    },
    {
      username: 'report_viewer',
      name: 'Progress Viewer',
      email: 'viewer@mathguru.local',
      role: 'VIEWER',
      permissions: ['overview', 'students'],
    },
  ];
  let usersAdded = 0;
  for (const u of newUsers) {
    const exists = await usersCol.findOne({ username: u.username });
    if (!exists) {
      await usersCol.insertOne({
        ...u,
        passwordHash: hashPassword('admin@123'),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      usersAdded += 1;
    }
  }

  console.log('Added:', { mathAdded, engAdded, vocabAdded, usersAdded });
  console.log('Totals:', {
    math_lessons: await mathCol.countDocuments(),
    english_lessons: await engCol.countDocuments(),
    english_vocabulary: await vocabCol.countDocuments(),
    admin_users: await usersCol.countDocuments(),
  });

  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
