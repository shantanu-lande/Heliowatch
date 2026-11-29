import { formatDateTime, getNasaUrl } from '../utils/events.js'

function EventCard({ event, onDetails }) {
  const isCme = event?.event_type === 'CME'
  const nasaUrl = getNasaUrl(event)
  const eventId = event?.event_id || 'NASA event'
  const description =
    event?.raw_data?.note
    || event?.note
    || (isCme
      ? 'Coronal mass ejection observation. Open details for available analysis.'
      : 'Geomagnetic storm observation. Open details for available measurements.')

  return (
    <article className={`event-card ${isCme ? 'event-cme' : 'event-gst'}`}>
      <div className="event-card-top">
        <span className={`event-symbol ${isCme ? 'cme' : 'gst'}`} aria-hidden="true">
          {isCme ? '☼' : '⌁'}
        </span>
        <span className={`event-type-pill ${isCme ? 'cme' : 'gst'}`}>
          {event?.event_type || 'EVENT'}
        </span>
        <time className="event-time" dateTime={event?.event_time || undefined}>
          {formatDateTime(event?.event_time)}
        </time>
      </div>

      <h3 title={eventId}>{eventId}</h3>
      <p className="event-description">{description}</p>

      <div className="event-card-footer">
        <span className="event-source-label">
          <span className="source-dot" /> NASA DONKI
        </span>
        <div className="event-actions">
          {nasaUrl && (
            <a
              className="source-link"
              href={nasaUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              NASA source <span aria-hidden="true">↗</span>
            </a>
          )}
          <button
            className="details-button"
            onClick={() => onDetails(event)}
            type="button"
          >
            Details <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </article>
  )
}

export default EventCard
