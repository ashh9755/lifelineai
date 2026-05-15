import { useEffect, useState } from 'react'
import { api } from '../api/api.js'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, Cell
} from 'recharts'

const TIER_COLORS = { RED:'#f87171', ORANGE:'#fb923c', YELLOW:'#fbbf24', GREEN:'#4ade80' }
const LINE_COLORS = ['#2dd4bf','#f87171','#fb923c','#fbbf24','#a78bfa']

function KPI({ label, value, color }) {
  return (
    <div className="kpi-card">
      <div className="kpi-label">{label}</div>
      <div className={`kpi-value ${color || ''}`}>{value ?? '—'}</div>
    </div>
  )
}

function KPISkeleton() {
  return (
    <div className="kpi-card">
      <div className="skeleton-label" />
      <div className="skeleton-value" />
    </div>
  )
}

function ChartSkeleton() {
  return (
    <div className="chart-skeleton">
      <div className="skeleton-bars">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="skeleton-bar" style={{ height: `${30 + Math.random() * 150}px` }} />
        ))}
      </div>
    </div>
  )
}

export default function Home() {
  const [kpis, setKpis]   = useState(null)
  const [trend, setTrend] = useState([])
  const [tiers, setTiers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    Promise.all([api.kpis(), api.trend(), api.tierDistrib()])
      .then(([k, t, td]) => {
        setKpis(k)
        const map = {}
        t.forEach(({ date, district_name, probability }) => {
          if (!map[date]) map[date] = { date }
          map[date][district_name] = probability
        })
        setTrend(Object.values(map))
        const mmap = {}
        td.forEach(({ month, risk_tier, district_count }) => {
          if (!mmap[month]) mmap[month] = { month }
          mmap[month][risk_tier] = district_count
        })
        setTiers(Object.values(mmap))
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const districts = trend.length > 0
    ? Object.keys(trend[0]).filter(k => k !== 'date')
    : []

  if (error) {
    return (
      <div className="page-header">
        <div className="page-title">Risk Overview</div>
        <div className="error-state">
          <span>⚠️ Failed to load data: {error}</span>
          <button className="btn btn-ghost" onClick={() => window.location.reload()}>Retry</button>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <div className="page-title">Risk Overview</div>
          <div className="page-sub">Cyclone Dana · Odisha, India · Oct 2024</div>
        </div>
        <div className="kpi-grid">
          <KPISkeleton />
          <KPISkeleton />
          <KPISkeleton />
          <KPISkeleton />
        </div>
        <div className="grid-2">
          <div className="card">
            <div className="card-title">Shortage Probability Trend — Dana Window</div>
            <ChartSkeleton />
          </div>
          <div className="card">
            <div className="card-title">Risk Tier Distribution by Month</div>
            <ChartSkeleton />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Risk Overview</div>
        <div className="page-sub">Cyclone Dana · Odisha, India · Oct 2024</div>
      </div>

      <div className="kpi-grid">
        <KPI label="RED Alert Districts"     value={kpis?.red_districts}                 color="red" />
        <KPI label="Peak Shortage Prob."     value={kpis ? `${kpis.peak_probability}%` : '—'} color="red" />
        <KPI label="Avg Shortage Prob."      value={kpis ? `${kpis.avg_probability}%` : '—'}  color="orange" />
        <KPI label="Districts Monitored"     value={kpis?.total_districts}               color="teal" />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Shortage Probability Trend — Dana Window</div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top:4, right:16, bottom:0, left:-20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" tick={{ fontSize:11, fill:'#8a9099' }} />
                <YAxis domain={[0,1]} tick={{ fontSize:11, fill:'#8a9099' }} tickFormatter={v=>`${(v*100).toFixed(0)}%`} />
                <Tooltip
                  contentStyle={{ background:'#1a1e21', border:'1px solid rgba(255,255,255,0.1)', borderRadius:8, fontSize:12 }}
                  formatter={(v)=>`${(v*100).toFixed(1)}%`}
                />
                <Legend wrapperStyle={{ fontSize:12, color:'#8a9099' }} />
                {districts.map((d, i) => (
                  <Line key={d} type="monotone" dataKey={d} stroke={LINE_COLORS[i % LINE_COLORS.length]} dot={false} strokeWidth={2} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Risk Tier Distribution by Month</div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tiers} margin={{ top:4, right:16, bottom:0, left:-20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" tick={{ fontSize:11, fill:'#8a9099' }} />
                <YAxis tick={{ fontSize:11, fill:'#8a9099' }} />
                <Tooltip contentStyle={{ background:'#1a1e21', border:'1px solid rgba(255,255,255,0.1)', borderRadius:8, fontSize:12 }} />
                <Legend wrapperStyle={{ fontSize:12, color:'#8a9099' }} />
                {['RED','ORANGE','YELLOW','GREEN'].map(t => (
                  <Bar key={t} dataKey={t} stackId="a" fill={TIER_COLORS[t]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}