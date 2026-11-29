function StatCard({ accent, detail, icon, label, value }) {
  return (
    <article className={`stat-card stat-${accent}`}>
      <div className="stat-card-top">
        <span className="stat-icon" aria-hidden="true">{icon}</span>
        <span className="stat-label">{label}</span>
      </div>
      <strong className="stat-value">{value.toLocaleString('en-IN')}</strong>
      <span className="stat-detail">{detail}</span>
      <span className="stat-accent-line" />
    </article>
  )
}

export default StatCard
