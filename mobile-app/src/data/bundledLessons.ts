import type { StudyLessonPayload } from '../../shared/contracts';

export const BUNDLED_LESSONS: StudyLessonPayload[] = [
  // ==================== STANDARD 1 ====================
  {
    slug: 'std-1-ch-1-single-digit-addition',
    standard: 1,
    chapterNumber: 1,
    title: { en: 'Single-Digit Addition & Subtraction', hi: 'एक अंक का जोड़ और घटाव' },
    summary: {
      en: 'Learn how to combine and take away numbers up to 20 using counting.',
      hi: 'गिनती की मदद से 20 तक की संख्याओं को जोड़ना और घटाना सीखें।',
    },
    sections: [
      {
        heading: { en: 'Putting Numbers Together (+)', hi: 'संख्याओं को मिलाना (+)' },
        contentMarkdown: {
          en: 'Addition means counting forward. Start from the bigger number and count up!',
          hi: 'जोड़ का अर्थ आगे गिनना है। बड़ी संख्या से शुरू करें और आगे गिनें!',
        },
        formulaBox: 'a + b = Total (e.g., 5 + 3 = 8)',
      },
      {
        heading: { en: 'Taking Away (-)', hi: 'कम करना (-)' },
        contentMarkdown: {
          en: 'Subtraction means counting backward to find how many are left.',
          hi: 'घटाव का अर्थ पीछे गिनना है ताकि पता चले कि कितना बचा है।',
        },
        formulaBox: 'a - b = Leftover (e.g., 9 - 4 = 5)',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Riya has 6 apples and gets 4 more. How many total?', hi: 'रिया के पास 6 सेब हैं और 4 और मिले। कुल कितने हुए?' },
        steps: {
          en: ['Start at 6', 'Count 4 steps forward: 7, 8, 9, 10'],
          hi: ['6 से शुरू करें', '4 कदम आगे गिनें: 7, 8, 9, 10'],
        },
        finalAnswer: '10',
      },
    ],
    quickCheck: [
      { question: { en: 'What is 7 + 5?', hi: '7 + 5 कितना होता है?' }, options: ['11', '12', '13', '10'], correctIndex: 1 },
      { question: { en: 'What is 14 - 4?', hi: '14 - 4 कितना होता है?' }, options: ['10', '9', '11', '18'], correctIndex: 0 },
      { question: { en: 'What is 8 + 0?', hi: '8 + 0 कितना होता है?' }, options: ['0', '80', '8', '9'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },
  {
    slug: 'std-1-ch-2-skip-counting',
    standard: 1,
    chapterNumber: 2,
    title: { en: 'Skip Counting by 2s and 5s', hi: '2 और 5 के अंतर से गिनती' },
    summary: {
      en: 'Jump forward in equal steps of 2 or 5 to count faster.',
      hi: 'तेज़ गिनती के लिए 2 या 5 के बराबर कदमों में आगे कूदें।',
    },
    sections: [
      {
        heading: { en: 'Counting by 2s', hi: '2-2 छोड़कर गिनना' },
        contentMarkdown: {
          en: 'Add 2 each time: 2, 4, 6, 8, 10, 12...',
          hi: 'हर बार 2 जोड़ें: 2, 4, 6, 8, 10, 12...',
        },
        formulaBox: 'Next = Current + 2',
      },
      {
        heading: { en: 'Counting by 5s', hi: '5-5 छोड़कर गिनना' },
        contentMarkdown: {
          en: 'Add 5 each time: 5, 10, 15, 20, 25...',
          hi: 'हर बार 5 जोड़ें: 5, 10, 15, 20, 25...',
        },
        formulaBox: 'Next = Current + 5',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Find the next number: 5, 10, 15, ?', hi: 'अगली संख्या खोजें: 5, 10, 15, ?' },
        steps: {
          en: ['Pattern adds 5 each step', '15 + 5 = 20'],
          hi: ['हर कदम में 5 जुड़ता है', '15 + 5 = 20'],
        },
        finalAnswer: '20',
      },
    ],
    quickCheck: [
      { question: { en: '2, 4, 6, ?', hi: '2, 4, 6, ?' }, options: ['7', '8', '9', '10'], correctIndex: 1 },
      { question: { en: '10, 15, 20, ?', hi: '10, 15, 20, ?' }, options: ['22', '24', '25', '30'], correctIndex: 2 },
      { question: { en: '12, 14, ?, 18', hi: '12, 14, ?, 18' }, options: ['15', '16', '17', '20'], correctIndex: 1 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 2 ====================
  {
    slug: 'std-2-ch-1-two-digit-ops',
    standard: 2,
    chapterNumber: 1,
    title: { en: '2-Digit Addition & Subtraction', hi: 'दो अंकों का जोड़ और घटाव' },
    summary: {
      en: 'Add and subtract numbers up to 100 using Tens and Ones places.',
      hi: 'दहाई और इकाई के स्थान से 100 तक की संख्याओं को जोड़ें और घटाएँ।',
    },
    sections: [
      {
        heading: { en: 'Tens and Ones', hi: 'दहाई और इकाई' },
        contentMarkdown: {
          en: 'Always add or subtract the Ones column first, then the Tens column.',
          hi: 'हमेशा पहले इकाई का स्तंभ जोड़ें या घटाएँ, फिर दहाई का।',
        },
        formulaBox: '24 + 35 = (20+30) + (4+5) = 59',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Calculate 43 + 25', hi: '43 + 25 की गणना करें' },
        steps: {
          en: ['Ones: 3 + 5 = 8', 'Tens: 4 + 2 = 6', 'Answer = 68'],
          hi: ['इकाई: 3 + 5 = 8', 'दहाई: 4 + 2 = 6', 'उत्तर = 68'],
        },
        finalAnswer: '68',
      },
    ],
    quickCheck: [
      { question: { en: '32 + 45 = ?', hi: '32 + 45 = ?' }, options: ['77', '67', '78', '87'], correctIndex: 0 },
      { question: { en: '68 - 23 = ?', hi: '68 - 23 = ?' }, options: ['43', '45', '55', '35'], correctIndex: 1 },
      { question: { en: '50 + 29 = ?', hi: '50 + 29 = ?' }, options: ['78', '89', '79', '69'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },
  {
    slug: 'std-2-ch-2-tables-2-to-5',
    standard: 2,
    chapterNumber: 2,
    title: { en: 'Multiplication Tables (2 to 5) & Equal Sharing', hi: '2 से 5 तक के पहाड़े और बराबर बाँटना' },
    summary: {
      en: 'Understand multiplication as repeated addition and division as equal sharing.',
      hi: 'गुणा को बार-बार जोड़ने और भाग को बराबर बाँटने के रूप में समझें।',
    },
    sections: [
      {
        heading: { en: 'Repeated Addition', hi: 'बार-बार जोड़ना' },
        contentMarkdown: {
          en: '4 × 3 means adding 4 three times: 4 + 4 + 4 = 12.',
          hi: '4 × 3 का अर्थ है 4 को तीन बार जोड़ना: 4 + 4 + 4 = 12।',
        },
        formulaBox: 'a × b = a + a + ... (b times)',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Share 15 chocolates equally among 3 friends.', hi: '15 चॉकलेट 3 दोस्तों में बराबर बाँटें।' },
        steps: {
          en: ['15 ÷ 3', 'Recall 3 × 5 = 15', 'Each friend gets 5'],
          hi: ['15 ÷ 3', 'याद करें 3 × 5 = 15', 'हर दोस्त को 5 मिलेंगी'],
        },
        finalAnswer: '5',
      },
    ],
    quickCheck: [
      { question: { en: '4 × 6 = ?', hi: '4 × 6 = ?' }, options: ['20', '24', '28', '10'], correctIndex: 1 },
      { question: { en: '20 ÷ 5 = ?', hi: '20 ÷ 5 = ?' }, options: ['4', '5', '3', '6'], correctIndex: 0 },
      { question: { en: '3 × 7 = ?', hi: '3 × 7 = ?' }, options: ['18', '24', '21', '10'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 3 ====================
  {
    slug: 'std-3-ch-1-carry-borrow',
    standard: 3,
    chapterNumber: 1,
    title: { en: '3-Digit Carry & Borrow', hi: 'तीन अंकों का हासिल और उधार' },
    summary: {
      en: 'Master regrouping (carry over) in addition and borrowing in subtraction.',
      hi: 'जोड़ में हासिल लेना और घटाव में उधार लेना सीखें।',
    },
    sections: [
      {
        heading: { en: 'Carry Over Rule', hi: 'हासिल का नियम' },
        contentMarkdown: {
          en: 'When a column sum is 10 or more, write the ones digit and carry the tens digit to the next column.',
          hi: 'जब किसी स्तंभ का योग 10 या अधिक हो, तो इकाई का अंक लिखें और दहाई को अगले स्तंभ में हासिल भेजें।',
        },
        formulaBox: '10 Ones = 1 Ten | 10 Tens = 1 Hundred',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Find 248 + 135', hi: '248 + 135 ज्ञात करें' },
        steps: {
          en: ['Ones: 8 + 5 = 13 (write 3, carry 1)', 'Tens: 4 + 3 + 1 = 8', 'Hundreds: 2 + 1 = 3', 'Result = 383'],
          hi: ['इकाई: 8 + 5 = 13 (3 लिखें, 1 हासिल)', 'दहाई: 4 + 3 + 1 = 8', 'सैकड़ा: 2 + 1 = 3', 'उत्तर = 383'],
        },
        finalAnswer: '383',
      },
    ],
    quickCheck: [
      { question: { en: '125 + 175 = ?', hi: '125 + 175 = ?' }, options: ['290', '300', '310', '200'], correctIndex: 1 },
      { question: { en: '300 - 140 = ?', hi: '300 - 140 = ?' }, options: ['160', '140', '260', '150'], correctIndex: 0 },
      { question: { en: '15 + ? = 40', hi: '15 + ? = 40' }, options: ['20', '35', '25', '15'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },
  {
    slug: 'std-3-ch-2-tables-and-division',
    standard: 3,
    chapterNumber: 2,
    title: { en: 'Tables up to 10 & Exact Division', hi: '10 तक के पहाड़े और सटीक भाग' },
    summary: {
      en: 'Build speed with tables 2–10 and solve exact division problems.',
      hi: '2 से 10 तक के पहाड़ों की गति बढ़ाएँ और सटीक भाग हल करें।',
    },
    sections: [
      {
        heading: { en: 'Multiplication & Division Family', hi: 'गुणा और भाग का संबंध' },
        contentMarkdown: {
          en: 'Every multiplication fact gives two division facts!',
          hi: 'हर गुणा तथ्य से भाग के दो तथ्य बनते हैं!',
        },
        formulaBox: '7 × 8 = 56  ⇒  56 ÷ 8 = 7 and 56 ÷ 7 = 8',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Find 72 ÷ 9', hi: '72 ÷ 9 ज्ञात करें' },
        steps: {
          en: ['Recall table of 9: 9 × 8 = 72', 'So 72 ÷ 9 = 8'],
          hi: ['9 का पहाड़ा याद करें: 9 × 8 = 72', 'अतः 72 ÷ 9 = 8'],
        },
        finalAnswer: '8',
      },
    ],
    quickCheck: [
      { question: { en: '8 × 7 = ?', hi: '8 × 7 = ?' }, options: ['54', '56', '64', '48'], correctIndex: 1 },
      { question: { en: '63 ÷ 9 = ?', hi: '63 ÷ 9 = ?' }, options: ['7', '8', '6', '9'], correctIndex: 0 },
      { question: { en: '9 × 6 = ?', hi: '9 × 6 = ?' }, options: ['52', '56', '54', '45'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 4 ====================
  {
    slug: 'std-4-ch-1-multi-digit-ops',
    standard: 4,
    chapterNumber: 1,
    title: { en: '4-Digit Operations & 2-Digit × 1-Digit', hi: '4-अंकीय संक्रियाएँ और गुणा' },
    summary: {
      en: 'Work with thousands and multiply 2-digit numbers by 1-digit numbers.',
      hi: 'हज़ार की संख्याओं के साथ काम करें और दो अंकों को एक अंक से गुणा करें।',
    },
    sections: [
      {
        heading: { en: 'Breaking Apart for Multiplication', hi: 'गुणा के लिए संख्या तोड़ना' },
        contentMarkdown: {
          en: 'Split 24 × 6 into (20 × 6) + (4 × 6) = 120 + 24 = 144.',
          hi: '24 × 6 को (20 × 6) + (4 × 6) = 120 + 24 = 144 में तोड़ें।',
        },
        formulaBox: '(a + b) × c = (a × c) + (b × c)',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Multiply 34 × 5', hi: '34 × 5 का गुणा करें' },
        steps: {
          en: ['30 × 5 = 150', '4 × 5 = 20', '150 + 20 = 170'],
          hi: ['30 × 5 = 150', '4 × 5 = 20', '150 + 20 = 170'],
        },
        finalAnswer: '170',
      },
    ],
    quickCheck: [
      { question: { en: '25 × 4 = ?', hi: '25 × 4 = ?' }, options: ['90', '100', '125', '80'], correctIndex: 1 },
      { question: { en: '1200 + 2300 = ?', hi: '1200 + 2300 = ?' }, options: ['3500', '3400', '3600', '2500'], correctIndex: 0 },
      { question: { en: '18 × 3 = ?', hi: '18 × 3 = ?' }, options: ['44', '56', '54', '48'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },
  {
    slug: 'std-4-ch-2-order-of-ops-fractions',
    standard: 4,
    chapterNumber: 2,
    title: { en: 'Order of Operations Intro & Basic Fractions', hi: 'संक्रियाओं का क्रम और भिन्न' },
    summary: {
      en: 'Learn why multiplication comes before addition and understand numerator/denominator.',
      hi: 'जानें कि जोड़ से पहले गुणा क्यों होता है और अंश/हर को समझें।',
    },
    sections: [
      {
        heading: { en: 'Multiply Before Add', hi: 'जोड़ने से पहले गुणा' },
        contentMarkdown: {
          en: 'In 5 + 3 × 2, always multiply 3 × 2 = 6 first, then add 5 to get 11.',
          hi: '5 + 3 × 2 में, हमेशा पहले 3 × 2 = 6 करें, फिर 5 जोड़कर 11 प्राप्त करें।',
        },
        formulaBox: 'a + b × c = a + (b × c)',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Evaluate 4 + 5 × 3', hi: '4 + 5 × 3 का मान निकालें' },
        steps: {
          en: ['Multiply first: 5 × 3 = 15', 'Then add: 4 + 15 = 19'],
          hi: ['पहले गुणा: 5 × 3 = 15', 'फिर जोड़: 4 + 15 = 19'],
        },
        finalAnswer: '19',
      },
    ],
    quickCheck: [
      { question: { en: '2 + 3 × 4 = ?', hi: '2 + 3 × 4 = ?' }, options: ['20', '14', '24', '9'], correctIndex: 1 },
      { question: { en: 'Half of 10 is:', hi: '10 का आधा है:' }, options: ['5', '2', '4', '20'], correctIndex: 0 },
      { question: { en: '10 - 2 × 3 = ?', hi: '10 - 2 × 3 = ?' }, options: ['24', '6', '4', '8'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 5 ====================
  {
    slug: 'std-5-ch-1-factors-lcm-hcf',
    standard: 5,
    chapterNumber: 1,
    title: { en: 'Factors, Multiples, LCM & HCF', hi: 'गुणनखंड, गुणज, ल.स. और म.स.' },
    summary: {
      en: 'Find Least Common Multiple (LCM) and Highest Common Factor (HCF) of numbers.',
      hi: 'संख्याओं का लघुत्तम समापवर्त्य (LCM) और महत्तम समापवर्तक (HCF) निकालें।',
    },
    sections: [
      {
        heading: { en: 'HCF vs LCM', hi: 'HCF बनाम LCM' },
        contentMarkdown: {
          en: 'HCF is the largest number that divides both numbers. LCM is the smallest number divisible by both.',
          hi: 'HCF वह सबसे बड़ी संख्या है जो दोनों को विभाजित करे। LCM वह सबसे छोटी संख्या है जो दोनों से विभाजित हो।',
        },
        formulaBox: 'a × b = HCF(a, b) × LCM(a, b)',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Find HCF and LCM of 6 and 8.', hi: '6 और 8 का HCF और LCM ज्ञात करें।' },
        steps: {
          en: ['Factors of 6: 1,2,3,6; Factors of 8: 1,2,4,8 ⇒ HCF = 2', 'Multiples of 8: 8, 16, 24 ⇒ LCM = 24'],
          hi: ['6 के गुणनखंड: 1,2,3,6; 8 के: 1,2,4,8 ⇒ HCF = 2', '8 के गुणज: 8, 16, 24 ⇒ LCM = 24'],
        },
        finalAnswer: 'HCF = 2, LCM = 24',
      },
    ],
    quickCheck: [
      { question: { en: 'LCM of 4 and 6 is:', hi: '4 और 6 का LCM है:' }, options: ['2', '12', '24', '10'], correctIndex: 1 },
      { question: { en: 'HCF of 12 and 18 is:', hi: '12 और 18 का HCF है:' }, options: ['6', '3', '36', '2'], correctIndex: 0 },
      { question: { en: '? × 8 = 96', hi: '? × 8 = 96' }, options: ['11', '14', '12', '13'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },
  {
    slug: 'std-5-ch-2-decimals-perimeter-area',
    standard: 5,
    chapterNumber: 2,
    title: { en: 'Decimals, Perimeter & Area', hi: 'दशमलव, परिमाप और क्षेत्रफल' },
    summary: {
      en: 'Add/subtract decimals and calculate perimeter & area of rectangles and squares.',
      hi: 'दशमलव जोड़ें/घटाएँ और आयत व वर्ग का परिमाप तथा क्षेत्रफल निकालें।',
    },
    sections: [
      {
        heading: { en: 'Perimeter & Area Formulas', hi: 'परिमाप और क्षेत्रफल के सूत्र' },
        contentMarkdown: {
          en: 'Perimeter is the boundary length; Area is the space inside.',
          hi: 'परिमाप बाहरी सीमा की लंबाई है; क्षेत्रफल अंदर का स्थान है।',
        },
        formulaBox: 'Rect Perimeter = 2(l + b) | Rect Area = l × b',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Find area of a rectangle with l = 8 cm, b = 5 cm.', hi: 'l = 8 सेमी, b = 5 सेमी वाले आयत का क्षेत्रफल ज्ञात करें।' },
        steps: {
          en: ['Area = l × b', '8 × 5 = 40 sq cm'],
          hi: ['क्षेत्रफल = l × b', '8 × 5 = 40 वर्ग सेमी'],
        },
        finalAnswer: '40 sq cm',
      },
    ],
    quickCheck: [
      { question: { en: '2.5 + 3.4 = ?', hi: '2.5 + 3.4 = ?' }, options: ['5.8', '5.9', '6.9', '5.1'], correctIndex: 1 },
      { question: { en: 'Perimeter of square with side 6:', hi: 'भुजा 6 वाले वर्ग का परिमाप:' }, options: ['24', '36', '12', '18'], correctIndex: 0 },
      { question: { en: '5.6 - 2.1 = ?', hi: '5.6 - 2.1 = ?' }, options: ['3.7', '3.4', '3.5', '2.5'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 6 ====================
  {
    slug: 'std-6-ch-1-integers',
    standard: 6,
    chapterNumber: 1,
    title: { en: 'Integers: Positive & Negative Numbers', hi: 'पूर्णांक: धनात्मक और ऋणात्मक संख्याएँ' },
    summary: {
      en: 'Add and subtract positive and negative integers on the number line.',
      hi: 'संख्या रेखा पर धनात्मक और ऋणात्मक पूर्णांकों को जोड़ना और घटाना सीखें।',
    },
    sections: [
      {
        heading: { en: 'Sign Rules', hi: 'चिह्न नियम' },
        contentMarkdown: {
          en: 'Subtracting a negative is the same as adding a positive: a - (-b) = a + b.',
          hi: 'ऋणात्मक संख्या घटाना धनात्मक जोड़ने के बराबर है: a - (-b) = a + b।',
        },
        formulaBox: '(+) + (+) = + | (-) + (-) = - | a - (-b) = a + b',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Calculate -7 + 12', hi: '-7 + 12 की गणना करें' },
        steps: {
          en: ['Different signs: subtract 12 - 7 = 5', 'Keep sign of bigger number (+12) ⇒ +5'],
          hi: ['अलग चिह्न: 12 - 7 = 5 घटाएँ', 'बड़ी संख्या (+12) का चिह्न रखें ⇒ +5'],
        },
        finalAnswer: '5',
      },
    ],
    quickCheck: [
      { question: { en: '-8 + 3 = ?', hi: '-8 + 3 = ?' }, options: ['5', '-5', '-11', '11'], correctIndex: 1 },
      { question: { en: '4 - (-6) = ?', hi: '4 - (-6) = ?' }, options: ['10', '-2', '2', '-10'], correctIndex: 0 },
      { question: { en: '-5 + (-4) = ?', hi: '-5 + (-4) = ?' }, options: ['-1', '9', '-9', '1'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },
  {
    slug: 'std-6-ch-2-algebra-ratio',
    standard: 6,
    chapterNumber: 2,
    title: { en: 'Basic Algebra & Ratio', hi: 'प्रारंभिक बीजगणित और अनुपात' },
    summary: {
      en: 'Solve 1-step algebraic equations and simplify ratios.',
      hi: 'एक-चरणीय बीजगणितीय समीकरण हल करें और अनुपात सरल करें।',
    },
    sections: [
      {
        heading: { en: '1-Step Equations', hi: 'एक-चरणीय समीकरण' },
        contentMarkdown: {
          en: 'Move numbers across the = sign by flipping + to - (and × to ÷).',
          hi: '= चिह्न के पार संख्या ले जाते समय + को - (और × को ÷) में बदलें।',
        },
        formulaBox: 'x + a = b  ⇒  x = b - a',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Solve x + 7 = 15', hi: 'x + 7 = 15 हल करें' },
        steps: {
          en: ['Subtract 7 from both sides', 'x = 15 - 7 = 8'],
          hi: ['दोनों पक्षों से 7 घटाएँ', 'x = 15 - 7 = 8'],
        },
        finalAnswer: '8',
      },
    ],
    quickCheck: [
      { question: { en: 'If x + 9 = 14, x = ?', hi: 'यदि x + 9 = 14, तो x = ?' }, options: ['23', '5', '6', '4'], correctIndex: 1 },
      { question: { en: 'Ratio 10:15 simplified is:', hi: '10:15 का सरल अनुपात:' }, options: ['2:3', '3:2', '5:3', '1:2'], correctIndex: 0 },
      { question: { en: 'If 3x = 21, x = ?', hi: 'यदि 3x = 21, तो x = ?' }, options: ['18', '6', '7', '8'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 7 ====================
  {
    slug: 'std-7-ch-1-linear-equations-bodmas',
    standard: 7,
    chapterNumber: 1,
    title: { en: '2-Step Linear Equations & BODMAS', hi: 'द्वि-चरणीय रैखिक समीकरण और BODMAS' },
    summary: {
      en: 'Solve 2-step linear equations like 2x - 3 = 11 and master BODMAS.',
      hi: '2x - 3 = 11 जैसे समीकरण हल करें और BODMAS में दक्ष बनें।',
    },
    sections: [
      {
        heading: { en: '2-Step Balancing', hi: 'द्वि-चरणीय संतुलन' },
        contentMarkdown: {
          en: 'First isolate the x-term by adding/subtracting, then divide by the coefficient.',
          hi: 'पहले जोड़/घटाव से x वाला पद अलग करें, फिर गुणांक से भाग दें।',
        },
        formulaBox: 'ax + b = c  ⇒  x = (c - b) / a',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Solve 2x - 3 = 11', hi: '2x - 3 = 11 हल करें' },
        steps: {
          en: ['Add 3 to both sides: 2x = 14', 'Divide by 2: x = 7'],
          hi: ['दोनों ओर 3 जोड़ें: 2x = 14', '2 से भाग दें: x = 7'],
        },
        finalAnswer: '7',
      },
    ],
    quickCheck: [
      { question: { en: 'Solve 3x + 2 = 17', hi: '3x + 2 = 17 हल करें' }, options: ['4', '5', '6', '3'], correctIndex: 1 },
      { question: { en: '20 - (4 × 3) = ?', hi: '20 - (4 × 3) = ?' }, options: ['8', '48', '12', '16'], correctIndex: 0 },
      { question: { en: 'Solve 4x - 4 = 12', hi: '4x - 4 = 12 हल करें' }, options: ['2', '3', '4', '5'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },
  {
    slug: 'std-7-ch-2-percentages-exponents',
    standard: 7,
    chapterNumber: 2,
    title: { en: 'Percentages, Profit/Loss & Exponents', hi: 'प्रतिशत, लाभ-हानि और घातांक' },
    summary: {
      en: 'Compute percentages, profit/loss, and laws of exponents.',
      hi: 'प्रतिशत, लाभ-हानि और घातांक के नियमों की गणना करें।',
    },
    sections: [
      {
        heading: { en: 'Laws of Exponents', hi: 'घातांक के नियम' },
        contentMarkdown: {
          en: 'When multiplying same bases, add powers. Any non-zero number to power 0 is 1.',
          hi: 'समान आधार के गुणा में घातें जुड़ती हैं। शून्येतर संख्या की घात 0 का मान 1 होता है।',
        },
        formulaBox: 'aᵐ × aⁿ = aᵐ⁺ⁿ | a⁰ = 1',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Find 25% of 200', hi: '200 का 25% ज्ञात करें' },
        steps: {
          en: ['(25 / 100) × 200', '= 25 × 2 = 50'],
          hi: ['(25 / 100) × 200', '= 25 × 2 = 50'],
        },
        finalAnswer: '50',
      },
    ],
    quickCheck: [
      { question: { en: '20% of 150 = ?', hi: '150 का 20% = ?' }, options: ['20', '30', '25', '15'], correctIndex: 1 },
      { question: { en: '2³ × 2² = ?', hi: '2³ × 2² = ?' }, options: ['32', '16', '64', '10'], correctIndex: 0 },
      { question: { en: '5⁰ = ?', hi: '5⁰ = ?' }, options: ['0', '5', '1', '10'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 8 ====================
  {
    slug: 'std-8-ch-1-squares-cubes-roots',
    standard: 8,
    chapterNumber: 1,
    title: { en: 'Squares, Cubes & Roots', hi: 'वर्ग, घन और उनके मूल' },
    summary: {
      en: 'Master squares, square roots, cubes, and cube roots up to 30.',
      hi: '30 तक के वर्ग, वर्गमूल, घन और घनमूल में महारत हासिल करें।',
    },
    sections: [
      {
        heading: { en: 'Squares & Square Roots', hi: 'वर्ग और वर्गमूल' },
        contentMarkdown: {
          en: 'A square is a number multiplied by itself. Square root is its inverse.',
          hi: 'किसी संख्या का स्वयं से गुणा वर्ग है। वर्गमूल इसकी विपरीत क्रिया है।',
        },
        formulaBox: 'n² = n × n | √(n²) = n | ∛(n³) = n',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Find √225 + ∛27', hi: '√225 + ∛27 ज्ञात करें' },
        steps: {
          en: ['15² = 225 ⇒ √225 = 15', '3³ = 27 ⇒ ∛27 = 3', '15 + 3 = 18'],
          hi: ['15² = 225 ⇒ √225 = 15', '3³ = 27 ⇒ ∛27 = 3', '15 + 3 = 18'],
        },
        finalAnswer: '18',
      },
    ],
    quickCheck: [
      { question: { en: '14² = ?', hi: '14² = ?' }, options: ['169', '196', '144', '225'], correctIndex: 1 },
      { question: { en: '√256 = ?', hi: '√256 = ?' }, options: ['16', '14', '18', '12'], correctIndex: 0 },
      { question: { en: '4³ = ?', hi: '4³ = ?' }, options: ['12', '16', '64', '32'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },
  {
    slug: 'std-8-ch-2-identities-equations',
    standard: 8,
    chapterNumber: 2,
    title: { en: 'Algebraic Identities & Linear Equations', hi: 'बीजगणितीय सर्वसमिकाएँ और समीकरण' },
    summary: {
      en: 'Apply standard algebraic identities and solve equations with variables on both sides.',
      hi: 'मानक सर्वसमिकाओं का प्रयोग करें और दोनों पक्षों में चर वाले समीकरण हल करें।',
    },
    sections: [
      {
        heading: { en: 'Three Core Identities', hi: 'तीन मुख्य सर्वसमिकाएँ' },
        contentMarkdown: {
          en: 'Memorize these three identities for fast mental calculation.',
          hi: 'तेज़ गणना के लिए ये तीन सर्वसमिकाएँ याद रखें।',
        },
        formulaBox: '(a+b)² = a²+2ab+b² | (a-b)² = a²-2ab+b² | a²-b² = (a+b)(a-b)',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Solve 3x + 5 = 2x + 12', hi: '3x + 5 = 2x + 12 हल करें' },
        steps: {
          en: ['Subtract 2x from both sides: x + 5 = 12', 'Subtract 5: x = 7'],
          hi: ['दोनों पक्षों से 2x घटाएँ: x + 5 = 12', '5 घटाएँ: x = 7'],
        },
        finalAnswer: '7',
      },
    ],
    quickCheck: [
      { question: { en: 'If 5x - 3 = 3x + 7, x = ?', hi: 'यदि 5x - 3 = 3x + 7, तो x = ?' }, options: ['2', '5', '4', '10'], correctIndex: 1 },
      { question: { en: '10² - 8² = ?', hi: '10² - 8² = ?' }, options: ['36', '4', '18', '64'], correctIndex: 0 },
      { question: { en: '(a + b)² - 2ab = ?', hi: '(a + b)² - 2ab = ?' }, options: ['2ab', 'a² - b²', 'a² + b²', 'a + b'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 9 ====================
  {
    slug: 'std-9-ch-1-polynomials',
    standard: 9,
    chapterNumber: 1,
    title: { en: 'Polynomials & Remainder Theorem', hi: 'बहुपद और शेषफल प्रमेय' },
    summary: {
      en: 'Evaluate polynomials P(x), find zeroes, and apply the Remainder Theorem.',
      hi: 'बहुपद P(x) का मान निकालें, शून्यक ज्ञात करें और शेषफल प्रमेय लागू करें।',
    },
    sections: [
      {
        heading: { en: 'Evaluating P(x)', hi: 'P(x) का मान निकालना' },
        contentMarkdown: {
          en: 'Replace every x in P(x) with the given number and simplify using BODMAS.',
          hi: 'P(x) में हर x के स्थान पर दी गई संख्या रखें और BODMAS से सरल करें।',
        },
        formulaBox: 'If P(a) = 0, then (x - a) is a factor of P(x)',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Find P(2) for P(x) = x² - 3x + 5', hi: 'P(x) = x² - 3x + 5 के लिए P(2) ज्ञात करें' },
        steps: {
          en: ['P(2) = 2² - 3(2) + 5', '= 4 - 6 + 5 = 3'],
          hi: ['P(2) = 2² - 3(2) + 5', '= 4 - 6 + 5 = 3'],
        },
        finalAnswer: '3',
      },
    ],
    quickCheck: [
      { question: { en: 'For P(x) = 2x + 3, P(4) = ?', hi: 'P(x) = 2x + 3 के लिए P(4) = ?' }, options: ['9', '11', '10', '7'], correctIndex: 1 },
      { question: { en: 'Zero of P(x) = x - 7 is:', hi: 'P(x) = x - 7 का शून्यक है:' }, options: ['7', '-7', '0', '1'], correctIndex: 0 },
      { question: { en: 'Degree of 5x³ + 2x + 1 is:', hi: '5x³ + 2x + 1 की घात है:' }, options: ['1', '2', '3', '5'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },
  {
    slug: 'std-9-ch-2-herons-surface-volume',
    standard: 9,
    chapterNumber: 2,
    title: { en: "Heron's Formula & Surface Area", hi: 'हीरोन का सूत्र और पृष्ठीय क्षेत्रफल' },
    summary: {
      en: "Compute triangle area with Heron's formula and cylinder/cone surface areas.",
      hi: 'हीरोन के सूत्र से त्रिभुज का क्षेत्रफल तथा बेलन/शंकु का पृष्ठीय क्षेत्रफल निकालें।',
    },
    sections: [
      {
        heading: { en: "Heron's Formula", hi: 'हीरोन का सूत्र' },
        contentMarkdown: {
          en: 'First find semi-perimeter s = (a + b + c) / 2, then apply the square root formula.',
          hi: 'पहले अर्ध-परिमाप s = (a + b + c) / 2 निकालें, फिर वर्गमूल सूत्र लगाएँ।',
        },
        formulaBox: 's = (a+b+c)/2 | Area = √(s(s-a)(s-b)(s-c))',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Find semi-perimeter s for sides 3, 4, 5.', hi: 'भुजाओं 3, 4, 5 के लिए अर्ध-परिमाप s ज्ञात करें।' },
        steps: {
          en: ['s = (3 + 4 + 5) / 2 = 12 / 2 = 6'],
          hi: ['s = (3 + 4 + 5) / 2 = 12 / 2 = 6'],
        },
        finalAnswer: '6',
      },
    ],
    quickCheck: [
      { question: { en: 'Area of triangle with sides 3, 4, 5:', hi: 'भुजा 3, 4, 5 वाले त्रिभुज का क्षेत्रफल:' }, options: ['12', '6', '10', '15'], correctIndex: 1 },
      { question: { en: 'Cube total surface area (side a):', hi: 'घन का कुल पृष्ठीय क्षेत्रफल (भुजा a):' }, options: ['6a²', '4a²', 'a³', '12a'], correctIndex: 0 },
      { question: { en: 'Volume of cube with side 3:', hi: 'भुजा 3 वाले घन का आयतन:' }, options: ['9', '18', '27', '54'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },

  // ==================== STANDARD 10 ====================
  {
    slug: 'std-10-ch-1-quadratics-and-ap',
    standard: 10,
    chapterNumber: 1,
    title: { en: 'Quadratic Equations & Arithmetic Progressions', hi: 'द्विघात समीकरण और समान्तर श्रेणियाँ' },
    summary: {
      en: 'Factorize quadratics, use the discriminant, and find the nth term of an AP.',
      hi: 'द्विघात समीकरणों के गुणनखंड करें और समान्तर श्रेणी (AP) का nवाँ पद ज्ञात करें।',
    },
    sections: [
      {
        heading: { en: 'Quadratic Formula & AP', hi: 'द्विघात सूत्र और AP' },
        contentMarkdown: {
          en: 'For x² - (sum)x + (product) = 0, split the middle term into two numbers matching sum and product.',
          hi: 'x² - (योग)x + (गुणनफल) = 0 के लिए मध्य पद को दो भागों में तोड़ें।',
        },
        formulaBox: 'x = (-b ± √(b²-4ac)) / 2a | aₙ = a + (n - 1)d',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Solve x² - 5x + 6 = 0', hi: 'x² - 5x + 6 = 0 हल करें' },
        steps: {
          en: ['Find two numbers with sum 5 and product 6: 2 and 3', '(x - 2)(x - 3) = 0 ⇒ x = 2, 3'],
          hi: ['दो संख्याएँ जिनका योग 5 और गुणनफल 6 हो: 2 और 3', '(x - 2)(x - 3) = 0 ⇒ x = 2, 3'],
        },
        finalAnswer: '2, 3',
      },
    ],
    quickCheck: [
      { question: { en: 'Roots of x² - 7x + 12 = 0:', hi: 'x² - 7x + 12 = 0 के मूल:' }, options: ['2, 6', '3, 4', '1, 12', '-3, -4'], correctIndex: 1 },
      { question: { en: 'AP: a=3, d=4. Find 5th term:', hi: 'AP: a=3, d=4. 5वाँ पद ज्ञात करें:' }, options: ['19', '23', '15', '16'], correctIndex: 0 },
      { question: { en: 'Discriminant D of ax²+bx+c=0:', hi: 'ax²+bx+c=0 का विविक्तकर D:' }, options: ['b²+4ac', 'b-4ac', 'b²-4ac', '4ac-b²'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },
  {
    slug: 'std-10-ch-2-trigonometry-probability',
    standard: 10,
    chapterNumber: 2,
    title: { en: 'Trigonometry Basics & Probability', hi: 'त्रिकोणमिति और प्रायिकता' },
    summary: {
      en: 'Learn standard trigonometric ratios (0°–90°) and basic probability.',
      hi: 'मानक त्रिकोणमितीय अनुपात (0°–90°) और प्रायिकता के मूल सिद्धांत सीखें।',
    },
    sections: [
      {
        heading: { en: 'Key Trigonometric Values', hi: 'मुख्य त्रिकोणमितीय मान' },
        contentMarkdown: {
          en: 'Remember sin²θ + cos²θ = 1, sin 30° = 1/2, cos 60° = 1/2, and tan 45° = 1.',
          hi: 'याद रखें sin²θ + cos²θ = 1, sin 30° = 1/2, cos 60° = 1/2, और tan 45° = 1।',
        },
        formulaBox: 'sin²θ + cos²θ = 1 | P(E) = Favourable / Total',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Evaluate sin 30° + cos 60°', hi: 'sin 30° + cos 60° का मान निकालें' },
        steps: {
          en: ['sin 30° = 1/2 and cos 60° = 1/2', '1/2 + 1/2 = 1'],
          hi: ['sin 30° = 1/2 और cos 60° = 1/2', '1/2 + 1/2 = 1'],
        },
        finalAnswer: '1',
      },
    ],
    quickCheck: [
      { question: { en: 'Value of tan 45°:', hi: 'tan 45° का मान:' }, options: ['0', '1', '1/2', '√3'], correctIndex: 1 },
      { question: { en: 'Value of sin 30°:', hi: 'sin 30° का मान:' }, options: ['1/2', '√3/2', '1', '0'], correctIndex: 0 },
      { question: { en: 'Probability of a sure event:', hi: 'निश्चित घटना की प्रायिकता:' }, options: ['0', '1/2', '1', '100'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },
  // ==================== DEDICATED BODMAS & SQUARE ROOT BUNDLES ====================
  {
    slug: 'std-5-ch-3-bodmas-rule',
    standard: 5,
    chapterNumber: 3,
    title: { en: 'BODMAS Rule: Order of Operations', hi: 'BODMAS नियम: संक्रियाओं का सही क्रम' },
    summary: {
      en: 'Master Brackets, Orders, Division, Multiplication, Addition, and Subtraction in the right order.',
      hi: 'कोष्ठक, घात, भाग, गुणा, जोड़ और घटाव को सही क्रम में हल करना सीखें।',
    },
    sections: [
      {
        heading: { en: 'What Does BODMAS Stand For?', hi: 'BODMAS का पूरा अर्थ क्या है?' },
        contentMarkdown: {
          en: 'B = Brackets ( ), O = Orders (powers/roots), D = Division ÷, M = Multiplication ×, A = Addition +, S = Subtraction −. Always solve left to right for D/M and A/S.',
          hi: 'B = कोष्ठक ( ), O = घात/मूल, D = भाग ÷, M = गुणा ×, A = जोड़ +, S = घटाव −। हमेशा इस क्रम का पालन करें।',
        },
        formulaBox: 'B → O → D / M → A / S',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Evaluate 6 + (12 ÷ 3) × 4', hi: '6 + (12 ÷ 3) × 4 का मान निकालें' },
        steps: {
          en: [
            '1. Bracket first: 12 ÷ 3 = 4',
            '2. Multiply next: 4 × 4 = 16',
            '3. Add last: 6 + 16 = 22',
          ],
          hi: [
            '1. पहले कोष्ठक: 12 ÷ 3 = 4',
            '2. फिर गुणा: 4 × 4 = 16',
            '3. अंत में जोड़: 6 + 16 = 22',
          ],
        },
        finalAnswer: '22',
      },
    ],
    quickCheck: [
      { question: { en: '3 + 4 × 5 = ?', hi: '3 + 4 × 5 = ?' }, options: ['35', '23', '27', '19'], correctIndex: 1 },
      { question: { en: '(3 + 4) × 5 = ?', hi: '(3 + 4) × 5 = ?' }, options: ['35', '23', '12', '30'], correctIndex: 0 },
      { question: { en: '18 ÷ 3 + 2 × 4 = ?', hi: '18 ÷ 3 + 2 × 4 = ?' }, options: ['32', '12', '14', '20'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },
  {
    slug: 'std-6-ch-3-square-roots',
    standard: 6,
    chapterNumber: 3,
    title: { en: 'Square Roots (√) Made Easy', hi: 'वर्गमूल (√) आसान तरीके से' },
    summary: {
      en: 'Understand perfect squares and find square roots quickly using mental math.',
      hi: 'पूर्ण वर्ग संख्याओं को समझें और मानसिक गणित से तेज़ी से वर्गमूल निकालें।',
    },
    sections: [
      {
        heading: { en: 'What Is a Square Root?', hi: 'वर्गमूल क्या है?' },
        contentMarkdown: {
          en: 'The square root √n asks: which positive number multiplied by itself gives n? For example, √49 = 7 because 7 × 7 = 49.',
          hi: 'वर्गमूल √n का अर्थ है: किस धनात्मक संख्या को स्वयं से गुणा करने पर n मिलेगा? जैसे √49 = 7 क्योंकि 7 × 7 = 49।',
        },
        formulaBox: '√1 = 1 | √4 = 2 | √9 = 3 | √16 = 4 | √25 = 5 | √100 = 10',
      },
    ],
    solvedExamples: [
      {
        question: { en: 'Find √81 + √16', hi: '√81 + √16 का मान ज्ञात करें' },
        steps: {
          en: ['9 × 9 = 81 ⇒ √81 = 9', '4 × 4 = 16 ⇒ √16 = 4', '9 + 4 = 13'],
          hi: ['9 × 9 = 81 ⇒ √81 = 9', '4 × 4 = 16 ⇒ √16 = 4', '9 + 4 = 13'],
        },
        finalAnswer: '13',
      },
    ],
    quickCheck: [
      { question: { en: '√64 = ?', hi: '√64 = ?' }, options: ['6', '8', '7', '9'], correctIndex: 1 },
      { question: { en: '√121 = ?', hi: '√121 = ?' }, options: ['11', '12', '10', '13'], correctIndex: 0 },
      { question: { en: '√36 + √9 = ?', hi: '√36 + √9 = ?' }, options: ['45', '8', '9', '12'], correctIndex: 2 },
    ],
    studyPointsReward: 10,
    source: 'BUNDLED',
    isPublished: true,
    version: 1,
  },
];
