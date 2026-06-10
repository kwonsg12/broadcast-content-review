import type { FrameVerdict } from './types';

function esc(v: string): string {
  if (/[",\n]/.test(v)) return '"' + v.replace(/"/g, '""') + '"';
  return v;
}

export function toViolationsCsv(frames: FrameVerdict[]): string {
  const header = 'timestampSec,카테고리,심각도,사유,frameFile';
  const rows = frames
    .filter((f) => f.위반여부)
    .map((f) => [String(f.timestampSec), esc(f.카테고리 ?? ''), String(f.심각도), esc(f.사유), esc(f.file)].join(','));
  return [header, ...rows].join('\n') + '\n';
}
