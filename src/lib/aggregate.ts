import type { FrameVerdict, OverallVerdict } from './types';

export function severityToVerdict(maxSeverity: number): OverallVerdict {
  if (maxSeverity >= 4) return '방영불가';
  if (maxSeverity === 3) return '경고';
  if (maxSeverity >= 1) return '주의';
  return '통과';
}

export function aggregate(frames: FrameVerdict[]) {
  let maxSeverity = 0;
  const byCategory: Record<string, number> = {};
  const bySeverity: Record<string, number> = {};
  let parseErrorCount = 0;
  let reviewNeededCount = 0;
  let violationCount = 0;

  for (const f of frames) {
    if (f.심각도 > maxSeverity) maxSeverity = f.심각도;
    bySeverity[String(f.심각도)] = (bySeverity[String(f.심각도)] ?? 0) + 1;
    if (f.parseError) parseErrorCount++;
    if (f.카테고리 === '검토필요') reviewNeededCount++;
    if (f.위반여부) {
      violationCount++;
      const key = f.카테고리 ?? '미분류';
      byCategory[key] = (byCategory[key] ?? 0) + 1;
    }
  }

  return {
    overall: severityToVerdict(maxSeverity),
    maxSeverity,
    stats: { byCategory, bySeverity, parseErrorCount, reviewNeededCount, violationCount },
  };
}
