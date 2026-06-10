import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { extractFrames } from './frames';
import { judgeFrame } from './openai';
import { loadRules } from './rules';
import { aggregate } from './aggregate';
import { toViolationsCsv } from './csv';
import { mapLimit } from './pool';
import type { FrameVerdict, JobState, Report } from './types';

const CONCURRENCY = 5;
const jobs = new Map<string, JobState>();

export function getJob(id: string): JobState | undefined {
  return jobs.get(id);
}

export function jobDir(id: string): string {
  return path.join(process.cwd(), '.work', id);
}

export async function createJob(
  id: string,
  videoName: string,
  videoBytes: Buffer,
  ext: string,
  intervalSec: number,
  maxFrames: number,
): Promise<void> {
  const dir = jobDir(id);
  await mkdir(dir, { recursive: true });
  const sourcePath = path.join(dir, `source${ext}`);
  await writeFile(sourcePath, videoBytes);

  jobs.set(id, { id, status: 'pending', phase: '대기 중', progress: 0, total: 0, videoName });

  // 백그라운드 실행(반환을 기다리지 않음)
  void runJob(id, sourcePath, videoName, intervalSec, maxFrames);
}

async function runJob(
  id: string,
  sourcePath: string,
  videoName: string,
  intervalSec: number,
  maxFrames: number,
): Promise<void> {
  const state = jobs.get(id)!;
  const dir = jobDir(id);
  try {
    const rulesText = await loadRules();

    state.status = 'extracting';
    state.phase = '프레임 추출 중';
    const extracted = await extractFrames(sourcePath, dir, intervalSec, maxFrames);
    state.total = extracted.length;

    state.status = 'judging';
    state.phase = '프레임 판정 중';
    let done = 0;
    const verdicts: FrameVerdict[] = await mapLimit(extracted, CONCURRENCY, async (fr) => {
      const v = await judgeFrame(fr.absPath, rulesText);
      done++;
      state.progress = done;
      state.phase = `프레임 판정 중 (${done}/${extracted.length})`;
      return { ...v, index: fr.index, timestampSec: fr.timestampSec, file: fr.file };
    });

    const agg = aggregate(verdicts);
    const report: Report = {
      meta: {
        videoName,
        totalFrames: verdicts.length,
        intervalSec,
        model: process.env.OPENAI_MODEL || 'gpt-4o',
        processedAt: new Date().toISOString(),
        stats: agg.stats,
      },
      verdict: { overall: agg.overall, maxSeverity: agg.maxSeverity },
      frames: verdicts,
    };

    await writeFile(path.join(dir, 'report.json'), JSON.stringify(report, null, 2), 'utf8');
    await writeFile(path.join(dir, 'violations.csv'), toViolationsCsv(verdicts), 'utf8');

    state.status = 'done';
    state.phase = '완료';
  } catch (e: any) {
    state.status = 'error';
    state.phase = '오류';
    state.error = e?.message ?? String(e);
  }
}
