import type { Point, TracingStrokeGuide } from './tracingData';

export interface DrawnStroke {
  points: Point[];
  color: string;
  size: number;
  isRainbow?: boolean;
  isGlitter?: boolean;
  isEraser?: boolean;
}

export interface TracingEvaluation {
  completed: boolean;
  coveragePct: number;
  accuracyPct: number;
  starsEarned: 0 | 1 | 2 | 3;
}

function dist(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Subdivide guide strokes into dense checkpoints for accurate finger-tracing detection */
export function sampleGuideCheckpoints(
  strokes: TracingStrokeGuide[],
  stepPx = 16
): Point[] {
  const checkpoints: Point[] = [];
  for (const stroke of strokes) {
    const pts = stroke.points;
    if (pts.length === 0) continue;
    checkpoints.push(pts[0]);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const segLen = dist(prev, curr);
      const steps = Math.max(1, Math.floor(segLen / stepPx));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        checkpoints.push({
          x: prev.x + (curr.x - prev.x) * t,
          y: prev.y + (curr.y - prev.y) * t,
        });
      }
    }
  }
  return checkpoints;
}

/**
 * Evaluates how accurately the child traced the target path.
 * - coveragePct: % of guide checkpoints touched within `hitRadius`
 * - accuracyPct: % of drawn points near the guide path
 */
export function evaluateTracing(
  guideStrokes: TracingStrokeGuide[],
  drawnStrokes: DrawnStroke[],
  hitRadius = 26
): TracingEvaluation {
  const strokeCheckpoints = guideStrokes
    .map((stroke) => sampleGuideCheckpoints([stroke]))
    .filter((pts) => pts.length > 0);
  const checkpoints = strokeCheckpoints.flat();
  const drawnPoints = drawnStrokes
    .filter((s) => !s.isEraser)
    .flatMap((s) => s.points);

  if (checkpoints.length === 0 || drawnPoints.length < 4) {
    return { completed: false, coveragePct: 0, accuracyPct: 0, starsEarned: 0 };
  }

  let covered = 0;
  let allStrokesCovered = true;
  for (const pts of strokeCheckpoints) {
    let strokeCovered = 0;
    for (const cp of pts) {
      const touched = drawnPoints.some((dp) => dist(cp, dp) <= hitRadius);
      if (touched) strokeCovered += 1;
    }
    covered += strokeCovered;
    if ((strokeCovered / pts.length) * 100 < 85) {
      allStrokesCovered = false;
    }
  }

  let onPath = 0;
  for (const dp of drawnPoints) {
    const nearGuide = checkpoints.some((cp) => dist(cp, dp) <= hitRadius * 1.5);
    if (nearGuide) onPath += 1;
  }

  const coveragePct = Math.round((covered / checkpoints.length) * 100);
  const accuracyPct = Math.round((onPath / drawnPoints.length) * 100);

  const completed = allStrokesCovered && coveragePct >= 90 && accuracyPct >= 40;
  let starsEarned: 0 | 1 | 2 | 3 = 0;
  if (completed) {
    if (coveragePct >= 96 && accuracyPct >= 65) starsEarned = 3;
    else if (coveragePct >= 92 && accuracyPct >= 50) starsEarned = 2;
    else starsEarned = 1;
  }

  return { completed, coveragePct, accuracyPct, starsEarned };
}

export function pointsToGuideSvgPath(points: Point[]): string {
  if (points.length === 0) return '';
  const cmds = [`M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`];
  for (let i = 1; i < points.length; i++) {
    cmds.push(`L ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}`);
  }
  return cmds.join(' ');
}

export function pointsToSvgPath(points: Point[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} L ${(points[0].x + 0.1).toFixed(1)} ${(points[0].y + 0.1).toFixed(1)}`;
  }
  if (points.length === 2) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} L ${points[1].x.toFixed(1)} ${points[1].y.toFixed(1)}`;
  }

  // Quadratic Bezier midpoint smoothing for fluid finger drawing
  const cmds = [`M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`];
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    cmds.push(
      `Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`
    );
  }
  const last = points[points.length - 1];
  cmds.push(`L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`);
  return cmds.join(' ');
}
