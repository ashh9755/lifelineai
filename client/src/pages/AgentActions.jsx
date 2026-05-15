import { useEffect, useState } from 'react'
import { api } from '../api/api.js'

function PriorityDot({ score }) {
  const color = score >= 8 ? 'var(--red)' : score >= 5 ? 'var(--orange)' : 'var(--yellow)'
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:6 }}>
      <span style={{ width:8, height:8, borderRadius:'50%', background:color, display:'inline-block' }} />
      {score}
    </span>
  )
}

function ShortageFlag({ flag }) {
  if (!flag) return <span style={{ color:'var(--green)', fontSize:'var(--text-xs)', fontWeight:600 }}>OK</span>
  return <span style={{ color:'var(--red)', fontSize:'var(--text-xs)', fontWeight:600 }}>SHORTAGE</span>
}

function TableSkeleton() {
  return (
    <div className="table-skeleton">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="skeleton-row">
          <div className="skeleton-cell" />
          <div className="skeleton-cell" />
          <div className="skeleton-cell" />
          <div className="skeleton-cell" />
        </div>
      ))}
    </div>
  )
}

export default function AgentActions() {
  const [actions, setActions]     = useState([])
  const [medicines, setMedicines] = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(null)

  const fetchData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [a, m] = await Promise.all([api.agentActions(), api.medicines()])
      setActions(a)
      setMedicines(m)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    
    const handleSimulationComplete = () => {
      fetchData()
    }
    
    window.addEventListener('simulation-complete', handleSimulationComplete)
    return () => window.removeEventListener('simulation-complete', handleSimulationComplete)
  }, [])

  if (error) {
    return (
      <div>
        <div className="page-header">
          <div className="page-title">Agent Actions</div>
          <div className="page-sub">Rerouting recommendations and critical medicine stock status</div>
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
        <div className="page-title">Agent Actions</div>
        <div className="page-sub">Rerouting recommendations and critical medicine stock status</div>
      </div>

      {loading ? <div className="loading">Loading data…</div> : (
        <>
          <div className="card" style={{ marginBottom:'var(--space-6)' }}>
            <div className="card-title">Agent Rerouting Recommendations</div>
            {actions.length === 0
              ? <div className="empty">No agent actions recorded yet.</div>
              : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>District</th>
                        <th>Agent</th>
                        <th>Action Type</th>
                        <th>Recommendation</th>
                        <th>Recovery Days</th>
                        <th>Priority</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {actions.map((a, i) => (
                        <tr key={i} style={{
                          background: a.shortage_flag ? 'var(--red-dim)' : 'transparent',
                          borderColor: a.shortage_flag ? 'rgba(248,113,113,0.15)' : 'var(--border)'
                        }}>
                          <td>{a.district_name}</td>
                          <td style={{ color:'var(--text-muted)', fontSize:'var(--text-xs)' }}>{a.agent_name}</td>
                          <td>{a.action_type}</td>
                          <td style={{ maxWidth:280, color:'var(--text-muted)', fontSize:'var(--text-xs)' }}>{a.recommendation}</td>
                          <td style={{ textAlign:'center' }}>{a.estimated_recovery_days}</td>
                          <td><PriorityDot score={a.priority_score} /></td>
                          <td>
                            <span style={{
                              color: a.status === 'COMPLETED' ? 'var(--green)' : a.status === 'IN_PROGRESS' ? 'var(--teal)' : 'var(--text-muted)',
                              fontSize:'var(--text-xs)', fontWeight:600
                            }}>
                              {a.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            }
          </div>

          <div className="card">
            <div className="card-title">Critical Medicine Stock Levels</div>
            {medicines.length === 0
              ? <div className="empty">No critical medicine data found.</div>
              : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>District</th>
                        <th>Medicine</th>
                        <th>Days of Stock</th>
                        <th>Buffer After Disruption</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {medicines.map((m, i) => (
                        <tr key={i} style={{
                          background: m.shortage_flag ? 'var(--red-dim)' : m.near_shortage_flag ? 'var(--yellow-dim)' : 'transparent',
                          borderColor: m.shortage_flag ? 'rgba(248,113,113,0.15)' : m.near_shortage_flag ? 'rgba(251,191,36,0.15)' : 'var(--border)'
                        }}>
                          <td>{m.district_name}</td>
                          <td style={{ fontWeight:500 }}>{m.medicine_name}</td>
                          <td>
                            <span style={{
                              color: m.days_of_stock_remaining <= 3 ? 'var(--red)' :
                                     m.days_of_stock_remaining <= 7 ? 'var(--orange)' : 'var(--text)',
                              fontWeight:600
                            }}>
                              {m.days_of_stock_remaining}d
                            </span>
                          </td>
                          <td style={{ color:'var(--text-muted)' }}>{m.days_buffer}d</td>
                          <td><ShortageFlag flag={m.shortage_flag} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            }
          </div>
        </>
      )}
    </div>
  )
}