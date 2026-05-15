const BASE = '/api'

async function get(path) {
  const r = await fetch(`${BASE}${path}`)
  if (!r.ok) {
    const error = new Error(`API error: ${r.status}`)
    error.status = r.status
    throw error
  }
  return r.json()
}

async function post(path, body) {
  const r = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  if (!r.ok) {
    const error = new Error(`API error: ${r.status}`)
    error.status = r.status
    throw error
  }
  return r.json()
}

export const api = {
  kpis:            () => get('/kpis'),
  trend:           () => get('/trend'),
  districts:       () => get('/districts'),
  events:          () => get('/events'),
  agentActions:    () => get('/agent-actions'),
  medicines:       () => get('/medicines'),
  tierDistrib:     () => get('/tier-distribution'),
  genieAsk:        (body) => post('/genie/ask', body),
  geniePoll:       (body) => post('/genie/poll', body),
  simulate:        (body) => post('/simulate', body),
}
