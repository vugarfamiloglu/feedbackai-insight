import { useEffect, useState, useCallback } from 'react';
import { api } from '../api.js';
import { useUi } from '../theme.jsx';
import { Icon } from '../icons.jsx';

const SOURCES = [
  { key: 'email', name: 'Email', icon: 'mail', desc: 'Forward support inboxes; each message is parsed and analysed.' },
  { key: 'web_form', name: 'Website form', icon: 'globe', desc: 'Embed the feedback widget; submissions POST to the ingest API.' },
  { key: 'social_media', name: 'Social media', icon: 'share', desc: 'Pull mentions and comments via the social APIs.' },
];

export default function Sources() {
  const ui = useUi();
  const [counts, setCounts] = useState({});
  const [count, setCount] = useState(8);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.get('/dashboard').then((d) => {
    const m = {}; d.sources.forEach((s) => (m[s.source] = s.count)); setCounts(m);
  }), []);
  useEffect(() => { load(); }, [load]);

  async function simulate() {
    setBusy(true);
    try {
      const r = await api.post('/simulate', { count: Number(count) });
      ui.toast('success', `${r.ingested} feedback ingested`, `${r.alerts} negative alert(s) raised`);
      load();
    } catch (e) { ui.toast('error', 'Failed', e.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="stack">
      <div className="page-head"><div><h1>Feedback sources</h1><p>Collectors that feed the analysis pipeline. Configure real APIs or simulate incoming feedback.</p></div></div>

      <div className="grid-3">
        {SOURCES.map((s) => (
          <div className="card pad" key={s.key}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
              <span className="kpi-ic" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}><Icon name={s.icon} size={18} /></span>
              <div style={{ flex: 1 }}><div style={{ fontWeight: 700, fontSize: 14 }}>{s.name}</div>
                <div className="muted num" style={{ fontSize: 12 }}>{counts[s.key] || 0} collected</div></div>
              <span className="pill pill-soft">simulated</span>
            </div>
            <p className="muted" style={{ fontSize: 12.5, marginTop: 12, lineHeight: 1.5 }}>{s.desc}</p>
          </div>
        ))}
      </div>

      <div className="card pad">
        <div className="section-title" style={{ marginBottom: 6 }}>Simulate incoming feedback</div>
        <p className="muted" style={{ fontSize: 12.5, margin: '0 0 14px' }}>Generate sample reviews across AZ / EN / RU, analyse them and raise alerts for negatives — useful for demos and load checks.</p>
        <div style={{ display: 'flex', gap: 9, alignItems: 'center' }}>
          <input className="input" type="number" min="1" max="50" value={count} onChange={(e) => setCount(e.target.value)} style={{ width: 100 }} />
          <button className="btn btn-primary" disabled={busy} onClick={simulate}><Icon name="bolt" size={15} /> {busy ? 'Generating…' : 'Simulate'}</button>
        </div>
      </div>

      <div className="card pad">
        <div className="section-title" style={{ marginBottom: 8 }}>Ingest API</div>
        <p className="muted" style={{ fontSize: 12.5, margin: '0 0 10px' }}>Wire any real source (email webhook, form, social API) to this endpoint — it analyses and stores automatically.</p>
        <pre style={{ fontFamily: 'var(--fm)', fontSize: 12, background: 'var(--paper-2)', border: '1px solid var(--line)', borderRadius: 'var(--radius-sm)', padding: 14, overflowX: 'auto', margin: 0 }}>
{`POST /api/ingest
Content-Type: application/json

{
  "text": "Customer feedback text…",
  "source": "email | web_form | social_media",
  "author": "optional",
  "language": "az | en | ru (optional, auto-detected)"
}`}
        </pre>
      </div>
    </div>
  );
}
