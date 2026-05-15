import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { Activity, Map, Bot, MessageSquare, Play, AlertTriangle } from 'lucide-react'
import Home from './pages/Home.jsx'
import Districts from './pages/Districts.jsx'
import AgentActions from './pages/AgentActions.jsx'
import GenieChat from './pages/GenieChat.jsx'
import Simulation from './pages/Simulation.jsx'

const nav = [
  { to: '/',           label: 'Risk Overview',    icon: Activity },
  { to: '/districts',  label: 'District Intel',   icon: Map },
  { to: '/agents',     label: 'Agent Actions',    icon: Bot },
  { to: '/chat',       label: 'Ask Lifeline AI',  icon: MessageSquare },
  { to: '/simulate',   label: 'Run Simulation',   icon: Play },
]

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <span className="brand-icon">
              <AlertTriangle size={20} />
            </span>
            <div>
              <div className="brand-title">Lifeline AI</div>
              <div className="brand-sub">Supply Chain Intelligence</div>
            </div>
          </div>
          <nav className="sidebar-nav">
            {nav.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
              >
                <Icon size={16} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-footer">
            <span className="badge-live">● LIVE</span>
            <span>Odisha, India · Dana 2024</span>
          </div>
        </aside>

        <main className="main-content">
          <Routes>
            <Route path="/"          element={<Home />} />
            <Route path="/districts" element={<Districts />} />
            <Route path="/agents"    element={<AgentActions />} />
            <Route path="/chat"      element={<GenieChat />} />
            <Route path="/simulate"  element={<Simulation />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
