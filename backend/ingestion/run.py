
import json

from pathlib import Path
from datetime import datetime, timezone

from app.nasa_client import fetch_events


# NASA data storage directory
DATA_DIR = Path(__file__).resolve().parent / "data" / "raw"
DATA_DIR.mkdir(parents=True, exist_ok=True)

# Historical data collection configuration
EVENT_CONFIG = {
    "CME": 7,
    "GST": 30,
}


def get_event_key(event):
    """Generate a stable identifier for an event."""

    for key in ("activityID", "gstID", "eventID", "id"):
        if event.get(key):
            return str(event[key])

    # Fallback for records without a standard ID
    return json.dumps(event, sort_keys=True)


def save_events(event_type, events):
    """Save only events that have not been collected before."""

    existing_keys = set()

    # Read previously collected event IDs.
    for filepath in DATA_DIR.glob(f"{event_type}_*.json"):
        try:
            with open(filepath, "r", encoding="utf-8") as file:
                old_events = json.load(file)

            if isinstance(old_events, list):
                for event in old_events:
                    if isinstance(event, dict):
                        existing_keys.add(get_event_key(event))

        except (OSError, json.JSONDecodeError) as error:
            print(f"Could not read {filepath.name}: {error}")

    received_events = list(events or [])
    new_events = []
    duplicate_count = 0
    invalid_count = 0

    # Filter previously collected and within-batch duplicates.
    for event in received_events:
        if not isinstance(event, dict):
            invalid_count += 1
            continue

        event_key = get_event_key(event)
        if event_key in existing_keys:
            duplicate_count += 1
            continue

        new_events.append(event)
        existing_keys.add(event_key)

    if not new_events:
        print(f"No new {event_type} events found.")
        print(f"Duplicates skipped: {duplicate_count}")
        if invalid_count:
            print(f"Invalid records skipped: {invalid_count}")
        return

    # Save newly collected events.
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    filename = f"{event_type}_{timestamp}.json"
    filepath = DATA_DIR / filename

    with open(filepath, "w", encoding="utf-8") as file:
        json.dump(new_events, file, indent=4)

    print(f"New {event_type} events saved: {len(new_events)}")
    print(f"Duplicates skipped: {duplicate_count}")
    if invalid_count:
        print(f"Invalid records skipped: {invalid_count}")
    print(f"File: {filepath}")


def main():
    print("=" * 50)
    print("NASA SPACE WEATHER DATA INGESTION")
    print("=" * 50)

    for event_type, days in EVENT_CONFIG.items():

        print(f"\nFetching {event_type} data...")
        print(f"Historical period: {days} days")

        events = fetch_events(event_type, days=days)

        print(f"Records received: {len(events) if events else 0}")
        save_events(event_type, events)

    print("\nAll ingestion tasks completed!")


if __name__ == "__main__":
    main()
