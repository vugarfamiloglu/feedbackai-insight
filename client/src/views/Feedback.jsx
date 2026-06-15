import { useEffect, useState, useCallback } from 'react';
import { api } from '../api.js';
import { useUi } from '../theme.jsx';
import { Icon } from '../icons.jsx';
import ResizableTable from '../components/ResizableTable.jsx';
import { fmtDateTime, SENTIMENT, SOURCE_LABEL, LANG_LABEL } from '../format.js';

export default function Feedback() {
  const ui = useUi();
  const [rows, setRows] = useState([]);
  const [f, setF] = useState({ label: 'all', category: 'all', language: 'all', source: 'all', q: '' });

  const load = useCallback(() => {
    const p = new URLSearchParams(Object.entries(f).filter(([, v]) => v && v !== 'all'));
    api.get('/feedback?' + p.toString()).then(setRows);
  }, [f]);
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]);

  async function remove(id) {
    const ok = await ui.askConfirm({ title: 'Delete feedback?', message: 'This entry will be removed.', confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    await api.del('/feedback/' + id); ui.toast('info', 'Deleted'); load();
  }

  const columns = [
    { key: 'text', header: 'Feedback', width: 360, render: (r) => (
      <div><div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.text}</div>
        {r.keywords?.length > 0 && <div style={{ display: 'flex', gap: 4, marginTop: 3 }}>{r.keywords.slice(0, 4).map((k) => <span key={k.word} className="pill pill-soft" style={{ height: 17, fontSize: 9.5 }}>{k.word}</span>)}</div>}
        {r.author && <span className="muted" style={{ fontSize: 11 }}>— {r.author}</span>}</div>
    ) },
    { key: 'source', header: 'Source', width: 110, render: (r) => SOURCE_LABEL[r.source] || r.source },
    { key: 'lang', header: 'Lang', width: 70, render: (r) => <span className="pill pill-soft">{LANG_LABEL[r.language] || r.language}</span> },
    { key: 'cat', header: 'Category', width: 100, render: (r) => r.category },
    { key: 'sent', header: 'Sentiment', width: 130, render: (r) => (
      <span className={'pill pill-' + r.sentiment_label}><span className="num">{r.sentiment_score.toFixed(2)}</span> {SENTIMENT[r.sentiment_label].label}</span>
    ) },
    { key: 'date', header: 'When', width: 130, render: (r) => <span className="num muted">{fmtDateTime(r.created_at)}</span> },
    { key: 'act', header: '', width: 50, align: 'center', render: (r) => (
      <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={(e) => { e.stopPropagation(); remove(r.id); }}><Icon name="trash" size={14} /></button>
    ) },
  ];

  const sel = (key, opts) => (
    <select className="select" style={{ width: 'auto' }} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })}>
      {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );

  return (
    <div className="stack">
      <div className="page-head"><div><h1>Feedback</h1><p>{rows.length} item(s) · drag column edges to resize.</p></div></div>
      <div className="card pad" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--faint)' }}><Icon name="search" size={16} /></span>
          <input className="input" style={{ paddingLeft: 36 }} placeholder="Search feedback…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        </div>
        {sel('label', [['all', 'All sentiment'], ['positive', 'Positive'], ['neutral', 'Neutral'], ['negative', 'Negative']])}
        {sel('category', [['all', 'All categories'], ['product', 'Product'], ['service', 'Service'], ['pricing', 'Pricing'], ['general', 'General']])}
        {sel('language', [['all', 'All languages'], ['az', 'Azərbaycan'], ['en', 'English'], ['ru', 'Русский']])}
        {sel('source', [['all', 'All sources'], ['email', 'Email'], ['web_form', 'Web form'], ['social_media', 'Social media']])}
      </div>
      <div className="card"><ResizableTable columns={columns} rows={rows} rowKey={(r) => r.id} storageKey="feedback" /></div>
    </div>
  );
}
