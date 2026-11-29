import {
  formatDateTime,
  getArray,
  getBestCmeAnalysis,
  getDisplayText,
  getNasaUrl,
  getValidNasaUrl,
} from '../utils/events.js'

function Detail({ label, value, suffix = '' }) {
  const text = getDisplayText(value)
  if (!text) return null

  return (
    <div className="detail-item">
      <span>{label}</span>
      <strong>{text}{suffix}</strong>
    </div>
  )
}

function ExternalLink({ href, children, className = '' }) {
  const safeUrl = getValidNasaUrl(href)
  if (!safeUrl) return null

  return (
    <a
      className={className}
      href={safeUrl}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  )
}

function EventModal({ event, onClose }) {
  const raw = event?.raw_data && typeof event.raw_data === 'object'
    ? event.raw_data
    : {}
  const isCme = event?.event_type === 'CME'
  const analyses = getArray(raw.cmeAnalyses)
  const bestAnalysis = getBestCmeAnalysis(event)
  const instruments = getArray(raw.instruments)
  const kpMeasurements = getArray(raw.allKpIndex)
  const linkedEvents = getArray(raw.linkedEvents)
  const notifications = getArray(raw.sentNotifications)
  const predictions = analyses.flatMap((analysis) =>
    getArray(analysis?.enlilList).map((prediction) => ({
      ...prediction,
      analysis,
    })),
  )
  const sourceUrl = getNasaUrl(event)
  const description = raw.note || event?.note

  function handleOverlayClick(eventClick) {
    if (eventClick.target === eventClick.currentTarget) onClose()
  }

  return (
    <div
      className="modal-overlay"
      onClick={handleOverlayClick}
      role="presentation"
    >
      <section
        aria-labelledby="event-modal-title"
        aria-modal="true"
        className="details-modal"
        role="dialog"
        tabIndex="-1"
      >
        <header className="modal-header">
          <div className="modal-title-block">
            <div className="modal-eyebrow">
              <span className={`event-type-pill ${isCme ? 'cme' : 'gst'}`}>
                {event?.event_type || 'EVENT'}
              </span>
              <span>NASA DONKI RECORD</span>
            </div>
            <h2 id="event-modal-title">{event?.event_id || 'Event details'}</h2>
            <p>{formatDateTime(event?.event_time || raw.startTime)}</p>
          </div>
          <button
            aria-label="Close event details"
            className="modal-close"
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </header>

        <div className="modal-body">
          <section className="detail-section">
            <div className="detail-section-heading">
              <span className="section-index">01</span>
              <div>
                <h3>Event information</h3>
                <p>Observation metadata and source record.</p>
              </div>
            </div>
            <div className="detail-grid">
              <Detail label="Event type" value={event?.event_type} />
              <Detail label="Event ID" value={event?.event_id} />
              <Detail label="Event time" value={event?.event_time || raw.startTime} />
              {event?.processed_at && (
                <Detail label="Processed at" value={formatDateTime(event.processed_at)} />
              )}
              {raw.endTime && <Detail label="End time" value={raw.endTime} />}
              {raw.source && <Detail label="Source" value={raw.source} />}
            </div>
            {description && <p className="modal-description">{description}</p>}
            {sourceUrl && (
              <ExternalLink className="primary-source-link" href={sourceUrl}>
                Open original NASA DONKI event <span aria-hidden="true">↗</span>
              </ExternalLink>
            )}
          </section>

          {isCme && (
            <>
              <section className="detail-section">
                <div className="detail-section-heading">
                  <span className="section-index">02</span>
                  <div>
                    <h3>CME analysis</h3>
                    <p>
                      {bestAnalysis?.isMostAccurate === true
                        ? 'NASA-marked most accurate analysis'
                        : 'Best available analysis record'}
                    </p>
                  </div>
                </div>
                {bestAnalysis ? (
                  <div className="analysis-detail">
                    <div className="detail-grid">
                      <Detail label="Speed" value={bestAnalysis.speed} suffix=" km/s" />
                      <Detail label="Half-angle" value={bestAnalysis.halfAngle} suffix="°" />
                      <Detail label="Latitude" value={bestAnalysis.latitude} suffix="°" />
                      <Detail label="Longitude" value={bestAnalysis.longitude} suffix="°" />
                      <Detail label="CME type" value={bestAnalysis.type} />
                      <Detail label="Feature code" value={bestAnalysis.featureCode} />
                      <Detail label="Measurement technique" value={bestAnalysis.measurementTechnique} />
                      <Detail label="Speed measured at height" value={bestAnalysis.speedMeasuredAtHeight} suffix=" Rs" />
                    </div>
                    {bestAnalysis.note && (
                      <div className="analysis-note">
                        <span>ANALYSIS NOTES</span>
                        <p>{bestAnalysis.note}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="detail-empty">No CME analysis is available for this event.</p>
                )}
              </section>

              <section className="detail-section">
                <div className="detail-section-heading">
                  <span className="section-index">03</span>
                  <div>
                    <h3>Observing instruments</h3>
                    <p>Instruments recorded with this event.</p>
                  </div>
                </div>
                {instruments.length ? (
                  <div className="instrument-list">
                    {instruments.map((instrument, index) => {
                      const spacecraft = typeof instrument?.spacecraft === 'object'
                        ? instrument.spacecraft?.name || instrument.spacecraft?.spacecraftName
                        : instrument?.spacecraft
                      const name = instrument?.displayName || instrument?.name
                      if (!getDisplayText(name) && !getDisplayText(spacecraft)) return null

                      return (
                        <article
                          className="instrument-card"
                          key={`${getDisplayText(name) || 'instrument'}-${index}`}
                        >
                          <span className="instrument-mark" aria-hidden="true">⌁</span>
                          <div>
                            {name && <strong>{name}</strong>}
                            {spacecraft && <span>{spacecraft}</span>}
                          </div>
                        </article>
                      )
                    })}
                  </div>
                ) : (
                  <p className="detail-empty">No instrument records are available.</p>
                )}
              </section>

              <section className="detail-section">
                <div className="detail-section-heading">
                  <span className="section-index">04</span>
                  <div>
                    <h3>ENLIL model predictions</h3>
                    <p>Forecast flags are model estimates, not confirmed impacts.</p>
                  </div>
                </div>
                {predictions.length ? (
                  <div className="prediction-list">
                    {predictions.map(({ analysis, ...prediction }, index) => {
                      const flags = []
                      if (prediction.isEarthGB === true) flags.push('Earth glancing-blow forecast')
                      if (prediction.isEarthMinorImpact === true) flags.push('Minor Earth-impact forecast')

                      return (
                        <article className="prediction-card" key={`prediction-${index}`}>
                          <div className="prediction-heading">
                            <span className="prediction-status">
                              {flags.length ? 'MODEL FLAG' : 'NO EARTH FLAG'}
                            </span>
                            {analysis?.isMostAccurate === true && (
                              <span className="prediction-analysis-tag">Most accurate analysis</span>
                            )}
                          </div>
                          <strong>{flags.length ? flags.join(' · ') : 'No Earth-impact flag in this prediction'}</strong>
                          <div className="prediction-meta">
                            {prediction.estimatedShockArrivalTime && (
                              <span>Estimated arrival: {formatDateTime(prediction.estimatedShockArrivalTime)}</span>
                            )}
                            {prediction.modelCompletionTime && (
                              <span>Model completed: {formatDateTime(prediction.modelCompletionTime)}</span>
                            )}
                          </div>
                        </article>
                      )
                    })}
                  </div>
                ) : (
                  <p className="detail-empty">No ENLIL predictions are available.</p>
                )}
              </section>
            </>
          )}

          {!isCme && (
            <section className="detail-section">
              <div className="detail-section-heading">
                <span className="section-index">02</span>
                <div>
                  <h3>Kp index measurements</h3>
                  <p>Observed geomagnetic activity measurements.</p>
                </div>
              </div>
              {kpMeasurements.length ? (
                <div className="kp-list">
                  {kpMeasurements.map((measurement, index) => (
                    <article
                      className="kp-card"
                      key={`${measurement?.observedTime || 'measurement'}-${index}`}
                    >
                      {measurement?.observedTime && (
                        <span>{formatDateTime(measurement.observedTime)}</span>
                      )}
                      {getDisplayText(measurement?.kpIndex) && (
                        <strong>Kp {getDisplayText(measurement.kpIndex)}</strong>
                      )}
                      {measurement?.source && <small>{measurement.source}</small>}
                    </article>
                  ))}
                </div>
              ) : (
                <p className="detail-empty">No Kp index measurements are available.</p>
              )}
            </section>
          )}

          {linkedEvents.length > 0 && (
            <section className="detail-section">
              <div className="detail-section-heading">
                <span className="section-index">{isCme ? '05' : '03'}</span>
                <div>
                  <h3>Linked events</h3>
                  <p>Related DONKI activity IDs.</p>
                </div>
              </div>
              <div className="linked-list">
                {linkedEvents.map((linked, index) => (
                  <div className="linked-item" key={`${linked?.activityID || 'linked'}-${index}`}>
                    <span className="linked-mark" aria-hidden="true">↗</span>
                    <span>{linked?.activityID || linked?.eventID || 'Related event'}</span>
                    {linked?.link && (
                      <ExternalLink href={linked.link}>DONKI record ↗</ExternalLink>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {notifications.length > 0 && (
            <section className="detail-section">
              <div className="detail-section-heading">
                <span className="section-index">{isCme ? '06' : '04'}</span>
                <div>
                  <h3>Notifications</h3>
                  <p>NASA DONKI messages associated with this event.</p>
                </div>
              </div>
              <div className="notification-list">
                {notifications.map((notification, index) => (
                  <article
                    className="notification-item"
                    key={`${notification?.messageID || 'notification'}-${index}`}
                  >
                    <div>
                      <strong>{notification?.messageID || 'DONKI notification'}</strong>
                      {notification?.messageIssueTime && (
                        <span>{formatDateTime(notification.messageIssueTime)}</span>
                      )}
                    </div>
                    {notification?.messageURL && (
                      <ExternalLink href={notification.messageURL}>Open ↗</ExternalLink>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </section>
    </div>
  )
}

export default EventModal
