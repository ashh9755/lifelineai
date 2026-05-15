import { useState, useEffect } from 'react'
import { api } from '../api/api.js'
import { Play, CheckCircle } from 'lucide-react'

const DISTRICTS   = ['Kendrapara','Balasore','Bhadrak','Jagatsinghpur','Puri','Cuttack','Khordha']
const DISRUPTIONS = ['Cyclone','Flood','Road Block','Supplier Delay','Port Closure']
const SEVERITIES  = ['YELLOW','ORANGE','RED']

export default function Simulation() {
  const [form, setForm]       = useState({ district:'Kendrapara', disruption_type:'Cyclone', severity:'RED' })
  const [result, setResult]   = useState(null)
  const [loading, setLoading] = useState(false)
  const [log, setLog]         = useState([])

  function update(key, val) { setForm(prev => ({ ...prev, [key]: val })) }

  async function run() {
    setLoading(true)
    setResult(null)
    setLog([])

    const steps = [
      '🔍 Disruption Detector Agent scanning signals…',
      '📊 Shortage Risk Model running predictions…',
      '🚛 Rerouting Recommender generating actions…',
      '✅ Simulation complete.',
    ]

    for (let i = 0; i < steps.length; i++) {
      await new Promise(r => setTimeout(r, 900))
      setLog(prev => [...prev, steps[i]])
    }

    try {
      const res = await api.simulate(form)
      setResult(res)
      window.dispatchEvent(new CustomEvent('simulation-complete'))
    } catch (err) {
      setResult({ error: err.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Run Simulation</div>
        <div className="page-sub">Trigger a disruption scenario and watch all 3 agents respond</div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Scenario Configuration</div>
          <div className="sim-form">
            <div className="form-group">
              <label>District</label>
              <select value={form.district} onChange={e => update('district', e.target.value)}>
                {DISTRICTS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Disruption Type</label>
              <select value={form.disruption_type} onChange={e => update('disruption_type', e.target.value)}>
                {DISRUPTIONS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Severity</label>
              <select value={form.severity} onChange={e => update('severity', e.target.value)}>
                {SEVERITIES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <button className="btn btn-primary" onClick={run} disabled={loading} style={{ alignSelf:'flex-start' }}>
              <Play size={16} />
              {loading ? 'Running…' : 'Run Simulation'}
            </button>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Agent Execution Log</div>
          {log.length === 0 && !result && (
            <div className="empty">Configure a scenario and press Run to begin.</div>
          )}
          <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-3)' }}>
            {log.map((entry, i) => (
              <div key={i} style={{ fontSize:'var(--text-sm)', color: entry.startsWith('✅') ? 'var(--green)' : 'var(--text-muted)', display:'flex', alignItems:'center', gap:'var(--space-2)' }}>
                {entry}
              </div>
            ))}
          </div>

          {result && !result.error && (
            <div className="sim-result" style={{ marginTop:'var(--space-6)' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'var(--space-2)', marginBottom:'var(--space-2)', fontWeight:700 }}>
                <CheckCircle size={16} /> Simulation Dispatched
              </div>
              <div style={{ opacity:0.85 }}>{result.message}</div>
              <div style={{ marginTop:'var(--space-2)', fontSize:'var(--text-xs)', opacity:0.6 }}>{result.timestamp}</div>
            </div>
          )}

          {result?.error && (
            <div style={{ marginTop:'var(--space-4)', padding:'var(--space-3)', background:'var(--red-dim)', border:'1px solid rgba(248,113,113,0.2)', borderRadius:'var(--radius-md)', fontSize:'var(--text-sm)', color:'var(--red)' }}>
              ⚠️ {result.error}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-title">What This Simulation Does</div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))', gap:'var(--space-4)' }}>
          {[
            { label:'Step 1', title:'Disruption Detector', desc:'Scans weather signals, historical patterns, and road network data to classify the event.' },
            { label:'Step 2', title:'Shortage Risk Model',  desc:'Runs the ML model on the affected district to compute 7-day shortage probability.' },
            { label:'Step 3', title:'Rerouting Recommender', desc:'Identifies alternative supplier routes and generates priority-ranked action recommendations.' },
          ].map((s, i) => (
            <div key={i} style={{ background:'var(--surface-2)', border:'1px solid var(--border)', borderRadius:'var(--radius-md)', padding:'var(--space-4)' }}>
              <div style={{ fontSize:'var(--text-xs)', color:'var(--teal)', fontWeight:600, marginBottom:'var(--space-1)', textTransform:'uppercase', letterSpacing:'.06em' }}>{s.label}</div>
              <div style={{ fontWeight:600, marginBottom:'var(--space-2)', fontSize:'var(--text-sm)' }}>{s.title}</div>
              <div style={{ fontSize:'var(--text-xs)', color:'var(--text-muted)', lineHeight:1.6 }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}