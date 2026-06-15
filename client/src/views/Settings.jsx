import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useUi } from '../theme.jsx';
import { Icon } from '../icons.jsx';

export default function Settings() {
  const ui = useUi();
  const [s, setS] = useState(null);
  const [threshold, setThreshold] = useState(0.3);
  useEffect(() => { api.get('/settings').then((d) => { setS(d); setThreshold(d.alert_threshold); }); }, []);

  async function save() {
    const r = await api.put('/settings', { alert_threshold: Number(threshold) });
    ui.toast('success', 'Settings saved', `Alert threshold = ${r.alert_threshold}`);
  }
  if (!s) return <div className="empty">Loading…</div>;

  return (
    <div className="stack">
      <div className="page-head"><div><h1>Settings</h1><p>Tune the alerting and inspect the analysis engine.</p></div></div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card pad">
          <div className="section-title" style={{ marginBottom: 6 }}>Negative-sentiment alert</div>
          <p className="muted" style={{ fontSize: 12.5, margin: '0 0 16px' }}>Feedback scoring below this threshold raises an automatic alert.</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <input type="range" min="0" max="1" step="0.05" value={threshold} onChange={(e) => setThreshold(e.target.value)} style={{ flex: 1, accentColor: 'var(--primary)' }} />
            <span className="num" style={{ fontFamily: 'var(--fd)', fontSize: 24, fontWeight: 800, color: 'var(--neg)', width: 60, textAlign: 'right' }}>{Number(threshold).toFixed(2)}</span>
          </div>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={save}><Icon name="check" size={15} /> Save threshold</button>
        </div>

        <div className="card pad">
          <div className="section-title" style={{ marginBottom: 14 }}>Analysis engine</div>
          {[['Sentiment engine', s.ml.engine, s.ml.engine === 'tensorflow' ? 'var(--pos)' : 'var(--primary)'],
            ['TensorFlow available', s.ml.tensorflow ? 'yes' : 'no', s.ml.tensorflow ? 'var(--pos)' : 'var(--muted)'],
            ['NLTK keywords', s.ml.nltk ? 'yes' : 'no', s.ml.nltk ? 'var(--pos)' : 'var(--muted)'],
            ['Languages', 'AZ · EN · RU', 'var(--primary)']].map(([k, v, c]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid var(--line)', fontSize: 13 }}>
              <span className="muted">{k}</span><span style={{ fontWeight: 600, color: c }}>{v}</span>
            </div>
          ))}
          <p className="muted" style={{ fontSize: 11.5, marginTop: 12, lineHeight: 1.5 }}>
            The built-in multilingual lexicon analyzer runs by default. Install <code style={{ color: 'var(--primary)' }}>nltk</code> for POS-based keywords and <code style={{ color: 'var(--primary)' }}>tensorflow</code> with a model at <code style={{ color: 'var(--primary)' }}>SENTIMENT_MODEL_PATH</code> for neural scoring.
          </p>
        </div>
      </div>
    </div>
  );
}
