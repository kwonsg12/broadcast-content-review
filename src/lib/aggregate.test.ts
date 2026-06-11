import { describe, it, expect } from 'vitest';
import { aggregate, severityToVerdict } from './aggregate';
import type { FrameVerdict } from './types';

function fv(p: Partial<FrameVerdict>): FrameVerdict {
  return { index: 0, timestampSec: 0, file: 'f.jpg', 위반여부: false, 카테고리: null, 심각도: 0, 사유: '', ...p };
}

describe('severityToVerdict', () => {
  it('심각도를 등급으로 매핑한다', () => {
    expect(severityToVerdict(0)).toBe('통과');
    expect(severityToVerdict(1)).toBe('주의');
    expect(severityToVerdict(2)).toBe('주의');
    expect(severityToVerdict(3)).toBe('경고');
    expect(severityToVerdict(4)).toBe('방영불가');
    expect(severityToVerdict(5)).toBe('방영불가');
  });
});

describe('aggregate', () => {
  it('최고 심각도로 종합 판정한다', () => {
    const frames = [fv({ 심각도: 1, 위반여부: true, 카테고리: '폭력' }), fv({ 심각도: 4, 위반여부: true, 카테고리: '선정성' })];
    const r = aggregate(frames);
    expect(r.maxSeverity).toBe(4);
    expect(r.overall).toBe('방영불가');
  });

  it('통계를 집계한다(카테고리/심각도/위반/검토필요/파싱실패)', () => {
    const frames = [
      fv({ 심각도: 2, 위반여부: true, 카테고리: '혐오' }),
      fv({ 심각도: 0, 위반여부: false }),
      fv({ 심각도: 3, 위반여부: true, 카테고리: '검토필요' }),
      fv({ 심각도: 0, 위반여부: false, parseError: true }),
    ];
    const r = aggregate(frames);
    expect(r.stats.violationCount).toBe(2);
    expect(r.stats.reviewNeededCount).toBe(1);
    expect(r.stats.parseErrorCount).toBe(1);
    expect(r.stats.byCategory['혐오']).toBe(1);
    expect(r.stats.bySeverity['3']).toBe(1);
  });

  it('빈 배열은 통과로 처리한다', () => {
    const r = aggregate([]);
    expect(r.overall).toBe('통과');
    expect(r.maxSeverity).toBe(0);
  });
});
