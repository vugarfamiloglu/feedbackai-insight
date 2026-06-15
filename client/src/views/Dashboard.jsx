import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Icon } from '../icons.jsx';
import TrendChart from '../components/TrendChart.jsx';
import BarChart from '../components/BarChart.jsx';
import { fromNow, SENTIMENT, SOURCE_LABEL } from '../format.js';

export default function Dashboard() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/dashboard').then(setD); }, []);
  if (!d) return <div className="empty">Loading…</div>;
  const k = d.kpis;
  const total = k.total || 1;

  const cards = [
    ['Total feedback', k.total, 'feedback', 'var(--primary)'],
    ['Avg sentiment', k.avg_score.toFixed(2), 'analyze', 'var(--primary)'],
    ['Positive', k.positive, 'check', 'var(--pos)'],
    ['Negative', k.negative, 'alert', 'var(--neg)'],
    ['Negative %', k.neg_pct + '%', 'down', k.neg_pct > 30 ? 'var(--neg)' : 'var(--neu)'],
    ['Open alerts', k.alerts_open, 'alerts', k.alerts_open ? 'var(--neg)' : 'var(--pos)'],
  ];
  const dist = d.distribution;
  const maxKw = Math.max(1, ...d.top_keywords.map((x) => x.weight));

  return (
    <div className="stack">
      <div className="page-head"><div><h1>Sentiment overview</h1><p>Customer feedback analysed across AZ / EN / RU.</p></div></div>

      <div className="kpis">
        {cards.map(([label, val, ic, tone]) => (
          <div className="card kpi" key={label}>
            <span className="kpi-ic" style={{ background: `color-mix(in srgb, ${tone} 14%, transparent)`, color: tone }}><Icon name={ic} size={18} /></span>
            <div><div className="kpi-val num">{val}</div><div className="kpi-label">{label}</div></div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ gridTemplateColumns: '1.5fr 1fr' }}>
        <div className="card pad">
          <div className="section-title" style={{ marginBottom: 4 }}>Sentiment trend (14 days)</div>
          <p className="muted" style={{ fontSize: 12, margin: '0 0 6px' }}>Average score per day · dashed line = alert threshold. Hover a point.</p>
          <TrendChart data={d.trend} threshold={0.3} />
        </div>

        <div className="card pad">
          <div className="section-title" style={{ marginBottom: 14 }}>Distribution</div>
          <div className="sent-bar">
            <div style={{ width: `${dist.positive / total * 100}%`, background: 'var(--pos)' }} />
            <div style={{ width: `${dist.neutral / total * 100}%`, background: 'var(--neu)' }} />
            <div style={{ width: `${dist.negative / total * 100}%`, background: 'var(--neg)' }} />
          </div>
          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {['positive', 'neutral', 'negative'].map((s) => (
              <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 13 }}>
                <span className="dot" style={{ background: SENTIMENT[s].color }} />
                <span style={{ flex: 1 }}>{SENTIMENT[s].label}</span>
                <span className="num" style={{ fontWeight: 700 }}>{dist[s]}</span>
                <span className="muted num" style={{ width: 44, textAlign: 'right' }}>{Math.round(dist[s] / total * 100)}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card pad">
          <div className="section-title" style={{ marginBottom: 14 }}>Top keywords</div>
          <div className="kw-cloud">
            {d.top_keywords.map((kw) => (
              <span key={kw.word} className="kw" style={{ fontSize: 12 + (kw.weight / maxKw) * 9 }}>{kw.word}</span>
            ))}
            {d.top_keywords.length === 0 && <span className="muted">No keywords yet.</span>}
          </div>
        </div>
        <div className="card pad">
          <div className="section-title" style={{ marginBottom: 8 }}>By category</div>
          <p className="muted" style={{ fontSize: 12, margin: '0 0 4px' }}>Hover a bar for the count.</p>
          <BarChart data={d.categories.map((c) => ({ label: c.category, value: c.count }))} suffix=" item(s)" />
        </div>
      </div>

      <div className="card pad">
        <div className="section-title" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}><Icon name="alert" size={16} /> Recent negative feedback</div>
        {d.recent_negative.length === 0 ? <div className="muted" style={{ fontSize: 13 }}>No negative feedback. 🎉</div> :
          d.recent_negative.map((f) => (
            <div className="list-row" key={f.id}>
              <span className="pill pill-negative">{f.sentiment_score.toFixed(2)}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.text}</div>
                <div className="muted" style={{ fontSize: 11 }}>{SOURCE_LABEL[f.source]} · {f.language.toUpperCase()} · {f.category} · {fromNow(f.created_at)}</div>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
