import { NextRequest } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { jobDir } from '@/lib/jobs';

export const runtime = 'nodejs';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string; file: string }> }) {
  const { id, file } = await params;
  if (!/^[0-9a-fA-F-]{36}$/.test(id)) return new Response('not found', { status: 404 });
  if (file.includes('..') || file.includes('/') || file.includes('\\')) {
    return new Response('bad request', { status: 400 });
  }
  try {
    const buf = await readFile(path.join(jobDir(id), 'frames', file));
    return new Response(new Uint8Array(buf), { headers: { 'Content-Type': 'image/jpeg' } });
  } catch {
    return new Response('not found', { status: 404 });
  }
}
