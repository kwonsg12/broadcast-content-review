'use client';
import { use, useEffect, useState } from 'react';

const VERDICT_COLOR: Record<string, string> = {
  통과: '#2e7d32', 주의: '#f9a825', 경고: '#ef6c00', 방영불가: '#c62828',
};

export default function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    let timer: any;
    async function poll() {
      const res = await fetch(`/api/jobs/${id}`);
      const json = await res.json();
      setData(json);
      if (json.job && json.job.status !== 'done' && json.job.status !== 'error') {
        timer = setTimeout(poll, 1500);
      }
    }
    poll();
    return () => clearTimeout(timer);
  }, [id]);

  if (!data) return <main><p>로딩 중…</p></main>;
  if (data.error) return <main><p>작업을 찾을 수 없습니다.</p></main>;

  const { job, report } = data;

  if (job.status === 'error') {
    return <main><h1>오류</h1><p style={{ color: 'crimson' }}>{job.error}</p></main>;
  }

  if (job.status !== 'done') {
    const pct = job.total ? Math.round((job.progress / job.total) * 100) : 0;
    return (
      <main>
        <h1>검수 진행 중</h1>
        <p>{job.phase}</p>
        <div style={{ background: '#eee', borderRadius: 4, height: 16, width: 400 }}>
          <div style={{ background: '#1976d2', height: 16, width: `${pct}%`, borderRadius: 4 }} />
        </div>
        <p>{job.progress}/{job.total} ({pct}%)</p>
      </main>
    );
  }

  const v = report.verdict.overall;
  const s = report.meta.stats;
  const violations = report.frames.filter((f: any) => f.위반여부);

  return (
    <main style={{ maxWidth: 900 }}>
      <h1>검수 리포트 — {report.meta.videoName}</h1>
      <span style={{ background: VERDICT_COLOR[v], color: '#fff', padding: '4px 12px', borderRadius: 4, fontWeight: 700 }}>
        종합: {v} (최고 심각도 {report.verdict.maxSeverity})
      </span>
      {s.reviewNeededCount > 0 && <p style={{ color: '#ef6c00' }}>⚠ 검토필요 {s.reviewNeededCount}건</p>}
      {s.parseErrorCount > 0 && <p style={{ color: '#888' }}>JSON 파싱실패 {s.parseErrorCount}건(정상 처리됨)</p>}

      <p>
        총 {report.meta.totalFrames}프레임 · 간격 {report.meta.intervalSec}초 · 모델 {report.meta.model} ·
        위반 {s.violationCount}건
      </p>
      <p>
        <a href={`/api/jobs/${id}/download/report.json`}>report.json 다운로드</a>{' · '}
        <a href={`/api/jobs/${id}/download/violations.csv`}>violations.csv 다운로드</a>
      </p>

      <h2>위반 목록</h2>
      {violations.length === 0 ? <p>위반 프레임 없음</p> : (
        <table cellPadding={6} style={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead><tr style={{ background: '#f0f0f0' }}><th>시간(초)</th><th>카테고리</th><th>심각도</th><th>사유</th></tr></thead>
          <tbody>
            {violations.map((f: any) => (
              <tr key={f.index} style={{ borderTop: '1px solid #ddd' }}>
                <td>{f.timestampSec}</td><td>{f.카테고리}</td><td>{f.심각도}</td><td>{f.사유}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>위반 프레임 미리보기</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        {violations.map((f: any) => (
          <figure key={f.index} style={{ margin: 0, width: 200 }}>
            <img src={`/api/jobs/${id}/frames/${f.file.replace('frames/', '')}`} alt="" style={{ width: '100%', borderRadius: 4 }} />
            <figcaption style={{ fontSize: 12 }}>{f.timestampSec}s · {f.카테고리}({f.심각도})</figcaption>
          </figure>
        ))}
      </div>
    </main>
  );
}
