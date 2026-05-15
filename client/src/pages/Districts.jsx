import { useEffect, useState } from 'react'
import { api } from '../api/api.js'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell
} from 'recharts'

const TIER_COLORS = { RED:'#f87171', ORANGE:'#fb923c', YELLOW:'#fbbf24', GREEN:'#4ade80' }

function TierBadge({ tier }) {
  return <span className={`tier ${tier}`}>{tier}</span>
}

function ChartSkeleton() {
  return (
    <div className="chart-skeleton">
      <div className="skeleton-bars">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="skeleton-bar" style={{ height: `${50 + Math.random() * 150}px` }} />
        ))}
      </div>
    </div>
  )
}

export default function Districts() {
  const [districts, setDistricts] = useState([])
  const [events, setEvents]       = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(null)
  const [selectedDistrict, setSelectedDistrict] = useState('All')

  useEffect(() => {
    Promise.all([api.districts(), api.events()])
      .then(([d, e]) => { setDistricts(d); setEvents(e) })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const districtOptions = ['All', ...districts.map(d => d.district_name)]

  const filteredDistricts = selectedDistrict === 'All'
    ? districts
    : districts.filter(d => d.district_name === selectedDistrict)

  const filteredEvents = selectedDistrict === 'All'
    ? events
    : events.filter(e => e.district_name === selectedDistrict)

  if (error) {
    return (
      <div>
        <div className="page-header">
          <div className="page-title">District Intelligence</div>
          <div className="page-sub">Risk ranking and disruption events across Odisha</div>
        </div>
        <div className="error-state">
          <span>⚠️ Failed to load data: {error}</span>
          <button className="btn btn-ghost" onClick={() => window.location.reload()}>Retry</button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-title">District Intelligence</div>
        <div className="page-sub">Risk ranking and disruption events across Odisha</div>
      </div>

      {loading ? <div className="loading">Loading data…</div> : (
        <>
          <div style={{ marginBottom: 'var(--space-4)', display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
            <label style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>Filter by district:</label>
            <select
              value={selectedDistrict}
              onChange={e => setSelectedDistrict(e.target.value)}
              style={{
                background: 'var(--surface-2)',
                border: '1px solid var(--border-bright)',
                borderRadius: 'var(--radius-md)',
                padding: 'var(--space-2) var(--space-3)',
                fontSize: 'var(--text-sm)',
                color: 'var(--text)'
              }}
            >
              {districtOptions.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-title">Top At-Risk Districts — Dana Window</div>
              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={filteredDistricts}
                    layout="vertical"
                    margin={{ top:4, right:16, bottom:0, left:80 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                    <XAxis type="number" domain={[0,1]} tick={{ fontSize:11, fill:'#8a9099' }} tickFormatter={v=>`${(v*100).toFixed(0)}%`} />
                    <YAxis type="category" dataKey="district_name" tick={{ fontSize:11, fill:'#8a9099' }} width={80} />
                    <Tooltip
                      contentStyle={{ background:'#1a1e21', border:'1px solid rgba(255,255,255,0.1)', borderRadius:8, fontSize:12 }}
                      formatter={(v) => `${(v*100).toFixed(1)}%`}
                    />
                    <Bar dataKey="avg_probability" radius={[0,4,4,0]}>
                      {filteredDistricts.map((d, i) => (
                        <Cell key={i} fill={TIER_COLORS[d.peak_tier] || '#2dd4bf'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-title">District Risk Summary</div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>District</th>
                      <th>Avg Probability</th>
                      <th>Peak Tier</th>
                      <th>Alert Days</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDistricts.map((d, i) => (
                      <tr key={i}>
                        <td>{d.district_name}</td>
                        <td>{(d.avg_probability * 100).toFixed(1)}%</td>
                        <td><TierBadge tier={d.peak_tier} /></td>
                        <td>{d.alert_days}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-title">Disruption Events Detected by Agent</div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>District</th>
                    <th>Type</th>
                    <th>Severity</th>
                    <th>Shortage Prob.</th>
                    <th>Trigger Signals</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEvents.map((e, i) => (
                    <tr key={i}>
                      <td style={{ whiteSpace:'nowrap' }}>{e.event_date}</td>
                      <td>{e.district_name}</td>
                      <td>{e.disruption_type}</td>
                      <td><TierBadge tier={e.severity} /></td>
                      <td>{e.shortage_probability != null ? `${(e.shortage_probability*100).toFixed(1)}%` : '—'}</td>
                      <td style={{ maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', color:'var(--text-muted)' }}>{e.trigger_signals}</td>
                      <td><span style={{ color: e.status === 'ACTIVE' ? 'var(--red)' : 'var(--green)', fontSize:'var(--text-xs)', fontWeight:600 }}>{e.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}