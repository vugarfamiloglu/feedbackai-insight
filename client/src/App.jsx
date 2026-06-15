import { useState, useEffect } from 'react';
import { Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { Icon } from './icons.jsx';
import { useUi } from './theme.jsx';
import { api } from './api.js';
import Toaster from './components/Toaster.jsx';
import ConfirmModal from './components/ConfirmModal.jsx';
import Dashboard from './views/Dashboard.jsx';
import Feedback from './views/Feedback.jsx';
import Analyze from './views/Analyze.jsx';
import Alerts from './views/Alerts.jsx';
import Sources from './views/Sources.jsx';
import Settings from './views/Settings.jsx';
import Logs from './views/Logs.jsx';

const NAV = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', group: 'Overview' },
  { to: '/feedback', label: 'Feedback', icon: 'feedback', group: 'Insights' },
  { to: '/analyze', label: 'Live Analyze', icon: 'analyze', group: 'Insights' },
  { to: '/alerts', label: 'Alerts', icon: 'alerts', group: 'Insights', badge: true },
  { to: '/sources', label: 'Sources', icon: 'sources', group: 'Collect' },
  { to: '/settings', label: 'Settings', icon: 'settings', group: 'System' },
  { to: '/logs', label: 'System Log', icon: 'logs', group: 'System' },
];
const TITLES = {
  '/': ['Overview', 'Dashboard'], '/feedback': ['Insights', 'Feedback'], '/analyze': ['Insights', 'Live Analyze'],
  '/alerts': ['Insights', 'Alerts'], '/sources': ['Collect', 'Feedback Sources'], '/settings': ['System', 'Settings'], '/logs': ['System', 'System Log'],
};

export default function App() {
  const ui = useUi();
  const loc = useLocation();
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem('fa-collapsed') === '1'; } catch { return false; } });
  const [alertsOpen, setAlertsOpen] = useState(0);

  const toggleCollapse = () => setCollapsed((c) => { const n = !c; try { localStorage.setItem('fa-collapsed', n ? '1' : '0'); } catch {} return n; });

  useEffect(() => {
    const tick = () => api.get('/dashboard').then((d) => setAlertsOpen(d.kpis.alerts_open)).catch(() => {});
    tick();
    const id = setInterval(tick, 20000);
    return () => clearInterval(id);
  }, [loc.pathname]);

  const [crumb, title] = TITLES[loc.pathname] || ['FeedbackAI', 'FeedbackAI Insight'];
  const groups = [...new Set(NAV.map((n) => n.group))];

  return (
    <div className={'app' + (collapsed ? ' collapsed' : '')}>
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark"><Icon name="analyze" size={19} /></span>
          <div className="brand-text"><div className="brand-word">FeedbackAI</div><div className="brand-sub">INSIGHT</div></div>
        </div>
        <nav style={{ flex: 1, overflowY: 'auto' }}>
          {groups.map((g) => (
            <div key={g}>
              <div className="nav-label">{g}</div>
              {NAV.filter((n) => n.group === g).map((n) => (
                <NavLink key={n.to} to={n.to} end={n.to === '/'} data-tip={n.label} className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
                  <Icon name={n.icon} />
                  <span className="label" style={{ flex: 1 }}>{n.label}</span>
                  {n.badge && alertsOpen > 0 && <span className="badge label">{alertsOpen}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <button className="side-switch" onClick={toggleCollapse} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          <span className="switch-label">Collapse</span>
          <span className={'switch' + (collapsed ? ' on' : '')}><span className="knob" /></span>
        </button>
      </aside>

      <div className="main">
        <header className="topbar">
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <span className="crumb">{crumb}</span><span className="ttitle">{title}</span>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
            <NavLink to="/analyze" className="btn btn-primary"><Icon name="bolt" size={16} /> Analyze feedback</NavLink>
            <button className="icon-btn" onClick={ui.toggleTheme} title="Toggle theme"><Icon name={ui.theme === 'dark' ? 'sun' : 'moon'} size={17} /></button>
          </div>
        </header>
        <main className="work">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/feedback" element={<Feedback />} />
            <Route path="/analyze" element={<Analyze />} />
            <Route path="/alerts" element={<Alerts />} />
            <Route path="/sources" element={<Sources />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/logs" element={<Logs />} />
          </Routes>
        </main>
      </div>

      <Toaster />
      <ConfirmModal />
    </div>
  );
}
