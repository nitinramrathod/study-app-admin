import type {
  EnglishGameLevel,
  EnglishGameQuestionPayload,
  EnglishGameType,
  StandardNumber,
} from '../../shared/contracts';
import { BUNDLED_VOCABULARY } from '../data/bundledVocabulary';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

let engCounter = 0;
function nextEngId(): string {
  engCounter += 1;
  return `eng_q_${Date.now()}_${engCounter}`;
}

interface MissingWordBankItem {
  minStd: number;
  maxStd: number;
  minLvl: number;
  sentence: string;
  options: string[];
  answer: string;
  hintEn: string;
  hintHi: string;
  expEn: string;
  expHi: string;
}

const MISSING_WORD_BANK: MissingWordBankItem[] = [
  // Std 1-2
  {
    minStd: 1, maxStd: 3, minLvl: 1,
    sentence: 'I ate ___ apple in the morning.',
    options: ['a', 'an', 'is', 'on'],
    answer: 'an',
    hintEn: 'Word starts with vowel "a".',
    hintHi: 'शब्द स्वर "a" से शुरू होता है।',
    expEn: 'Use "an" before vowel sounds like apple.',
    expHi: 'स्वर ध्वनि (apple) से पहले "an" लगता है।',
  },
  {
    minStd: 1, maxStd: 3, minLvl: 1,
    sentence: 'A ___ barks loudly.',
    options: ['dog', 'chair', 'apple', 'run'],
    answer: 'dog',
    hintEn: 'Think of an animal that barks.',
    hintHi: 'भौंकने वाले जानवर का नाम चुनें।',
    expEn: '"dog" is the naming word (noun) that barks.',
    expHi: '"dog" (कुत्ता) भौंकता है।',
  },
  {
    minStd: 1, maxStd: 4, minLvl: 2,
    sentence: 'Two ___ are playing in the park.',
    options: ['child', 'boys', 'girl', 'boy'],
    answer: 'boys',
    hintEn: '"Two" means plural (more than one).',
    hintHi: '"Two" का अर्थ बहुवचन है।',
    expEn: 'Plural noun "boys" matches "are".',
    expHi: '"Two" और "are" के साथ बहुवचन "boys" आएगा।',
  },
  // Std 3-4
  {
    minStd: 3, maxStd: 6, minLvl: 1,
    sentence: 'Riya is kind. ___ helps everyone.',
    options: ['He', 'She', 'It', 'They'],
    answer: 'She',
    hintEn: 'Pronoun for a girl.',
    hintHi: 'लड़की के लिए सर्वनाम।',
    expEn: 'Use "She" to replace a female noun.',
    expHi: 'स्त्रीलिंग संज्ञा के लिए "She" आता है।',
  },
  {
    minStd: 3, maxStd: 6, minLvl: 2,
    sentence: 'The train arrives ___ 7:30 AM.',
    options: ['in', 'on', 'at', 'under'],
    answer: 'at',
    hintEn: 'Exact clock time takes a specific preposition.',
    hintHi: 'घड़ी के सटीक समय के लिए सही Preposition।',
    expEn: 'Use "at" for exact clock times.',
    expHi: 'सटीक समय के लिए "at" लगता है।',
  },
  {
    minStd: 3, maxStd: 6, minLvl: 3,
    sentence: 'We ___ to the zoo yesterday.',
    options: ['go', 'went', 'will go', 'goes'],
    answer: 'went',
    hintEn: '"yesterday" means Simple Past.',
    hintHi: '"yesterday" का अर्थ बीता हुआ कल है।',
    expEn: '"went" is the past tense of "go".',
    expHi: '"go" का भूतकाल "went" होता है।',
  },
  // Std 5-6
  {
    minStd: 5, maxStd: 8, minLvl: 1,
    sentence: 'Gold is ___ than silver.',
    options: ['costly', 'costlier', 'costliest', 'most costly'],
    answer: 'costlier',
    hintEn: 'Comparative degree before "than".',
    hintHi: '"than" से पहले Comparative रूप।',
    expEn: 'Use comparative "costlier" when comparing two things.',
    expHi: 'दो चीजों की तुलना में Comparative "costlier" लगता है।',
  },
  {
    minStd: 5, maxStd: 8, minLvl: 2,
    sentence: 'She stayed inside ___ it was raining.',
    options: ['but', 'because', 'or', 'unless'],
    answer: 'because',
    hintEn: 'Shows the reason why.',
    hintHi: 'कारण बताने वाला शब्द।',
    expEn: '"because" connects an action with its reason.',
    expHi: 'कारण बताने के लिए "because" का प्रयोग होता है।',
  },
  {
    minStd: 5, maxStd: 8, minLvl: 3,
    sentence: 'He has ___ his science project.',
    options: ['finish', 'finished', 'finishing', 'finishes'],
    answer: 'finished',
    hintEn: 'Present Perfect uses has + V3.',
    hintHi: 'Present Perfect में has + V3 आता है।',
    expEn: 'After "has", use past participle V3 "finished".',
    expHi: '"has" के बाद V3 "finished" का प्रयोग होता है।',
  },
  // Std 7-8
  {
    minStd: 7, maxStd: 10, minLvl: 1,
    sentence: 'A sweet song was ___ by Meera.',
    options: ['sing', 'sang', 'sung', 'singing'],
    answer: 'sung',
    hintEn: 'Passive Voice always uses V3.',
    hintHi: 'Passive Voice में हमेशा V3 आता है।',
    expEn: '"was + sung (V3)" forms the Passive Voice.',
    expHi: '"was + sung (V3)" Passive Voice बनाता है।',
  },
  {
    minStd: 7, maxStd: 10, minLvl: 2,
    sentence: 'Students ___ wear their school ID card.',
    options: ['must', 'might', 'could', 'would'],
    answer: 'must',
    hintEn: 'Modal for strict rule/duty.',
    hintHi: 'अनिवार्य नियम के लिए Modal।',
    expEn: '"must" expresses mandatory obligation.',
    expHi: '"must" अनिवार्य कर्तव्य बताता है।',
  },
  {
    minStd: 7, maxStd: 10, minLvl: 3,
    sentence: 'He said that he ___ busy then.',
    options: ['is', 'was', 'will be', 'are'],
    answer: 'was',
    hintEn: 'Indirect speech shifts present to past.',
    hintHi: 'Indirect speech में काल भूतकाल में बदलता है।',
    expEn: 'After "said that", "is" shifts to "was".',
    expHi: '"said that" के बाद "is" बदलकर "was" हो जाता है।',
  },
  // Std 9-10
  {
    minStd: 9, maxStd: 10, minLvl: 1,
    sentence: 'Neither the coach nor the players ___ late.',
    options: ['is', 'was', 'were', 'has'],
    answer: 'were',
    hintEn: 'Verb agrees with the nearest subject ("players").',
    hintHi: 'क्रिया पास वाले कर्ता ("players") के अनुसार लगेगी।',
    expEn: '"players" is plural, so use "were".',
    expHi: '"players" बहुवचन है, इसलिए "were" आएगा।',
  },
  {
    minStd: 9, maxStd: 10, minLvl: 3,
    sentence: 'If I ___ a bird, I would fly high.',
    options: ['am', 'was', 'were', 'will be'],
    answer: 'were',
    hintEn: 'Type 2 unreal conditional.',
    hintHi: 'काल्पनिक शर्त (Type 2 Conditional)।',
    expEn: 'Unreal conditionals use "were" for all subjects.',
    expHi: 'काल्पनिक वाक्यों में सभी कर्ताओं के साथ "were" आता है।',
  },
];

