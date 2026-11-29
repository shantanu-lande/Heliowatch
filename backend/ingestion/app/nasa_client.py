
import os
import requests

from pathlib import Path
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv

from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry


# Load NASA API key
ENV_FILE = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(dotenv_path=ENV_FILE)

NASA_API_KEY = os.getenv("NASA_API_KEY")


# NASA API configuration
NASA_BASE_URL = "https://api.nasa.gov/DONKI"


# Configure automatic retries
retry_strategy = Retry(
    total=3,
    connect=3,
    read=3,
    status=3,
    backoff_factor=1,
    status_forcelist=[429, 500, 502, 503, 504],
    allowed_methods=frozenset(["GET"]),
    respect_retry_after_header=True
)


# Create HTTP session
session = requests.Session()

adapter = HTTPAdapter(max_retries=retry_strategy)

session.mount("https://", adapter)
session.mount("http://", adapter)


def fetch_events(event_type, days=7):

    allowed_types = ["CME", "GST"]

    if event_type not in allowed_types:
        raise ValueError("Unsupported NASA event type")

    if not NASA_API_KEY:
        raise ValueError("NASA API key not found!")

    if not isinstance(days, int) or isinstance(days, bool) or days < 1:
        raise ValueError("Days must be a positive integer")

    # Calculate historical date range
    end_date = datetime.now(timezone.utc).date()
    start_date = end_date - timedelta(days=days)

    endpoint = f"{NASA_BASE_URL}/{event_type}"

    params = {
        "startDate": start_date.isoformat(),
        "endDate": end_date.isoformat(),
        "api_key": NASA_API_KEY
    }

    print(f"\nConnecting to NASA {event_type} API...")

    try:

        # Send request (automatic retries enabled)
        response = session.get(
            endpoint,
            params=params,
            timeout=30
        )

        response.raise_for_status()

        # Convert NASA response to Python data
        events = response.json()

        # Validate response structure
        if not isinstance(events, list):
            raise ValueError("NASA response must be a list")

        # Validate individual event records
        for event in events:

            if not isinstance(event, dict):
                raise ValueError("Invalid NASA event record")

        print("NASA response validation successful!")
        print(f"{event_type} connection successful!")
        print(f"{event_type} events received: {len(events)}")

        return events

    except requests.exceptions.HTTPError as error:

        status = error.response.status_code

        raise RuntimeError(
            f"NASA {event_type} API returned HTTP {status}"
        ) from None

    except requests.exceptions.RequestException as error:

        raise RuntimeError(
            f"NASA {event_type} API request failed: "
            f"{type(error).__name__}"
        ) from None
