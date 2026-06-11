import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { createJob } from '@/lib/jobs';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const file = form.get('video');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: '영상 파일이 없습니다.' }, { status: 400 });
  }
  const intervalSec = Number(form.get('intervalSec') ?? 5) || 5;
  const maxFrames = Number(form.get('maxFrames') ?? 200) || 200;

  const id = randomUUID();
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = path.extname(file.name) || '.mp4';
  await createJob(id, file.name, bytes, ext, intervalSec, maxFrames);

  return NextResponse.json({ jobId: id });
}
