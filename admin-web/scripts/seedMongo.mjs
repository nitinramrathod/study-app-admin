import fs from 'node:fs';
import mongoose from 'mongoose';

for (const f of ['.env', '.env.local']) {
  if (fs.existsSync(f)) {
    for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

const RAW_WORDS = [
  // Std 1 (11)
  [1, 'Apple', 'Noun', 'ap-uhl', 'सेब'],
  [1, 'Ball', 'Noun', 'bawl', 'गेंद'],
  [1, 'Cat', 'Noun', 'kat', 'बिल्ली'],
  [1, 'Dog', 'Noun', 'dawg', 'कुत्ता'],
  [1, 'Sun', 'Noun', 'suhn', 'सूरज'],
  [1, 'Moon', 'Noun', 'moon', 'चाँद'],
  [1, 'Book', 'Noun', 'buk', 'किताब'],
  [1, 'Tree', 'Noun', 'tree', 'पेड़'],
  [1, 'Happy', 'Adjective', 'hap-ee', 'खुश'],
  [1, 'Run', 'Verb', 'ruhn', 'दौड़ना'],
  [1, 'Water', 'Noun', 'waw-ter', 'पानी'],
  // Std 2 (11)
  [2, 'Friend', 'Noun', 'frend', 'दोस्त'],
  [2, 'School', 'Noun', 'skool', 'विद्यालय'],
  [2, 'Smile', 'Verb', 'smyl', 'मुस्कुराना'],
  [2, 'Bright', 'Adjective', 'bryt', 'चमकीला'],
  [2, 'Flower', 'Noun', 'flow-er', 'फूल'],
  [2, 'Morning', 'Noun', 'mawr-ning', 'सुबह'],
  [2, 'Clean', 'Adjective', 'kleen', 'साफ़'],
  [2, 'Share', 'Verb', 'shair', 'बाँटना'],
  [2, 'Bird', 'Noun', 'burd', 'पक्षी'],
  [2, 'Fast', 'Adverb', 'fast', 'तेज़'],
  [2, 'Kind', 'Adjective', 'kynd', 'दयालु'],
  // Std 3 (11)
  [3, 'Brave', 'Adjective', 'brayv', 'बहादुर'],
  [3, 'Honest', 'Adjective', 'on-ist', 'ईमानदार'],
  [3, 'Garden', 'Noun', 'gar-duhn', 'बगीचा'],
  [3, 'Travel', 'Verb', 'trav-uhl', 'यात्रा करना'],
  [3, 'Quiet', 'Adjective', 'kwy-uht', 'शांत'],
  [3, 'Help', 'Verb', 'help', 'मदद करना'],
  [3, 'River', 'Noun', 'riv-er', 'नदी'],
  [3, 'Strong', 'Adjective', 'strong', 'मज़बूत'],
  [3, 'Listen', 'Verb', 'lis-uhn', 'सुनना'],
  [3, 'Always', 'Adverb', 'awl-wayz', 'हमेशा'],
  [3, 'Mountain', 'Noun', 'moun-tuhn', 'पहाड़'],
  // Std 4 (11)
  [4, 'Curious', 'Adjective', 'kyoor-ee-uhs', 'जिज्ञासु'],
  [4, 'Respect', 'Noun', 'ri-spekt', 'सम्मान'],
  [4, 'Explore', 'Verb', 'ik-splawr', 'खोज करना'],
  [4, 'Nature', 'Noun', 'nay-cher', 'प्रकृति'],
  [4, 'Polite', 'Adjective', 'puh-lyt', 'विनम्र'],
  [4, 'Create', 'Verb', 'kree-ayt', 'बनाना'],
  [4, 'Library', 'Noun', 'ly-brer-ee', 'पुस्तकालय'],
  [4, 'Clever', 'Adjective', 'klev-er', 'चतुर'],
  [4, 'Gather', 'Verb', 'gath-er', 'इकट्ठा करना'],
  [4, 'Healthy', 'Adjective', 'hel-thee', 'स्वस्थ'],
  [4, 'Journey', 'Noun', 'jur-nee', 'सफ़र'],
  // Std 5 (11)
  [5, 'Courage', 'Noun', 'kur-ij', 'साहस'],
  [5, 'Discover', 'Verb', 'dih-skuv-er', 'खोज निकालना'],
  [5, 'Patience', 'Noun', 'pay-shuhns', 'धैर्य'],
  [5, 'Generous', 'Adjective', 'jen-er-uhs', 'उदार'],
  [5, 'Protect', 'Verb', 'pruh-tekt', 'रक्षा करना'],
  [5, 'Wisdom', 'Noun', 'wiz-duhm', 'बुद्धिमत्ता'],
  [5, 'Ancient', 'Adjective', 'ayn-shuhnt', 'प्राचीन'],
  [5, 'Improve', 'Verb', 'im-proov', 'सुधारना'],
  [5, 'Energy', 'Noun', 'en-er-jee', 'ऊर्जा'],
  [5, 'Carefully', 'Adverb', 'kair-fuh-lee', 'सावधानी से'],
  [5, 'Victory', 'Noun', 'vik-tuh-ree', 'जीत'],
  // Std 6 (11)
  [6, 'Achieve', 'Verb', 'uh-cheev', 'हासिल करना'],
  [6, 'Diligent', 'Adjective', 'dil-i-juhnt', 'मेहनती'],
  [6, 'Harmony', 'Noun', 'har-muh-nee', 'सद्भाव'],
  [6, 'Observe', 'Verb', 'uhb-zurv', 'ध्यान से देखना'],
  [6, 'Confident', 'Adjective', 'kon-fi-duhnt', 'आत्मविश्वासी'],
  [6, 'Solution', 'Noun', 'suh-loo-shuhn', 'समाधान'],
  [6, 'Inspire', 'Verb', 'in-spyr', 'प्रेरित करना'],
  [6, 'Grateful', 'Adjective', 'grayt-fuhl', 'आभारी'],
  [6, 'Effort', 'Noun', 'ef-ert', 'प्रयास'],
  [6, 'Frequently', 'Adverb', 'free-kwuhnt-lee', 'अक्सर'],
  [6, 'Balance', 'Noun', 'bal-uhns', 'संतुलन'],
  // Std 7 (11)
  [7, 'Accurate', 'Adjective', 'ak-yer-it', 'सटीक'],
  [7, 'Analyze', 'Verb', 'an-uh-lyz', 'विश्लेषण करना'],
  [7, 'Dedication', 'Noun', 'ded-i-kay-shuhn', 'समर्पण'],
  [7, 'Resilient', 'Adjective', 'ri-zil-yuhnt', 'लचीला / जुझारू'],
  [7, 'Collaborate', 'Verb', 'kuh-lab-uh-rayt', 'मिलकर काम करना'],
  [7, 'Perspective', 'Noun', 'per-spek-tiv', 'दृष्टिकोण'],
  [7, 'Efficient', 'Adjective', 'ih-fish-uhnt', 'कुशल'],
  [7, 'Contribute', 'Verb', 'kuhn-trib-yoot', 'योगदान देना'],
  [7, 'Knowledge', 'Noun', 'nol-ij', 'ज्ञान'],
  [7, 'Gradually', 'Adverb', 'graj-oo-uh-lee', 'धीरे-धीरे'],
  [7, 'Opportunity', 'Noun', 'op-er-too-ni-tee', 'अवसर'],
  // Std 8 (11)
  [8, 'Determine', 'Verb', 'dih-tur-min', 'निश्चय करना'],
  [8, 'Innovative', 'Adjective', 'in-uh-vay-tiv', 'नवोन्मेषी'],
  [8, 'Integrity', 'Noun', 'in-teg-ri-tee', 'ईमानदारी / सत्यनिष्ठा'],
  [8, 'Evaluate', 'Verb', 'ih-val-yoo-ayt', 'मूल्यांकन करना'],
  [8, 'Remarkable', 'Adjective', 'ri-mar-kuh-buhl', 'उल्लेखनीय'],
  [8, 'Strategy', 'Noun', 'strat-i-jee', 'रणनीति'],
  [8, 'Demonstrate', 'Verb', 'dem-uhn-strayt', 'प्रदर्शित करना'],
  [8, 'Consistent', 'Adjective', 'kuhn-sis-tuhnt', 'निरंतर'],
  [8, 'Environment', 'Noun', 'en-vy-ruhn-muhnt', 'पर्यावरण'],
  [8, 'Effectively', 'Adverb', 'ih-fek-tiv-lee', 'प्रभावी ढंग से'],
  [8, 'Progress', 'Noun', 'prog-res', 'प्रगति'],
  // Std 9 (11)
  [9, 'Perseverance', 'Noun', 'pur-suh-veer-uhns', 'दृढ़ता'],
  [9, 'Synthesize', 'Verb', 'sin-thuh-syz', 'संश्लेषण करना'],
  [9, 'Ambitious', 'Adjective', 'am-bish-uhs', 'महत्वाकांक्षी'],
  [9, 'Comprehend', 'Verb', 'kom-pri-hend', 'समझना'],
  [9, 'Fundamental', 'Adjective', 'fuhn-duh-men-tl', 'मौलिक'],
  [9, 'Hypothesis', 'Noun', 'hy-poth-uh-sis', 'परिकल्पना'],
  [9, 'Implement', 'Verb', 'im-pluh-ment', 'लागू करना'],
  [9, 'Objective', 'Adjective', 'uhb-jek-tiv', 'निष्पक्ष'],
  [9, 'Phenomenon', 'Noun', 'fih-nom-uh-non', 'घटना'],
  [9, 'Precisely', 'Adverb', 'pri-sys-lee', 'बिल्कुल सही'],
  [9, 'Discipline', 'Noun', 'dis-uh-plin', 'अनुशासन'],
  // Std 10 (11)
  [10, 'Eloquent', 'Adjective', 'el-uh-kwuhnt', 'वाक्पटु'],
  [10, 'Articulate', 'Verb', 'ar-tik-yuh-layt', 'स्पष्ट व्यक्त करना'],
  [10, 'Excellence', 'Noun', 'ek-suh-luhns', 'उत्कृष्टता'],
  [10, 'Pragmatic', 'Adjective', 'prag-mat-ik', 'व्यावहारिक'],
  [10, 'Transform', 'Verb', 'trans-fawrm', 'बदल देना'],
  [10, 'Sustainability', 'Noun', 'suh-stay-nuh-bil-i-tee', 'स्थिरता'],
  [10, 'Meticulous', 'Adjective', 'muh-tik-yuh-luhs', 'अति सूक्ष्म'],
  [10, 'Cultivate', 'Verb', 'kul-ti-vayt', 'विकसित करना'],
  [10, 'Legacy', 'Noun', 'leg-uh-see', 'विरासत'],
  [10, 'Consciously', 'Adverb', 'kon-shuhs-lee', 'सचेत रूप से'],
  [10, 'Leadership', 'Noun', 'lee-der-ship', 'नेतृत्व'],
];

function buildFiveExamples(word, hindiMeaning) {
  return [
    {
      en: `We learned the word "${word}" in class today.`,
      hi: `हमने आज कक्षा में "${word}" (${hindiMeaning}) शब्द सीखा।`,
    },
    {
      en: `Can you use "${word}" in a short sentence?`,
      hi: `क्या आप "${word}" (${hindiMeaning}) का उपयोग एक छोटे वाक्य में कर सकते हैं?`,
    },
    {
      en: `My teacher explained the meaning of "${word}" clearly.`,
      hi: `मेरे शिक्षक ने "${word}" (${hindiMeaning}) का अर्थ स्पष्ट रूप से समझाया।`,
    },
    {
      en: `Practice saying "${word}" aloud every morning.`,
      hi: `हर सुबह "${word}" (${hindiMeaning}) को जोर से बोलने का अभ्यास करें।`,
    },
    {
      en: `Knowing "${word}" improves our English vocabulary.`,
      hi: `"${word}" (${hindiMeaning}) जानने से हमारी अंग्रेजी शब्दावली बेहतर होती है।`,
    },
  ];
}

const MATH_VIDEOS = [
  'https://www.youtube.com/watch?v=AuYQ7a7wQ8M',
  'https://www.youtube.com/watch?v=52116h9s6h4',
  'https://www.youtube.com/watch?v=NybHckSEQBI',
  'https://www.youtube.com/watch?v=fG4p4fM9p3Y',
];

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;

  // 1. Seed 110 Vocabulary Words
  const vocabCol = db.collection('english_vocabulary');
  for (const [standard, word, partOfSpeech, pronunciation, hindiMeaning] of RAW_WORDS) {
    const slug = `vocab-seed-std${standard}-${word.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    await vocabCol.updateOne(
      { slug },
      {
        $set: {
          slug,
          standard,
          word,
          partOfSpeech,
          pronunciation,
          hindiMeaning,
          examples: buildFiveExamples(word, hindiMeaning),
          isPublished: true,
          version: 1,
          updatedAt: new Date(),
        },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true }
    );
  }

  // 2. Seed 10 Math Study Lessons (Std 1-10)
  const mathCol = db.collection('math_lessons');
  for (let std = 1; std <= 10; std++) {
    const slug = `math-cloud-std${std}-ch1`;
    await mathCol.updateOne(
      { slug },
      {
        $set: {
          slug,
          standard: std,
          chapterNumber: 3,
          title: {
            en: `Standard ${std} Smart Math Booster`,
            hi: `कक्षा ${std} स्मार्ट गणित बूस्टर`,
          },
          summary: {
            en: `Interactive tricks, formulas, and video lesson for Standard ${std} mathematics.`,
            hi: `कक्षा ${std} गणित के लिए आसान ट्रिक्स, सूत्र और वीडियो पाठ।`,
          },
          sections: [
            {
              heading: { en: 'Key Concept', hi: 'मुख्य अवधारणा' },
              contentMarkdown: {
                en: `Practice mental calculation daily for Standard ${std}. Break larger numbers into tens and ones to solve faster without mistakes.`,
                hi: `कक्षा ${std} के लिए रोज़ाना मानसिक गणना का अभ्यास करें। बड़ी संख्याओं को दहाई और इकाई में बाँटकर तेज़ी से हल करें।`,
              },
              formulaBox: std <= 5 ? 'a + b = b + a (Commutative)' : '(a + b)² = a² + 2ab + b²',
            },
          ],
          solvedExamples: [
            {
              question: {
                en: `Solve: ${std * 5} + ${std * 3}`,
                hi: `हल करें: ${std * 5} + ${std * 3}`,
              },
              steps: {
                en: [`Add ${std * 5} and ${std * 3}`, `Total = ${std * 8}`],
                hi: [`${std * 5} और ${std * 3} को जोड़ें`, `कुल = ${std * 8}`],
              },
              finalAnswer: String(std * 8),
            },
          ],
          quickCheck: [
            {
              question: {
                en: `What is ${std * 4} + ${std * 2}?`,
                hi: `${std * 4} + ${std * 2} कितना होता है?`,
              },
              options: [
                String(std * 6),
                String(std * 6 + 2),
                String(std * 6 - 1),
                String(std * 5),
              ],
              correctIndex: 0,
            },
          ],
          studyPointsReward: 15,
          youtubeUrl: MATH_VIDEOS[std % MATH_VIDEOS.length],
          isPublished: true,
          version: 1,
          updatedAt: new Date(),
        },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true }
    );
  }

  // 3. Seed 10 English Lessons (Std 1-10)
  const engLessonCol = db.collection('english_lessons');
  for (let std = 1; std <= 10; std++) {
    const slug = `eng-cloud-std${std}-ch2`;
    await engLessonCol.updateOne(
      { slug },
      {
        $set: {
          slug,
          standard: std,
          chapterNumber: 3,
          title: {
            en: `Std ${std}: Sentence Building & Grammar`,
            hi: `कक्षा ${std}: वाक्य निर्माण और व्याकरण`,
          },
          summary: {
            en: `Learn clear sentence structure, verbs, and daily conversation for Standard ${std}.`,
            hi: `कक्षा ${std} के लिए स्पष्ट वाक्य रचना, क्रिया और दैनिक बातचीत सीखें।`,
          },
          theoryPoints: [
            {
              heading: { en: 'Core Grammar Rule', hi: 'मुख्य व्याकरण नियम' },
              explanation: {
                en: `Every complete English sentence has a Subject (who does the action) and a Verb (the action word). Always start with a capital letter and end with a full stop.`,
                hi: `प्रत्येक पूर्ण अंग्रेजी वाक्य में एक कर्ता (Subject) और एक क्रिया (Verb) होती है। वाक्य हमेशा बड़े अक्षर से शुरू करें और अंत में पूर्ण विराम लगाएँ।`,
              },
              ruleHighlight: 'Subject + Verb + Object',
            },
          ],
          examples: [
            {
              en: 'Students read interesting books every day.',
              hi: 'छात्र हर दिन रोचक किताबें पढ़ते हैं।',
              breakdown: 'Students (Subject) + read (Verb) + books (Object)',
            },
          ],
          basicQuestions: [
            {
              question: {
                en: 'She ___ to school every morning.',
                hi: 'वह हर सुबह स्कूल ___ है।',
              },
              options: ['go', 'goes', 'going', 'gone'],
              correctIndex: 1,
              explanation: {
                en: 'Singular subject "She" takes "goes" in Simple Present.',
                hi: 'एकवचन "She" के साथ "goes" का प्रयोग होता है।',
              },
            },
          ],
          studyPointsReward: 15,
          youtubeUrl: 'https://www.youtube.com/watch?v=jul2HYFDaRE',
          isPublished: true,
          version: 1,
          updatedAt: new Date(),
        },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true }
    );
  }

  // 4. Seed English Game Questions
  const gameCol = db.collection('english_games');
  const gameSeeds = [
    ['eng_seed_1', 1, 1, 'MISSING_WORD', 'The sun ___ brightly.', ['shine', 'shines', 'shining', 'shone'], 'shines'],
    ['eng_seed_2', 2, 1, 'MISSING_WORD', 'I have ___ umbrella.', ['a', 'an', 'the', 'is'], 'an'],
    ['eng_seed_3', 3, 1, 'MISSING_WORD', 'Birds ___ in the sky.', ['fly', 'flies', 'flying', 'flew'], 'fly'],
    ['eng_seed_4', 4, 1, 'MISSING_WORD', 'We ___ playing cricket.', ['is', 'am', 'are', 'was'], 'are'],
    ['eng_seed_5', 5, 1, 'MISSING_WORD', 'He has ___ his homework.', ['finish', 'finished', 'finishes', 'finishing'], 'finished'],
    ['eng_seed_6', 6, 1, 'MISSING_WORD', 'Gold is ___ than iron.', ['heavy', 'heavier', 'heaviest', 'more heavy'], 'heavier'],
  ];
  for (const [id, standard, level, gameType, questionText, options, correctAnswer] of gameSeeds) {
    await gameCol.updateOne(
      { id },
      {
        $set: {
          id,
          standard,
          level,
          gameType,
          prompt: { en: 'Find the Missing Word:', hi: 'सही शब्द चुनें:' },
          questionText,
          options,
          correctAnswer,
          explanation: {
            en: `The correct answer is "${correctAnswer}".`,
            hi: `सही उत्तर "${correctAnswer}" है।`,
          },
          isPublished: true,
          version: 1,
          updatedAt: new Date(),
        },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true }
    );
  }

  const [vCount, mCount, eCount, gCount] = await Promise.all([
    vocabCol.countDocuments(),
    mathCol.countDocuments(),
    engLessonCol.countDocuments(),
    gameCol.countDocuments(),
  ]);

  console.log('Seed complete:', {
    vocabularywords: vCount,
    extrastudylessons: mCount,
    englishlessons: eCount,
    englishgameitems: gCount,
  });

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
