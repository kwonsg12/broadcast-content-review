'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [intervalSec, setIntervalSec] = useState(5);
  const [maxFrames, setMaxFrames] = useState(200);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    if (!file) return setErr('영상 파일을 선택하세요.');
    setBusy(true);
    setErr(null);
    try {
      const fd = new FormData();
      fd.append('video', file);
      fd.append('intervalSec', String(intervalSec));
      fd.append('maxFrames', String(maxFrames));
      const res = await fetch('/api/jobs', { method: 'POST', body: fd });
      if (!res.ok) throw new Error((await res.json()).error ?? '업로드 실패');
      const { jobId } = await res.json();
      router.push(`/jobs/${jobId}`);
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  }

  return (
    <main style={{ maxWidth: 640 }}>
      <h1>금칙 영상 검수</h1>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); setFile(e.dataTransfer.files[0] ?? null); }}
        style={{ border: '2px dashed #999', borderRadius: 8, padding: 32, textAlign: 'center', marginBottom: 16 }}
      >
        {file ? <b>{file.name}</b> : '영상 파일을 여기로 드래그하거나 아래에서 선택'}
        <div style={{ marginTop: 12 }}>
          <input type="file" accept="video/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </div>
      </div>
      <label>샘플링 간격(초): <input type="number" min={1} value={intervalSec} onChange={(e) => setIntervalSec(Number(e.target.value))} /></label>
      <br />
      <label>최대 프레임: <input type="number" min={1} value={maxFrames} onChange={(e) => setMaxFrames(Number(e.target.value))} /></label>
      <br /><br />
      <button onClick={submit} disabled={busy}>{busy ? '처리 시작 중…' : '검수 시작'}</button>
      {err && <p style={{ color: 'crimson' }}>{err}</p>}
    </main>
  );
}
