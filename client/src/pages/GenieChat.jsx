import { useState, useRef, useEffect } from 'react'
import { api } from '../api/api.js'
import { Send } from 'lucide-react'

const STARTERS = [
  'Which districts are at highest shortage risk right now?',
  'Why is Kendrapara marked RED?',
  'What agent actions were recommended during Dana?',
  'Which critical medicines have the lowest stock remaining?',
  'How many disruption events occurred in October 2024?',
  'What is the average shortage probability across all districts?',
]

function TypingIndicator() {
  return (
    <div className="chat-bubble ai typing">
      <span className="typing-dots">
        <span className="dot" />
        <span className="dot" />
        <span className="dot" />
      </span>
    </div>
  )
}

function QueryResultTable({ query }) {
  if (!query?.columns || !query?.rows) return null
  
  return (
    <div className="query-result-table">
      <table>
        <thead>
          <tr>
            {query.columns.map((col, i) => (
              <th key={i}>{col}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {query.rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell !== null ? String(cell) : '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function extractAnswer(response) {
  if (!response) return null
  if (response.status === 'COMPLETED' || response.status === 'EXECUTING_QUERY') {
    const attachments = response.attachments || []
    for (const att of attachments) {
      if (att.text?.content) return { type: 'text', content: att.text.content }
      if (att.query?.description) {
        return {
          type: 'query',
          content: att.query.description,
          data: {
            columns: att.query.result?.columns || [],
            rows: att.query.result?.rows || []
          }
        }
      }
    }
    if (response.content) return { type: 'text', content: response.content }
  }
  if (response.content) return { type: 'text', content: response.content }
  if (['SUBMITTED','FILTERING_CONTEXT','ASKING_AI'].includes(response.status)) return null
  return { type: 'json', content: JSON.stringify(response, null, 2) }
}

export default function GenieChat() {
  const [messages, setMessages]     = useState([
    { role:'ai', text:'Hello! I\'m Lifeline AI. Ask me anything about supply chain risks, district alerts, or medicine stock levels across Odisha.' }
  ])
  const [input, setInput]           = useState('')
  const [loading, setLoading]       = useState(false)
  const bottomRef                   = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior:'smooth' })
  }, [messages])

  async function pollUntilDone(conversationId, messageId, attempt = 0) {
    if (attempt > 20) return { type: 'text', content: '⚠️ Response timed out. Please try again.' }
    const res = await api.geniePoll({ conversation_id: conversationId, message_id: messageId })
    const answer = extractAnswer(res)
    if (answer) return answer
    await new Promise(r => setTimeout(r, 1500))
    return pollUntilDone(conversationId, messageId, attempt + 1)
  }

  async function send(question) {
    const q = question || input.trim()
    if (!q || loading) return
    setInput('')
    setMessages(prev => [...prev, { role:'user', text:q }])
    setLoading(true)
    setMessages(prev => [...prev, { role:'ai', text:null, typing:true }])

    try {
      const initial = await api.genieAsk({ question: q })
      const conversationId = initial.conversation_id
      const messageId      = initial.message_id

      const answer = await pollUntilDone(conversationId, messageId)

      setMessages(prev => {
        const next = [...prev]
        next[next.length - 1] = { role:'ai', text: answer.content, type: answer.type, data: answer.data }
        return next
      })
    } catch (err) {
      setMessages(prev => {
        const next = [...prev]
        next[next.length - 1] = { role:'ai', text:`⚠️ Error: ${err.message}` }
        return next
      })
    } finally {
      setLoading(false)
    }
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Ask Lifeline AI</div>
        <div className="page-sub">Powered by Databricks Genie · Lifeline AI — Supply Chain Intelligence</div>
      </div>

      <div className="card chat-shell">
        {messages.length === 1 && (
          <div className="starter-chips">
            {STARTERS.map((s, i) => (
              <button key={i} className="chip" onClick={() => send(s)}>{s}</button>
            ))}
          </div>
        )}

        <div className="chat-messages">
          {messages.map((m, i) => (
            <div key={i} className={`chat-bubble ${m.role}${m.typing ? ' typing' : ''}`}>
              {m.typing ? <TypingIndicator /> : m.type === 'query' ? <QueryResultTable query={m.data} /> : m.text}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="chat-input-row">
          <textarea
            className="chat-input"
            rows={1}
            placeholder="Ask about districts, medicines, agent actions…"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            disabled={loading}
          />
          <button
            className="btn btn-primary"
            onClick={() => send()}
            disabled={loading || !input.trim()}
            aria-label="Send message"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}