function scrambleWord(word: string): string {
  const letters = word.toUpperCase().split('');
  if (letters.length <= 2) return letters.reverse().join(' ');
  const shuffled = shuffle(letters);
  if (shuffled.join('') === word.toUpperCase()) {
    shuffled.reverse();
  }
  return shuffled.join(' ');
}

function maskWord(word: string, level: EnglishGameLevel): string {
  const chars = word.toUpperCase().split('');
  const hideEvery = level <= 2 ? 3 : 2;
  return chars
    .map((ch, i) => (i > 0 && i % hideEvery === 1 ? '_' : ch))
    .join(' ');
}

function buildMissingWordQuestion(
  standard: StandardNumber,
  level: EnglishGameLevel
): EnglishGameQuestionPayload {
  const candidates = MISSING_WORD_BANK.filter(
    (item) => standard >= item.minStd && standard <= item.maxStd
  );
  const pool = candidates.length > 0 ? candidates : MISSING_WORD_BANK;
  const chosen = pick(pool);

  return {
    id: nextEngId(),
    standard,
    level,
    gameType: 'MISSING_WORD',
    prompt: {
      en: 'Find the Missing Word:',
      hi: 'सही शब्द चुनकर वाक्य पूरा करें:',
    },
    questionText: chosen.sentence,
    hint: { en: chosen.hintEn, hi: chosen.hintHi },
    options: shuffle(chosen.options),
    correctAnswer: chosen.answer,
    explanation: { en: chosen.expEn, hi: chosen.expHi },
  };
}

