export function formatDateTime(value) {
  if (!value) return 'Time unavailable'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  }).format(date)
}

export function getEventDate(event) {
  const value = event?.event_time || event?.raw_data?.startTime
  const date = value ? new Date(value) : new Date(0)
  return Number.isNaN(date.getTime()) ? new Date(0) : date
}

export function getBestCmeAnalysis(event) {
  const analyses = event?.raw_data?.cmeAnalyses
  if (!Array.isArray(analyses)) return null

  return analyses.find((analysis) => analysis?.isMostAccurate === true)
    || analyses[0]
    || null
}

export function getFiniteNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

export function getValidNasaUrl(candidate) {
  if (typeof candidate !== 'string' || !candidate.trim()) return null

  try {
    const url = new URL(candidate)
    const host = url.hostname.toLowerCase()
    const isNasaHost = host === 'nasa.gov' || host.endsWith('.nasa.gov')

    if (
      url.protocol === 'https:'
      && isNasaHost
      && !url.username
      && !url.password
    ) {
      return url.href
    }
  } catch {
    return null
  }

  return null
}

export function getNasaUrl(event) {
  return getValidNasaUrl(event?.source_url) || getValidNasaUrl(event?.raw_data?.link)
}

export function getArray(value) {
  return Array.isArray(value) ? value.filter(Boolean) : []
}

export function getDisplayText(value) {
  if (typeof value === 'string' && value.trim()) return value.trim()
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  return null
}
