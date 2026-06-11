import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getJob, jobDir } from '@/lib/jobs';

export const runtime = 'nodejs';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-fA-F-]{36}$/.test(id)) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const job = getJob(id);
  if (!job) return NextResponse.json({ error: 'not found' }, { status: 404 });

  let report = null;
  if (job.status === 'done') {
    try {
      report = JSON.parse(await readFile(path.join(jobDir(id), 'report.json'), 'utf8'));
    } catch {
      report = null;
    }
  }
  return NextResponse.json({ job, report });
}
