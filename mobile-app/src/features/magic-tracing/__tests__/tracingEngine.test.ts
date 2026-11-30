import { describe, expect, it } from 'vitest';
import { ALPHABET_ITEMS, NUMBER_ITEMS, SHAPE_ITEMS } from '../tracingData';
import { evaluateTracing, sampleGuideCheckpoints } from '../tracingEngine';

describe('Magic Tracing Engine', () => {
  it('provides full A-Z, 0-9, and 6 shapes with valid stroke guides', () => {
    expect(ALPHABET_ITEMS).toHaveLength(26);
    expect(NUMBER_ITEMS).toHaveLength(10);
    expect(SHAPE_ITEMS).toHaveLength(6);
    for (const item of [...ALPHABET_ITEMS, ...NUMBER_ITEMS, ...SHAPE_ITEMS]) {
      expect(item.strokes.length).toBeGreaterThanOrEqual(1);
      expect(sampleGuideCheckpoints(item.strokes).length).toBeGreaterThanOrEqual(4);
    }
  });

  it('awards 3 stars when child traces accurately along the guide path', () => {
    const letterA = ALPHABET_ITEMS[0];
    const checkpoints = sampleGuideCheckpoints(letterA.strokes, 10);
    const res = evaluateTracing(letterA.strokes, [
      { points: checkpoints, color: '#38bdf8', size: 14 },
    ]);
    expect(res.completed).toBe(true);
    expect(res.starsEarned).toBe(3);
    expect(res.coveragePct).toBeGreaterThanOrEqual(95);
  });

  it('returns incomplete when child draws far away or barely touches the canvas', () => {
    const circle = SHAPE_ITEMS[0];
    const res = evaluateTracing(circle.strokes, [
      {
        points: [
          { x: 10, y: 10 },
          { x: 12, y: 12 },
          { x: 14, y: 14 },
          { x: 16, y: 16 },
        ],
        color: '#f43f5e',
        size: 14,
      },
    ]);
    expect(res.completed).toBe(false);
    expect(res.starsEarned).toBe(0);
  });

  it('waits until all strokes and full marking are traced before completing', () => {
    const letterA = ALPHABET_ITEMS[0]; // multi-stroke letter
    const firstTwoStrokes = sampleGuideCheckpoints(letterA.strokes.slice(0, 2), 10);
    const partialMulti = evaluateTracing(letterA.strokes, [
      { points: firstTwoStrokes, color: '#38bdf8', size: 14 },
    ]);
    expect(partialMulti.completed).toBe(false);

    const circle = SHAPE_ITEMS[0];
    const circlePts = sampleGuideCheckpoints(circle.strokes, 10);
    const partialCircle = evaluateTracing(circle.strokes, [
      { points: circlePts.slice(0, Math.floor(circlePts.length * 0.65)), color: '#38bdf8', size: 14 },
    ]);
    expect(partialCircle.completed).toBe(false);
  });
});
