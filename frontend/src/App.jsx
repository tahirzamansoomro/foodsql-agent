import { useCallback, useEffect, useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import './App.css'

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'
const REFRESH_INTERVAL_MS = 10_000
const CHART_COLORS = ['#ffb454', '#2dd4bf', '#8b9bff', '#f472b6', '#60a5fa']

const SUGGESTIONS = [
  'How many orders are there?',
  'Show the top 5 restaurants by order count.',
  'What is the average order amount?',
]

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: 'grid' },
  { id: 'orders', label: 'Order analytics', icon: 'chart' },
  { id: 'ai-assistant', label: 'SQL assistant', icon: 'spark' },
]

/* ---------- Helpers ---------- */

const currencyFormatter = new Intl.NumberFormat('en-PK', {
  style: 'currency',
  currency: 'PKR',
  maximumFractionDigits: 0,
})

const formatCurrency = (amount) => currencyFormatter.format(amount ?? 0)
const formatNumber = (value) => Number(value ?? 0).toLocaleString()
const formatMs = (value) => (value != null ? `${Number(value).toFixed(0)} ms` : 'N/A')

const formatDate = (value) => {
  if (!value) return 'Not available'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })
}

/* ---------- Icons ---------- */

const ICON_PATHS = {
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  refresh: 'M20 11a8 8 0 10-2.3 5.7M20 4v7h-7',
  orders: 'M6 3h12l1 5H5zM5 8h14v13H5zM9 12h6',
  money: 'M12 3v18M16 7.5C16 6 14.2 5 12 5s-4 1-4 2.8S9.6 10.5 12 11s4 1.4 4 3.2S14.2 18 12 18s-4-1.2-4-2.8',
  average: 'M4 19h16M7 16V9M12 16V5M17 16v-4',
  status: 'M5 12l4.5 4.5L19 7',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  send: 'M4 12l16-8-6 16-3-7z',
}

function Icon({ name, size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  )
}

/* ---------- Small components ---------- */

function StatusDot({ offline = false }) {
  return <span className={`status-dot ${offline ? 'is-offline' : ''}`} aria-hidden="true" />
}

function SectionHeading({ title, description, aside }) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {aside}
    </div>
  )
}

function Sidebar({ activeSection, offline }) {
  return (
    <aside className="sidebar">
      <a className="brand" href="#overview" aria-label="FoodSQL-Agent home">
        <span className="brand-mark">FS</span>
        <span className="brand-copy">
          <strong>FoodSQL-Agent</strong>
          <small>Analytics platform</small>
        </span>
      </a>

      <nav className="nav" aria-label="Dashboard sections">
        {NAV_ITEMS.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={`nav-link ${activeSection === item.id ? 'is-active' : ''}`}
            aria-current={activeSection === item.id ? 'true' : undefined}
          >
            <Icon name={item.icon} />
            {item.label}
          </a>
        ))}
      </nav>

      <div className="sidebar-footer">
        <StatusDot offline={offline} />
        <div>
          <strong>{offline ? 'API offline' : 'Local development'}</strong>
          <small>Final year project</small>
        </div>
      </div>
    </aside>
  )
}

function MetricCard({ label, value, note, icon, tone, loading }) {
  return (
    <article className="metric-card">
      <div className="metric-head">
        <span>{label}</span>
        <span className={`metric-icon tone-${tone}`}>
          <Icon name={icon} />
        </span>
      </div>
      <p className={`metric-value ${loading ? 'is-loading' : ''}`}>{loading ? '—' : value}</p>
      <p className="metric-note">{note}</p>
    </article>
  )
}

