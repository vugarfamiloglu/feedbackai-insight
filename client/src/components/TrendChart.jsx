import { useState } from 'react';

const W = 760, H = 170, PAD = 16;

export default function TrendChart({ data, threshold = 0.3 }) {
  const [tip, setTip] = useState(null);
  const n = data.length;
  const x = (i) => PAD + (i / Math.max(1, n - 1)) * (W - 2 * PAD);
  const y = (s) => PAD + (1 - s) * (H - 2 * PAD);

  const pts = data.map((d, i) => ({ ...d, i, cx: x(i), cy: d.score == null ? null : y(d.score) }));
  const valid = pts.filter((p) => p.cy != null);
  const line = valid.map((p, k) => `${k ? 'L' : 'M'}${p.cx.toFixed(1)} ${p.cy.toFixed(1)}`).join(' ');
  const area = valid.length ? `${line} L${valid[valid.length - 1].cx.toFixed(1)} ${H - PAD} L${valid[0].cx.toFixed(1)} ${H - PAD} Z` : '';
  const thY = y(threshold);

  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }}>
        <defs>
          <linearGradient id="ta" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((g) => <line key={g} x1={PAD} x2={W - PAD} y1={y(g)} y2={y(g)} stroke="var(--line)" strokeWidth="1" />)}
        <line x1={PAD} x2={W - PAD} y1={thY} y2={thY} stroke="var(--neg)" strokeWidth="1" strokeDasharray="4 4" opacity="0.7" />
        {area && <path d={area} fill="url(#ta)" />}
        {line && <path d={line} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
        {valid.map((p) => (
          <g key={p.i}>
            <circle cx={p.cx} cy={p.cy} r="3.5" fill="var(--paper)" stroke="var(--primary)" strokeWidth="2" />
            <circle cx={p.cx} cy={p.cy} r="14" fill="transparent"
              onMouseEnter={(e) => setTip({ x: e.clientX, y: e.clientY, p })}
              onMouseMove={(e) => setTip((t) => (t ? { ...t, x: e.clientX, y: e.clientY } : t))}
              onMouseLeave={() => setTip(null)} />
          </g>
        ))}
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 16px 0', fontSize: 10, color: 'var(--faint)', fontFamily: 'var(--fm)' }}>
        {data.filter((_, i) => i % 2 === 0).map((d) => <span key={d.date}>{d.label}</span>)}
      </div>
      {tip && (
        <div className="chart-tip" style={{ left: tip.x + 12, top: tip.y - 10 }}>
          <strong>{tip.p.label}</strong>score {tip.p.score} · {tip.p.count} item(s)
        </div>
      )}
    </div>
  );
}
