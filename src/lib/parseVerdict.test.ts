import { describe, it, expect } from 'vitest';
import { parseFrameVerdict } from './parseVerdict';

describe('parseFrameVerdict', () => {
  it('정상 위반 JSON을 파싱한다', () => {
    const r = parseFrameVerdict('{"위반여부":true,"카테고리":"선정성","심각도":4,"사유":"노출"}');
    expect(r).toEqual({ 위반여부: true, 카테고리: '선정성', 심각도: 4, 사유: '노출' });
  });

  it('코드펜스로 감싼 JSON도 파싱한다', () => {
    const r = parseFrameVerdict('```json\n{"위반여부":false,"카테고리":null,"심각도":0,"사유":"문제없음"}\n```');
    expect(r.위반여부).toBe(false);
    expect(r.심각도).toBe(0);
  });

  it('JSON이 깨지면 정상 처리하고 parseError를 남긴다', () => {
    const r = parseFrameVerdict('이건 JSON이 아님 {위반여부: true');
    expect(r.위반여부).toBe(false);
    expect(r.심각도).toBe(0);
    expect(r.parseError).toBe(true);
  });

  it('위반인데 카테고리가 비면 검토필요로 분류한다', () => {
    const r = parseFrameVerdict('{"위반여부":true,"카테고리":null,"심각도":3,"사유":"불명확"}');
    expect(r.카테고리).toBe('검토필요');
  });

  it('허용되지 않은 카테고리는 검토필요로 보정한다', () => {
    const r = parseFrameVerdict('{"위반여부":true,"카테고리":"기타","심각도":2,"사유":"x"}');
    expect(r.카테고리).toBe('검토필요');
  });

  it('심각도를 0~5로 클램프한다', () => {
    expect(parseFrameVerdict('{"위반여부":true,"카테고리":"폭력","심각도":9,"사유":"x"}').심각도).toBe(5);
    expect(parseFrameVerdict('{"위반여부":true,"카테고리":"폭력","심각도":-3,"사유":"x"}').심각도).toBe(0);
  });

  it('모델이 명시적으로 검토필요를 반환하면 보존한다', () => {
    const r = parseFrameVerdict('{"위반여부":true,"카테고리":"검토필요","심각도":2,"사유":"애매"}');
    expect(r.카테고리).toBe('검토필요');
  });

  it('객체가 아닌 JSON(배열/숫자/null)은 안전하게 비위반 처리한다', () => {
    expect(parseFrameVerdict('[]').위반여부).toBe(false);
    expect(parseFrameVerdict('42').위반여부).toBe(false);
    expect(parseFrameVerdict('null').위반여부).toBe(false);
  });
});
