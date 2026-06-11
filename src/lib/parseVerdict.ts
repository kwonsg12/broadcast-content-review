import { CATEGORIES, type Category, type ParsedVerdict } from './types';

const ALLOWED = new Set<string>([...CATEGORIES, '검토필요']);

function extractJsonBlock(raw: string): string | null {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const text = fenced ? fenced[1] : raw;
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1 || end < start) return null;
  return text.slice(start, end + 1);
}

function clampSeverity(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(5, Math.round(n)));
}

export function parseFrameVerdict(raw: string): ParsedVerdict {
  const block = extractJsonBlock(raw);
  if (block === null) {
    return { 위반여부: false, 카테고리: null, 심각도: 0, 사유: 'JSON 파싱 실패 — 정상 처리', parseError: true };
  }
  let obj: any;
  try {
    obj = JSON.parse(block);
  } catch {
    return { 위반여부: false, 카테고리: null, 심각도: 0, 사유: 'JSON 파싱 실패 — 정상 처리', parseError: true };
  }

  const 위반여부 = obj.위반여부 === true;
  const 심각도 = clampSeverity(obj.심각도);
  const 사유 = typeof obj.사유 === 'string' ? obj.사유 : '';

  let 카테고리: Category | null = null;
  if (typeof obj.카테고리 === 'string' && ALLOWED.has(obj.카테고리)) {
    카테고리 = obj.카테고리 as Category;
  }
  if (위반여부 && (카테고리 === null)) {
    카테고리 = '검토필요';
  }
  if (!위반여부) {
    return { 위반여부: false, 카테고리: null, 심각도: 0, 사유 };
  }
  return { 위반여부, 카테고리, 심각도, 사유 };
}