function buildSpellingQuestion(
  standard: StandardNumber,
  level: EnglishGameLevel
): EnglishGameQuestionPayload {
  const nearWords = BUNDLED_VOCABULARY.filter(
    (w) => Math.abs(w.standard - standard) <= 2
  );
  const pool = nearWords.length >= 4 ? nearWords : BUNDLED_VOCABULARY;
  const target = pick(pool);
  const correctWord = target.word;

  // Build 3 plausible spelling distractors
  const chars = correctWord.split('');
  const swapIdx = Math.max(1, Math.min(chars.length - 2, 1));
  const swapped = [...chars];
  [swapped[swapIdx], swapped[swapIdx + 1]] = [swapped[swapIdx + 1], swapped[swapIdx]];

  const vowelSwap = correctWord.replace(/[aeiou]/i, (v) =>
    v.toLowerCase() === 'a' ? 'e' : v.toLowerCase() === 'e' ? 'i' : 'a'
  );
  const doubleDrop =
    correctWord.length > 4
      ? correctWord.slice(0, 2) + correctWord.slice(3)
      : correctWord + 'e';

  const distractorSet = new Set<string>([
    swapped.join(''),
    vowelSwap,
    doubleDrop,
    correctWord + 's',
  ]);
  distractorSet.delete(correctWord);
  const options = shuffle([correctWord, ...Array.from(distractorSet).slice(0, 3)]);

  const isUnscramble = level >= 3;
  const displayPuzzle = isUnscramble
    ? `Unscramble: ${scrambleWord(correctWord)}`
    : `Complete: ${maskWord(correctWord, level)}`;

  return {
    id: nextEngId(),
    standard,
    level,
    gameType: 'SPELLING_MASTER',
    prompt: {
      en: isUnscramble ? 'Unscramble & pick the right spelling:' : 'Listen & pick the correct spelling:',
      hi: isUnscramble ? 'अक्षर सही क्रम में लगाकर सही वर्तनी चुनें:' : 'सुनें और सही वर्तनी (Spelling) चुनें:',
    },
    questionText: displayPuzzle,
    hint: {
      en: `Meaning: ${target.hindiMeaning} (${target.partOfSpeech})`,
      hi: `अर्थ: ${target.hindiMeaning} (${target.partOfSpeech})`,
    },
    options,
    correctAnswer: correctWord,
    explanation: {
      en: `Correct spelling is "${correctWord}" (${target.pronunciation}).`,
      hi: `सही वर्तनी "${correctWord}" है (${target.hindiMeaning})।`,
    },
  };
}

function buildMeaningMatchQuestion(
  standard: StandardNumber,
  level: EnglishGameLevel
): EnglishGameQuestionPayload {
  const nearWords = BUNDLED_VOCABULARY.filter(
    (w) => Math.abs(w.standard - standard) <= 3
  );
  const pool = nearWords.length >= 4 ? nearWords : BUNDLED_VOCABULARY;
  const target = pick(pool);
  const others = shuffle(pool.filter((w) => w.slug !== target.slug)).slice(0, 3);

  // Reverse Hindi -> English at Level 3 or 50% of Level 2
  const reverseMode = level === 3 || (level === 2 && Math.random() < 0.5);

  if (reverseMode) {
    const options = shuffle([target.word, ...others.map((o) => o.word)]);
    return {
      id: nextEngId(),
      standard,
      level,
      gameType: 'MEANING_MATCH',
      prompt: {
        en: 'Match Hindi meaning to the English word:',
        hi: 'हिंदी अर्थ के लिए सही अंग्रेजी शब्द चुनें:',
      },
      questionText: target.hindiMeaning,
      hint: {
        en: `Part of speech: ${target.partOfSpeech}`,
        hi: `शब्द भेद: ${target.partOfSpeech}`,
      },
      options,
      correctAnswer: target.word,
      explanation: {
        en: `"${target.word}" means "${target.hindiMeaning}".`,
        hi: `"${target.word}" का अर्थ "${target.hindiMeaning}" होता है।`,
      },
    };
  }

  const options = shuffle([target.hindiMeaning, ...others.map((o) => o.hindiMeaning)]);
  return {
    id: nextEngId(),
    standard,
    level,
    gameType: 'MEANING_MATCH',
    prompt: {
      en: 'Match English word to its Hindi meaning:',
      hi: 'अंग्रेजी शब्द का सही हिंदी अर्थ चुनें:',
    },
    questionText: `${target.word} (${target.partOfSpeech})`,
    hint: {
      en: `Pronunciation: ${target.pronunciation}`,
      hi: `उच्चारण: ${target.pronunciation}`,
    },
    options,
    correctAnswer: target.hindiMeaning,
    explanation: {
      en: `${target.word} = ${target.hindiMeaning}`,
      hi: `${target.word} = ${target.hindiMeaning}`,
    },
  };
}

