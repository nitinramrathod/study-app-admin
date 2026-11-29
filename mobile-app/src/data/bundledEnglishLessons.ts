import type { EnglishLessonPayload } from '../../shared/contracts';

export const BUNDLED_ENGLISH_LESSONS: EnglishLessonPayload[] = [
  // ==================== STANDARD 1 ====================
  {
    slug: 'eng-std-1-alphabet-vowels-articles',
    standard: 1,
    chapterNumber: 1,
    title: {
      en: 'Alphabet, Vowels & Articles (a, an)',
      hi: 'वर्णमाला, स्वर (Vowels) और Articles (a, an)',
    },
    summary: {
      en: 'Learn A–Z letters, 5 vowels (a, e, i, o, u), consonants, and when to use "a" or "an".',
      hi: 'A से Z अक्षर, 5 स्वर (a, e, i, o, u), व्यंजन और "a" या "an" का सही प्रयोग सीखें।',
    },
    theoryPoints: [
      {
        heading: { en: '26 Letters: Vowels & Consonants', hi: '26 अक्षर: स्वर और व्यंजन' },
        explanation: {
          en: 'English has 26 letters. 5 are Vowels (A, E, I, O, U) and the remaining 21 are Consonants.',
          hi: 'अंग्रेजी में 26 अक्षर हैं। इनमें 5 स्वर (A, E, I, O, U) और 21 व्यंजन हैं।',
        },
        ruleHighlight: 'Vowels = A, E, I, O, U',
      },
      {
        heading: { en: 'Using "a" and "an"', hi: '"a" और "an" का प्रयोग' },
        explanation: {
          en: 'Use "an" before a word starting with a vowel sound (a, e, i, o, u). Use "a" before a consonant sound.',
          hi: 'स्वर की ध्वनि से शुरू होने वाले शब्द से पहले "an" और व्यंजन की ध्वनि से पहले "a" लगाएँ।',
        },
        ruleHighlight: 'an + vowel sound | a + consonant sound',
      },
    ],
    examples: [
      { en: 'An apple is red.', hi: 'एक सेब लाल है।', breakdown: '"apple" starts with vowel "a" → an apple' },
      { en: 'A cat is sleeping.', hi: 'एक बिल्ली सो रही है।', breakdown: '"cat" starts with consonant "c" → a cat' },
      { en: 'An umbrella keeps us dry.', hi: 'एक छाता हमें सूखा रखता है।', breakdown: '"umbrella" starts with "u" → an umbrella' },
    ],
    basicQuestions: [
      {
        question: { en: 'How many vowels are in English?', hi: 'अंग्रेजी में कितने स्वर (vowels) होते हैं?' },
        options: ['3', '5', '7', '21'],
        correctIndex: 1,
        explanation: { en: 'There are 5 vowels: A, E, I, O, U.', hi: '5 स्वर होते हैं: A, E, I, O, U।' },
      },
      {
        question: { en: 'Choose the right article: ___ orange', hi: 'सही article चुनें: ___ orange' },
        options: ['a', 'an', 'two', 'are'],
        correctIndex: 1,
        explanation: { en: '"orange" starts with vowel "o", so use "an".', hi: '"orange" स्वर "o" से शुरू होता है, इसलिए "an" आएगा।' },
      },
      {
        question: { en: 'Choose the right article: ___ dog', hi: 'सही article चुनें: ___ dog' },
        options: ['an', 'a', 'is', 'thee'],
        correctIndex: 1,
        explanation: { en: '"dog" starts with consonant "d", so use "a".', hi: '"dog" व्यंजन "d" से शुरू होता है, इसलिए "a" आएगा।' },
      },
      {
        question: { en: 'Which letter is a vowel?', hi: 'इनमें से कौन-सा अक्षर स्वर (vowel) है?' },
        options: ['B', 'M', 'E', 'T'],
        correctIndex: 2,
        explanation: { en: 'E is one of the 5 vowels (A, E, I, O, U).', hi: 'E पाँच स्वरों (A, E, I, O, U) में से एक है।' },
      },
      {
        question: { en: 'Fill in the blank: I see ___ elephant.', hi: 'खाली स्थान भरें: I see ___ elephant.' },
        options: ['a', 'an', 'in', 'on'],
        correctIndex: 1,
        explanation: { en: '"elephant" begins with vowel "e", so use "an".', hi: '"elephant" स्वर "e" से शुरू होता है, इसलिए "an" लगाएँ।' },
      },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 2 ====================
  {
    slug: 'eng-std-2-nouns-verbs-singular-plural',
    standard: 2,
    chapterNumber: 1,
    title: {
      en: 'Naming Words (Nouns), Action Words (Verbs) & Plurals',
      hi: 'संज्ञा (Nouns), क्रिया (Verbs) और एकवचन/बहुवचन',
    },
    summary: {
      en: 'Identify nouns (names), verbs (actions), and turn singular nouns into plurals using -s and -es.',
      hi: 'नाम वाले शब्द (संज्ञा), काम वाले शब्द (क्रिया) और -s/-es से बहुवचन बनाना सीखें।',
    },
    theoryPoints: [
      {
        heading: { en: 'Nouns & Verbs', hi: 'संज्ञा और क्रिया' },
        explanation: {
          en: 'A Noun names a person, place, animal, or thing (boy, school, ball). A Verb shows action (run, eat, play).',
          hi: 'किसी व्यक्ति, स्थान, जानवर या वस्तु के नाम को संज्ञा (Noun) और काम को क्रिया (Verb) कहते हैं।',
        },
        ruleHighlight: 'Noun = Name | Verb = Action',
      },
      {
        heading: { en: 'Singular & Plural', hi: 'एकवचन और बहुवचन' },
        explanation: {
          en: 'Add -s to most nouns for more than one (book → books). Add -es after s, sh, ch, x, o (bus → buses).',
          hi: 'अधिकांश शब्दों में -s जोड़ें (book → books)। s, sh, ch, x, o के बाद -es जोड़ें (bus → buses)।',
        },
        ruleHighlight: '1 = Singular | 2+ = Plural (-s / -es)',
      },
    ],
    examples: [
      { en: 'The boy runs fast.', hi: 'लड़का तेज़ दौड़ता है।', breakdown: 'boy = Noun, runs = Verb' },
      { en: 'Two boxes are on the table.', hi: 'मेज़ पर दो डिब्बे हैं।', breakdown: 'box + es = boxes (ends in x)' },
    ],
    basicQuestions: [
      {
        question: { en: 'Which word is a Noun (naming word)?', hi: 'इनमें से कौन-सा शब्द संज्ञा (Noun) है?' },
        options: ['jump', 'school', 'sleep', 'happy'],
        correctIndex: 1,
        explanation: { en: '"school" is the name of a place.', hi: '"school" एक स्थान का नाम है।' },
      },
      {
        question: { en: 'Which word is a Verb (action word)?', hi: 'इनमें से कौन-सा शब्द क्रिया (Verb) है?' },
        options: ['apple', 'table', 'write', 'blue'],
        correctIndex: 2,
        explanation: { en: '"write" is an action you do.', hi: '"write" (लिखना) एक क्रिया है।' },
      },
      {
        question: { en: 'Plural of "book" is:', hi: '"book" का बहुवचन है:' },
        options: ['bookes', 'books', 'book', 'bookies'],
        correctIndex: 1,
        explanation: { en: 'Add -s to "book" → books.', hi: '"book" में -s जोड़ने से books बनता है।' },
      },
      {
        question: { en: 'Plural of "bus" is:', hi: '"bus" का बहुवचन है:' },
        options: ['buss', 'buses', 'busies', 'bus'],
        correctIndex: 1,
        explanation: { en: 'Words ending in "s" take -es → buses.', hi: '"s" पर समाप्त होने वाले शब्दों में -es लगता है → buses।' },
      },
      {
        question: { en: 'Find the verb: "Birds fly in the sky."', hi: 'क्रिया चुनें: "Birds fly in the sky."' },
        options: ['Birds', 'sky', 'fly', 'the'],
        correctIndex: 2,
        explanation: { en: '"fly" shows the action of the birds.', hi: '"fly" (उड़ना) पक्षियों की क्रिया बताता है।' },
      },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 3 ====================
  {
    slug: 'eng-std-3-pronouns-adjectives',
    standard: 3,
    chapterNumber: 1,
    title: {
      en: 'Pronouns & Describing Words (Adjectives)',
      hi: 'सर्वनाम (Pronouns) और विशेषण (Adjectives)',
    },
    summary: {
      en: 'Replace nouns with pronouns (he, she, it, they) and describe nouns using adjectives.',
      hi: 'संज्ञा के स्थान पर सर्वनाम (he, she, it, they) और संज्ञा की विशेषता बताने वाले विशेषण सीखें।',
    },
    theoryPoints: [
      {
        heading: { en: 'Pronouns', hi: 'सर्वनाम' },
        explanation: {
          en: 'Pronouns replace repeating nouns: He (boy/man), She (girl/woman), It (thing/animal), They (plural).',
          hi: 'सर्वनाम संज्ञा की जगह आते हैं: He (लड़का), She (लड़की), It (वस्तु/जानवर), They (बहुवचन)।',
        },
        ruleHighlight: 'I, You, He, She, It, We, They',
      },
      {
        heading: { en: 'Adjectives', hi: 'विशेषण' },
        explanation: {
          en: 'Adjectives describe a noun (color, size, number, quality): a tall tree, three stars, sweet mango.',
          hi: 'विशेषण संज्ञा का गुण, रंग, आकार या संख्या बताते हैं: tall tree, sweet mango।',
        },
        ruleHighlight: 'Adjective describes a Noun',
      },
    ],
    examples: [
      { en: 'Riya is kind. She helps everyone.', hi: 'रिया दयालु है। वह सबकी मदद करती है।', breakdown: '"She" replaces Riya; "kind" is an adjective' },
      { en: 'That is a big red ball.', hi: 'वह एक बड़ी लाल गेंद है।', breakdown: '"big" and "red" describe the ball' },
    ],
    basicQuestions: [
      {
        question: { en: 'Replace "Rahul" with a pronoun: "Rahul is my friend."', hi: '"Rahul" के स्थान पर सर्वनाम चुनें:' },
        options: ['She', 'He', 'It', 'We'],
        correctIndex: 1,
        explanation: { en: 'Use "He" for a boy/man.', hi: 'लड़के के लिए "He" का प्रयोग होता है।' },
      },
      {
        question: { en: 'Find the adjective: "The sweet mango fell down."', hi: 'विशेषण पहचानें: "The sweet mango fell down."' },
        options: ['mango', 'fell', 'sweet', 'down'],
        correctIndex: 2,
        explanation: { en: '"sweet" describes the mango.', hi: '"sweet" (मीठा) आम की विशेषता बताता है।' },
      },
      {
        question: { en: 'Choose the right pronoun for "The books":', hi: '"The books" के लिए सही सर्वनाम:' },
        options: ['It', 'He', 'They', 'She'],
        correctIndex: 2,
        explanation: { en: 'Use "They" for plural nouns.', hi: 'बहुवचन संज्ञा के लिए "They" प्रयोग होता है।' },
      },
      {
        question: { en: 'Which word is an Adjective?', hi: 'इनमें से कौन-सा शब्द विशेषण है?' },
        options: ['run', 'happy', 'desk', 'eat'],
        correctIndex: 1,
        explanation: { en: '"happy" describes how someone feels.', hi: '"happy" (खुश) एक विशेषण है।' },
      },
      {
        question: { en: 'Fill in: "___ is a cute puppy."', hi: 'भरें: "___ is a cute puppy."' },
        options: ['They', 'It', 'We', 'You'],
        correctIndex: 1,
        explanation: { en: 'Use "It" for a singular animal or thing.', hi: 'एकवचन जानवर या वस्तु के लिए "It" आता है।' },
      },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 4 ====================
  {
    slug: 'eng-std-4-simple-tenses-prepositions',
    standard: 4,
    chapterNumber: 1,
    title: {
      en: 'Simple Tenses & Prepositions (in, on, under, at)',
      hi: 'सरल काल (Simple Tenses) और पूर्वसर्ग (Prepositions)',
    },
    summary: {
      en: 'Talk about present, past, and future actions and show position/time with prepositions.',
      hi: 'वर्तमान, भूत और भविष्य के वाक्यों तथा स्थान/समय बताने वाले Prepositions का प्रयोग सीखें।',
    },
    theoryPoints: [
      {
        heading: { en: 'Simple Present, Past & Future', hi: 'वर्तमान, भूत और भविष्य काल' },
        explanation: {
          en: 'Present: daily habits (plays). Past: finished action (-ed / irregular, played). Future: will + verb (will play).',
          hi: 'Present: रोज़ का काम (plays)। Past: बीता हुआ काम (played)। Future: आने वाला काम (will play)।',
        },
        ruleHighlight: 'Present: V1 | Past: V2 | Future: will + V1',
      },
      {
        heading: { en: 'Prepositions of Place & Time', hi: 'स्थान और समय के Prepositions' },
        explanation: {
          en: '"in" (inside/months), "on" (surface/days), "at" (exact time/spot), "under" (below).',
          hi: '"in" (अंदर/महीने), "on" (ऊपर/दिन), "at" (निश्चित समय), "under" (नीचे)।',
        },
        ruleHighlight: 'at 7 AM | on Monday | in May | under the bed',
      },
    ],
    examples: [
      { en: 'She walked to school yesterday.', hi: 'वह कल पैदल स्कूल गई।', breakdown: 'yesterday → Simple Past (walked)' },
      { en: 'The cat is under the chair.', hi: 'बिल्ली कुर्सी के नीचे है।', breakdown: '"under" shows position' },
    ],
    basicQuestions: [
      {
        question: { en: 'Fill in: "We ___ visit Grandma tomorrow."', hi: 'भरें: "We ___ visit Grandma tomorrow."' },
        options: ['visited', 'will', 'was', 'did'],
        correctIndex: 1,
        explanation: { en: '"tomorrow" signals Simple Future → use "will".', hi: '"tomorrow" भविष्य काल बताता है → "will" आएगा।' },
      },
      {
        question: { en: 'Fill in: "My birthday is ___ June."', hi: 'भरें: "My birthday is ___ June."' },
        options: ['at', 'on', 'in', 'under'],
        correctIndex: 2,
        explanation: { en: 'Use "in" before months and years.', hi: 'महीनों और वर्षों के नाम से पहले "in" लगता है।' },
      },
      {
        question: { en: 'Fill in: "The school starts ___ 8:00 AM."', hi: 'भरें: "The school starts ___ 8:00 AM."' },
        options: ['at', 'in', 'on', 'under'],
        correctIndex: 0,
        explanation: { en: 'Use "at" for exact clock times.', hi: 'घड़ी के सटीक समय के लिए "at" लगता है।' },
      },
      {
        question: { en: 'Past tense of "go" is:', hi: '"go" का भूतकाल (Past tense) है:' },
        options: ['goed', 'went', 'going', 'goes'],
        correctIndex: 1,
        explanation: { en: '"go" is irregular; its past form is "went".', hi: '"go" का अनियमित भूतकाल "went" होता है।' },
      },
      {
        question: { en: 'The book is ___ the table.', hi: 'किताब मेज़ ___ है।' },
        options: ['on', 'between', 'into', 'at'],
        correctIndex: 0,
        explanation: { en: '"on" means resting on a surface.', hi: 'सतह के ऊपर होने के लिए "on" प्रयोग होता है।' },
      },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 5 ====================
  {
    slug: 'eng-std-5-adverbs-conjunctions-comparison',
    standard: 5,
    chapterNumber: 1,
    title: {
      en: 'Adverbs, Conjunctions & Degrees of Comparison',
      hi: 'क्रिया-विशेषण, संयोजक (Conjunctions) और तुलना की अवस्थाएँ',
    },
    summary: {
      en: 'Modify verbs with adverbs (-ly), join clauses with conjunctions, and compare using -er/-est.',
      hi: 'क्रिया की विशेषता (Adverbs), वाक्यों को जोड़ना (and, but, because) और तुलना करना सीखें।',
    },
    theoryPoints: [
      {
        heading: { en: 'Adverbs & Conjunctions', hi: 'Adverbs और Conjunctions' },
        explanation: {
          en: 'Adverbs tell how/when/where an action happens (slowly, loudly). Conjunctions join words or sentences (and, but, because, or).',
          hi: 'Adverbs बताते हैं काम कैसे/कब हुआ (slowly)। Conjunctions शब्दों/वाक्यों को जोड़ते हैं (and, but, because)।',
        },
        ruleHighlight: 'Adverb = modifies Verb | Conjunction = joining word',
      },
      {
        heading: { en: 'Degrees of Comparison', hi: 'तुलना की तीन अवस्थाएँ' },
        explanation: {
          en: 'Positive (tall), Comparative for 2 things (taller than), Superlative for 3+ things (the tallest).',
          hi: 'Positive (tall), Comparative दो की तुलना (taller than), Superlative सबसे श्रेष्ठ (the tallest)।',
        },
        ruleHighlight: 'tall → taller → tallest | good → better → best',
      },
    ],
    examples: [
      { en: 'He ran quickly because it rained.', hi: 'वह तेज़ी से भागा क्योंकि बारिश हुई।', breakdown: '"quickly" = Adverb, "because" = Conjunction' },
      { en: 'Mount Everest is the highest peak.', hi: 'माउंट एवरेस्ट सबसे ऊँची चोटी है।', breakdown: 'Superlative degree → the highest' },
    ],
    basicQuestions: [
      {
        question: { en: 'Choose the correct degree: "Iron is ___ than wood."', hi: 'सही रूप चुनें: "Iron is ___ than wood."' },
        options: ['heavy', 'heavier', 'heaviest', 'more heavy'],
        correctIndex: 1,
        explanation: { en: 'Use Comparative (-er) before "than".', hi: '"than" से पहले Comparative (-er) रूप लगता है।' },
      },
      {
        question: { en: 'Join the sentences: "I stayed home ___ I was sick."', hi: 'वाक्य जोड़ें: "I stayed home ___ I was sick."' },
        options: ['but', 'because', 'or', 'so'],
        correctIndex: 1,
        explanation: { en: '"because" gives the reason.', hi: 'कारण बताने के लिए "because" का प्रयोग होता है।' },
      },
      {
        question: { en: 'Find the adverb: "She sang sweetly."', hi: 'Adverb पहचानें: "She sang sweetly."' },
        options: ['She', 'sang', 'sweetly', 'none'],
        correctIndex: 2,
        explanation: { en: '"sweetly" tells how she sang.', hi: '"sweetly" बताता है उसने कैसे गाया।' },
      },
      {
        question: { en: 'Superlative of "good" is:', hi: '"good" की Superlative अवस्था है:' },
        options: ['gooder', 'better', 'best', 'goodest'],
        correctIndex: 2,
        explanation: { en: 'good → better → best.', hi: 'good → better → best।' },
      },
      {
        question: { en: 'Antonym (opposite) of "brave" is:', hi: '"brave" (बहादुर) का विलोम शब्द है:' },
        options: ['bold', 'cowardly', 'strong', 'wise'],
        correctIndex: 1,
        explanation: { en: '"cowardly" (डरपोक) is the opposite of brave.', hi: '"cowardly" (कायर) brave का विलोम है।' },
      },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 6 ====================
  {
    slug: 'eng-std-6-continuous-perfect-tenses',
    standard: 6,
    chapterNumber: 1,
    title: {
      en: 'Continuous & Perfect Tenses',
      hi: 'अपूर्ण (Continuous) और पूर्ण (Perfect) काल',
    },
    summary: {
      en: 'Use is/am/are + V-ing for ongoing actions and has/have/had + V3 for completed actions.',
      hi: 'जारी काम के लिए Continuous (V-ing) और पूरे हो चुके काम के लिए Perfect (V3) काल सीखें।',
    },
    theoryPoints: [
      {
        heading: { en: 'Continuous Tense (Ongoing)', hi: 'Continuous काल (जारी क्रिया)' },
        explanation: {
          en: 'Present Continuous: is/am/are + V-ing. Past Continuous: was/were + V-ing.',
          hi: 'Present Continuous: is/am/are + V-ing। Past Continuous: was/were + V-ing।',
        },
        ruleHighlight: 'is/am/are + V-ing | was/were + V-ing',
      },
      {
        heading: { en: 'Perfect Tense (Completed)', hi: 'Perfect काल (पूर्ण क्रिया)' },
        explanation: {
          en: 'Present Perfect: has/have + V3 (past participle). Past Perfect: had + V3.',
          hi: 'Present Perfect: has/have + V3। Past Perfect: had + V3।',
        },
        ruleHighlight: 'has/have + V3 | had + V3',
      },
    ],
    examples: [
      { en: 'They are playing cricket right now.', hi: 'वे अभी क्रिकेट खेल रहे हैं।', breakdown: 'Plural "They" → are + playing' },
      { en: 'She has finished her homework.', hi: 'उसने अपना गृहकार्य पूरा कर लिया है।', breakdown: 'Singular "She" → has + finished (V3)' },
    ],
    basicQuestions: [
      {
        question: { en: 'Fill in: "He ___ reading a novel now."', hi: 'भरें: "He ___ reading a novel now."' },
        options: ['are', 'is', 'were', 'have'],
        correctIndex: 1,
        explanation: { en: 'Singular "He" takes "is" in Present Continuous.', hi: '"He" के साथ Present Continuous में "is" लगता है।' },
      },
      {
        question: { en: 'Fill in: "I ___ already eaten lunch."', hi: 'भरें: "I ___ already eaten lunch."' },
        options: ['has', 'have', 'am', 'was'],
        correctIndex: 1,
        explanation: { en: '"I" takes "have" + V3 (eaten).', hi: '"I" के साथ "have" + V3 (eaten) आता है।' },
      },
      {
        question: { en: 'Past participle (V3) of "write" is:', hi: '"write" का तीसरा रूप (V3) है:' },
        options: ['wrote', 'writing', 'written', 'writes'],
        correctIndex: 2,
        explanation: { en: 'write → wrote → written.', hi: 'write → wrote → written।' },
      },
      {
        question: { en: 'Fill in: "The boys ___ cheering yesterday."', hi: 'भरें: "The boys ___ cheering yesterday."' },
        options: ['was', 'were', 'is', 'has'],
        correctIndex: 1,
        explanation: { en: 'Plural "boys" + yesterday → "were".', hi: 'बहुवचन "boys" और yesterday के साथ "were" आएगा।' },
      },
      {
        question: { en: 'Choose the Present Perfect sentence:', hi: 'Present Perfect वाक्य चुनें:' },
        options: ['She sings well.', 'She is singing.', 'She has sung a song.', 'She will sing.'],
        correctIndex: 2,
        explanation: { en: '"has + V3 (sung)" is Present Perfect.', hi: '"has + V3 (sung)" Present Perfect है।' },
      },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 7 ====================
  {
    slug: 'eng-std-7-active-passive-voice',
    standard: 7,
    chapterNumber: 1,
    title: {
      en: 'Active & Passive Voice',
      hi: 'कर्तृवाच्य (Active) और कर्मवाच्य (Passive Voice)',
    },
    summary: {
      en: 'Transform sentences between Active Voice (Subject acts) and Passive Voice (Object receives action).',
      hi: 'Active Voice से Passive Voice में वाक्य बदलना और "by + agent" का नियम सीखें।',
    },
    theoryPoints: [
      {
        heading: { en: 'Core Transformation Rule', hi: 'मुख्य परिवर्तन नियम' },
        explanation: {
          en: 'In Passive Voice, the Object becomes the Subject, followed by a form of "be" + Past Participle (V3) + "by" + doer.',
          hi: 'Passive Voice में Object, Subject बन जाता है और "be" के रूप के साथ क्रिया का तीसरा रूप (V3) + by लगता है।',
        },
        ruleHighlight: 'Object + be (is/am/are/was/were) + V3 + by + Subject',
      },
    ],
    examples: [
      { en: 'Active: Riya writes a letter. → Passive: A letter is written by Riya.', hi: 'रिया पत्र लिखती है → पत्र रिया द्वारा लिखा जाता है।', breakdown: 'writes (V1) → is written (V3)' },
      { en: 'Active: He painted the wall. → Passive: The wall was painted by him.', hi: 'उसने दीवार रंगी → दीवार उसके द्वारा रंगी गई।', breakdown: 'painted (V2) → was painted (V3)' },
    ],
    basicQuestions: [
      {
        question: { en: 'Passive of "Tom kicks the ball":', hi: '"Tom kicks the ball" का Passive रूप:' },
        options: [
          'The ball is kicked by Tom.',
          'The ball was kicked by Tom.',
          'Tom is kicked by the ball.',
          'The ball kicking by Tom.',
        ],
        correctIndex: 0,
        explanation: { en: 'Simple Present Active (kicks) → is + V3 (is kicked).', hi: 'Simple Present Active में "is + V3 (is kicked)" होता है।' },
      },
      {
        question: { en: 'Passive of "She sang a song":', hi: '"She sang a song" का Passive रूप:' },
        options: [
          'A song is sung by her.',
          'A song was sung by her.',
          'A song were sung by her.',
          'She was sung a song.',
        ],
        correctIndex: 1,
        explanation: { en: 'Simple Past (sang) → was + V3 (sung), and "she" → "her".', hi: 'Simple Past में "was + V3" और she → her बनता है।' },
      },
      {
        question: { en: 'Which verb form is ALWAYS used in Passive Voice?', hi: 'Passive Voice में हमेशा क्रिया का कौन-सा रूप आता है?' },
        options: ['V1 (Base)', 'V2 (Past)', 'V3 (Past Participle)', 'V-ing'],
        correctIndex: 2,
        explanation: { en: 'Passive Voice always uses V3 (Past Participle).', hi: 'Passive Voice में हमेशा V3 (Past Participle) लगता है।' },
      },
      {
        question: { en: 'Active of "The cake was baked by Mom":', hi: '"The cake was baked by Mom" का Active रूप:' },
        options: ['Mom bakes the cake.', 'Mom baked the cake.', 'Mom is baking the cake.', 'Mom will bake the cake.'],
        correctIndex: 1,
        explanation: { en: '"was baked" converts back to Simple Past "baked".', hi: '"was baked" वापस Simple Past "baked" बनता है।' },
      },
      {
        question: { en: 'Fill in: "English is ___ all over the world."', hi: 'भरें: "English is ___ all over the world."' },
        options: ['speak', 'spoke', 'spoken', 'speaking'],
        correctIndex: 2,
        explanation: { en: 'Use V3 "spoken" after "is" in Passive.', hi: 'Passive में "is" के बाद V3 "spoken" आएगा।' },
      },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 8 ====================
  {
    slug: 'eng-std-8-direct-indirect-modals',
    standard: 8,
    chapterNumber: 1,
    title: {
      en: 'Direct & Indirect Speech + Modals',
      hi: 'प्रत्यक्ष/अप्रत्यक्ष कथन (Narration) और Modals',
    },
    summary: {
      en: 'Convert quoted Direct speech into Reported Indirect speech and master modals (can, must, should, may).',
      hi: 'Direct से Indirect Speech में बदलना और Modals (can, must, should, may) का सही प्रयोग सीखें।',
    },
    theoryPoints: [
      {
        heading: { en: 'Direct to Indirect Speech', hi: 'Direct से Indirect में बदलाव' },
        explanation: {
          en: 'Remove quotation marks, add "that" for statements, and shift present tense back to past when reporting verb is in past (said).',
          hi: 'उद्धरण चिह्न हटाएँ, "that" लगाएँ, और यदि reporting verb (said) भूतकाल में हो तो अंदर का काल भी भूतकाल में बदलें।',
        },
        ruleHighlight: 'said, "I am..." → said that he/she was...',
      },
      {
        heading: { en: 'Modal Auxiliaries', hi: 'सहायक क्रियाएँ (Modals)' },
        explanation: {
          en: 'can (ability), may (permission/possibility), should (advice), must (strong duty/necessity). Modals are always followed by V1.',
          hi: 'can (क्षमता), may (अनुमति/संभावना), should (सलाह), must (अनिवार्य कर्तव्य)। Modals के बाद हमेशा V1 आता है।',
        },
        ruleHighlight: 'Modal + Base Verb (V1)',
      },
    ],
    examples: [
      { en: 'Direct: He said, "I am tired." → Indirect: He said that he was tired.', hi: 'उसने कहा कि वह थका हुआ था।', breakdown: 'am → was; I → he' },
      { en: 'You must wear a helmet.', hi: 'आपको हेलमेट अवश्य पहनना चाहिए।', breakdown: 'must = strong rule/necessity' },
    ],
    basicQuestions: [
      {
        question: { en: 'Indirect of: She said, "I like tea."', hi: 'Indirect बनाएँ: She said, "I like tea."' },
        options: [
          'She said that she liked tea.',
          'She said that I like tea.',
          'She says that she liked tea.',
          'She said that she will like tea.',
        ],
        correctIndex: 0,
        explanation: { en: '"I" becomes "she" and "like" shifts to "liked".', hi: '"I" का "she" और "like" का "liked" हो जाएगा।' },
      },
      {
        question: { en: 'Choose the modal for strong duty: "We ___ obey traffic rules."', hi: 'अनिवार्य कर्तव्य के लिए Modal चुनें:' },
        options: ['might', 'must', 'could', 'would'],
        correctIndex: 1,
        explanation: { en: '"must" expresses strict duty or obligation.', hi: '"must" अनिवार्य कर्तव्य दर्शाता है।' },
      },
      {
        question: { en: 'In Indirect speech, "today" changes to:', hi: 'Indirect speech में "today" किसमें बदलता है?' },
        options: ['tomorrow', 'that day', 'yesterday', 'this day'],
        correctIndex: 1,
        explanation: { en: 'today → that day; tomorrow → the next day.', hi: 'today → that day में बदलता है।' },
      },
      {
        question: { en: 'Choose the polite permission modal: "___ I come in?"', hi: 'विनम्र अनुमति के लिए चुनें: "___ I come in?"' },
        options: ['Must', 'May', 'Should', 'Will'],
        correctIndex: 1,
        explanation: { en: '"May" is used for polite formal permission.', hi: 'औपचारिक अनुमति के लिए "May" प्रयोग होता है।' },
      },
      {
        question: { en: 'Which verb form follows a Modal?', hi: 'Modal के बाद क्रिया का कौन-सा रूप आता है?' },
        options: ['V1 (Base form)', 'V2', 'V3', 'V-ing'],
        correctIndex: 0,
        explanation: { en: 'Modals always take the base verb (V1).', hi: 'Modals के बाद हमेशा मूल क्रिया (V1) आती है।' },
      },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 9 ====================
  {
    slug: 'eng-std-9-concord-conditionals',
    standard: 9,
    chapterNumber: 1,
    title: {
      en: 'Subject-Verb Concord & Conditionals',
      hi: 'कर्ता-क्रिया अन्विति (Concord) और शर्त वाले वाक्य (Conditionals)',
    },
    summary: {
      en: 'Master tricky Subject-Verb agreement rules (neither/nor, each, collective nouns) and If-Conditionals.',
      hi: 'Subject-Verb Concord के कठिन नियम और If-Conditionals (Type 1, 2, 3) सीखें।',
    },
    theoryPoints: [
      {
        heading: { en: 'Subject-Verb Concord', hi: 'Subject-Verb Concord नियम' },
        explanation: {
          en: '"Each", "Every", "Everyone" always take a singular verb. With "Neither...nor", the verb agrees with the nearest subject.',
          hi: '"Each", "Every", "Everyone" हमेशा एकवचन क्रिया लेते हैं। "Neither...nor" में क्रिया पास वाले कर्ता के अनुसार लगती है।',
        },
        ruleHighlight: 'Each/Every → Singular | Neither A nor B → agrees with B',
      },
      {
        heading: { en: 'If-Conditionals (Types 1 & 2)', hi: 'शर्त वाले वाक्य (Conditionals)' },
        explanation: {
          en: 'Type 1 (Real): If + Present, will + V1. Type 2 (Unreal): If + Past (were), would + V1.',
          hi: 'Type 1 (संभव): If + Present, will + V1। Type 2 (काल्पनिक): If + Past (were), would + V1।',
        },
        ruleHighlight: 'If it rains, I will stay | If I were a bird, I would fly',
      },
    ],
    examples: [
      { en: 'Each of the students has a notebook.', hi: 'प्रत्येक छात्र के पास एक कॉपी है।', breakdown: '"Each" is singular → has' },
      { en: 'If I were you, I would accept it.', hi: 'यदि मैं आपकी जगह होता, तो इसे स्वीकार कर लेता।', breakdown: 'Unreal Type 2 → were + would' },
    ],
    basicQuestions: [
      {
        question: { en: 'Fill in: "Every boy and girl ___ ready."', hi: 'भरें: "Every boy and girl ___ ready."' },
        options: ['are', 'were', 'is', 'have'],
        correctIndex: 2,
        explanation: { en: '"Every" makes the subject singular → is.', hi: '"Every" के कारण कर्ता एकवचन रहता है → is।' },
      },
      {
        question: { en: 'Fill in: "Neither Riya nor her friends ___ coming."', hi: 'भरें: "Neither Riya nor her friends ___ coming."' },
        options: ['is', 'was', 'are', 'has'],
        correctIndex: 2,
        explanation: { en: 'Nearest subject "friends" is plural → are.', hi: 'निकटतम कर्ता "friends" बहुवचन है → are।' },
      },
      {
        question: { en: 'Complete Type 1: "If you study hard, you ___ pass."', hi: 'पूरा करें: "If you study hard, you ___ pass."' },
        options: ['would', 'will', 'had', 'were'],
        correctIndex: 1,
        explanation: { en: 'Type 1 uses "will + V1".', hi: 'Type 1 में "will + V1" का प्रयोग होता है।' },
      },
      {
        question: { en: 'Complete Type 2: "If I ___ a king, I would help the poor."', hi: 'पूरा करें: "If I ___ a king, I would help the poor."' },
        options: ['am', 'was', 'were', 'will be'],
        correctIndex: 2,
        explanation: { en: 'Unreal imagination uses "were" with all subjects.', hi: 'काल्पनिक वाक्य में सभी कर्ताओं के साथ "were" आता है।' },
      },
      {
        question: { en: 'Fill in: "The jury ___ divided in their opinions."', hi: 'भरें: "The jury ___ divided in their opinions."' },
        options: ['is', 'was', 'were', 'has'],
        correctIndex: 2,
        explanation: { en: 'When collective noun members act separately ("their"), use plural "were".', hi: 'जब समूह बंटा हुआ हो ("their"), तो बहुवचन "were" लगता है।' },
      },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 10 ====================
  {
    slug: 'eng-std-10-figures-of-speech-transformation',
    standard: 10,
    chapterNumber: 1,
    title: {
      en: 'Figures of Speech & Complex Sentence Transformation',
      hi: 'अलंकार (Figures of Speech) और जटिल वाक्य रूपांतरण',
    },
    summary: {
      en: 'Identify Simile, Metaphor, Personification, Alliteration and transform Simple/Compound/Complex sentences.',
      hi: 'Simile, Metaphor, Personification, Alliteration और Simple/Compound/Complex वाक्य रूपांतरण सीखें।',
    },
    theoryPoints: [
      {
        heading: { en: 'Key Figures of Speech', hi: 'मुख्य अलंकार (Figures of Speech)' },
        explanation: {
          en: 'Simile compares using "like/as" (brave as a lion). Metaphor is direct comparison (Time is money). Personification gives human traits to non-living things. Alliteration repeats starting consonant sounds.',
          hi: 'Simile (like/as से तुलना), Metaphor (सीधी तुलना), Personification (निर्जीव को सजीव रूप), Alliteration (एक ही ध्वनि की आवृत्ति)।',
        },
        ruleHighlight: 'Simile (like/as) | Metaphor (is) | Personification (human act)',
      },
      {
        heading: { en: 'Simple, Compound & Complex', hi: 'सरल, संयुक्त और मिश्रित वाक्य' },
        explanation: {
          en: 'Compound uses coordinating conjunctions (FANBOYS: and, but, so). Complex uses subordinating conjunctions (although, because, when, who).',
          hi: 'Compound में (and, but, so) और Complex में (although, because, when, who) का प्रयोग होता है।',
        },
        ruleHighlight: 'Compound: FANBOYS | Complex: although, because, if, which',
      },
    ],
    examples: [
      { en: 'The wind whispered through the trees.', hi: 'हवा पेड़ों के बीच फुसफुसाई।', breakdown: 'Personification (wind given human act "whispered")' },
      { en: 'Although he was tired, he finished the race.', hi: 'यद्यपि वह थका था, फिर भी उसने दौड़ पूरी की।', breakdown: 'Complex sentence using "Although"' },
    ],
    basicQuestions: [
      {
        question: { en: 'Identify figure of speech: "She is as busy as a bee."', hi: 'अलंकार पहचानें: "She is as busy as a bee."' },
        options: ['Metaphor', 'Simile', 'Alliteration', 'Oxymoron'],
        correctIndex: 1,
        explanation: { en: 'Comparison using "as...as" is a Simile.', hi: '"as...as" द्वारा तुलना Simile कहलाती है।' },
      },
      {
        question: { en: 'Identify: "Time is a thief."', hi: 'पहचानें: "Time is a thief."' },
        options: ['Simile', 'Metaphor', 'Hyperbole', 'Pun'],
        correctIndex: 1,
        explanation: { en: 'Direct comparison without "like/as" is a Metaphor.', hi: 'बिना like/as के सीधी तुलना Metaphor है।' },
      },
      {
        question: { en: 'Identify: "Peter Piper picked a peck..."', hi: 'पहचानें: "Peter Piper picked a peck..."' },
        options: ['Alliteration', 'Personification', 'Irony', 'Simile'],
        correctIndex: 0,
        explanation: { en: 'Repetition of initial "P" sound is Alliteration.', hi: 'प्रारंभिक "P" ध्वनि की आवृत्ति Alliteration है।' },
      },
      {
        question: { en: 'Which is a Complex sentence?', hi: 'इनमें से कौन-सा Complex वाक्य है?' },
        options: [
          'He ran fast and won.',
          'When the bell rang, we left.',
          'Open the door.',
          'She likes tea and coffee.',
        ],
        correctIndex: 1,
        explanation: { en: '"When the bell rang" is a dependent clause → Complex.', hi: '"When the bell rang" आश्रित उपवाक्य है → Complex।' },
      },
      {
        question: { en: 'Choose the correct Formal Letter closing:', hi: 'औपचारिक पत्र (Formal Letter) का सही समापन चुनें:' },
        options: ['Your buddy,', 'Lots of love,', 'Yours sincerely,', 'See ya,'],
        correctIndex: 2,
        explanation: { en: '"Yours sincerely" / "Yours faithfully" is standard formal closing.', hi: 'औपचारिक पत्र में "Yours sincerely" का प्रयोग होता है।' },
      },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },
];
