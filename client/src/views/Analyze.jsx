import { useState } from 'react';
import { api } from '../api.js';
import { useUi } from '../theme.jsx';
import { Icon } from '../icons.jsx';
import { SENTIMENT, scoreColor, LANG_LABEL } from '../format.js';

const EXAMPLES = [
  'The new app is fast and the quality is excellent, I love it!',
  'Xidmət bərbad idi, dəstək kobud və qiymət baha. Narazıyam.',
  'Ужасное приложение, постоянно баг и ошибка, очень медленно.',
];

export default function Analyze() {
  const ui = useUi();
  const [text, setText] = useState('');
  const [source, setSource] = useState('web_form');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  async function analyze() {
    if (!text.trim()) return;
    setBusy(true);
    try { setResult(await api.post('/analyze', { text })); }
    catch (e) { ui.toast('error', 'Analyze failed', e.message); }
    finally { setBusy(false); }
  }
  async function save() {
    if (!text.trim()) return;
    const r = await api.post('/ingest', { text, source });
    ui.toast(r.alert ? 'warn' : 'success', r.alert ? 'Saved — alert raised' : 'Saved to feedback', `${r.label} (${r.score})`);
    setText(''); setResult(null);
  }

  return (
    <div className="stack">
      <div className="page-head"><div><h1>Live analyze</h1><p>Run the sentiment + keyword model on any text. Auto-detects AZ / EN / RU.</p></div></div>

      <div className="grid-2" style={{ gridTemplateColumns: '1fr 1fr', alignItems: 'start' }}>
        <div className="card pad">
          <label className="field-label">Feedback text</label>
          <textarea className="textarea" style={{ minHeight: 140 }} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste a customer review in any of the supported languages…" />
          <div style={{ display: 'flex', gap: 6, margin: '8px 0', flexWrap: 'wrap' }}>
            {EXAMPLES.map((ex, i) => <button key={i} className="btn btn-sm btn-ghost" style={{ fontSize: 11 }} onClick={() => setText(ex)}>Example {LANG_LABEL[['en', 'az', 'ru'][i]]}</button>)}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 }}>
            <select className="select" style={{ width: 'auto' }} value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="web_form">Web form</option><option value="email">Email</option><option value="social_media">Social media</option>
            </select>
            <button className="btn btn-primary" disabled={busy} onClick={analyze}><Icon name="bolt" size={15} /> Analyze</button>
            <button className="btn" disabled={!result} onClick={save}>Save to feedback</button>
          </div>
        </div>

        <div className="card pad">
          {!result ? <div className="empty">Run an analysis to see results.</div> : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span className="pill pill-soft">{LANG_LABEL[result.language]}</span>
                <span className={'pill pill-' + result.label} style={{ height: 26, fontSize: 13 }}>{SENTIMENT[result.label].label}</span>
                <span className="pill pill-soft" style={{ height: 26 }}>{result.category}</span>
              </div>

              <div style={{ marginTop: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)', marginBottom: 5 }}>
                  <span>Negative</span><span>Neutral</span><span>Positive</span>
                </div>
                <div style={{ position: 'relative', height: 12, borderRadius: 99, background: 'linear-gradient(90deg, var(--neg), var(--neu), var(--pos))' }}>
                  <div style={{ position: 'absolute', left: `${result.score * 100}%`, top: -3, transform: 'translateX(-50%)', width: 18, height: 18, borderRadius: 99, background: 'var(--paper)', border: `3px solid ${scoreColor(result.score)}`, boxShadow: 'var(--shadow)' }} />
                </div>
                <div style={{ textAlign: 'center', marginTop: 12, fontFamily: 'var(--fd)', fontSize: 32, fontWeight: 800, color: scoreColor(result.score) }}>{result.score.toFixed(3)}</div>
                <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--muted)' }}>sentiment score (0 = negative, 1 = positive)</div>
                {result.score < 0.3 && <div style={{ marginTop: 10, textAlign: 'center', color: 'var(--neg)', fontWeight: 600, fontSize: 12.5 }}><Icon name="alert" size={14} /> Below threshold — would raise an alert</div>}
              </div>

              <div style={{ marginTop: 18 }}>
                <div className="eyebrow" style={{ marginBottom: 8 }}>Keywords</div>
                <div className="kw-cloud">{result.keywords.map((k) => <span key={k.word} className="kw">{k.word}</span>)}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