interface ImageGuessBankItem {
  name: string;
  hindiName: string;
  emoji: string;
  descEn: string;
  descHi: string;
  distractors: [string, string, string];
}

const IMAGE_GUESS_BANK: ImageGuessBankItem[] = [
  { name: 'Apple', hindiName: 'सेब', emoji: '🍎', descEn: 'A sweet red fruit that grows on trees.', descHi: 'एक मीठा लाल फल जो पेड़ पर उगता है।', distractors: ['Banana', 'Mango', 'Orange'] },
  { name: 'Banana', hindiName: 'केला', emoji: '🍌', descEn: 'A long yellow fruit with a soft peel.', descHi: 'एक लंबा पीला फल जिसका छिलका नरम होता है।', distractors: ['Apple', 'Grapes', 'Carrot'] },
  { name: 'Mango', hindiName: 'आम', emoji: '🥭', descEn: 'The juicy yellow king of fruits in summer.', descHi: 'गर्मियों का रसीला पीला फलों का राजा।', distractors: ['Orange', 'Pear', 'Apple'] },
  { name: 'Orange', hindiName: 'संतरा', emoji: '🍊', descEn: 'A round citrus fruit rich in Vitamin C.', descHi: 'विटामिन सी से भरपूर एक गोल खट्टा-मीठा फल।', distractors: ['Lemon', 'Apple', 'Peach'] },
  { name: 'Lion', hindiName: 'शेर', emoji: '🦁', descEn: 'A strong wild animal called the king of the jungle.', descHi: 'जंगल का राजा कहलाने वाला एक ताकतवर जंगली जानवर।', distractors: ['Tiger', 'Elephant', 'Monkey'] },
  { name: 'Elephant', hindiName: 'हाथी', emoji: '🐘', descEn: 'The largest land animal with a long trunk.', descHi: 'लंबी सूंड वाला जमीन का सबसे बड़ा जानवर।', distractors: ['Giraffe', 'Lion', 'Horse'] },
  { name: 'Dog', hindiName: 'कुत्ता', emoji: '🐶', descEn: 'A friendly pet animal that barks and guards homes.', descHi: 'एक वफादार पालतू जानवर जो भौंकता है और घर की रखवाली करता है।', distractors: ['Cat', 'Rabbit', 'Cow'] },
  { name: 'Cat', hindiName: 'बिल्ली', emoji: '🐱', descEn: 'A small furry pet that says meow and loves milk.', descHi: 'एक प्यारा पालतू जानवर जो म्याऊं बोलता है और दूध पीता है।', distractors: ['Dog', 'Mouse', 'Fox'] },
  { name: 'Sun', hindiName: 'सूरज', emoji: '☀️', descEn: 'The bright star that gives us light and warmth in the day.', descHi: 'दिन में हमें रोशनी और गर्मी देने वाला चमकीला तारा।', distractors: ['Moon', 'Star', 'Cloud'] },
  { name: 'Moon', hindiName: 'चाँद', emoji: '🌙', descEn: 'Shines softly in the night sky.', descHi: 'रात के आसमान में चमकने वाला शीतल उपग्रह।', distractors: ['Sun', 'Cloud', 'Rainbow'] },
  { name: 'Tree', hindiName: 'पेड़', emoji: '🌳', descEn: 'A tall plant with a trunk, branches, and green leaves.', descHi: 'तने, डालियों और हरी पत्तियों वाला बड़ा पौधा।', distractors: ['Flower', 'Grass', 'Mountain'] },
  { name: 'Flower', hindiName: 'फूल', emoji: '🌸', descEn: 'The colorful and sweet-smelling part of a plant.', descHi: 'पौधे का रंग-बिरंगा और खुशबूदार हिस्सा।', distractors: ['Tree', 'Leaf', 'Seed'] },
  { name: 'Book', hindiName: 'किताब', emoji: '📖', descEn: 'Has printed pages that we read to learn stories and facts.', descHi: 'जिसके पन्नों को पढ़कर हम कहानियाँ और ज्ञान सीखते हैं।', distractors: ['Pencil', 'Bag', 'Notebook'] },
  { name: 'Clock', hindiName: 'घड़ी', emoji: '⏰', descEn: 'Tells us the hours and minutes of the day.', descHi: 'हमें दिन के घंटे और मिनट का सही समय बताती है।', distractors: ['Calendar', 'Bell', 'Lamp'] },
  { name: 'Train', hindiName: 'रेलगाड़ी', emoji: '🚂', descEn: 'A long vehicle that runs on railway tracks.', descHi: 'पटरियों पर चलने वाला एक लंबा वाहन।', distractors: ['Bus', 'Airplane', 'Bicycle'] },
  { name: 'Airplane', hindiName: 'हवाई जहाज', emoji: '✈️', descEn: 'Flies high in the sky with wings.', descHi: 'पंखों के सहारे आसमान में ऊँचा उड़ता है।', distractors: ['Train', 'Boat', 'Car'] },
  { name: 'House', hindiName: 'घर', emoji: '🏠', descEn: 'A safe place where a family lives together.', descHi: 'एक सुरक्षित जगह जहाँ परिवार साथ रहता है।', distractors: ['School', 'Shop', 'Bridge'] },
  { name: 'Umbrella', hindiName: 'छाता', emoji: '☂️', descEn: 'Protects us from rain and strong sunlight.', descHi: 'हमें बारिश और तेज धूप से बचाता है।', distractors: ['Raincoat', 'Hat', 'Shoes'] },
  { name: 'Fish', hindiName: 'मछली', emoji: '🐟', descEn: 'Swims in water and breathes through gills.', descHi: 'पानी में तैरती है और गलफड़ों से सांस लेती है।', distractors: ['Frog', 'Duck', 'Turtle'] },
  { name: 'Butterfly', hindiName: 'तितली', emoji: '🦋', descEn: 'A small insect with bright colorful wings.', descHi: 'रंग-बिरंगे पंखों वाला एक सुंदर छोटा कीड़ा।', distractors: ['Bee', 'Bird', 'Ant'] },
];

