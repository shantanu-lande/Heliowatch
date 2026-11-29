import {
  formatDateTime,
  getArray,
  getBestCmeAnalysis,
  getEventDate,
  getFiniteNumber,
} from '../utils/events.js'

function makeSpeedBuckets(speeds, count = 5) {
  if (!speeds.length) return []

  const minimum = Math.min(...speeds.map((item) => item.speed))
  const maximum = Math.max(...speeds.map((item) => item.speed))
  const step = maximum === minimum ? Math.max(maximum / count, 1) : (maximum - minimum) / count
  const buckets = Array.from({ length: count }, (_, index) => ({
    start: minimum + step * index,
    end: minimum + step * (index + 1),
    count: 0,
  }))

  speeds.forEach(({ speed }) => {
    const index = Math.min(count - 1, Math.floor((speed - minimum) / step))
    buckets[index].count += 1
  })

  return buckets
}

function Analytics({ events, onSelectEvent }) {
  const analyzed = events
    .map((event) => ({ event, analysis: getBestCmeAnalysis(event) }))
    .filter(({ analysis }) => analysis)
  const speeds = analyzed
    .map(({ event, analysis }) => ({
      event,
      speed: getFiniteNumber(analysis.speed),
    }))
    .filter(({ speed }) => speed !== null && speed >= 0)
  const angles = analyzed
    .map(({ event, analysis }) => ({
      event,
      halfAngle: getFiniteNumber(analysis.halfAngle),
    }))
    .filter(({ halfAngle }) => halfAngle !== null && halfAngle >= 0)
  const averageSpeed = speeds.length
    ? speeds.reduce((sum, item) => sum + item.speed, 0) / speeds.length
    : null
  const maxSpeed = speeds.length ? Math.max(...speeds.map((item) => item.speed)) : null
  const minSpeed = speeds.length ? Math.min(...speeds.map((item) => item.speed)) : null
  const widestAngle = angles.reduce(
    (widest, current) => (!widest || current.halfAngle > widest.halfAngle ? current : widest),
    null,
  )

  const forecastEvents = analyzed.filter(({ analysis }) =>
    getArray(analysis?.enlilList).some(
      (prediction) =>
        prediction?.isEarthGB === true
        || prediction?.isEarthMinorImpact === true,
    ),
  )
  const forecastCounts = analyzed.reduce(
    (counts, { analysis }) => {
      getArray(analysis?.enlilList).forEach((prediction) => {
        if (prediction?.isEarthGB === true) counts.glancing += 1
        if (prediction?.isEarthMinorImpact === true) counts.minor += 1
      })
      return counts
    },
    { glancing: 0, minor: 0 },
  )
  const buckets = makeSpeedBuckets(speeds)
  const maxBucketCount = Math.max(1, ...buckets.map((bucket) => bucket.count))
  const recentEvents = [...events]
    .sort((a, b) => getEventDate(b).getTime() - getEventDate(a).getTime())
    .slice(0, 6)

  return (
    <section className="analytics-section" id="analytics">
      <div className="section-heading analytics-heading">
        <div>
          <span className="eyebrow">CORONAL MASS EJECTION MONITOR</span>
          <h2>CME analytics</h2>
          <p>Measurements use the most accurate available NASA analysis per CME.</p>
        </div>
        <span className="event-count">
          <i className="count-dot" /> {analyzed.length} ANALYZED
        </span>
      </div>

      <div className="analytics-stats">
        <MetricCard label="Analyzed CMEs" value={analyzed.length} detail="With an analysis record" />
        <MetricCard label="Average speed" value={averageSpeed} suffix="km/s" detail={`${speeds.length} valid measurements`} />
        <MetricCard label="Maximum speed" value={maxSpeed} suffix="km/s" detail="Fastest recorded analysis" />
        <MetricCard label="Minimum speed" value={minSpeed} suffix="km/s" detail="Slowest recorded analysis" />
        <MetricCard
          label="Widest half-angle"
          value={widestAngle?.halfAngle ?? null}
          suffix="°"
          detail={widestAngle?.event?.event_id || 'No measurements'}
        />
        <MetricCard
          accent="orange"
          label="ENLIL forecast flags"
          value={forecastEvents.length}
          detail="Events with a model Earth-impact flag"
        />
      </div>

      <div className="analytics-grid">
        <article className="panel speed-panel">
          <PanelHeading kicker="VELOCITY PROFILE" title="CME speed distribution" unit="km/s" />
          {buckets.length ? (
            <div
              aria-label={`CME speed distribution across ${speeds.length} measurements`}
              className="histogram"
              role="img"
            >
              <div className="histogram-y-axis">
                <span>{maxBucketCount}</span>
                <span>{Math.ceil(maxBucketCount / 2)}</span>
                <span>0</span>
              </div>
              <div className="histogram-bars">
                {buckets.map((bucket, index) => (
                  <div className="histogram-column" key={`bucket-${index}`}>
                    <div className="bar-well">
                      <span
                        className="histogram-bar"
                        style={{ height: `${bucket.count ? Math.max(8, bucket.count / maxBucketCount * 100) : 0}%` }}
                        title={`${bucket.count} events`}
                      />
                    </div>
                    <strong>{bucket.count}</strong>
                    <span className="bucket-label">
                      {Math.round(bucket.start)}–{Math.round(bucket.end)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="chart-empty">No valid CME speed measurements.</div>
          )}
          <p className="panel-footnote">
            {speeds.length} measurements grouped into equal speed ranges. Values are km/s.
          </p>
        </article>

        <article className="panel forecast-panel">
          <PanelHeading kicker="PROPAGATION MODEL" title="Earth-impact forecasts" unit="ENLIL" />
          <div className="forecast-total">
            <strong>{forecastEvents.length}</strong>
            <span>events with at least one model flag</span>
          </div>
          <div className="forecast-breakdown">
            <div>
              <span className="forecast-marker glancing" />
              <span>Glancing-blow forecasts</span>
              <strong>{forecastCounts.glancing}</strong>
            </div>
            <div>
              <span className="forecast-marker minor" />
              <span>Minor-impact forecasts</span>
              <strong>{forecastCounts.minor}</strong>
            </div>
          </div>
          <div className="forecast-disclaimer">
            Model predictions only — flags do not confirm an observed or future impact.
          </div>
        </article>

        <article className="panel width-panel">
          <PanelHeading kicker="ANGULAR WIDTH" title="Widest CME half-angle" />
          {widestAngle ? (
            <>
              <div className="angle-reading">
                <strong>{widestAngle.halfAngle.toLocaleString('en-IN')}<small>°</small></strong>
                <span>half-angle</span>
              </div>
              <div
                aria-label={`Full angular width ${Math.min(widestAngle.halfAngle * 2, 360)} degrees`}
                className="angle-visual"
                role="img"
              >
                <div className="angle-track">
                  <span
                    className="angle-fill"
                    style={{ width: `${Math.min(widestAngle.halfAngle * 2 / 360 * 100, 100)}%` }}
                  />
                </div>
                <div className="angle-scale"><span>0°</span><span>180°</span><span>360°</span></div>
              </div>
              <button
                className="angle-event-link"
                onClick={() => onSelectEvent(widestAngle.event)}
                type="button"
              >
                {widestAngle.event?.event_id || 'View CME'} <span aria-hidden="true">→</span>
              </button>
              <p className="panel-footnote">
                Full angular width shown for reference: {(widestAngle.halfAngle * 2).toLocaleString('en-IN')}°.
              </p>
            </>
          ) : (
            <div className="chart-empty">No half-angle measurements available.</div>
          )}
        </article>

        <article className="panel timeline-panel">
          <PanelHeading kicker="RECENT CME ACTIVITY" title="Event timeline" unit="LATEST 6" />
          {recentEvents.length ? (
            <div className="activity-timeline">
              {recentEvents.map((event, index) => {
                const analysis = getBestCmeAnalysis(event)
                return (
                  <button
                    className="timeline-row"
                    key={event?.event_id || `cme-${index}`}
                    onClick={() => onSelectEvent(event)}
                    type="button"
                  >
                    <span className="timeline-line">
                      <i />
                    </span>
                    <span className="timeline-event">
                      <strong>{event?.event_id || 'CME event'}</strong>
                      <small>{formatDateTime(event?.event_time || event?.raw_data?.startTime)}</small>
                    </span>
                    <span className="timeline-speed">
                      {getFiniteNumber(analysis?.speed) !== null
                        ? `${Number(analysis.speed).toLocaleString('en-IN')} km/s`
                        : 'Analysis unavailable'}
                    </span>
                    <span className="timeline-arrow" aria-hidden="true">↗</span>
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="chart-empty">No CME events are available.</div>
          )}
        </article>
      </div>
    </section>
  )
}

function MetricCard({ accent = 'blue', detail, label, suffix = '', value }) {
  const displayValue = typeof value === 'number' && Number.isFinite(value)
    ? Number.isInteger(value)
      ? value.toLocaleString('en-IN')
      : value.toLocaleString('en-IN', { maximumFractionDigits: 1 })
    : '—'

  return (
    <article className={`analytics-stat metric-${accent}`}>
      <span className="metric-label">{label}</span>
      <strong>{displayValue}<small>{displayValue !== '—' ? suffix : ''}</small></strong>
      <span className="metric-detail">{detail}</span>
    </article>
  )
}

function PanelHeading({ kicker, title, unit }) {
  return (
    <div className="panel-heading">
      <div>
        <span className="panel-kicker">{kicker}</span>
        <h3>{title}</h3>
      </div>
      {unit && <span className="panel-unit">{unit}</span>}
    </div>
  )
}

export default Analytics
