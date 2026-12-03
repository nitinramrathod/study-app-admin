import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MISSING_WORD_QUESTIONS } from './data/englishGamesMissingWord.mjs';
import { SPELLING_MASTER_QUESTIONS } from './data/englishGamesSpelling.mjs';
import { MEANING_MATCH_QUESTIONS } from './data/englishGamesMeaningMatch.mjs';
import { IMAGE_GUESS_QUESTIONS } from './data/englishGamesImageGuess.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const adminWebRoot = path.resolve(__dirname, '..');

function loadEnvFiles() {
  for (const name of ['.env', '.env.local']) {
    const filePath = path.join(adminWebRoot, name);
    if (!fs.existsSync(filePath)) continue;
    for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (match && !process.env[match[1]]) {
        process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
      }
    }
  }
}

const ALL_GAME_ITEMS = [
  ...MISSING_WORD_QUESTIONS,
  ...SPELLING_MASTER_QUESTIONS,
  ...MEANING_MATCH_QUESTIONS,
  ...IMAGE_GUESS_QUESTIONS,
];

function validateDataset(items) {
  const expectedTypes = ['MISSING_WORD', 'SPELLING_MASTER', 'MEANING_MATCH', 'IMAGE_GUESS'];
  const countByType = Object.fromEntries(expectedTypes.map((t) => [t, 0]));
  const seenIds = new Set();
  const seenQuestions = new Set();

  for (const item of items) {
    if (!item.id || seenIds.has(item.id)) {
      throw new Error(`Duplicate or missing id: ${item.id}`);
    }
    seenIds.add(item.id);

    if (!expectedTypes.includes(item.gameType)) {
      throw new Error(`Invalid gameType on ${item.id}: ${item.gameType}`);
    }
    countByType[item.gameType] += 1;

    if (!Number.isInteger(item.standard) || item.standard < 1 || item.standard > 10) {
      throw new Error(`Invalid standard on ${item.id}: ${item.standard}`);
    }
    if (!Number.isInteger(item.level) || item.level < 1 || item.level > 3) {
      throw new Error(`Invalid level on ${item.id}: ${item.level}`);
    }

    if (!item.prompt?.en?.trim() || !item.prompt?.hi?.trim()) {
      throw new Error(`Missing bilingual prompt on ${item.id}`);
    }
    if (!item.questionText?.trim()) {
      throw new Error(`Missing questionText on ${item.id}`);
    }
    const qSig = `${item.gameType}::${item.questionText.trim().toLowerCase()}`;
    if (seenQuestions.has(qSig)) {
      throw new Error(`Duplicate questionText on ${item.id}: ${item.questionText}`);
    }
    seenQuestions.add(qSig);

    if (!Array.isArray(item.options) || item.options.length !== 4) {
      throw new Error(`Expected 4 options on ${item.id}`);
    }
    if (new Set(item.options).size !== 4) {
      throw new Error(`Duplicate option values on ${item.id}: ${item.options.join(', ')}`);
    }
    if (!item.options.includes(item.correctAnswer)) {
      throw new Error(`correctAnswer "${item.correctAnswer}" not in options on ${item.id}`);
    }

    if (!item.hint?.en?.trim() || !item.hint?.hi?.trim()) {
      throw new Error(`Missing bilingual hint on ${item.id}`);
    }
    if (!item.explanation?.en?.trim() || !item.explanation?.hi?.trim()) {
      throw new Error(`Missing bilingual explanation on ${item.id}`);
    }

    if (item.gameType === 'IMAGE_GUESS') {
      if (!item.imageEmoji?.trim()) {
        throw new Error(`Missing imageEmoji on ${item.id}`);
      }
      if (!item.description?.en?.trim() || !item.description?.hi?.trim()) {
        throw new Error(`Missing bilingual description on ${item.id}`);
      }
    }
  }

  for (const gameType of expectedTypes) {
    if (countByType[gameType] !== 50) {
      throw new Error(`Expected 50 items for ${gameType}, found ${countByType[gameType]}`);
    }
  }

  return countByType;
}

async function run() {
  const validateOnly = process.argv.includes('--validate') || process.argv.includes('--dry-run');
  const counts = validateDataset(ALL_GAME_ITEMS);
  console.log('Validated English game items:', counts, 'Total:', ALL_GAME_ITEMS.length);

  if (validateOnly) return;

  loadEnvFiles();
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error(
      'MONGODB_URI is not set. Add MONGODB_URI to admin-web/.env or pass it in the environment.'
    );
  }

  const { default: mongoose } = await import('mongoose');
  await mongoose.connect(mongoUri);
  try {
    const db = mongoose.connection.db;
    const gameCol = db.collection('english_games');
    const now = new Date();

    const ops = ALL_GAME_ITEMS.map((item) => ({
      updateOne: {
        filter: { id: item.id },
        update: {
          $set: {
            ...item,
            isPublished: true,
            version: 1,
            updatedAt: now,
          },
          $setOnInsert: { createdAt: now },
        },
        upsert: true,
      },
    }));

    const result = await gameCol.bulkWrite(ops, { ordered: false });
    const dbBreakdown = await gameCol
      .aggregate([
        { $group: { _id: '$gameType', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ])
      .toArray();
    const totalInDb = await gameCol.countDocuments();

    console.log('MongoDB upsert complete:', {
      matched: result.matchedCount,
      modified: result.modifiedCount,
      upserted: result.upsertedCount,
      totalInDb,
      dbBreakdown,
    });
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
