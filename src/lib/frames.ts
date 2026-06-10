import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import * as ffprobeStatic from 'ffprobe-static';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';

ffmpeg.setFfmpegPath(ffmpegStatic as unknown as string);
ffmpeg.setFfprobePath(ffprobeStatic.path);

export interface ExtractedFrame {
  index: number;
  timestampSec: number;
  file: string; // 'frames/frame-0001.jpg' (job 디렉토리 기준 상대경로)
  absPath: string;
}

function probeDuration(videoPath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(videoPath, (err, data) => {
      if (err) return reject(err);
      resolve(data.format.duration ?? 0);
    });
  });
}

function shootOne(videoPath: string, timestampSec: number, folder: string, filename: string): Promise<void> {
  return new Promise((resolve, reject) => {
    ffmpeg(videoPath)
      .on('end', () => resolve())
      .on('error', reject)
      .screenshots({ timestamps: [timestampSec], filename, folder, size: '640x?' });
  });
}

export async function extractFrames(
  videoPath: string,
  jobDir: string,
  intervalSec: number,
  maxFrames: number,
): Promise<ExtractedFrame[]> {
  const duration = await probeDuration(videoPath);
  const framesDir = path.join(jobDir, 'frames');
  await mkdir(framesDir, { recursive: true });

  const timestamps: number[] = [];
  for (let t = 0; t < Math.max(duration, 1) && timestamps.length < maxFrames; t += intervalSec) {
    timestamps.push(Math.round(t * 100) / 100);
  }

  const out: ExtractedFrame[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    const name = `frame-${String(i + 1).padStart(4, '0')}.jpg`;
    await shootOne(videoPath, timestamps[i], framesDir, name);
    out.push({
      index: i,
      timestampSec: timestamps[i],
      file: `frames/${name}`,
      absPath: path.join(framesDir, name),
    });
  }
  return out;
}
