// 6개 금칙 카테고리 + 불확실 시 '검토필요'
export const CATEGORIES = ['폭력', '선정성', '혐오', '유해행위', '개인정보', '저작권'] as const;
export type Category = (typeof CATEGORIES)[number] | '검토필요';

// 모델이 판정한 부분(프레임 식별 정보 제외)
export interface ParsedVerdict {
  위반여부: boolean;
  카테고리: Category | null;
  심각도: number; // 0~5
  사유: string;
  parseError?: boolean; // JSON 파싱 실패로 정상 처리된 경우 true
}

// 리포트에 저장되는 프레임 단위 최종 판정
export interface FrameVerdict extends ParsedVerdict {
  index: number;
  timestampSec: number;
  file: string; // frames/frame-0001.jpg
}

export type OverallVerdict = '통과' | '주의' | '경고' | '방영불가';

export interface Report {
  meta: {
    videoName: string;
    totalFrames: number;
    intervalSec: number;
    model: string;
    processedAt: string;
    stats: {
      byCategory: Record<string, number>;
      bySeverity: Record<string, number>;
      parseErrorCount: number;
      reviewNeededCount: number; // 검토필요 건수
      violationCount: number;
    };
  };
  verdict: { overall: OverallVerdict; maxSeverity: number };
  frames: FrameVerdict[];
}

export type JobStatus = 'pending' | 'extracting' | 'judging' | 'done' | 'error';

export interface JobState {
  id: string;
  status: JobStatus;
  phase: string; // 사람이 읽는 진행 설명
  progress: number; // 판정 완료 프레임 수
  total: number; // 전체 프레임 수
  error?: string;
  videoName: string;
}
