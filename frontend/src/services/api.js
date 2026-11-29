const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '')

let inFlightRequest = null

async function requestEvents() {
  const response = await fetch(`${API_BASE_URL}/api/events`)

  if (!response.ok) {
    throw new Error(`API request failed (${response.status}).`)
  }

  const result = await response.json()
  if (!result || !Array.isArray(result.events)) {
    throw new Error('The API response did not contain an events array.')
  }

  return result
}

export function fetchEvents() {
  if (inFlightRequest) return inFlightRequest

  const request = requestEvents()
  inFlightRequest = request

  return request.finally(() => {
    if (inFlightRequest === request) inFlightRequest = null
  })
}
