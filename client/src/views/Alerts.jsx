import { useEffect, useState, useCallback } from 'react';
import { api } from '../api.js';
import { useUi } from '../theme.jsx';
import { Icon } from '../icons.jsx';
import { fromNow, SOURCE_LABEL, LANG_LABEL } from '../format.js';

export default function Alerts() {
  const ui = useUi();
  const [rows, setRows] = useState([]);
  const [tab, setTab] = useState('open');
  const load = useCallback(() => api.get('/alerts?ack=' + tab).then(setRows), [tab]);
  useEffect(() => { load(); }, [load]);

  async function ack(id) { await api.post(`/alerts/${id}/ack`); ui.toast('success', 'Alert acknowledged'); load(); }

  return (
    <div className="stack">
      <div className="page-head"><div><h1>Negative-sentiment alerts</h1><p>Raised automatically when a score falls below the alert threshold.</p></div></div>

      <div style={{ display: 'flex', gap: 8 }}>
        {[['open', 'Open'], ['done', 'Resolved'], ['all', 'All']].map(([v, l]) => (
          <button key={v} className={'btn btn-sm' + (tab === v ? ' btn-primary' : '')} onClick={() => setTab(v)}>{l}</button>
        ))}
      </div>

      <div className="card pad">
        {rows.length === 0 ? <div className="empty">No {tab === 'open' ? 'open ' : ''}alerts. 🎉</div> :
          rows.map((a) => (
            <div className="list-row" key={a.id} style={{ alignItems: 'flex-start' }}>
              <span className="pill pill-negative" style={{ marginTop: 2 }}>{a.score.toFixed(2)}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 500 }}>{a.text}</div>
                <div className="muted" style={{ fontSize: 11.5, marginTop: 3 }}>
                  {SOURCE_LABEL[a.source]} · {LANG_LABEL[a.language]} · {a.category}{a.author ? ' · ' + a.author : ''} · {fromNow(a.created_at)}
                </div>
              </div>
              {a.acknowledged ? <span className="pill pill-positive"><Icon name="check" size={11} /> resolved</span>
                : <button className="btn btn-sm" onClick={() => ack(a.id)}><Icon name="check" size={14} /> Acknowledge</button>}
            </div>
          ))}
      </div>
    </div>
  );
}