function StatusChart({ data, total, loading }) {
  if (loading) return <p className="empty-state">Loading order analytics…</p>
  if (!data.length) return <p className="empty-state">No order status data available.</p>

  return (
    <div className="chart-layout">
      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="64%"
              outerRadius="90%"
              paddingAngle={3}
              stroke="none"
            >
              {data.map((item, index) => (
                <Cell key={item.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value, name) => [`${formatNumber(value)} orders`, name]}
              contentStyle={{
                background: '#1a2335',
                border: '1px solid #2b3a57',
                borderRadius: 10,
                color: '#e9edf5',
                fontSize: 12,
              }}
              itemStyle={{ color: '#e9edf5' }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="chart-center">
          <strong>{formatNumber(total)}</strong>
          <span>Total orders</span>
        </div>
      </div>

      <ul className="chart-legend">
        {data.map((item, index) => {
          const percentage = total ? (item.value / total) * 100 : 0
          return (
            <li className="legend-item" key={item.name}>
              <span
                className="legend-dot"
                style={{ background: CHART_COLORS[index % CHART_COLORS.length] }}
              />
              <span className="legend-name">{item.name}</span>
              <span className="legend-value">
                {formatNumber(item.value)} <small>{percentage.toFixed(1)}%</small>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function SystemPanel({ analytics, error, lastUpdated }) {
  const rows = [
    ['Backend API', error ? 'Disconnected' : 'FoodSQL API'],
    ['Database', 'DuckDB'],
    ['Data source', 'Simulated events'],
    ['Latest order', formatDate(analytics?.latest_order_time)],
    ['Last dashboard update', lastUpdated ? lastUpdated.toLocaleTimeString() : 'Pending'],
  ]

  return (
    <article className="panel">
      <div className="panel-header">
        <div>
          <h3>System information</h3>
          <p>Application and data connections</p>
        </div>
      </div>

      <div className={`system-status ${error ? 'is-offline' : ''}`}>
        <StatusDot offline={!!error} />
        <div>
          <strong>{error ? 'Connection unavailable' : 'System operational'}</strong>
          <small>Backend connectivity</small>
        </div>
      </div>

      <dl className="info-list">
        {rows.map(([term, value]) => (
          <div className="info-row" key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}

function AgentResult({ result }) {
  const { columns, rows } = result
  const hasTable = columns && rows

  return (
    <div className="agent-result" aria-live="polite">
      <div className="result-heading">
        <h3>Query result</h3>
        <span className={`result-badge ${result.success ? 'is-success' : 'is-failed'}`}>
          {result.success ? 'Successful' : 'Unsuccessful'}
        </span>
      </div>

      <dl className="result-meta">
        <div><dt>Model</dt><dd>{result.model || 'Gemini'}</dd></div>
        <div><dt>Attempts</dt><dd>{result.attempts ?? 'N/A'}</dd></div>
        <div><dt>Model latency</dt><dd>{formatMs(result.latency_ms)}</dd></div>
        <div><dt>Total time</dt><dd>{formatMs(result.total_latency_ms)}</dd></div>
      </dl>

      {result.sql && (
        <div className="output-block">
          <h4>Generated SQL</h4>
          <pre className="code-block"><code>{result.sql}</code></pre>
        </div>
      )}

      {result.error && <p className="inline-error">{result.error}</p>}

      {hasTable && (
        <div className="output-block">
          <h4>Query data</h4>
          {rows.length ? (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={index}>
                      {columns.map((column) => <td key={column}>{String(row[column] ?? '')}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-state">Query returned no rows.</p>
          )}
          {result.truncated && <p className="table-note">Showing the first 100 rows.</p>}
        </div>
      )}

      {result.trace?.length > 0 && (
        <details className="trace">
          <summary>View agent execution trace</summary>
          <pre className="code-block"><code>{JSON.stringify(result.trace, null, 2)}</code></pre>
        </details>
      )}
    </div>
  )
}

/* ---------- App ---------- */

function App() {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)
  const [activeSection, setActiveSection] = useState('overview')

  const [question, setQuestion] = useState('')
  const [agentLoading, setAgentLoading] = useState(false)
  const [agentError, setAgentError] = useState('')
  const [agentResult, setAgentResult] = useState(null)

  const fetchAnalytics = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setRefreshing(true)
    try {
      const response = await fetch(`${API_BASE_URL}/analytics/summary`)
      if (!response.ok) throw new Error(`API request failed: ${response.status}`)
      setAnalytics(await response.json())
      setLastUpdated(new Date())
      setError('')
    } catch (err) {
      setError(err.message || 'Unable to connect to API')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchAnalytics({ silent: true })
    const interval = setInterval(() => fetchAnalytics({ silent: true }), REFRESH_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [fetchAnalytics])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible) setActiveSection(visible.target.id)
      },
      { rootMargin: '-15% 0px -65% 0px', threshold: [0, 0.2, 0.5] },
    )
    NAV_ITEMS.forEach(({ id }) => {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    })
    return () => observer.disconnect()
  }, [])

  const askAgent = async (event) => {
    event.preventDefault()
    if (!question.trim() || agentLoading) return

    setAgentLoading(true)
    setAgentError('')
    setAgentResult(null)

    try {
      const response = await fetch(`${API_BASE_URL}/agent/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: question.trim() }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || `Request failed: ${response.status}`)
      setAgentResult(data)
    } catch (err) {
      setAgentError(err.message || 'Unable to process your question')
    } finally {
      setAgentLoading(false)
    }
  }

  const handleKeyDown = (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') askAgent(event)
  }

  const orderStatus = analytics?.order_status ?? []
  const chartData = orderStatus.map((item) => ({
    name: item.status,
    value: Number(item.count) || 0,
  }))
  const isInitialLoad = loading && !analytics

  const metrics = [
    { label: 'Total orders', value: formatNumber(analytics?.total_orders), note: 'Orders in the dataset', icon: 'orders', tone: 'amber' },
    { label: 'Total revenue', value: formatCurrency(analytics?.total_revenue), note: 'Simulated order revenue', icon: 'money', tone: 'teal' },
    { label: 'Average order value', value: formatCurrency(analytics?.average_order_value), note: 'Average revenue per order', icon: 'average', tone: 'violet' },
    { label: 'Order statuses', value: String(orderStatus.length), note: 'Distinct status categories', icon: 'status', tone: 'blue' },
  ]

  return (
    <div className="dashboard">
      <Sidebar activeSection={activeSection} offline={!!error} />

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>Analytics dashboard</h1>
            <p>Food delivery intelligence at a glance</p>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fetchAnalytics()}
            disabled={refreshing}
          >
            <span className={refreshing ? 'spin' : ''}><Icon name="refresh" size={16} /></span>
            {refreshing ? 'Refreshing' : 'Refresh data'}
          </button>
        </header>

        <section className="hero" id="overview">
          <div className="hero-copy">
            <h2>Streaming analytics overview</h2>
            <p>
              Monitor simulated order activity, explore business metrics, and ask questions
              in plain English that are answered with AI-generated SQL.
            </p>
            <a href="#ai-assistant" className="btn btn-primary">
              Open SQL assistant <Icon name="arrow" size={16} />
            </a>
          </div>
          <div className={`api-chip ${error ? 'is-offline' : ''}`} role="status">
            <StatusDot offline={!!error} />
            {error ? 'API disconnected' : 'API connected'}
          </div>
        </section>

        {error && (
          <div className="alert" role="alert">
            <div>
              <strong>Can’t reach the API</strong>
              <span>{error}. Check that the backend is running at {API_BASE_URL}.</span>
            </div>
            <button type="button" className="btn btn-secondary" onClick={() => fetchAnalytics()}>
              Retry connection
            </button>
          </div>
        )}

        <section className="section-block">
          <SectionHeading
            title="Key metrics"
            aside={
              <span className="live-label">
                <StatusDot offline={!!error} /> Updates every {REFRESH_INTERVAL_MS / 1000} seconds
              </span>
            }
          />
          <div className="metrics-grid">
            {metrics.map((metric) => (
              <MetricCard key={metric.label} {...metric} loading={isInitialLoad} />
            ))}
          </div>
        </section>

        <section className="section-block" id="orders">
          <SectionHeading
            title="Order analytics"
            description="Live data from the DuckDB analytics API"
          />
          <div className="content-grid">
            <article className="panel">
              <div className="panel-header">
                <div>
                  <h3>Order status distribution</h3>
                  <p>Breakdown of orders by current status</p>
                </div>
              </div>
              <StatusChart data={chartData} total={analytics?.total_orders ?? 0} loading={isInitialLoad} />
            </article>

            <SystemPanel analytics={analytics} error={error} lastUpdated={lastUpdated} />
          </div>
        </section>

        <section className="section-block" id="ai-assistant">
          <div className="panel ai-panel">
            <SectionHeading
              title="SQL assistant"
              description="Ask a question in natural language. The agent writes, validates, and runs the SQL for you."
              aside={<span className="badge">Powered by Gemini</span>}
            />

            <form className="ai-form" onSubmit={askAgent}>
              <label htmlFor="agent-question">Your question</label>
              <textarea
                id="agent-question"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="e.g. Show me the top 5 restaurants by order count"
                rows={3}
                disabled={agentLoading}
              />
              <div className="ai-form-footer">
                <span>Ask about the available database tables. Press Ctrl + Enter to send.</span>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={agentLoading || !question.trim()}
                >
                  <Icon name="send" size={16} />
                  {agentLoading ? 'Analyzing…' : 'Ask FoodSQL-Agent'}
                </button>
              </div>
            </form>

            <div className="suggestions">
              <span>Try:</span>
              {SUGGESTIONS.map((item) => (
                <button
                  type="button"
                  key={item}
                  className="chip"
                  onClick={() => setQuestion(item)}
                  disabled={agentLoading}
                >
                  {item}
                </button>
              ))}
            </div>

            {agentLoading && (
              <div className="agent-message" role="status">
                <span className="spinner" /> Generating and validating your SQL query…
              </div>
            )}
            {agentError && (
              <div className="alert" role="alert">
                <div>
                  <strong>The agent couldn’t answer</strong>
                  <span>{agentError}</span>
                </div>
              </div>
            )}
            {agentResult && <AgentResult result={agentResult} />}
          </div>
        </section>

        <footer className="footer">
          <span>FoodSQL-Agent · Final year project</span>
          <span>Streaming analytics and AI text-to-SQL</span>
        </footer>
      </main>
    </div>
  )
}

export default App
