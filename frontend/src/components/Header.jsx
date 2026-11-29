import { formatDateTime } from '../utils/events.js'

function Header({ connectionStatus, lastRefresh, loading, onRefresh }) {
  const statusLabel = {
    checking: 'Connecting to API',
    connected: 'API operational',
    offline: 'API unavailable',
  }[connectionStatus]

  return (
    <header className="topbar">
      <div className="topbar-title">
        <div className="breadcrumb">
          <span>HELIOWATCH</span><i>/</i><span>MISSION OVERVIEW</span>
        </div>
        <h1>Space weather dashboard</h1>
        <p>Situational awareness for solar events and geomagnetic activity.</p>
      </div>
      <div className="topbar-actions">
        <div className="refresh-meta">
          <span className={`api-status ${connectionStatus}`}>
            <i />
            {statusLabel}
          </span>
          <span className="last-refresh">
            Last successful refresh&nbsp;
            <strong>{lastRefresh ? formatDateTime(lastRefresh) : 'Not yet'}</strong>
          </span>
        </div>
        <button
          className="refresh-button"
          onClick={onRefresh}
          type="button"
          disabled={loading}
        >
          <span className={loading ? 'refresh-icon spinning' : 'refresh-icon'} aria-hidden="true">↻</span>
          {loading ? 'Syncing' : 'Refresh'}
        </button>
      </div>
    </header>
  )
}

export default Header
