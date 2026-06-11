import { describe, it, expect } from 'vitest';
import { toViolationsCsv } from './csv';
import type { FrameVerdict } from './types';

function fv(p: Partial<FrameVerdict>): FrameVerdict {
  return { index: 0, timestampSec: 0, file: 'f.jpg', 위반여부: false, 카테고리: null, 심각도: 0, 사유: '', ...p };
}

describe('toViolationsCsv', () => {
  it('위반 프레임만 헤더와 함께 출력한다', () => {
    const csv = toViolationsCsv([
      fv({ timestampSec: 5, 위반여부: true, 카테고리: '폭력', 심각도: 4, 사유: '구타', file: 'frames/frame-0002.jpg' }),
      fv({ timestampSec: 10, 위반여부: false }),
    ]);
    const lines = csv.trim().split('\n');
    expect(lines[0]).toBe('timestampSec,카테고리,심각도,사유,frameFile');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toBe('5,폭력,4,구타,frames/frame-0002.jpg');
  });

  it('쉼표/따옴표가 든 사유를 이스케이프한다', () => {
    const csv = toViolationsCsv([fv({ 위반여부: true, 카테고리: '혐오', 심각도: 2, 사유: '욕설, "비방"', file: 'frames/frame-0001.jpg' })]);
    expect(csv.trim().split('\n')[1]).toBe('0,혐오,2,"욕설, ""비방""",frames/frame-0001.jpg');
  });

  it('위반이 없으면 헤더만 출력한다', () => {
    expect(toViolationsCsv([fv({ 위반여부: false })]).trim()).toBe('timestampSec,카테고리,심각도,사유,frameFile');
  });
});
