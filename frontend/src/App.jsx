import { useCallback, useEffect, useMemo, useState } from 'react'
import Analytics from './components/Analytics.jsx'
import EventCard from './components/EventCard.jsx'
import EventModal from './components/EventModal.jsx'
import Header from './components/Header.jsx'
import Sidebar from './components/Sidebar.jsx'
import StatCard from './components/StatCard.jsx'
import { fetchEvents } from './services/api.js'
import { formatDateTime, getEventDate } from './utils/events.js'
import './App.css'

const EMPTY_DATA = {
  total_events: 0,
  cme_count: 0,
  gst_count: 0,
  events: [],
}

function App() {
  const [data, setData] = useState(EMPTY_DATA)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [connectionStatus, setConnectionStatus] = useState('checking')
  const [lastRefresh, setLastRefresh] = useState(null)
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [activeSection, setActiveSection] = useState('overview')

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const result = await fetchEvents()
      setData(result)
      setLastRefresh(new Date())
      setConnectionStatus('connected')
    } catch (requestError) {
      setError(requestError.message || 'Unable to connect to the API.')
      setConnectionStatus('offline')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    fetchEvents()
      .then((result) => {
        if (!active) return
        setData(result)
        setLastRefresh(new Date())
        setConnectionStatus('connected')
        setError('')
      })
      .catch((requestError) => {
        if (!active) return
        setError(requestError.message || 'Unable to connect to the API.')
        setConnectionStatus('offline')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!selectedEvent) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape') setSelectedEvent(null)
    }

    document.body.classList.add('modal-open')
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.classList.remove('modal-open')
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [selectedEvent])

  const events = useMemo(
    () => (Array.isArray(data.events) ? data.events : []),
    [data.events],
  )
  const cmeEvents = useMemo(
    () => events.filter((event) => event?.event_type === 'CME'),
    [events],
  )
  const gstEvents = useMemo(
    () => events.filter((event) => event?.event_type === 'GST'),
    [events],
  )

  const latestEvent = useMemo(
    () =>
      [...events].sort(
        (a, b) => getEventDate(b).getTime() - getEventDate(a).getTime(),
      )[0] || null,
    [events],
  )

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()

    return events.filter((event) => {
      if (filter !== 'ALL' && event?.event_type !== filter) return false
      if (!query) return true

      const searchableFields = [
        event?.event_id,
        event?.event_type,
        event?.raw_data?.note,
        event?.raw_data?.sourceLocation,
        event?.raw_data?.catalog,
      ]

      return searchableFields.some((value) =>
        String(value || '').toLocaleLowerCase().includes(query),
      )
    })
  }, [events, filter, search])

  function navigateTo(section, eventType = null) {
    if (eventType) setFilter(eventType)
    if (section === 'events' && !eventType) setFilter('ALL')
    setActiveSection(section)
    const targetSection = section === 'cme' || section === 'gst' ? 'events' : section
    document.getElementById(targetSection)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeSection={activeSection}
        connectionStatus={connectionStatus}
        onNavigate={navigateTo}
      />

      <main className="main-content">
        <Header
          connectionStatus={connectionStatus}
          lastRefresh={lastRefresh}
          loading={loading}
          onRefresh={refresh}
        />

        <section className="overview-section" id="overview">
          <div className="hero-panel">
            <div className="hero-copy">
              <span className="eyebrow">SOLAR ACTIVITY INTELLIGENCE</span>
              <h2>Eyes on the Sun.<br />Clarity for Earth.</h2>
              <p>
                A live operational view of coronal mass ejections and
                geomagnetic storms, powered by NASA DONKI observations.
              </p>
              <button
                className="hero-action"
                onClick={() => navigateTo('events')}
                type="button"
              >
                Explore event stream <span aria-hidden="true">↗</span>
              </button>
            </div>
            <div className="solar-visual" aria-hidden="true">
              <span className="solar-orbit solar-orbit-one" />
              <span className="solar-orbit solar-orbit-two" />
              <span className="solar-core" />
              <span className="solar-glow" />
            </div>
            <div className="hero-caption">
              <span className="live-indicator" />
              MONITORING NEAR-EARTH SPACE WEATHER
            </div>
          </div>

          <div className="overview-heading">
            <div>
              <span className="eyebrow">MISSION OVERVIEW</span>
              <h2>Activity at a glance</h2>
            </div>
            <span className="data-window">
              <span className="data-window-dot" />
              {loading && events.length === 0
                ? 'SYNCING DATA'
                : `${events.length.toLocaleString()} RECORDS IN FEED`}
            </span>
          </div>

          <div className="stats-grid">
            <StatCard
              accent="blue"
              icon="◈"
              label="Total events"
              value={events.length}
              detail="NASA DONKI observations"
            />
            <StatCard
              accent="orange"
              icon="☼"
              label="Coronal mass ejections"
              value={cmeEvents.length}
              detail="CME event records"
            />
            <StatCard
              accent="cyan"
              icon="⌁"
              label="Geomagnetic storms"
              value={gstEvents.length}
              detail="GST event records"
            />
            <article className="stat-card latest-card">
              <div className="stat-card-top">
                <span className="stat-icon latest-icon" aria-hidden="true">↗</span>
                <span className="stat-label">LATEST ACTIVITY</span>
              </div>
              {latestEvent ? (
                <>
                  <strong className="latest-event-id">
                    {latestEvent.event_id || 'NASA event'}
                  </strong>
                  <span className="latest-event-meta">
                    {latestEvent.event_type || 'EVENT'} <i />{' '}
                    {formatDateTime(latestEvent.event_time)}
                  </span>
                </>
              ) : (
                <span className="stat-empty">
                  {loading ? 'Waiting for first data sync' : 'No events available'}
                </span>
              )}
            </article>
          </div>
        </section>

        <Analytics events={cmeEvents} onSelectEvent={setSelectedEvent} />

        <section className="events-section" id="events">
          <div className="section-heading">
            <div>
              <span className="eyebrow">NASA DONKI OBSERVATIONS</span>
              <h2>Space weather events</h2>
              <p>Search and inspect the source records behind each signal.</p>
            </div>
            <span className="event-count">
              {filteredEvents.length.toLocaleString()} RECORDS
            </span>
          </div>

          <div className="event-toolbar">
            <div className="filter-group" role="group" aria-label="Filter events">
              {[
                ['ALL', 'All events'],
                ['CME', 'CME'],
                ['GST', 'GST'],
              ].map(([value, label]) => (
                <button
                  className={`filter-button${filter === value ? ' active' : ''}`}
                  key={value}
                  onClick={() => setFilter(value)}
                  type="button"
                  aria-pressed={filter === value}
                >
                  {label}
                  <span>
                    {value === 'ALL'
                      ? events.length
                      : value === 'CME'
                        ? cmeEvents.length
                        : gstEvents.length}
                  </span>
                </button>
              ))}
            </div>
            <label className="search-field">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                placeholder="Search ID, event type or notes"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search events"
              />
              {search && (
                <button
                  className="clear-search"
                  onClick={() => setSearch('')}
                  type="button"
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </label>
          </div>

          {error && (
            <div className="notice notice-error" role="alert">
              <span className="notice-symbol" aria-hidden="true">!</span>
              <div>
                <strong>
                  {events.length ? 'Refresh failed' : 'API connection unavailable'}
                </strong>
                <p>{error}</p>
              </div>
              <button
                className="secondary-button"
                onClick={refresh}
                type="button"
                disabled={loading}
              >
                Try again
              </button>
            </div>
          )}

          {loading && events.length === 0 ? (
            <div className="state-panel">
              <span className="loading-ring" aria-hidden="true" />
              <strong>Connecting to the event stream</strong>
              <p>Requesting the latest observations from the HELIOWATCH API.</p>
            </div>
          ) : filteredEvents.length > 0 ? (
            <div className="events-grid">
              {filteredEvents.map((event, index) => (
                <EventCard
                  event={event}
                  key={event?.event_id || `${event?.event_type || 'event'}-${index}`}
                  onDetails={setSelectedEvent}
                />
              ))}
            </div>
          ) : (
            <div className="state-panel empty-panel">
              <span className="empty-symbol" aria-hidden="true">⌕</span>
              <strong>{events.length ? 'No matching events' : 'No event records yet'}</strong>
              <p>
                {events.length
                  ? 'Try another search term or select a different event type.'
                  : 'The API returned no records. Refresh to check again.'}
              </p>
              {events.length === 0 && (
                <button
                  className="secondary-button"
                  onClick={refresh}
                  type="button"
                  disabled={loading}
                >
                  Refresh data
                </button>
              )}
            </div>
          )}
        </section>

        <footer className="app-footer">
          <span>HELIOWATCH <i /> SPACE WEATHER INTELLIGENCE</span>
          <span>Observational data via NASA DONKI</span>
        </footer>
      </main>

      {selectedEvent && (
        <EventModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </div>
  )
}

export default App
