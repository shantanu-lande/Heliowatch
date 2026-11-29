const NAV_ITEMS = [
  { section: 'overview', icon: '⌂', label: 'Overview' },
  { section: 'events', icon: '◉', label: 'Event stream' },
  { section: 'analytics', icon: '▥', label: 'CME analytics' },
  { section: 'cme', icon: '☼', label: 'CME monitor', eventType: 'CME' },
  { section: 'gst', icon: '⌁', label: 'GST monitor', eventType: 'GST' },
]

function Sidebar({ activeSection, connectionStatus, onNavigate }) {
  const connected = connectionStatus === 'connected'

  return (
    <aside className="sidebar">
      <a
        className="brand"
        href="#overview"
        onClick={(event) => {
          event.preventDefault()
          onNavigate('overview')
        }}
      >
        <span className="brand-mark" aria-hidden="true">
          <span />
        </span>
        <span className="brand-wordmark">
          <strong>HELIOWATCH</strong>
          <small>SPACE WEATHER INTELLIGENCE</small>
        </span>
      </a>

      <div className="sidebar-label">MISSION CONTROL</div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => (
          <button
            className={`nav-item${activeSection === item.section ? ' active' : ''}`}
            key={item.section}
            onClick={() => onNavigate(item.section, item.eventType)}
            type="button"
            aria-current={activeSection === item.section ? 'page' : undefined}
          >
            <span className="nav-icon" aria-hidden="true">{item.icon}</span>
            <span>{item.label}</span>
            {activeSection === item.section && <i className="nav-active-mark" />}
          </button>
        ))}
      </nav>

      <div className="sidebar-spacer" />
      <div className="sidebar-status">
        <div className="sidebar-status-heading">
          <span className={`connection-dot ${connected ? 'online' : ''}`} />
          <span>{connected ? 'API connected' : connectionStatus === 'checking' ? 'Connecting' : 'API offline'}</span>
        </div>
        <p>NASA DONKI data service</p>
      </div>
      <div className="sidebar-footer">
        <span className="footer-orbit" aria-hidden="true">◎</span>
        <span>SPACE WEATHER<br />OBSERVATORY</span>
      </div>
    </aside>
  )
}

export default Sidebar