function buildImageGuessQuestion(
  standard: StandardNumber,
  level: EnglishGameLevel,
  item?: ImageGuessBankItem
): EnglishGameQuestionPayload {
  const target = item ?? pick(IMAGE_GUESS_BANK);
  const options = shuffle([target.name, ...target.distractors]);

  return {
    id: nextEngId(),
    standard,
    level,
    gameType: 'IMAGE_GUESS',
    prompt: {
      en: 'Look at the picture & description. Guess the name!',
      hi: 'चित्र और विवरण देखें। सही नाम चुनें!',
    },
    questionText: target.descEn,
    imageEmoji: target.emoji,
    description: {
      en: target.descEn,
      hi: target.descHi,
    },
    hint: {
      en: `Hindi name: ${target.hindiName}`,
      hi: `यह चित्र "${target.hindiName}" का है`,
    },
    options,
    correctAnswer: target.name,
    explanation: {
      en: `${target.emoji} ${target.name} (${target.hindiName}) — ${target.descEn}`,
      hi: `${target.emoji} ${target.name} (${target.hindiName}) — ${target.descHi}`,
    },
  };
}

export function generateEnglishQuestion(
  standard: StandardNumber,
  level: EnglishGameLevel,
  gameType: EnglishGameType
): EnglishGameQuestionPayload {
  switch (gameType) {
    case 'MISSING_WORD':
      return buildMissingWordQuestion(standard, level);
    case 'SPELLING_MASTER':
      return buildSpellingQuestion(standard, level);
    case 'MEANING_MATCH':
      return buildMeaningMatchQuestion(standard, level);
    case 'IMAGE_GUESS':
      return buildImageGuessQuestion(standard, level);
  }
}

export function generateEnglishQuestionBatch(
  standard: StandardNumber,
  level: EnglishGameLevel,
  gameType: EnglishGameType,
  count = 10
): EnglishGameQuestionPayload[] {
  if (gameType === 'IMAGE_GUESS') {
    const items = shuffle(IMAGE_GUESS_BANK).slice(0, count);
    return items.map((item) => buildImageGuessQuestion(standard, level, item));
  }

  const batch: EnglishGameQuestionPayload[] = [];
  const seen = new Set<string>();
  const maxAttempts = count * 25;
  let attempts = 0;

  while (batch.length < count && attempts < maxAttempts) {
    attempts += 1;
    const q = generateEnglishQuestion(standard, level, gameType);
    const sig = `${q.questionText}::${q.correctAnswer}`;
    if (!seen.has(sig)) {
      seen.add(sig);
      batch.push(q);
    }
  }

  while (batch.length < count) {
    batch.push(generateEnglishQuestion(standard, level, gameType));
  }

  return batch;
}
