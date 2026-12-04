import type { EnglishGameQuestionPayload } from '../../shared/contracts';

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Shuffles options for every question in a batch so the correct answer
 * is evenly distributed across A/B/C/D and never lands on the same slot consecutively.
 */
export function distributeEnglishQuestionOptions(
  questions: EnglishGameQuestionPayload[]
): EnglishGameQuestionPayload[] {
  let slotBag: number[] = [];
  let prevSlot = -1;

  return questions.map((q) => {
    const rawOptions = Array.isArray(q.options) ? q.options : [];
    if (rawOptions.length <= 1 || !rawOptions.includes(q.correctAnswer)) {
      return { ...q, options: shuffleArray(rawOptions) };
    }

    const optionCount = rawOptions.length;
    if (slotBag.length === 0) {
      slotBag = shuffleArray(Array.from({ length: optionCount }, (_, i) => i));
    }

    let pickIdx = slotBag.findIndex((s) => s !== prevSlot);
    if (pickIdx === -1) {
      slotBag = shuffleArray(Array.from({ length: optionCount }, (_, i) => i));
      pickIdx = slotBag.findIndex((s) => s !== prevSlot);
      if (pickIdx === -1) pickIdx = 0;
    }
    const [targetSlot] = slotBag.splice(pickIdx, 1);
    prevSlot = targetSlot;

    const distractors = shuffleArray(rawOptions.filter((o) => o !== q.correctAnswer));
    const arranged = [...distractors];
    arranged.splice(targetSlot, 0, q.correctAnswer);

    return {
      ...q,
      options: arranged,
    };
  });
}
