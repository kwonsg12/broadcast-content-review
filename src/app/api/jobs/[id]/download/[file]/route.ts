import { NextRequest } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { jobDir } from '@/lib/jobs';

export const runtime = 'nodejs';

const ALLOWED: Record<string, string> = {
  'report.json': 'application/json',
  'violations.csv': 'text/csv; charset=utf-8',
};

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string; file: string }> }) {
  const { id, file } = await params;
  if (!/^[0-9a-fA-F-]{36}$/.test(id)) return new Response('not found', { status: 404 });
  const type = ALLOWED[file];
  if (!type) return new Response('not found', { status: 404 });
  try {
    const buf = await readFile(path.join(jobDir(id), file));
    return new Response(new Uint8Array(buf), {
      headers: { 'Content-Type': type, 'Content-Disposition': `attachment; filename="${file}"` },
    });
  } catch {
    return new Response('not found', { status: 404 });
  }
}
